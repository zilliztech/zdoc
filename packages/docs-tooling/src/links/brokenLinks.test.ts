import {mkdtempSync, mkdirSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';

import {describe, expect, it} from 'vitest';

import {checkBrokenLinks, parseBrokenLinksLog, parseBrokenLinksReport, renderBrokenLinksMarkdown} from './brokenLinks.ts';

const SAMPLE_LOG = [
  '[WARNING] Docusaurus found broken links!',
  '',
  'Frequent broken links are linking to:',
  '- ./pattern-match',
  '- ./use-array-fields',
  '',
  'Exhaustive list of all broken links found:',
  '- Broken link on source page path = /docs/byoc/basic-filtering-operators:',
  '   -> linking to ./pattern-match (resolved as: /docs/byoc/pattern-match)',
  '   -> linking to ./use-array-fields (resolved as: /docs/byoc/use-array-fields)',
  '- Broken link on source page path = /docs/home:',
  '   -> linking to ./connect-to-cluster (resolved as: /docs/connect-to-cluster)',
  '- Broken link on source page path = /docs/cli-and-agent-integration-guide:',
  '   -> linking to /docs/agents/zilliz-plugin',
  '',
  '[WARNING] Docusaurus found broken anchors!',
  '',
  'Exhaustive list of all broken anchors found:',
  '- Broken anchor on source page path = /docs/json-indexing:',
  '   -> linking to ./json-indexing#compatibility-reference (resolved as: /docs/json-indexing#compatibility-reference)',
].join('\n');

describe('parseBrokenLinksLog', () => {
  it('parses broken links and anchors, ignoring the frequent-links summary', () => {
    const {brokenLinks, brokenAnchors} = parseBrokenLinksLog(SAMPLE_LOG);
    expect(brokenLinks).toEqual([
      {link: './pattern-match', resolvedLink: '/docs/byoc/pattern-match', anchor: false, path: '/docs/byoc/basic-filtering-operators'},
      {link: './use-array-fields', resolvedLink: '/docs/byoc/use-array-fields', anchor: false, path: '/docs/byoc/basic-filtering-operators'},
      {link: './connect-to-cluster', resolvedLink: '/docs/connect-to-cluster', anchor: false, path: '/docs/home'},
      {link: '/docs/agents/zilliz-plugin', resolvedLink: '/docs/agents/zilliz-plugin', anchor: false, path: '/docs/cli-and-agent-integration-guide'},
    ]);
    expect(brokenAnchors).toEqual([
      {link: './json-indexing#compatibility-reference', resolvedLink: '/docs/json-indexing#compatibility-reference', anchor: true, path: '/docs/json-indexing'},
    ]);
  });

  it('returns empty arrays for a log without broken links', () => {
    const {brokenLinks, brokenAnchors} = parseBrokenLinksLog('[SUCCESS] Generated static files.');
    expect(brokenLinks).toEqual([]);
    expect(brokenAnchors).toEqual([]);
  });
});

describe('parseBrokenLinksReport', () => {
  it('validates a well-formed report', () => {
    const report = parseBrokenLinksReport({
      schema_version: 1,
      generated_at: '2026-08-27T00:00:00.000Z',
      site: 'en',
      summary: {broken_links: 1, broken_anchors: 1},
      broken_links: [{link: './x', resolvedLink: '/docs/x', anchor: false, path: '/docs/a'}],
      broken_anchors: [{link: './b#y', resolvedLink: '/docs/b#y', anchor: true, path: '/docs/a'}],
    });
    expect(report.summary.broken_links).toBe(1);
  });
});

describe('renderBrokenLinksMarkdown', () => {
  it('renders empty sections as None', () => {
    const report = parseBrokenLinksReport({
      schema_version: 1,
      generated_at: '2026-08-27T00:00:00.000Z',
      site: 'zh-CN',
      summary: {broken_links: 0, broken_anchors: 0},
      broken_links: [],
      broken_anchors: [],
    });
    const markdown = renderBrokenLinksMarkdown(report);
    expect(markdown).toContain('- None');
  });
});

function fixtureRoot(log: string, files: string[] = [], pages: Record<string, string> = {}): string {
  const root = mkdtempSync(path.join(tmpdir(), 'docs-tooling-broken-links-'));
  mkdirSync(path.join(root, 'tmp'), {recursive: true});
  writeFileSync(path.join(root, 'tmp/build.log'), log);
  for (const file of files) {
    mkdirSync(path.dirname(path.join(root, file)), {recursive: true});
    writeFileSync(path.join(root, file), '{"openapi":"3.0.3"}');
  }
  for (const [file, html] of Object.entries(pages)) {
    mkdirSync(path.dirname(path.join(root, file)), {recursive: true});
    writeFileSync(path.join(root, file), html);
  }
  return root;
}

const EMITTED_ASSET_LOG = [
  '- Broken link on source page path = /reference/restful:',
  '   -> linking to /openapi/zilliz-v2.json',
  '- Broken link on source page path = /ja-JP/reference/restful:',
  '   -> linking to /ja-JP/openapi/zilliz-v2-ja-JP.json',
  '- Broken link on source page path = /docs/home:',
  '   -> linking to /docs/gone',
].join('\n');

describe('checkBrokenLinks post-build static assets', () => {
  it('excuses openapi links only when the build output actually contains the file', async () => {
    const root = fixtureRoot(EMITTED_ASSET_LOG, [
      'build/en/openapi/zilliz-v2.json',
      'build/en/ja-JP/openapi/zilliz-v2-ja-JP.json',
    ]);
    try {
      const report = await checkBrokenLinks(
        {repositoryRoot: root, site: 'en', log: 'tmp/build.log', output: 'tmp/en.md'},
        {now: () => new Date('2026-08-27T00:00:00.000Z'), write: () => {}},
      );
      // The real content link survives; only the emitted assets are dropped.
      expect(report.broken_links).toEqual([
        {link: '/docs/gone', resolvedLink: '/docs/gone', anchor: false, path: '/docs/home'},
      ]);
      expect(report.summary.broken_links).toBe(1);
    } finally {
      rmSync(root, {recursive: true, force: true});
    }
  });

  it('still reports an openapi link when the emitter did not produce the file', async () => {
    // Guards the excuse against masking a genuinely missing asset: a regression
    // in generate-openapi-static-assets.mjs must surface here, not be hidden.
    const root = fixtureRoot(EMITTED_ASSET_LOG, ['build/en/openapi/zilliz-v2.json']);
    try {
      const report = await checkBrokenLinks(
        {repositoryRoot: root, site: 'en', log: 'tmp/build.log', output: 'tmp/en.md'},
        {now: () => new Date('2026-08-27T00:00:00.000Z'), write: () => {}},
      );
      expect(report.broken_links.map(item => item.resolvedLink)).toEqual([
        '/ja-JP/openapi/zilliz-v2-ja-JP.json',
        '/docs/gone',
      ]);
    } finally {
      rmSync(root, {recursive: true, force: true});
    }
  });

  it('never excuses anchors', async () => {
    const root = fixtureRoot([
      '- Broken anchor on source page path = /reference/restful:',
      '   -> linking to /openapi/zilliz-v2.json#schemas (resolved as: /openapi/zilliz-v2.json#schemas)',
    ].join('\n'), ['build/en/openapi/zilliz-v2.json']);
    try {
      const report = await checkBrokenLinks(
        {repositoryRoot: root, site: 'en', log: 'tmp/build.log', output: 'tmp/en.md'},
        {now: () => new Date('2026-08-27T00:00:00.000Z'), write: () => {}},
      );
      expect(report.broken_anchors).toHaveLength(1);
    } finally {
      rmSync(root, {recursive: true, force: true});
    }
  });
});

const BARE_ANCHOR_LOG = [
  '- Broken anchor on source page path = /docs/scalar-index-overview:',
  '   -> linking to ./trie-index-type#Queries-accelerated-by-TRIE (resolved as: /docs/trie-index-type#Queries-accelerated-by-TRIE)',
].join('\n');

// Docusaurus collects neither of these ids: a bare `<a id>` alias compiles to an
// intrinsic element. Only the rendered HTML proves the anchor exists.
const TRIE_PAGE = [
  '<!doctype html><html><body>',
  '<a id=queries-accelerated-by-trie></a> <a id=Queries-accelerated-by-TRIE></a>',
  '<h2 id=overview>Overview</h2>',
  '</body></html>',
].join('');

describe('checkBrokenLinks rendered anchors', () => {
  it('excuses an anchor the rendered page declares but Docusaurus did not collect', async () => {
    const root = fixtureRoot(BARE_ANCHOR_LOG, [], {'build/en/docs/trie-index-type.html': TRIE_PAGE});
    try {
      const report = await checkBrokenLinks(
        {repositoryRoot: root, site: 'en', log: 'tmp/build.log', output: 'tmp/en.md'},
        {now: () => new Date('2026-08-27T00:00:00.000Z'), write: () => {}},
      );
      expect(report.broken_anchors).toEqual([]);
      expect(report.summary.broken_anchors).toBe(0);
    } finally {
      rmSync(root, {recursive: true, force: true});
    }
  });

  it('keeps an anchor finding when the rendered page genuinely lacks the id', async () => {
    // A real defect: the page publishes `...--milvus-30x`, the link says `...-or-milvus-30x`.
    const log = [
      '- Broken anchor on source page path = /docs/use-text-field:',
      '   -> linking to ./add-fields-to-an-existing-collection#add-a-function-and-its-generated-vector-field-or-milvus-30x (resolved as: /docs/add-fields-to-an-existing-collection#add-a-function-and-its-generated-vector-field-or-milvus-30x)',
    ].join('\n');
    const root = fixtureRoot(log, [], {
      'build/en/docs/add-fields-to-an-existing-collection.html': '<a id="add-a-function-and-its-generated-vector-field--milvus-30x"></a>',
    });
    try {
      const report = await checkBrokenLinks(
        {repositoryRoot: root, site: 'en', log: 'tmp/build.log', output: 'tmp/en.md'},
        {now: () => new Date('2026-08-27T00:00:00.000Z'), write: () => {}},
      );
      expect(report.broken_anchors).toHaveLength(1);
    } finally {
      rmSync(root, {recursive: true, force: true});
    }
  });

  it('keeps the finding when the build output is absent', async () => {
    const root = fixtureRoot(BARE_ANCHOR_LOG, []);
    try {
      const report = await checkBrokenLinks(
        {repositoryRoot: root, site: 'en', log: 'tmp/build.log', output: 'tmp/en.md'},
        {now: () => new Date('2026-08-27T00:00:00.000Z'), write: () => {}},
      );
      expect(report.broken_anchors).toHaveLength(1);
    } finally {
      rmSync(root, {recursive: true, force: true});
    }
  });
});
