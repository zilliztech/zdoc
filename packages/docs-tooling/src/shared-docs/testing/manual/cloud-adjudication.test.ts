// @vitest-environment node
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'
import {
  ADJUDICATION_FILE_NAMES,
  ADJUDICATION_SNAPSHOT_KIND,
  ADJUDICATION_CONFIRMATION_PREFIX,
  ADJUDICATION_REJECTION_PREFIX,
  CLOUD_PAGE_DECLARABLE_CHANNELS,
  REPLY_BLOCK_BEGIN,
  REPLY_BLOCK_END,
  buildAdjudicationSnapshot,
  computePreservationDelta,
  computeProposalsSha256,
  countAdjudicationOutcomes,
  deferredEntries,
  filterSuppressed,
  insertCloudPageRegistration,
  isSuppressed,
  parseAdjudicationCommandReply,
  parseAdjudicationCommentReply,
  parseAdjudicationReply,
  parseAdjudicationSnapshot,
  removeCloudPageRegistration,
  renderAdjudicationConfirmation,
  renderAdjudicationTemplate,
  serializeAdjudicationSnapshot,
  sha256Hex,
  type AdjudicationAdvisory,
  type AdjudicationDecisionEntry,
  type AdjudicationItem,
  type AdjudicationManualItem,
  type AdjudicationSnapshot,
} from '../../core/cloud-adjudication'
import { CLOUD_PAGE_CHANNELS } from '../../core/cloud-proposals'

const HEAD = 'a'.repeat(40)
const BASE_PIN = 'b'.repeat(40)
const HEAD_PIN = 'c'.repeat(40)

const bodyItem = (overrides: Partial<AdjudicationItem> = {}): AdjudicationItem => ({
  id: 'cp-001',
  page: 'Volume/VolumeManager.md',
  kind: 'update_cloud_page',
  target_file: 'VolumeManager.md',
  channel: 'both',
  new_page: false,
  content_sha256: sha256Hex('# VolumeManager\n\nBody.\n'),
  matched_by: 'semantic:volume @ src/Volume.ts:12',
  summary: 'The config gained a field the page does not document.',
  evidence: [{ source: 'sdk-source', ref: 'src/Volume.ts:VolumeManagerConfig:1-4' }],
  gate: 'build-proven (1 build)',
  ...overrides,
})

const advisory = (overrides: Partial<AdjudicationAdvisory> = {}): AdjudicationAdvisory => ({
  id: 'cf-001',
  page: 'Volume/VolumeManager.md',
  kind: 'flag_cloud_incompatibility',
  summary: 'VolumeManager is deprecated on Cloud.',
  matched_by: 'path-only',
  ...overrides,
})

const manualItem = (overrides: Partial<AdjudicationManualItem> = {}): AdjudicationManualItem => ({
  id: 'manual-adopt-new-page-1234567890ab',
  page: 'Client/NewPage.md',
  kind: 'adopt_new_page',
  summary: 'Pending upstream addition.',
  recommended_action: 'accept',
  action_options: ['accept', 'reject', 'defer'],
  metadata_draft: { description: 'Adds a page.', keywords: ['newPage'], sidebar_position: 3 },
  evidence: [{ source: 'ledger.json', ref: 'Client/NewPage.md (deferred)' }],
  base_pin: BASE_PIN,
  head_pin: HEAD_PIN,
  ...overrides,
})

const snapshotOf = (overrides: {
  items?: AdjudicationItem[]
  advisory?: AdjudicationAdvisory[]
  decisions?: AdjudicationDecisionEntry[]
  staged?: boolean
  proposedContent?: Record<string, string>
  notProposed?: AdjudicationSnapshot['not_proposed']
  prHead?: string
} = {}): AdjudicationSnapshot => {
  const items = overrides.items ?? [bodyItem()]
  const advisoryEntries = overrides.advisory ?? []
  const staged = overrides.staged ?? true
  const bodies: Record<string, string> = overrides.proposedContent ?? {}
  return {
    schema_version: 1,
    kind: ADJUDICATION_SNAPSHOT_KIND,
    group: 'node',
    mode: 'cloud-pages',
    staged,
    pr_head: overrides.prHead ?? HEAD,
    base_pin: BASE_PIN,
    head_pin: HEAD_PIN,
    proposals_sha256: computeProposalsSha256({ items, advisory: advisoryEntries }),
    decisions: overrides.decisions ?? [],
    items,
    advisory: advisoryEntries,
    ...(Object.keys(bodies).length > 0 ? { proposed_content: bodies } : {}),
    not_proposed: overrides.notProposed ?? [],
  }
}

const reply = (decisions: unknown[], overrides: Record<string, unknown> = {}, sha?: string): string => {
  const snapshot = snapshotOf()
  const payload = {
    schema_version: 1,
    group: 'node',
    proposals_sha256: sha ?? snapshot.proposals_sha256,
    decisions,
    ...overrides,
  }
  return `${REPLY_BLOCK_BEGIN}\n${JSON.stringify(payload, null, 2)}\n${REPLY_BLOCK_END}\n`
}

const parse = (text: string, snapshot: AdjudicationSnapshot = snapshotOf()) => parseAdjudicationReply(text, { snapshot })

it('keeps the descriptive and declarable channel sets distinct', () => {
  expect([...CLOUD_PAGE_CHANNELS]).toEqual(['both', 'current', 'next', 'retire-in-next'])
  expect([...CLOUD_PAGE_DECLARABLE_CHANNELS]).toEqual(['current', 'next', 'retire-in-next'])
  expect(CLOUD_PAGE_CHANNELS.filter(channel => channel !== 'both')).toEqual([...CLOUD_PAGE_DECLARABLE_CHANNELS])
})

it('hashes only the item identity tuples, so presentation and envelope changes keep replies valid', () => {
  const base = { items: [bodyItem()], advisory: [advisory()] }
  const reshuffled = {
    items: [{ ...bodyItem(), summary: 'Reworded summary.', gate: 'build-proven (3 builds)', matched_by: 'path-only', evidence: [] }],
    advisory: [advisory()],
  }
  expect(computeProposalsSha256(reshuffled)).toBe(computeProposalsSha256(base))
  // Order is canonical, not input order.
  const second = bodyItem({ id: 'cp-002', target_file: 'Other.md' })
  expect(computeProposalsSha256({ items: [second, bodyItem()], advisory: [] }))
    .toBe(computeProposalsSha256({ items: [bodyItem(), second], advisory: [] }))
  // A tuple change invalidates it.
  expect(computeProposalsSha256({ items: [bodyItem({ channel: 'next' })], advisory: [] }))
    .not.toBe(computeProposalsSha256({ items: [bodyItem()], advisory: [] }))
  expect(computeProposalsSha256({ items: [bodyItem({ content_sha256: sha256Hex('other') })], advisory: [] }))
    .not.toBe(computeProposalsSha256({ items: [bodyItem()], advisory: [] }))
})

it('carries a new page body in both modes and every body in report mode only', () => {
  const newPage = bodyItem({ id: 'cp-new', new_page: true, target_file: 'VolumeSnapshot.md', content_sha256: sha256Hex('# Snapshot\n') })
  const stagedNew = buildAdjudicationSnapshot({
    group: 'node', mode: 'cloud-pages', staged: true, prHead: HEAD,
    items: [
      { ...bodyItem(), content_sha256: undefined },
      { ...newPage, content_sha256: undefined },
    ],
    advisory: [],
    bodies: new Map([
      ['cp-001', '# VolumeManager\n\nBody.\n'],
      ['cp-new', '# Snapshot\n'],
    ]),
  })
  expect('snapshot' in stagedNew).toBe(true)
  if (!('snapshot' in stagedNew)) return
  expect(Object.keys(stagedNew.snapshot.proposed_content ?? {})).toEqual(['cp-new'])
  expect(stagedNew.snapshot.items.map(item => item.content_sha256)).toEqual([sha256Hex('# VolumeManager\n\nBody.\n'), sha256Hex('# Snapshot\n')])

  const report = buildAdjudicationSnapshot({
    group: 'node', mode: 'shared-page', staged: false, prHead: HEAD,
    items: [{ ...bodyItem({ kind: 'update_transform_fragment', target_file: 'fragment.md' }) }],
    advisory: [advisory()],
    bodies: { 'cp-001': '# VolumeManager\n\nBody.\n' },
  })
  expect('snapshot' in report).toBe(true)
  if (!('snapshot' in report)) return
  expect(Object.keys(report.snapshot.proposed_content ?? {})).toEqual(['cp-001'])
  expect(report.snapshot.decisions).toEqual([])
})

it('refuses to build a snapshot whose items are advisory kinds or lack bodies', () => {
  const advisoryItem = buildAdjudicationSnapshot({
    group: 'node', mode: 'cloud-pages', staged: true, prHead: HEAD,
    items: [{ ...bodyItem(), kind: 'flag_cloud_incompatibility', target_file: undefined }],
    advisory: [], bodies: {},
  })
  expect('errors' in advisoryItem && advisoryItem.errors.join(' ')).toMatch(/carries no body/)
  const missingBody = buildAdjudicationSnapshot({
    group: 'node', mode: 'cloud-pages', staged: true, prHead: HEAD,
    items: [{ ...bodyItem() }], advisory: [], bodies: {},
  })
  expect('errors' in missingBody && missingBody.errors.join(' ')).toMatch(/no body text/)
})

it('round-trips a snapshot and rejects a modified item list', () => {
  const snapshot = snapshotOf()
  const parsed = parseAdjudicationSnapshot(JSON.parse(serializeAdjudicationSnapshot(snapshot)), { group: 'node', mode: 'cloud-pages' })
  expect('snapshot' in parsed).toBe(true)
  const tampered = { ...JSON.parse(serializeAdjudicationSnapshot(snapshot)), items: [{ ...snapshot.items[0], page: 'Other.md' }] }
  const rejected = parseAdjudicationSnapshot(tampered, { group: 'node', mode: 'cloud-pages' })
  expect('errors' in rejected && rejected.errors.join(' ')).toMatch(/proposals_sha256 does not match/)
  const wrongMode = parseAdjudicationSnapshot(JSON.parse(serializeAdjudicationSnapshot(snapshot)), { group: 'node', mode: 'shared-page' })
  expect('errors' in wrongMode && wrongMode.errors.join(' ')).toMatch(/mode/)
  const unknownField = parseAdjudicationSnapshot({ ...JSON.parse(serializeAdjudicationSnapshot(snapshot)), extra: 1 }, { group: 'node', mode: 'cloud-pages' })
  expect('errors' in unknownField && unknownField.errors.join(' ')).toMatch(/unknown field extra/)
})

it('enforces the body-availability rules while parsing a snapshot', () => {
  const stagingWithBody = snapshotOf({ proposedContent: { 'cp-001': '# VolumeManager\n\nBody.\n' } })
  const rejected = parseAdjudicationSnapshot(JSON.parse(serializeAdjudicationSnapshot(stagingWithBody)), { group: 'node', mode: 'cloud-pages' })
  expect('errors' in rejected && rejected.errors.join(' ')).toMatch(/staging mode must not carry proposed_content/)
  const reportMissingBody = { ...snapshotOf({ staged: false }), staged: false }
  const missing = parseAdjudicationSnapshot(JSON.parse(serializeAdjudicationSnapshot(reportMissingBody)), { group: 'node', mode: 'cloud-pages' })
  expect('errors' in missing && missing.errors.join(' ')).toMatch(/report mode requires proposed_content/)
})

it('parses the strict reply block', () => {
  const accepted = parse(reply([{ id: 'cp-001', action: 'accept' }]))
  expect('decisions' in accepted).toBe(true)
  if (!('decisions' in accepted)) return
  expect(accepted.decisions).toHaveLength(1)
  expect(accepted.decisions[0]).toMatchObject({ id: 'cp-001', action: 'accept', body: true })

  const rejectedWithoutReason = parse(reply([{ id: 'cp-001', action: 'reject' }]))
  expect('errors' in rejectedWithoutReason && rejectedWithoutReason.errors.join(' ')).toMatch(/reason is required/)
  const unknownId = parse(reply([{ id: 'cp-999', action: 'accept' }]))
  expect('errors' in unknownId && unknownId.errors.join(' ')).toMatch(/not an id in this pull request's proposals/)
  const unknownField = parse(reply([{ id: 'cp-001', action: 'accept', approve: true }]))
  expect('errors' in unknownField && unknownField.errors.join(' ')).toMatch(/unknown field approve/)
  const duplicate = parse(reply([{ id: 'cp-001', action: 'accept' }, { id: 'cp-001', action: 'defer' }]))
  expect('errors' in duplicate && duplicate.errors.join(' ')).toMatch(/decided more than once/)
  const closedAction = parse(reply([{ id: 'cp-001', action: 'approve' }]))
  expect('errors' in closedAction && closedAction.errors.join(' ')).toMatch(/action must be one of/)
  const staleSha = parse(reply([{ id: 'cp-001', action: 'accept' }], {}, 'f'.repeat(64)))
  expect('errors' in staleSha && staleSha.errors.join(' ')).toMatch(/does not match this pull request's proposals/)
  const wrongGroup = parse(reply([{ id: 'cp-001', action: 'accept' }], { group: 'rust' }))
  expect('errors' in wrongGroup && wrongGroup.errors.join(' ')).toMatch(/does not match this pull request's group/)
  const noBlock = parse('please accept everything')
  expect('errors' in noBlock && noBlock.errors.join(' ')).toMatch(/carries no adjudication block/)
  const twoBlocks = parse(`${reply([{ id: 'cp-001', action: 'accept' }])}\n${reply([{ id: 'cp-001', action: 'accept' }])}`)
  expect('errors' in twoBlocks && twoBlocks.errors.join(' ')).toMatch(/exactly one adjudication block/)
  const emptyDecisions = parse(reply([]))
  expect('errors' in emptyDecisions && emptyDecisions.errors.join(' ')).toMatch(/must not be empty/)

  // Every problem is reported at once.
  const everything = parse(reply([
    { id: 'cp-001', action: 'reject' },
    { id: 'nope', action: 'accept' },
    { id: 'cp-002', action: 'accept', unknown: 1 },
  ]))
  expect('errors' in everything && everything.errors.length).toBeGreaterThanOrEqual(3)
})

it('requires an explicit declarable content file and channel for a new page accept', () => {
  const newPage = bodyItem({ id: 'cp-new', new_page: true, target_file: 'VolumeSnapshot.md', content_sha256: sha256Hex('# Snapshot\n') })
  const snapshot = snapshotOf({ items: [newPage], proposedContent: { 'cp-new': '# Snapshot\n' } })
  const missingFile = parseAdjudicationReply(reply([{ id: 'cp-new', action: 'accept' }], {}, snapshot.proposals_sha256), { snapshot })
  expect('errors' in missingFile && missingFile.errors.join(' ')).toMatch(/content_file is required/)

  const both = parseAdjudicationReply(reply([{ id: 'cp-new', action: 'accept', content_file: 'volume-snapshot.md', channel: 'both' }], {}, snapshot.proposals_sha256), { snapshot })
  expect('errors' in both && both.errors.join(' ')).toMatch(/both.*is the description of an absent declaration/)

  const unsafe = parseAdjudicationReply(reply([{ id: 'cp-new', action: 'accept', content_file: 'nested/volume.md' }], {}, snapshot.proposals_sha256), { snapshot })
  expect('errors' in unsafe && unsafe.errors.join(' ')).toMatch(/bare .md filename/)

  const accepted = parseAdjudicationReply(reply([{ id: 'cp-new', action: 'accept', content_file: 'content/volume-snapshot.md', channel: 'current' }], {}, snapshot.proposals_sha256), { snapshot })
  expect('decisions' in accepted).toBe(true)
  if (!('decisions' in accepted)) return
  expect(accepted.decisions[0]).toMatchObject({ content_file: 'volume-snapshot.md', channel: 'current' })

  const defaulted = parseAdjudicationReply(reply([{ id: 'cp-new', action: 'accept', content_file: 'volume-snapshot.md' }], {}, snapshot.proposals_sha256), { snapshot })
  expect('decisions' in defaulted && defaulted.decisions[0].channel).toBeUndefined()

  const channelOnExisting = parse(reply([{ id: 'cp-001', action: 'accept', channel: 'next' }]))
  expect('errors' in channelOnExisting && channelOnExisting.errors.join(' ')).toMatch(/channel is only allowed when accepting a new page/)
})

it('suppresses body items per target file and advisory entries per page kind', () => {
  const reject = (overrides: Partial<AdjudicationDecisionEntry>): AdjudicationDecisionEntry => ({
    comment_id: '1', decided_at: '2026-12-05T00:00:00.000Z', proposals_sha256: 'f'.repeat(64), pr_head: HEAD,
    id: 'cp-001', page: 'Volume/VolumeManager.md', kind: 'update_cloud_page', action: 'reject', reason: 'internal utility',
    target_file: 'VolumeManager.md', ...overrides,
  })
  const snapshot = snapshotOf({ decisions: [reject({})] })
  expect(isSuppressed(snapshot, { page: 'Volume/VolumeManager.md', kind: 'update_cloud_page', target_file: 'VolumeManager.md' })).toBe(true)
  // Another fragment of the same page is still proposed.
  expect(isSuppressed(snapshot, { page: 'Volume/VolumeManager.md', kind: 'update_cloud_page', target_file: 'Other.md' })).toBe(false)

  const advisoryReject = reject({ id: 'cf-001', kind: 'flag_cloud_incompatibility', target_file: undefined })
  const withAdvisory = snapshotOf({ decisions: [advisoryReject] })
  expect(isSuppressed(withAdvisory, { page: 'Volume/VolumeManager.md', kind: 'flag_cloud_incompatibility' })).toBe(true)
  // The body item of the same page is unaffected by an advisory rejection.
  expect(isSuppressed(withAdvisory, { page: 'Volume/VolumeManager.md', kind: 'update_cloud_page', target_file: 'VolumeManager.md' })).toBe(false)

  // A later accept supersedes an earlier reject for the same key.
  const superseded = snapshotOf({ decisions: [reject({}), reject({ comment_id: '2', action: 'accept', reason: undefined })] })
  expect(isSuppressed(superseded, { page: 'Volume/VolumeManager.md', kind: 'update_cloud_page', target_file: 'VolumeManager.md' })).toBe(false)

  const filtered = filterSuppressed(snapshotOf({ decisions: [reject({})] }), { items: [bodyItem()], advisory: [advisory()] })
  expect(filtered.items).toEqual([])
  expect(filtered.advisory).toHaveLength(1)
  expect(filtered.suppressed_items).toBe(1)
  expect(filtered.suppressed_advisory).toBe(0)
})

it('reports pending deferrals with the source range and clears them on a later decision', () => {
  const defer = (overrides: Partial<AdjudicationDecisionEntry> = {}): AdjudicationDecisionEntry => ({
    comment_id: '7', decided_at: '2026-12-05T00:00:00.000Z', proposals_sha256: 'f'.repeat(64), pr_head: HEAD,
    id: 'cp-001', page: 'Volume/VolumeManager.md', kind: 'update_cloud_page', action: 'defer',
    target_file: 'VolumeManager.md', base_pin: BASE_PIN, head_pin: HEAD_PIN, ...overrides,
  })
  expect(deferredEntries(snapshotOf({ decisions: [defer()] }))).toEqual([{
    page: 'Volume/VolumeManager.md', kind: 'update_cloud_page', target_file: 'VolumeManager.md',
    base_pin: BASE_PIN, head_pin: HEAD_PIN, comment_id: '7', decided_at: '2026-12-05T00:00:00.000Z',
  }])
  expect(deferredEntries(snapshotOf({ decisions: [defer(), defer({ comment_id: '8', action: 'reject', reason: 'no' })] }))).toEqual([])
})

it('keeps unrelated manual.yaml bytes while inserting and removing a registration', () => {
  const manual = [
    'schema_version: 1',
    'source:',
    '  dir: API_Reference/milvus-sdk-node/v3.0.x',
    'publish:',
    '  manual: node',
    'cloud_pages:',
    '  Client/getTelemetry.md:',
    '    file: getTelemetry.md',
    '  Volume/VolumeManager.md:',
    '    file: VolumeManager.md',
    'transforms:',
    '  Client/MilvusClient.md:',
    '    - operation: add',
    '      target:',
    '        block: node-milvus-client-ssl',
    '      content:',
    '        file: milvus-client-ssl.md',
    '',
  ].join('\n')
  const inserted = insertCloudPageRegistration(manual, {
    logical: 'Volume/VolumeSnapshot.md', file: 'volume-snapshot.md', channel: 'next',
  })
  expect('text' in inserted).toBe(true)
  if (!('text' in inserted)) return
  expect(inserted.text).toBe(manual.replace(
    '  Volume/VolumeManager.md:\n    file: VolumeManager.md\ntransforms:',
    '  Volume/VolumeManager.md:\n    file: VolumeManager.md\n  Volume/VolumeSnapshot.md:\n    file: volume-snapshot.md\n    channel: next\ntransforms:',
  ))
  // Bytes before and after the insertion are untouched.
  const before = manual.slice(0, manual.indexOf('transforms:'))
  expect(inserted.text.startsWith(before)).toBe(true)
  expect(inserted.text.endsWith('transforms:\n' + manual.slice(manual.indexOf('transforms:') + 'transforms:\n'.length))).toBe(true)

  const removed = removeCloudPageRegistration(inserted.text, 'Volume/VolumeSnapshot.md')
  expect('text' in removed && removed.removed && removed.text).toBe(manual)

  const duplicate = insertCloudPageRegistration(manual, {
    logical: 'Volume/VolumeManager.md', file: 'VolumeManager.md', channel: 'next',
  })
  expect('error' in duplicate && duplicate.error).toMatch(/already registers/)

  // A registration also appends to a section that ends the file.
  const tail = '# keep this comment\nschema_version: 1\ncloud_pages:\n  A.md:\n    file: A.md\n\ntransforms:\n  P.md: []\n'
  const appended = insertCloudPageRegistration(tail, { logical: 'B.md', file: 'B.md', channel: 'current' })
  expect('text' in appended && appended.text).toBe('# keep this comment\nschema_version: 1\ncloud_pages:\n  A.md:\n    file: A.md\n  B.md:\n    file: B.md\n    channel: current\n\ntransforms:\n  P.md: []\n')
  expect('text' in appended).toBe(true)
  if (!('text' in appended)) return
  const appendedRemoved = removeCloudPageRegistration(appended.text, 'B.md')
  expect('text' in appendedRemoved && appendedRemoved.text).toBe(tail)

  // A group that has never published a Cloud page gets the section appended: the first page of
  // a manual (rust's global-cluster page) has no `cloud_pages:` block yet. Removing the entry
  // takes the now-empty section with it, so the manual round-trips byte-exactly.
  const noSection = insertCloudPageRegistration('schema_version: 1\n', { logical: 'B.md', file: 'B.md', channel: 'next' })
  expect('text' in noSection).toBe(true)
  if (!('text' in noSection)) return
  expect(noSection.text).toBe('schema_version: 1\ncloud_pages:\n  B.md:\n    file: B.md\n    channel: next\n')
  const noSectionRemoved = removeCloudPageRegistration(noSection.text, 'B.md')
  expect('text' in noSectionRemoved && noSectionRemoved.removed && noSectionRemoved.text).toBe('schema_version: 1\n')
  const noSectionAbsent = removeCloudPageRegistration('schema_version: 1\n', 'B.md')
  expect('text' in noSectionAbsent && noSectionAbsent.removed === false && noSectionAbsent.text).toBe('schema_version: 1\n')
  const inline = insertCloudPageRegistration('schema_version: 1\ncloud_pages: {A.md: {file: A.md}}\n',
    { logical: 'B.md', file: 'B.md', channel: 'next' })
  expect('error' in inline && inline.error).toMatch(/inline/)
  const badChannel = insertCloudPageRegistration(manual, { logical: 'B.md', file: 'B.md', channel: 'both' as never })
  expect('error' in badChannel && badChannel.error).toMatch(/channel must be one of/)
})

it('reports heading and byte preservation, flagging shrinkage', () => {
  const grew = computePreservationDelta('# Title\n\n## New\n\nText.\n', '# Title\n\n## New\n\n### Deeper\n\nLonger text.\n', { page: 'A.md', file: 'a.md' })
  expect(grew).toMatchObject({ headings_added: ['3 Deeper'], headings_removed: [], heading_shrinkage: false })
  expect(grew.bytes_delta).toBeGreaterThan(0)
  const shrunk = computePreservationDelta('# Title\n\n## Kept\n\n## Lost\n\nText.\n', '# Title\n\n## Kept\n\nText.\n', { page: 'A.md' })
  expect(shrunk.headings_removed).toEqual(['2 Lost'])
  expect(shrunk.heading_shrinkage).toBe(true)
  expect(shrunk.bytes_delta).toBeLessThan(0)
})

it('pre-fills accept in staging mode and defer in report mode, never reject', () => {
  const staging = renderAdjudicationTemplate(snapshotOf())
  expect(staging).toContain('already in this pull request\'s diff')
  expect(staging).toContain('"action": "accept"')
  expect(staging).not.toContain('"action": "reject"')
  expect(staging).toContain('Editing this pull request body does nothing')
  expect(staging).toContain('Matched by: `semantic:volume @ src/Volume.ts:12`')
  const withPreservation = renderAdjudicationTemplate({
    ...snapshotOf(),
    items: [{ ...bodyItem(), preservation: computePreservationDelta('# A\n', '# A\n\n## B\n', { page: 'Volume/VolumeManager.md', file: 'VolumeManager.md' }) }],
  })
  expect(withPreservation).toContain('Preservation: headings +1/-0, bytes +')

  const newPage = bodyItem({ id: 'cp-new', new_page: true, target_file: 'VolumeSnapshot.md', content_sha256: sha256Hex('# Snapshot\n') })
  const stagingNew = renderAdjudicationTemplate(snapshotOf({ items: [newPage], proposedContent: { 'cp-new': '# Snapshot\n' } }))
  expect(stagingNew).toContain('"content_file": "VolumeSnapshot.md"')
  expect(stagingNew).toContain('"channel": "next"')
  expect(stagingNew).toContain('registers NEXT-only')
  expect(stagingNew).toContain('becomes the published slug')

  const report = renderAdjudicationTemplate(snapshotOf({ staged: false }))
  expect(report).toContain('report only')
  expect(report).toContain('"action": "defer"')

  const withAdvisory = renderAdjudicationTemplate(snapshotOf({ advisory: [advisory()] }))
  expect(withAdvisory).toContain('## Advisory findings — no bytes to remove')
  expect(withAdvisory).toContain('no bytes to remove')

  const withNotProposed = renderAdjudicationTemplate(snapshotOf({ notProposed: [{ page: 'Client/session.md', status: 'unit_too_large', reason: 'materials exceed the budget' }] }))
  expect(withNotProposed).toContain('## Pages not proposed')
  expect(withNotProposed).toContain('not** part of the "unreviewed" arithmetic')
})

it('leads an empty candidate with the notice instead of the command guide', () => {
  const empty = renderAdjudicationTemplate(snapshotOf({ items: [] }))
  expect(empty).toContain('## How to adjudicate')
  expect(empty).toContain('**Status:** 0 changes')
  expect(empty).toContain('No adjudicable cloud-content proposals in this candidate')
  // Nothing below responds to commands, so the how-to must not teach any.
  expect(empty).not.toContain('To land items')
  expect(empty).not.toContain('accept all')
  expect(empty).not.toContain('reject <id>')
  expect(empty).not.toContain('Decision block')
  expect(empty).not.toContain('Editing this pull request body does nothing')
})

it('renders an item metadata draft only when one is present, and keeps it out of the identity hash', () => {
  // PR-12: an L2 new-page metadata suggestion is display on the template (the accept applies it
  // through the shared applier) but never part of the proposal identity: adding or rewording a
  // suggestion must not invalidate pending replies for the same body.
  const withoutDraft = computeProposalsSha256({ items: [bodyItem()], advisory: [] })
  expect(computeProposalsSha256({
    items: [{ ...bodyItem(), metadata_draft: { description: 'Snapshot API.', keywords: ['snapshot'] } }],
    advisory: [],
  })).toBe(withoutDraft)

  const withDraft = renderAdjudicationTemplate(snapshotOf({
    items: [{ ...bodyItem(), metadata_draft: { description: 'Snapshot API.', keywords: ['snapshot'] } }],
  }))
  expect(withDraft).toContain('Metadata draft: description=Snapshot API.; keywords=snapshot')
  expect(withDraft).toContain('writes these page fields into')
  expect(renderAdjudicationTemplate(snapshotOf())).not.toContain('Metadata draft:')
})

it('renders a confirmation that is recognisably executor output', () => {
  const outcomes = [
    { id: 'cp-001', page: 'Volume/VolumeManager.md', kind: 'update_cloud_page', action: 'accept' as const, target_file: 'VolumeManager.md', outcome: 'unchanged' as const, matched_by: 'semantic:volume @ src/Volume.ts:12' },
    { id: 'cp-new', page: 'Volume/VolumeSnapshot.md', kind: 'update_cloud_page', action: 'accept' as const, target_file: 'VolumeSnapshot.md', content_file: 'volume-snapshot.md', channel: 'next', outcome: 'accepted' as const },
    { id: 'cp-002', page: 'Volume/VolumeManager.md', kind: 'update_cloud_page', action: 'reject' as const, target_file: 'Other.md', outcome: 'removed' as const },
    { id: 'cf-001', page: 'Volume/VolumeManager.md', kind: 'flag_cloud_incompatibility', action: 'reject' as const, outcome: 'suppressed' as const },
  ]
  expect(countAdjudicationOutcomes(outcomes)).toEqual({ reviewed: 4, removed: 1, deferred: 0, unchanged: 2, failed: 0, pending: 0, accepted: 1 })
  const text = renderAdjudicationConfirmation({
    applied: true, commentId: '42', snapshotPath: 'shared-docs/node/cloud-pages-adjudication.json',
    proposalsSha256: 'f'.repeat(64), prHead: HEAD, newHead: 'd'.repeat(40), outcomes,
    counts: countAdjudicationOutcomes(outcomes),
  })
  expect(text.startsWith(ADJUDICATION_CONFIRMATION_PREFIX)).toBe(true)
  expect(text).toContain('reviewed 4 / removed 1 / deferred 0 / unchanged 2 / landed 1')
  expect(text).toContain('Effective channel')
  expect(text).not.toContain(REPLY_BLOCK_BEGIN)
  const refused = renderAdjudicationConfirmation({
    applied: false, commentId: '42', snapshotPath: 'shared-docs/node/cloud-pages-adjudication.json',
    proposalsSha256: 'f'.repeat(64), prHead: HEAD, problems: ['unknown id "cp-999"'],
  })
  expect(refused.startsWith(ADJUDICATION_REJECTION_PREFIX)).toBe(true)
  expect(refused).toContain('unknown id')
})

it('schema v2 carries manual_items with a stable identity hash and strict v1 compatibility', () => {
  const built = buildAdjudicationSnapshot({
    group: 'node', mode: 'shared-page', staged: true, prHead: HEAD,
    items: [], advisory: [], manualItems: [manualItem()], bodies: {},
  })
  expect('snapshot' in built).toBe(true)
  if (!('snapshot' in built)) return
  const snapshot = built.snapshot
  expect(snapshot.schema_version).toBe(2)
  expect(snapshot.manual_items).toHaveLength(1)
  expect(snapshot.manual_items?.[0]).toMatchObject(manualItem())
  expect(snapshot.manual_items?.[0].input_sha256).toMatch(/^[a-f0-9]{64}$/)
  const parsed = parseAdjudicationSnapshot(JSON.parse(serializeAdjudicationSnapshot(snapshot)), { group: 'node', mode: 'shared-page' })
  expect('snapshot' in parsed).toBe(true)

  // Display wording, evidence and advisory placement do not change the identity tuple.
  const presentation = {
    items: [], advisory: [],
    manual_items: [manualItem({
      summary: 'Reworded.',
      evidence: [],
      recommended_action: 'defer',
      placement: { group: 'rust', mode: 'exclude' as const, reasons: ['looks internal'] },
    })],
  }
  expect(computeProposalsSha256(presentation)).toBe(computeProposalsSha256({ items: [], advisory: [], manual_items: [manualItem()] }))
  // The metadata draft the accept applies does change it.
  expect(computeProposalsSha256({
    items: [], advisory: [],
    manual_items: [manualItem({ metadata_draft: { description: 'Different.' } })],
  })).not.toBe(computeProposalsSha256({ items: [], advisory: [], manual_items: [manualItem()] }))
  // Without manual items the v1 hash shape is preserved byte-for-byte.
  expect(computeProposalsSha256({ items: [bodyItem()], advisory: [] }))
    .toBe(computeProposalsSha256({ items: [bodyItem()], advisory: [], manual_items: [] }))

  // v1 snapshots stay strictly readable but reject every v2 field.
  const v1 = snapshotOf()
  expect(v1.schema_version).toBe(1)
  expect('snapshot' in parseAdjudicationSnapshot(JSON.parse(serializeAdjudicationSnapshot(v1)), { group: 'node', mode: 'cloud-pages' })).toBe(true)
  const v1WithManual = { ...v1, manual_items: [manualItem()] }
  expect('errors' in parseAdjudicationSnapshot(v1WithManual, { group: 'node', mode: 'cloud-pages' })).toBe(true)
  const v1WithMetadata = { ...v1, items: [{ ...bodyItem(), metadata_draft: { description: 'x' } }] }
  expect('errors' in parseAdjudicationSnapshot(v1WithMetadata, { group: 'node', mode: 'cloud-pages' })).toBe(true)
})

it('rejects malformed manual items, metadata drafts, placements and duplicates', () => {
  const base = buildAdjudicationSnapshot({
    group: 'node', mode: 'shared-page', staged: true, prHead: HEAD,
    items: [], advisory: [], manualItems: [manualItem()], bodies: {},
  })
  expect('snapshot' in base).toBe(true)
  if (!('snapshot' in base)) return
  const serialize = value => JSON.parse(serializeAdjudicationSnapshot(value))
  const mutate = mutateSnapshot => {
    const snapshot = serialize(base.snapshot)
    const manual = snapshot.manual_items[0]
    const replacement = mutateSnapshot({ ...snapshot, manual_items: [{ ...manual }] })
    return parseAdjudicationSnapshot(replacement, { group: 'node', mode: 'shared-page' })
  }
  expect('errors' in mutate(s => ({ ...s, manual_items: [{ ...s.manual_items[0], kind: 'unknown_kind' }] }))).toBe(true)
  expect('errors' in mutate(s => ({ ...s, manual_items: [{ ...s.manual_items[0], metadata_draft: { unknown_field: 'x' } }] }))).toBe(true)
  expect('errors' in mutate(s => ({ ...s, manual_items: [{ ...s.manual_items[0], metadata_draft: { sidebar_position: 'first' } }] }))).toBe(true)
  expect('errors' in mutate(s => ({ ...s, manual_items: [{ ...s.manual_items[0], placement: { group: 'rust', mode: 'bogus' } }] }))).toBe(true)
  expect('errors' in mutate(s => ({ ...s, manual_items: [{ ...s.manual_items[0], placement: { group: '../escape', mode: 'cloud_page' } }] }))).toBe(true)
  expect('errors' in mutate(s => ({ ...s, manual_items: [{ ...s.manual_items[0], manual_sha256: 'nope' }] }))).toBe(true)
  expect('errors' in mutate(s => ({ ...s, manual_items: [{ ...s.manual_items[0], action_options: ['accept', 'accept'] }] }))).toBe(true)
  expect('errors' in mutate(s => ({ ...s, manual_items: [{ ...s.manual_items[0] }, { ...s.manual_items[0] }] }))).toBe(true)
  expect('errors' in mutate(s => ({ ...s, items: [{ ...bodyItem({ kind: 'update_cloud_page' }), id: s.manual_items[0].id }] }))).toBe(true)

  // Malformed L2 metadata/placement suggestions fail closed as well.
  const badItem = buildAdjudicationSnapshot({
    group: 'node', mode: 'cloud-pages', staged: true, prHead: HEAD,
    items: [{ ...bodyItem(), metadata_draft: { description: '"quoted"' } }],
    advisory: [], bodies: { 'cp-001': '# VolumeManager\n\nBody.\n' },
  })
  expect('errors' in badItem).toBe(true)
})

it('parses manual item decisions without new-page fields and pre-fills actionable defaults', () => {
  const built = buildAdjudicationSnapshot({
    group: 'node', mode: 'shared-page', staged: true, prHead: HEAD,
    items: [], advisory: [],
    manualItems: [
      manualItem(),
      manualItem({ id: 'manual-no-meta', page: 'Client/NoMeta.md', metadata_draft: undefined }),
      manualItem({ id: 'manual-cross', page: 'Client/Cross.md', placement: { group: 'rust', mode: 'exclude' } }),
    ],
    bodies: {},
  })
  expect('snapshot' in built).toBe(true)
  if (!('snapshot' in built)) return
  const snapshot = built.snapshot
  const accepted = parseAdjudicationReply(reply([{ id: manualItem().id, action: 'accept' }], { schema_version: 2 }, snapshot.proposals_sha256), {
    snapshot: { ...snapshot, schema_version: 2 },
  })
  expect('decisions' in accepted).toBe(true)
  if ('decisions' in accepted) {
    expect(accepted.decisions[0]).toMatchObject({ id: manualItem().id, action: 'accept', manual: true, body: false })
    expect(accepted.decisions[0].content_file).toBeUndefined()
  }
  const badField = parseAdjudicationReply(reply([{ id: manualItem().id, action: 'accept', content_file: 'x.md' }], { schema_version: 2 }, snapshot.proposals_sha256), {
    snapshot: { ...snapshot, schema_version: 2 },
  })
  expect('errors' in badField && badField.errors.join(' ')).toMatch(/content_file is only allowed when accepting a new page item/)
  const badChannel = parseAdjudicationReply(reply([{ id: manualItem().id, action: 'accept', channel: 'next' }], { schema_version: 2 }, snapshot.proposals_sha256), {
    snapshot: { ...snapshot, schema_version: 2 },
  })
  expect('errors' in badChannel).toBe(true)
  const oldSchema = parseAdjudicationReply(reply([{ id: manualItem().id, action: 'accept' }], { schema_version: 1 }, snapshot.proposals_sha256), {
    snapshot: { ...snapshot, schema_version: 2 },
  })
  expect('errors' in oldSchema && oldSchema.errors.join(' ')).toMatch(/schema version 2/)

  const template = renderAdjudicationTemplate(snapshot)
  expect(template).toContain('## Pending upstream additions — manual.yaml')
  expect(template).toMatch(new RegExp(`"id": "${manualItem().id}",\\n\\s+"action": "accept"`))
  expect(template).toMatch(/"id": "manual-no-meta",\n\s+"action": "defer"/)
  expect(template).toMatch(/"id": "manual-cross",\n\s+"action": "defer"/)
  expect(template).toContain('cross-group — advisory only, not executed')
  expect(template).toContain('Metadata draft: none')
  expect(template).toContain('Source range:')
})

const commandSnapshotOf = (overrides: {
  items?: AdjudicationItem[]
  advisory?: AdjudicationAdvisory[]
  manualItems?: AdjudicationManualItem[]
  staged?: boolean
} = {}) => {
  const items = overrides.items ?? [bodyItem(), bodyItem({ id: 'cp-002', target_file: 'Other.md' })]
  const bodies = new Map(items.map(item => [item.id, item.id === 'cp-new' ? '# Snapshot\n' : `#${item.id} body\n`]))
  const built = buildAdjudicationSnapshot({
    group: 'node',
    mode: 'cloud-pages',
    staged: overrides.staged ?? true,
    prHead: HEAD,
    items,
    advisory: overrides.advisory ?? [advisory()],
    manualItems: overrides.manualItems,
    bodies,
  })
  expect('snapshot' in built).toBe(true)
  if (!('snapshot' in built)) throw new Error('fixture failed')
  return built.snapshot
}

const parseCommand = (text: string, snapshot: AdjudicationSnapshot = commandSnapshotOf()) =>
  parseAdjudicationCommentReply(text, { snapshot })

it('parses short commands into the same decisions the JSON block produces', () => {
  const snapshot = commandSnapshotOf()
  const command = parseCommand('/adjudicate accept all')
  const json = parseAdjudicationReply(
    `${REPLY_BLOCK_BEGIN}\n${JSON.stringify({
      schema_version: snapshot.schema_version,
      group: snapshot.group,
      proposals_sha256: snapshot.proposals_sha256,
      decisions: snapshot.items.map(item => ({ id: item.id, action: 'accept' }))
        .concat(snapshot.advisory.map(entry => ({ id: entry.id, action: 'accept' }))),
    }, null, 2)}\n${REPLY_BLOCK_END}\n`,
    { snapshot },
  )
  expect('decisions' in command).toBe(true)
  expect('decisions' in json).toBe(true)
  if (!('decisions' in command) || !('decisions' in json)) return
  const shape = (decisions: Array<{ id: string; action: string }>) =>
    decisions.map(decision => ({ id: decision.id, action: decision.action }))
  expect(shape(command.decisions)).toEqual(shape(json.decisions))
  expect(command.decisions.map(decision => decision.id)).toEqual(['cp-001', 'cp-002', 'cf-001'])

  // Comma- and whitespace-separated id lists, per-action decisions, prose around the command.
  const mixed = parseCommand([
    'LGTM, one nit below.',
    '/adjudicate accept cp-001,cp-002',
    '/adjudicate defer cf-001',
  ].join('\n'))
  expect('decisions' in mixed && mixed.decisions.map(decision => `${decision.id}:${decision.action}`)).toEqual(['cp-001:accept', 'cp-002:accept', 'cf-001:defer'])

  // reject requires a reason; quoted values keep spaces.
  const rejected = parseCommand('/adjudicate reject cp-001 reason="not this release, see #123"')
  expect('decisions' in rejected && rejected.decisions[0]).toMatchObject({ id: 'cp-001', action: 'reject', reason: 'not this release, see #123' })
  const missingReason = parseCommand('/adjudicate reject cp-001')
  expect('errors' in missingReason && missingReason.errors.join(' ')).toMatch(/reason is required/)
})

it('short-command failure modes refuse the whole comment', () => {
  const snapshot = commandSnapshotOf()
  const refuses = (text: string, pattern: RegExp) => {
    const result = parseCommand(text, snapshot)
    expect('errors' in result, text).toBe(true)
    if (!('errors' in result)) return
    expect(result.errors.join(' ')).toMatch(pattern)
  }
  refuses('/adjudicate accept cp-unknown', /not an id in this pull request's proposals/)
  refuses('/adjudicate accept cp-001 cp-001', /decided more than once/)
  refuses('/adjudicate accept cp-001\n/adjudicate defer cp-001', /decided more than once/)
  refuses('/adjudicate accept all cp-001', /"all" must be the only target/)
  refuses('/adjudicate revise cp-001', /action must be one of/)
  refuses('/adjudicate accept cp-001 bogus=1', /option "bogus" is not allowed on accept/)
  refuses('/adjudicate defer cp-001 reason="why"', /option "reason" is not allowed on defer/)
  refuses('/adjudicate reject cp-001 content_file=x.md', /option "content_file" is not allowed on reject/)
  refuses('/adjudicate accept cp-001 "unterminated', /unterminated double-quoted value/)
  refuses('/adjudicate accept cp-001 notebook=maybe', /notebook must be true or false/)

  // JSON block and short command in one comment are ambiguous and refused wholesale.
  const both = parseCommand([
    `${REPLY_BLOCK_BEGIN}\n{"schema_version":1,"group":"node","proposals_sha256":"${'f'.repeat(64)}","decisions":[]}\n${REPLY_BLOCK_END}`,
    '/adjudicate accept all',
  ].join('\n'), snapshot)
  expect('errors' in both && both.errors.join(' ')).toMatch(/post exactly one form/)
})

it('short commands validate metadata overrides against the closed whitelist', () => {
  const snapshot = commandSnapshotOf({
    manualItems: [manualItem()],
  })
  const accepted = parseCommand('/adjudicate accept manual-adopt-new-page-1234567890ab description="Better prose." keywords="sdk, client" sidebar_position=7', snapshot)
  expect('decisions' in accepted).toBe(true)
  if ('decisions' in accepted) {
    expect(accepted.decisions[0].metadata).toMatchObject({ description: 'Better prose.', keywords: ['sdk', 'client'], sidebar_position: 7 })
  }
  const unknownField = parseCommand('/adjudicate accept manual-adopt-new-page-1234567890ab title="Nope"', snapshot)
  expect('errors' in unknownField && unknownField.errors.join(' ')).toMatch(/option "title" is not allowed on accept/)
  const badPosition = parseCommand('/adjudicate accept manual-adopt-new-page-1234567890ab sidebar_position=high', snapshot)
  expect('errors' in badPosition && badPosition.errors.join(' ')).toMatch(/sidebar_position must be an integer/)
  const onReject = parseCommand('/adjudicate reject manual-adopt-new-page-1234567890ab reason="x" description="Nope"', snapshot)
  expect('errors' in onReject && onReject.errors.join(' ')).toMatch(/option "description" is not allowed on reject/)
})

it('short commands pre-fill a new-page accept exactly like the JSON template', () => {
  const snapshot = commandSnapshotOf({
    items: [bodyItem({ id: 'cp-new', new_page: true, target_file: 'VolumeSnapshot.md', content_sha256: sha256Hex('# Snapshot\n') })],
  })
  const accepted = parseCommand('/adjudicate accept cp-new', snapshot)
  expect('decisions' in accepted && accepted.decisions[0]).toMatchObject({ id: 'cp-new', action: 'accept', content_file: 'VolumeSnapshot.md' })
  const overridden = parseCommand('/adjudicate accept cp-new content_file=other-slug.md channel=current', snapshot)
  expect('decisions' in overridden && overridden.decisions[0]).toMatchObject({ id: 'cp-new', action: 'accept', content_file: 'other-slug.md', channel: 'current' })
  const unsafe = parseCommand('/adjudicate accept cp-new content_file=nested/x.md', snapshot)
  expect('errors' in unsafe && unsafe.errors.join(' ')).toMatch(/bare \.md filename/)
  const declarableOnly = parseCommand('/adjudicate accept cp-new channel=both', snapshot)
  expect('errors' in declarableOnly && declarableOnly.errors.join(' ')).toMatch(/not a declarable channel/)
})

it('the template surfaces status counts, copyable commands and the inert-body rule', () => {
  const staging = renderAdjudicationTemplate(commandSnapshotOf())
  expect(staging).toContain('**Status:** 2 changes · 0 pending upstream additions · 1 advisory finding · 0 pages not proposed.')
  expect(staging).toContain('/adjudicate accept all')
  expect(staging).toContain('/adjudicate reject <id> reason="why"')
  expect(staging).toContain('Editing this pull request body does nothing')
  expect(staging).toContain('invalidates earlier replies')
  const report = renderAdjudicationTemplate(commandSnapshotOf({ staged: false }))
  expect(report).toContain('/adjudicate defer all')
  expect(report).toContain('Publish nothing')
  expect(report).toContain('"action": "defer"')
})

it('declares one adjudication file per lane mode', () => {
  expect(ADJUDICATION_FILE_NAMES).toEqual({
    'shared-page': 'cloud-proposals-adjudication.json',
    'cloud-pages': 'cloud-pages-adjudication.json',
  })
})

it('keeps the core free of schema drift against the committed fixtures', () => {
  // Every committed adjudication file in this checkout must parse as the current schema. A
  // stale or hand-edited ledger would silently drop suppressions, so this fails loudly.
  const root = fileURLToPath(new URL('../../../../../../', import.meta.url))
  const sharedDocs = join(root, 'shared-docs')
  for (const group of readdirSync(sharedDocs)) {
    for (const [mode, name] of Object.entries(ADJUDICATION_FILE_NAMES)) {
      let text: string
      try {
        text = readFileSync(join(sharedDocs, group, name), 'utf8')
      } catch {
        continue
      }
      const parsed = parseAdjudicationSnapshot(JSON.parse(text), { group, mode: mode as 'shared-page' | 'cloud-pages' })
      expect('snapshot' in parsed, `${group}/${name}: ${'errors' in parsed ? parsed.errors.join('; ') : ''}`).toBe(true)
    }
  }
})