import type { DiagnosticContext, ManualConfig, SharedDocsError } from './types'
import { ConfigValidation, diagnostic, isBranchName, isCommit, isRepositoryPath, parseYaml } from './yaml'

/**
 * Cloud-source watch configuration (design 12 / CA-WP4).
 *
 * A manual-layout group publishes two kinds of pages: pages mirrored from an upstream docs
 * repository, and `cloud_pages` that exist only on Zilliz Cloud. The second kind has no
 * upstream prose to diff, so its truth lives in an SDK source repository — `milvus-sdk-node`
 * for node, `milvus-sdk-rust` for rust, and whatever the next SDK calls itself.
 *
 * `shared-docs/<group>/cloud-source.yaml` (author-owned) declares which upstream source files
 * feed which cloud pages. It is deliberately language-agnostic: a watcher selects files with
 * Git pathspec globs, so adding a new SDK never needs a parser, an AST walk, or a new field.
 *
 * Both files stay separate from `manual.yaml` on purpose: `manual.yaml` is the publication
 * surface (which pages exist, which build channels they use), while this pair is the
 * maintenance surface (what source code those pages are supposed to describe). Keeping them
 * apart means a lock bump can never change the published page set, and `manual.yaml` keeps a
 * single strict schema with no watcher vocabulary in it.
 */

// Author-owned configuration, `shared-docs/<group>/cloud-source.yaml`:
//
//   schema_version: 1
//   rest_openapi_refs:
//     - packages/docs-tooling/src/reference/rest/meta/openapi/20-volume-operations-v2.json
//   watchers:
//     - name: node
//       repository: milvus-io/milvus-sdk-node
//       track: v3.0.x
//       source_globs:
//         - src/**/*.ts
//       cloud_pages:
//         - Volume/VolumeManager.md
//       allow_new_pages: false
//
// `track` names a branch unless the watcher says `track_kind: tag`, in which case it names a
// tag. The distinction is explicit because a branch and a tag may share a name: if the
// adapter silently fell back to a same-named tag after a branch was deleted, the watcher
// would be pinned to a frozen tree and report "up to date" forever.
//
// Tool-owned lock, `shared-docs/<group>/cloud-source.lock.yaml`, pinning the commit each
// watcher was last reviewed at. Only the pin-advance step writes it; a stale pin means
// "changes are pending", never "retry":
//
//   schema_version: 1
//   watchers:
//     node:
//       commit: a0fa765e1fccfadc52d1edf7d59d766d9074b7f7
//       verified_at: 2026-12-04

export const CLOUD_SOURCE_SCHEMA_VERSION = 1
export const CLOUD_SOURCE_CONFIG_FILE = 'cloud-source.yaml'
export const CLOUD_SOURCE_LOCK_FILE = 'cloud-source.lock.yaml'

/** Repository-relative root of the REST OpenAPI fragments a watcher may cite. */
export const REST_OPENAPI_ROOT = 'packages/docs-tooling/src/reference/rest/meta/openapi'

export interface CloudSourceWatcher {
  /** Stable watcher identity; also the lock key, so renames are a breaking change. */
  name: string
  /** Upstream source repository as `owner/repo` (informational; the caller supplies a checkout). */
  repository: string
  /** Branch name the watcher follows; the adapter resolves it to a commit inside the checkout. */
  track: string
  /**
   * What `track` names. Defaults to `branch`, so a config written before tags were supported
   * keeps its meaning. A `tag` watcher follows a release tag on purpose; it is never inferred
   * from a missing branch, because that would hide a deleted branch behind a frozen tree.
   */
  track_kind?: CloudSourceTrackKind
  /** Repository-relative Git pathspecs (`:(glob)` semantics) selecting the watched files. */
  source_globs: string[]
  /** Logical page paths relative to `manual.yaml` `source.dir`; must already be cloud_pages. */
  cloud_pages: string[]
  /** Permit a cloud page this group does not publish yet (a page still being drafted). */
  allow_new_pages?: boolean
}

export type CloudSourceTrackKind = 'branch' | 'tag'

export interface CloudSourceConfig {
  schema_version: typeof CLOUD_SOURCE_SCHEMA_VERSION
  /** Local OpenAPI fragments that document the same cloud capability as the watched pages. */
  rest_openapi_refs?: string[]
  watchers: CloudSourceWatcher[]
}

/** One tool-owned pin. `verified_at` only records when a human last confirmed the commit. */
export interface CloudSourceLockEntry {
  commit: string
  verified_at?: string
}

export interface CloudSourceLock {
  schema_version: typeof CLOUD_SOURCE_SCHEMA_VERSION
  /** Watcher name → its reviewed commit. */
  watchers: Record<string, CloudSourceLockEntry>
}

/**
 * A line lookup for one already-parsed YAML document.
 *
 * Both cloud-source files are parsed exactly once per run: the parsers hand back this index
 * and the cross-document validators take it instead of the raw text, so a diagnostic never
 * re-reads (and re-parses) the whole file just to name a line.
 */
export interface CloudSourceLineIndex {
  line(path: (string | number)[]): number
}

/** The parsed configuration plus the line index its later validation steps reuse. */
export type CloudSourceConfigResult =
  | { config: CloudSourceConfig; lines: CloudSourceLineIndex }
  | { errors: SharedDocsError[] }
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

/**
 * Cross-validate the watcher declarations against the group's `manual.yaml`.
 *
 * This is the only place that knows both documents, and it runs as a separate step rather
 * than inside `parseCloudSourceConfig`: the manual config is parsed by `parseManualConfig`,
 * and folding the two together would make either parser depend on the other's diagnostics.
 * A cloud page named by a watcher must already be published by the manual (decision D4),
 * unless the watcher explicitly opts into drafting a new page.
 *
 * Pass the `lines` index from `parseCloudSourceConfig` so the configuration is parsed once
 * per run. Passing the raw text still works, but parses the document exactly once for this
 * call — never once per watcher and never once per diagnostic.
 */
export function validateCloudSourcePages(config: CloudSourceConfig, manual: Pick<ManualConfig, 'cloud_pages'>,
  context: DiagnosticContext = {}, source?: CloudSourceLineIndex | string): SharedDocsError[] {
  const location = { file: CLOUD_SOURCE_CONFIG_FILE, channel: 'both' as const, ...context }
  const lines = typeof source === 'string' ? parseCloudSourceLines(source) : source
  const known = new Set(Object.keys(manual.cloud_pages ?? {}))
  const errors: SharedDocsError[] = []
  config.watchers.forEach((watcher, index) => {
    const line = lines?.line(['watchers', index, 'cloud_pages']) ?? 1
    if (watcher.allow_new_pages === true) return
    for (const page of watcher.cloud_pages) {
      if (known.has(page)) continue
      errors.push(fail('CLOUD_SOURCE_PAGE_UNREGISTERED',
        `Watcher ${watcher.name} names cloud page ${page}, which manual.yaml cloud_pages does not publish; add the page or set allow_new_pages`,
        location, line))
    }
  })
  return errors
}

/** One parse for callers that only kept the text; a syntax error leaves the line unknown. */
function parseCloudSourceLines(text: string): CloudSourceLineIndex | undefined {
  const parsed = parseYaml(text, 'CLOUD_SOURCE_SYNTAX', {})
  return 'document' in parsed ? parsed.document : undefined
}

export function parseCloudSourceConfig(text: string | undefined, context: DiagnosticContext = {}): CloudSourceConfigResult {
  const location = { file: CLOUD_SOURCE_CONFIG_FILE, channel: 'both' as const, ...context }
  if (text === undefined) return { errors: [fail('CLOUD_SOURCE_CONFIG_MISSING', `Missing ${CLOUD_SOURCE_CONFIG_FILE}`, location)] }
  const parsed = parseYaml(text, 'CLOUD_SOURCE_SYNTAX', location)
  if ('errors' in parsed) return parsed
  const check = new ConfigValidation(parsed.document, location, 'CLOUD_SOURCE_FIELD_UNKNOWN', 'CLOUD_SOURCE_FIELD_MISSING')
  const value = parsed.document.value
  if (check.object(value, [], ['schema_version', 'rest_openapi_refs', 'watchers'], ['schema_version', 'watchers'])) {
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
    if ('watchers' in value) {
      const watchers = value.watchers
      if (!Array.isArray(watchers) || watchers.length === 0) {
        check.error(['watchers'], 'watchers must be a nonempty list', 'CLOUD_SOURCE_WATCHER_INVALID')
      } else {
        const names = new Set<string>()
        watchers.forEach((entry, index) => {
          const path = ['watchers', index]
          if (!check.object(entry, path, ['name', 'repository', 'track', 'track_kind', 'source_globs', 'cloud_pages', 'allow_new_pages'],
            ['name', 'repository', 'track', 'source_globs', 'cloud_pages'])) return
          if ('name' in entry && check.string(entry.name, [...path, 'name'])) {
            if (!isWatcherName(entry.name)) {
              check.error([...path, 'name'], 'watcher name must be lowercase letters, digits, and hyphens', 'CLOUD_SOURCE_WATCHER_INVALID')
            } else if (names.has(entry.name)) {
              check.error([...path, 'name'], `Duplicate watcher name: ${entry.name}`, 'CLOUD_SOURCE_WATCHER_DUPLICATE')
            } else names.add(entry.name)
          }
          if ('repository' in entry && check.string(entry.repository, [...path, 'repository']) && !isRepositorySlug(entry.repository)) {
            check.error([...path, 'repository'], 'repository must be an owner/repo slug', 'CLOUD_SOURCE_WATCHER_INVALID')
          }
          if ('track' in entry && check.string(entry.track, [...path, 'track']) && !isBranchName(entry.track)) {
            check.error([...path, 'track'], 'track must name a Git branch or tag without revision syntax', 'CLOUD_SOURCE_WATCHER_INVALID')
          }
          if ('track_kind' in entry && entry.track_kind !== 'branch' && entry.track_kind !== 'tag') {
            check.error([...path, 'track_kind'], 'track_kind must be branch or tag', 'CLOUD_SOURCE_WATCHER_INVALID')
          }
          if ('source_globs' in entry) {
            const globs = entry.source_globs
            if (!Array.isArray(globs) || globs.length === 0) {
              check.error([...path, 'source_globs'], 'source_globs must be a nonempty list', 'CLOUD_SOURCE_GLOB_INVALID')
            } else globs.forEach((glob, globIndex) => {
              if (!isSourceGlob(glob as string)) {
                check.error([...path, 'source_globs', globIndex],
                  'source_globs entries must be repository-relative pathspecs without traversal or option syntax', 'CLOUD_SOURCE_GLOB_INVALID')
              }
            })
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
          if ('allow_new_pages' in entry && typeof entry.allow_new_pages !== 'boolean') {
            check.error([...path, 'allow_new_pages'], 'allow_new_pages must be a boolean', 'CLOUD_SOURCE_WATCHER_INVALID')
          }
        })
      }
    }
  }
  return check.errors.length ? { errors: check.errors } : { config: value as unknown as CloudSourceConfig, lines: parsed.document }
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
        if (!check.object(entry, ['watchers', name], ['commit', 'verified_at'], ['commit'])) continue
        const record = entry as Record<string, unknown>
        if ('commit' in record && !isCommit(record.commit)) {
          check.error(['watchers', name, 'commit'], 'commit must be a complete lowercase commit SHA', 'CLOUD_SOURCE_LOCK_INVALID')
        }
        if ('verified_at' in record && !isCalendarDate(record.verified_at)) {
          check.error(['watchers', name, 'verified_at'], 'verified_at must be a YYYY-MM-DD date', 'CLOUD_SOURCE_LOCK_INVALID')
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

/** Commits the adapter observed for one watcher at its tracked head. */
export interface CloudSourceHead {
  name: string
  /** Resolved commit of `track` in the upstream checkout. */
  head: string
  /** The pin from the lock. */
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

/** Serialize a planned lock in its canonical form: stable watcher order, two-space
 * indentation, trailing newline. Used by the caller that persists a reviewed bump. */
export function serializeCloudSourceLock(lock: CloudSourceLock): string {
  const lines = ['schema_version: 1', 'watchers:']
  for (const name of Object.keys(lock.watchers).sort((left, right) => (left < right ? -1 : left > right ? 1 : 0))) {
    const entry = lock.watchers[name]
    lines.push(`  ${name}:`, `    commit: ${entry.commit}`)
    if (entry.verified_at !== undefined) lines.push(`    verified_at: ${entry.verified_at}`)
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
