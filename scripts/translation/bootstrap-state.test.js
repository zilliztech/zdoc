'use strict';

const assert = require('node:assert/strict');
const {spawnSync} = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const {
  assessLegacyBootstrap,
  markBootstrapComplete,
  resolveBootstrapDecision,
  resolveTranslationMode,
} = require('./bootstrap-state');

test('auto selects full until the group bootstrap is complete', () => {
  assert.equal(resolveTranslationMode({requestedMode: 'auto', bootstrapCompletedGroups: [], group: 'python'}), 'full');
  assert.equal(resolveTranslationMode({requestedMode: 'auto', bootstrapCompletedGroups: ['python'], group: 'python'}), 'incremental');
  assert.equal(resolveTranslationMode({requestedMode: 'full', bootstrapCompletedGroups: ['python'], group: 'python'}), 'full');
  assert.throws(
    () => resolveTranslationMode({requestedMode: 'incremental', bootstrapCompletedGroups: [], group: 'python'}),
    /bootstrap/i,
  );
});

function sha256(value) {
  return require('node:crypto').createHash('sha256').update(value).digest('hex');
}

function referenceFixture(overrides = {}) {
  const sourcePath = 'content/en/reference/api/python/python/page.md';
  const targetPath = 'content/zh-CN/reference/api/python/python/page.md';
  const source = '# source\n';
  const targetContents = '# translated\n';
  return {
    target: 'zh-CN-reference',
    group: 'python',
    repositoryRoot: overrides.repositoryRoot,
    sourceManifest: {
      schemaVersion: 1,
      sourceCommit: 'a'.repeat(40),
      records: [{manual: 'python', sourcePath, sourceHash: sha256(source)}],
    },
    state: {
      schemaVersion: 1,
      records: [{
        manual: 'python', sourcePath, targetPath, sourceCommit: 'a'.repeat(40),
        sourceHash: sha256(source), targetHash: sha256(targetContents), status: 'translated',
      }],
    },
    sourcePath,
    targetPath,
    source,
    targetContents,
    ...overrides,
  };
}

const REFERENCE_LANDING_SOURCES = [
  'content/en/guides/tutorials/home.md',
  'content/en/reference/api/python/python/python.md',
  'content/en/reference/api/java/java/java.md',
  'content/en/reference/api/nodejs/nodejs/nodejs.md',
  'content/en/reference/api/go/go/go.md',
  'content/en/reference/cli/cli/Overview.md',
  'content/en/reference/api/cpp/cpp/cpp.md',
  'content/en/reference/api/rust/rust/rust.md',
  'content/en/reference/terraform/index.md',
  'content/en/reference/cloud-sdk/index.md',
];

function referenceLandingsFixture({state = {}, targetFiles = true} = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'bootstrap-state-landings-'));
  const sourceCommit = 'c'.repeat(40);
  const sourceManifest = {
    schemaVersion: 1,
    sourceCommit,
    records: REFERENCE_LANDING_SOURCES.map(sourcePath => ({
      manual: sourcePath.includes('/guides/') ? 'guides'
        : sourcePath.includes('/api/python/') ? 'python'
        : sourcePath.includes('/api/java/') ? 'java'
          : sourcePath.includes('/api/nodejs/') ? 'node'
            : sourcePath.includes('/api/go/') ? 'go'
              : sourcePath.includes('/api/cpp/') ? 'cpp'
                : sourcePath.includes('/api/rust/') ? 'rust'
                  : sourcePath.includes('/terraform/') ? 'terraform' : sourcePath.includes('/cloud-sdk/') ? 'cloud-sdk' : 'cli',
      sourcePath,
      sourceHash: sha256(`# ${sourcePath}\n`),
    })).sort((left, right) => left.manual.localeCompare(right.manual) || left.sourcePath.localeCompare(right.sourcePath)),
  };
  const records = sourceManifest.records.map(source => {
    const targetPath = source.sourcePath.replace('content/en/', 'content/zh-CN/');
    return {
      manual: source.manual,
      sourcePath: source.sourcePath,
      targetPath,
      sourceCommit,
      sourceHash: source.sourceHash,
      targetHash: sha256(`# translated ${source.sourcePath}\n`),
      status: 'translated',
    };
  });
  for (const source of sourceManifest.records) {
    fs.mkdirSync(path.dirname(path.join(root, source.sourcePath)), {recursive: true});
    fs.writeFileSync(path.join(root, source.sourcePath), `# ${source.sourcePath}\n`);
  }
  if (targetFiles) {
    for (const record of records) {
      fs.mkdirSync(path.dirname(path.join(root, record.targetPath)), {recursive: true});
      fs.writeFileSync(path.join(root, record.targetPath), `# translated ${record.sourcePath}\n`);
    }
  }
  return {
    root,
    sourceManifest,
    state: {schemaVersion: 1, records, ...state},
    sourceCommit,
    records,
  };
}

test('auto repairs a complete legacy Reference group and resolves incremental', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'bootstrap-state-repair-'));
  try {
    const fixture = referenceFixture({repositoryRoot: root});
    fs.mkdirSync(path.dirname(path.join(root, fixture.sourcePath)), {recursive: true});
    fs.writeFileSync(path.join(root, fixture.sourcePath), fixture.source);
    fs.mkdirSync(path.dirname(path.join(root, fixture.targetPath)), {recursive: true});
    fs.writeFileSync(path.join(root, fixture.targetPath), fixture.targetContents);
    const decision = resolveBootstrapDecision(fixture);
    assert.equal(decision.mode, 'incremental');
    assert.equal(decision.status, 'safe_repair');
    assert.equal(decision.state, undefined);
    assert.match(decision.summary, /repaired/i);
  } finally {
    fs.rmSync(root, {recursive: true, force: true});
  }
});

test('auto keeps genuine empty Reference state as explicit full bootstrap', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'bootstrap-state-empty-'));
  try {
    const fixture = referenceFixture({repositoryRoot: root});
    fs.mkdirSync(path.dirname(path.join(root, fixture.sourcePath)), {recursive: true});
    fs.writeFileSync(path.join(root, fixture.sourcePath), fixture.source);
    const decision = resolveBootstrapDecision({...fixture, state: {schemaVersion: 1, records: []}});
    assert.equal(decision.mode, 'full');
    assert.equal(decision.status, 'empty');
    assert.equal(decision.state, undefined);
  } finally {
    fs.rmSync(root, {recursive: true, force: true});
  }
});

test('empty manifest with an existing canonical Chinese target fails closed', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'bootstrap-state-seeded-target-'));
  try {
    const fixture = referenceFixture({repositoryRoot: root});
    fs.mkdirSync(path.dirname(path.join(root, fixture.sourcePath)), {recursive: true});
    fs.writeFileSync(path.join(root, fixture.sourcePath), fixture.source);
    fs.mkdirSync(path.dirname(path.join(root, fixture.targetPath)), {recursive: true});
    fs.writeFileSync(path.join(root, fixture.targetPath), fixture.targetContents);
    assert.throws(() => resolveBootstrapDecision({...fixture, state: {schemaVersion: 1, records: []}}), /existing|target|empty|inconsistent/i);
  } finally {
    fs.rmSync(root, {recursive: true, force: true});
  }
});

test('empty manifest with a stale target-only group file also fails closed', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'bootstrap-state-stale-target-'));
  try {
    const fixture = referenceFixture({repositoryRoot: root});
    fs.mkdirSync(path.dirname(path.join(root, fixture.sourcePath)), {recursive: true});
    fs.writeFileSync(path.join(root, fixture.sourcePath), fixture.source);
    const staleTarget = 'content/zh-CN/reference/api/python/python/retired.md';
    fs.mkdirSync(path.dirname(path.join(root, staleTarget)), {recursive: true});
    fs.writeFileSync(path.join(root, staleTarget), '# stale\n');
    assert.throws(() => resolveBootstrapDecision({...fixture, state: {schemaVersion: 1, records: []}}), /existing|target|empty|inconsistent/i);
  } finally {
    fs.rmSync(root, {recursive: true, force: true});
  }
});

test('empty manifest allows an existing canonical target directory without Markdown files', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'bootstrap-state-empty-directory-'));
  try {
    const fixture = referenceFixture({repositoryRoot: root});
    fs.mkdirSync(path.dirname(path.join(root, fixture.sourcePath)), {recursive: true});
    fs.writeFileSync(path.join(root, fixture.sourcePath), fixture.source);
    fs.mkdirSync(path.join(root, 'content/zh-CN/reference/api/python'), {recursive: true});
    fs.writeFileSync(path.join(root, 'content/zh-CN/reference/api/python/README.txt'), 'bootstrap placeholder\n');
    const decision = resolveBootstrapDecision({...fixture, state: {schemaVersion: 1, records: []}});
    assert.equal(decision.status, 'empty');
    assert.equal(decision.mode, 'full');
  } finally {
    fs.rmSync(root, {recursive: true, force: true});
  }
});

test('empty manifest fails closed when the canonical target root is a symlink', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'bootstrap-state-symlink-directory-'));
  const outside = fs.mkdtempSync(path.join(os.tmpdir(), 'bootstrap-state-symlink-directory-outside-'));
  try {
    const fixture = referenceFixture({repositoryRoot: root});
    fs.mkdirSync(path.dirname(path.join(root, fixture.sourcePath)), {recursive: true});
    fs.writeFileSync(path.join(root, fixture.sourcePath), fixture.source);
    fs.mkdirSync(path.join(outside, 'python'), {recursive: true});
    fs.mkdirSync(path.join(root, 'content/zh-CN/reference/api'), {recursive: true});
    fs.symlinkSync(path.join(outside, 'python'), path.join(root, 'content/zh-CN/reference/api/python'));
    assert.throws(() => resolveBootstrapDecision({...fixture, state: {schemaVersion: 1, records: []}}), /symlink|target group|regular/i);
  } finally {
    fs.rmSync(root, {recursive: true, force: true});
    fs.rmSync(outside, {recursive: true, force: true});
  }
});

test('Reference landing state without a marker repairs incrementally by canonical landing paths', () => {
  const fixture = referenceLandingsFixture();
  try {
    const decision = resolveBootstrapDecision({
      target: 'zh-CN-reference', group: 'reference-landings',
      state: fixture.state, sourceManifest: fixture.sourceManifest, repositoryRoot: fixture.root,
    });
    assert.equal(decision.status, 'safe_repair');
    assert.equal(decision.mode, 'incremental');
    assert.equal(decision.pendingCount, 0);
  } finally {
    fs.rmSync(fixture.root, {recursive: true, force: true});
  }
});

test('Reference landing empty state permits full bootstrap only when landing targets are absent', () => {
  const empty = referenceLandingsFixture({targetFiles: false});
  try {
    fs.mkdirSync(path.join(empty.root, 'content/zh-CN/reference/api/python/python'), {recursive: true});
    fs.writeFileSync(path.join(empty.root, 'content/zh-CN/reference/api/python/python/non-landing.md'), '# Existing SDK page\n');
    const decision = resolveBootstrapDecision({
      target: 'zh-CN-reference', group: 'reference-landings',
      state: {schemaVersion: 1, records: []}, sourceManifest: empty.sourceManifest, repositoryRoot: empty.root,
    });
    assert.equal(decision.status, 'empty');
    assert.equal(decision.mode, 'full');
  } finally {
    fs.rmSync(empty.root, {recursive: true, force: true});
  }

  const seeded = referenceLandingsFixture({targetFiles: true});
  try {
    assert.throws(() => resolveBootstrapDecision({
      target: 'zh-CN-reference', group: 'reference-landings',
      state: {schemaVersion: 1, records: []}, sourceManifest: seeded.sourceManifest, repositoryRoot: seeded.root,
    }), /existing|target|inconsistent/i);
  } finally {
    fs.rmSync(seeded.root, {recursive: true, force: true});
  }
});

test('Reference landing pending and changed records remain fail-closed and checkpoint-bound', () => {
  const fixture = referenceLandingsFixture();
  try {
    const pendingSource = fixture.sourceManifest.records[0];
    const pendingTarget = pendingSource.sourcePath.replace('content/en/', 'content/zh-CN/');
    fixture.state.records = fixture.state.records.slice(1);
    fixture.state.pendingRecords = [{
      manual: pendingSource.manual, sourcePath: pendingSource.sourcePath, targetPath: pendingTarget,
      sourceCommit: fixture.sourceCommit, sourceHash: pendingSource.sourceHash,
    }];
    fs.rmSync(path.join(fixture.root, pendingTarget));
    const repaired = resolveBootstrapDecision({
      target: 'zh-CN-reference', group: 'reference-landings',
      state: fixture.state, sourceManifest: fixture.sourceManifest, repositoryRoot: fixture.root,
    });
    assert.equal(repaired.status, 'safe_repair');
    assert.equal(repaired.pendingCount, 1);

    fixture.state.pendingRecords[0].sourceHash = 'd'.repeat(64);
    assert.throws(() => resolveBootstrapDecision({
      target: 'zh-CN-reference', group: 'reference-landings',
      state: fixture.state, sourceManifest: fixture.sourceManifest, repositoryRoot: fixture.root,
    }), /source hash|inconsistent/i);
  } finally {
    fs.rmSync(fixture.root, {recursive: true, force: true});
  }
});

test('Reference landing legacy authentication rejects an incomplete canonical source set', () => {
  const fixture = referenceLandingsFixture();
  try {
    fixture.sourceManifest.records = fixture.sourceManifest.records.slice(0, 4);
    fixture.state.records = fixture.state.records.filter(record => fixture.sourceManifest.records.some(source => source.sourcePath === record.sourcePath));
    assert.throws(() => resolveBootstrapDecision({
      target: 'zh-CN-reference', group: 'reference-landings',
      state: fixture.state, sourceManifest: fixture.sourceManifest, repositoryRoot: fixture.root,
    }), /canonical|landing|missing|complete|source/i);
  } finally {
    fs.rmSync(fixture.root, {recursive: true, force: true});
  }
});

test('Reference landing legacy authentication rejects source manual ownership mismatch', () => {
  const fixture = referenceLandingsFixture();
  try {
    const python = fixture.sourceManifest.records.find(record => record.sourcePath.includes('/api/python/'));
    python.manual = 'java';
    fixture.sourceManifest.records.sort((left, right) => left.manual.localeCompare(right.manual) || left.sourcePath.localeCompare(right.sourcePath));
    assert.throws(() => resolveBootstrapDecision({
      target: 'zh-CN-reference', group: 'reference-landings',
      state: fixture.state, sourceManifest: fixture.sourceManifest, repositoryRoot: fixture.root,
    }), /manual|ownership|canonical|inconsistent/i);
  } finally {
    fs.rmSync(fixture.root, {recursive: true, force: true});
  }
});

test('auto fails closed when legacy Reference state cannot prove complete coverage', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'bootstrap-state-blocked-'));
  try {
    const fixture = referenceFixture({repositoryRoot: root});
    fixture.state.records[0].sourceHash = 'f'.repeat(64);
    fs.mkdirSync(path.dirname(path.join(root, fixture.sourcePath)), {recursive: true});
    fs.writeFileSync(path.join(root, fixture.sourcePath), fixture.source);
    fs.mkdirSync(path.dirname(path.join(root, fixture.targetPath)), {recursive: true});
    fs.writeFileSync(path.join(root, fixture.targetPath), fixture.targetContents);
    assert.throws(() => resolveBootstrapDecision(fixture), /inconsistent|source hash|blocked/i);
  } finally {
    fs.rmSync(root, {recursive: true, force: true});
  }
});

test('auto fails closed on noncanonical target ownership or an unauthenticated target hash', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'bootstrap-state-target-'));
  try {
    const fixture = referenceFixture({repositoryRoot: root});
    fs.mkdirSync(path.dirname(path.join(root, fixture.sourcePath)), {recursive: true});
    fs.writeFileSync(path.join(root, fixture.sourcePath), fixture.source);
    fs.mkdirSync(path.dirname(path.join(root, fixture.targetPath)), {recursive: true});
    fs.writeFileSync(path.join(root, fixture.targetPath), '# tampered\n');
    assert.throws(() => resolveBootstrapDecision(fixture), /target hash|inconsistent/i);
    fixture.state.records[0].targetPath = 'content/zh-CN/reference/api/java/page.md';
    assert.throws(() => resolveBootstrapDecision(fixture), /ownership|canonical|inconsistent/i);
  } finally {
    fs.rmSync(root, {recursive: true, force: true});
  }
});

test('partial-success state with explicit pending record is incrementally maintainable', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'bootstrap-state-pending-'));
  try {
    const fixture = referenceFixture({repositoryRoot: root});
    const pendingPath = 'content/en/reference/api/python/python/pending.md';
    const pendingTargetPath = 'content/zh-CN/reference/api/python/python/pending.md';
    const pendingSource = '# pending\n';
    fixture.sourceManifest.records.push({manual: 'python', sourcePath: pendingPath, sourceHash: sha256(pendingSource)});
    fixture.state.pendingRecords = [{
      manual: 'python', sourcePath: pendingPath, targetPath: pendingTargetPath,
      sourceCommit: 'a'.repeat(40), sourceHash: sha256(pendingSource),
    }];
    fs.mkdirSync(path.dirname(path.join(root, fixture.sourcePath)), {recursive: true});
    fs.writeFileSync(path.join(root, fixture.sourcePath), fixture.source);
    fs.writeFileSync(path.join(root, pendingPath), pendingSource);
    fs.mkdirSync(path.dirname(path.join(root, fixture.targetPath)), {recursive: true});
    fs.writeFileSync(path.join(root, fixture.targetPath), fixture.targetContents);
    const decision = resolveBootstrapDecision(fixture);
    assert.equal(decision.mode, 'incremental');
    assert.equal(decision.status, 'safe_repair');
    assert.equal(decision.pendingCount, 1);
  } finally {
    fs.rmSync(root, {recursive: true, force: true});
  }
});

test('pending records tolerate manifest generation drift when content is hash-proven', () => {
  // Dispatcher counting replay shape: the source manifest is restored from the
  // source-checkpoint tree (older generation) while the pending record is
  // anchored at the newer tip generation. Content is identical, so the anchor
  // mismatch must not fail the bootstrap audit.
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'bootstrap-state-pending-drift-'));
  try {
    const fixture = referenceFixture({repositoryRoot: root});
    fixture.state.records = [];
    fixture.state.pendingRecords = [{
      manual: 'python', sourcePath: fixture.sourcePath, targetPath: fixture.targetPath,
      sourceCommit: 'b'.repeat(40), sourceHash: sha256(fixture.source),
    }];
    fs.mkdirSync(path.dirname(path.join(root, fixture.sourcePath)), {recursive: true});
    fs.writeFileSync(path.join(root, fixture.sourcePath), fixture.source);
    const decision = resolveBootstrapDecision(fixture);
    assert.equal(decision.mode, 'incremental');
    assert.equal(decision.status, 'safe_repair');
    assert.equal(decision.pendingCount, 1);
  } finally {
    fs.rmSync(root, {recursive: true, force: true});
  }
});

test('pending records still fail closed on a malformed source commit anchor', () => {
  // The manifest schema rejects non-commit anchors before the legacy audit:
  // only 40-hex anchors ever reach the pending branch.
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'bootstrap-state-pending-sha-'));
  try {
    const fixture = referenceFixture({repositoryRoot: root});
    fixture.state.records = [];
    fixture.state.pendingRecords = [{
      manual: 'python', sourcePath: fixture.sourcePath, targetPath: fixture.targetPath,
      sourceCommit: 'not-a-commit-sha', sourceHash: sha256(fixture.source),
    }];
    fs.mkdirSync(path.dirname(path.join(root, fixture.sourcePath)), {recursive: true});
    fs.writeFileSync(path.join(root, fixture.sourcePath), fixture.source);
    assert.throws(() => resolveBootstrapDecision(fixture), /invalid Reference translation manifest.*sourceCommit/s);
  } finally {
    fs.rmSync(root, {recursive: true, force: true});
  }
});

test('pending records still fail closed when the target file already exists', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'bootstrap-state-pending-target-'));
  try {
    const fixture = referenceFixture({repositoryRoot: root});
    fixture.state.records = [];
    fixture.state.pendingRecords = [{
      manual: 'python', sourcePath: fixture.sourcePath, targetPath: fixture.targetPath,
      sourceCommit: 'b'.repeat(40), sourceHash: sha256(fixture.source),
    }];
    fs.mkdirSync(path.dirname(path.join(root, fixture.sourcePath)), {recursive: true});
    fs.writeFileSync(path.join(root, fixture.sourcePath), fixture.source);
    fs.mkdirSync(path.dirname(path.join(root, fixture.targetPath)), {recursive: true});
    fs.writeFileSync(path.join(root, fixture.targetPath), '# translated\n');
    assert.throws(() => resolveBootstrapDecision(fixture), /pending target is not absent/i);
  } finally {
    fs.rmSync(root, {recursive: true, force: true});
  }
});

test('legacy repair fails closed on malformed source manifest schema', () => {
  const fixture = referenceFixture();
  assert.throws(() => resolveBootstrapDecision({...fixture, sourceManifest: {...fixture.sourceManifest, schemaVersion: 999}}), /schema|invalid|source manifest/i);
  assert.throws(() => resolveBootstrapDecision({...fixture, state: {...fixture.state, schemaVersion: 999}}), /schema|invalid|translation manifest/i);
});

test('legacy repair fails closed on invalid source commit or forbidden manifest fields', () => {
  const fixture = referenceFixture();
  assert.throws(() => resolveBootstrapDecision({...fixture, sourceManifest: {...fixture.sourceManifest, sourceCommit: 'not-a-sha'}}), /schema|invalid|source commit/i);
  assert.throws(() => resolveBootstrapDecision({...fixture, sourceManifest: {...fixture.sourceManifest, unexpected: true}}), /schema|unrecognized|unknown|source manifest/i);
  assert.throws(() => resolveBootstrapDecision({...fixture, state: {...fixture.state, unexpected: true}}), /schema|unrecognized|unknown|translation manifest/i);
});

test('legacy repair rejects extra stale group records outside the current source manifest', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'bootstrap-state-extra-record-'));
  try {
    const fixture = referenceFixture({repositoryRoot: root});
    const extraSourcePath = 'content/en/reference/api/python/python/stale.md';
    const extraTargetPath = extraSourcePath.replace('content/en/', 'content/zh-CN/');
    fixture.state.pendingRecords = [{
      manual: 'python', sourcePath: extraSourcePath, targetPath: extraTargetPath,
      sourceCommit: 'a'.repeat(40), sourceHash: sha256('# stale\n'),
    }];
    fs.mkdirSync(path.dirname(path.join(root, fixture.sourcePath)), {recursive: true});
    fs.writeFileSync(path.join(root, fixture.sourcePath), fixture.source);
    fs.mkdirSync(path.dirname(path.join(root, fixture.targetPath)), {recursive: true});
    fs.writeFileSync(path.join(root, fixture.targetPath), fixture.targetContents);
    assert.throws(() => resolveBootstrapDecision(fixture), /extra|stale|current source|inconsistent/i);
  } finally {
    fs.rmSync(root, {recursive: true, force: true});
  }
});

function legacyRetiredFixture({registered = true} = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'bootstrap-state-retired-'));
  const fixture = referenceFixture({repositoryRoot: root});
  const retiredSourcePath = 'content/en/reference/api/python/python/DataImport/DataImport-BulkImport/DataImport-BulkImport.md';
  const retiredTargetPath = retiredSourcePath.replace('content/en/', 'content/zh-CN/');
  const retiredTarget = '# Retained Chinese DataImport landing\n';
  const retired = {
    manual: 'python', sourcePath: retiredSourcePath, targetPath: retiredTargetPath,
    sourceCommit: '9'.repeat(40), sourceHash: sha256(''), targetHash: sha256(retiredTarget), status: 'retired',
  };
  fixture.state.records.push(retired);
  fixture.state.records.sort((left, right) => left.manual.localeCompare(right.manual) || left.sourcePath.localeCompare(right.sourcePath) || left.targetPath.localeCompare(right.targetPath));
  fs.mkdirSync(path.dirname(path.join(root, fixture.sourcePath)), {recursive: true});
  fs.writeFileSync(path.join(root, fixture.sourcePath), fixture.source);
  fs.mkdirSync(path.dirname(path.join(root, fixture.targetPath)), {recursive: true});
  fs.writeFileSync(path.join(root, fixture.targetPath), fixture.targetContents);
  fs.mkdirSync(path.dirname(path.join(root, retiredTargetPath)), {recursive: true});
  fs.writeFileSync(path.join(root, retiredTargetPath), retiredTarget);
  fs.mkdirSync(path.join(root, 'config'), {recursive: true});
  fs.writeFileSync(path.join(root, 'config/reference-retirements.json'), `${JSON.stringify({
    schemaVersion: 2,
    retirements: registered ? [{
      manual: 'python', sourcePath: retiredSourcePath, targetPath: retiredTargetPath,
      changeKind: null, rationale: 'Imported baseline retirement from the clean-room Reference migration',
    }] : [],
  }, null, 2)}\n`);
  return {root, fixture, retired, retiredTarget};
}

test('legacy repair authenticates registered target-only retired records without treating them as active coverage', () => {
  const {root, fixture} = legacyRetiredFixture();
  try {
    const decision = resolveBootstrapDecision(fixture);
    assert.equal(decision.status, 'safe_repair');
    assert.equal(decision.mode, 'incremental');
  } finally {
    fs.rmSync(root, {recursive: true, force: true});
  }
});

test('legacy repair rejects an unregistered retired record', () => {
  const {root, fixture} = legacyRetiredFixture({registered: false});
  try {
    assert.throws(() => resolveBootstrapDecision(fixture), /retired|retirement|registry|registered/i);
  } finally {
    fs.rmSync(root, {recursive: true, force: true});
  }
});

test('legacy repair rejects malformed retirement registry and retired disk hash drift', () => {
  let replay = legacyRetiredFixture();
  try {
    fs.writeFileSync(path.join(replay.root, 'config/reference-retirements.json'), '{"schemaVersion":1,"retirements":[]}\n');
    assert.throws(() => resolveBootstrapDecision(replay.fixture), /invalid.*retirement registry|schema/i);
  } finally {
    fs.rmSync(replay.root, {recursive: true, force: true});
  }

  replay = legacyRetiredFixture();
  try {
    fs.writeFileSync(path.join(replay.root, replay.retired.targetPath), '# tampered retired target\n');
    assert.throws(() => resolveBootstrapDecision(replay.fixture), /retired.*disk|target-side|hash|inconsistent/i);
  } finally {
    fs.rmSync(replay.root, {recursive: true, force: true});
  }
});

test('legacy repair authenticates registered source-only retired records against current source manifest', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'bootstrap-state-retired-source-'));
  try {
    const fixture = referenceFixture({repositoryRoot: root});
    const retiredSourcePath = 'content/en/reference/api/python/python/retired-source.md';
    const retiredTargetPath = retiredSourcePath.replace('content/en/', 'content/zh-CN/');
    const retiredSource = '# Retained English source\n';
    fixture.sourceManifest.records.push({manual: 'python', sourcePath: retiredSourcePath, sourceHash: sha256(retiredSource)});
    fixture.sourceManifest.records.sort((left, right) => left.manual.localeCompare(right.manual) || left.sourcePath.localeCompare(right.sourcePath));
    fixture.state.records.push({
      manual: 'python', sourcePath: retiredSourcePath, targetPath: retiredTargetPath,
      sourceCommit: '9'.repeat(40), sourceHash: sha256(retiredSource), targetHash: sha256(''), status: 'retired',
    });
    fixture.state.records.sort((left, right) => left.manual.localeCompare(right.manual) || left.sourcePath.localeCompare(right.sourcePath) || left.targetPath.localeCompare(right.targetPath));
    for (const [relativePath, value] of [[fixture.sourcePath, fixture.source], [fixture.targetPath, fixture.targetContents], [retiredSourcePath, retiredSource]]) {
      fs.mkdirSync(path.dirname(path.join(root, relativePath)), {recursive: true});
      fs.writeFileSync(path.join(root, relativePath), value);
    }
    fs.mkdirSync(path.join(root, 'config'), {recursive: true});
    fs.writeFileSync(path.join(root, 'config/reference-retirements.json'), `${JSON.stringify({schemaVersion: 2, retirements: [{
      manual: 'python', sourcePath: retiredSourcePath, targetPath: retiredTargetPath,
      changeKind: null, rationale: 'Reviewed target-only retirement',
    }]})}\n`);
    const decision = resolveBootstrapDecision(fixture);
    assert.equal(decision.status, 'safe_repair');
  } finally {
    fs.rmSync(root, {recursive: true, force: true});
  }
});

test('retired records cannot overlap pending coverage', () => {
  const {root, fixture, retired} = legacyRetiredFixture();
  try {
    fixture.state.pendingRecords = [{
      manual: retired.manual, sourcePath: retired.sourcePath, targetPath: retired.targetPath,
      sourceCommit: fixture.sourceManifest.sourceCommit, sourceHash: retired.sourceHash,
    }];
    assert.throws(() => resolveBootstrapDecision(fixture), /overlap|unique|pending|retired|manifest/i);
  } finally {
    fs.rmSync(root, {recursive: true, force: true});
  }
});

test('registered target-only retired-only group is safe historical incremental state', () => {
  const {root, fixture, retired} = legacyRetiredFixture();
  try {
    fixture.sourceManifest.records = [];
    fixture.state.records = [retired];
    fs.rmSync(path.join(root, fixture.sourcePath));
    fs.rmSync(path.join(root, fixture.targetPath));
    const decision = resolveBootstrapDecision(fixture);
    assert.equal(decision.status, 'safe_repair');
    assert.equal(decision.mode, 'incremental');
    assert.equal(decision.pendingCount, 0);
  } finally {
    fs.rmSync(root, {recursive: true, force: true});
  }
});

test('registered source-only retired-only group is safe historical incremental state', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'bootstrap-state-retired-only-source-'));
  try {
    const sourcePath = 'content/en/reference/api/python/python/retired-source.md';
    const targetPath = sourcePath.replace('content/en/', 'content/zh-CN/');
    const source = '# Retained English source\n';
    const sourceManifest = {
      schemaVersion: 1, sourceCommit: 'a'.repeat(40),
      records: [{manual: 'python', sourcePath, sourceHash: sha256(source)}],
    };
    const state = {schemaVersion: 1, records: [{
      manual: 'python', sourcePath, targetPath, sourceCommit: '9'.repeat(40),
      sourceHash: sha256(source), targetHash: sha256(''), status: 'retired',
    }]};
    fs.mkdirSync(path.dirname(path.join(root, sourcePath)), {recursive: true});
    fs.writeFileSync(path.join(root, sourcePath), source);
    fs.mkdirSync(path.join(root, 'config'), {recursive: true});
    fs.writeFileSync(path.join(root, 'config/reference-retirements.json'), `${JSON.stringify({schemaVersion: 2, retirements: [{
      manual: 'python', sourcePath, targetPath, changeKind: null, rationale: 'Reviewed target retirement',
    }]})}\n`);
    const decision = resolveBootstrapDecision({target: 'zh-CN-reference', group: 'python', state, sourceManifest, repositoryRoot: root});
    assert.equal(decision.status, 'safe_repair');
    assert.equal(decision.mode, 'incremental');
    assert.equal(decision.pendingCount, 0);
  } finally {
    fs.rmSync(root, {recursive: true, force: true});
  }
});

test('retired history cannot hide an uncovered current active source', () => {
  const {root, fixture, retired} = legacyRetiredFixture();
  try {
    fixture.state.records = [retired];
    fs.rmSync(path.join(root, fixture.targetPath));
    assert.throws(() => resolveBootstrapDecision(fixture), /uncovered|current source|coverage|inconsistent/i);
  } finally {
    fs.rmSync(root, {recursive: true, force: true});
  }
});

test('retired-only state cannot bypass exact current Reference landing sources', () => {
  const fixture = referenceLandingsFixture();
  try {
    const landing = fixture.records[0];
    fixture.sourceManifest.records = fixture.sourceManifest.records.filter(record => record.sourcePath !== landing.sourcePath);
    fixture.state.records = [{...landing, sourceHash: sha256(''), status: 'retired'}];
    fs.rmSync(path.join(fixture.root, landing.sourcePath));
    fs.mkdirSync(path.join(fixture.root, 'config'), {recursive: true});
    fs.writeFileSync(path.join(fixture.root, 'config/reference-retirements.json'), `${JSON.stringify({schemaVersion: 2, retirements: [{
      manual: landing.manual, sourcePath: landing.sourcePath, targetPath: landing.targetPath,
      changeKind: null, rationale: 'Retired landing should not bypass current landing contract',
    }]})}\n`);
    assert.throws(() => resolveBootstrapDecision({
      target: 'zh-CN-reference', group: 'reference-landings', state: fixture.state,
      sourceManifest: fixture.sourceManifest, repositoryRoot: fixture.root,
    }), /canonical landing source is missing|reference-landings.*inconsistent/i);
  } finally {
    fs.rmSync(fixture.root, {recursive: true, force: true});
  }
});

test('legacy coverage audit accepts valid current language-excluded records', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'bootstrap-state-excluded-'));
  try {
    const sourcePath = 'content/en/reference/api/restful/restful/page.mdx';
    const targetPath = 'content/zh-CN/reference/api/restful/restful/page.mdx';
    const source = '# REST\n\nexport const specs = {"x-include-langs":["en-US"]}\nexport const endpoint = "/v2/test"\n';
    fs.mkdirSync(path.dirname(path.join(root, sourcePath)), {recursive: true});
    fs.writeFileSync(path.join(root, sourcePath), source);
    const decision = assessLegacyBootstrap({
      target: 'zh-CN-reference', group: 'rest', repositoryRoot: root,
      sourceManifest: {schemaVersion: 1, sourceCommit: 'a'.repeat(40), records: [{manual: 'rest', sourcePath, sourceHash: sha256(source)}]},
      state: {schemaVersion: 1, records: [], languageExcludedRecords: [{
        manual: 'rest', sourcePath, targetPath, sourceCommit: 'a'.repeat(40), sourceHash: sha256(source),
        locale: 'zh-CN', reason: 'x-include-langs',
      }]},
    });
    assert.equal(decision.mode, 'incremental');
    assert.equal(decision.status, 'safe_repair');
  } finally {
    fs.rmSync(root, {recursive: true, force: true});
  }
});

test('language-excluded records tolerate manifest generation drift but keep a valid anchor', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'bootstrap-state-excluded-provenance-'));
  try {
    const sourcePath = 'content/en/reference/api/restful/restful/page.mdx';
    const targetPath = 'content/zh-CN/reference/api/restful/restful/page.mdx';
    const source = '# REST\n\nexport const specs = {"x-include-langs":["en-US"]}\nexport const endpoint = "/v2/test"\n';
    fs.mkdirSync(path.dirname(path.join(root, sourcePath)), {recursive: true});
    fs.writeFileSync(path.join(root, sourcePath), source);
    // Drifted-but-valid anchor with a currently-derived exclusion reason is
    // accepted: content identity is proven by the hash checks.
    const decision = assessLegacyBootstrap({
      target: 'zh-CN-reference', group: 'rest', repositoryRoot: root,
      sourceManifest: {schemaVersion: 1, sourceCommit: 'a'.repeat(40), records: [{manual: 'rest', sourcePath, sourceHash: sha256(source)}]},
      state: {schemaVersion: 1, records: [], languageExcludedRecords: [{
        manual: 'rest', sourcePath, targetPath, sourceCommit: 'b'.repeat(40), sourceHash: sha256(source),
        locale: 'zh-CN', reason: 'x-include-langs',
      }]},
    });
    assert.equal(decision.mode, 'incremental');
    assert.equal(decision.status, 'safe_repair');
    // A malformed anchor still fails closed at the manifest schema layer.
    assert.throws(() => assessLegacyBootstrap({
      target: 'zh-CN-reference', group: 'rest', repositoryRoot: root,
      sourceManifest: {schemaVersion: 1, sourceCommit: 'a'.repeat(40), records: [{manual: 'rest', sourcePath, sourceHash: sha256(source)}]},
      state: {schemaVersion: 1, records: [], languageExcludedRecords: [{
        manual: 'rest', sourcePath, targetPath, sourceCommit: 'not-a-commit-sha', sourceHash: sha256(source),
        locale: 'zh-CN', reason: 'x-include-langs',
      }]},
    }), /invalid Reference translation manifest.*sourceCommit/s);
  } finally {
    fs.rmSync(root, {recursive: true, force: true});
  }
});

test('generic Chinese Translation cannot resolve OpenAPI-owned REST bootstrap', () => {
  assert.throws(() => resolveBootstrapDecision({
    target: 'zh-CN-reference', group: 'rest',
    state: {schemaVersion: 1, records: []},
    sourceManifest: {schemaVersion: 1, sourceCommit: 'a'.repeat(40), records: []},
  }), /REST|OpenAPI|generic/i);
});

test('explicit full cannot bypass the Chinese REST Translation exclusion', () => {
  assert.throws(() => resolveBootstrapDecision({
    requestedMode: 'full', target: 'zh-CN-reference', group: 'rest',
    state: {schemaVersion: 1, records: []},
  }), /REST|OpenAPI|excluded/i);
});

test('CLI safe repair is ephemeral and does not persist the marker before provider validation', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'bootstrap-state-cli-repair-'));
  try {
    const fixture = referenceFixture({repositoryRoot: root});
    for (const [relativePath, value] of [
      ['generated/en/manifests/reference.json', fixture.sourceManifest],
      ['generated/zh-CN/manifests/reference-translations.json', fixture.state],
    ]) {
      fs.mkdirSync(path.dirname(path.join(root, relativePath)), {recursive: true});
      fs.writeFileSync(path.join(root, relativePath), `${JSON.stringify(value)}\n`);
    }
    fs.mkdirSync(path.dirname(path.join(root, fixture.sourcePath)), {recursive: true});
    fs.writeFileSync(path.join(root, fixture.sourcePath), fixture.source);
    fs.mkdirSync(path.dirname(path.join(root, fixture.targetPath)), {recursive: true});
    fs.writeFileSync(path.join(root, fixture.targetPath), fixture.targetContents);
    const before = fs.readFileSync(path.join(root, 'generated/zh-CN/manifests/reference-translations.json'));
    const result = spawnSync(process.execPath, [
      path.join(__dirname, 'bootstrap-state.js'), 'resolve', '--target', 'zh-CN-reference',
      '--group', 'python', '--mode', 'auto', '--summary-file', 'tmp/decision.json',
    ], {cwd: root, encoding: 'utf8'});
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, 'incremental');
    assert.deepEqual(fs.readFileSync(path.join(root, 'generated/zh-CN/manifests/reference-translations.json')), before);
    assert.equal(JSON.parse(fs.readFileSync(path.join(root, 'tmp/decision.json'))).status, 'safe_repair');
  } finally {
    fs.rmSync(root, {recursive: true, force: true});
  }
});

test('CLI resolves Japanese translation and writes a bootstrap summary for reconciliation-only runs', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'bootstrap-state-ja-summary-'));
  try {
    fs.mkdirSync(path.join(root, 'tmp'), {recursive: true});
    const result = spawnSync(process.execPath, [
      path.join(__dirname, 'bootstrap-state.js'), 'resolve', '--target', 'ja-JP',
      '--group', 'python', '--mode', 'auto', '--summary-file', 'tmp/decision.json',
    ], {cwd: root, encoding: 'utf8'});
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, 'incremental');
    const decision = JSON.parse(fs.readFileSync(path.join(root, 'tmp/decision.json'), 'utf8'));
    assert.equal(decision.mode, 'incremental');
    assert.equal(decision.status, 'not_applicable');
  } finally {
    fs.rmSync(root, {recursive: true, force: true});
  }
});

test('generic Japanese Translation cannot resolve OpenAPI-owned REST bootstrap', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'bootstrap-state-ja-rest-excluded-'));
  try {
    const result = spawnSync(process.execPath, [
      path.join(__dirname, 'bootstrap-state.js'), 'resolve', '--target', 'ja-JP',
      '--group', 'rest', '--mode', 'auto', '--summary-file', 'tmp/decision.json',
    ], {cwd: root, encoding: 'utf8'});
    assert.equal(result.status, 1);
    assert.match(result.stderr, /REST|OpenAPI|excluded/i);
  } finally {
    fs.rmSync(root, {recursive: true, force: true});
  }
});

test('CLI summary rejects a symlink final path and preserves the outside file', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'bootstrap-state-summary-final-'));
  const outside = fs.mkdtempSync(path.join(os.tmpdir(), 'bootstrap-state-summary-final-outside-'));
  try {
    const fixture = referenceFixture({repositoryRoot: root});
    for (const [relativePath, value] of [
      ['generated/en/manifests/reference.json', fixture.sourceManifest],
      ['generated/zh-CN/manifests/reference-translations.json', fixture.state],
    ]) {
      fs.mkdirSync(path.dirname(path.join(root, relativePath)), {recursive: true});
      fs.writeFileSync(path.join(root, relativePath), `${JSON.stringify(value)}\n`);
    }
    fs.mkdirSync(path.dirname(path.join(root, fixture.sourcePath)), {recursive: true});
    fs.writeFileSync(path.join(root, fixture.sourcePath), fixture.source);
    fs.mkdirSync(path.dirname(path.join(root, fixture.targetPath)), {recursive: true});
    fs.writeFileSync(path.join(root, fixture.targetPath), fixture.targetContents);
    const sentinel = path.join(outside, 'summary.json');
    fs.writeFileSync(sentinel, 'outside\n');
    fs.mkdirSync(path.join(root, 'tmp'), {recursive: true});
    fs.symlinkSync(sentinel, path.join(root, 'tmp/decision.json'));
    const result = spawnSync(process.execPath, [
      path.join(__dirname, 'bootstrap-state.js'), 'resolve', '--target', 'zh-CN-reference',
      '--group', 'python', '--mode', 'auto', '--summary-file', 'tmp/decision.json',
    ], {cwd: root, encoding: 'utf8'});
    assert.notEqual(result.status, 0);
    assert.equal(fs.readFileSync(sentinel, 'utf8'), 'outside\n');
  } finally {
    fs.rmSync(root, {recursive: true, force: true});
    fs.rmSync(outside, {recursive: true, force: true});
  }
});

test('CLI summary rejects a symlink ancestor', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'bootstrap-state-summary-ancestor-'));
  const outside = fs.mkdtempSync(path.join(os.tmpdir(), 'bootstrap-state-summary-ancestor-outside-'));
  try {
    const fixture = referenceFixture({repositoryRoot: root});
    for (const [relativePath, value] of [
      ['generated/en/manifests/reference.json', fixture.sourceManifest],
      ['generated/zh-CN/manifests/reference-translations.json', fixture.state],
    ]) {
      fs.mkdirSync(path.dirname(path.join(root, relativePath)), {recursive: true});
      fs.writeFileSync(path.join(root, relativePath), `${JSON.stringify(value)}\n`);
    }
    fs.mkdirSync(path.dirname(path.join(root, fixture.sourcePath)), {recursive: true});
    fs.writeFileSync(path.join(root, fixture.sourcePath), fixture.source);
    fs.mkdirSync(path.dirname(path.join(root, fixture.targetPath)), {recursive: true});
    fs.writeFileSync(path.join(root, fixture.targetPath), fixture.targetContents);
    fs.symlinkSync(outside, path.join(root, 'tmp'));
    const result = spawnSync(process.execPath, [
      path.join(__dirname, 'bootstrap-state.js'), 'resolve', '--target', 'zh-CN-reference',
      '--group', 'python', '--mode', 'auto', '--summary-file', 'tmp/decision.json',
    ], {cwd: root, encoding: 'utf8'});
    assert.notEqual(result.status, 0);
    assert.equal(fs.readdirSync(outside).length, 0);
  } finally {
    fs.rmSync(root, {recursive: true, force: true});
    fs.rmSync(outside, {recursive: true, force: true});
  }
});

test('CLI summary rejects absolute and escaping paths', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'bootstrap-state-summary-root-'));
  const outside = fs.mkdtempSync(path.join(os.tmpdir(), 'bootstrap-state-summary-root-outside-'));
  try {
    const fixture = referenceFixture({repositoryRoot: root});
    for (const [relativePath, value] of [
      ['generated/en/manifests/reference.json', fixture.sourceManifest],
      ['generated/zh-CN/manifests/reference-translations.json', fixture.state],
    ]) {
      fs.mkdirSync(path.dirname(path.join(root, relativePath)), {recursive: true});
      fs.writeFileSync(path.join(root, relativePath), `${JSON.stringify(value)}\n`);
    }
    fs.mkdirSync(path.dirname(path.join(root, fixture.sourcePath)), {recursive: true});
    fs.writeFileSync(path.join(root, fixture.sourcePath), fixture.source);
    fs.mkdirSync(path.dirname(path.join(root, fixture.targetPath)), {recursive: true});
    fs.writeFileSync(path.join(root, fixture.targetPath), fixture.targetContents);
    for (const summaryPath of [path.join(outside, 'absolute.json'), '../escaping.json']) {
      const result = spawnSync(process.execPath, [
        path.join(__dirname, 'bootstrap-state.js'), 'resolve', '--target', 'zh-CN-reference',
        '--group', 'python', '--mode', 'auto', '--summary-file', summaryPath,
      ], {cwd: root, encoding: 'utf8'});
      assert.notEqual(result.status, 0, `${summaryPath} unexpectedly succeeded`);
    }
    assert.equal(fs.readdirSync(outside).length, 0);
    assert.equal(fs.existsSync(path.join(path.dirname(root), 'escaping.json')), false);
  } finally {
    fs.rmSync(root, {recursive: true, force: true});
    fs.rmSync(outside, {recursive: true, force: true});
  }
});

test('explicit full remains explicit and never claims a legacy repair', () => {
  const decision = resolveBootstrapDecision({
    requestedMode: 'full', target: 'zh-CN-reference', group: 'python',
    state: {schemaVersion: 1, records: [{legacy: true}]},
  });
  assert.equal(decision.mode, 'full');
  assert.equal(decision.status, 'explicit_full');
  assert.equal(decision.state, undefined);
});

test('marks a completed group once and preserves canonical order', () => {
  const manifest = {schemaVersion: 1, bootstrapCompletedGroups: ['python'], records: []};
  assert.deepEqual(markBootstrapComplete({manifest, group: 'java'}).bootstrapCompletedGroups, ['java', 'python']);
  assert.deepEqual(markBootstrapComplete({manifest, group: 'python'}).bootstrapCompletedGroups, ['python']);
});

test('mark command preserves the master-owned retirement registry byte-for-byte', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'bootstrap-state-'));
  try {
    const statePath = 'generated/zh-CN/manifests/reference-translations.json';
    const registryPath = 'config/reference-retirements.json';
    const revived = {
      manual: 'python',
      sourcePath: 'content/en/reference/api/python/revived.md',
      targetPath: 'content/zh-CN/reference/api/python/revived.md',
      changeKind: null,
      rationale: 'Imported baseline retirement from the clean-room Reference migration',
    };
    const retained = {
      manual: 'java',
      sourcePath: 'content/en/reference/api/java/retired.md',
      targetPath: 'content/zh-CN/reference/api/java/retired.md',
      changeKind: null,
      rationale: 'Imported baseline retirement from the clean-room Reference migration',
    };
    const registryBytes = Buffer.from(`${JSON.stringify({schemaVersion: 2, retirements: [retained, revived]}, null, 4)}\n`);
    for (const [relativePath, value] of [
      [statePath, {schemaVersion: 1, records: []}],
    ]) {
      fs.mkdirSync(path.dirname(path.join(root, relativePath)), {recursive: true});
      fs.writeFileSync(path.join(root, relativePath), `${JSON.stringify(value)}\n`);
    }
    fs.mkdirSync(path.dirname(path.join(root, registryPath)), {recursive: true});
    fs.writeFileSync(path.join(root, registryPath), registryBytes);
    for (const relativePath of [revived.sourcePath, revived.targetPath, retained.targetPath]) {
      fs.mkdirSync(path.dirname(path.join(root, relativePath)), {recursive: true});
      fs.writeFileSync(path.join(root, relativePath), 'content\n');
    }
    const result = spawnSync(process.execPath, [path.join(__dirname, 'bootstrap-state.js'), 'mark', '--target', 'zh-CN-reference', '--group', 'python'], {cwd: root, encoding: 'utf8'});
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(fs.readFileSync(path.join(root, registryPath)), registryBytes);
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(root, statePath), 'utf8')).bootstrapCompletedGroups, ['python']);
  } finally {
    fs.rmSync(root, {recursive: true, force: true});
  }
});

test('mark fails closed on malicious temporary, final, and ancestor symlinks', () => {
  const statePath = 'generated/zh-CN/manifests/reference-translations.json';
  const registryPath = 'config/reference-retirements.json';
  for (const attack of ['temporary', 'final', 'ancestor']) {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), `bootstrap-state-${attack}-`));
    try {
      const outside = fs.mkdtempSync(path.join(os.tmpdir(), `bootstrap-state-${attack}-outside-`));
      const policyBytes = Buffer.from('{"schemaVersion":2,"retirements":[]}\n');
      const stateBytes = Buffer.from('{"schemaVersion":1,"records":[]}\n');
      const sentinelPath = path.join(outside, 'sentinel.json');
      const sentinelBytes = Buffer.from('{"sentinel":true}\n');
      fs.mkdirSync(path.dirname(path.join(root, registryPath)), {recursive: true});
      fs.mkdirSync(path.dirname(path.join(root, statePath)), {recursive: true});
      fs.writeFileSync(path.join(root, registryPath), policyBytes);
      fs.writeFileSync(sentinelPath, sentinelBytes);

      if (attack === 'temporary') {
        fs.writeFileSync(path.join(root, statePath), stateBytes);
        fs.symlinkSync(path.join(root, registryPath), path.join(root, `${statePath}.tmp`));
      } else if (attack === 'final') {
        fs.writeFileSync(path.join(outside, 'state.json'), stateBytes);
        fs.symlinkSync(path.join(outside, 'state.json'), path.join(root, statePath));
      } else {
        fs.rmSync(path.dirname(path.join(root, statePath)), {recursive: true});
        fs.mkdirSync(path.join(outside, 'manifests'), {recursive: true});
        fs.writeFileSync(path.join(outside, 'manifests/reference-translations.json'), stateBytes);
        fs.symlinkSync(path.join(outside, 'manifests'), path.dirname(path.join(root, statePath)));
      }

      const beforeState = fs.lstatSync(path.join(root, statePath));
      const result = spawnSync(process.execPath, [path.join(__dirname, 'bootstrap-state.js'), 'mark', '--target', 'zh-CN-reference', '--group', 'python'], {cwd: root, encoding: 'utf8'});

      assert.notEqual(result.status, 0, `${attack} attack unexpectedly succeeded`);
      assert.deepEqual(fs.readFileSync(path.join(root, registryPath)), policyBytes);
      assert.deepEqual(fs.readFileSync(sentinelPath), sentinelBytes);
      const afterState = fs.lstatSync(path.join(root, statePath));
      assert.equal(afterState.isSymbolicLink(), beforeState.isSymbolicLink());
      assert.deepEqual(fs.readFileSync(path.join(root, statePath)), stateBytes);
    } finally {
      fs.rmSync(root, {recursive: true, force: true});
    }
  }
});

test('a translated landing record lagging the current source stays incremental, not inconsistent', () => {
  const fixture = referenceLandingsFixture();
  try {
    // The English CLI landing changed after the last Chinese translation run:
    // the record keeps its historical source hash and source commit while the
    // source manifest and the working tree carry the new bytes. This is the
    // stale_source retranslation case from run 34876491840, not corruption.
    const cliRecord = fixture.records.find(record => record.sourcePath === 'content/en/reference/cli/cli/Overview.md');
    const cliSource = fixture.sourceManifest.records.find(record => record.sourcePath === cliRecord.sourcePath);
    const newContents = '# Zilliz CLI (refreshed English landing)\n';
    const newHash = sha256(newContents);
    cliSource.sourceHash = newHash;
    fs.writeFileSync(path.join(fixture.root, cliRecord.sourcePath), newContents);
    // The lagging record stays anchored at the earlier checkpoint it was
    // translated against; only its sourceCommit proves the lag is history
    // rather than a record contradicting the checkpoint it claims.
    cliRecord.sourceCommit = 'b'.repeat(40);

    const decision = resolveBootstrapDecision({
      target: 'zh-CN-reference', group: 'reference-landings',
      state: fixture.state, sourceManifest: fixture.sourceManifest, repositoryRoot: fixture.root,
    });
    assert.equal(decision.status, 'safe_repair');
    assert.equal(decision.mode, 'incremental');

    // Pending bookkeeping stays checkpoint-bound: a lagging pending record is
    // still rejected instead of being silently rescheduled.
    const pendingState = {schemaVersion: 1, records: fixture.state.records.slice(1), pendingRecords: [{
      manual: cliRecord.manual,
      sourcePath: cliRecord.sourcePath,
      targetPath: cliRecord.targetPath,
      sourceCommit: 'd'.repeat(40),
      sourceHash: 'e'.repeat(64),
    }]};
    // A translated record that claims the current sourceCommit but carries
    // different bytes contradicts itself and stays fail-closed.
    const contradictory = structuredClone(fixture.state);
    const contradictoryRecord = contradictory.records.find(record => record.sourcePath === cliRecord.sourcePath);
    contradictoryRecord.sourceHash = 'e'.repeat(64);
    contradictoryRecord.sourceCommit = fixture.sourceManifest.sourceCommit;
    assert.throws(() => resolveBootstrapDecision({
      target: 'zh-CN-reference', group: 'reference-landings',
      state: contradictory, sourceManifest: fixture.sourceManifest, repositoryRoot: fixture.root,
    }), /source hash mismatch|inconsistent/i);
    assert.throws(() => resolveBootstrapDecision({
      target: 'zh-CN-reference', group: 'reference-landings',
      state: pendingState, sourceManifest: fixture.sourceManifest, repositoryRoot: fixture.root,
    }), /source hash mismatch|pending/i);
  } finally {
    fs.rmSync(fixture.root, {recursive: true, force: true});
  }
});

test('a missing Guides home record is an untranslated slot, not missing coverage', () => {
  const fixture = referenceLandingsFixture();
  try {
    // The Chinese reference-translations manifest has never carried a home
    // record: drop it from the state entirely (no translated, pending, or
    // excluded record) while its target file keeps existing on disk.
    const homeRecord = fixture.records.find(record => record.sourcePath === 'content/en/guides/tutorials/home.md');
    fixture.state.records = fixture.state.records.filter(record => record.sourcePath !== homeRecord.sourcePath);

    const decision = resolveBootstrapDecision({
      target: 'zh-CN-reference', group: 'reference-landings',
      state: fixture.state, sourceManifest: fixture.sourceManifest, repositoryRoot: fixture.root,
    });
    assert.equal(decision.status, 'safe_repair');
    assert.equal(decision.mode, 'incremental');

    // Downstream, the candidate stage must schedule the home translation:
    // no prior record exists, so home becomes a candidate instead of being
    // swallowed by the bootstrap exemption.
    const {buildTranslationCandidates} = require('../lib/load-typescript').loadTypeScript('../../packages/docs-tooling/src/translation/candidates.ts');
    const homeSource = 'content/en/guides/tutorials/home.md';
    const candidates = buildTranslationCandidates({
      repositoryRoot: fixture.root,
      targetId: 'zh-CN-reference',
      group: 'reference-landings',
      ownedSourcePaths: REFERENCE_LANDING_SOURCES,
      preservedSourcePaths: [],
      changedSourcePaths: [],
      mode: 'incremental',
    });
    const homeCandidate = candidates.candidates.find(candidate => candidate.sourcePath === homeSource);
    assert.ok(homeCandidate, 'home must be scheduled as a translation candidate');
    assert.equal(homeCandidate.reason, 'stale_source');
    assert.equal(homeCandidate.targetPath, 'content/zh-CN/guides/tutorials/home.md');

    // Any other uncovered landing source is still missing coverage.
    const cliRecord = fixture.records.find(record => record.sourcePath === 'content/en/reference/cli/cli/Overview.md');
    fixture.state.records = fixture.state.records.filter(record => record.sourcePath !== cliRecord.sourcePath);
    assert.throws(() => resolveBootstrapDecision({
      target: 'zh-CN-reference', group: 'reference-landings',
      state: fixture.state, sourceManifest: fixture.sourceManifest, repositoryRoot: fixture.root,
    }), /uncovered current source/i);
  } finally {
    fs.rmSync(fixture.root, {recursive: true, force: true});
  }
});
