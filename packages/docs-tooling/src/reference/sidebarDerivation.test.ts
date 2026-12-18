import {existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {tmpdir} from 'node:os';
import path from 'node:path';

import {afterEach, describe, expect, it} from 'vitest';

import {manualRegistry} from '../manuals/registry';
import {
  deriveReferenceSidebar,
  deriveReferenceSidebarPublicationEntries,
  deriveZhCnReferenceSidebarEntries,
  deriveZhCnReferenceSidebarGroupEntries,
} from './sidebarDerivation';

const roots: string[] = [];
const require = createRequire(import.meta.url);

// Mirror sidebarDerivation's registry projection: every reference manual with a
// presentation, ordered by the English nav order.
function referenceSidebarNames(): string[] {
  return manualRegistry
    .filter(
      (manual): manual is typeof manual & {presentation: NonNullable<typeof manual.presentation>} =>
        manual.kind === 'reference' && manual.presentation !== undefined,
    )
    .slice()
    .sort((left, right) => left.presentation.navOrder.en - right.presentation.navOrder.en)
    .map(manual => manual.presentation.sidebar);
}

// Manuals without a zh-CN publication declare no zh sidebar, so the zh
// derivation must not expect a sidebar for them.
function zhReferenceSidebarNames(): string[] {
  return referenceSidebarNames().filter(sidebar => manualRegistry
    .find(manual => manual.presentation?.sidebar === sidebar)
    ?.publications['zh-CN']?.enabled === true);
}

function seedSidebar(repositoryRoot: string, sidebar: string): void {
  const id = `api/${sidebar}/${sidebar}/page`;
  write(repositoryRoot, `content/zh-CN/reference/${id}.md`, `# ${sidebar} 中文\n`);
  write(repositoryRoot, `generated/en/sidebars/${sidebar}.sidebar.js`, [
    `module.exports = [{type: 'doc', id: '${id}', label: '${sidebar} English'}]`,
    '',
  ].join('\n'));
}

function fixture(): string {
  const root = mkdtempSync(path.join(tmpdir(), 'reference-sidebar-'));
  roots.push(root);
  return root;
}

function write(root: string, relativePath: string, contents: string): void {
  const target = path.join(root, relativePath);
  mkdirSync(path.dirname(target), {recursive: true});
  writeFileSync(target, contents);
}

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, {recursive: true, force: true});
});

describe('Chinese Reference sidebar derivation', () => {
  it('preserves structure while resolving Chinese document and category labels', () => {
    const targetRoot = fixture();
    write(targetRoot, 'api/python/python/Collection/Collection.md', [
      '---',
      'sidebar_label: 集合',
      '---',
      '# Collection',
    ].join('\n'));
    write(targetRoot, 'api/python/python/Collection/create.md', [
      '---',
      'sidebar_label: 创建集合',
      'title: 不应使用的标题',
      '---',
      '# 不应使用的标题',
    ].join('\n'));
    write(targetRoot, 'api/python/python/Collection/list.md', [
      '---',
      'title: 列出集合',
      '---',
      '# 不应使用的标题',
    ].join('\n'));
    write(targetRoot, 'api/python/python/Collection/drop.md', '# 删除集合\n');

    const sidebar = deriveReferenceSidebar({
      targetRoot,
      template: [{
        type: 'category',
        label: 'Collection',
        key: 'category:api/python/python/collection',
        customProps: {badge: 'sdk'},
        items: [
          {type: 'doc', id: 'api/python/python/Collection/create', label: 'create()', key: 'doc:create', customProps: {method: 'post'}},
          {type: 'doc', id: 'api/python/python/Collection/list', label: 'list()', key: 'doc:list'},
          {type: 'doc', id: 'api/python/python/Collection/drop', label: 'drop()', key: 'doc:drop'},
        ],
      }],
    });

    expect(sidebar).toEqual([{
      type: 'category',
      label: '集合',
      key: 'category:api/python/python/collection',
      customProps: {badge: 'sdk'},
      items: [
        {type: 'doc', id: 'api/python/python/Collection/create', label: '创建集合', key: 'doc:create', customProps: {method: 'post'}},
        {type: 'doc', id: 'api/python/python/Collection/list', label: '列出集合', key: 'doc:list'},
        {type: 'doc', id: 'api/python/python/Collection/drop', label: '删除集合', key: 'doc:drop'},
      ],
    }]);
  });

  it('keeps every configured landing exactly once in the checked-in locale sidebars', () => {
    const repositoryRoot = path.resolve(import.meta.dirname, '../../../..');
    const config = require(path.join(repositoryRoot, 'config/reference-navigation.json')) as {
      targets: Array<{sidebar: string; landingPage: string}>;
    };

    for (const target of config.targets) {
      const landingId = target.landingPage.replace(/\.mdx?$/u, '');
      // A manual whose canonical English sidebar has not been seeded on this branch
      // (dev-owned, produced by the fetch pipeline) has no checked-in sidebars to
      // verify — skip it, mirroring validate-reference's tolerance.
      if (!existsSync(path.join(repositoryRoot, `generated/en/sidebars/${target.sidebar}.sidebar.js`))) continue;
      const locales = target.sidebar === 'terraform' ? ['en'] : ['en', 'zh-CN'];
      for (const locale of locales) {
        const sidebarPath = path.join(repositoryRoot, `generated/${locale}/sidebars/${target.sidebar}.sidebar.js`);
        delete require.cache[require.resolve(sidebarPath)];
        const sidebar = require(sidebarPath) as unknown;
        expect(JSON.stringify(sidebar).match(new RegExp(landingId.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&'), 'gu')))
          .toHaveLength(1);
      }
    }
  });

  it('fails when a template document has no Chinese target', () => {
    const targetRoot = fixture();

    expect(() => deriveReferenceSidebar({
      targetRoot,
      template: [{type: 'doc', id: 'api/python/python/Missing', label: 'Missing'}],
    })).toThrow(/api\/python\/python\/Missing.*Chinese/i);
  });

  it('omits only explicitly retired Chinese document ids', () => {
    const targetRoot = fixture();
    write(targetRoot, 'api/python/python/Active.md', '# 活跃\n');

    expect(deriveReferenceSidebar({
      targetRoot,
      excludedDocIds: new Set(['api/python/python/Retired']),
      template: [
        {type: 'category', label: 'Empty', items: [{type: 'doc', id: 'api/python/python/Retired', label: 'Retired'}]},
        {type: 'doc', id: 'api/python/python/Active', label: 'Active'},
      ],
    })).toEqual([{type: 'doc', id: 'api/python/python/Active', label: '活跃'}]);
  });

  it('derives every site-owned module from the published English templates', () => {
    const repositoryRoot = fixture();
    const sidebars = referenceSidebarNames();
    expect(sidebars.length).toBeGreaterThan(0);
    for (const sidebar of sidebars) seedSidebar(repositoryRoot, sidebar);

    const entries = deriveZhCnReferenceSidebarEntries(repositoryRoot);

    expect(entries.map(([relativePath]) => relativePath)).toEqual(zhReferenceSidebarNames().map(
      sidebar => `generated/zh-CN/sidebars/${sidebar}.sidebar.js`,
    ));
    for (const [relativePath, contents] of entries) {
      const sidebar = path.basename(relativePath, '.sidebar.js');
      expect(contents).toContain(`"label": "${sidebar} 中文"`);
      expect(contents).toMatch(/^module\.exports = \[/u);
    }
  });

  it('skips a manual whose canonical English sidebar has not been published yet', () => {
    const repositoryRoot = fixture();
    const sidebars = referenceSidebarNames();
    const unpublished = sidebars[sidebars.length - 1];
    for (const sidebar of sidebars) {
      if (sidebar === unpublished) continue;
      seedSidebar(repositoryRoot, sidebar);
    }

    const entries = deriveZhCnReferenceSidebarEntries(repositoryRoot);

    const published = zhReferenceSidebarNames().filter(sidebar => sidebar !== unpublished);
    expect(entries.map(([relativePath]) => relativePath)).toEqual(published.map(
      sidebar => `generated/zh-CN/sidebars/${sidebar}.sidebar.js`,
    ));
  });

  it('omits a manual without a canonical sidebar from the publication entries', () => {
    const repositoryRoot = fixture();
    const sidebars = referenceSidebarNames();
    const unpublished = sidebars[sidebars.length - 1];
    write(repositoryRoot, 'config/reference-navigation.json', JSON.stringify({
      targets: sidebars.map(sidebar => ({sidebar, landingPage: `api/${sidebar}/${sidebar}/${sidebar}.md`})),
    }));
    for (const sidebar of sidebars) {
      // The landing document is registered and present on master the moment a
      // manual is wired; only the generated sidebar is a later fetch product.
      write(repositoryRoot, `content/en/reference/api/${sidebar}/${sidebar}/${sidebar}.md`, [
        '---',
        `sidebar_label: ${sidebar} overview`,
        '---',
        `# ${sidebar}`,
        '',
      ].join('\n'));
      if (sidebar === unpublished) continue;
      // The derived zh sidebar must resolve every template document, the
      // prepended landing included, against the Chinese tree.
      write(repositoryRoot, `content/zh-CN/reference/api/${sidebar}/${sidebar}/${sidebar}.md`, `# ${sidebar} 概览\n`);
      seedSidebar(repositoryRoot, sidebar);
    }

    const entries = deriveReferenceSidebarPublicationEntries(repositoryRoot);

    // Every manual with a canonical English sidebar publishes it; only a
    // manual with a zh-CN publication (cloud-sdk is en-only until its P3
    // flip) publishes a derived zh sidebar.
    const publishedEn = referenceSidebarNames().filter(sidebar => sidebar !== unpublished);
    const publishedZh = zhReferenceSidebarNames().filter(sidebar => sidebar !== unpublished);
    expect(entries.map(([relativePath]) => relativePath)).toEqual([
      ...publishedEn.map(sidebar => `generated/en/sidebars/${sidebar}.sidebar.js`),
      ...publishedZh.map(sidebar => `generated/zh-CN/sidebars/${sidebar}.sidebar.js`),
    ]);
    expect(entries.find(([relativePath]) => relativePath === `generated/en/sidebars/${unpublished}.sidebar.js`))
      .toBeUndefined();
    for (const [relativePath, contents] of entries) {
      if (!relativePath.startsWith('generated/en/')) continue;
      const sidebar = path.basename(relativePath, '.sidebar.js');
      expect(contents).toContain(`api/${sidebar}/${sidebar}/${sidebar}`);
    }
  });

  it('keeps a generator-owned landing item byte-identical when re-deriving publication entries', () => {
    const repositoryRoot = fixture();
    const sidebars = referenceSidebarNames();
    const keyed = sidebars[0];
    write(repositoryRoot, 'config/reference-navigation.json', JSON.stringify({
      targets: sidebars.map(sidebar => ({sidebar, landingPage: `api/${sidebar}/${sidebar}/${sidebar}.md`})),
    }));
    for (const sidebar of sidebars) {
      write(repositoryRoot, `content/en/reference/api/${sidebar}/${sidebar}/${sidebar}.md`, [
        '---',
        `sidebar_label: ${sidebar} overview`,
        '---',
        `# ${sidebar}`,
        '',
      ].join('\n'));
      if (zhReferenceSidebarNames().includes(sidebar)) {
        write(repositoryRoot, `content/zh-CN/reference/api/${sidebar}/${sidebar}/${sidebar}.md`, `# ${sidebar} 概览\n`);
      }
      // The Terraform generator owns its landing label and adds the Docusaurus
      // translation `key`; the reference-manifest reconciliation must write the
      // sidebar back byte-identically, or every sync candidate regeneration
      // sees the English sidebar change outside the reconcile-derived set.
      const landingItem = sidebar === keyed
        ? {type: 'doc', id: `api/${sidebar}/${sidebar}/${sidebar}`, label: `${sidebar} provider`, key: `doc:api/${sidebar}/${sidebar}/${sidebar}`}
        : {type: 'doc', id: `api/${sidebar}/${sidebar}/${sidebar}`, label: `${sidebar} overview`};
      write(repositoryRoot, `generated/en/sidebars/${sidebar}.sidebar.js`, `module.exports = ${JSON.stringify([landingItem], null, 2)}\n`);
    }

    const entries = deriveReferenceSidebarPublicationEntries(repositoryRoot);
    const seeded = readFileSync(path.join(repositoryRoot, `generated/en/sidebars/${keyed}.sidebar.js`), 'utf8');
    expect(entries.find(([relativePath]) => relativePath === `generated/en/sidebars/${keyed}.sidebar.js`))
      .toEqual([`generated/en/sidebars/${keyed}.sidebar.js`, seeded]);
  });

  it('keeps generator-owned zh sidebars byte-identical in publication entries while re-deriving translated ones', () => {
    const repositoryRoot = fixture();
    const sidebars = referenceSidebarNames();
    const zhSidebars = zhReferenceSidebarNames();
    // The registry projection of GENERATOR_OWNED_ZH_REFERENCE_SIDEBARS.
    const generatorOwned = new Set(zhSidebars.filter(sidebar => manualRegistry
      .find(manual => manual.presentation?.sidebar === sidebar)
      ?.presentation?.specGenerated === true));
    expect(generatorOwned.size).toBeGreaterThan(0);
    write(repositoryRoot, 'config/reference-navigation.json', JSON.stringify({
      targets: sidebars.map(sidebar => ({sidebar, landingPage: `api/${sidebar}/${sidebar}/${sidebar}.md`})),
    }));
    for (const sidebar of sidebars) {
      write(repositoryRoot, `content/en/reference/api/${sidebar}/${sidebar}/${sidebar}.md`, [
        '---',
        `sidebar_label: ${sidebar} overview`,
        '---',
        `# ${sidebar}`,
        '',
      ].join('\n'));
      write(repositoryRoot, `generated/en/sidebars/${sidebar}.sidebar.js`, [
        `module.exports = [{type: 'doc', id: 'api/${sidebar}/${sidebar}/${sidebar}', label: '${sidebar} English'}]`,
        '',
      ].join('\n'));
      if (!zhSidebars.includes(sidebar)) continue;
      write(repositoryRoot, `content/zh-CN/reference/api/${sidebar}/${sidebar}/${sidebar}.md`, `# ${sidebar} 概览\n`);
      // Generator-owned manuals publish their zh sidebar from the i18n overlay:
      // the landing label differs from the zh page's sidebar_label, and
      // categories carry i18n-overlay labels with no zh landing page to derive
      // them from. The reconciliation must keep those bytes, or the sync
      // candidate's reconcile-derived-set assert fails and the Fetch lane
      // regresses the localized labels to English. Translated manuals also
      // seed a published zh sidebar file, but their bytes are a translation-
      // lane product that must keep re-deriving (see the restructure
      // regression below).
      const generatorZhSidebar = [
        {
          type: 'doc',
          id: `api/${sidebar}/${sidebar}/${sidebar}`,
          label: `${sidebar} provider`,
          key: `doc:api/${sidebar}/${sidebar}/${sidebar}`,
        },
        {type: 'category', label: `${sidebar} 分类`, key: `category:api/${sidebar}/${sidebar}`, items: []},
      ];
      write(repositoryRoot, `generated/zh-CN/sidebars/${sidebar}.sidebar.js`, `module.exports = ${JSON.stringify(generatorZhSidebar, null, 2)}\n`);
    }

    const entries = Object.fromEntries(
      deriveReferenceSidebarPublicationEntries(repositoryRoot).map(([relativePath, contents]) => [relativePath, contents]),
    );
    const parse = (contents: string): Array<{label?: string}> => JSON.parse(
      contents.replace(/^module\.exports = /u, '').replace(/\n$/u, ''),
    ) as Array<{label?: string}>;
    for (const sidebar of zhSidebars) {
      if (generatorOwned.has(sidebar)) {
        // Generator bytes survive the reconciliation untouched, and the zh
        // page's own metadata ("概览") must not clobber the generator labels.
        const seeded = readFileSync(path.join(repositoryRoot, `generated/zh-CN/sidebars/${sidebar}.sidebar.js`), 'utf8');
        expect(entries[`generated/zh-CN/sidebars/${sidebar}.sidebar.js`]).toBe(seeded);
        expect(parse(entries[`generated/zh-CN/sidebars/${sidebar}.sidebar.js`]!)[0].label).toBe(`${sidebar} provider`);
        expect(parse(entries[`generated/zh-CN/sidebars/${sidebar}.sidebar.js`]!)[1].label).toBe(`${sidebar} 分类`);
      } else {
        // Translated manuals re-derive labels from the zh content metadata
        // even when a zh sidebar file is already published.
        expect(parse(entries[`generated/zh-CN/sidebars/${sidebar}.sidebar.js`]!)[0].label).toBe(`${sidebar} 概览`);
      }
    }
  });

  it('re-derives a translated zh sidebar after an upstream navigation restructure', () => {
    const repositoryRoot = fixture();
    const sidebars = referenceSidebarNames();
    const zhSidebars = zhReferenceSidebarNames();
    const translated = zhSidebars.find(sidebar => manualRegistry
      .find(manual => manual.presentation?.sidebar === sidebar)?.presentation?.specGenerated !== true);
    expect(translated).toBeDefined();
    write(repositoryRoot, 'config/reference-navigation.json', JSON.stringify({
      targets: sidebars.map(sidebar => ({sidebar, landingPage: `api/${sidebar}/${sidebar}/${sidebar}.md`})),
    }));
    const keptId = `api/${translated}/${translated}/${translated}`;
    const movedId = `api/${translated}/${translated}/Collections/${translated}-Moved`;
    for (const sidebar of sidebars) {
      write(repositoryRoot, `content/en/reference/api/${sidebar}/${sidebar}/${sidebar}.md`, [
        '---',
        `sidebar_label: ${sidebar} overview`,
        '---',
        `# ${sidebar}`,
        '',
      ].join('\n'));
      write(repositoryRoot, `generated/en/sidebars/${sidebar}.sidebar.js`, [
        `module.exports = [{type: 'doc', id: 'api/${sidebar}/${sidebar}/${sidebar}', label: '${sidebar} English'}]`,
        '',
      ].join('\n'));
      if (sidebar !== translated) {
        if (zhSidebars.includes(sidebar)) {
          write(repositoryRoot, `content/zh-CN/reference/api/${sidebar}/${sidebar}/${sidebar}.md`, `# ${sidebar} 概览\n`);
        }
        continue;
      }
      // English published an upstream restructure: the moved page now lives
      // under Collections while the stale translated zh sidebar still points
      // at the pre-restructure Management path (2026-12-14 fetch run
      // 49357906097). The published zh sidebar file exists, but preserving its
      // bytes would fail the zh-CN locale-structure validation and deadlock
      // the translation dispatcher's Reference checkpoint gate.
      write(repositoryRoot, `content/en/reference/${movedId}.md`, [
        '---',
        `sidebar_label: ${translated} moved`,
        '---',
        '# Moved',
        '',
      ].join('\n'));
      write(repositoryRoot, `generated/en/sidebars/${sidebar}.sidebar.js`, `module.exports = ${JSON.stringify([
        {type: 'doc', id: keptId, label: `${sidebar} English`},
        {type: 'doc', id: movedId, label: 'Moved English'},
      ], null, 2)}\n`);
      write(repositoryRoot, `content/zh-CN/reference/${keptId}.md`, `# ${sidebar} 概览\n`);
      const staleZhSidebar = [
        {type: 'doc', id: `api/${sidebar}/${sidebar}/Management/${sidebar}-Old`, label: `${sidebar} 旧`},
      ];
      write(repositoryRoot, `generated/zh-CN/sidebars/${sidebar}.sidebar.js`, `module.exports = ${JSON.stringify(staleZhSidebar, null, 2)}\n`);
    }

    // The moved page has no zh translation yet, so the caller marks it
    // unavailable exactly as the reference-manifest command does from the
    // freshly generated manifests.
    const entries = Object.fromEntries(
      deriveReferenceSidebarPublicationEntries(repositoryRoot, new Set([movedId]))
        .map(([relativePath, contents]) => [relativePath, contents]),
    );
    const parse = (contents: string): Array<{id?: string}> => JSON.parse(
      contents.replace(/^module\.exports = /u, '').replace(/\n$/u, ''),
    ) as Array<{id?: string}>;
    const derived = parse(entries[`generated/zh-CN/sidebars/${translated}.sidebar.js`]!);
    // The stale Management page disappears, the translated page follows the
    // new English structure with its zh label, and the untranslated moved page
    // is excluded rather than failing document resolution.
    expect(derived).toEqual([{type: 'doc', id: keptId, label: `${translated} 概览`}]);
  });

  it('keeps generator-owned zh sidebars byte-identical in group entries while re-deriving translated ones', () => {
    const repositoryRoot = fixture();
    const sidebars = referenceSidebarNames();
    const zhSidebars = zhReferenceSidebarNames();
    // The registry projection of GENERATOR_OWNED_ZH_REFERENCE_SIDEBARS.
    const generatorOwned = new Set(zhSidebars.filter(sidebar => manualRegistry
      .find(manual => manual.presentation?.sidebar === sidebar)
      ?.presentation?.specGenerated === true));
    expect(generatorOwned.size).toBeGreaterThan(0);
    // Leave one generator-owned member of the group without a published zh
    // sidebar so the bootstrap fallback (derive from the English template)
    // stays covered alongside the passthrough.
    const fallbackName = [...generatorOwned].find(name => name !== 'restful')!;
    write(repositoryRoot, 'config/reference-navigation.json', JSON.stringify({
      targets: sidebars.map(sidebar => ({sidebar, landingPage: `api/${sidebar}/${sidebar}/${sidebar}.md`})),
    }));
    for (const sidebar of sidebars) {
      write(repositoryRoot, `content/en/reference/api/${sidebar}/${sidebar}/${sidebar}.md`, [
        '---',
        `sidebar_label: ${sidebar} overview`,
        '---',
        `# ${sidebar}`,
        '',
      ].join('\n'));
      write(repositoryRoot, `generated/en/sidebars/${sidebar}.sidebar.js`, [
        `module.exports = [{type: 'doc', id: 'api/${sidebar}/${sidebar}/${sidebar}', label: '${sidebar} English'}]`,
        '',
      ].join('\n'));
      if (!zhSidebars.includes(sidebar)) continue;
      write(repositoryRoot, `content/zh-CN/reference/api/${sidebar}/${sidebar}/${sidebar}.md`, `# ${sidebar} 概览\n`);
      // Generator-owned manuals publish their zh sidebar from the i18n overlay;
      // translated manuals' zh sidebar files are stale lane products whose
      // labels a translation refresh must still be able to relabel.
      if (sidebar !== fallbackName) {
        const generatorZhSidebar = [
          {type: 'doc', id: `api/${sidebar}/${sidebar}/${sidebar}`, label: `${sidebar} generator`, key: `doc:api/${sidebar}/${sidebar}/${sidebar}`},
          {type: 'category', label: `${sidebar} 分类`, key: `category:api/${sidebar}/${sidebar}`, items: []},
        ];
        write(repositoryRoot, `generated/zh-CN/sidebars/${sidebar}.sidebar.js`, `module.exports = ${JSON.stringify(generatorZhSidebar, null, 2)}\n`);
      }
    }

    const entries = Object.fromEntries(
      deriveZhCnReferenceSidebarGroupEntries(repositoryRoot, 'reference-landings')
        .map(([relativePath, contents]) => [relativePath, contents]),
    );
    const parse = (contents: string): Array<{label?: string}> => JSON.parse(
      contents.replace(/^module\.exports = /u, '').replace(/\n$/u, ''),
    ) as Array<{label?: string}>;

    for (const sidebar of zhSidebars.filter(name => name !== 'restful')) {
      const item = parse(entries[`generated/zh-CN/sidebars/${sidebar}.sidebar.js`]!)[0];
      if (generatorOwned.has(sidebar) && existsSync(path.join(repositoryRoot, `generated/zh-CN/sidebars/${sidebar}.sidebar.js`))) {
        // Generator bytes survive the group refresh untouched.
        const seeded = readFileSync(path.join(repositoryRoot, `generated/zh-CN/sidebars/${sidebar}.sidebar.js`), 'utf8');
        expect(entries[`generated/zh-CN/sidebars/${sidebar}.sidebar.js`]).toBe(seeded);
        expect(item.label).toBe(`${sidebar} generator`);
      } else {
        // Translated manuals and generator-owned manuals without a published zh
        // sidebar still derive labels from the zh content metadata.
        expect(item.label).toBe(`${sidebar} 概览`);
      }
    }
  });
});
