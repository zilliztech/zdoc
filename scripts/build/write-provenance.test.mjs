import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {createHash} from 'node:crypto';
import {assertNoInputPathCollisions, assertNoRetiredManifestInputs, writeBuildProvenance} from './write-provenance.mjs';

function write(root, name, contents, mode) {
  const target = path.join(root, name);
  fs.mkdirSync(path.dirname(target), {recursive: true});
  fs.writeFileSync(target, contents);
  if (mode !== undefined) fs.chmodSync(target, mode);
}

function fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'build-provenance-'));
  execFileSync('git', ['init', '-q'], {cwd: root});
  execFileSync('git', ['config', 'user.email', 'test@example.com'], {cwd: root});
  execFileSync('git', ['config', 'user.name', 'Test'], {cwd: root});
  write(root, '.gitignore', 'build/\n');
  write(root, 'pnpm-lock.yaml', 'lockfileVersion: 9\n');
  write(root, 'migration/dependencies.json', '{"dependencies":[]}\n');
  write(root, 'migration/legacy-files.json', '{"files":[]}\n');
  write(root, 'content/en/guides/content-manifest.json', contentManifest('default', 'docs'));
  write(root, '.translation-cache/ja-JP.json', '{"files":{}}\n');
  write(root, 'i18n/ja-JP/docusaurus-plugin-content-docs/current/home.md', '# Home\n');
  write(root, 'generated/en/sidebars/guides.sidebar.js', 'module.exports = []\n');
  write(root, 'generated/en/manifests/reference.json', '{"revision":"en-1"}\n');
  write(root, 'generated/zh-CN/manifests/reference-translations.json', '{"revision":"zh-1"}\n');
  const fragment = '{}\n';
  write(root, 'packages/docs-tooling/src/reference/rest/meta/openapi/spec.json', fragment);
  const fragmentHash = createHash('sha256').update(fragment).digest('hex');
  for (const locale of ['en', 'ja-JP', 'zh-CN']) {
    write(root, `generated/${locale}/manifests/rest-derivation.json`, JSON.stringify({schemaVersion: 1, locale, fragmentHashes: {'spec.json': fragmentHash}, toolingSha: 'a'.repeat(40), generatedAt: '2026-09-09T00:00:00.000Z'}) + '\n');
  }
  const cliFragment = '{}\n';
  write(root, 'packages/docs-tooling/src/reference/cli/meta/commands/demo.json', cliFragment);
  const cliFragmentHash = createHash('sha256').update(cliFragment).digest('hex');
  for (const locale of ['en', 'ja-JP', 'zh-CN']) {
    write(root, `generated/${locale}/manifests/cli-derivation.json`, JSON.stringify({schemaVersion: 1, locale, fragmentHashes: {'demo.json': cliFragmentHash}, toolingSha: 'a'.repeat(40), generatedAt: '2026-09-09T00:00:00.000Z'}) + '\n');
  }
  write(root, 'generated/zh-CN/sidebars/tools.sidebar.js', 'module.exports = []\n');
  write(root, 'tracked.txt', 'tracked\n');
  execFileSync('git', ['add', '.'], {cwd: root});
  execFileSync('git', ['commit', '-qm', 'fixture'], {cwd: root});
  write(root, 'build/en/index.html', '<html>home</html>');
  write(root, 'build/en/docs/index.html', '<html>docs</html>', 0o644);
  write(root, 'build/en/ja-JP/docs/home/index.html', '<html>日本語</html>');
  return root;
}

const profile = Object.freeze({
  id: 'en', language: 'en', title: 'Docs', url: 'https://docs.example.com', baseUrl: '/', outputDir: 'build/en',
  localization: {
    defaultLocale: 'en', translationRoot: 'i18n',
    locales: [{id: 'en', htmlLang: 'en', source: 'canonical'}, {id: 'ja-JP', htmlLang: 'ja-JP', source: 'docusaurus-i18n'}],
  },
  content: [{id: 'default', sourcePath: 'content/en/guides', routeBasePath: 'docs', sidebarPath: 'config/sidebar.ts'}],
  manuals: [], navigation: {items: [], secondaryItems: []},
  features: {
    chat: false, askAi: false, feedback: false, cloudSelector: false,
    byoc: false, onpremise: false, agents: false, referenceKinds: [],
  },
  markdown: {remarkPlugins: [], rehypePlugins: []},
  integrations: {}, publicationAdapters: [], staticRoots: [], redirects: {rules: []}, robots: {index: true},
});

const zhProfile = Object.freeze({
  ...profile,
  id: 'zh-CN',
  language: 'zh-Hans',
  outputDir: 'build/zh-CN',
  localization: {
    defaultLocale: 'zh-CN', translationRoot: 'i18n',
    locales: [{id: 'zh-CN', htmlLang: 'zh-Hans', source: 'canonical'}],
  },
  content: [],
});

const fullEnglishProfile = Object.freeze({
  ...profile,
  content: [
    {id: 'default', sourcePath: 'content/en/guides', routeBasePath: 'docs', sidebarPath: 'config/guides.ts'},
    {id: 'byoc', sourcePath: 'content/en/byoc', routeBasePath: 'docs/byoc', sidebarPath: 'config/byoc.ts'},
    {id: 'reference', sourcePath: 'content/en/reference', routeBasePath: 'reference', sidebarPath: 'config/reference.ts'},
  ],
});

function contentManifest(plugin, legacyPath, overrides = {}) {
  return JSON.stringify({
    schemaVersion: 1,
    site: 'en',
    plugin,
    source: {
      repository: 'zdoc',
      legacyPath,
      commit: 'a'.repeat(40),
      treeId: 'b'.repeat(40),
    },
    inventory: {
      trackedFileCount: 1,
      gitLsTreeSha256: 'c'.repeat(64),
    },
    ...overrides,
  });
}

function commitFullManifests(root) {
  write(root, 'content/en/guides/content-manifest.json', contentManifest('default', 'docs'));
  write(root, 'content/en/byoc/content-manifest.json', contentManifest('byoc', 'docs-byoc'));
  write(root, 'content/en/reference/content-manifest.json', contentManifest('reference', 'reference'));
  execFileSync('git', ['add', '.'], {cwd: root});
  execFileSync('git', ['commit', '-qm', 'content manifests'], {cwd: root});
}

function run(root, overrides = {}) {
  return writeBuildProvenance({
    repositoryRoot: root,
    site: 'en',
    buildDirectory: path.join(root, 'build/en'),
    profile,
    contentManifests: ['content/en/guides/content-manifest.json'],
    environment: {CI: 'true', NODE_ENV: 'production', DATABASE_PASSWORD: 'do-not-record'},
    pnpmVersion: '10.13.1',
    ...overrides,
  });
}

function commitZhReleaseInputs(root) {
  write(root, 'content/zh-CN/guides/tutorials/tools/tool.md', '# 工具\n');
  write(root, 'generated/zh-CN/sidebars/tools.sidebar.js', [
    "'use strict'",
    "module.exports = [{type: 'doc', id: 'tutorials/tools/tool', label: '工具'}]",
    '',
  ].join('\n'));
  execFileSync('git', ['add', '.'], {cwd: root});
  execFileSync('git', ['commit', '-qm', 'Chinese Tools inputs'], {cwd: root});
  write(root, 'build/zh-CN/docs/tutorials/tools/tool/index.html', '<html>工具</html>');
}

function runZh(root, overrides = {}) {
  return writeBuildProvenance({
    repositoryRoot: root,
    site: 'zh-CN',
    buildDirectory: path.join(root, 'build/zh-CN'),
    profile: zhProfile,
    contentManifests: [],
    environment: {},
    pnpmVersion: '10.13.1',
    ...overrides,
  });
}

function candidateEnvironment(overrides = {}) {
  return {
    ZDOC_PROVENANCE_CANDIDATE_TARGET: 'zh-CN-reference',
    ZDOC_PROVENANCE_CANDIDATE_TOOLING_SHA: 'e'.repeat(40),
    ZDOC_PROVENANCE_CANDIDATE_SOURCE_SHA: 'f'.repeat(40),
    ...overrides,
  };
}

test('writes canonical byte-identical provenance with required components and no secret values', () => {
  const root = fixture();
  const first = run(root);
  const bytes = fs.readFileSync(first.outputPath, 'utf8');
  const second = run(root);
  assert.equal(fs.readFileSync(second.outputPath, 'utf8'), bytes);

  const manifest = JSON.parse(bytes);
  assert.equal(manifest.schemaVersion, 1);
  assert.equal(manifest.repository, 'zdoc');
  assert.match(manifest.commit, /^[0-9a-f]{40}$/);
  assert.equal(manifest.site, 'en');
  assert.equal(manifest.workingTree, 'clean');
  assert.deepEqual(Object.keys(manifest.componentHashes).sort(), [
    'cliDerivation', 'contentManifests', 'dependencies', 'environment', 'legacyFiles', 'localizationInputs', 'lockfile', 'profile', 'restDerivation', 'routeInventories', 'routes',
  ]);
  assert.deepEqual(manifest.environmentFields, ['CI', 'NODE_ENV']);
  assert.equal(manifest.contentManifests.mode, 'explicit');
  assert.deepEqual(manifest.restDerivation.records.map(record => record.locale), ['en', 'ja-JP']);
  assert.deepEqual(manifest.cliDerivation.records.map(record => record.locale), ['en', 'ja-JP']);
  assert.ok(manifest.restDerivation.records.every(record => record.fragmentCount === 1 && /^[0-9a-f]{64}$/.test(record.sha256)));
  assert.deepEqual(manifest.contentManifests.records.map(record => record.path), [
    'content/en/guides/content-manifest.json',
  ]);
  assert.match(manifest.contentManifests.records[0].sha256, /^[0-9a-f]{64}$/);
  assert.deepEqual(manifest.localizationInputs.records.map(record => record.path), [
    '.translation-cache/ja-JP.json',
    'generated/en/sidebars/guides.sidebar.js',
    'i18n/ja-JP/docusaurus-plugin-content-docs/current/home.md',
  ]);
  assert.ok(manifest.localizationInputs.records.every(record => Number.isInteger(record.mode) && /^[0-9a-f]{64}$/u.test(record.sha256)));
  assert.deepEqual(manifest.routeInventories, {
    en: ['/', '/docs'],
    jaJP: ['/ja-JP/docs/home'],
  });
  assert.deepEqual(manifest.routes, ['/', '/docs', '/ja-JP/docs/home']);
  assert.deepEqual(manifest.toolchain, {node: process.versions.node, pnpm: '10.13.1'});
  assert.match(manifest.artifactHash, /^[0-9a-f]{64}$/);
  assert.equal(bytes.includes('do-not-record'), false);
  assert.equal(bytes.includes('DATABASE_PASSWORD'), false);
});

test('Chinese provenance hashes the Tools release sidebar and final sidebar-reachable routes', () => {
  const root = fixture();
  commitZhReleaseInputs(root);
  const {manifest} = runZh(root);
  assert.deepEqual(manifest.localizationInputs.records.map(record => record.path), [
    'generated/zh-CN/sidebars/tools.sidebar.js',
  ]);
  assert.deepEqual(manifest.routeInventories, {
    tools: ['/docs/tutorials/tools/tool'],
    toolsSidebarReachable: ['/docs/tutorials/tools/tool'],
  });
});

test('Chinese provenance counts category doc links as sidebar-reachable Tools landing pages', () => {
  const root = fixture();
  const targetPath = 'content/zh-CN/guides/tutorials/tools/agents-and-prompts/agents-and-prompts.md';
  write(root, targetPath, [
    '---',
    'slug: /agents-and-prompts',
    '---',
    '# 智能体和提示词',
    '',
  ].join('\n'));
  write(root, 'generated/zh-CN/sidebars/tools.sidebar.js', [
    "'use strict'",
    "module.exports = [{type: 'category', label: '智能体和提示词', link: {type: 'doc', id: 'tutorials/tools/agents-and-prompts/agents-and-prompts'}, items: []}]",
    '',
  ].join('\n'));
  execFileSync('git', ['add', '.'], {cwd: root});
  execFileSync('git', ['commit', '-qm', 'Chinese Tools category landing'], {cwd: root});
  write(root, 'build/zh-CN/docs/agents-and-prompts/index.html', '<html>智能体和提示词</html>');

  const {manifest} = runZh(root);

  assert.deepEqual(manifest.routeInventories, {
    tools: ['/docs/agents-and-prompts'],
    toolsSidebarReachable: ['/docs/agents-and-prompts'],
  });
});

test('Chinese provenance rejects doc links attached to non-category sidebar nodes', () => {
  const root = fixture();
  const targetPath = 'content/zh-CN/guides/tutorials/tools/invalid.md';
  write(root, targetPath, '# 无效节点\n');
  write(root, 'generated/zh-CN/sidebars/tools.sidebar.js', [
    "'use strict'",
    "module.exports = [{type: 'html', value: '<span>无效</span>', link: {type: 'doc', id: 'tutorials/tools/invalid'}}]",
    '',
  ].join('\n'));
  execFileSync('git', ['add', '.'], {cwd: root});
  execFileSync('git', ['commit', '-qm', 'Invalid Tools sidebar link'], {cwd: root});
  write(root, 'build/zh-CN/docs/tutorials/tools/invalid/index.html', '<html>无效节点</html>');

  assert.throws(
    () => runZh(root),
    /Chinese Tools document is not reachable from the composed sidebar/,
  );
});

test('localization inputs reject untracked files and symlinks', () => {
  const untrackedRoot = fixture();
  write(untrackedRoot, 'i18n/ja-JP/untracked.md', '# untracked\n');
  assert.throws(() => run(untrackedRoot), /localization input.*untracked|untracked.*localization input/i);

  const symlinkRoot = fixture();
  const localized = path.join(symlinkRoot, 'i18n/ja-JP/docusaurus-plugin-content-docs/current/home.md');
  fs.rmSync(localized);
  fs.symlinkSync(path.join(symlinkRoot, 'tracked.txt'), localized);
  assert.throws(() => run(symlinkRoot), /localization input.*symbolic link|symbolic link.*localization input/i);
});

test('build-derived ja sidebar translation JSON on disk does not fail provenance and stays unattested', () => {
  const root = fixture();
  fs.appendFileSync(path.join(root, '.gitignore'), '/i18n/ja-JP/docusaurus-plugin-content-docs/current.json\n/i18n/ja-JP/docusaurus-plugin-content-docs-byoc/current.json\n');
  execFileSync('git', ['add', '.gitignore'], {cwd: root});
  execFileSync('git', ['commit', '-qm', 'ignore derived sidebar translations'], {cwd: root});
  write(root, 'i18n/ja-JP/docusaurus-plugin-content-docs/current.json', '{"sidebar.default.category.category:x":{"message":"あ"}}\n');
  write(root, 'i18n/ja-JP/docusaurus-plugin-content-docs-byoc/current.json', '{}\n');

  const result = run(root);
  const manifest = JSON.parse(fs.readFileSync(result.outputPath, 'utf8'));
  assert.equal(manifest.workingTree, 'clean');
  const recorded = manifest.localizationInputs.records.map(record => record.path);
  assert.deepEqual(recorded, [
    '.translation-cache/ja-JP.json',
    'generated/en/sidebars/guides.sidebar.js',
    'i18n/ja-JP/docusaurus-plugin-content-docs/current/home.md',
  ]);
});

test('excluded ja sidebar translations stay unattested even when tracked', () => {
  const root = fixture();
  write(root, 'i18n/ja-JP/docusaurus-plugin-content-docs/current.json', '{}\n');
  execFileSync('git', ['add', 'i18n/ja-JP/docusaurus-plugin-content-docs/current.json'], {cwd: root});
  execFileSync('git', ['commit', '-qm', 'track derived sidebar translations'], {cwd: root});

  const result = run(root);
  const recorded = JSON.parse(fs.readFileSync(result.outputPath, 'utf8'))
    .localizationInputs.records.map(record => record.path);
  assert.ok(!recorded.includes('i18n/ja-JP/docusaurus-plugin-content-docs/current.json'));
});

test('candidate workspace accepts only exact untracked inputs owned by the declared translation target', () => {
  const root = fixture();
  write(root, 'content/zh-CN/reference/generated.md', '# 候选参考文档\n');
  write(root, 'generated/zh-CN/manifests/reference-translations.json', '{"revision":"candidate"}\n');
  write(root, 'build/zh-CN/index.html', '<html>候选参考文档</html>');

  const {manifest} = runZh(root, {environment: candidateEnvironment()});

  assert.deepEqual(manifest.localizationInputs.candidateWorkspace, {
    target: 'zh-CN-reference',
    toolingSha: 'e'.repeat(40),
    sourceSha: 'f'.repeat(40),
    records: manifest.localizationInputs.candidateWorkspace.records,
    deleted: [],
  });
  assert.deepEqual(
    manifest.localizationInputs.candidateWorkspace.records.map(record => record.path),
    [
      'content/zh-CN/reference/generated.md',
      'generated/zh-CN/manifests/reference-translations.json',
    ],
  );
  assert.ok(manifest.localizationInputs.candidateWorkspace.records.every(
    record => Number.isInteger(record.mode) && /^[0-9a-f]{64}$/u.test(record.sha256),
  ));
});

test('candidate workspace rejects the retired Chinese Tools translation target', () => {
  const root = fixture();
  write(root, 'build/zh-CN/index.html', '<html>zh</html>');

  assert.throws(
    () => runZh(root, {environment: candidateEnvironment({
      ZDOC_PROVENANCE_CANDIDATE_TARGET: 'zh-CN-tools',
    })}),
    /candidate workspace translation target is invalid: zh-CN-tools/i,
  );
});

test('candidate workspace hashes Chinese Reference files and state owned by its target contract', () => {
  const root = fixture();
  write(root, 'content/zh-CN/reference/generated.md', '# 候选参考文档\n');
  write(root, 'generated/zh-CN/manifests/reference-translations.json', '{"revision":"candidate"}\n');
  write(root, 'build/zh-CN/index.html', '<html>zh</html>');

  const {manifest} = runZh(root, {environment: candidateEnvironment({
    ZDOC_PROVENANCE_CANDIDATE_TARGET: 'zh-CN-reference',
  })});

  assert.deepEqual(manifest.localizationInputs.candidateWorkspace.records.map(record => record.path), [
    'content/zh-CN/reference/generated.md',
    'generated/zh-CN/manifests/reference-translations.json',
  ]);
  assert.deepEqual(manifest.localizationInputs.candidateWorkspace.deleted, []);
});

test('candidate workspace records target-owned tracked deletions without treating them as missing inputs', () => {
  const root = fixture();
  const deletedPath = 'content/zh-CN/reference/deleted.md';
  write(root, deletedPath, '# deleted reference\n');
  execFileSync('git', ['add', deletedPath], {cwd: root});
  execFileSync('git', ['commit', '-qm', 'Add Chinese Reference candidate deletion'], {cwd: root});
  execFileSync('git', ['update-index', '--skip-worktree', deletedPath], {cwd: root});
  fs.rmSync(path.join(root, deletedPath));
  write(root, 'build/zh-CN/index.html', '<html>zh</html>');

  const {manifest} = runZh(root, {environment: candidateEnvironment()});

  assert.deepEqual(manifest.localizationInputs.candidateWorkspace.deleted, [
    deletedPath,
  ]);
});

test('Japanese candidate workspace records skip-worktree target deletions', () => {
  const root = fixture();
  const deletedPath = 'i18n/ja-JP/docusaurus-plugin-content-docs/current/tutorials/deleted.md';
  write(root, deletedPath, '# deleted\n');
  execFileSync('git', ['add', deletedPath], {cwd: root});
  execFileSync('git', ['commit', '-qm', 'Add Japanese candidate deletion'], {cwd: root});
  execFileSync('git', ['update-index', '--skip-worktree', deletedPath], {cwd: root});
  fs.rmSync(path.join(root, deletedPath));

  const {manifest} = run(root, {environment: candidateEnvironment({
    ZDOC_PROVENANCE_CANDIDATE_TARGET: 'ja-JP',
  })});

  assert.deepEqual(manifest.localizationInputs.candidateWorkspace.deleted, [deletedPath]);
});

test('Japanese candidate workspace records staged BYOC target deletions', () => {
  const root = fixture();
  const deletedPath = 'i18n/ja-JP/docusaurus-plugin-content-docs-byoc/current/tutorials/development/volume/managed-volume.md';
  write(root, deletedPath, '# deleted BYOC page\n');
  execFileSync('git', ['add', deletedPath], {cwd: root});
  execFileSync('git', ['commit', '-qm', 'Add Japanese BYOC candidate deletion'], {cwd: root});
  fs.rmSync(path.join(root, deletedPath));
  execFileSync('git', ['add', '-u', '--', deletedPath], {cwd: root});

  const {manifest} = run(root, {environment: candidateEnvironment({
    ZDOC_PROVENANCE_CANDIDATE_TARGET: 'ja-JP',
  })});

  assert.deepEqual(manifest.localizationInputs.candidateWorkspace.deleted, [deletedPath]);
});

test('Japanese candidate workspace owns its dirty candidate state cache', () => {
  const root = fixture();
  write(root, '.translation-cache/ja-JP.json', '{"files":{"candidate":{}}}\n');

  const {manifest} = run(root, {environment: candidateEnvironment({
    ZDOC_PROVENANCE_CANDIDATE_TARGET: 'ja-JP',
  })});

  assert.ok(manifest.localizationInputs.candidateWorkspace.records.some(record =>
    record.path === '.translation-cache/ja-JP.json' && /^[0-9a-f]{64}$/u.test(record.sha256)));
});

test('Chinese candidate workspace ignores Japanese inputs owned by the other site', () => {
  const root = fixture();
  fs.appendFileSync(
    path.join(root, 'i18n/ja-JP/docusaurus-plugin-content-docs/current/home.md'),
    '\ntracked cross-target mutation\n',
  );
  write(root, 'build/zh-CN/index.html', '<html>zh</html>');

  assert.doesNotThrow(() => runZh(root, {environment: candidateEnvironment()}));
});

test('candidate workspace accepts English sidebars regenerated for the current source release', () => {
  const root = fixture();
  write(root, 'generated/en/sidebars/cli.sidebar.js', 'module.exports = ["published-cli"]\n');
  execFileSync('git', ['add', '.'], {cwd: root});
  execFileSync('git', ['commit', '-qm', 'published English source checkpoint'], {cwd: root});
  const sourceSha = execFileSync('git', ['rev-parse', 'HEAD'], {cwd: root, encoding: 'utf8'}).trim();
  execFileSync('git', ['reset', '--hard', 'HEAD^'], {cwd: root, stdio: 'ignore'});
  write(root, 'generated/en/sidebars/cli.sidebar.js', 'module.exports = ["current-cli"]\n');
  execFileSync('git', ['add', 'generated/en/sidebars/cli.sidebar.js'], {cwd: root});

  const {manifest} = run(root, {environment: candidateEnvironment({
    ZDOC_PROVENANCE_CANDIDATE_TARGET: 'ja-JP',
    ZDOC_PROVENANCE_CANDIDATE_SOURCE_SHA: sourceSha,
  })});

  assert.ok(manifest.localizationInputs.records.some(record =>
    record.path === 'generated/en/sidebars/cli.sidebar.js' && /^[0-9a-f]{64}$/u.test(record.sha256)));
});

test('Japanese candidate workspace ignores Chinese inputs owned by the other site', () => {
  const root = fixture();
  const relativePath = 'content/zh-CN/reference/api/cpp/cpp/Authentication/Authentication-AlterRole.md';
  write(root, relativePath, '# AlterRole\n');
  write(root, 'build/en/index.html', '<html>en</html>');
  write(root, relativePath, '# Changed independently by the Chinese site\n');
  assert.doesNotThrow(() => run(root, {environment: candidateEnvironment({
    ZDOC_PROVENANCE_CANDIDATE_TARGET: 'ja-JP',
  })}));
});

test('candidate workspace accepts regenerated English sidebars that differ from the dev baseline', () => {
  const root = fixture();
  write(root, 'generated/en/sidebars/cli.sidebar.js', 'module.exports = ["published-cli"]\n');
  execFileSync('git', ['add', '.'], {cwd: root});
  execFileSync('git', ['commit', '-qm', 'published English source checkpoint'], {cwd: root});
  const sourceSha = execFileSync('git', ['rev-parse', 'HEAD'], {cwd: root, encoding: 'utf8'}).trim();
  execFileSync('git', ['reset', '--hard', 'HEAD^'], {cwd: root, stdio: 'ignore'});
  write(root, 'generated/en/sidebars/cli.sidebar.js', 'module.exports = ["untrusted"]\n');
  execFileSync('git', ['add', 'generated/en/sidebars/cli.sidebar.js'], {cwd: root});
  assert.doesNotThrow(() => run(root, {environment: candidateEnvironment({
    ZDOC_PROVENANCE_CANDIDATE_TARGET: 'ja-JP',
    ZDOC_PROVENANCE_CANDIDATE_SOURCE_SHA: sourceSha,
  })}));
});

test('candidate workspace hashes an untracked greenfield English sidebar while normal builds and non-sidebar files still fail closed', () => {
  const root = fixture();
  write(root, 'generated/en/sidebars/rust.sidebar.js', 'module.exports = [{type: "doc", id: "api/rust/rust/rust"}]\n');

  // Normal (non-candidate) release builds must still reject untracked sidebars.
  assert.throws(() => run(root), /Localization input must be tracked: generated\/en\/sidebars\/rust\.sidebar\.js/);

  // Candidate builds (e.g., first Fetch of a newly registered manual) accept and attest the new sidebar,
  // keeping candidateWorkspace.records scoped strictly to target-owned ja-JP files.
  const {manifest} = run(root, {environment: candidateEnvironment({
    ZDOC_PROVENANCE_CANDIDATE_TARGET: 'ja-JP',
  })});
  assert.ok(manifest.localizationInputs.records.some(record =>
    record.path === 'generated/en/sidebars/rust.sidebar.js' && /^[0-9a-f]{64}$/u.test(record.sha256)));
  assert.equal(manifest.localizationInputs.candidateWorkspace.records.some(record =>
    record.path === 'generated/en/sidebars/rust.sidebar.js'), false);

  // Arbitrary non-sidebar files under generated/en/sidebars are still rejected even in candidate mode.
  write(root, 'generated/en/sidebars/scratch.txt', 'unexpected\n');
  assert.throws(
    () => run(root, {environment: candidateEnvironment({ZDOC_PROVENANCE_CANDIDATE_TARGET: 'ja-JP'})}),
    /cannot accept dirty English release input: generated\/en\/sidebars\/scratch\.txt/i,
  );
});

test('candidate workspace requires an exact target and two immutable Git identities', () => {
  const root = fixture();
  write(root, 'build/zh-CN/index.html', '<html>zh</html>');
  const cases = [
    candidateEnvironment({ZDOC_PROVENANCE_CANDIDATE_TARGET: 'unknown'}),
    candidateEnvironment({ZDOC_PROVENANCE_CANDIDATE_TOOLING_SHA: 'not-a-sha'}),
    candidateEnvironment({ZDOC_PROVENANCE_CANDIDATE_SOURCE_SHA: ''}),
  ];
  for (const environment of cases) {
    assert.throws(() => runZh(root, {environment}), /candidate workspace|translation target|40-character.*SHA/i);
  }
});

test('candidate workspace rejects hard-linked target files and missing target state', () => {
  const hardlinkRoot = fixture();
  fs.mkdirSync(path.join(hardlinkRoot, 'content/zh-CN/reference'), {recursive: true});
  fs.linkSync(
    path.join(hardlinkRoot, 'tracked.txt'),
    path.join(hardlinkRoot, 'content/zh-CN/reference/hardlink.md'),
  );
  write(hardlinkRoot, 'build/zh-CN/index.html', '<html>zh</html>');
  assert.throws(
    () => runZh(hardlinkRoot, {environment: candidateEnvironment()}),
    /candidate workspace.*hard link|hard link.*hardlink\.md/i,
  );

  const missingStateRoot = fixture();
  fs.rmSync(path.join(missingStateRoot, 'generated/zh-CN/manifests/reference-translations.json'));
  write(missingStateRoot, 'build/zh-CN/index.html', '<html>zh</html>');
  assert.throws(
    () => runZh(missingStateRoot, {environment: candidateEnvironment({
      ZDOC_PROVENANCE_CANDIDATE_TARGET: 'zh-CN-reference',
    })}),
    /missing required candidate workspace input.*reference-translations\.json/i,
  );
});

test('localization inputs reject tracked case and Unicode normalization collisions', () => {
  const root = fixture();
  const object = execFileSync('git', ['hash-object', '-w', '--stdin'], {cwd: root, input: 'collision\n', encoding: 'utf8'}).trim();
  for (const relativePath of ['i18n/ja-JP/Case.md', 'i18n/ja-JP/case.md']) {
    execFileSync('git', ['update-index', '--add', '--cacheinfo', `100644,${object},${relativePath}`], {cwd: root});
  }
  assert.throws(() => run(root), /localization input.*collision|collision.*localization input/i);
  assert.throws(
    () => assertNoInputPathCollisions(['i18n/ja-JP/caf\u00e9.md', 'i18n/ja-JP/cafe\u0301.md']),
    /localization input.*collision|collision.*localization input/i,
  );
  assert.throws(
    () => assertNoInputPathCollisions(['i18n/ja-JP/Caf\u00e9.md', 'i18n/ja-JP/cafe\u0301.md']),
    /localization input.*collision|collision.*localization input/i,
  );
});

test('localization inputs reject retired governance manifests as provenance inputs', () => {
  for (const retired of [
    'generated/zh-CN/manifests/import.json',
    'generated/zh-CN/manifests/tools-translations.json',
  ]) {
    assert.throws(
      () => assertNoRetiredManifestInputs(['generated/zh-CN/manifests/reference-translations.json', retired]),
      new RegExp(`Retired publication manifest must not become a provenance input: ${retired.replaceAll('/', '\\/')}`),
    );
  }
  assert.doesNotThrow(() => assertNoRetiredManifestInputs([
    'generated/zh-CN/manifests/reference-translations.json',
    'generated/ja-JP/manifests/rest-derivation.json',
    'i18n/ja-JP/docusaurus-plugin-content-docs/current/home.md',
  ]));
});

test('changes the artifact hash when artifact bytes change and self-excludes provenance', () => {
  const root = fixture();
  const original = run(root).manifest.artifactHash;
  assert.equal(run(root).manifest.artifactHash, original);
  fs.appendFileSync(path.join(root, 'build/en/docs/index.html'), 'changed');
  assert.notEqual(run(root).manifest.artifactHash, original);
});

test('REST derivation provenance fails closed on missing, drifted, mismatched, and invalid locale manifests', () => {
  const root = fixture();
  fs.rmSync(path.join(root, 'generated/en/manifests/rest-derivation.json'));
  assert.throws(() => run(root), /missing required REST derivation manifest/i);
  const driftRoot = fixture();
  fs.writeFileSync(path.join(driftRoot, 'packages/docs-tooling/src/reference/rest/meta/openapi/spec.json'), '{"drift":true}\n');
  assert.throws(() => run(driftRoot), /FRAGMENT_DRIFT/i);
  const shaRoot = fixture();
  const manifestPath = path.join(shaRoot, 'generated/en/manifests/rest-derivation.json');
  const value = JSON.parse(fs.readFileSync(manifestPath));
  value.toolingSha = 'b'.repeat(40);
  fs.writeFileSync(manifestPath, JSON.stringify(value) + '\n');
  assert.throws(() => run(shaRoot), /must use one tooling SHA/i);
  const localeRoot = fixture();
  const jaPath = path.join(localeRoot, 'generated/ja-JP/manifests/rest-derivation.json');
  const ja = JSON.parse(fs.readFileSync(jaPath));
  ja.locale = 'en';
  fs.writeFileSync(jaPath, JSON.stringify(ja) + '\n');
  assert.throws(() => run(localeRoot), /REST_DERIVATION_LOCALE_MISMATCH|locale/i);
});

test('discovers only exact content-root manifests while explicit inputs override discovery', () => {
  const root = fixture();
  const discoveredManifest = run(root, {contentManifests: undefined}).manifest;
  const discovered = discoveredManifest.componentHashes.contentManifests;
  const explicitManifest = run(root).manifest;
  const explicit = explicitManifest.componentHashes.contentManifests;
  assert.equal(discoveredManifest.contentManifests.mode, 'discovered');
  assert.deepEqual(discoveredManifest.contentManifests.records.map(record => record.path), [
    'content/en/guides/content-manifest.json',
  ]);
  assert.equal(explicitManifest.contentManifests.mode, 'explicit');

  fs.appendFileSync(path.join(root, 'generated/en/manifests/reference.json'), 'changed');
  const changed = run(root, {contentManifests: undefined}).manifest.componentHashes.contentManifests;
  assert.equal(changed, discovered);
  assert.equal(run(root).manifest.componentHashes.contentManifests, explicit);

  fs.appendFileSync(path.join(root, 'generated/zh-CN/manifests/reference-translations.json'), 'changed');
  assert.equal(run(root, {contentManifests: undefined}).manifest.componentHashes.contentManifests, changed);

  write(root, 'build/zh-CN/index.html', '<html>zh</html>');
  const zhBefore = writeBuildProvenance({
    repositoryRoot: root,
    site: 'zh-CN',
    buildDirectory: path.join(root, 'build/zh-CN'),
    profile: zhProfile,
    environment: {},
    pnpmVersion: '10.13.1',
  }).manifest.componentHashes.contentManifests;
  fs.appendFileSync(path.join(root, 'generated/zh-CN/manifests/reference-translations.json'), 'changed-again');
  const zhAfter = writeBuildProvenance({
    repositoryRoot: root,
    site: 'zh-CN',
    buildDirectory: path.join(root, 'build/zh-CN'),
    profile: zhProfile,
    environment: {},
    pnpmVersion: '10.13.1',
  }).manifest.componentHashes.contentManifests;
  assert.equal(zhAfter, zhBefore);
});

test('allows empty manifest selection only for a profile without content roots', () => {
  const root = fixture();
  assert.throws(() => run(root, {contentManifests: []}), /content manifest.*required|requires.*manifest/i);
  write(root, 'build/zh-CN/index.html', '<html>zh</html>');
  const result = writeBuildProvenance({
    repositoryRoot: root,
    site: 'zh-CN',
    buildDirectory: path.join(root, 'build/zh-CN'),
    profile: zhProfile,
    contentManifests: [],
    environment: {},
    pnpmVersion: '10.13.1',
  });
  assert.deepEqual(result.manifest.contentManifests, {mode: 'explicit', records: []});
});

test('requires one tracked root manifest for every declared Guides, BYOC, and Reference plugin', () => {
  for (const missing of fullEnglishProfile.content) {
    const root = fixture();
    commitFullManifests(root);
    fs.rmSync(path.join(root, missing.sourcePath, 'content-manifest.json'));
    execFileSync('git', ['add', '-A'], {cwd: root});
    execFileSync('git', ['commit', '-qm', `remove ${missing.id}`], {cwd: root});
    const selected = fullEnglishProfile.content
      .filter(content => content.id !== missing.id)
      .map(content => `${content.sourcePath}/content-manifest.json`);
    assert.throws(() => run(root, {
      profile: fullEnglishProfile,
      contentManifests: selected,
    }), new RegExp(`${missing.id}|${missing.sourcePath}`, 'i'));
  }
});

test('validates manifest site, plugin, legacyPath, and inventory schema against its content root', () => {
  const cases = [
    ['site', {site: 'zh-CN'}],
    ['plugin', {plugin: 'reference'}],
    ['legacyPath', {source: {repository: 'zdoc', legacyPath: '../docs', commit: 'a'.repeat(40), treeId: 'b'.repeat(40)}}],
    ['inventory', {inventory: {trackedFileCount: -1, gitLsTreeSha256: 'bad'}}],
  ];
  for (const [label, overrides] of cases) {
    const root = fixture();
    commitFullManifests(root);
    write(root, 'content/en/guides/content-manifest.json', contentManifest('default', 'docs', overrides));
    assert.throws(() => run(root, {
      profile: fullEnglishProfile,
      contentManifests: fullEnglishProfile.content.map(
        content => `${content.sourcePath}/content-manifest.json`,
      ),
    }), new RegExp(label, 'i'));
  }
});

test('strictly validates a JSON-safe complete site profile before hashing it', () => {
  const root = fixture();
  assert.throws(() => run(root, {profile: {id: 'en'}}), /required|invalid/i);
  assert.throws(() => run(root, {profile: {...profile, unknown: true}}), /unrecognized|unknown/i);
  assert.throws(() => run(root, {profile: {...profile, title: undefined}}), /undefined|JSON-safe/i);
  assert.throws(() => run(root, {profile: {...profile, title() { return 'Docs'; }}}), /function|JSON-safe/i);
  assert.throws(() => run(root, {profile: {...profile, title: Symbol('Docs')}}), /symbol|JSON-safe/i);
  assert.throws(() => run(root, {profile: {...profile, title: 1n}}), /bigint|JSON-safe/i);
  assert.throws(() => run(root, {profile: {...profile, title: new Date()}}), /non-plain|JSON-safe/i);
  const cyclic = {...profile};
  cyclic.self = cyclic;
  assert.throws(() => run(root, {profile: cyclic}), /cycle|JSON-safe/i);
});

test('rejects artifact paths that collide after route normalization', () => {
  const root = fixture();
  write(root, 'build/en/foo.html', '<html>flat</html>');
  write(root, 'build/en/foo/index.html', '<html>index</html>');
  assert.throws(() => run(root), /route collision.*foo\.html.*foo\/index\.html|route collision.*foo\/index\.html.*foo\.html/i);
});

test('truthfully records a dirty working tree without timestamps', () => {
  const root = fixture();
  fs.appendFileSync(path.join(root, 'tracked.txt'), 'dirty\n');
  const {manifest} = run(root);
  assert.equal(manifest.workingTree, 'dirty');
  assert.equal(JSON.stringify(manifest).includes('timestamp'), false);
});

test('external container snapshots are explicit, fail closed, and do not require Git metadata', () => {
  const root = fixture();
  write(root, 'deploy/contracts/localization-inputs.inventory.json', JSON.stringify({
    schemaVersion: 1,
    paths: [
      '.translation-cache/ja-JP.json',
      'generated/en/sidebars/guides.sidebar.js',
      'generated/zh-CN/sidebars/tools.sidebar.js',
      'i18n/ja-JP/docusaurus-plugin-content-docs/current/home.md',
    ],
  }));
  fs.rmSync(path.join(root, '.git'), {recursive: true});

  assert.throws(() => run(root), /git|snapshot|provenance commit/i);
  assert.throws(() => run(root, {
    environment: {ZDOC_PROVENANCE_WORKTREE: 'external-snapshot'},
  }), /commit|40|sha/i);
  assert.throws(() => run(root, {
    environment: {
      ZDOC_PROVENANCE_COMMIT: 'not-a-sha',
      ZDOC_PROVENANCE_WORKTREE: 'external-snapshot',
    },
  }), /commit|40|sha/i);
  assert.throws(() => run(root, {
    environment: {
      ZDOC_PROVENANCE_COMMIT: 'd'.repeat(40),
      ZDOC_PROVENANCE_WORKTREE: 'clean',
    },
  }), /external-snapshot|worktree|mode/i);
  assert.throws(() => run(root, {
    contentManifests: undefined,
    environment: {
      ZDOC_PROVENANCE_COMMIT: 'd'.repeat(40),
      ZDOC_PROVENANCE_WORKTREE: 'external-snapshot',
    },
  }), /tracked.*inventory|inventory.*required/i);

  const result = run(root, {
    contentManifests: undefined,
    environment: {
      CI: 'true',
      ZDOC_PROVENANCE_COMMIT: 'd'.repeat(40),
      ZDOC_PROVENANCE_WORKTREE: 'external-snapshot',
      ZDOC_PROVENANCE_TRACKED_INPUTS: 'deploy/contracts/localization-inputs.inventory.json',
    },
  });
  assert.equal(result.manifest.commit, 'd'.repeat(40));
  assert.equal(result.manifest.workingTree, 'external-snapshot');
  assert.equal(result.manifest.localizationInputs.candidateWorkspace, undefined);
  assert.equal(result.manifest.contentManifests.mode, 'profile-declared');
  assert.deepEqual(result.manifest.contentManifests.records.map(record => record.path), [
    'content/en/guides/content-manifest.json',
  ]);
});

test('Docker-context snapshots reject untracked Japanese inputs', () => {
  const root = fixture();
  write(root, 'deploy/contracts/localization-inputs.inventory.json', JSON.stringify({
    schemaVersion: 1,
    paths: [
      '.translation-cache/ja-JP.json',
      'generated/en/sidebars/guides.sidebar.js',
      'generated/zh-CN/sidebars/tools.sidebar.js',
      'i18n/ja-JP/docusaurus-plugin-content-docs/current/home.md',
    ],
  }));
  fs.rmSync(path.join(root, '.git'), {recursive: true});
  const environment = {
    ZDOC_PROVENANCE_COMMIT: 'd'.repeat(40),
    ZDOC_PROVENANCE_WORKTREE: 'external-snapshot',
    ZDOC_PROVENANCE_TRACKED_INPUTS: 'deploy/contracts/localization-inputs.inventory.json',
  };

  write(root, 'i18n/ja-JP/untracked.md', '# untracked\n');
  assert.throws(() => run(root, {contentManifests: undefined, environment}), /localization input must be tracked.*untracked\.md/i);
  fs.rmSync(path.join(root, 'i18n/ja-JP/untracked.md'));
});

test('rejects wrong sites, escaped paths, symlinks, and missing required inputs', () => {
  const root = fixture();
  assert.throws(() => run(root, {site: 'zh-CN'}), /profile.*site|site.*profile/i);
  assert.throws(() => run(root, {buildDirectory: path.dirname(root)}), /build.*build\/en|confined/i);
  assert.throws(() => run(root, {contentManifests: ['../outside.json']}), /repository|escape|relative/i);
  assert.throws(() => run(root, {contentManifests: ['content/en/missing.json']}), /missing/i);
  fs.symlinkSync(path.join(root, 'tracked.txt'), path.join(root, 'build/en/link'));
  assert.throws(() => run(root), /symbolic link/i);
});

test('rejects a symlinked build parent without writing outside the repository', () => {
  const root = fixture();
  const outside = fs.mkdtempSync(path.join(os.tmpdir(), 'outside-build-'));
  fs.rmSync(path.join(root, 'build'), {recursive: true});
  fs.symlinkSync(outside, path.join(root, 'build'));
  fs.mkdirSync(path.join(outside, 'en'));
  assert.throws(() => run(root), /symbolic link/i);
  assert.equal(fs.existsSync(path.join(outside, 'en/build-provenance.json')), false);
});

test('rejects a tracked manifest whose parent directory is replaced by a symlink', () => {
  const root = fixture();
  const outside = fs.mkdtempSync(path.join(os.tmpdir(), 'outside-manifest-'));
  write(outside, 'content-manifest.json', '{"outside":true}\n');
  fs.rmSync(path.join(root, 'content/en/guides'), {recursive: true});
  fs.symlinkSync(outside, path.join(root, 'content/en/guides'));
  assert.throws(() => run(root), /symbolic link/i);
});

test('atomically replaces an existing hardlink without mutating its victim', () => {
  const root = fixture();
  const victim = path.join(root, 'victim.txt');
  const output = path.join(root, 'build/en/build-provenance.json');
  fs.writeFileSync(victim, 'victim-bytes');
  fs.linkSync(victim, output);
  const victimBefore = fs.statSync(victim);

  run(root);

  const victimAfter = fs.statSync(victim);
  const outputAfter = fs.statSync(output);
  assert.equal(fs.readFileSync(victim, 'utf8'), 'victim-bytes');
  assert.equal(victimAfter.ino, victimBefore.ino);
  assert.notEqual(outputAfter.ino, victimAfter.ino);
  assert.equal(outputAfter.mode & 0o777, 0o644);
  assert.equal(fs.lstatSync(output).isFile(), true);
});

test('atomically replaces existing symlink and FIFO outputs without opening their targets', () => {
  for (const outputKind of ['symlink', 'fifo']) {
    const root = fixture();
    const victim = path.join(root, 'victim.txt');
    const output = path.join(root, 'build/en/build-provenance.json');
    fs.writeFileSync(victim, 'victim-bytes');
    if (outputKind === 'symlink') fs.symlinkSync(victim, output);
    else execFileSync('mkfifo', [output]);

    run(root);

    assert.equal(fs.readFileSync(victim, 'utf8'), 'victim-bytes');
    assert.equal(fs.lstatSync(output).isFile(), true);
  }
});

test('does not replace a provenance directory and cleans its temporary file', () => {
  const root = fixture();
  const output = path.join(root, 'build/en/build-provenance.json');
  fs.mkdirSync(output);
  assert.throws(() => run(root), /directory|rename|EISDIR|ENOTDIR/i);
  assert.equal(fs.lstatSync(output).isDirectory(), true);
  assert.deepEqual(
    fs.readdirSync(path.join(root, 'build/en')).filter(name => name.includes('build-provenance') && name.endsWith('.tmp')),
    [],
  );
});
