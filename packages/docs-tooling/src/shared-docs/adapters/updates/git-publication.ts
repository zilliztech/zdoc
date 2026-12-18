import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
import {isDeepStrictEqual} from 'node:util'
import {compareBinary, isInputPath, releaseInputDefinition} from '../../../validation/localizationInputInventory.mjs'
import {decodeGitPublication, type NonEnglishPublication} from './git-publication-binding'
import {GitLinkInputReader} from '../links-input'
import {parseStrictJson} from '../../core/updates/canonical'
import {validateActiveState} from '../../core/handoff/source-state'
import {tocBaseAppToken} from '../toc-guides'
import {computeTocTreeSha256FromGit} from '../../../toc/adapters/control-plane'
import {gitRead} from './git'
import {object, type retainedMetadata} from './github'
import {syncPath} from './guides-run-metadata'

const require = createRequire(import.meta.url)
const {hashSnapshot} = require('../../../lark/sourceCompleteness.js')
const {validateCandidateSnapshot} = require('../../../lark/sourceSnapshot.js')
type Facts = Awaited<ReturnType<typeof retainedMetadata>>
export const gitSnapshot = 'packages/docs-tooling/src/lark/meta/snapshots/guides-uat-last-success.json'
const manifests = 'generated/en/manifests/shared-pages/guides'
const statePath = 'generated/guides-publish-state.json'
const sha256 = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex')

type Publication = ReturnType<typeof decodeGitPublication>['doc'] | NonEnglishPublication
const inventoryPath = 'deploy/contracts/localization-inputs.inventory.json'
const toolsSidebar = 'generated/zh-CN/sidebars/tools.sidebar.js'

async function verifyHistory(doc: Publication, repo: string, dev: string) {
  const {head_sha: head, master_sha: master, dev_baseline_sha: baseline, result_sha: result} = doc
  const reader = new GitLinkInputReader(repo)
  if (!await reader.isAncestor(head, master) || !await reader.isAncestor(master, baseline) ||
      !await reader.isAncestor(result, dev)) throw Error('PUBLICATION_ANCESTRY_UNPROVEN')
  const controller = (sha: string) => reader.readBytes(sha, syncPath)
  if (!isDeepStrictEqual(await controller(head), await controller(master))) throw Error('GUIDES_CONTROLLER_CHANGED')
  return reader
}

async function verifyCommit(repo: string, commit: string, parent: string, site: 'en' | 'zh-CN' | null,
  doc: Publication, route?: string) {
  const raw = await gitRead(repo, ['cat-file', 'commit', commit])
  const [header, ...paragraphs] = raw.split('\n\n')
  const lines = paragraphs.join('\n\n').split('\n')
  const subject = site === 'en' ? 'docs(guides): publish fetched content' :
    site === 'zh-CN' ? 'docs(guides-zh-CN): publish pure-git guides' : 'chore(guides): advance pure-git publish state'
  const fields = ['group: guides', ...(site ? ['site: ' + site] : []), 'mode: pure-git-incremental',
    ...(route ? ['route: ' + route] : []), 'masterSha: ' + doc.master_sha, 'devBaselineSha: ' + doc.dev_baseline_sha,
    'GITHUB_RUN_ID: ' + doc.run_id]
  if (header.split('\n').filter(line => line.startsWith('parent ')).join() !== 'parent ' + parent ||
      lines[0] !== subject || (!site && lines.some(line => line.startsWith('site:'))) ||
      !fields.every(field => lines.filter(line => line.startsWith(field.split(':')[0] + ':')).join() === field))
    throw Error('PUBLICATION_COMMIT_MISMATCH')
}

// Only compare committed objects. A positive pathspec alone could hide an
// additional English write, a renamed file, a mode change or a deletion.
async function committedFiles(repo: string, sha: string) {
  const files = new Map<string, string>()
  const listing = await gitRead(repo, ['ls-tree', '-r', '-z', '--full-tree', sha])
  for (const row of listing.split('\0').filter(Boolean)) {
    const entry = /^(\d{6} (?:blob|commit) [0-9a-f]{40})\t([^\t\r\n\uFFFD]+)$/.exec(row)
    if (!entry || files.has(entry[2])) throw Error('PUBLICATION_TREE_INVALID')
    files.set(entry[2], entry[1])
  }
  return files
}

function chineseOutput(path: string) {
  // Pure-Git Guides excludes the externally owned Chinese home page.
  return (path !== 'content/zh-CN/guides/tutorials/home.md' &&
    /^content\/zh-CN\/(?:guides|byoc)\/(?:[\w-][\w.-]*\/)*[\w-][\w.-]*\.mdx?$/.test(path)) ||
    /^generated\/zh-CN\/manifests\/localized-pages\/guides\/[\w-][\w.-]*\.json$/.test(path) ||
    /^generated\/zh-CN\/sidebars\/(?:guides|guides-byoc|tools|releases)\.sidebar\.js$/.test(path) ||
    path === 'generated/zh-CN/manifests/guides-source-publication.json' ||
    path === 'packages/docs-tooling/src/lark/meta/assembly/guides-zh-CN.json' ||
    path === 'packages/docs-tooling/src/lark/meta/snapshots/guides-zh-CN-uat-last-success.json'
}

/** A separately authenticated v1 artifact can prove an intervening write
 * leaves English untouched. This never supplies English publication evidence. */
export async function verifyNonEnglishPublication(doc: NonEnglishPublication, repo: string, dev: string) {
  const {master_sha: master, dev_baseline_sha: baseline, result_sha: result, zh_commit_sha: zh} = doc
  if (doc.en_commit_sha !== null || (zh !== null && zh !== result)) throw Error('GUIDES_PUBLICATION_UNPROVEN')
  const reader = await verifyHistory(doc, repo, dev)
  const state = object(parseStrictJson(await reader.readBytes(result, statePath)))
  if (state.schema_version !== 1 || state.last_published_master_sha !== master || state.dev_baseline_sha !== baseline ||
      !['mixed', 'guides-only'].includes(state.route) || typeof state.updated_at !== 'string' ||
      !Number.isFinite(Date.parse(state.updated_at)) ||
      state.sites?.en?.published !== false || state.sites['zh-CN']?.published !== Boolean(zh) ||
      !(state.sites.en.affected || state.sites['zh-CN'].affected)) throw Error('GUIDES_STATE_MISMATCH')
  for (const site of ['en', 'zh-CN'] as const) {
    const row = state.sites[site]
    if (typeof row.affected !== 'boolean' || (row.affected
      ? row.toc_tree_sha256 !== computeTocTreeSha256FromGit(repo, master, site)
      : row.published || row.toc_tree_sha256 !== undefined)) throw Error('GUIDES_STATE_MISMATCH')
  }
  await verifyCommit(repo, result, baseline, zh ? 'zh-CN' : null, doc, state.route)
  const before = await committedFiles(repo, baseline), after = await committedFiles(repo, result)
  const changed = new Set([...before.keys(), ...after.keys()].filter(path => before.get(path) !== after.get(path)))
  if (!changed.has(statePath)) throw Error('GUIDES_STATE_MISMATCH')
  // The producer returns no_changes for a previously covered master.
  // Rewriting the timestamp alone cannot advance the watermark.
  if (before.has(statePath)) {
    const prior = object(parseStrictJson(await reader.readBytes(baseline, statePath)))
    const previous = prior.last_published_master_sha
    if (prior.schema_version !== 1 || previous === master || !await reader.isAncestor(previous, master) ||
        !await reader.isAncestor(previous, prior.dev_baseline_sha) || !await reader.isAncestor(prior.dev_baseline_sha, baseline))
      throw Error('GUIDES_STATE_MISMATCH')
  }
  for (const path of changed) {
    if ([before.get(path), after.get(path)].some(entry => entry && !entry.startsWith('100644 blob ')) ||
        (path !== statePath && (!zh || (path !== inventoryPath && !chineseOutput(path)))))
      throw Error('PUBLICATION_PATH_UNEXPECTED')
  }
  if (zh && ![...changed].some(chineseOutput)) throw Error('PUBLICATION_OUTPUT_DELTA_MISSING')
  // tools.sidebar.js is the only Chinese localization input. A refresh can
  // only add/remove that entry, and both inventories must match their trees.
  if (changed.has(inventoryPath) !== (before.has(toolsSidebar) !== after.has(toolsSidebar)))
    throw Error('PUBLICATION_INVENTORY_MISMATCH')
  if (changed.has(inventoryPath)) {
    const definitions = [releaseInputDefinition('en'), releaseInputDefinition('zh-CN')]
    for (const [sha, tree] of [[baseline, before], [result, after]] as const) {
      const paths = [...tree.keys()].filter(path => definitions.some(site => isInputPath(path, site))).sort(compareBinary)
      const expected = JSON.stringify({schemaVersion: 1, paths}, null, 2) + '\n'
      if (await reader.readFile(sha, inventoryPath) !== expected) throw Error('PUBLICATION_INVENTORY_MISMATCH')
    }
  }
  const inventory = (sha: string) => gitRead(repo, ['ls-tree', '-z', sha, '--', gitSnapshot, manifests,
    'content/en/guides', 'content/en/byoc', 'generated/en/manifests/cloud-pages/guides',
    'generated/en/sidebars/guides.sidebar.js', 'generated/en/sidebars/guides-byoc.sidebar.js',
    'generated/en/sidebars/releases.sidebar.js', 'packages/docs-tooling/src/lark/meta/assembly/guides.json'])
  if (await inventory(result) !== await inventory(dev)) throw Error('PUBLISHED_OUTPUT_MISMATCH')
}

async function verifySite(repo: string, commit: string, parent: string, site: 'en' | 'zh-CN',
  doc: ReturnType<typeof decodeGitPublication>['doc']) {
  await verifyCommit(repo, commit, parent, site, doc)
  const roots = site === 'en' ? [gitSnapshot, 'content/en/guides', 'content/en/byoc', manifests,
    'generated/en/manifests/cloud-pages/guides', 'generated/en/sidebars/guides.sidebar.js', 'generated/en/sidebars/guides-byoc.sidebar.js'] :
    ['content/zh-CN/guides', 'generated/zh-CN/manifests/localized-pages/guides',
      'packages/docs-tooling/src/lark/meta/snapshots/guides-zh-CN-uat-last-success.json', 'generated/zh-CN/sidebars/guides.sidebar.js']
  const inventory = (sha: string) => gitRead(repo, ['ls-tree', '-z', sha, '--', ...roots])
  if (await inventory(commit) === await inventory(parent)) throw Error('PUBLICATION_OUTPUT_DELTA_MISSING')
}

export async function verifyGitPublication(facts: Facts, bytes: Uint8Array, repo: string, dev: string) {
  const decoded = decodeGitPublication(facts, bytes)
  const {doc, doc: {master_sha: master, dev_baseline_sha: baseline, en_commit_sha: en,
    zh_commit_sha: zh, result_sha: result}} = decoded
  const reader = await verifyHistory(doc, repo, dev)
  await verifySite(repo, en, baseline, 'en', doc)
  if (zh) await verifySite(repo, zh, en, 'zh-CN', doc)
  const state = object(parseStrictJson(await reader.readBytes(result, statePath)))
  const toc = computeTocTreeSha256FromGit(repo, master, 'en')
  if (state.schema_version !== 1 || state.last_published_master_sha !== master || state.dev_baseline_sha !== baseline ||
      state.sites?.en?.published !== true || state.sites.en.toc_tree_sha256 !== toc ||
      state.sites['zh-CN']?.published !== Boolean(zh)) throw Error('GUIDES_STATE_MISMATCH')
  // Compare the complete committed English inventories, including unchanged pages
  // reused by the publisher. A new translation or tooling merge may follow.
  const inventory = (sha: string) => gitRead(repo, ['ls-tree', '-z', sha, '--', gitSnapshot, manifests, 'content/en/guides', 'content/en/byoc'])
  if (await inventory(en) !== await inventory(dev)) throw Error('PUBLISHED_OUTPUT_MISMATCH')
  const snapshotBytes = await reader.readBytes(en, gitSnapshot)
  const snapshot = validateCandidateSnapshot(parseStrictJson(snapshotBytes), {
    manual: 'guides', buildEnv: 'uat', baseAppToken: tocBaseAppToken('en'),
  })
  const authority = object(parseStrictJson(await reader.readBytes(en, manifests + '/_publication.json')))
  const active = validateActiveState(parseStrictJson(await reader.readBytes(en, manifests + '/active.json')))
  if (snapshot.control_plane_source !== 'git-toc' || snapshot.toc_tree_sha256 !== toc || snapshot.source_branch !== 'dev' ||
      authority.schema_version !== 1 || authority.effective_sha256 !== hashSnapshot(snapshot) ||
      !Array.isArray(authority.fallbacks) || authority.fallbacks.length || !isDeepStrictEqual(authority.active, active))
    throw Error('GUIDES_AUTHORITY_MISMATCH')
  return {...decoded, reader, snapshot, authority, active, snapshotDigest: sha256(snapshotBytes)}
}
