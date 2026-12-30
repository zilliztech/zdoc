#!/usr/bin/env node
import {createHash} from 'node:crypto';
import {appendFileSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

import type {AliyunOssValidator} from '@zilliz/publication-adapters';
import {config as loadDotenv} from 'dotenv';

import {executeDocsToolingCommand, executeReferenceDocsToolingCommand, parseCliArgs} from './cli.ts';
import {manualRegistry, resolveGuidesSourceConfig} from './manuals/registry.ts';
import {checkLinks} from './links/check.ts';
import {checkBrokenLinks} from './links/brokenLinks.ts';
import {checkProductDocLinks} from './links/checkProductDocLinks.ts';
import {analyzeBrokenLinksCommand} from './links/brokenLinkAnalysis.ts';
import {reportBrokenLinksCommand} from './links/reportBrokenLinks.ts';
import {reportCanonicalLinksCommand} from './links/reportCanonicalLinks.ts';
import {reportExternalLinksCommand} from './links/reportExternalLinks.ts';
import {applyMdxPatches, validateFrontmatter} from './mdx/index.ts';
import {executeReportCard} from './reporting/lark.ts';
import type {
  RevisionGroup,
  RevisionInventory,
  SourceSnapshot,
} from './lark/revisionInventory.ts';
import {validateTranslationCoverage} from './translation/validate.ts';
import {TranslationTargetIdSchema} from './translation/schema.ts';
import {assertSafeRepositoryRelativePath, resolveOwnedRepositoryPath} from './validation/ownership.ts';
import {executePublicationGroup, parsePublishGroupArgs} from './workflows/run.ts';
import {listPublicationGroups, resolvePublicationGroupWorkflow} from './workflows/groups.ts';

const requireFromDocsTooling = createRequire(import.meta.url);

const ALIYUN_VALIDATOR_PROVIDER = 'DOCS_TOOLING_ALIYUN_VALIDATOR_PROVIDER';
const ALIYUN_STORAGE_ENVIRONMENT = [
  'OSS_ACCESS_KEY_ID',
  'OSS_ACCESS_KEY_SECRET',
  'OSS_REGION',
  'OSS_BUCKET',
  'OSS_ENDPOINT',
] as const;
type RevisionInventoryModule = typeof import('./lark/revisionInventory.ts');

let revisionInventoryModule: Promise<RevisionInventoryModule> | undefined;

function loadRevisionInventoryModule(): Promise<RevisionInventoryModule> {
  if (!revisionInventoryModule) {
    const injected = (globalThis as typeof globalThis & {
      __DOCS_TOOLING_REVISION_INVENTORY__?: RevisionInventoryModule
    }).__DOCS_TOOLING_REVISION_INVENTORY__;
    if (injected) return Promise.resolve(injected);
    const {loadTypeScript} = requireFromDocsTooling('../../../scripts/lib/load-typescript.js') as {
      loadTypeScript: (modulePath: string) => RevisionInventoryModule;
    };
    revisionInventoryModule = Promise.resolve(
      loadTypeScript(path.join(path.dirname(process.argv[1]), 'lark/revisionInventory.ts')),
    );
  }
  return revisionInventoryModule;
}

function parseOptions(argv: string[]): Record<string, string | boolean> {
  const options: Record<string, string | boolean> = {};
  for (let index = 0; index < argv.length; index += 1) {
    const item = argv[index];
    if (!item.startsWith('--')) throw new Error(`Unexpected argument: ${item}`);
    const key = item.slice(2).replace(/-([a-z])/gu, (_match, letter: string) => letter.toUpperCase());
    const next = argv[index + 1];
    options[key] = next && !next.startsWith('--') ? argv[++index] : true;
  }
  return options;
}

function requiredOption(options: Record<string, string | boolean>, key: string): string {
  const value = options[key];
  if (typeof value !== 'string' || !value) throw new Error(`--${key.replace(/[A-Z]/gu, letter => `-${letter.toLowerCase()}`)} is required`);
  return value;
}

function revisionGroup(value: string): RevisionGroup {
  if (!listPublicationGroups('en').includes(value)) throw new Error(`Unsupported revision inventory group: ${value}`);
  return value as RevisionGroup;
}

function resolveSafeRevisionPath(
  repositoryRoot: string,
  relativePath: string,
  label: string,
  mustExist: boolean,
): string {
  const target = resolveOwnedRepositoryPath(repositoryRoot, relativePath, label);
  let current = path.resolve(repositoryRoot);
  for (const segment of relativePath.split('/')) {
    current = path.join(current, segment);
    if (!existsSync(current)) break;
    if (lstatSync(current).isSymbolicLink()) throw new Error(`${label} must not use symlinks: ${relativePath}`);
  }
  if (mustExist && !existsSync(target)) throw new Error(`${label} is missing: ${relativePath}`);
  return target;
}

function readJsonFile(file: string, label: string): unknown {
  try {
    return JSON.parse(readFileSync(file, 'utf8')) as unknown;
  } catch (error) {
    throw new Error(`${label} is malformed JSON: ${error instanceof Error ? error.message : String(error)}`);
  }
}

function readSourceSnapshot(repositoryRoot: string, relativePath: string): SourceSnapshot {
  const value = readJsonFile(resolveSafeRevisionPath(repositoryRoot, relativePath, 'Revision snapshot path', true), 'Revision snapshot');
  if (typeof value !== 'object' || value === null || Array.isArray(value) || !Array.isArray((value as {records?: unknown}).records)) {
    throw new Error(`Revision snapshot must be a container with a records array: ${relativePath}`);
  }
  return value as SourceSnapshot;
}

async function readRevisionInventory(file: string, label: string): Promise<RevisionInventory> {
  const value = readJsonFile(file, label);
  const {validateRevisionInventory} = await loadRevisionInventoryModule();
  validateRevisionInventory(value);
  return value as RevisionInventory;
}

function writeRepositoryFile(repositoryRoot: string, relativePath: string, contents: string, label: string): void {
  const file = resolveSafeRevisionPath(repositoryRoot, relativePath, label, false);
  mkdirSync(path.dirname(file), {recursive: true});
  writeFileSync(file, contents);
}

async function executeRevisionInventoryBuild(argv: string[], repositoryRoot: string): Promise<void> {
  if (argv[1] !== 'build') throw new Error('revision-inventory action must be build');
  const options = parseOptions(argv.slice(2));
  const group = revisionGroup(requiredOption(options, 'group'));
  const snapshotOption = options.snapshot;
  // Snapshot availability follows the group's own sources: Lark-fetched groups resolve
  // source snapshots, while spec-generated (rest) and shared-docs (Git-pinned, design 10)
  // groups legitimately have none. This mirrors the fetch workflow's hasLarkSources gate.
  const {hasLarkSources} = resolvePublicationGroupWorkflow('en', group);
  if (!hasLarkSources && snapshotOption !== undefined) {
    throw new Error(`Publication group ${group} has no Lark sources; revision inventory does not accept snapshots`);
  }
  if (hasLarkSources && (typeof snapshotOption !== 'string' || !snapshotOption)) throw new Error('--snapshot is required');
  const snapshotPaths = typeof snapshotOption === 'string' ? snapshotOption.split(',') : [];
  if (snapshotPaths.some(value => !value)) throw new Error('--snapshot must contain repository-relative paths');
  const baselinePath = requiredOption(options, 'baseline');
  const outputPath = requiredOption(options, 'output');
  const reportDir = requiredOption(options, 'reportDir');
  assertSafeRepositoryRelativePath(reportDir, 'Revision report directory');
  const generatedAt = requiredOption(options, 'generatedAt');
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/u.test(generatedAt)
    || !Number.isFinite(Date.parse(generatedAt))) {
    throw new Error('--generated-at must be an ISO date string');
  }

  const snapshots = snapshotPaths.map(value => readSourceSnapshot(repositoryRoot, value));
  const complete = snapshots.every(snapshot => snapshot.records.every(record => !record.node_metadata?.fetch_error));
  const baselineFile = resolveSafeRevisionPath(repositoryRoot, baselinePath, 'Revision baseline path', false);
  const baselineBytes = existsSync(baselineFile) ? readFileSync(baselineFile, 'utf8') : undefined;
  const baseline = baselineBytes === undefined ? null : await readRevisionInventory(baselineFile, 'Revision baseline');
  if (baseline && baseline.group !== group) throw new Error(`Revision baseline group must be ${group}`);
  const {
    buildRevisionInventory,
    diffRevisionInventories,
    editedToday,
    renderRevisionDiffMarkdown,
    serializeRevisionInventory,
  } = await loadRevisionInventoryModule();
  const sharedReceiptsByRecordId = new Map<string, import('./shared-docs/core/handoff/source-state.ts').SharedReceipt>();
  const cloudReceiptsByRecordId = new Map<string, import('./cloud-docs/core/types.ts').CloudPageReceipt>();
  for (const record of snapshots.flatMap(snapshot => snapshot.records)) {
    if (record.source_kind === undefined) continue;
    if (record.source_kind === 'cloud-page') {
      const {validateCloudSnapshotRecord} = await import('./cloud-docs/core/handoff/source-state.ts');
      const {validateCloudPageReceipt} = await import('./cloud-docs/core/receipt.ts');
      const meta = validateCloudSnapshotRecord(record);
      try {
        const receiptFile = resolveSafeRevisionPath(repositoryRoot, meta.record, 'Cloud receipt path', true);
        const receipt = validateCloudPageReceipt(readJsonFile(receiptFile, 'Cloud receipt'), meta.page);
        for (const output of receipt.outputs) {
          const expectedFile = resolveSafeRevisionPath(repositoryRoot, output.path, 'Cloud output path', true);
          const actualSha = createHash('sha256').update(readFileSync(expectedFile)).digest('hex');
          if (actualSha !== output.sha256) {
            throw new Error(`Published cloud output hash mismatch for ${output.path}`);
          }
        }
        cloudReceiptsByRecordId.set(record.record_id!, receipt);
      } catch (error) {
        throw new Error(`Invalid cloud receipt for ${record.record_id}: ${error instanceof Error ? error.message : String(error)}`);
      }
      continue;
    }
    const {validateSharedSnapshotRecord, readSharedReceipt} = requireFromDocsTooling('./lark/sharedPageRouting.js') as
      typeof import('./shared-docs/core/handoff/source-state.ts') & typeof import('./shared-docs/adapters/handoff/routing.ts');
    validateSharedSnapshotRecord(record);
    try {
      const receipt = readSharedReceipt(repositoryRoot, record.shared_page!);
      const {validatePublishedReceipt} = requireFromDocsTooling('./lark/sharedPagePublication.js');
      validatePublishedReceipt(receipt, record, {workspace: repositoryRoot});
      sharedReceiptsByRecordId.set(record.record_id!, receipt);
    } catch (error) { throw new Error(`Invalid shared receipt for ${record.record_id}: ${error instanceof Error ? error.message : String(error)}`); }
  }
  const candidate = buildRevisionInventory({
    group,
    complete,
    generatedAt,
    sourceRunId: requiredOption(options, 'sourceRunId'),
    snapshots,
    sharedReceiptsByRecordId,
    cloudReceiptsByRecordId,
  });
  const sharedSources = snapshots.flatMap(snapshot => snapshot.records).filter(record => record.source_kind === 'shared-page').map(record => {
    const receipt = sharedReceiptsByRecordId.get(record.record_id!)!;
    const outputPaths = receipt.outputs.map(output => {
      const publication = manualRegistry.find(manual => manual.id === output.manual)?.publications.en;
      if (!publication) throw new Error(`Unknown shared receipt manual: ${output.manual}`);
      return output.path.startsWith(`${publication.contentRoot}/`) ? output.path : `${publication.contentRoot}/${output.path}`;
    }).sort();
    if ((record.output_paths || []).length && JSON.stringify([...record.output_paths!].sort()) !== JSON.stringify(outputPaths)) {
      throw new Error(`Shared receipt output paths do not match snapshot record: ${record.record_id}`);
    }
    return {recordId: record.record_id!, page: record.shared_page!.page, receiptPath: record.shared_page!.record, outputPaths};
  });
  const cloudSources = snapshots.flatMap(snapshot => snapshot.records).filter(record => record.source_kind === 'cloud-page').map(record => {
    const receipt = cloudReceiptsByRecordId.get(record.record_id!)!;
    const outputPaths = receipt.outputs.map(output => output.path).sort();
    if ((record.output_paths || []).length && JSON.stringify([...record.output_paths!].sort()) !== JSON.stringify(outputPaths)) {
      throw new Error(`Cloud receipt output paths do not match snapshot record: ${record.record_id}`);
    }
    return {recordId: record.record_id!, page: record.cloud_page!.page, receiptPath: record.cloud_page!.record, outputPaths};
  });
  const gitOwnedPaths = new Set([
    ...sharedSources.flatMap(source => source.outputPaths),
    ...cloudSources.flatMap(source => source.outputPaths),
  ]);
  const noLongerFeishuOwnedTokens = (baseline?.records || []).filter(record => record.contentPath && gitOwnedPaths.has(record.contentPath)).map(record => record.canonicalToken);
  const changes = diffRevisionInventories(baseline, candidate, {noLongerFeishuOwnedTokens});
  const inventoryBytes = serializeRevisionInventory(candidate, baseline && baselineBytes !== undefined
    ? {inventory: baseline, bytes: baselineBytes}
    : undefined);
  const authoritativeReplacements = changes
    .filter(change => change.previousContentPath && change.contentPath && change.previousContentPath !== change.contentPath)
    .map(change => ({
      sourcePath: change.previousContentPath!,
      replacementSourcePath: change.contentPath!,
      authority: `lark-revision:${candidate.sourceRunId}:${change.canonicalToken}`,
    }))
    .sort((left, right) => left.sourcePath.localeCompare(right.sourcePath, 'en'));
  const report = {
    group,
    changes,
    authoritativeReplacements,
    ...(sharedSources.length ? {sharedSources} : {}),
    ...(cloudSources.length ? {cloudSources} : {}),
    editedToday: editedToday(candidate.records, new Date(generatedAt)),
  };
  writeRepositoryFile(repositoryRoot, outputPath, inventoryBytes, 'Revision inventory output path');
  writeRepositoryFile(repositoryRoot, `${reportDir}/${group}.json`, `${JSON.stringify(report, null, 2)}\n`, 'Revision JSON report path');
  writeRepositoryFile(repositoryRoot, `${reportDir}/${group}.md`, renderRevisionDiffMarkdown(group, changes), 'Revision Markdown report path');
  process.stdout.write(`Revision inventory built for ${group}.\n`);
}

async function validateCommittedRevisionInventories(argv: string[], repositoryRoot: string): Promise<void> {
  const options = parseOptions(argv.slice(1));
  const site = requiredOption(options, 'site');
  if (site !== 'en' && site !== 'zh-CN') throw new Error('Revision inventory validation supports only --site en or --site zh-CN');
  for (const group of listPublicationGroups('en')) {
    // A reference manual that is registered but not yet fetched (its content and generated
    // sidebars are dev-owned and produced by the fetch pipeline) has no revision inventory on
    // this branch — skip it, mirroring the unseeded-manual tolerance in validate-reference and
    // Reference sidebar derivation.
    const manual = manualRegistry.find(candidate => candidate.id === group);
    if (manual?.kind === 'reference' && manual.publications.en
      && !existsSync(path.join(repositoryRoot, manual.publications.en.sidebarPath))) {
      continue;
    }
    // A reference manual generated from pinned in-repo fragments (Terraform P0)
    // has no fetch unit and no receipt pipeline at all, so no revision inventory
    // can exist on any branch — its provenance lives in the derivation manifest.
    // The sync candidate materializes its sidebar during regeneration before
    // this validation runs, so the unseeded-sidebar tolerance above cannot
    // cover it there.
    if (manual?.kind === 'reference' && manual.publications.en
      && ['terraform', 'cloud-sdk'].includes(manual.sources[manual.publications.en.source]?.sourceType ?? '')) {
      continue;
    }
    const relativePath = `generated/en/manifests/lark-revisions/${group}.json`;
    const file = resolveSafeRevisionPath(repositoryRoot, relativePath, 'Revision inventory path', true);
    const inventory = await readRevisionInventory(file, `Revision inventory ${group}`);
    if (inventory.group !== group) throw new Error(`Revision inventory ${group} has group ${inventory.group}`);
  }
  if (site === 'zh-CN') {
    const {parseSourcePublicationManifest, validateSourcePublicationManifestFiles} = await import('./workflows/run.ts');
    const {resolvePublicationGroup} = await import('./workflows/groups.ts');
    const group = resolvePublicationGroup('zh-CN', 'guides');
    if (!group.publicationManifest) throw new Error('Chinese Guides publication manifest is not registered');
    const manifestPath = path.join(repositoryRoot, group.publicationManifest);
    const manifestContents = readFileSync(manifestPath, 'utf8');
    const manifest = parseSourcePublicationManifest(manifestContents, group, repositoryRoot);
    const hasBoundEvidence = Object.prototype.hasOwnProperty.call(JSON.parse(manifestContents), 'records');
    validateSourcePublicationManifestFiles(repositoryRoot, group, manifest, {validateFeishuAnchors: hasBoundEvidence});
  }
  process.stdout.write('Revision inventories validated.\n');
}

function assertNoSymlinkedInput(repositoryRoot: string, relativePath: string): string {
  assertSafeRepositoryRelativePath(relativePath, 'MDX input path');
  const target = resolveOwnedRepositoryPath(repositoryRoot, relativePath, 'MDX input path');
  let current = path.resolve(repositoryRoot);
  for (const segment of relativePath.split('/')) {
    current = path.join(current, segment);
    if (!existsSync(current)) throw new Error(`MDX input path does not exist: ${relativePath}`);
    if (lstatSync(current).isSymbolicLink()) throw new Error(`MDX input path must not use symlinks: ${relativePath}`);
  }
  return target;
}

async function validateMdxPath(repositoryRoot: string, relativePath: string, verbose: boolean, write: boolean): Promise<void> {
  const input = assertNoSymlinkedInput(repositoryRoot, relativePath);
  const files: string[] = [];
  const visit = (current: string): void => {
    for (const entry of readdirSync(current, {withFileTypes: true})) {
      const target = path.join(current, entry.name);
      if (entry.isSymbolicLink()) throw new Error(`MDX input must not use symlinks: ${path.relative(repositoryRoot, target)}`);
      if (entry.isDirectory()) visit(target);
      else if (entry.isFile() && /\.mdx?$/u.test(entry.name)) files.push(target);
    }
  };
  const inputStats = lstatSync(input);
  if (inputStats.isDirectory()) visit(input);
  else if (inputStats.isFile() && /\.mdx?$/u.test(input)) files.push(input);
  else throw new Error(`MDX input path must be a Markdown file or directory: ${relativePath}`);
  let patched = 0;
  for (const file of files) {
    if (verbose) process.stdout.write(`Processing ${path.relative(repositoryRoot, file)}...\n`);
    const original = readFileSync(file, 'utf8');
    validateFrontmatter(original, path.relative(repositoryRoot, file));
    const result = await applyMdxPatches(original);
    if (result !== original) {
      if (write) {
        writeFileSync(file, result);
        process.stdout.write(`Patched: ${path.relative(repositoryRoot, file)}\n`);
      } else if (verbose) {
        process.stdout.write(`Requires patch: ${path.relative(repositoryRoot, file)}\n`);
      }
      patched += 1;
    }
  }
  const outcome = write ? 'patched' : 'require patches';
  process.stdout.write(`MDX validation completed. ${patched}/${files.length} files ${outcome}.\n`);
}

async function executeExplicitCommand(argv: string[], repositoryRoot: string): Promise<boolean> {
  if (argv[0] === 'features') {
    if (argv[1] === 'impact') {
      const options = parseOptions(argv.slice(2));
      for (const key of Object.keys(options)) {
        if (key !== 'base' && key !== 'head') throw new Error(`Unknown features impact option: --${key}`);
      }
      // The pinned TOC reader also loads extensionless Shared adapter imports.
      // Use the workspace loader for both native and wrapped CLI invocations.
      const {loadTypeScript} = requireFromDocsTooling('../../../scripts/lib/load-typescript.js') as {
        loadTypeScript: (file: string) => typeof import('./features/impact.ts');
      };
      const {featureImpact} = loadTypeScript(requireFromDocsTooling.resolve('./features/impact.ts'));
      const impact = featureImpact(repositoryRoot, requiredOption(options, 'base'), requiredOption(options, 'head'));
      process.stdout.write(JSON.stringify(impact, null, 2) + '\n');
      return true;
    }
    if (argv[1] !== 'report') throw new Error('Usage: features report [--promote <id>] | features impact --base <sha> --head <sha>');
    const options = parseOptions(argv.slice(2));
    for (const key of Object.keys(options)) {
      if (key !== 'promote') throw new Error(`Unknown features report option: --${key}`);
    }
    const {releaseReport} = await import('./features/report.ts');
    const promote = options.promote === undefined ? undefined : requiredOption(options, 'promote');
    process.stdout.write(JSON.stringify(releaseReport(repositoryRoot, promote), null, 2) + '\n');
    return true;
  }
  if (argv[0] === 'shared-docs') {
    if (argv[1] === 'update') {
      let options: Record<string, string | boolean>;
      try {
        options = parseOptions(argv.slice(2));
        const allowed = ['sharedDocs', 'repo', 'dev', 'out', 'mode', 'masterSha', 'devSha', 'sourceSha', 'comparisonMasterSha', 'pages', 'evidenceRun', 'evidenceZip'];
        for (const key of Object.keys(options)) {
          if (!allowed.includes(key)) throw new Error(`Unknown update option: --${key}`);
          requiredOption(options, key);
        }
      } catch (error) { process.stderr.write(`${String(error)}\n`); process.exitCode = 2; return true; }
      const {runUpdate} = await import('./shared-docs/commands/update.ts');
      process.exitCode = await runUpdate(options as unknown as import('./shared-docs/commands/update.ts').UpdateOptions,
        text => process.stdout.write(text), repositoryRoot);
      return true;
    }

    if (argv[1] === 'lock') {
      const options = parseOptions(argv.slice(2));
      for (const key of Object.keys(options)) {
        if (!['sharedDocs', 'repo', 'page', 'fromFork'].includes(key)) throw new Error(`Unknown lock option: --${key}`);
      }
      if (options.fromFork !== undefined && options.fromFork !== true) throw new Error('--from-fork must be a flag');
      const {runLock} = await import('./shared-docs/commands/lock.ts');
      if (options.fromFork === true) {
        process.exitCode = await runLock({fromFork: true});
        return true;
      }
      process.exitCode = await runLock({sharedDocs: requiredOption(options, 'sharedDocs'), repo: requiredOption(options, 'repo'),
        page: options.page === undefined ? undefined : requiredOption(options, 'page')}, text => process.stdout.write(text), repositoryRoot);
      return true;
    }
    if (argv[1] === 'links-seed') {
      const options = parseOptions(argv.slice(2));
      for (const key of Object.keys(options)) {
        if (!['sharedDocs', 'repo', 'commit', 'dev', 'out'].includes(key)) throw new Error(`Unknown links-seed option: --${key}`);
      }
      const {runLinksSeed} = await import('./shared-docs/commands/links-seed.ts');
      process.exitCode = await runLinksSeed({sharedDocs: requiredOption(options, 'sharedDocs'), repo: requiredOption(options, 'repo'), dev: requiredOption(options, 'dev'),
        out: requiredOption(options, 'out'), commit: options.commit === undefined ? undefined : requiredOption(options, 'commit')},
      text => process.stdout.write(text), repositoryRoot);
      return true;
    }
    if (argv[1] === 'build') {
      const options = parseOptions(argv.slice(2));
      for (const key of Object.keys(options)) {
        if (!['sharedDocs', 'repo', 'dev', 'out', 'page', 'imageTimeout', 'requireRegisteredContent', 'sharedConfig'].includes(key)) throw new Error(`Unknown build option: --${key}`);
      }
      const {runBuild} = await import('./shared-docs/commands/build.ts');
      process.exitCode = await runBuild({sharedDocs: requiredOption(options, 'sharedDocs'), repo: requiredOption(options, 'repo'),
        dev: requiredOption(options, 'dev'), out: requiredOption(options, 'out'),
        page: options.page === undefined ? undefined : requiredOption(options, 'page'),
        requireRegisteredContent: options.requireRegisteredContent === true,
        sharedConfig: options.sharedConfig === undefined ? undefined : requiredOption(options, 'sharedConfig'),
        imageTimeout: options.imageTimeout === undefined ? undefined : Number(requiredOption(options, 'imageTimeout'))}, text => process.stdout.write(text), {repositoryRoot});
      return true;
    }
    if (argv[1] === 'adopt-variant') {
      const options = parseOptions(argv.slice(2));
      for (const key of Object.keys(options)) {
        if (!['sharedDocs', 'page', 'pull', 'ref', 'promote', 'dryRun'].includes(key)) throw new Error(`Unknown adopt-variant option: --${key}`);
      }
      if (options.promote !== undefined && options.promote !== true) throw new Error('--promote must be a flag');
      if (options.dryRun !== undefined && options.dryRun !== true) throw new Error('--dry-run must be a flag');
      if (options.pull !== undefined && typeof options.pull !== 'string') throw new Error('--pull requires a value');
      const {runAdoptVariant} = await import('./shared-docs/commands/adopt-variant.ts');
      process.exitCode = await runAdoptVariant({sharedDocs: requiredOption(options, 'sharedDocs'), page: requiredOption(options, 'page'),
        pull: Number(requiredOption(options, 'pull')), ref: options.ref === undefined ? undefined : requiredOption(options, 'ref'),
        promote: options.promote === true, dryRun: options.dryRun === true}, text => process.stdout.write(text), repositoryRoot);
      return true;
    }
    if (argv[1] === 'promote') {
      const options = parseOptions(argv.slice(2));
      for (const key of Object.keys(options)) {
        if (!['sharedDocs', 'repo', 'dev', 'out'].includes(key)) throw new Error(`Unknown promote option: --${key}`);
      }
      const {manualPromote} = await import('./shared-docs/commands/promote.ts');
      process.exitCode = await manualPromote({sharedDocs: requiredOption(options, 'sharedDocs'), repo: requiredOption(options, 'repo'),
        dev: requiredOption(options, 'dev'), out: requiredOption(options, 'out')},
        text => process.stdout.write(text), repositoryRoot);
      return true;
    }
    if (argv[1] === 'upload-images') {
      const options = parseOptions(argv.slice(2));
      for (const key of Object.keys(options)) {
        if (!['group', 'record', 'scratch'].includes(key)) throw new Error(`Unknown upload-images option: --${key}`);
      }
      const {runUploadImages} = await import('./shared-docs/commands/upload-images.ts');
      process.exitCode = await runUploadImages({group: requiredOption(options, 'group'), record: requiredOption(options, 'record'),
        scratch: requiredOption(options, 'scratch')}, text => process.stdout.write(text));
      return true;
    }
    if (argv[1] === 'cloud-discover') {
      const options = parseOptions(argv.slice(2));
      for (const key of Object.keys(options)) {
        if (!['sharedDocs', 'repo', 'sourceRepo', 'sourceRef', 'sourceTrack', 'sourceRepository', 'sourceSubpath', 'out', 'emitConfig', 'json'].includes(key)) {
          throw new Error(`Unknown cloud-discover option: --${key}`);
        }
      }
      for (const flag of ['emitConfig', 'json']) {
        if (options[flag] !== undefined && options[flag] !== true) throw new Error(`--${flag.replace(/[A-Z]/gu, letter => `-${letter.toLowerCase()}`)} must be a flag`);
      }
      const {runCloudDiscover} = await import('./shared-docs/commands/cloud-discover.ts');
      process.exitCode = await runCloudDiscover({
        sharedDocs: requiredOption(options, 'sharedDocs'),
        repo: requiredOption(options, 'repo'),
        out: requiredOption(options, 'out'),
        ...(options.sourceRepo === undefined ? {} : {sourceRepo: requiredOption(options, 'sourceRepo')}),
        ...(options.sourceRef === undefined ? {} : {sourceRef: requiredOption(options, 'sourceRef')}),
        ...(options.sourceTrack === undefined ? {} : {sourceTrack: requiredOption(options, 'sourceTrack')}),
        ...(options.sourceRepository === undefined ? {} : {sourceRepository: requiredOption(options, 'sourceRepository')}),
        ...(options.sourceSubpath === undefined ? {} : {sourceSubpath: requiredOption(options, 'sourceSubpath')}),
        ...(options.emitConfig === true ? {emitConfig: true} : {}),
        ...(options.json === true ? {json: true} : {}),
      }, text => process.stdout.write(text), repositoryRoot);
      return true;
    }
    if (argv[1] !== 'inspect') throw new Error('shared-docs action must be inspect, links-seed, build, lock, adopt-variant, update, promote, upload-images, cloud-discover or promote-guides');
    const options = parseOptions(argv.slice(2));
    for (const key of Object.keys(options)) {
      if (!['sharedDocs', 'page', 'repo', 'sharedConfig'].includes(key)) throw new Error(`Unknown inspect option: --${key}`);
    }
    const {runInspect} = await import('./shared-docs/commands/inspect.ts');
    process.exitCode = await runInspect({sharedDocs: requiredOption(options, 'sharedDocs'), page: requiredOption(options, 'page'),
      repo: requiredOption(options, 'repo'),
      sharedConfig: options.sharedConfig === undefined ? undefined : requiredOption(options, 'sharedConfig')}, text => process.stdout.write(text), repositoryRoot);
    return true;
  }
  if (argv[0] === 'localized-docs') {
    if (argv[1] === 'check') {
      let options: Record<string, string | boolean>;
      try {
        options = parseOptions(argv.slice(2));
        for (const key of Object.keys(options)) {
          if (!['root', 'page', 'sharedConfig'].includes(key)) throw new Error(`Unknown localized-docs check option: --${key}`);
          requiredOption(options, key);
        }
        requiredOption(options, 'root');
      } catch (error) { process.stderr.write(`${String(error)}\n`); process.exitCode = 2; return true; }
      const {runCheck} = await import('./localized-docs/commands/check.ts');
      process.exitCode = await runCheck({
        root: String(options.root),
        ...(options.page !== undefined ? {page: String(options.page)} : {}),
        ...(options.sharedConfig !== undefined ? {sharedConfig: String(options.sharedConfig)} : {}),
        repositoryRoot,
      }, text => process.stdout.write(text), text => process.stderr.write(text));
      return true;
    }
    if (argv[1] === 'build') {
      let options: Record<string, string | boolean>;
      try {
        options = parseOptions(argv.slice(2));
        for (const key of Object.keys(options)) {
          if (!['root', 'out', 'page', 'sharedConfig'].includes(key)) throw new Error(`Unknown localized-docs build option: --${key}`);
          requiredOption(options, key);
        }
        requiredOption(options, 'root');
        requiredOption(options, 'out');
      } catch (error) { process.stderr.write(`${String(error)}\n`); process.exitCode = 2; return true; }
      const {runBuild} = await import('./localized-docs/commands/build.ts');
      process.exitCode = await runBuild({
        root: String(options.root),
        out: String(options.out),
        ...(options.page !== undefined ? {page: String(options.page)} : {}),
        ...(options.sharedConfig !== undefined ? {sharedConfig: String(options.sharedConfig)} : {}),
        repositoryRoot,
      }, text => process.stdout.write(text), text => process.stderr.write(text));
      return true;
    }
    if (argv[1] === 'draft') {
      let options: Record<string, string | boolean>;
      try {
        options = parseOptions(argv.slice(2));
        const allowed = [
          'root',
          'page',
          'enNew',
          'enBase',
          'out',
          'provider',
          'enNewManifest',
          'enBaseManifest',
          'devRoot',
          'devCommit',
          'reviewedPr',
          'updatedAt',
          'styleGuide',
          'localeContractRoot',
          'sharedConfig',
        ];
        for (const key of Object.keys(options)) {
          if (!allowed.includes(key)) throw new Error(`Unknown localized-docs draft option: --${key}`);
          requiredOption(options, key);
        }
        requiredOption(options, 'root');
        requiredOption(options, 'page');
        requiredOption(options, 'enNew');
        requiredOption(options, 'out');
      } catch (error) { process.stderr.write(`${String(error)}\n`); process.exitCode = 2; return true; }
      const {runDraft} = await import('./localized-docs/commands/draft.ts');
      process.exitCode = await runDraft({
        root: String(options.root),
        page: String(options.page),
        enNew: String(options.enNew),
        out: String(options.out),
        ...(options.enBase !== undefined ? {enBase: String(options.enBase)} : {}),
        ...(options.provider !== undefined ? {provider: String(options.provider)} : {}),
        ...(options.enNewManifest !== undefined ? {enNewManifest: String(options.enNewManifest)} : {}),
        ...(options.enBaseManifest !== undefined ? {enBaseManifest: String(options.enBaseManifest)} : {}),
        ...(options.devRoot !== undefined ? {devRoot: String(options.devRoot)} : {}),
        ...(options.devCommit !== undefined ? {devCommit: String(options.devCommit)} : {}),
        ...(options.reviewedPr !== undefined ? {reviewedPr: String(options.reviewedPr)} : {}),
        ...(options.updatedAt !== undefined ? {updatedAt: String(options.updatedAt)} : {}),
        ...(options.styleGuide !== undefined ? {styleGuide: String(options.styleGuide)} : {}),
        ...(options.localeContractRoot !== undefined ? {localeContractRoot: String(options.localeContractRoot)} : {}),
        ...(options.sharedConfig !== undefined ? {sharedConfig: String(options.sharedConfig)} : {}),
      }, text => process.stdout.write(text), text => process.stderr.write(text), repositoryRoot);
      return true;
    }
    if (argv[1] === 'pr-check') {
      let options: import('./localized-docs/commands/pr-check.ts').PrCheckOptions;
      try {
        const {parsePrCheckArgs} = await import('./localized-docs/commands/pr-check.ts');
        options = parsePrCheckArgs(argv.slice(2));
      } catch (error) { process.stderr.write(`${String(error)}\n`); process.exitCode = 2; return true; }
      const {runPrCheck} = await import('./localized-docs/commands/pr-check.ts');
      process.exitCode = await runPrCheck({...options, repositoryRoot}, text => process.stdout.write(text), text => process.stderr.write(text));
      return true;
    }
    if (argv[1] === 'bootstrap') {
      let options: import('./localized-docs/commands/bootstrap.ts').BootstrapOptions;
      try {
        const {parseBootstrapArgs} = await import('./localized-docs/commands/bootstrap.ts');
        options = parseBootstrapArgs(argv.slice(2));
      } catch (error) { process.stderr.write(`${String(error)}\n`); process.exitCode = 2; return true; }
      const {runBootstrap} = await import('./localized-docs/commands/bootstrap.ts');
      process.exitCode = await runBootstrap(options, text => process.stdout.write(text), text => process.stderr.write(text), repositoryRoot);
      return true;
    }
    if (argv[1] === 'schedule') {
      let options: import('./localized-docs/commands/schedule.ts').ScheduleOptions;
      try {
        const {parseScheduleArgs} = await import('./localized-docs/commands/schedule.ts');
        options = parseScheduleArgs(argv.slice(2));
      } catch (error) { process.stderr.write(`${String(error)}\n`); process.exitCode = 2; return true; }
      const {runSchedule} = await import('./localized-docs/commands/schedule.ts');
      process.exitCode = await runSchedule(options, {
        write: text => process.stdout.write(text),
        writeError: text => process.stderr.write(text),
        repositoryRoot,
      });
      return true;
    }
    if (argv[1] === 'resolve-review') {
      const {resolveReview} = await import('./localized-docs/commands/resolve-review.ts');
      process.stdout.write(await resolveReview(argv.slice(2), repositoryRoot) + '\n');
      return true;
    }
    if (argv[1] === 'repair-baselines') {
      const {parseRepairArgs, repairBaselines} = await import('./localized-docs/commands/repair-baselines.ts');
      let options: ReturnType<typeof parseRepairArgs>;
      try {
        options = parseRepairArgs(argv.slice(2));
      } catch (error) { process.stderr.write(String(error) + '\n'); process.exitCode = 2; return true; }
      const report = await repairBaselines(options);
      process.stdout.write(JSON.stringify(report, null, 2) + '\n');
      process.exitCode = report.unresolved.length ? 1 : 0;
      return true;
    }
    if (argv[1] === 'backfill-code-rules') {
      let options: import('./localized-docs/commands/backfill-code-rules.ts').BackfillCodeRulesOptions;
      try {
        const {parseBackfillCodeRulesArgs} = await import('./localized-docs/commands/backfill-code-rules.ts');
        options = parseBackfillCodeRulesArgs(argv.slice(2));
      } catch (error) { process.stderr.write(`${String(error)}\n`); process.exitCode = 2; return true; }
      const {backfillCodeRules, renderBackfillReport} = await import('./localized-docs/commands/backfill-code-rules.ts');
      const report = await backfillCodeRules(path.resolve(repositoryRoot, options.root), options.include, options.apply);
      process.stdout.write(options.json ? `${JSON.stringify(report, null, 2)}\n` : renderBackfillReport(report));
      return true;
    }
    process.stderr.write('Error: localized-docs action must be check, build, draft, pr-check, bootstrap, schedule, resolve-review, repair-baselines, or backfill-code-rules\n');
    process.exitCode = 2;
    return true;
  }
  if (argv[0] === 'cloud-docs') {
    if (argv[1] === 'check') {
      let options: import('./cloud-docs/commands/check.ts').CheckOptions;
      try {
        const {parseCloudCheckArgs} = await import('./cloud-docs/commands/check.ts');
        options = parseCloudCheckArgs(argv.slice(2));
      } catch (error) {
        process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
        process.exitCode = 2;
        return true;
      }
      const {runCheck} = await import('./cloud-docs/commands/check.ts');
      process.exitCode = await runCheck(options);
      return true;
    }
    if (argv[1] === 'build') {
      let options: import('./cloud-docs/commands/build.ts').BuildOptions;
      try {
        const {parseCloudBuildArgs} = await import('./cloud-docs/commands/build.ts');
        options = parseCloudBuildArgs(argv.slice(2));
      } catch (error) {
        process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
        process.exitCode = 2;
        return true;
      }
      const {runBuild} = await import('./cloud-docs/commands/build.ts');
      process.exitCode = await runBuild(options);
      return true;
    }
    if (argv[1] === 'import-feishu') {
      let options: import('./cloud-docs/commands/import-feishu.ts').ImportFeishuOptions;
      try {
        const {parseImportFeishuArgs} = await import('./cloud-docs/commands/import-feishu.ts');
        options = parseImportFeishuArgs(argv.slice(2));
      } catch (error) {
        process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
        process.exitCode = 2;
        return true;
      }
      const {runImportFeishu} = await import('./cloud-docs/commands/import-feishu.ts');
      process.exitCode = await runImportFeishu(options);
      return true;
    }
    if (argv[1] === 'verify-migration') {
      let options: import('./cloud-docs/commands/verify-migration.ts').VerifyMigrationOptions;
      try {
        const {parseVerifyMigrationArgs} = await import('./cloud-docs/commands/verify-migration.ts');
        options = parseVerifyMigrationArgs(argv.slice(2));
      } catch (error) {
        process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
        process.exitCode = 2;
        return true;
      }
      const {runVerifyMigration} = await import('./cloud-docs/commands/verify-migration.ts');
      process.exitCode = await runVerifyMigration(options);
      return true;
    }
    if (argv[1] === 'pr-check') {
      let options: import('./cloud-docs/commands/pr-check.ts').PrCheckOptions;
      try {
        const {parseCloudPrCheckArgs} = await import('./cloud-docs/commands/pr-check.ts');
        options = parseCloudPrCheckArgs(argv.slice(2));
      } catch (error) {
        process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
        process.exitCode = 2;
        return true;
      }
      const {runPrCheck} = await import('./cloud-docs/commands/pr-check.ts');
      process.exitCode = await runPrCheck(options);
      return true;
    }
    if (argv[1] === 'offload-images') {
      let options: import('./cloud-docs/commands/offload-images.ts').OffloadImagesOptions;
      try {
        const {parseOffloadImagesArgs} = await import('./cloud-docs/commands/offload-images.ts');
        options = parseOffloadImagesArgs(argv.slice(2));
      } catch (error) {
        process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
        process.exitCode = 2;
        return true;
      }
      const {runOffloadImages} = await import('./cloud-docs/commands/offload-images.ts');
      process.exitCode = await runOffloadImages(options);
      return true;
    }
    process.stderr.write('Error: cloud-docs action must be check, build, pr-check, offload-images, import-feishu, or verify-migration\n');
    process.exitCode = 2;
    return true;
  }
  if (argv[0] === 'image') {
    if (argv[1] === 'upload') {
      let options: import('./cloud-docs/commands/image-upload.ts').ImageUploadCliOptions;
      try {
        const {parseImageUploadArgs} = await import('./cloud-docs/commands/image-upload.ts');
        options = parseImageUploadArgs(argv.slice(2));
      } catch (error) {
        process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
        process.exitCode = 2;
        return true;
      }
      const {runImageUpload} = await import('./cloud-docs/commands/image-upload.ts');
      process.exitCode = await runImageUpload(options);
      return true;
    }
    process.stderr.write('Error: image action must be upload\n');
    process.exitCode = 2;
    return true;
  }
  if (argv[0] === 'toc') {
    if (argv[1] === 'validate') {
      let options: import('./toc/commands/validate.ts').TocValidateOptions;
      try {
        const {parseTocValidateArgs} = await import('./toc/commands/validate.ts');
        options = parseTocValidateArgs(argv.slice(2));
      } catch (error) {
        process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
        process.exitCode = 2;
        return true;
      }
      const {runTocValidate} = await import('./toc/commands/validate.ts');
      process.exitCode = await runTocValidate({
        repositoryRoot,
        ...options,
      });
      return true;
    }
    if (argv[1] === 'build') {
      let options: import('./toc/commands/build.ts').TocBuildOptions;
      try {
        const {parseTocBuildArgs} = await import('./toc/commands/build.ts');
        options = parseTocBuildArgs(argv.slice(2));
      } catch (error) {
        process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
        process.exitCode = 2;
        return true;
      }
      const {runTocBuild} = await import('./toc/commands/build.ts');
      process.exitCode = await runTocBuild({
        repositoryRoot,
        ...options,
      });
      return true;
    }
    if (argv[1] === 'export-feishu') {
      let options: import('./toc/commands/export-feishu.ts').TocExportFeishuOptions;
      try {
        const {parseTocExportFeishuArgs} = await import('./toc/commands/export-feishu.ts');
        options = parseTocExportFeishuArgs(argv.slice(2));
      } catch (error) {
        process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
        process.exitCode = 2;
        return true;
      }
      const {runTocExportFeishu} = await import('./toc/commands/export-feishu.ts');
      process.exitCode = await runTocExportFeishu({
        repositoryRoot,
        ...options,
      });
      return true;
    }
    if (argv[1] === 'shadow-compare') {
      let options: import('./toc/commands/shadow-compare.ts').TocShadowCompareOptions;
      try {
        const {parseTocShadowCompareArgs} = await import('./toc/commands/shadow-compare.ts');
        options = parseTocShadowCompareArgs(argv.slice(2));
      } catch (error) {
        process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
        process.exitCode = 2;
        return true;
      }
      const {runTocShadowCompare} = await import('./toc/commands/shadow-compare.ts');
      process.exitCode = await runTocShadowCompare({
        repositoryRoot,
        ...options,
      });
      return true;
    }
    if (argv[1] === 'pr-diff') {
      let options: import('./toc/commands/pr-diff.ts').TocPrDiffOptions;
      try {
        const {parseTocPrDiffArgs} = await import('./toc/commands/pr-diff.ts');
        options = parseTocPrDiffArgs(argv.slice(2));
      } catch (error) {
        process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
        process.exitCode = 2;
        return true;
      }
      const {runTocPrDiff} = await import('./toc/commands/pr-diff.ts');
      process.exitCode = await runTocPrDiff({
        repositoryRoot,
        ...options,
      });
      return true;
    }
    process.stderr.write('Error: toc action must be validate, build, export-feishu, shadow-compare, or pr-diff\n');
    process.exitCode = 2;
    return true;
  }
  if (argv[0] === 'validate-publication-provider') {
    const options = parseOptions(argv.slice(1));
    const site = requiredOption(options, 'site');
    if (site !== 'en' && site !== 'zh-CN') throw new Error(`Unsupported documentation site: ${site}`);
    if (site === 'en') {
      process.stdout.write('English publication does not require a locale-specific validator.\n');
      return true;
    }
    const validator = await loadAliyunOssValidator(repositoryRoot, process.env);
    if (!validator) throw new Error('zh-CN publication validation requires explicit Aliyun OSS validator injection');
    for (const name of ALIYUN_STORAGE_ENVIRONMENT) {
      if (!process.env[name]) throw new Error(`Chinese publication requires Aliyun OSS storage configuration: ${name}`);
    }
    const imageBedUrl = process.env.IMAGE_BED_URL;
    if (!imageBedUrl) throw new Error('Chinese publication requires IMAGE_BED_URL');
    const imageBed = new URL(imageBedUrl);
    if (imageBed.protocol !== 'https:' || /(?:^|\.)s3(?:[.-][a-z0-9-]+)?\.amazonaws\.com$/iu.test(imageBed.hostname)) {
      throw new Error('Chinese publication IMAGE_BED_URL must use HTTPS Aliyun OSS storage, not Amazon S3');
    }
    process.stdout.write('Chinese publication validator is ready.\n');
    return true;
  }
  if (argv[0] === 'guides-source-config') {
    const options = parseOptions(argv.slice(1));
    const site = requiredOption(options, 'site');
    if (site !== 'en' && site !== 'zh-CN') throw new Error(`Unsupported Guides site: ${site}`);
    const output = requiredOption(options, 'githubOutput');
    const config = resolveGuidesSourceConfig(site);
    appendFileSync(output, Object.entries(config)
      .map(([key, value]) => `${key.replace(/[A-Z]/gu, letter => `_${letter.toLowerCase()}`)}=${value}\n`)
      .join(''));
    return true;
  }
  if (argv[0] === 'revision-inventory') {
    await executeRevisionInventoryBuild(argv, repositoryRoot);
    return true;
  }
  if (argv[0] === 'validate-revision-inventory') {
    await validateCommittedRevisionInventories(argv, repositoryRoot);
    return true;
  }
  if (argv[0] === 'validate-translation') {
    const options = parseOptions(argv.slice(1));
    validateTranslationCoverage({
      repositoryRoot,
      targetId: TranslationTargetIdSchema.parse(requiredOption(options, 'target')),
      group: requiredOption(options, 'group'),
    });
    process.stdout.write('Translation coverage validated.\n');
    return true;
  }
  if (argv[0] === 'validate-mdx') {
    const options = parseOptions(argv.slice(1));
    if (options.check === true && options.write === true) throw new Error('validate-mdx accepts either --check or --write, not both');
    await validateMdxPath(repositoryRoot, requiredOption(options, 'path'), options.verbose === true, options.check !== true);
    return true;
  }
  if (argv[0] === 'check-links') {
    const options = parseOptions(argv.slice(1));
    await checkLinks({repositoryRoot, site: requiredOption(options, 'site'), output: requiredOption(options, 'output')});
    return true;
  }
  if (argv[0] === 'check-product-doc-links') {
    const options = parseOptions(argv.slice(1));
    await checkProductDocLinks({
      repositoryRoot,
      output: requiredOption(options, 'output'),
      source: typeof options.source === 'string' ? options.source : undefined,
      sourceRevision: typeof options.sourceRevision === 'string' ? options.sourceRevision : undefined,
    });
    return true;
  }
  if (argv[0] === 'check-broken-links') {
    const options = parseOptions(argv.slice(1));
    await checkBrokenLinks({repositoryRoot, site: requiredOption(options, 'site'), log: requiredOption(options, 'log'), output: requiredOption(options, 'output')});
    return true;
  }
  if (argv[0] === 'analyze-broken-links') {
    const options = parseOptions(argv.slice(1));
    await analyzeBrokenLinksCommand({repositoryRoot, site: requiredOption(options, 'site'), reportPath: requiredOption(options, 'report'), output: requiredOption(options, 'output')});
    return true;
  }
  if (argv[0] === 'report-broken-links') {
    const options = parseOptions(argv.slice(1));
    const analysisPaths = requiredOption(options, 'analysis').split(',').map(part => part.trim()).filter(Boolean);
    const ledgerPath = options.ledger === undefined ? undefined : requiredOption(options, 'ledger');
    await reportBrokenLinksCommand({analysisPaths, notePath: requiredOption(options, 'note'), ledgerPath});
    return true;
  }
  if (argv[0] === 'report-canonical-links') {
    const options = parseOptions(argv.slice(1));
    await reportCanonicalLinksCommand({site: requiredOption(options, 'site'), reportPath: requiredOption(options, 'report'), tableUrlPath: requiredOption(options, 'tableUrl')});
    return true;
  }
  if (argv[0] === 'report-external-links') {
    const options = parseOptions(argv.slice(1));
    await reportExternalLinksCommand({site: requiredOption(options, 'site'), reportPath: requiredOption(options, 'report'), tableUrlPath: requiredOption(options, 'tableUrl')});
    return true;
  }
  if (argv[0] === 'report-card') {
    const action = argv[1];
    if (!action || !['create', 'advance', 'note', 'finish'].includes(action)) {
      throw new Error('report-card action must be create, advance, note, or finish');
    }
    await executeReportCard({repositoryRoot, action, options: parseOptions(argv.slice(2)), environment: process.env});
    return true;
  }
  return false;
}

function assertSafeProviderPath(repositoryRoot: string, providerPath: string): string {
  assertSafeRepositoryRelativePath(providerPath, 'Aliyun OSS validator provider');
  const repositoryReal = realpathSync(repositoryRoot);
  const target = resolveOwnedRepositoryPath(repositoryRoot, providerPath, 'Aliyun OSS validator provider');
  let current = repositoryRoot;
  for (const segment of providerPath.split('/')) {
    current = path.join(current, segment);
    if (!existsSync(current)) throw new Error(`Aliyun OSS validator provider is missing: ${providerPath}`);
    const stats = lstatSync(current);
    if (stats.isSymbolicLink()) throw new Error(`Aliyun OSS validator provider must not use symlinks: ${providerPath}`);
    const resolved = realpathSync(current);
    if (resolved !== repositoryReal && !resolved.startsWith(`${repositoryReal}${path.sep}`)) {
      throw new Error(`Aliyun OSS validator provider escapes the repository root: ${providerPath}`);
    }
  }
  const targetStats = lstatSync(target);
  if (!targetStats.isFile()) throw new Error(`Aliyun OSS validator provider must be a regular file: ${providerPath}`);
  return target;
}

async function loadAliyunOssValidator(repositoryRoot: string, environment: NodeJS.ProcessEnv): Promise<AliyunOssValidator | undefined> {
  const providerPath = environment[ALIYUN_VALIDATOR_PROVIDER];
  if (!providerPath) return undefined;
  const provider = await import(pathToFileURL(assertSafeProviderPath(repositoryRoot, providerPath)).href);
  if (typeof provider.createAliyunOssValidator !== 'function') {
    throw new Error('Aliyun OSS validator provider must export createAliyunOssValidator()');
  }
  const validator = await provider.createAliyunOssValidator();
  if (!validator || typeof validator.validatePublication !== 'function') {
    throw new Error('Aliyun OSS validator provider factory must return validatePublication(root, context)');
  }
  return Object.freeze({validatePublication: validator.validatePublication.bind(validator)});
}

async function main(): Promise<void> {
  try {
    const argv = process.argv.slice(2);
    const repositoryRoot = path.resolve(process.cwd());
    if (argv[0] === 'promotion') {
      const {loadTypeScript} = requireFromDocsTooling('../../../scripts/lib/load-typescript.js') as {
        loadTypeScript: <T>(file: string) => T;
      };
      if (argv[1] === 'guide-status') {
        const {guideStatus} = loadTypeScript<typeof import('./promotion/guide-status.ts')>(
          requireFromDocsTooling.resolve('./promotion/guide-status.ts'),
        );
        process.stdout.write(await guideStatus(repositoryRoot, argv.slice(2)));
        return;
      }
      const {inventoryCommand} = loadTypeScript<typeof import('./promotion/inventory.ts')>(
        requireFromDocsTooling.resolve('./promotion/inventory.ts'),
      );
      process.stdout.write(inventoryCommand(repositoryRoot, argv.slice(1)));
      return;
    }
    if (argv[0] === 'feature-release') {
      // Preserve operator settings before any legacy adapter can load checkout
      // dotenv values. Keep the Jenkins token out of Git and GitHub children.
      const {captureJenkinsPreviewEnvironment} = await import('./shared-docs/adapters/jenkins-promotion-evidence.ts');
      const jenkins = captureJenkinsPreviewEnvironment();
      const environment = {...process.env};
      const {loadTypeScript} = requireFromDocsTooling('../../../scripts/lib/load-typescript.js') as {
        loadTypeScript: (file: string) => typeof import('./features/release.ts');
      };
      const {runFeatureRelease} = loadTypeScript(requireFromDocsTooling.resolve('./features/release.ts'));
      for (const key of Object.keys(process.env)) {
        if (!Object.hasOwn(environment, key)) delete process.env[key];
      }
      Object.assign(process.env, environment);
      process.exitCode = await runFeatureRelease(repositoryRoot, argv.slice(1), jenkins);
      return;
    }
    if (argv[0] === 'shared-docs' && argv[1] === 'update-plan') {
      const {runUpdatePlan} = await import('./shared-docs/commands/update-plan.ts');
      process.exitCode = await runUpdatePlan(argv.slice(2));
      return;
    }
    if (argv[0] === 'shared-docs' && argv[1] === 'update-prepare') {
      const {runUpdatePrepare} = await import('./shared-docs/commands/update-prepare.ts');
      process.exitCode = await runUpdatePrepare(argv.slice(2));
      return;
    }
    if (argv[0] === 'shared-docs' && argv[1] === 'promote-guides') {
      const {captureJenkinsPreviewEnvironment} = await import('./shared-docs/adapters/jenkins-promotion-evidence.ts');
      const environment = captureJenkinsPreviewEnvironment();
      const uatEvidenceEnvironment = {
        GUIDES_UAT_BOT_ID: process.env.GUIDES_UAT_BOT_ID,
        VDC_JENKINS_EVIDENCE_ROOT: process.env.VDC_JENKINS_EVIDENCE_ROOT,
        VDC_JENKINS_EVIDENCE_PROTECTION: process.env.VDC_JENKINS_EVIDENCE_PROTECTION,
      };
      // Snapshot the pre-import environment so legacy transitive dotenv loads
      // inside promote-guides dependencies cannot pollute process.env.
      const preImportEnv = Object.entries(process.env);
      const {runGuidesPromotion} = await import('./shared-docs/commands/promote-guides.ts');
      const {resetGitEnvironment} = await import('./shared-docs/adapters/updates/git.ts');
      const preImportKeys = new Set(preImportEnv.map(([key]) => key));
      for (const key of Object.keys(process.env)) {
        if (!preImportKeys.has(key)) delete process.env[key];
      }
      for (const [key, value] of preImportEnv) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
      delete process.env.VDC_JENKINS_PREVIEW_API_TOKEN;
      resetGitEnvironment();
      process.exitCode = await runGuidesPromotion(argv.slice(2), repositoryRoot, undefined, environment, uatEvidenceEnvironment);
      return;
    }
    loadDotenv({path: path.join(repositoryRoot, '.env'), override: false});
    if (await executeExplicitCommand(argv, repositoryRoot)) return;
    if (argv[0] === 'reference-manifest' || argv[0] === 'reference-sidebar' || argv[0] === 'validate-reference') {
      await executeReferenceDocsToolingCommand(argv, {write: message => process.stdout.write(`${message}\n`)});
      return;
    }
    if (argv[0] === 'publish-group') {
      const request = parsePublishGroupArgs(argv);
      const aliyunOssValidator = request.site === 'zh-CN'
        ? await loadAliyunOssValidator(repositoryRoot, process.env)
        : undefined;
      await executePublicationGroup(request, {
        repositoryRoot,
        aliyunOssValidator,
        write: message => process.stdout.write(`${message}\n`),
      });
      return;
    }
    const request = parseCliArgs(argv);
    const aliyunOssValidator = request.site === 'zh-CN'
      ? await loadAliyunOssValidator(repositoryRoot, process.env)
      : undefined;
    await executeDocsToolingCommand(argv, {repositoryRoot, aliyunOssValidator, write: message => process.stdout.write(`${message}\n`)});
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
  }
}

void main();
