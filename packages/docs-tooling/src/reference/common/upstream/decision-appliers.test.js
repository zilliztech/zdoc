'use strict'

const assert = require('node:assert/strict')
const { execFileSync, spawnSync } = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {
  appendExcludeEntries,
  applyDecision,
  applyDecisions,
  applyMetadataFields,
  insertCloudPageRegistration,
  removeCloudPageRegistration,
} = require('./decision-appliers')
const { createSharedDocsDecisionRecord } = require('./decision-store')

const ROOT = path.resolve(__dirname, '..', '..', '..', '..', '..', '..')
const SOURCE_DIR = 'API_Reference/milvus-sdk-node/v3.0.x'
const PAGE = 'Collections/createCollection.md'
const CLOUD_PAGE = 'DataImport/BulkWriterOptions.md'
const CLOUD_FILE = 'DataImport-BulkWriterOptions.md'
const FRAGMENT = 'create-collection-schemes.md'
const BLOCK = 'demo-anchor'
const REAL_BUILD_TIMEOUT_MS = 180_000

const GIT_ENV = {
  ...process.env,
  GIT_CONFIG_GLOBAL: '/dev/null',
  GIT_CONFIG_NOSYSTEM: '1',
  GIT_AUTHOR_NAME: 'Fixture',
  GIT_AUTHOR_EMAIL: 'fixture@example.test',
  GIT_COMMITTER_NAME: 'Fixture',
  GIT_COMMITTER_EMAIL: 'fixture@example.test',
}

const git = (repo, args) => execFileSync('git', ['-C', repo, ...args], {env: GIT_ENV}).toString('utf8').trim()

function tempDir(prefix) {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), prefix)))
  return {root, cleanup: () => fs.rmSync(root, {recursive: true, force: true})}
}

const PAGE_MARKDOWN = `# createCollection()

Creates a collection.

- **external_source** (*string*) -

  <!-- doc:block:start id="${BLOCK}" -->
  Old source paragraph.
  <!-- doc:block:end id="${BLOCK}" -->
`

function manualText() {
  return `schema_version: 1
source:
  dir: ${SOURCE_DIR}
publish:
  manual: node
# keep this comment byte-for-byte
metadata:
  Collections/createCollection.md:
    description: "Old description"
    keywords:
      - old
    sidebar_position: 1
exclude:
  - Client/excluded.md
milvus_values:
  endpoint: http://localhost:19530
cloud_pages:
  ${CLOUD_PAGE}:
    file: ${CLOUD_FILE}
transforms:
  ${PAGE}:
    - operation: add
      position: after
      target:
        block: ${BLOCK}
      content:
        file: ${FRAGMENT}
`
}

function writeFixture(root) {
  const group = path.join(root, 'shared-docs', 'node')
  fs.mkdirSync(path.join(group, 'content'), {recursive: true})
  fs.writeFileSync(path.join(group, 'source.yaml'), 'schema_version: 1\nrepository: https://github.com/milvus-io/web-content\ntrack: master\n')
  fs.writeFileSync(path.join(group, 'manual.yaml'), manualText())
  fs.writeFileSync(path.join(group, 'Variables.json'), `${JSON.stringify({
    endpoint: 'YOUR_CLUSTER_ENDPOINT',
    example_endpoint: 'YOUR_CLUSTER_ENDPOINT',
  }, null, 2)}\n`)
  fs.writeFileSync(path.join(group, 'product-names.yaml'), 'check:\n  - root:Milvus\nallow: []\n')
  fs.writeFileSync(path.join(group, 'content', FRAGMENT), 'On Zilliz Cloud, `external_source` accepts the `volume://` scheme.\n')
  fs.writeFileSync(path.join(group, 'content', CLOUD_FILE), '# BulkWriterOptions\n\nOld cloud page body.\n')

  const repo = path.join(root, 'web-content')
  const writeUpstream = (relative, text) => {
    const file = path.join(repo, SOURCE_DIR, relative)
    fs.mkdirSync(path.dirname(file), {recursive: true})
    fs.writeFileSync(file, text)
  }
  writeUpstream(PAGE, PAGE_MARKDOWN)
  writeUpstream('Client/excluded.md', '# Excluded\n\nExcluded page.\n')
  writeUpstream('Client/another.md', '# Another\n\nAnother page.\n')
  git(repo, ['init', '--quiet', '--initial-branch=master', '--object-format=sha1', '--template='])
  git(repo, ['add', '.'])
  git(repo, ['-c', 'commit.gpgsign=false', 'commit', '--quiet', '-m', 'pinned tree'])
  const pin = git(repo, ['rev-parse', 'HEAD'])
  fs.writeFileSync(path.join(group, 'lock.yaml'), `schema_version: 1\ncurrent: ${pin}\nnext: ${pin}\n`)
  const dev = path.join(root, 'dev')
  fs.mkdirSync(dev, {recursive: true})
  fs.writeFileSync(path.join(root, '.gitignore'), '/out/\n/web-content/\n/dev/\n')
  git(root, ['init', '--quiet', '--initial-branch=master', '--object-format=sha1', '--template='])
  git(root, ['add', '--', '.gitignore', 'shared-docs'])
  git(root, ['-c', 'commit.gpgsign=false', 'commit', '--quiet', '-m', 'fixture group'])
  return {group, repo, dev, out: path.join(root, 'out')}
}

function decision(kind, details, overrides = {}) {
  return createSharedDocsDecisionRecord({
    group: 'node',
    kind,
    page: details.page ?? PAGE,
    targetFile: details.target_file,
    file: details.file,
    channel: details.channel,
    metadata: details.metadata,
    outcome: 'accepted',
    actor: {type: 'human', id: 'docs-reviewer'},
    reason: `${kind} accepted`,
    inputHash: require('node:crypto').createHash('sha256').update(`${kind}:${JSON.stringify(details)}`).digest('hex'),
    decidedAt: '2026-12-21',
    details,
    ...overrides,
  })
}

test('surgical YAML edits preserve unrelated bytes and reject unsafe inline forms as advisory', () => {
  const manual = manualText()
  const metadata = applyMetadataFields(manual, 'Client/new.md', {
    description: 'A brand new page.',
    keywords: ['alpha', 'beta'],
    sidebar_position: 4,
  })
  assert.equal(metadata.error, undefined)
  assert.match(metadata.text, /# keep this comment byte-for-byte/)
  assert.match(metadata.text, /  Client\/new\.md:\n    description: "A brand new page\."\n    keywords:\n      - "alpha"\n      - "beta"\n    sidebar_position: 4/)
  assert.match(metadata.text, /  Collections\/createCollection\.md:\n    description: "Old description"/)

  const updated = applyMetadataFields(metadata.text, 'Collections/createCollection.md', {
    description: 'Updated description',
    sidebar_position: 9,
  })
  assert.match(updated.text, /    description: "Updated description"\n    keywords:\n      - old\n    sidebar_position: 9/)
  assert.match(updated.text, /# keep this comment byte-for-byte/)

  const inline = 'schema_version: 1\nmetadata: {Collections/createCollection.md: {description: old}}\n'
  const advisory = applyMetadataFields(inline, PAGE, {description: 'x'})
  assert.match(advisory.error, /inline flow value/)

  const removed = require('./decision-appliers').removeExcludeEntries(manual, ['Client/excluded.md'])
  assert.match(removed.text, /exclude: \[\]/)
  assert.doesNotMatch(removed.text, /Client\/excluded\.md/)
  const appended = appendExcludeEntries(updated.text, ['Client/another.md'])
  assert.match(appended.text, /exclude:\n  - Client\/excluded\.md\n  - Client\/another\.md/)
  const appendedAfterEmpty = appendExcludeEntries(removed.text, ['Client/another.md'])
  assert.match(appendedAfterEmpty.text, /exclude:\n  - Client\/another\.md/)

  const registered = insertCloudPageRegistration(manual, {logical: 'Client/new.md', file: 'new.md', channel: 'next'})
  assert.match(registered.text, /  Client\/new\.md:\n    file: new\.md\n    channel: next/)
  const removedRegistration = removeCloudPageRegistration(registered.text, 'Client/new.md')
  assert.equal(removedRegistration.removed, true)
  assert.match(removedRegistration.text, new RegExp(`  ${CLOUD_PAGE.replace(/[.]/g, '\\.')}:`))
})

test('all shared-docs appliers apply deterministically and the result passes a real shared-docs build', {timeout: REAL_BUILD_TIMEOUT_MS}, () => {
  const {root, cleanup} = tempDir('decision-appliers-build-')
  try {
    const fixture = writeFixture(root)
    const groupDir = fixture.group
    const manualBefore = fs.readFileSync(path.join(groupDir, 'manual.yaml'), 'utf8')

    // Content appliers require an explicit validation proof and an asserted staged tree.
    const noProof = decision('update_transform_fragment', {
      page: PAGE,
      target_file: FRAGMENT,
      proposed_content: 'On Zilliz Cloud, `external_source` accepts `volume://` and `milvus://`.\n',
    })
    assert.throws(() => applyDecision({decision: noProof, groupDir, staged: true, validation: {}}), /APPLIER_BUILD_PROOF_REQUIRED/)
    assert.throws(() => applyDecision({decision: noProof, groupDir, staged: false, validation: {buildPassed: true}}), /APPLIER_STAGED_TREE_REQUIRED/)

    const decisions = [
      decision('update_metadata', {
        page: PAGE,
        metadata: {
          description: 'Creates a collection from an external source.',
          keywords: ['createCollection', 'collection'],
          sidebar_position: 2,
        },
      }),
      decision('add_milvus_value', {
        page: PAGE,
        key: 'example_endpoint',
        value: 'http://localhost:12345',
        variable_value: 'YOUR_CLUSTER_ENDPOINT',
      }),
      decision('update_transform_fragment', {
        page: PAGE,
        target_file: FRAGMENT,
        proposed_content: 'On Zilliz Cloud, `external_source` accepts the `volume://` and `milvus://` schemes.\n',
      }),
      decision('update_cloud_page', {
        page: CLOUD_PAGE,
        target_file: CLOUD_FILE,
        proposed_content: '# BulkWriterOptions\n\nCloud-only updated body.\n',
      }),
      decision('adopt_new_page', {
        page: 'DataImport/CloudOnlyNew.md',
        file: 'CloudOnlyNew.md',
        channel: 'next',
        content: '# CloudOnlyNew\n\nCloud-only new page body.\n',
        metadata: {
          description: 'Creates a cloud-only data import page.',
          keywords: ['data import', 'cloudOnlyNew'],
          sidebar_position: 5,
        },
      }),
      decision('exclude_page', {page: 'Client/another.md'}),
      decision('defer_page', {page: 'Client/deferred.md'}),
      decision('flag_cloud_incompatibility', {
        page: PAGE,
        category: 'oss-only-parameter',
        summary: 'The upstream OSS-only parameter has no Cloud equivalent.',
      }),
      decision('propose_upstream_marker', {
        page: PAGE,
        upstream_marker_request: {
          repository: 'milvus-io/web-content',
          file: `${SOURCE_DIR}/${PAGE}`,
          anchor_heading: 'createCollection()',
          proposed_block_id: 'cloud-create-collection',
          transform_draft: {operation: 'add', position: 'after'},
        },
      }),
    ]
    const results = applyDecisions({
      decisions,
      groupDir,
      staged: true,
      validation: {buildPassed: true},
    }).results
    const byKind = new Map(results.map(result => [result.kind, result]))
    assert.equal(byKind.get('update_metadata').status, 'applied')
    assert.equal(byKind.get('add_milvus_value').status, 'applied')
    assert.equal(byKind.get('update_transform_fragment').status, 'applied')
    assert.equal(byKind.get('update_cloud_page').status, 'applied')
    assert.equal(byKind.get('adopt_new_page').status, 'applied')
    assert.equal(byKind.get('exclude_page').status, 'applied')
    assert.equal(byKind.get('defer_page').status, 'deferred')
    assert.equal(byKind.get('flag_cloud_incompatibility').status, 'recorded')
    assert.deepEqual(byKind.get('flag_cloud_incompatibility').state, {
      kind: 'cloud_incompatibility',
      page: PAGE,
      category: 'oss-only-parameter',
      summary: 'The upstream OSS-only parameter has no Cloud equivalent.',
      decision_id: results.find(result => result.kind === 'flag_cloud_incompatibility').id,
    })
    assert.equal(byKind.get('propose_upstream_marker').status, 'proposal')
    assert.equal(byKind.get('propose_upstream_marker').requires_human_approval, true)
    assert.equal(byKind.get('propose_upstream_marker').approved, true)

    const manualAfter = fs.readFileSync(path.join(groupDir, 'manual.yaml'), 'utf8')
    assert.notEqual(manualAfter, manualBefore)
    assert.match(manualAfter, /# keep this comment byte-for-byte/)
    assert.match(manualAfter, /  DataImport\/CloudOnlyNew\.md:\n    file: CloudOnlyNew\.md\n    channel: next/)
    assert.match(manualAfter, /\n  - Client\/another\.md/)
    assert.match(manualAfter, /  example_endpoint: "http:\/\/localhost:12345"/)
    assert.match(fs.readFileSync(path.join(groupDir, 'content', 'CloudOnlyNew.md'), 'utf8'), /^# CloudOnlyNew\n\nCloud-only new page body\.\n$/)
    assert.match(fs.readFileSync(path.join(groupDir, 'content', FRAGMENT), 'utf8'), /volume:\/\/` and `milvus:\/\//)

    // Result is stable on replay (idempotent appliers).
    const replay = applyDecisions({
      decisions: [
        decision('update_transform_fragment', {
          page: PAGE,
          target_file: FRAGMENT,
          proposed_content: 'On Zilliz Cloud, `external_source` accepts the `volume://` and `milvus://` schemes.\n',
        }),
        decision('update_metadata', {
          page: PAGE,
          metadata: {
            description: 'Creates a collection from an external source.',
            keywords: ['createCollection', 'collection'],
            sidebar_position: 2,
          },
        }),
      ],
      groupDir,
      staged: true,
      validation: {buildPassed: true},
    })
    assert.ok(replay.results.every(result => result.status === 'noop'))

    const build = spawnSync('pnpm', [
      'docs-tooling', 'shared-docs', 'build',
      '--shared-docs', groupDir,
      '--repo', fixture.repo,
      '--dev', root,
      '--out', fixture.out,
    ], {cwd: ROOT, encoding: 'utf8', timeout: REAL_BUILD_TIMEOUT_MS - 5_000, maxBuffer: 32 * 1024 * 1024})
    assert.equal(build.status, 0, `${build.stdout}\n${build.stderr}`)
  } finally {
    cleanup()
  }
})

test('adopt_new_page with metadata only removes the exclude entry through the shared applier', () => {
  const {root, cleanup} = tempDir('decision-appliers-manual-')
  try {
    const groupDir = path.join(root, 'shared-docs', 'node')
    fs.mkdirSync(path.join(groupDir, 'content'), {recursive: true})
    fs.writeFileSync(path.join(groupDir, 'manual.yaml'), manualText())
    const adopted = decision('adopt_new_page', {
      page: 'Client/excluded.md',
      metadata: {description: 'A newly adopted upstream page.', keywords: ['excluded', 'page'], sidebar_position: 6},
    })
    const result = applyDecision({decision: adopted, groupDir, staged: true})
    assert.equal(result.status, 'applied')
    assert.deepEqual(result.changedFiles, ['manual.yaml'])
    const after = fs.readFileSync(path.join(groupDir, 'manual.yaml'), 'utf8')
    assert.match(after, /exclude: \[\]/)
    assert.doesNotMatch(after, /  - Client\/excluded\.md/)
    assert.match(after, /  Client\/excluded\.md:\n    description: "A newly adopted upstream page\."\n    keywords:\n      - "excluded"\n      - "page"\n    sidebar_position: 6/)
    // No cloud_pages registration is created for an upstream page.
    assert.doesNotMatch(after, /cloud_pages:\n(?:.*\n)*  Client\/excluded\.md:/)
  } finally {
    cleanup()
  }
})

test('cloud content revert appliers restore base bytes, delete lane-created files and unregister new pages', () => {
  const {root, cleanup} = tempDir('decision-appliers-revert-')
  try {
    const fixture = writeFixture(root)
    const groupDir = fixture.group
    const cloudPath = path.join(groupDir, 'content', CLOUD_FILE)
    const fragmentPath = path.join(groupDir, 'content', FRAGMENT)
    const oldCloud = fs.readFileSync(cloudPath, 'utf8')
    const oldFragment = fs.readFileSync(fragmentPath, 'utf8')

    const forward = [
      decision('update_cloud_page', {
        page: CLOUD_PAGE,
        target_file: CLOUD_FILE,
        proposed_content: '# BulkWriterOptions\n\nNew cloud page body.\n',
      }),
      decision('update_transform_fragment', {
        page: PAGE,
        target_file: FRAGMENT,
        proposed_content: 'Updated fragment.\n',
      }),
    ]
    const forwarded = applyDecisions({decisions: forward, groupDir, staged: true, validation: {buildPassed: true}}).results
    assert.deepEqual(forwarded.map(result => result.status), ['applied', 'applied'])
    assert.equal(fs.readFileSync(cloudPath, 'utf8'), '# BulkWriterOptions\n\nNew cloud page body.\n')
    assert.equal(fs.readFileSync(fragmentPath, 'utf8'), 'Updated fragment.\n')

    const reverted = applyDecisions({
      decisions: [
        decision('update_cloud_page', {
          page: CLOUD_PAGE,
          target_file: CLOUD_FILE,
          revert: true,
          proposed_content: oldCloud,
        }),
        decision('update_transform_fragment', {
          page: PAGE,
          target_file: FRAGMENT,
          revert: true,
          proposed_content: oldFragment,
        }),
      ],
      groupDir,
      staged: true,
      validation: {buildPassed: true},
    }).results
    assert.deepEqual(reverted.map(result => result.status), ['applied', 'applied'])
    assert.equal(fs.readFileSync(cloudPath, 'utf8'), oldCloud)
    assert.equal(fs.readFileSync(fragmentPath, 'utf8'), oldFragment)

    const newPage = decision('adopt_new_page', {
      page: 'DataImport/TemporaryNew.md',
      file: 'TemporaryNew.md',
      channel: 'next',
      content: '# TemporaryNew\n',
    })
    const adopted = applyDecision({decision: newPage, groupDir, staged: true, validation: {buildPassed: true}})
    assert.equal(adopted.status, 'applied')
    assert.match(fs.readFileSync(path.join(groupDir, 'manual.yaml'), 'utf8'), /DataImport\/TemporaryNew\.md:/)
    assert.equal(fs.existsSync(path.join(groupDir, 'content', 'TemporaryNew.md')), true)

    const removed = applyDecision({
      decision: decision('update_cloud_page', {
        page: 'DataImport/TemporaryNew.md',
        target_file: 'TemporaryNew.md',
        revert: true,
        delete: true,
        unregister: true,
      }),
      groupDir,
      staged: true,
      validation: {buildPassed: true},
    })
    assert.equal(removed.status, 'applied')
    assert.equal(fs.existsSync(path.join(groupDir, 'content', 'TemporaryNew.md')), false)
    assert.doesNotMatch(fs.readFileSync(path.join(groupDir, 'manual.yaml'), 'utf8'), /DataImport\/TemporaryNew\.md:/)
    assert.throws(() => applyDecision({
      decision: decision('update_cloud_page', {
        page: CLOUD_PAGE,
        target_file: CLOUD_FILE,
        revert: true,
        proposed_content: oldCloud,
      }),
      groupDir,
      staged: true,
      validation: {},
    }), /APPLIER_BUILD_PROOF_REQUIRED/)
  } finally {
    cleanup()
  }
})

test('batch rollback removes files a new-page decision created earlier in the same batch', () => {
  const {root, cleanup} = tempDir('decision-appliers-batch-newfile-')
  try {
    const groupDir = path.join(root, 'shared-docs', 'node')
    fs.mkdirSync(path.join(groupDir, 'content'), {recursive: true})
    fs.writeFileSync(path.join(groupDir, 'manual.yaml'), manualText())
    const before = fs.readFileSync(path.join(groupDir, 'manual.yaml'), 'utf8')
    const createdFile = 'BatchCreated.md'
    const created = decision('adopt_new_page', {
      page: 'DataImport/BatchCreated.md',
      file: createdFile,
      channel: 'next',
      content: '# BatchCreated\n',
    })
    const bad = decision('propose_upstream_marker', {page: PAGE, upstream_marker_request: {}})
    assert.throws(() => applyDecisions({
      decisions: [created, bad],
      groupDir,
      staged: true,
      validation: {buildPassed: true},
    }), /APPLIER_MARKER_REQUEST_INVALID/)
    assert.equal(fs.existsSync(path.join(groupDir, 'content', createdFile)), false)
    assert.equal(fs.readFileSync(path.join(groupDir, 'manual.yaml'), 'utf8'), before)
  } finally {
    cleanup()
  }
})

test('rejected or deferred decisions are skipped and batch failures roll back changed files', () => {
  const {root, cleanup} = tempDir('decision-appliers-skip-')
  try {
    const groupDir = path.join(root, 'shared-docs', 'node')
    fs.mkdirSync(path.join(groupDir, 'content'), {recursive: true})
    fs.writeFileSync(path.join(groupDir, 'manual.yaml'), manualText())
    const before = fs.readFileSync(path.join(groupDir, 'manual.yaml'), 'utf8')
    const rejected = decision('update_metadata', {page: PAGE, metadata: {description: 'x'}}, {
      outcome: 'rejected',
      actor: {type: 'human', id: 'docs-reviewer'},
    })
    const skip = applyDecision({decision: rejected, groupDir, staged: true})
    assert.equal(skip.status, 'skipped')
    assert.equal(fs.readFileSync(path.join(groupDir, 'manual.yaml'), 'utf8'), before)

    const good = decision('exclude_page', {page: 'Client/another.md'})
    const bad = decision('propose_upstream_marker', {page: PAGE, upstream_marker_request: {}})
    assert.throws(() => applyDecisions({decisions: [good, bad], groupDir, staged: true}), /APPLIER_MARKER_REQUEST_INVALID/)
    assert.equal(fs.readFileSync(path.join(groupDir, 'manual.yaml'), 'utf8'), before)
  } finally {
    cleanup()
  }
})
