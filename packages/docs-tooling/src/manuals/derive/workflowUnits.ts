import {manualRegistry} from '../registry.ts';
import type {SiteId} from '../schema.ts';
import {activeGeneratorSources} from './shared.ts';

export type FetchUnitDefinition = Readonly<{
  unitKey: string;
  producerJob: string;
  site: SiteId;
  group: string;
  translationSourceGroup: string | null;
  commitMessage: string;
}>;

function referenceManuals() {
  return manualRegistry
    .filter((manual) => manual.kind === 'reference' && manual.presentation !== undefined && manual.publications.en !== undefined)
    .sort((left, right) => left.presentation!.groupOrder - right.presentation!.groupOrder);
}

function commitMessage(group: string, referenceKind: string | undefined): string {
  if (referenceKind === 'cli') return `docs(${group}): publish CLI reference`;
  if (referenceKind === 'restful') return `docs(${group}): publish REST reference`;
  if (referenceKind === 'terraform') return `docs(${group}): publish Terraform reference`;
  if (referenceKind) return `docs(${group}): publish SDK reference`;
  return `docs(${group}): publish fetched content`;
}

/** Localized sites a reference manual publishes beyond English. An empty array
 * is the English-only declaration (Terraform P0); every derivation below must
 * skip that manual so translation, landing reconciliation and zh sidebars do
 * not expect outputs that were never published. */
function manualSites(manual: ReturnType<typeof referenceManuals>[number]): readonly ('zh-CN' | 'ja-JP')[] {
  return manual.presentation!.localizedSites ?? ['zh-CN', 'ja-JP'];
}

function referenceManual(id: string): ReturnType<typeof referenceManuals>[number] {
  const manual = referenceManuals().find(candidate => candidate.id === id);
  if (!manual) throw new Error(`Unknown reference manual: ${id}`);
  return manual;
}

// Stable business ordering for the English source fetch units, derived from
// the registry's groupOrder (reference manuals first, guides last). This
// sequence controls document and card ordering; it must be derived so a new
// manual only needs its groupOrder set in the registry.
export const FETCH_BUSINESS_ORDER = Object.freeze([
  ...sdkGroupIds().map((id) => `source/${id}`),
  'source/rest-zh-CN',
  'source/cli-zh-CN',
  'source/terraform-zh-CN',
  'source/cloud-sdk-zh-CN',
  'source/guides-en', 'source/guides-zh-CN',
]) as readonly string[];

export function sdkGroupIds(): readonly string[] {
  return Object.freeze(referenceManuals().map((manual) => manual.id));
}

// Non-REST localized reference manuals (SDKs, CLI, Terraform) whose
// zh-CN-reference reconciliation uses SDK/CLI completeness receipts rather
// than spec-generated REST receipts.
export function sdkCliGroupIds(): readonly string[] {
  return Object.freeze(
    referenceManuals()
      .filter((manual) => manual.presentation!.referenceKind !== 'restful')
      .filter((manual) => manualSites(manual).includes('zh-CN'))
      .map((manual) => manual.id),
  );
}

// SDK groups that carry a Lark snapshot source (excludes spec-generated
// manuals such as rest); used by the SDK snapshot update wrapper.
export function sdkSnapshotGroupIds(): readonly string[] {
  return Object.freeze(
    referenceManuals()
      .filter((manual) => activeGeneratorSources(manual).some((source) => Boolean(source.generatorManual)))
      .map((manual) => manual.id),
  );
}

export function fetchUnitDefinitions(): readonly FetchUnitDefinition[] {
  const sdk = referenceManuals().map((manual) => ({
    unitKey: `source/${manual.id}`,
    producerJob: `produce_${manual.id}`,
    site: 'en' as SiteId,
    group: manual.id,
    translationSourceGroup: manual.id,
    commitMessage: commitMessage(manual.id, manual.presentation!.referenceKind),
  }));
  const units = [
    ...sdk,
    {unitKey: 'source/rest-zh-CN', producerJob: 'publish_rest_zh-CN', site: 'zh-CN' as SiteId, group: 'rest', translationSourceGroup: null, commitMessage: 'docs(rest): publish REST reference'},
    {unitKey: 'source/cli-zh-CN', producerJob: 'publish_cli_zh-CN', site: 'zh-CN' as SiteId, group: 'cli', translationSourceGroup: null, commitMessage: 'docs(cli): publish CLI reference'},
    {unitKey: 'source/terraform-zh-CN', producerJob: 'publish_terraform_zh-CN', site: 'zh-CN' as SiteId, group: 'terraform', translationSourceGroup: null, commitMessage: 'docs(terraform): publish Terraform reference'},
    {unitKey: 'source/cloud-sdk-zh-CN', producerJob: 'publish_cloud-sdk_zh-CN', site: 'zh-CN' as SiteId, group: 'cloud-sdk', translationSourceGroup: null, commitMessage: 'docs(cloud-sdk): publish cloud-sdk reference'},
    {unitKey: 'source/guides-en', producerJob: 'produce_guides', site: 'en' as SiteId, group: 'guides', translationSourceGroup: 'guides', commitMessage: 'docs(guides): publish fetched content'},
    {unitKey: 'source/guides-zh-CN', producerJob: 'produce_zh_guides', site: 'zh-CN' as SiteId, group: 'guides', translationSourceGroup: null, commitMessage: 'docs(guides): publish fetched content'},
  ];
  const byKey = new Map(units.map((unit) => [unit.unitKey, unit]));
  return Object.freeze(FETCH_BUSINESS_ORDER.map((unitKey) => {
    const unit = byKey.get(unitKey);
    if (!unit) throw new Error(`Fetch business order references unknown unit: ${unitKey}`);
    return Object.freeze(unit);
  }));
}

export function fetchUnitKeys(): readonly string[] {
  return Object.freeze(fetchUnitDefinitions().map((unit) => unit.unitKey));
}

export function fetchGroupUnitKeys(): Readonly<Record<string, readonly string[]>> {
  const grouped: Record<string, string[]> = {};
  for (const unit of fetchUnitDefinitions()) {
    (grouped[unit.group] ??= []).push(unit.unitKey);
  }
  return Object.freeze(Object.fromEntries(
    Object.entries(grouped).map(([group, keys]) => [group, Object.freeze(keys)]),
  ));
}

export function sourcePublicationGroups(): readonly string[] {
  return Object.freeze(['guides', ...sdkGroupIds()]);
}

// Parses the workflow_dispatch group input: 'all', a single registered group
// (e.g. 'guides' or 'python'), or a comma-separated subset such as
// 'python,java'. Throws on empty or unknown groups so CI can fail closed.
export function parseSelectedGroups(value: string): readonly string[] {
  const trimmed = typeof value === 'string' ? value.trim() : '';
  if (!trimmed) throw new Error('Selected publication group is empty');
  if (trimmed === 'all') return sourcePublicationGroups();
  const groups = trimmed.split(',').map(part => part.trim()).filter(Boolean);
  if (groups.length === 0) throw new Error(`Invalid selected publication groups: ${value}`);
  const valid = new Set(sourcePublicationGroups());
  for (const group of groups) {
    if (!valid.has(group)) throw new Error(`Unknown publication group: ${group}`);
  }
  return Object.freeze([...new Set(groups)]);
}

export function referenceGroupIds(): readonly string[] {
  return Object.freeze(referenceManuals().map((manual) => manual.id));
}

export function referenceSidebars(): readonly string[] {
  return Object.freeze(referenceManuals().map((manual) => manual.presentation!.sidebar));
}

export type ReferenceSidebarTarget = Readonly<{
  sidebar: string;
  idPrefix: string;
}>;

export function referenceSidebarTargets(): readonly ReferenceSidebarTarget[] {
  const referenceRoot = 'content/en/reference/';
  return Object.freeze(
    referenceManuals().map((manual) => {
      const outputDir = manual.publications.en!.outputDir;
      const idPrefix = outputDir.startsWith(referenceRoot)
        ? outputDir.slice(referenceRoot.length)
        : manual.presentation!.documentIdPrefix;
      return Object.freeze({
        sidebar: `${manual.presentation!.sidebar}.sidebar.js`,
        idPrefix,
      });
    }),
  );
}

export function referenceLandingSidebars(): readonly string[] {
  return Object.freeze(
    referenceManuals()
      .filter((manual) => manual.presentation!.referenceKind !== 'restful')
      .filter((manual) => manualSites(manual).length > 0)
      .map((manual) => manual.presentation!.sidebar),
  );
}

export function referenceSidebarsByGroup(): Readonly<Record<string, readonly string[]>> {
  const map: Record<string, readonly string[]> = {};
  for (const manual of referenceManuals()) {
    map[manual.id] = Object.freeze([manual.presentation!.sidebar]);
  }
  map['reference-landings'] = referenceLandingSidebars();
  return Object.freeze(map);
}

// Stable translation unit order matching the committed Translation
// publication selection. REST, CLI, and Terraform units are intentionally
// absent for both ja-JP and zh-CN-reference (spec-generated references; the
// generic Translation chain never selects them — see selection.js).
export const TRANSLATION_UNIT_ORDER = Object.freeze([
  'translation/ja-JP/guides',
  ...sdkGroupIds().flatMap((id) => {
    if (id === 'rest' || id === 'cli' || id === 'terraform' || id === 'cloud-sdk') return [];
    const sites = manualSites(referenceManual(id));
    return [
      ...(sites.includes('ja-JP') ? [`translation/ja-JP/${id}`] : []),
      ...(sites.includes('zh-CN') ? [`translation/zh-CN-reference/${id}`] : []),
    ];
  }),
  'translation/ja-JP/reference-landings',
  'translation/zh-CN-reference/reference-landings',
]) as readonly string[];

// monitor-translation-progress historically tracked zh-CN-reference/rest;
// kept as a distinct order to preserve that display behavior.
export const MONITOR_TRANSLATION_UNIT_ORDER = Object.freeze([
  'translation/ja-JP/guides',
  ...sdkGroupIds().flatMap((id) => {
    const sites = manualSites(referenceManual(id));
    return [
      ...(sites.includes('ja-JP') ? [`translation/ja-JP/${id}`] : []),
      ...(sites.includes('zh-CN') ? [`translation/zh-CN-reference/${id}`] : []),
    ];
  }),
  'translation/ja-JP/reference-landings',
  'translation/zh-CN-reference/reference-landings',
]) as readonly string[];

export function translationSelectedGroups(): readonly string[] {
  return Object.freeze(['all', 'guides', ...sdkGroupIds().filter((id) => manualSites(referenceManual(id)).length > 0), 'reference-landings']);
}

export function translationGroupLabels(): Readonly<Record<string, string>> {
  const labels: Record<string, string> = {
    guides: 'Guides',
    'reference-landings': 'Reference landing pages',
  };
  for (const manual of referenceManuals()) {
    const label = manual.presentation!.label.en;
    labels[manual.id] = manual.id === 'cli' ? manual.presentation!.label['zh-CN'] : label;
  }
  return Object.freeze(labels);
}

export function unitToCardId(): Readonly<Record<string, string>> {
  const mapping: Record<string, string> = {
    'source/guides-en': 'guides-en',
    'source/guides-zh-CN': 'guides-zh-CN',
  };
  for (const manual of referenceManuals()) {
    mapping[`source/${manual.id}`] = manual.id;
  }
  return Object.freeze(mapping);
}

export function referenceRootsZhCn(): Readonly<Record<string, string>> {
  const roots: Record<string, string> = {};
  for (const manual of referenceManuals()) {
    const publication = manual.publications['zh-CN'];
    if (!publication) continue;
    const referenceRoot = 'content/zh-CN/reference/';
    const relative = publication.outputDir.slice(referenceRoot.length).split('/');
    const family = relative[0] === 'api' ? relative.slice(0, 2).join('/') : relative[0];
    roots[manual.id] = `${referenceRoot}${family}`;
  }
  return Object.freeze(roots);
}

export function referenceLandingsEn(): readonly string[] {
  return Object.freeze([
    'content/en/guides/tutorials/home.md',
    ...referenceManuals()
      .filter((manual) => manual.presentation!.referenceKind !== 'restful')
      .filter((manual) => manualSites(manual).length > 0)
      .map((manual) => `content/en/reference/${manual.presentation!.documentIdPrefix}/${manual.presentation!.landingPage.split('/').at(-1)}`),
  ]);
}

export function referenceLandingsZhCn(): readonly string[] {
  return Object.freeze([
    'content/zh-CN/guides/tutorials/home.md',
    ...referenceManuals()
      .filter((manual) => manual.presentation!.referenceKind !== 'restful')
      .filter((manual) => manualSites(manual).includes('zh-CN'))
      .map((manual) => `content/zh-CN/reference/${manual.presentation!.documentIdPrefix}/${manual.presentation!.landingPage.split('/').at(-1)}`),
  ]);
}

export function reconciliationTargetGroups(): Readonly<Record<string, readonly string[]>> {
  const sdk = sdkGroupIds();
  const withSite = (site: 'zh-CN' | 'ja-JP') => sdk.filter((id) => manualSites(referenceManual(id)).includes(site));
  return Object.freeze({
    'ja-JP': Object.freeze(['guides', ...withSite('ja-JP'), 'reference-landings']),
    'zh-CN-reference': Object.freeze([...withSite('zh-CN'), 'reference-landings']),
  });
}

export const RECONCILIATION_TARGET_MAPPINGS = Object.freeze({
  'ja-JP': Object.freeze([
    Object.freeze(['content/en/guides/tutorials', 'i18n/ja-JP/docusaurus-plugin-content-docs/current/tutorials']),
    Object.freeze(['content/en/byoc/tutorials', 'i18n/ja-JP/docusaurus-plugin-content-docs-byoc/current/tutorials']),
    Object.freeze(['content/en/reference', 'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current']),
  ]),
  'zh-CN-reference': Object.freeze([
    Object.freeze(['content/en/guides/tutorials', 'content/zh-CN/guides/tutorials']),
    Object.freeze(['content/en/reference', 'content/zh-CN/reference']),
  ]),
}) as Readonly<Record<string, readonly (readonly string[])[]>>;
