import {chmodSync, existsSync, linkSync, mkdtempSync, mkdirSync, readFileSync, realpathSync, renameSync, rmSync, statSync, symlinkSync, writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {tmpdir} from 'node:os';
import path from 'node:path';

import {describe, expect, it, vi} from 'vitest';

import {publicationStagePaths, type CliDependencies, type CommandContext} from '../cli.ts';
import {resolveManualPublication} from '../manuals/registry.ts';
import {atomicReplace, ownedTreeCommit} from '../publication/atomicReplace.ts';
import {
  capturePublicationDiagnostics,
  writePublicationAnchor,
  writePublicationDiagnostics,
  type PublicationDiagnosticsIdentity,
} from '../publication/diagnostics.ts';
import {
  executePublicationGroup,
  guidesSnapshotEvidence,
  parsePublishGroupArgs,
  parseSourcePublicationManifest,
  serializeSourcePublicationManifest,
  writePublicationGroupDiagnostics,
} from './run.ts';
import {resolvePublicationGroup} from './groups.ts';

function temporaryRoot(): string {
  return mkdtempSync(path.join(tmpdir(), 'docs-tooling-group-'));
}

function write(root: string, relative: string, contents = 'x\n'): void {
  const target = path.join(root, relative);
  mkdirSync(path.dirname(target), {recursive: true});
  writeFileSync(target, contents);
}

function stagedRecordFor(root: string, manual: string, file: string): {path: string; sha256: string; docToken: string | null; revisionId: string | null} {
  return {
    path: file,
    sha256: createHash('sha256').update(readFileSync(path.join(root, 'tmp/docs-tooling/zh-CN', manual, file))).digest('hex'),
    docToken: null,
    revisionId: null,
  };
}

function unsafeManifest(files: readonly string[]): string {
  return `${JSON.stringify({schemaVersion: 1, site: 'zh-CN', group: 'guides', files}, null, 2)}\n`;
}


const guidesAttestation = 'tmp/docs-tooling/zh-CN/groups/guides/.docs-tooling-validated-stage.json';

function preparedGuidesStage(root: string): Readonly<{
  stagedFile: string;
  stagedManifest: string;
  diagnostics: string;
}> {
  const stagedFile = 'tmp/docs-tooling/zh-CN/guides/content/zh-CN/guides/tutorials/a.md';
  const byocFile = 'content/zh-CN/byoc/tutorials/b.md';
  const sidebar = 'generated/zh-CN/sidebars/guides.sidebar.js';
  const byocSidebar = 'generated/zh-CN/sidebars/guides-byoc.sidebar.js';
  const files = ['content/zh-CN/guides/tutorials/a.md', byocFile, sidebar, byocSidebar];
  for (const file of files) write(root, file, `live ${file}\n`);
  write(root, 'generated/zh-CN/manifests/guides-source-publication.json', serializeSourcePublicationManifest(files, {repositoryRoot: root}));
  write(root, stagedFile, 'staged a\n');
  write(root, `tmp/docs-tooling/zh-CN/guides-byoc/${byocFile}`, 'staged b\n');
  write(root, `tmp/docs-tooling/zh-CN/guides/${sidebar}`, 'staged sidebar\n');
  write(root, `tmp/docs-tooling/zh-CN/guides-byoc/${byocSidebar}`, 'staged byoc sidebar\n');
  const stagedManifest = 'tmp/docs-tooling/zh-CN/groups/guides/generated/zh-CN/manifests/guides-source-publication.json';
  write(root, stagedManifest, serializeSourcePublicationManifest(files, {records: [
      stagedRecordFor(root, 'guides', 'content/zh-CN/guides/tutorials/a.md'),
      stagedRecordFor(root, 'guides-byoc', byocFile),
      stagedRecordFor(root, 'guides', sidebar),
      stagedRecordFor(root, 'guides-byoc', byocSidebar),
    ]}));
  writePublicationGroupDiagnostics(root, 'zh-CN', 'guides');
  return {
    stagedFile,
    stagedManifest,
    diagnostics: 'tmp/docs-tooling/zh-CN/groups/guides/.docs-tooling-publication-group.json',
  };
}

async function validatePreparedGuides(root: string): Promise<void> {
  writeManualStageDiagnostics(root, 'zh-CN', 'guides', 'guides');
  writeManualStageDiagnostics(root, 'zh-CN', 'guides', 'guides-byoc');
  await executePublicationGroup(
    {site: 'zh-CN', group: 'guides', stage: 'validate'},
    {repositoryRoot: root, aliyunOssValidator: {validatePublication: vi.fn().mockResolvedValue(undefined)}},
  );
}

function writeManualStageDiagnostics(root: string, site: 'en' | 'zh-CN', group: string, manual: string): void {
  const resolved = resolveManualPublication(manual, site);
  const stage = `tmp/docs-tooling/${site}/${manual}`;
  const identity: PublicationDiagnosticsIdentity = {
    site,
    manual,
    stage,
    publication: resolved.publication,
    sourceChain: resolved.sourceChain,
  };
  const diagnostics = capturePublicationDiagnostics(root, identity);
  writePublicationDiagnostics(root, stage, diagnostics);
  writePublicationAnchor(root, identity, diagnostics);
}

function writeFetchedStage(context: CommandContext): void {
  const staged = publicationStagePaths(context);
  mkdirSync(staged.outputPath, {recursive: true});
  writeFileSync(path.join(staged.outputPath, 'index.md'), '# Staged\n');
  mkdirSync(path.dirname(staged.sidebarPath), {recursive: true});
  writeFileSync(staged.sidebarPath, 'module.exports = []\n');
}

function prepareManualStage(root: string, site: 'en' | 'zh-CN', group: string, manual: string): void {
  const {publication} = resolveManualPublication(manual, site);
  write(root, `${publication.outputDir}/index.md`, '# Live\n');
  write(root, publication.sidebarPath, 'module.exports = []\n');
  write(root, `tmp/docs-tooling/${site}/${manual}/${publication.outputDir}/index.md`, '# Staged\n');
  write(root, `tmp/docs-tooling/${site}/${manual}/${publication.sidebarPath}`, 'module.exports = []\n');
  writeManualStageDiagnostics(root, site, group, manual);
}

describe('publish-group argument parsing', () => {
  it('requires a site, group, and closed stage', () => {
    expect(parsePublishGroupArgs(['publish-group', '--site', 'en', '--group', 'guides', '--stage', 'fetch'])).toEqual({
      site: 'en', group: 'guides', stage: 'fetch',
    });
    expect(() => parsePublishGroupArgs(['publish-group', '--group', 'guides', '--stage', 'fetch'])).toThrow(/--site/);
    expect(() => parsePublishGroupArgs(['publish-group', '--site', 'en', '--group', 'guides', '--stage', 'build'])).toThrow(/fetch.*validate.*publish/i);
  });
});

describe('typed publication group execution', () => {
  it('does not allow a dependency to replace the callback-scoped already-fenced executor', async () => {
    const fetch = vi.fn(async () => undefined);
    const bypass = vi.fn(async () => undefined);

    await executePublicationGroup(
      {site: 'zh-CN', group: 'guides', stage: 'fetch'},
      {
        repositoryRoot: temporaryRoot(),
        environment: {DOCS_TOOLING_GUIDES_STAGE: 'source'},
        fetch,
        ...({executeManual: bypass} as unknown as CliDependencies),
      },
    );

    expect(fetch).toHaveBeenCalledOnce();
    expect(bypass).not.toHaveBeenCalled();
  });

  it('dispatches manual stages in-process using registry-derived canonical stages', async () => {
    const root = temporaryRoot();
    write(root, 'content/en/guides/tutorials/home.md', '# Home\n');
    write(root, 'content/en/byoc/tutorials/home.md', '# BYOC\n');
    write(root, 'generated/en/sidebars/guides.sidebar.js', 'module.exports = []\n');
    write(root, 'generated/en/sidebars/guides-byoc.sidebar.js', 'module.exports = []\n');
    const beforeManual = vi.fn(async (_argv: readonly string[], _dependencies: CliDependencies) => undefined);
    await executePublicationGroup(
      {site: 'en', group: 'guides', stage: 'fetch'},
      {repositoryRoot: root, environment: {BASE: 'yes'}, fetch: writeFetchedStage, testing: {beforeManual}},
    );

    expect(beforeManual).toHaveBeenCalledTimes(2);
    expect(beforeManual.mock.calls[0][0]).toEqual([
      'fetch', '--manual', 'guides', '--group', 'guides', '--site', 'en', '--stage', 'tmp/docs-tooling/en/guides',
    ]);
    expect(beforeManual.mock.calls[1][0]).toEqual([
      'fetch', '--manual', 'guides-byoc', '--group', 'guides', '--site', 'en', '--stage', 'tmp/docs-tooling/en/guides-byoc',
    ]);
    expect(beforeManual.mock.calls[0][1].environment).toEqual({BASE: 'yes'});
    expect(beforeManual.mock.calls[1][1].environment).toEqual({BASE: 'yes', DOCS_TOOLING_REUSE_LARK_SOURCE: '1'});
  });

  it('gives beforeManual frozen deep copies that cannot mutate runtime arguments', async () => {
    const root = temporaryRoot();
    const environment = {BASE: 'yes'};
    write(root, 'content/en/guides/tutorials/home.md', '# Home\n');
    write(root, 'content/en/byoc/tutorials/home.md', '# BYOC\n');
    write(root, 'generated/en/sidebars/guides.sidebar.js', 'module.exports = []\n');
    write(root, 'generated/en/sidebars/guides-byoc.sidebar.js', 'module.exports = []\n');
    const beforeManual = vi.fn((argv: readonly string[], dependencies: CliDependencies) => {
      expect(Object.isFrozen(argv)).toBe(true);
      expect(Object.isFrozen(dependencies)).toBe(true);
      expect(Object.isFrozen(dependencies.environment)).toBe(true);
      expect(dependencies.environment).not.toBe(environment);
      expect(() => { (argv as string[])[0] = 'publish'; }).toThrow();
      expect(() => { dependencies.environment!.BASE = 'mutated'; }).toThrow();
    });

    await executePublicationGroup(
      {site: 'en', group: 'guides', stage: 'fetch'},
      {repositoryRoot: root, environment, fetch: writeFetchedStage, testing: {beforeManual}},
    );

    expect(beforeManual).toHaveBeenCalledTimes(2);
    expect(environment).toEqual({BASE: 'yes'});
    expect(beforeManual.mock.calls[1][0][0]).toBe('fetch');
    expect(beforeManual.mock.calls[1][1].environment).toEqual({BASE: 'yes', DOCS_TOOLING_REUSE_LARK_SOURCE: '1'});
  });

  it('keeps the shared Guides source fetch as a single manual operation', async () => {
    const beforeManual = vi.fn(async (_argv: readonly string[], _dependencies: CliDependencies) => undefined);
    await executePublicationGroup(
      {site: 'en', group: 'guides', stage: 'fetch'},
      {
        repositoryRoot: temporaryRoot(),
        environment: {DOCS_TOOLING_GUIDES_STAGE: 'source'},
        fetch: vi.fn(async () => undefined),
        testing: {beforeManual},
      },
    );
    expect(beforeManual).toHaveBeenCalledOnce();
    expect(beforeManual.mock.calls[0][0]).toContain('guides');
    expect(beforeManual.mock.calls[0][0]).not.toContain('guides-byoc');
  });

  it('derives source snapshots without exposing legacy generator path maps', async () => {
    const root = temporaryRoot();
    prepareManualStage(root, 'en', 'python', 'python');
    const result = await executePublicationGroup(
      {site: 'en', group: 'python', stage: 'validate'},
      {repositoryRoot: root},
    );
    expect(result.sourceSnapshots).toEqual([]);
  });

  it('rejects a validated-stage attestation replayed across group, manual, and stage identity', async () => {
    const root = temporaryRoot();
    prepareManualStage(root, 'en', 'python', 'python');
    await executePublicationGroup(
      {site: 'en', group: 'python', stage: 'validate'},
      {repositoryRoot: root},
    );
    mkdirSync(path.join(root, 'tmp/docs-tooling/en/java'), {recursive: true});
    write(
      root,
      'tmp/docs-tooling/en/groups/java/.docs-tooling-validated-stage.json',
      readFileSync(path.join(root, 'tmp/docs-tooling/en/groups/python/.docs-tooling-validated-stage.json'), 'utf8'),
    );
    const beforeManual = vi.fn();

    await expect(executePublicationGroup(
      {site: 'en', group: 'java', stage: 'publish'},
      {repositoryRoot: root, testing: {beforeManual}},
    )).rejects.toThrow(/identity|site.*group.*manual.*stage|request/i);
    expect(beforeManual).not.toHaveBeenCalled();
  });

  it('seeds canonical Guides stages from the immutable live baseline without publishing', async () => {
    const root = temporaryRoot();
    write(root, 'content/en/guides/tutorials/home.md', '# Home\n');
    write(root, 'content/en/guides/tutorials/a.md', '# A\n');
    write(root, 'content/en/byoc/tutorials/b.md', '# B\n');
    write(root, 'generated/en/sidebars/guides.sidebar.js', 'module.exports = []\n');
    write(root, 'generated/en/sidebars/guides-byoc.sidebar.js', 'module.exports = []\n');

    await executePublicationGroup(
      {site: 'en', group: 'guides', stage: 'fetch'},
      {repositoryRoot: root, environment: {DOCS_TOOLING_GUIDES_STAGE: 'baseline'}},
    );

    expect(readFileSync(path.join(root, 'tmp/docs-tooling/en/guides/content/en/guides/tutorials/a.md'), 'utf8')).toBe('# A\n');
    expect(readFileSync(path.join(root, 'tmp/docs-tooling/en/guides-byoc/content/en/byoc/tutorials/b.md'), 'utf8')).toBe('# B\n');
    expect(readFileSync(path.join(root, 'content/en/guides/tutorials/a.md'), 'utf8')).toBe('# A\n');
  });

  it('prepares drifted English Guides publication targets from the immutable baseline before seeding', async () => {
    const root = temporaryRoot();
    const baselineRoot = temporaryRoot();
    write(root, 'content/en/guides/tutorials/home.md', '# Current home\n');
    write(root, 'content/en/guides/tutorials/current.md', '# Current\n');
    write(root, 'content/en/byoc/tutorials/current.md', '# Current BYOC\n');
    write(root, 'generated/en/sidebars/guides.sidebar.js', 'module.exports = ["current"]\n');
    write(root, 'generated/en/sidebars/guides-byoc.sidebar.js', 'module.exports = ["current"]\n');
    write(baselineRoot, 'content/en/guides/tutorials/home.md', '# Baseline home\n');
    write(baselineRoot, 'content/en/guides/tutorials/baseline.md', '# Baseline\n');
    write(baselineRoot, 'content/en/byoc/tutorials/baseline.md', '# Baseline BYOC\n');
    write(baselineRoot, 'generated/en/sidebars/guides.sidebar.js', 'module.exports = ["baseline"]\n');
    write(baselineRoot, 'generated/en/sidebars/guides-byoc.sidebar.js', 'module.exports = ["baseline"]\n');

    await executePublicationGroup(
      {site: 'en', group: 'guides', stage: 'fetch'},
      {
        repositoryRoot: root,
        environment: {
          DOCS_TOOLING_GUIDES_STAGE: 'baseline',
          DOCS_TOOLING_BASELINE_ROOT: baselineRoot,
        },
      },
    );

    expect(readFileSync(path.join(root, 'content/en/guides/tutorials/baseline.md'), 'utf8')).toBe('# Baseline\n');
    expect(() => readFileSync(path.join(root, 'content/en/guides/tutorials/current.md'), 'utf8')).toThrow();
    expect(readFileSync(path.join(root, 'content/en/guides/tutorials/home.md'), 'utf8')).toBe('# Current home\n');
    expect(readFileSync(path.join(root, 'tmp/docs-tooling/en/guides/content/en/guides/tutorials/baseline.md'), 'utf8')).toBe('# Baseline\n');
    expect(readFileSync(path.join(root, 'tmp/docs-tooling/en/guides/content/en/guides/tutorials/home.md'), 'utf8')).toBe('# Current home\n');
  });

  it('retains a preserved Guides landing page that is absent from the immutable baseline', async () => {
    const root = temporaryRoot();
    const baselineRoot = temporaryRoot();
    write(root, 'content/en/guides/tutorials/home.md', '# PR home\n');
    write(root, 'content/en/guides/tutorials/current.md', '# Current\n');
    write(root, 'content/en/byoc/tutorials/current.md', '# Current BYOC\n');
    write(root, 'generated/en/sidebars/guides.sidebar.js', 'module.exports = ["current"]\n');
    write(root, 'generated/en/sidebars/guides-byoc.sidebar.js', 'module.exports = ["current"]\n');
    write(baselineRoot, 'content/en/guides/tutorials/baseline.md', '# Baseline\n');
    write(baselineRoot, 'content/en/byoc/tutorials/baseline.md', '# Baseline BYOC\n');
    write(baselineRoot, 'generated/en/sidebars/guides.sidebar.js', 'module.exports = ["baseline"]\n');
    write(baselineRoot, 'generated/en/sidebars/guides-byoc.sidebar.js', 'module.exports = ["baseline"]\n');

    await executePublicationGroup(
      {site: 'en', group: 'guides', stage: 'fetch'},
      {
        repositoryRoot: root,
        environment: {
          DOCS_TOOLING_GUIDES_STAGE: 'baseline',
          DOCS_TOOLING_BASELINE_ROOT: baselineRoot,
        },
      },
    );

    expect(readFileSync(path.join(root, 'content/en/guides/tutorials/home.md'), 'utf8')).toBe('# PR home\n');
    expect(readFileSync(path.join(root, 'tmp/docs-tooling/en/guides/content/en/guides/tutorials/home.md'), 'utf8')).toBe('# PR home\n');
  });

  it('retains live Guides targets when the immutable baseline predates their publication paths', async () => {
    const root = temporaryRoot();
    const baselineRoot = temporaryRoot();
    write(root, 'content/en/guides/tutorials/home.md', '# PR home\n');
    write(root, 'content/en/guides/tutorials/current.md', '# Current\n');
    write(root, 'content/en/byoc/tutorials/current.md', '# Current BYOC\n');
    write(root, 'generated/en/sidebars/guides.sidebar.js', 'module.exports = ["current"]\n');
    write(root, 'generated/en/sidebars/guides-byoc.sidebar.js', 'module.exports = ["current"]\n');

    await executePublicationGroup(
      {site: 'en', group: 'guides', stage: 'fetch'},
      {
        repositoryRoot: root,
        environment: {
          DOCS_TOOLING_GUIDES_STAGE: 'baseline',
          DOCS_TOOLING_BASELINE_ROOT: baselineRoot,
        },
      },
    );

    expect(readFileSync(path.join(root, 'content/en/guides/tutorials/current.md'), 'utf8')).toBe('# Current\n');
    expect(readFileSync(path.join(root, 'tmp/docs-tooling/en/guides/content/en/guides/tutorials/current.md'), 'utf8')).toBe('# Current\n');
    expect(readFileSync(path.join(root, 'tmp/docs-tooling/en/guides/generated/en/sidebars/guides.sidebar.js'), 'utf8')).toContain('current');
    expect(readFileSync(path.join(root, 'tmp/docs-tooling/en/guides-byoc/content/en/byoc/tutorials/current.md'), 'utf8')).toBe('# Current BYOC\n');
  });
});

describe('Chinese Guides source publication', () => {
  it('keeps the externally owned translated Guides home out of the group inventory', () => {
    const root = temporaryRoot();
    write(root, 'content/zh-CN/guides/tutorials/a.md', 'live a\n');
    write(root, 'content/zh-CN/guides/tutorials/home.md', 'translated home\n');
    write(root, 'generated/zh-CN/sidebars/guides.sidebar.js', 'module.exports = []\n');
    writePublicationGroupDiagnostics(root, 'zh-CN', 'guides');
    const diagnostics = JSON.parse(readFileSync(
      path.join(root, 'tmp/docs-tooling/zh-CN/groups/guides/.docs-tooling-publication-group.json'),
      'utf8',
    ));
    const paths = diagnostics.inventory.map((entry: {path: string}) => entry.path);
    expect(paths).toContain('content/zh-CN/guides/tutorials/a.md');
    // The home is the reference-landings translation slot (externally owned):
    // its bytes legitimately differ between the live tree and the dev-derived
    // baseline, so every inventory comparison must skip it.
    expect(paths).not.toContain('content/zh-CN/guides/tutorials/home.md');
    rmSync(root, {recursive: true, force: true});
  });

  it('rejects an ordinary staged file changed after validate before atomic replacement', async () => {
    const root = temporaryRoot();
    const {stagedFile} = preparedGuidesStage(root);
    await validatePreparedGuides(root);
    write(root, stagedFile, 'tampered after validate\n');
    const atomicReplace = vi.fn(async () => undefined);

    await expect(executePublicationGroup(
      {site: 'zh-CN', group: 'guides', stage: 'publish'},
      {repositoryRoot: root, atomicReplace},
    )).rejects.toThrow(/validated stage|attestation|changed after validate|stale/i);

    expect(atomicReplace).not.toHaveBeenCalled();
    expect(readFileSync(path.join(root, 'content/zh-CN/guides/tutorials/a.md'), 'utf8')).toContain('live');
  });

  it('rejects a hard-linked inventoried staged file even when its bytes still match the attestation', async () => {
    const root = temporaryRoot();
    const {stagedFile} = preparedGuidesStage(root);
    await validatePreparedGuides(root);
    const stagedPath = path.join(root, stagedFile);
    const outside = path.join(temporaryRoot(), 'staged.md');
    writeFileSync(outside, readFileSync(stagedPath));
    rmSync(stagedPath);
    linkSync(outside, stagedPath);
    const atomicReplace = vi.fn(async () => undefined);

    await expect(executePublicationGroup(
      {site: 'zh-CN', group: 'guides', stage: 'publish'},
      {repositoryRoot: root, atomicReplace},
    )).rejects.toThrow(/hard.?link|linked|validated stage|attestation/i);
    expect(atomicReplace).not.toHaveBeenCalled();
    expect(readFileSync(outside, 'utf8')).toBe('staged a\n');
  });

  it('rejects an extra file added anywhere under the group stage after validate', async () => {
    const root = temporaryRoot();
    preparedGuidesStage(root);
    await validatePreparedGuides(root);
    write(root, 'tmp/docs-tooling/zh-CN/groups/guides/unattested-extra.txt', 'added after validate\n');
    const atomicReplace = vi.fn(async () => undefined);

    await expect(executePublicationGroup(
      {site: 'zh-CN', group: 'guides', stage: 'publish'},
      {repositoryRoot: root, atomicReplace},
    )).rejects.toThrow(/validated stage|attestation|changed after validate|stale/i);
    expect(atomicReplace).not.toHaveBeenCalled();
  });

  it.each(['manifest', 'diagnostics'] as const)(
    'rejects staged %s changed after validate before atomic replacement',
    async kind => {
      const root = temporaryRoot();
      const fixture = preparedGuidesStage(root);
      await validatePreparedGuides(root);
      write(root, fixture[kind === 'manifest' ? 'stagedManifest' : 'diagnostics'], '{}\n');
      const atomicReplace = vi.fn(async () => undefined);

      await expect(executePublicationGroup(
        {site: 'zh-CN', group: 'guides', stage: 'publish'},
        {repositoryRoot: root, atomicReplace},
      )).rejects.toThrow(/validated stage|attestation|changed after validate|stale/i);
      expect(atomicReplace).not.toHaveBeenCalled();
    },
  );

  it.each(['added', 'deleted', 'renamed'] as const)(
    'rejects a staged file that was %s after validate',
    async mutation => {
      const root = temporaryRoot();
      const {stagedFile} = preparedGuidesStage(root);
      await validatePreparedGuides(root);
      if (mutation === 'added') write(root, `${path.dirname(stagedFile)}/added.md`, 'added\n');
      if (mutation === 'deleted') rmSync(path.join(root, stagedFile));
      if (mutation === 'renamed') renameSync(path.join(root, stagedFile), path.join(root, `${path.dirname(stagedFile)}/renamed.md`));
      const atomicReplace = vi.fn(async () => undefined);

      await expect(executePublicationGroup(
        {site: 'zh-CN', group: 'guides', stage: 'publish'},
        {repositoryRoot: root, atomicReplace},
      )).rejects.toThrow(/validated stage|attestation|changed after validate|stale/i);
      expect(atomicReplace).not.toHaveBeenCalled();
    },
  );

  it.each(['missing', 'malformed', 'symlinked', 'hard-linked'] as const)(
    'fails closed when the staged inventory attestation is %s',
    async kind => {
      const root = temporaryRoot();
      preparedGuidesStage(root);
      await validatePreparedGuides(root);
      const attestation = path.join(root, guidesAttestation);
      if (kind === 'missing') rmSync(attestation);
      if (kind === 'malformed') writeFileSync(attestation, '{}\n');
      if (kind === 'symlinked') {
        const outside = path.join(temporaryRoot(), 'attestation.json');
        writeFileSync(outside, readFileSync(attestation));
        rmSync(attestation);
        symlinkSync(outside, attestation);
      }
      if (kind === 'hard-linked') {
        const outside = path.join(temporaryRoot(), 'attestation.json');
        rmSync(attestation);
        writeFileSync(outside, '{}\n');
        linkSync(outside, attestation);
      }
      const atomicReplace = vi.fn(async () => undefined);

      await expect(executePublicationGroup(
        {site: 'zh-CN', group: 'guides', stage: 'publish'},
        {repositoryRoot: root, atomicReplace},
      )).rejects.toThrow(/attestation|validated stage|symlink|hard.?link|linked/i);
      expect(atomicReplace).not.toHaveBeenCalled();
    },
  );

  it('rejects a symlinked group diagnostics ancestor without writing outside the repository', () => {
    const root = temporaryRoot();
    const outside = temporaryRoot();
    write(outside, 'sentinel', 'keep\n');
    mkdirSync(path.join(root, 'tmp/docs-tooling/zh-CN'), {recursive: true});
    symlinkSync(outside, path.join(root, 'tmp/docs-tooling/zh-CN/groups'));

    expect(() => writePublicationGroupDiagnostics(root, 'zh-CN', 'guides')).toThrow(/symlink|ancestor|stage|unsafe/i);
    expect(readFileSync(path.join(outside, 'sentinel'), 'utf8')).toBe('keep\n');
    expect(existsSync(path.join(outside, 'guides/.docs-tooling-publication-group.json'))).toBe(false);
  });

  it('rejects a symlinked staged manifest ancestor for both write and read', async () => {
    const root = temporaryRoot();
    const outside = temporaryRoot();
    const files = [
      'content/zh-CN/guides/tutorials/a.md',
      'generated/zh-CN/sidebars/guides.sidebar.js',
      'generated/zh-CN/sidebars/guides-byoc.sidebar.js',
    ];
    for (const file of files) write(root, file, `live ${file}\n`);
    write(root, 'generated/zh-CN/manifests/guides-source-publication.json', serializeSourcePublicationManifest(files, {repositoryRoot: root}));
    write(root, 'tmp/docs-tooling/zh-CN/guides/content/zh-CN/guides/tutorials/a.md', 'staged a\n');
    write(root, 'tmp/docs-tooling/zh-CN/guides/generated/zh-CN/sidebars/guides.sidebar.js', 'staged sidebar\n');
    write(root, 'tmp/docs-tooling/zh-CN/guides-byoc/generated/zh-CN/sidebars/guides-byoc.sidebar.js', 'staged byoc sidebar\n');
    writePublicationGroupDiagnostics(root, 'zh-CN', 'guides');
    mkdirSync(path.join(root, 'tmp/docs-tooling/zh-CN/groups/guides'), {recursive: true});
    symlinkSync(outside, path.join(root, 'tmp/docs-tooling/zh-CN/groups/guides/generated'));
    write(outside, 'zh-CN/manifests/sentinel', 'keep\n');

    await expect(executePublicationGroup(
      {site: 'zh-CN', group: 'guides', stage: 'validate'},
      {repositoryRoot: root, environment: {DOCS_TOOLING_GUIDES_STAGE: 'assembled'}},
    )).rejects.toThrow(/symlink|ancestor|stage|unsafe/i);
    expect(readFileSync(path.join(outside, 'zh-CN/manifests/sentinel'), 'utf8')).toBe('keep\n');

    write(outside, 'zh-CN/manifests/guides-source-publication.json', serializeSourcePublicationManifest(files, {records: files.map(file => ({
      path: file,
      sha256: createHash('sha256').update(`outside ${file}\n`).digest('hex'),
      docToken: null,
      revisionId: null,
    }))}));
    await expect(executePublicationGroup(
      {site: 'zh-CN', group: 'guides', stage: 'publish'},
      {repositoryRoot: root, atomicReplace: vi.fn(async () => undefined)},
    )).rejects.toThrow(/symlink|ancestor|stage|unsafe/i);
    expect(readFileSync(path.join(outside, 'zh-CN/manifests/sentinel'), 'utf8')).toBe('keep\n');
  });

  it('rejects a symlinked baseline restore ancestor without deleting or copying outside', async () => {
    const root = temporaryRoot();
    const baselineRoot = temporaryRoot();
    const outside = temporaryRoot();
    const manifest = serializeSourcePublicationManifest([], {repositoryRoot: root});
    write(root, 'generated/zh-CN/manifests/guides-source-publication.json', manifest);
    write(baselineRoot, 'generated/zh-CN/manifests/guides-source-publication.json', manifest);
    write(outside, 'baseline-restore/sentinel', 'keep\n');
    mkdirSync(path.join(root, 'tmp/docs-tooling/zh-CN'), {recursive: true});
    symlinkSync(outside, path.join(root, 'tmp/docs-tooling/zh-CN/groups'));

    await expect(executePublicationGroup(
      {site: 'zh-CN', group: 'guides', stage: 'fetch'},
      {
        repositoryRoot: root,
        environment: {DOCS_TOOLING_GUIDES_STAGE: 'baseline', DOCS_TOOLING_BASELINE_ROOT: baselineRoot},
      },
    )).rejects.toThrow(/symlink|ancestor|stage|unsafe/i);
    expect(readFileSync(path.join(outside, 'baseline-restore/sentinel'), 'utf8')).toBe('keep\n');
    expect(existsSync(path.join(root, 'tmp/docs-tooling/zh-CN/guides'))).toBe(false);
  });

  it('rejects a symlinked baseline restore final entry without deleting or copying outside', async () => {
    const root = temporaryRoot();
    const baselineRoot = temporaryRoot();
    const outside = temporaryRoot();
    const manifest = serializeSourcePublicationManifest([], {repositoryRoot: root});
    write(root, 'generated/zh-CN/manifests/guides-source-publication.json', manifest);
    write(baselineRoot, 'generated/zh-CN/manifests/guides-source-publication.json', manifest);
    write(outside, 'sentinel', 'keep\n');
    mkdirSync(path.join(root, 'tmp/docs-tooling/zh-CN/groups/guides'), {recursive: true});
    symlinkSync(outside, path.join(root, 'tmp/docs-tooling/zh-CN/groups/guides/baseline-restore'));

    await expect(executePublicationGroup(
      {site: 'zh-CN', group: 'guides', stage: 'fetch'},
      {
        repositoryRoot: root,
        environment: {DOCS_TOOLING_GUIDES_STAGE: 'baseline', DOCS_TOOLING_BASELINE_ROOT: baselineRoot},
      },
    )).rejects.toThrow(/symlink|stage|unsafe/i);
    expect(readFileSync(path.join(outside, 'sentinel'), 'utf8')).toBe('keep\n');
  });

  it('rejects a baseline manifest entry that resolves to a directory', async () => {
    const root = temporaryRoot();
    const baselineRoot = temporaryRoot();
    const directoryEntry = 'content/zh-CN/guides/tutorials/directory.md';
    write(root, 'generated/zh-CN/manifests/guides-source-publication.json', serializeSourcePublicationManifest([], {repositoryRoot: root}));
    write(baselineRoot, 'generated/zh-CN/manifests/guides-source-publication.json', serializeSourcePublicationManifest([directoryEntry], {records: [
      {path: directoryEntry, sha256: createHash('sha256').update('directory placeholder\n').digest('hex'), docToken: null, revisionId: null},
    ]}));
    write(baselineRoot, `${directoryEntry}/child.md`, 'not a regular manifest file\n');
    const atomicReplace = vi.fn(async () => {
      throw new Error('Atomic replacement must not run for a directory manifest entry');
    });

    await expect(executePublicationGroup(
      {site: 'zh-CN', group: 'guides', stage: 'fetch'},
      {
        repositoryRoot: root,
        environment: {DOCS_TOOLING_GUIDES_STAGE: 'baseline', DOCS_TOOLING_BASELINE_ROOT: baselineRoot},
        atomicReplace,
      },
    )).rejects.toThrow(/regular file|must be a file/i);
    expect(atomicReplace).not.toHaveBeenCalled();
  });

  it('cleans a partial baseline restore stage when manifest file copying fails', async () => {
    const root = temporaryRoot();
    const baselineRoot = temporaryRoot();
    const copiedFile = 'content/zh-CN/guides/tutorials/a.md';
    const missingFile = 'content/zh-CN/guides/tutorials/z.md';
    write(root, 'generated/zh-CN/manifests/guides-source-publication.json', serializeSourcePublicationManifest([], {repositoryRoot: root}));
    write(baselineRoot, copiedFile, 'copied before failure\n');
    write(
      baselineRoot,
      'generated/zh-CN/manifests/guides-source-publication.json',
      serializeSourcePublicationManifest([copiedFile, missingFile], {records: [
        {path: copiedFile, sha256: createHash('sha256').update('copied before failure\n').digest('hex'), docToken: null, revisionId: null},
        {path: missingFile, sha256: createHash('sha256').update('missing from baseline\n').digest('hex'), docToken: null, revisionId: null},
      ]}),
    );
    const atomicReplace = vi.fn(async () => undefined);

    await expect(executePublicationGroup(
      {site: 'zh-CN', group: 'guides', stage: 'fetch'},
      {
        repositoryRoot: root,
        environment: {DOCS_TOOLING_GUIDES_STAGE: 'baseline', DOCS_TOOLING_BASELINE_ROOT: baselineRoot},
        atomicReplace,
      },
    )).rejects.toThrow(/regular file|missing/i);

    expect(atomicReplace).not.toHaveBeenCalled();
    expect(existsSync(path.join(root, 'tmp/docs-tooling/zh-CN/groups/guides/baseline-restore'))).toBe(false);
  });

  it.each(['identical', 'bytes', 'mode', 'manifest', 'missing', 'journal'] as const)('only skips a fully matching baseline restore (%s)', async difference => {
    const root = temporaryRoot();
    const baseline = temporaryRoot();
    const page = 'content/zh-CN/guides/tutorials/stable.md';
    const manifest = 'generated/zh-CN/manifests/guides-source-publication.json';
    const files = [
      'content/zh-CN/guides/tutorials/home.md', page, 'content/zh-CN/byoc/stable.md', 'content/zh-CN/guides/tutorials/tools/stable.md',
      'generated/zh-CN/sidebars/guides.sidebar.js', 'generated/zh-CN/sidebars/guides-byoc.sidebar.js',
      'generated/zh-CN/sidebars/tools.sidebar.js',
    ];
    for (const dir of [root, baseline]) {
      for (const file of files) write(dir, file, file.endsWith('.js') ? 'module.exports = []\n' : 'kept\n');
      write(dir, manifest, serializeSourcePublicationManifest(files, {repositoryRoot: dir}));
    }
    if (difference === 'bytes') write(root, page, 'drift\n');
    if (difference === 'mode') chmodSync(path.join(root, page), 0o755);
    if (difference === 'manifest') write(root, manifest, unsafeManifest([...files].sort((a, b) => a.localeCompare(b, 'en'))));
    if (difference === 'missing') {
      for (const dir of [root, baseline]) rmSync(path.join(dir, page));
    }
    if (difference === 'journal') {
      const sorted = [...files, manifest].sort((a, b) => a.localeCompare(b, 'en'));
      const key = createHash('sha256').update(sorted.join('\0')).digest('hex').slice(0, 24);
      write(root, `.atomic-publication-${key}.journal.json`, '{}');
    }
    const replace = vi.fn(atomicReplace);
    const restore = executePublicationGroup({site: 'zh-CN', group: 'guides', stage: 'fetch'}, {
      repositoryRoot: root, atomicReplace: replace,
      environment: {DOCS_TOOLING_GUIDES_STAGE: 'baseline', DOCS_TOOLING_BASELINE_ROOT: baseline},
    });
    if (difference === 'missing') {
      await expect(restore).rejects.toThrow(/regular file|missing/i);
      expect(replace).not.toHaveBeenCalled();
      return;
    }
    if (difference === 'journal') {
      await expect(restore).rejects.toThrow(/journal|checksum/i);
      expect(replace).toHaveBeenCalledOnce();
      return;
    }
    await restore;
    expect(replace).toHaveBeenCalledTimes(difference === 'identical' ? 0 : 1);
    expect(ownedTreeCommit(root, [...files, manifest])).toBe(ownedTreeCommit(baseline, [...files, manifest]));
    expect(readFileSync(path.join(root, 'tmp/docs-tooling/zh-CN/guides', page), 'utf8')).toBe('kept\n');
  });

  it('prepares a drifted live baseline including source-owned Tools content', async () => {
    const root = temporaryRoot();
    const baselineRoot = temporaryRoot();
    const currentFiles = [
      'content/zh-CN/guides/tutorials/home.md',
      'content/zh-CN/guides/tutorials/current.md',
      'content/zh-CN/byoc/current.md',
      'content/zh-CN/guides/tutorials/tools/current.md',
      'generated/zh-CN/sidebars/guides.sidebar.js',
      'generated/zh-CN/sidebars/guides-byoc.sidebar.js',
      'generated/zh-CN/sidebars/tools.sidebar.js',
    ];
    const baselineFiles = [
      'content/zh-CN/guides/tutorials/home.md',
      'content/zh-CN/guides/tutorials/baseline.md',
      'content/zh-CN/byoc/baseline.md',
      'content/zh-CN/guides/tutorials/tools/baseline.md',
      'generated/zh-CN/sidebars/guides.sidebar.js',
      'generated/zh-CN/sidebars/guides-byoc.sidebar.js',
      'generated/zh-CN/sidebars/tools.sidebar.js',
    ];
    for (const file of currentFiles) write(root, file, `current ${file}\n`);
    for (const file of baselineFiles) write(baselineRoot, file, `baseline ${file}\n`);
    write(root, 'generated/zh-CN/sidebars/guides.sidebar.js', 'module.exports = []\n');
    write(baselineRoot, 'generated/zh-CN/sidebars/guides.sidebar.js', 'module.exports = []\n');
    write(root, 'generated/zh-CN/manifests/guides-source-publication.json', serializeSourcePublicationManifest(currentFiles, {repositoryRoot: root}));
    write(baselineRoot, 'generated/zh-CN/manifests/guides-source-publication.json', serializeSourcePublicationManifest(baselineFiles, {repositoryRoot: baselineRoot}));

    const stable = path.join(root, 'generated/zh-CN/sidebars/guides.sidebar.js');
    const inode = statSync(stable).ino;
    await executePublicationGroup(
      {site: 'zh-CN', group: 'guides', stage: 'fetch'},
      {
        repositoryRoot: root,
        environment: {
          DOCS_TOOLING_GUIDES_STAGE: 'baseline',
          DOCS_TOOLING_BASELINE_ROOT: baselineRoot,
        },
      },
    );

    expect(statSync(stable).ino).toBe(inode);
    expect(readFileSync(path.join(root, 'content/zh-CN/guides/tutorials/baseline.md'), 'utf8')).toContain('baseline');
    expect(() => readFileSync(path.join(root, 'content/zh-CN/guides/tutorials/current.md'), 'utf8')).toThrow();
    expect(readFileSync(path.join(root, 'content/zh-CN/guides/tutorials/tools/baseline.md'), 'utf8')).toContain('baseline');
    expect(readFileSync(path.join(root, 'generated/zh-CN/sidebars/tools.sidebar.js'), 'utf8')).toContain('baseline');
    expect(readFileSync(path.join(root, 'tmp/docs-tooling/zh-CN/guides/content/zh-CN/guides/tutorials/baseline.md'), 'utf8')).toContain('baseline');
  });

  it('publishes manifest-owned Cloud, BYOC, and Tools without touching Chinese Reference', async () => {
    const root = temporaryRoot();
    const groupStage = 'tmp/docs-tooling/zh-CN/groups/guides';
    write(root, 'content/zh-CN/guides/tutorials/home.md', 'translated home stays\n');
    write(root, 'content/zh-CN/guides/tutorials/old.md', 'old\n');
    write(root, 'content/zh-CN/guides/tutorials/tools/old.md', 'old tools\n');
    write(root, 'content/zh-CN/byoc/old.md', 'old\n');
    write(root, 'content/zh-CN/reference/api/python/keep.md', 'reference stays\n');
    write(root, 'generated/zh-CN/sidebars/guides.sidebar.js', 'old sidebar\n');
    write(root, 'generated/zh-CN/sidebars/guides-byoc.sidebar.js', 'old byoc sidebar\n');
    write(root, 'generated/zh-CN/sidebars/tools.sidebar.js', 'old tools sidebar\n');
    write(root, 'generated/zh-CN/manifests/guides-source-publication.json', serializeSourcePublicationManifest([
      'content/zh-CN/guides/tutorials/home.md',
      'content/zh-CN/guides/tutorials/old.md',
      'content/zh-CN/guides/tutorials/tools/old.md',
      'content/zh-CN/byoc/old.md',
      'generated/zh-CN/sidebars/guides.sidebar.js',
      'generated/zh-CN/sidebars/guides-byoc.sidebar.js',
      'generated/zh-CN/sidebars/tools.sidebar.js',
    ], {repositoryRoot: root}));
    write(root, 'tmp/docs-tooling/zh-CN/guides/content/zh-CN/guides/tutorials/new.md', 'new\n');
    write(root, 'tmp/docs-tooling/zh-CN/guides/content/zh-CN/guides/tutorials/tools/new.md', 'new tools\n');
    write(root, 'tmp/docs-tooling/zh-CN/guides/generated/zh-CN/sidebars/guides.sidebar.js', 'new sidebar\n');
    write(root, 'tmp/docs-tooling/zh-CN/guides/generated/zh-CN/sidebars/tools.sidebar.js', 'new tools sidebar\n');
    write(root, 'tmp/docs-tooling/zh-CN/guides-byoc/content/zh-CN/byoc/tutorials/new.md', 'new\n');
    write(root, 'tmp/docs-tooling/zh-CN/guides-byoc/generated/zh-CN/sidebars/guides-byoc.sidebar.js', 'new byoc sidebar\n');
    const stable = path.join(root, 'generated/zh-CN/sidebars/guides.sidebar.js');
    writeFileSync(stable, 'new sidebar\n');
    const inode = statSync(stable).ino;
    const nextFiles = [
      'content/zh-CN/guides/tutorials/new.md',
      'content/zh-CN/guides/tutorials/tools/new.md',
      'content/zh-CN/byoc/tutorials/new.md',
      'generated/zh-CN/sidebars/guides.sidebar.js',
      'generated/zh-CN/sidebars/guides-byoc.sidebar.js',
      'generated/zh-CN/sidebars/tools.sidebar.js',
    ];
    write(root, `${groupStage}/generated/zh-CN/manifests/guides-source-publication.json`, serializeSourcePublicationManifest(nextFiles, {records: [
      stagedRecordFor(root, 'guides', 'content/zh-CN/guides/tutorials/new.md'),
      stagedRecordFor(root, 'guides', 'content/zh-CN/guides/tutorials/tools/new.md'),
      stagedRecordFor(root, 'guides-byoc', 'content/zh-CN/byoc/tutorials/new.md'),
      stagedRecordFor(root, 'guides', 'generated/zh-CN/sidebars/guides.sidebar.js'),
      stagedRecordFor(root, 'guides-byoc', 'generated/zh-CN/sidebars/guides-byoc.sidebar.js'),
      stagedRecordFor(root, 'guides', 'generated/zh-CN/sidebars/tools.sidebar.js'),
    ]}));
    writePublicationGroupDiagnostics(root, 'zh-CN', 'guides');
    writeManualStageDiagnostics(root, 'zh-CN', 'guides', 'guides');
    writeManualStageDiagnostics(root, 'zh-CN', 'guides', 'guides-byoc');
    await executePublicationGroup(
      {site: 'zh-CN', group: 'guides', stage: 'validate'},
      {repositoryRoot: root, aliyunOssValidator: {validatePublication: vi.fn().mockResolvedValue(undefined)}},
    );

    await executePublicationGroup(
      {site: 'zh-CN', group: 'guides', stage: 'publish'},
      {repositoryRoot: root},
    );

    expect(statSync(stable).ino).toBe(inode);
    expect(readFileSync(path.join(root, 'content/zh-CN/guides/tutorials/new.md'), 'utf8')).toBe('new\n');
    expect(readFileSync(path.join(root, 'content/zh-CN/guides/tutorials/home.md'), 'utf8')).toBe('translated home stays\n');
    expect(readFileSync(path.join(root, 'content/zh-CN/byoc/tutorials/new.md'), 'utf8')).toBe('new\n');
    expect(readFileSync(path.join(root, 'content/zh-CN/guides/tutorials/tools/new.md'), 'utf8')).toBe('new tools\n');
    expect(readFileSync(path.join(root, 'generated/zh-CN/sidebars/tools.sidebar.js'), 'utf8')).toBe('new tools sidebar\n');
    expect(readFileSync(path.join(root, 'content/zh-CN/reference/api/python/keep.md'), 'utf8')).toBe('reference stays\n');
    expect(JSON.parse(readFileSync(path.join(root, 'generated/zh-CN/manifests/guides-source-publication.json'), 'utf8')).files)
      .toEqual([...nextFiles].sort((left, right) => left.localeCompare(right, 'en')));
    expect(() => readFileSync(path.join(root, 'content/zh-CN/guides/tutorials/old.md'), 'utf8')).toThrow();
    expect(ownedTreeCommit(root, nextFiles)).toMatch(/^sha256:/);
  });

  it('rejects an ordinary Chinese Guides mutation after fetch diagnostics', async () => {
    const root = temporaryRoot();
    const currentFiles = [
      'content/zh-CN/guides/tutorials/ordinary.md',
      'generated/zh-CN/sidebars/guides.sidebar.js',
      'generated/zh-CN/sidebars/guides-byoc.sidebar.js',
    ];
    for (const file of currentFiles) write(root, file, `current ${file}\n`);
    write(root, 'generated/zh-CN/manifests/guides-source-publication.json', serializeSourcePublicationManifest(currentFiles, {repositoryRoot: root}));
    write(root, 'tmp/docs-tooling/zh-CN/guides/content/zh-CN/guides/tutorials/ordinary.md', 'staged ordinary\n');
    write(root, 'tmp/docs-tooling/zh-CN/guides/generated/zh-CN/sidebars/guides.sidebar.js', 'staged guides sidebar\n');
    write(root, 'tmp/docs-tooling/zh-CN/guides-byoc/generated/zh-CN/sidebars/guides-byoc.sidebar.js', 'staged byoc sidebar\n');
    mkdirSync(path.join(root, 'tmp/docs-tooling/zh-CN/guides-byoc/content/zh-CN/byoc/tutorials'), {recursive: true});
    write(root, 'tmp/docs-tooling/zh-CN/groups/guides/generated/zh-CN/manifests/guides-source-publication.json', serializeSourcePublicationManifest(currentFiles, {records: [
      stagedRecordFor(root, 'guides', 'content/zh-CN/guides/tutorials/ordinary.md'),
      stagedRecordFor(root, 'guides', 'generated/zh-CN/sidebars/guides.sidebar.js'),
      stagedRecordFor(root, 'guides-byoc', 'generated/zh-CN/sidebars/guides-byoc.sidebar.js'),
    ]}));
    writePublicationGroupDiagnostics(root, 'zh-CN', 'guides');
    await validatePreparedGuides(root);
    write(root, 'content/zh-CN/guides/tutorials/ordinary.md', 'changed after fetch\n');

    await expect(executePublicationGroup(
      {site: 'zh-CN', group: 'guides', stage: 'publish'},
      {repositoryRoot: root},
    )).rejects.toThrow(/stale.*publication baseline|live owned files changed/i);
    expect(readFileSync(path.join(root, 'content/zh-CN/guides/tutorials/ordinary.md'), 'utf8')).toBe('changed after fetch\n');
  });

  it('serializes different Chinese Guides manifest sets under one stable site and group fence', async () => {
    const root = temporaryRoot();
    const shared = 'content/zh-CN/guides/tutorials/a.md';
    const sidebar = 'generated/zh-CN/sidebars/guides.sidebar.js';
    const byocSidebar = 'generated/zh-CN/sidebars/guides-byoc.sidebar.js';
    const currentFiles = [shared, sidebar, byocSidebar];
    for (const file of currentFiles) write(root, file, `current ${file}\n`);
    write(root, 'generated/zh-CN/manifests/guides-source-publication.json', serializeSourcePublicationManifest(currentFiles, {repositoryRoot: root}));
    write(root, `tmp/docs-tooling/zh-CN/guides/${shared}`, 'candidate A\n');
    write(root, `tmp/docs-tooling/zh-CN/guides/${sidebar}`, 'candidate sidebar\n');
    write(root, `tmp/docs-tooling/zh-CN/guides-byoc/${byocSidebar}`, 'candidate byoc sidebar\n');
    mkdirSync(path.join(root, 'tmp/docs-tooling/zh-CN/guides-byoc/content/zh-CN/byoc/tutorials'), {recursive: true});
    write(root, 'tmp/docs-tooling/zh-CN/groups/guides/generated/zh-CN/manifests/guides-source-publication.json', serializeSourcePublicationManifest(currentFiles, {records: [
      stagedRecordFor(root, 'guides', shared),
      stagedRecordFor(root, 'guides', sidebar),
      stagedRecordFor(root, 'guides-byoc', byocSidebar),
    ]}));
    writePublicationGroupDiagnostics(root, 'zh-CN', 'guides');
    await validatePreparedGuides(root);

    let releaseFirst!: () => void;
    const firstBlocked = new Promise<void>(resolve => { releaseFirst = resolve; });
    let firstEntered!: () => void;
    const firstStarted = new Promise<void>(resolve => { firstEntered = resolve; });
    const firstReplace = vi.fn(async () => {
      firstEntered();
      await firstBlocked;
      write(root, shared, 'published by A,B\n');
      write(root, 'content/zh-CN/guides/tutorials/b.md', 'published B\n');
      write(root, 'generated/zh-CN/manifests/guides-source-publication.json', serializeSourcePublicationManifest([
        shared, 'content/zh-CN/guides/tutorials/b.md', sidebar, byocSidebar,
      ], {repositoryRoot: root}));
    });
    const secondReplace = vi.fn(async () => undefined);

    const first = executePublicationGroup(
      {site: 'zh-CN', group: 'guides', stage: 'publish'},
      {repositoryRoot: root, atomicReplace: firstReplace},
    );
    await firstStarted;
    const second = executePublicationGroup(
      {site: 'zh-CN', group: 'guides', stage: 'publish'},
      {repositoryRoot: root, atomicReplace: secondReplace},
    );
    await new Promise(resolve => setTimeout(resolve, 30));
    expect(secondReplace).not.toHaveBeenCalled();

    releaseFirst();
    await first;
    await expect(second).rejects.toThrow(/stale.*publication baseline|live owned files changed/i);
    expect(secondReplace).not.toHaveBeenCalled();
    expect(readFileSync(path.join(root, shared), 'utf8')).toBe('published by A,B\n');
  });

  it('rechecks the attestation inside the stable fence before a waiting atomic replacement', async () => {
    const root = temporaryRoot();
    const {stagedFile} = preparedGuidesStage(root);
    await validatePreparedGuides(root);
    const liveBefore = readFileSync(path.join(root, 'content/zh-CN/guides/tutorials/a.md'), 'utf8');
    let releaseFirst!: () => void;
    const firstBlocked = new Promise<void>(resolve => { releaseFirst = resolve; });
    let firstEntered!: () => void;
    const firstStarted = new Promise<void>(resolve => { firstEntered = resolve; });
    const firstReplace = vi.fn(async () => {
      firstEntered();
      await firstBlocked;
    });
    const secondReplace = vi.fn(async () => undefined);

    const first = executePublicationGroup(
      {site: 'zh-CN', group: 'guides', stage: 'publish'},
      {repositoryRoot: root, atomicReplace: firstReplace},
    );
    await firstStarted;
    const second = executePublicationGroup(
      {site: 'zh-CN', group: 'guides', stage: 'publish'},
      {repositoryRoot: root, atomicReplace: secondReplace},
    );
    await new Promise(resolve => setTimeout(resolve, 30));
    expect(secondReplace).not.toHaveBeenCalled();
    write(root, stagedFile, 'tampered while waiting for fence\n');
    releaseFirst();
    await first;
    await expect(second).rejects.toThrow(/changed after validate|attestation|validated stage/i);
    expect(secondReplace).not.toHaveBeenCalled();
    expect(readFileSync(path.join(root, 'content/zh-CN/guides/tutorials/a.md'), 'utf8')).toBe(liveBefore);
  });

  it('rejects the retired Tools translation manifest as non-publication evidence', async () => {
    const root = temporaryRoot();
    expect(() => serializeSourcePublicationManifest([
      'generated/zh-CN/manifests/tools-translations.json',
    ], {repositoryRoot: root})).toThrow(/retired manifest not-publication-evidence: generated\/zh-CN\/manifests\/tools-translations\.json/u);
  });

  it('rejects the deprecated import manifest outside source ownership', async () => {
    const root = temporaryRoot();
    expect(() => serializeSourcePublicationManifest([
      'generated/zh-CN/manifests/import.json',
    ], {repositoryRoot: root})).toThrow(/retired manifest deprecated: generated\/zh-CN\/manifests\/import\.json/u);
  });

  it('rejects manifest records that do not match files or hashes', () => {
    const files = ['content/zh-CN/guides/tutorials/a.md'];
    expect(() => serializeSourcePublicationManifest(files, {records: []})).toThrow(/records must match files/i);
    expect(() => serializeSourcePublicationManifest(files, {records: [
      {path: files[0], sha256: 'not-a-hash', docToken: null, revisionId: null},
    ]})).toThrow(/records must match files/i);
    expect(() => serializeSourcePublicationManifest(files, {records: [
      {path: 'content/zh-CN/guides/tutorials/other.md', sha256: createHash('sha256').update('x\n').digest('hex'), docToken: null, revisionId: null},
    ]})).toThrow(/records must match files/i);
  });

  it('migrates a legacy 4-key Chinese Guides manifest into the records schema in place', () => {
    const root = temporaryRoot();
    const group = resolvePublicationGroup('zh-CN', 'guides');
    const file = 'content/zh-CN/guides/tutorials/a.md';
    write(root, file, 'legacy a\n');
    const manifest = parseSourcePublicationManifest(unsafeManifest([file]), group, root);
    expect(manifest.records).toHaveLength(1);
    expect(manifest.records[0].path).toBe(file);
    expect(manifest.records[0].sha256).toBe(createHash('sha256').update('legacy a\n').digest('hex'));
    expect(manifest.records[0].docToken).toBeNull();
    expect(manifest.records[0].revisionId).toBeNull();
  });

  it('fails closed when a legacy manifest file is missing or unsafe', () => {
    const root = temporaryRoot();
    const group = resolvePublicationGroup('zh-CN', 'guides');
    const file = 'content/zh-CN/guides/tutorials/a.md';
    expect(() => parseSourcePublicationManifest(unsafeManifest([file]), group, root)).toThrow(/missing or unsafe/i);
  });

  it('rejects a legacy manifest with an unexpected extra key', () => {
    const root = temporaryRoot();
    const group = resolvePublicationGroup('zh-CN', 'guides');
    const legacy = JSON.stringify({schemaVersion: 1, site: 'zh-CN', group: 'guides', files: [], extra: true}, null, 2) + '\n';
    expect(() => parseSourcePublicationManifest(legacy, group, root)).toThrow(/exactly schemaVersion, site, group, files, and records/i);
  });

  it('validates staged publication file hashes against manifest records', async () => {
    const root = temporaryRoot();
    const stagedFile = 'content/zh-CN/guides/tutorials/a.md';
    const stagedSidebar = 'generated/zh-CN/sidebars/guides.sidebar.js';
    const byocSidebar = 'generated/zh-CN/sidebars/guides-byoc.sidebar.js';
    write(root, `tmp/docs-tooling/zh-CN/guides/${stagedFile}`, 'staged a\n');
    write(root, `tmp/docs-tooling/zh-CN/guides/${stagedSidebar}`, 'staged sidebar\n');
    write(root, 'tmp/docs-tooling/zh-CN/guides-byoc/generated/zh-CN/sidebars/guides-byoc.sidebar.js', 'staged byoc sidebar\n');
    mkdirSync(path.join(root, 'tmp/docs-tooling/zh-CN/guides-byoc/content/zh-CN/byoc/tutorials'), {recursive: true});
    write(root, 'tmp/docs-tooling/zh-CN/groups/guides/generated/zh-CN/manifests/guides-source-publication.json', serializeSourcePublicationManifest([
      stagedFile, stagedSidebar, byocSidebar,
    ], {records: [
      stagedRecordFor(root, 'guides', stagedFile),
      stagedRecordFor(root, 'guides', stagedSidebar),
      stagedRecordFor(root, 'guides-byoc', byocSidebar),
    ]}));
    writePublicationGroupDiagnostics(root, 'zh-CN', 'guides');
    await validatePreparedGuides(root);

    // Tamper the staged copy: the recorded hash must fail closed.
    write(root, `tmp/docs-tooling/zh-CN/guides/${stagedFile}`, 'tampered staged a\n');
    await expect(executePublicationGroup(
      {site: 'zh-CN', group: 'guides', stage: 'validate'},
      {repositoryRoot: root, aliyunOssValidator: {validatePublication: vi.fn().mockResolvedValue(undefined)}},
    )).rejects.toThrow(/hash mismatch/i);
  });

  it('binds staged Feishu evidence from the snapshot candidate and published token frontmatter', async () => {
    const root = temporaryRoot();
    const stagedFile = 'content/zh-CN/guides/tutorials/a.md';
    const sidebar = 'generated/zh-CN/sidebars/guides.sidebar.js';
    const byocSidebar = 'generated/zh-CN/sidebars/guides-byoc.sidebar.js';
    const files = [stagedFile, sidebar, byocSidebar];
    write(root, 'content/zh-CN/guides/tutorials/home.md', '---\ntoken: homeToken\n---\nlive home\n');
    for (const file of files) write(root, file, `live ${file}\n`);
    write(root, 'generated/zh-CN/manifests/guides-source-publication.json', serializeSourcePublicationManifest(files, {repositoryRoot: root}));
    write(root, `tmp/docs-tooling/zh-CN/guides/${stagedFile}`, '---\ntoken: DOCtokenA\n---\nstaged a\n');
    write(root, `tmp/docs-tooling/zh-CN/guides/${sidebar}`, 'staged sidebar\n');
    write(root, 'tmp/docs-tooling/zh-CN/guides-byoc/generated/zh-CN/sidebars/guides-byoc.sidebar.js', 'staged byoc sidebar\n');
    mkdirSync(path.join(root, 'tmp/docs-tooling/zh-CN/guides-byoc/content/zh-CN/byoc/tutorials'), {recursive: true});
    write(root, 'packages/docs-tooling/src/lark/meta/reports/guides-source-snapshot-candidate.json', `${JSON.stringify({
      schema_version: 3,
      manual: 'guides',
      targets_built: [],
      build_env: 'uat',
      generated_at: '2026-09-04T00:00:00.000Z',
      source_dir: 'packages/docs-tooling/src/lark/meta/sources/guides-zh-CN',
      records: [
        {record_id: 'rec1', table_id: 'tbl1', placement_type: 'canonical', title: 'A', doc_token: 'DOCtokenA', source_file: 'DOCtokenA.json', source_hash: '0'.repeat(64), outgoing_tokens: [], node_metadata: {revision_id: '42'}},
      ],
      navigation_records: [],
      table_digests: {},
    })}\n`);
    writePublicationGroupDiagnostics(root, 'zh-CN', 'guides');

    const stagedFiles = new Map([
      [`tmp/docs-tooling/zh-CN/guides/${stagedFile}`, '---\ntoken: DOCtokenA\n---\nstaged a\n'],
      [`tmp/docs-tooling/zh-CN/guides/${sidebar}`, 'staged sidebar\n'],
      ['tmp/docs-tooling/zh-CN/guides-byoc/generated/zh-CN/sidebars/guides-byoc.sidebar.js', 'staged byoc sidebar\n'],
    ]);
    const fetchKeepsStagedFiles = (context: CommandContext): void => {
      const staged = publicationStagePaths(context);
      mkdirSync(staged.outputPath, {recursive: true});
      mkdirSync(path.dirname(staged.sidebarPath), {recursive: true});
      writeFileSync(staged.sidebarPath, 'module.exports = []\n');
      for (const [relative, contents] of stagedFiles) {
        const target = path.join(context.repositoryRoot, relative);
        if (!path.relative(context.stagePath, target).startsWith('..')) {
          mkdirSync(path.dirname(target), {recursive: true});
          writeFileSync(target, contents);
        }
      }
    };

    await executePublicationGroup(
      {site: 'zh-CN', group: 'guides', stage: 'fetch'},
      {repositoryRoot: root, fetch: fetchKeepsStagedFiles},
    );

    const staged = JSON.parse(readFileSync(path.join(root, 'tmp/docs-tooling/zh-CN/groups/guides/generated/zh-CN/manifests/guides-source-publication.json'), 'utf8'));
    type StagedRecord = {path: string; sha256: string; docToken: string | null; revisionId: string | null};
    const byPath = new Map<string, StagedRecord>(staged.records.map((record: StagedRecord) => [record.path, record]));
    expect(byPath.get(stagedFile)).toEqual({
      path: stagedFile,
      sha256: createHash('sha256').update('---\ntoken: DOCtokenA\n---\nstaged a\n').digest('hex'),
      docToken: 'DOCtokenA',
      revisionId: '42',
    });
    expect(byPath.get(sidebar)).toEqual({path: sidebar, sha256: byPath.get(sidebar).sha256, docToken: null, revisionId: null});
    expect(byPath.get(byocSidebar)).toEqual({path: byocSidebar, sha256: byPath.get(byocSidebar).sha256, docToken: null, revisionId: null});
    expect(byPath.has('content/zh-CN/guides/tutorials/home.md')).toBe(false);
  });

  it('rejects duplicate Feishu tokens in the Guides snapshot candidate', async () => {
    const root = temporaryRoot();
    write(root, 'packages/docs-tooling/src/lark/meta/reports/guides-source-snapshot-candidate.json', `${JSON.stringify({
      records: [
        {doc_token: 'DOCduplicate', node_metadata: {revision_id: '1'}},
        {doc_token: 'DOCduplicate', node_metadata: {revision_id: '2'}},
      ],
    })}\n`);

    expect(() => guidesSnapshotEvidence(root, resolvePublicationGroup('zh-CN', 'guides')))
      .toThrow(/duplicate doc token: DOCduplicate/i);
  });
});

describe('shared manual producer fetch', () => {
  it('runs the registered whole-manual producer through the real fetch path', async () => {
    const root = temporaryRoot();
    const {createManualDemo, git, sourceDir} = await import('../shared-docs/testing/manual/demo');
    const demo = await createManualDemo(root);
    const commit = await git(demo.repo, 'rev-parse', 'HEAD');
    writeFileSync(path.join(demo.sharedDocs, 'lock.yaml'), `schema_version: 1\ncurrent: ${commit}\nnext: ${commit}\n`);
    write(root, 'content/en/reference/api/nodejs/nodejs/nodejs.md', '---\nsidebar_label: "Overview"\n---\n\n# Node.js SDK\n');
    write(root, 'config/reference-navigation.json', `${JSON.stringify({targets: [{sidebar: 'node', landingPage: 'api/nodejs/nodejs/nodejs.md'}]})}\n`);
    // The producer resolves the record's tooling identity from the checkout HEAD,
    // so the fixture repository must be a real Git repository.
    await git(root, 'init', '--quiet', '--initial-branch=master');
    await git(root, 'add', '.');
    await git(root, 'commit', '--quiet', '-m', 'Fixture workspace');
    // The producer resets the scratch recursively (so it must live outside every
    // checkout) and rejects symlinked ancestors (macOS /tmp), so the test realpaths it.
    const scratch = realpathSync(mkdtempSync(path.join(tmpdir(), 'docs-tooling-shared-scratch-')));
    try {
      await executePublicationGroup(
        {site: 'en', group: 'node', stage: 'fetch'},
        {repositoryRoot: root, environment: {
          DOCS_TOOLING_SHARED_UPSTREAM: demo.repo,
          DOCS_TOOLING_SHARED_SCRATCH: scratch,
          IMAGE_BED_URL: 'https://images.example.com/bed',
        }},
      );

      const stage = path.join(root, 'tmp/docs-tooling/en/node');
      const outputDir = path.join(stage, 'content/en/reference/api/nodejs/nodejs');
      expect(existsSync(path.join(outputDir, 'Collections/Collections-createCollection.md'))).toBe(true);
      expect(existsSync(path.join(outputDir, 'Client/Client-MilvusClientV2.md'))).toBe(true);
      const stagedPage = readFileSync(path.join(outputDir, 'Collections/Collections-createCollection.md'), 'utf8');
      expect(stagedPage).toContain('title: "createCollection() | Node.js"');
      // The imageless demo has no image-bed addresses; the group-relative doc link still
      // resolves to its projected publication route.
      expect(stagedPage).toContain('[MilvusClientV2](./Client-MilvusClientV2)');
      const record = JSON.parse(readFileSync(path.join(stage, 'generated/en/manifests/shared-manuals/node.json'), 'utf8'));
      expect(record.group).toBe('node');
      const sidebar = JSON.parse(readFileSync(path.join(stage, 'generated/en/sidebars/node.sidebar.js'), 'utf8').replace(/^module\.exports = /u, ''));
      expect(sidebar[0]).toEqual({type: 'doc', id: 'api/nodejs/nodejs/nodejs', label: 'Overview'});
      expect(existsSync(path.join(scratch, 'images'))).toBe(true);
    } finally {
      rmSync(scratch, {recursive: true, force: true});
    }
  }, 180_000);

  it('publishes the whole-manual record through the full lane twice without a stale baseline', async () => {
    // Regression for the first production node fetch (run 44283079178): the record
    // replacement target was absent from the diagnostics owned-target set, so the
    // publication compare-and-swap hashed one path more than the capture and every
    // shared-source publish failed as a stale baseline.
    const root = temporaryRoot();
    const {createManualDemo, git} = await import('../shared-docs/testing/manual/demo');
    const demo = await createManualDemo(root);
    const commit = await git(demo.repo, 'rev-parse', 'HEAD');
    writeFileSync(path.join(demo.sharedDocs, 'lock.yaml'), `schema_version: 1\ncurrent: ${commit}\nnext: ${commit}\n`);
    write(root, 'content/en/reference/api/nodejs/nodejs/nodejs.md', '---\nsidebar_label: "Overview"\n---\n\n# Node.js SDK\n');
    write(root, 'config/reference-navigation.json', `${JSON.stringify({targets: [{sidebar: 'node', landingPage: 'api/nodejs/nodejs/nodejs.md'}]})}\n`);
    await git(root, 'init', '--quiet', '--initial-branch=master');
    await git(root, 'add', '.');
    await git(root, 'commit', '--quiet', '-m', 'Fixture workspace');
    const scratch = realpathSync(mkdtempSync(path.join(tmpdir(), 'docs-tooling-shared-scratch-')));
    const environment = {
      DOCS_TOOLING_SHARED_UPSTREAM: demo.repo,
      DOCS_TOOLING_SHARED_SCRATCH: scratch,
      IMAGE_BED_URL: 'https://images.example.com/bed',
    };
    try {
      for (let round = 0; round < 2; round += 1) {
        await executePublicationGroup({site: 'en', group: 'node', stage: 'fetch'}, {repositoryRoot: root, environment});
        await executePublicationGroup({site: 'en', group: 'node', stage: 'validate'}, {repositoryRoot: root, environment});
        await executePublicationGroup({site: 'en', group: 'node', stage: 'publish'}, {repositoryRoot: root, environment});
        // The record reaches the workspace and the derived sidebar replaces the live one.
        const recordPath = path.join(root, 'generated/en/manifests/shared-manuals/node.json');
        expect(JSON.parse(readFileSync(recordPath, 'utf8')).group).toBe('node');
        expect(existsSync(path.join(root, 'content/en/reference/api/nodejs/nodejs/Collections/Collections-createCollection.md'))).toBe(true);
        expect(existsSync(path.join(root, 'content/en/reference/api/nodejs/nodejs/nodejs.md'))).toBe(true);
        expect(existsSync(path.join(root, 'generated/en/sidebars/node.sidebar.js'))).toBe(true);
        // The published record must not be double-counted: its path appears once in the
        // diagnostics owned-target set that the next round's baseline hashes.
        const diagnostics = JSON.parse(readFileSync(path.join(root, 'tmp/docs-tooling/en/node/.publication-diagnostics.json'), 'utf8'));
        expect(diagnostics.ownedTargets?.filter((owned: string) => owned === 'generated/en/manifests/shared-manuals/node.json')).toHaveLength(1);
      }
    } finally {
      rmSync(scratch, {recursive: true, force: true});
    }
  }, 240_000);

  it('fails closed when the shared producer environment is incomplete', async () => {
    const root = temporaryRoot();
    const {createManualDemo, git} = await import('../shared-docs/testing/manual/demo');
    const demo = await createManualDemo(root);
    const commit = await git(demo.repo, 'rev-parse', 'HEAD');
    writeFileSync(path.join(demo.sharedDocs, 'lock.yaml'), `schema_version: 1\ncurrent: ${commit}\nnext: ${commit}\n`);
    write(root, 'content/en/reference/api/nodejs/nodejs/nodejs.md', '---\nsidebar_label: "Overview"\n---\n\n# Node.js SDK\n');
    const scratch = realpathSync(mkdtempSync(path.join(tmpdir(), 'docs-tooling-shared-scratch-')));
    try {
      await expect(executePublicationGroup(
        {site: 'en', group: 'node', stage: 'fetch'},
        {repositoryRoot: root, environment: {DOCS_TOOLING_SHARED_SCRATCH: scratch, IMAGE_BED_URL: 'https://images.example.com/bed'}},
      )).rejects.toThrow(/DOCS_TOOLING_SHARED_UPSTREAM/);
    } finally {
      rmSync(scratch, {recursive: true, force: true});
    }
  }, 60_000);
});
