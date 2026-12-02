'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const {
  parseNginxLocations,
  findNginxGateCollisions,
  collectStagedRestRoutes,
  assertNoStagedRestNginxCollisions,
} = require('./nginx-gate-guards.js');

test('parseNginxLocations handles compact =/path, quoted paths, multiline blocks, and comments', () => {
  const conf = [
    'map $http_user_agent $ai_hint {',
    '    ~*GPTBot "location = /ignored-inside-map { return 301 /x; }";',
    '}',
    'server {',
    '    # location = /commented-out { return 301 /x; }',
    '    location =/compact-exact { return 301 /target; }',
    '    location = "/quoted-double" { return 301 /target; }',
    "    location = '/quoted-single'",
    '    # inline comment before opening brace',
    '    {',
    '        return 301 /target;',
    '    }',
    '    location = /one { return 301 /a; } location = /two { return 301 /b; }',
    '}',
  ].join('\n');

  const {exact, duplicates} = parseNginxLocations(conf);
  assert.deepEqual(duplicates, []);
  assert.deepEqual(
    [...exact].sort(),
    ['/compact-exact', '/one', '/quoted-double', '/quoted-single', '/two'],
  );
});

test('parseNginxLocations catches duplicates across = / compact =/path and ^~ / bare prefix, without false positives on regex {n,m} quantifiers or separate server blocks', () => {
  // Regex quantifiers (both quoted and unquoted) must not be truncated at `{`.
  const regexConf = [
    'server {',
    '    location ~ "^/docs/v[0-9]{2}/alpha$" { return 301 /a; }',
    '    location ~ "^/docs/v[0-9]{2}/beta$" { return 301 /b; }',
    '    location ~ ^/docs/r[0-9]{1,3}/alpha$ { return 301 /a; }',
    '    location ~ ^/docs/r[0-9]{1,3}/beta$ { return 301 /b; }',
    '    location = /same-path { return 301 /a; }',
    '    location /same-path { try_files $uri =404; }',
    '}',
    'server {',
    '    location = /same-path { return 301 /b; }',
    '}',
  ].join('\n');
  assert.deepEqual(parseNginxLocations(regexConf).duplicates, []);

  // Compact `=/foo` and spaced `= /foo` are duplicates in the same server block.
  const exactDupConf = [
    'server {',
    '    location = /reference/restful/foo { return 301 /a; }',
    '    location =/reference/restful/foo { return 301 /b; }',
    '}',
  ].join('\n');
  assert.equal(parseNginxLocations(exactDupConf).duplicates.length, 1);
  assert.match(parseNginxLocations(exactDupConf).duplicates[0], /= \/reference\/restful\/foo/);

  // Bare prefix `/assets/` and `^~ /assets/` collide in nginx's static prefix tree.
  const prefixDupConf = [
    'server {',
    '    location /assets/ { expires 1y; }',
    '    location ^~ /assets/ { expires 1d; }',
    '}',
  ].join('\n');
  assert.equal(parseNginxLocations(prefixDupConf).duplicates.length, 1);
  assert.match(parseNginxLocations(prefixDupConf).duplicates[0], /\^~ \/assets\//);
});

test('findNginxGateCollisions checks both bare routes and trailing-slash twins', () => {
  const exact = new Set(['/docs/a', '/docs/b/']);
  assert.deepEqual(
    findNginxGateCollisions(['/docs/a', '/docs/b', '/docs/c'], exact),
    ['/docs/a', '/docs/b/'],
  );
});

test('collectStagedRestRoutes fails closed when a staged zh-CN operation lacks a titles.json mapping', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nginx-gate-guards-'));
  try {
    const openapiDir = path.join(root, 'openapi');
    fs.mkdirSync(openapiDir, {recursive: true});
    const titlesPath = path.join(root, 'titles.json');
    fs.writeFileSync(titlesPath, JSON.stringify({}));
    fs.writeFileSync(
      path.join(openapiDir, '01-test-v2.json'),
      JSON.stringify({
        tags: [{name: 'Cluster Operations (V2)'}],
        paths: {
          '/v2/clusters/test': {
            get: {
              summary: 'Export Cluster Metrics',
              tags: ['Cluster Operations (V2)'],
              'x-next-channel': 'include',
              'x-i18n': {'zh-CN': {summary: '未映射的中文标题'}},
            },
          },
        },
      }),
    );

    assert.throws(
      () => collectStagedRestRoutes({openapiDir, titlesPath}),
      /Missing Chinese title mapping for staged REST operation "未映射的中文标题"/,
    );
  } finally {
    fs.rmSync(root, {recursive: true, force: true});
  }
});

test('assertNoStagedRestNginxCollisions rejects EN, ja-JP, trailing-slash, and zh-CN collisions plus internal duplicates', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nginx-gate-guards-'));
  try {
    const openapiDir = path.join(root, 'openapi');
    fs.mkdirSync(openapiDir, {recursive: true});
    const titlesPath = path.join(root, 'titles.json');
    fs.writeFileSync(titlesPath, JSON.stringify({'导出集群指标': 'export-cluster-metrics'}));
    fs.writeFileSync(
      path.join(openapiDir, '25-metrics-v2.json'),
      JSON.stringify({
        tags: [{name: 'Metrics & Alerts (V2)'}],
        paths: {
          '/v2/clusters/{CLUSTER_ID}/metrics/export': {
            get: {
              summary: 'Export Cluster Metrics',
              tags: ['Metrics & Alerts (V2)'],
              'x-next-channel': 'include',
              'x-i18n': {'zh-CN': {summary: '导出集群指标'}},
            },
          },
        },
      }),
    );

    const enConf = path.join(root, 'en.conf');
    const zhConf = path.join(root, 'zh.conf');
    const runCheck = () => assertNoStagedRestNginxCollisions({
      rootDir: root,
      openapiDir,
      titlesPath,
      siteNginxPaths: {en: enConf, 'zh-CN': zhConf},
    });

    // Clean configs pass.
    fs.writeFileSync(enConf, 'server { location = /docs/other { return 301 /docs/home; } }\n');
    fs.writeFileSync(zhConf, 'server { location = /docs/other { return 301 /docs/home; } }\n');
    assert.deepEqual(runCheck(), {stagedOperations: 1});

    // Compact `=/ja-JP/...` collision is caught.
    fs.writeFileSync(enConf, 'server { location =/ja-JP/reference/restful/export-cluster-metrics-v2 { return 301 /x; } }\n');
    assert.throws(runCheck, /\/ja-JP\/reference\/restful\/export-cluster-metrics-v2/);

    // Trailing-slash collision on zh-CN is caught.
    fs.writeFileSync(enConf, 'server {}\n');
    fs.writeFileSync(zhConf, 'server { location = /reference/restful/export-cluster-metrics-v2/ { return 301 /x; } }\n');
    assert.throws(runCheck, /\/reference\/restful\/export-cluster-metrics-v2\//);

    // Internal duplicate in nginx.conf is caught.
    fs.writeFileSync(zhConf, 'server { location = /a { return 301 /b; } location =/a { return 301 /c; } }\n');
    assert.throws(runCheck, /contains duplicate location blocks/);
  } finally {
    fs.rmSync(root, {recursive: true, force: true});
  }
});
