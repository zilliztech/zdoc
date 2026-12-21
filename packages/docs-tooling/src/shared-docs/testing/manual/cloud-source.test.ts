// @vitest-environment node
import { execFile } from 'node:child_process'
import { chmod, mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { promisify } from 'node:util'
import { expect, it, onTestFinished, vi } from 'vitest'
import {
  CLOUD_SOURCE_CONFIG_FILE,
  CLOUD_SOURCE_LOCK_FILE,
  REST_OPENAPI_ROOT,
  effectiveCloudSourcePin,
  parseCloudSourceConfig,
  parseCloudSourceLock,
  planCloudSourceLock,
  planCloudSourceLockAfterStage,
  serializeCloudSourceLock,
  validateCloudSourceAncestry,
  validateCloudSourceBindings,
  validateCloudSourceLockShape,
  type CloudSourceConfig,
  type CloudSourceLock,
} from '../../core/cloud-source'
import {
  CloudSourceDiffError,
  extractCloudSourceDiff,
  summarizeCloudSourceOpenApi,
} from '../../adapters/cloud-source-diff'
import type { SharedDocsError } from '../../core/types'

vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 })

const exec = promisify(execFile)
const COMMIT = 'a'.repeat(40)
const OTHER_COMMIT = 'b'.repeat(40)
const HEAD = 'c'.repeat(40)
const VOLUME_PIN = 'd'.repeat(40)
const IMPORT_PIN = 'e'.repeat(40)

function errorsOf<T extends { errors: SharedDocsError[] }>(result: T | unknown): SharedDocsError[] {
  if (!result || typeof result !== 'object' || !('errors' in result)) {
    throw new Error(`expected errors, got ${JSON.stringify(result)}`)
  }
  return (result as { errors: SharedDocsError[] }).errors
}

function codesOf(result: unknown): string[] {
  return errorsOf(result).map(error => error.code)
}

const baseConfig = `schema_version: 1
watchers:
  - name: node
    repository: milvus-io/milvus-sdk-node
    track: v3.0.x
    source_globs:
      - src/**/*.ts
    cloud_pages:
      - Volume/VolumeManager.md
`

// ---------------------------------------------------------------------------
// Configuration parsing
// ---------------------------------------------------------------------------

it('accepts the minimal cloud-source configuration', () => {
  const result = parseCloudSourceConfig(baseConfig, { file: `shared-docs/node/${CLOUD_SOURCE_CONFIG_FILE}` })
  expect('config' in result && result.config).toEqual({
    schema_version: 1,
    watchers: [{
      name: 'node', repository: 'milvus-io/milvus-sdk-node', track: 'v3.0.x',
      source_globs: ['src/**/*.ts'], cloud_pages: ['Volume/VolumeManager.md'],
    }],
  } satisfies CloudSourceConfig)
})

it('rejects unknown top-level and watcher keys', () => {
  const topLevel = parseCloudSourceConfig(`${baseConfig}extra: 1\n`)
  expect(codesOf(topLevel)).toContain('CLOUD_SOURCE_FIELD_UNKNOWN')
  expect(errorsOf(topLevel).map(error => error.message).join('\n')).toContain('Unknown field: extra')

  const watcher = parseCloudSourceConfig(baseConfig.replace('    cloud_pages:', '    lang: typescript\n    cloud_pages:'))
  expect(codesOf(watcher)).toContain('CLOUD_SOURCE_FIELD_UNKNOWN')
  expect(errorsOf(watcher).map(error => error.message).join('\n')).toContain('Unknown field: watchers.0.lang')
})

it('rejects an unsupported schema_version and a missing watcher list', () => {
  const version = parseCloudSourceConfig(baseConfig.replace('schema_version: 1', 'schema_version: 2'))
  expect(codesOf(version)).toContain('CLOUD_SOURCE_SCHEMA_VERSION')
  const empty = parseCloudSourceConfig('schema_version: 1\nwatchers: []\n')
  expect(codesOf(empty)).toContain('CLOUD_SOURCE_WATCHER_INVALID')
  const missing = parseCloudSourceConfig('schema_version: 1\n')
  expect(codesOf(missing)).toContain('CLOUD_SOURCE_FIELD_MISSING')
  expect(errorsOf(parseCloudSourceConfig(undefined))[0].code).toBe('CLOUD_SOURCE_CONFIG_MISSING')
  expect(errorsOf(parseCloudSourceConfig('schema_version: [\n'))[0].code).toBe('CLOUD_SOURCE_SYNTAX')
})

it('rejects malformed watcher identity, track and repository', () => {
  const badName = parseCloudSourceConfig(baseConfig.replace('  - name: node', '  - name: Node_1'))
  expect(codesOf(badName)).toContain('CLOUD_SOURCE_WATCHER_INVALID')
  const duplicate = parseCloudSourceConfig(baseConfig.replace(/^(watchers:\n)/m, '$1').replace(
    '      - src/**/*.ts\n    cloud_pages:\n      - Volume/VolumeManager.md\n',
    '      - src/**/*.ts\n    cloud_pages:\n      - Volume/VolumeManager.md\n  - name: node\n    repository: milvus-io/milvus-sdk-node\n    track: v3.0.x\n    source_globs:\n      - src/**/*.ts\n    cloud_pages:\n      - Volume/VolumeManager.md\n'))
  expect(codesOf(duplicate)).toContain('CLOUD_SOURCE_WATCHER_DUPLICATE')
  const url = parseCloudSourceConfig(baseConfig.replace('repository: milvus-io/milvus-sdk-node', 'repository: https://github.com/milvus-io/milvus-sdk-node'))
  expect(codesOf(url)).toContain('CLOUD_SOURCE_WATCHER_INVALID')
  // A revision expression is never a branch name.
  const track = parseCloudSourceConfig(baseConfig.replace('track: v3.0.x', 'track: main..dev'))
  expect(codesOf(track)).toContain('CLOUD_SOURCE_WATCHER_INVALID')
})

it('accepts track_kind only as branch or tag', () => {
  const tag = parseCloudSourceConfig(`${baseConfig}    track_kind: tag\n`)
  if (!('config' in tag)) throw new Error('expected a config')
  expect(tag.config.watchers[0].track_kind).toBe('tag')
  expect('config' in parseCloudSourceConfig(`${baseConfig}    track_kind: branch\n`)).toBe(true)
  const invalid = parseCloudSourceConfig(`${baseConfig}    track_kind: release\n`)
  expect(codesOf(invalid)).toContain('CLOUD_SOURCE_WATCHER_INVALID')
  expect(errorsOf(invalid).map(error => error.message).join('\n')).toContain('branch or tag')
})

it('rejects source globs that are not repository-relative pathspecs', () => {
  // Single quotes keep YAML literal, so the validator sees exactly these strings.
  const withGlob = (glob: string, value?: string) =>
    parseCloudSourceConfig(baseConfig.replace('      - src/**/*.ts', `      - '${value ?? glob}'`))
  for (const glob of ['../src/**/*.ts', '/src/**/*.ts', 'src//a.ts', ':(top)src/**/*.ts', ':!src/**/*.ts', 'src\\**\\*.ts', '-src/**']) {
    expect(codesOf(withGlob(glob)), glob).toContain('CLOUD_SOURCE_GLOB_INVALID')
  }
  expect(codesOf(withGlob('', '')), 'empty').toContain('CLOUD_SOURCE_GLOB_INVALID')
  // Surrounding whitespace would make Git match nothing, which reads as "no drift" forever.
  for (const glob of [' src/**/*.ts', 'src/**/*.ts ']) {
    expect(codesOf(withGlob(glob, glob)), glob).toContain('CLOUD_SOURCE_GLOB_INVALID')
  }
  // An interior space is a legal path, not a widening: it stays accepted.
  expect('config' in parseCloudSourceConfig(baseConfig.replace('      - src/**/*.ts', "      - 'src/my module.ts'"))).toBe(true)
  const missing = parseCloudSourceConfig(baseConfig.replace('    source_globs:\n      - src/**/*.ts\n', ''))
  expect(codesOf(missing)).toContain('CLOUD_SOURCE_FIELD_MISSING')
})

it('rejects empty, non-page and duplicate cloud_pages entries', () => {
  const empty = parseCloudSourceConfig(baseConfig.replace('    cloud_pages:\n      - Volume/VolumeManager.md', '    cloud_pages: []'))
  expect(codesOf(empty)).toContain('CLOUD_SOURCE_PAGE_INVALID')
  for (const page of ['Volume/VolumeManager', '../outside.md', '/abs/page.md', 'Volume//x.md']) {
    const result = parseCloudSourceConfig(baseConfig.replace('      - Volume/VolumeManager.md', `      - ${page}`))
    expect(codesOf(result), page).toContain('CLOUD_SOURCE_PAGE_INVALID')
  }
  const duplicate = parseCloudSourceConfig(baseConfig.replace('      - Volume/VolumeManager.md',
    '      - Volume/VolumeManager.md\n      - Volume/VolumeManager.md'))
  expect(codesOf(duplicate)).toContain('CLOUD_SOURCE_PAGE_INVALID')
  expect(errorsOf(duplicate).map(error => error.message).join('\n')).toContain('Duplicate cloud page')
})

it('rejects rest_openapi_refs outside the fragment root, with traversal, or duplicated', () => {
  const fragment = `${REST_OPENAPI_ROOT}/20-volume-operations-v2.json`
  const accepted = parseCloudSourceConfig(`${baseConfig}rest_openapi_refs:\n  - ${fragment}\n`)
  expect('config' in accepted && accepted.config.rest_openapi_refs).toEqual([fragment])
  for (const ref of [
    `${REST_OPENAPI_ROOT}/../openapi/20-volume-operations-v2.json`,
    '/packages/docs-tooling/src/reference/rest/meta/openapi/20-volume-operations-v2.json',
    'packages/docs-tooling/src/reference/rest/meta/openapi/../../etc/passwd.json',
    'packages/docs-tooling/src/reference/rest/meta/openapi/20-volume-operations-v2.yaml',
    'content/en/other.json',
  ]) {
    const result = parseCloudSourceConfig(`${baseConfig}rest_openapi_refs:\n  - ${ref}\n`)
    expect(codesOf(result), ref).toContain('CLOUD_SOURCE_REF_INVALID')
  }
  const duplicated = parseCloudSourceConfig(`${baseConfig}rest_openapi_refs:\n  - ${fragment}\n  - ${fragment}\n`)
  expect(codesOf(duplicated)).toContain('CLOUD_SOURCE_REF_INVALID')
  expect(errorsOf(duplicated).map(error => error.message).join('\n')).toContain('Duplicate rest_openapi_refs')
})

// ---------------------------------------------------------------------------
// Lock parsing, shape and pin planning
// ---------------------------------------------------------------------------

const baseLock = `schema_version: 1
watchers:
  node:
    commit: ${COMMIT}
`

it('accepts a minimal lock and rejects a malformed commit', () => {
  const lock = parseCloudSourceLock(baseLock)
  if (!('lock' in lock)) throw new Error('expected a lock')
  expect(lock.lock).toEqual({ schema_version: 1, watchers: { node: { commit: COMMIT } } })

  for (const bad of ['HEAD', COMMIT.slice(0, 7), `${COMMIT.toUpperCase()}`, `${COMMIT}0`]) {
    const result = parseCloudSourceLock(baseLock.replace(COMMIT, bad))
    expect(codesOf(result), bad).toContain('CLOUD_SOURCE_LOCK_INVALID')
  }
  const unknownKey = parseCloudSourceLock(`${baseLock}    extra: 1\n`)
  expect(codesOf(unknownKey)).toContain('CLOUD_SOURCE_LOCK_INVALID')
  const badDate = parseCloudSourceLock(`${baseLock}    verified_at: 2026-13-40\n`)
  expect(codesOf(badDate)).toContain('CLOUD_SOURCE_LOCK_INVALID')
  const empty = parseCloudSourceLock('schema_version: 1\nwatchers: {}\n')
  expect(codesOf(empty)).toContain('CLOUD_SOURCE_LOCK_INVALID')
  expect(errorsOf(parseCloudSourceLock(undefined))[0].code).toBe('CLOUD_SOURCE_LOCK_MISSING')
})

it('requires the lock and the config to name exactly the same watchers', () => {
  const config = parseCloudSourceConfig(baseConfig)
  const lock = parseCloudSourceLock(baseLock)
  if (!('config' in config) || !('lock' in lock)) throw new Error('expected a config and a lock')
  expect(validateCloudSourceLockShape(config.config, lock.lock)).toEqual([])

  const missing = validateCloudSourceLockShape(config.config, { schema_version: 1, watchers: {} })
  expect(missing.map(error => error.code)).toEqual(['CLOUD_SOURCE_LOCK_INCOMPLETE'])
  const extra = validateCloudSourceLockShape(config.config,
    { schema_version: 1, watchers: { node: { commit: COMMIT }, ghost: { commit: COMMIT } } })
  expect(extra.map(error => error.code)).toEqual(['CLOUD_SOURCE_LOCK_UNKNOWN'])
  expect(extra[0].message).toContain('ghost')
})

it('plans a new lock without touching any file', () => {
  const lock: CloudSourceLock = { schema_version: 1, watchers: { node: { commit: COMMIT } } }
  const planned = planCloudSourceLock({ lock, heads: [{ name: 'node', from: COMMIT, head: OTHER_COMMIT }] })
  if (!('lock' in planned)) throw new Error('expected a lock')
  // The input is untouched: the helper returns new state, the caller persists it.
  expect(lock.watchers.node.commit).toBe(COMMIT)
  expect(planned.lock.watchers.node).toEqual({ commit: OTHER_COMMIT })

  const verified = planCloudSourceLock({ lock, heads: [{ name: 'node', from: COMMIT, head: OTHER_COMMIT }], verifiedAt: '2026-12-04' })
  if (!('lock' in verified)) throw new Error('expected a lock')
  expect(verified.lock.watchers.node).toEqual({ commit: OTHER_COMMIT, verified_at: '2026-12-04' })
  expect(serializeCloudSourceLock(verified.lock)).toBe(`schema_version: 1
watchers:
  node:
    commit: ${OTHER_COMMIT}
    verified_at: 2026-12-04
`)
})

it('rejects a head that is not a complete commit and an invalid verified date', () => {
  const lock: CloudSourceLock = { schema_version: 1, watchers: { node: { commit: COMMIT } } }
  expect(codesOf(planCloudSourceLock({ lock, heads: [{ name: 'node', from: COMMIT, head: 'HEAD' }] })))
    .toContain('CLOUD_SOURCE_LOCK_INVALID')
  expect(codesOf(planCloudSourceLock({ lock, heads: [], verifiedAt: '04/12/2026' })))
    .toContain('CLOUD_SOURCE_LOCK_INVALID')
})

it('rejects heads that cannot be planned into the lock', () => {
  const lock: CloudSourceLock = { schema_version: 1, watchers: { node: { commit: COMMIT } } }
  // A malformed name would persist a lock key the parser rejects, so the plan fails instead.
  const malformed = planCloudSourceLock({ lock: { schema_version: 1, watchers: { Node_1: { commit: COMMIT } } },
    heads: [{ name: 'Node_1', from: COMMIT, head: OTHER_COMMIT }] })
  expect(codesOf(malformed)).toEqual(['CLOUD_SOURCE_LOCK_INVALID'])
  expect(errorsOf(malformed)[0].message).toContain('watcher name')

  // A head for an unpinned watcher would silently add an entry.
  const gained = planCloudSourceLock({ lock, heads: [
    { name: 'node', from: COMMIT, head: OTHER_COMMIT },
    { name: 'rust', from: COMMIT, head: OTHER_COMMIT },
  ] })
  expect(codesOf(gained)).toEqual(['CLOUD_SOURCE_LOCK_UNKNOWN'])
  expect(errorsOf(gained)[0].message).toContain('rust')

  // A pinned watcher with no head would silently keep its old pin.
  const lost = planCloudSourceLock({ lock: { schema_version: 1, watchers: { node: { commit: COMMIT }, rust: { commit: COMMIT } } },
    heads: [{ name: 'node', from: COMMIT, head: OTHER_COMMIT }] })
  expect(codesOf(lost)).toEqual(['CLOUD_SOURCE_LOCK_INCOMPLETE'])
  expect(errorsOf(lost)[0].message).toContain('rust')

  // Two heads for one watcher make the result depend on array order.
  const duplicate = planCloudSourceLock({ lock, heads: [
    { name: 'node', from: COMMIT, head: COMMIT },
    { name: 'node', from: COMMIT, head: OTHER_COMMIT },
  ] })
  expect(codesOf(duplicate)).toEqual(['CLOUD_SOURCE_LOCK_INVALID'])
  expect(errorsOf(duplicate)[0].message).toContain('Duplicate head')
})

it('serializes watchers in stable order', () => {
  const text = serializeCloudSourceLock({
    schema_version: 1,
    watchers: { rust: { commit: OTHER_COMMIT }, node: { commit: COMMIT } },
  })
  expect(text.indexOf('node:')).toBeLessThan(text.indexOf('rust:'))
  const reparsed = parseCloudSourceLock(text)
  if (!('lock' in reparsed)) throw new Error('expected a lock')
  expect(Object.keys(reparsed.lock.watchers)).toEqual(['node', 'rust'])
})

it('reads a legacy lock as having no pending ranges and validates the optional pending block', () => {
  const legacy = parseCloudSourceLock(baseLock)
  if (!('lock' in legacy)) throw new Error('expected a lock')
  expect(legacy.lock.watchers.node.pending).toBeUndefined()
  expect(effectiveCloudSourcePin(legacy.lock.watchers.node)).toBe(COMMIT)

  const pendingText = `${baseLock}    pending:\n      from: ${OTHER_COMMIT}\n      to: ${COMMIT}\n      proposal_id: cp-example-deadbeef\n      reason: "not staged (validation-failed): Volume/VolumeManager.md"\n`
  const pending = parseCloudSourceLock(pendingText)
  if (!('lock' in pending)) throw new Error(`expected a lock, got ${JSON.stringify(pending)}`)
  expect(pending.lock.watchers.node).toEqual({
    commit: COMMIT,
    pending: {
      from: OTHER_COMMIT,
      to: COMMIT,
      proposal_id: 'cp-example-deadbeef',
      reason: 'not staged (validation-failed): Volume/VolumeManager.md',
    },
  })
  // The retry starts from pending.from, never from the retained reviewed commit.
  expect(effectiveCloudSourcePin(pending.lock.watchers.node)).toBe(OTHER_COMMIT)

  for (const [bad, code] of [
    [`${baseLock}    pending: null\n`, 'CLOUD_SOURCE_LOCK_INVALID'],
    [`${baseLock}    pending:\n      from: HEAD\n      to: ${COMMIT}\n`, 'CLOUD_SOURCE_LOCK_INVALID'],
    [`${baseLock}    pending:\n      from: ${OTHER_COMMIT}\n      to: HEAD\n`, 'CLOUD_SOURCE_LOCK_INVALID'],
    [`${baseLock}    pending:\n      from: ${OTHER_COMMIT}\n      to: ${COMMIT}\n      extra: 1\n`, 'CLOUD_SOURCE_LOCK_INVALID'],
    [`${baseLock}    pending:\n      from: ${OTHER_COMMIT}\n      to: ${COMMIT}\n      proposal_id: "not an id"\n`, 'CLOUD_SOURCE_LOCK_INVALID'],
    [`${baseLock}    pending:\n      from: ${OTHER_COMMIT}\n      to: ${COMMIT}\n      reason: ""\n`, 'CLOUD_SOURCE_LOCK_INVALID'],
    [`${baseLock}    pending:\n      from: ${OTHER_COMMIT}\n      to: ${COMMIT}\n      reason: "two\\nlines"\n`, 'CLOUD_SOURCE_LOCK_INVALID'],
  ] as const) {
    expect(codesOf(parseCloudSourceLock(bad)), bad).toContain(code)
  }
})

it('serializes pending ranges canonically and round-trips them byte-exactly', () => {
  const lock: CloudSourceLock = {
    schema_version: 1,
    watchers: {
      rust: { commit: OTHER_COMMIT },
      node: {
        commit: COMMIT,
        verified_at: '2026-12-04',
        pending: {
          from: COMMIT,
          to: OTHER_COMMIT,
          proposal_id: 'cp-example-deadbeef',
          reason: 'quarantined: Volume/VolumeManager.md',
        },
      },
    },
  }
  const text = serializeCloudSourceLock(lock)
  expect(text).toBe(`schema_version: 1
watchers:
  node:
    commit: ${COMMIT}
    verified_at: 2026-12-04
    pending:
      from: ${COMMIT}
      to: ${OTHER_COMMIT}
      proposal_id: cp-example-deadbeef
      reason: "quarantined: Volume/VolumeManager.md"
  rust:
    commit: ${OTHER_COMMIT}
`)
  const reparsed = parseCloudSourceLock(text)
  if (!('lock' in reparsed)) throw new Error(`expected a lock, got ${JSON.stringify(reparsed)}`)
  expect(reparsed.lock).toEqual(lock)
  expect(serializeCloudSourceLock(reparsed.lock)).toBe(text)
  // Legacy locks keep their exact bytes: no pending block is invented.
  expect(serializeCloudSourceLock({ schema_version: 1, watchers: { node: { commit: COMMIT } } }))
    .toBe(`schema_version: 1\nwatchers:\n  node:\n    commit: ${COMMIT}\n`)
})

it('plans per-watcher pins after a partial install: one success advances, the other keeps its pin with pending', () => {
  const lock: CloudSourceLock = {
    schema_version: 1,
    watchers: {
      failed: { commit: IMPORT_PIN, verified_at: '2026-12-04' },
      ok: { commit: VOLUME_PIN },
    },
  }
  const heads = [
    { name: 'failed', from: IMPORT_PIN, head: HEAD },
    { name: 'ok', from: VOLUME_PIN, head: HEAD },
  ]
  const planned = planCloudSourceLockAfterStage({
    lock,
    heads,
    outcomes: [
      { name: 'ok', installed: true },
      { name: 'failed', installed: false, proposal_id: 'cp-failed-1234', reason: 'quarantined: DataImport/BulkWriterOptions.md' },
    ],
  })
  if (!('lock' in planned)) throw new Error(`expected a lock, got ${JSON.stringify(planned)}`)
  // Only the installed watcher moves; the failed watcher retains its reviewed commit and
  // records the retry range with traceability fields.
  expect(planned.lock.watchers).toEqual({
    failed: {
      commit: IMPORT_PIN,
      verified_at: '2026-12-04',
      pending: {
        from: IMPORT_PIN,
        to: HEAD,
        proposal_id: 'cp-failed-1234',
        reason: 'quarantined: DataImport/BulkWriterOptions.md',
      },
    },
    ok: { commit: HEAD },
  })
  // The input lock is never mutated.
  expect(lock.watchers.ok.commit).toBe(VOLUME_PIN)
  expect(lock.watchers.failed.pending).toBeUndefined()
})

it('retries from pending.from across runs, clears pending on success, and expands the range on another failure', () => {
  const base: CloudSourceLock = {
    schema_version: 1,
    watchers: {
      node: {
        commit: VOLUME_PIN,
        verified_at: '2026-12-04',
        pending: { from: IMPORT_PIN, to: HEAD, proposal_id: 'cp-old', reason: 'not staged' },
      },
    },
  }
  // The diff starts from pending.from, not commit.
  expect(effectiveCloudSourcePin(base.watchers.node)).toBe(IMPORT_PIN)

  // A second failed run keeps `from` at pending.from and extends `to` to the new head.
  const laterHead = 'f'.repeat(40)
  const failedAgain = planCloudSourceLockAfterStage({
    lock: base,
    heads: [{ name: 'node', from: IMPORT_PIN, head: laterHead }],
    outcomes: [{ name: 'node', installed: false, proposal_id: 'cp-new', reason: 'not staged: Volume/VolumeManager.md' }],
  })
  if (!('lock' in failedAgain)) throw new Error('expected a lock')
  expect(failedAgain.lock.watchers.node).toEqual({
    commit: VOLUME_PIN,
    verified_at: '2026-12-04',
    pending: {
      from: IMPORT_PIN,
      to: laterHead,
      proposal_id: 'cp-new',
      reason: 'not staged: Volume/VolumeManager.md',
    },
  })

  // Success advances the commit and clears pending.
  const cleared = planCloudSourceLockAfterStage({
    lock: failedAgain.lock,
    heads: [{ name: 'node', from: IMPORT_PIN, head: laterHead }],
    outcomes: [{ name: 'node', installed: true }],
  })
  if (!('lock' in cleared)) throw new Error('expected a lock')
  expect(cleared.lock.watchers.node).toEqual({ commit: laterHead })
  expect(serializeCloudSourceLock(cleared.lock)).not.toContain('pending:')

  // If the tracked head no longer extends past pending.from, the stale range clears while the
  // reviewed commit and verified_at stay untouched.
  const emptyRange = planCloudSourceLockAfterStage({
    lock: base,
    heads: [{ name: 'node', from: IMPORT_PIN, head: IMPORT_PIN }],
    outcomes: [{ name: 'node', installed: false, reason: 'no cloud page staged for watcher' }],
  })
  if (!('lock' in emptyRange)) throw new Error('expected a lock')
  expect(emptyRange.lock.watchers.node).toEqual({ commit: VOLUME_PIN, verified_at: '2026-12-04' })
})

it('keeps unchanged verified pins byte-stable and rejects malformed install plans', () => {
  const lock: CloudSourceLock = {
    schema_version: 1,
    watchers: { node: { commit: COMMIT, verified_at: '2026-12-04' } },
  }
  // No install and no upstream movement: no pending block is invented and verified_at stays.
  const unchanged = planCloudSourceLockAfterStage({
    lock,
    heads: [{ name: 'node', from: COMMIT, head: COMMIT }],
    outcomes: [{ name: 'node', installed: false, reason: 'no cloud page staged for watcher' }],
  })
  if (!('lock' in unchanged)) throw new Error('expected a lock')
  expect(unchanged.lock.watchers.node).toEqual({ commit: COMMIT, verified_at: '2026-12-04' })
  expect(serializeCloudSourceLock(unchanged.lock)).toBe(serializeCloudSourceLock(lock))

  expect(codesOf(planCloudSourceLockAfterStage({ lock, heads: [], outcomes: [{ name: 'node', installed: true }] })))
    .toContain('CLOUD_SOURCE_LOCK_INCOMPLETE')
  expect(codesOf(planCloudSourceLockAfterStage({
    lock, heads: [{ name: 'node', from: COMMIT, head: OTHER_COMMIT }], outcomes: [],
  }))).toContain('CLOUD_SOURCE_LOCK_INCOMPLETE')
  expect(codesOf(planCloudSourceLockAfterStage({
    lock, heads: [{ name: 'node', from: COMMIT, head: OTHER_COMMIT }],
    outcomes: [{ name: 'node', installed: true }, { name: 'ghost', installed: true }],
  }))).toContain('CLOUD_SOURCE_LOCK_UNKNOWN')
  expect(codesOf(planCloudSourceLockAfterStage({
    lock, heads: [{ name: 'node', from: COMMIT, head: 'HEAD' }],
    outcomes: [{ name: 'node', installed: true }],
  }))).toContain('CLOUD_SOURCE_LOCK_INVALID')
  expect(codesOf(planCloudSourceLockAfterStage({
    lock, heads: [{ name: 'node', from: COMMIT, head: OTHER_COMMIT }],
    outcomes: [{ name: 'node', installed: false, reason: 'line\nbreak' }],
  }))).toContain('CLOUD_SOURCE_LOCK_INVALID')
  expect(codesOf(planCloudSourceLockAfterStage({
    lock, heads: [{ name: 'node', from: COMMIT, head: OTHER_COMMIT }],
    outcomes: [{ name: 'node', installed: false, proposal_id: 'bad id' }],
  }))).toContain('CLOUD_SOURCE_LOCK_INVALID')
})

it('fails closed when a pin is not an ancestor of the tracked head', () => {
  expect(validateCloudSourceAncestry([{ name: 'node', from: COMMIT, to: OTHER_COMMIT, ancestor: true }])).toEqual([])
  const errors = validateCloudSourceAncestry([
    { name: 'node', from: COMMIT, to: OTHER_COMMIT, ancestor: true },
    { name: 'rust', from: OTHER_COMMIT, to: COMMIT, ancestor: false },
  ])
  expect(errors.map(error => error.code)).toEqual(['CLOUD_SOURCE_LOCK_ANCESTRY'])
  expect(errors[0].message).toContain('rust')
})

// ---------------------------------------------------------------------------
// Synthetic Git fixtures — one generator, two languages
// ---------------------------------------------------------------------------

interface Fixture {
  root: string
  upstream: string
  repositoryRoot: string
}

/** Isolated Git configuration keeps the fixture independent of the operator's setup. */
function fixtureGitEnvironment(): NodeJS.ProcessEnv {
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')))
  Object.assign(env, {
    GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null', GIT_AUTHOR_NAME: 'Cloud Source Fixture',
    GIT_AUTHOR_EMAIL: 'cloud-source@example.test', GIT_COMMITTER_NAME: 'Cloud Source Fixture',
    GIT_COMMITTER_EMAIL: 'cloud-source@example.test',
  })
  return env
}

async function git(repository: string, ...args: string[]): Promise<string> {
  return (await exec('git', ['-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', '-c', 'core.autocrlf=false',
    '-C', repository, ...args], { env: fixtureGitEnvironment(), maxBuffer: 8 * 1024 * 1024 })).stdout.trim()
}

/** The real Git binary, resolved before any shim can shadow it on `PATH`. */
async function realGit(): Promise<string> {
  return (await exec('/bin/sh', ['-c', 'command -v git'])).stdout.trim()
}

interface GitShim {
  /** Every invocation the adapter made, one command line per line. */
  log: string
  restore: () => void
}

/**
 * Put a `git` shim first on `PATH` for one call, recording each invocation.
 *
 * `forward` proves how often the adapter runs a probe; `hang` blocks instead of running Git,
 * which is how the timeout branch is forced without depending on host load. The shim is
 * installed only around the call under test: fixture setup must use the real binary.
 */
async function installGitShim(root: string, behavior: 'forward' | 'hang'): Promise<GitShim> {
  const bin = join(root, 'shim-bin')
  const log = join(root, 'git-invocations.log')
  await mkdir(bin, { recursive: true })
  await writeFile(log, '')
  const forward = behavior === 'forward' ? `exec '${await realGit()}' "$@"\n` : 'exec sleep 30\n'
  await writeFile(join(bin, 'git'), `#!/bin/sh\nprintf '%s\\n' "$*" >> '${log}'\n${forward}`)
  await chmod(join(bin, 'git'), 0o755)
  const saved = process.env.PATH
  process.env.PATH = `${bin}:${saved ?? ''}`
  return {
    log,
    restore: () => {
      if (saved === undefined) delete process.env.PATH
      else process.env.PATH = saved
    },
  }
}

async function write(root: string, path: string, text: string): Promise<void> {
  await mkdir(dirname(join(root, path)), { recursive: true })
  await writeFile(join(root, path), text)
}

async function temp(prefix = 'cloud-source-'): Promise<Fixture> {
  const root = await realpath(await mkdtemp(join(tmpdir(), prefix)))
  onTestFinished(() => rm(root, { recursive: true, force: true }))
  const upstream = join(root, 'upstream'), repositoryRoot = join(root, 'repo')
  await mkdir(upstream, { recursive: true })
  await mkdir(repositoryRoot, { recursive: true })
  await git(upstream, 'init', '--quiet', '--initial-branch=v3.0.x', '--object-format=sha1', '--template=')
  return { root, upstream, repositoryRoot }
}

async function commit(repository: string, message: string): Promise<string> {
  await git(repository, 'add', '--all')
  await git(repository, 'commit', '--quiet', '-m', message)
  return git(repository, 'rev-parse', 'HEAD')
}

const TS_FILES = {
  'src/client.ts': 'export class MilvusClient {}\n',
  'src/volume.ts': 'export class VolumeManager {\n  async createVolume(): Promise<void> {}\n',
  'src/nested/deep/util.ts': 'export const noop = () => {}\n',
  'docs/readme.md': '# Unwatched\n',
}

const RS_FILES = {
  'src/client.rs': 'pub struct Client {}\n',
  'src/volume.rs': 'pub struct VolumeManager {\n    pub fn create_volume(&self) {}\n}\n',
  'src/nested/deep/util.rs': 'pub fn noop() {}\n',
  'docs/readme.md': '# Unwatched\n',
}

const nodeConfig: CloudSourceConfig = {
  schema_version: 1,
  watchers: [{
    name: 'node', repository: 'milvus-io/milvus-sdk-node', track: 'v3.0.x',
    source_globs: ['src/**/*.ts'], cloud_pages: ['Volume/VolumeManager.md'],
  }],
}

const rustConfig: CloudSourceConfig = {
  schema_version: 1,
  watchers: [{
    name: 'rust', repository: 'milvus-io/milvus-sdk-rust', track: 'v3.0.x',
    source_globs: ['src/**/*.rs'], cloud_pages: ['Volume/VolumeManager.md'],
  }],
}

function lockFor(name: string, commit: string): CloudSourceLock {
  return { schema_version: 1, watchers: { [name]: { commit } } }
}

/** Plant a tree, commit it as the pin, then apply `change` and commit that as the head. */
async function prepare(fixture: Fixture, files: Record<string, string>,
  change: (repository: string) => Promise<void>): Promise<{ pin: string; head: string }> {
  for (const [path, text] of Object.entries(files)) await write(fixture.upstream, path, text)
  const pin = await commit(fixture.upstream, 'Pinned source')
  await change(fixture.upstream)
  const head = await commit(fixture.upstream, 'Tracked source change')
  return { pin, head }
}

// ---------------------------------------------------------------------------
// Diff extraction
// ---------------------------------------------------------------------------

it('reports added, modified, deleted and renamed files', async () => {
  const fixture = await temp('cloud-source-status-')
  const { pin, head } = await prepare(fixture, TS_FILES, async repository => {
    await write(repository, 'src/added.ts', 'export const added = true\n')
    await write(repository, 'src/volume.ts', 'export class VolumeManager {\n  async createVolume(): Promise<string> { return "" }\n')
    await git(repository, 'rm', '--quiet', 'src/client.ts')
    await git(repository, 'mv', 'src/nested/deep/util.ts', 'src/nested/deep/helpers.ts')
  })
  const diff = await extractCloudSourceDiff({ config: nodeConfig, lock: lockFor('node', pin), upstream: fixture.upstream,
    repositoryRoot: fixture.repositoryRoot })

  expect(diff.upToDate).toBe(false)
  expect(diff.truncated).toBe(false)
  expect(diff.watchers).toHaveLength(1)
  const [watcher] = diff.watchers
  expect(watcher).toMatchObject({ name: 'node', track: 'v3.0.x', from: pin, to: head, truncated: false })
  expect([...watcher.changed].sort((left, right) => left.path.localeCompare(right.path))).toEqual([
    { path: 'src/added.ts', status: 'added' },
    { path: 'src/client.ts', status: 'deleted' },
    { path: 'src/nested/deep/helpers.ts', status: 'renamed', previousPath: 'src/nested/deep/util.ts' },
    { path: 'src/volume.ts', status: 'modified' },
  ])
  // The unwatched docs tree never reaches the diff.
  expect(watcher.diffText).not.toContain('docs/readme.md')
  expect(watcher.diffText).toContain('+export const added = true')
  expect(watcher.diffText).toContain('rename to src/nested/deep/helpers.ts')
  expect(watcher.droppedFiles).toEqual([])
  expect(diff.heads).toEqual([{ name: 'node', from: pin, head }])
})

it('reports no changes when the pin is the tracked head', async () => {
  const fixture = await temp('cloud-source-clean-')
  for (const [path, text] of Object.entries(TS_FILES)) await write(fixture.upstream, path, text)
  const pin = await commit(fixture.upstream, 'Pinned source')
  // An unrelated commit that touches no watched file must not report drift.
  await write(fixture.upstream, 'docs/readme.md', '# Unwatched, changed\n')
  const head = await commit(fixture.upstream, 'Unwatched change')

  const diff = await extractCloudSourceDiff({ config: nodeConfig, lock: lockFor('node', pin), upstream: fixture.upstream,
    repositoryRoot: fixture.repositoryRoot })
  expect(diff.upToDate).toBe(true)
  expect(diff.truncated).toBe(false)
  expect(diff.watchers[0]).toMatchObject({ changed: [], diffText: '', droppedFiles: [], truncated: false, to: head })
  expect(diff.heads[0].head).toBe(head)
})

it('is up to date only when every watcher is clean', async () => {
  const fixture = await temp('cloud-source-multi-')
  for (const [path, text] of Object.entries({
    ...TS_FILES, ...RS_FILES, 'src/main.rs': 'pub fn main() {}\n',
  })) await write(fixture.upstream, path, text)
  // One commit both watchers pin at.
  const pin = await commit(fixture.upstream, 'Pinned source')
  const cleanConfig: CloudSourceConfig = {
    schema_version: 1,
    watchers: [
      { ...nodeConfig.watchers[0], name: 'node' },
      { ...rustConfig.watchers[0], name: 'rust' },
    ],
  }
  const lock: CloudSourceLock = { schema_version: 1, watchers: { node: { commit: pin }, rust: { commit: pin } } }
  const clean = await extractCloudSourceDiff({ config: cleanConfig, lock, upstream: fixture.upstream, repositoryRoot: fixture.repositoryRoot })
  expect(clean.upToDate).toBe(true)
  expect(clean.watchers.map(watcher => watcher.changed)).toEqual([[], []])

  // Only the Rust watcher's files move.
  await write(fixture.upstream, 'src/main.rs', 'pub fn main() { println!("hi"); }\n')
  await commit(fixture.upstream, 'Rust-only change')
  const mixed = await extractCloudSourceDiff({ config: cleanConfig, lock, upstream: fixture.upstream, repositoryRoot: fixture.repositoryRoot })
  expect(mixed.upToDate).toBe(false)
  expect(mixed.watchers[0].changed).toEqual([])
  expect(mixed.watchers[1].changed).toEqual([{ path: 'src/main.rs', status: 'modified' }])
})

it('diffs from pending.from when a watcher carries a pending retry range', async () => {
  const fixture = await temp('cloud-source-pending-')
  for (const [path, text] of Object.entries(TS_FILES)) await write(fixture.upstream, path, text)
  const pinA = await commit(fixture.upstream, 'Pinned source')
  await write(fixture.upstream, 'src/volume.ts', 'export class VolumeManager { async createVolume() {} }\n')
  const pinB = await commit(fixture.upstream, 'Failed range head')
  await write(fixture.upstream, 'src/client.ts', 'export class MilvusClient { open() {} }\n')
  const headC = await commit(fixture.upstream, 'Later head')

  const lock: CloudSourceLock = {
    schema_version: 1,
    watchers: {
      node: {
        commit: pinB,
        pending: { from: pinA, to: pinB, proposal_id: 'cp-volume', reason: 'not staged' },
      },
    },
  }
  const diff = await extractCloudSourceDiff({ config: nodeConfig, lock, upstream: fixture.upstream, repositoryRoot: fixture.repositoryRoot })
  // The retained commit is pinB, but the pending range retries from pinA, so both changes are
  // visible instead of silently dropping the failed range between pinA and pinB.
  expect(diff.heads).toEqual([{ name: 'node', from: pinA, head: headC }])
  expect(diff.watchers[0].from).toBe(pinA)
  expect(diff.watchers[0].changed.map(change => change.path).sort()).toEqual(['src/client.ts', 'src/volume.ts'])
})

it('proves the extractor is language-agnostic: the same code path serves .ts and .rs', async () => {
  const fixture = await temp('cloud-source-languages-')
  const { pin, head } = await prepare(fixture, { ...TS_FILES, ...RS_FILES }, async repository => {
    await write(repository, 'src/volume.ts', 'export class VolumeManager {\n  async createVolume(): Promise<string> { return "v" }\n')
    await write(repository, 'src/volume.rs', 'pub struct VolumeManager {\n    pub fn create_volume(&self) -> String { String::new() }\n}\n')
  })
  // Distinct globs, identical configuration shape, identical call — no parser in sight.
  const node = await extractCloudSourceDiff({ config: nodeConfig, lock: lockFor('node', pin), upstream: fixture.upstream,
    repositoryRoot: fixture.repositoryRoot })
  const rust = await extractCloudSourceDiff({ config: rustConfig, lock: lockFor('rust', pin), upstream: fixture.upstream,
    repositoryRoot: fixture.repositoryRoot })

  expect(node.watchers[0].changed).toEqual([{ path: 'src/volume.ts', status: 'modified' }])
  expect(rust.watchers[0].changed).toEqual([{ path: 'src/volume.rs', status: 'modified' }])
  expect(node.watchers[0].to).toBe(head)
  expect(rust.watchers[0].to).toBe(head)
  expect(node.watchers[0].diffText).toContain('export class VolumeManager')
  expect(rust.watchers[0].diffText).toContain('pub struct VolumeManager')
  // Each watcher sees only its own language.
  expect(node.watchers[0].diffText).not.toContain('.rs')
  expect(rust.watchers[0].diffText).not.toContain('.ts')
})

it('unmatched globs are silent, not an error', async () => {
  const fixture = await temp('cloud-source-nomatch-')
  for (const [path, text] of Object.entries(TS_FILES)) await write(fixture.upstream, path, text)
  const pin = await commit(fixture.upstream, 'Pinned source')
  await write(fixture.upstream, 'src/volume.rs', 'pub fn unrelated() {}\n')
  await commit(fixture.upstream, 'Rust file only')

  const diff = await extractCloudSourceDiff({ config: nodeConfig, lock: lockFor('node', pin), upstream: fixture.upstream,
    repositoryRoot: fixture.repositoryRoot })
  expect(diff.upToDate).toBe(true)
})

it('truncates at a hunk boundary and names what it dropped', async () => {
  const fixture = await temp('cloud-source-budget-')
  const big = (marker: string) => `export const value = ${JSON.stringify(`${marker}-`.repeat(40))}\n`
  const initial: Record<string, string> = {}
  for (let index = 0; index < 6; index++) initial[`src/module-${index}.ts`] = big(`pin-${index}`)
  for (const [path, text] of Object.entries(initial)) await write(fixture.upstream, path, text)
  const pin = await commit(fixture.upstream, 'Pinned source')
  for (let index = 0; index < 6; index++) {
    const path = `src/module-${index}.ts`
    // Two distant hunks per file, so a mid-file cut is observable.
    const original = await readFile(join(fixture.upstream, path), 'utf8')
    await write(fixture.upstream, path, `${original}${'// padding\n'.repeat(30)}${big(`head-${index}`)}`)
  }
  await commit(fixture.upstream, 'Changed every module')

  const full = await extractCloudSourceDiff({ config: nodeConfig, lock: lockFor('node', pin), upstream: fixture.upstream,
    repositoryRoot: fixture.repositoryRoot, maxDiffBytes: 10 * 1024 * 1024 })
  expect(full.truncated).toBe(false)
  expect(full.watchers[0].droppedFiles).toEqual([])
  expect(full.watchers[0].changed).toHaveLength(6)

  // Each module's patch is ~1.1 KiB; a 2.4 KiB budget admits two of the six.
  const budget = 2400
  const cut = await extractCloudSourceDiff({ config: nodeConfig, lock: lockFor('node', pin), upstream: fixture.upstream,
    repositoryRoot: fixture.repositoryRoot, maxDiffBytes: budget })
  const watcher = cut.watchers[0]
  expect(cut.truncated).toBe(true)
  expect(watcher.truncated).toBe(true)
  expect(watcher.changed).toHaveLength(6)
  expect(watcher.droppedFiles.length).toBeGreaterThan(0)
  expect(watcher.droppedFiles.length).toBeLessThan(6)
  expect(Buffer.byteLength(watcher.diffText, 'utf8')).toBeLessThanOrEqual(budget)
  // Nothing was cut mid-hunk: every `@@` header that appears owns a complete body.
  const emitted = watcher.changed.filter(change => !watcher.droppedFiles.includes(change.path)).map(change => change.path)
  for (const path of emitted) expect(watcher.diffText).toContain(`diff --git a/${path} b/${path}`)
  for (const path of watcher.droppedFiles) expect(watcher.diffText).not.toContain(`diff --git a/${path} b/${path}`)
  // Dropping is a fact about each file, not a stop-the-world cutoff: the budget is spent
  // exactly on the files that fit, so the emitted set is stable across runs.
  expect(new Set([...emitted, ...watcher.droppedFiles])).toEqual(new Set(watcher.changed.map(change => change.path)))
  expect(watcher.partialFiles.filter(path => watcher.droppedFiles.includes(path))).toEqual(watcher.partialFiles)
})

it('keeps whole hunks of the straddling file and reports it as partial', async () => {
  const fixture = await temp('cloud-source-partial-')
  const padding = '// between\n'.repeat(20)
  const long = (label: string) => `export const ${label} = ${JSON.stringify('x'.repeat(120))}\n`
  // src/b.ts changes at the top and at the bottom, with more than 2x context unchanged
  // lines between them, so Git reports two separate hunks.
  await write(fixture.upstream, 'src/a.ts', 'export const a = 1\n')
  await write(fixture.upstream, 'src/b.ts', `${long('first')}${padding}${long('last')}`)
  const pin = await commit(fixture.upstream, 'Pinned source')
  await write(fixture.upstream, 'src/a.ts', 'export const a = 2\n')
  await write(fixture.upstream, 'src/b.ts', `${long('first-v2')}${padding}${long('last-v2')}`)
  await commit(fixture.upstream, 'Changed both files')

  const full = await extractCloudSourceDiff({ config: nodeConfig, lock: lockFor('node', pin), upstream: fixture.upstream,
    repositoryRoot: fixture.repositoryRoot, maxDiffBytes: 10 * 1024 * 1024 })
  const text = full.watchers[0].diffText
  const hunkStarts = [...text.matchAll(/^@@ /gm)].map(match => match.index!)
  // a.ts's hunk, then src/b.ts's first and second hunks.
  expect(hunkStarts).toHaveLength(3)
  // A budget that ends exactly where src/b.ts's second hunk begins admits the first.
  const budget = Buffer.byteLength(text.slice(0, hunkStarts[2]), 'utf8')

  const cut = await extractCloudSourceDiff({ config: nodeConfig, lock: lockFor('node', pin), upstream: fixture.upstream,
    repositoryRoot: fixture.repositoryRoot, maxDiffBytes: budget })
  const watcher = cut.watchers[0]
  expect(watcher.changed.map(change => change.path)).toEqual(['src/a.ts', 'src/b.ts'])
  expect(watcher.droppedFiles).toEqual(['src/b.ts'])
  expect(watcher.partialFiles).toEqual(['src/b.ts'])
  expect(watcher.truncated).toBe(true)
  expect(cut.truncated).toBe(true)
  // src/a.ts is intact and src/b.ts shows its first hunk only — never a cut-off hunk body.
  expect(watcher.diffText).toContain('diff --git a/src/a.ts b/src/a.ts')
  expect(watcher.diffText).toContain('diff --git a/src/b.ts b/src/b.ts')
  expect(watcher.diffText).toContain('+export const a = 2')
  expect(watcher.diffText).toContain('-export const first =')
  expect(watcher.diffText).not.toContain('-export const last =')
  expect(watcher.diffText.trimEnd()).toBe(text.slice(0, hunkStarts[2]).trimEnd())
})

it('rejects a pin that is not in the checkout', async () => {
  const fixture = await temp('cloud-source-badpin-')
  for (const [path, text] of Object.entries(TS_FILES)) await write(fixture.upstream, path, text)
  await commit(fixture.upstream, 'Pinned source')
  await expect(extractCloudSourceDiff({ config: nodeConfig, lock: lockFor('node', COMMIT), upstream: fixture.upstream,
    repositoryRoot: fixture.repositoryRoot })).rejects.toMatchObject({ code: 'CLOUD_SOURCE_PIN_MISSING' })
})

it('rejects an unknown track and a missing checkout', async () => {
  const fixture = await temp('cloud-source-badtrack-')
  for (const [path, text] of Object.entries(TS_FILES)) await write(fixture.upstream, path, text)
  const pin = await commit(fixture.upstream, 'Pinned source')
  await expect(extractCloudSourceDiff({
    config: { ...nodeConfig, watchers: [{ ...nodeConfig.watchers[0], track: 'v9.9.x' }] },
    lock: lockFor('node', pin), upstream: fixture.upstream, repositoryRoot: fixture.repositoryRoot,
  })).rejects.toMatchObject({ code: 'CLOUD_SOURCE_TRACK_MISSING' })
  await expect(extractCloudSourceDiff({ config: nodeConfig, lock: lockFor('node', pin),
    upstream: join(fixture.root, 'absent'), repositoryRoot: fixture.repositoryRoot }))
    .rejects.toMatchObject({ code: 'CLOUD_SOURCE_CHECKOUT_MISSING' })
})

it('fails closed when the tracked branch was deleted but its tag survives', async () => {
  const fixture = await temp('cloud-source-deleted-track-')
  for (const [path, text] of Object.entries(TS_FILES)) await write(fixture.upstream, path, text)
  const pin = await commit(fixture.upstream, 'Pinned source')
  // A release tag freezes at the pin while the branch the watcher tracks disappears. Following
  // the tag would keep reporting "up to date" forever, so this must be its own failure.
  await git(fixture.upstream, 'tag', 'v3.0.x')
  await git(fixture.upstream, 'checkout', '--quiet', '--detach')
  await git(fixture.upstream, 'branch', '--quiet', '-D', 'v3.0.x')

  const error = await extractCloudSourceDiff({ config: nodeConfig, lock: lockFor('node', pin), upstream: fixture.upstream,
    repositoryRoot: fixture.repositoryRoot }).catch(caught => caught)
  expect(error).toBeInstanceOf(CloudSourceDiffError)
  expect(error.code).toBe('CLOUD_SOURCE_TRACK_DELETED')
  expect(error.code).not.toBe('CLOUD_SOURCE_TRACK_MISSING')
  expect(error.message).toContain('v3.0.x')
  expect(error.message).toContain('tag')
  expect(error.message).toContain('configuration')
})

it('follows a tag only when the watcher declares track_kind: tag', async () => {
  const fixture = await temp('cloud-source-tag-track-')
  for (const [path, text] of Object.entries(TS_FILES)) await write(fixture.upstream, path, text)
  const pin = await commit(fixture.upstream, 'Pinned source')
  await git(fixture.upstream, 'tag', 'v3.0.x')
  await write(fixture.upstream, 'src/volume.ts', 'export class VolumeManager { async createVolume() {} }\n')
  const head = await commit(fixture.upstream, 'Untagged branch change')

  const byTag = await extractCloudSourceDiff({ config: { ...nodeConfig,
    watchers: [{ ...nodeConfig.watchers[0], track_kind: 'tag' as const }] }, lock: lockFor('node', pin),
    upstream: fixture.upstream, repositoryRoot: fixture.repositoryRoot })
  expect(byTag.watchers[0].to).toBe(pin)
  expect(byTag.upToDate).toBe(true)

  // The same name without the declaration is a branch, so the new commit is the head.
  const byBranch = await extractCloudSourceDiff({ config: nodeConfig, lock: lockFor('node', pin),
    upstream: fixture.upstream, repositoryRoot: fixture.repositoryRoot })
  expect(byBranch.watchers[0].to).toBe(head)
  expect(byBranch.upToDate).toBe(false)
})

it('pins rename detection and hunk boundaries against hostile repository config', async () => {
  const fixture = await temp('cloud-source-hostile-config-')
  const module = (name: string) => Array.from({ length: 40 }, (_, index) => `export const ${name}${index} = ${index}`).join('\n') + '\n'
  const style = 'def f():\n    a = 1\n    b = 2\n\ndef g():\n    c = 3\n'
  await write(fixture.upstream, 'src/alpha.ts', module('alpha'))
  await write(fixture.upstream, 'src/beta.ts', module('beta'))
  await write(fixture.upstream, 'src/style.ts', style)
  const pin = await commit(fixture.upstream, 'Pinned source')
  await git(fixture.upstream, 'mv', 'src/alpha.ts', 'src/alpha-renamed.ts')
  await write(fixture.upstream, 'src/alpha-renamed.ts', module('alpha').replace('alpha0 = 0', 'alpha0 = 100'))
  await git(fixture.upstream, 'mv', 'src/beta.ts', 'src/beta-renamed.ts')
  await write(fixture.upstream, 'src/beta-renamed.ts', module('beta').replace('beta0 = 0', 'beta0 = 100'))
  // Duplicating the first line of an indented block is where Git's indent heuristic shifts the
  // hunk, so the emitted header distinguishes the two settings.
  await write(fixture.upstream, 'src/style.ts', `def f():\n${style}`)
  const head = await commit(fixture.upstream, 'Renames and an indented insertion')

  // What an operator's clone can carry: a rename limit too small for two renames, and the
  // readability heuristic enabled. Both would change the classifier's answer.
  await git(fixture.upstream, 'config', 'diff.renameLimit', '1')
  await git(fixture.upstream, 'config', 'diff.indentHeuristic', 'true')

  // Raw Git in the same checkout shows the behaviour the adapter's pins must override.
  const rawStatus = await git(fixture.upstream, 'diff', '--name-status', pin, head)
  expect(rawStatus).toContain('D\tsrc/alpha.ts')
  expect(rawStatus).toContain('A\tsrc/alpha-renamed.ts')
  expect(rawStatus).not.toContain('R')
  const rawPatch = await git(fixture.upstream, 'diff', '--no-color', '-U3', '--inter-hunk-context=0',
    pin, head, '--', 'src/style.ts')
  expect(rawPatch).toContain('@@ -1,3 +1,4 @@\n+def f():\n def f():')

  const diff = await extractCloudSourceDiff({ config: nodeConfig, lock: lockFor('node', pin), upstream: fixture.upstream,
    repositoryRoot: fixture.repositoryRoot })
  const watcher = diff.watchers[0]
  expect(watcher.changed).toHaveLength(3)
  expect(watcher.changed).toContainEqual({ path: 'src/alpha-renamed.ts', status: 'renamed', previousPath: 'src/alpha.ts' })
  expect(watcher.changed).toContainEqual({ path: 'src/beta-renamed.ts', status: 'renamed', previousPath: 'src/beta.ts' })
  expect(watcher.changed).toContainEqual({ path: 'src/style.ts', status: 'modified' })
  // The pinned heuristic starts the hunk at the enclosing line, not one line lower.
  expect(watcher.diffText).toContain('@@ -1,4 +1,5 @@\n def f():\n+def f():')
  expect(watcher.diffText).not.toContain('@@ -1,3 +1,4 @@\n+def f():\n def f():')
  expect(watcher.droppedFiles).toEqual([])
})

it('fails closed when the pin is on a diverged branch', async () => {
  const fixture = await temp('cloud-source-diverge-')
  for (const [path, text] of Object.entries(TS_FILES)) await write(fixture.upstream, path, text)
  const pin = await commit(fixture.upstream, 'Pinned source')
  // Rewrite the tracked branch: the old pin is no longer an ancestor of the head.
  await git(fixture.upstream, 'checkout', '--quiet', '--orphan', 'rewritten')
  await write(fixture.upstream, 'src/volume.ts', 'export class Rewritten {}\n')
  await commit(fixture.upstream, 'Rewritten history')
  await git(fixture.upstream, 'branch', '--quiet', '--force', 'v3.0.x', 'rewritten')

  const error = await extractCloudSourceDiff({ config: nodeConfig, lock: lockFor('node', pin), upstream: fixture.upstream,
    repositoryRoot: fixture.repositoryRoot }).catch(caught => caught)
  expect(error).toBeInstanceOf(CloudSourceDiffError)
  expect(error.code).toBe('CLOUD_SOURCE_LOCK_ANCESTRY')
  expect(error.message).toContain(pin)
})

it('probes the shallow state once per extraction and still refuses a shallow clone', async () => {
  const fixture = await temp('cloud-source-shallow-')
  for (const [path, text] of Object.entries({ ...TS_FILES, ...RS_FILES })) await write(fixture.upstream, path, text)
  const pin = await commit(fixture.upstream, 'Pinned source')
  const config: CloudSourceConfig = {
    schema_version: 1,
    watchers: [{ ...nodeConfig.watchers[0], name: 'node' }, { ...rustConfig.watchers[0], name: 'rust' }],
  }
  const lock: CloudSourceLock = { schema_version: 1, watchers: { node: { commit: pin }, rust: { commit: pin } } }

  const shim = await installGitShim(fixture.root, 'forward')
  try {
    const diff = await extractCloudSourceDiff({ config, lock, upstream: fixture.upstream, repositoryRoot: fixture.repositoryRoot })
    expect(diff.upToDate).toBe(true)
  } finally {
    shim.restore()
  }
  const probes = (await readFile(shim.log, 'utf8')).split('\n').filter(line => line.includes('--is-shallow-repository'))
  // Two watchers, one history-shape probe: the checkout's shallow state is not per watcher.
  expect(probes).toHaveLength(1)

  const shallow = join(fixture.root, 'shallow')
  await exec('git', ['clone', '--quiet', '--depth', '1', '--no-local', `file://${fixture.upstream}`, shallow],
    { env: fixtureGitEnvironment(), maxBuffer: 8 * 1024 * 1024 })
  await expect(extractCloudSourceDiff({ config: nodeConfig, lock: lockFor('node', pin),
    upstream: shallow, repositoryRoot: fixture.repositoryRoot }))
    .rejects.toMatchObject({ code: 'CLOUD_SOURCE_GIT_ERROR', message: expect.stringContaining('Shallow') })
})

it('rejects a missing lock entry and invalid budgets', async () => {
  const fixture = await temp('cloud-source-inputs-')
  for (const [path, text] of Object.entries(TS_FILES)) await write(fixture.upstream, path, text)
  const pin = await commit(fixture.upstream, 'Pinned source')
  await expect(extractCloudSourceDiff({ config: nodeConfig, lock: { schema_version: 1, watchers: {} },
    upstream: fixture.upstream, repositoryRoot: fixture.repositoryRoot }))
    .rejects.toMatchObject({ code: 'CLOUD_SOURCE_PIN_MISSING' })
  for (const maxDiffBytes of [0, -1, 1.5]) {
    await expect(extractCloudSourceDiff({ config: nodeConfig, lock: lockFor('node', pin),
      upstream: fixture.upstream, repositoryRoot: fixture.repositoryRoot, maxDiffBytes }))
      .rejects.toBeInstanceOf(CloudSourceDiffError)
  }
  for (const gitLimits of [{ maxBufferBytes: 0 }, { timeoutMs: -5 }]) {
    await expect(extractCloudSourceDiff({ config: nodeConfig, lock: lockFor('node', pin),
      upstream: fixture.upstream, repositoryRoot: fixture.repositoryRoot, gitLimits }))
      .rejects.toMatchObject({ code: 'CLOUD_SOURCE_GIT_ERROR' })
  }
})

it('classifies a Git output bound separately from an exit status', async () => {
  const fixture = await temp('cloud-source-buffer-')
  const { pin } = await prepare(fixture, { 'src/volume.ts': 'export const volume = 1\n' }, async repository => {
    await write(repository, 'src/volume.ts',
      `${Array.from({ length: 80 }, (_, index) => `export const volume${index} = ${index}`).join('\n')}\n`)
  })
  const error = await extractCloudSourceDiff({ config: nodeConfig, lock: lockFor('node', pin), upstream: fixture.upstream,
    repositoryRoot: fixture.repositoryRoot, gitLimits: { maxBufferBytes: 512 } }).catch(caught => caught)
  expect(error).toBeInstanceOf(CloudSourceDiffError)
  expect(error.code).toBe('CLOUD_SOURCE_GIT_OUTPUT_TOO_LARGE')
  expect(error.message).toContain('512')

  // The same checkout succeeds with the normal bound: the code names the bound, not the repo.
  const diff = await extractCloudSourceDiff({ config: nodeConfig, lock: lockFor('node', pin), upstream: fixture.upstream,
    repositoryRoot: fixture.repositoryRoot })
  expect(diff.watchers[0].changed).toEqual([{ path: 'src/volume.ts', status: 'modified' }])
})

it('classifies a Git timeout separately from an exit status', async () => {
  const fixture = await temp('cloud-source-timeout-')
  const pin = await seed(fixture)
  const shim = await installGitShim(fixture.root, 'hang')
  try {
    const error = await extractCloudSourceDiff({ config: nodeConfig, lock: lockFor('node', pin), upstream: fixture.upstream,
      repositoryRoot: fixture.repositoryRoot, gitLimits: { timeoutMs: 250 } }).catch(caught => caught)
    expect(error).toBeInstanceOf(CloudSourceDiffError)
    expect(error.code).toBe('CLOUD_SOURCE_GIT_TIMEOUT')
    expect(error.message).toContain('250')
  } finally {
    shim.restore()
  }
})

it('never writes to the upstream checkout or the lock', async () => {
  const fixture = await temp('cloud-source-readonly-')
  const { pin } = await prepare(fixture, TS_FILES, async repository => {
    await write(repository, 'src/volume.ts', 'export class VolumeManager { async createVolume() {} }\n')
  })
  const before = await git(fixture.upstream, 'status', '--porcelain', '--untracked-files=all')
  const lockText = serializeCloudSourceLock(lockFor('node', pin))
  const diff = await extractCloudSourceDiff({ config: nodeConfig, lock: lockFor('node', pin), upstream: fixture.upstream,
    repositoryRoot: fixture.repositoryRoot })
  expect(await git(fixture.upstream, 'status', '--porcelain', '--untracked-files=all')).toBe(before)
  expect(serializeCloudSourceLock(lockFor('node', pin))).toBe(lockText)
  // A planned lock is returned, and only the caller may persist it.
  const planned = planCloudSourceLock({ lock: lockFor('node', pin), heads: diff.heads })
  expect('lock' in planned && planned.lock.watchers.node.commit).toBe(diff.heads[0].head)
})

// ---------------------------------------------------------------------------
// OpenAPI summary
// ---------------------------------------------------------------------------

const FRAGMENT = `${REST_OPENAPI_ROOT}/20-volume-operations-v2.json`
const fragmentDocument = {
  openapi: '3.0.1',
  info: { title: 'Volume', version: '1.0.0' },
  paths: {
    '/v2/volumes/create': {
      post: {
        operationId: 'createVolume',
        summary: 'Create a volume',
        tags: ['Volume Operations'],
        parameters: [
          { name: 'Authorization', in: 'header', required: true },
          { name: 'projectId', in: 'query', required: true },
        ],
        requestBody: { content: { 'application/json': { schema: { $ref: '#/components/schemas/CreateVolumeRequest' } } } },
        responses: { 200: { content: { 'application/json': { schema: { $ref: '#/components/schemas/VolumeResponse' } } } } },
      },
    },
    '/v2/volumes': {
      get: {
        summary: 'List volumes',
        parameters: [{ name: 'projectId', in: 'query' }, { name: 'projectId', in: 'query' }],
        responses: { 200: { content: { 'application/json': { schema: { $ref: '#/components/schemas/ListVolumesResponse' } } } } },
      },
    },
  },
  components: { schemas: { CreateVolumeRequest: {}, VolumeResponse: {}, ListVolumesResponse: {}, Unused: {} } },
}

it('extracts a compact OpenAPI capability summary from local fragments', async () => {
  const fixture = await temp('cloud-source-openapi-')
  await write(fixture.repositoryRoot, FRAGMENT, `${JSON.stringify(fragmentDocument, null, 2)}\n`)
  const pin = await seed(fixture)
  const config: CloudSourceConfig = { ...nodeConfig, rest_openapi_refs: [FRAGMENT] }
  const diff = await extractCloudSourceDiff({ config, lock: lockFor('node', pin), upstream: fixture.upstream,
    repositoryRoot: fixture.repositoryRoot })
  expect(diff.upToDate).toBe(true)
  expect(diff.openApiSummary).toEqual([{
    ref: FRAGMENT,
    operations: [
      { id: 'GET /v2/volumes', method: 'GET', path: '/v2/volumes', summary: 'List volumes', tags: [],
        parameters: ['projectId'], schemas: ['ListVolumesResponse'] },
      { id: 'POST /v2/volumes/create', method: 'POST', path: '/v2/volumes/create', operationId: 'createVolume',
        summary: 'Create a volume', tags: ['Volume Operations'], parameters: ['Authorization', 'projectId'],
        schemas: ['CreateVolumeRequest', 'VolumeResponse'] },
    ],
    schemas: ['CreateVolumeRequest', 'ListVolumesResponse', 'Unused', 'VolumeResponse'],
  }])
})

it('fails closed on unreadable, invalid or escaping OpenAPI refs', async () => {
  const fixture = await temp('cloud-source-openapi-bad-')
  await write(fixture.repositoryRoot, FRAGMENT, '{ not json')
  await expect(summarizeCloudSourceOpenApi(fixture.repositoryRoot, [FRAGMENT]))
    .rejects.toMatchObject({ code: 'CLOUD_SOURCE_REF_MISSING' })
  await expect(summarizeCloudSourceOpenApi(fixture.repositoryRoot, [`${REST_OPENAPI_ROOT}/absent.json`]))
    .rejects.toMatchObject({ code: 'CLOUD_SOURCE_REF_MISSING' })
  await expect(summarizeCloudSourceOpenApi(fixture.repositoryRoot, ['../outside.json']))
    .rejects.toMatchObject({ code: 'CLOUD_SOURCE_REF_MISSING' })
})

/** Commit the watched TypeScript tree and return its commit. */
async function seed(fixture: Fixture): Promise<string> {
  for (const [path, text] of Object.entries(TS_FILES)) await write(fixture.upstream, path, text)
  return commit(fixture.upstream, 'Pinned source')
}

// ---------------------------------------------------------------------------
// Path handling
// ---------------------------------------------------------------------------

it('attributes a path containing a space to its own change', async () => {
  // `diff --git a/x b/y` cannot disambiguate a path with a space, so the adapter diffs each
  // change separately; this guards that a spaced path never absorbs a neighbour's hunks.
  const fixture = await temp('cloud-source-spaced-')
  const { pin } = await prepare(fixture, { 'src/sp ace.ts': 'export const spaced = 1\n', 'src/plain.ts': 'export const plain = 1\n' },
    async repository => {
      await write(repository, 'src/sp ace.ts', 'export const spaced = 2\n')
      await write(repository, 'src/plain.ts', 'export const plain = 2\n')
    })
  const diff = await extractCloudSourceDiff({ config: nodeConfig, lock: lockFor('node', pin), upstream: fixture.upstream,
    repositoryRoot: fixture.repositoryRoot })
  const watcher = diff.watchers[0]
  expect(watcher.changed.map(change => change.path)).toEqual(['src/plain.ts', 'src/sp ace.ts'])
  expect(watcher.droppedFiles).toEqual([])
  // Both files' hunks are present exactly once.
  expect([...watcher.diffText.matchAll(/^\+export const plain = 2$/gm)]).toHaveLength(1)
  expect([...watcher.diffText.matchAll(/^\+export const spaced = 2$/gm)]).toHaveLength(1)
})

it('handles a quoted path end to end', async () => {
  const fixture = await temp('cloud-source-quoted-')
  const { pin } = await prepare(fixture, { 'src/plain.ts': 'export const x = 1\n' }, async repository => {
    await write(repository, 'src/quote"dq.ts', 'export const quoted = 1\n')
  })
  const diff = await extractCloudSourceDiff({ config: nodeConfig, lock: lockFor('node', pin), upstream: fixture.upstream,
    repositoryRoot: fixture.repositoryRoot })
  expect(diff.watchers[0].changed).toContainEqual({ path: 'src/quote"dq.ts', status: 'added' })
  expect(diff.watchers[0].droppedFiles).toEqual([])
  expect(diff.watchers[0].truncated).toBe(false)
})

it('emits each file section once when a file is replaced by a directory', async () => {
  // A `:(literal)` pathspec matches the directory a deleted path now names, so that change's
  // patch carries the directory's children. The children are their own changes and must not
  // appear twice, or the downstream agent reads a duplicated edit.
  const fixture = await temp('cloud-source-typechange-')
  await write(fixture.upstream, 'src/thing.ts', 'export const thing = 1\n')
  await write(fixture.upstream, 'src/other.ts', 'export const other = 1\n')
  const pin = await commit(fixture.upstream, 'Pinned source')
  await git(fixture.upstream, 'rm', '--quiet', 'src/thing.ts')
  await write(fixture.upstream, 'src/thing.ts/inner.ts', 'export const inner = 1\n')
  await write(fixture.upstream, 'src/other.ts', 'export const other = 2\n')
  await commit(fixture.upstream, 'File became a directory')

  const diff = await extractCloudSourceDiff({ config: nodeConfig, lock: lockFor('node', pin), upstream: fixture.upstream,
    repositoryRoot: fixture.repositoryRoot })
  const text = diff.watchers[0].diffText
  expect(diff.watchers[0].changed).toContainEqual({ path: 'src/thing.ts', status: 'deleted' })
  expect(diff.watchers[0].changed).toContainEqual({ path: 'src/thing.ts/inner.ts', status: 'added' })
  expect([...text.matchAll(/^\+export const inner = 1$/gm)]).toHaveLength(1)
  expect([...text.matchAll(/^diff --git a\/src\/thing\.ts\/inner\.ts /gm)]).toHaveLength(1)
  expect([...text.matchAll(/^\+export const other = 2$/gm)]).toHaveLength(1)
  expect(diff.watchers[0].droppedFiles).toEqual([])
})

it('never diffs a file outside the watch scope through a directory prefix', async () => {
  // `:(literal)src/util.ts` also matches the directory `src/util.ts/`, so without pruning the
  // patch would carry a sibling the glob never selected — an unexplained section that also
  // spends the byte budget.
  const fixture = await temp('cloud-source-scope-')
  await write(fixture.upstream, 'src/util.ts', 'export const util = 1\n')
  const pin = await commit(fixture.upstream, 'Pinned source')
  await git(fixture.upstream, 'rm', '--quiet', 'src/util.ts')
  await write(fixture.upstream, 'src/util.ts/data.json', '{"SECRET":"outside the watch scope"}\n')
  await commit(fixture.upstream, 'File became a directory')

  const diff = await extractCloudSourceDiff({ config: nodeConfig, lock: lockFor('node', pin), upstream: fixture.upstream,
    repositoryRoot: fixture.repositoryRoot })
  const watcher = diff.watchers[0]
  // The .ts glob selects only the deleted file; the .json sibling is not a change at all.
  expect(watcher.changed).toEqual([{ path: 'src/util.ts', status: 'deleted' }])
  expect(watcher.diffText).toContain('-export const util = 1')
  expect(watcher.diffText).not.toContain('SECRET')
  expect(watcher.diffText).not.toContain('data.json')
})

it('reports a rename whose hunks straddle the budget', async () => {
  // A rename is one record whose patch carries several hunks. When the budget admits some
  // hunks and not the rest, the change is `partial` — in both `droppedFiles` and
  // `partialFiles`. Before review the old code pushed every non-full change into both lists,
  // which hid the distinction; after descendant pruning, "some hunks" and "no hunks" are the
  // only two outcomes, so the pair must always agree.
  const fixture = await temp('cloud-source-rename-budget-')
  const filler = Array.from({ length: 40 }, (_, index) => `export const filler${index} = ${index}`).join('\n')
  await write(fixture.upstream, 'src/original.ts', `export const head = 'before'\n${filler}\nexport const tail = 'before'\n`)
  const pin = await commit(fixture.upstream, 'Pinned source')
  await git(fixture.upstream, 'mv', 'src/original.ts', 'src/renamed.ts')
  await write(fixture.upstream, 'src/renamed.ts', `export const head = 'after'\n${filler}\nexport const tail = 'after'\n`)
  await commit(fixture.upstream, 'Renamed with two edits')

  const full = await extractCloudSourceDiff({ config: nodeConfig, lock: lockFor('node', pin), upstream: fixture.upstream,
    repositoryRoot: fixture.repositoryRoot, maxDiffBytes: 10 * 1024 * 1024 })
  expect(full.watchers[0].changed).toHaveLength(1)
  expect(full.watchers[0].changed[0].status).toBe('renamed')
  expect(full.watchers[0].droppedFiles).toEqual([])
  const fullSize = Buffer.byteLength(full.watchers[0].diffText, 'utf8')
  expect([...full.watchers[0].diffText.matchAll(/^@@ /gm)]).toHaveLength(2)

  let sawPartial = false
  let sawWholeDrop = false
  for (let budget = 100; budget <= fullSize + 100; budget += 25) {
    const diff = await extractCloudSourceDiff({ config: nodeConfig, lock: lockFor('node', pin), upstream: fixture.upstream,
      repositoryRoot: fixture.repositoryRoot, maxDiffBytes: budget })
    const watcher = diff.watchers[0]
    const bytes = Buffer.byteLength(watcher.diffText, 'utf8')
    expect(bytes, `budget ${budget}`).toBeLessThanOrEqual(budget)
    // A change is named in droppedFiles exactly when its text is incomplete or absent.
    expect(watcher.droppedFiles.length > 0, `budget ${budget}`).toBe(bytes < fullSize)
    // partialFiles is the strict subset that still shows at least one hunk.
    expect(watcher.partialFiles.length > 0, `budget ${budget}`).toBe(bytes > 0 && bytes < fullSize)
    if (bytes > 0 && bytes < fullSize) sawPartial = true
    if (bytes === 0) sawWholeDrop = true
  }
  // Both outcomes are reachable, so the pair is a real signal rather than dead state.
  expect(sawPartial).toBe(true)
  expect(sawWholeDrop).toBe(true)
})

it('names every changed record in diffText or droppedFiles, at every budget', async () => {
  // The contract CA-WP5 relies on: a change with no diff text must be named. A directory
  // replacement makes one change's patch carry two sections, which is where this can break.
  const fixture = await temp('cloud-source-invariant-')
  const alpha = Array.from({ length: 40 }, (_, index) => `export const alpha${index} = ${index}`).join('\n')
  const omega = Array.from({ length: 40 }, (_, index) => `export const omega${index} = ${index}`).join('\n')
  await write(fixture.upstream, 'src/other.ts', 'export const other = 1\n')
  await write(fixture.upstream, 'src/thing.ts', `${alpha}\n`)
  const pin = await commit(fixture.upstream, 'Pinned source')
  await git(fixture.upstream, 'rm', '--quiet', 'src/thing.ts')
  await write(fixture.upstream, 'src/thing.ts/inner.ts', `${omega}\n`)
  await write(fixture.upstream, 'src/other.ts', 'export const other = 2\n')
  await commit(fixture.upstream, 'File became a directory')

  // Distinct content on both sides keeps Git from reporting this as a rename.
  const full = await extractCloudSourceDiff({ config: nodeConfig, lock: lockFor('node', pin), upstream: fixture.upstream,
    repositoryRoot: fixture.repositoryRoot, maxDiffBytes: 10 * 1024 * 1024 })
  expect(full.watchers[0].changed.map(change => `${change.status}:${change.path}`)).toEqual(
    ['modified:src/other.ts', 'deleted:src/thing.ts', 'added:src/thing.ts/inner.ts'])

  for (let budget = 200; budget <= 6000; budget += 100) {
    const diff = await extractCloudSourceDiff({ config: nodeConfig, lock: lockFor('node', pin), upstream: fixture.upstream,
      repositoryRoot: fixture.repositoryRoot, maxDiffBytes: budget })
    const watcher = diff.watchers[0]
    const headers = (watcher.diffText.match(/^diff --git .*/gm) ?? []).join('\n')
    for (const change of watcher.changed) {
      expect(headers.includes(change.path) || watcher.droppedFiles.includes(change.path), `budget ${budget} ${change.path}`).toBe(true)
    }
    expect(Buffer.byteLength(watcher.diffText, 'utf8'), `budget ${budget}`).toBeLessThanOrEqual(budget)
  }
})

it('is unaffected by ambient GIT_* overrides in the environment', async () => {
  const fixture = await temp('cloud-source-env-')
  const { pin } = await prepare(fixture, TS_FILES, async repository => {
    await write(repository, 'src/volume.ts', 'export class VolumeManager { async createVolume() {} }\n')
  })
  const saved = { ...process.env }
  try {
    // A stray GIT_DIR/GIT_WORK_TREE would redirect the adapter to a different repository.
    process.env.GIT_DIR = '/nonexistent'; process.env.GIT_WORK_TREE = '/nonexistent'
    process.env.GIT_CONFIG_GLOBAL = '/nonexistent'
    const diff = await extractCloudSourceDiff({ config: nodeConfig, lock: lockFor('node', pin), upstream: fixture.upstream,
      repositoryRoot: fixture.repositoryRoot })
    expect(diff.watchers[0].changed).toEqual([{ path: 'src/volume.ts', status: 'modified' }])
  } finally {
    for (const key of Object.keys(process.env)) if (!(key in saved)) delete process.env[key]
    Object.assign(process.env, saved)
  }
})

// ---------------------------------------------------------------------------
// Watcher-to-manual binding identity
// ---------------------------------------------------------------------------

const bindingConfig = (pages: string[], watcher = 'client-session') => {
  const text = `schema_version: 1
sources:
  - id: sdk
    repository: milvus-io/pymilvus
    track: master
    paths:
      - pymilvus/milvus_client/milvus_client.py
watchers:
  - name: ${watcher}
    source: sdk
    discovery: false
    cloud_pages:
${pages.map(page => `      - ${page}`).join('\n')}
`
  const parsed = parseCloudSourceConfig(text, { file: `shared-docs/python/${CLOUD_SOURCE_CONFIG_FILE}` })
  if ('errors' in parsed) throw new Error(JSON.stringify(parsed.errors))
  return parsed.config
}

it('rejects a watcher page whose derived identity collides with a registered cloud page', () => {
  const errors = validateCloudSourceBindings({
    manual: { cloud_pages: { 'MilvusClient/Client/session.md': { file: 'Client-session.md' } } },
    config: bindingConfig(['Client/session.md']),
  })
  expect(errors.map(error => error.code)).toEqual(['CLOUD_SOURCE_PAGE_IDENTITY_COLLISION'])
  expect(errors[0].page).toBe('Client/session.md')
  expect(errors[0].message).toContain('Client/session.md')
  expect(errors[0].message).toContain('MilvusClient/Client/session.md')
  expect(errors[0].message).toContain('Client-session')
})

it('accepts a watcher page registered under the exact same key', () => {
  expect(validateCloudSourceBindings({
    manual: { cloud_pages: { 'MilvusClient/Client/session.md': { file: 'Client-session.md' } } },
    config: bindingConfig(['MilvusClient/Client/session.md']),
  })).toEqual([])
})

it('accepts a novel unregistered watcher page (D4)', () => {
  expect(validateCloudSourceBindings({
    manual: { cloud_pages: { 'MilvusClient/Client/session.md': { file: 'Client-session.md' } } },
    config: bindingConfig(['Client/novel-page.md']),
  })).toEqual([])
})

it('rejects a watcher page colliding with a registered page in another directory by page ID', () => {
  const errors = validateCloudSourceBindings({
    manual: { cloud_pages: { 'Other/Client/session.md': { file: 'session.md' } } },
    config: bindingConfig(['Client/session.md']),
  })
  expect(errors.map(error => error.code)).toEqual(['CLOUD_SOURCE_PAGE_IDENTITY_COLLISION'])
  expect(errors[0].message).toContain('Other/Client/session.md')
  expect(errors[0].message).toContain('page ID Client-session')
})
