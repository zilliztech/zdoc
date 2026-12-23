import {describe, expect, it} from 'vitest';

import {listPublicationGroups, resolvePublicationGroup, resolvePublicationGroupWorkflow} from './groups.ts';

describe('site-owned publication groups', () => {
  it('defines the exact English Guides ownership contract', () => {
    expect(resolvePublicationGroup('en', 'guides')).toEqual({
      site: 'en',
      manuals: ['guides', 'guides-byoc'],
      ownedPaths: [
        'content/en/guides',
        'content/en/byoc',
        'generated/en/sidebars/guides.sidebar.js',
        'generated/en/sidebars/guides-byoc.sidebar.js',
        'generated/en/sidebars/releases.sidebar.js',
      ],
    });
  });

  it('defines the exact Chinese Guides manifest-owned contract', () => {
    expect(resolvePublicationGroup('zh-CN', 'guides')).toEqual({
      site: 'zh-CN',
      manuals: ['guides', 'guides-byoc'],
      ownedPaths: [
        'content/zh-CN/guides',
        'content/zh-CN/byoc',
        'generated/zh-CN/sidebars/guides.sidebar.js',
        'generated/zh-CN/sidebars/guides-byoc.sidebar.js',
        'generated/zh-CN/sidebars/tools.sidebar.js',
        'generated/zh-CN/sidebars/releases.sidebar.js',
      ],
      publicationManifest: 'generated/zh-CN/manifests/guides-source-publication.json',
    });
    expect(resolvePublicationGroupWorkflow('zh-CN', 'guides').checkpointPaths).toContain(
      'content/zh-CN/guides',
    );
  });

  it('keeps shared Guides diagnostics English-owned', () => {
    const english = resolvePublicationGroupWorkflow('en', 'guides').checkpointPaths;
    const chinese = resolvePublicationGroupWorkflow('zh-CN', 'guides').checkpointPaths;
    const sharedPaths = [
      'generated/en/manifests/shared-pages/guides',
      'packages/docs-tooling/src/lark/meta/assembly/guides.json',
      'packages/docs-tooling/src/lark/meta/reports/guides-canonical-link-audit.json',
    ];

    for (const sharedPath of sharedPaths) {
      expect(english).toContain(sharedPath);
      expect(chinese).not.toContain(sharedPath);
    }
    expect(chinese).toContain('packages/docs-tooling/src/lark/meta/assembly/guides-zh-CN.json');
    expect(english).not.toContain('packages/docs-tooling/src/lark/meta/assembly/guides-zh-CN.json');
    expect(chinese).not.toContainEqual(
      expect.stringMatching(/^packages\/docs-tooling\/src\/lark\/meta\/reports\/guides-/),
    );
  });

  it('exposes Chinese On-premise and English Reference producers only', () => {
    expect(resolvePublicationGroup('zh-CN', 'onpremise')).toEqual({
      site: 'zh-CN',
      manuals: ['onpremise'],
      ownedPaths: [
        'content/zh-CN/onpremise',
        'generated/zh-CN/sidebars/onpremise.sidebar.js',
      ],
    });
    expect(resolvePublicationGroup('en', 'python')).toEqual({
      site: 'en',
      manuals: ['python'],
      ownedPaths: [
        'content/en/reference/api/python/python',
        'generated/en/sidebars/python.sidebar.js',
      ],
    });
    expect(listPublicationGroups('en')).toEqual(['guides', 'python', 'java', 'node', 'go', 'cli', 'cpp', 'rust', 'rest', 'terraform', 'cloud-sdk']);
    expect(listPublicationGroups('zh-CN')).toEqual(['guides', 'cli', 'cloud-sdk', 'onpremise', 'rest', 'terraform']);
  });

  it('rejects Agent-produced Chinese Reference and Tools groups', () => {
    for (const group of ['python', 'java', 'node', 'go', 'rust', 'cpp', 'reference']) {
      expect(() => resolvePublicationGroup('zh-CN', group)).toThrow(/Agent-produced Chinese Reference/i);
    }
    expect(() => resolvePublicationGroup('zh-CN', 'tools')).toThrow(/Agent-produced Chinese Tools/i);
  });

  it('checkpoints REST derivation evidence with each producing lane', () => {
    expect(resolvePublicationGroupWorkflow('en', 'rest').checkpointPaths).toEqual(expect.arrayContaining([
      'generated/en/manifests/rest-derivation.json',
      'generated/ja-JP/manifests/rest-derivation.json',
    ]));
    expect(resolvePublicationGroupWorkflow('zh-CN', 'rest').checkpointPaths).toContain(
      'generated/zh-CN/manifests/rest-derivation.json',
    );
  });

  it('owns the localized ja-JP REST output with the English REST group', () => {
    const localizedOutputDir = 'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/api/restful/restful';
    expect(resolvePublicationGroup('en', 'rest').ownedPaths).toContain(localizedOutputDir);
    expect(resolvePublicationGroupWorkflow('en', 'rest').checkpointPaths).toContain(localizedOutputDir);
    // The Chinese REST lane generates into its own site tree; it must not gain
    // docusaurus-i18n ownership.
    expect(resolvePublicationGroup('zh-CN', 'rest').ownedPaths).not.toContain(localizedOutputDir);
  });

  it('adds the Terraform ja-JP manifest to the en group ownership through the lane gate (PR-11, flip)', () => {
    // The lane config lists ja-JP in `translation.locales` since the ja
    // activation flip, so the en Terraform group owns the ja derivation
    // manifest through the same gate that kept it out while zh-CN-only.
    const enOwned = resolvePublicationGroup('en', 'terraform').ownedPaths;
    expect(enOwned).toContain('generated/en/manifests/terraform-derivation.json');
    expect(enOwned).toContain('generated/ja-JP/manifests/terraform-derivation.json');
    expect(resolvePublicationGroup('zh-CN', 'terraform').ownedPaths).toEqual([
      'content/zh-CN/reference/terraform',
      'generated/zh-CN/sidebars/terraform.sidebar.js',
      'generated/zh-CN/manifests/terraform-derivation.json',
    ]);
  });

  it('returns deeply immutable registry values', () => {
    const group = resolvePublicationGroup('zh-CN', 'guides');
    expect(Object.isFrozen(group)).toBe(true);
    expect(Object.isFrozen(group.manuals)).toBe(true);
    expect(Object.isFrozen(group.ownedPaths)).toBe(true);
    expect(() => (group.manuals as string[]).push('other')).toThrow(TypeError);
  });

  it('checkpoints each English publication group revision inventory', () => {
    for (const group of ['guides', 'python', 'java', 'node', 'go', 'cli', 'rest']) {
      const revisionInventory = `generated/en/manifests/lark-revisions/${group}.json`;
      const checkpointPaths = resolvePublicationGroupWorkflow('en', group).checkpointPaths;
      expect(checkpointPaths.filter(path => path.startsWith('generated/en/manifests/lark-revisions/'))).toEqual([
        revisionInventory,
      ]);
    }
  });

  it('derives lane facts from source families and checkpoints the Node manual record', () => {
    // Lark-fetched groups must resolve snapshots; the spec-generated REST group and the
    // Git-pinned shared-docs cutover have none.
    expect(resolvePublicationGroupWorkflow('en', 'guides').hasLarkSources).toBe(true);
    expect(resolvePublicationGroupWorkflow('en', 'java').hasLarkSources).toBe(false);
    expect(resolvePublicationGroupWorkflow('en', 'rest').hasLarkSources).toBe(false);
    // R2-b cuts Node over to the whole-manual shared-docs producer: it loses the Lark
    // lane facts and its checkpoint gains the whole-manual record plus the shared-pages
    // receipts directory named by the seeded overlay.
    const node = resolvePublicationGroupWorkflow('en', 'node');
    expect(node.hasLarkSources).toBe(false);
    expect(node.sourceSnapshots).toEqual([]);
    expect(node.sourceManuals).toEqual([]);
    expect(node.checkpointPaths).toContain('generated/en/manifests/shared-manuals/node.json');
    expect(node.checkpointPaths).toContain('generated/en/manifests/shared-pages/node');
    // Only shared manuals checkpoint a manual record.
    for (const group of listPublicationGroups('en')) {
      const workflow = resolvePublicationGroupWorkflow('en', group);
      expect(workflow.checkpointPaths.includes(`generated/en/manifests/shared-manuals/${group}.json`)).toBe(['node', 'cpp', 'rust', 'go', 'java', 'python'].includes(group));
    }
  });

  it('preserves hand-authored Reference landing pages at their canonical repository paths', () => {
    expect(resolvePublicationGroupWorkflow('en', 'python').preservedPaths).toEqual([
      'content/en/reference/api/python/python/python.md',
    ]);
    expect(resolvePublicationGroupWorkflow('en', 'node').preservedPaths).toEqual([
      'content/en/reference/api/nodejs/nodejs/nodejs.md',
    ]);
    expect(resolvePublicationGroupWorkflow('en', 'java').preservedPaths).toEqual([
      'content/en/reference/api/java/java/java.md',
    ]);
    expect(resolvePublicationGroupWorkflow('en', 'go').preservedPaths).toEqual([
      'content/en/reference/api/go/go/go.md',
    ]);
    expect(resolvePublicationGroupWorkflow('en', 'cli').preservedPaths).toEqual([
      'content/en/reference/cli/cli/Overview.md',
    ]);
    expect(resolvePublicationGroupWorkflow('en', 'rest').preservedPaths).toEqual([
      'content/en/reference/api/restful/restful/restful.md',
      'content/en/reference/api/restful/restful/versioning.md',
      'content/en/reference/api/restful/restful/v1/error-codes.md',
      'content/en/reference/api/restful/restful/v2/error-codes-v2.md',
    ]);
  });

  it('includes every preserved English path in its source checkpoint', () => {
    for (const group of listPublicationGroups('en')) {
      const workflow = resolvePublicationGroupWorkflow('en', group);
      for (const preservedPath of workflow.preservedPaths) {
        expect(workflow.checkpointPaths).toContain(preservedPath);
      }
    }
  });

  it('splits externally owned files out of preservedPaths while keeping them walkable', () => {
    const workflow = resolvePublicationGroupWorkflow('zh-CN', 'guides');
    expect(workflow.externallyOwnedPaths).toEqual([
      'content/zh-CN/guides/tutorials/home.md',
    ]);
    expect(workflow.preservedPaths).toEqual([]);
    expect(workflow.checkpointPaths).toContain('content/zh-CN/guides/tutorials/home.md');
    for (const site of ['en', 'zh-CN'] as const) {
      for (const group of listPublicationGroups(site)) {
        const resolved = resolvePublicationGroupWorkflow(site, group);
        for (const owned of resolved.externallyOwnedPaths) {
          expect(resolved.preservedPaths).not.toContain(owned);
        }
      }
    }
  });

  it('does not checkpoint English revision inventories for Chinese publication groups', () => {
    for (const group of ['guides', 'onpremise']) {
      expect(resolvePublicationGroupWorkflow('zh-CN', group).checkpointPaths).not.toContainEqual(
        expect.stringMatching(/^generated\/en\/manifests\/lark-revisions\//),
      );
    }
  });
});
