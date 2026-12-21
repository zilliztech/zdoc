import {createHash} from 'node:crypto';
import {closeSync, constants, existsSync, fstatSync, lstatSync, openSync, readdirSync, readFileSync, realpathSync} from 'node:fs';
import path from 'node:path';

import * as z from 'zod';

import {manualRegistry, publicationEntries, publicationPreservedPaths} from '../manuals/registry.ts';
import {manualHasLocalizedSite} from '../manuals/registry.ts';
import {assertSafeRepositoryRelativePath, resolveOwnedRepositoryPath} from '../validation/ownership.ts';

const SHA256 = /^[a-f0-9]{64}$/u;
const COMMIT_SHA = /^[a-f0-9]{40}$/u;

export const EMPTY_FILE_SHA256 = createHash('sha256').update(Buffer.alloc(0)).digest('hex');

const RepositoryPathSchema = z.string().superRefine((value, context) => {
  try {
    assertSafeRepositoryRelativePath(value, 'Manifest path');
  } catch (error) {
    context.addIssue({code: z.ZodIssueCode.custom, message: error instanceof Error ? error.message : String(error)});
  }
});

const SourceRecordSchema = z.object({
  manual: z.string().regex(/^[a-z][a-z0-9-]*$/u),
  sourcePath: RepositoryPathSchema,
  sourceHash: z.string().regex(SHA256),
}).strict();

const TranslationRecordSchema = z.object({
  manual: z.string().regex(/^[a-z][a-z0-9-]*$/u),
  sourcePath: RepositoryPathSchema,
  sourcePathAtCommit: RepositoryPathSchema.optional(),
  targetPath: RepositoryPathSchema,
  sourceCommit: z.string().regex(COMMIT_SHA),
  sourceHash: z.string().regex(SHA256),
  targetHash: z.string().regex(SHA256),
  status: z.enum(['translated', 'unchanged', 'retired']),
  retirementEvidence: z.object({
    kind: z.literal('checkpoint-deletion'),
    checkpointSha: z.string().regex(COMMIT_SHA),
  }).strict().optional(),
}).strict();

const PendingRecordSchema = z.object({
  manual: z.string().regex(/^[a-z][a-z0-9-]*$/u),
  sourcePath: RepositoryPathSchema,
  targetPath: RepositoryPathSchema,
  sourceCommit: z.string().regex(COMMIT_SHA),
  sourceHash: z.string().regex(SHA256),
}).strict();

const LanguageExcludedRecordSchema = z.object({
  manual: z.string().regex(/^[a-z][a-z0-9-]*$/u),
  sourcePath: RepositoryPathSchema,
  targetPath: RepositoryPathSchema,
  sourceCommit: z.string().regex(COMMIT_SHA),
  sourceHash: z.string().regex(SHA256),
  locale: z.literal('zh-CN'),
  reason: z.literal('x-include-langs'),
}).strict();

const ReferenceSourceManifestSchema = z.object({
  schemaVersion: z.literal(1),
  sourceCommit: z.string().regex(COMMIT_SHA),
  records: z.array(SourceRecordSchema),
}).strict().superRefine((manifest, context) => {
  for (let index = 1; index < manifest.records.length; index += 1) {
    if (compareRecords(manifest.records[index - 1], manifest.records[index]) > 0) {
      context.addIssue({code: z.ZodIssueCode.custom, path: ['records', index], message: 'Source manifest records must be canonically sorted by manual and sourcePath'});
      return;
    }
  }
});

const ReferenceTranslationManifestSchema = z.object({
  schemaVersion: z.literal(1),
  bootstrapCompletedGroups: z.array(z.string().regex(/^[a-z][a-z0-9-]*$/u)).optional(),
  records: z.array(TranslationRecordSchema),
  pendingRecords: z.array(PendingRecordSchema).optional(),
  languageExcludedRecords: z.array(LanguageExcludedRecordSchema).optional(),
}).strict().superRefine((manifest, context) => {
  if (manifest.bootstrapCompletedGroups) {
    for (let index = 1; index < manifest.bootstrapCompletedGroups.length; index += 1) {
      if (compareText(manifest.bootstrapCompletedGroups[index - 1], manifest.bootstrapCompletedGroups[index]) >= 0) {
        context.addIssue({code: z.ZodIssueCode.custom, path: ['bootstrapCompletedGroups', index], message: 'Bootstrap groups must be unique and canonically sorted'});
        return;
      }
    }
  }
  for (let index = 1; index < manifest.records.length; index += 1) {
    if (compareRecords(manifest.records[index - 1], manifest.records[index]) > 0) {
      context.addIssue({code: z.ZodIssueCode.custom, path: ['records', index], message: 'Translation manifest records must be canonically sorted by manual, sourcePath, and targetPath'});
      return;
    }
  }
  const coveredSourcePaths = new Set(manifest.records.map(record => record.sourcePath));
  const coveredTargetPaths = new Set(manifest.records.map(record => record.targetPath));
  for (const [index, record] of (manifest.pendingRecords ?? []).entries()) {
    if (coveredSourcePaths.has(record.sourcePath) || coveredTargetPaths.has(record.targetPath)) {
      context.addIssue({code: z.ZodIssueCode.custom, path: ['pendingRecords', index], message: 'Pending records must have unique sourcePath and targetPath values and must not overlap translated or retired records'});
      return;
    }
    coveredSourcePaths.add(record.sourcePath);
    coveredTargetPaths.add(record.targetPath);
    if (index > 0 && compareRecords(manifest.pendingRecords![index - 1], record) > 0) {
      context.addIssue({code: z.ZodIssueCode.custom, path: ['pendingRecords', index], message: 'Pending records must be canonically sorted by manual, sourcePath, and targetPath'});
      return;
    }
  }
  for (const [index, record] of (manifest.languageExcludedRecords ?? []).entries()) {
    if (coveredSourcePaths.has(record.sourcePath) || coveredTargetPaths.has(record.targetPath)) {
      context.addIssue({code: z.ZodIssueCode.custom, path: ['languageExcludedRecords', index], message: 'Language-excluded records must not overlap translated, retired, pending, or other language-excluded sourcePath and targetPath values'});
      return;
    }
    coveredSourcePaths.add(record.sourcePath);
    coveredTargetPaths.add(record.targetPath);
    if (index > 0 && compareRecords(manifest.languageExcludedRecords![index - 1], record) > 0) {
      context.addIssue({code: z.ZodIssueCode.custom, path: ['languageExcludedRecords', index], message: 'Language-excluded records must be canonically sorted by manual, sourcePath, and targetPath'});
      return;
    }
  }
});

const RetirementRecordSchema = z.object({
  manual: z.string().regex(/^[a-z][a-z0-9-]*$/u),
  sourcePath: RepositoryPathSchema,
  targetPath: RepositoryPathSchema,
  changeKind: z.enum(['source_deleted', 'source_renamed', 'sidebar_removed']).nullable(),
  rationale: z.string().min(1),
}).strict().superRefine((record, context) => {
  const sourceRelative = relativeToRoot(record.sourcePath, 'content/en/reference');
  const targetRelative = relativeToRoot(record.targetPath, 'content/zh-CN/reference');
  if (sourceRelative !== targetRelative) {
    context.addIssue({code: z.ZodIssueCode.custom, message: 'Retirement source and target must use the same canonical relative path'});
  }
  const manual = referenceManualForRelativePath(sourceRelative);
  if (!manual || manual !== record.manual) {
    context.addIssue({code: z.ZodIssueCode.custom, message: 'Retirement manual does not match Reference path ownership'});
  }
});

const ReferenceRetirementRegistrySchema = z.object({
  schemaVersion: z.literal(2),
  retirements: z.array(RetirementRecordSchema),
}).strict().superRefine((registry, context) => {
  const sourcePaths = new Set<string>();
  const targetPaths = new Set<string>();
  for (const [index, record] of registry.retirements.entries()) {
    if (sourcePaths.has(record.sourcePath) || targetPaths.has(record.targetPath)) {
      context.addIssue({code: z.ZodIssueCode.custom, path: ['retirements', index], message: 'Retirement sourcePath and targetPath decisions must be unique'});
      return;
    }
    sourcePaths.add(record.sourcePath);
    targetPaths.add(record.targetPath);
  }
  for (let index = 1; index < registry.retirements.length; index += 1) {
    if (compareRecords(registry.retirements[index - 1], registry.retirements[index]) > 0) {
      context.addIssue({code: z.ZodIssueCode.custom, path: ['retirements', index], message: 'Retirement records must be canonically sorted'});
      return;
    }
  }
});

export interface TranslationRecord {
  manual: string;
  sourcePath: string;
  sourcePathAtCommit?: string;
  targetPath: string;
  sourceCommit: string;
  sourceHash: string;
  targetHash: string;
  status: 'translated' | 'unchanged' | 'retired';
  retirementEvidence?: {kind: 'checkpoint-deletion'; checkpointSha: string};
}

export interface ReferencePendingRecord {
  manual: string;
  sourcePath: string;
  targetPath: string;
  sourceCommit: string;
  sourceHash: string;
}

export interface ReferenceLanguageExcludedRecord {
  manual: string;
  sourcePath: string;
  targetPath: string;
  sourceCommit: string;
  sourceHash: string;
  locale: 'zh-CN';
  reason: 'x-include-langs';
}

export type ReferenceSourceRecord = z.infer<typeof SourceRecordSchema>;
export type ReferenceSourceManifest = z.infer<typeof ReferenceSourceManifestSchema>;
export type ReferenceTranslationManifest = Readonly<{
  schemaVersion: 1;
  bootstrapCompletedGroups?: readonly string[];
  records: readonly TranslationRecord[];
  pendingRecords?: readonly ReferencePendingRecord[];
  languageExcludedRecords?: readonly ReferenceLanguageExcludedRecord[];
}>;
export type ReferenceRetirementRecord = z.infer<typeof RetirementRecordSchema>;
export type ReferenceRetirementRegistry = z.infer<typeof ReferenceRetirementRegistrySchema>;
export type ReferenceTreeSnapshot = ReadonlyMap<string, string>;

export type BuildReferenceManifestOptions = Readonly<{
  repositoryRoot: string;
  sourceRoot: string;
  targetRoot: string;
  sourceCommit: string;
  manualForPath: (repositoryRelativePath: string) => string;
  retirementRegistry?: ReferenceRetirementRegistry;
  previousSourceManifest?: ReferenceSourceManifest;
  previousTranslationManifest?: ReferenceTranslationManifest;
  sourceSnapshot?: ReferenceTreeSnapshot;
  targetSnapshot?: ReferenceTreeSnapshot;
  supplementalMappings?: readonly Readonly<{sourcePath: string; targetPath: string; manual: string}>[];
  /** Source paths that an authenticated publication checkpoint deleted, each
   * mapped to the deleting commit SHA. They may retire without a static
   * registry entry: the deletion is the recorded intent of a publish run
   * (for example a Base record leaving the publishable Progress set), and the
   * evidence is re-verifiable against Git history. The authorization is
   * scoped to this generation — persistence across later runs comes from the
   * retired records themselves carrying their `retirementEvidence`. */
  authorizedDeletions?: ReadonlyMap<string, string>;
}>;

function sha256(bytes: Buffer): string {
  return createHash('sha256').update(bytes).digest('hex');
}

function compareText(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

function compareRecords(
  left: {manual?: string; sourcePath?: string; targetPath?: string},
  right: {manual?: string; sourcePath?: string; targetPath?: string},
): number {
  return compareText(left.manual ?? '', right.manual ?? '')
    || compareText(left.sourcePath ?? '', right.sourcePath ?? '')
    || compareText(left.targetPath ?? '', right.targetPath ?? '');
}

/**
 * Reference path ownership families derived from the manual registry English
 * publications. Each reference manual contributes the path family that owns
 * every document below its English output directory (e.g. api/python for the
 * python manual, cli for the cli manual).
 */
const REFERENCE_MANUAL_FAMILIES = Object.freeze(
  publicationEntries(manualRegistry)
    .filter(entry => entry.manual.kind === 'reference' && entry.site === 'en')
    .flatMap(entry => {
      const referenceRoot = 'content/en/reference/';
      const relative = entry.publication.outputDir.slice(referenceRoot.length).split('/');
      const family = relative[0] === 'api' ? relative.slice(0, 2).join('/') : relative[0];
      return [{manual: entry.manual.id, prefix: family}];
    }),
);

function referenceManualForRelativePath(relativePath: string): string | undefined {
  return REFERENCE_MANUAL_FAMILIES
    .filter(candidate => relativePath === candidate.prefix || relativePath.startsWith(`${candidate.prefix}/`))
    .sort((left, right) => right.prefix.length - left.prefix.length)[0]?.manual;
}

export function assertSafeRepositoryPathChain(repositoryRoot: string, relativePath: string, label: string): string {
  assertSafeRepositoryRelativePath(relativePath, label);
  const repositoryReal = realpathSync(repositoryRoot);
  let current = repositoryRoot;
  for (const segment of relativePath.split('/')) {
    current = path.join(current, segment);
    if (!existsSync(current)) continue;
    const stats = lstatSync(current);
    if (stats.isSymbolicLink()) throw new Error(`${label} must not use a symlink ancestor or final target: ${relativePath}`);
    const resolved = realpathSync(current);
    if (resolved !== repositoryReal && !resolved.startsWith(`${repositoryReal}${path.sep}`)) {
      throw new Error(`${label} escapes the repository root: ${relativePath}`);
    }
  }
  return resolveOwnedRepositoryPath(repositoryRoot, relativePath, label);
}

function readRegularFileNoFollow(absolutePath: string): Buffer {
  const noFollow = typeof constants.O_NOFOLLOW === 'number' ? constants.O_NOFOLLOW : 0;
  const descriptor = openSync(absolutePath, constants.O_RDONLY | noFollow);
  try {
    const stats = fstatSync(descriptor);
    if (!stats.isFile()) throw new Error(`Reference file must be regular: ${absolutePath}`);
    return readFileSync(descriptor);
  } finally {
    closeSync(descriptor);
  }
}

export function unseededReferencePreservedSourcePaths(
  repositoryRoot: string,
  hasSidebar: (sidebarPath: string) => boolean = sidebarPath => existsSync(path.join(repositoryRoot, sidebarPath)),
): ReadonlySet<string> {
  const paths = new Set<string>();
  for (const {manual, site, publication} of publicationEntries(manualRegistry)) {
    if (manual.kind !== 'reference' || site !== 'en') continue;
    const preservedPaths = publicationPreservedPaths(publication);
    if (preservedPaths.length === 0) continue;
    // A manual whose canonical English sidebar has not been seeded yet (dev-owned,
    // produced by the fetch pipeline) keeps its preserved landing page on master but is
    // not yet part of the translation source tree — exclude it until it is first fetched.
    if (hasSidebar(publication.sidebarPath)) continue;
    for (const preservedPath of preservedPaths) paths.add(preservedPath);
  }
  return paths;
}

const MASTER_TOOLING_SYNC_CONTRACT = 'deploy/contracts/master-tooling-sync.json';

// Master-authoritative files (preserved landing pages such as the SDK landings and the
// Guides home) reach the content branch through the reviewed master-to-dev tooling sync,
// not through a Feishu fetch publication. Their bytes are pinned by the sync contract
// itself (the candidate checkouts the exact reviewed master version), so reference
// validation must not require them to match the last declared fetch snapshot; the next
// fetch publication re-anchors the manifest to whatever bytes are current by then.
function contractPathList(contract: Record<string, unknown>, field: string): readonly string[] {
  const value = contract[field];
  if (value === undefined) return [];
  if (!Array.isArray(value)) throw new Error(`Master tooling sync contract is invalid: ${field} must be an array`);
  const paths: string[] = [];
  for (const entry of value) {
    if (typeof entry !== 'string' || entry === '' || entry.startsWith('/') || entry.split('/').some(segment => segment === '' || segment === '.' || segment === '..')) {
      throw new Error(`Master tooling sync contract path is invalid: ${String(entry)}`);
    }
    paths.push(entry);
  }
  return paths;
}

function readMasterToolingSyncContract(repositoryRoot: string): Record<string, unknown> | undefined {
  const contractPath = path.join(repositoryRoot, MASTER_TOOLING_SYNC_CONTRACT);
  if (!existsSync(contractPath)) return undefined;
  const contract: unknown = JSON.parse(readFileSync(contractPath, 'utf8'));
  if (typeof contract !== 'object' || contract === null || Array.isArray(contract)) {
    throw new Error('Master tooling sync contract is invalid: expected an object');
  }
  return contract as Record<string, unknown>;
}

export function masterAuthoritativeSourcePaths(repositoryRoot: string): ReadonlySet<string> {
  const contract = readMasterToolingSyncContract(repositoryRoot);
  if (!contract) return new Set();
  if (!Array.isArray(contract.masterAuthoritativePaths)) {
    throw new Error('Master tooling sync contract is invalid: masterAuthoritativePaths must be an array');
  }
  return new Set(contractPathList(contract, 'masterAuthoritativePaths'));
}

function candidateDerivedPathAppliesToSite(entry: string, site: 'en' | 'zh-CN' | 'ja-JP'): boolean {
  if (entry.startsWith('content/en/') || entry.startsWith('generated/en/')) return site !== 'zh-CN';
  if (entry.startsWith('content/zh-CN/') || entry.startsWith('generated/zh-CN/')) return site === 'zh-CN';
  if (entry.startsWith('i18n/ja-JP/') || entry.startsWith('generated/ja-JP/')) return site !== 'zh-CN';
  return true;
}

/** Site builds and Reference validation run against the authoritative dev-owned
 * publication state. A clean master/tooling checkout carries only stale leftovers
 * and lacks the candidate-derived inputs regenerated on the master-to-dev sync
 * candidate; report that state explicitly instead of failing later with a
 * confusing content/retirement error (or producing a half-valid build). */
export function assertDevOwnedPublicationState(repositoryRoot: string, site: 'en' | 'zh-CN' | 'ja-JP'): void {
  const contract = readMasterToolingSyncContract(repositoryRoot);
  if (!contract) return;
  const candidateDerivedPaths = contractPathList(contract, 'candidateDerivedPaths')
    .filter(entry => candidateDerivedPathAppliesToSite(entry, site));
  const missing = candidateDerivedPaths.filter(entry => !existsSync(path.join(repositoryRoot, entry)));
  if (missing.length === 0) return;
  throw new Error(
    `Reference validation requires dev-owned publication state, but this checkout is missing candidate-derived publication inputs: ${missing.join(', ')}. `
    + 'A clean master/tooling checkout carries only stale dev-owned leftovers. '
    + 'Validate and build on dev or on a master-to-dev sync candidate worktree (see README "Local development and builds").',
  );
}

function repositoryFiles(repositoryRoot: string, relativeRoot: string): Map<string, string> {
  assertSafeRepositoryRelativePath(relativeRoot, 'Reference root');
  const absoluteRoot = assertSafeRepositoryPathChain(repositoryRoot, relativeRoot, 'Reference root');
  const rootStats = lstatSync(absoluteRoot);
  if (!rootStats.isDirectory() || rootStats.isSymbolicLink()) throw new Error(`Reference root must be a regular directory: ${relativeRoot}`);
  const excludedSourcePaths = unseededReferencePreservedSourcePaths(repositoryRoot);
  const files = new Map<string, string>();
  const visit = (directory: string): void => {
    for (const entry of readdirSync(directory, {withFileTypes: true}).sort((left, right) => compareText(left.name, right.name))) {
      const absolutePath = path.join(directory, entry.name);
      if (entry.isSymbolicLink()) throw new Error(`Reference tree must not contain symlinks: ${absolutePath}`);
      if (entry.isDirectory()) {
        visit(absolutePath);
        continue;
      }
      if (!entry.isFile()) throw new Error(`Reference tree contains a non-regular file: ${absolutePath}`);
      if (entry.name === '.gitkeep' || (directory === absoluteRoot && entry.name === 'content-manifest.json')) continue;
      const relativePath = path.relative(repositoryRoot, absolutePath).split(path.sep).join('/');
      if (excludedSourcePaths.has(relativePath)) continue;
      assertSafeRepositoryRelativePath(relativePath, 'Reference file');
      files.set(relativePath, sha256(readRegularFileNoFollow(absolutePath)));
    }
  };
  visit(absoluteRoot);
  return files;
}

function relativeToRoot(filePath: string, root: string): string {
  if (!filePath.startsWith(`${root}/`)) throw new Error(`Reference file must stay below ${root}: ${filePath}`);
  return filePath.slice(root.length + 1);
}

export function referenceLanguageExclusionReason(
  repositoryRoot: string,
  sourcePath: string,
  locale: 'zh-CN' | 'ja-JP',
): 'x-include-langs' | undefined {
  if (!sourcePath.startsWith('content/en/reference/api/restful/') || !sourcePath.endsWith('.mdx')) return undefined;
  const absolutePath = assertSafeRepositoryPathChain(repositoryRoot, sourcePath, 'REST Reference source');
  const source = readRegularFileNoFollow(absolutePath).toString('utf8');
  const marker = 'export const specs = ';
  const markerIndex = source.indexOf(marker);
  if (markerIndex === -1) return undefined;
  const jsonStart = markerIndex + marker.length;
  const jsonEnd = source.indexOf('\nexport const endpoint', jsonStart);
  if (jsonEnd === -1) throw new Error(`REST Reference specs export is missing its endpoint boundary: ${sourcePath}`);
  let specs: unknown;
  try {
    specs = JSON.parse(source.slice(jsonStart, jsonEnd));
  } catch (error) {
    throw new Error(`REST Reference specs export is malformed JSON: ${sourcePath}: ${error instanceof Error ? error.message : String(error)}`);
  }
  if (!specs || typeof specs !== 'object' || Array.isArray(specs)) {
    throw new Error(`REST Reference specs export must be a JSON object: ${sourcePath}`);
  }
  const includeLangs = (specs as {'x-include-langs'?: unknown})['x-include-langs'];
  if (includeLangs === undefined) return undefined;
  if (!Array.isArray(includeLangs) || includeLangs.length === 0 || includeLangs.some(value => typeof value !== 'string')) {
    throw new Error(`REST Reference x-include-langs must be a non-empty string array: ${sourcePath}`);
  }
  return includeLangs.includes(locale) ? undefined : 'x-include-langs';
}

export function parseReferenceSourceManifest(value: unknown): ReferenceSourceManifest {
  return ReferenceSourceManifestSchema.parse(value);
}

export function parseReferenceTranslationManifest(value: unknown): ReferenceTranslationManifest {
  return ReferenceTranslationManifestSchema.parse(value) as unknown as ReferenceTranslationManifest;
}

export function parseReferenceRetirementRegistry(value: unknown): ReferenceRetirementRegistry {
  return ReferenceRetirementRegistrySchema.parse(value);
}

export function normalizeReferenceRetirementRegistry(options: Readonly<{
  registry: ReferenceRetirementRegistry;
  manual: string;
  sourcePaths: ReadonlySet<string>;
  targetPaths: ReadonlySet<string>;
}>): ReferenceRetirementRegistry {
  const retirements = options.registry.retirements.filter(record => (
    record.manual !== options.manual
    || (!options.sourcePaths.has(record.sourcePath) && options.targetPaths.has(record.targetPath))
  ));
  return parseReferenceRetirementRegistry({schemaVersion: 2, retirements: [...retirements].sort(compareRecords)});
}

export function serializeReferenceManifest(value: ReferenceSourceManifest | ReferenceTranslationManifest): string {
  return `${JSON.stringify(value, null, 2)}\n`;
}

export function buildReferenceManifests(options: BuildReferenceManifestOptions): Readonly<{
  sourceManifest: ReferenceSourceManifest;
  translationManifest: ReferenceTranslationManifest;
}> {
  const sourceCommit = z.string().regex(COMMIT_SHA).parse(options.sourceCommit);
  const sourceFiles = new Map(options.sourceSnapshot ?? repositoryFiles(options.repositoryRoot, options.sourceRoot));
  const targetFiles = new Map(options.targetSnapshot ?? repositoryFiles(options.repositoryRoot, options.targetRoot));
  const sourceManifest: ReferenceSourceManifest = {
    schemaVersion: 1,
    sourceCommit,
    records: [...sourceFiles].map(([sourcePath, sourceHash]) => ({
      manual: options.manualForPath(sourcePath),
      sourcePath,
      sourceHash,
    })).sort(compareRecords),
  };
  const sourceByRelative = new Map([...sourceFiles].map(([filePath, hash]) => [relativeToRoot(filePath, options.sourceRoot), {filePath, hash}]));
  const targetByRelative = new Map([...targetFiles].map(([filePath, hash]) => [relativeToRoot(filePath, options.targetRoot), {filePath, hash}]));
  const previousSourceManifest = options.previousSourceManifest
    ? parseReferenceSourceManifest(options.previousSourceManifest)
    : undefined;
  const previousTranslationManifest = options.previousTranslationManifest
    ? parseReferenceTranslationManifest(options.previousTranslationManifest)
    : undefined;
  const previousSourcePaths = new Set(previousSourceManifest?.records.map(record => record.sourcePath) ?? []);
  const previousBySource = new Map(previousTranslationManifest?.records.map(record => [record.sourcePath, record]) ?? []);
  const previousPendingBySource = new Map(previousTranslationManifest?.pendingRecords?.map(record => [record.sourcePath, record]) ?? []);
  const previousExcludedBySource = new Map(previousTranslationManifest?.languageExcludedRecords?.map(record => [record.sourcePath, record]) ?? []);
  const registeredRetirements = (options.retirementRegistry?.retirements ?? []).filter(record => (
    sourceFiles.has(record.sourcePath) !== targetFiles.has(record.targetPath)
  ));
  const retired = new Set(registeredRetirements.map(record => `${record.sourcePath}\0${record.targetPath}`));
  const retirementEvidence = new Map<string, {kind: 'checkpoint-deletion'; checkpointSha: string}>();
  // Retired records from the previous manifest carry their authorization
  // forward, so a deletion stays retired across later regenerations that no
  // longer see the deleting checkpoint in their own evidence set. Only the
  // vanish shape (source absent while its translation is still present)
  // carries; a source that returned leaves retirement through the normal
  // translated/pending branches below.
  for (const record of options.previousTranslationManifest?.records ?? []) {
    if (record.status !== 'retired') continue;
    if (sourceFiles.has(record.sourcePath) || !targetFiles.has(record.targetPath)) continue;
    retired.add(`${record.sourcePath}\0${record.targetPath}`);
    if (record.retirementEvidence) retirementEvidence.set(record.sourcePath, record.retirementEvidence);
  }
  for (const [sourcePath, checkpointSha] of options.authorizedDeletions ?? []) {
    if (!retirementEvidence.has(sourcePath)) retirementEvidence.set(sourcePath, {kind: 'checkpoint-deletion', checkpointSha});
    // The deletion authorization only admits the vanish shape it evidences:
    // source absent while its translation is still present. A source that
    // returned (the record became publishable again) must not be re-retired.
    if (sourceFiles.has(sourcePath)) continue;
    const relative = sourcePath.slice(`${options.sourceRoot}/`.length);
    const vanishedTarget = targetByRelative.get(relative);
    if (vanishedTarget) retired.add(`${sourcePath}\0${vanishedTarget.filePath}`);
  }
  const relativePaths = new Set([...sourceByRelative.keys(), ...targetByRelative.keys()]);
  const records: TranslationRecord[] = [];
  const pendingRecords: ReferencePendingRecord[] = [];
  const languageExcludedRecords: ReferenceLanguageExcludedRecord[] = [];
  for (const relativePath of [...relativePaths].sort(compareText)) {
    const source = sourceByRelative.get(relativePath);
    const target = targetByRelative.get(relativePath);
    const sourcePath = source?.filePath ?? `${options.sourceRoot}/${relativePath}`;
    const targetPath = target?.filePath ?? `${options.targetRoot}/${relativePath}`;
    const manual = options.manualForPath(source?.filePath ?? target!.filePath);
    const previous = previousBySource.get(sourcePath);
    const previousPending = previousPendingBySource.get(sourcePath);
    const previousExcluded = previousExcludedBySource.get(sourcePath);
    const exclusionReason = source ? referenceLanguageExclusionReason(options.repositoryRoot, sourcePath, 'zh-CN') : undefined;
    if (source && exclusionReason) {
      if (target) throw new Error(`Language-excluded Reference target must be absent: ${targetPath}`);
      languageExcludedRecords.push({
        manual,
        sourcePath,
        targetPath,
        sourceCommit,
        sourceHash: source.hash,
        locale: 'zh-CN',
        reason: exclusionReason,
      });
      continue;
    }
    // REST (OpenAPI), CLI (Click fragments), Terraform and cloud-sdk (fragments
    // + the i18n overlay) localization is generated independently for each site.
    // None is an en -> zh-CN Translation pairing. Language exclusions above
    // remain explicit, while either site's generated output may exist before
    // the other site's publication without becoming pending or retired.
    if (manual === 'rest' || manual === 'cli' || manual === 'terraform' || manual === 'cloud-sdk') continue;
    if (!manualHasLocalizedSite(manual, 'zh-CN')) continue;
    if (source && previousSourcePaths.has(sourcePath) && !previous && !previousPending && !previousExcluded) {
      throw new Error(`Historical Reference source is missing its translation record, pending record, or language-excluded record: ${sourcePath}`);
    }
    if (source && !target && !retired.has(`${sourcePath}\0${targetPath}`) && (!previous || previous.status === 'retired')) {
      // Either a brand-new source, or a retired source whose translation was
      // physically removed by an approved reconciliation plan and whose record
      // became publishable again: both need a translation, and the pending
      // state is what the next Translation run consumes.
      pendingRecords.push({
        manual: options.manualForPath(sourcePath),
        sourcePath,
        targetPath,
        sourceCommit,
        sourceHash: source.hash,
      });
      continue;
    }
    if ((!source || !target) && !retired.has(`${sourcePath}\0${targetPath}`)) {
      throw new Error(`Reference path requires an explicit retirement before generation: ${sourcePath} -> ${targetPath}`);
    }
    if (source && target && previous && (previous.status === 'translated' || previous.status === 'unchanged')) {
      if (previous.manual !== manual || previous.targetPath !== targetPath) {
        throw new Error(`Previous Reference translation record does not match the canonical mapping: ${sourcePath}`);
      }
      if (previous.targetHash !== target.hash) {
        throw new Error(`Reference target changed without an updated translation record: ${targetPath}`);
      }
      records.push(previous);
      continue;
    }
    const status = source && target ? (source.hash === target.hash ? 'unchanged' : 'translated') : 'retired';
    records.push({
      manual,
      sourcePath,
      targetPath,
      sourceCommit,
      sourceHash: source?.hash ?? EMPTY_FILE_SHA256,
      targetHash: target?.hash ?? EMPTY_FILE_SHA256,
      status,
      ...(status === 'retired' && retirementEvidence.has(sourcePath)
        ? {retirementEvidence: retirementEvidence.get(sourcePath)}
        : {}),
    });
  }
  records.sort(compareRecords);
  const supplementalBySource = new Map((options.supplementalMappings ?? []).map(mapping => [mapping.sourcePath, mapping]));
  for (const record of previousTranslationManifest?.records ?? []) {
    const supplemental = supplementalBySource.get(record.sourcePath);
    if (supplemental && record.targetPath === supplemental.targetPath && record.manual === supplemental.manual
      && !records.some(candidate => candidate.sourcePath === record.sourcePath)) {
      records.push(record);
    }
  }
  records.sort(compareRecords);
  pendingRecords.sort(compareRecords);
  languageExcludedRecords.sort(compareRecords);
  return {
    sourceManifest: parseReferenceSourceManifest(sourceManifest),
    translationManifest: parseReferenceTranslationManifest({
      schemaVersion: 1,
      ...(previousTranslationManifest?.bootstrapCompletedGroups
        ? {bootstrapCompletedGroups: previousTranslationManifest.bootstrapCompletedGroups}
        : {}),
      records,
      pendingRecords,
      ...(languageExcludedRecords.length > 0 || previousTranslationManifest?.languageExcludedRecords
        ? {languageExcludedRecords}
        : {}),
    }),
  };
}

export function readReferenceTree(repositoryRoot: string, relativeRoot: string): ReadonlyMap<string, string> {
  return repositoryFiles(repositoryRoot, relativeRoot);
}

export function captureReferenceTree(repositoryRoot: string, relativeRoot: string): ReferenceTreeSnapshot {
  return repositoryFiles(repositoryRoot, relativeRoot);
}
