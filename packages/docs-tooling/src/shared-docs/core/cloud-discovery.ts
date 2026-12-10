import type { ManualConfig } from './types'
import { anyGlobMatches } from './path-glob'
import {
  CLOUD_SOURCE_SCHEMA_VERSION,
  type CloudSourceConfig,
  type CloudSourceLock,
  parseCloudSourceConfig,
  parseCloudSourceLock,
  resolveCloudSourceWatches,
  serializeCloudSourceLock,
  validateCloudSourceLockShape,
} from './cloud-source'
import { scanCloudParamText, type CloudParamLexicon } from './cloud-param-lexicon'
import type { CloudGroupState } from './cloud-state'
import { exitedDeliveryNote } from './cloud-state'

/**
 * Discovery for the manual-level shared-docs base (design 12, layer 0).
 *
 * The two proposal layers only look where configuration already points them: layer 1 at pages
 * with declared `transforms`, layer 2 at `cloud-source.yaml` watchers. A group that has neither
 * is structurally invisible, which is every new SDK before its first cloud page exists. This
 * module is the missing entry point: it takes a manual group plus a pinned SDK tree and reports
 *
 *   - upstream pages whose prose carries cloud vocabulary but that no configured surface owns,
 *   - SDK files that declare themselves Cloud-only (`Zilliz Cloud only`) and map to no upstream
 *     page at all — the strongest cloud-page candidates,
 *   - cloud-looking identifiers the lexicon does not classify yet.
 *
 * It also plans the smallest `cloud-source.yaml` + `cloud-source.lock.yaml` pair that turns the
 * unambiguous new-page candidates into layer-2 surface. Planning is deterministic and pure: the
 * caller decides whether to keep the bytes, and a human merging the resulting PR is the adoption
 * decision (D4). Nothing here writes a file, registers a page, or adopts a proposal.
 *
 * Naming note: `core/updates/discovery.ts` is a different thing (per-page delta classification),
 * which is why this module is `cloud-discovery`.
 */

export const CLOUD_DISCOVERY_KIND = 'shared-docs-cloud-discovery'
export const CLOUD_DISCOVERY_SCHEMA_VERSION = 1

/** The exact marker the source scan trusts. A weaker "cloud" mention is left to the lexicon. */
const CLOUD_ONLY_MARKER = /\bzilliz\s+cloud\s+only\b/i

/** Source files worth reading. The list is deliberately broad: a new SDK must not need a parser
 * module here, only an extension. */
const SOURCE_EXTENSIONS = new Set([
  '.rs', '.ts', '.tsx', '.js', '.mjs', '.cjs', '.go', '.java', '.kt', '.scala', '.py', '.rb',
  '.cs', '.fs', '.cpp', '.cc', '.cxx', '.hpp', '.h', '.swift', '.dart', '.php', '.lua',
])

const LIMITS = {
  maxPages: 400,
  maxSourceFiles: 4_000,
  maxFileBytes: 256 * 1024,
  maxSourceBytes: 32 * 1024 * 1024,
  maxPageCandidates: 60,
  maxSurfaceCandidates: 60,
  maxLexiconGaps: 40,
  maxMappedPages: 5,
}

export type PagePresence = 'present' | 'absent' | 'unknown'

/** Where the source scan ran. `pinned` is false until a cloud-source lock exists, so an
 * unpinned report can never be mistaken for a reviewed pin. */
export interface CloudDiscoverySource {
  repository: string
  track: string
  ref: string
  sha: string
  /** Commit a new watcher's lock starts from when the caller has no per-watcher pin. It may
   * precede `sha`: a first refresh must see the files that introduced the surface, not an empty
   * range. See `planCloudSourceProposal`. */
  pin?: string
  pinned: false
}

export interface CloudDiscoveryPageCandidate {
  page: string
  classes: string[]
  /** Present at both upstream pins, absent from both, or unproven (no checkout/pin). */
  presence: PagePresence
  hits: { line: number; class: string; identifier: string; context: string }[]
}

export type CloudDiscoverySurfaceAction = 'new-cloud-page' | 'already-documented'

export interface CloudDiscoverySurface {
  file: string
  line: number
  marker: string
  symbol: string
  classes: string[]
  mapped_pages: string[]
  action: CloudDiscoverySurfaceAction
  reason: string
}

export interface CloudDiscoveryLexiconGap {
  identifier: string
  files: string[]
  occurrences: number
}

export interface CloudDiscoveryProposalWatcher {
  name: string
  page: string
  files: string[]
  symbols: string[]
  /** Commit the watcher lock starts from; may precede `source.sha` for a bootstrap pin. */
  pin: string
  /** True when `symbols` was omitted because the pin precedes the files that carry the class:
   * the layer-2 anchor gate probes at the pin and would fail closed, so the first refresh
   * attributes by `paths` (T2) instead. */
  path_only: boolean
  /** `file:line` proof for each symbol, so a reviewer can check the anchor before merging. */
  anchor_evidence: Record<string, string>
}

export interface CloudDiscoveryProposal {
  config: CloudSourceConfig
  configText: string
  lock: CloudSourceLock
  lockText: string
  watchers: CloudDiscoveryProposalWatcher[]
}

export interface CloudDiscoveryReport {
  kind: typeof CLOUD_DISCOVERY_KIND
  schema_version: typeof CLOUD_DISCOVERY_SCHEMA_VERSION
  read_only: true
  group: string
  config_present: boolean
  source: CloudDiscoverySource | null
  pages: {
    scanned: number
    skipped: { page: string; reason: string }[]
    candidates: CloudDiscoveryPageCandidate[]
  }
  surfaces: {
    scanned_files: number
    skipped_files: number
    truncated: boolean
    candidates: CloudDiscoverySurface[]
  }
  lexicon_gaps: CloudDiscoveryLexiconGap[]
  proposal: CloudDiscoveryProposal | null
  proposal_skipped: string | null
  notes: string[]
}

export interface CloudDiscoveryLimits {
  maxPages: number
  maxSourceFiles: number
  maxFileBytes: number
  maxSourceBytes: number
  maxPageCandidates: number
  maxSurfaceCandidates: number
  maxLexiconGaps: number
  maxMappedPages: number
}

/**
 * Everything the discovery needs is supplied by the caller: file bodies, pin presence and the
 * source listing. Core never runs Git, resolves a path, or reads the network, which keeps the
 * same algorithm usable by the CLI, the scheduled workflow and a test with no checkout.
 */
export interface CloudDiscoveryInput {
  group: string
  manual: ManualConfig
  lexicon: CloudParamLexicon
  source: CloudDiscoverySource | null
  configPresent: boolean
  /** Upstream pages at the group's `lock.next` pin, repository-relative to `source.dir`. */
  pages: readonly string[]
  pageBody: (page: string) => string | undefined
  pagePresence: (page: string) => PagePresence
  /** Files at `source.sha`; ignored when `source` is null. */
  sourceFiles: readonly string[]
  sourceText: (file: string) => string | undefined
  /** Per-watcher starting pin, called with the watcher's files. Returning a 40-hex commit
   * before the files' first addition makes the first layer-2 refresh see the whole surface;
   * undefined falls back to `source.pin` and then `source.sha`. */
  sourcePin?: (files: readonly string[]) => string | undefined
  /** The group's `cloud-state.yaml` delivery state, when the file exists. An exited group is
   * still scanned and reported, but its config proposal is suppressed (rust precedent). */
  cloudState?: CloudGroupState | null
  limits?: Partial<CloudDiscoveryLimits>
}

function limitsOf(input: CloudDiscoveryInput): CloudDiscoveryLimits {
  return { ...LIMITS, ...(input.limits ?? {}) }
}

/** `manual.exclude` is a list of page paths or `directory/` prefixes. */
function isExcluded(manual: ManualConfig, page: string): boolean {
  return (manual.exclude ?? []).some(entry => (entry.endsWith('/') ? page.startsWith(entry) : page === entry))
}

/** A page with a transform is already injected from a content fragment; layer 1 owns it. */
function isTransformed(manual: ManualConfig, page: string): boolean {
  return manual.transforms?.[page] !== undefined
}

function uniqueSorted(values: Iterable<string>): string[] {
  return [...new Set(values)].sort((left, right) => (left < right ? -1 : left > right ? 1 : 0))
}

function wordPattern(text: string): RegExp {
  return new RegExp(`(^|[^A-Za-z0-9_])${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^A-Za-z0-9_]|$)`)
}

/** `global_cluster` → `GlobalCluster`; `BulkImport` stays itself. */
function pascalCase(name: string): string {
  const parts = name.replace(/([a-z0-9])([A-Z])/g, '$1 $2').split(/[^A-Za-z0-9]+/).filter(Boolean)
  return parts.map(part => part[0].toUpperCase() + part.slice(1)).join('')
}

function baseName(file: string): string {
  const name = file.slice(file.lastIndexOf('/') + 1)
  const dot = name.lastIndexOf('.')
  return dot > 0 ? name.slice(0, dot) : name
}

const DECLARATIONS = [
  /^\s*(?:pub(?:\([^)]*\))?\s+)?(?:async\s+)?(fn|struct|enum|trait|type|const|static)\s+([A-Za-z_][A-Za-z0-9_]*)/,
  /^\s*(?:export\s+)?(?:default\s+)?(?:abstract\s+)?(class|interface|function|func|def|type|object)\s+([A-Za-z_][A-Za-z0-9_]*)/,
]
const TYPE_LIKE = new Set(['struct', 'enum', 'trait', 'type', 'class', 'interface', 'object'])

interface Declaration {
  kind: string
  name: string
  line: number
}

function declarations(text: string): Declaration[] {
  const found: Declaration[] = []
  for (const [index, line] of text.split('\n').entries()) {
    for (const pattern of DECLARATIONS) {
      const match = pattern.exec(line)
      if (match) {
        found.push({ kind: match[1], name: match[2], line: index + 1 })
        break
      }
    }
  }
  return found
}

/**
 * The name a reviewer should associate with a marker: a public type in the file, else the
 * module name. Picking the nearest `const` after a `//!` module doc would report
 * `REQUEST_TIMEOUT` as the Cloud-only surface, which is true of the file but useless as a page
 * identity.
 */
function surfaceSymbol(file: string, found: readonly Declaration[]): string {
  const typeLike = found.filter(declaration => TYPE_LIKE.has(declaration.kind) && /^[A-Z]/.test(declaration.name))
  if (typeLike.length > 0) return typeLike[0].name
  const publicName = found.find(declaration => /^[A-Z]/.test(declaration.name))
  if (publicName) return publicName.name
  return pascalCase(baseName(file))
}

/** Drop conventional source roots so `src/v2/client/global_cluster.rs` reads as `Client`. */
function moduleDirectory(files: readonly string[]): string {
  for (const file of files) {
    for (const part of file.split('/').slice(0, -1)) {
      if (['src', 'lib', 'source', 'sources', 'pkg', 'include'].includes(part) || /^v\d+$/.test(part)) continue
      if (part.toLowerCase() === 'client') return 'Client'
      return pascalCase(part)
    }
  }
  return 'Cloud'
}

/**
 * The logical page path a new cloud page would publish under. All files of one module share a
 * page: `client/global_cluster.rs` and `types/global_cluster.rs` are one capability, not two
 * pages whose slugs differ by directory. A human still owns the final slug (D4).
 */
export function proposeLogicalPage(files: readonly string[]): string {
  const base = pascalCase(baseName(files[0]))
  return `${moduleDirectory(files)}/${base}.md`
}

/** The narrowest directory that covers every file, as a Git pathspec glob. */
export function commonScope(files: readonly string[]): string {
  const directories = files.map(file => file.slice(0, file.lastIndexOf('/')))
  let common = directories[0] ?? ''
  for (const directory of directories.slice(1)) {
    while (common && directory !== common && !directory.startsWith(`${common}/`)) {
      common = common.slice(0, common.lastIndexOf('/'))
    }
  }
  return common ? `${common}/**` : '**'
}

function isSourceCandidateFile(lexicon: CloudParamLexicon, file: string): boolean {
  const dot = file.lastIndexOf('.')
  if (dot < 0 || !SOURCE_EXTENSIONS.has(file.slice(dot).toLowerCase())) return false
  if (anyGlobMatches(lexicon.discovery.generatedPathGlobs, file)) return false
  if (anyGlobMatches(lexicon.discovery.testPathGlobs, file)) return false
  return true
}

function pageCorpus(page: string, manual: ManualConfig, body: string | undefined): string {
  const entry = manual.metadata?.[page]
  const parts: string[] = []
  if (entry && typeof entry.description === 'string' && entry.description.trim()) parts.push(entry.description)
  if (entry && typeof entry.title === 'string' && entry.title.trim()) parts.push(entry.title)
  if (body !== undefined && body.trim()) parts.push(body)
  return parts.join('\n')
}

/** A page candidate is a page whose prose the lexicon recognizes but no configured surface
 * owns. `exclude`, `transforms` and `cloud_pages` are all "already owned". */
function scanPages(input: CloudDiscoveryInput, limits: CloudDiscoveryLimits, bodies: Map<string, string | undefined>): CloudDiscoveryReport['pages'] {
  const manual = input.manual
  const logical = uniqueSorted([
    ...input.pages,
    ...Object.keys(manual.metadata ?? {}).filter(key => key.endsWith('.md')),
  ])
  const candidates: CloudDiscoveryPageCandidate[] = []
  const skipped: { page: string; reason: string }[] = []
  let scanned = 0
  for (const page of logical) {
    if (scanned >= limits.maxPages) break
    if (isExcluded(manual, page)) { skipped.push({ page, reason: 'excluded from publication' }); continue }
    if (isTransformed(manual, page)) { skipped.push({ page, reason: 'owned by a manual transform' }); continue }
    if (manual.cloud_pages?.[page] !== undefined) { skipped.push({ page, reason: 'registered cloud page' }); continue }
    scanned += 1
    let body = bodies.get(page)
    if (body === undefined) {
      body = input.pageBody(page)
      bodies.set(page, body)
    }
    const text = pageCorpus(page, manual, body)
    if (!text.trim()) continue
    const scan = scanCloudParamText(input.lexicon, text)
    const classes = uniqueSorted(scan.hits.map(hit => hit.classKey))
    if (classes.length === 0) continue
    candidates.push({
      page,
      classes,
      presence: input.pagePresence(page),
      hits: scan.hits.slice(0, 8).map(hit => ({ line: hit.line, class: hit.classKey, identifier: hit.identifier, context: hit.context })),
    })
  }
  candidates.sort((left, right) => right.classes.length - left.classes.length || (left.page < right.page ? -1 : 1))
  return { scanned, skipped, candidates: candidates.slice(0, limits.maxPageCandidates) }
}

/**
 * One surface per SDK file that carries the explicit marker. The file is the unit because a
 * bulk-import file repeats "Zilliz Cloud only" on ten setters; reporting ten rows would suggest
 * ten pages where there is one capability. The classes come from the file's declarations, not
 * the 80-line prose window: a nearby import or comment must not add an anchor (`organization`
 * next to a cluster file) that the lane would then use to attribute unrelated hunks.
 */
function scanSurfaces(input: CloudDiscoveryInput, limits: CloudDiscoveryLimits): CloudDiscoveryReport['surfaces'] & { lexiconGaps: CloudDiscoveryLexiconGap[] } {
  const surfaces: CloudDiscoverySurface[] = []
  const gaps = new Map<string, CloudDiscoveryLexiconGap>()
  let scannedFiles = 0
  let skippedFiles = 0
  let totalBytes = 0
  if (input.source === null) {
    return { scanned_files: 0, skipped_files: 0, truncated: false, candidates: [], lexiconGaps: [] }
  }
  // The mapping corpus is what the manual actually claims, not only upstream bodies: a page
// whose metadata names the symbol (a registered cloud page, for example) already documents it.
  const mappingPages = uniqueSorted([
    ...input.pages,
    ...Object.keys(input.manual.cloud_pages ?? {}),
    ...Object.keys(input.manual.metadata ?? {}).filter(key => key.endsWith('.md')),
  ])
  const pageBodies = new Map<string, string | undefined>()
  for (const page of mappingPages) pageBodies.set(page, pageCorpus(page, input.manual, input.pageBody(page)))
  for (const file of input.sourceFiles) {
    if (scannedFiles >= limits.maxSourceFiles || totalBytes >= limits.maxSourceBytes) { skippedFiles += 1; continue }
    if (!isSourceCandidateFile(input.lexicon, file)) continue
    const text = input.sourceText(file)
    if (text === undefined) { skippedFiles += 1; continue }
    const bytes = Buffer.byteLength(text, 'utf8')
    if (bytes > limits.maxFileBytes || totalBytes + bytes > limits.maxSourceBytes) { skippedFiles += 1; continue }
    totalBytes += bytes
    scannedFiles += 1

    const lines = text.split('\n')
    const markerIndex = lines.findIndex(line => CLOUD_ONLY_MARKER.test(line))
    if (markerIndex >= 0) {
      const found = declarations(text)
      const symbol = surfaceSymbol(file, found)
      // Only the page's own identity contributes anchors. Scanning every declaration in the
      // file would add an unrelated class (a `telemetry` const next to a cluster module) and
      // the lane would then attribute those hunks to this page.
      const classKeys = new Set<string>()
      for (const hit of scanCloudParamText(input.lexicon, symbol).hits) classKeys.add(hit.classKey)
      for (const hit of scanCloudParamText(input.lexicon, baseName(file).replace(/_/g, ' ')).hits) classKeys.add(hit.classKey)
      const symbolPattern = wordPattern(symbol)
      const modulePattern = wordPattern(pascalCase(baseName(file)))
      const mapped: string[] = []
      for (const page of mappingPages) {
        if (mapped.length >= limits.maxMappedPages) break
        const body = pageBodies.get(page)
        if (body === undefined) continue
        if (symbolPattern.test(body) || modulePattern.test(body)) mapped.push(page)
      }
      surfaces.push({
        file,
        line: markerIndex + 1,
        marker: lines[markerIndex].trim().slice(0, 160),
        symbol,
        classes: uniqueSorted(classKeys),
        mapped_pages: mapped,
        action: mapped.length > 0 ? 'already-documented' : 'new-cloud-page',
        reason: mapped.length > 0
          ? `${symbol} appears in ${mapped.join(', ')}`
          : `an explicit Zilliz Cloud-only marker has no upstream page naming ${symbol}`,
      })
    }

    // Lexicon-gap pass: identifiers the scanner does not classify yet. Bounded and reported;
    // the marker path never depends on it. A cheap vocabulary prefilter keeps a large SDK tree
    // from paying the regex scan on every line of every file.
    if (!/\b(?:cloud|zilliz|project|cluster|region|volume|telemetry|session|import)\b/i.test(text)) continue
    const seen = new Set<string>()
    for (const line of lines) {
      if (!line.trim() || /^\s*(?:\/\/|#|\*|\/\*|--)/.test(line)) continue
      for (const match of line.matchAll(/[A-Za-z_][A-Za-z0-9_]*/g)) {
        const identifier = match[0]
        if (identifier.length < 3 || seen.has(identifier)) continue
        seen.add(identifier)
        if (scanCloudParamText(input.lexicon, identifier).hits.length > 0) continue
        const gap = gaps.get(identifier) ?? { identifier, files: [], occurrences: 0 }
        gap.occurrences += 1
        if (!gap.files.includes(file)) gap.files.push(file)
        gaps.set(identifier, gap)
      }
      if (gaps.size >= limits.maxLexiconGaps * 4) break
    }
  }
  surfaces.sort((left, right) => (left.action < right.action ? -1 : left.action > right.action ? 1 : left.file < right.file ? -1 : 1))
  const lexiconGaps = [...gaps.values()]
    .sort((left, right) => right.occurrences - left.occurrences || (left.identifier < right.identifier ? -1 : 1))
    .slice(0, limits.maxLexiconGaps)
  return {
    scanned_files: scannedFiles,
    skipped_files: skippedFiles,
    truncated: skippedFiles > 0,
    candidates: surfaces.slice(0, limits.maxSurfaceCandidates),
    lexiconGaps,
  }
}

/** A double-quoted YAML scalar. Plain scalars would turn a path containing " #" into a
 * comment and a round-trip parse would silently succeed with a truncated path. */
function yamlScalar(value: string): string {
  return JSON.stringify(value)
}

function yamlList(lines: string[], indent: string, values: readonly string[]): void {
  for (const value of values) lines.push(`${indent}- ${yamlScalar(value)}`)
}

/** The deterministic v2 config for the unambiguous new-page candidates. */
export function serializeCloudSourceConfig(config: CloudSourceConfig): string {
  const lines = ['schema_version: 1', 'sources:']
  for (const source of config.sources ?? []) {
    lines.push(`  - id: ${yamlScalar(source.id)}`, `    repository: ${yamlScalar(source.repository)}`, `    track: ${yamlScalar(source.track)}`, '    paths:')
    yamlList(lines, '      ', source.paths)
  }
  lines.push('watchers:')
  for (const watcher of config.watchers) {
    lines.push(`  - name: ${yamlScalar(watcher.name)}`, `    source: ${yamlScalar(watcher.source ?? '')}`)
    if (watcher.paths !== undefined) {
      lines.push('    paths:')
      yamlList(lines, '      ', watcher.paths)
    }
    if (watcher.symbols !== undefined) {
      lines.push('    symbols:')
      yamlList(lines, '      ', watcher.symbols)
    }
    lines.push(`    discovery: ${watcher.discovery === true}`, '    cloud_pages:')
    yamlList(lines, '      ', watcher.cloud_pages)
  }
  return `${lines.join('\n')}\n`
}

function watcherNameFor(page: string): string {
  return baseName(page).replace(/([a-z0-9])([A-Z])/g, '$1-$2').replace(/[^A-Za-z0-9]+/g, '-').toLowerCase().replace(/^-|-$/g, '')
}

/**
 * Plan the config that would make the new-page candidates visible to layer 2.
 *
 * Only `new-cloud-page` surfaces take part, and surfaces are grouped by module basename so
 * `client/global_cluster.rs` and `types/global_cluster.rs` become one page and one watcher. A
 * page that exists at either upstream pin is refused (`CONFIG_SLUG_DUPLICATE` is a hard build
 * error, so a proposal that would trigger it is not a proposal). Symbols are only declared when
 * the lexicon classified them in the same files; an empty list is omitted because the parser
 * rejects `symbols: []`, and the audit reports the watcher as anchorless instead.
 */
export function planCloudSourceProposal(input: CloudDiscoveryInput, surfaces: readonly CloudDiscoverySurface[]): { proposal: CloudDiscoveryProposal | null; skipped: string | null } {
  if (input.configPresent) return { proposal: null, skipped: 'the group already declares cloud-source.yaml; discovery never rewrites an authored surface' }
  if (input.source === null) return { proposal: null, skipped: 'no source checkout was supplied' }
  const fresh = surfaces.filter(surface => surface.action === 'new-cloud-page')
  if (fresh.length === 0) return { proposal: null, skipped: 'no source surface both declares itself Cloud-only and lacks an upstream page' }

  const byModule = new Map<string, { files: Set<string>; classes: Set<string>; evidence: Map<string, string>; line: number }>()
  for (const surface of fresh) {
    const key = baseName(surface.file)
    const entry = byModule.get(key) ?? { files: new Set<string>(), classes: new Set<string>(), evidence: new Map<string, string>(), line: surface.line }
    entry.files.add(surface.file)
    for (const className of surface.classes) {
      entry.classes.add(className)
      if (!entry.evidence.has(className)) entry.evidence.set(className, `${surface.file}:${surface.line}`)
    }
    byModule.set(key, entry)
  }

  // Every identity the manual already claims, not only upstream pages: a metadata-only or
// registered cloud page with the same basename must not be shadowed by a new page either.
  const declaredPages = [
    ...input.pages,
    ...Object.keys(input.manual.cloud_pages ?? {}),
    ...Object.keys(input.manual.metadata ?? {}).filter(key => key.endsWith('.md')),
  ]
  const upstreamBasenames = new Set(declaredPages.map(page => baseName(page).toLowerCase()))
  const source = input.source
  const fallbackPin = source.pin !== undefined && /^[0-9a-f]{40}$/.test(source.pin) ? source.pin : source.sha
  const modules = [...byModule.entries()].sort(([left], [right]) => (left < right ? -1 : 1))
  const refused: string[] = []
  const watchers: CloudDiscoveryProposalWatcher[] = []
  for (const [module, entry] of modules) {
    const files = [...entry.files].sort()
    const page = proposeLogicalPage(files)
    if (input.manual.cloud_pages?.[page] !== undefined) {
      refused.push(`${page}: already registered as a cloud page`)
      continue
    }
    if (input.pagePresence(page) !== 'absent') {
      refused.push(`${page}: not proven absent from both upstream pins`)
      continue
    }
    if (upstreamBasenames.has(baseName(page).toLowerCase())) {
      refused.push(`${page}: its basename already exists in the manual or upstream, so a cloud page would collide`)
      continue
    }
    const name = watcherNameFor(page)
    if (name.length === 0 || watchers.some(watcher => watcher.name === name)) {
      refused.push(`${page}: derived watcher name ${JSON.stringify(name)} is empty or duplicated`)
      continue
    }
    const proposedPin = input.sourcePin?.(files)
    const pin = proposedPin !== undefined && /^[0-9a-f]{40}$/.test(proposedPin) ? proposedPin : fallbackPin
    // The layer-2 anchor gate probes every declared symbol at the lock pin. A bootstrap pin
    // precedes the files that carry the class, so the gate would fail closed before the first
    // diff is even attributed. Drop the symbols there and let `paths` (T2) carry the first
    // draft; a reviewer can add anchors once the files exist at a later pin.
    const bootstrap = pin !== source.sha
    watchers.push({
      name,
      page,
      files,
      symbols: bootstrap ? [] : [...entry.classes].sort((left, right) => (left < right ? -1 : 1)),
      pin,
      path_only: bootstrap,
      anchor_evidence: bootstrap
        ? {}
        : Object.fromEntries([...entry.evidence.entries()].sort(([left], [right]) => (left < right ? -1 : 1))),
    })
  }
  if (watchers.length === 0) return { proposal: null, skipped: refused.join('; ') }

  const config: CloudSourceConfig = {
    schema_version: CLOUD_SOURCE_SCHEMA_VERSION,
    sources: [{
      id: 'sdk',
      repository: source.repository,
      track: source.track,
      paths: [commonScope(watchers.flatMap(watcher => watcher.files))],
    }],
    watchers: watchers.map(watcher => ({
      name: watcher.name,
      source: 'sdk',
      paths: watcher.files,
      ...(watcher.symbols.length > 0 ? { symbols: watcher.symbols.map(className => `semantic:${className}` as const) } : {}),
      discovery: true,
      cloud_pages: [watcher.page],
    })),
  }
  const configText = serializeCloudSourceConfig(config)
  const parsedConfig = parseCloudSourceConfig(configText, { file: 'cloud-source.yaml' })
  if ('errors' in parsedConfig) return { proposal: null, skipped: `generated config does not parse: ${parsedConfig.errors.map(error => error.message).join('; ')}` }
  const lock: CloudSourceLock = {
    schema_version: CLOUD_SOURCE_SCHEMA_VERSION,
    watchers: Object.fromEntries(watchers.map(watcher => [watcher.name, { commit: watcher.pin }])),
  }
  const lockText = serializeCloudSourceLock(lock)
  const parsedLock = parseCloudSourceLock(lockText, { file: 'cloud-source.lock.yaml' })
  if ('errors' in parsedLock) return { proposal: null, skipped: `generated lock does not parse: ${parsedLock.errors.map(error => error.message).join('; ')}` }
  const shape = validateCloudSourceLockShape(parsedConfig.config, parsedLock.lock, { file: 'cloud-source.lock.yaml' })
  if (shape.length > 0) return { proposal: null, skipped: `generated lock does not match the config: ${shape.map(error => error.message).join('; ')}` }
  try {
    resolveCloudSourceWatches(parsedConfig.config)
  } catch (error) {
    return { proposal: null, skipped: `generated config does not resolve: ${error instanceof Error ? error.message : String(error)}` }
  }
  return {
    proposal: { config: parsedConfig.config, configText, lock: parsedLock.lock, lockText, watchers },
    skipped: refused.length > 0 ? refused.join('; ') : null,
  }
}

/**
 * Run the whole discovery over the supplied material. Pure: identical inputs produce identical
 * output, and no callback is allowed to write (the CLI hashes the group before and after).
 */
export function discoverCloudSurfaces(input: CloudDiscoveryInput): CloudDiscoveryReport {
  const limits = limitsOf(input)
  const bodies = new Map<string, string | undefined>()
  const pages = scanPages(input, limits, bodies)
  const surfaces = scanSurfaces(input, limits)
  const planned = planCloudSourceProposal(input, surfaces.candidates)
  const notes: string[] = []
  if (input.source === null) notes.push('no source checkout was supplied; only local page prose was scanned')
  else notes.push('the source ref is unpinned: cloud-source.lock.yaml does not exist yet, so the report records the exact commit')
  if (input.configPresent) notes.push('cloud-source.yaml exists; discovery reports but never rewrites it')
  if (surfaces.truncated) notes.push('the source scan hit its file/byte cap; the report is not an all-clear')
  if (planned.proposal?.watchers.some(watcher => watcher.pin !== input.source?.sha)) {
    notes.push('a watcher pin precedes the scanned head so the first refresh sees the files that introduced the surface; those watchers are path-only (symbols omitted) because the layer-2 anchor gate probes at the pin')
  }
  const exited = exitedDeliveryNote(input.cloudState)
  if (exited !== null) notes.push(exited)
  return {
    kind: CLOUD_DISCOVERY_KIND,
    schema_version: CLOUD_DISCOVERY_SCHEMA_VERSION,
    read_only: true,
    group: input.group,
    config_present: input.configPresent,
    source: input.source,
    pages,
    surfaces: {
      scanned_files: surfaces.scanned_files,
      skipped_files: surfaces.skipped_files,
      truncated: surfaces.truncated,
      candidates: surfaces.candidates,
    },
    lexicon_gaps: surfaces.lexiconGaps,
    proposal: exited !== null ? null : planned.proposal,
    proposal_skipped: exited !== null
      ? (planned.skipped === null ? exited : `${planned.skipped}; ${exited}`)
      : planned.skipped,
    notes,
  }
}

function table(headers: readonly string[], rows: readonly (readonly string[])[]): string[] {
  if (rows.length === 0) return ['(none)', '']
  const lines = [`| ${headers.join(' | ')} |`, `| ${headers.map(() => '---').join(' | ')} |`]
  for (const row of rows) lines.push(`| ${row.map(cell => String(cell).replace(/\|/g, '\\|')).join(' | ')} |`)
  return [...lines, '']
}

/** The operator-facing report. The JSON is the contract; this is the review surface. */
export function renderCloudDiscoveryMarkdown(report: CloudDiscoveryReport): string {
  const lines = [
    `# Cloud discovery: ${report.group}`,
    '',
    `Read-only report. Source: ${report.source === null ? '(none)' : `${report.source.repository} \`${report.source.track}\` @ \`${report.source.sha.slice(0, 12)}\` (unpinned)`}`,
    `Configured cloud-source surface: ${report.config_present ? 'yes (report only)' : 'no'}`,
    '',
    '## Page candidates',
    '',
    'Upstream pages (or manual metadata) whose prose the cloud lexicon recognizes but that no transform, exclusion or cloud page owns.',
    '',
    ...table(['page', 'presence', 'classes'], report.pages.candidates.map(candidate => [candidate.page, candidate.presence, candidate.classes.join(', ')])),
    '## Source surfaces',
    '',
    'SDK files that declare themselves `Zilliz Cloud only`. `new-cloud-page` is the only action that can enter a config proposal.',
    '',
    ...table(['file:line', 'symbol', 'classes', 'mapped pages', 'action'],
      report.surfaces.candidates.map(surface => [
        `${surface.file}:${surface.line}`,
        surface.symbol,
        surface.classes.join(', '),
        surface.mapped_pages.join(', ') || '(none)',
        surface.action,
      ])),
    '## Lexicon gaps',
    '',
    'Identifiers the scanner does not classify yet; a human may extend `cloud-param-lexicon.yaml`.',
    '',
    ...table(['identifier', 'occurrences', 'files'], report.lexicon_gaps.map(gap => [gap.identifier, String(gap.occurrences), gap.files.slice(0, 3).join(', ')])),
    '## Proposed config',
    '',
  ]
  if (report.proposal === null) {
    lines.push(`No config proposal: ${report.proposal_skipped ?? 'nothing actionable'}.`, '')
  } else {
    lines.push('This PR would add two new files and nothing else. Merging declares the surface; layer 2 still drafts the page and a human registers it (D4).', '')
    lines.push('```yaml', report.proposal.configText.trimEnd(), '```', '')
    lines.push('```yaml', report.proposal.lockText.trimEnd(), '```', '')
    const bootstrapPins = [...new Set(report.proposal.watchers.map(watcher => watcher.pin).filter(pin => pin !== report.source?.sha))]
    if (bootstrapPins.length > 0) {
      lines.push(`Bootstrap pin(s): ${bootstrapPins.map(pin => `\`${pin.slice(0, 12)}\``).join(', ')} — the first refresh sees the files that introduced the surface, not an empty range. These watchers omit \`symbols\`: the layer-2 anchor gate probes at the pin, where the files do not exist yet, so the first draft is attributed by \`paths\` (T2).`, '')
    }
    lines.push('Anchor evidence:', '')
    for (const watcher of report.proposal.watchers) {
      lines.push(`- \`${watcher.name}\` → \`${watcher.page}\``)
      if (watcher.path_only) lines.push('    - path-only: symbols omitted because the bootstrap pin precedes the files')
      for (const [className, evidence] of Object.entries(watcher.anchor_evidence)) lines.push(`    - semantic:${className} at ${evidence}`)
    }
    lines.push('')
  }
  if (report.notes.length > 0) {
    lines.push('## Notes', '')
    for (const note of report.notes) lines.push(`- ${note}`)
    lines.push('')
  }
  return `${lines.join('\n')}\n`
}