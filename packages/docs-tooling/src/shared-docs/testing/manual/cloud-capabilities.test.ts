// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  classifyCloudSourcePath,
  compileCloudMarkers,
  maskRustCfgTestBlocks,
  markerProposalsAllowed,
  normalizeCloudCapabilities,
  sourceScanContent,
  upstreamContributionPolicyErrors,
} from '../../core/cloud-capabilities'
import { loadCloudParamLexicon } from '../../core/cloud-param-lexicon'
import { readFileSync } from 'node:fs'

const lexiconResult = loadCloudParamLexicon(
  readFileSync(new URL('../../core/cloud-param-lexicon.yaml', import.meta.url), 'utf8'),
)
if ('errors' in lexiconResult) throw new Error(JSON.stringify(lexiconResult.errors))
const lexicon = lexiconResult.lexicon

describe('cloud capabilities', () => {
  it('keeps legacy marker/exclusion defaults when no lane config exists', () => {
    const legacy = normalizeCloudCapabilities(undefined)
    const markers = compileCloudMarkers(legacy, 'sdk-source')
    expect(markers).toHaveLength(1)
    expect(markers[0].regex.test('// Zilliz Cloud only.')).toBe(true)
    expect(markers[0].regex.test('@zillizCloudOnly')).toBe(false)
    expect(classifyCloudSourcePath('src/foo.test.ts', lexicon, legacy)).toBe('test')
    expect(classifyCloudSourcePath('src/foo.ts', lexicon, legacy)).toBe('source')
  })

  it('compiles multi-pattern lane markers including Java @zillizCloudOnly and Zilliz Cloud-only', () => {
    const capabilities = normalizeCloudCapabilities({
      markers: [{
        id: 'zilliz-cloud-only',
        pattern: 'Zilliz Cloud only|Zilliz Cloud-only|@zillizCloudOnly',
        scope: 'sdk-source',
      }],
    })
    const markers = compileCloudMarkers(capabilities, 'sdk-source')
    expect(markers[0].regex.test('// Zilliz Cloud only.')).toBe(true)
    expect(markers[0].regex.test('// Zilliz Cloud-only surface')).toBe(true)
    expect(markers[0].regex.test('@zillizCloudOnly')).toBe(true)
    expect(markers[0].regex.test('class Plain { }')).toBe(false)
  })

  it('excludes per-language tests, lane excludes and shared generated paths', () => {
    const go = normalizeCloudCapabilities({
      lexicon: { excludes: ['**/*.test.*'], test_file_globs: ['**/*_test.go'] },
    })
    expect(classifyCloudSourcePath('client/milvusclient/session_test.go', lexicon, go)).toBe('test')
    expect(classifyCloudSourcePath('client/milvusclient/session.go', lexicon, go)).toBe('source')
    const python = normalizeCloudCapabilities({
      lexicon: { excludes: ['**/*.test.*'], test_file_globs: ['**/tests/**', '**/test_*.py'] },
    })
    expect(classifyCloudSourcePath('pymilvus/tests/test_volume.py', lexicon, python)).toBe('test')
    expect(classifyCloudSourcePath('pymilvus/test_volume.py', lexicon, python)).toBe('test')
    expect(classifyCloudSourcePath('pymilvus/volume.py', lexicon, python)).toBe('source')
    const rust = normalizeCloudCapabilities({
      lexicon: { excludes: ['**/*.test.*'], test_file_globs: ['**/tests/**'], test_block_adapter: 'rust-cfg-test' },
    })
    expect(classifyCloudSourcePath('tests/session.rs', lexicon, rust)).toBe('test')
    expect(classifyCloudSourcePath('src/v2/client/session.rs', lexicon, rust)).toBe('source')
    const custom = normalizeCloudCapabilities({ lexicon: { excludes: ['dist/**'] } })
    expect(classifyCloudSourcePath('dist/generated.ts', lexicon, custom)).toBe('excluded')
    expect(classifyCloudSourcePath('milvus/proto-json/Foo.pb.ts', lexicon, custom)).toBe('generated')
  })

  it('masks inline Rust #[cfg(test)] modules while preserving line count and production code', () => {
    const text = [
      'pub struct Production;',
      '#[cfg(test)]',
      'mod tests {',
      '  // Zilliz Cloud only',
      '  fn helper() { let clusterId = "x"; }',
      '  #[test]',
      '  fn t() {',
      '    let nested = "}";',
      '  }',
      '}',
      '// Zilliz Cloud only production',
      'pub struct RealSurface;',
    ].join('\n')
    const masked = maskRustCfgTestBlocks(text)
    const maskedLines = masked.split('\n')
    expect(maskedLines).toHaveLength(text.split('\n').length)
    expect(maskedLines[0]).toBe('pub struct Production;')
    expect(maskedLines[1]).toBe('')
    expect(maskedLines[2]).toBe('')
    expect(maskedLines[3]).toBe('')
    expect(maskedLines[4]).toBe('')
    expect(maskedLines[9]).toBe('')
    expect(maskedLines[10]).toBe('// Zilliz Cloud only production')
    expect(maskedLines[11]).toBe('pub struct RealSurface;')
    expect(masked).not.toContain('clusterId')

    const capabilities = normalizeCloudCapabilities({
      lexicon: { test_block_adapter: 'rust-cfg-test' },
    })
    expect(sourceScanContent('src/v2/session.rs', text, capabilities)).toBe(masked)
    expect(sourceScanContent('src/v2/session.ts', text, capabilities)).toBe(text)
    const unknown = normalizeCloudCapabilities({ lexicon: { test_block_adapter: 'unknown' } })
    expect(() => sourceScanContent('x.rs', text, unknown)).toThrow(/CLOUD_TEST_BLOCK_ADAPTER_UNKNOWN/)
  })

  it('validates the D2 upstream contribution policy', () => {
    const valid = normalizeCloudCapabilities({
      upstream_contribution: {
        content: 'disabled',
        markers: { mode: 'propose-pr', marker_only: true, approval: 'required', draft_pr: true },
      },
    })
    expect(upstreamContributionPolicyErrors(valid.upstream_contribution)).toEqual([])
    expect(markerProposalsAllowed(valid.upstream_contribution)).toBe(true)

    const advisoryApproval = normalizeCloudCapabilities({
      upstream_contribution: {
        content: 'disabled',
        markers: { mode: 'propose-pr', marker_only: true, approval: 'advisory', draft_pr: true },
      },
    })
    expect(upstreamContributionPolicyErrors(advisoryApproval.upstream_contribution))
      .toContain('capabilities.upstream_contribution.markers.approval must be required when mode is propose-pr')
    expect(markerProposalsAllowed(advisoryApproval.upstream_contribution)).toBe(false)

    const bodyEnabled = normalizeCloudCapabilities({
      upstream_contribution: { content: 'enabled', markers: { mode: 'propose-pr', marker_only: true, approval: 'required', draft_pr: true } },
    })
    expect(upstreamContributionPolicyErrors(bodyEnabled.upstream_contribution))
      .toContain('capabilities.upstream_contribution.content must be disabled; cloud-only content is never written upstream')

    const notMarkerOnly = normalizeCloudCapabilities({
      upstream_contribution: { content: 'disabled', markers: { mode: 'propose-pr', marker_only: false, approval: 'required', draft_pr: true } },
    })
    expect(upstreamContributionPolicyErrors(notMarkerOnly.upstream_contribution))
      .toContain('capabilities.upstream_contribution.markers.marker_only must be true when mode is propose-pr')

    const disabled = normalizeCloudCapabilities({})
    expect(markerProposalsAllowed(disabled.upstream_contribution)).toBe(false)
  })
})
