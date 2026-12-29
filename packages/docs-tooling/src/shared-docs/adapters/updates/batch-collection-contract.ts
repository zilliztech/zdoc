import {createHash} from 'node:crypto'
import {isAbsolute} from 'node:path'
import * as z from 'zod'
import {canonicalBytes, compareUtf8, isValidUnicode, parseStrictJson} from '../../core/updates/canonical'
import {DigestSchema, GitShaSchema, RepoPathSchema} from '../../core/updates/envelope'
import {BATCH_TREE_VISITS, batchRenderCommitSet, parseBatchGitCommit, parseBatchGitTree} from './batch-git-object'
import {isMilvusIgnoredPathComponent} from '../../core/links/milvus-page-path'
import {milvusPageMetadata} from '../../core/links/milvus-page-metadata'
import { resolvePinnedGuidesPathsFromTree } from '../../core/guides-config'
import {getHistoricalRenderView, isHistoricalRenderPoint, loadHistoricalRenderRules} from './historical-render'

export const BATCH_BLOB_LIMIT = 64 * 1024 * 1024
export const BATCH_WIRE_LIMIT = 128 * 1024 * 1024
export const BATCH_METADATA_READ_LIMIT = 100
// Only continuation pages of the fixed history queries can use this reserve.
export const BATCH_HISTORY_READ_LIMIT = BATCH_METADATA_READ_LIMIT + 50
export const batchTags = Object.freeze(['discovery', 'material', 'materials', 'closure', 'scope', 'qualifier', 'index', 'control', 'candidate-binding'] as const)
export function batchDigest(tag: typeof batchTags[number], value: unknown): string {
  if (!batchTags.includes(tag)) throw Error('BATCH_DIGEST_TAG_INVALID')
  return createHash('sha256').update(`zdoc/guides-batch/${tag}/v1\n`).update(canonicalBytes(value)).digest('hex')
}
export const batchSha256 = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex')
export const batchRef = (bytes: Uint8Array) => ({path: `blobs/${batchSha256(bytes)}`, sha256: batchSha256(bytes), bytes: bytes.length})
export const BatchCountSchema = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER).refine(n => !Object.is(n, -0))
const text = z.string().refine(isValidUnicode)
export const BatchPageIdSchema = text.regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
const ordered = <T>(items: readonly T[], key: (item: T) => string) => items.every((item, n) => n === 0 || compareUtf8(key(items[n - 1]), key(item)) < 0)
export const batchSorted = <T>(items: readonly T[], key: (item: T) => string) => [...items].sort((a, b) => compareUtf8(key(a), key(b)))
const strings = (schema: z.ZodType<string>) => z.array(schema).refine(values => ordered(values, v => v), 'Unordered or duplicate set')
export const BatchBlobRefSchema = z.strictObject({path: text.regex(/^blobs\/[a-f0-9]{64}$/), sha256: DigestSchema,
  bytes: BatchCountSchema.max(BATCH_BLOB_LIMIT)}).refine(ref => ref.path === `blobs/${ref.sha256}`, 'Noncanonical CAS path')
export type BatchBlobRef = z.infer<typeof BatchBlobRefSchema>
export const BatchPinsSchema = z.strictObject({master: GitShaSchema, dev: GitShaSchema, source: GitShaSchema,
  trustedTools: GitShaSchema, toolsetSha256: DigestSchema})
export type BatchPins = z.infer<typeof BatchPinsSchema>
export const BatchOriginSchema = z.union([z.strictObject({kind: z.literal('observed')}),
  z.strictObject({kind: z.literal('observed'), purpose: z.literal('isolated-candidate')}),
  z.strictObject({kind: z.literal('replay'), fixtureSha256: DigestSchema, replayClockMs: BatchCountSchema})])
export type BatchOrigin = z.infer<typeof BatchOriginSchema>
export function isIsolatedBatchCandidateOrigin(origin: BatchOrigin) {
  return origin.kind === 'observed' && 'purpose' in origin && origin.purpose === 'isolated-candidate'
}
export const BatchBaseSchema = z.strictObject({origin: BatchOriginSchema, session: DigestSchema, pins: BatchPinsSchema})
export type BatchBase = z.infer<typeof BatchBaseSchema>
const localPath = text.min(1).max(4096).refine(v => isAbsolute(v) && !/[\x00-\x1f\x7f]/.test(v))
export const BatchRenderRequestSchema = z.strictObject({kind: z.literal('guides-batch-render-v1'), origin: BatchOriginSchema,
  session: DigestSchema, pageId: BatchPageIdSchema, pins: BatchPinsSchema, sourceRepository: localPath, devRepository: localPath})
export type BatchRenderRequest = z.infer<typeof BatchRenderRequestSchema>
export const BatchTargetSchema = z.strictObject({manual: z.enum(['guides', 'guides-byoc']), path: RepoPathSchema})
export const BatchTargetsSchema = z.array(BatchTargetSchema).min(1).refine(v => ordered(v, t => t.manual))
export const batchRoles = Object.freeze(['current', 'oldNext', 'target'] as const)
const role = z.enum(batchRoles)
const roleRef = z.strictObject({role, commit: GitShaSchema, ref: BatchBlobRefSchema})
const roleRefs = z.array(roleRef).length(3).refine(values => values.every((v, i) => v.role === batchRoles[i]))
const manualRef = z.strictObject({role, manual: z.enum(['guides', 'guides-byoc']), path: RepoPathSchema, ref: BatchBlobRefSchema})
export const BatchPageMaterialHeaderSchema = z.strictObject({kind: z.literal('guides-batch-material-v1'), base: BatchBaseSchema,
  pageId: BatchPageIdSchema, configRef: BatchBlobRefSchema, lockRef: BatchBlobRefSchema, targets: BatchTargetsSchema,
  current: GitShaSchema, oldNext: GitShaSchema, rawMaterialRefs: roleRefs, inventoryRefs: roleRefs, historyRef: BatchBlobRefSchema,
  renderedManualRefs: z.array(manualRef).refine(v => ordered(v, r => `${batchRoles.indexOf(r.role)}:${r.manual}:${r.path}`)),
  imagesRef: BatchBlobRefSchema, projectionRef: BatchBlobRefSchema, diagnosticsRef: BatchBlobRefSchema, detailRef: BatchBlobRefSchema.optional()})
  .refine(header => header.base.origin.kind === 'replay' || isIsolatedBatchCandidateOrigin(header.base.origin) || header.detailRef === undefined,
    'Read-only observed material cannot contain candidate detail')
  .refine(header => !isIsolatedBatchCandidateOrigin(header.base.origin) || header.detailRef !== undefined,
    'Isolated candidate material requires detail')
export type BatchPageMaterialHeader = z.infer<typeof BatchPageMaterialHeaderSchema>
export const BatchMaterialWireSchema = z.strictObject({kind: z.literal('guides-batch-material-wire-v1'),
  material: BatchPageMaterialHeaderSchema, blobs: z.array(z.strictObject({ref: BatchBlobRefSchema, base64: text}))
    .refine(v => ordered(v, b => b.ref.sha256))})
export type BatchMaterialWire = z.infer<typeof BatchMaterialWireSchema>
export const RetainedPageSchema = z.strictObject({pageId: BatchPageIdSchema, requestSha256: DigestSchema,
  requestBytes: BatchCountSchema.max(32 * 1024 * 1024), responseSha256: DigestSchema, responseBytes: BatchCountSchema.max(BATCH_WIRE_LIMIT),
  materialRef: BatchBlobRefSchema, materialDigest: DigestSchema})
export type RetainedPage = z.infer<typeof RetainedPageSchema>
export const BatchShardMeasurementSchema = z.strictObject({pageId: BatchPageIdSchema, elapsedMs: BatchCountSchema,
  responseBytes: BatchCountSchema.max(BATCH_WIRE_LIMIT), materialBytes: BatchCountSchema.max(BATCH_BLOB_LIMIT),
  authenticationMs: BatchCountSchema.optional()})
export const PortableToolsetSectionsSchema = z.strictObject({
  runtime: DigestSchema,
  repo: DigestSchema,
  deps: DigestSchema,
  lookupScopes: DigestSchema,
  resolutions: DigestSchema,
})
export type PortableToolsetSections = z.infer<typeof PortableToolsetSectionsSchema>
export const BatchShardManifestSchema = z.strictObject({kind: z.literal('guides-batch-shard-v1'),
  shardIndex: z.number().int().nonnegative(), shardCount: z.number().int().positive().max(32),
  portableToolsetSha256: DigestSchema,
  portableToolsetSections: PortableToolsetSectionsSchema,
  base: BatchBaseSchema, pages: z.array(RetainedPageSchema).refine(v => ordered(v, p => p.pageId)),
  measurements: z.array(BatchShardMeasurementSchema).refine(v => ordered(v, m => m.pageId)),
  blobs: z.array(BatchBlobRefSchema).refine(v => ordered(v, b => b.sha256))})
  .refine(m => m.shardIndex < m.shardCount, 'Invalid shard index')
  .refine(m => m.pages.length === m.measurements.length && m.pages.every((p, i) => p.pageId === m.measurements[i].pageId),
    'Shard pages and measurements must match')
export type BatchShardManifest = z.infer<typeof BatchShardManifestSchema>
export const BatchDiscoveryCommitmentSchema = z.strictObject({base: BatchBaseSchema, reportRef: BatchBlobRefSchema,
  edgeLedgerRef: BatchBlobRefSchema, introductionOrderRef: BatchBlobRefSchema})
export const BatchMaterialsSchema = z.strictObject({base: BatchBaseSchema, pages: z.array(RetainedPageSchema).refine(v => ordered(v, p => p.pageId))})
export const BatchClosureSchema = z.strictObject({base: BatchBaseSchema, discoveryDigest: DigestSchema, allMaterialDigest: DigestSchema,
  memberIds: strings(BatchPageIdSchema), consideredPageIds: strings(BatchPageIdSchema), componentIds: strings(DigestSchema), seedKeys: strings(text),
  intervalRefs: z.array(BatchBlobRefSchema).refine(v => ordered(v, r => r.sha256)), obligationRefs: z.array(BatchBlobRefSchema).refine(v => ordered(v, r => r.sha256)),
  adoptionRef: BatchBlobRefSchema, namespaceRef: BatchBlobRefSchema, dispositionsRef: BatchBlobRefSchema})
export type BatchClosure = z.infer<typeof BatchClosureSchema>
export const BatchRunSchema = z.strictObject({id: BatchCountSchema.positive(), attempt: z.literal(1), head: GitShaSchema})
export const BatchScopeSchema = z.strictObject({base: BatchBaseSchema, run: BatchRunSchema, discoveryRef: BatchBlobRefSchema,
  discoveryDigest: DigestSchema, materialRoot: BatchBlobRefSchema, materialDigest: DigestSchema, closureRef: BatchBlobRefSchema,
  groupSha256: DigestSchema, pages: z.array(z.strictObject({pageId: BatchPageIdSchema, materialSha256: DigestSchema})).refine(v => ordered(v, p => p.pageId))})
export type BatchScope = z.infer<typeof BatchScopeSchema>

export const BatchMethodSchema = z.strictObject({kind: z.literal('fetch-producer-profile-v2'), trustedTools: GitShaSchema,
  producer: GitShaSchema, profileSha256: DigestSchema})
export const BatchArtifactSchema = z.strictObject({id: BatchCountSchema.positive(), bytes: BatchCountSchema.positive().max(256 * 1024 * 1024), sha256: DigestSchema})
export const BatchSelectionArtifactSchema = BatchArtifactSchema.refine(a => a.bytes <= 1024 * 1024)
export const BatchOutputTupleSchema = z.strictObject({manual: z.enum(['guides', 'guides-byoc']), path: RepoPathSchema,
  oid: GitShaSchema, bytes: BatchCountSchema.max(BATCH_BLOB_LIMIT), sha256: DigestSchema})
export const BatchControlPlaneSourceSchema = z.enum(['git-toc', 'feishu-snapshot'])
export type BatchControlPlaneSource = z.infer<typeof BatchControlPlaneSourceSchema>
export const BatchQualificationRowSchema = z.strictObject({pageId: BatchPageIdSchema, materialDigest: DigestSchema,
  configuredTargets: BatchTargetsSchema, current: GitShaSchema, oldNext: GitShaSchema, target: GitShaSchema, observedTrackHead: GitShaSchema,
  runId: BatchCountSchema.positive(), attempt: z.literal(1), method: BatchMethodSchema, recordId: text.min(1), tableId: text.min(1),
  sourceJobId: BatchCountSchema.positive(), baseline: GitShaSchema, resultSha: GitShaSchema, sampledDev: GitShaSchema,
  outcomeKind: z.enum(['success', 'reused']), receiptPath: RepoPathSchema, receiptOid: GitShaSchema,
  receiptBytes: BatchCountSchema.max(BATCH_BLOB_LIMIT), receiptSha256: DigestSchema,
  outputTuples: z.array(BatchOutputTupleSchema).min(1).refine(v => ordered(v, t => `${t.manual}:${t.path}`)),
  bundleSha256: DigestSchema, publicationSnapshotSha256: DigestSchema, publishedOutputsSha256: DigestSchema,
  classification: z.strictObject({state: z.literal('active'), channel: z.literal('current'), reasons: z.tuple([])}),
  controlPlaneSource: BatchControlPlaneSourceSchema.optional()})
export type BatchQualificationRow = z.infer<typeof BatchQualificationRowSchema>
export const BatchRetiredPageSchema = z.strictObject({
  pageId: BatchPageIdSchema,
  retireReason: z.enum(['retire-in-next', 'record-deleted']),
  recordId: text.regex(/^[A-Za-z0-9_-]{1,64}$/).optional(),
})
export type BatchRetiredPage = z.infer<typeof BatchRetiredPageSchema>
export const SkippedPublications = z.array(z.strictObject({
  runId: BatchCountSchema.positive(), headSha: GitShaSchema, event: z.enum(['push', 'schedule']), actorId: BatchCountSchema.positive(),
  artifact: z.strictObject({id: BatchCountSchema.positive(), name: text, bytes: BatchCountSchema.positive().max(1024 * 1024), sha256: DigestSchema}),
})).min(1).max(20).refine(rows => new Set(rows.map(r => r.runId)).size === rows.length &&
  new Set(rows.map(r => r.artifact.id)).size === rows.length &&
  rows.every(r => r.artifact.name === 'guides-git-publication-' + r.runId + '-1'))
export type SkippedPublication = z.infer<typeof SkippedPublications>[number]
export const GitPublicationBindingSchema = z.strictObject({headSha: GitShaSchema, masterSha: GitShaSchema})
export const BatchQualificationSchema = z.strictObject({kind: z.literal('guides-batch-qualification-v1'), base: BatchBaseSchema,
  gitPublication: GitPublicationBindingSchema.optional(), skipped: SkippedPublications.optional(),
  run: BatchRunSchema, scopeDigest: DigestSchema, method: BatchMethodSchema, sourceArtifact: BatchArtifactSchema,
  publicationArtifact: BatchArtifactSchema.refine(a => a.bytes <= 1024 * 1024), selectionArtifact: BatchSelectionArtifactSchema.optional(), scanStartMs: BatchCountSchema,
  rows: z.array(BatchQualificationRowSchema).min(1)
    .refine(v => ordered(v, r => r.pageId))
    .refine(v => new Set(v.map(r => r.controlPlaneSource ?? 'feishu-snapshot')).size === 1 && new Set(v.map(r => r.controlPlaneSource)).size === 1),
  retiredPages: z.array(BatchRetiredPageSchema).refine(v => ordered(v, r => r.pageId)).optional()})
  .refine(q => q.gitPublication ? q.run.head === q.gitPublication.masterSha && !q.selectionArtifact &&
    q.sourceArtifact.id === q.publicationArtifact.id && q.sourceArtifact.bytes === q.publicationArtifact.bytes &&
    q.sourceArtifact.sha256 === q.publicationArtifact.sha256 && q.rows.every(row => row.controlPlaneSource === 'git-toc' &&
      row.resultSha === q.rows[0].resultSha && row.baseline === q.rows[0].baseline && row.sourceJobId === q.rows[0].sourceJobId)
    : q.sourceArtifact.id !== q.publicationArtifact.id)
export type BatchQualification = z.infer<typeof BatchQualificationSchema>
export const BatchReceiptsRootSchema = z.strictObject({base: BatchBaseSchema, scopeDigest: DigestSchema, qualifierRawSha256: DigestSchema,
  controlPlaneSource: BatchControlPlaneSourceSchema.optional(),
  pages: z.array(z.strictObject({pageId: BatchPageIdSchema, recordId: text.min(1), receiptPath: RepoPathSchema, receiptRef: BatchBlobRefSchema,
    outputs: z.array(z.strictObject({manual: z.enum(['guides', 'guides-byoc']), path: RepoPathSchema, ref: BatchBlobRefSchema})).min(1)
      .refine(v => ordered(v, o => `${o.manual}:${o.path}`))})).min(1).refine(v => ordered(v, p => p.pageId))})
export type BatchReceiptsRoot = z.infer<typeof BatchReceiptsRootSchema>
export const BatchQualifiedPinsSchema = z.strictObject({kind: z.literal('guides-batch-qualified-pins-v1'), base: BatchBaseSchema,
  pageId: BatchPageIdSchema, materialDigest: DigestSchema, groupSha256: DigestSchema, row: BatchQualificationRowSchema,
  receiptRef: BatchBlobRefSchema, outputRefs: z.array(z.strictObject({manual: z.enum(['guides', 'guides-byoc']), path: RepoPathSchema, ref: BatchBlobRefSchema}))})
export const BatchQualifiedReportSchema = z.strictObject({kind: z.literal('guides-batch-qualified-report-v1'), base: BatchBaseSchema,
  pageId: BatchPageIdSchema, materialDigest: DigestSchema, groupSha256: DigestSchema, targets: BatchTargetsSchema, pins: BatchPinsSchema,
  disposition: z.enum(['advance', 'noop']), supportRefs: z.array(BatchBlobRefSchema).refine(v => ordered(v, r => r.sha256))})
export const BatchCollectionIndexSchema = z.strictObject({kind: z.literal('guides-batch-collection-index-v1'), base: BatchBaseSchema,
  run: BatchRunSchema, discoveryRef: BatchBlobRefSchema, discoveryDigest: DigestSchema, scopeDigest: DigestSchema,
  closureRef: BatchBlobRefSchema, groupSha256: DigestSchema, materialRoot: BatchBlobRefSchema, materialDigest: DigestSchema,
  qualifierRef: BatchBlobRefSchema, qualifierDigest: DigestSchema, method: BatchMethodSchema, receiptsRoot: BatchReceiptsRootSchema,
  pages: z.array(z.strictObject({pageId: BatchPageIdSchema, materialDigest: DigestSchema, disposition: z.enum(['advance', 'noop']),
    reportRef: BatchBlobRefSchema, pinsRef: BatchBlobRefSchema})).min(1).refine(v => ordered(v, p => p.pageId)),
  obligationsRef: z.array(BatchBlobRefSchema).refine(v => ordered(v, r => r.sha256)), writeEligible: z.literal(false), operations: z.tuple([])})
export type BatchCollectionIndex = z.infer<typeof BatchCollectionIndexSchema>
export const BatchCollectionPointerSchema = z.strictObject({kind: z.literal('guides-batch-collection-pointer-v1'),
  origin: BatchOriginSchema, controlDigest: DigestSchema, indexRef: BatchBlobRefSchema, indexDigest: DigestSchema,
  archive: z.strictObject({path: z.literal('collection.zip'), sha256: DigestSchema, bytes: BatchCountSchema.positive().max(16 * 1024 * 1024),
    expandedBytes: BatchCountSchema.positive().max(64 * 1024 * 1024), members: z.array(RepoPathSchema).min(2).max(64)}),
  writeEligible: z.literal(false), operations: z.tuple([])})
const directoryIdentity = z.strictObject({dev: text.regex(/^(0|[1-9][0-9]*)$/), ino: text.regex(/^(0|[1-9][0-9]*)$/)})
export const BatchVerifyControlSchema = z.strictObject({kind: z.literal('guides-batch-verify-control-v1'), base: BatchBaseSchema,
  run: BatchRunSchema, discoveryRef: BatchBlobRefSchema, discoveryDigest: DigestSchema, closureRef: BatchBlobRefSchema,
  groupSha256: DigestSchema, materialRoot: BatchBlobRefSchema, materialDigest: DigestSchema, scopeRef: BatchBlobRefSchema,
  scopeDigest: DigestSchema, qualifierRequestSha256: DigestSchema, qualifierRequestBytes: BatchCountSchema.max(32 * 1024 * 1024),
  qualifierRef: BatchBlobRefSchema, qualifierDigest: DigestSchema, profileDigest: DigestSchema, receiptsRoot: BatchReceiptsRootSchema,
  indexRef: BatchBlobRefSchema, indexDigest: DigestSchema, rootIdentity: directoryIdentity, blobsIdentity: directoryIdentity})
export type BatchVerifyControl = z.infer<typeof BatchVerifyControlSchema>
const stagedArchive = z.strictObject({id: BatchCountSchema.positive(), path: localPath})
export const BatchQualifierRequestSchema = z.strictObject({kind: z.literal('guides-batch-qualify-v1'), scope: BatchScopeSchema,
  sourceRepository: localPath, devRepository: localPath, temporaryRoot: localPath,
  archives: z.strictObject({source: stagedArchive, publication: stagedArchive, skipped: z.array(stagedArchive).max(20).optional(), selection: stagedArchive.optional()})})
export type BatchQualifierRequest = z.infer<typeof BatchQualifierRequestSchema>
const replayBody = z.strictObject({path: text.min(1), bytes: BatchCountSchema.positive().max(16 * 1024 * 1024), sha256: DigestSchema, base64: text})
const replayFile = z.strictObject({path: RepoPathSchema, bytes: BatchCountSchema.positive().max(256 * 1024 * 1024), sha256: DigestSchema})
const replayArchive = replayFile.extend({id: BatchCountSchema.positive()})
export const BatchReplayFixtureSchema = z.strictObject({kind: z.literal('guides-batch-replay-fixture-v1'), root: localPath,
  discovery: z.array(replayBody).max(63).optional(), finalPass: z.array(replayBody).max(BATCH_METADATA_READ_LIMIT + BATCH_HISTORY_READ_LIMIT).optional(),
  acquisition: z.array(replayBody).max(BATCH_METADATA_READ_LIMIT), qualification: z.array(replayBody).max(BATCH_HISTORY_READ_LIMIT),
  pins: z.array(replayBody).max(5),
  archives: z.strictObject({source: replayArchive, publication: replayArchive, skipped: z.array(replayArchive).max(20).optional(), selection: replayArchive.optional()}),
  images: z.array(replayFile.extend({url: text.min(1)})).refine(v => ordered(v, i => i.url))})
export type BatchReplayFixture = z.infer<typeof BatchReplayFixtureSchema>

const span = z.strictObject({file: RepoPathSchema, start: BatchCountSchema, end: BatchCountSchema, line: BatchCountSchema, endLine: BatchCountSchema})
export const BatchHeadingSchema = z.strictObject({anchor: text, text, line: BatchCountSchema, source: span.optional(), stableId: text.optional(), context: text.optional()})
export const BatchReferenceSchema = z.strictObject({url: text, full: z.strictObject({start: BatchCountSchema, end: BatchCountSchema}).optional(), definition: z.strictObject({start: BatchCountSchema, end: BatchCountSchema}).optional(), text: text.optional(), start: BatchCountSchema, end: BatchCountSchema, line: BatchCountSchema, source: span.optional()})
export const BatchAnchorSchema = z.strictObject({axis: z.enum(['old-next-to-target', 'current-to-candidate-next']), manual: text, path: RepoPathSchema,
  kind: z.enum(['unchanged', 'renamed', 'deleted', 'added']), status: z.enum(['confirmed', 'advisory']), before: BatchHeadingSchema.optional(), after: BatchHeadingSchema.optional(), reason: text})
const diagnostic = z.strictObject({code: text, message: text, file: text.optional(), line: BatchCountSchema.optional(), page: text.optional(), channel: z.enum(['current', 'next', 'both']).optional(), fix: text.optional(), detail: text.optional()})
export const BatchDiagnosticsSchema = z.strictObject({errors: z.array(diagnostic), rawErrors: z.array(diagnostic), reasons: strings(text)})
export const BatchManualSchema = z.strictObject({manual: z.enum(['guides', 'guides-byoc']), path: RepoPathSchema,
  markdown: text, output: text.nullable(), headings: z.array(BatchHeadingSchema), references: z.array(BatchReferenceSchema)})
// Older read-only collections may lack detail. Candidate preparation requires this measured leaf.
export const BatchMaterialDetailSchema = z.strictObject({kind: z.literal('guides-batch-material-detail-v1'),
  pageId: BatchPageIdSchema, configPaths: strings(RepoPathSchema), targets: z.array(BatchTargetSchema).min(1),
  observations: z.array(z.strictObject({role, commit: GitShaSchema,
    buildLock: z.strictObject({current: GitShaSchema, next: GitShaSchema}).nullable(),
    engine: z.strictObject({name: text.min(1), version: text.min(1)}).nullable(),
    localInputs: z.array(z.strictObject({file: RepoPathSchema, sha256: DigestSchema})).min(1).refine(v => ordered(v, x => x.file)),
    blocks: z.array(z.strictObject({id: text, type: z.enum(['markdown', 'code-group']), startLine: BatchCountSchema.positive(),
      endLine: BatchCountSchema.positive(), languages: z.array(text.nullable()), summary: text}).refine(b => b.endLine >= b.startLine)),
    diagnosticsRef: BatchBlobRefSchema
  })).length(3).refine(v => v.every((o, i) => o.role === batchRoles[i]))})
export type BatchMaterialDetail = z.infer<typeof BatchMaterialDetailSchema>

const fileRef = z.strictObject({path: RepoPathSchema, oid: GitShaSchema, ref: BatchBlobRefSchema})
export const BatchRawTreeSchema = z.strictObject({commit: GitShaSchema, entries: z.array(fileRef).refine(v => ordered(v, e => e.path))})
export const BatchInventorySchema = z.strictObject({commit: GitShaSchema, treeOid: GitShaSchema,
  entries: z.array(z.strictObject({path: RepoPathSchema, oid: GitShaSchema, mode: z.enum(['100644', '100755'])})).refine(v => ordered(v, e => e.path)),
  absentPaths: strings(RepoPathSchema), discoveryRef: BatchBlobRefSchema})
export const BatchGitInventorySchema = z.strictObject({kind: z.literal('guides-batch-git-inventory-v1'),
  commit: GitShaSchema, treeOid: GitShaSchema, commitRef: BatchBlobRefSchema, absentPaths: strings(RepoPathSchema)})
const oidRef = z.strictObject({oid: GitShaSchema, ref: BatchBlobRefSchema})
export const BatchInventoryProofSchema = z.strictObject({
  trees: z.array(oidRef).refine(v => ordered(v, item => item.oid)),
  discovery: z.array(z.strictObject({oid: GitShaSchema, metadata: z.strictObject({id: text, title: text}).nullable()}))
    .refine(v => ordered(v, item => item.oid)),
})
export const BatchCommitHistorySchema = z.array(z.strictObject({oid: GitShaSchema, parents: z.array(GitShaSchema).refine(v => new Set(v).size === v.length)}))
  .max(BATCH_TREE_VISITS).refine(v => ordered(v, c => c.oid))
const registryPage = z.strictObject({pageId: BatchPageIdSchema, sourceFile: RepoPathSchema, targets: BatchTargetsSchema, current: GitShaSchema, oldNext: GitShaSchema})
export const BatchConfigSchema = z.strictObject({pageId: BatchPageIdSchema, sourceFile: RepoPathSchema,
  repository: z.literal('https://github.com/milvus-io/milvus-docs'), track: z.literal('v3.0.x'),
  registry: z.array(registryPage).min(1).refine(v => ordered(v, p => p.pageId)), files: z.array(fileRef).refine(v => ordered(v, e => e.path)), namespaceRef: BatchBlobRefSchema})
export const BatchNamespaceSchema = z.strictObject({commit: GitShaSchema, activeRef: BatchBlobRefSchema, snapshotRef: BatchBlobRefSchema,
  controlPlaneSource: BatchControlPlaneSourceSchema.optional(),
  outputs: z.array(z.strictObject({manual: z.enum(['guides', 'guides-byoc']), path: RepoPathSchema, oid: GitShaSchema, ref: BatchBlobRefSchema}))
    .refine(v => ordered(v, o => `${o.manual}:${o.path}`))})
const dependencies = z.array(z.strictObject({kind: z.enum(['fragment', 'variable']), identity: text, state: z.enum(['resolved', 'unresolved']), sha256: DigestSchema.nullable()})).refine(v => ordered(v, d => `${d.kind}:${d.identity}`))
const projectionObservation = z.strictObject({role, commit: GitShaSchema, sourceFile: RepoPathSchema, consumed: z.array(fileRef).refine(v => ordered(v, e => e.path)),
  manuals: z.array(z.strictObject({manual: z.enum(['guides', 'guides-byoc']), path: RepoPathSchema, ref: BatchBlobRefSchema})).refine(v => ordered(v, m => `${m.manual}:${m.path}`)),
  dependencies,
  outputStatus: z.enum(['observed', 'unobserved', 'error']), imageStatus: z.enum(['observed', 'unavailable']), hasChannelRules: z.boolean()})
export const BatchProjectionSchema = z.strictObject({pageId: BatchPageIdSchema, observations: z.array(projectionObservation).length(3)
  .refine(v => v.every((o, i) => o.role === batchRoles[i])), promotionAnchors: z.array(BatchAnchorSchema), sourceAnchors: z.array(BatchAnchorSchema)})
export type BatchProjection = z.infer<typeof BatchProjectionSchema>
const origin = z.union([z.strictObject({kind: z.literal('repository'), commit: GitShaSchema, path: RepoPathSchema}),
  z.strictObject({kind: z.literal('external'), uri: text, policy: z.literal('paired-read')}), z.strictObject({kind: z.literal('unavailable'), reason: text})])
export function batchImageKey(image: {original: string; origin?: {kind: string; path?: string; uri?: string}}) {
  if (!image.origin) throw Error('BATCH_IMAGE_IDENTITY_INVALID')
  return new TextDecoder().decode(canonicalBytes([image.original, image.origin.kind, image.origin.path ?? image.origin.uri ?? null]))
}
export const BatchImagesSchema = z.array(z.strictObject({role, images: z.array(z.strictObject({original: text, origin,
  observed: z.strictObject({sha256: DigestSchema, bytes: BatchCountSchema}).nullable(), emitted: z.strictObject({sha256: DigestSchema, address: text}),
  uses: z.array(z.strictObject({manual: text, path: RepoPathSchema, channel: z.enum(['current', 'next']), commit: GitShaSchema,
    reference: BatchReferenceSchema, adaptedLine: BatchCountSchema, origins: z.array(z.strictObject({file: text.optional(), line: BatchCountSchema.optional(), channel: z.enum(['current', 'next', 'both']).optional()})), source: span.optional()})), ref: BatchBlobRefSchema.nullable()})).refine(v => ordered(v, batchImageKey))}))
  .length(3).refine(v => v.every((o, i) => o.role === batchRoles[i]))

const historicalView = z.strictObject({rulesSha256: DigestSchema, pageId: BatchPageIdSchema, sourceFile: RepoPathSchema,
  commit: GitShaSchema, rawOid: GitShaSchema, rawSha256: DigestSchema, viewRef: BatchBlobRefSchema})
export type BatchHistoricalView = z.infer<typeof historicalView>
export const BatchIntervalObservationSchema = z.strictObject({commit: GitShaSchema, sourceFile: RepoPathSchema, historicalView: historicalView.optional(),
  equivalentTo: GitShaSchema.optional(),
  inputProof: z.strictObject({kind: z.enum(['mdx-inputs-v1', 'absent-root-v1']),
    reads: z.array(fileRef).refine(v => ordered(v, r => r.path))}).optional(),
  rawRef: BatchBlobRefSchema, inventoryRef: BatchBlobRefSchema, manuals: z.array(z.strictObject({manual: z.enum(['guides', 'guides-byoc']), path: RepoPathSchema, ref: BatchBlobRefSchema})).refine(v => ordered(v, m => `${m.manual}:${m.path}`)),
  imagesRef: BatchBlobRefSchema, diagnosticsRef: BatchBlobRefSchema,
  dependencies,
  outputStatus: z.enum(['observed', 'unobserved', 'error']), imageStatus: z.enum(['observed', 'unavailable'])})
export const BatchHistorySchema = z.strictObject({commits: BatchCommitHistorySchema,
  interval: z.array(BatchIntervalObservationSchema).refine(v => ordered(v, o => o.commit)), inventoryProofRef: BatchBlobRefSchema.optional(),
  commitProofRef: BatchBlobRefSchema.optional()})

/** Only plain, fixed page declarations qualify. Compare the complete YAML byte spelling
 * (ignoring empty lines); unsupported declarations use the ordinary historical renderer. */
export function batchEquivalentPageConfig(pageId: string, sourceFile: string, targets: readonly {manual: string; path: string}[],
  files: readonly {path: string}[], yamlBytes: Uint8Array) {
  const prefix = 'shared-docs/guides/pages/' + pageId + '/'
  const own = files.filter(file => file.path.startsWith(prefix)).map(file => file.path.slice(prefix.length)).sort()
  if (own.length !== 2 || own[0] !== 'lock.yaml' || own[1] !== 'page.yaml' ||
      ![sourceFile, ...targets.map(target => target.path)].every(path => /^[A-Za-z0-9_./-]+$/.test(path)) ||
      !targets.length || targets.some(target => !['guides', 'guides-byoc'].includes(target.manual))) return false
  const expected = ['schema_version: 1', 'source:', '  file: ' + sourceFile, 'publish:',
    ...targets.flatMap(target => ['  - manual: ' + target.manual, '    path: ' + target.path])]
  const lines = Buffer.from(yamlBytes).toString('utf8').split('\n').filter(line => line.length > 0)
  return expected.length === lines.length && expected.every((line, index) => line === lines[index])
}

export function batchEquivalentSourceBytes(raw: Uint8Array, variablesBytes: Uint8Array, deps: Readonly<z.infer<typeof dependencies>>) {
  const source = Buffer.from(raw).toString('utf8')
  if (!source.trim() || source.includes('\uFFFD')) return false
  let manifest: unknown
  try { manifest = parseStrictJson(variablesBytes) } catch { return false }
  const values = z.record(z.string(), z.unknown()).safeParse(manifest)
  if (!values.success) return false
  const keys = new Set<string>()
  let supported = true
  const expanded = source.replace(/\{\{var\.([a-zA-Z0-9_]+)\}\}/g, (_, name: string) => {
    const key = name.toLowerCase()
    const matches = Object.keys(values.data).filter(k => k.toLowerCase() === key)
    const value = matches.length === 1 ? values.data[matches[0]] : undefined
    const dep = deps.find(d => d.kind === 'variable' && d.identity === key)
    if (typeof value !== 'string' || !value.length || value.length > 256 || /[^a-zA-Z0-9_. -]/.test(value) ||
        dep?.state !== 'resolved' || dep.sha256 !== batchSha256(Buffer.from(JSON.stringify(value)))) {
      supported = false
      return ''
    }
    keys.add(key)
    return value
  })
  return supported && deps.length === keys.size && !expanded.includes('{{') && !/!\[|<img/i.test(expanded)
}

export function parseBatchCanonical<T>(bytes: Uint8Array, schema: z.ZodType<T>): T {
  if (bytes.length > BATCH_BLOB_LIMIT) throw Error('BATCH_CAS_BLOB_LIMIT')
  const value = parseStrictJson(bytes)
  if (!Buffer.from(canonicalBytes(value)).equals(Buffer.from(bytes))) throw Error('BATCH_CANONICAL_INVALID')
  return schema.parse(value)
}
/** Check encoded extent before Buffer allocates decoded bytes; Node's permissive decoder is never the validator. */
export function decodeBatchBlob(ref: BatchBlobRef, base64: string): Buffer {
  BatchBlobRefSchema.parse(ref)
  const padding = (3 - ref.bytes % 3) % 3
  if (base64.length !== 4 * Math.ceil(ref.bytes / 3) || /[^A-Za-z0-9+/=]/.test(base64) ||
      !base64.endsWith('='.repeat(padding)) || base64.slice(0, base64.length - padding).includes('=')) throw Error('BATCH_BASE64_INVALID')
  const bytes = Buffer.from(base64, 'base64')
  if (bytes.length !== ref.bytes || bytes.toString('base64') !== base64 || batchSha256(bytes) !== ref.sha256) throw Error('BATCH_BLOB_BINDING_INVALID')
  return bytes
}
/** The proof frames match the ordered declaration one-for-one. Check every
 * commit against its object ID and every declared parent against its raw body. */
export function verifyCommitProof(proof: Buffer, history: z.infer<typeof BatchCommitHistorySchema>) {
  let offset = 0
  for (const {oid, parents} of history) {
    if (offset + 4 > proof.length) throw Error('BATCH_HISTORY_PROOF_INVALID')
    const size = proof.readUInt32BE(offset)
    offset += 4
    if (size > proof.length - offset) throw Error('BATCH_HISTORY_PROOF_INVALID')
    const raw = proof.subarray(offset, offset + size)
    if (createHash('sha1').update(`commit ${size}\0`).update(raw).digest('hex') !== oid ||
        JSON.stringify(parseBatchGitCommit(raw).parents) !== JSON.stringify(parents)) throw Error('BATCH_HISTORY_PROOF_INVALID')
    offset += size
  }
  if (offset !== proof.length) throw Error('BATCH_HISTORY_PROOF_INVALID')
}
interface SourceInventory {
  commit: string;
  treeOid: string;
  absentPaths: string[];
  oidOf(path: string): string | undefined;
  entriesDigest?: string;
}

export function batchGitInventoryReader(
  proof: z.infer<typeof BatchInventoryProofSchema>,
  history: z.infer<typeof BatchCommitHistorySchema>,
  bytes: (ref: BatchBlobRef) => Buffer,
) {
  const parents = new Map(history.map(record => [record.oid, record.parents]))
  const refs = new Map(proof.trees.map(row => [row.oid, row.ref]))
  const trees = new Map<string, ReturnType<typeof parseBatchGitTree>>()
  const metadata = new Map(proof.discovery.map(row => [row.oid, row.metadata])), reachedMetadata = new Set<string>()
  type DiscoveryRow = {path: string; metadata: {id: string; title: string} | null}
  const discoveryByTree = new Map<string, DiscoveryRow[]>()
  const counts = new Map<string, number>()
  const checkedCommits = new Map<string, ReturnType<typeof parseBatchGitCommit>>()
  function gitBytes(kind: 'commit' | 'tree', oid: string, ref: BatchBlobRef) {
    const raw = bytes(ref)
    if (createHash('sha1').update(`${kind} ${raw.length}\0`).update(raw).digest('hex') !== oid) throw Error('BATCH_SOURCE_GIT_IDENTITY_INVALID')
    return raw
  }
  function tree(oid: string) {
    let parsed = trees.get(oid)
    if (!parsed) {
      const ref = refs.get(oid)
      if (!ref) throw Error('BATCH_INVENTORY_TREE_MISSING')
      parsed = parseBatchGitTree(gitBytes('tree', oid, ref))
      trees.set(oid, parsed)
    }
    return parsed
  }
  // Git trees share structure across revisions. Validate each subtree once per discovery
  // context, counting its full expanded extent again on every edge that reaches it.
  function verifySubtree(oid: string, discoverable: boolean, visiting: Set<string>): number {
    const key = (discoverable ? '+' : '-') + oid, count = counts.get(key)
    if (count !== undefined) return count
    if (visiting.has(oid)) throw Error('BATCH_SOURCE_INVENTORY_INVALID')
    visiting.add(oid)
    let visits = 0
    for (const [name, item] of tree(oid)) {
      visits++
      const eligible = discoverable && !isMilvusIgnoredPathComponent(name)
      if (item.mode === '40000') {
        visits += verifySubtree(item.oid, eligible, visiting)
      } else {
        if (item.mode !== '100644' && item.mode !== '100755') throw Error('BATCH_SOURCE_INVENTORY_INVALID')
        if (eligible && name.endsWith('.md')) {
          if (!metadata.has(item.oid)) throw Error('BATCH_INVENTORY_DISCOVERY_MISSING')
          reachedMetadata.add(item.oid)
        }
      }
      if (visits > BATCH_TREE_VISITS) throw Error('BATCH_SOURCE_INVENTORY_INVALID')
    }
    visiting.delete(oid)
    counts.set(key, visits)
    return visits
  }
  function collectDiscovery(oid: string, parent: string, rows: DiscoveryRow[]) {
    for (const [name, item] of tree(oid)) {
      if (isMilvusIgnoredPathComponent(name)) continue
      const path = parent + '/' + name
      if (item.mode === '40000') collectDiscovery(item.oid, path, rows)
      else if (name.endsWith('.md')) rows.push({path, metadata: metadata.get(item.oid)!})
    }
  }
  return {
    metadataFor(oid: string) { return metadata.get(oid) },
    inventory(value: z.infer<typeof BatchGitInventorySchema>): SourceInventory & {discoveryRows(): readonly DiscoveryRow[]} {
      const {commit, treeOid, commitRef, absentPaths} = value
      const key = commit + ':' + commitRef.sha256
      let parsed = checkedCommits.get(key)
      if (!parsed) {
        parsed = parseBatchGitCommit(gitBytes('commit', commit, commitRef))
        if (JSON.stringify(parsed.parents) !== JSON.stringify(parents.get(commit))) throw Error('BATCH_SOURCE_GIT_IDENTITY_INVALID')
        checkedCommits.set(key, parsed)
      } else {
        // Check the exact ref even when the same commit supplies more than one role.
        bytes(commitRef)
      }
      if (parsed.tree !== treeOid) throw Error('BATCH_SOURCE_GIT_IDENTITY_INVALID')
      const site = tree(treeOid).get('site')
      if (site && site.mode !== '40000') throw Error('BATCH_SOURCE_INVENTORY_INVALID')
      const en = site && tree(site.oid).get('en')
      if (en) {
        if (en.mode !== '40000') throw Error('BATCH_SOURCE_INVENTORY_INVALID')
        verifySubtree(en.oid, true, new Set())
      }
      return {commit, treeOid, absentPaths, oidOf(path) {
        if (path.startsWith('site/en/')) {
          if (!en) return undefined
          let entry: {mode: string; oid: string} | undefined = en
          for (const component of path.slice('site/en/'.length).split('/')) {
            if (entry?.mode !== '40000') return undefined
            entry = tree(entry.oid).get(component)
          }
          return entry?.mode === '100644' || entry?.mode === '100755' ? entry.oid : undefined
        }
        let entry: {mode: string; oid: string} | undefined = {mode: '40000', oid: treeOid}
        for (const component of path.split('/')) {
          if (entry?.mode !== '40000' || !refs.has(entry.oid)) return undefined
          entry = tree(entry.oid).get(component)
        }
        return entry?.mode === '100644' || entry?.mode === '100755' ? entry.oid : undefined
      }, discoveryRows() {
        if (!en) return []
        const cached = discoveryByTree.get(en.oid)
        if (cached) return cached
        const rows: DiscoveryRow[] = []
        collectDiscovery(en.oid, 'site/en', rows)
        rows.sort((a, b) => compareUtf8(a.path, b.path))
        discoveryByTree.set(en.oid, rows)
        return rows
      }}
    },
    finish() {
      if (trees.size !== refs.size || reachedMetadata.size !== metadata.size) throw Error('BATCH_INVENTORY_PROOF_ORPHAN')
    },
  }
}

export function validateBatchWire(value: unknown, expected: BatchRenderRequest) {
  const wire = BatchMaterialWireSchema.parse(value)
  const blobs = new Map(wire.blobs.map(b => [b.ref.sha256, b]))
  return validateBatchMaterial(wire.material, expected, ref => {
    const entry = blobs.get(ref.sha256)
    if (!entry || entry.ref.bytes !== ref.bytes || entry.ref.path !== ref.path) throw Error('BATCH_MATERIAL_GRAPH_INCOMPLETE')
    return decodeBatchBlob(ref, entry.base64)
  }, blobs.size)
}

export function validateBatchMaterial(
  rawHeader: unknown,
  expected: BatchRenderRequest,
  readBlob: (ref: BatchBlobRef) => Buffer,
  expectedBlobCount?: number,
) {
  const header = BatchPageMaterialHeaderSchema.parse(rawHeader)
  const base = {origin: expected.origin, session: expected.session, pins: expected.pins}
  if (!Buffer.from(canonicalBytes(header.base)).equals(Buffer.from(canonicalBytes(base))) || header.pageId !== expected.pageId ||
      header.rawMaterialRefs.some((r, i) => r.commit !== [header.current, header.oldNext, base.pins.source][i]) ||
      header.inventoryRefs.some((r, i) => r.commit !== header.rawMaterialRefs[i].commit)) throw Error('BATCH_LAUNCH_BINDING_INVALID')
  if (header.renderedManualRefs.length !== 3 * header.targets.length || header.targets.some(target => batchRoles.some(role =>
      header.renderedManualRefs.filter(m => m.role === role && m.manual === target.manual && m.path === target.path).length !== 1))) throw Error('BATCH_MANUAL_COVERAGE_INVALID')
  // Validate the complete typed graph. Raw bytes are never accepted by walking arbitrary object keys.
  const reached = new Set<string>()
  function bytes(ref: BatchBlobRef) {
    BatchBlobRefSchema.parse(ref)
    const raw = readBlob(ref)
    if (raw.length !== ref.bytes || batchSha256(raw) !== ref.sha256) throw Error('BATCH_BLOB_BINDING_INVALID')
    reached.add(ref.sha256)
    return raw
  }
  function object<T>(ref: BatchBlobRef, schema: z.ZodType<T>): T {
    // Each typed edge is validated, even where identical bytes are shared by distinct roles.
    return parseBatchCanonical(bytes(ref), schema)
  }
  const config = object(header.configRef, BatchConfigSchema), namespace = object(config.namespaceRef, BatchNamespaceSchema)
  if (config.pageId !== header.pageId || namespace.commit !== base.pins.dev) throw Error('BATCH_MATERIAL_IDENTITY_INVALID')
  for (const file of [...config.files, ...namespace.outputs]) bytes(file.ref)
  bytes(namespace.activeRef); bytes(namespace.snapshotRef); bytes(header.lockRef)
  const history = object(header.historyRef, BatchHistorySchema)
  if (history.commitProofRef) {
    if (!history.inventoryProofRef) throw Error('BATCH_HISTORY_PROOF_INVALID')
    verifyCommitProof(bytes(history.commitProofRef), history.commits)
  } else if (expected.origin.kind === 'observed') throw Error('BATCH_HISTORY_PROOF_REQUIRED')
  const gitInventory = history.inventoryProofRef && batchGitInventoryReader(object(history.inventoryProofRef, BatchInventoryProofSchema), history.commits, bytes)
  const inventoriesByRef = new Map<string, SourceInventory>()
  function inventoryAt(ref: BatchBlobRef): SourceInventory {
    let inventory: SourceInventory
    if (gitInventory) inventory = gitInventory.inventory(object(ref, BatchGitInventorySchema))
    else {
      const value = object(ref, BatchInventorySchema)
      bytes(value.discoveryRef)
      const entries = new Map(value.entries.map(e => [e.path, e.oid]))
      inventory = {commit: value.commit, treeOid: value.treeOid, absentPaths: value.absentPaths,
        oidOf: path => entries.get(path), entriesDigest: batchSha256(canonicalBytes(value.entries))}
    }
    if (inventory.absentPaths.some(path => inventory.oidOf(path))) throw Error('BATCH_SOURCE_ABSENCE_INVALID')
    inventoriesByRef.set(ref.sha256, inventory)
    return inventory
  }
  const trees = header.rawMaterialRefs.map(r => object(r.ref, BatchRawTreeSchema))
  const inventories = header.inventoryRefs.map(r => inventoryAt(r.ref))
  const consumed = new Set([config.sourceFile].filter(path => path.startsWith('site/en/')))
  for (const [i, tree] of trees.entries()) {
    const inventory = inventories[i]
    if (tree.commit !== header.rawMaterialRefs[i].commit || inventory.commit !== tree.commit) throw Error('BATCH_MATERIAL_IDENTITY_INVALID')
    for (const entry of tree.entries) {
      consumed.add(entry.path)
      const raw = bytes(entry.ref)
      if (inventory.oidOf(entry.path) !== entry.oid || createHash('sha1').update(`blob ${raw.length}\0`).update(raw).digest('hex') !== entry.oid) throw Error('BATCH_SOURCE_INVENTORY_INVALID')
    }
  }
  const rules = loadHistoricalRenderRules()
  const endpoints = new Set([header.current, header.oldNext, base.pins.source])
  const hasEquivalence = history.interval.some(row => row.equivalentTo)
  const nativeIntervals = new Map(hasEquivalence ? history.interval.filter(row => !row.equivalentTo).map(row => [row.commit, row] as const) : [])
  let equivalentVariables: Buffer | undefined
  if (hasEquivalence) {
    const pinnedPaths = resolvePinnedGuidesPathsFromTree('en', config.files.map(file => file.path))
    const variables = config.files.find(file => file.path === pinnedPaths.variablesPath)
    const pageYaml = config.files.find(file => file.path === 'shared-docs/guides/pages/' + header.pageId + '/page.yaml')
    if (!gitInventory || !history.commitProofRef || !pageYaml || !variables) throw Error('BATCH_HISTORY_EQUIVALENCE_INVALID')
    function gitConfigBytes(file: typeof config.files[number]) {
      const raw = bytes(file.ref)
      if (createHash('sha1').update(`blob ${raw.length}\0`).update(raw).digest('hex') !== file.oid)
        throw Error('BATCH_HISTORY_EQUIVALENCE_INVALID')
      return raw
    }
    equivalentVariables = gitConfigBytes(variables)
    if (!batchEquivalentPageConfig(header.pageId, config.sourceFile, header.targets, config.files, gitConfigBytes(pageYaml)))
      throw Error('BATCH_HISTORY_EQUIVALENCE_INVALID')
  }
  for (const observation of history.interval) {
    const raw = object(observation.rawRef, BatchRawTreeSchema), inventory = inventoryAt(observation.inventoryRef)
    if (observation.commit !== raw.commit || observation.commit !== inventory.commit) throw Error('BATCH_INTERVAL_OBSERVATION_INVALID')
    for (const entry of raw.entries) {
      consumed.add(entry.path)
      const content = bytes(entry.ref)
      if (inventory.oidOf(entry.path) !== entry.oid || createHash('sha1').update(`blob ${content.length}\0`).update(content).digest('hex') !== entry.oid) throw Error('BATCH_INTERVAL_OBSERVATION_INVALID')
    }
    for (const entry of observation.inputProof?.reads ?? []) {
      const content = bytes(entry.ref)
      if (!entry.path.startsWith('site/en/') || inventory.oidOf(entry.path) !== entry.oid ||
          createHash('sha1').update(`blob ${content.length}\0`).update(content).digest('hex') !== entry.oid)
        throw Error('BATCH_HISTORY_INPUT_INVALID')
    }
    const witness = observation.historicalView
    const required = !endpoints.has(observation.commit) && isHistoricalRenderPoint(rules, header.pageId, observation.commit)
    if (Boolean(witness) !== required) throw Error('BATCH_HISTORICAL_RENDER_UNPROVEN')
    if (observation.equivalentTo) {
      const representative = nativeIntervals.get(observation.equivalentTo)
      if (!representative || endpoints.has(observation.commit) || endpoints.has(representative.commit) ||
          required || isHistoricalRenderPoint(rules, header.pageId, representative.commit) ||
          inventoryAt(representative.inventoryRef).treeOid !== inventory.treeOid)
        throw Error('BATCH_HISTORY_EQUIVALENCE_INVALID')
      // Raw records name their own commit, so compare their complete entry lists separately.
      // All other measured fields, including future additions, must match the native row.
      const same = (a: unknown, b: unknown) => Buffer.from(canonicalBytes(a)).equals(canonicalBytes(b))
      const measured = ({commit, equivalentTo, inventoryRef, rawRef, ...fields}: typeof observation) => fields
      if (!same(measured(observation), measured(representative)) ||
          !same(raw.entries, object(representative.rawRef, BatchRawTreeSchema).entries))
        throw Error('BATCH_HISTORY_EQUIVALENCE_INVALID')
      if (observation.sourceFile !== config.sourceFile || raw.entries.length !== 1 ||
          raw.entries[0].path !== config.sourceFile || !equivalentVariables ||
          !batchEquivalentSourceBytes(bytes(raw.entries[0].ref), equivalentVariables, observation.dependencies) ||
          observation.outputStatus !== 'observed' || observation.imageStatus !== 'observed' ||
          observation.manuals.length !== header.targets.length ||
          header.targets.some(target => !observation.manuals.some(m => m.manual === target.manual && m.path === target.path)))
        throw Error('BATCH_HISTORY_EQUIVALENCE_INVALID')
    }
    if (witness) {
      const root = raw.entries.find(entry => entry.path === config.sourceFile)
      if (observation.outputStatus !== 'observed' || observation.imageStatus !== 'observed' ||
          observation.dependencies.some(dep => dep.state !== 'resolved' || !dep.sha256) ||
          header.targets.length !== 2 || header.targets[0].manual !== 'guides' || header.targets[1].manual !== 'guides-byoc' ||
          observation.manuals.length !== header.targets.length ||
          header.targets.some(target => !observation.manuals.some(m => m.path === target.path && m.manual === target.manual)))
        throw Error('BATCH_HISTORICAL_RENDER_UNPROVEN')
      if (!root || !gitInventory || !history.commitProofRef ||
          witness.rulesSha256 !== rules.rulesSha256 || witness.pageId !== header.pageId ||
          witness.sourceFile !== config.sourceFile || observation.sourceFile !== config.sourceFile ||
          witness.commit !== observation.commit || witness.rawOid !== root.oid || witness.rawSha256 !== root.ref.sha256)
        throw Error('BATCH_HISTORICAL_RENDER_UNPROVEN')
      const original = bytes(root.ref)
      const view = getHistoricalRenderView(rules, witness, original)
      if (!view || view.renderSha256 !== witness.viewRef.sha256 || !view.bytes.equals(bytes(witness.viewRef)))
        throw Error('BATCH_HISTORICAL_RENDER_UNPROVEN')
      const source = view.bytes.toString('utf8')
      const metadata = milvusPageMetadata(root.path, original.toString('utf8'))
      const renderedMetadata = milvusPageMetadata(root.path, source)
      const inventoryMetadata = gitInventory.metadataFor(root.oid)
      if (!metadata || !renderedMetadata || !inventoryMetadata ||
          inventoryMetadata.id !== metadata.id || inventoryMetadata.title !== metadata.title ||
          renderedMetadata.id !== metadata.id || renderedMetadata.title !== metadata.title)
        throw Error('BATCH_HISTORICAL_RENDER_UNPROVEN')
      const pinnedPaths = resolvePinnedGuidesPathsFromTree('en', config.files.map(file => file.path))
      const variables = config.files.find(file => file.path === pinnedPaths.variablesPath)
      if (!variables) throw Error('BATCH_HISTORICAL_RENDER_UNPROVEN')
      const configBytes = bytes(variables.ref)
      if (createHash('sha1').update(`blob ${configBytes.length}\0`).update(configBytes).digest('hex') !== variables.oid)
        throw Error('BATCH_HISTORICAL_RENDER_UNPROVEN')
      const values = z.record(z.string(), z.unknown()).parse(parseStrictJson(configBytes))
      for (const key of new Set([...source.matchAll(/\{\{var\.([a-z0-9_]+)\}\}/g)].map(match => match[1]))) {
        const names = Object.keys(values).filter(name => name.toLowerCase() === key)
        const dependency = observation.dependencies.find(dep => dep.kind === 'variable' && dep.identity === key)
        const value = names.length === 1 ? values[names[0]] : undefined
        if (typeof value !== 'string' || dependency?.state !== 'resolved' ||
            dependency.sha256 !== batchSha256(Buffer.from(JSON.stringify(value)))) throw Error('BATCH_HISTORICAL_RENDER_UNPROVEN')
      }
      for (const dep of observation.dependencies.filter(dep => dep.kind === 'fragment')) {
        if (dep.state !== 'resolved' || !raw.entries.some(entry => entry.path === dep.identity && entry.ref.sha256 === dep.sha256))
          throw Error('BATCH_HISTORICAL_RENDER_UNPROVEN')
      }
    }
    for (const manual of observation.manuals) {
      const body = object(manual.ref, BatchManualSchema)
      if (body.manual !== manual.manual || body.path !== manual.path) throw Error('BATCH_INTERVAL_OBSERVATION_INVALID')
      if (witness && (!body.markdown.trim() || !body.output?.trim())) throw Error('BATCH_HISTORICAL_RENDER_UNPROVEN')
      if (observation.equivalentTo && (!body.markdown.trim() || !body.output?.trim())) throw Error('BATCH_HISTORY_EQUIVALENCE_INVALID')
    }
    const images = object(observation.imagesRef, BatchImagesSchema)
    if (observation.equivalentTo && images.some(role => role.images.length)) throw Error('BATCH_HISTORY_EQUIVALENCE_INVALID')
    for (const role of images) for (const image of role.images) {
      if (!image.ref) {
        if (witness) throw Error('BATCH_HISTORICAL_RENDER_UNPROVEN')
        continue
      }
      const imageBytes = bytes(image.ref)
      if (!image.observed || image.ref.sha256 !== image.observed.sha256 || image.ref.bytes !== image.observed.bytes ||
          image.ref.sha256 !== image.emitted.sha256) throw Error('BATCH_IMAGE_BINDING_INVALID')
      if (witness && image.origin.kind === 'unavailable') throw Error('BATCH_HISTORICAL_RENDER_UNPROVEN')
      if (witness && image.origin.kind === 'repository' && (image.origin.commit !== observation.commit ||
          inventory.oidOf(image.origin.path) !== createHash('sha1').update(`blob ${imageBytes.length}\0`).update(imageBytes).digest('hex')))
        throw Error('BATCH_HISTORICAL_RENDER_UNPROVEN')
    }
    const diagnostics = object(observation.diagnosticsRef, BatchDiagnosticsSchema)
    if (observation.equivalentTo && (diagnostics.errors.length || diagnostics.rawErrors.length || diagnostics.reasons.length))
      throw Error('BATCH_HISTORY_EQUIVALENCE_INVALID')
    if (witness && (diagnostics.errors.length || diagnostics.rawErrors.length || diagnostics.reasons.length))
      throw Error('BATCH_HISTORICAL_RENDER_UNPROVEN')
  }
  for (const manual of header.renderedManualRefs) {
    const body = object(manual.ref, BatchManualSchema)
    if (body.manual !== manual.manual || body.path !== manual.path) throw Error('BATCH_MANUAL_IDENTITY_INVALID')
  }
  const images = object(header.imagesRef, BatchImagesSchema)
  for (const group of images) for (const image of group.images) if (image.ref) {
    bytes(image.ref)
    if (!image.observed || image.observed.sha256 !== image.ref.sha256 || image.observed.bytes !== image.ref.bytes || image.emitted.sha256 !== image.ref.sha256) throw Error('BATCH_IMAGE_BINDING_INVALID')
    if (image.origin.kind === 'repository') {const inventory = inventories[batchRoles.indexOf(group.role)]; const path = image.origin.path; const oid = inventory.oidOf(path); const raw = bytes(image.ref); if (image.origin.commit !== inventory.commit || !oid || createHash('sha1').update(`blob ${raw.length}\0`).update(raw).digest('hex') !== oid) throw Error('BATCH_IMAGE_GIT_IDENTITY_INVALID')}
  }
  const projection = object(header.projectionRef, BatchProjectionSchema)
  if (projection.pageId !== header.pageId) throw Error('BATCH_PROJECTION_IDENTITY_INVALID')
  for (const [i, observation] of projection.observations.entries()) {
    if (observation.commit !== trees[i].commit || !Buffer.from(canonicalBytes(observation.consumed)).equals(Buffer.from(canonicalBytes(trees[i].entries)))) throw Error('BATCH_PROJECTION_BINDING_INVALID')
    if (observation.manuals.length !== header.targets.length) throw Error('BATCH_PROJECTION_BINDING_INVALID')
    for (const manual of observation.manuals) if (!header.renderedManualRefs.some(m => m.role === observation.role && m.manual === manual.manual && m.path === manual.path && m.ref.sha256 === manual.ref.sha256)) throw Error('BATCH_PROJECTION_BINDING_INVALID')
  }
  object(header.diagnosticsRef, BatchDiagnosticsSchema)
  if (gitInventory) {
    gitInventory.finish()
    const required = batchRenderCommitSet(history.commits, header.current, header.oldNext, base.pins.source, !history.commitProofRef)
      .filter(oid => !endpoints.has(oid))
    if (required.length !== history.interval.length || required.some((oid, i) => oid !== history.interval[i].commit)) throw Error('BATCH_INTERVAL_OBSERVATION_INVALID')
    const paths = batchSorted([...consumed], path => path)
    for (const inventory of inventoriesByRef.values()) {
      const absent = paths.filter(path => !inventory.oidOf(path))
      if (absent.length !== inventory.absentPaths.length || absent.some((path, i) => path !== inventory.absentPaths[i])) throw Error('BATCH_SOURCE_ABSENCE_INVALID')
    }
  }
  const detail = header.detailRef && object(header.detailRef, BatchMaterialDetailSchema)
  if (detail) {
    validateBatchMaterialDetail(detail, header, config, projection)
    for (const observation of detail.observations) object(observation.diagnosticsRef, BatchDiagnosticsSchema)
  }
  if (expectedBlobCount !== undefined && reached.size !== expectedBlobCount) throw Error('BATCH_MATERIAL_ORPHAN_BLOB')
  return {header, projection, trees, inventories, inventoriesByRef, history, config, namespace, images, detail, reached}
}

export function validateBatchMaterialDetail(detail: BatchMaterialDetail, header: BatchPageMaterialHeader,
  config: z.infer<typeof BatchConfigSchema>, projection: BatchProjection) {
  const same = (a: unknown, b: unknown) => Buffer.from(canonicalBytes(a)).equals(Buffer.from(canonicalBytes(b)))
  const files = new Map(config.files.map(f => [f.path, f.ref.sha256]))
  if (detail.pageId !== header.pageId || !same(batchSorted(detail.targets, t => t.manual), header.targets)
      || !detail.configPaths.length || detail.configPaths.some(path => !files.has(path))) throw Error('BATCH_MATERIAL_DETAIL_INVALID')
  const locks = [header.base.pins.source, header.oldNext, header.base.pins.source]
  for (const [i, endpoint] of detail.observations.entries()) {
    if (endpoint.commit !== projection.observations[i].commit ||
      (projection.observations[i].outputStatus === 'observed' && (!endpoint.engine || !same(endpoint.buildLock, {current: header.current, next: locks[i]}))) ||
      endpoint.localInputs.some(input => files.get(input.file) !== input.sha256) ||
      detail.configPaths.some(path => !endpoint.localInputs.some(input => input.file === path))) throw Error('BATCH_MATERIAL_DETAIL_INVALID')
  }
}

const linearPath = z.strictObject({
  path: RepoPathSchema, mode: z.enum(['100644', '100755']), fork: GitShaSchema,
  base: GitShaSchema, head: GitShaSchema, merge: GitShaSchema, number: BatchCountSchema.min(1),
  steps: z.array(z.strictObject({commit: GitShaSchema, parent: GitShaSchema, before: GitShaSchema, after: GitShaSchema,
    rangeIds: strings(BatchPageIdSchema), associationRef: BatchBlobRefSchema})).min(1).max(128),
  detailRef: BatchBlobRefSchema, filesRef: BatchBlobRefSchema,
})
export type BatchLinearPath = z.infer<typeof linearPath>
const adjacentRestore = z.strictObject({kind: z.literal('guides-merged-restore-v1'),
  path: RepoPathSchema, mode: z.enum(['100644', '100755']), original: GitShaSchema, changed: GitShaSchema,
  first: GitShaSchema, prefix: GitShaSchema, head: GitShaSchema, base: GitShaSchema, merge: GitShaSchema,
  number: BatchCountSchema.min(1), rangeIds: strings(BatchPageIdSchema),
  detailRef: BatchBlobRefSchema, filesRef: BatchBlobRefSchema, firstAssociationRef: BatchBlobRefSchema, headAssociationRef: BatchBlobRefSchema,
})
export const BatchRestoreProofSchema = z.discriminatedUnion('kind', [adjacentRestore,
  linearPath.extend({kind: z.literal('guides-merged-restore-v2')})])
export type BatchRestoreProof = z.infer<typeof BatchRestoreProofSchema>

export const BatchCopyProofSchema = z.strictObject({kind: z.enum(['guides-pr-internal-copy-v1', 'guides-pr-lock-side-copy-v1']),
  path: RepoPathSchema, mode: z.enum(['100644', '100755']), before: GitShaSchema, after: GitShaSchema,
  commit: GitShaSchema, parent: GitShaSchema, copiedParent: GitShaSchema,
  origin: GitShaSchema, originParent: GitShaSchema, originBefore: GitShaSchema,
  base: GitShaSchema, head: GitShaSchema, merge: GitShaSchema, number: BatchCountSchema.min(1),
  coverage: z.array(z.strictObject({pageId: BatchPageIdSchema, oldNext: GitShaSchema, kind: z.enum(['ordinary-edge', 'at-lock'])}))
    .min(1).refine(v => ordered(v, entry => entry.pageId)),
  detailRef: BatchBlobRefSchema, filesRef: BatchBlobRefSchema, associationRef: BatchBlobRefSchema,
})
export type BatchCopyProof = z.infer<typeof BatchCopyProofSchema>

const atLock = z.strictObject({pageId: BatchPageIdSchema,
  detailRef: BatchBlobRefSchema, filesRef: BatchBlobRefSchema, associationRef: BatchBlobRefSchema,
})

// Both variants qualify one PR-file clue on the first-parent merge edge.
export const BatchAtLockProofSchema = z.union([atLock, linearPath.extend({kind: z.literal('guides-pr-path-v1'),
  pageId: BatchPageIdSchema, associationRef: BatchBlobRefSchema})])
export type BatchAtLockProof = z.infer<typeof BatchAtLockProofSchema>

export const BatchEdgeSchema = z.strictObject({commit: GitShaSchema, parent: GitShaSchema.nullable(), oldPath: RepoPathSchema.nullable(), newPath: RepoPathSchema.nullable(),
  oldOid: GitShaSchema.nullable(), newOid: GitShaSchema.nullable(), oldMode: z.enum(['100644', '100755']).nullable(), newMode: z.enum(['100644', '100755']).nullable(),
  rangeIds: strings(BatchPageIdSchema), associationResult: z.enum(['complete', 'unknown', 'irrelevant', 'restored', 'copied']), introductionOid: GitShaSchema.nullable(),
  seedKey: text.nullable(), evidenceRefs: z.array(BatchBlobRefSchema).refine(v => ordered(v, r => r.sha256)), evidence: strings(text), reasons: strings(text),
  restorationRef: BatchBlobRefSchema.optional(), copyRef: BatchBlobRefSchema.optional(), atLockRef: BatchBlobRefSchema.optional(),
}).refine(edge => (edge.associationResult === 'restored') === (edge.restorationRef !== undefined) &&
  (edge.associationResult === 'copied') === (edge.copyRef !== undefined) &&
  (!edge.atLockRef || edge.associationResult === 'complete'))
export type BatchEdge = z.infer<typeof BatchEdgeSchema>

const identity = z.strictObject({pageId: BatchPageIdSchema, manual: z.enum(['guides', 'guides-byoc']), path: RepoPathSchema})
const adoption = z.strictObject({from: identity, to: identity, evidence: z.strictObject({axis: z.literal('current-to-candidate-next'),
  relation: BatchAnchorSchema, reference: BatchReferenceSchema})})
export const BatchAdoptionCommitmentSchema = z.strictObject({base: BatchBaseSchema, dependencies: z.array(adoption)
  .refine(v => ordered(v, d => new TextDecoder().decode(canonicalBytes(d))))})
const effectiveDestination = z.strictObject({pageId: text, manual: z.enum(['guides', 'guides-byoc']), path: RepoPathSchema,
  role: z.enum(['current', 'oldNext', 'target', 'existing']), ref: BatchBlobRefSchema})
export const BatchEffectiveNamespaceSchema = z.strictObject({base: BatchBaseSchema, destinations: z.array(effectiveDestination)
  .refine(v => ordered(v, d => new TextDecoder().decode(canonicalBytes(d))))})
export const BatchDispositionsSchema = z.strictObject({base: BatchBaseSchema, pages: z.array(z.strictObject({pageId: BatchPageIdSchema,
  disposition: z.enum(['advance', 'noop', 'held']), beforeSha256: DigestSchema, targetSha256: DigestSchema, reasons: strings(text)})).refine(v => ordered(v, p => p.pageId))})
export const BatchObligationSchema = z.strictObject({base: BatchBaseSchema, pageId: BatchPageIdSchema,
  range: z.strictObject({from: GitShaSchema, to: GitShaSchema}), edge: text, seedKey: text.nullable(), status: z.enum(['consumed', 'irrelevant', 'held']),
  consumedPaths: strings(RepoPathSchema), supportRefs: z.array(BatchBlobRefSchema).refine(v => ordered(v, r => r.sha256)), reason: text})
const interval = z.strictObject({from: GitShaSchema, to: GitShaSchema, commits: strings(GitShaSchema), changePaths: strings(RepoPathSchema),
  association: z.enum(['complete', 'unknown']), evidence: strings(text)})
export const BatchIntervalsSchema = z.strictObject({base: BatchBaseSchema, pageId: BatchPageIdSchema, intervals: z.array(interval), historyRef: BatchBlobRefSchema})
