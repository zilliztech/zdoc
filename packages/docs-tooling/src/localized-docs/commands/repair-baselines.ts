import { execFileSync } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { readFile, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { cloudPublicationPath, validateCloudPublicationAuthority } from '../../cloud-docs/core/handoff/receipt.ts'
import { cloudReceiptPath, validateCloudPageReceipt } from '../../cloud-docs/core/receipt.ts'
import { sharedReceiptPath, validateSharedReceipt } from '../../shared-docs/core/handoff/source-state.ts'
import { isCommit } from '../../shared-docs/core/yaml.ts'
import { readLocalizedGroup } from '../adapters/fs-reader.ts'
import { readOptionalPinnedGitBlob } from '../adapters/handoff/routing.ts'
import { validateBaselineConsistency } from '../core/baseline.ts'
import { computeChannelDigests } from '../core/sections.ts'
import { stripEnShell } from '../core/strip-en.ts'
import type { BaselineEnBaseline } from '../core/types.ts'

export function parseRepairArgs(args: string[]) {
  const { values } = parseArgs({
    args,
    options: {
      root: { type: 'string' },
      'dev-git-dir': { type: 'string' },
      'dev-commit': { type: 'string' },
      apply: { type: 'boolean', default: false },
    },
  })
  if (!values.root || !values['dev-git-dir'] || !isCommit(values['dev-commit'])) {
    throw new Error('Expected --root <guides> --dev-git-dir <repository> --dev-commit <full dev SHA> [--apply]')
  }
  return { root: values.root, gitDir: values['dev-git-dir'], tip: values['dev-commit'], apply: values.apply }
}

type Output = { manual: string; path: string; sha256: string }

function matchesOutput(en: BaselineEnBaseline, output: Output): boolean {
  return output.manual === en.manual && output.path === en.en_path && output.sha256 === en.file_sha256
}

// Search only commits which changed this receipt on dev. Unrelated later commits
// inherit the same blobs but are not separate publications.
function history(gitDir: string, tip: string) {
  const git = (...args: string[]) => execFileSync('git', ['-C', gitDir, ...args], { encoding: 'utf8' }).trim()
  if (git('rev-parse', '--is-shallow-repository') !== 'false') throw new Error('Full dev history required')
  const lineage = new Set(git('rev-list', '--first-parent', tip).split('\n'))
  const publications = new Map<string, ReturnType<typeof validateCloudPublicationAuthority>>()

  function matches(en: BaselineEnBaseline, commit: string, candidate: boolean): boolean {
    const raw = readOptionalPinnedGitBlob(gitDir, commit, en.manifest_path)
    if (!raw) return false
    const parsed: unknown = JSON.parse(raw.toString('utf8'))
    if (en.cloud_page) {
      const receipt = validateCloudPageReceipt(parsed, en.cloud_page)
      if (!receipt.outputs.some(o => matchesOutput(en, o))) return false
      if (candidate) {
        if (receipt.dev_commit !== en.dev_commit) return false
        let publication = publications.get(commit)
        if (!publication) {
          const record = readOptionalPinnedGitBlob(gitDir, commit, cloudPublicationPath())
          if (!record) return false
          publication = validateCloudPublicationAuthority(JSON.parse(record.toString('utf8')))
          publications.set(commit, publication)
        }
        if (publication.dev_baseline_commit !== en.dev_commit || publication.master_commit !== receipt.master_sha) return false
        const rows = publication.pages.filter(row => row.page === en.cloud_page)
        if (rows.length !== 1 || rows[0].status !== 'published' || rows[0].record !== en.manifest_path) return false
        const outputs = rows[0].outputs.filter(o => o.manual === en.manual)
        if (outputs.length !== 1 || !matchesOutput(en, outputs[0])) return false
      }
    } else {
      const receipt = validateSharedReceipt(parsed, { group: 'guides', page: en.shared_page! })
      if (!receipt.outputs.some(o => matchesOutput(en, o))) return false
      if (candidate && receipt.inputs.dev.commit !== en.dev_commit) return false
    }
    const mdx = readOptionalPinnedGitBlob(gitDir, commit, en.en_path)
    if (!mdx || createHash('sha256').update(mdx).digest('hex') !== en.file_sha256) return false
    const stripped = stripEnShell(mdx.toString('utf8'))
    if ('errors' in stripped) return false
    // Localized baselines hash the two projections of the stripped body. Cloud
    // receipt channel hashes refer to a different stage of the EN compiler.
    const digests = computeChannelDigests(stripped.body)
    return digests.currentSha256 === en.channels.current_sha256 && digests.nextSha256 === en.channels.next_sha256
  }

  return (en: BaselineEnBaseline): string[] | null => {
    const manifest = en.cloud_page ? cloudReceiptPath(en.cloud_page) : sharedReceiptPath('guides', en.shared_page!)
    if (!lineage.has(en.dev_commit) || en.manifest_path !== manifest) return []
    if (matches(en, en.dev_commit, false)) return null
    const commits = git('log', '--first-parent', '--format=%H', en.dev_commit + '..' + tip, '--', manifest)
    return commits.split('\n').filter(Boolean).filter(commit => matches(en, commit, true))
  }
}

export async function repairBaselines(options: ReturnType<typeof parseRepairArgs>) {
  const group = await readLocalizedGroup({ root: options.root })
  if (group.errors.length) throw new Error(group.errors.map(e => e.message).join('\n'))
  const candidates = history(options.gitDir, options.tip)
  const repairs: { page: string; from: string; to: string }[] = []
  const unresolved: { page: string; from: string; matches: string[] }[] = []
  const writes: { path: string; original: string; updated: string }[] = []
  let scanned = 0
  for (const page of group.pages) {
    if (!page.baseline || !page.baselineJsonText) continue
    scanned++
    const errors = validateBaselineConsistency({
      baseline: page.baseline, pageConfig: page.config, dirPageId: page.pageId, sourceMdText: page.sourceMdText,
    })
    if (errors.length) throw new Error(errors[0].message)
    const en = page.baseline.en_baseline
    const matches = candidates(en)
    if (matches === null) continue
    const from = en.dev_commit
    if (matches.length !== 1) {
      unresolved.push({ page: page.pageId, from, matches })
      continue
    }
    const to = matches[0]
    const original = page.baselineJsonText
    const field = /("dev_commit"\s*:\s*")([a-f0-9]{40})"/g
    const fields = [...original.matchAll(field)]
    if (fields.length !== 1 || fields[0][2] !== from) throw new Error('Ambiguous dev_commit in ' + page.pageId)
    const updated = original.replace(field, (_, prefix) => prefix + to + '"')
    repairs.push({ page: page.pageId, from, to })
    writes.push({ path: join(page.pageDir, '.baseline.json'), original, updated })
  }

  // Resolve the entire plan before writing. Git I/O failures must never turn
  // an incomplete candidate search into an apparently unique match.
  if (options.apply) {
    for (const { path, original, updated } of writes) {
      if (await readFile(path, 'utf8') !== original) throw new Error('Baseline changed during repair: ' + path)
      const tmp = path + '.' + randomUUID()
      await writeFile(tmp, updated, { flag: 'wx' })
      await rename(tmp, path)
    }
  }
  return { devCommit: options.tip, apply: options.apply, scanned, repairs, unresolved }
}
