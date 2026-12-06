'use strict'

// The advisory document contract shared by both writing lanes: allowed kinds per lane, exact
// keys per kind, and a hard refusal of any body field. A flags item that could carry a body
// would be a second, unchecked draft channel, so every one of these cases is a failure.

const assert = require('node:assert/strict')
const test = require('node:test')

const {BODY_FIELDS, ITEM_KEYS, createFlagsValidator} = require('./flags')

const MANIFEST = {batchId: 'unit-1', groupId: 'node', outputs: {draft: 'out/draft.md', flags: 'out/flags.json'}}
const EVIDENCE = [{source: 'sdk-source', ref: 'src/a.ts:Thing'}]
const validate = createFlagsValidator({allowedKinds: ['propose_upstream_marker', 'add_milvus_value', 'update_metadata', 'flag_cloud_incompatibility']})

const markerRequest = {
  repository: 'milvus-io/web-content',
  file: 'API_Reference/sdk/v3/Client/Client.md',
  anchor_heading: 'Client()',
  proposed_block_id: 'sdk-client-token-note',
  transform_draft: {operation: 'add', position: 'after'},
}

test('createFlagsValidator accepts one document per advisory kind', () => {
  for (const kind of Object.keys(ITEM_KEYS)) {
    const item = {kind, summary: `A ${kind} finding.`, evidence: EVIDENCE}
    if (kind === 'propose_upstream_marker') item.upstream_marker_request = markerRequest
    assert.deepEqual(validate({items: [item]}, MANIFEST), {items: [item]})
  }
  // Several findings in one document are allowed.
  const items = [
    {kind: 'add_milvus_value', summary: 'a', evidence: EVIDENCE},
    {kind: 'flag_cloud_incompatibility', summary: 'b', evidence: EVIDENCE},
  ]
  assert.deepEqual(validate({items}, MANIFEST), {items})
})

test('createFlagsValidator refuses a kind the lane does not advertise', () => {
  // The cloud-pages lane only restores flag_cloud_incompatibility.
  const pageLane = createFlagsValidator({allowedKinds: ['flag_cloud_incompatibility']})
  assert.throws(
    () => pageLane({items: [{kind: 'update_metadata', summary: 'a', evidence: EVIDENCE}]}, MANIFEST),
    /AGENT_SANDBOX_FLAGS_KIND/,
  )
  assert.throws(
    () => pageLane({items: [{kind: 'update_cloud_page', summary: 'a', evidence: EVIDENCE}]}, MANIFEST),
    /AGENT_SANDBOX_FLAGS_KIND/,
  )
  // A lane cannot advertise a kind with no advisory contract.
  assert.throws(() => createFlagsValidator({allowedKinds: ['update_cloud_page']}), /AGENT_SANDBOX_FLAGS_KINDS/)
  assert.throws(() => createFlagsValidator({allowedKinds: []}), /AGENT_SANDBOX_FLAGS_KINDS/)
})

test('createFlagsValidator refuses every body field on a flag', () => {
  for (const field of BODY_FIELDS) {
    const item = {kind: 'flag_cloud_incompatibility', summary: 'a', evidence: EVIDENCE, [field]: 'x'}
    assert.throws(() => validate({items: [item]}, MANIFEST), /AGENT_SANDBOX_FLAGS_BODY/, field)
  }
})

test('createFlagsValidator enforces the exact key set per kind', () => {
  // Host-derived fields may not be claimed by the model.
  for (const extra of ['id', 'page', 'confidence']) {
    assert.throws(
      () => validate({items: [{kind: 'update_metadata', summary: 'a', evidence: EVIDENCE, [extra]: 'x'}]}, MANIFEST),
      /AGENT_SANDBOX_FLAGS_KEYS/,
      extra,
    )
  }
  // A marker request is only part of the marker kind.
  assert.throws(
    () => validate({items: [{kind: 'update_metadata', summary: 'a', evidence: EVIDENCE, upstream_marker_request: markerRequest}]}, MANIFEST),
    /AGENT_SANDBOX_FLAGS_KEYS/,
  )
  assert.throws(
    () => validate({items: [{kind: 'propose_upstream_marker', summary: 'a', evidence: EVIDENCE}]}, MANIFEST),
    /AGENT_SANDBOX_FLAGS_KEYS/,
  )
  assert.throws(
    () => validate({items: [{kind: 'propose_upstream_marker', summary: 'a', evidence: EVIDENCE, upstream_marker_request: 'nope'}]}, MANIFEST),
    /AGENT_SANDBOX_FLAGS_MARKER/,
  )
})

test('createFlagsValidator enforces the document envelope and evidence shape', () => {
  assert.throws(() => validate([], MANIFEST), /AGENT_SANDBOX_FLAGS_SHAPE/)
  assert.throws(() => validate({items: []}, MANIFEST), /AGENT_SANDBOX_FLAGS_EMPTY/)
  assert.throws(() => validate({items: {}}, MANIFEST), /AGENT_SANDBOX_FLAGS_SHAPE/)
  assert.throws(() => validate({items: [{kind: 'update_metadata', summary: 'a', evidence: EVIDENCE}], extra: 1}, MANIFEST), /AGENT_SANDBOX_FLAGS_KEYS/)
  assert.throws(() => validate({items: ['x']}, MANIFEST), /AGENT_SANDBOX_FLAGS_SHAPE/)
  assert.throws(() => validate({items: [{kind: 'update_metadata', summary: '  ', evidence: EVIDENCE}]}, MANIFEST), /AGENT_SANDBOX_FLAGS_SUMMARY/)
  assert.throws(() => validate({items: [{kind: 'update_metadata', summary: 'a', evidence: []}]}, MANIFEST), /AGENT_SANDBOX_FLAGS_EVIDENCE/)
  assert.throws(() => validate({items: [{kind: 'update_metadata', summary: 'a', evidence: [{source: 's'}]}]}, MANIFEST), /AGENT_SANDBOX_FLAGS_(?:KEYS|EVIDENCE)/)
  assert.throws(() => validate({items: [{kind: 'update_metadata', summary: 'a', evidence: [{source: '', ref: 'r'}]}]}, MANIFEST), /AGENT_SANDBOX_FLAGS_EVIDENCE/)
  assert.throws(() => validate({items: [{kind: 'update_metadata', summary: 'a', evidence: ['x']}]}, MANIFEST), /AGENT_SANDBOX_FLAGS_EVIDENCE/)
})