import {manualRegistry, publicationPreservedPaths, resolveManualPublication} from '../manuals/registry.ts';
import {SHARED_DOC_GROUPS} from '../shared-docs/core/groups.ts';
import type {ManualDefinition, SiteId} from '../manuals/schema.ts';
import {localizedRestTargets, terraformJaPublicationEnabled} from '../publication/diagnostics.ts';

export type PublicationGroupStage = 'fetch' | 'validate' | 'publish';

export type PublicationGroup = Readonly<{
  site: SiteId;
  manuals: readonly string[];
  ownedPaths: readonly string[];
  protectedPaths?: readonly string[];
  publicationManifest?: string;
}>;

export type PublicationGroupWorkflow = Readonly<{
  group: PublicationGroup;
  sourceManuals: readonly string[];
  sourceSnapshots: readonly string[];
  snapshotManual: string | null;
  /** True when any English source of the group is Lark-fetched and therefore must
   * resolve a source snapshot. Shared-docs groups generate from Git and have none. */
  hasLarkSources: boolean;
  /** True when the group's English publication produces through the whole-manual
   * shared-docs pipeline; the production fetch prepares an upstream checkout and an
   * image scratch for it and its checkpoint carries the whole-manual record. */
  hasSharedSources: boolean;
  translate: boolean;
  durableTranslationBatchSize: number;
  checkpointPaths: readonly string[];
  preservedPaths: readonly string[];
  externallyOwnedPaths: readonly string[];
  commitMessage: string;
}>;

type DeepReadonlyManual = Readonly<ManualDefinition>;

function englishGroupOrder(): readonly string[] {
  return Object.freeze([
    'guides',
    ...manualRegistry
      .filter((manual): manual is DeepReadonlyManual => manual.kind === 'reference' && manual.publications.en !== undefined)
      .sort((left, right) => (left.presentation?.groupOrder ?? Number.MAX_SAFE_INTEGER) - (right.presentation?.groupOrder ?? Number.MAX_SAFE_INTEGER))
      .map(manual => manual.id),
  ]);
}

function chineseGroupOrder(): readonly string[] {
  return Object.freeze([
    'guides',
    ...manualRegistry
      // Spec-generated reference manuals (REST, CLI) publish Chinese from the
      // fetch flow's generator jobs (not Lark-fetched nor translated), so they
      // remain resolvable zh-CN source publication groups.
      .filter(manual => (manual.presentation?.specGenerated === true || manual.kind !== 'reference') && manual.id !== 'guides' && manual.id !== 'guides-byoc' && manual.publications['zh-CN'])
      .map(manual => manual.id),
  ]);
}

const GROUP_ORDER = Object.freeze({
  en: englishGroupOrder(),
  'zh-CN': chineseGroupOrder(),
} as const);

function guidesGroupManuals(site: SiteId): readonly string[] {
  return Object.freeze(
    manualRegistry
      .filter(manual => manual.kind === 'guides' && manual.publications[site])
      .map(manual => manual.id),
  );
}

function groupManualsForGroup(site: SiteId, group: string): readonly string[] {
  if (group === 'guides') return guidesGroupManuals(site);
  return Object.freeze([group]);
}

const MANUALS = Object.freeze({
  en: Object.freeze(Object.fromEntries(
    GROUP_ORDER.en.map(group => [group, groupManualsForGroup('en', group)]),
  ) as Record<string, readonly string[]>),
  'zh-CN': Object.freeze(Object.fromEntries(
    GROUP_ORDER['zh-CN'].map(group => [group, groupManualsForGroup('zh-CN', group)]),
  ) as Record<string, readonly string[]>),
} as const);

const ZH_CN_GUIDES_PUBLICATION_MANIFEST = 'generated/zh-CN/manifests/guides-source-publication.json';

// Site-qualified names are what production writes (the en and zh lanes share the
// manual name, so unqualified reports overwrote each other). The unqualified
// paths remain for one transition cycle so the checkpoint deletion semantics
// retire the stale dev copies; drop them after that cycle lands.
const GUIDES_CHECKPOINT_PATHS = Object.freeze([
  'generated/en/manifests/shared-pages/guides',
  'generated/en/manifests/cloud-pages/guides',
  'packages/docs-tooling/src/lark/meta/assembly/guides.json',
  'packages/docs-tooling/src/lark/meta/reports/guides-en-canonical-link-audit.json',
  'packages/docs-tooling/src/lark/meta/reports/guides-en-canonical-link-audit.md',
  'packages/docs-tooling/src/lark/meta/reports/guides-en-canonical-link-audit.csv',
  'packages/docs-tooling/src/lark/meta/reports/guides-en-incremental-fetch-plan.json',
  'packages/docs-tooling/src/lark/meta/reports/guides-en-incremental-fetch-plan.md',
  'packages/docs-tooling/src/lark/meta/reports/guides-en-broken-content-links.json',
  'packages/docs-tooling/src/lark/meta/reports/guides-canonical-link-audit.json',
  'packages/docs-tooling/src/lark/meta/reports/guides-canonical-link-audit.md',
  'packages/docs-tooling/src/lark/meta/reports/guides-canonical-link-audit.csv',
  'packages/docs-tooling/src/lark/meta/reports/guides-incremental-fetch-plan.json',
  'packages/docs-tooling/src/lark/meta/reports/guides-incremental-fetch-plan.md',
  'packages/docs-tooling/src/lark/meta/reports/guides-broken-content-links.json',
]);

const REFERENCE_GROUP_IDS = Object.freeze([
  ...manualRegistry.filter(manual => manual.kind === 'reference').map(manual => manual.id),
  'reference',
]);

function deriveCommitMessages(): Readonly<Record<string, string>> {
  const messages: Record<string, string> = {
    guides: 'docs(guides): publish fetched content',
  };
  for (const manual of manualRegistry) {
    if (manual.id === 'guides' || manual.id === 'guides-byoc') continue;
    if (!manual.publications.en && !manual.publications['zh-CN']) continue;
    if (manual.kind !== 'reference') {
      messages[manual.id] = `docs(${manual.id}): publish fetched content`;
      continue;
    }
    const referenceKind = manual.presentation?.referenceKind;
    if (referenceKind === 'cli') messages[manual.id] = `docs(${manual.id}): publish CLI reference`;
    else if (referenceKind === 'restful') messages[manual.id] = `docs(${manual.id}): publish REST reference`;
    else if (referenceKind === 'terraform') messages[manual.id] = `docs(${manual.id}): publish Terraform reference`;
    else if (referenceKind === 'cloud-sdk') messages[manual.id] = `docs(${manual.id}): publish cloud-sdk reference`;
    else messages[manual.id] = `docs(${manual.id}): publish SDK reference`;
  }
  return Object.freeze(messages);
}

const COMMIT_MESSAGES = deriveCommitMessages();

function deepFreeze<T>(value: T): T {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}

function groupManuals(site: SiteId, group: string): readonly string[] {
  const definitions = MANUALS[site] as Readonly<Record<string, readonly string[]>>;
  const manuals = Object.hasOwn(definitions, group) ? definitions[group] : undefined;
  if (manuals) return manuals;
  if (site === 'zh-CN' && group === 'tools') {
    throw new Error('Agent-produced Chinese Tools publication cannot be fetched as a source publication group');
  }
  if (site === 'zh-CN' && REFERENCE_GROUP_IDS.includes(group)) {
    throw new Error('Agent-produced Chinese Reference publication cannot be fetched as a source publication group');
  }
  throw new Error(`Unknown publication group for site ${site}: ${group}`);
}

function ownedPaths(site: SiteId, manuals: readonly string[]): readonly string[] {
  const resolved = manuals.map(manual => resolveManualPublication(manual, site));
  return Object.freeze([
    ...resolved.map(entry => entry.manual.kind === 'guides' ? entry.publication.contentRoot : entry.publication.outputDir),
    ...resolved.map(entry => entry.publication.sidebarPath),
    ...resolved.flatMap(entry => (entry.publication.retiredPaths ?? []).map(retired => `content/${site}/${retired}`)),
    // The English REST manual also stages its docusaurus-i18n (ja-JP) output;
    // without the localized outputDir in the group's ownership the checkpoint
    // artifact and publish pathspec never carry it, so the localized pages are
    // generated but silently dropped from every publication commit.
    ...resolved.flatMap(entry => localizedRestTargets(site, entry.publication).map(target => target.outputDir)),
  ]);
}

function createGroup(site: SiteId, group: string): PublicationGroup {
  const manuals = groupManuals(site, group);
  const value: PublicationGroup = {
    site,
    manuals: Object.freeze([...manuals]),
    ownedPaths: Object.freeze([
      ...ownedPaths(site, manuals),
      ...(site === 'zh-CN' && group === 'guides' ? ['generated/zh-CN/sidebars/tools.sidebar.js'] : []),
      ...(group === 'guides' ? [`generated/${site}/sidebars/releases.sidebar.js`] : []),
      ...(group === 'rest' ? (site === 'en'
        ? ['generated/en/manifests/rest-derivation.json', 'generated/ja-JP/manifests/rest-derivation.json']
        : ['generated/zh-CN/manifests/rest-derivation.json']) : []),
      ...(group === 'cli' ? (site === 'en'
        ? ['generated/en/manifests/cli-derivation.json', 'generated/ja-JP/manifests/cli-derivation.json']
        : ['generated/zh-CN/manifests/cli-derivation.json']) : []),
      // PR-11 (H14): while the Terraform lane config lists `ja-JP` in
      // `translation.locales`, the English site fetch also owns the ja
      // derivation manifest; without it the manifest would be generated but
      // silently dropped from every publication commit (the localized
      // outputDir itself rides localizedRestTargets above). The committed
      // zh-CN-only lane default keeps this list byte-identical.
      ...(group === 'terraform' ? (site === 'en'
        ? ['generated/en/manifests/terraform-derivation.json', ...(terraformJaPublicationEnabled() ? ['generated/ja-JP/manifests/terraform-derivation.json'] : [])]
        : ['generated/zh-CN/manifests/terraform-derivation.json']) : []),
      ...(group === 'cloud-sdk' ? (site === 'en'
        ? ['generated/en/manifests/cloud-sdk-derivation.json']
        : ['generated/zh-CN/manifests/cloud-sdk-derivation.json']) : []),
    ]),
    ...(site === 'zh-CN' && group === 'guides' ? {
      publicationManifest: ZH_CN_GUIDES_PUBLICATION_MANIFEST,
    } : {}),
  };
  return deepFreeze(value);
}

const REGISTRY = deepFreeze(Object.fromEntries(
  (['en', 'zh-CN'] as const).flatMap(site => GROUP_ORDER[site].map(group => [`${site}:${group}`, createGroup(site, group)])),
) as Record<string, PublicationGroup>);

export function listPublicationGroups(site: SiteId): readonly string[] {
  return GROUP_ORDER[site];
}

export function resolvePublicationGroup(site: SiteId, group: string): PublicationGroup {
  // Keep the Agent-produced errors more actionable than a generic missing key.
  groupManuals(site, group);
  return REGISTRY[`${site}:${group}`];
}

export function canonicalPublicationGroupForManual(site: SiteId, manual: string): string {
  resolveManualPublication(manual, site);
  return manual === 'guides-byoc' ? 'guides' : manual;
}

function distinct(values: readonly (string | undefined)[]): readonly string[] {
  return Object.freeze([...new Set(values.filter((value): value is string => Boolean(value)))]);
}

const ENGLISH_REFERENCE_CONTENT_MANIFEST = 'content/en/reference/content-manifest.json';

export function resolvePublicationGroupWorkflow(site: SiteId, groupName: string): PublicationGroupWorkflow {
  const group = resolvePublicationGroup(site, groupName);
  const resolved = group.manuals.map(manual => resolveManualPublication(manual, site));
  const sourceManuals = distinct(resolved.flatMap(entry => entry.sourceChain.map(source => source.source.generatorManual)));
  const sourceSnapshots = distinct(resolved.map(entry => entry.source.snapshotPath));
  // Shared-docs groups (design 10) generate from Git at the pinned commits; they are
  // the one English source family with no Lark snapshot and no generator manual.
  const hasLarkSources = site === 'en' && resolved.some(entry => entry.sourceChain.some(({source}) =>
    source.sourceType === 'wiki' || source.sourceType === 'drive' || source.sourceType === 'onePager'));
  const hasSharedSources = site === 'en' && resolved.some(entry =>
    entry.source.sourceType === 'shared');
  const allPreservedPaths = distinct(resolved.flatMap(entry => publicationPreservedPaths(entry.publication)));
  // externallyOwnedFiles are written by other publication lanes (for example the
  // Chinese Guides home is produced by Translation). Unlike preserved landing
  // pages they must never ride along inside a Fetch source checkpoint: applying
  // such a payload would overwrite the owning lane's live file with stale
  // carried-through bytes (incident run 35766910409).
  const externallyOwnedPaths = distinct(resolved.flatMap(entry => (
    entry.publication.externallyOwnedFiles ?? []
  ).map(file => `${entry.publication.outputDir}/${file}`)));
  const preservedPaths = allPreservedPaths.filter((candidate) => !externallyOwnedPaths.includes(candidate));
  return deepFreeze({
    group,
    sourceManuals,
    sourceSnapshots,
    snapshotManual: sourceManuals.at(-1) ?? null,
    hasLarkSources,
    hasSharedSources,
    translate: site === 'en',
    durableTranslationBatchSize: site === 'en' && groupName === 'guides' ? 15 : 0,
    checkpointPaths: distinct([
      ...group.ownedPaths,
      ...allPreservedPaths,
      ...sourceSnapshots,
      ...(site === 'en' && groupName === 'guides' ? GUIDES_CHECKPOINT_PATHS : []),
      ...(site === 'zh-CN' && groupName === 'guides' ? [
        'generated/zh-CN/manifests/localized-pages/guides',
        'packages/docs-tooling/src/lark/meta/assembly/guides-zh-CN.json',
      ] : []),
      ...(site === 'en' ? [ENGLISH_REFERENCE_CONTENT_MANIFEST] : []),
      ...(group.publicationManifest ? [group.publicationManifest] : []),
      ...(site === 'en' ? [`generated/en/manifests/lark-revisions/${groupName}.json`] : []),
      // Shared-page receipts are dev-owned generated state: once a group seeds its
      // shared-docs overlay, the checkpoint must carry them or incremental fetch
      // degrades every shared record to a full refetch. Absent directories are
      // skipped by checkpoint collection, so pre-seed groups are unaffected.
      ...(site === 'en' && groupName !== 'guides' && SHARED_DOC_GROUPS.includes(groupName)
        ? [`generated/en/manifests/shared-pages/${groupName}`] : []),
      // The manual-level record attests one whole-manual build (design 10 WP-R1);
      // shared-source groups write it on every fetch and must carry it in the
      // checkpoint or the publication loses the collection's input identity.
      ...(hasSharedSources ? [`generated/en/manifests/shared-manuals/${groupName}.json`] : []),
    ]),
    preservedPaths,
    externallyOwnedPaths,
    commitMessage: COMMIT_MESSAGES[groupName as keyof typeof COMMIT_MESSAGES],
  });
}

export const publicationGroupOrder = GROUP_ORDER;
