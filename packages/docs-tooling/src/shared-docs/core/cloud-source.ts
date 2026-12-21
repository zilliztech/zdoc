import type { ConfigResult, DiagnosticContext, ManualConfig, SharedDocsError } from './types'
import { manualPageIdentity } from './manual-page-identity'
import { CLOUD_PARAM_LEXICON_FILE, isSemanticAnchor, semanticAnchorKey, type SemanticAnchor } from './cloud-param-lexicon'
import { anyGlobMatches, literalGlobPrefix } from './path-glob'
import { ConfigValidation, diagnostic, isBranchName, isCommit, isRepositoryPath, parseYaml } from './yaml'

/**
 * Cloud-source watch configuration (design 12 / CA-WP4, upgraded by CA-WP9).
 *
 * A manual-layout group publishes two kinds of pages: pages mirrored from an upstream docs
 * repository, and `cloud_pages` that exist only on Zilliz Cloud. The second kind has no
 * upstream prose to diff, so its truth lives in an SDK source repository — `milvus-sdk-node`
 * for node, `milvus-sdk-rust` for rust, and whatever the next SDK calls itself.
 *
 * `shared-docs/<group>/cloud-source.yaml` (author-owned) declares what source code feeds which
 * cloud pages. It is deliberately language-agnostic: a scope selects files with Git pathspec
 * globs, so adding a new SDK never needs a parser, an AST walk, or a new field.
 *
 * Two generations are readable, and the second is the one new groups should write:
 *
 * ```yaml
 * # v2 (CA-WP9): scope, page binding and attribution are separate.
 * sources:
 *   - id: sdk
 *     repository: milvus-io/milvus-sdk-node
 *     track: main
 *     paths:
 *       - milvus/bulkwriter/**        # scope: what the diff is taken over
 * watchers:
 *   - name: volume-manager
 *     source: sdk                     # the scope above
 *     paths: [milvus/bulkwriter/VolumeManager.ts]   # optional page-level narrowing
 *     symbols: [semantic:volume]      # T0 anchors
 *     discovery: true                 # T1 heuristic discovery
 *     cloud_pages: [Volume/VolumeManager.md]
 *
 * # v1 (unchanged, still read): the watcher carries its own repository/track/globs.
 * watchers:
 *   - name: node
 *     repository: milvus-io/milvus-sdk-node
 *     track: v3.0.x
 *     source_globs: [src/**]          # Git pathspec globs; `**` spans directories
 *     cloud_pages: [Volume/VolumeManager.md]
 * ```
 *
 * The v1 file-glob watcher has two known defects that CA-WP9 exists to fix: any file in the
 * watcher makes *every* page of that watcher a candidate (coarse), and a cloud parameter in a
 * file outside the globs is never seen at all (blind). The v2 split fixes both — the diff is
 * taken over the *source* scope, and each page receives only the hunks that actually hit it,
 * through its semantic anchors (T0), heuristic discovery (T1) or its own paths (T2).
 *
 * `track` names a branch unless the watcher says `track_kind: tag`, in which case it names a
 * tag. The distinction is explicit because a branch and a tag may share a name: if the
 * adapter silently fell back to a same-named tag after a branch was deleted, the watcher
 * would be pinned to a frozen tree and report "up to date" forever.
 *
 * Tool-owned lock, `shared-docs/<group>/cloud-source.lock.yaml`, pinning the commit each
 * watcher was last reviewed at. Only the staging/install step writes it; a watcher whose
 * pages were not all installed keeps its reviewed `commit` and records the unattempted range
 * under an optional `pending` block, so the next run retries from `pending.from` instead of
 * silently dropping the range (design D5 option A):
 *
 * ```yaml
 * schema_version: 1
 * watchers:
 *   node:
 *     commit: a0fa765e1fccfadc52d1edf7d59d766d9074b7f7
 *     verified_at: 2026-12-04
 *     pending:
 *       from: a0fa765e1fccfadc52d1edf7d59d766d9074b7f7
 *       to: b0fa765e1fccfadc52d1edf7d59d766d9074b7f7
 *       proposal_id: cp-example-deadbeef
 *       reason: not_staged
 * ```
 *
 * `pending` is optional and lives inside the lock so it commits atomically with the per-watcher
 * pins; a lock written before the field existed reads as having no pending range. The serializer
 * is canonical (stable watcher and field order) and omits `pending` entirely when clear.
 *
 * The lock key stays the *watcher* name even when several watchers share one source, because
 * the staging script (#1729) and the refresh workflow advance a pin per watcher and the
 * contract must not change under them. A source-level pin (one commit per `sources[]` entry)
 * is the natural next step, but it is a lock-schema change: defer it to its own work package
 * instead of widening this one.
 */

export const CLOUD_SOURCE_SCHEMA_VERSION = 1
export const CLOUD_SOURCE_CONFIG_FILE = 'cloud-source.yaml'
export const CLOUD_SOURCE_LOCK_FILE = 'cloud-source.lock.yaml'

/** Repository-relative root of the REST OpenAPI fragments a watcher may cite. */
export const REST_OPENAPI_ROOT = 'packages/docs-tooling/src/reference/rest/meta/openapi'

/**
 * One watched source: repository, tracked ref and the path scope its diff is taken over.
 *
 * The scope is where the *watch* lives. Page bindings narrow it through a watcher's `paths`,
 * but a change anywhere in the scope is considered: a page is a candidate because a hunk hit
 * it, never because some file it does not describe changed.
 */
export interface CloudSourceSource {
  /** Stable source identity; watchers reference it. */
  id: string
  /** Upstream source repository as `owner/repo` (informational; the caller supplies a checkout). */
  repository: string
  /** Branch or tag the source follows. */
  track: string
  /** What `track` names; defaults to `branch`. */
  track_kind?: CloudSourceTrackKind
  /** Repository-relative Git pathspecs (`:(glob)` semantics) selecting the watched files. */
  paths: string[]
}

export interface CloudSourceWatcher {
  /** Stable watcher identity; also the lock key, so renames are a breaking change. */
  name: string
  /** v1: the repository the watcher follows. Required when the config declares no `sources`. */
  repository?: string
  /** v1: the branch or tag the watcher follows. Required when the config declares no `sources`. */
  track?: string
  /** What `track` names. Defaults to `branch`, so a config written before tags were supported
   * keeps its meaning. Never inferred from a missing branch, because that would hide a deleted
   * branch behind a frozen tree. */
  track_kind?: CloudSourceTrackKind
  /** v2: the `sources[]` entry that supplies repository, track and scope. */
  source?: string
  /** v1: the repository-relative Git pathspecs selecting the watched files. */
  source_globs?: string[]
  /**
   * v2: optional page-level narrowing. A hunk outside these paths cannot be attributed to this
   * page through T2, and T1 discovery ignores it; T0 still wins, because a semantic anchor the
   * page declares is stronger evidence than a path list. Every entry must stay inside the
   * source scope, so a typo cannot silently widen the watch.
   */
  paths?: string[]
  /** `semantic:<key>` anchors whose matching hunks are attributed to this page (T0). */
  symbols?: SemanticAnchor[]
  /**
   * Whether T1 may propose unknown cloud-looking identifiers for this page. Defaults to true
   * in v2: discovery is how a parameter that is not in the lexicon yet is still noticed. It
   * never writes configuration — findings go to the run artifact as proposals.
   */
  discovery?: boolean
  /** Logical page paths relative to `manual.yaml` `source.dir`. A page the manual does not
   * publish yet is still watched: the drafting stage proposes it and marks it for a human to
   * register, exactly like an existing page but with `new_page: true`. */
  cloud_pages: string[]
}

export type CloudSourceTrackKind = 'branch' | 'tag'

export interface CloudSourceConfig {
  schema_version: typeof CLOUD_SOURCE_SCHEMA_VERSION
  /** Local OpenAPI fragments that document the same cloud capability as the watched pages. */
  rest_openapi_refs?: string[]
  /** v2 only. When present, every watcher names one of these instead of carrying its own. */
  sources?: CloudSourceSource[]
  watchers: CloudSourceWatcher[]
}

/**
 * The unattempted range a watcher still owes after a partial install. `from` is the effective
 * pin the next run must diff from and `to` is the head observed when the range stayed pending.
 * `proposal_id` and `reason` are optional traceability fields.
 */
export interface CloudSourcePendingRange {
  from: string
  to: string
  proposal_id?: string
  reason?: string
}

/** One tool-owned pin. `verified_at` only records when a human last confirmed the commit. */
export interface CloudSourceLockEntry {
  commit: string
  verified_at?: string
  pending?: CloudSourcePendingRange
}

export interface CloudSourceLock {
  schema_version: typeof CLOUD_SOURCE_SCHEMA_VERSION
  /** Watcher name → its reviewed commit (and optional pending retry range). */
  watchers: Record<string, CloudSourceLockEntry>
}

/** The commit a diff must start from for one watcher: its pending range wins over `commit`. */
export function effectiveCloudSourcePin(entry: CloudSourceLockEntry): string {
  return entry.pending?.from ?? entry.commit
}

/**
 * One watcher resolved against its source: the facts the adapter needs, with no optional
 * fields left for a caller to guess. `scopes` is what the diff is taken over (the source's
 * paths in v2, the watcher's own globs in v1); `paths` is the page-level narrowing.
 */
export interface ResolvedCloudSourceWatch {
  watcher: CloudSourceWatcher
  sourceId: string
  repository: string
  track: string
  trackKind: CloudSourceTrackKind
  /** Git pathspecs the diff is taken over. */
  scopes: string[]
  /** Page-level narrowing; empty means "the whole scope". */
  paths: string[]
  symbols: SemanticAnchor[]
  discovery: boolean
  /** True when the watcher carried its own repository/globs (v1). */
  legacy: boolean
}

export type CloudSourceConfigResult = ConfigResult<CloudSourceConfig>
/** Mirrors `LockResult`: the parsed lock lives under `lock`, matching `parseLock`. */
export type CloudSourceLockResult = { lock: CloudSourceLock } | { errors: SharedDocsError[] }

const DATE = /^\d{4}-\d{2}-\d{2}$/

/** The one watcher-name rule: the parser, the lock-shape check and head planning all use it,
 * so a name that reaches a lock is always one the parser would accept back. */
const WATCHER_NAME = /^[a-z0-9][a-z0-9-]*$/
function isWatcherName(value: unknown): value is string {
  return typeof value === 'string' && WATCHER_NAME.test(value)
}

/** A shape check alone accepts `2026-13-40`; the lock's `verified_at` must be a real date. */
function isCalendarDate(value: unknown): value is string {
  if (typeof value !== 'string' || !DATE.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
}

/** A source id follows the watcher-name rule: it is referenced from YAML and a lock key in the
 * future source-level pin, so the two must agree on what a stable identity looks like. */
function isSourceId(value: unknown): value is string {
  return typeof value === 'string' && WATCHER_NAME.test(value)
}

const fail = (code: string, message: string, context: DiagnosticContext, line = 1): SharedDocsError =>
  diagnostic(code, message, context, line)

/** A source glob is a Git pathspec, not a repository path: it may contain wildcards and
 * `**`, but it must still stay inside the repository and must not smuggle option syntax or
 * an explicit pathspec magic prefix (`:(top)` / `:!`), which would silently broaden the
 * selection beyond what the author declared.
 *
 * Interior spaces stay legal — a watch over `src/my module.ts` is a typo, not a widening —
 * but surrounding whitespace is rejected: Git would treat it as part of the pattern and the
 * glob would match nothing, which reads as "no drift" instead of "misconfigured". */
export function isSourceGlob(value: string): boolean {
  if (typeof value !== 'string' || !value.trim()) return false
  if (value !== value.trim()) return false
  if (/[\\:\x00-\x1f\x7f]/.test(value)) return false
  if (value.startsWith('-') || value.startsWith(':') || value.startsWith('/')) return false
  return value.split('/').every(part => part !== '' && part !== '.' && part !== '..')
}

/** `owner/repo`, optionally with a `.git` suffix; a URL or a path is a configuration bug
 * because the adapter is handed a checkout and never clones. */
export function isRepositorySlug(value: string): boolean {
  return /^[A-Za-z0-9](?:[A-Za-z0-9._-]*[A-Za-z0-9])?\/[A-Za-z0-9](?:[A-Za-z0-9._-]*[A-Za-z0-9])?(?:\.git)?$/.test(value)
}

/** `rest_openapi_refs` entries are repository paths under the fragment root. */
function checkOpenApiRef(ref: string): boolean {
  if (!isRepositoryPath(ref)) return false
  if (!ref.startsWith(`${REST_OPENAPI_ROOT}/`)) return false
  return ref.endsWith('.json')
}

/** The glob list a source or a watcher declares. Shared so both report the same diagnostics. */
function checkGlobs(globs: unknown, check: ConfigValidation, path: (string | number)[], label: string): boolean {
  if (!Array.isArray(globs) || globs.length === 0) {
    check.error(path, `${label} must be a nonempty list`, 'CLOUD_SOURCE_GLOB_INVALID')
    return false
  }
  let valid = true
  for (const [index, glob] of globs.entries()) {
    if (!isSourceGlob(glob as string)) {
      check.error([...path, index],
        `${label} entries must be repository-relative pathspecs without traversal or option syntax`,
        'CLOUD_SOURCE_GLOB_INVALID')
      valid = false
    }
  }
  return valid
}

/**
 * Is one page-level `paths` entry inside a declared scope?
 *
 * A literal path is covered when a scope glob selects it. A wildcard entry is covered only by
 * an identical glob or by a scope that is the same subtree (`prefix/**`), never by a scope
 * that merely overlaps: narrowing a watch is a restriction, and a mistake there must fail at
 * parse time instead of quietly broadening what a page may be attributed.
 */
export function isPagePathCovered(scope: readonly string[], path: string): boolean {
  if (!/[*?]/.test(path)) return anyGlobMatches(scope, path)
  const prefix = literalGlobPrefix(path)
  return scope.some(pattern => {
    if (pattern === path) return true
    if (!pattern.endsWith('/**')) return false
    const scopePrefix = pattern.slice(0, -'/**'.length) + '/'
    return prefix === scopePrefix || prefix.startsWith(scopePrefix)
  })
}

export function parseCloudSourceConfig(text: string | undefined, context: DiagnosticContext = {}): CloudSourceConfigResult {
  const location = { file: CLOUD_SOURCE_CONFIG_FILE, channel: 'both' as const, ...context }
  if (text === undefined) return { errors: [fail('CLOUD_SOURCE_CONFIG_MISSING', `Missing ${CLOUD_SOURCE_CONFIG_FILE}`, location)] }
  const parsed = parseYaml(text, 'CLOUD_SOURCE_SYNTAX', location)
  if ('errors' in parsed) return parsed
  const check = new ConfigValidation(parsed.document, location, 'CLOUD_SOURCE_FIELD_UNKNOWN', 'CLOUD_SOURCE_FIELD_MISSING')
  const value = parsed.document.value
  if (check.object(value, [], ['schema_version', 'rest_openapi_refs', 'sources', 'watchers'], ['schema_version', 'watchers'])) {
    if ('schema_version' in value && value.schema_version !== CLOUD_SOURCE_SCHEMA_VERSION) {
      check.error(['schema_version'], `Unsupported schema_version; expected ${CLOUD_SOURCE_SCHEMA_VERSION}`, 'CLOUD_SOURCE_SCHEMA_VERSION')
    }
    if ('rest_openapi_refs' in value) {
      const refs = value.rest_openapi_refs
      if (!Array.isArray(refs) || refs.length === 0) check.error(['rest_openapi_refs'], 'rest_openapi_refs must be a nonempty list', 'CLOUD_SOURCE_REF_INVALID')
      else refs.forEach((ref, index) => {
        if (typeof ref !== 'string' || !checkOpenApiRef(ref)) {
          check.error(['rest_openapi_refs', index],
            `rest_openapi_refs entries must be JSON files under ${REST_OPENAPI_ROOT}/ without traversal`, 'CLOUD_SOURCE_REF_INVALID')
        }
      })
      const duplicates = new Set<string>()
      const seen = new Set<string>()
      if (Array.isArray(refs)) for (const ref of refs as unknown[]) if (typeof ref === 'string') {
        if (seen.has(ref)) duplicates.add(ref)
        seen.add(ref)
      }
      for (const ref of [...duplicates].sort()) {
        check.error(['rest_openapi_refs'], `Duplicate rest_openapi_refs entry: ${ref}`, 'CLOUD_SOURCE_REF_INVALID')
      }
    }
    // v2 sources. Presence of the key — even an empty list — selects the v2 contract, so a
    // watcher that still carries `repository`/`source_globs` is reported instead of silently
    // read as v1 (which would double the watch and hide the mistake).
    const hasSources = 'sources' in value
    const sourceIds = new Set<string>()
    if (hasSources) {
      const sources = value.sources
      if (!Array.isArray(sources) || sources.length === 0) {
        check.error(['sources'], 'sources must be a nonempty list', 'CLOUD_SOURCE_SOURCE_INVALID')
      } else sources.forEach((entry, index) => {
        const path = ['sources', index]
        if (!check.object(entry, path, ['id', 'repository', 'track', 'track_kind', 'paths'],
          ['id', 'repository', 'track', 'paths'])) return
        if ('id' in entry) {
          if (!check.string(entry.id, [...path, 'id'])) return
          if (!isSourceId(entry.id)) {
            check.error([...path, 'id'], 'source id must be lowercase letters, digits, and hyphens', 'CLOUD_SOURCE_SOURCE_INVALID')
          } else if (sourceIds.has(entry.id)) {
            check.error([...path, 'id'], `Duplicate source id: ${entry.id}`, 'CLOUD_SOURCE_SOURCE_DUPLICATE')
          } else sourceIds.add(entry.id)
        }
        if ('repository' in entry && check.string(entry.repository, [...path, 'repository']) && !isRepositorySlug(entry.repository)) {
          check.error([...path, 'repository'], 'repository must be an owner/repo slug', 'CLOUD_SOURCE_SOURCE_INVALID')
        }
        if ('track' in entry && check.string(entry.track, [...path, 'track']) && !isBranchName(entry.track)) {
          check.error([...path, 'track'], 'track must name a Git branch or tag without revision syntax', 'CLOUD_SOURCE_SOURCE_INVALID')
        }
        if ('track_kind' in entry && entry.track_kind !== 'branch' && entry.track_kind !== 'tag') {
          check.error([...path, 'track_kind'], 'track_kind must be branch or tag', 'CLOUD_SOURCE_SOURCE_INVALID')
        }
        if ('paths' in entry) checkGlobs(entry.paths, check, [...path, 'paths'], 'sources.paths')
      })
    }
    if ('watchers' in value) {
      const watchers = value.watchers
      if (!Array.isArray(watchers) || watchers.length === 0) {
        check.error(['watchers'], 'watchers must be a nonempty list', 'CLOUD_SOURCE_WATCHER_INVALID')
      } else {
        const names = new Set<string>()
        const declaredSources = new Map<string, string[]>()
        if (hasSources && Array.isArray(value.sources)) {
          for (const entry of value.sources as Record<string, unknown>[]) {
            if (entry && typeof entry === 'object' && typeof entry.id === 'string' && Array.isArray(entry.paths)) {
              declaredSources.set(entry.id, entry.paths as string[])
            }
          }
        }
        watchers.forEach((entry, index) => {
          const path = ['watchers', index]
          if (!check.object(entry, path,
            ['name', 'source', 'repository', 'track', 'track_kind', 'paths', 'source_globs', 'symbols', 'discovery', 'cloud_pages'],
            ['name', 'cloud_pages'])) return
          if ('name' in entry && check.string(entry.name, [...path, 'name'])) {
            if (!isWatcherName(entry.name)) {
              check.error([...path, 'name'], 'watcher name must be lowercase letters, digits, and hyphens', 'CLOUD_SOURCE_WATCHER_INVALID')
            } else if (names.has(entry.name)) {
              check.error([...path, 'name'], `Duplicate watcher name: ${entry.name}`, 'CLOUD_SOURCE_WATCHER_DUPLICATE')
            } else names.add(entry.name)
          }
          // The two generations are exclusive. Mixing them would make "which repository and
          // which scope is this watcher really watching?" ambiguous, so it is refused.
          let scope: string[] | undefined
          if (hasSources) {
            for (const field of ['repository', 'track', 'track_kind', 'source_globs'] as const) {
              if (field in entry) {
                check.error([...path, field],
                  `${field} is not allowed when sources[] is declared; name a source instead`,
                  'CLOUD_SOURCE_WATCHER_INVALID')
              }
            }
            if (!('source' in entry)) {
              check.error(path, `Missing required field: watchers.${index}.source`, 'CLOUD_SOURCE_FIELD_MISSING')
            } else if (check.string(entry.source, [...path, 'source'])) {
              if (!declaredSources.has(entry.source)) {
                check.error([...path, 'source'], `source ${entry.source} is not declared in sources[]`, 'CLOUD_SOURCE_SOURCE_UNKNOWN')
              } else scope = declaredSources.get(entry.source)
            }
          } else {
            if ('source' in entry) {
              check.error([...path, 'source'], 'source requires a sources[] list; declare the source first',
                'CLOUD_SOURCE_WATCHER_INVALID')
            }
            // The v1 contract is unchanged: a watcher without `sources[]` carries all three
            // of repository, track and source_globs itself.
            for (const field of ['repository', 'track', 'source_globs'] as const) {
              if (!(field in entry)) {
                check.error(path, `Missing required field: watchers.${index}.${field}`, 'CLOUD_SOURCE_FIELD_MISSING')
              }
            }
            if ('repository' in entry && check.string(entry.repository, [...path, 'repository']) && !isRepositorySlug(entry.repository)) {
              check.error([...path, 'repository'], 'repository must be an owner/repo slug', 'CLOUD_SOURCE_WATCHER_INVALID')
            }
            if ('track' in entry && check.string(entry.track, [...path, 'track']) && !isBranchName(entry.track)) {
              check.error([...path, 'track'], 'track must name a Git branch or tag without revision syntax', 'CLOUD_SOURCE_WATCHER_INVALID')
            }
            if ('source_globs' in entry && checkGlobs(entry.source_globs, check, [...path, 'source_globs'], 'source_globs')) {
              scope = entry.source_globs as string[]
            }
          }
          if ('track_kind' in entry && entry.track_kind !== 'branch' && entry.track_kind !== 'tag') {
            check.error([...path, 'track_kind'], 'track_kind must be branch or tag', 'CLOUD_SOURCE_WATCHER_INVALID')
          }
          if ('paths' in entry) {
            const pathsValid = checkGlobs(entry.paths, check, [...path, 'paths'], 'paths')
            if (pathsValid && scope !== undefined) {
              for (const [pathIndex, pagePath] of (entry.paths as string[]).entries()) {
                if (!isPagePathCovered(scope, pagePath)) {
                  check.error([...path, 'paths', pathIndex],
                    `watchers.${index}.paths entry ${pagePath} is outside the declared scope; narrowing may not widen the watch`,
                    'CLOUD_SOURCE_GLOB_INVALID')
                }
              }
            }
          }
          if ('symbols' in entry) {
            const symbols = entry.symbols
            if (!Array.isArray(symbols) || symbols.length === 0) {
              check.error([...path, 'symbols'], 'symbols must be a nonempty list of semantic:<key> anchors', 'CLOUD_SOURCE_SYMBOL_INVALID')
            } else {
              const declared = new Set<string>()
              for (const [symbolIndex, symbol] of symbols.entries()) {
                if (!isSemanticAnchor(symbol)) {
                  check.error([...path, 'symbols', symbolIndex],
                    'symbols entries must be semantic:<key> anchors with a lowercase token key', 'CLOUD_SOURCE_SYMBOL_INVALID')
                  continue
                }
                if (declared.has(symbol)) {
                  check.error([...path, 'symbols', symbolIndex], `Duplicate semantic anchor: ${symbol}`, 'CLOUD_SOURCE_SYMBOL_INVALID')
                }
                declared.add(symbol)
              }
            }
          }
          if ('discovery' in entry && typeof entry.discovery !== 'boolean') {
            check.error([...path, 'discovery'], 'discovery must be a boolean', 'CLOUD_SOURCE_WATCHER_INVALID')
          }
          if ('cloud_pages' in entry) {
            const pages = entry.cloud_pages
            if (!Array.isArray(pages) || pages.length === 0) {
              check.error([...path, 'cloud_pages'], 'cloud_pages must be a nonempty list', 'CLOUD_SOURCE_PAGE_INVALID')
            } else {
              const declared = new Set<string>()
              pages.forEach((page, pageIndex) => {
                if (typeof page !== 'string' || !page.endsWith('.md') || !isRepositoryPath(page)) {
                  check.error([...path, 'cloud_pages', pageIndex], 'cloud_pages entries must be .md page paths without traversal', 'CLOUD_SOURCE_PAGE_INVALID')
                  return
                }
                if (declared.has(page)) check.error([...path, 'cloud_pages', pageIndex], `Duplicate cloud page in one watcher: ${page}`, 'CLOUD_SOURCE_PAGE_INVALID')
                declared.add(page)
              })
            }
          }
        })
      }
    }
  }
  return check.errors.length ? { errors: check.errors } : { config: value as unknown as CloudSourceConfig }
}

/**
 * Resolve every watcher against its source (or its own v1 fields).
 *
 * Called by the adapter and the audit instead of reading `watcher.repository` directly: after
 * resolution there is exactly one answer per field, and a v2 watcher cannot be mistaken for a
 * repository name. A `{config}` result has already passed the parser, so a missing source here
 * is a caller bug and is refused rather than defaulted.
 */
export function resolveCloudSourceWatches(config: CloudSourceConfig): ResolvedCloudSourceWatch[] {
  const sources = new Map((config.sources ?? []).map(source => [source.id, source]))
  return config.watchers.map(watcher => {
    if (watcher.source !== undefined) {
      const source = sources.get(watcher.source)
      if (!source) throw new Error(`Watcher ${watcher.name} names unknown source ${watcher.source}`)
      return {
        watcher,
        sourceId: source.id,
        repository: source.repository,
        track: source.track,
        trackKind: source.track_kind ?? 'branch',
        scopes: [...source.paths],
        paths: [...(watcher.paths ?? [])],
        symbols: [...(watcher.symbols ?? [])],
        discovery: watcher.discovery ?? true,
        legacy: false,
      }
    }
    if (watcher.repository === undefined || watcher.track === undefined || watcher.source_globs === undefined) {
      throw new Error(`Watcher ${watcher.name} declares neither a source nor repository/track/source_globs`)
    }
    return {
      watcher,
      sourceId: `watcher:${watcher.name}`,
      repository: watcher.repository,
      track: watcher.track,
      trackKind: watcher.track_kind ?? 'branch',
      scopes: [...watcher.source_globs],
      paths: [...(watcher.paths ?? [])],
      symbols: [...(watcher.symbols ?? [])],
      discovery: watcher.discovery ?? false,
      legacy: true,
    }
  })
}

/** The semantic classes a group binds, in declaration order, keyed by class. */
export function declaredSemanticClasses(config: CloudSourceConfig): Map<string, SemanticAnchor[]> {
  const bindings = new Map<string, SemanticAnchor[]>()
  for (const watcher of config.watchers) {
    for (const anchor of watcher.symbols ?? []) {
      const key = semanticAnchorKey(anchor)
      const list = bindings.get(key) ?? []
      list.push(anchor)
      bindings.set(key, list)
    }
  }
  return bindings
}

// ---------------------------------------------------------------------------------------
// Anchor gates
// ---------------------------------------------------------------------------------------

/**
 * One declared anchor resolved against the pin tree by an adapter that can run Git.
 *
 * `via` records *how* the key was found, because "the lexicon key exists somewhere" is not
 * enough to trust an anchor:
 *
 *   - `word`: a word-exact `git grep -w` hit — the strongest evidence;
 *   - `normalized`: a `git grep` hit whose line contains an identifier that normalizes to the
 *     key (`storageIntegrationId` for `integration`, `projectId` for `project`). Concatenated
 *     spellings are the norm in real SDK code, so this is a legitimate hit, but a reviewer
 *     should be able to tell the two cases apart;
 *   - `missing`: nothing in the tree carried the class. The anchor is dead.
 */
export interface CloudSourceAnchorProbe {
  watcher: string
  page: string
  anchor: SemanticAnchor
  classKey: string
  via: 'word' | 'normalized' | 'missing'
  /** `path:line` of the first occurrence, for the audit report. */
  evidence?: string
}

/**
 * Every declared anchor must be found at the pin.
 *
 * A dead anchor is not cosmetic: the page would keep declaring a semantic it no longer
 * watches, so T0 would silently stop matching and the page would look "up to date" forever.
 * This is why the check fails the run (`CLOUD_SOURCE_SYMBOL_NOT_FOUND`) instead of warning.
 *
 * The probe is supplied by the adapter (recall that core never runs Git) and must cover every
 * declared anchor exactly once; a missing probe is itself a bug and is reported as a dead
 * anchor rather than treated as found.
 */
export function validateCloudSourceAnchors(probes: readonly CloudSourceAnchorProbe[],
  context: DiagnosticContext = {}): SharedDocsError[] {
  const location = { file: CLOUD_SOURCE_CONFIG_FILE, channel: 'both' as const, ...context }
  return probes
    .filter(probe => probe.via === 'missing')
    .map(probe => fail('CLOUD_SOURCE_SYMBOL_NOT_FOUND',
      `Watcher ${probe.watcher} binds ${probe.anchor} for ${probe.page}, but no identifier of that class exists at the pin`,
      location))
}

/** The plan a caller needs before it can probe anything: every distinct anchor with the pages
 * and watchers that declare it, so one grep answers all of them. */
export interface CloudSourceAnchorRequest {
  anchor: SemanticAnchor
  classKey: string
  watchers: { watcher: string; page: string }[]
}

export function planCloudSourceAnchorProbes(config: CloudSourceConfig): CloudSourceAnchorRequest[] {
  const planned = new Map<string, CloudSourceAnchorRequest>()
  for (const watcher of config.watchers) {
    for (const anchor of watcher.symbols ?? []) {
      const existing = planned.get(anchor) ?? { anchor, classKey: semanticAnchorKey(anchor), watchers: [] }
      for (const page of watcher.cloud_pages) {
        if (!existing.watchers.some(entry => entry.watcher === watcher.name && entry.page === page)) {
          existing.watchers.push({ watcher: watcher.name, page })
        }
      }
      planned.set(anchor, existing)
    }
  }
  return [...planned.values()].sort((left, right) => (left.anchor < right.anchor ? -1 : left.anchor > right.anchor ? 1 : 0))
}

/**
 * A `semantic:` anchor whose class the lexicon does not define can never match anything, so it
 * is refused before the model is asked to write. Separate from the existence gate: "the class
 * is not in the lexicon" (a typo or a stale class name) and "the class exists but the SDK tree
 * has no occurrence" (a dead anchor) are different fixes.
 */
export function validateCloudSourceAnchorKeys(config: CloudSourceConfig, knownClasses: ReadonlySet<string>,
  context: DiagnosticContext = {}): SharedDocsError[] {
  const location = { file: CLOUD_SOURCE_CONFIG_FILE, channel: 'both' as const, ...context }
  const errors: SharedDocsError[] = []
  for (const request of planCloudSourceAnchorProbes(config)) {
    if (!knownClasses.has(request.classKey)) {
      errors.push(fail('CLOUD_SOURCE_SYMBOL_UNKNOWN',
        `${request.anchor} names no class in ${CLOUD_PARAM_LEXICON_FILE} (known: ${[...knownClasses].sort().join(', ')})`,
        location))
    }
  }
  return errors
}

export function parseCloudSourceLock(text: string | undefined, context: DiagnosticContext = {}): CloudSourceLockResult {
  const location = { file: CLOUD_SOURCE_LOCK_FILE, channel: 'both' as const, ...context }
  if (text === undefined) return { errors: [fail('CLOUD_SOURCE_LOCK_MISSING', `Missing ${CLOUD_SOURCE_LOCK_FILE}`, location)] }
  const parsed = parseYaml(text, 'CLOUD_SOURCE_LOCK_INVALID', location)
  if ('errors' in parsed) return parsed
  const check = new ConfigValidation(parsed.document, location, 'CLOUD_SOURCE_LOCK_INVALID', 'CLOUD_SOURCE_LOCK_INVALID')
  const value = parsed.document.value
  if (check.object(value, [], ['schema_version', 'watchers'], ['schema_version', 'watchers'])) {
    if ('schema_version' in value && value.schema_version !== CLOUD_SOURCE_SCHEMA_VERSION) {
      check.error(['schema_version'], `Unsupported schema_version; expected ${CLOUD_SOURCE_SCHEMA_VERSION}`, 'CLOUD_SOURCE_LOCK_INVALID')
    }
    if ('watchers' in value) {
      const watchers = value.watchers
      if (!watchers || typeof watchers !== 'object' || Array.isArray(watchers) || !Object.keys(watchers).length) {
        check.error(['watchers'], 'watchers must be a nonempty mapping of watcher name to pin', 'CLOUD_SOURCE_LOCK_INVALID')
      } else for (const [name, entry] of Object.entries(watchers as Record<string, unknown>)) {
        if (!check.object(entry, ['watchers', name], ['commit', 'verified_at', 'pending'], ['commit'])) continue
        const record = entry as Record<string, unknown>
        if ('commit' in record && !isCommit(record.commit)) {
          check.error(['watchers', name, 'commit'], 'commit must be a complete lowercase commit SHA', 'CLOUD_SOURCE_LOCK_INVALID')
        }
        if ('verified_at' in record && !isCalendarDate(record.verified_at)) {
          check.error(['watchers', name, 'verified_at'], 'verified_at must be a YYYY-MM-DD date', 'CLOUD_SOURCE_LOCK_INVALID')
        }
        if ('pending' in record) {
          const pending = record.pending
          const path = ['watchers', name, 'pending']
          if (!check.object(pending, path, ['from', 'to', 'proposal_id', 'reason'], ['from', 'to'])) continue
          if ('from' in pending && !isCommit(pending.from)) {
            check.error([...path, 'from'], 'pending.from must be a complete lowercase commit SHA', 'CLOUD_SOURCE_LOCK_INVALID')
          }
          if ('to' in pending && !isCommit(pending.to)) {
            check.error([...path, 'to'], 'pending.to must be a complete lowercase commit SHA', 'CLOUD_SOURCE_LOCK_INVALID')
          }
          if ('proposal_id' in pending) {
            const proposalId = pending.proposal_id
            if (typeof proposalId !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(proposalId) || proposalId.length > 160) {
              check.error([...path, 'proposal_id'], 'pending.proposal_id must be a compact identifier (letters, digits, dots, underscores, hyphens)', 'CLOUD_SOURCE_LOCK_INVALID')
            }
          }
          if ('reason' in pending) {
            const reason = pending.reason
            if (typeof reason !== 'string' || !reason.trim() || reason.length > 500 || /[\r\n]/.test(reason)) {
              check.error([...path, 'reason'], 'pending.reason must be a nonempty single-line string of at most 500 characters', 'CLOUD_SOURCE_LOCK_INVALID')
            }
          }
        }
      }
    }
  }
  return check.errors.length ? { errors: check.errors } : { lock: value as unknown as CloudSourceLock }
}

/** A lock must pin exactly the watchers the config declares. A pin for a removed watcher
 * would silently suppress a future re-add, and a watcher with no pin has nothing to diff. */
export function validateCloudSourceLockShape(config: CloudSourceConfig, lock: CloudSourceLock,
  context: DiagnosticContext = {}): SharedDocsError[] {
  const location = { file: CLOUD_SOURCE_LOCK_FILE, channel: 'both' as const, ...context }
  const declared = new Set(config.watchers.map(watcher => watcher.name))
  const pins = new Set(Object.keys(lock.watchers))
  const errors: SharedDocsError[] = []
  for (const name of [...declared].sort()) {
    if (!pins.has(name)) errors.push(fail('CLOUD_SOURCE_LOCK_INCOMPLETE', `Watchers.${name} is declared but has no lock entry`, location))
  }
  for (const name of [...pins].sort()) {
    if (!declared.has(name)) errors.push(fail('CLOUD_SOURCE_LOCK_UNKNOWN', `Watchers.${name} is pinned but no watcher declares it`, location))
  }
  return errors
}

export interface CloudSourceBindingsInput {
  /** The manual's registered `cloud_pages` keys are the only registered cloud-page identities;
   * watcher entries are not registration. */
  manual: Pick<ManualConfig, 'cloud_pages'>
  config: CloudSourceConfig
}

/**
 * A watcher may declare a page the manual has not registered yet: layer 2 intentionally drafts
 * unregistered new pages (D4). What it can never do is point at an unregistered page whose
 * derived page ID or publish path already belongs to a registered cloud page — that draft can
 * only end in CONFIG_SLUG_DUPLICATE and quarantine the run. Fail closed on that collision while
 * leaving novel unregistered pages alone.
 */
export function validateCloudSourceBindings(input: CloudSourceBindingsInput,
  context: DiagnosticContext = {}): SharedDocsError[] {
  const location = { file: CLOUD_SOURCE_CONFIG_FILE, channel: 'both' as const, ...context }
  const registeredById = new Map<string, string>()
  const registeredByPath = new Map<string, string>()
  for (const logical of Object.keys(input.manual.cloud_pages ?? {}).sort()) {
    const derived = manualPageIdentity(logical)
    registeredById.set(derived.pageId.toLowerCase(), logical)
    registeredByPath.set(derived.publishPath.toLowerCase(), logical)
  }
  const errors: SharedDocsError[] = []
  for (const watcher of input.config.watchers) {
    for (const logical of watcher.cloud_pages) {
      if (input.manual.cloud_pages?.[logical] !== undefined) continue
      const derived = manualPageIdentity(logical)
      const byId = registeredById.get(derived.pageId.toLowerCase())
      const byPath = registeredByPath.get(derived.publishPath.toLowerCase())
      if (byId === undefined && byPath === undefined) continue
      const detail = [
        byId !== undefined ? `page ID ${derived.pageId} already claimed by ${byId}` : '',
        byPath !== undefined ? `publish path ${derived.publishPath} already claimed by ${byPath}` : '',
      ].filter(Boolean).join('; ')
      errors.push(fail('CLOUD_SOURCE_PAGE_IDENTITY_COLLISION',
        `Watcher ${watcher.name} declares unregistered cloud page ${logical}, but its identity collides with a registered cloud page: ${detail}`,
        { ...location, page: logical }))
    }
  }
  return errors
}

/** Commits the adapter observed for one watcher at its tracked head. */
export interface CloudSourceHead {
  name: string
  /** Resolved commit of `track` in the upstream checkout. */
  head: string
  /** The effective pin from the lock (`pending.from` when a retry range is pending). */
  from: string
}

/**
 * Plan the next lock without writing it: each watcher's pin advances to the head the adapter
 * just diffed. The caller decides whether the change is reviewed enough to persist — the
 * extractor deliberately has no filesystem access.
 *
 * `verifiedAt` is only recorded when the caller supplies it; a purely mechanical bump leaves
 * the previous `verified_at` out of the new entry rather than pretending a human reviewed it.
 *
 * `heads` must name exactly the watchers the lock pins. A plan is a complete statement about
 * the reviewed pins: an extra head would add an entry the config never declared, and a
 * missing head would leave a declared watcher silently stale. Both are caller bugs, so they
 * are reported rather than papered over.
 *
 * This is the unconditional-advance planner. A staging/install run that must advance only the
 * watchers whose pages were installed (and record pending ranges for the rest) uses
 * `planCloudSourceLockAfterStage` instead.
 */
export function planCloudSourceLock(input: { lock: CloudSourceLock; heads: readonly CloudSourceHead[]; verifiedAt?: string },
  context: DiagnosticContext = {}): CloudSourceLockResult {
  const location = { file: CLOUD_SOURCE_LOCK_FILE, channel: 'both' as const, ...context }
  const errors: SharedDocsError[] = []
  if (input.verifiedAt !== undefined && !isCalendarDate(input.verifiedAt)) {
    errors.push(fail('CLOUD_SOURCE_LOCK_INVALID', 'verifiedAt must be a YYYY-MM-DD date', location))
  }
  const watchers: Record<string, CloudSourceLockEntry> = { ...input.lock.watchers }
  const pinned = new Set(Object.keys(input.lock.watchers))
  const headed = new Set<string>()
  for (const head of input.heads) {
    // Marked headed before the shape check: one malformed head is one diagnostic, not that
    // plus an "incomplete" report for the lock key it was meant to advance.
    if (headed.has(head.name)) {
      errors.push(fail('CLOUD_SOURCE_LOCK_INVALID', `Duplicate head for watcher ${head.name}`, location))
      continue
    }
    headed.add(head.name)
    if (!isWatcherName(head.name)) {
      errors.push(fail('CLOUD_SOURCE_LOCK_INVALID',
        `Head name ${JSON.stringify(head.name)} is not a watcher name (lowercase letters, digits, and hyphens)`, location))
      continue
    }
    if (!pinned.has(head.name)) {
      errors.push(fail('CLOUD_SOURCE_LOCK_UNKNOWN',
        `Watchers.${head.name} has a head but no lock entry; planning must not add one`, location))
      continue
    }
    if (!isCommit(head.head)) {
      errors.push(fail('CLOUD_SOURCE_LOCK_INVALID', `Watchers.${head.name} head must be a complete lowercase commit SHA`, location))
      continue
    }
    const entry: CloudSourceLockEntry = { commit: head.head }
    if (input.verifiedAt !== undefined) entry.verified_at = input.verifiedAt
    watchers[head.name] = entry
  }
  for (const name of [...pinned].sort()) {
    if (!headed.has(name)) {
      errors.push(fail('CLOUD_SOURCE_LOCK_INCOMPLETE',
        `Watchers.${name} is pinned but no head was supplied; planning must not skip it`, location))
    }
  }
  for (const name of Object.keys(watchers).sort()) {
    if (!isCommit(watchers[name].commit)) {
      errors.push(fail('CLOUD_SOURCE_LOCK_INVALID', `Watchers.${name}.commit must be a complete lowercase commit SHA`, location))
    }
  }
  if (errors.length) return { errors }
  const sorted: Record<string, CloudSourceLockEntry> = {}
  for (const name of Object.keys(watchers).sort((left, right) => (left < right ? -1 : left > right ? 1 : 0))) {
    sorted[name] = watchers[name]
  }
  return { lock: { schema_version: CLOUD_SOURCE_SCHEMA_VERSION, watchers: sorted } }
}

/** One watcher's install result for `planCloudSourceLockAfterStage`. `installed` is true only
 * when at least one page of the watcher was actually staged and installed in this run. */
export interface CloudSourceInstallOutcome {
  name: string
  installed: boolean
  proposal_id?: string
  reason?: string
}

/**
 * Plan the lock after a partial staging/install run (D5).
 *
 * Only a watcher whose pages were installed advances its `commit`; every other watcher keeps
 * its reviewed `commit` and records the unattempted `{from,to}` range as `pending`, which the
 * next diff retries from. A pending range clears when its watcher installs successfully (or
 * when the tracked head no longer extends past the effective pin). This planner is strict like
 * `planCloudSourceLock`: every locked watcher needs exactly one head and one outcome, so a
 * forgotten watcher cannot silently lose its pending range or advance.
 */
export function planCloudSourceLockAfterStage(input: {
  lock: CloudSourceLock
  heads: readonly CloudSourceHead[]
  outcomes: readonly CloudSourceInstallOutcome[]
  verifiedAt?: string
}, context: DiagnosticContext = {}): CloudSourceLockResult {
  const location = { file: CLOUD_SOURCE_LOCK_FILE, channel: 'both' as const, ...context }
  const errors: SharedDocsError[] = []
  if (input.verifiedAt !== undefined && !isCalendarDate(input.verifiedAt)) {
    errors.push(fail('CLOUD_SOURCE_LOCK_INVALID', 'verifiedAt must be a YYYY-MM-DD date', location))
  }
  const outcomeByName = new Map<string, CloudSourceInstallOutcome>()
  for (const outcome of input.outcomes) {
    if (!isWatcherName(outcome.name)) {
      errors.push(fail('CLOUD_SOURCE_LOCK_INVALID',
        `Outcome name ${JSON.stringify(outcome.name)} is not a watcher name (lowercase letters, digits, and hyphens)`, location))
      continue
    }
    if (outcomeByName.has(outcome.name)) {
      errors.push(fail('CLOUD_SOURCE_LOCK_INVALID', `Duplicate install outcome for watcher ${outcome.name}`, location))
      continue
    }
    if (!(outcome.name in input.lock.watchers)) {
      errors.push(fail('CLOUD_SOURCE_LOCK_UNKNOWN',
        `Outcome for watcher ${outcome.name} has no lock entry; planning must not add one`, location))
      continue
    }
    if (outcome.proposal_id !== undefined
      && (typeof outcome.proposal_id !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(outcome.proposal_id) || outcome.proposal_id.length > 160)) {
      errors.push(fail('CLOUD_SOURCE_LOCK_INVALID',
        `Outcome for watcher ${outcome.name} has an invalid proposal_id`, location))
      continue
    }
    if (outcome.reason !== undefined
      && (typeof outcome.reason !== 'string' || !outcome.reason.trim() || outcome.reason.length > 500 || /[\r\n]/.test(outcome.reason))) {
      errors.push(fail('CLOUD_SOURCE_LOCK_INVALID',
        `Outcome for watcher ${outcome.name} has an invalid pending reason`, location))
      continue
    }
    outcomeByName.set(outcome.name, outcome)
  }
  const pinned = new Set(Object.keys(input.lock.watchers))
  for (const name of [...pinned].sort()) {
    if (!outcomeByName.has(name)) {
      errors.push(fail('CLOUD_SOURCE_LOCK_INCOMPLETE',
        `Watchers.${name} is pinned but no install outcome was supplied; planning must not guess`, location))
    }
  }
  const headsByName = new Map<string, CloudSourceHead>()
  for (const head of input.heads) {
    if (headsByName.has(head.name)) {
      errors.push(fail('CLOUD_SOURCE_LOCK_INVALID', `Duplicate head for watcher ${head.name}`, location))
      continue
    }
    headsByName.set(head.name, head)
    if (!isWatcherName(head.name)) {
      errors.push(fail('CLOUD_SOURCE_LOCK_INVALID',
        `Head name ${JSON.stringify(head.name)} is not a watcher name (lowercase letters, digits, and hyphens)`, location))
      continue
    }
    if (!pinned.has(head.name)) {
      errors.push(fail('CLOUD_SOURCE_LOCK_UNKNOWN',
        `Watchers.${head.name} has a head but no lock entry; planning must not add one`, location))
      continue
    }
    if (!isCommit(head.head)) {
      errors.push(fail('CLOUD_SOURCE_LOCK_INVALID', `Watchers.${head.name} head must be a complete lowercase commit SHA`, location))
      continue
    }
    if (head.from !== undefined && !isCommit(head.from)) {
      errors.push(fail('CLOUD_SOURCE_LOCK_INVALID', `Watchers.${head.name} from must be a complete lowercase commit SHA`, location))
      continue
    }
  }
  for (const name of [...pinned].sort()) {
    if (!headsByName.has(name)) {
      errors.push(fail('CLOUD_SOURCE_LOCK_INCOMPLETE',
        `Watchers.${name} is pinned but no head was supplied; planning must not skip it`, location))
    }
  }
  if (errors.length) return { errors }
  const sorted: Record<string, CloudSourceLockEntry> = {}
  for (const name of Object.keys(input.lock.watchers).sort((left, right) => (left < right ? -1 : left > right ? 1 : 0))) {
    const current = input.lock.watchers[name]
    const head = headsByName.get(name) as CloudSourceHead
    const outcome = outcomeByName.get(name) as CloudSourceInstallOutcome
    const effectiveFrom = head.from ?? current.pending?.from ?? current.commit
    let entry: CloudSourceLockEntry
    if (outcome.installed) {
      // A successful install owns the whole range: advance to the head and clear pending.
      // A mechanical bump drops verified_at unless the caller explicitly recorded a review.
      if (head.head === current.commit) {
        entry = { commit: current.commit }
        if (input.verifiedAt !== undefined) entry.verified_at = input.verifiedAt
        else if (current.verified_at !== undefined) entry.verified_at = current.verified_at
      } else {
        entry = { commit: head.head }
        if (input.verifiedAt !== undefined) entry.verified_at = input.verifiedAt
      }
    } else if (head.head === current.commit && current.pending === undefined) {
      entry = { ...current }
    } else if (head.head === effectiveFrom) {
      // The retry range is empty (the tracked head no longer extends past the effective pin):
      // keep the reviewed pin and clear any stale pending block.
      entry = { commit: current.commit }
      if (current.verified_at !== undefined) entry.verified_at = current.verified_at
    } else {
      const sameRange = current.pending !== undefined
        && current.pending.from === effectiveFrom && current.pending.to === head.head
      entry = { commit: current.commit }
      if (current.verified_at !== undefined) entry.verified_at = current.verified_at
      const pending: CloudSourcePendingRange = { from: effectiveFrom, to: head.head }
      const proposalId = outcome.proposal_id ?? (sameRange ? current.pending?.proposal_id : undefined)
      if (proposalId !== undefined) pending.proposal_id = proposalId
      const reason = outcome.reason ?? (sameRange ? current.pending?.reason : undefined)
      if (reason !== undefined) pending.reason = reason
      entry.pending = pending
    }
    sorted[name] = entry
  }
  return { lock: { schema_version: CLOUD_SOURCE_SCHEMA_VERSION, watchers: sorted } }
}

/** Canonical YAML scalar for a bounded string: bare token when safe, JSON double-quoted and
 * escaped otherwise, so an arbitrary reason can never break the lock's indentation. */
function canonicalYamlScalar(value: string): string {
  return /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(value) ? value : JSON.stringify(value)
}

/** Serialize a planned lock in its canonical form: stable watcher order, fixed field order
 * (`commit`, `verified_at`, then `pending` with `from`, `to`, `proposal_id`, `reason`), two-space
 * indentation, trailing newline. Used by the caller that persists a reviewed bump. */
export function serializeCloudSourceLock(lock: CloudSourceLock): string {
  const lines = ['schema_version: 1', 'watchers:']
  for (const name of Object.keys(lock.watchers).sort((left, right) => (left < right ? -1 : left > right ? 1 : 0))) {
    const entry = lock.watchers[name]
    lines.push(`  ${name}:`, `    commit: ${entry.commit}`)
    if (entry.verified_at !== undefined) lines.push(`    verified_at: ${entry.verified_at}`)
    if (entry.pending !== undefined) {
      lines.push('    pending:', `      from: ${entry.pending.from}`, `      to: ${entry.pending.to}`)
      if (entry.pending.proposal_id !== undefined) lines.push(`      proposal_id: ${canonicalYamlScalar(entry.pending.proposal_id)}`)
      if (entry.pending.reason !== undefined) lines.push(`      reason: ${canonicalYamlScalar(entry.pending.reason)}`)
    }
  }
  return `${lines.join('\n')}\n`
}

/** Ancestry facts are supplied by an adapter; core never runs Git. */
export interface CloudSourceAncestry {
  name: string
  from: string
  to: string
  /** True when `from` is an ancestor of (or equal to) `to` in the upstream history. */
  ancestor: boolean
}

/**
 * A pin that is not reachable from the tracked head means the pin and the branch have
 * diverged (a force-push, a retargeted branch, or a wrong checkout). Diffing across that
 * gap would attribute unrelated commits to this watcher, so it fails closed instead.
 */
export function validateCloudSourceAncestry(facts: readonly CloudSourceAncestry[], context: DiagnosticContext = {}): SharedDocsError[] {
  const location = { file: CLOUD_SOURCE_LOCK_FILE, channel: 'both' as const, ...context }
  return facts.filter(fact => !fact.ancestor).map(fact => fail('CLOUD_SOURCE_LOCK_ANCESTRY',
    `Watchers.${fact.name} pin ${fact.from} is not an ancestor of ${fact.to}`, location))
}
