const assert = require('node:assert/strict');
const Module = require('node:module');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

async function testFeishuJsonFetchesAreThrottled() {
  const originalLoad = Module._load;
  let activeFetches = 0;
  let maxActiveFetches = 0;

  Module._load = function patchedLoad(request, parent, isMain) {
    if (request === 'node-fetch') {
      return async function mockedFetch() {
        activeFetches += 1;
        maxActiveFetches = Math.max(maxActiveFetches, activeFetches);

        await new Promise(resolve => setTimeout(resolve, 20));

        activeFetches -= 1;
        return {
          status: 200,
          headers: { get: () => null },
          text: async () => '{"code":0,"data":{}}',
        };
      };
    }

    return originalLoad.apply(this, arguments);
  };

  delete require.cache[require.resolve('./larkDocScraper')];
  const larkDocScraper = require('./larkDocScraper');
  Module._load = originalLoad;

  const scraper = new larkDocScraper('', '', 'wiki', '/tmp');
  scraper.token = 'tenant-token';

  await Promise.all([
    scraper.__fetchFeishuJson('https://open.feishu.cn/a', {}, 'a'),
    scraper.__fetchFeishuJson('https://open.feishu.cn/b', {}, 'b'),
    scraper.__fetchFeishuJson('https://open.feishu.cn/c', {}, 'c'),
  ]);

  assert.equal(maxActiveFetches, 1);

  delete require.cache[require.resolve('./larkDocScraper')];
  delete require.cache[require.resolve('./feishuFetch')];
  delete require.cache[require.resolve('./larkTokenFetcher.js')];
}

async function testWikiRootFetchRetriesPrematureClose() {
  const originalLoad = Module._load;
  const originalRetryDelay = process.env.FEISHU_RETRY_DELAY_MS;
  process.env.FEISHU_RETRY_DELAY_MS = '1';

  let attempts = 0;
  Module._load = function patchedLoad(request, parent, isMain) {
    if (request === 'node-fetch') {
      return async function mockedFetch() {
        attempts += 1;
        if (attempts === 1) {
          const err = new Error('Premature close');
          err.code = 'ERR_STREAM_PREMATURE_CLOSE';
          err.type = 'system';
          throw err;
        }

        return {
          status: 200,
          headers: { get: () => null },
          text: async () => JSON.stringify({
            code: 0,
            data: {
              node: {
                node_token: 'root-token',
                node_type: 'origin',
                obj_type: 'folder',
                title: 'Root',
                has_child: false,
              },
            },
          }),
        };
      };
    }

    return originalLoad.apply(this, arguments);
  };

  delete require.cache[require.resolve('./larkDocScraper')];
  delete require.cache[require.resolve('./feishuFetch')];
  const larkDocScraper = require('./larkDocScraper');
  const tokenFetcher = require('./larkTokenFetcher.js');
  Module._load = originalLoad;

  const originalFetchToken = tokenFetcher.prototype.fetchToken;
  const originalToken = tokenFetcher.prototype.token;
  tokenFetcher.prototype.fetchToken = async function fetchToken() {
    this.tenantAccessToken = 'tenant-token';
  };
  tokenFetcher.prototype.token = async () => 'tenant-token';

  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'wiki-root-retry-'));
  try {
    const scraper = new larkDocScraper('root-token', '', 'wiki', tempDir);
    scraper.__slugify = async () => 'root';
    await scraper.fetch(false);

    assert.equal(attempts, 2);
    assert.equal(scraper.docs.node_token, 'root-token');
    assert.equal(fs.existsSync(path.join(tempDir, 'root-token.json')), true);
  } finally {
    tokenFetcher.prototype.fetchToken = originalFetchToken;
    tokenFetcher.prototype.token = originalToken;
    fs.rmSync(tempDir, { recursive: true, force: true });
    if (originalRetryDelay === undefined) {
      delete process.env.FEISHU_RETRY_DELAY_MS;
    } else {
      process.env.FEISHU_RETRY_DELAY_MS = originalRetryDelay;
    }
    delete require.cache[require.resolve('./larkDocScraper')];
    delete require.cache[require.resolve('./feishuFetch')];
    delete require.cache[require.resolve('./larkTokenFetcher.js')];
  }
}

async function testSlugifyRejectsAmbiguousTitleFallback() {
  const larkDocScraper = require('./larkDocScraper');
  const scraper = new larkDocScraper('', '', 'wiki', '/tmp');

  scraper.slugs = {
    N44ndTSrgoEBx7xCID5cXRS7n1c: {
      slug: 'utility-create_user',
      title: 'create_user()',
    },
    BDupd28JqoNY9HxVOTfcv86enRe: {
      slug: 'Authentication-create_user',
      title: 'create_user()',
    },
  };

  await assert.rejects(
    () => scraper.__slugify('EglSdm1jkozDSlxq6SEc4CRonVe', 'create_user()'),
    /Ambiguous slug metadata/
  );
}

async function testSlugifyResolvesAmbiguousTitleWithParentContext() {
  const larkDocScraper = require('./larkDocScraper');
  const scraper = new larkDocScraper('', '', 'wiki', '/tmp');

  scraper.slugs = {
    WToudUwm4oVXeKxLg3jcj3IAnjh: {
      slug: 'ORM-CollectionSchema',
      title: 'CollectionSchema',
    },
    WVy8dc7Jaonoxqxk7Cvc72KSnvb: {
      slug: 'MilvusClient-CollectionSchema',
      title: 'CollectionSchema',
    },
  };

  assert.equal(
    await scraper.__slugify('CFK5fYjallg3eZdIWqfcdin8noc', 'CollectionSchema', 'MilvusClient'),
    'MilvusClient-CollectionSchema'
  );
}

async function testSlugifyResolvesAmbiguousTitleWithCompositeParentContext() {
  const larkDocScraper = require('./larkDocScraper');
  const scraper = new larkDocScraper('', '', 'wiki', '/tmp');

  scraper.slugs = {
    Bzb6dwkckop6XfxVm2lclXG2nJg: {
      slug: 'Collection-hybrid_search',
      title: 'hybrid_search()',
    },
    NEyWdddQ8oKCw4xQTFPcvDTLn3f: {
      slug: 'Vector-hybrid_search',
      title: 'hybrid_search()',
    },
  };

  assert.equal(
    await scraper.__slugify('QqOSdTDaLoOKGRxiKEtcuuiAnrf', 'hybrid_search()', 'MilvusClient-Vector'),
    'Vector-hybrid_search'
  );
}

async function testSlugifyResolvesAmbiguousTitleWithBitableParentMetadata() {
  const larkDocScraper = require('./larkDocScraper');
  const scraper = new larkDocScraper('', '', 'wiki', '/tmp');

  scraper.slugs = {
    TG3Rd9aM5offvFxKy2CcKXn9nWc: {
      slug: 'CollectionSchema-add_field',
      title: 'add_field()',
      parent_slug: 'ORM-CollectionSchema',
    },
    X1L2dAjDyo7yqOxqWELcBRBUndd: {
      slug: 'CollectionSchema-add_field_1',
      title: 'add_field()',
      parent_slug: 'MilvusClient-CollectionSchema',
    },
  };

  assert.equal(
    await scraper.__slugify('H9IFdpWWUouzXOxKlx9cImP8nnd', 'add_field()', 'MilvusClient-CollectionSchema'),
    'CollectionSchema-add_field_1'
  );
}

async function testSlugifyPrefersExactSlugForAmbiguousSectionTitle() {
  const larkDocScraper = require('./larkDocScraper');
  const scraper = new larkDocScraper('', '', 'wiki', '/tmp');

  scraper.slugs = {
    B2fdfjb1nl9Pjidkaa9cM6lAngd: {
      slug: 'MilvusClient',
      title: 'MilvusClient',
    },
    SojTdgw1joOuA8xMzb5cMUFYnce: {
      slug: 'Client-MilvusClient',
      title: 'MilvusClient',
    },
  };

  assert.equal(
    await scraper.__slugify('BBPZfcRbOlWEnjdbIJgc3wgynsg', 'MilvusClient'),
    'MilvusClient'
  );
}

async function testCompleteBasePagination() {
  const Scraper = require('./larkDocScraper');
  for (const resource of ['tables', 'records']) {
    const row = id => resource === 'tables' ? {table_id: id} : {record_id: id};
    const read = async (pages, strict = true) => {
      const scraper = new Scraper('', 'app:*', 'wiki', '/tmp');
      let calls = 0;
      scraper.__fetchFeishuJson = async url => {
        if (calls && pages[calls - 1].page_token) assert.ok(url.endsWith(encodeURIComponent(pages[calls - 1].page_token)));
        assert.ok(calls < pages.length, 'unexpected extra request');
        return {code: 0, data: pages[calls++]};
      };
      return resource === 'tables' ? scraper.__base_tables('token', null, null, strict) : scraper.__base_record_page('token', {table_id: 'table', index: 0}, null, null, strict);
    };
    assert.equal((await read([{items: [row('legacy')]}], false)).length, 1);
    const first = {total: 2, has_more: true, page_token: 'next+/', items: [row('a')]};
    const last = {total: 2, has_more: false, items: [row('b')]};
    assert.equal((await read([first, last])).length, 2);
    assert.equal((await read([{total: 0, has_more: false, items: []}])).length, 0);
    for (const [pages, error] of [
      [[{...first, page_token: undefined}], /continuation/],
      [[{...first, has_more: undefined}], /metadata/],
      [[{...first, items: undefined}], /Missing items/],
      [[{...first, total: 3}, {...first, total: 3, items: [row('b')]}], /continuation/],
      [[first, {...last, total: 3}], /changing pagination/],
      [[first, {...last, items: [row('a')]}], /duplicate identity/],
      [[{...first, has_more: false}], /Incomplete result/],
    ]) await assert.rejects(read(pages), error);
  }
}

async function testBaseCapturesRecordIdParentMetadata() {
  const larkDocScraper = require('./larkDocScraper');
  const tokenFetcher = require('./larkTokenFetcher.js');
  const scraper = new larkDocScraper('', 'base-token', 'wiki', '/tmp');
  const originalFetchToken = tokenFetcher.prototype.fetchToken;
  const originalToken = tokenFetcher.prototype.token;

  tokenFetcher.prototype.fetchToken = async function fetchToken() {
    this.tenantAccessToken = 'tenant-token';
  };
  tokenFetcher.prototype.token = async () => 'tenant-token';

  scraper.__fetchFeishuJson = async (url) => {
    if (url.includes('/tables?')) {
      return {
        code: 0,
        data: {
          items: [{ table_id: 'table-token' }],
        },
      };
    }

    if (url.includes('/views')) {
      return {
        code: 0,
        data: {
          items: [],
        },
      };
    }

    if (url.includes('/records')) {
      return {
        code: 0,
        data: {
          items: [
            {
              record_id: 'orm-parent-record',
              fields: {
                'Seq. ID': '1',
                Docs: { text: 'CollectionSchema', link: 'https://example.feishu.cn/docx/orm-parent-token' },
                Slug: 'ORM-CollectionSchema',
              },
            },
            {
              record_id: 'client-parent-record',
              fields: {
                'Seq. ID': '2',
                Docs: { text: 'CollectionSchema', link: 'https://example.feishu.cn/docx/client-parent-token' },
                Slug: 'MilvusClient-CollectionSchema',
              },
            },
            {
              record_id: 'orm-add-field-record',
              fields: {
                'Seq. ID': '3',
                Docs: { text: 'add_field()', link: 'https://example.feishu.cn/docx/orm-add-field-token' },
                Slug: 'CollectionSchema-add_field',
                '父记录': [{ record_ids: ['orm-parent-record'] }],
              },
            },
            {
              record_id: 'client-add-field-record',
              fields: {
                'Seq. ID': '4',
                Docs: { text: 'add_field()', link: 'https://example.feishu.cn/docx/client-add-field-token' },
                Slug: 'CollectionSchema-add_field',
                '父记录': [{ record_ids: ['client-parent-record'] }],
              },
            },
          ],
        },
      };
    }

    throw new Error(`Unexpected URL: ${url}`);
  };

  try {
    await scraper.__base();
  } finally {
    tokenFetcher.prototype.fetchToken = originalFetchToken;
    tokenFetcher.prototype.token = originalToken;
  }

  assert.equal(scraper.slugs['client-add-field-token'].parent_slug, 'MilvusClient-CollectionSchema');
  assert.equal(
    await scraper.__slugify('H9IFdpWWUouzXOxKlx9cImP8nnd', 'add_field()', 'MilvusClient-CollectionSchema'),
    'CollectionSchema-add_field_1'
  );
}

async function testBasePreservesDuplicateDocTokenSlugsByParentContext() {
  const larkDocScraper = require('./larkDocScraper');
  const tokenFetcher = require('./larkTokenFetcher.js');
  const scraper = new larkDocScraper('', 'base-token', 'wiki', '/tmp');
  const originalFetchToken = tokenFetcher.prototype.fetchToken;
  const originalToken = tokenFetcher.prototype.token;

  tokenFetcher.prototype.fetchToken = async function fetchToken() {
    this.tenantAccessToken = 'tenant-token';
  };
  tokenFetcher.prototype.token = async () => 'tenant-token';

  scraper.__fetchFeishuJson = async (url) => {
    if (url.includes('/tables?page_size=100')) {
      return {
        code: 0,
        data: {
          items: [{ table_id: 'table-token' }],
        },
      };
    }

    if (url.includes('/views?page_size=100')) {
      return {
        code: 0,
        data: {
          items: [],
        },
      };
    }

    if (url.includes('/records')) {
      return {
        code: 0,
        data: {
          items: [
            {
              record_id: 'orm-parent-record',
              fields: {
                'Seq. ID': '1',
                Docs: { text: 'utility', link: 'https://example.feishu.cn/docx/orm-parent-token' },
                Slug: 'ORM-utility',
              },
            },
            {
              record_id: 'client-parent-record',
              fields: {
                'Seq. ID': '2',
                Docs: { text: 'Authentication', link: 'https://example.feishu.cn/docx/client-parent-token' },
                Slug: 'MilvusClient-Authentication',
              },
            },
            {
              record_id: 'orm-create-user-record',
              fields: {
                'Seq. ID': '3',
                Docs: { text: 'create_user()', link: 'https://example.feishu.cn/docx/shared-create-user-token' },
                Slug: 'utility-create_user',
                '父记录': [{ record_ids: ['orm-parent-record'] }],
              },
            },
            {
              record_id: 'client-create-user-record',
              fields: {
                'Seq. ID': '4',
                Docs: { text: 'create_user()', link: 'https://example.feishu.cn/docx/shared-create-user-token' },
                Slug: 'Authentication-create_user',
                '父记录': [{ record_ids: ['client-parent-record'] }],
              },
            },
          ],
        },
      };
    }

    throw new Error(`Unexpected URL: ${url}`);
  };

  try {
    await scraper.__base();
  } finally {
    tokenFetcher.prototype.fetchToken = originalFetchToken;
    tokenFetcher.prototype.token = originalToken;
  }

  assert.equal(
    await scraper.__slugify('shared-create-user-token', 'create_user()', 'MilvusClient-Authentication'),
    'Authentication-create_user'
  );
  assert.equal(
    await scraper.__slugify('shared-create-user-token', 'create_user()', 'ORM-utility'),
    'utility-create_user'
  );
}

async function testDriveFolderSlugifyUsesParentContext() {
  const larkDocScraper = require('./larkDocScraper');
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lark-doc-scraper-'));
  const scraper = new larkDocScraper('', '', 'drive', tempDir);

  scraper.docs = {
    token: 'CFK5fYjallg3eZdIWqfcdin8noc',
    name: 'CollectionSchema',
  };
  scraper.slugs = {
    WToudUwm4oVXeKxLg3jcj3IAnjh: {
      slug: 'ORM-CollectionSchema',
      title: 'CollectionSchema',
    },
    WVy8dc7Jaonoxqxk7Cvc72KSnvb: {
      slug: 'MilvusClient-CollectionSchema',
      title: 'CollectionSchema',
    },
  };
  scraper.__fetchFeishuJson = async () => ({
    code: 0,
    data: {
      files: [],
    },
  });

  await scraper.__fetch_drive_children('CFK5fYjallg3eZdIWqfcdin8noc', null, false, 'MilvusClient');

  assert.equal(scraper.docs.slug, 'MilvusClient-CollectionSchema');
}

async function testDriveFolderRecursionKeepsSiblingParentContext() {
  const larkDocScraper = require('./larkDocScraper');
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lark-doc-scraper-'));
  const scraper = new larkDocScraper('', '', 'drive', tempDir);

  scraper.docs = {
    token: 'root-token',
    name: 'v2',
  };
  scraper.slugs = {
    'root-token': { slug: 'v2', title: 'v2' },
    'orm-folder-token': { slug: 'ORM', title: 'ORM' },
    'client-folder-token': { slug: 'MilvusClient', title: 'MilvusClient' },
    WToudUwm4oVXeKxLg3jcj3IAnjh: {
      slug: 'ORM-CollectionSchema',
      title: 'CollectionSchema',
    },
    WVy8dc7Jaonoxqxk7Cvc72KSnvb: {
      slug: 'MilvusClient-CollectionSchema',
      title: 'CollectionSchema',
    },
  };
  scraper.__fetchFeishuJson = async (url) => {
    if (url.includes('folder_token=root-token')) {
      return {
        code: 0,
        data: {
          files: [
            { token: 'orm-folder-token', name: 'ORM', type: 'folder' },
            { token: 'client-folder-token', name: 'MilvusClient', type: 'folder' },
          ],
        },
      };
    }

    if (url.includes('folder_token=orm-folder-token')) {
      return {
        code: 0,
        data: {
          files: [],
        },
      };
    }

    if (url.includes('folder_token=client-folder-token')) {
      return {
        code: 0,
        data: {
          files: [
            { token: 'CFK5fYjallg3eZdIWqfcdin8noc', name: 'CollectionSchema', type: 'folder' },
          ],
        },
      };
    }

    if (url.includes('folder_token=CFK5fYjallg3eZdIWqfcdin8noc')) {
      return {
        code: 0,
        data: {
          files: [],
        },
      };
    }

    throw new Error(`Unexpected URL: ${url}`);
  };

  await scraper.__fetch_drive_children('root-token', null, true);

  const collectionSchema = JSON.parse(fs.readFileSync(path.join(tempDir, 'CFK5fYjallg3eZdIWqfcdin8noc.json'), 'utf8'));
  assert.equal(collectionSchema.slug, 'MilvusClient-CollectionSchema');
}

async function testDriveDocSlugifyUsesCompositeParentContext() {
  const larkDocScraper = require('./larkDocScraper');
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lark-doc-scraper-'));
  const scraper = new larkDocScraper('', '', 'drive', tempDir);

  scraper.docs = {
    token: 'vector-folder-token',
    name: 'Vector',
    slug: 'MilvusClient-Vector',
  };
  scraper.slugs = {
    Bzb6dwkckop6XfxVm2lclXG2nJg: {
      slug: 'Collection-hybrid_search',
      title: 'hybrid_search()',
    },
    NEyWdddQ8oKCw4xQTFPcvDTLn3f: {
      slug: 'Vector-hybrid_search',
      title: 'hybrid_search()',
    },
  };
  scraper.__fetchFeishuJson = async () => ({
    code: 0,
    data: {
      files: [
        { token: 'QqOSdTDaLoOKGRxiKEtcuuiAnrf', name: 'hybrid_search()', type: 'docx' },
      ],
    },
  });
  scraper.__fetch_blocks = async (node) => {
    node.blocks = { items: [{ block_id: 'block-1' }] };
  };

  await scraper.__fetch_drive_children('vector-folder-token', null, true, 'MilvusClient');

  const hybridSearch = JSON.parse(fs.readFileSync(path.join(tempDir, 'QqOSdTDaLoOKGRxiKEtcuuiAnrf.json'), 'utf8'));
  assert.equal(hybridSearch.slug, 'Vector-hybrid_search');
}

async function testValidateContentLinksPreservesLegacyReportShape() {
  const larkDocScraper = require('./larkDocScraper');
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'legacy-content-links-'));
  fs.writeFileSync(path.join(tempDir, 'source-token.json'), JSON.stringify({
    title: 'Source Doc',
    slug: 'source-doc',
    node_token: 'source-token',
    blocks: {
      items: [
        {
          block_id: 'block-1',
          block_type: 2,
          text: {
            elements: [
              {
                mention_doc: {
                  title: 'Missing Doc',
                  url: 'https://zilliverse.feishu.cn/wiki/missing-token',
                },
              },
            ],
          },
        },
      ],
    },
  }, null, 2));

  const scraper = new larkDocScraper('root-token', 'base-token:*', 'wiki', tempDir);
  scraper.records = [
    {
      record_id: 'rec-source',
      base_table_id: 'tbl',
      base_table_name: 'Guides',
      fields: {
        Docs: { text: 'Source Doc', link: 'https://zilliverse.feishu.cn/wiki/source-token' },
        Slug: 'source-doc',
        Status: 'Published',
        'Publish Targets': ['zilliz.saas'],
      },
    },
  ];
  scraper.base_tables = [{ table_id: 'tbl', name: 'Guides', index: 0 }];

  const reportPath = path.join(tempDir, 'legacy-report.json');
  const report = await scraper.validate_content_links({ reportPath });
  assert.equal(report.summary.broken_content_links, 1);
  assert.equal(report.broken_content_links.length, 1);
  assert.equal(report.broken_content_links[0].source_file, 'source-token.json');
}

async function testFetchSourceTokensFetchesSelectedTokensWithoutClearingSources() {
  const larkDocScraper = require('./larkDocScraper');
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lark-doc-scraper-'));
  fs.writeFileSync(path.join(tempDir, 'existing.json'), JSON.stringify({ token: 'existing' }));
  const scraper = new larkDocScraper('root-token', 'base-token:*', 'wiki', tempDir);
  scraper.use_all_base_tables = true;

  const fetched = [];
  const events = [];
  let navigationRewrites = 0;
  let syncedSweeps = 0;
  scraper.fetch = async (recursive, token, options) => {
    fetched.push({ recursive, token, options });
  };
  scraper.__apply_base_navigation = async (opts) => {
    navigationRewrites++;
    events.push('nav');
    assert.deepEqual(opts, { partialTables: true });
  };
  scraper.__replace_reference_synced_blocks = async () => {
    syncedSweeps++;
    events.push('sweep');
  };

  await scraper.fetch_source_tokens(['a', 'b', 'a']);

  assert.deepEqual(fetched, [
    { recursive: false, token: 'a', options: { skipSyncedSweep: true } },
    { recursive: false, token: 'b', options: { skipSyncedSweep: true } },
  ]);
  assert.equal(navigationRewrites, 1);
  assert.equal(syncedSweeps, 1, 'A token batch must sweep reference_synced blocks exactly once, at the batch boundary');
  assert.deepEqual(events, ['nav', 'sweep'], 'The boundary sweep must run after the partial Base navigation, as a full fetch does');

  await scraper.fetch_source_tokens([]);
  assert.equal(syncedSweeps, 1, 'An empty token batch must not sweep');
  assert.equal(fs.existsSync(path.join(tempDir, 'existing.json')), true);
}

async function testFetchSourceTokensSweepsOnceAtBatchBoundary() {
  const larkDocScraper = require('./larkDocScraper');
  const tokenFetcher = require('./larkTokenFetcher.js');
  const originalFetchToken = tokenFetcher.prototype.fetchToken;
  const originalToken = tokenFetcher.prototype.token;
  tokenFetcher.prototype.fetchToken = async function fetchToken() {
    this.tenantAccessToken = 'tenant-token';
  };
  tokenFetcher.prototype.token = async () => 'tenant-token';

  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lark-batch-sweep-'));
  const warnings = [];
  const originalWarn = console.warn;
  console.warn = message => warnings.push(String(message));
  try {
    const scraper = new larkDocScraper('', '', 'none', tempDir);
    scraper.routingContext = { aliasesByToken: new Map([['alias-docx-token', 'rec-shared-1']]) };
    let syncedSweeps = 0;
    const originalSweep = scraper.__replace_reference_synced_blocks.bind(scraper);
    scraper.__replace_reference_synced_blocks = async () => {
      syncedSweeps++;
      return originalSweep();
    };

    // One dangling shared-alias synced block in the source dir, as in #1872,
    // plus a live synced block that must still be replaced at the boundary.
    fs.writeFileSync(path.join(tempDir, 'dangling.json'), JSON.stringify({
      obj_type: 'docx',
      token: 'dangling',
      title: 'Dangling alias embed',
      blocks: {
        items: [
          { block_id: 'blk-page', block_type: 1, children: ['blk-embed'] },
          {
            block_id: 'blk-embed',
            block_type: 50,
            parent_id: 'blk-page',
            reference_synced: { source_document_id: 'alias-docx-token', source_block_id: 'blk-src' },
          },
        ],
      },
    }));
    fs.writeFileSync(path.join(tempDir, 'live.json'), JSON.stringify({
      obj_type: 'docx',
      token: 'live',
      title: 'Live embed',
      blocks: {
        items: [
          { block_id: 'live-page', block_type: 1, children: ['live-embed'] },
          {
            block_id: 'live-embed',
            block_type: 50,
            parent_id: 'live-page',
            reference_synced: { source_document_id: 'live-docx-token', source_block_id: 'live-src' },
          },
        ],
      },
    }));
    scraper.__fetch_blocks = async node => {
      node.blocks = { items: [{ block_id: 'live-src', block_type: 2, parent_id: 'live-src-page', text: { elements: [] } }], counts: 1 };
    };
    const aliasWarnings = () => warnings.filter(message => message.includes('[shared-alias]'));

    // Three real fetch() calls, none of which may sweep on its own.
    await scraper.fetch_source_tokens(['token-a', 'token-b', 'token-c']);
    assert.equal(syncedSweeps, 1, 'fetch_source_tokens must sweep once for the whole batch');
    assert.equal(aliasWarnings().length, 1, 'A token batch must warn once per dangling block, not once per token');
    const live = JSON.parse(fs.readFileSync(path.join(tempDir, 'live.json'), 'utf8'));
    assert.equal(live.blocks.items.find(block => block.block_id === 'live-src')?.block_type, 2,
      'The boundary sweep must still replace live reference_synced blocks');

    // Single-token and full fetches keep the original one-sweep-per-fetch behavior.
    await scraper.fetch(false, 'token-d');
    assert.equal(syncedSweeps, 2, 'A direct fetch() must still sweep');
    await scraper.fetch(true);
    assert.equal(syncedSweeps, 3, 'A full fetch must still sweep');
    assert.equal(aliasWarnings().length, 1, 'Repeated sweeps of an already-handled block must stay quiet');
  } finally {
    console.warn = originalWarn;
    tokenFetcher.prototype.fetchToken = originalFetchToken;
    tokenFetcher.prototype.token = originalToken;
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

async function testFullWikiFetchHydratesBaseCanonicalSources() {
  const larkDocScraper = require('./larkDocScraper');
  const tokenFetcher = require('./larkTokenFetcher.js');
  const originalFetchToken = tokenFetcher.prototype.fetchToken;
  const originalToken = tokenFetcher.prototype.token;
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lark-doc-full-fetch-'));

  tokenFetcher.prototype.fetchToken = async function fetchToken() {
    this.tenantAccessToken = 'tenant-token';
  };
  tokenFetcher.prototype.token = async () => 'tenant-token';

  try {
    const scraper = new larkDocScraper('root-token', 'base-token:*', 'wiki', tempDir);
    scraper.__fetchFeishuJson = async () => ({
      code: 0,
      data: {
        node: {
          node_token: 'root-token',
          origin_node_token: 'root-token',
          obj_type: 'folder',
          title: 'Root',
          has_child: false,
        },
      },
    });
    scraper.__fetch_wiki_children = async node => {
      fs.writeFileSync(path.join(tempDir, 'root-token.json'), JSON.stringify(node));
    };
    let navigationOptions = null;
    scraper.__apply_base_navigation = async options => {
      navigationOptions = options;
    };

    await scraper.fetch(true);

    assert.deepEqual(navigationOptions, { hydrateLinkedDocs: true });
  } finally {
    tokenFetcher.prototype.fetchToken = originalFetchToken;
    tokenFetcher.prototype.token = originalToken;
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

async function testBaseNavigationCreatesRootWhenSourceCacheIsEmpty() {
  const larkDocScraper = require('./larkDocScraper');
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lark-doc-scraper-'));
  const scraper = new larkDocScraper('root-token', 'base-token:*', 'wiki', tempDir);
  scraper.use_all_base_tables = true;
  scraper.records = [
    {
      record_id: 'rec-source',
      base_table_id: 'tbl',
      base_table_name: 'Guides',
      base_record_index: 0,
      fields: {
        Docs: { text: 'Source Doc', link: 'https://zilliverse.feishu.cn/wiki/source-token' },
        Slug: 'source-doc',
        Status: 'Published',
        'Publish Targets': ['zilliz.saas'],
      },
    },
  ];
  scraper.base_tables = [{ table_id: 'tbl', name: 'Guides', index: 0 }];
  scraper.__fetch_base_doc_sources = async () => {};

  await scraper.__apply_base_navigation({ partialTables: true });

  const root = JSON.parse(fs.readFileSync(path.join(tempDir, 'root-token.json'), 'utf8'));
  assert.equal(root.node_token, 'root-token');
  assert.equal(root.has_child, true);
  assert.equal(root.children[0].node_token, 'base:tbl');
}

async function testChineseBaseNavigationUsesEnglishTableSlug() {
  const originalSite = process.env.ZDOC_SITE;
  process.env.ZDOC_SITE = 'zh-CN';
  delete require.cache[require.resolve('./guidesTableSlugs')];
  delete require.cache[require.resolve('./larkDocScraper')];
  const larkDocScraper = require('./larkDocScraper');
  const temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'lark-doc-scraper-'));
  const tempDir = path.join(temporaryRoot, 'guides-zh-CN');
  fs.mkdirSync(tempDir);
  const scraper = new larkDocScraper('root-token', 'base-token:*', 'wiki', tempDir);
  scraper.use_all_base_tables = true;
  scraper.records = [{
    record_id: 'rec-source',
    base_table_id: 'tbl-management',
    base_table_name: '运维指南',
    base_record_index: 0,
    fields: {
      Docs: { text: '文档', link: 'https://zilliverse.feishu.cn/wiki/source-token' },
      Slug: 'document',
      Status: 'Published',
      'Publish Targets': ['zilliz.saas'],
    },
  }];
  scraper.base_tables = [{ table_id: 'tbl-management', name: '运维指南', index: 0 }];
  try {
    await scraper.__apply_base_navigation({ partialTables: true });
    const root = JSON.parse(fs.readFileSync(path.join(tempDir, 'root-token.json'), 'utf8'));
    assert.equal(root.children[0].slug, 'management');
  } finally {
    if (originalSite === undefined) delete process.env.ZDOC_SITE;
    else process.env.ZDOC_SITE = originalSite;
    delete require.cache[require.resolve('./guidesTableSlugs')];
    delete require.cache[require.resolve('./larkDocScraper')];
    fs.rmSync(temporaryRoot, { recursive: true, force: true });
  }
}

async function testBaseNavigationUsesBaseRecordsWithoutFetchingEveryLinkedDoc() {
  const larkDocScraper = require('./larkDocScraper');
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lark-doc-scraper-'));
  const scraper = new larkDocScraper('root-token', 'base-token:*', 'wiki', tempDir);
  scraper.use_all_base_tables = true;
  scraper.records = [
    {
      record_id: 'rec-source',
      base_table_id: 'tbl',
      base_table_name: 'Guides',
      base_record_index: 0,
      fields: {
        Docs: { text: 'Source Doc', link: 'https://zilliverse.feishu.cn/wiki/source-token' },
        Slug: 'source-doc',
        Status: 'Published',
        'Publish Targets': ['zilliz.saas'],
      },
    },
  ];
  scraper.base_tables = [{ table_id: 'tbl', name: 'Guides', index: 0 }];
  let fetched = false;
  scraper.__fetch_base_doc_sources = async () => {
    fetched = true;
  };

  await scraper.__apply_base_navigation({ partialTables: true });

  assert.equal(fetched, false);
  const source = JSON.parse(fs.readFileSync(path.join(tempDir, 'source-token.json'), 'utf8'));
  assert.equal(source.node_token, 'source-token');
  assert.equal(source.base_nav_virtual, true);
  assert.equal(source.base_placement_type, 'canonical');
  assert.equal(source.base_chapter, null);
}

async function testBaseNavigationStampsRecordChapterWithoutSyntheticHatNodes() {
  const larkDocScraper = require('./larkDocScraper');
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lark-doc-scraper-chapter-'));
  try {
    const scraper = new larkDocScraper('root-token', 'base-token:*', 'wiki', tempDir);
    scraper.use_all_base_tables = true;
    scraper.records = [
      {
        record_id: 'rec-dev',
        base_table_id: 'tbl-vdb',
        base_table_name: 'Vector Database',
        base_record_index: 0,
        fields: {
          Docs: { text: 'Search & Query', link: 'https://zilliverse.feishu.cn/wiki/dev-token' },
          Slug: 'search-and-query',
          Chapter: 'Development',
          Status: 'Published',
          'Publish Targets': ['zilliz.saas'],
        },
      },
      {
        record_id: 'rec-mgmt',
        base_table_id: 'tbl-vdb',
        base_table_name: 'Vector Database',
        base_record_index: 1,
        fields: {
          Docs: { text: 'Clusters', link: 'https://zilliverse.feishu.cn/wiki/mgmt-token' },
          Slug: 'clusters',
          Chapter: { text: 'Management' },
          Status: 'Published',
          'Publish Targets': ['zilliz.saas'],
        },
      },
      {
        record_id: 'rec-plain',
        base_table_id: 'tbl-vdb',
        base_table_name: 'Vector Database',
        base_record_index: 2,
        fields: {
          Docs: { text: 'Overview', link: 'https://zilliverse.feishu.cn/wiki/plain-token' },
          Slug: 'overview',
          Status: 'Published',
          'Publish Targets': ['zilliz.saas'],
        },
      },
    ];
    scraper.base_tables = [{ table_id: 'tbl-vdb', name: 'Vector Database', index: 0 }];
    scraper.__fetch_base_doc_sources = async () => {};

    await scraper.__apply_base_navigation({ partialTables: true });

    const table = JSON.parse(fs.readFileSync(path.join(tempDir, 'base_tbl-vdb.json'), 'utf8'));
    assert.deepEqual(table.children.map(child => [child.node_token, child.base_chapter]), [
      ['dev-token', 'Development'],
      ['mgmt-token', 'Management'],
      ['plain-token', null],
    ]);
    const devSource = JSON.parse(fs.readFileSync(path.join(tempDir, 'dev-token.json'), 'utf8'));
    assert.equal(devSource.parent_node_token, 'base:tbl-vdb');
    assert.equal(devSource.base_chapter, 'Development');
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

async function testBaseDocHydrationRefetchesVirtualCanonicalSources() {
  const larkDocScraper = require('./larkDocScraper');
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lark-doc-scraper-'));
  const scraper = new larkDocScraper('root-token', 'base-token:*', 'wiki', tempDir);
  scraper.records = [{
    record_id: 'rec-source',
    fields: { Docs: { text: 'Source Doc', link: 'https://zilliverse.feishu.cn/wiki/source-token' }, Progress: 'Draft' },
  }];
  fs.writeFileSync(path.join(tempDir, 'source-token.json'), JSON.stringify({
    node_token: 'source-token',
    origin_node_token: 'source-token',
    base_nav_virtual: true,
    base_placement_type: 'canonical',
  }));
  let metadataFetches = 0;
  scraper.__fetchFeishuJson = async () => {
    metadataFetches += 1;
    return { code: 0, data: { node: { node_token: 'source-token', origin_node_token: 'source-token', obj_type: 'docx', title: 'Source Doc' } } };
  };
  scraper.__slugify = async () => 'source-doc';
  scraper.__fetch_blocks = async node => {
    node.blocks = { items: [{ block_id: 'page', block_type: 1 }, { block_id: 'body', block_type: 2 }] };
  };

  await scraper.__fetch_base_doc_sources();

  const source = JSON.parse(fs.readFileSync(path.join(tempDir, 'source-token.json'), 'utf8'));
  assert.equal(metadataFetches, 1);
  assert.equal(source.base_nav_virtual, undefined);
  assert.equal(source.blocks.items.length, 2);
}

async function testBaseDocHydrationSkipsCanonicalWithEmptyProgress() {
  const larkDocScraper = require('./larkDocScraper');
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lark-doc-scraper-'));
  const scraper = new larkDocScraper('root-token', 'base-token:*', 'wiki', tempDir);
  scraper.records = [{
    record_id: 'rec-hidden',
    fields: {
      Docs: { text: 'Hidden Doc', link: 'https://zilliverse.feishu.cn/wiki/hidden-token' },
      Progress: '',
      'Placement Type': 'canonical',
    },
  }];
  let metadataFetches = 0;
  scraper.__fetchFeishuJson = async () => {
    metadataFetches += 1;
    return { code: 0, data: {} };
  };

  await scraper.__fetch_base_doc_sources();

  assert.equal(metadataFetches, 0);
}

async function testFetchWikiNodeMetadataResolvesShortcutRevisionFields() {
  const larkDocScraper = require('./larkDocScraper');
  const scraper = new larkDocScraper('root-token', 'base-token:*', 'wiki', '/tmp');
  scraper.token = 'tenant-token';
  const fetched = [];

  scraper.__fetchFeishuJson = async (url) => {
    fetched.push(url);
    if (url.includes('/docx/v1/documents/')) {
      const documentId = decodeURIComponent(url.split('/documents/')[1]);
      return {
        code: 0,
        data: { document: { document_id: documentId, revision_id: documentId === 'raw-docx-token' ? 11 : 22 } },
      };
    }
    if (url.includes('shortcut-token')) {
      return {
        code: 0,
        data: {
          node: {
            node_token: 'shortcut-token',
            node_type: 'shortcut',
            origin_node_token: 'origin-token',
            obj_type: 'docx',
          },
        },
      };
    }
    if (url.includes('raw-docx-token')) {
      return {
        code: 0,
        data: {
          node: {
            node_token: 'wiki-for-docx-token',
            node_type: 'origin',
            obj_token: 'raw-docx-token',
            obj_type: 'docx',
            title: 'Docx Source',
            obj_edit_time: '1800000001',
          },
        },
      };
    }
    return {
      code: 0,
      data: {
        node: {
          node_token: 'origin-token',
          node_type: 'origin',
          obj_token: 'docx-token',
          obj_type: 'docx',
          title: 'Source',
          obj_edit_time: '1800000000',
        },
      },
    };
  };

  const metadata = await scraper.fetch_wiki_node_metadata([
    {
      record_id: 'rec-source',
      base_table_id: 'tbl',
      base_table_name: 'Guides',
      fields: {
        Docs: { text: 'Source', link: 'https://zilliverse.feishu.cn/wiki/shortcut-token' },
        Slug: 'source',
        Progress: 'Draft',
        'Placement Type': 'canonical',
      },
    },
    {
      record_id: 'rec-docx',
      base_table_id: 'tbl',
      base_table_name: 'Guides',
      fields: {
        Docs: { text: 'Docx Source', link: 'https://zilliverse.feishu.cn/docx/raw-docx-token' },
        Slug: 'docx-source',
        Progress: 'Draft',
        'Placement Type': 'canonical',
      },
    },
  ]);

  assert.equal(fetched.length, 5);
  assert.equal(fetched.some(url => url.includes('raw-docx-token') && url.includes('obj_type=docx')), true);
  assert.equal(metadata.get('shortcut-token').node_token, 'origin-token');
  assert.equal(metadata.get('shortcut-token').requested_node_token, 'shortcut-token');
  assert.equal(metadata.get('shortcut-token').obj_edit_time, '1800000000');
  assert.equal(metadata.get('shortcut-token').revision_id, '22');
  assert.equal(metadata.get('raw-docx-token').obj_type, 'docx');
  assert.equal(metadata.get('raw-docx-token').revision_id, '11');
}

async function testFetchBlocksPinsRevisionAndRetriesWholeDocument() {
  const larkDocScraper = require('./larkDocScraper');
  const scraper = new larkDocScraper('', '', 'wiki', '/tmp');
  scraper.token = 'tenant-token';
  scraper.__wait = async () => {};
  scraper.nodeMetadataByToken = new Map([['wiki-token', { obj_token: 'docx-token', revision_id: 'old' }]]);
  const urls = [];
  let metadataCalls = 0;

  scraper.__fetchFeishuJson = async (url) => {
    urls.push(url);
    if (!url.includes('/blocks?')) {
      metadataCalls += 1;
      return { code: 0, data: { document: { document_id: 'docx-token', revision_id: metadataCalls === 1 ? 7 : 8 } } };
    }
    const parsed = new URL(url, 'https://example.test');
    const revision = parsed.searchParams.get('document_revision_id');
    const page = parsed.searchParams.get('page_token');
    if (revision === '7' && page === null) {
      return { code: 0, data: { items: [{ block_id: 'stale-page' }], has_more: true, page_token: 'next' } };
    }
    if (revision === '7' && page === 'next') return { code: 1770021, msg: 'too old document' };
    if (revision === '8' && page === null) {
      return { code: 0, data: { items: [{ block_id: 'fresh-page-1' }], has_more: true, page_token: 'next' } };
    }
    return { code: 0, data: { items: [{ block_id: 'fresh-page-2' }], has_more: false } };
  };

  const node = { obj_type: 'docx', obj_token: 'docx-token' };
  await scraper.__fetch_blocks(node);

  assert.equal(metadataCalls, 2);
  assert.equal(node.revision_id, '8');
  assert.equal(scraper.nodeMetadataByToken.get('wiki-token').revision_id, '8');
  assert.deepEqual(node.blocks.items.map(item => item.block_id), ['fresh-page-1', 'fresh-page-2']);
  assert.equal(urls.filter(url => url.includes('/blocks?document_revision_id=7')).length, 2);
  assert.equal(urls.filter(url => url.includes('/blocks?document_revision_id=8')).length, 2);
  assert.equal(urls.some(url => url.includes('document_revision_id=8&page_token=next')), true);
}

async function testFetchWikiNodeUsesEndpointSpecificLimiter() {
  const originalWikiNodeMinTime = process.env.FEISHU_WIKI_NODE_MIN_TIME_MS;
  process.env.FEISHU_WIKI_NODE_MIN_TIME_MS = '20';
  delete require.cache[require.resolve('./larkDocScraper')];
  const larkDocScraper = require('./larkDocScraper');
  const scraper = new larkDocScraper('root-token', 'base-token:*', 'wiki', '/tmp');
  scraper.token = 'tenant-token';

  const callTimes = [];
  scraper.__fetchFeishuJson = async () => {
    callTimes.push(Date.now());
    const index = callTimes.length;
    return {
      code: 0,
      data: {
        node: {
          node_token: `node-${index}`,
          node_type: 'origin',
          obj_token: `sheet-${index}`,
          obj_type: 'sheet',
          title: `Source ${index}`,
          obj_edit_time: '1800000000',
        },
      },
    };
  };

  try {
    await scraper.fetch_wiki_node_metadata([
      {
        record_id: 'rec-a',
        fields: {
          Docs: { text: 'A', link: 'https://zilliverse.feishu.cn/wiki/a-token' },
          Slug: 'a',
          Progress: 'Draft',
          'Placement Type': 'canonical',
        },
      },
      {
        record_id: 'rec-b',
        fields: {
          Docs: { text: 'B', link: 'https://zilliverse.feishu.cn/wiki/b-token' },
          Slug: 'b',
          Progress: 'Draft',
          'Placement Type': 'canonical',
        },
      },
    ]);

    assert.equal(callTimes.length, 2);
    assert.ok(callTimes[1] - callTimes[0] >= 15, `second get_node call started after ${callTimes[1] - callTimes[0]}ms`);
  } finally {
    if (originalWikiNodeMinTime === undefined) {
      delete process.env.FEISHU_WIKI_NODE_MIN_TIME_MS;
    } else {
      process.env.FEISHU_WIKI_NODE_MIN_TIME_MS = originalWikiNodeMinTime;
    }
    delete require.cache[require.resolve('./larkDocScraper')];
  }
}

async function testBaseScanProgressLogsTablesAndRecords() {
  const larkDocScraper = require('./larkDocScraper');
  const tokenFetcher = require('./larkTokenFetcher.js');
  const scraper = new larkDocScraper('root-token', 'base-token:*', 'wiki', '/tmp');
  const logs = [];
  const originalLog = console.log;
  const originalFetchToken = tokenFetcher.prototype.fetchToken;
  const originalToken = tokenFetcher.prototype.token;
  console.log = (message) => logs.push(String(message));
  tokenFetcher.prototype.fetchToken = async function fetchToken() {
    this.tenantAccessToken = 'tenant-token';
  };
  tokenFetcher.prototype.token = async () => 'tenant-token';

  scraper.__base_tables = async (_token, _tableFilter, progressLabel) => {
    assert.equal(progressLabel, '[incremental-fetch] Base scan');
    return [{ table_id: 'tbl-a', name: 'Guides', index: 0 }];
  };
  scraper.__base_records = async (_token, table, progressLabel) => {
    assert.equal(table.table_id, 'tbl-a');
    assert.equal(progressLabel, '[incremental-fetch] Base scan');
    return [{
      record_id: 'rec-a',
      base_table_id: table.table_id,
      base_table_name: table.name,
      base_table_index: table.index,
      base_record_index: 0,
      fields: {
        Docs: { text: 'Doc A', link: 'https://zilliverse.feishu.cn/wiki/doc-a-token' },
        Slug: 'doc-a',
        Parent: [],
        'Seq. ID': '1',
      },
    }];
  };

  try {
    await scraper.__base({ progressLabel: '[incremental-fetch] Base scan' });

    assert.match(logs.join('\n'), /scanning Base tables/);
    assert.match(logs.join('\n'), /scanning table 1\/1 \(Guides\)/);
    assert.match(logs.join('\n'), /loaded 1 Base record\(s\)/);
  } finally {
    console.log = originalLog;
    tokenFetcher.prototype.fetchToken = originalFetchToken;
    tokenFetcher.prototype.token = originalToken;
  }
}

async function testWikiMetadataProgressLogsResolutionCounts() {
  const larkDocScraper = require('./larkDocScraper');
  const scraper = new larkDocScraper('root-token', 'base-token:*', 'wiki', '/tmp');
  scraper.token = 'tenant-token';
  const logs = [];
  const originalLog = console.log;
  console.log = (message) => logs.push(String(message));

  scraper.__fetchFeishuJson = async () => ({
    code: 0,
    data: {
      node: {
        node_token: 'node-token',
        node_type: 'origin',
        obj_token: 'docx-token',
        obj_type: 'sheet',
        title: 'Source',
      },
    },
  });

  try {
    await scraper.fetch_wiki_node_metadata([
      {
        record_id: 'rec-a',
        fields: {
          Docs: { text: 'A', link: 'https://zilliverse.feishu.cn/wiki/a-token' },
          Slug: 'a',
          Progress: 'Draft',
          'Placement Type': 'canonical',
        },
      },
      {
        record_id: 'rec-b',
        fields: {
          Docs: { text: 'B', link: 'https://zilliverse.feishu.cn/wiki/b-token' },
          Slug: 'b',
          Progress: 'Draft',
          'Placement Type': 'canonical',
        },
      },
    ], {
      progressLabel: '[incremental-fetch] Wiki metadata',
      progressEvery: 1,
    });

    assert.match(logs.join('\n'), /resolving 2 wiki node\(s\)/);
    assert.match(logs.join('\n'), /resolved 1\/2 wiki node\(s\)/);
    assert.match(logs.join('\n'), /resolved 2\/2 wiki node\(s\)/);
  } finally {
    console.log = originalLog;
  }
}

async function testIncrementalSourceFetchWritesCandidateFromRetainedScan() {
  const originalLoad = Module._load;
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lark-candidate-'));
  const sourceDir = path.join(tempDir, 'sources');
  const candidatePath = path.join(tempDir, 'candidate.json');
  const records = [{ record_id: 'rec-a', fields: { Docs: { text: 'A', link: 'https://example.feishu.cn/wiki/doc-a' }, Slug: 'a', 'Placement Type': 'canonical' } }];
  const metadata = new Map([['doc-a', { node_token: 'node-a', obj_token: 'doc-a', revision_id: 'rev-1' }]]);
  let baseCalls = 0;
  let metadataCalls = 0;
  let candidateInput = null;
  let writtenCandidate = null;
  let action = null;

  class FakeScraper {
    constructor() { this.base_app_token = 'base-token'; this.records = null; }
    async __base() { baseCalls += 1; this.records = records; }
    async fetch_wiki_node_metadata(inputRecords) { metadataCalls += 1; assert.equal(inputRecords, records); return metadata; }
    async fetch_source_tokens(tokens) {
      assert.deepEqual(tokens, ['doc-a']);
      fs.mkdirSync(sourceDir, { recursive: true });
      fs.writeFileSync(path.join(sourceDir, 'root-token.json'), JSON.stringify({ node_token: 'root-token', children: [{ node_token: 'doc-a' }] }));
      fs.writeFileSync(path.join(sourceDir, 'doc-a.json'), JSON.stringify({
        node_token: 'doc-a',
        title: 'A',
        blocks: { items: [{ block_id: 'page', block_type: 1 }, { block_id: 'body', block_type: 2 }] },
      }));
    }
  }
  class FakeUtils {}

  Module._load = function patchedLoad(request, parent, isMain) {
    if (parent?.filename?.endsWith('/packages/docs-tooling/src/lark/index.js')) {
      if (request === './larkDocScraper.js') return FakeScraper;
      if (request === './larkUtils.js') return FakeUtils;
      if (request === './incrementalFetchPlanner') return {
        planIncrementalFetch(input) {
          assert.equal(input.records, records);
          assert.equal(input.currentNodeMetadataByToken, metadata);
          return { manual: 'guides', mode: 'incremental', expanded_tokens: ['doc-a'], removed_records: [] };
        },
        writeIncrementalFetchPlanReports() { return { markdownPath: path.join(tempDir, 'plan.md') }; },
      };
      if (request === './sourceSnapshot') return {
        readSnapshot() { return null; },
        createSourceSnapshot(input) {
          candidateInput = input;
          return {
            schema_version: 2,
            manual: 'guides',
            build_env: 'uat',
            records: [
              {
                placement_type: 'canonical',
                doc_token: 'doc-a',
                source_file: 'doc-a.json',
              },
            ],
          };
        },
        validateCandidateSnapshot(candidate) { assert.equal(candidate.manual, 'guides'); },
        writeSnapshot(file, candidate) { writtenCandidate = { file, candidate }; },
      };
    }
    return originalLoad.apply(this, arguments);
  };

  try {
    delete require.cache[require.resolve('./index')];
    const plugin = require('./index')(null, {
      guides: {
        root: 'root-token', base: 'base-token:*', sourceType: 'wiki', displayedSidebar: [],
        docSourceDir: sourceDir, targets: {},
      },
    });
    const command = { option() { return this; }, action(callback) { action = callback; return this; } };
    plugin.extendCli({ command() { return command; } });
    await action({ manual: 'guides', sourceOnly: true, incremental: true, buildEnv: 'uat', snapshotCandidatePath: candidatePath });

    assert.equal(baseCalls, 1);
    assert.equal(metadataCalls, 1);
    assert.equal(candidateInput.records, records);
    assert.equal(candidateInput.nodeMetadataByToken, metadata);
    assert.equal(candidateInput.docSourceDir, sourceDir);
    assert.equal(candidateInput.baseAppToken, 'base-token');
    assert.equal(writtenCandidate.file, candidatePath);
    assert.equal(writtenCandidate.candidate.manual, 'guides');
    assert.equal(writtenCandidate.candidate.records[0].source_file, 'doc-a.json');
  } finally {
    Module._load = originalLoad;
    delete require.cache[require.resolve('./index')];
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

async function testDriveIncrementalRefreshesSourcesBeforePlanningRenderDelta() {
  const originalLoad = Module._load;
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lark-drive-incremental-'));
  const sourceDir = path.join(tempDir, 'sources');
  const records = [{
    record_id: 'rec-a',
    fields: { Docs: { text: 'A', link: 'https://example.feishu.cn/docx/doc-a' } },
  }];
  let fetchCalls = 0;
  let planCalls = 0;
  let action = null;

  class FakeScraper {
    constructor() { this.base_app_token = 'base-token'; this.records = null; }
    async fetch(recursive) {
      fetchCalls += 1;
      assert.equal(recursive, true);
      this.records = records;
      fs.mkdirSync(sourceDir, { recursive: true });
      fs.writeFileSync(path.join(sourceDir, 'doc-a.json'), JSON.stringify({
        token: 'doc-a', type: 'docx', name: 'A', blocks: { items: [{ block_type: 1 }] },
      }));
    }
  }
  class FakeUtils {}

  Module._load = function patchedLoad(request, parent, isMain) {
    if (parent?.filename?.endsWith('/packages/docs-tooling/src/lark/index.js')) {
      if (request === './larkDocScraper.js') return FakeScraper;
      if (request === './larkUtils.js') return FakeUtils;
      if (request === './incrementalFetchPlanner') return {
        planIncrementalFetch(input) {
          planCalls += 1;
          assert.equal(fs.existsSync(path.join(sourceDir, 'doc-a.json')), true);
          assert.equal(input.records, records);
          return { manual: 'pymilvus30', mode: 'incremental', expanded_tokens: ['doc-a'], removed_records: [] };
        },
        writeIncrementalFetchPlanReports() { return { markdownPath: path.join(tempDir, 'plan.md') }; },
      };
      if (request === './sourceSnapshot') return {
        readSnapshot() { return { schema_version: 2, manual: 'pymilvus30', records: [] }; },
        createSourceSnapshot() { throw new Error('candidate snapshot should not be written'); },
        validateCandidateSnapshot() {},
        writeSnapshot() {},
      };
      if (request === './sourceCompleteness') return {
        validateSourceCompleteness() { throw new Error('refreshed Drive sources must not validate the stale cache'); },
        assertSourceCompleteness() {},
      };
    }
    return originalLoad.apply(this, arguments);
  };

  try {
    delete require.cache[require.resolve('./index')];
    const plugin = require('./index')(null, {
      pymilvus30: {
        root: 'root-token', base: 'base-token', sourceType: 'drive', displayedSidebar: [],
        docSourceDir: sourceDir, targets: {},
      },
    });
    const command = { option() { return this; }, action(callback) { action = callback; return this; } };
    plugin.extendCli({ command() { return command; } });
    await action({ manual: 'pymilvus30', sourceOnly: true, incremental: true, buildEnv: 'uat' });

    assert.equal(fetchCalls, 1);
    assert.equal(planCalls, 1);
  } finally {
    Module._load = originalLoad;
    delete require.cache[require.resolve('./index')];
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

async function testDriveFallbackIncrementalRebuildsCompleteOutput() {
  const originalLoad = Module._load;
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lark-drive-fallback-render-'));
  const sourceDir = path.join(tempDir, 'sources');
  const fallbackDir = path.join(tempDir, 'fallback');
  const outputDir = path.join(tempDir, 'output');
  const sidebarPath = path.join(tempDir, 'generated', 'python.sidebar.js');
  const calls = [];
  let action = null;

  fs.mkdirSync(fallbackDir, { recursive: true });

  class FakeScraper {
    constructor() { this.base_app_token = 'base-token'; this.records = []; }
    async fetch(recursive) {
      assert.equal(recursive, true);
      fs.mkdirSync(sourceDir, { recursive: true });
      fs.writeFileSync(path.join(sourceDir, 'root.json'), JSON.stringify({
        token: 'root-token', name: 'Root', children: [{ token: 'fallback-doc' }],
      }));
      fs.writeFileSync(path.join(sourceDir, 'fallback-doc.json'), JSON.stringify({
        token: 'fallback-doc', parent_token: 'root-token', type: 'docx', name: 'Fallback doc',
        blocks: { items: [] },
      }));
    }
  }
  class FakeDriveWriter {
    async write_docs(target, token) { calls.push(['write_docs', target, token]); }
    async write_subtree(target, token) { calls.push(['write_subtree', target, token]); }
    async generate_sidebar(target, contentRoot) {
      calls.push(['generate_sidebar', target, contentRoot]);
      return [];
    }
    destroy() {}
  }
  class FakeUtils {
    fetch_fallback_sources(target, fallback, type, root) { calls.push(['fallback', target, fallback, type, root]); }
    pre_process_file_paths(target, preserved) { calls.push(['pre_process', target, preserved]); }
    post_process_file_paths(target) { calls.push(['post_process', target]); }
  }

  Module._load = function patchedLoad(request, parent, isMain) {
    if (parent?.filename?.endsWith('/packages/docs-tooling/src/lark/index.js')) {
      if (request === './larkDocScraper.js') return FakeScraper;
      if (request === './larkDriveWriter.js') return FakeDriveWriter;
      if (request === './larkUtils.js') return FakeUtils;
      if (request === './incrementalReconciliation') return { cleanupRemovedIncrementalRecords() { calls.push(['cleanup_removed']); } };
      if (request === './incrementalFetchPlanner') return {
        planIncrementalFetch() { return { manual: 'pymilvus30', mode: 'incremental', expanded_tokens: [], removed_records: [] }; },
        writeIncrementalFetchPlanReports() { return { markdownPath: path.join(tempDir, 'plan.md') }; },
      };
      if (request === './sourceSnapshot') return {
        readSnapshot() { return { schema_version: 2, manual: 'pymilvus30', records: [] }; },
        createSourceSnapshot() { throw new Error('candidate snapshot should not be written'); },
        validateCandidateSnapshot() {},
        writeSnapshot() {},
      };
      if (request === './sourceCompleteness') return {
        validateSourceCompleteness() { throw new Error('fresh Drive sources must not validate the stale cache'); },
        assertSourceCompleteness() {},
      };
    }
    return originalLoad.apply(this, arguments);
  };

  try {
    delete require.cache[require.resolve('./index')];
    const plugin = require('./index')(null, {
      pymilvus30: {
        root: 'root-token', base: 'base-token', sourceType: 'drive', displayedSidebar: [],
        docSourceDir: sourceDir, fallbackSourceDir: fallbackDir, sidebarPath,
        targets: { zilliz: { outputDir, imageDir: path.join(tempDir, 'images') } },
      },
    });
    const command = { option() { return this; }, action(callback) { action = callback; return this; } };
    plugin.extendCli({ command() { return command; } });
    await action({
      manual: 'pymilvus30', pubTarget: 'zilliz', incremental: true, buildEnv: 'uat',
      skipLinkValidation: true,
    });

    assert.deepEqual(calls.filter(([name]) => name === 'write_subtree'), []);
    assert.deepEqual(calls.find(([name]) => name === 'pre_process'), ['pre_process', outputDir, []]);
    assert.deepEqual(calls.find(([name]) => name === 'write_docs'), ['write_docs', outputDir, 'root-token']);
    assert.deepEqual(calls.find(([name]) => name === 'generate_sidebar'), ['generate_sidebar', outputDir, outputDir.split('/')[0]]);
    assert.deepEqual(calls.find(([name]) => name === 'post_process'), ['post_process', outputDir]);
    assert.equal(fs.existsSync(sidebarPath), true);
  } finally {
    Module._load = originalLoad;
    delete require.cache[require.resolve('./index')];
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

async function testDriveIncrementalEnforcesMaterializedRenderBoundary() {
  const originalLoad = Module._load;
  const originalWarn = console.warn;
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lark-drive-render-scope-'));
  const sourceDir = path.join(tempDir, 'sources');
  const outputDir = path.join(tempDir, 'output');
  const writtenTokens = [];
  const warnings = [];
  const plan = {
    manual: 'pymilvus30',
    mode: 'incremental',
    expanded_tokens: ['present-token', 'missing-token'],
    changed_tokens: [],
    removed_records: [],
    reasons_by_token: {
      'missing-token': ['outgoing reference from source-token'],
    },
  };
  let writerFailureToken = null;
  let writeMalformedSource = false;
  let invalidSourceType = null;
  let omitDocumentBlocks = false;
  let omitFolderChildren = false;
  let action = null;

  class FakeScraper {
    constructor() { this.base_app_token = 'base-token'; this.records = []; }
    async fetch(recursive) {
      assert.equal(recursive, true);
      fs.mkdirSync(sourceDir, { recursive: true });
      const rootSource = { token: 'root-token', name: 'Root', children: [{ token: 'present-token' }] };
      if (omitFolderChildren) delete rootSource.children;
      fs.writeFileSync(path.join(sourceDir, 'root.json'), JSON.stringify(rootSource));
      const presentA = {
        token: 'present-token', parent_token: 'root-token', type: invalidSourceType || 'docx', name: 'Present A', blocks: { items: [] },
      };
      const presentB = {
        token: 'present-token', parent_token: 'root-token', type: invalidSourceType || 'docx', name: 'Present B', blocks: { items: [] },
      };
      if (omitDocumentBlocks) {
        delete presentA.blocks;
        delete presentB.blocks;
      }
      fs.writeFileSync(path.join(sourceDir, 'present-placement-a.json'), JSON.stringify(presentA));
      fs.writeFileSync(path.join(sourceDir, 'present-placement-b.json'), JSON.stringify(presentB));
      if (writeMalformedSource) {
        fs.writeFileSync(path.join(sourceDir, 'malformed-source.json'), '{invalid');
      }
    }
  }
  class FakeDriveWriter {
    async write_subtree(_targetDir, token) {
      writtenTokens.push(token);
      if (token === writerFailureToken) throw new Error(`materialized writer failure: ${token}`);
    }
    destroy() {}
  }
  class FakeUtils {
    post_process_file_paths() {}
  }

  Module._load = function patchedLoad(request, parent, isMain) {
    if (parent?.filename?.endsWith('/packages/docs-tooling/src/lark/index.js')) {
      if (request === './larkDocScraper.js') return FakeScraper;
      if (request === './larkDriveWriter.js') return FakeDriveWriter;
      if (request === './larkUtils.js') return FakeUtils;
      if (request === './incrementalReconciliation') return { cleanupRemovedIncrementalRecords() {} };
      if (request === './incrementalFetchPlanner') return {
        planIncrementalFetch() { return plan; },
        writeIncrementalFetchPlanReports() { return { markdownPath: path.join(tempDir, 'plan.md') }; },
      };
      if (request === './sourceSnapshot') return {
        readSnapshot() { return { schema_version: 2, manual: 'pymilvus30', records: [] }; },
        createSourceSnapshot() { throw new Error('candidate snapshot should not be written'); },
        validateCandidateSnapshot() {},
        writeSnapshot() {},
      };
      if (request === './sourceCompleteness') return {
        validateSourceCompleteness() { throw new Error('fresh Drive sources must not validate the stale cache'); },
        assertSourceCompleteness() {},
      };
    }
    return originalLoad.apply(this, arguments);
  };
  console.warn = message => warnings.push(message);

  try {
    delete require.cache[require.resolve('./index')];
    const plugin = require('./index')(null, {
      pymilvus30: {
        root: 'root-token', base: 'base-token', sourceType: 'drive', displayedSidebar: [],
        docSourceDir: sourceDir,
        targets: { zilliz: { outputDir, imageDir: path.join(tempDir, 'images'), preserveOutput: true } },
      },
    });
    const command = { option() { return this; }, action(callback) { action = callback; return this; } };
    plugin.extendCli({ command() { return command; } });
    await action({
      manual: 'pymilvus30', pubTarget: 'zilliz', incremental: true, buildEnv: 'uat',
      skipSidebar: true, skipLinkValidation: true,
    });

    assert.deepEqual(writtenTokens, ['present-token']);
    assert.deepEqual(warnings, [
      '[incremental-fetch] Skipping unmaterialized Drive token missing-token: outgoing reference from source-token',
    ]);

    writtenTokens.length = 0;
    warnings.length = 0;
    writerFailureToken = 'present-token';
    await assert.rejects(
      () => action({
        manual: 'pymilvus30', pubTarget: 'zilliz', incremental: true, buildEnv: 'uat',
        skipSidebar: true, skipLinkValidation: true,
      }),
      /materialized writer failure: present-token/
    );
    assert.deepEqual(writtenTokens, ['present-token']);

    writtenTokens.length = 0;
    warnings.length = 0;
    writerFailureToken = null;
    plan.changed_tokens = ['missing-token'];
    await assert.rejects(
      () => action({
        manual: 'pymilvus30', pubTarget: 'zilliz', incremental: true, buildEnv: 'uat',
        skipSidebar: true, skipLinkValidation: true,
      }),
      /Cannot render changed Drive token missing-token because it is absent from the completed source cache/
    );
    assert.deepEqual(writtenTokens, []);

    plan.changed_tokens = [];
    plan.reasons_by_token = {};
    await assert.rejects(
      () => action({
        manual: 'pymilvus30', pubTarget: 'zilliz', incremental: true, buildEnv: 'uat',
        skipSidebar: true, skipLinkValidation: true,
      }),
      /Cannot skip unmaterialized Drive token missing-token because it is not a reference-only expansion/
    );

    plan.reasons_by_token = { 'missing-token': ['outgoing reference from source-token'] };
    writeMalformedSource = true;
    await assert.rejects(
      () => action({
        manual: 'pymilvus30', pubTarget: 'zilliz', incremental: true, buildEnv: 'uat',
        skipSidebar: true, skipLinkValidation: true,
      }),
      /Cannot parse Drive source malformed-source\.json:/
    );

    writeMalformedSource = false;
    invalidSourceType = 'unknown';
    await assert.rejects(
      () => action({
        manual: 'pymilvus30', pubTarget: 'zilliz', incremental: true, buildEnv: 'uat',
        skipSidebar: true, skipLinkValidation: true,
      }),
      /Cannot classify Drive source present-placement-a\.json: unsupported type unknown/
    );

    invalidSourceType = null;
    omitDocumentBlocks = true;
    await assert.rejects(
      () => action({
        manual: 'pymilvus30', pubTarget: 'zilliz', incremental: true, buildEnv: 'uat',
        skipSidebar: true, skipLinkValidation: true,
      }),
      /Cannot classify Drive source present-placement-a\.json: docx source requires blocks\.items/
    );

    omitDocumentBlocks = false;
    omitFolderChildren = true;
    await assert.rejects(
      () => action({
        manual: 'pymilvus30', pubTarget: 'zilliz', incremental: true, buildEnv: 'uat',
        skipSidebar: true, skipLinkValidation: true,
      }),
      /Cannot classify Drive source root\.json: folder source requires children/
    );
  } finally {
    console.warn = originalWarn;
    Module._load = originalLoad;
    delete require.cache[require.resolve('./index')];
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

async function testDriveBaseFolderRoutesReachTheRealWriter() {
  const Scraper = require('./larkDocScraper');
  const Writer = require('./larkDriveWriter');
  const TokenFetcher = require('./larkTokenFetcher');
  const originalFetchToken = TokenFetcher.prototype.fetchToken;
  const originalToken = TokenFetcher.prototype.token;
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lark-drive-base-writer-'));
  TokenFetcher.prototype.fetchToken = async () => {};
  TokenFetcher.prototype.token = async () => 'fixture-token';
  try {
    for (const manual of ['go', 'python', 'java', 'node', 'cli', 'cpp']) {
      const sourceDir = path.join(tempDir, manual, 'sources');
      const outputDir = path.join(tempDir, manual, 'output');
      fs.mkdirSync(sourceDir, { recursive: true });
      fs.mkdirSync(outputDir, { recursive: true });
      const records = [
        { record_id: 'root-record', fields: { Docs: { text: 'Root', link: 'https://zilliverse.feishu.cn/drive/folder/root' }, Slug: 'root', Progress: 'Published', Targets: ['Zilliz'] } },
        { record_id: 'folder-record', fields: { Docs: { text: 'Collections', link: 'https://zilliverse.feishu.cn/drive/folder/collection-folder' }, Slug: 'collections', Parent: [{ record_ids: ['root-record'] }], Progress: 'Published', Targets: ['Zilliz'] } },
        { record_id: 'doc-record', fields: { Docs: { text: 'Create', link: 'https://zilliverse.feishu.cn/docx/create-doc' }, Slug: 'create', Parent: [{ record_ids: ['folder-record'] }], Progress: 'Published', Targets: ['Zilliz'] } },
      ];
      const scraper = new Scraper('root', 'base:table', 'drive', sourceDir);
      scraper.__base_tables = async () => [{ table_id: 'table', name: 'Reference' }];
      scraper.__base_records = async () => structuredClone(records);
      scraper.docs = { token: 'root', name: 'Root', type: 'folder' };
      scraper.__fetchFeishuJson = async url => {
        const folder = new URLSearchParams(url.split('?')[1]).get('folder_token');
        assert.ok(['root', 'collection-folder'].includes(folder), url);
        return { code: 0, data: { files: folder === 'root'
          ? [{ token: 'collection-folder', name: 'Collections', type: 'folder', parent_token: 'root' }]
          : [{ token: 'create-doc', name: 'Create', type: 'docx', parent_token: 'collection-folder' }] } };
      };
      scraper.__fetch_blocks = async node => {
        node.blocks = { items: [
          { block_id: 'page', block_type: 1, children: ['text'], page: { elements: [{ text_run: { content: 'Create', text_element_style: {} } }] } },
          { block_id: 'text', block_type: 2, parent_id: 'page', text: { elements: [{ text_run: { content: 'Reference fixture body.', text_element_style: {} } }] } },
        ] };
      };
      await scraper.__base();
      await scraper.__fetch_drive_children('root', null, true);
      const writer = new Writer('root', 'base:table', `${manual}Sidebar`, sourceDir, path.join(tempDir, 'images'), 'zilliz', true, false, manual);
      writer.records = records;
      try {
        // Keep real traversal/path construction: mocked slugs or a mocked writer missed WP9's regression.
        await writer.write_docs(outputDir, 'root');
      } finally {
        writer.destroy();
      }
      assert.equal(scraper.slugs['collection-folder'].parent_token, 'root');
      assert.equal(scraper.slugs['create-doc'].parent_token, 'collection-folder');
      assert.match(fs.readFileSync(path.join(outputDir, 'collections', 'create.md'), 'utf8'), /Reference fixture body\./);
    }
  } finally {
    TokenFetcher.prototype.fetchToken = originalFetchToken;
    TokenFetcher.prototype.token = originalToken;
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

async function testGuidesSourceReplacementOutsideWikiFailsClosed() {
  const Scraper = require('./larkDocScraper');
  const TokenFetcher = require('./larkTokenFetcher');
  const { createSourceSnapshot } = require('./sourceSnapshot');
  const { assertSourceCompleteness } = require('./sourceCompleteness');
  const originalFetchToken = TokenFetcher.prototype.fetchToken;
  const originalToken = TokenFetcher.prototype.token;
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lark-guides-source-replacement-'));
  TokenFetcher.prototype.fetchToken = async () => {};
  TokenFetcher.prototype.token = async () => 'fixture-token';
  try {
    // A missing wiki URL must not be reinterpreted as a direct docx URL, and a
    // cached copy of the old page must not satisfy the replacement source.
    fs.writeFileSync(path.join(tempDir, 'previous-wiki-token.json'), JSON.stringify({
      node_token: 'previous-wiki-token', obj_token: 'previous-docx-token', obj_type: 'docx',
      title: 'Register', blocks: { items: [{ block_type: 1 }, { block_type: 2 }] },
    }));
    const record = { record_id: 'register-record', base_table_id: 'table', base_table_name: 'Get Started', fields: {
      Docs: { text: 'Create an account', link: 'https://zilliverse.feishu.cn/wiki/standalone-docx-token?from=from_copylink' },
      Slug: 'register-with-zilliz-cloud', Progress: 'Draft', 'Placement Type': 'canonical', Targets: ['Zilliz.SaaS'],
    } };
    const scraper = new Scraper('root', 'base:*', 'wiki', tempDir);
    scraper.__base_tables = async () => [{ table_id: 'table', name: 'Get Started' }];
    scraper.__base_records = async () => [record];
    const requests = [];
    scraper.__fetchFeishuJson = async url => {
      assert.match(url, /\/open-apis\/wiki\/v2\/spaces\/get_node\?/);
      const params = new URLSearchParams(url.split('?')[1]);
      assert.equal(params.get('token'), 'standalone-docx-token');
      requests.push(params);
      return { code: 131005, msg: 'not found: document is not in wiki' };
    };
    await scraper.__base();
    const metadata = await scraper.fetch_wiki_node_metadata(scraper.records);
    assert.equal(requests[0].get('obj_type'), null);
    assert.match(metadata.get('standalone-docx-token').fetch_error, /131005.*document is not in wiki/);
    await scraper.fetch_source_tokens(['standalone-docx-token']);
    const snapshot = createSourceSnapshot({
      manualName: 'guides', buildEnv: 'uat', docSourceDir: tempDir,
      records: scraper.records, nodeMetadataByToken: metadata,
    });
    assert.equal(snapshot.records[0].doc_token, 'standalone-docx-token');
    assert.equal(snapshot.records[0].source_file, 'standalone-docx-token.json');
    assert.throws(() => assertSourceCompleteness({
      manual: 'guides', buildEnv: 'uat', rootToken: 'root', sourceDir: tempDir, snapshot,
    }), /Lark source graph is incomplete: 0\/1 canonical sources valid; sample: standalone-docx-token\.json/);
  } finally {
    TokenFetcher.prototype.fetchToken = originalFetchToken;
    TokenFetcher.prototype.token = originalToken;
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

async function testGuidesDirectDocxSourceReplacement() {
  const Scraper = require('./larkDocScraper');
  const TokenFetcher = require('./larkTokenFetcher');
  const { createSourceSnapshot } = require('./sourceSnapshot');
  const { assertSourceCompleteness } = require('./sourceCompleteness');
  const originalFetchToken = TokenFetcher.prototype.fetchToken;
  const originalToken = TokenFetcher.prototype.token;
  TokenFetcher.prototype.fetchToken = async () => {};
  TokenFetcher.prototype.token = async () => 'fixture-token';
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lark-guides-direct-docx-'));
  try {
    for (const mode of ['incremental', 'base-hydration', 'empty-blocks']) {
      const sourceDir = path.join(tempDir, mode);
      fs.mkdirSync(sourceDir);
      const record = { record_id: 'register-record', base_table_id: 'table', base_table_name: 'Get Started', fields: {
        Docs: { text: 'Create an account', link: 'https://zilliverse.feishu.cn/docx/standalone-docx-token?from=from_copylink' },
        Slug: 'register-with-zilliz-cloud', Progress: 'Draft', 'Placement Type': 'canonical', Targets: ['Zilliz.SaaS'],
      } };
      const scraper = new Scraper('root', 'base:*', 'wiki', sourceDir);
      scraper.__base_tables = async () => [{ table_id: 'table', name: 'Get Started' }];
      scraper.__base_records = async () => [record];
      const calls = [];
      scraper.__fetchFeishuJson = async url => {
        calls.push(url);
        if (url.includes('/wiki/v2/spaces/get_node')) {
          const params = new URLSearchParams(url.split('?')[1]);
          assert.equal(params.get('token'), 'standalone-docx-token');
          assert.equal(params.get('obj_type'), 'docx');
          return { code: 131005, msg: 'not found: document is not in wiki' };
        }
        assert.match(url, /\/docx\/v1\/documents\/standalone-docx-token/);
        if (url.includes('/blocks?')) {
          assert.equal(new URLSearchParams(url.split('?')[1]).get('document_revision_id'), '7');
          return { code: 0, data: { items: mode === 'empty-blocks' ? [] : [
            { block_id: 'page', block_type: 1, page: { elements: [] } },
            { block_id: 'body', block_type: 2, text: { elements: [{ text_run: { content: 'New account instructions', text_element_style: {} } }] } },
          ], has_more: false } };
        }
        return { code: 0, data: { document: { document_id: 'standalone-docx-token', revision_id: 7, title: 'Create an account' } } };
      };
      await scraper.__base();
      const metadata = await scraper.fetch_wiki_node_metadata(scraper.records);
      assert.equal(metadata.get('standalone-docx-token').obj_token, 'standalone-docx-token');
      assert.equal(metadata.get('standalone-docx-token').revision_id, '7');
      if (mode === 'empty-blocks') {
        await assert.rejects(() => scraper.fetch_source_tokens(['standalone-docx-token']), /docx source file\(s\) are missing blocks/);
        continue;
      }
      if (mode === 'incremental') await scraper.fetch_source_tokens(['standalone-docx-token']);
      else await scraper.__apply_base_navigation({ hydrateLinkedDocs: true });
      const snapshot = createSourceSnapshot({ manualName: 'guides', buildEnv: 'uat', docSourceDir: sourceDir, records: scraper.records, nodeMetadataByToken: metadata });
      const result = assertSourceCompleteness({ manual: 'guides', buildEnv: 'uat', rootToken: 'root', sourceDir, snapshot });
      assert.equal(result.validCanonicalSources, 1);
      assert.equal(snapshot.records[0].doc_link, record.fields.Docs.link);
      assert.equal(snapshot.records[0].revision_id, '7');
      assert.ok(calls.some(url => url.includes('/blocks?')));
      assert.equal(calls.some(url => url.includes('/nodes?')), false, 'Standalone documents have no wiki children');
    }
  } finally {
    TokenFetcher.prototype.fetchToken = originalFetchToken;
    TokenFetcher.prototype.token = originalToken;
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

async function testDirectDocxFallbackDoesNotMaskSourceFailures() {
  const Scraper = require('./larkDocScraper');
  const scraper = new Scraper('root', 'base:*', 'wiki', '/unused');
  scraper.token = 'fixture-token';
  scraper.wikiNodeLimiter = { schedule: callback => callback() };
  for (const code of [131006, 99991672, 99991400]) {
    scraper.__fetchFeishuJson = async url => {
      assert.match(url, /\/wiki\/v2\/spaces\/get_node\?/, 'Other wiki errors must not call the docx fallback');
      return { code, msg: 'API failure' };
    };
    await assert.rejects(() => scraper.fetch_wiki_node('direct-docx', 'docx'), /\[wiki-node\] Failed to resolve/);
  }
  for (const document of [null, { document_id: 'different-docx', revision_id: 7 }, { document_id: 'direct-docx', revision_id: 0 }]) {
    scraper.__fetchFeishuJson = async url => url.includes('/wiki/')
      ? { code: 131005, msg: 'not found: document is not in wiki' }
      : { code: 0, data: { document } };
    await assert.rejects(() => scraper.fetch_wiki_node('direct-docx', 'docx'), /\[docx-metadata\] Failed to resolve current revision/);
  }
}

async function testReferencedSyncedSharedAliasSourceSkipsReplacementAndWarns() {
  const Scraper = require('./larkDocScraper');
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'refsync-alias-'));
  const warnings = [];
  const originalWarn = console.warn;
  console.warn = message => warnings.push(String(message));
  try {
    const scraper = new Scraper('', '', 'wiki', tempDir);
    scraper.routingContext = { aliasesByToken: new Map([['alias-docx-token', 'rec-shared-1']]) };
    const fetchedTokens = [];
    scraper.__fetch_blocks = async node => { fetchedTokens.push(node.obj_token); };

    fs.writeFileSync(path.join(tempDir, 'alias-embed.json'), JSON.stringify({
      obj_type: 'docx',
      token: 'alias-embed',
      title: 'Embedding doc',
      blocks: {
        items: [
          { block_id: 'blk-page', block_type: 1, children: ['blk-embed'] },
          {
            block_id: 'blk-embed',
            block_type: 50,
            parent_id: 'blk-page',
            reference_synced: { source_document_id: 'alias-docx-token', source_block_id: 'blk-src' },
          },
        ],
      },
    }));
    fs.writeFileSync(path.join(tempDir, 'alias-embed-2.json'), JSON.stringify({
      obj_type: 'docx',
      token: 'alias-embed-2',
      title: 'Second embedding doc',
      blocks: {
        items: [
          { block_id: 'blk-page-2', block_type: 1, children: ['blk-embed-2'] },
          {
            block_id: 'blk-embed-2',
            block_type: 50,
            parent_id: 'blk-page-2',
            reference_synced: { source_document_id: 'alias-docx-token', source_block_id: 'blk-src-2' },
          },
        ],
      },
    }));

    // Before the shared-alias guard this crashed with
    // "Cannot read properties of undefined (reading 'items')": __fetch_blocks
    // skips activated aliases, leaving node.blocks undefined.
    //
    // A skipped block stays unreplaced, so repeated sweeps keep re-detecting it.
    // The warning must be emitted once per handled block, not once per sweep.
    await scraper.__replace_reference_synced_blocks();
    await scraper.__replace_reference_synced_blocks();
    await scraper.__replace_reference_synced_blocks();

    assert.deepEqual(fetchedTokens, [], 'Activated shared aliases must never be refetched from Feishu');
    const saved = JSON.parse(fs.readFileSync(path.join(tempDir, 'alias-embed.json'), 'utf8'));
    const block = saved.blocks.items.find(item => item.block_id === 'blk-embed');
    assert.equal(block.block_type, 50);
    assert.deepEqual(block.reference_synced, { source_document_id: 'alias-docx-token', source_block_id: 'blk-src' });
    assert.equal(warnings.filter(message => message.includes('[shared-alias]')
      && message.includes('alias-embed.json')
      && message.includes('alias-docx-token')
      && message.includes('rec-shared-1')).length, 1);
    assert.equal(warnings.filter(message => message.includes('[shared-alias]')
      && message.includes('alias-embed-2.json')).length, 1,
    'Dedupe must key on the handled block, not suppress every alias warning after the first');
  } finally {
    console.warn = originalWarn;
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

async function testReferencedSyncedLiveSourceStillReplaced() {
  const Scraper = require('./larkDocScraper');
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'refsync-live-'));
  try {
    const scraper = new Scraper('', '', 'wiki', tempDir);
    scraper.routingContext = { aliasesByToken: new Map([['alias-docx-token', 'rec-shared-1']]) };
    scraper.__fetch_blocks = async node => {
      node.blocks = { items: [{ block_id: 'blk-src', block_type: 2, parent_id: 'src-page', text: { elements: [] } }], counts: 1 };
    };

    fs.writeFileSync(path.join(tempDir, 'live-embed.json'), JSON.stringify({
      obj_type: 'docx',
      token: 'live-embed',
      title: 'Live embedding doc',
      blocks: {
        items: [
          { block_id: 'blk-page', block_type: 1, children: ['blk-live'] },
          {
            block_id: 'blk-live',
            block_type: 50,
            parent_id: 'blk-page',
            reference_synced: { source_document_id: 'live-docx-token', source_block_id: 'blk-src' },
          },
        ],
      },
    }));

    await scraper.__replace_reference_synced_blocks();

    const saved = JSON.parse(fs.readFileSync(path.join(tempDir, 'live-embed.json'), 'utf8'));
    const replaced = saved.blocks.items.find(item => item.block_id === 'blk-src');
    assert.ok(replaced, 'reference_synced block must be replaced by the source block');
    assert.equal(replaced.block_type, 2);
    assert.equal(replaced.parent_id, 'blk-page');
    const page = saved.blocks.items.find(item => item.block_id === 'blk-page');
    assert.deepEqual(page.children, ['blk-src'], 'parent children must be repointed at the source block');
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

async function testReferencedSyncedSourcesMemoizedAndUnresolvedSkipped() {
  const Scraper = require('./larkDocScraper');
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'refsync-memo-'));
  const warnings = [];
  const originalWarn = console.warn;
  console.warn = message => warnings.push(String(message));
  try {
    const scraper = new Scraper('', '', 'wiki', tempDir);
    const fetches = [];
    scraper.__fetch_blocks = async node => {
      fetches.push(node.obj_token);
      node.blocks = {
        items: [{ block_id: 'src-block', block_type: 2, parent_id: 'src-page', text: { elements: [] } }],
        counts: 1,
      };
    };

    const writeEmbed = (fileName, reference) => {
      fs.writeFileSync(path.join(tempDir, `${fileName}.json`), JSON.stringify({
        obj_type: 'docx',
        token: fileName,
        title: fileName,
        blocks: {
          items: [
            { block_id: `${fileName}-page`, block_type: 1, children: [reference.block_id] },
            { ...reference, parent_id: `${fileName}-page` },
          ],
        },
      }));
    };
    const reference = (blockId, sourceBlockId) => ({
      block_id: blockId,
      block_type: 50,
      reference_synced: { source_document_id: 'source-doc', source_block_id: sourceBlockId },
    });

    // Two embeds share one source block; two more point at a block that no
    // longer exists in the source document.
    writeEmbed('embed-a', reference('a-ref', 'src-block'));
    writeEmbed('embed-b', reference('b-ref', 'src-block'));
    writeEmbed('embed-c', reference('c-ref', 'deleted-block'));
    writeEmbed('embed-d', reference('d-ref', 'deleted-block'));

    await scraper.__replace_reference_synced_blocks();
    await scraper.__replace_reference_synced_blocks();

    assert.deepEqual(fetches, ['source-doc'],
      'A source document is fetched once per run, not once per reference and not again on the next sweep');

    for (const fileName of ['embed-a', 'embed-b']) {
      const saved = JSON.parse(fs.readFileSync(path.join(tempDir, `${fileName}.json`), 'utf8'));
      const replaced = saved.blocks.items.find(item => item.block_id === 'src-block');
      assert.ok(replaced, `${fileName}: reference_synced block must be replaced by the source block`);
      const page = saved.blocks.items.find(item => item.block_id === `${fileName}-page`);
      assert.deepEqual(page.children, ['src-block'], `${fileName}: parent children must be repointed at the source block`);
    }

    for (const fileName of ['embed-c', 'embed-d']) {
      const saved = JSON.parse(fs.readFileSync(path.join(tempDir, `${fileName}.json`), 'utf8'));
      const block = saved.blocks.items.find(item => item.block_id === `${fileName.replace('embed-', '')}-ref`);
      assert.equal(block.block_type, 50, `${fileName}: a missing source block must stay unreplaced`);
      assert.deepEqual(block.reference_synced, { source_document_id: 'source-doc', source_block_id: 'deleted-block' });
    }

    for (const fileName of ['embed-c', 'embed-d']) {
      assert.equal(warnings.filter(message => message.includes('[reference-synced]')
        && message.includes(`${fileName}.json`)
        && message.includes('deleted-block')).length, 1,
      `${fileName}: the unresolvable reference is warned once per file and block`);
    }
    assert.equal(warnings.filter(message => message.includes('[reference-synced]')).length, 2,
      'Repeated sweeps must not re-warn about already unresolved references');

    // A file that first appears after the reference was marked unresolved gets the
    // skip-path warning (it never re-fetches the source document).
    writeEmbed('embed-e', reference('e-ref', 'deleted-block'));
    await scraper.__replace_reference_synced_blocks();
    assert.equal(fetches.length, 1, 'An already unresolvable reference must not trigger a fetch for a newly seen file');
    assert.equal(warnings.filter(message => message.includes('[reference-synced]')
      && message.includes('embed-e.json')
      && message.includes('unresolved earlier in this run')).length, 1,
    'A later file must be told the reference was already resolved as missing');

    // A new token batch starts with a fresh memo and unresolved set, so a
    // mid-run Feishu edit can still be picked up.
    scraper.fetch = async () => {};
    await scraper.fetch_source_tokens(['batch-token']);
    assert.deepEqual(fetches, ['source-doc', 'source-doc'],
      'A new token batch revalidates the source documents instead of reusing the previous batch memo');
    assert.equal(warnings.filter(message => message.includes('[reference-synced]')).length, 3,
      'Warning dedupe stays per process across batches');
  } finally {
    console.warn = originalWarn;
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

async function run() {
  await testFeishuJsonFetchesAreThrottled();
  await testWikiRootFetchRetriesPrematureClose();
  await testSlugifyRejectsAmbiguousTitleFallback();
  await testSlugifyResolvesAmbiguousTitleWithParentContext();
  await testSlugifyResolvesAmbiguousTitleWithCompositeParentContext();
  await testSlugifyResolvesAmbiguousTitleWithBitableParentMetadata();
  await testSlugifyPrefersExactSlugForAmbiguousSectionTitle();
  await testCompleteBasePagination();
  await testBaseCapturesRecordIdParentMetadata();
  await testBasePreservesDuplicateDocTokenSlugsByParentContext();
  await testDriveFolderSlugifyUsesParentContext();
  await testDriveFolderRecursionKeepsSiblingParentContext();
  await testDriveDocSlugifyUsesCompositeParentContext();
  await testValidateContentLinksPreservesLegacyReportShape();
  await testFetchSourceTokensFetchesSelectedTokensWithoutClearingSources();
  await testFetchSourceTokensSweepsOnceAtBatchBoundary();
  await testFullWikiFetchHydratesBaseCanonicalSources();
  await testBaseNavigationCreatesRootWhenSourceCacheIsEmpty();
  await testChineseBaseNavigationUsesEnglishTableSlug();
  await testBaseNavigationUsesBaseRecordsWithoutFetchingEveryLinkedDoc();
  await testBaseNavigationStampsRecordChapterWithoutSyntheticHatNodes();
  await testBaseDocHydrationRefetchesVirtualCanonicalSources();
  await testBaseDocHydrationSkipsCanonicalWithEmptyProgress();
  await testFetchWikiNodeMetadataResolvesShortcutRevisionFields();
  await testFetchBlocksPinsRevisionAndRetriesWholeDocument();
  await testFetchWikiNodeUsesEndpointSpecificLimiter();
  await testBaseScanProgressLogsTablesAndRecords();
  await testWikiMetadataProgressLogsResolutionCounts();
  await testIncrementalSourceFetchWritesCandidateFromRetainedScan();
  await testDriveIncrementalRefreshesSourcesBeforePlanningRenderDelta();
  await testDriveFallbackIncrementalRebuildsCompleteOutput();
  await testDriveIncrementalEnforcesMaterializedRenderBoundary();
  await testDriveBaseFolderRoutesReachTheRealWriter();
  await testGuidesSourceReplacementOutsideWikiFailsClosed();
  await testGuidesDirectDocxSourceReplacement();
  await testReferencedSyncedSharedAliasSourceSkipsReplacementAndWarns();
  await testReferencedSyncedLiveSourceStillReplaced();
  await testReferencedSyncedSourcesMemoizedAndUnresolvedSkipped();
  await testDirectDocxFallbackDoesNotMaskSourceFailures();
  console.log('lark-docs scraper tests passed');
}

run();
