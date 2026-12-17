import * as z from 'zod';

import {
  ManualDefinitionSchema,
  type ManualDefinition,
  type ManualPublication,
  type ManualSource,
  type SiteId,
} from './schema.ts';

export type DeepReadonly<T> =
  T extends (...args: never[]) => unknown ? T :
  T extends readonly unknown[] ? {readonly [Key in keyof T]: DeepReadonly<T[Key]>} :
  T extends object ? {readonly [Key in keyof T]: DeepReadonly<T[Key]>} :
  T;

function deepFreeze<T>(value: T): DeepReadonly<T> {
  if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const nested of Object.values(value)) deepFreeze(nested);
    Object.freeze(value);
  }
  return value as DeepReadonly<T>;
}

function pathsOverlap(left: string, right: string): boolean {
  return left === right || left.startsWith(`${right}/`) || right.startsWith(`${left}/`);
}

function siteOwnedPath(site: SiteId, path: string, category: 'content' | 'generated' | 'override'): boolean {
  const root = category === 'content' ? `content/${site}` : category === 'generated' ? `generated/${site}` : `sidebar-overrides/${site}`;
  return path === root || path.startsWith(`${root}/`);
}

export type PublicationEntry = {
  manual: DeepReadonly<ManualDefinition>;
  site: SiteId;
  publication: DeepReadonly<ManualPublication>;
};

export type SourceEntry = Readonly<{
  key: string;
  source: DeepReadonly<ManualSource>;
}>;

function sourceChainFor(manual: DeepReadonly<ManualDefinition>, sourceKey: string): readonly SourceEntry[] {
  const chain: SourceEntry[] = [];
  const seen = new Set<string>();
  let currentKey: string | undefined = sourceKey;
  while (currentKey) {
    if (seen.has(currentKey)) throw new Error(`Manual ${manual.id} source fallback cycle includes ${currentKey}`);
    seen.add(currentKey);
    const source = manual.sources[currentKey];
    if (!source) throw new Error(`Manual ${manual.id} references unknown source ${currentKey}`);
    if (source.lifecycle === 'retired') throw new Error(`Manual ${manual.id} retired source ${currentKey} cannot be an active fallback`);
    chain.push({key: currentKey, source});
    currentKey = source.fallbackSource;
  }
  return deepFreeze(chain.reverse());
}

export function publicationEntries(registry: readonly DeepReadonly<ManualDefinition>[]): PublicationEntry[] {
  return registry.flatMap(manual => (['en', 'zh-CN'] as const).flatMap(site => {
    const publication = manual.publications[site];
    return publication ? [{manual, site, publication}] : [];
  }));
}

export function validateManualRegistry(input: unknown): ManualDefinition[] {
  const registry = z.array(ManualDefinitionSchema).min(1).parse(input);
  const ids = new Set<string>();

  for (const manual of registry) {
    if (ids.has(manual.id)) throw new Error(`Duplicate manual id: ${manual.id}`);
    ids.add(manual.id);

    const sourceOrder = manual.sourceOrder ?? Object.keys(manual.sources);
    if (new Set(sourceOrder).size !== sourceOrder.length || sourceOrder.length !== Object.keys(manual.sources).length || sourceOrder.some(key => !Object.hasOwn(manual.sources, key))) {
      throw new Error(`Manual ${manual.id} sourceOrder must contain every source key exactly once`);
    }
    const sourcePositions = new Map(sourceOrder.map((key, index) => [key, index]));
    for (const [sourceKey, source] of Object.entries(manual.sources)) {
      if (source.fallbackSource !== undefined && !Object.hasOwn(manual.sources, source.fallbackSource)) {
        throw new Error(`Manual ${manual.id} source ${sourceKey} references unknown fallback source ${source.fallbackSource}`);
      }
      if (source.fallbackSource !== undefined && (sourcePositions.get(source.fallbackSource) ?? Infinity) >= (sourcePositions.get(sourceKey) ?? -1)) {
        throw new Error(`Manual ${manual.id} source ${sourceKey} fallback must precede it in sourceOrder`);
      }
      if (source.lifecycle === 'retired' && source.fallbackSource !== undefined) {
        throw new Error(`Manual ${manual.id} retired source ${sourceKey} must not declare a fallback`);
      }
    }

    const reachableSources = new Set<string>();
    for (const site of ['en', 'zh-CN'] as const) {
      const publication = manual.publications[site];
      if (!publication) continue;
      const source = manual.sources[publication.source];
      if (!source) throw new Error(`Manual ${manual.id} ${site} publication references unknown source key ${publication.source}`);
      for (const entry of sourceChainFor(manual, publication.source)) reachableSources.add(entry.key);
      if (!siteOwnedPath(site, publication.outputDir, 'content') || !siteOwnedPath(site, publication.contentRoot, 'content')) {
        throw new Error(`Manual ${manual.id} ${site} publication content paths must be site-owned`);
      }
      if (!siteOwnedPath(site, publication.sidebarPath, 'generated')) {
        throw new Error(`Manual ${manual.id} ${site} publication sidebar path must be site-owned`);
      }
      if (publication.overridePath && !siteOwnedPath(site, publication.overridePath, 'override')) {
        throw new Error(`Manual ${manual.id} ${site} publication override path must be site-owned`);
      }
      if (publication.enabled && publication.missingContent !== 'error') {
        throw new Error(`Manual ${manual.id} ${site} active publication must use missingContent: error`);
      }
      if (!publication.enabled) {
        if (publication.missingContent !== 'explicitly-disabled') {
          throw new Error(`Manual ${manual.id} ${site} disabled publication must use missingContent: explicitly-disabled`);
        }
        if (source.fallbackSource !== undefined) {
          throw new Error(`Manual ${manual.id} ${site} disabled publication must not use a fallback source`);
        }
      }
      if (manual.kind === 'reference' && site === 'zh-CN' && publication.enabled && manual.presentation?.specGenerated !== true) {
        if (source.sourceType !== 'local' || !source.sourceDir.startsWith('content/zh-CN/reference/')) {
          throw new Error(`Manual ${manual.id} Chinese Reference publication must use committed local content`);
        }
        if (source.fallbackSource !== undefined) {
          throw new Error(`Manual ${manual.id} Chinese Reference publication must not use a fallback source`);
        }
      }
    }
    for (const [sourceKey, source] of Object.entries(manual.sources)) {
      if (!reachableSources.has(sourceKey) && source.lifecycle !== 'retired') {
        throw new Error(`Manual ${manual.id} source ${sourceKey} is dead or unreachable and must be classified retired`);
      }
    }

    if (manual.kind === 'reference' && !manual.presentation) {
      throw new Error(`Manual ${manual.id} reference kind requires presentation metadata`);
    }
    if (manual.kind !== 'reference' && manual.presentation) {
      throw new Error(`Manual ${manual.id} presentation metadata is only valid for reference manuals`);
    }
    if (manual.presentation) {
      const presentation = manual.presentation;
      for (const site of ['en', 'zh-CN'] as const) {
        const publication = manual.publications[site];
        if (!publication) continue;
        const sidebarBasename = publication.sidebarPath.split('/').at(-1)?.replace(/\.sidebar\.js$/u, '');
        if (sidebarBasename !== presentation.sidebar) {
          throw new Error(`Manual ${manual.id} presentation sidebar must match ${site} publication sidebar basename`);
        }
      }
      const english = manual.publications.en;
      if (english) {
        const referenceRoot = 'content/en/reference/';
        if (!english.outputDir.startsWith(referenceRoot)) {
          throw new Error(`Manual ${manual.id} English Reference publication must live below content/en/reference`);
        }
        const relativeOutputDir = english.outputDir.slice(referenceRoot.length);
        if (presentation.documentIdPrefix !== relativeOutputDir && !relativeOutputDir.startsWith(`${presentation.documentIdPrefix}/`)) {
          throw new Error(`Manual ${manual.id} presentation documentIdPrefix must anchor the English publication outputDir`);
        }
        const landingId = presentation.landingPage.replace(/\.mdx?$/u, '');
        if (landingId !== presentation.documentIdPrefix && !landingId.startsWith(`${presentation.documentIdPrefix}/`)) {
          throw new Error(`Manual ${manual.id} presentation landingPage must stay below documentIdPrefix`);
        }
      }
    }
  }

  const entries = publicationEntries(registry);
  for (let leftIndex = 0; leftIndex < entries.length; leftIndex += 1) {
    for (let rightIndex = leftIndex + 1; rightIndex < entries.length; rightIndex += 1) {
      const left = entries[leftIndex];
      const right = entries[rightIndex];
      if (pathsOverlap(left.publication.outputDir, right.publication.outputDir)) {
        throw new Error(`Manual publication output overlap: ${left.manual.id}/${left.site} and ${right.manual.id}/${right.site}`);
      }
    }
  }

  // navOrder drives the order of every derived navigation surface, and the sort
  // that applies it (derive/referencePresentation.ts orderedBy) is a plain numeric
  // subtraction with no tiebreaker, so a repeated value inside one dropdown group
  // silently falls back to `definitions` array order. That order is an accident of
  // how this file happens to be laid out, not a navigation decision, so a reorder
  // commit would move the published navigation with nothing to catch it.
  //
  // Checked after the publication-overlap sweep so a fixture that is broken in both
  // ways still reports the structural defect first.
  //
  // Uniqueness is per navGroup because that is the granularity the dropdowns
  // render. The two collisions the registry ships are across groups (cli/ops shares
  // 6 with cpp/api-sdk, terraform/ops shares 8 with rest/api-sdk) and are harmless:
  // the flat projections that sort across every group (referenceTargetKinds,
  // config/reference-navigation.json) never render, so their tie order carries no
  // meaning.
  for (const group of ['api-sdk', 'ops'] as const) {
    for (const site of ['en', 'zh-CN'] as const) {
      const taken = new Map<number, string>();
      for (const manual of registry) {
        const presentation = manual.presentation;
        if (manual.kind !== 'reference' || !presentation || (presentation.navGroup ?? 'api-sdk') !== group) continue;
        // Mirror orderedBy: only an enabled publication for this site renders a
        // navigation entry, so only those can collide.
        if (manual.publications[site]?.enabled !== true) continue;
        const order = presentation.navOrder[site];
        const owner = taken.get(order);
        if (owner !== undefined) {
          throw new Error(`Manuals ${owner} and ${manual.id} share navOrder ${order} in the ${group} navigation group for ${site}; give one of them a distinct value`);
        }
        taken.set(order, manual.id);
      }
    }
  }

  const activeTargets = entries
    .filter(entry => entry.publication.enabled)
    .flatMap(entry => [entry.publication.outputDir, entry.publication.sidebarPath]);
  for (const entry of entries) {
    for (const retiredPath of entry.publication.retiredPaths ?? []) {
      const absoluteRetiredPath = `content/${entry.site}/${retiredPath}`;
      if (activeTargets.some(target => pathsOverlap(absoluteRetiredPath, target))) {
        throw new Error(`Manual ${entry.manual.id}/${entry.site} retired path overlaps an active publication target: ${retiredPath}`);
      }
    }
  }

  return registry;
}

const larkSourceRoot = 'packages/docs-tooling/src/lark/meta/sources';

function remote(
  sourceType: Exclude<ManualSource['sourceType'], 'local' | 'rest'>,
  root: string,
  base: string,
  sourceDir: string,
  generatorManual?: string,
  version?: string,
  lifecycle: ManualSource['lifecycle'] = 'active',
  fallbackSource?: string,
  snapshotManual: string = generatorManual ?? '',
): ManualSource {
  return {
    sourceType,
    lifecycle,
    root,
    base,
    ...(generatorManual ? {
      generatorManual,
      snapshotPath: `packages/docs-tooling/src/lark/meta/snapshots/${snapshotManual}-uat-last-success.json`,
    } : {}),
    ...(version ? {version} : {}),
    sourceDir: `${larkSourceRoot}/${sourceDir}`,
    ...(fallbackSource ? {fallbackSource} : {}),
  };
}

function local(sourceDir: string): ManualSource {
  return {sourceType: 'local', lifecycle: 'translation', sourceDir};
}

function rest(sourceDir: string): ManualSource {
  return {sourceType: 'rest', lifecycle: 'active', sourceDir};
}

function cliReference(sourceDir: string): ManualSource {
  return {sourceType: 'cli', lifecycle: 'active', sourceDir};
}

function terraform(sourceDir: string): ManualSource {
  return {sourceType: 'terraform', lifecycle: 'active', sourceDir};
}

function cloudSdk(sourceDir: string): ManualSource {
  return {sourceType: 'cloud-sdk', lifecycle: 'active', sourceDir};
}

/** Shared-docs group source (design 10): the English producer is the whole-manual
 * generation pipeline; the upstream repository and tracking branch live in the
 * group's source.yaml, not in the registry. */
export function shared(sourceDir: string): ManualSource {
  return {sourceType: 'shared', lifecycle: 'active', sourceDir};
}

function publication(
  site: SiteId,
  source: string,
  outputDir: string,
  contentRoot: string,
  sidebar: string,
  generatorTarget: ManualPublication['generatorTarget'] = 'zilliz',
  retiredPaths?: string[],
  preservedFiles?: string[],
  preservedPaths?: string[],
  externallyOwnedFiles?: string[],
): ManualPublication {
  return {
    enabled: true,
    source,
    generatorTarget,
    outputDir: `content/${site}/${outputDir}`,
    contentRoot: `content/${site}/${contentRoot}`,
    sidebarPath: `generated/${site}/sidebars/${sidebar}.sidebar.js`,
    overridePath: `sidebar-overrides/${site}/${sidebar}.json`,
    missingContent: 'error',
    ...(retiredPaths ? {retiredPaths} : {}),
    ...(preservedFiles ? {preservedFiles} : {}),
    ...(preservedPaths ? {preservedPaths} : {}),
    ...(externallyOwnedFiles ? {externallyOwnedFiles} : {}),
  };
}

export function publicationPreservedPaths(publication: Readonly<{
  outputDir?: string;
  preservedFiles?: readonly string[];
  preservedPaths?: readonly string[];
  externallyOwnedFiles?: readonly string[];
}>): readonly string[] {
  if (!publication.outputDir) throw new Error('Publication outputDir is required to resolve preserved paths');
  return Object.freeze([
    ...(publication.preservedFiles ?? []).map(file => `${publication.outputDir}/${file}`),
    ...(publication.preservedPaths ?? []),
    ...(publication.externallyOwnedFiles ?? []).map(file => `${publication.outputDir}/${file}`),
  ]);
}

const definitions = [
  {
    id: 'cli',
    kind: 'reference',
    sources: {
      canonical: cliReference('packages/docs-tooling/src/reference/cli/meta/commands'),
      chineseTranslation: cliReference('packages/docs-tooling/src/reference/cli/meta/commands'),
    },
    sourceOrder: ['canonical', 'chineseTranslation'],
    publications: {
      en: publication('en', 'canonical', 'reference/cli/cli', 'reference', 'cli', 'zilliz', ['reference/cli/v0.1', 'reference/cli/v1.3'], ['Overview.md']),
      'zh-CN': publication('zh-CN', 'chineseTranslation', 'reference/cli/cli', 'reference', 'cli', 'zilliz', ['reference/cli/v0.1', 'reference/cli/v1.3'], ['Overview.md']),
    },
    presentation: {
      referenceKind: 'cli',
      sidebar: 'cli',
      sidebarKey: 'cliSidebar',
      label: {en: 'CLI', 'zh-CN': 'Zilliz CLI'},
      icon: 'terminal',
      href: '/reference/cli',
      prefix: '/reference/cli',
      navHref: '/reference/cli/cli/overview',
      groupOrder: 5,
      navOrder: {en: 6, 'zh-CN': 6},
      navGroup: 'ops',
      documentIdPrefix: 'cli/cli',
      landingPage: 'cli/cli/Overview.md',
      minimumProseCharacters: 400,
      minimumHeadingCount: 3,
      requireSourceDifference: true,
      specGenerated: true,
    },
  },
  {
    id: 'cloud-sdk',
    kind: 'reference',
    // Greenfield generated reference for the zilliz-sdk Python package
    // (design 13 §5 + design 15), pinned to release tags `zilliz-sdk-v*`
    // (CD1). English-only at P0: `localizedSites: []` keeps the lane out of
    // translation units until the P3 zh flip. ja-JP stays deferred (D8).
    sources: {
      canonical: cloudSdk('packages/docs-tooling/src/reference/cloud-sdk/meta'),
    },
    sourceOrder: ['canonical'],
    publications: {
      en: publication('en', 'canonical', 'reference/cloud-sdk', 'reference', 'cloud-sdk', 'zilliz'),
    },
    presentation: {
      referenceKind: 'cloud-sdk',
      sidebar: 'cloud-sdk',
      sidebarKey: 'cloudSdkSidebar',
      label: {en: 'Zilliz SDK (Python)', 'zh-CN': 'Zilliz SDK (Python)'},
      icon: 'code',
      href: '/reference/cloud-sdk',
      prefix: '/reference/cloud-sdk',
      groupOrder: 10,
      navOrder: {en: 1, 'zh-CN': 1},
      documentIdPrefix: 'cloud-sdk',
      landingPage: 'cloud-sdk/index.md',
      minimumProseCharacters: 200,
      minimumHeadingCount: 3,
      requireSourceDifference: false,
      specGenerated: true,
      localizedSites: [],
    },
  },
  {
    id: 'cpp',
    kind: 'reference',
    // Migrated from the Lark Drive v2.6/v3.0 manuals to a whole-manual shared-docs
    // group (W0 gate G1, 2026-12-07): the English producer is the Git-pinned
    // shared-docs/cpp projection, publishing the rust-precedent 166-page set.
    sources: {
      cpp: shared('shared-docs/cpp'),
      chineseTranslation: local('content/zh-CN/reference/api/cpp/cpp'),
    },
    sourceOrder: ['cpp', 'chineseTranslation'],
    publications: {
      en: publication('en', 'cpp', 'reference/api/cpp/cpp', 'reference', 'cpp', 'zilliz', undefined, ['cpp.md']),
      'zh-CN': publication('zh-CN', 'chineseTranslation', 'reference/api/cpp/cpp', 'reference', 'cpp'),
    },
    presentation: {
      referenceKind: 'cpp',
      sidebar: 'cpp',
      sidebarKey: 'cppSidebar',
      label: {en: 'C++ SDK', 'zh-CN': 'C++ SDK'},
      icon: 'cpp',
      href: '/reference/cpp',
      prefix: '/reference/cpp',
      groupOrder: 6,
      navOrder: {en: 6, 'zh-CN': 6},
      documentIdPrefix: 'api/cpp/cpp',
      landingPage: 'api/cpp/cpp/cpp.md',
      minimumProseCharacters: 300,
      minimumHeadingCount: 2,
      requireSourceDifference: true,
    },
  },

  {
    id: 'go',
    kind: 'reference',
    // Migrated from the Lark Drive v2.6/v3.0 manuals to a whole-manual shared-docs
    // group (W0, 2026-12-10): the English producer is the Git-pinned shared-docs/go
    // projection, publishing the rust-precedent 182-page set. The old v2 output
    // directory sits inside the new outputDir, so the publication's normal
    // deletion pass retires it; no retiredPaths entry is needed.
    sources: {
      go: shared('shared-docs/go'),
      chineseTranslation: local('content/zh-CN/reference/api/go/go'),
    },
    sourceOrder: ['go', 'chineseTranslation'],
    publications: {
      en: publication('en', 'go', 'reference/api/go/go', 'reference', 'go', 'zilliz', undefined, ['go.md']),
      'zh-CN': publication('zh-CN', 'chineseTranslation', 'reference/api/go/go', 'reference', 'go', 'zilliz'),
    },
    presentation: {
      referenceKind: 'go',
      sidebar: 'go',
      sidebarKey: 'goSidebar',
      label: {en: 'Go SDK', 'zh-CN': 'Go SDK'},
      icon: 'go',
      href: '/reference/go',
      prefix: '/reference/go',
      groupOrder: 4,
      navOrder: {en: 5, 'zh-CN': 5},
      documentIdPrefix: 'api/go/go',
      landingPage: 'api/go/go/go.md',
      minimumProseCharacters: 250,
      minimumHeadingCount: 2,
      requireSourceDifference: true,
    },
  },
  {
    id: 'guides',
    kind: 'guides',
    sources: {
      english: remote('wiki', 'Tg6mwbRGDitPQ3kLUQzc44I7nth', 'Ac7xbs2k1ad7bjsCXr0ccHe9nMh:*', 'guides', 'guides'),
      chinese: remote('wiki', 'XyeFwdx6kiK9A6kq3yIcLNdEnDd', 'I6YUb1M0JajHrqsJGcLcZNh7neP:*', 'guides-zh-CN', 'guides', undefined, 'active', undefined, 'guides-zh-CN'),
    },
    sourceOrder: ['english', 'chinese'],
    publications: {
      en: publication('en', 'english', 'guides/tutorials', 'guides', 'guides', 'zilliz.saas', undefined, ['home.md']),
      'zh-CN': publication('zh-CN', 'chinese', 'guides/tutorials', 'guides', 'guides', 'zilliz.saas', undefined, undefined, undefined, ['home.md']),
    },
  },
  {
    id: 'guides-byoc',
    kind: 'guides',
    sources: {
      english: remote('wiki', 'Tg6mwbRGDitPQ3kLUQzc44I7nth', 'Ac7xbs2k1ad7bjsCXr0ccHe9nMh:*', 'guides', 'guides'),
      chinese: remote('wiki', 'XyeFwdx6kiK9A6kq3yIcLNdEnDd', 'I6YUb1M0JajHrqsJGcLcZNh7neP:*', 'guides-zh-CN', 'guides', undefined, 'active', undefined, 'guides-zh-CN'),
    },
    sourceOrder: ['english', 'chinese'],
    publications: {
      en: publication('en', 'english', 'byoc/tutorials', 'byoc', 'guides-byoc', 'zilliz.paas'),
      'zh-CN': publication('zh-CN', 'chinese', 'byoc/tutorials', 'byoc', 'guides-byoc', 'zilliz.paas'),
    },
  },
  {
    id: 'java',
    kind: 'reference',
    sources: {
      'english-v1-2.4': remote('onePager', 'D0cfwvTqMiyhSrkCUv4c1a2Fnjd', 'A4ivb7y2XaIND9s93QZcvwykn0d', 'java/v2.4.x/v1', undefined, 'v2.4.x', 'retired'),
      'english-v2-2.4': remote('drive', 'Sg3EfIgVtlTkeBdtguJchE9ynne', 'WqHJb3zimaxXjssk4Kic4GEDnte', 'java/v2.4.x/v2', 'javaV2', 'v2.4.x', 'fallback'),
      'english-v2.5': remote('drive', 'LJ6MfN5wzlHjz8dB642cjUh8nqq', 'Hsq1bRcqraeQW0sGFJbcI3YIn3d', 'java/v2.5.x/v2', 'javaV225', 'v2.5.x', 'fallback', 'english-v2-2.4'),
      'english-v2.6': remote('drive', 'B1agfRbPglv4tpdTkjlcUMgVnRV', 'Sbtcbm660abngWsXryKct5nOn2e', 'java/v2.6.x/v2', 'javaV226', 'v2.6.x', 'fallback', 'english-v2.5'),
      'english-v3.0': remote('drive', 'C4Ckfsx5qlKHbnd5PVrcpxvTn2d', 'AOFDbSmwma9XrNsLa8KcQgt9ngc', 'java/v3.0.x/v2', 'javaV230', 'v3.0.x', 'active', 'english-v2.6'),
      chineseTranslation: local('content/zh-CN/reference/api/java/java/v2'),
    },
    sourceOrder: ['english-v1-2.4', 'english-v2-2.4', 'english-v2.5', 'english-v2.6', 'english-v3.0', 'chineseTranslation'],
    publications: {
      en: publication('en', 'english-v3.0', 'reference/api/java/java/v2', 'reference', 'java', 'zilliz', ['reference/api/java/java/v1'], undefined, ['content/en/reference/api/java/java/java.md']),
      'zh-CN': publication('zh-CN', 'chineseTranslation', 'reference/api/java/java/v2', 'reference', 'java', 'zilliz', ['reference/api/java/java/v1']),
    },
    presentation: {
      referenceKind: 'java',
      sidebar: 'java',
      sidebarKey: 'javaSidebar',
      label: {en: 'Java SDK', 'zh-CN': 'Java SDK'},
      icon: 'java',
      href: '/reference/java',
      prefix: '/reference/java',
      groupOrder: 2,
      navOrder: {en: 3, 'zh-CN': 3},
      documentIdPrefix: 'api/java/java',
      landingPage: 'api/java/java/java.md',
      minimumProseCharacters: 300,
      minimumHeadingCount: 2,
      requireSourceDifference: true,
    },
  },
  {
    id: 'node',
    kind: 'reference',
    // Design 10 R2-b: the English producer is the whole-manual shared-docs pipeline
    // (shared-docs/node, Git-pinned through its lock.yaml). The retired Lark drive
    // chain (english-v2.4 → v2.5 → v2.6 → v3.0) is dropped outright: the dev
    // publication audit showed the fallbacks never contributed a page, and the
    // group's upstream identity now lives in the group's source.yaml/lock.yaml.
    sources: {
      node: shared('shared-docs/node'),
      chineseTranslation: local('content/zh-CN/reference/api/nodejs/nodejs'),
    },
    sourceOrder: ['node', 'chineseTranslation'],
    publications: {
      en: publication('en', 'node', 'reference/api/nodejs/nodejs', 'reference', 'node', 'zilliz', undefined, ['nodejs.md']),
      'zh-CN': publication('zh-CN', 'chineseTranslation', 'reference/api/nodejs/nodejs', 'reference', 'node'),
    },
    presentation: {
      referenceKind: 'nodejs',
      sidebar: 'node',
      sidebarKey: 'nodeSidebar',
      label: {en: 'Node.js SDK', 'zh-CN': 'Node.js SDK'},
      icon: 'nodejs',
      href: '/reference/nodejs',
      prefix: '/reference/nodejs',
      groupOrder: 3,
      navOrder: {en: 4, 'zh-CN': 4},
      documentIdPrefix: 'api/nodejs/nodejs',
      landingPage: 'api/nodejs/nodejs/nodejs.md',
      minimumProseCharacters: 300,
      minimumHeadingCount: 2,
      requireSourceDifference: true,
    },
  },
  {
    id: 'onpremise',
    kind: 'onpremise',
    sources: {
      chinese: remote('wiki', 'PXwawNqh0i40H4krMYlc6qgZnKe', 'V7t6bcQWiaDL99sgUkwcEIJ0nUb', 'onpremise', 'onpremise'),
    },
    sourceOrder: ['chinese'],
    publications: {
      'zh-CN': publication('zh-CN', 'chinese', 'onpremise', 'onpremise', 'onpremise'),
    },
  },
  {
    id: 'python',
    kind: 'reference',
    sources: {
      'english-v2.4': remote('drive', 'PTJzfzI0ulKGjwdUsxQcFxfJn6b', 'D1VabelmAansLwsNTvLc2Wxxn1g', 'python/v2.4.x', 'python', 'v2.4.x', 'fallback'),
      'english-v2.5': remote('drive', 'Z1SFf89zYlGHXvdo6dxcR6gXntc', 'B8X9bJjJta2q4NskclYcxT7lngG', 'python/v2.5.x', 'pymilvus25', 'v2.5.x', 'fallback', 'english-v2.4'),
      'english-v2.6': remote('drive', 'IaWgf4osAlpdwqdVIclct97wnCg', 'J3Qzbv7AWazzivsv7vqcqlGCnFc', 'python/v2.6.x', 'pymilvus26', 'v2.6.x', 'fallback', 'english-v2.5'),
      'english-v3.0': remote('drive', 'UxyTfjS3wl0TF8dn9tZcRT39nUe', 'Hk05b5eI6aXXSSsd6j9cqwwMn5a', 'python/v3.0.x', 'pymilvus30', 'v3.0.x', 'active', 'english-v2.6'),
      chineseTranslation: local('content/zh-CN/reference/api/python/python'),
    },
    sourceOrder: ['english-v2.4', 'english-v2.5', 'english-v2.6', 'english-v3.0', 'chineseTranslation'],
    publications: {
      en: publication('en', 'english-v3.0', 'reference/api/python/python', 'reference', 'python', 'zilliz', undefined, ['python.md']),
      'zh-CN': publication('zh-CN', 'chineseTranslation', 'reference/api/python/python', 'reference', 'python'),
    },
    presentation: {
      referenceKind: 'python',
      sidebar: 'python',
      sidebarKey: 'pythonSidebar',
      label: {en: 'Python SDK', 'zh-CN': 'Python SDK'},
      icon: 'python',
      href: '/reference/python',
      prefix: '/reference/python',
      groupOrder: 1,
      navOrder: {en: 2, 'zh-CN': 2},
      documentIdPrefix: 'api/python/python',
      landingPage: 'api/python/python/python.md',
      minimumProseCharacters: 300,
      minimumHeadingCount: 2,
      requireSourceDifference: true,
    },
  },
  {
    id: 'rest',
    kind: 'reference',
    sources: {
      canonical: rest('packages/docs-tooling/src/reference/rest/meta/openapi'),
      chineseTranslation: rest('packages/docs-tooling/src/reference/rest/meta/openapi'),
    },
    sourceOrder: ['canonical', 'chineseTranslation'],
    publications: {
      en: publication('en', 'canonical', 'reference/api/restful/restful', 'reference', 'restful', 'zilliz', undefined, [
        'restful.md',
        'versioning.md',
        'v1/error-codes.md',
        'v2/error-codes-v2.md',
      ]),
      'zh-CN': publication('zh-CN', 'chineseTranslation', 'reference/api/restful/restful', 'reference', 'restful', 'zilliz', undefined, ['restful.md']),
    },
    presentation: {
      referenceKind: 'restful',
      sidebar: 'restful',
      sidebarKey: 'restfulSidebar',
      label: {en: 'REST API', 'zh-CN': 'RESTful API'},
      icon: 'rest',
      href: '/reference/restful',
      prefix: '/reference/restful',
      groupOrder: 8,
      navOrder: {en: 8, 'zh-CN': 8},
      documentIdPrefix: 'api/restful/restful',
      landingPage: 'api/restful/restful/restful.md',
      minimumProseCharacters: 500,
      minimumHeadingCount: 3,
      requireSourceDifference: true,
      specGenerated: true,
    },
  },
  {
    id: 'rust',
    kind: 'reference',
    // Greenfield whole-manual group (design 10, playbook B): the English producer
    // is the shared-docs manual pipeline (shared-docs/rust, Git-pinned through its
    // lock.yaml). There is no Lark history to migrate; the hand-written landing
    // page below content/ is the master-reserved go.md-mode file, and zh-CN is
    // machine-translated from the publication like every other SDK.
    sources: {
      rust: shared('shared-docs/rust'),
      chineseTranslation: local('content/zh-CN/reference/api/rust/rust'),
    },
    sourceOrder: ['rust', 'chineseTranslation'],
    publications: {
      en: publication('en', 'rust', 'reference/api/rust/rust', 'reference', 'rust', 'zilliz', undefined, ['rust.md']),
      'zh-CN': publication('zh-CN', 'chineseTranslation', 'reference/api/rust/rust', 'reference', 'rust'),
    },
    presentation: {
      referenceKind: 'rust',
      sidebar: 'rust',
      sidebarKey: 'rustSidebar',
      label: {en: 'Rust SDK', 'zh-CN': 'Rust SDK'},
      icon: 'rust',
      href: '/reference/rust',
      prefix: '/reference/rust',
      groupOrder: 7,
      navOrder: {en: 7, 'zh-CN': 7},
      documentIdPrefix: 'api/rust/rust',
      landingPage: 'api/rust/rust/rust.md',
      minimumProseCharacters: 300,
      minimumHeadingCount: 2,
      requireSourceDifference: true,
    },
  },
  {
    id: 'terraform',
    kind: 'reference',
    // Greenfield generated reference (design 13 §4), pinned to the provider's
    // latest stable release. Both locales are generated from the same
    // fragment set; zh-CN rides the `meta/i18n/zh-CN.json` overlay (P3,
    // 2026-12-14). ja-JP stays deferred (D8).
    sources: {
      canonical: terraform('packages/docs-tooling/src/reference/terraform/meta'),
      chineseTranslation: terraform('packages/docs-tooling/src/reference/terraform/meta'),
    },
    sourceOrder: ['canonical', 'chineseTranslation'],
    publications: {
      en: publication('en', 'canonical', 'reference/terraform', 'reference', 'terraform', 'zilliz'),
      'zh-CN': publication('zh-CN', 'chineseTranslation', 'reference/terraform', 'reference', 'terraform', 'zilliz'),
    },
    presentation: {
      referenceKind: 'terraform',
      sidebar: 'terraform',
      sidebarKey: 'terraformSidebar',
      label: {en: 'Terraform Provider', 'zh-CN': 'Terraform Provider'},
      icon: 'code',
      href: '/reference/terraform',
      prefix: '/reference/terraform',
      groupOrder: 9,
      navOrder: {en: 8, 'zh-CN': 8},
      navGroup: 'ops',
      documentIdPrefix: 'terraform',
      landingPage: 'terraform/index.md',
      minimumProseCharacters: 200,
      minimumHeadingCount: 3,
      requireSourceDifference: false,
      specGenerated: true,
      localizedSites: ['zh-CN'],
    },
  },
] as const satisfies readonly DeepReadonly<ManualDefinition>[];

export type RegisteredManualId = (typeof definitions)[number]['id'];

export const manualRegistry = deepFreeze(validateManualRegistry(definitions));

/** Localized sites a registered manual publishes beyond English. Unknown ids and
 * manuals that predate the field keep the legacy both-locales default.
 *
 * The default is deliberate, not an oversight: a newly registered manual joins the
 * Chinese and Japanese translation lanes automatically, and opting out is an
 * explicit declaration (`localizedSites: []` for an English-only lane such as
 * cloud-sdk P0, `['zh-CN']` for terraform). Inverting it would make every future
 * manual silently English-only until someone remembered to opt in, which is the
 * failure mode this default avoids. */
export function manualLocalizedSites(manualId: string): readonly ('zh-CN' | 'ja-JP')[] {
  const manual = manualRegistry.find(candidate => candidate.id === manualId);
  return manual?.presentation?.localizedSites ?? ['zh-CN', 'ja-JP'];
}

export function manualHasLocalizedSite(manualId: string, site: 'zh-CN' | 'ja-JP'): boolean {
  return manualLocalizedSites(manualId).includes(site);
}

export function resolveManualPublication(manualId: string, site: SiteId): {
  manual: DeepReadonly<ManualDefinition>;
  source: DeepReadonly<ManualSource>;
  sourceChain: readonly SourceEntry[];
  publication: DeepReadonly<ManualPublication>;
} {
  const manual = manualRegistry.find(candidate => candidate.id === manualId);
  if (!manual) throw new Error(`Unknown manual: ${manualId}`);
  const publication = manual.publications[site];
  if (!publication) throw new Error(`Manual ${manualId} is not published for site ${site}`);
  if (!publication.enabled) throw new Error(`Manual ${manualId} is explicitly disabled for site ${site}`);
  return {manual, source: manual.sources[publication.source], sourceChain: sourceChainFor(manual, publication.source), publication};
}

export type GuidesSourceConfig = Readonly<{
  site: SiteId;
  rootToken: string;
  sourceDir: string;
  snapshotPath: string;
  sourceManifestPath: string;
  mediaManifestPath: string;
  assemblyDescriptorPath: string;
}>;

export function resolveGuidesSourceConfig(site: SiteId): GuidesSourceConfig {
  const {source} = resolveManualPublication('guides', site);
  if (!source.root || !source.snapshotPath) throw new Error(`Guides source identity is incomplete for ${site}`);
  const identity = site === 'en' ? 'guides' : 'guides-zh-CN';
  return deepFreeze({
    site,
    rootToken: source.root,
    sourceDir: source.sourceDir,
    snapshotPath: source.snapshotPath,
    sourceManifestPath: `packages/docs-tooling/src/lark/meta/source-cache/${identity}-manifest.json`,
    mediaManifestPath: `packages/docs-tooling/src/lark/meta/media-cache/${identity}.json`,
    assemblyDescriptorPath: `packages/docs-tooling/src/lark/meta/assembly/${identity}.json`,
  });
}
