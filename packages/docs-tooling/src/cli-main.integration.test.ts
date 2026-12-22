// @vitest-environment node
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync, mkdtempSync, mkdirSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';

import {describe, expect, it} from 'vitest';

import {resolveManualPublication} from './manuals/registry.ts';
import {ownedTreeCommit} from './publication/atomicReplace.ts';
import {createPublicationDiagnostics, publicationOwnedTargets, writePublicationAnchor, writePublicationDiagnostics} from './publication/diagnostics.ts';

const cliMain = path.resolve(import.meta.dirname, 'cli-main.ts');

function temporaryRoot(): string {
  return mkdtempSync(path.join(tmpdir(), 'docs-tooling-cli-main-'));
}

function writeJson(repositoryRoot: string, relativePath: string, value: unknown): void {
  const absolutePath = path.join(repositoryRoot, relativePath);
  mkdirSync(path.dirname(absolutePath), {recursive: true});
  writeFileSync(absolutePath, `${JSON.stringify(value, null, 2)}\n`);
}

function initGitRepository(repositoryRoot: string): void {
  spawnSync('git', ['init'], {cwd: repositoryRoot, encoding: 'utf8'});
  spawnSync('git', ['config', 'user.email', 'docs@example.com'], {cwd: repositoryRoot, encoding: 'utf8'});
  spawnSync('git', ['config', 'user.name', 'Docs Bot'], {cwd: repositoryRoot, encoding: 'utf8'});
}

function commitGitRepository(repositoryRoot: string, message: string): void {
  spawnSync('git', ['add', '.'], {cwd: repositoryRoot, encoding: 'utf8'});
  spawnSync('git', ['commit', '-m', message], {cwd: repositoryRoot, encoding: 'utf8'});
}

function runCli(repositoryRoot: string, args: string[]) {
  return spawnSync(process.execPath, ['--experimental-strip-types', cliMain, ...args], {
    cwd: repositoryRoot,
    encoding: 'utf8',
    env: process.env,
  });
}

function revisionInventory(group: string, records: unknown[] = []) {
  return {
    schemaVersion: 1,
    group,
    complete: true,
    generatedAt: '2026-07-28T00:00:00.000Z',
    sourceRunId: 'baseline-run',
    records,
  };
}

function seedReferenceSidebars(repositoryRoot: string, groups: readonly string[]): void {
  for (const group of groups) {
    if (group === 'guides') continue;
    const sidebar = group === 'rest' ? 'restful' : group;
    const absolutePath = path.join(repositoryRoot, 'generated/en/sidebars', `${sidebar}.sidebar.js`);
    mkdirSync(path.dirname(absolutePath), {recursive: true});
    writeFileSync(absolutePath, 'module.exports = []\n');
  }
}

function seedJapaneseReferenceFixture(repositoryRoot: string): void {
  initGitRepository(repositoryRoot);
  const sourceFiles = [
    ['content/en/byoc/tutorials/home.md', '# English byoc home\n', 'guides'],
    ['content/en/guides/tutorials/home.md', '# English guides home\n', 'guides'],
    ['content/en/reference/api/python/page.md', '# English reference page\n', 'python'],
  ] as const;
  for (const [relativePath, contents] of sourceFiles) {
    mkdirSync(path.dirname(path.join(repositoryRoot, relativePath)), {recursive: true});
    writeFileSync(path.join(repositoryRoot, relativePath), contents);
  }
  commitGitRepository(repositoryRoot, 'seed japanese reference sources');
  const sourceCommit = spawnSync('git', ['rev-parse', 'HEAD'], {cwd: repositoryRoot, encoding: 'utf8'}).stdout.trim();
  writeJson(repositoryRoot, 'generated/en/manifests/reference.json', {
    schemaVersion: 1,
    sourceCommit,
    records: [{
      manual: 'python',
      sourcePath: 'content/en/reference/api/python/page.md',
      sourceHash: createHash('sha256').update('# English reference page\n').digest('hex'),
    }],
  });
  const translations = [
    ['content/en/byoc/tutorials/home.md', 'i18n/ja-JP/docusaurus-plugin-content-docs-byoc/current/tutorials/home.md', '# Japanese byoc home\n', 'guides'],
    ['content/en/guides/tutorials/home.md', 'i18n/ja-JP/docusaurus-plugin-content-docs/current/tutorials/home.md', '# Japanese guides home\n', 'guides'],
    ['content/en/reference/api/python/page.md', 'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/api/python/page.md', '# Japanese reference page\n', 'python'],
  ] as const;
  for (const [, targetPath, contents] of translations) {
    mkdirSync(path.dirname(path.join(repositoryRoot, targetPath)), {recursive: true});
    writeFileSync(path.join(repositoryRoot, targetPath), contents);
  }
  writeJson(repositoryRoot, 'generated/ja-JP/manifests/reference-translations.json', {
    schemaVersion: 1,
    records: translations.map(([sourcePath, targetPath, contents, manual]) => ({
      manual,
      sourcePath,
      targetPath,
      sourceCommit,
      sourceHash: createHash('sha256').update(readFileSync(path.join(repositoryRoot, sourcePath))).digest('hex'),
      targetHash: createHash('sha256').update(contents).digest('hex'),
      status: 'translated',
    })),
  });
}

const revisionRecord = (canonicalToken: string, revisionId = '1') => ({
  canonicalToken,
  title: `Title ${canonicalToken}`,
  contentPath: `content/${canonicalToken}.md`,
  objectToken: `object-${canonicalToken}`,
  parentToken: 'parent',
  revisionId,
  objectEditTime: '1785254400',
});

const sourceRecord = (docToken: string, revisionId = '1', fetchError?: string) => ({
  doc_token: docToken,
  title: `Title ${docToken}`,
  output_paths: [`content/${docToken}.md`],
  node_metadata: {
    obj_token: `object-${docToken}`,
    parent_node_token: 'parent',
    revision_id: revisionId,
    obj_edit_time: '1785254400',
    ...(fetchError ? {fetch_error: fetchError} : {}),
  },
});

function revisionBuildArgs(group: string, extra: string[] = []): string[] {
  return [
    'revision-inventory', 'build', '--group', group,
    '--baseline', `generated/en/manifests/lark-revisions/${group}.json`,
    '--output', `generated/en/manifests/lark-revisions/${group}.json`,
    '--report-dir', 'tmp/revision-reports',
    '--source-run-id', 'candidate-run',
    '--generated-at', '2026-07-29T12:00:00.000Z',
    ...extra,
  ];
}

it('requires matching shared receipts and accounts for Feishu ownership release without a page retirement', () => {
  const root = temporaryRoot();
  try {
    const sha = 'a'.repeat(64), commit = 'b'.repeat(40);
    const receiptPath = 'generated/en/manifests/shared-pages/guides/example.json';
    const outputPath = 'content/en/guides/tutorials/example.md';
    const shared = {record_id: 'rec', slug: 'example', placement_type: 'canonical', source_kind: 'shared-page', doc_token: null,
      doc_link: 'https://github.com/zilliztech/zdoc/tree/master/shared-docs/guides/pages/example',
      shared_page: {group: 'guides', page: 'example', inputs_sha256: sha, record: receiptPath},
      source_file: null, source_hash: null, node_metadata: null, outgoing_tokens: [], output_paths: [outputPath]};
    writeJson(root, 'snapshot.json', {records: [shared]});
    writeJson(root, 'generated/en/manifests/lark-revisions/guides.json', revisionInventory('guides', [{
      canonicalToken: 'old', title: 'Example', contentPath: outputPath, objectToken: 'obj', parentToken: null, revisionId: '1', objectEditTime: null,
    }]));
    const args = revisionBuildArgs('guides', ['--snapshot', 'snapshot.json']);
    const missing = runCli(root, args);
    expect(missing.status).not.toBe(0);
    expect(missing.stderr).toMatch(/shared receipt/i);
    const bytes = '---\ntoken: shared-example\n---\nShared\n';
    mkdirSync(path.dirname(path.join(root, outputPath)), {recursive: true});
    writeFileSync(path.join(root, outputPath), bytes);
    const navigation = {navigationRecords: [{record_id: 'rec', table_id: 'table', slug: 'example', doc_link: shared.doc_link, source_kind: 'shared-page', shared_page: {group: 'guides', page: 'example'}}], tableDigests: {}};
    const receipt = {schema_version: 1, page: 'example', token: 'shared-example', inputs: {
      milvus_docs: {repository: 'milvus-io/milvus-docs', current: commit, next: commit, files: []},
      zdoc: {repository: 'zilliztech/zdoc', commit, files: []}, dev: {commit, files: []},
      fetch: {navigation, image_base_url: 'https://images.example.com'}, tools: {zdoc: commit, md2md: '1.3.0'}, images: [],
    }, outputs: [{manual: 'guides', path: outputPath, sha256: createHash('sha256').update(bytes).digest('hex')}], channel: null, notes: []};
    shared.shared_page.inputs_sha256 = createHash('sha256').update(JSON.stringify({...receipt.inputs, fetch: {...receipt.inputs.fetch, navigation: createHash('sha256').update(JSON.stringify(navigation)).digest('hex')}})).digest('hex');
    writeJson(root, 'snapshot.json', {records: [shared]});
    writeJson(root, receiptPath, receipt);
    const result = runCli(root, args);
    expect(result.status, result.stderr).toBe(0);
    const report = JSON.parse(readFileSync(path.join(root, 'tmp/revision-reports/guides.json'), 'utf8'));
    expect(report.changes).toMatchObject([{type: 'no_longer_feishu_owned', canonicalToken: 'old'}]);
    expect(report.authoritativeReplacements).toEqual([]);
    expect(report.sharedSources).toMatchObject([{recordId: 'rec', page: 'example', receiptPath}]);
    writeJson(root, 'snapshot.json', {records: [{...shared, output_paths: ['content/en/guides/tutorials/wrong.md']}]});
    expect(runCli(root, args).status).not.toBe(0);
  } finally { rmSync(root, {recursive: true, force: true}); }
});

function prepareChineseStage(repositoryRoot: string): void {
  const stage = 'tmp/docs-tooling/zh-CN/python';
  const resolved = resolveManualPublication('python', 'zh-CN');
  const output = path.join(repositoryRoot, stage, resolved.publication.outputDir);
  const sidebar = path.join(repositoryRoot, stage, resolved.publication.sidebarPath);
  mkdirSync(output, {recursive: true});
  writeFileSync(path.join(output, 'page.md'), '# staged\n');
  mkdirSync(path.dirname(sidebar), {recursive: true});
  writeFileSync(sidebar, 'module.exports = []\n');
  const identity = {site: 'zh-CN' as const, manual: 'python', stage, publication: resolved.publication, sourceChain: resolved.sourceChain};
  const diagnostics = createPublicationDiagnostics(identity, ownedTreeCommit(repositoryRoot, publicationOwnedTargets('zh-CN', resolved.publication)));
  writePublicationDiagnostics(repositoryRoot, path.join(repositoryRoot, stage), diagnostics);
  writePublicationAnchor(repositoryRoot, identity, diagnostics);
}

function run(repositoryRoot: string, provider?: string) {
  return spawnSync(process.execPath, [
    '--experimental-strip-types', cliMain,
    'validate', '--manual', 'python', '--group', 'python', '--site', 'zh-CN', '--stage', 'tmp/docs-tooling/zh-CN/python',
  ], {
    cwd: repositoryRoot,
    encoding: 'utf8',
    env: {
      ...process.env,
      DOCS_TOOLING_ALIYUN_VALIDATOR_PROVIDER: provider ?? '',
    },
  });
}

describe('docs-tooling executable composition root', () => {
  it('reports pinned feature impact as JSON and rejects incomplete or unknown flags', () => {
    const root = temporaryRoot();
    try {
      initGitRepository(root);
      const head = () => spawnSync('git', ['rev-parse', 'HEAD'], {cwd: root, encoding: 'utf8'}).stdout.trim();
      const feature = {id: 'sample', summary: 'Sample', sites: ['en']};
      writeJson(root, 'releases/features/sample.yaml', {...feature, stage: 'next'});
      commitGitRepository(root, 'preview');
      const base = head();
      writeJson(root, 'releases/features/sample.yaml', {...feature, stage: 'current'});
      commitGitRepository(root, 'release');
      const args = ['features', 'impact', '--base', base, '--head', head()];
      const result = runCli(root, args);
      expect(result.status, result.stderr).toBe(0);
      expect(JSON.parse(result.stdout)).toMatchObject({base, head: head(), featureIds: ['sample'], experiment: 'full'});
      for (const [flags, error] of [
        [args.slice(0, -2), '--head is required'],
        [[...args, '--unexpected'], 'Unknown features impact option'],
      ] as const) {
        const invalid = runCli(root, [...flags]);
        expect(invalid.status).not.toBe(0);
        expect(invalid.stderr).toContain(error);
      }
    } finally {
      rmSync(root, {recursive: true, force: true});
    }
  }, 30000);

  it('preflights the Chinese publication validator while leaving English provider-free', () => {
    const repositoryRoot = temporaryRoot();
    mkdirSync(path.join(repositoryRoot, 'providers'), {recursive: true});
    writeFileSync(path.join(repositoryRoot, 'providers/validator.mjs'), [
      'export function createAliyunOssValidator() {',
      "  if (!process.env.IMAGE_BED_URL) throw new Error('IMAGE_BED_URL is required');",
      '  return {validatePublication: async () => {}};',
      '}',
      '',
    ].join('\n'));

    const chinese = spawnSync(process.execPath, [
      '--experimental-strip-types', cliMain, 'validate-publication-provider', '--site', 'zh-CN',
    ], {
      cwd: repositoryRoot,
      encoding: 'utf8',
      env: {
        ...process.env,
        DOCS_TOOLING_ALIYUN_VALIDATOR_PROVIDER: 'providers/validator.mjs',
        IMAGE_BED_URL: 'https://docs-images.oss-cn-hangzhou.aliyuncs.com',
        OSS_ACCESS_KEY_ID: 'test-id',
        OSS_ACCESS_KEY_SECRET: 'test-secret',
        OSS_REGION: 'oss-cn-hangzhou',
        OSS_BUCKET: 'test-bucket',
        OSS_ENDPOINT: 'https://oss-cn-hangzhou.aliyuncs.com',
      },
    });
    expect(chinese.status, chinese.stderr || chinese.stdout).toBe(0);
    expect(chinese.stdout).toMatch(/Chinese publication validator is ready/i);

    const english = runCli(repositoryRoot, ['validate-publication-provider', '--site', 'en']);
    expect(english.status, english.stderr || english.stdout).toBe(0);
    expect(english.stdout).toMatch(/does not require/i);
  });

  it('validates Japanese Reference provenance through the manifest-backed path', () => {
    const repositoryRoot = temporaryRoot();
    seedJapaneseReferenceFixture(repositoryRoot);

    const result = spawnSync(process.execPath, [
      '--experimental-strip-types', cliMain,
      'validate-reference', '--site', 'ja-JP',
    ], {
      cwd: repositoryRoot,
      encoding: 'utf8',
      env: process.env,
    });

    expect(result.status, result.stderr || result.stdout).toBe(0);
    expect(result.stderr).toBe('');
  });

  it('batches gitCommitSnapshot across >64 unique blobs, duplicate OIDs, and empty files', () => {
    const repositoryRoot = temporaryRoot();
    initGitRepository(repositoryRoot);
    const refEntries: Array<readonly [string, string]> = [
      ['content/en/reference/api/python/empty.md', ''],
      ['content/en/reference/api/python/dup-a.md', '# Shared identical body\n'],
      ['content/en/reference/api/python/dup-b.md', '# Shared identical body\n'],
    ];
    for (let index = 0; index < 70; index += 1) {
      refEntries.push([`content/en/reference/api/python/page-${String(index).padStart(3, '0')}.md`, `# Page ${index}\n`]);
    }
    // Reference manifests are validated in canonical (manual, sourcePath) order.
    refEntries.sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0));
    const homeEntries: Array<readonly [string, string]> = [
      ['content/en/byoc/tutorials/home.md', '# English byoc home\n'],
      ['content/en/guides/tutorials/home.md', '# English guides home\n'],
    ];
    for (const [relativePath, contents] of [...homeEntries, ...refEntries]) {
      mkdirSync(path.dirname(path.join(repositoryRoot, relativePath)), {recursive: true});
      writeFileSync(path.join(repositoryRoot, relativePath), contents);
    }
    commitGitRepository(repositoryRoot, 'seed multi-batch reference sources');
    const sourceCommit = spawnSync('git', ['rev-parse', 'HEAD'], {cwd: repositoryRoot, encoding: 'utf8'}).stdout.trim();
    writeJson(repositoryRoot, 'generated/en/manifests/reference.json', {
      schemaVersion: 1,
      sourceCommit,
      records: refEntries.map(([sourcePath, contents]) => ({
        manual: 'python',
        sourcePath,
        sourceHash: createHash('sha256').update(contents).digest('hex'),
      })),
    });
    const translationEntries: Array<readonly [string, string, string, string]> = [
      ['content/en/byoc/tutorials/home.md', 'i18n/ja-JP/docusaurus-plugin-content-docs-byoc/current/tutorials/home.md', '# JA byoc home\n', 'guides'],
      ['content/en/guides/tutorials/home.md', 'i18n/ja-JP/docusaurus-plugin-content-docs/current/tutorials/home.md', '# JA guides home\n', 'guides'],
      ...refEntries.map(([sourcePath, contents]): readonly [string, string, string, string] => [
        sourcePath,
        sourcePath.replace('content/en/reference/', 'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/'),
        `# JA translation\n${contents}`,
        'python',
      ]),
    ];
    for (const [, targetPath, contents] of translationEntries) {
      mkdirSync(path.dirname(path.join(repositoryRoot, targetPath)), {recursive: true});
      writeFileSync(path.join(repositoryRoot, targetPath), contents);
    }
    writeJson(repositoryRoot, 'generated/ja-JP/manifests/reference-translations.json', {
      schemaVersion: 1,
      records: translationEntries.map(([sourcePath, targetPath, contents, manual]) => ({
        manual,
        sourcePath,
        targetPath,
        sourceCommit,
        sourceHash: createHash('sha256').update(readFileSync(path.join(repositoryRoot, sourcePath))).digest('hex'),
        targetHash: createHash('sha256').update(contents).digest('hex'),
        status: 'translated',
      })),
    });

    const result = spawnSync(process.execPath, [
      '--experimental-strip-types', cliMain,
      'validate-reference', '--site', 'ja-JP',
    ], {
      cwd: repositoryRoot,
      encoding: 'utf8',
      env: process.env,
    });

    expect(result.status, result.stderr || result.stdout).toBe(0);
    expect(result.stderr).toBe('');
  });

  it('fails Chinese publication preflight before fetch when OSS storage is incomplete', () => {
    const repositoryRoot = temporaryRoot();
    mkdirSync(path.join(repositoryRoot, 'providers'), {recursive: true});
    writeFileSync(path.join(repositoryRoot, 'providers/validator.mjs'), 'export function createAliyunOssValidator() { return {validatePublication: async () => {}}; }\n');
    const result = spawnSync(process.execPath, [
      '--experimental-strip-types', cliMain, 'validate-publication-provider', '--site', 'zh-CN',
    ], {
      cwd: repositoryRoot,
      encoding: 'utf8',
      env: {
        ...process.env,
        DOCS_TOOLING_ALIYUN_VALIDATOR_PROVIDER: 'providers/validator.mjs',
        IMAGE_BED_URL: 'https://zdoc-images.s3.us-west-2.amazonaws.com',
        OSS_ACCESS_KEY_ID: '',
        OSS_ACCESS_KEY_SECRET: '',
        OSS_REGION: '',
        OSS_BUCKET: '',
        OSS_ENDPOINT: '',
      },
    });
    expect(result.status).not.toBe(0);
    expect(result.stderr).toMatch(/OSS_ACCESS_KEY_ID|Aliyun OSS storage/i);
  });

  it('uses only the declared Node 22.6 runtime surface for revision inventory loading', () => {
    const source = readFileSync(cliMain, 'utf8');
    expect(source).not.toMatch(/stripTypeScriptTypes/u);
  });

  it('builds an updated revision inventory and deterministic JSON and Markdown reports', () => {
    const repositoryRoot = temporaryRoot();
    writeJson(repositoryRoot, 'generated/en/manifests/lark-revisions/guides.json', revisionInventory('guides', [revisionRecord('a')]));
    writeJson(repositoryRoot, 'tmp/snapshots/guides.json', {records: [sourceRecord('a', '2'), sourceRecord('b')]});

    const result = runCli(repositoryRoot, revisionBuildArgs('guides', ['--snapshot', 'tmp/snapshots/guides.json']));

    expect(result.status, result.stderr || result.stdout).toBe(0);
    expect(JSON.parse(readFileSync(path.join(repositoryRoot, 'generated/en/manifests/lark-revisions/guides.json'), 'utf8'))).toMatchObject({
      group: 'guides', complete: true, generatedAt: '2026-07-29T12:00:00.000Z', sourceRunId: 'candidate-run',
    });
    expect(JSON.parse(readFileSync(path.join(repositoryRoot, 'tmp/revision-reports/guides.json'), 'utf8'))).toMatchObject({
      group: 'guides',
      changes: [{type: 'updated', canonicalToken: 'a'}, {type: 'created', canonicalToken: 'b'}],
      editedToday: [{canonicalToken: 'a'}, {canonicalToken: 'b'}],
    });
    expect(readFileSync(path.join(repositoryRoot, 'tmp/revision-reports/guides.md'), 'utf8')).toContain('| updated | Title a | 1 | 2 |');
  });

  it('builds an initial inventory when the safe baseline path is absent', () => {
    const repositoryRoot = temporaryRoot();
    writeJson(repositoryRoot, 'tmp/snapshots/guides.json', {records: [sourceRecord('guide')]});

    const result = runCli(repositoryRoot, revisionBuildArgs('guides', ['--snapshot', 'tmp/snapshots/guides.json']));

    expect(result.status, result.stderr || result.stdout).toBe(0);
    expect(JSON.parse(readFileSync(path.join(repositoryRoot, 'tmp/revision-reports/guides.json'), 'utf8')).changes)
      .toMatchObject([{type: 'created', canonicalToken: 'guide'}]);
  });

  it('builds a complete empty REST inventory without snapshots', () => {
    const repositoryRoot = temporaryRoot();
    const result = runCli(repositoryRoot, revisionBuildArgs('rest'));

    expect(result.status, result.stderr || result.stdout).toBe(0);
    expect(JSON.parse(readFileSync(path.join(repositoryRoot, 'generated/en/manifests/lark-revisions/rest.json'), 'utf8')))
      .toMatchObject({group: 'rest', complete: true, records: []});
  });

  it('rejects snapshots for the deterministic empty REST inventory', () => {
    const repositoryRoot = temporaryRoot();
    writeJson(repositoryRoot, 'tmp/snapshots/rest.json', {records: [sourceRecord('unexpected')]});

    const result = runCli(repositoryRoot, revisionBuildArgs('rest', ['--snapshot', 'tmp/snapshots/rest.json']));

    expect(result.status).not.toBe(0);
    expect(result.stderr).toMatch(/rest.*snapshot|snapshot.*rest/i);
  });

  it('refuses to infer deletion from an incomplete snapshot candidate', () => {
    const repositoryRoot = temporaryRoot();
    // Guides remains the Lark-fetched publication group after the python
    // shared-docs migration, so snapshot-based deletion inference still applies.
    writeJson(repositoryRoot, 'generated/en/manifests/lark-revisions/guides.json', revisionInventory('guides', [revisionRecord('missing')]));
    writeJson(repositoryRoot, 'tmp/snapshots/guides.json', {records: [sourceRecord('failed', '1', 'rate limited')]});

    const result = runCli(repositoryRoot, revisionBuildArgs('guides', ['--snapshot', 'tmp/snapshots/guides.json']));

    expect(result.status).not.toBe(0);
    expect(result.stderr).toMatch(/incomplete.*deletion/i);
  });

  it.each(['java', 'python'])('rejects snapshots for a group whose sources migrated to shared-docs: %s', group => {
    const repositoryRoot = temporaryRoot();

    const result = runCli(repositoryRoot, revisionBuildArgs(group, ['--snapshot', `tmp/snapshots/${group}.json`]));

    expect(result.status).not.toBe(0);
    expect(result.stderr).toMatch(new RegExp(`${group}.*no Lark sources|no Lark sources.*${group}`, 'i'));
  });

  it.each([
    ['absolute snapshot', ['--snapshot', '/tmp/snapshot.json']],
    ['traversing baseline', ['--snapshot', 'tmp/snapshot.json', '--baseline', '../baseline.json']],
  ])('rejects an unsafe %s path', (_label, extra) => {
    const repositoryRoot = temporaryRoot();
    writeJson(repositoryRoot, 'tmp/snapshot.json', {records: []});
    const args = revisionBuildArgs('guides', extra);
    const result = runCli(repositoryRoot, args);
    expect(result.status).not.toBe(0);
    expect(result.stderr).toMatch(/unsafe|repository-relative/i);
  });

  it('rejects a symlinked snapshot path', () => {
    const repositoryRoot = temporaryRoot();
    writeJson(repositoryRoot, 'outside.json', {records: []});
    mkdirSync(path.join(repositoryRoot, 'tmp'), {recursive: true});
    symlinkSync(path.join(repositoryRoot, 'outside.json'), path.join(repositoryRoot, 'tmp/snapshot.json'));

    const result = runCli(repositoryRoot, revisionBuildArgs('guides', ['--snapshot', 'tmp/snapshot.json']));

    expect(result.status).not.toBe(0);
    expect(result.stderr).toMatch(/symlink/i);
  });

  it('validates all eight committed English revision inventories', () => {
    const repositoryRoot = temporaryRoot();
    const groups = ['guides', 'python', 'java', 'node', 'go', 'cli', 'cpp', 'rest'];
    for (const group of groups) {
      writeJson(repositoryRoot, `generated/en/manifests/lark-revisions/${group}.json`, revisionInventory(group));
    }
    seedReferenceSidebars(repositoryRoot, groups);

    const result = runCli(repositoryRoot, ['validate-revision-inventory', '--site', 'en']);

    expect(result.status, result.stderr || result.stdout).toBe(0);
    expect(result.stdout).toMatch(/validated/i);
  });

  it('skips a pinned-fragment generated manual even when its committed sidebar exists', () => {
    // The sync candidate materializes the Terraform sidebar during regeneration
    // (phase 1) before this validation runs, so sidebar absence cannot signal
    // "not yet fetched" for a manual that has no fetch unit and no receipt
    // pipeline at all.
    const repositoryRoot = temporaryRoot();
    const groups = ['guides', 'python', 'java', 'node', 'go', 'cli', 'rest'];
    for (const group of groups) {
      writeJson(repositoryRoot, `generated/en/manifests/lark-revisions/${group}.json`, revisionInventory(group));
    }
    seedReferenceSidebars(repositoryRoot, groups);
    writeFileSync(path.join(repositoryRoot, 'generated/en/sidebars/terraform.sidebar.js'), 'module.exports = []\n');
    // cloud-sdk P0 joins the same pinned-fragment class (design 15): a
    // committed sidebar with no fetch unit and no receipt pipeline. The
    // terraform-only skip predicate would demand a lark-revisions/cloud-sdk
    // inventory on the first sync candidate (#2147 replay).
    writeFileSync(path.join(repositoryRoot, 'generated/en/sidebars/cloud-sdk.sidebar.js'), 'module.exports = []\n');

    const result = runCli(repositoryRoot, ['validate-revision-inventory', '--site', 'en']);

    expect(result.status, result.stderr || result.stdout).toBe(0);
    expect(result.stdout).toMatch(/validated/i);
  });

  it.each([
    ['missing', undefined, /missing|does not exist/i],
    ['malformed', '{', /json|unexpected|property/i],
    ['wrong group', revisionInventory('java'), /group/i],
  ])('fails revision inventory validation for a %s file', (_kind, replacement, expected) => {
    const repositoryRoot = temporaryRoot();
    const groups = ['guides', 'python', 'java', 'node', 'go', 'cli', 'rest'];
    for (const group of groups) {
      writeJson(repositoryRoot, `generated/en/manifests/lark-revisions/${group}.json`, revisionInventory(group));
    }
    seedReferenceSidebars(repositoryRoot, groups);
    const target = path.join(repositoryRoot, 'generated/en/manifests/lark-revisions/python.json');
    if (replacement === undefined) {
      rmSync(target);
    } else if (typeof replacement === 'string') {
      writeFileSync(target, replacement);
    } else {
      writeFileSync(target, `${JSON.stringify(replacement)}\n`);
    }

    const result = runCli(repositoryRoot, ['validate-revision-inventory', '--site', 'en']);

    expect(result.status).not.toBe(0);
    expect(result.stderr).toMatch(expected);
  });

  it('rejects revision inventory validation for unsupported sites', () => {
    const result = runCli(temporaryRoot(), ['validate-revision-inventory', '--site', 'fr']);
    expect(result.status).not.toBe(0);
    expect(result.stderr).toMatch(/site.*en/i);
  });

  it('validates Chinese Guides publication file hashes for --site zh-CN', () => {
    const repositoryRoot = temporaryRoot();
    seedReferenceSidebars(repositoryRoot, ['guides']);
    for (const group of ['guides', 'python', 'java', 'node', 'go', 'cli', 'rest']) {
      writeJson(repositoryRoot, `generated/en/manifests/lark-revisions/${group}.json`, revisionInventory(group));
    }
    const file = 'content/zh-CN/guides/tutorials/a.md';
    mkdirSync(path.join(repositoryRoot, path.dirname(file)), {recursive: true});
    writeFileSync(path.join(repositoryRoot, file), '---\ntoken: DOCa\n---\npublished a\n');
    writeJson(repositoryRoot, 'generated/zh-CN/manifests/guides-source-publication.json', {
      schemaVersion: 1,
      site: 'zh-CN',
      group: 'guides',
      files: [file],
      records: [{path: file, sha256: createHash('sha256').update('---\ntoken: DOCa\n---\npublished a\n').digest('hex'), docToken: 'DOCa', revisionId: '2'}],
    });
    const valid = runCli(repositoryRoot, ['validate-revision-inventory', '--site', 'zh-CN']);
    expect(valid.status).toBe(0);
    expect(valid.stderr).toBe('');

    writeFileSync(path.join(repositoryRoot, file), 'tampered a\n');
    const tampered = runCli(repositoryRoot, ['validate-revision-inventory', '--site', 'zh-CN']);
    expect(tampered.status).not.toBe(0);
    expect(tampered.stderr).toMatch(/hash mismatch: content\/zh-CN\/guides\/tutorials\/a\.md/);
  });

  it('rejects a Chinese Guides manifest whose Feishu token does not match published frontmatter', () => {
    const repositoryRoot = temporaryRoot();
    seedReferenceSidebars(repositoryRoot, ['guides']);
    for (const group of ['guides', 'python', 'java', 'node', 'go', 'cli', 'rest']) {
      writeJson(repositoryRoot, `generated/en/manifests/lark-revisions/${group}.json`, revisionInventory(group));
    }
    const file = 'content/zh-CN/guides/tutorials/a.md';
    const contents = '---\ntoken: DOCactual\n---\npublished a\n';
    mkdirSync(path.join(repositoryRoot, path.dirname(file)), {recursive: true});
    writeFileSync(path.join(repositoryRoot, file), contents);
    writeJson(repositoryRoot, 'generated/zh-CN/manifests/guides-source-publication.json', {
      schemaVersion: 1,
      site: 'zh-CN',
      group: 'guides',
      files: [file],
      records: [{path: file, sha256: createHash('sha256').update(contents).digest('hex'), docToken: 'DOCwrong', revisionId: '2'}],
    });

    const result = runCli(repositoryRoot, ['validate-revision-inventory', '--site', 'zh-CN']);
    expect(result.status).not.toBe(0);
    expect(result.stderr).toMatch(/doc token mismatch: content\/zh-CN\/guides\/tutorials\/a\.md/);
  });

  it('accepts a legacy 4-key Chinese Guides manifest for --site zh-CN validation', () => {
    const repositoryRoot = temporaryRoot();
    seedReferenceSidebars(repositoryRoot, ['guides']);
    for (const group of ['guides', 'python', 'java', 'node', 'go', 'cli', 'rest']) {
      writeJson(repositoryRoot, `generated/en/manifests/lark-revisions/${group}.json`, revisionInventory(group));
    }
    const file = 'content/zh-CN/guides/tutorials/a.md';
    mkdirSync(path.join(repositoryRoot, path.dirname(file)), {recursive: true});
    writeFileSync(path.join(repositoryRoot, file), 'legacy a\n');
    writeJson(repositoryRoot, 'generated/zh-CN/manifests/guides-source-publication.json', {
      schemaVersion: 1,
      site: 'zh-CN',
      group: 'guides',
      files: [file],
    });
    const valid = runCli(repositoryRoot, ['validate-revision-inventory', '--site', 'zh-CN']);
    expect(valid.status).toBe(0);
    expect(valid.stderr).toBe('');
  });

  it('writes site-qualified Guides source configuration for workflows', () => {
    const repositoryRoot = temporaryRoot();
    const output = path.join(repositoryRoot, 'github-output');
    const result = runCli(repositoryRoot, ['guides-source-config', '--site', 'zh-CN', '--github-output', output]);
    expect(result.status, result.stderr || result.stdout).toBe(0);
    expect(readFileSync(output, 'utf8')).toBe([
      'site=zh-CN',
      'root_token=XyeFwdx6kiK9A6kq3yIcLNdEnDd',
      'source_dir=packages/docs-tooling/src/lark/meta/sources/guides-zh-CN',
      'snapshot_path=packages/docs-tooling/src/lark/meta/snapshots/guides-zh-CN-uat-last-success.json',
      'source_manifest_path=packages/docs-tooling/src/lark/meta/source-cache/guides-zh-CN-manifest.json',
      'media_manifest_path=packages/docs-tooling/src/lark/meta/media-cache/guides-zh-CN.json',
      'assembly_descriptor_path=packages/docs-tooling/src/lark/meta/assembly/guides-zh-CN.json',
      '',
    ].join('\n'));
  });

  it('routes publish-group through the typed site-aware registry', () => {
    const repositoryRoot = temporaryRoot();
    const result = spawnSync(process.execPath, [
      '--experimental-strip-types', cliMain,
      'publish-group', '--site', 'zh-CN', '--group', 'tools', '--stage', 'fetch',
    ], {cwd: repositoryRoot, encoding: 'utf8', env: process.env});

    expect(result.status).not.toBe(0);
    expect(result.stderr).toMatch(/Agent-produced Chinese Tools/i);
    expect(result.stderr).not.toMatch(/Unknown command/i);
  });

  it('loads the configured repository-local validator provider for Chinese validation', () => {
    const repositoryRoot = temporaryRoot();
    prepareChineseStage(repositoryRoot);
    mkdirSync(path.join(repositoryRoot, 'providers'), {recursive: true});
    writeFileSync(path.join(repositoryRoot, 'providers/validator.mjs'), [
      'export function createAliyunOssValidator() {',
      '  return { async validatePublication(root, context) {',
      "    if (!root.endsWith('tmp/docs-tooling/zh-CN/python') || context.publicationRoot !== root) throw new Error('provider received an invalid publication root');",
      '  }};',
      '}',
      '',
    ].join('\n'));

    const result = run(repositoryRoot, 'providers/validator.mjs');

    expect(result.status, result.stderr || result.stdout).toBe(0);
    expect(readFileSync(path.join(repositoryRoot, 'tmp/docs-tooling/zh-CN/python/content/zh-CN/reference/api/python/python/page.md'), 'utf8')).toBe('# staged\n');
  });

  it.each([
    ['missing', undefined, /explicit Aliyun OSS validator injection/i],
    ['unsafe', '../validator.mjs', /unsafe|repository-relative/i],
    ['malformed', 'providers/malformed.mjs', /createAliyunOssValidator|factory/i],
  ])('fails closed for a %s production validator provider', (kind, provider, expected) => {
    const repositoryRoot = temporaryRoot();
    prepareChineseStage(repositoryRoot);
    if (kind === 'malformed') {
      mkdirSync(path.join(repositoryRoot, 'providers'), {recursive: true});
      writeFileSync(path.join(repositoryRoot, 'providers/malformed.mjs'), 'export const createAliyunOssValidator = 1;\n');
    }

    const result = run(repositoryRoot, provider);

    expect(result.status).not.toBe(0);
    expect(result.stderr).toMatch(expected);
  });

  it('rejects a symlinked validator provider', () => {
    const repositoryRoot = temporaryRoot();
    prepareChineseStage(repositoryRoot);
    const outside = path.join(repositoryRoot, 'outside.mjs');
    writeFileSync(outside, 'export function createAliyunOssValidator() { return {validatePublication: async () => {}}; }\n');
    mkdirSync(path.join(repositoryRoot, 'providers'), {recursive: true});
    symlinkSync(outside, path.join(repositoryRoot, 'providers/validator.mjs'));

    const result = run(repositoryRoot, 'providers/validator.mjs');

    expect(result.status).not.toBe(0);
    expect(result.stderr).toMatch(/symlink|regular file/i);
  });
});

it('runs shared-docs update through the public CLI on committed isolated inputs without writes', async () => {
  const {createBuildDemo, git, write} = await import('./shared-docs/testing/build/demo');
  const temporary = temporaryRoot();
  try {
    const demo = await createBuildDemo(temporary);
    const root = path.dirname(path.dirname(demo.sharedDocs));
    await write(demo.repo, 'site/en/build-pipeline.md', readFileSync(path.join(demo.repo, 'site/en/build-pipeline.md'), 'utf8')
      .split('\n').filter(line => !line.startsWith('![External')).join('\n'));
    await git(demo.repo, 'commit', '-qam', 'repository-only images');
    const source = await git(demo.repo, 'rev-parse', 'HEAD');
    for (const page of ['build-pipeline', 'shared-target']) await write(demo.sharedDocs, `pages/${page}/lock.yaml`,
      JSON.stringify({schema_version: 1, current: source, next: source}));
    await git(demo.repo, 'remote', 'add', 'origin', 'https://github.com/milvus-io/milvus-docs');
    await git(root, 'init', '-q', '-b', 'master'); await git(root, 'add', 'shared-docs'); await git(root, 'commit', '-qm', 'configuration');
    const before = await git(root, 'show-ref');
    const tool = path.resolve(import.meta.dirname, '../../../scripts/docs-tooling.js');
    const args = ['shared-docs', 'update', '--shared-docs', demo.sharedDocs, '--repo', demo.repo, '--dev', demo.dev, '--out', path.join(root, 'update-report')];
    const result = spawnSync(process.execPath, [tool, ...args], {cwd: root, encoding: 'utf8', timeout: 120_000});
    expect(result.status, result.stderr + result.stdout).toBe(0);
    for (const file of ['pins.json', 'report.json', 'report.md', 'plan.json']) expect(readFileSync(path.join(root, 'update-report', file), 'utf8').length).toBeGreaterThan(10);
    const report = JSON.parse(readFileSync(path.join(root, 'update-report/report.json'), 'utf8'));
    expect(report.counts).toMatchObject({configured: 2, analyzed: 2, outputs: 4});
    expect(report.pages.every((page: {lifecycle: {state: string}}) => page.lifecycle.state === 'unknown')).toBe(true);
    expect(JSON.parse(readFileSync(path.join(root, 'update-report/plan.json'), 'utf8')).operations).toEqual([]);
    expect(await git(root, 'show-ref')).toBe(before);
    const invalid = spawnSync(process.execPath, [tool, ...args, '--mode', 'write'], {cwd: root, encoding: 'utf8'});
    expect(invalid.status).toBe(2);
  } finally { rmSync(temporary, {recursive: true, force: true}); }
}, 120_000);

function runLocalUpdateCli(args: string[], cwd = path.resolve(import.meta.dirname, '../../..'), overrides: NodeJS.ProcessEnv = {}) {
  const tool = path.resolve(import.meta.dirname, '../../../scripts/docs-tooling.js');
  // Vitest's own module lookup is not a supported production launcher setting, and
  // neither is the development machine's package-manager, editor, loader or SDK
  // context that CI runners do not carry.
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) =>
    !/^(NODE_PATH$|NODE_OPTIONS$|npm_|pnpm_|GIT_|LD_|DYLD_|PYTHON|DEVELOPER_DIR|SDKROOT|JITI_)/i.test(key)));
  return spawnSync(process.execPath, [tool, 'shared-docs', ...args], {cwd, encoding: 'utf8', env: {...env,...overrides}, timeout: 10_000});
}

it.each([
  ['update-plan', '--request', '/absent/request.json', '--request', '/other/request.json', '--out', '/absent/output'],
  ['update-plan', '--request', '/absent/request.json', '--out', '/absent/output', '--provider', 'fixture'],
  ['update-plan', '--request', '/absent/request.json', '--out', '/absent/output', '--resume'],
  ['update-prepare', '--request', '/absent/request.json', '--plan', '/absent/plan', '--unit', 'unit', '--out', '/absent/output', '--resume', '--resume'],
  ['update-prepare', '--request', '/absent/request.json', '--out', '/absent/output'],
])('rejects invalid local update dispatch arguments with exit 2: %j', (...args: string[]) => {
  const result = runLocalUpdateCli(args);
  expect(result.status, result.stderr).toBe(2);
  expect(result.stdout).not.toContain('candidate');
});

it('rejects malformed local request JSON through the actual loader entry', () => {
  const root = realpathSync(temporaryRoot());
  try {
    writeFileSync(path.join(root, 'request.json'), '{"schemaVersion":1,"schemaVersion":1}');
    const result = runLocalUpdateCli(['update-plan', '--request', path.join(root, 'request.json'), '--out', path.join(root, 'output')]);
    expect(result.status, result.stderr).toBe(2);
    expect(result.stdout + result.stderr).toContain('INVALID_LOCAL_REQUEST');
  } finally { rmSync(root, {recursive: true, force: true}); }
});

it('rejects an unrelated caller cwd before loading its dotenv for local updates', () => {
  const root = temporaryRoot();
  try {
    writeFileSync(path.join(root, '.env'), 'NODE_OPTIONS=--require ./untrusted.cjs\n');
    writeFileSync(path.join(root, 'untrusted.cjs'), 'throw new Error("CANDIDATE_PRELOAD_RAN")\n');
    const result = runLocalUpdateCli(['update-plan', '--request', path.join(root, 'request.json'), '--out', path.join(root, 'output')], root);
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/trusted.*(?:root|checkout|cwd)/iu);
    expect(result.stdout + result.stderr).not.toMatch(/CANDIDATE_PRELOAD_RAN|injecting env/iu);
  } finally { rmSync(root, {recursive: true, force: true}); }
});

it('reports forbidden execution dependencies as infrastructure failure before local request acquisition', () => {
  const result = runLocalUpdateCli(['update-plan','--request','/absent/request.json','--out','/absent/output'], undefined, {GIT_CONFIG_COUNT:'0'});
  expect(result.status).toBe(1);
  expect(result.stderr).toContain('Forbidden ambient execution setting: GIT_CONFIG_COUNT');
  expect(result.stdout).toBe('');
});

describe('read-only feature release dispatch', () => {
  const launcher = path.resolve(import.meta.dirname, '../../../scripts/docs-tooling.js');
  function run(root: string, args: string[]) {
    const env: NodeJS.ProcessEnv = {...process.env, PATH: root + path.delimiter + process.env.PATH};
    delete env.ZDOC_FEATURE_LEAD_IDS;
    return spawnSync(process.execPath, [launcher, 'feature-release', ...args], {cwd: root, encoding: 'utf8', env});
  }

  it('prints an applicable patch for the pinned input without editing the checkout', () => {
    const root = temporaryRoot();
    try {
      initGitRepository(root);
      const target = path.join(root, 'releases/features/sample.yaml');
      mkdirSync(path.dirname(target), {recursive: true});
      const source = 'id: sample\nsummary: Demo\nstage: next # preview\nsites: [en]\n';
      writeFileSync(target, source);
      const page = path.join(root, 'cloud-docs/guides/pages/sample');
      mkdirSync(page, {recursive: true});
      writeFileSync(path.join(page, 'source.md'), '# Sample\n\n<Feature id="sample">Preview</Feature>\n');
      writeFileSync(path.join(page, 'page.yaml'), 'schema_version: 1\npublish: [{manual: guides, path: intro}]\n');
      commitGitRepository(root, 'preview');
      const base = spawnSync('git', ['rev-parse', 'HEAD'], {cwd: root, encoding: 'utf8'}).stdout.trim();
      const result = run(root, ['plan', '--base', base, '--feature', 'sample', '--to', 'current', '--patch']);
      expect(result.status, result.stderr).toBe(0);
      expect(result.stdout).toMatch(/^diff --git/);
      expect(result.stdout).toContain('+stage: current # preview\n');
      expect(spawnSync('git', ['apply', '--check'], {cwd: root, input: result.stdout}).status).toBe(0);
      expect(readFileSync(target, 'utf8')).toBe(source);
    } finally {
      rmSync(root, {recursive: true, force: true});
    }
  }, 30_000);

  it('rejects repeated options, checkout-defined reviewers and missing event claims before any GitHub read', () => {
    const root = temporaryRoot();
    try {
      writeFileSync(path.join(root, '.env'), 'ZDOC_FEATURE_LEAD_IDS=123\n');
      writeFileSync(path.join(root, 'gh'), '#!/bin/sh\ntouch attempted\nexit 1\n', {mode: 0o755});
      const invoke = (args: string[]) => {
        const result = run(root, args);
        expect(result.status).toBe(1);
        return result.stderr;
      };
      expect(invoke(['review', '--pr', '1', '--pr', '2'])).toContain('Duplicate feature-release option');
      expect(invoke(['review', '--pr', '1'])).toContain('Missing trusted documentation leads');
      expect(invoke(['event', '--run', '1', '--feature', 'sample', '--stage', 'next'])).toContain('claims');
      expect(existsSync(path.join(root, 'attempted'))).toBe(false);
    } finally {
      rmSync(root, {recursive: true, force: true});
    }
  }, 30_000);
});

describe('shared-docs promotion dispatch', () => {
  const launcher = path.resolve(import.meta.dirname, '../../../scripts/docs-tooling.js');
  function promotionWithEnv(root: string, env: NodeJS.ProcessEnv, args: string[]) {
    return spawnSync(process.execPath, [launcher, 'shared-docs', ...args], {cwd: root, encoding: 'utf8', env});
  }
  function promotion(root: string, ...args: string[]) {
    return promotionWithEnv(root, process.env, args);
  }

  it('does not turn absent deployment evidence into a replay or a patch', () => {
    const root = realpathSync(temporaryRoot());
    try {
      const [master, upstream, dev, out] = ['master', 'upstream', 'dev', 'out'].map(name => path.join(root, name));
      for (const dir of [master, upstream, dev]) mkdirSync(dir);
      const env = {...process.env};
      delete env.VDC_JENKINS_EVIDENCE_ROOT;
      delete env.VDC_JENKINS_EVIDENCE_PROTECTION;
      const base = ['promote-guides', '--uat-build', 'vdc-jenkins/english-uat/1', '--page', 'first',
        '--repo', upstream, '--dev', dev, '--out', out];
      const prepare = promotionWithEnv(master, env, [...base, '--mode', 'prepare']);
      expect(prepare.status).toBe(2);
      expect(prepare.stdout).toContain('preview only');
      const replayPath = path.join(root, 'submitted-record.json');
      writeFileSync(replayPath, '{}\n');
      expect(promotionWithEnv(master, env, [...base, '--mode', 'preview', '--uat-record', replayPath]).status).toBe(2);
      const preview = promotionWithEnv(master, env, [...base, '--mode', 'preview']);
      expect(preview.status).toBe(1);
      expect(JSON.parse(readFileSync(path.join(out, 'promotion-preview.json'), 'utf8'))).toMatchObject({
        observation: 'uat-evidence', status: 'paused', deployment: {status: 'unavailable',
          reason: expect.stringContaining('VDC_JENKINS_EVIDENCE_ROOT')},
      });
      const multiOut = path.join(root, 'out-multi');
      const multiBase = ['promote-guides', '--uat-build', 'vdc-jenkins/english-uat/1',
        '--repo', upstream, '--dev', dev, '--out', multiOut];
      expect(promotionWithEnv(master, env, [...multiBase, '--mode', 'prepare']).status).toBe(2);
      const multiPreview = promotionWithEnv(master, env, [...multiBase, '--mode', 'preview']);
      expect(multiPreview.status).toBe(1);
      expect(JSON.parse(readFileSync(path.join(multiOut, 'promotion-preview.json'), 'utf8'))).toMatchObject({
        observation: 'uat-evidence', status: 'paused', pages: [], deployment: {status: 'unavailable',
          reason: expect.stringContaining('VDC_JENKINS_EVIDENCE_ROOT')},
      });
      const fakePreviewPath = path.join(root, 'fake-uat-preview.json');
      writeFileSync(fakePreviewPath, JSON.stringify({
        schema_version: 1, observation: 'uat-evidence', status: 'preview',
        build: 'vdc-jenkins/english-uat/1', pages: [],
        imageLabels: {status: 'pending'}, operatorAcceptance: {status: 'pending'}, openUpdatePrs: {status: 'unobserved'},
      }) + '\n');
      const prepareOut = path.join(root, 'out-prepare');
      const uatPrepare = promotionWithEnv(master, env, [
        'promote-guides', '--mode', 'prepare', '--uat-build', 'vdc-jenkins/english-uat/1',
        '--repo', upstream, '--dev', dev, '--preview', fakePreviewPath, '--pages', 'first', '--out', prepareOut,
      ]);
      expect(uatPrepare.status).toBe(1);
      expect(JSON.parse(readFileSync(path.join(prepareOut, 'promotion-result.json'), 'utf8'))).toMatchObject({
        observation: 'uat-evidence', status: 'paused', deployment: {status: 'unavailable',
          reason: expect.stringContaining('VDC_JENKINS_EVIDENCE_ROOT')},
      });
      expect(existsSync(path.join(prepareOut, 'promotion.patch'))).toBe(false);
    } finally {
      rmSync(root, {recursive: true, force: true});
    }
  });

  it('requires the replay arguments and reserves a fresh output directory', () => {
    const root = realpathSync(temporaryRoot());
    try {
      const userPath = path.join(root, 'inputs');
      mkdirSync(userPath);
      const upstream = path.join(userPath, 'upstream');
      const dev = path.join(userPath, 'dev');
      const record = path.join(root, 'uat.json');
      mkdirSync(upstream);
      mkdirSync(dev);
      const args = ['promote-guides', '--mode', 'preview', '--repo', upstream, '--dev', dev, '--uat-record', record];
      const missing = promotion(userPath, 'promote-guides', '--mode', 'preview');
      expect(missing.status).toBe(2);
      expect(missing.stdout).toContain('--uat-record is required');
      const repeated = promotion(userPath, ...args, '--mode', 'preview');
      expect(repeated.status).toBe(2);
      expect(repeated.stdout).toContain('repeated option');
      const wrongMode = promotion(userPath, ...args, '--out', path.join(root, 'extra'), '--pages', 'first');
      expect(wrongMode.status).toBe(2);
      expect(wrongMode.stdout).toContain('prepare options');
      const overlapping = promotion(userPath, ...args, '--out', path.join(userPath, 'out'));
      expect(overlapping.status).toBe(2);
      expect(overlapping.stdout).toContain('overlaps input data');
      const existing = path.join(root, 'empty');
      mkdirSync(existing);
      const reused = promotion(userPath, ...args, '--out', existing);
      expect(reused.status).toBe(2);
      expect(reused.stdout).toMatch(/already exists|EEXIST/i);

      writeFileSync(record, '{}\n');
      const reportDir = path.join(root, 'invalid-record');
      const pause = promotion(userPath, ...args, '--out', reportDir);
      expect(pause.status).toBe(1);
      expect(JSON.parse(readFileSync(path.join(reportDir, 'promotion-preview.json'), 'utf8'))).toMatchObject({
        observation: 'replay', status: 'paused', reason: expect.any(String), pages: [],
      });
    } finally {
      rmSync(root, {recursive: true, force: true});
    }
  });

  it('preserves the existing whole-manual promote command', () => {
    const root = realpathSync(temporaryRoot());
    try {
      const upstream = path.join(root, 'upstream');
      const manual = path.join(root, 'shared-docs/node');
      mkdirSync(path.join(upstream, 'site/en'), {recursive: true});
      mkdirSync(manual, {recursive: true});
      initGitRepository(upstream);
      const upstreamPage = path.join(upstream, 'site/en/example.md');
      writeFileSync(upstreamPage, '# Example\n\nFirst revision.\n');
      commitGitRepository(upstream, 'Initial manual page');
      function head() {
        const result = spawnSync('git', ['rev-parse', 'HEAD'], {cwd: upstream, encoding: 'utf8'});
        expect(result.status).toBe(0);
        return result.stdout.trim();
      }
      const current = head();
      writeFileSync(upstreamPage, '# Example\n\nStaged revision.\n');
      commitGitRepository(upstream, 'Stage manual page');
      const next = head();
      const branch = spawnSync('git', ['branch', 'v3.0.x'], {cwd: upstream, encoding: 'utf8'});
      expect(branch.status).toBe(0);
      writeFileSync(path.join(manual, 'source.yaml'), 'schema_version: 1\nrepository: https://github.com/milvus-io/web-content\ntrack: v3.0.x\n');
      writeFileSync(path.join(manual, 'manual.yaml'), 'schema_version: 1\nsource: {dir: site/en}\npublish: {manual: node}\n');
      writeFileSync(path.join(manual, 'product-names.yaml'), 'check: [localhost:19530]\nallow: []\n');
      const lock = path.join(manual, 'lock.yaml');
      const original = `schema_version: 1\ncurrent: ${current}\nnext: ${next}\n`;
      writeFileSync(lock, original);
      const out = path.join(root, 'output');
      const result = promotion(root, 'promote', '--shared-docs', manual, '--repo', upstream, '--dev', root, '--out', out);
      expect(result.status, result.stderr || result.stdout).toBe(0);
      expect(JSON.parse(readFileSync(path.join(out, 'report.json'), 'utf8'))).toMatchObject({
        kind: 'shared-manual-promotion', manual: 'node', lock: {from: {current, next}, to: {current: next, next}},
      });
      expect(readFileSync(lock, 'utf8')).toBe(original);
    } finally {
      rmSync(root, {recursive: true, force: true});
    }
  });
});

describe('revision inventory snapshot gating', () => {
  it.each(['node', 'python'])('builds shared-source groups without a snapshot (%s is Git-pinned)', group => {
    // The guard passes for shared-docs groups, so the command fails on the next
    // missing required option instead of demanding --snapshot. A throwaway root is
    // fine because the guard fires during option parsing, before any filesystem access.
    const root = temporaryRoot();
    const result = runCli(root, ['revision-inventory', 'build', '--group', group]);
    expect(result.status, result.stderr || result.stdout).not.toBe(0);
    expect(result.stderr).toMatch(/--baseline is required/);
  });

  it('rejects snapshots for groups without Lark sources', () => {
    const root = temporaryRoot();
    const result = runCli(root, ['revision-inventory', 'build', '--group', 'node', '--snapshot', 'tmp/snapshot.json']);
    expect(result.status).not.toBe(0);
    expect(result.stderr).toMatch(/has no Lark sources; revision inventory does not accept snapshots/);
  });

  it('still requires snapshots for Lark-fetched groups', () => {
    const root = temporaryRoot();
    const result = runCli(root, ['revision-inventory', 'build', '--group', 'guides']);
    expect(result.status).not.toBe(0);
    expect(result.stderr).toMatch(/--snapshot is required/);
  });

  it('builds a complete empty node inventory over a pre-cutover Lark baseline without snapshots', () => {
    // The production retry scenario (run 44318086768 follow-up): dev still holds the
    // pre-cutover Lark-driven node inventory, and the shared-docs cutover retires it
    // through a complete empty candidate instead of erroring.
    const root = temporaryRoot();
    writeJson(root, 'generated/en/manifests/lark-revisions/node.json', revisionInventory('node', [revisionRecord('legacy')]));

    const result = runCli(root, revisionBuildArgs('node'));

    expect(result.status, result.stderr || result.stdout).toBe(0);
    expect(JSON.parse(readFileSync(path.join(root, 'generated/en/manifests/lark-revisions/node.json'), 'utf8')))
      .toMatchObject({group: 'node', complete: true, records: []});
    const report = JSON.parse(readFileSync(path.join(root, 'tmp/revision-reports/node.json'), 'utf8'));
    expect(report.changes).toMatchObject([{type: 'deleted', canonicalToken: 'legacy'}]);
    expect(report.authoritativeReplacements ?? []).toEqual([]);
  });
});

describe('localized-docs draft dispatch', () => {
  it('dispatches localized-docs draft with fake provider and rejects unknown flags with exit 2', () => {
    const repoCheckout = path.resolve(import.meta.dirname, '../../..');
    const launcher = path.join(repoCheckout, 'scripts/docs-tooling.js');
    const root = realpathSync(temporaryRoot());
    try {
      const guidesRoot = path.join(root, 'localized-docs/zh-CN/guides');
      mkdirSync(path.join(guidesRoot, 'pages/demo-page'), {recursive: true});
      writeFileSync(path.join(guidesRoot, 'Variables.json'), JSON.stringify({product_name: 'Zilliz Cloud'}));
      writeFileSync(
        path.join(guidesRoot, 'pages/demo-page/page.yaml'),
        'schema_version: 1\nmode: incremental\nen_source:\n  manual: guides\n  shared_page: demo-page\n',
      );
      const enNew = path.join(root, 'demo-en.md');
      writeFileSync(enNew, '# Demo Page\n\nClick <UI>Connect</UI>.\n');
      const outDir = path.join(root, 'draft-out');

      const result = spawnSync(process.execPath, [
        launcher,
        'localized-docs',
        'draft',
        '--root',
        guidesRoot,
        '--page',
        'demo-page',
        '--en-new',
        enNew,
        '--out',
        outDir,
        '--provider',
        'fake',
        '--locale-contract-root',
        repoCheckout,
      ], {cwd: repoCheckout, encoding: 'utf8'});
      expect(result.status, result.stderr || result.stdout).toBe(0);
      expect(JSON.parse(readFileSync(path.join(outDir, 'draft-report.json'), 'utf8'))).toMatchObject({
        status: 'drafted',
        page_id: 'demo-page',
        mode: 'initial',
      });

      const unknownFlag = spawnSync(process.execPath, [
        launcher,
        'localized-docs',
        'draft',
        '--root',
        guidesRoot,
        '--page',
        'demo-page',
        '--en-new',
        enNew,
        '--out',
        path.join(root, 'draft-out-2'),
        '--unknown-flag',
        '1',
      ], {cwd: repoCheckout, encoding: 'utf8'});
      expect(unknownFlag.status).toBe(2);
    } finally {
      rmSync(root, {recursive: true, force: true});
    }
  });
});

describe('localized-docs schedule dispatch', () => {
  it('dispatches localized-docs schedule cleanly on an empty/absent root and rejects unknown flags with exit 2', () => {
    const repoCheckout = path.resolve(import.meta.dirname, '../../..');
    const launcher = path.join(repoCheckout, 'scripts/docs-tooling.js');
    const root = realpathSync(temporaryRoot());
    try {
      const missingRoot = path.join(root, 'localized-docs/zh-CN/guides');
      const outDir = path.join(root, 'schedule-out');

      const result = spawnSync(process.execPath, [
        launcher,
        'localized-docs',
        'schedule',
        '--root',
        missingRoot,
        '--dry-run',
        '--out',
        outDir,
      ], {cwd: repoCheckout, encoding: 'utf8'});
      expect(result.status, result.stderr || result.stdout).toBe(0);
      expect(JSON.parse(readFileSync(path.join(outDir, 'schedule-summary.json'), 'utf8'))).toMatchObject({
        schema_version: 1,
        scanned_pages: 0,
        should_notify: false,
        dry_run: true,
      });

      const unknownFlag = spawnSync(process.execPath, [
        launcher,
        'localized-docs',
        'schedule',
        '--root',
        missingRoot,
        '--unknown-flag',
      ], {cwd: repoCheckout, encoding: 'utf8'});
      expect(unknownFlag.status).toBe(2);
    } finally {
      rmSync(root, {recursive: true, force: true});
    }
  });
});

describe('localized-docs backfill-code-rules dispatch', () => {
  it('dry-runs fenced code rewrites and rejects unknown or valueless flags with exit 2', () => {
    const root = realpathSync(temporaryRoot());
    try {
      mkdirSync(path.join(root, 'guides'), {recursive: true});
      const page = path.join(root, 'guides', 'page.md');
      writeFileSync(page, '```json\n{"regionId":"aws-us-west-2"}\n```\n');

      const dry = runCli(root, ['localized-docs', 'backfill-code-rules', '--root', '.']);
      expect(dry.status, dry.stderr || dry.stdout).toBe(0);
      expect(dry.stdout).toContain('Dry run: 1 file(s) would change');
      expect(readFileSync(page, 'utf8')).toContain('aws-us-west-2');

      const applied = runCli(root, ['localized-docs', 'backfill-code-rules', '--root', '.', '--apply']);
      expect(applied.status, applied.stderr || applied.stdout).toBe(0);
      expect(readFileSync(page, 'utf8')).toContain('ali-cn-hangzhou');

      const unknown = runCli(root, ['localized-docs', 'backfill-code-rules', '--root', '.', '--nope', 'x']);
      expect(unknown.status).toBe(2);
      expect(unknown.stderr).toContain('Unknown backfill-code-rules option');

      const missingValue = runCli(root, ['localized-docs', 'backfill-code-rules', '--root']);
      expect(missingValue.status).toBe(2);
      expect(missingValue.stderr).toContain('--root requires a value');
    } finally {
      rmSync(root, {recursive: true, force: true});
    }
  });
});
