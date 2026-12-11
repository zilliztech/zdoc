// @vitest-environment node
import { readFile } from 'node:fs/promises'
import { expect, it } from 'vitest'
import {
  CLOUD_PARAM_LEXICON_FILE,
  classifyIdentifier,
  loadCloudParamLexicon,
  matchSemanticClass,
  normalizeIdentifier,
  scanCloudParamText,
  scoreCloudTendency,
  semanticAnchorKey,
  isSemanticAnchor,
  type CloudParamLexicon,
} from '../../core/cloud-param-lexicon'
import type { SharedDocsError } from '../../core/types'

/**
 * The lexicon is a data file, so these tests are the only place its contract is executable.
 * They cover the three things a hand edit can break without any TypeScript changing:
 *
 *   1. the loader's fail-closed rules (unknown field, duplicate key, bad regex, alias conflict,
 *      a negative sample that no longer matches its own guard);
 *   2. normalization, including the concatenated lowercase spelling that only prose uses
 *      (`clusterid`) and the "project is not projection" boundary;
 *   3. every `negative_samples` entry, asserted one by one: a guard that stops guarding fails
 *      here instead of quietly shipping.
 */

const LEXICON_FILE = new URL('../../core/cloud-param-lexicon.yaml', import.meta.url)

async function realLexicon(): Promise<CloudParamLexicon> {
  const parsed = loadCloudParamLexicon(await readFile(LEXICON_FILE, 'utf8'), { file: CLOUD_PARAM_LEXICON_FILE })
  if ('errors' in parsed) throw new Error(parsed.errors.map(error => `${error.code}: ${error.message}`).join('\n'))
  return parsed.lexicon
}

function errorsOf(result: unknown): SharedDocsError[] {
  if (!result || typeof result !== 'object' || !('errors' in result)) {
    throw new Error(`expected errors, got ${JSON.stringify(result)}`)
  }
  return (result as { errors: SharedDocsError[] }).errors
}

const MINIMAL = `schema_version: 1
modifiers:
  - id
discovery:
  cloud_family_suffixes:
    - id
  cloud_module_globs:
    - milvus/bulkwriter/**
  docstring_terms:
    - cloud
  threshold: 3
classes:
  - key: cluster
    cloud_only: true
    notes: fixture
`

// ---------------------------------------------------------------------------
// Loading and validation
// ---------------------------------------------------------------------------

it('loads the shipped lexicon and every class it declares', async () => {
  const lexicon = await realLexicon()
  expect(lexicon.schemaVersion).toBe(1)
  expect(lexicon.classes.map(cloudClass => cloudClass.key)).toEqual([
    'global_cluster', 'cluster', 'instance', 'project', 'integration', 'session',
    'volume', 'region', 'organization', 'import_job', 'telemetry', 'cu', 'tls', 'api_key',
  ])
  expect(lexicon.modifiers).toEqual(['id', 'name', 'get', 'set', 'is'])
  // Every class carries the notes that justify it, so an extension is reviewable on its own.
  for (const cloudClass of lexicon.classes) expect(cloudClass.notes, cloudClass.key).not.toBe('')
})

it('fails closed on a missing file, syntax errors and unknown fields', () => {
  expect(errorsOf(loadCloudParamLexicon(undefined))[0].code).toBe('CLOUD_PARAM_LEXICON_MISSING')
  expect(errorsOf(loadCloudParamLexicon('schema_version: [\n'))[0].code).toBe('CLOUD_PARAM_LEXICON_SYNTAX')
  const topLevel = errorsOf(loadCloudParamLexicon(`${MINIMAL}extra: true\n`))
  expect(topLevel.map(error => error.code)).toContain('CLOUD_PARAM_LEXICON_FIELD_UNKNOWN')
  expect(topLevel.map(error => error.message).join('\n')).toContain('Unknown field: extra')

  const classField = errorsOf(loadCloudParamLexicon(MINIMAL.replace('    notes: fixture', '    notes: fixture\n    confidence: high')))
  expect(classField.map(error => error.code)).toContain('CLOUD_PARAM_LEXICON_FIELD_UNKNOWN')
  expect(classField.map(error => error.message).join('\n')).toContain('Unknown field: classes.0.confidence')

  const discoveryField = errorsOf(loadCloudParamLexicon(MINIMAL.replace('  threshold: 3', '  threshold: 3\n  magic: 1')))
  expect(discoveryField.map(error => error.code)).toContain('CLOUD_PARAM_LEXICON_FIELD_UNKNOWN')
  expect(discoveryField.map(error => error.message).join('\n')).toContain('Unknown field: discovery.magic')
})

it('rejects duplicate semantic keys, alias collisions and a malformed key', () => {
  const duplicate = `${MINIMAL}  - key: cluster
    cloud_only: true
`
  expect(errorsOf(loadCloudParamLexicon(duplicate)).map(error => error.code)).toContain('CLOUD_PARAM_LEXICON_DUPLICATE')

  const aliasCollision = `${MINIMAL}  - key: project
    match:
      - cluster
    cloud_only: true
`
  const collisionErrors = errorsOf(loadCloudParamLexicon(aliasCollision))
  expect(collisionErrors.map(error => error.code)).toContain('CLOUD_PARAM_LEXICON_ALIAS_CONFLICT')
  expect(collisionErrors.map(error => error.message).join('\n')).toContain('declared by both cluster and project')

  const selfAlias = `${MINIMAL}  - key: region
    match:
      - region
    cloud_only: true
`
  expect(errorsOf(loadCloudParamLexicon(selfAlias)).map(error => error.code)).toContain('CLOUD_PARAM_LEXICON_ALIAS_CONFLICT')

  const malformed = errorsOf(loadCloudParamLexicon(MINIMAL.replace('  - key: cluster', '  - key: Cluster_ID')))
  expect(malformed.map(error => error.code)).toContain('CLOUD_PARAM_LEXICON_INVALID')
})

it('rejects an invalid regex and a negative sample that no longer matches its guard', () => {
  const invalid = `${MINIMAL}  - key: session
    cloud_only: true
    negative_contexts:
      - pattern: '([unclosed'
        negative_samples:
          - anything
`
  expect(errorsOf(loadCloudParamLexicon(invalid)).map(error => error.code)).toContain('CLOUD_PARAM_LEXICON_REGEX')

  const stale = `${MINIMAL}  - key: session
    cloud_only: true
    negative_contexts:
      - pattern: '\\bSession\\s*=\\s*\\d'
        negative_samples:
          - 'Session = eight'
`
  const staleErrors = errorsOf(loadCloudParamLexicon(stale))
  expect(staleErrors.map(error => error.code)).toContain('CLOUD_PARAM_LEXICON_SAMPLE')
  expect(staleErrors.map(error => error.message).join('\n')).toContain('does not match its own pattern')

  expect(errorsOf(loadCloudParamLexicon(`${MINIMAL}  - key: session
    cloud_only: true
    negative_contexts:
      - pattern: '\\bSession\\b'
        negative_samples: []
`)).map(error => error.code)).toContain('CLOUD_PARAM_LEXICON_SAMPLE')
})

it('rejects a non-boolean cloud_only and a non-integer threshold', () => {
  expect(errorsOf(loadCloudParamLexicon(MINIMAL.replace('cloud_only: true', 'cloud_only: maybe')))
    .map(error => error.code)).toContain('CLOUD_PARAM_LEXICON_INVALID')
  expect(errorsOf(loadCloudParamLexicon(MINIMAL.replace('threshold: 3', 'threshold: 2.5')))
    .map(error => error.code)).toContain('CLOUD_PARAM_LEXICON_INVALID')
  expect(errorsOf(loadCloudParamLexicon(MINIMAL.replace('  - key: cluster\n    cloud_only: true\n', '')))
    .map(error => error.code)).toContain('CLOUD_PARAM_LEXICON_INVALID')
})

// ---------------------------------------------------------------------------
// Normalization: six spellings, modifiers, concatenated split
// ---------------------------------------------------------------------------

it('normalizes all six spellings of a cloud parameter to the same token sequence', async () => {
  const lexicon = await realLexicon()
  const spellings = ['clusterId', 'cluster_id', 'cluster-id', 'CLUSTER_ID', 'ClusterId', 'clusterid']
  for (const spelling of spellings) {
    const normalized = normalizeIdentifier(lexicon, spelling)
    expect(normalized.tokens, spelling).toEqual(['cluster', 'id'])
    expect(normalized.semanticTokens, spelling).toEqual(['cluster'])
    expect(normalized.modifiers, spelling).toEqual(['id'])
    expect(classifyIdentifier(lexicon, spelling, '').matched?.classKey, spelling).toBe('cluster')
  }
})

it('keeps id/name/get/set/is as modifiers only, so a bare id maps to nothing', async () => {
  const lexicon = await realLexicon()
  for (const identifier of ['id', 'name', 'get', 'set', 'is', 'getId', 'setName']) {
    const normalized = normalizeIdentifier(lexicon, identifier)
    expect(normalized.semanticTokens, identifier).toEqual([])
    expect(classifyIdentifier(lexicon, identifier, '').matched, identifier).toBeUndefined()
  }
  // A modifier between the key tokens does not break the key's own sequence.
  expect(classifyIdentifier(lexicon, 'getTelemetry', '').matched?.classKey).toBe('telemetry')
  expect(classifyIdentifier(lexicon, 'sessionId', '  sessionId: string;').suppressed?.classKey).toBe('session')
})

it('matches the key as a token sequence: project hits projectId, never projection', async () => {
  const lexicon = await realLexicon()
  expect(classifyIdentifier(lexicon, 'projectId', '').matched?.classKey).toBe('project')
  expect(classifyIdentifier(lexicon, 'project_id', '').matched?.classKey).toBe('project')
  expect(classifyIdentifier(lexicon, 'projection', '').matched).toBeUndefined()
  expect(classifyIdentifier(lexicon, 'projectionId', '').matched).toBeUndefined()
  expect(normalizeIdentifier(lexicon, 'projection').semanticTokens).toEqual(['projection'])
})

it('splits concatenated lowercase only along known tokens', async () => {
  const lexicon = await realLexicon()
  expect(normalizeIdentifier(lexicon, 'importjob').tokens).toEqual(['import', 'job'])
  expect(classifyIdentifier(lexicon, 'importjob', '').matched?.classKey).toBe('import_job')
  // A run with no known prefix stays whole instead of inventing tokens.
  expect(normalizeIdentifier(lexicon, 'zqxjv').tokens).toEqual(['zqxjv'])
  expect(classifyIdentifier(lexicon, 'zqxjv', '').matched).toBeUndefined()
  // A long known token wins over a shorter one (longest-prefix split).
  expect(normalizeIdentifier(lexicon, 'organizationid').tokens).toEqual(['organization', 'id'])
})

it('recognizes a mid-identifier cloud term in a camel compound', async () => {
  const lexicon = await realLexicon()
  expect(classifyIdentifier(lexicon, 'storageIntegrationId', '').matched?.classKey).toBe('integration')
  expect(classifyIdentifier(lexicon, 'MilvusClientSession', '').matched?.classKey).toBe('session')
  expect(classifyIdentifier(lexicon, 'listImportJobs', '').matched).toMatchObject({ classKey: 'import_job' })
})

it('classifies GlobalCluster identifiers as global_cluster, not the generic cluster key', async () => {
  const lexicon = await realLexicon()
  // The two-token global_cluster class must be declared before cluster: the one-token cluster
  // key is contained in every GlobalCluster* sequence, so a later class or an alias under
  // cluster could never fire. The dedicated class is what lets a Global Cluster page bind
  // `semantic:global_cluster` without also inheriting every plain-cluster hunk.
  for (const identifier of ['GlobalCluster', 'GlobalClusterId', 'global_cluster', 'GlobalClusterUtils']) {
    expect(classifyIdentifier(lexicon, identifier, '').matched?.classKey, identifier).toBe('global_cluster')
  }
  // Everything that is not global-cluster-shaped still reaches the generic cluster class.
  expect(classifyIdentifier(lexicon, 'clusterId', '').matched?.classKey).toBe('cluster')
  expect(classifyIdentifier(lexicon, 'ConnectToCluster', '').matched?.classKey).toBe('cluster')
})

it('classifies the API-key credential spellings and rejects the generic token word', async () => {
  const lexicon = await realLexicon()
  // go `client_config.go` `APIKey`, node `Volume.ts` `apiKey`, and the concatenated lowercase
  // spelling the node `token` docstring uses ("`username:password` or `apikey`").
  for (const identifier of ['APIKey', 'apiKey', 'apikey', 'api_key']) {
    expect(classifyIdentifier(lexicon, identifier, '').matched?.classKey, identifier).toBe('api_key')
  }
  // The prose plural reaches the same class through the `api_keys` alias. The sentence starts
  // at the phrase on purpose: a word before "API" forms a triple ("Cloud API keys") whose span
  // ends where the pair's ends, and the scanner's same-span dedup keeps the first candidate.
  const plural = scanCloudParamText(lexicon, 'API keys are managed in the Zilliz Cloud console.')
  expect(plural.hits.some(hit => hit.classKey === 'api_key' && hit.identifier === 'API keys')).toBe(true)
  // A bare `token` (how node carries the key) is deliberately not an alias: every SDK has a
  // token-shaped parameter and matching it would flood the class.
  expect(classifyIdentifier(lexicon, 'token', '').matched).toBeUndefined()
  expect(classifyIdentifier(lexicon, 'bearer', '').matched).toBeUndefined()
})

// ---------------------------------------------------------------------------
// Negative samples: each one is asserted, one by one
// ---------------------------------------------------------------------------

it('asserts every negative sample in the shipped lexicon does not hit its own class', async () => {
  const lexicon = await realLexicon()
  let asserted = 0
  for (const cloudClass of lexicon.classes) {
    for (const negative of cloudClass.negativeContexts) {
      for (const sample of negative.negativeSamples) {
        asserted++
        const located = `class ${cloudClass.key} sample ${JSON.stringify(sample)}`
        // Prose mode: the whole sample line must not produce a hit for this class. Other
        // classes may legitimately hit the same line; the guard is about this one.
        const scan = scanCloudParamText(lexicon, sample)
        expect(scan.hits.filter(hit => hit.classKey === cloudClass.key), located).toEqual([])
        // Identifier mode: the first identifier-shaped word of the sample, with the sample as
        // its surrounding line, must not produce a matched hit for this class either.
        const identifier = /[A-Za-z][A-Za-z0-9_]*/.exec(sample)?.[0]
        if (identifier !== undefined) {
          const classified = classifyIdentifier(lexicon, identifier, sample)
          if (classified.matched !== undefined) {
            expect(classified.matched.classKey, located).not.toBe(cloudClass.key)
          }
        }
      }
    }
  }
  // The two guards the design names explicitly are present and were exercised above.
  expect(asserted).toBeGreaterThanOrEqual(6)
})

it('suppresses the consistency-level Session and session_ts exactly where they occur', async () => {
  const lexicon = await realLexicon()
  const consistency = classifyIdentifier(lexicon, 'Session', 'Session = 1, // default in PyMilvus')
  expect(consistency.matched).toBeUndefined()
  expect(consistency.suppressed).toMatchObject({ classKey: 'session' })

  // The all-caps `ID` spelling reaches the same class through normalization, so the guard has
  // to cover it too; `git grep -i sessionid` is empty at the pin, which is why it is latent.
  const allCaps = classifyIdentifier(lexicon, 'sessionID', '  sessionID: string;')
  expect(allCaps.matched).toBeUndefined()
  expect(allCaps.suppressed?.classKey).toBe('session')

  const timestamp = classifyIdentifier(lexicon, 'session_ts', '  session_ts: number;')
  expect(timestamp.matched).toBeUndefined()
  expect(timestamp.suppressed?.pattern).toBe('\\bsession_ts\\b')

  // The same words on a Cloud line still hit: a guard is scoped to its context, not a mute.
  expect(classifyIdentifier(lexicon, 'session', '  session(clusterId: string): MilvusClientSession {').matched?.classKey)
    .toBe('session')
  const scan = scanCloudParamText(lexicon, [
    'Session = 1, // default in PyMilvus',
    'session_ts: number;',
    'The session is pinned to a target cluster.',
  ].join('\n'))
  expect(scan.hits.map(hit => hit.classKey).sort()).toEqual(['cluster', 'session'])
  expect(scan.suppressed.length).toBe(2)
})

// ---------------------------------------------------------------------------
// Prose scanning (the page inventory's engine)
// ---------------------------------------------------------------------------

it('scans prose for the concatenated clusterid spelling the session page uses', async () => {
  const lexicon = await realLexicon()
  const description = 'This operation creates a lightweight DQL session bound to a target cluster ID. '
    + 'The session injects `clusterid` into search/query/get requests.'
  const classes = scanCloudParamText(lexicon, description).hits.map(hit => hit.classKey)
  expect(classes).toContain('session')
  expect(classes).toContain('cluster')
  // `clusterid` is matched in its concatenated form, not only as two words.
  const clusterHits = scanCloudParamText(lexicon, description).hits.filter(hit => hit.classKey === 'cluster')
  expect(clusterHits.some(hit => hit.identifier === 'clusterid')).toBe(true)
})

it('scans prose n-grams so a multi-token key hits across a space', async () => {
  const lexicon = await realLexicon()
  const classes = scanCloudParamText(lexicon, 'Lists every import job created against the volume.').hits
    .map(hit => hit.classKey)
  expect(classes).toContain('import_job')
  expect(classes).toContain('volume')
})

it('does not join words across punctuation', async () => {
  const lexicon = await realLexicon()
  const hits = scanCloudParamText(lexicon, 'Use a session, cluster or volume.').hits
  // The single words still hit; the invented phrase does not create extra classes.
  expect([...new Set(hits.map(hit => hit.classKey))].sort()).toEqual(['cluster', 'session', 'volume'])
  expect(hits.every(hit => !hit.identifier.includes(','))).toBe(true)
})

// ---------------------------------------------------------------------------
// T1 scoring
// ---------------------------------------------------------------------------

it('scores a cloud family id in a cloud-only module as a discovery candidate', async () => {
  const lexicon = await realLexicon()
  const score = scoreCloudTendency(lexicon, {
    identifier: 'projectId',
    context: '  projectId: string;',
    filePath: 'milvus/types/Volume.ts',
  })
  expect(score.signals.map(signal => signal.signal)).toEqual(expect.arrayContaining(['cloud-family-id', 'cloud-only-module']))
  expect(score.score).toBeGreaterThanOrEqual(score.threshold)
  expect(score.candidate).toBe(true)
})

it('never proposes generic parameter vocabulary, however cloud the module', async () => {
  const lexicon = await realLexicon()
  for (const identifier of ['timeout', 'pageSize', 'collectionName', 'fetchImpl']) {
    const score = scoreCloudTendency(lexicon, {
      identifier, context: `  ${identifier}?: number`, filePath: 'milvus/bulkwriter/Types.ts',
      cooccurringCloudKeys: ['volume', 'import_job'],
    })
    expect(score.signals.map(signal => signal.signal), identifier).toContain('stopword')
    expect(score.candidate, identifier).toBe(false)
  }
  // A concrete parameter name that is not generic vocabulary still qualifies.
  const concrete = scoreCloudTendency(lexicon, {
    identifier: 'storageAlias', context: '  storageAlias?: string', filePath: 'milvus/bulkwriter/Types.ts',
    cooccurringCloudKeys: ['volume'],
  })
  expect(concrete.signals.map(signal => signal.signal)).not.toContain('stopword')
  expect(concrete.candidate).toBe(true)
})

it('penalizes generated and test paths below the threshold', async () => {
  const lexicon = await realLexicon()
  const generated = scoreCloudTendency(lexicon, {
    identifier: 'regionId',
    context: '"regionId": {',
    filePath: 'milvus/proto-json/milvus.ts',
  })
  expect(generated.signals.map(signal => signal.signal)).toContain('generated-code')
  expect(generated.candidate).toBe(false)

  const testPath = scoreCloudTendency(lexicon, {
    identifier: 'clusterId',
    context: 'expect(clusterId).toBeDefined()',
    filePath: 'milvus/__tests__/client.test.ts',
  })
  expect(testPath.signals.map(signal => signal.signal)).toContain('test-code')
  expect(testPath.candidate).toBe(false)
})

it('records a negative context as a suppressing signal instead of a candidate', async () => {
  const lexicon = await realLexicon()
  const score = scoreCloudTendency(lexicon, {
    identifier: 'sessionId',
    context: '  sessionId: string;',
    filePath: 'milvus/types/Unknown.ts',
  })
  expect(score.suppressedBy?.classKey).toBe('session')
  expect(score.signals.map(signal => signal.signal)).toContain('negative-context')
  expect(score.candidate).toBe(false)
})

it('adds co-occurrence, OpenAPI and docstring signals with their evidence', async () => {
  const lexicon = await realLexicon()
  const score = scoreCloudTendency(lexicon, {
    identifier: 'volumeAlias',
    context: '// pinned to the cluster project',
    filePath: 'milvus/types/Volume.ts',
    cooccurringCloudKeys: ['cluster', 'project'],
    openApiNames: ['volumeAlias'],
  })
  expect(score.signals.map(signal => signal.signal)).toEqual(expect.arrayContaining([
    'cloud-anchor-cooccurrence', 'openapi-name', 'cloud-docstring',
  ]))
  expect(score.candidate).toBe(true)
})

it('never treats a matched lexicon class as a discovery: the caller checks that first', async () => {
  const lexicon = await realLexicon()
  // T1's contract: `scoreCloudTendency` reports tendency, but a known class is T0's business.
  const known = classifyIdentifier(lexicon, 'volumeName', '')
  expect(known.matched?.classKey).toBe('volume')
  const score = scoreCloudTendency(lexicon, {
    identifier: 'volumeName', filePath: 'milvus/types/Volume.ts', context: 'volumeName: string;',
  })
  // The class is reported through classification (T0), not through discovery (T1); the scorer
  // simply records the module signal and leaves "is this already known?" to the caller.
  expect(score.signals.map(signal => signal.signal)).toContain('cloud-only-module')
  expect(matchSemanticClass(lexicon, normalizeIdentifier(lexicon, 'volumeName').semanticTokens)?.classKey).toBe('volume')
})

// ---------------------------------------------------------------------------
// Anchor syntax
// ---------------------------------------------------------------------------

it('accepts only semantic:<key> anchors and strips the prefix', () => {
  expect(isSemanticAnchor('semantic:cluster')).toBe(true)
  expect(isSemanticAnchor('semantic:import_job')).toBe(true)
  for (const value of ['cluster', 'semantic:', 'semantic:Cluster', 'semantic:cluster-id', 'symbol:cluster', 7]) {
    expect(isSemanticAnchor(value), String(value)).toBe(false)
  }
  expect(semanticAnchorKey('semantic:import_job')).toBe('import_job')
})