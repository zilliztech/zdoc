import { anyGlobMatches } from './path-glob'
import type { CloudParamLexicon } from './cloud-param-lexicon'

/**
 * Declarative capability helpers for the shared-docs discovery/audit/proposal stages.
 *
 * Every manual-oriented group owns a `shared-docs/<group>/lane.yaml` whose `capabilities`
 * block is the configuration source for:
 *
 *   - `markers`: the multi-pattern cloud-only source marker (for example `Zilliz Cloud only`,
 *     `Zilliz Cloud-only`, and Java's `@zillizCloudOnly` annotation);
 *   - `lexicon`: test/generated path exclusions and, where a language has inline test blocks,
 *     the minimal block adapter (`rust-cfg-test` masks `#[cfg(test)]` modules);
 *   - `upstream_contribution`: D2 policy — cloud-only content is never written upstream and
 *     upstream marker requests require human approval before any delivery.
 *
 * The module is pure: callers inject the YAML-derived capabilities, so core never reads the
 * filesystem and fixtures can exercise language rules with no checkout. When no lane config
 * exists (legacy fixtures or a group before onboarding), the historical defaults apply.
 */

export const DEFAULT_LEXICON_FILE = 'packages/docs-tooling/src/shared-docs/core/cloud-param-lexicon.yaml'
export const LEGACY_CLOUD_ONLY_MARKER_PATTERN = '\\bzilliz\\s+cloud\\s+only\\b'
export const SUPPORTED_TEST_BLOCK_ADAPTERS = Object.freeze(['rust-cfg-test'])

/** Source files worth reading. Kept deliberately broad: a new SDK needs an extension, not a
 * parser module. */
export const CLOUD_SOURCE_EXTENSIONS: ReadonlySet<string> = new Set([
  '.rs', '.ts', '.tsx', '.js', '.mjs', '.cjs', '.go', '.java', '.kt', '.scala', '.py', '.rb',
  '.cs', '.fs', '.cpp', '.cc', '.cxx', '.hpp', '.h', '.swift', '.dart', '.php', '.lua',
])

export type CloudMarkerScope = 'sdk-source' | 'upstream-doc'

export interface CloudMarkerCapability {
  id: string
  pattern: string
  scope?: CloudMarkerScope
}

export interface CloudLexiconCapability {
  file?: string
  excludes?: readonly string[]
  test_file_globs?: readonly string[]
  test_block_adapter?: string | null
}

export interface CloudDiscoveryCapability {
  enabled?: boolean
  report_truncation?: boolean
  scope?: readonly string[]
}

export interface CloudUpstreamMarkerPolicy {
  mode?: 'disabled' | 'advisory-report-only' | 'propose-pr'
  target_repository?: string | null
  marker_only?: boolean
  approval?: 'required' | 'advisory'
  draft_pr?: boolean
  branch_prefix?: string
  labels?: readonly string[]
  credentials_ref?: string | null
}

export interface CloudUpstreamContributionCapability {
  content?: string
  markers?: CloudUpstreamMarkerPolicy
}

export interface CloudCapabilitiesInput {
  markers?: readonly CloudMarkerCapability[]
  lexicon?: CloudLexiconCapability
  discovery?: CloudDiscoveryCapability
  upstream_contribution?: CloudUpstreamContributionCapability
}

export interface NormalizedCloudCapabilities {
  markers: readonly CloudMarkerCapability[]
  lexicon: {
    file: string
    excludes: readonly string[]
    test_file_globs: readonly string[]
    test_block_adapter: string | null
  }
  discovery: {
    enabled: boolean
    report_truncation: boolean
    scope: readonly string[]
  }
  upstream_contribution: {
    content: string
    markers: {
      mode: 'disabled' | 'advisory-report-only' | 'propose-pr'
      target_repository: string | null
      marker_only: boolean
      approval: 'required' | 'advisory'
      draft_pr: boolean
      branch_prefix: string
      labels: readonly string[]
      credentials_ref: string | null
    }
  }
}

/**
 * Fallback when no lane config is supplied. Reproduces the exact pre-config behavior
 * (`Zilliz Cloud only`, lexicon-only test exclusions, host marker requests allowed as
 * advisory proposals) so existing fixtures and tests stay stable until their group declares
 * `lane.yaml`.
 */
const LEGACY_CAPABILITIES: NormalizedCloudCapabilities = Object.freeze({
  markers: Object.freeze([
    Object.freeze({ id: 'zilliz-cloud-only', pattern: LEGACY_CLOUD_ONLY_MARKER_PATTERN, scope: 'sdk-source' as const }),
  ]),
  lexicon: Object.freeze({
    file: DEFAULT_LEXICON_FILE,
    excludes: Object.freeze([]),
    test_file_globs: Object.freeze([]),
    test_block_adapter: null,
  }),
  discovery: Object.freeze({
    enabled: true,
    report_truncation: true,
    scope: Object.freeze(['sdk-source', 'upstream-doc']),
  }),
  upstream_contribution: Object.freeze({
    content: 'disabled',
    markers: Object.freeze({
      mode: 'propose-pr' as const,
      target_repository: null,
      marker_only: true,
      approval: 'required' as const,
      draft_pr: true,
      branch_prefix: 'cloud-marker/',
      labels: Object.freeze(['cloud-marker']),
      credentials_ref: null,
    }),
  }),
})

/** Conservative defaults for a config that omits the field: no markers/lexicon additions and
 * marker delivery disabled until the lane opts in. */
const CONFIGURED_DEFAULTS: NormalizedCloudCapabilities = Object.freeze({
  markers: Object.freeze([]),
  lexicon: Object.freeze({
    file: DEFAULT_LEXICON_FILE,
    excludes: Object.freeze([]),
    test_file_globs: Object.freeze([]),
    test_block_adapter: null,
  }),
  discovery: Object.freeze({
    enabled: true,
    report_truncation: true,
    scope: Object.freeze(['sdk-source', 'upstream-doc']),
  }),
  upstream_contribution: Object.freeze({
    content: 'disabled',
    markers: Object.freeze({
      mode: 'disabled' as const,
      target_repository: null,
      marker_only: true,
      approval: 'required' as const,
      draft_pr: true,
      branch_prefix: 'cloud-marker/',
      labels: Object.freeze(['cloud-marker']),
      credentials_ref: null,
    }),
  }),
})

function freezeCapabilities(value: NormalizedCloudCapabilities): NormalizedCloudCapabilities {
  const freeze = (input: unknown): void => {
    if (input !== null && typeof input === 'object' && !Object.isFrozen(input)) {
      for (const entry of Object.values(input as Record<string, unknown>)) freeze(entry)
      Object.freeze(input)
    }
  }
  freeze(value)
  return value
}

/** Normalize a lane config `capabilities` block (or the legacy fallback when absent). */
export function normalizeCloudCapabilities(input?: CloudCapabilitiesInput): NormalizedCloudCapabilities {
  if (input === undefined || input === null) return LEGACY_CAPABILITIES
  const markers = (input.markers ?? []).map(marker => ({
    id: marker.id,
    pattern: marker.pattern,
    ...(marker.scope === undefined ? {} : { scope: marker.scope }),
  }))
  const lexicon = input.lexicon ?? {}
  const discovery = input.discovery ?? {}
  const contribution = input.upstream_contribution ?? {}
  const markerPolicy = contribution.markers ?? {}
  return freezeCapabilities({
    markers,
    lexicon: {
      file: lexicon.file ?? DEFAULT_LEXICON_FILE,
      excludes: [...(lexicon.excludes ?? [])],
      test_file_globs: [...(lexicon.test_file_globs ?? [])],
      test_block_adapter: lexicon.test_block_adapter ?? null,
    },
    discovery: {
      enabled: discovery.enabled ?? true,
      report_truncation: discovery.report_truncation ?? true,
      scope: [...(discovery.scope ?? ['sdk-source', 'upstream-doc'])],
    },
    upstream_contribution: {
      content: contribution.content ?? 'disabled',
      markers: {
        mode: markerPolicy.mode ?? 'disabled',
        target_repository: markerPolicy.target_repository ?? null,
        marker_only: markerPolicy.marker_only ?? true,
        approval: markerPolicy.approval ?? 'required',
        draft_pr: markerPolicy.draft_pr ?? true,
        branch_prefix: markerPolicy.branch_prefix ?? 'cloud-marker/',
        labels: [...(markerPolicy.labels ?? ['cloud-marker'])],
        credentials_ref: markerPolicy.credentials_ref ?? null,
      },
    },
  })
}

export interface CompiledCloudMarker {
  id: string
  pattern: string
  regex: RegExp
}

/** Compile the markers declared for a scope. Patterns are matched case-insensitively, matching
 * the historical `Zilliz Cloud only` behavior while adding `Zilliz Cloud-only` and annotation
 * markers such as Java's `@zillizCloudOnly`. */
export function compileCloudMarkers(
  capabilities: NormalizedCloudCapabilities,
  scope: CloudMarkerScope = 'sdk-source',
): CompiledCloudMarker[] {
  return capabilities.markers
    .filter(marker => marker.scope === undefined || marker.scope === scope)
    .map(marker => {
      try {
        return { id: marker.id, pattern: marker.pattern, regex: new RegExp(marker.pattern, 'i') }
      } catch (error) {
        const detail = error instanceof Error ? error.message : String(error)
        throw new Error(`CLOUD_MARKER_PATTERN_INVALID: ${marker.id}: ${detail}`)
      }
    })
}

export type CloudSourcePathClass = 'source' | 'test' | 'generated' | 'excluded'

/**
 * Classify a repository-relative path against the lane's lexicon exclusions and the shared
 * lexicon's generated/test globs. The lane config globs are additive with the shared lexicon
 * globs so a language-specific rule (Go `_test.go`, Python `tests/`, Java `*Test.java`, Rust
 * `tests/`) never removes coverage other groups relied on.
 */
export function classifyCloudSourcePath(
  file: string,
  lexicon: Pick<CloudParamLexicon, 'discovery'> | undefined,
  capabilities: NormalizedCloudCapabilities,
): CloudSourcePathClass {
  const testGlobs = [
    ...capabilities.lexicon.test_file_globs,
    ...(lexicon?.discovery.testPathGlobs ?? []),
  ]
  if (testGlobs.length > 0 && anyGlobMatches(testGlobs, file)) return 'test'
  const generatedGlobs = lexicon?.discovery.generatedPathGlobs ?? []
  if (generatedGlobs.length > 0 && anyGlobMatches(generatedGlobs, file)) return 'generated'
  if (capabilities.lexicon.excludes.length > 0 && anyGlobMatches(capabilities.lexicon.excludes, file)) {
    return 'excluded'
  }
  return 'source'
}

export function isCloudSourceExtension(file: string): boolean {
  const dot = file.lastIndexOf('.')
  if (dot < 0) return false
  return CLOUD_SOURCE_EXTENSIONS.has(file.slice(dot).toLowerCase())
}

function stripRustCommentsAndStrings(line: string): string {
  let output = ''
  let index = 0
  while (index < line.length) {
    const character = line[index]
    const next = line[index + 1]
    if (character === '/' && next === '/') break
    if (character === '/' && next === '*') {
      let depth = 1
      index += 2
      while (index < line.length && depth > 0) {
        if (line[index] === '/' && line[index + 1] === '*') { depth += 1; index += 2 }
        else if (line[index] === '*' && line[index + 1] === '/') { depth -= 1; index += 2 }
        else index += 1
      }
      continue
    }
    if (character === 'r' || character === 'b') {
      const raw = /^(?:br|rb|r)(#*)"/.exec(line.slice(index))
      if (raw) {
        const endMarker = `"${raw[1]}`
        index += raw[0].length
        const end = line.indexOf(endMarker, index)
        index = end < 0 ? line.length : end + endMarker.length
        continue
      }
    }
    if (character === '"') {
      index += 1
      while (index < line.length) {
        if (line[index] === '\\') { index += 2; continue }
        if (line[index] === '"') { index += 1; break }
        index += 1
      }
      continue
    }
    if (character === "'") {
      const charLiteral = /^'(?:\\.|[^\\'])'/.exec(line.slice(index))
      if (charLiteral) { index += charLiteral[0].length; continue }
    }
    output += character
    index += 1
  }
  return output
}

function braceDelta(code: string): number {
  let delta = 0
  for (const character of code) {
    if (character === '{') delta += 1
    else if (character === '}') delta -= 1
  }
  return delta
}

const RUST_CFG_TEST_ATTRIBUTE = /^\s*#\s*\[\s*cfg\s*\(\s*test\s*\)\s*\]\s*/

/**
 * Mask inline Rust `#[cfg(test)]` items while preserving line count (one blank line per masked
 * line) so line numbers in evidence stay exact. A marker or cloud-looking identifier inside a
 * test module must not create a cloud surface or lexicon proposal.
 */
export function maskRustCfgTestBlocks(text: string): string {
  const lines = String(text).split(/\r?\n/)
  const masked = [...lines]
  let pending = false
  let masking = false
  let depth = 0
  for (const [index, line] of lines.entries()) {
    if (!masking && !pending) {
      const attribute = RUST_CFG_TEST_ATTRIBUTE.exec(line)
      if (!attribute) continue
      masked[index] = ''
      const rest = stripRustCommentsAndStrings(line.slice(attribute[0].length))
      if (rest.includes('{')) {
        depth = braceDelta(rest)
        if (depth > 0) masking = true
      } else if (!rest.includes(';')) {
        pending = true
      }
      continue
    }
    if (!masking && pending) {
      masked[index] = ''
      const code = stripRustCommentsAndStrings(line)
      if (code.includes('{')) {
        depth = braceDelta(code)
        pending = false
        if (depth > 0) masking = true
      } else if (code.includes(';')) {
        pending = false
      }
      continue
    }
    masked[index] = ''
    depth += braceDelta(stripRustCommentsAndStrings(line))
    if (depth <= 0) {
      masking = false
      depth = 0
    }
  }
  return masked.join('\n')
}

/** Apply the configured inline test-block adapter to source text before marker/lexicon scans. */
export function sourceScanContent(
  file: string,
  text: string,
  capabilities: NormalizedCloudCapabilities,
): string {
  const adapter = capabilities.lexicon.test_block_adapter
  if (adapter === null || adapter === undefined || adapter === '') return text
  if (adapter === 'rust-cfg-test') return /\.rs$/i.test(file) ? maskRustCfgTestBlocks(text) : text
  throw new Error(`CLOUD_TEST_BLOCK_ADAPTER_UNKNOWN: ${adapter}`)
}

/** D2 policy validation: cloud-only content is never written upstream, and a propose-pr marker
 * mode requires marker-only diffs, human approval and a draft PR. */
export function upstreamContributionPolicyErrors(
  policy: CloudUpstreamContributionCapability | NormalizedCloudCapabilities['upstream_contribution'] | undefined,
): string[] {
  if (policy === undefined || policy === null) return []
  const errors: string[] = []
  if (policy.content !== 'disabled') {
    errors.push('capabilities.upstream_contribution.content must be disabled; cloud-only content is never written upstream')
  }
  const markers = policy.markers ?? {}
  if (markers.mode !== undefined && !['disabled', 'advisory-report-only', 'propose-pr'].includes(markers.mode)) {
    errors.push('capabilities.upstream_contribution.markers.mode must be disabled, advisory-report-only or propose-pr')
  }
  if (markers.mode === 'propose-pr') {
    if (markers.marker_only !== true) {
      errors.push('capabilities.upstream_contribution.markers.marker_only must be true when mode is propose-pr')
    }
    if (markers.approval !== 'required') {
      errors.push('capabilities.upstream_contribution.markers.approval must be required when mode is propose-pr')
    }
    if (markers.draft_pr !== true) {
      errors.push('capabilities.upstream_contribution.markers.draft_pr must be true when mode is propose-pr')
    }
  }
  return errors
}

/** True when the lane policy permits emitting advisory `propose_upstream_marker` items. */
export function markerProposalsAllowed(
  policy: CloudUpstreamContributionCapability | NormalizedCloudCapabilities['upstream_contribution'] | undefined,
): boolean {
  if (policy === undefined || policy === null) return false
  if (upstreamContributionPolicyErrors(policy).length > 0) return false
  const mode = policy.markers?.mode ?? 'disabled'
  return mode === 'propose-pr' || mode === 'advisory-report-only'
}
