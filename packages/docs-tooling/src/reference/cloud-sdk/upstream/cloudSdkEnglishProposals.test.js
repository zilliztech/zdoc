'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {
  englishOverlayPath,
  loadEnglishOverlay,
  loadPages,
  resolvePageProse,
  sha256Text,
} = require('../cloudSdkFragments')
const {generateReference} = require('../cloudSdkGen')
const {verify} = require('../cloudSdkParity')
const {
  englishProposalsPath,
  loadEnglishProposals,
  mergeProposalSections,
  promoteEnglishProposals,
  proposalDocument,
  writeEnglishProposalDocument,
} = require('./cloudSdkEnglishProposals')
const {META_DIR, REST_META_DIR, SKELETON_PATH, copyMeta} = require('./fixtures/minimalSdkFixture')

function tempDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix))
}

function copyFixture() {
  const root = tempDir('cloud-sdk-proposals-')
  const metaDir = path.join(root, 'meta')
  copyMeta(metaDir)
  return {root, metaDir}
}

function generate(metaDir, outputRoot) {
  return generateReference({
    outputRoot,
    fragmentRoot: metaDir,
    locales: ['en', 'zh-CN'],
    toolchain: 'x',
    toolingSha: '0'.repeat(40),
    generatedAt: '2026-12-21T00:00:00.000Z',
  })
}

function sampleProposal(metaDir) {
  const {pages} = loadPages(metaDir)
  const hub = pages.find(page => page.slug === '/cloud-sdk/services/notebooks')
  const method = pages.find(page => page.slug === '/cloud-sdk/services/notebooks/clone')
  const param = method.params.find(candidate => candidate.name === 'folder_id')
  return {
    pages,
    hub,
    method,
    param,
    sections: {
      summaries: {
        [hub.slug]: {text: 'Manages region notebook resources.', sourceHash: sha256Text(hub.summary), provenance: 'agent_proposed'},
      },
      docstrings: {
        [`${method.mount}#${method.name}`]: {
          text: 'Omit `folder_id` (leave `to_root=False`) to keep the source Notebook folder.',
          sourceDocstringSha256: sha256Text(method.docstring),
          provenance: 'agent_proposed',
        },
      },
      paramDescriptions: {
        [`${method.mount}#${method.name}`]: {
          [param.name]: {
            text: 'Identifier of the destination Notebook folder.',
            sourceHash: sha256Text(param.description),
            provenance: 'agent_proposed',
          },
        },
      },
    },
  }
}

test('proposal overlay is ignored by resolver, generator, parity and derivation manifest (byte-identical output)', () => {
  const {root, metaDir} = copyFixture()
  try {
    const outputBefore = path.join(root, 'out-before')
    const before = generate(metaDir, outputBefore)
    const {pages, sections} = sampleProposal(metaDir)
    assert.equal(pages.length > 0, true)
    writeEnglishProposalDocument(metaDir, sections, {pages})
    assert.equal(fs.existsSync(englishProposalsPath(metaDir)), true)
    assert.equal(fs.existsSync(englishOverlayPath(metaDir)), false, 'proposal channel never creates reviewed en.json')
    assert.equal(loadEnglishOverlay(metaDir), null, 'reviewed loader ignores en.proposals.json')
    const outputAfter = path.join(root, 'out-after')
    const after = generate(metaDir, outputAfter)
    for (const file of before.files) {
      const relative = path.relative(outputBefore, file)
      assert.equal(fs.readFileSync(path.join(outputAfter, relative), 'utf8'), fs.readFileSync(file, 'utf8'), `${relative} stays byte-identical`)
    }
    for (const locale of ['en', 'zh-CN']) {
      assert.equal(fs.readFileSync(after.sidebars[locale], 'utf8'), fs.readFileSync(before.sidebars[locale], 'utf8'))
      const beforeManifest = JSON.parse(fs.readFileSync(before.manifests[locale], 'utf8'))
      const afterManifest = JSON.parse(fs.readFileSync(after.manifests[locale], 'utf8'))
      assert.deepEqual(afterManifest.fragmentHashes, beforeManifest.fragmentHashes, 'proposal file is not a derivation input')
    }
    const method = pages.find(page => page.slug === '/cloud-sdk/services/notebooks/clone')
    assert.deepEqual(resolvePageProse(method, 'en'), resolvePageProse(method, 'en', {englishOverlay: loadEnglishOverlay(metaDir)}))
    assert.doesNotThrow(() => verify({metaDir, skeletonPath: path.join(metaDir, 'upstream', 'cloud-sdk-upstream-skeleton.json'), restMetaDir: REST_META_DIR}))
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
})

test('proposal schema is closed and fails closed on reviewed provenance, unknown sections, identities, plumbing params, stale hashes and MDX hazards', () => {
  const {root, metaDir} = copyFixture()
  try {
    const {pages, hub, method, param, sections} = sampleProposal(metaDir)
    const baseDoc = proposalDocument(sections)
    const writeRaw = value => {
      fs.mkdirSync(path.dirname(englishProposalsPath(metaDir)), {recursive: true})
      fs.writeFileSync(englishProposalsPath(metaDir), `${JSON.stringify(value, null, 2)}\n`)
    }
    assert.doesNotThrow(() => writeEnglishProposalDocument(metaDir, sections, {pages}))
    assert.equal(loadEnglishProposals(metaDir).proposals.summaries[hub.slug].provenance, 'agent_proposed')
    assert.throws(() => writeEnglishProposalDocument(metaDir, {
      ...sections,
      summaries: {[hub.slug]: {...sections.summaries[hub.slug], provenance: 'reviewed'}},
    }, {pages}), /CLOUD_SDK_EN_PROPOSALS_SCHEMA_INVALID/)
    writeRaw({...baseDoc, methodSummaries: {}})
    assert.throws(() => loadEnglishProposals(metaDir), /CLOUD_SDK_EN_PROPOSALS_SCHEMA_INVALID/)
    writeRaw({...baseDoc, proposals: {...baseDoc.proposals, examples: {}}})
    assert.throws(() => loadEnglishProposals(metaDir), /CLOUD_SDK_EN_PROPOSALS_SCHEMA_INVALID/)
    writeRaw({...baseDoc, proposals: {...baseDoc.proposals, transportParameters: {text: 'x', sourceHash: sha256Text('x'), provenance: 'agent_proposed'}}})
    assert.throws(() => loadEnglishProposals(metaDir), /CLOUD_SDK_EN_PROPOSALS_SCHEMA_INVALID/)
    writeRaw(proposalDocument({
      summaries: {'/cloud-sdk/services/invented': {text: 'Invented.', sourceHash: sha256Text('x'), provenance: 'agent_proposed'}},
      docstrings: {},
      paramDescriptions: {},
    }))
    assert.throws(() => loadEnglishProposals(metaDir), /CLOUD_SDK_EN_PROPOSALS_UNKNOWN_SLUG/)
    writeRaw(proposalDocument({
      summaries: {[hub.slug]: {text: 'Updated summary.', sourceHash: '0'.repeat(64), provenance: 'agent_proposed'}},
      docstrings: {},
      paramDescriptions: {},
    }))
    assert.throws(() => loadEnglishProposals(metaDir), /CLOUD_SDK_EN_PROPOSALS_STALE/)
    assert.doesNotThrow(() => loadEnglishProposals(metaDir, {allowStale: true}))
    writeRaw(proposalDocument({
      summaries: {},
      docstrings: {'notebooks#clone': {text: 'Broken `code span.', sourceDocstringSha256: sha256Text(method.docstring), provenance: 'agent_proposed'}},
      paramDescriptions: {},
    }))
    assert.throws(() => loadEnglishProposals(metaDir), /CLOUD_SDK_EN_OVERLAY_PROSE_INVALID/)
    const plumbingMethod = pages.find(page => page.kind === 'method' && page.params.some(entry => entry.plumbing))
    const plumbing = plumbingMethod.params.find(entry => entry.plumbing)
    writeRaw(proposalDocument({
      summaries: {},
      docstrings: {},
      paramDescriptions: {[`${plumbingMethod.mount}#${plumbingMethod.name}`]: {[plumbing.name]: {text: 'Plumbing.', sourceHash: sha256Text(''), provenance: 'agent_proposed'}}},
    }))
    assert.throws(() => loadEnglishProposals(metaDir), /CLOUD_SDK_EN_PROPOSALS_PLUMBING_PARAM/)
    writeRaw(proposalDocument({
      summaries: {},
      docstrings: {},
      paramDescriptions: {[`${method.mount}#${method.name}`]: {unknown_param: {text: 'Unknown.', sourceHash: sha256Text(param.description), provenance: 'agent_proposed'}}},
    }))
    assert.throws(() => loadEnglishProposals(metaDir), /CLOUD_SDK_EN_PROPOSALS_UNKNOWN_PARAM/)
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
})

test('merge drops stale existing proposals, preserves current ones and lets new validated entries win', () => {
  const {root, metaDir} = copyFixture()
  try {
    const {pages, hub, sections} = sampleProposal(metaDir)
    const existing = {
      summaries: {
        [hub.slug]: sections.summaries[hub.slug],
        '/cloud-sdk/services/acl': {text: 'Old stale summary.', sourceHash: '0'.repeat(64), provenance: 'agent_proposed'},
      },
      docstrings: sections.docstrings,
      paramDescriptions: sections.paramDescriptions,
    }
    const merged = mergeProposalSections({
      existing,
      additions: {summaries: {[hub.slug]: {text: 'Newer summary.', sourceHash: sha256Text(hub.summary), provenance: 'agent_proposed'}}, docstrings: {}, paramDescriptions: {}},
      pages,
    })
    assert.equal(merged.summaries[hub.slug].text, 'Newer summary.')
    assert.equal(Object.hasOwn(merged.summaries, '/cloud-sdk/services/acl'), false, 'stale existing entry is dropped')
    assert.ok(merged.docstrings['notebooks#clone'])
    assert.ok(merged.paramDescriptions['notebooks#clone'].folder_id)
    writeEnglishProposalDocument(metaDir, merged, {pages})
    assert.doesNotThrow(() => loadEnglishProposals(metaDir))
    // Empty proposal set removes the staging file.
    writeEnglishProposalDocument(metaDir, {summaries: {}, docstrings: {}, paramDescriptions: {}}, {pages})
    assert.equal(fs.existsSync(englishProposalsPath(metaDir)), false)
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
})

test('human promotion moves validated proposals into reviewed en.json and renders through the PR-1 resolver', () => {
  const {root, metaDir} = copyFixture()
  try {
    const {pages, hub, method, param, sections} = sampleProposal(metaDir)
    writeEnglishProposalDocument(metaDir, sections, {pages})
    const promoted = promoteEnglishProposals({metaDir, keys: [`summary:${hub.slug}`]})
    assert.deepEqual(promoted.promoted, [`summary:${hub.slug}`])
    assert.equal(promoted.remaining, 2)
    const partial = loadEnglishOverlay(metaDir, {pages})
    assert.equal(partial.summaries[hub.slug].text, 'Manages region notebook resources.')
    assert.equal(partial.summaries[hub.slug].provenance, 'reviewed')
    assert.equal(Object.hasOwn(partial.docstrings, `${method.mount}#${method.name}`), false)
    assert.equal(fs.existsSync(englishProposalsPath(metaDir)), true)

    const rest = promoteEnglishProposals({metaDir})
    assert.equal(rest.remaining, 0)
    assert.equal(rest.promoted.length, 2)
    assert.equal(fs.existsSync(englishProposalsPath(metaDir)), false)
    const reviewed = JSON.parse(fs.readFileSync(englishOverlayPath(metaDir), 'utf8'))
    assert.equal(reviewed.summaries[hub.slug].provenance, 'reviewed')
    assert.equal(reviewed.docstrings[`${method.mount}#${method.name}`].sourceDocstringSha256, sha256Text(method.docstring))
    assert.equal(reviewed.paramDescriptions[`${method.mount}#${method.name}`][param.name].provenance, 'reviewed')
    const loaded = loadEnglishOverlay(metaDir, {pages})
    const methodPage = pages.find(page => page.slug === '/cloud-sdk/services/notebooks/clone')
    const prose = resolvePageProse(methodPage, 'en', {englishOverlay: loaded})
    assert.equal(prose.paramDescriptions.folder_id, 'Identifier of the destination Notebook folder.')
    assert.ok(prose.docstring.includes('`folder_id`'))
    assert.equal(methodPage.docstring, method.docstring, 'mechanical docstring fragment is untouched')
    const output = path.join(root, 'out')
    generate(metaDir, output)
    const rendered = fs.readFileSync(path.join(output, 'content/en/reference/cloud-sdk', methodPage.file), 'utf8')
    assert.ok(rendered.includes('Omit `folder_id` (leave `to_root=False`) to keep the source Notebook folder.'))
    assert.equal(rendered.includes(method.docstring), false, 'curated docstring replaces the rendered mechanical body only')
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
})

test('promotion rejects invalid facts, stale proposals, conflicts and unknown keys without rewriting reviewed files', () => {
  const {root, metaDir} = copyFixture()
  try {
    const {pages, hub, method, sections} = sampleProposal(metaDir)
    const reviewedPath = englishOverlayPath(metaDir)
    const proposalPath = englishProposalsPath(metaDir)
    const existingReviewed = {
      schemaVersion: '1.0',
      locale: 'en',
      summaries: {[hub.slug]: {text: 'Existing reviewed summary.', sourceHash: sha256Text(hub.summary), provenance: 'reviewed'}},
      docstrings: {},
      paramDescriptions: {},
    }
    fs.mkdirSync(path.dirname(reviewedPath), {recursive: true})
    fs.writeFileSync(reviewedPath, `${JSON.stringify(existingReviewed, null, 2)}\n`)
    writeEnglishProposalDocument(metaDir, sections, {pages})
    const reviewedBefore = fs.readFileSync(reviewedPath, 'utf8')
    assert.throws(() => promoteEnglishProposals({metaDir}), /CLOUD_SDK_EN_PROMOTION_CONFLICT/)
    assert.equal(fs.readFileSync(reviewedPath, 'utf8'), reviewedBefore)
    assert.equal(fs.existsSync(proposalPath), true)
    assert.throws(() => promoteEnglishProposals({metaDir, keys: ['summary:/cloud-sdk/services/invented']}), /CLOUD_SDK_EN_PROMOTION_UNKNOWN_KEY/)
    assert.equal(fs.readFileSync(reviewedPath, 'utf8'), reviewedBefore)

    // Fact-invalid proposal text: schema/identity valid, promotion fact check fails.
    fs.rmSync(reviewedPath, {force: true})
    const badSections = {
      summaries: {
        [hub.slug]: {text: 'Manages notebooks with 77 unsupported replicas.', sourceHash: sha256Text(hub.summary), provenance: 'agent_proposed'},
      },
      docstrings: {},
      paramDescriptions: {},
    }
    writeEnglishProposalDocument(metaDir, badSections, {pages})
    assert.throws(() => promoteEnglishProposals({metaDir}), /CLOUD_SDK_EN_PROMOTION_VALIDATION/)
    assert.equal(fs.existsSync(reviewedPath), false)
    assert.equal(fs.existsSync(proposalPath), true)

    // Stale proposal hash (source moved) is rejected before any write.
    const stale = proposalDocument({
      summaries: {[hub.slug]: {text: 'Updated summary.', sourceHash: '0'.repeat(64), provenance: 'agent_proposed'}},
      docstrings: {},
      paramDescriptions: {},
    })
    fs.writeFileSync(proposalPath, `${JSON.stringify(stale, null, 2)}\n`)
    assert.throws(() => promoteEnglishProposals({metaDir}), /CLOUD_SDK_EN_PROPOSALS_STALE/)
    assert.equal(fs.existsSync(reviewedPath), false)
    assert.ok(method)
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
})

test('parity verify accepts the real fixture meta tree with no overlay and with a proposal overlay', () => {
  const {root, metaDir} = copyFixture()
  try {
    assert.doesNotThrow(() => verify({metaDir, skeletonPath: SKELETON_PATH, restMetaDir: REST_META_DIR}))
    const {pages, sections} = sampleProposal(metaDir)
    writeEnglishProposalDocument(metaDir, sections, {pages})
    assert.doesNotThrow(() => verify({metaDir, skeletonPath: SKELETON_PATH, restMetaDir: REST_META_DIR}))
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
})
