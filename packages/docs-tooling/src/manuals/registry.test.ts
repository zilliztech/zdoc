import {describe, expect, it} from 'vitest';

import {
  manualRegistry,
  publicationEntries,
  resolveGuidesSourceConfig,
  resolveManualPublication,
  validateManualRegistry,
} from './registry';
import {ManualSourceSchema} from './schema';
import type {ManualDefinition} from './schema';
import {sdkSnapshotGroupIds} from './derive/workflowUnits';

function manual(overrides: Partial<ManualDefinition> = {}): ManualDefinition {
  return {
    id: 'fixture',
    kind: 'reference',
    sources: {
      canonical: {
        sourceType: 'drive',
        lifecycle: 'active',
        root: 'root-token',
        base: 'base-token',
        version: 'v1',
        generatorManual: 'fixture',
        snapshotPath: 'packages/docs-tooling/src/lark/meta/snapshots/fixture-uat-last-success.json',
        sourceDir: 'packages/docs-tooling/src/lark/meta/sources/fixture/v1',
      },
    },
    publications: {
      en: {
        enabled: true,
        source: 'canonical',
        generatorTarget: 'zilliz',
        outputDir: 'content/en/reference/fixture',
        contentRoot: 'content/en/reference',
        sidebarPath: 'generated/en/sidebars/fixture.sidebar.js',
        missingContent: 'error',
      },
    },
    presentation: {
      referenceKind: 'fixture',
      sidebar: 'fixture',
      sidebarKey: 'fixtureSidebar',
      label: {en: 'Fixture', 'zh-CN': 'Fixture'},
      icon: 'fixture',
      href: '/reference/fixture',
      prefix: '/reference/fixture',
      groupOrder: 99,
      navOrder: {en: 99, 'zh-CN': 99},
      documentIdPrefix: 'fixture',
      landingPage: 'fixture/fixture.md',
      minimumProseCharacters: 300,
      minimumHeadingCount: 2,
      requireSourceDifference: true,
    },
    ...overrides,
  };
}

describe('manual registry contract', () => {
  it('publishes translated Tools through Guides instead of a standalone Agents manual', () => {
    expect(manualRegistry.some(candidate => candidate.id === 'agents')).toBe(false);

    const guides = resolveManualPublication('guides', 'zh-CN');
    expect(guides.source).toMatchObject({
      sourceType: 'wiki',
      root: 'XyeFwdx6kiK9A6kq3yIcLNdEnDd',
      base: 'I6YUb1M0JajHrqsJGcLcZNh7neP:*',
      generatorManual: 'guides',
      snapshotPath: 'packages/docs-tooling/src/lark/meta/snapshots/guides-zh-CN-uat-last-success.json',
    });
    expect(guides.publication.outputDir).toBe('content/zh-CN/guides/tutorials');
  });

  it('resolves site-qualified Guides cache identities', () => {
    expect(resolveGuidesSourceConfig('en')).toEqual({
      site: 'en',
      rootToken: 'Tg6mwbRGDitPQ3kLUQzc44I7nth',
      sourceDir: 'packages/docs-tooling/src/lark/meta/sources/guides',
      snapshotPath: 'packages/docs-tooling/src/lark/meta/snapshots/guides-uat-last-success.json',
      sourceManifestPath: 'packages/docs-tooling/src/lark/meta/source-cache/guides-manifest.json',
      mediaManifestPath: 'packages/docs-tooling/src/lark/meta/media-cache/guides.json',
      assemblyDescriptorPath: 'packages/docs-tooling/src/lark/meta/assembly/guides.json',
    });
    expect(resolveGuidesSourceConfig('zh-CN')).toEqual({
      site: 'zh-CN',
      rootToken: 'XyeFwdx6kiK9A6kq3yIcLNdEnDd',
      sourceDir: 'packages/docs-tooling/src/lark/meta/sources/guides-zh-CN',
      snapshotPath: 'packages/docs-tooling/src/lark/meta/snapshots/guides-zh-CN-uat-last-success.json',
      sourceManifestPath: 'packages/docs-tooling/src/lark/meta/source-cache/guides-zh-CN-manifest.json',
      mediaManifestPath: 'packages/docs-tooling/src/lark/meta/media-cache/guides-zh-CN.json',
      assemblyDescriptorPath: 'packages/docs-tooling/src/lark/meta/assembly/guides-zh-CN.json',
    });
  });

  it('resolves active publication fallback chains in deterministic earliest-to-active order', () => {
    const expectations = {
      python: ['english-v2.4', 'english-v2.5', 'english-v2.6', 'english-v3.0'],
      java: ['english-v2-2.4', 'english-v2.5', 'english-v2.6', 'english-v3.0'],
      cli: ['canonical'],
    } as const;

    for (const [manualId, expected] of Object.entries(expectations)) {
      const resolved = resolveManualPublication(manualId, 'en');
      expect(resolved.sourceChain.map(entry => entry.key)).toEqual(expected);
      expect(resolved.manual.sourceOrder.filter(key => expected.includes(key as never))).toEqual(expected);
    }
  });

  it('fetches the Node.js English publication from the shared-docs whole-manual producer', () => {
    const resolved = resolveManualPublication('node', 'en');
    expect(resolved.sourceChain.map(entry => entry.key)).toEqual(['node']);
    expect(resolved.source).toEqual({sourceType: 'shared', lifecycle: 'active', sourceDir: 'shared-docs/node'});
    expect(resolved.publication.outputDir).toBe('content/en/reference/api/nodejs/nodejs');
    expect(resolved.publication.preservedFiles).toEqual(['nodejs.md']);
  });

  it('retains legacy generator and snapshot identities for every active SDK and CLI source', () => {
    const expected = {
      python: ['pymilvus30', 'packages/docs-tooling/src/lark/meta/snapshots/pymilvus30-uat-last-success.json'],
      java: ['javaV230', 'packages/docs-tooling/src/lark/meta/snapshots/javaV230-uat-last-success.json'],
    } as const;

    for (const [manualId, [generatorManual, snapshotPath]] of Object.entries(expected)) {
      const {source} = resolveManualPublication(manualId, 'en');
      expect(source.generatorManual).toBe(generatorManual);
      expect(source.snapshotPath).toBe(snapshotPath);
    }
    // Node left the Lark snapshot family with its shared-docs cutover and CLI
    // left it with the fragment cutover; cpp and go left it with the shared-docs
    // migration: the SDK snapshot updater derives its groups from this same
    // registry, so none of them keeps a Lark snapshot identity.
    const snapshotManuals = sdkSnapshotGroupIds();
    expect(snapshotManuals).not.toContain('node');
    expect(snapshotManuals).not.toContain('cli');
    expect(snapshotManuals).not.toContain('cpp');
    expect(snapshotManuals).not.toContain('go');
    expect(snapshotManuals).toEqual(['python', 'java']);
  });

  it('keeps filesystem destinations separate from generator publication targets', () => {
    expect(resolveManualPublication('python', 'en').publication.generatorTarget).toBe('zilliz');
    expect(resolveManualPublication('guides', 'en').publication.generatorTarget).toBe('zilliz.saas');
    expect(resolveManualPublication('guides-byoc', 'en').publication.generatorTarget).toBe('zilliz.paas');
    expect(resolveManualPublication('guides', 'en').publication.preservedFiles).toEqual(['home.md']);
    expect(resolveManualPublication('guides', 'zh-CN').publication.preservedFiles).toBeUndefined();
    expect(resolveManualPublication('guides', 'zh-CN').publication.externallyOwnedFiles).toEqual(['home.md']);
  });

  it('retains verified archival source identities without making them implicit fallbacks', () => {
    const java = manualRegistry.find(candidate => candidate.id === 'java');
    expect(java?.sources['english-v1-2.4'].lifecycle).toBe('retired');
    expect(resolveManualPublication('java', 'en').sourceChain.map(entry => entry.key)).not.toContain('english-v1-2.4');
  });

  it('publishes the CLI from the in-repo fragments and drops the retired Lark identities', () => {
    const cli = manualRegistry.find(candidate => candidate.id === 'cli');
    expect(cli?.sourceOrder).toEqual(['canonical', 'chineseTranslation']);
    for (const key of ['canonical', 'chineseTranslation']) {
      expect(cli?.sources[key]).toMatchObject({
        sourceType: 'cli',
        lifecycle: 'active',
        sourceDir: 'packages/docs-tooling/src/reference/cli/meta/commands',
      });
    }
    for (const retired of ['chinese-v0.1', 'english-v1.3', 'chinese-v1.3', 'english-v1.4']) {
      expect(cli?.sources[retired]).toBeUndefined();
    }
    expect(resolveManualPublication('cli', 'en').sourceChain.map(entry => entry.key)).toEqual(['canonical']);
    expect(resolveManualPublication('cli', 'zh-CN').sourceChain.map(entry => entry.key)).toEqual(['chineseTranslation']);
  });

  it('rejects unclassified dead sources while allowing explicitly retired identities', () => {
    expect(() => validateManualRegistry([
      {
        ...manual(),
        sources: {
          canonical: manual().sources.canonical,
          orphan: {...manual().sources.canonical, sourceDir: 'packages/docs-tooling/src/lark/meta/sources/orphan'},
        },
      },
    ])).toThrow(/dead|unreachable|lifecycle/i);
  });

  it('contains only publications whose source keys exist', () => {
    for (const {manual: definition, publication} of publicationEntries(manualRegistry)) {
      expect(definition.sources).toHaveProperty(publication.source);
    }

    expect(() => validateManualRegistry([
      manual({
        publications: {
          en: {
            enabled: true,
            source: 'missing',
            generatorTarget: 'zilliz',
            outputDir: 'content/en/reference/fixture',
            contentRoot: 'content/en/reference',
            sidebarPath: 'generated/en/sidebars/fixture.sidebar.js',
            missingContent: 'error',
          },
        },
      }),
    ])).toThrow(/unknown source key/i);
  });

  it('confines publication output, content, sidebar, and override paths to their site', () => {
    for (const {site, publication} of publicationEntries(manualRegistry)) {
      expect(publication.outputDir).toMatch(new RegExp(`^content/${site}(?:/|$)`));
      expect(publication.contentRoot).toMatch(new RegExp(`^content/${site}(?:/|$)`));
      expect(publication.sidebarPath).toMatch(new RegExp(`^generated/${site}(?:/|$)`));
      if (publication.overridePath) {
        expect(publication.overridePath).toMatch(new RegExp(`^sidebar-overrides/${site}(?:/|$)`));
      }
    }

    expect(() => validateManualRegistry([
      manual({
        publications: {
          en: {
            enabled: true,
            source: 'canonical',
            generatorTarget: 'zilliz',
            outputDir: 'content/zh-CN/reference/fixture',
            contentRoot: 'content/en/reference',
            sidebarPath: 'generated/en/sidebars/fixture.sidebar.js',
            missingContent: 'error',
          },
        },
      }),
    ])).toThrow(/site-owned/i);
  });

  it('requires every active publication to fail on missing content', () => {
    for (const {publication} of publicationEntries(manualRegistry)) {
      if (publication.enabled) expect(publication.missingContent).toBe('error');
    }

    expect(() => validateManualRegistry([
      manual({
        publications: {
          en: {
            enabled: true,
            source: 'canonical',
            generatorTarget: 'zilliz',
            outputDir: 'content/en/reference/fixture',
            contentRoot: 'content/en/reference',
            sidebarPath: 'generated/en/sidebars/fixture.sidebar.js',
            missingContent: 'explicitly-disabled',
          },
        },
      }),
    ])).toThrow(/active publication.*missingContent.*error/i);
  });

  it('uses only committed local content for Chinese Reference publications', () => {
    for (const {manual: definition, site, publication} of publicationEntries(manualRegistry)) {
      if (definition.kind !== 'reference' || site !== 'zh-CN' || !publication.enabled) continue;
      const source = definition.sources[publication.source];
      if (definition.presentation?.specGenerated === true) {
        // REST, CLI, and Terraform are spec-generated rather than translated:
        // their zh-CN source comes from the in-repo fragments (OpenAPI x-i18n
        // / command fragments / Terraform fragments + the i18n overlay), not
        // committed local content.
        expect(['rest', 'cli', 'terraform']).toContain(source.sourceType);
        expect(source.sourceDir).toMatch(/^packages\/docs-tooling\/src\/reference\/(?:rest\/meta\/openapi|cli\/meta\/commands|terraform\/meta)$/u);
      } else {
        expect(source.sourceType).toBe('local');
        expect(source.sourceDir).toMatch(/^content\/zh-CN\/reference(?:\/|$)/);
      }
      expect(source.fallbackSource).toBeUndefined();
    }
  });

  it('does not give disabled manuals an implicit fallback', () => {
    const disabled = manual({
      sources: {
        canonical: {
          sourceType: 'drive',
          lifecycle: 'active',
          root: 'root-token',
          base: 'base-token',
          generatorManual: 'fixture',
          snapshotPath: 'packages/docs-tooling/src/lark/meta/snapshots/fixture-uat-last-success.json',
          sourceDir: 'packages/docs-tooling/src/lark/meta/sources/fixture/v1',
          fallbackSource: 'older',
        },
        older: {
          sourceType: 'drive',
          lifecycle: 'active',
          root: 'older-root',
          base: 'older-base',
          generatorManual: 'fixture-old',
          snapshotPath: 'packages/docs-tooling/src/lark/meta/snapshots/fixture-old-uat-last-success.json',
          sourceDir: 'packages/docs-tooling/src/lark/meta/sources/fixture/v0',
        },
      },
      sourceOrder: ['older', 'canonical'],
      publications: {
        en: {
          enabled: false,
          source: 'canonical',
          generatorTarget: 'zilliz',
          outputDir: 'content/en/reference/fixture',
          contentRoot: 'content/en/reference',
          sidebarPath: 'generated/en/sidebars/fixture.sidebar.js',
          missingContent: 'explicitly-disabled',
        },
      },
    });

    expect(() => validateManualRegistry([disabled])).toThrow(/disabled publication.*fallback/i);
    for (const {manual: definition, publication} of publicationEntries(manualRegistry)) {
      if (publication.enabled) continue;
      expect(definition.sources[publication.source].fallbackSource).toBeUndefined();
      expect(publication.missingContent).toBe('explicitly-disabled');
    }
  });

  it('keeps publication output roots disjoint', () => {
    const outputs = publicationEntries(manualRegistry).map(({publication}) => publication.outputDir);
    expect(new Set(outputs)).toHaveLength(outputs.length);

    expect(() => validateManualRegistry([
      manual({id: 'first'}),
      manual({id: 'second'}),
    ])).toThrow(/publication output.*overlap/i);
  });

  it('publishes unique navOrder inside each navigation group', () => {
    // The shipped registry is valid, so the negative cases below are what prove the
    // guard. Assert the real registry first: a collision there would fail the module
    // import itself, so this only documents the intent.
    expect(manualRegistry.length).toBeGreaterThan(0);

    const navEntry = (id: string, order: number, navGroup?: 'ops') => manual({
      id,
      publications: {
        en: {
          ...manual().publications.en!,
          outputDir: `content/en/reference/${id}`,
          sidebarPath: `generated/en/sidebars/${id}.sidebar.js`,
        },
      },
      presentation: {
        ...manual().presentation!,
        referenceKind: id,
        sidebar: id,
        sidebarKey: `${id}Sidebar`,
        href: `/reference/${id}`,
        prefix: `/reference/${id}`,
        documentIdPrefix: id,
        landingPage: `${id}/${id}.md`,
        navOrder: {en: order, 'zh-CN': order},
        ...(navGroup ? {navGroup} : {}),
      },
    });

    // Two manuals sharing a number inside one dropdown is the regression this guards:
    // orderedBy() sorts by that number alone, so the tie would silently fall back to
    // the order of `definitions` in registry.ts.
    expect(() => validateManualRegistry([navEntry('alpha', 5), navEntry('beta', 5)]))
      .toThrow(/share navOrder 5 in the api-sdk navigation group/i);
    expect(() => validateManualRegistry([navEntry('alpha', 5, 'ops'), navEntry('beta', 5, 'ops')]))
      .toThrow(/share navOrder 5 in the ops navigation group/i);

    // Across groups the same number is harmless: the dropdowns are built from
    // separate filters, and the flat projections that sort them together never
    // render. The shipped registry relies on this (cli/ops 6 with cpp/api-sdk 6,
    // terraform/ops 8 with rest/api-sdk 8).
    expect(() => validateManualRegistry([navEntry('alpha', 5), navEntry('beta', 5, 'ops')])).not.toThrow();
    expect(() => validateManualRegistry([navEntry('alpha', 5), navEntry('beta', 6)])).not.toThrow();
  });

  it('publishes REST documents at the generator document-id root', () => {
    const english = resolveManualPublication('rest', 'en');
    const chinese = resolveManualPublication('rest', 'zh-CN');

    expect(english.publication.outputDir).toBe('content/en/reference/api/restful/restful');
    expect(english.publication.preservedFiles).toEqual([
      'restful.md',
      'versioning.md',
      'v1/error-codes.md',
      'v2/error-codes-v2.md',
    ]);
    expect(chinese.source.sourceType).toBe('rest');
    expect(chinese.source.sourceDir).toBe('packages/docs-tooling/src/reference/rest/meta/openapi');
    expect(chinese.publication.outputDir).toBe('content/zh-CN/reference/api/restful/restful');
    expect(chinese.publication.preservedFiles).toEqual(['restful.md']);
  });

  it('declares reference landing pages with the right preservation shape', () => {
    expect(resolveManualPublication('java', 'en').publication.preservedPaths).toEqual([
      'content/en/reference/api/java/java/java.md',
    ]);
    // Go moved to the manual layout, so its landing now sits at the outputDir root
    // and is preserved by name instead of by an outside path.
    expect(resolveManualPublication('go', 'en').publication.preservedFiles).toEqual(['go.md']);
    expect(resolveManualPublication('go', 'en').publication.preservedPaths).toBeUndefined();
  });

  it('rejects retired paths that overlap any active publication target', () => {
    const retiring = manual({
      id: 'retiring',
      publications: {
        en: {
          enabled: true,
          source: 'canonical',
          generatorTarget: 'zilliz',
          outputDir: 'content/en/reference/retiring',
          contentRoot: 'content/en/reference',
          sidebarPath: 'generated/en/sidebars/retiring.sidebar.js',
          retiredPaths: ['reference/active'],
          missingContent: 'error',
        },
      },
      presentation: {
        referenceKind: 'retiring',
        sidebar: 'retiring',
        sidebarKey: 'retiringSidebar',
        label: {en: 'Retiring', 'zh-CN': 'Retiring'},
        icon: 'retiring',
        href: '/reference/retiring',
        prefix: '/reference/retiring',
        groupOrder: 98,
        navOrder: {en: 98, 'zh-CN': 98},
        documentIdPrefix: 'retiring',
        landingPage: 'retiring/retiring.md',
        minimumProseCharacters: 300,
        minimumHeadingCount: 2,
        requireSourceDifference: true,
      },
    });
    const active = manual({
      id: 'active',
      publications: {
        en: {
          enabled: true,
          source: 'canonical',
          generatorTarget: 'zilliz',
          outputDir: 'content/en/reference/active',
          contentRoot: 'content/en/reference',
          sidebarPath: 'generated/en/sidebars/active.sidebar.js',
          missingContent: 'error',
        },
      },
      presentation: {
        referenceKind: 'active',
        sidebar: 'active',
        sidebarKey: 'activeSidebar',
        label: {en: 'Active', 'zh-CN': 'Active'},
        icon: 'active',
        href: '/reference/active',
        prefix: '/reference/active',
        groupOrder: 97,
        navOrder: {en: 97, 'zh-CN': 97},
        documentIdPrefix: 'active',
        landingPage: 'active/active.md',
        minimumProseCharacters: 300,
        minimumHeadingCount: 2,
        requireSourceDifference: true,
      },
    });

    expect(() => validateManualRegistry([retiring, active])).toThrow(/retired path.*active publication/i);

    const selfRetiring = manual();
    selfRetiring.publications.en!.retiredPaths = ['reference/fixture'];
    expect(() => validateManualRegistry([selfRetiring])).toThrow(/retired path.*active publication/i);
  });

  it('is deterministic, deeply immutable, and closed to unknown keys', () => {
    expect(Object.isFrozen(manualRegistry)).toBe(true);
    expect(Object.isFrozen(manualRegistry[0])).toBe(true);
    expect(Object.isFrozen(manualRegistry[0].sources)).toBe(true);

    const sourceChain = resolveManualPublication('python', 'en').sourceChain;
    expect(Object.isFrozen(sourceChain)).toBe(true);
    expect(sourceChain.every(entry => Object.isFrozen(entry))).toBe(true);
    expect(() => {
      (sourceChain as unknown as Array<{key: string}>)[0].key = 'mutated';
    }).toThrow();

    expect(() => validateManualRegistry([
      {...manual(), unexpected: true} as ManualDefinition,
    ])).toThrow(/unrecognized key|unknown key/i);

    const ids = manualRegistry.map(definition => definition.id);
    expect(ids).toEqual([...ids].sort((left, right) => left.localeCompare(right, 'en')));
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('shared source type (design 10 R2 wiring)', () => {
  const parse = (source: unknown) => ManualSourceSchema.parse(source);

  it('accepts a shared source pointing at its group directory', () => {
    expect(parse({sourceType: 'shared', lifecycle: 'active', sourceDir: 'shared-docs/node'}))
      .toEqual({sourceType: 'shared', lifecycle: 'active', sourceDir: 'shared-docs/node'});
  });

  it('rejects shared sources that declare Lark or generator identities', () => {
    for (const extra of [{root: 'x', base: 'y'}, {generatorManual: 'g', snapshotPath: 'p'}]) {
      expect(() => parse({sourceType: 'shared', lifecycle: 'active', sourceDir: 'shared-docs/node', ...extra}))
        .toThrow();
    }
  });

  it('rejects shared sources outside the shared-docs group namespace or with a non-active lifecycle', () => {
    expect(() => parse({sourceType: 'shared', lifecycle: 'active', sourceDir: 'content/en/guides'})).toThrow();
    expect(() => parse({sourceType: 'shared', lifecycle: 'fallback', sourceDir: 'shared-docs/node'})).toThrow();
  });
});
