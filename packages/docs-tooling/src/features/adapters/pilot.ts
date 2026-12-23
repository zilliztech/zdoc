import { execFileSync } from 'node:child_process'
import { isDeepStrictEqual } from 'node:util'
import { filterCodeVariants } from '../../cloud-docs/adapters/code-variant-filter.ts'
import { DEFAULT_CLOUD_BETA_VALUES } from '../../cloud-docs/adapters/fs-reader.ts'
import { targetForCloudManual } from '../../cloud-docs/core/handoff/receipt.ts'
import { parseCloudPageConfig } from '../../cloud-docs/core/config.ts'
import { validateSourceShell } from '../../localized-docs/core/assemble.ts'
import { maskCodeAndComments } from '../../localized-docs/core/ui-tags.ts'
import { markdownLines } from '../../shared-docs/core/blocks.ts'
import { filterContent } from '../../shared-docs/core/transforms/filter.ts'
import { parseYaml } from '../../shared-docs/core/yaml.ts'
import { parseFeatureBlocks } from '../parser.ts'
import { projectFeatures } from '../project.ts'
import { parseFeatureCatalog, type Feature, type FeatureCatalog } from '../schema.ts'
import { readPinnedFeatureFiles } from './catalog.ts'

export type Stage = Feature['stage']
export const pinned = /^(?!0{40}$)[0-9a-f]{40}$/

// Never run candidate code, check out its files or download missing objects.
export function readGit(root: string, args: string[], input?: string) {
  const clean = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')))
  try {
    return execFileSync('git', ['--no-replace-objects', '-C', root, ...args], {
      env: { ...clean, GIT_NO_LAZY_FETCH: '1', GIT_OPTIONAL_LOCKS: '0', GIT_TERMINAL_PROMPT: '0' },
      input, stdio: [input === undefined ? 'ignore' : 'pipe', 'pipe', 'pipe'], timeout: 30_000, maxBuffer: 16 * 1024 * 1024,
    })
  } catch (error) {
    if (args[0] === 'grep' && (error as { status?: number }).status === 1) return Buffer.alloc(0)
    throw error
  }
}

export function revision(root: string, sha: string) {
  if (!pinned.test(sha) || readGit(root, ['cat-file', '-t', sha]).toString().trim() !== 'commit') {
    throw new Error('Expected an exact feature commit')
  }
  for (const directory of ['releases', 'releases/features']) {
    const entry = readGit(root, ['ls-tree', sha, '--', directory]).toString()
    if (entry && !entry.startsWith('040000 tree ')) throw new Error('Invalid feature directory')
  }
  const files = readPinnedFeatureFiles(root, sha)
  for (const text of files.values()) {
    if (text.includes('\uFFFD') || text.includes('\0')) throw new Error('Invalid feature text')
  }
  return { files, catalog: parseFeatureCatalog(files) }
}

export class OutsidePilot extends Error {}

export const decode = (bytes: Uint8Array) => new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes)

export function visitNavigation(document: unknown, check: (node: Record<string, unknown>) => void) {
  const seen = new Set<object>()
  function visit(value: unknown) {
    if (!value || typeof value !== 'object' || seen.has(value)) return
    seen.add(value)
    const node = value as Record<string, unknown>
    check(node)
    for (const child of Object.values(node)) visit(child)
  }
  visit(document)
}

function checkNavigation(root: string, sha: string, id: string) {
  const files = readGit(root, ['ls-tree', '-rz', sha, '--', 'toc/en/guides', 'toc/zh-CN/guides'])
  for (const row of decode(files).split('\0').filter(Boolean)) {
    const [metadata, file] = row.split('\t')
    if (!metadata.startsWith('100644 blob ') || !file) throw new Error('Invalid navigation entry')
    if (!file.endsWith('.yaml')) continue
    const input = parseYaml(decode(readGit(root, ['cat-file', 'blob', sha + ':' + file])), 'TOC_SCHEMA_INVALID', { file })
    if ('errors' in input) throw new Error('Invalid navigation YAML')
    visitNavigation(input.document.value, node => {
      if (node.feature === id || node.retired_by === id) throw new OutsidePilot('Navigation changes require manual review')
    })
  }
}

// Restrict the marker check to one additive block in each source. Comparing
// page-wide channel differences would include unrelated pending features.
function markerVisibility(file: string, body: string, catalog: FeatureCatalog, id: string) {
  const text = body.replace(/^\uFEFF/, '').replace(/\r\n|\r/g, '\n')
  const blocks = parseFeatureBlocks(text, maskCodeAndComments(text), catalog, 'en')
    .filter(block => block.feature.id === id || block.successor?.feature.id === id)
  const [block] = blocks
  if (blocks.length !== 1 || block.successor || block.before.trim() || !block.after.trim()) {
    throw new OutsidePilot('Expected one additive feature block per page without a successor')
  }
  const lines = markdownLines(block.after).map((text, index) =>
    ({ text, origin: { file, line: index + 1, kind: 'inline' as const } }))
  return (manual: 'guides' | 'guides-byoc') => {
    const product = targetForCloudManual(manual)
    const filtered = filterContent(lines, product)
    if ('errors' in filtered) throw new Error('Invalid product filters')
    return Boolean(filterCodeVariants(filtered.lines.map(line => line.text).join('\n'), product).trim())
  }
}

// Select affected sources from the pinned master tree, independently of the
// page list in the publication. A missing receipt must never shrink the list.
export function pilotPages(root: string, sha: string, catalog: FeatureCatalog, id: string) {
  if (!isDeepStrictEqual(catalog.get(id)?.sites, ['en'])) throw new OutsidePilot('Expected an English-only feature')
  checkNavigation(root, sha, id)
  const listing = readGit(root, ['grep', '--no-textconv', '-lzF', '<Feature', sha, '--',
    'cloud-docs/guides/pages/*/source.md'])
  const pages = []
  for (const entry of decode(listing).split('\0').filter(Boolean)) {
    const file = entry.slice(sha.length + 1)
    const page = /^cloud-docs\/guides\/pages\/([a-z0-9-]+)\/source\.md$/.exec(file)?.[1]
    if (!page || !entry.startsWith(sha + ':')) throw new Error('Unsupported Cloud input')
    const source = readGit(root, ['cat-file', 'blob', entry])
    const shell = validateSourceShell(decode(source), { file })
    if ('errors' in shell) throw new Error('Invalid Cloud source')
    const ids = projectFeatures(shell.bodyText, catalog, 'en').featureIds
    if (!ids.includes(id)) continue
    const configFile = entry.replace(/source\.md$/, 'page.yaml')
    const config = parseCloudPageConfig(page, decode(readGit(root, ['cat-file', 'blob', configFile])),
      { betaValues: DEFAULT_CLOUD_BETA_VALUES })
    if ('errors' in config) throw new Error('Invalid Cloud targets')
    const applies = markerVisibility(file, shell.bodyText, catalog, id)
    const publish = config.config.publish
    if (!publish.some(target => applies(target.manual))) throw new OutsidePilot('No visible feature target on ' + page)
    pages.push({ page, source, ids, publish, applies })
  }
  if (!pages.length) throw new OutsidePilot('No English Cloud body targets for this feature')
  return pages
}
