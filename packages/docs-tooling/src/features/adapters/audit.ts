import { parseYaml } from '../../shared-docs/core/yaml.ts'
import { buildTocTreeFromYamlBlobs } from '../../toc/adapters/control-plane-blobs.ts'
import { decodeGitBlobs } from '../../toc/adapters/git-blobs.ts'
import { compareReplacements, inspectPage } from '../hotfix.ts'
import { decode, readGit, revision, visitNavigation } from './pilot.ts'

interface Binding {
  file: string
  page?: string
  group?: string
  link?: string
  channel?: string
  feature?: string
  retired_by?: string
}

function navigation(files: Map<string, Buffer>, sha: string, declarations: Map<string, string>) {
  // Collect author bindings, not the channel inferred from a Feature at compile time.
  buildTocTreeFromYamlBlobs('en', files, sha, declarations)
  const bindings: Binding[] = []
  for (const [name, bytes] of files) {
    const file = 'toc/en/guides/' + name
    const parsed = parseYaml(decode(bytes), 'TOC_SCHEMA_INVALID', { file })
    if ('errors' in parsed) throw new Error(file + ': invalid navigation')
    visitNavigation(parsed.document.value, node => {
      if (['feature', 'retired_by', 'channel'].some(key => Object.hasOwn(node, key))) {
        const item: Binding = { file }
        for (const key of ['page', 'group', 'link', 'channel', 'feature', 'retired_by'] as const) {
          if (typeof node[key] === 'string') item[key] = node[key]
        }
        bindings.push(item)
      }
    })
  }
  return bindings
}

function snapshot(root: string, sha: string) {
  const { files: declarations, catalog } = revision(root, sha)
  const listing = readGit(root, ['ls-tree', '-rz', sha, '--', 'cloud-docs/guides/pages', 'toc/en/guides'])
  const blobs: { path: string; oid: string }[] = []
  const expected = new Set<string>()
  for (const row of decode(listing).split('\0').filter(Boolean)) {
    const parsed = /^100644 blob ([0-9a-f]{40})\t([^\t\n]+)$/u.exec(row)
    if (!parsed) throw new Error('Unsupported source entry in the English audit')
    const [, oid, path] = parsed
    if (path.startsWith('toc/')) {
      if (!/^toc\/en\/guides\/[^/]+\.yaml$/u.test(path)) throw new Error('Unexpected navigation file: ' + path)
    } else {
      const match = /^cloud-docs\/guides\/pages\/[a-z0-9]+(?:-[a-z0-9]+)*\/(source\.md|page\.yaml)$/u.exec(path)
      if (!match) throw new Error('Unexpected Cloud input: ' + path)
      if (match[1] === 'page.yaml') {
        expected.add(path.replace(/page\.yaml$/u, 'source.md'))
        continue
      }
    }
    blobs.push({ path, oid })
  }
  if (!expected.size) throw new Error('Missing English Cloud Guides')
  const pages = []
  const replacements = []
  const files = new Map<string, Buffer>()
  const pagesScanned = expected.size
  for (let i = 0; i < blobs.length; i += 64) {
    const batch = blobs.slice(i, i + 64)
    const raw = readGit(root, ['cat-file', '--batch'], batch.map(item => item.oid + '\n').join(''))
    for (const { path, bytes } of decodeGitBlobs(raw, batch)) {
      if (path.startsWith('toc/')) {
        files.set(path.slice('toc/en/guides/'.length), bytes)
        continue
      }
      if (!expected.delete(path)) throw new Error('Missing page.yaml for ' + path)
      const page = inspectPage(path, decode(bytes), catalog)
      const { legacy, features } = page.summary
      if (legacy.length || features.length) pages.push(page.summary)
      replacements.push(...page.replacements)
    }
  }
  if (expected.size) throw new Error('Missing English source: ' + [...expected][0])
  return { inventory: { pagesScanned, pages, navigation: navigation(files, sha, declarations) }, replacements }
}

export function auditRelease(root: string, base: string, head: string, inventoryOnly = false) {
  const previous = snapshot(root, base)
  const next = base === head ? previous : snapshot(root, head)
  readGit(root, ['merge-base', '--is-ancestor', base, head])
  const warnings = inventoryOnly ? [] : compareReplacements(previous.replacements, next.replacements)
  return { base, head, inventory: next.inventory, hotfix: { checked: !inventoryOnly, warnings } }
}
