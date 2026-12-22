import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import path from 'node:path';

import * as z from 'zod';

import {resolveSiteProfile} from '@zilliz/site-config';
import type {SourceEntry} from '../manuals/registry.ts';
import type {ManualPublication, ManualSource, SiteId} from '../manuals/schema.ts';
import {ownedTreeCommit} from './atomicReplace.ts';
import {
  ensureSecureDirectory,
  confirmSecureFileDurability,
  readSecureFile,
  resolveSecureRepositoryPath,
  securePathExists,
  writeSecureAtomicFile,
  writeSecureFencedImmutableFile,
} from './stageControl.ts';

// The cloud-sdk lane config gates the PR-8 ja-JP publication activation; the
// CJS reference module is required (not imported) to share the exact loader
// the CLI and refresh lane use.
const {laneConfigPath, loadLaneConfig: loadLaneConfigForGate} = createRequire(import.meta.url)(
  '../reference/common/upstream/lane-config.js',
) as {
  laneConfigPath: (id: string, options?: {repositoryRoot?: string}) => string;
  loadLaneConfig: (filePath: string, options?: {repositoryRoot?: string; expectedId?: string}) => unknown;
};

export const PUBLICATION_DIAGNOSTICS_FILE = '.publication-diagnostics.json';
export const PUBLICATION_ANCHOR_ROOT = 'tmp/docs-tooling/.publication-anchors';

const SHA256 = /^sha256:[0-9a-f]{64}$/u;
const NullableString = z.string().nullable();

const SourceIdentityEntrySchema = z.object({
  key: z.string().min(1),
  sourceType: z.enum(['wiki', 'drive', 'onePager', 'rest', 'cli', 'terraform', 'cloud-sdk', 'local', 'shared']),
  lifecycle: z.enum(['active', 'fallback', 'retired', 'translation']),
  root: NullableString,
  base: NullableString,
  version: NullableString,
  generatorManual: NullableString,
  snapshotPath: NullableString,
  sourceDir: z.string().min(1),
  fallbackSource: NullableString,
}).strict();

const PublicationIdentitySchema = z.object({
  source: z.string().min(1),
  generatorTarget: z.enum(['zilliz', 'zilliz.saas', 'zilliz.paas']),
  outputDir: z.string().min(1),
  contentRoot: z.string().min(1),
  sidebarPath: z.string().min(1),
  overridePath: NullableString,
  missingContent: z.enum(['error', 'explicitly-disabled']),
  preservedFiles: z.array(z.string().min(1)),
  preservedPaths: z.array(z.string().min(1)),
  externallyOwnedFiles: z.array(z.string().min(1)),
  retiredPaths: z.array(z.string().min(1)),
  sha256: z.string().regex(SHA256),
}).strict();

const SourceIdentitySchema = z.object({
  publicationSource: z.string().min(1),
  chain: z.array(SourceIdentityEntrySchema).min(1),
  sha256: z.string().regex(SHA256),
}).strict();

const PublicationDiagnosticsSchema = z.object({
  schemaVersion: z.literal(1),
  createdBy: z.literal('@zilliz/docs-tooling'),
  site: z.enum(['en', 'zh-CN']),
  manual: z.string().min(1),
  stage: z.string().min(1),
  publicationIdentity: PublicationIdentitySchema,
  ownedTargets: z.array(z.string().min(1)).min(2),
  baselineCommit: z.string().regex(SHA256),
  sourceIdentity: SourceIdentitySchema,
  manifestSha256: z.string().regex(SHA256),
}).strict();

const PublicationAnchorSchema = z.object({
  schemaVersion: z.literal(1),
  createdBy: z.literal('@zilliz/docs-tooling'),
  site: z.enum(['en', 'zh-CN']),
  manual: z.string().min(1),
  stage: z.string().min(1),
  identitySha256: z.string().regex(SHA256),
  publicationIdentitySha256: z.string().regex(SHA256),
  sourceIdentitySha256: z.string().regex(SHA256),
  ownedTargets: z.array(z.string().min(1)).min(2),
  baselineCommit: z.string().regex(SHA256),
  diagnosticsManifestSha256: z.string().regex(SHA256),
  anchorSha256: z.string().regex(SHA256),
}).strict();

export type PublicationDiagnostics = Readonly<z.infer<typeof PublicationDiagnosticsSchema>>;
export type PublicationAnchor = Readonly<z.infer<typeof PublicationAnchorSchema>>;

type PublicationIdentityInput = Readonly<Omit<ManualPublication, 'preservedFiles' | 'preservedPaths' | 'externallyOwnedFiles' | 'retiredPaths'>> & Readonly<{
  preservedFiles?: readonly string[];
  preservedPaths?: readonly string[];
  externallyOwnedFiles?: readonly string[];
  retiredPaths?: readonly string[];
}>;

export type PublicationDiagnosticsIdentity = Readonly<{
  site: SiteId;
  manual: string;
  stage: string;
  publication: PublicationIdentityInput;
  sourceChain: readonly SourceEntry[];
}>;

function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    return `{${Object.keys(record).sort().map(key => `${JSON.stringify(key)}:${canonicalJson(record[key])}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

function sha256(value: unknown): string {
  return `sha256:${createHash('sha256').update(canonicalJson(value)).digest('hex')}`;
}

function deepFreeze<T>(value: T): T {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const nested of Object.values(value as Record<string, unknown>)) deepFreeze(nested);
    Object.freeze(value);
  }
  return value;
}

function sourceIdentityEntry(entry: SourceEntry): z.infer<typeof SourceIdentityEntrySchema> {
  const source = entry.source as ManualSource;
  return {
    key: entry.key,
    sourceType: source.sourceType,
    lifecycle: source.lifecycle,
    root: source.root ?? null,
    base: source.base ?? null,
    version: source.version ?? null,
    generatorManual: source.generatorManual ?? null,
    snapshotPath: source.snapshotPath ?? null,
    sourceDir: source.sourceDir,
    fallbackSource: source.fallbackSource ?? null,
  };
}

function publicationIdentity(publication: PublicationIdentityInput): z.infer<typeof PublicationIdentitySchema> {
  const identity = {
    source: publication.source,
    generatorTarget: publication.generatorTarget,
    outputDir: publication.outputDir,
    contentRoot: publication.contentRoot,
    sidebarPath: publication.sidebarPath,
    overridePath: publication.overridePath ?? null,
    missingContent: publication.missingContent,
    preservedFiles: [...(publication.preservedFiles ?? [])].sort((left, right) => left.localeCompare(right, 'en')),
    preservedPaths: [...(publication.preservedPaths ?? [])].sort((left, right) => left.localeCompare(right, 'en')),
    externallyOwnedFiles: [...(publication.externallyOwnedFiles ?? [])].sort((left, right) => left.localeCompare(right, 'en')),
    retiredPaths: [...(publication.retiredPaths ?? [])].sort((left, right) => left.localeCompare(right, 'en')),
  };
  return {...identity, sha256: sha256(identity)};
}

function sourceIdentity(input: PublicationDiagnosticsIdentity): z.infer<typeof SourceIdentitySchema> {
  const identity = {
    publicationSource: input.publication.source,
    chain: input.sourceChain.map(sourceIdentityEntry),
  };
  return {...identity, sha256: sha256(identity)};
}

function anchorIdentity(input: PublicationDiagnosticsIdentity) {
  const publication = publicationIdentity(input.publication);
  const source = sourceIdentity(input);
  const identity = {
    site: input.site,
    manual: input.manual,
    stage: input.stage,
    publicationIdentitySha256: publication.sha256,
    sourceIdentitySha256: source.sha256,
    ownedTargets: [...publicationOwnedTargets(input.site, input.publication)],
  };
  return {...identity, identitySha256: sha256(identity)};
}

export function optionalGuidesSidebarTargets(site: SiteId, publication: PublicationIdentityInput): readonly string[] {
  if (publication.sidebarPath !== `generated/${site}/sidebars/guides.sidebar.js`) return Object.freeze([]);
  return Object.freeze([`generated/${site}/sidebars/releases.sidebar.js`]);
}

export function publicationOwnedTargets(site: SiteId, publication: PublicationIdentityInput, localizationOptions: ReferenceLocalizationGate = {}): readonly string[] {
  return Object.freeze([
    publication.outputDir,
    publication.sidebarPath,
    ...optionalGuidesSidebarTargets(site, publication),
    ...localizedRestTargets(site, publication, localizationOptions).map(target => target.outputDir),
    ...restDerivationManifestTargets(site, publication).map(target => target.manifestPath),
    ...cliDerivationManifestTargets(site, publication).map(target => target.manifestPath),
    ...terraformDerivationManifestTargets(site, publication, localizationOptions).map(target => target.manifestPath),
    ...cloudSdkDerivationManifestTargets(site, publication, localizationOptions).map(target => target.manifestPath),
    ...(publication.preservedPaths ?? []),
    ...(publication.retiredPaths ?? []).map(retiredPath => `content/${site}/${retiredPath}`),
  ].sort((left, right) => left.localeCompare(right, 'en')));
}

export function restDerivationManifestTargets(site: SiteId, publication: PublicationIdentityInput): readonly Readonly<{locale: 'en' | 'zh-CN' | 'ja-JP'; manifestPath: string}>[] {
  if (!publication.sidebarPath.endsWith('/restful.sidebar.js')) return Object.freeze([]);
  const locales = site === 'en' ? ['en', ...localizedRestTargets(site, publication).map(target => target.lang)] : [site];
  return Object.freeze(locales.map(locale => Object.freeze({
    locale: locale as 'en' | 'zh-CN' | 'ja-JP',
    manifestPath: `generated/${locale}/manifests/rest-derivation.json`,
  })));
}

// The CLI reference has its own derivation manifest family; the filename is not
// interchangeable with the REST one even though the locale set is the same.
export function cliDerivationManifestTargets(site: SiteId, publication: PublicationIdentityInput): readonly Readonly<{locale: 'en' | 'zh-CN' | 'ja-JP'; manifestPath: string}>[] {
  if (!publication.sidebarPath.endsWith('/cli.sidebar.js')) return Object.freeze([]);
  const locales = site === 'en' ? ['en', ...localizedRestTargets(site, publication).map(target => target.lang)] : [site];
  return Object.freeze(locales.map(locale => Object.freeze({
    locale: locale as 'en' | 'zh-CN' | 'ja-JP',
    manifestPath: `generated/${locale}/manifests/cli-derivation.json`,
  })));
}

// The Terraform reference ships English first (Terraform P0) and gained zh-CN
// at P3, so the locale set is derived from the publishing site rather than the
// REST/CLI pattern. PR-11 (H14) adds the ja-JP docusaurus-i18n output on the
// English site while the Terraform lane config enables ja
// (`translation.locales` contains `ja-JP`); the committed zh-CN-only default
// keeps every target set byte-identical.
export function terraformDerivationManifestTargets(site: SiteId, publication: PublicationIdentityInput, options: ReferenceLocalizationGate = {}): readonly Readonly<{locale: 'en' | 'zh-CN' | 'ja-JP'; manifestPath: string}>[] {
  if (!publication.sidebarPath.endsWith('/terraform.sidebar.js')) return Object.freeze([]);
  const locales = site === 'en' ? (terraformJaGateActive(site, options) ? ['en', 'ja-JP'] : ['en']) : [site];
  return Object.freeze(locales.map(locale => Object.freeze({
    locale: locale as 'en' | 'zh-CN' | 'ja-JP',
    manifestPath: `generated/${locale}/manifests/terraform-derivation.json`,
  })));
}

// The cloud-sdk reference is English-only at P0 (`localizedSites: []`), so the
// locale set mirrors the Terraform shape and gains zh-CN at the P3 flip.
// PR-8 ja-JP activation: while the cloud-sdk lane enables the P3b full
// translation scope (`translation.overlay.scope: full`), the English site
// publication also generates the ja-JP docusaurus-i18n output (the CLI-lane
// model) so the generated ja pages, sidebar inputs and derivation manifest
// run through the same publication contract. The gate reads the committed
// lane config, so an activation is one reviewed config flip plus the
// matching sync-contract update; the committed `summaries` default keeps
// every target set byte-identical. Tests pin the gate explicitly via
// `cloudSdkP3bJaEnabled` instead of mutating the lane file.
export type CloudSdkLocalizationGate = {cloudSdkP3bJaEnabled?: boolean};

// PR-11 (H14): the Terraform lane config gates its ja-JP publication the same
// way — `translation.locales` containing `ja-JP` flips the English site's
// owned-target set to include the ja docusaurus-i18n output and derivation
// manifest. Tests pin the gate explicitly via `terraformJaEnabled`.
export type ReferenceLocalizationGate = CloudSdkLocalizationGate & {terraformJaEnabled?: boolean};

const cloudSdkJaGateCache = new Map<string, boolean>();
const terraformJaGateCache = new Map<string, boolean>();

export function cloudSdkP3bJaPublicationEnabled({repositoryRoot}: {repositoryRoot?: string} = {}): boolean {
  const cacheKey = repositoryRoot ?? '';
  const cached = cloudSdkJaGateCache.get(cacheKey);
  if (cached !== undefined) return cached;
  let enabled = false;
  try {
    const laneConfig = loadLaneConfigForGate(laneConfigPath('cloud-sdk', {repositoryRoot}), {
      ...(repositoryRoot ? {repositoryRoot} : {}),
      expectedId: 'cloud-sdk',
    }) as {translation?: {overlay?: {scope?: string}}};
    enabled = laneConfig?.translation?.overlay?.scope === 'full';
  } catch {
    // A missing/unreadable lane config keeps the committed default
    // (summaries-only) — activation never happens by accident.
    enabled = false;
  }
  cloudSdkJaGateCache.set(cacheKey, enabled);
  return enabled;
}

function cloudSdkJaGateActive(site: SiteId, options: CloudSdkLocalizationGate): boolean {
  if (site !== 'en') return false;
  return options.cloudSdkP3bJaEnabled ?? cloudSdkP3bJaPublicationEnabled();
}

/** Terraform ja-JP publication gate (PR-11): enabled only while the committed
 * lane config lists `ja-JP` in `translation.locales`. A missing/unreadable
 * lane config keeps the zh-CN-only default — activation never happens by
 * accident. */
export function terraformJaPublicationEnabled({repositoryRoot}: {repositoryRoot?: string} = {}): boolean {
  const cacheKey = repositoryRoot ?? '';
  const cached = terraformJaGateCache.get(cacheKey);
  if (cached !== undefined) return cached;
  let enabled = false;
  try {
    const laneConfig = loadLaneConfigForGate(laneConfigPath('terraform', {repositoryRoot}), {
      ...(repositoryRoot ? {repositoryRoot} : {}),
      expectedId: 'terraform',
    }) as {translation?: {locales?: readonly unknown[]}};
    enabled = Array.isArray(laneConfig?.translation?.locales)
      && laneConfig.translation.locales.includes('ja-JP');
  } catch {
    enabled = false;
  }
  terraformJaGateCache.set(cacheKey, enabled);
  return enabled;
}

function terraformJaGateActive(site: SiteId, options: ReferenceLocalizationGate): boolean {
  if (site !== 'en') return false;
  return options.terraformJaEnabled ?? terraformJaPublicationEnabled();
}

export function cloudSdkDerivationManifestTargets(site: SiteId, publication: PublicationIdentityInput, options: CloudSdkLocalizationGate = {}): readonly Readonly<{locale: 'en' | 'zh-CN' | 'ja-JP'; manifestPath: string}>[] {
  if (!publication.sidebarPath.endsWith('/cloud-sdk.sidebar.js')) return Object.freeze([]);
  const jaEnabled = cloudSdkJaGateActive(site, options);
  const locales = site === 'en' ? (jaEnabled ? ['en', 'ja-JP'] : ['en']) : [site];
  return Object.freeze(locales.map(locale => Object.freeze({
    locale: locale as 'en' | 'zh-CN' | 'ja-JP',
    manifestPath: `generated/${locale}/manifests/cloud-sdk-derivation.json`,
  })));
}

// The English REST manual is also generated for each docusaurus-i18n locale in the
// English site profile (currently ja-JP). Its output lands under
// `${translationRoot}/${locale}/docusaurus-plugin-content-docs-${contentId}/current/...`
// rather than `content/<site>/...`, so it is not derived from the publication path
// convention alone. REST and CLI are localized from the English source; the
// cloud-sdk reference joins the same docusaurus-i18n output family only while
// the P3b full translation scope is enabled (PR-8 activation gate), and the
// Terraform reference joins it only while the Terraform lane config lists
// `ja-JP` in `translation.locales` (PR-11 activation gate).
export function localizedRestTargets(site: SiteId, publication: PublicationIdentityInput, options: ReferenceLocalizationGate = {}): readonly Readonly<{lang: string; outputDir: string}>[] {
  if (site !== 'en') return Object.freeze([]);
  const cloudSdk = /(?:^|\/)cloud-sdk\.sidebar\.js$/u.test(publication.sidebarPath);
  const terraform = /(?:^|\/)terraform\.sidebar\.js$/u.test(publication.sidebarPath);
  // Only spec-generated manuals (REST `restful`, CLI `cli`) are localized from the
  // English source; the SDK reference manuals are translated, not generated
  // (cloud-sdk gains the ja-JP i18n output only through the PR-8 activation gate,
  // terraform through the PR-11 activation gate).
  if (!cloudSdk && !terraform && !/(?:restful|cli)\.sidebar\.js$/u.test(publication.sidebarPath)) return Object.freeze([]);
  if (cloudSdk && !cloudSdkJaGateActive(site, options)) return Object.freeze([]);
  if (terraform && !terraformJaGateActive(site, options)) return Object.freeze([]);
  const profile = resolveSiteProfile('en');
  const content = profile.content.find(entry => entry.sourcePath === publication.contentRoot);
  if (!content) return Object.freeze([]);
  const relativePath = path.relative(publication.contentRoot, publication.outputDir).split(path.sep).join('/');
  return Object.freeze(profile.localization.locales
    .filter(locale => locale.source === 'docusaurus-i18n')
    .map(locale => Object.freeze({
      lang: locale.id,
      outputDir: `${profile.localization.translationRoot}/${locale.id}/docusaurus-plugin-content-docs-${content.id}/current/${relativePath}`,
    })));
}

/** The whole-manual record's publication path (design 10 R2): an English shared-source
 * fetch publishes `generated/en/manifests/shared-manuals/<group>.json` through the atomic
 * publication. The record is part of the owned-target set the diagnostics baseline hashes,
 * because the publication's compare-and-swap hashes the replacement target set — if the
 * capture framed one fewer path, every shared-source publish would fail as a stale
 * baseline (observed as run 44283079178's produce_node failure). Undefined for every
 * other source family. */
export function sharedManualRecordTarget(site: SiteId, manual: string, sourceChain: readonly SourceEntry[]): string | undefined {
  const active = sourceChain.at(-1);
  if (site !== 'en' || active?.source.sourceType !== 'shared') return undefined;
  return `generated/en/manifests/shared-manuals/${manual}.json`;
}

/** One owned-target derivation for capture, manifest, and validation: the publication's
 * structural targets plus the shared manual record when the active source is shared. */
export function publicationDiagnosticsOwnedTargets(input: PublicationDiagnosticsIdentity): readonly string[] {
  const recordTarget = sharedManualRecordTarget(input.site, input.manual, input.sourceChain);
  return [...publicationOwnedTargets(input.site, input.publication), ...(recordTarget ? [recordTarget] : [])]
    .sort((left, right) => left.localeCompare(right, 'en'));
}

export function createPublicationDiagnostics(
  input: PublicationDiagnosticsIdentity,
  baselineCommit: string,
): PublicationDiagnostics {
  if (!SHA256.test(baselineCommit)) throw new Error('Publication diagnostics baselineCommit must be a sha256 owned-tree commit');
  const manifest = {
    schemaVersion: 1 as const,
    createdBy: '@zilliz/docs-tooling' as const,
    site: input.site,
    manual: input.manual,
    stage: input.stage,
    publicationIdentity: publicationIdentity(input.publication),
    ownedTargets: [...publicationDiagnosticsOwnedTargets(input)],
    baselineCommit,
    sourceIdentity: sourceIdentity(input),
  };
  return deepFreeze({...manifest, manifestSha256: sha256(manifest)});
}

export function capturePublicationDiagnostics(
  repositoryRoot: string,
  input: PublicationDiagnosticsIdentity,
): PublicationDiagnostics {
  const ownedTargets = publicationDiagnosticsOwnedTargets(input);
  return createPublicationDiagnostics(input, ownedTreeCommit(repositoryRoot, ownedTargets));
}

function assertSelfConsistentDiagnostics(diagnostics: z.infer<typeof PublicationDiagnosticsSchema>): void {
  const {sha256: publicationSha256, ...publication} = diagnostics.publicationIdentity;
  if (sha256(publication) !== publicationSha256) throw new Error('Publication diagnostics publication identity checksum mismatch');
  const {sha256: sourceSha256, ...source} = diagnostics.sourceIdentity;
  if (sha256(source) !== sourceSha256) throw new Error('Publication diagnostics source identity checksum mismatch');
  const {manifestSha256, ...manifest} = diagnostics;
  if (sha256(manifest) !== manifestSha256) throw new Error('Publication diagnostics manifest checksum mismatch');
}

function createPublicationAnchor(
  input: PublicationDiagnosticsIdentity,
  diagnostics: PublicationDiagnostics,
): PublicationAnchor {
  const identity = anchorIdentity(input);
  const anchor = {
    schemaVersion: 1 as const,
    createdBy: '@zilliz/docs-tooling' as const,
    site: identity.site,
    manual: identity.manual,
    stage: identity.stage,
    identitySha256: identity.identitySha256,
    publicationIdentitySha256: identity.publicationIdentitySha256,
    sourceIdentitySha256: identity.sourceIdentitySha256,
    ownedTargets: identity.ownedTargets,
    baselineCommit: diagnostics.baselineCommit,
    diagnosticsManifestSha256: diagnostics.manifestSha256,
  };
  return deepFreeze({...anchor, anchorSha256: sha256(anchor)});
}

function assertSelfConsistentAnchor(anchor: z.infer<typeof PublicationAnchorSchema>): void {
  const {anchorSha256, ...contents} = anchor;
  if (sha256(contents) !== anchorSha256) throw new Error('Publication diagnostics trusted anchor checksum mismatch');
}

function resolveAnchorRoot(repositoryRootInput: string, create: boolean): string {
  if (create) return ensureSecureDirectory(repositoryRootInput, PUBLICATION_ANCHOR_ROOT, 'Publication diagnostics trusted anchor root');
  if (!securePathExists(repositoryRootInput, PUBLICATION_ANCHOR_ROOT, 'Publication diagnostics trusted anchor root')) {
    throw new Error(`Publication diagnostics trusted anchor root is missing: ${PUBLICATION_ANCHOR_ROOT}`);
  }
  resolveSecureRepositoryPath(repositoryRootInput, PUBLICATION_ANCHOR_ROOT, 'Publication diagnostics trusted anchor root', {finalKind: 'directory'});
  return ensureSecureDirectory(repositoryRootInput, PUBLICATION_ANCHOR_ROOT, 'Publication diagnostics trusted anchor root');
}

function anchorFileName(input: PublicationDiagnosticsIdentity, diagnosticsManifestSha256: string): string {
  if (!SHA256.test(diagnosticsManifestSha256)) throw new Error('Publication diagnostics trusted anchor manifest checksum is invalid');
  return `${anchorIdentity(input).identitySha256.slice('sha256:'.length)}-${diagnosticsManifestSha256.slice('sha256:'.length)}.json`;
}

export function publicationAnchorPath(repositoryRoot: string, input: PublicationDiagnosticsIdentity, diagnosticsManifestSha256: string): string {
  return path.join(resolveAnchorRoot(repositoryRoot, false), anchorFileName(input, diagnosticsManifestSha256));
}

function resolveStageRoot(repositoryRootInput: string, stageRootInput: string): string {
  return resolveSecureRepositoryPath(
    repositoryRootInput,
    stageRootInput,
    'Publication diagnostics stage',
    {finalKind: 'directory'},
  );
}

export function writePublicationDiagnostics(
  repositoryRoot: string,
  stageRootInput: string,
  diagnostics: PublicationDiagnostics,
): string {
  const parsed = PublicationDiagnosticsSchema.parse(diagnostics);
  assertSelfConsistentDiagnostics(parsed);
  const stageRoot = resolveStageRoot(repositoryRoot, stageRootInput);
  const target = path.join(stageRoot, PUBLICATION_DIAGNOSTICS_FILE);
  return writeSecureAtomicFile(repositoryRoot, target, `${JSON.stringify(parsed, null, 2)}\n`, 'Publication diagnostics manifest');
}

export function writePublicationAnchor(
  repositoryRoot: string,
  expectedIdentity: PublicationDiagnosticsIdentity,
  diagnostics: PublicationDiagnostics,
  options: Readonly<{
    testing?: Readonly<{
      afterRename?: (target: string) => void;
      beforeRename?: (target: string) => void;
      beforeParentFsync?: (parent: string) => void;
    }>;
  }> = {},
): string {
  const parsedDiagnostics = PublicationDiagnosticsSchema.parse(diagnostics);
  assertSelfConsistentDiagnostics(parsedDiagnostics);
  const expectedDiagnostics = createPublicationDiagnostics(expectedIdentity, parsedDiagnostics.baselineCommit);
  if (canonicalJson(parsedDiagnostics) !== canonicalJson(expectedDiagnostics)) {
    throw new Error('Publication diagnostics cannot be anchored because their identity does not match the selected publication');
  }
  const anchor = PublicationAnchorSchema.parse(createPublicationAnchor(expectedIdentity, parsedDiagnostics));
  assertSelfConsistentAnchor(anchor);
  const anchorRoot = resolveAnchorRoot(repositoryRoot, true);
  const target = path.join(anchorRoot, anchorFileName(expectedIdentity, parsedDiagnostics.manifestSha256));
  const serialized = `${JSON.stringify(anchor, null, 2)}\n`;
  if (securePathExists(repositoryRoot, target, 'Publication diagnostics trusted anchor')) {
    if (readSecureFile(repositoryRoot, target, 'Publication diagnostics trusted anchor').toString('utf8') !== serialized) {
      throw new Error('Publication diagnostics trusted anchor generation already exists with different bytes');
    }
    confirmSecureFileDurability(repositoryRoot, target, 'Publication diagnostics trusted anchor', options.testing);
    return target;
  }
  try {
    return writeSecureFencedImmutableFile(repositoryRoot, target, serialized, 'Publication diagnostics trusted anchor', 0o600, options);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EEXIST'
      && securePathExists(repositoryRoot, target, 'Publication diagnostics trusted anchor')
      && readSecureFile(repositoryRoot, target, 'Publication diagnostics trusted anchor').toString('utf8') === serialized) {
      confirmSecureFileDurability(repositoryRoot, target, 'Publication diagnostics trusted anchor', options.testing);
      return target;
    }
    throw error;
  }
}

function readDiagnosticsFile(repositoryRoot: string, stageRootInput: string): unknown {
  const stageRoot = resolveStageRoot(repositoryRoot, stageRootInput);
  const target = path.join(stageRoot, PUBLICATION_DIAGNOSTICS_FILE);
  if (!securePathExists(repositoryRoot, target, 'Publication diagnostics manifest')) throw new Error(`Publication diagnostics manifest is missing: ${target}`);
  try {
    const contents = readSecureFile(repositoryRoot, target, 'Publication diagnostics manifest');
    if (contents.byteLength > 1024 * 1024) throw new Error('Publication diagnostics manifest exceeds the size limit');
    return JSON.parse(contents.toString('utf8'));
  } catch (error) {
    if (error instanceof SyntaxError) throw new Error('Publication diagnostics manifest is not valid JSON', {cause: error});
    throw error;
  }
}

function readAnchorFile(repositoryRoot: string, expectedIdentity: PublicationDiagnosticsIdentity, diagnosticsManifestSha256: string): unknown {
  const target = publicationAnchorPath(repositoryRoot, expectedIdentity, diagnosticsManifestSha256);
  if (!securePathExists(repositoryRoot, target, 'Publication diagnostics trusted anchor')) throw new Error(`Publication diagnostics trusted anchor is missing: ${target}`);
  const contents = readSecureFile(repositoryRoot, target, 'Publication diagnostics trusted anchor');
  if (contents.byteLength > 1024 * 1024) throw new Error('Publication diagnostics trusted anchor exceeds the size limit');
  try {
    return JSON.parse(contents.toString('utf8'));
  } catch (error) {
    throw new Error('Publication diagnostics trusted anchor is not valid JSON', {cause: error});
  }
}

export function readAndValidatePublicationDiagnostics(
  repositoryRoot: string,
  stageRoot: string,
  expectedIdentity: PublicationDiagnosticsIdentity,
): PublicationDiagnostics {
  const parsed = PublicationDiagnosticsSchema.safeParse(readDiagnosticsFile(repositoryRoot, stageRoot));
  if (!parsed.success) throw new Error(`Publication diagnostics manifest schema validation failed: ${parsed.error.message}`);
  assertSelfConsistentDiagnostics(parsed.data);
  const expected = createPublicationDiagnostics(expectedIdentity, parsed.data.baselineCommit);
  if (canonicalJson(parsed.data) !== canonicalJson(expected)) {
    throw new Error('Publication diagnostics manifest does not match the selected site, manual, stage, publication, or source identity');
  }
  const anchor = PublicationAnchorSchema.safeParse(readAnchorFile(repositoryRoot, expectedIdentity, parsed.data.manifestSha256));
  if (!anchor.success) throw new Error(`Publication diagnostics trusted anchor schema validation failed: ${anchor.error.message}`);
  assertSelfConsistentAnchor(anchor.data);
  const expectedAnchor = createPublicationAnchor(expectedIdentity, parsed.data);
  if (canonicalJson(anchor.data) !== canonicalJson(expectedAnchor)) {
    throw new Error('Publication diagnostics manifest does not match its trusted external anchor');
  }
  return deepFreeze(parsed.data);
}
