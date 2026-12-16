#!/usr/bin/env node
// Hermetic isolated bare-remote replay harness for Cloud-only Guides (CD-WP6 PR-A).
// NEVER pushes to real `origin`, modifies real `dev`, touches live Feishu Bitable, or starts paid Translation.
'use strict'

const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
const crypto = require('node:crypto')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const { loadTypeScript } = require('../lib/load-typescript')
const cloudBundle = require('../../packages/docs-tooling/src/lark/cloudPageBundle')
const sharedRouting = require('../../packages/docs-tooling/src/lark/sharedPageRouting')
const localizedRouting = require('../../packages/docs-tooling/src/lark/localizedPageRouting')
const { validateGuidesBasePreflight } = require('../../packages/docs-tooling/src/lark/guidesBasePreflight')
const { createSourceSnapshot, validateCandidateSnapshot, createGuidesNavigationState } = require('../../packages/docs-tooling/src/lark/sourceSnapshot')
const { planIncrementalFetch } = require('../../packages/docs-tooling/src/lark/incrementalFetchPlanner')
const Scraper = require('../../packages/docs-tooling/src/lark/larkDocScraper')
const DocWriter = require('../../packages/docs-tooling/src/lark/larkDocWriter')
const LarkSourceIndex = require('../../packages/docs-tooling/src/lark/larkSourceIndex')
const { SharedImageUploader } = require('../../packages/docs-tooling/src/lark/sharedImageUploader')
const { validateGuidesSourceContract } = require('../validate-guides-source-contract')
const cloudSources = require('./guides-cloud-sources')
const localizedWorkflow = require('./guides-localized-sources')
const { createCheckpointArtifact } = require('./create-checkpoint-artifact')
const { publishCheckpointTransaction } = require('./checkpoint-publication')
const { inspectArchive, preflightCheckpointArchive } = require('./preflight-checkpoint-archive')
const { validateCheckpointArtifact } = require('./validate-checkpoint-artifact')
const {
  detectGuidesLegacyDriftInTree,
  resolveGuidesSharedConfigSync,
} = require('../../packages/docs-tooling/src/shared-docs/adapters/guides-config-paths.cjs')

const { buildZdocSiteIndex } = loadTypeScript(
  path.resolve(__dirname, '../../packages/docs-tooling/src/cloud-docs/adapters/zdoc-site-index.ts'),
)
const { runPrCheck } = loadTypeScript(
  path.resolve(__dirname, '../../packages/docs-tooling/src/cloud-docs/commands/pr-check.ts'),
)
const { runOffloadImages } = loadTypeScript(
  path.resolve(__dirname, '../../packages/docs-tooling/src/cloud-docs/commands/offload-images.ts'),
)
const { readVerifiedEnSnapshot } = loadTypeScript(
  path.resolve(__dirname, '../../packages/docs-tooling/src/localized-docs/adapters/en-reader.ts'),
)
const { planPageSchedule } = loadTypeScript(
  path.resolve(__dirname, '../../packages/docs-tooling/src/localized-docs/core/schedule.ts'),
)
const { parseLocalizedPageConfig } = loadTypeScript(
  path.resolve(__dirname, '../../packages/docs-tooling/src/localized-docs/core/config.ts'),
)
const { parseCloudPageConfig } = loadTypeScript(
  path.resolve(__dirname, '../../packages/docs-tooling/src/cloud-docs/core/config.ts'),
)
const { DEFAULT_CLOUD_BETA_VALUES } = loadTypeScript(
  path.resolve(__dirname, '../../packages/docs-tooling/src/cloud-docs/adapters/fs-reader.ts'),
)
const { readActiveState: readSharedActiveState } = loadTypeScript(
  path.resolve(__dirname, '../../packages/docs-tooling/src/shared-docs/adapters/handoff/routing.ts'),
)

const TOOLING = path.resolve(__dirname, '../..')
const FIXED_TIME = '2026-12-08T08:00:00.000Z'
const ROOT_TOKEN = 'root-guides-replay'
const EN_IMAGE_BED_URL = 'https://zdoc-images.s3.us-west-2.amazonaws.com'
const ZH_IMAGE_BED_URL = 'https://zdoc-images.zilliz.com.cn'

// Minimal valid 1x1 PNG buffers with distinct payloads for SHA-drift verification
const SAMPLE_PNG_V1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=',
  'base64',
)
const SAMPLE_PNG_V2 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
)

const REAL_ASSET_PATHS = Object.freeze({
  snapshot: 'packages/docs-tooling/src/lark/meta/snapshots/guides-uat-last-success.json',
  enVariables: 'config/guides/en/Variables.json',
  enProductNames: 'config/guides/en/product-names.yaml',
  enTabsRules: 'shared-docs/guides/presentation/cloud-sdk-tabs.yaml',
  zhVariables: 'config/guides/zh-CN/Variables.json',
})

function sha256(bytes) {
  return crypto.createHash('sha256').update(bytes).digest('hex')
}

function git(cwd, ...args) {
  return execFileSync('git', ['-C', cwd, ...args], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    maxBuffer: 64 * 1024 * 1024,
  }).trim()
}

function writeRel(root, rel, content) {
  const full = path.join(root, rel)
  fs.mkdirSync(path.dirname(full), { recursive: true })
  fs.writeFileSync(full, content, typeof content === 'string' ? 'utf8' : undefined)
}

function initGit(root, branch) {
  git(root, 'init', '--quiet', `--initial-branch=${branch}`)
  git(root, 'config', 'user.name', 'Cloud Replay Bot')
  git(root, 'config', 'user.email', 'cloud-replay@example.test')
}

function commitAll(root, msg) {
  git(root, 'add', '-A')
  git(root, 'commit', '--quiet', '-m', msg)
  return git(root, 'rev-parse', 'HEAD')
}

function loadRealRepoAssets() {
  const result = {}
  for (const [key, rel] of Object.entries(REAL_ASSET_PATHS)) {
    const abs = path.join(TOOLING, rel)
    const bytes = fs.readFileSync(abs)
    result[key] = {
      path: rel,
      bytes,
      text: bytes.toString('utf8'),
      sha256: sha256(bytes),
      size: bytes.length,
    }
  }
  result.snapshotJson = JSON.parse(result.snapshot.text)
  return result
}

function cloudBaseRecord(
  recordId,
  pageId,
  pageUrl,
  {
    tableId = 'tbl-management',
    tableName = 'Management',
    targets = ['Zilliz.SaaS'],
    channel = 'CURRENT',
    order = 0,
    slug = null,
    labels = null,
    parentIds = [],
  } = {},
) {
  return {
    record_id: recordId,
    base_table_id: tableId,
    base_table_name: tableName,
    base_record_index: order,
    parent_record_ids: parentIds,
    fields: {
      'Placement Type': 'canonical',
      Labels: labels || pageId,
      Slug: slug || pageId,
      'Page URL': pageUrl,
      Progress: 'Published',
      Targets: targets,
      'Sidebar Order': order + 1,
      'Release Channel': channel,
      Docs: {
        text: labels || pageId,
        link: `https://github.com/zilliztech/zdoc/tree/master/cloud-docs/guides/pages/${pageId}`,
      },
    },
  }
}

function feishuBaseRecord(
  recordId,
  slug,
  token,
  {
    tableId = 'tbl-management',
    tableName = 'Management',
    targets = ['Zilliz.SaaS', 'Zilliz.PaaS'],
    channel = 'CURRENT',
    order = 0,
    labels = null,
    pageUrl = null,
  } = {},
) {
  return {
    record_id: recordId,
    base_table_id: tableId,
    base_table_name: tableName,
    base_record_index: order,
    fields: {
      'Placement Type': 'canonical',
      Labels: labels || slug,
      Slug: slug,
      ...(pageUrl ? { 'Page URL': pageUrl } : {}),
      Progress: 'Published',
      Targets: targets,
      'Sidebar Order': order + 1,
      'Release Channel': channel,
      Docs: {
        text: labels || slug,
        link: `https://zilliverse.feishu.cn/wiki/${token}`,
      },
    },
  }
}

function zhBaseRecord(
  recordId,
  page,
  pageUrl,
  {
    tableId = 'tbl-zh-management',
    tableName = 'Management',
    docLink = null,
    targets = ['zilliz.saas'],
    channel = 'CURRENT',
    order = 0,
  } = {},
) {
  return {
    record_id: recordId,
    base_table_id: tableId,
    base_table_name: tableName,
    base_record_index: order,
    fields: {
      'Placement Type': 'canonical',
      Labels: page,
      Slug: page,
      'Page URL': pageUrl,
      Progress: 'Published',
      Targets: targets,
      'Sidebar Order': order + 1,
      'Release Channel': channel,
      Docs: {
        text: page,
        link: docLink || `https://github.com/zilliztech/zdoc/tree/master/localized-docs/zh-CN/guides/pages/${page}`,
      },
    },
  }
}

function makeFeishuDocPayload(token, slug, title, bodyLines, links = []) {
  const children = []
  const items = []
  let idx = 0
  for (const text of bodyLines) {
    const id = `${token}-p-${idx++}`
    children.push(id)
    items.push({
      block_id: id,
      block_type: 2,
      text: {
        elements: [{ text_run: { content: text, text_element_style: {} } }],
      },
    })
  }
  for (const linkSpec of links) {
    const id = `${token}-l-${idx++}`
    children.push(id)
    items.push({
      block_id: id,
      block_type: 2,
      text: {
        elements: [
          {
            mention_doc: {
              url: linkSpec.url,
              title: linkSpec.title || 'Related doc',
              token: linkSpec.token,
            },
          },
        ],
      },
    })
  }
  return {
    node_token: token,
    obj_token: token,
    obj_type: 'docx',
    title,
    slug,
    blocks: {
      items: [
        { block_id: `${token}-page`, block_type: 1, children, page: { elements: [] } },
        ...items,
      ],
    },
  }
}

function makeZhCloudBaselineJson(pageId, cloudPageId, sourceMd, devCommit, enOutputPath, enFileSha, enNextSha) {
  return JSON.stringify(
    {
      schema_version: 1,
      page_id: pageId,
      en_baseline: {
        manual: 'guides',
        cloud_page: cloudPageId,
        dev_commit: devCommit,
        en_path: enOutputPath,
        manifest_path: `generated/en/manifests/cloud-pages/guides/${cloudPageId}.json`,
        file_sha256: enFileSha,
        channels: {
          current_sha256: enFileSha,
          next_sha256: enNextSha,
        },
      },
      zh_reviewed: {
        source_sha256: sha256(Buffer.from(sourceMd, 'utf8')),
        reviewed_pr: 1973,
        updated_at: FIXED_TIME,
      },
      last_notified_en_sha: null,
      sections: [],
    },
    null,
    2,
  )
}

function createInMemoryImageStore(baseUrl = EN_IMAGE_BED_URL) {
  const objects = new Map()
  const calls = []

  const s3Client = {
    async send(command) {
      const name = command.constructor.name
      const input = command.input || {}
      calls.push({ service: 's3', operation: name, key: input.Key })
      if (name === 'HeadObjectCommand') {
        if (!objects.has(input.Key)) {
          throw Object.assign(new Error('NotFound'), { name: 'NotFound', $metadata: { httpStatusCode: 404 } })
        }
        return { ContentLength: objects.get(input.Key).length }
      }
      if (name === 'PutObjectCommand') {
        assert.equal(input.IfNoneMatch, '*')
        const buf = Buffer.isBuffer(input.Body) ? input.Body : Buffer.from(input.Body)
        objects.set(input.Key, buf)
        return {}
      }
      if (name === 'GetObjectCommand') {
        if (!objects.has(input.Key)) {
          throw Object.assign(new Error('NoSuchKey'), { name: 'NoSuchKey' })
        }
        const buf = objects.get(input.Key)
        return {
          ContentLength: buf.length,
          Body: { async transformToByteArray() { return Uint8Array.from(buf) } },
        }
      }
      throw new Error(`Unsupported S3 command: ${name}`)
    },
  }

  const ossClient = {
    async head(objectKey) {
      calls.push({ service: 'oss', operation: 'head', key: objectKey })
      if (!objects.has(objectKey)) {
        throw Object.assign(new Error('NoSuchKey'), { code: 'NoSuchKey', status: 404 })
      }
      return { res: { status: 200 } }
    },
    async put(objectKey, body) {
      calls.push({ service: 'oss', operation: 'put', key: objectKey })
      const buf = Buffer.isBuffer(body) ? body : Buffer.from(body)
      objects.set(objectKey, buf)
      return { res: { status: 200 } }
    },
    async get(objectKey) {
      calls.push({ service: 'oss', operation: 'get', key: objectKey })
      if (!objects.has(objectKey)) {
        throw Object.assign(new Error('NoSuchKey'), { code: 'NoSuchKey', status: 404 })
      }
      return { content: objects.get(objectKey) }
    },
  }

  return {
    baseUrl,
    objects,
    calls,
    s3Client,
    ossClient,
    uploader: () => new SharedImageUploader({ client: s3Client, bucket: 'zdoc-images', baseUrl }),
  }
}

function createIsolatedFixture(t, { useRealAssets = true, seedRealCloudPages = false } = {}) {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'cd-wp6-replay-')))
  if (t) t.after(() => fs.rmSync(root, { recursive: true, force: true }))

  const masterRoot = path.join(root, 'master')
  const devRoot = path.join(root, 'dev')
  const bareRemote = path.join(root, 'remote.git')
  const sourceDir = path.join(root, 'sources')
  const realAssets = useRealAssets ? loadRealRepoAssets() : null

  for (const dir of [masterRoot, devRoot, sourceDir]) fs.mkdirSync(dir, { recursive: true })

  // 1. Seed isolated `dev` baseline with strict cross-site/REST/JA/Tools/Home boundaries
  initGit(devRoot, 'dev')
  writeRel(devRoot, 'content/en/guides/tutorials/home.md', '---\nslug: /home\ntitle: EN Guides Home\n---\nEN guides home.\n')
  writeRel(devRoot, 'content/en/byoc/tutorials/home.md', '---\nslug: /home\ntitle: EN BYOC Home\n---\nEN BYOC home.\n')
  writeRel(devRoot, 'content/en/reference/api/restful/restful/rest-untouched.md', '---\ntitle: EN REST\n---\nEN REST body.\n')
  writeRel(devRoot, 'i18n/ja-JP/docusaurus-plugin-content-docs/current/tutorials/ja-untouched.md', '---\ntitle: JA Untouched\n---\nJA guides body.\n')
  writeRel(devRoot, 'content/zh-CN/reference/api/restful/restful/rest-untouched.md', '---\ntitle: ZH REST\n---\nZH REST body.\n')
  writeRel(devRoot, 'content/zh-CN/guides/tutorials/tools/cli-untouched.md', '---\ntitle: ZH Tools\n---\nAgent-owned tools.\n')
  writeRel(devRoot, 'content/zh-CN/guides/tutorials/home.md', '---\nslug: /home\ntitle: ZH Home\n---\nExternally owned Chinese Guides home.\n')
  writeRel(devRoot, 'content/zh-CN/byoc/tutorials/home.md', '---\nslug: /home\ntitle: ZH BYOC Home\n---\nExternally owned Chinese BYOC home.\n')
  writeRel(devRoot, 'generated/en/sidebars/guides.sidebar.js', 'module.exports = [];\n')
  writeRel(devRoot, 'generated/en/sidebars/guides-byoc.sidebar.js', 'module.exports = [];\n')
  writeRel(devRoot, 'generated/zh-CN/sidebars/guides.sidebar.js', 'module.exports = [];\n')
  writeRel(devRoot, 'generated/zh-CN/sidebars/guides-byoc.sidebar.js', 'module.exports = [];\n')
  writeRel(devRoot, 'generated/zh-CN/sidebars/tools.sidebar.js', 'module.exports = [];\n')
  writeRel(devRoot, 'packages/docs-tooling/src/lark/meta/media-cache/guides.json', JSON.stringify({ schemaVersion: 1, entries: [] }, null, 2))
  // Seed a historical shared-pages/ coexistence manifest so replay verifies disjoint cloud-pages/ vs shared-pages/ ownership
  writeRel(
    devRoot,
    'generated/en/manifests/shared-pages/guides/active.json',
    JSON.stringify(
      {
        schema_version: 1,
        pages: [
          {
            page: 'legacy-shared',
            record: 'rec-shared-legacy',
            feishu_token: 'wikcnLegacyShared',
            feishu_aliases: ['wikcnLegacyShared'],
            anchors: { overview: 'overview' },
            activated_in: '100',
          },
        ],
      },
      null,
      2,
    ),
  )
  writeRel(
    devRoot,
    'generated/en/manifests/shared-pages/guides/legacy-shared.json',
    JSON.stringify({ schema_version: 1, page: 'legacy-shared', token: 'wikcnLegacyShared', outputs: [] }, null, 2),
  )

  if (realAssets) {
    // Seed a real-data snapshot slice from guides-uat-last-success.json so baseline preflight & snapshot compatibility use real schema/metadata
    const seededSnap = {
      schema_version: 3,
      manual: 'guides',
      build_env: realAssets.snapshotJson.build_env || 'uat',
      source_branch: 'dev',
      publish_url: realAssets.snapshotJson.publish_url || 'https://docs.cloud-uat3.zilliz.com',
      link_check_remote: realAssets.snapshotJson.link_check_remote || 'https://docs.zilliz.com',
      generated_at: FIXED_TIME,
      source_dir: './packages/docs-tooling/src/lark/meta/sources/guides',
      base_app_token: realAssets.snapshotJson.base_app_token || 'Ac7xbs2k1ad7bjsCXr0ccHe9nMh',
      records: [],
      navigation_records: [],
      table_digests: {},
    }
    writeRel(devRoot, REAL_ASSET_PATHS.snapshot, `${JSON.stringify(seededSnap, null, 2)}\n`)
  }
  const devCommit = commitAll(devRoot, 'initial isolated dev baseline')

  // Create local temporary bare Git remote and assert strictly local path (NEVER real origin!)
  git(root, 'init', '--bare', '--quiet', bareRemote)
  git(devRoot, 'remote', 'add', 'replay', bareRemote)
  git(devRoot, 'push', '--quiet', 'replay', 'HEAD:refs/heads/dev')
  for (const remote of git(devRoot, 'remote').split('\n').filter(Boolean)) {
    const url = git(devRoot, 'remote', 'get-url', remote)
    assert.ok(path.isAbsolute(url) && url.startsWith(root), `Replay remote must stay strictly local: ${url}`)
    assert.notEqual(remote, 'origin', 'Replay repo must never define origin')
  }

  // 2. Seed isolated `master` repository with real `config/guides/{en,zh-CN}/` + initial Cloud & Localized pages
  initGit(masterRoot, 'master')
  if (realAssets) {
    writeRel(masterRoot, REAL_ASSET_PATHS.enVariables, realAssets.enVariables.text)
    writeRel(masterRoot, REAL_ASSET_PATHS.enProductNames, realAssets.enProductNames.text)
    writeRel(masterRoot, REAL_ASSET_PATHS.enTabsRules, realAssets.enTabsRules.text)
    writeRel(masterRoot, REAL_ASSET_PATHS.zhVariables, realAssets.zhVariables.text)
  } else {
    writeRel(masterRoot, REAL_ASSET_PATHS.enVariables, JSON.stringify({ product_name: 'Zilliz Cloud', example_endpoint: 'YOUR_CLUSTER_ENDPOINT' }, null, 2))
    writeRel(masterRoot, REAL_ASSET_PATHS.enProductNames, 'check:\n  - Milvus\nallow: []\n')
    writeRel(masterRoot, REAL_ASSET_PATHS.zhVariables, JSON.stringify({ product_name: 'Zilliz Cloud', connection_target: '您的集群' }, null, 2))
  }
  writeRel(masterRoot, 'config/guides/en/fragments/prereq.md', 'Prepare your {{var.product_name}} project before continuing.\n')
  writeRel(masterRoot, 'config/guides/zh-CN/fragments/cn-tip.md', '中国站提示：使用 {{var.connection_target}}。\n')

  // Default Cloud EN pages:
  // - billing-overview: dual-manual publish (guides + guides-byoc) + <NextChannel> with duplicate heading title + <include target="saas|paas"> + legacy_feishu.doc_token
  // - access-overview: single-manual publish (guides) + relative sibling link ./billing-overview
  writeRel(
    masterRoot,
    'cloud-docs/guides/pages/billing-overview/page.yaml',
    `schema_version: 1
publish:
  - manual: guides
    path: tutorials/management/billing-overview
  - manual: guides-byoc
    path: tutorials/management/billing-overview
metadata:
  beta: "FALSE"
legacy_feishu:
  doc_token: "doxcnBillingLegacy"
`,
  )
  writeRel(
    masterRoot,
    'cloud-docs/guides/pages/billing-overview/source.md',
    `---
title: Billing Overview
description: Manage billing on {{var.product_name}}.
---

# Billing Overview

{{fragments/prereq.md}}

<NextChannel action="exclude">

## Prerequisites

Legacy current prerequisites for {{var.product_name}}.

</NextChannel>

<NextChannel action="include">

## Prerequisites

Updated next prerequisites for {{var.product_name}}.

</NextChannel>

<include target="saas">

SaaS pay-as-you-go billing details.

Track monthly usage on [Access Overview](./access-overview).

</include>

<include target="paas">

BYOC infrastructure billing details.

</include>

## Billing Cycles

Review monthly invoice cycles and quota alerts.
`,
  )

  writeRel(
    masterRoot,
    'cloud-docs/guides/pages/access-overview/page.yaml',
    `schema_version: 1
publish:
  - manual: guides
    path: tutorials/management/access-overview
`,
  )
  writeRel(
    masterRoot,
    'cloud-docs/guides/pages/access-overview/source.md',
    `---
title: Access Overview
description: Access control overview.
---

# Access Overview

Review [Billing Overview](./billing-overview#billing-cycles) before assigning roles.
`,
  )

  // Real retained snapshots legitimately contain cut-over records whose Docs
  // links point at pages pinned on master — cloud-docs pages and shared-docs
  // page directories alike. Seed every referenced page the real checkout still
  // carries, so the synthetic pinned master root routes them the way
  // production does, instead of failing every slice record as unavailable.
  // Shared-page links are resolved with the production `pinnedSharedPages`
  // helper against the real checkout's own HEAD, so the seeded set cannot
  // drift from the shape `classifySourceRoute` accepts.
  if (seedRealCloudPages && realAssets) {
    const cloudLink = /\/cloud-docs\/guides\/pages\/([a-z0-9]+(?:-[a-z0-9]+)*)/
    const links = (realAssets.snapshotJson.records || []).map(row => String(row.doc_link || ''))
    const sharedPageDirs = sharedRouting.pinnedSharedPages(TOOLING, git(TOOLING, 'rev-parse', 'HEAD'), links)
    const cloudPageIds = new Set()
    for (const link of links) {
      const match = cloudLink.exec(link)
      if (match) cloudPageIds.add(match[1])
    }
    for (const pageId of [...cloudPageIds].sort()) {
      const source = path.join(TOOLING, 'cloud-docs', 'guides', 'pages', pageId)
      if (!fs.existsSync(source)) continue
      fs.cpSync(source, path.join(masterRoot, 'cloud-docs', 'guides', 'pages', pageId), { recursive: true })
    }
    for (const page of sharedPageDirs.sort()) {
      const [group, pageId] = page.split('/')
      const directory = `shared-docs/${group}/pages/${pageId}`
      const source = path.join(TOOLING, directory)
      if (!fs.existsSync(source)) continue
      fs.cpSync(source, path.join(masterRoot, directory), { recursive: true })
    }
  }

  const masterCommit = commitAll(masterRoot, 'initial pinned cloud guides config and pages')

  const tables = [{ table_id: 'tbl-management', name: 'Management' }]
  const records = [
    cloudBaseRecord('rec-cloud-billing', 'billing-overview', 'tutorials/management/billing-overview', {
      targets: ['Zilliz.SaaS'], // Intentionally SaaS-only in Feishu; page.yaml publish overrides to guides + guides-byoc!
      order: 0,
      labels: 'Billing Overview',
    }),
    cloudBaseRecord('rec-cloud-access', 'access-overview', 'tutorials/management/access-overview', {
      targets: ['Zilliz.SaaS'],
      order: 1,
      labels: 'Access Overview',
    }),
  ]

  return {
    root,
    masterRoot,
    devRoot,
    bareRemote,
    sourceDir,
    realAssets,
    tables,
    records,
    feishuDocs: new Map(),
    masterCommit,
    devCommit,
    sequence: 0,
    imageStore: createInMemoryImageStore(EN_IMAGE_BED_URL),
  }
}

async function buildPinnedSiteIndex(masterRoot, devRoot, masterCommit, cloudPages) {
  const indexEntries = []
  for (const pageId of cloudPages) {
    try {
      const pageYamlText = git(masterRoot, 'show', `${masterCommit}:cloud-docs/guides/pages/${pageId}/page.yaml`)
      const sourceMdText = git(masterRoot, 'show', `${masterCommit}:cloud-docs/guides/pages/${pageId}/source.md`)
      const parsed = parseCloudPageConfig(pageId, pageYamlText, { betaValues: DEFAULT_CLOUD_BETA_VALUES })
      if ('config' in parsed) {
        indexEntries.push({ pageId, config: parsed.config, sourceMdText })
      }
    } catch {
      // Missing/deleted page on pinned commit is handled by per-page build/routing
    }
  }
  return buildZdocSiteIndex({
    devRoot,
    cloudPages: indexEntries,
    includeSharedDocs: false,
  })
}

async function runEnCloudRound(
  fixture,
  {
    records = fixture.records,
    tables = fixture.tables,
    feishuDocs = fixture.feishuDocs,
    expectNoChange = false,
    runId = null,
    skipPreflight = false,
  } = {},
) {
  fixture.sequence += 1
  const effectiveRunId = runId || `cd-wp6-en-${fixture.sequence}`
  const roundDir = path.join(fixture.root, `en-round-${fixture.sequence}`)
  const assemblyDir = path.join(roundDir, 'assembly')
  const checkpointDir = path.join(roundDir, 'checkpoint')
  const roundSourceDir = path.join(roundDir, 'sources')
  fs.mkdirSync(roundDir, { recursive: true })
  fs.mkdirSync(roundSourceDir, { recursive: true })

  // Materialize ordinary Feishu doc JSONs for this round
  for (const [token, payload] of feishuDocs.entries()) {
    writeRel(roundSourceDir, `${token}.json`, `${JSON.stringify(payload, null, 2)}\n`)
  }

  // 1. Mixed-source routing & preflight
  const routingContext = sharedRouting.createRoutingContext({
    site: 'en',
    records,
    tables,
    repositoryRoot: fixture.masterRoot,
    baselineRoot: fixture.devRoot,
    masterCommit: fixture.masterCommit,
  })
  if (!skipPreflight) {
    const preflight = validateGuidesBasePreflight({ site: 'en', tables, records, routingContext })
    if (preflight.routing_errors?.length) {
      const err = preflight.routing_errors[0]
      throw Object.assign(new Error(`${err.code}: ${err.message}`), { code: err.code, detail: preflight.routing_errors })
    }
  }

  // 2. Scrape navigation & build schema-v3 candidate snapshot
  const scraper = new Scraper(ROOT_TOKEN, 'base:*', 'wiki', roundSourceDir)
  scraper.records = records
  scraper.base_tables = tables
  scraper.routingContext = routingContext
  await scraper.__apply_base_navigation()

  const candidate = createSourceSnapshot({
    manualName: 'guides',
    buildEnv: 'uat',
    docSourceDir: roundSourceDir,
    baseAppToken: 'app-replay',
    records,
    routingContext,
  })
  candidate.generated_at = FIXED_TIME
  candidate.source_dir = './packages/docs-tooling/src/lark/meta/sources/guides'

  // 3. Clone isolated devCommit into assembly workspace
  git(fixture.root, 'clone', '--quiet', fixture.devRoot, assemblyDir)
  git(assemblyDir, 'checkout', '--quiet', '--detach', fixture.devCommit)

  const candidatePath = path.join(
    assemblyDir,
    'packages/docs-tooling/src/lark/meta/reports/guides-source-snapshot-candidate.json',
  )
  writeRel(
    assemblyDir,
    'packages/docs-tooling/src/lark/meta/reports/guides-source-snapshot-candidate.json',
    `${JSON.stringify(candidate, null, 2)}\n`,
  )

  const prevSnapAbs = path.join(fixture.devRoot, REAL_ASSET_PATHS.snapshot)
  const previousSnapshotPath = fs.existsSync(prevSnapAbs) ? prevSnapAbs : null

  const cloudPages = [
    ...new Set(
      (candidate.records || [])
        .filter(r => r.source_kind === 'cloud-page')
        .map(r => r.cloud_page?.page)
        .filter(Boolean),
    ),
  ]
  const siteIndex = await buildPinnedSiteIndex(fixture.masterRoot, fixture.devRoot, fixture.masterCommit, cloudPages)

  // 4. Generate Cloud-only sources strictly from pinned masterCommit
  const genResult = await cloudSources.generateCloudSources({
    workspace: fixture.masterRoot,
    baselineRoot: fixture.devRoot,
    masterSha: fixture.masterCommit,
    devBaselineSha: fixture.devCommit,
    snapshotPath: candidatePath,
    previousSnapshotPath,
    outDir: path.join(assemblyDir, cloudBundle.ROOT),
    runId: effectiveRunId,
    siteIndex,
  })

  // 5. Run DocWriter for both guides (zilliz.saas) & guides-byoc (zilliz.paas), including legacy Feishu link resolution
  const bundleDir = path.join(assemblyDir, cloudBundle.ROOT)
  const handoff = !genResult.skipped && fs.existsSync(bundleDir)
    ? cloudBundle.loadBundle(bundleDir, { masterSha: fixture.masterCommit, devBaselineSha: fixture.devCommit })
    : null

  const sidebars = {}
  const sourceIndex = LarkSourceIndex.load(roundSourceDir)
  for (const [manual, target, physical] of [
    ['guides', 'zilliz.saas', 'guides'],
    ['guides-byoc', 'zilliz.paas', 'byoc'],
  ]) {
    const writer = new DocWriter(
      ROOT_TOKEN,
      'base:*',
      'default',
      roundSourceDir,
      null,
      target,
      true,
      false,
      null,
      null,
      sourceIndex,
    )
    if (handoff) {
      writer.cloudBundle = handoff
      writer.cloudWorkspace = assemblyDir
    }
    const stageTutorialsDir = path.join(assemblyDir, `tmp/docs-tooling/en/${manual}/content/en/${physical}/tutorials`)
    fs.mkdirSync(stageTutorialsDir, { recursive: true })
    try {
      await writer.write_docs(stageTutorialsDir, ROOT_TOKEN)
      sidebars[manual] = [
        { type: 'doc', id: 'tutorials/home' },
        ...(await writer.generate_sidebar(`content/en/${physical}/tutorials`, `content/en/${physical}`)),
      ]
    } finally {
      writer.destroy()
    }

    if (handoff) {
      cloudBundle.restoreTableFallbacks(handoff, assemblyDir, `tmp/docs-tooling/en/${manual}/content/en/${physical}/tutorials`, {
        includeOutsideOwnedPath: true,
      })
    }

    // Preserve home.md while replacing ordinary Feishu tutorials outputs
    const liveTutorialsDir = path.join(assemblyDir, 'content/en', physical, 'tutorials')
    const homeFile = path.join(liveTutorialsDir, 'home.md')
    const savedHome = fs.existsSync(homeFile) ? fs.readFileSync(homeFile) : null
    fs.rmSync(liveTutorialsDir, { recursive: true, force: true })
    fs.cpSync(stageTutorialsDir, liveTutorialsDir, { recursive: true })
    if (savedHome) writeRel(assemblyDir, `content/en/${physical}/tutorials/home.md`, savedHome)
    writeRel(assemblyDir, `generated/en/sidebars/${manual}.sidebar.js`, `module.exports = ${JSON.stringify(sidebars[manual], null, 2)}\n`)
  }

  // 6. Finalize Cloud publication & promote snapshot (materialize candidate before promoteCloudSnapshot overlays cloud records)
  const finalized = cloudSources.finalizeCloudPublication({
    workspace: assemblyDir,
    masterSha: fixture.masterCommit,
    devBaselineSha: fixture.devCommit,
  })
  const candidateSnapshot = JSON.parse(fs.readFileSync(candidatePath, 'utf8'))
  const existingSnapshotPath = path.join(assemblyDir, REAL_ASSET_PATHS.snapshot)
  const existingSnapshot = fs.existsSync(existingSnapshotPath)
    ? JSON.parse(fs.readFileSync(existingSnapshotPath, 'utf8'))
    : null
  const existingCloudJson = JSON.stringify((existingSnapshot?.records || []).filter(r => r.source_kind === 'cloud-page'))
  const candidateCloudJson = JSON.stringify((candidateSnapshot.records || []).filter(r => r.source_kind === 'cloud-page'))
  if (!existingSnapshot || existingCloudJson !== candidateCloudJson || (existingSnapshot.records || []).length !== (candidateSnapshot.records || []).length) {
    // Only refresh snapshot base when record inventory/cloud metadata actually changed; preserves byte-identical warm reuse
    const mergedSnapshot = {
      ...candidateSnapshot,
      generated_at: existingSnapshot?.generated_at || candidateSnapshot.generated_at,
    }
    writeRel(assemblyDir, REAL_ASSET_PATHS.snapshot, `${JSON.stringify(mergedSnapshot, null, 2)}\n`)
  }
  const promoted = cloudSources.promoteCloudSnapshot({
    workspace: assemblyDir,
    candidatePath,
    outputPath: existingSnapshotPath,
    sourceBranch: 'dev',
    masterSha: fixture.masterCommit,
    devBaselineSha: fixture.devCommit,
  })

  for (const [manual, target, physical] of [
    ['guides', 'zilliz.saas', 'guides'],
    ['guides-byoc', 'zilliz.paas', 'byoc'],
  ]) {
    validateGuidesSourceContract({
      snapshot: promoted,
      site: 'en',
      target,
      outputDir: path.join(assemblyDir, 'content/en', physical, 'tutorials'),
      sidebar: sidebars[manual],
      cloudActiveState: genResult.bundle?.effective_active || finalized.active,
    })
  }
  cloudSources.validateCloudPublication({
    workspace: assemblyDir,
    snapshotPath: path.join(assemblyDir, REAL_ASSET_PATHS.snapshot),
  })

  // Remove staging bundle before creating checkpoint
  fs.rmSync(path.join(assemblyDir, 'tmp'), { recursive: true, force: true })
  fs.rmSync(path.join(assemblyDir, 'packages/docs-tooling/src/lark/meta/reports'), { recursive: true, force: true })

  // 7. Create EN checkpoint artifact & publish atomically to isolated bare remote
  const prevSite = process.env.ZDOC_SITE
  process.env.ZDOC_SITE = 'en'
  const validateCmd = `node '${path.join(__dirname, 'guides-cloud-sources.js').replaceAll("'", "'\\''")}' --operation validate --workspace . --snapshot ${REAL_ASSET_PATHS.snapshot}`
  let manifest
  try {
    manifest = await createCheckpointArtifact({
      group: 'guides',
      masterSha: fixture.masterCommit,
      devBaselineSha: fixture.devCommit,
      baselineDir: fixture.devRoot,
      workspace: assemblyDir,
      output: checkpointDir,
      validationCommands: [validateCmd],
      createdAt: FIXED_TIME,
    })
  } finally {
    if (prevSite === undefined) delete process.env.ZDOC_SITE
    else process.env.ZDOC_SITE = prevSite
  }

  git(fixture.devRoot, 'fetch', '--quiet', fixture.masterRoot, fixture.masterCommit)
  const runnerTemp = path.join(roundDir, 'runner-temp')
  fs.mkdirSync(runnerTemp, { recursive: true })

  const phases = []
  const pubResult = await publishCheckpointTransaction({
    repositoryRoot: fixture.devRoot,
    dependencyRoot: TOOLING,
    artifactDir: checkpointDir,
    remote: 'replay',
    runnerTemp,
    unit: {
      unitKey: 'source/guides-en-cloud',
      group: 'guides',
      toolingSha: fixture.masterCommit,
      sourceBaselineSha: fixture.devCommit,
      targetBranch: 'dev',
      commitMessage: `docs(guides): cloud replay round ${fixture.sequence}`,
      validationCommands: [validateCmd],
      environment: { SITE: 'en', ZDOC_SITE: 'en' },
    },
    log: line => phases.push(line),
  })

  if (expectNoChange) {
    assert.equal(pubResult.status, 'no_changes', JSON.stringify(pubResult))
    assert.deepEqual(pubResult.commitShas, [])
    assert.equal(pubResult.resultSha, fixture.devCommit)
    assert.equal(git(fixture.bareRemote, 'rev-parse', 'refs/heads/dev'), fixture.devCommit)
    return { genResult, finalized, promoted, manifest, pubResult, changed: [], phases, routingContext }
  }

  assert.equal(pubResult.status, 'published', JSON.stringify(pubResult))
  assert.equal(pubResult.commitShas.length, 1)
  assert.equal(git(fixture.bareRemote, 'rev-parse', 'refs/heads/dev'), pubResult.resultSha)

  const changed = git(fixture.devRoot, 'diff-tree', '--no-commit-id', '--name-only', '-r', pubResult.resultSha)
    .split('\n')
    .filter(Boolean)

  git(fixture.devRoot, 'merge', '--quiet', '--ff-only', pubResult.resultSha)
  fixture.devCommit = pubResult.resultSha

  return { genResult, finalized, promoted, manifest, pubResult, changed, phases, routingContext, sidebars }
}

async function runZhLocalizedRound(
  fixture,
  {
    records = [],
    promoteByPageUrl = null,
    promoteByPage = null,
    expectNoChange = false,
    runId = null,
  } = {},
) {
  fixture.sequence += 1
  const effectiveRunId = runId || `cd-wp6-zh-${fixture.sequence}`
  const roundDir = path.join(fixture.root, `zh-round-${fixture.sequence}`)
  const bundleDir = path.join(roundDir, 'bundle')
  const assemblyDir = path.join(roundDir, 'assembly')
  const checkpointDir = path.join(roundDir, 'checkpoint')
  fs.mkdirSync(roundDir, { recursive: true })

  const bundle = await localizedWorkflow.generateLocalizedSources({
    records,
    repositoryRoot: fixture.masterRoot,
    baselineRoot: fixture.devRoot,
    masterCommit: fixture.masterCommit,
    devCommit: fixture.devCommit,
    out: bundleDir,
    runId: effectiveRunId,
    promoteByPageUrl,
    promoteByPage,
  })
  assert.ok(bundle, 'Expected non-null localized bundle')

  git(fixture.root, 'clone', '--quiet', fixture.devRoot, assemblyDir)
  git(assemblyDir, 'checkout', '--quiet', '--detach', fixture.devCommit)

  const finalized = localizedWorkflow.finalizeLocalizedPublication({
    workspace: assemblyDir,
    bundleRoot: bundleDir,
    masterSha: fixture.masterCommit,
    devBaselineSha: fixture.devCommit,
  })
  assert.ok(finalized)

  const validated = localizedWorkflow.validateLocalizedPublication({ workspace: assemblyDir })
  assert.equal(validated.valid, true)

  const prevSite = process.env.ZDOC_SITE
  process.env.ZDOC_SITE = 'zh-CN'
  const validateCmd = `node '${path.join(__dirname, 'guides-localized-sources.js').replaceAll("'", "'\\''")}' --operation validate --workspace .`
  let manifest
  try {
    manifest = await createCheckpointArtifact({
      group: 'guides',
      masterSha: fixture.masterCommit,
      devBaselineSha: fixture.devCommit,
      baselineDir: fixture.devRoot,
      workspace: assemblyDir,
      output: checkpointDir,
      validationCommands: [validateCmd],
      createdAt: FIXED_TIME,
    })
  } finally {
    if (prevSite === undefined) delete process.env.ZDOC_SITE
    else process.env.ZDOC_SITE = prevSite
  }

  git(fixture.devRoot, 'fetch', '--quiet', fixture.masterRoot, fixture.masterCommit)
  const runnerTemp = path.join(roundDir, 'runner-temp')
  fs.mkdirSync(runnerTemp, { recursive: true })

  const phases = []
  const pubResult = await publishCheckpointTransaction({
    repositoryRoot: fixture.devRoot,
    dependencyRoot: TOOLING,
    artifactDir: checkpointDir,
    remote: 'replay',
    runnerTemp,
    unit: {
      unitKey: 'source/guides-zh-CN',
      group: 'guides',
      toolingSha: fixture.masterCommit,
      sourceBaselineSha: fixture.devCommit,
      targetBranch: 'dev',
      commitMessage: `docs(guides-zh-CN): localized cloud replay round ${fixture.sequence}`,
      validationCommands: [validateCmd],
      environment: { SITE: 'zh-CN', ZDOC_SITE: 'zh-CN' },
    },
    log: line => phases.push(line),
  })

  if (expectNoChange) {
    assert.equal(pubResult.status, 'no_changes', JSON.stringify(pubResult))
    assert.deepEqual(pubResult.commitShas, [])
    assert.equal(pubResult.resultSha, fixture.devCommit)
    assert.equal(git(fixture.bareRemote, 'rev-parse', 'refs/heads/dev'), fixture.devCommit)
    return { bundle, finalized, manifest, pubResult, changed: [], phases }
  }

  assert.equal(pubResult.status, 'published', JSON.stringify(pubResult))
  assert.equal(pubResult.commitShas.length, 1)
  assert.equal(git(fixture.bareRemote, 'rev-parse', 'refs/heads/dev'), pubResult.resultSha)

  const changed = git(fixture.devRoot, 'diff-tree', '--no-commit-id', '--name-only', '-r', pubResult.resultSha)
    .split('\n')
    .filter(Boolean)

  git(fixture.devRoot, 'merge', '--quiet', '--ff-only', pubResult.resultSha)
  fixture.devCommit = pubResult.resultSha

  return { bundle, finalized, manifest, pubResult, changed, phases }
}

function assertStrictWriteBoundaryIsolation(fixture, commitSha, baseCommitSha, { site = 'en' } = {}) {
  const changed = git(fixture.devRoot, 'diff-tree', '--no-commit-id', '--name-only', '-r', commitSha)
    .split('\n')
    .filter(Boolean)

  for (const file of changed) {
    const allowedEn =
      (file.startsWith('content/en/guides/') && file !== 'content/en/guides/tutorials/home.md' && file !== 'content/en/guides/home.md') ||
      (file.startsWith('content/en/byoc/') && file !== 'content/en/byoc/tutorials/home.md' && file !== 'content/en/byoc/home.md') ||
      file.startsWith('generated/en/manifests/cloud-pages/guides/') ||
      file === 'generated/en/sidebars/guides.sidebar.js' ||
      file === 'generated/en/sidebars/guides-byoc.sidebar.js' ||
      file === REAL_ASSET_PATHS.snapshot

    const allowedZh =
      ((file.startsWith('content/zh-CN/guides/') || file.startsWith('content/zh-CN/byoc/')) &&
        !file.startsWith('content/zh-CN/guides/tutorials/tools/') &&
        file !== 'content/zh-CN/guides/tutorials/home.md' &&
        file !== 'content/zh-CN/byoc/tutorials/home.md') ||
      file.startsWith('generated/zh-CN/manifests/localized-pages/guides/')

    const allowed = site === 'en' ? allowedEn : allowedZh
    assert.ok(allowed, `Checkpoint commit violated ${site} Guides write boundary: ${file}`)
  }

  const crossSiteProtected =
    site === 'en'
      ? [
          'content/en/guides/tutorials/home.md',
          'content/en/byoc/tutorials/home.md',
          'content/en/reference/api/restful/restful/rest-untouched.md',
          'i18n/ja-JP/docusaurus-plugin-content-docs/current/tutorials/ja-untouched.md',
          'content/zh-CN/reference/api/restful/restful/rest-untouched.md',
          'content/zh-CN/guides/tutorials/tools/cli-untouched.md',
          'content/zh-CN/guides/tutorials/home.md',
        ]
      : [
          'content/en/guides/tutorials/home.md',
          'content/en/byoc/tutorials/home.md',
          'content/en/reference/api/restful/restful/rest-untouched.md',
          'i18n/ja-JP/docusaurus-plugin-content-docs/current/tutorials/ja-untouched.md',
          'content/zh-CN/reference/api/restful/restful/rest-untouched.md',
          'content/zh-CN/guides/tutorials/tools/cli-untouched.md',
          'content/zh-CN/guides/tutorials/home.md',
          'content/zh-CN/byoc/tutorials/home.md',
        ]

  for (const file of crossSiteProtected) {
    assert.equal(
      git(fixture.devRoot, 'show', `${commitSha}:${file}`),
      git(fixture.devRoot, 'show', `${baseCommitSha}:${file}`),
      `Protected file must remain byte-identical on ${site} publish: ${file}`,
    )
  }
}

function createOfflineImageFetch({ statusByUrl = {}, defaultStatus = 200, contentType = 'image/png' } = {}) {
  const calls = []
  const fetchImpl = async (url, init = {}) => {
    const target = String(url)
    calls.push({ url: target, method: init.method || 'GET' })
    const status = Object.hasOwn(statusByUrl, target) ? statusByUrl[target] : defaultStatus
    return {
      ok: status >= 200 && status < 300,
      status,
      headers: {
        get(name) {
          if (status !== 200) return null
          return String(name).toLowerCase() === 'content-type' ? contentType : null
        },
      },
    }
  }
  return { fetchImpl, calls }
}

async function verifyRetainedCheckpointRoot(retainedCheckpointRoot, { expectedMasterSha = null } = {}) {
  const resolved = path.resolve(retainedCheckpointRoot)
  if (!fs.existsSync(resolved)) {
    throw new Error(`Retained checkpoint root does not exist: ${resolved}`)
  }
  const tmpRoot = fs.realpathSync(os.tmpdir())
  const scratchDir = fs.mkdtempSync(path.join(tmpRoot, 'cd-wp6-preflight-'))
  const verified = []
  try {
    const entries = fs.readdirSync(resolved, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))
    for (const entry of entries) {
      const abs = path.join(resolved, entry.name)
      if (entry.isFile() && /\.(?:tar|tgz|tar\.gz)$/i.test(entry.name)) {
        // Validate archive structure and entry safety BEFORE extracting manifest bytes from tar
        inspectArchive(abs)
        const manifestBytes = execFileSync('tar', ['-xOf', abs, 'checkpoint-group/manifest.json'], {
          maxBuffer: 2 * 1024 * 1024,
        })
        const inspectedManifest = JSON.parse(manifestBytes.toString('utf8'))
        const targetMasterSha = expectedMasterSha || inspectedManifest.masterSha
        const manifestOut = path.join(scratchDir, `${verified.length}-${entry.name}.json`)
        const archiveResult = preflightCheckpointArchive({
          archive: abs,
          manifestOutput: manifestOut,
          group: 'guides',
          masterSha: targetMasterSha,
        })
        verified.push({
          kind: 'archive',
          name: entry.name,
          sha256: sha256(fs.readFileSync(abs)),
          group: archiveResult.manifest.group,
          masterSha: archiveResult.manifest.masterSha,
          fileCount: archiveResult.manifest.files.length,
        })
      } else if (entry.isDirectory() && fs.existsSync(path.join(abs, 'manifest.json'))) {
        const manifest = await validateCheckpointArtifact(abs, { group: 'guides' })
        if (expectedMasterSha && manifest.masterSha !== expectedMasterSha) {
          throw new Error(`Checkpoint directory masterSha mismatch: expected ${expectedMasterSha}, got ${manifest.masterSha}`)
        }
        verified.push({
          kind: 'directory',
          name: entry.name,
          manifestSha256: sha256(fs.readFileSync(path.join(abs, 'manifest.json'))),
          group: manifest.group,
          masterSha: manifest.masterSha,
          fileCount: manifest.files.length,
        })
      }
    }
    return verified
  } finally {
    fs.rmSync(scratchDir, { recursive: true, force: true })
  }
}

async function runAllReplayScenarios({ evidenceRoot = null, retainedCheckpointRoot = null } = {}) {
  const realAssets = loadRealRepoAssets()
  const report = {
    kind: 'cloud-pages-isolated-bare-remote-replay',
    generated_at: FIXED_TIME,
    retained_repo_assets: {
      snapshot: { path: realAssets.snapshot.path, sha256: realAssets.snapshot.sha256, record_count: realAssets.snapshotJson.records.length },
      en_variables: { path: realAssets.enVariables.path, sha256: realAssets.enVariables.sha256 },
      en_product_names: { path: realAssets.enProductNames.path, sha256: realAssets.enProductNames.sha256 },
      en_tabs_rules: { path: realAssets.enTabsRules.path, sha256: realAssets.enTabsRules.sha256 },
      zh_variables: { path: realAssets.zhVariables.path, sha256: realAssets.zhVariables.sha256 },
    },
    scenarios: [],
  }

  if (retainedCheckpointRoot) {
    report.retained_checkpoints = await verifyRetainedCheckpointRoot(retainedCheckpointRoot)
  }

  // Seeding the real snapshot's pinned pages (cloud-docs and shared-docs alike)
  // only widens routing availability for the fixture-local scenarios; the
  // real-head routing canary below needs it to route the retained snapshot's
  // head exactly as production's pinned master would.
  const fx = createIsolatedFixture(null, { seedRealCloudPages: true })
  const initialDevSha = fx.devCommit

  try {
    // Real-head routing canary: route the retained snapshot's head through the
    // real routing context while the fixture master is still pristine. The head
    // legitimately mixes every route shape — Feishu documents, cloud-docs pages,
    // and shared-docs pages — so the seeded real pinned pages plus shared-page
    // availability derived the way production derives it (sharedPageFetch ->
    // pinnedSharedPages) must route the whole scanned head with zero errors.
    // This runs before scenarios 1-7 because they legitimately reshape the
    // fixture master (the shared-config convergence check removes
    // `shared-docs/`). Shared-page snapshot records need the production render
    // identity (pinned engine digest + overlay inventory) that only the
    // shared-page fetch pipeline computes; the shared-pages replay suites own
    // that stage, so the canary ends at routing. A future routing shape fails
    // here loudly instead of at sync time.
    const headScanRecords = realAssets.snapshotJson.records.slice(0, 30).map((row, index) => ({
      record_id: row.record_id,
      base_table_id: row.table_id,
      base_table_name: row.table_name,
      base_record_index: index,
      fields: {
        Docs: { text: row.title, link: row.doc_link },
        Slug: row.slug,
        Labels: row.title,
        'Placement Type': row.placement_type || 'canonical',
        Targets: ['Zilliz.SaaS', 'Zilliz.BYOC'],
        Status: 'Published',
      },
    }))
    const headTables = [...new Map(headScanRecords.map(r => [r.base_table_id, { table_id: r.base_table_id, name: r.base_table_name }])).values()]
    const realHeadRouting = sharedRouting.createRoutingContext({
      site: 'en',
      tables: headTables,
      records: headScanRecords,
      repositoryRoot: fx.masterRoot,
      baselineRoot: fx.devRoot,
      masterCommit: fx.masterCommit,
      availablePages: sharedRouting.pinnedSharedPages(
        fx.masterRoot,
        fx.masterCommit,
        headScanRecords.map(row => sharedRouting.recordLink(row)),
      ),
    })
    assert.equal(realHeadRouting.errors.length, 0)

    // The canary sits inside the try so an assertion failure (its designed
    // failure mode on real-asset drift) still reaches the finally cleanup
    // instead of leaking the fixture's temporary git repos and copied pages.

    // 1. Cold EN Cloud publish + Warm zero-drift reuse
    const r1 = await runEnCloudRound(fx, { runId: 's1-cold' })
    assert.deepEqual(
      r1.genResult.bundle.outcomes.map(o => [o.page, o.status]),
      [
        ['billing-overview', 'success'],
        ['access-overview', 'success'],
      ],
    )
    assertStrictWriteBoundaryIsolation(fx, r1.pubResult.resultSha, initialDevSha, { site: 'en' })
    assert.ok(fs.existsSync(path.join(fx.devRoot, 'content/en/guides/tutorials/management/billing-overview.md')))
    assert.ok(fs.existsSync(path.join(fx.devRoot, 'content/en/byoc/tutorials/management/billing-overview.md')))
    assert.ok(fs.existsSync(path.join(fx.devRoot, 'generated/en/manifests/cloud-pages/guides/active.json')))
    assert.ok(fs.existsSync(path.join(fx.devRoot, 'generated/en/manifests/shared-pages/guides/legacy-shared.json')))
    // Verify legacy shared-pages/ receipt coexists cleanly and enforces OWNERSHIP_REVERTED without colliding with cloud-pages/
    assert.throws(
      () =>
        sharedRouting.createRoutingContext({
          site: 'en',
          tables: fx.tables,
          repositoryRoot: fx.masterRoot,
          baselineRoot: fx.devRoot,
          masterCommit: fx.masterCommit,
          active: readSharedActiveState(fx.devRoot, 'guides'),
          records: [
            ...fx.records,
            feishuBaseRecord('rec-shared-legacy', 'legacy-shared', 'wikcnLegacyShared', { order: 2 }),
          ],
        }),
      /OWNERSHIP_REVERTED/,
    )
    // Verify SHARED_CONFIG_LEGACY_DRIFT through the real PR-check & shared-config loader path
    writeRel(fx.masterRoot, 'shared-docs/guides/Variables.json', '{}\n')
    let driftJson = ''
    const driftCode = await runPrCheck(
      {
        root: path.join(fx.masterRoot, 'cloud-docs/guides'),
        repositoryRoot: fx.masterRoot,
        pages: ['billing-overview'],
        skipImageReachability: true,
        json: true,
      },
      text => { driftJson += text },
      () => {},
    )
    assert.equal(driftCode, 1)
    assert.ok(JSON.parse(driftJson).errors.some(e => e.code === 'SHARED_CONFIG_LEGACY_DRIFT'))
    assert.throws(
      () => resolveGuidesSharedConfigSync({ site: 'en', repositoryRoot: fx.masterRoot }),
      /SHARED_CONFIG_LEGACY_DRIFT/,
    )
    fs.rmSync(path.join(fx.masterRoot, 'shared-docs'), { recursive: true, force: true })

    // Warm zero-drift run reuses both pages from dev baseline (zero MDX, receipt, active.json, or snapshot diffs)
    const r1Warm = await runEnCloudRound(fx, { runId: 's1-warm' })
    assert.deepEqual(
      r1Warm.genResult.bundle.outcomes.map(o => [o.page, o.status]),
      [
        ['billing-overview', 'reused'],
        ['access-overview', 'reused'],
      ],
    )
    assert.deepEqual(r1Warm.changed, ['generated/en/manifests/cloud-pages/guides/_publication.json'])

    // Even when Feishu record_id drifts, pages are still reused while active.json updates last_seen_record_id
    const driftedRecords = [
      cloudBaseRecord('rec-cloud-billing-MOVED', 'billing-overview', 'tutorials/management/billing-overview', {
        targets: ['Zilliz.SaaS'],
        order: 0,
        labels: 'Billing Overview',
      }),
      cloudBaseRecord('rec-cloud-access-MOVED', 'access-overview', 'tutorials/management/access-overview', {
        targets: ['Zilliz.SaaS'],
        order: 1,
        labels: 'Access Overview',
      }),
    ]
    const r1RecordDrift = await runEnCloudRound(fx, { records: driftedRecords, runId: 's1-record-drift' })
    assert.deepEqual(
      r1RecordDrift.genResult.bundle.outcomes.map(o => [o.page, o.status]),
      [
        ['billing-overview', 'reused'],
        ['access-overview', 'reused'],
      ],
    )
    const driftedActive = JSON.parse(
      fs.readFileSync(path.join(fx.devRoot, 'generated/en/manifests/cloud-pages/guides/active.json'), 'utf8'),
    )
    assert.equal(
      driftedActive.pages.find(p => p.page === 'billing-overview')?.last_seen_record_id,
      'rec-cloud-billing-MOVED',
    )
    report.scenarios.push({
      id: 1,
      name: 'cloud-cold-publish-and-warm-zero-drift-reuse',
      status: 'passed',
      coldSha: r1.pubResult.resultSha,
      warmChanged: r1Warm.changed,
      recordDriftReuseSha: r1RecordDrift.pubResult.resultSha,
    })

    // 2. Mixed source.md + Feishu Bitable updates (and dirty worktree ignored + legacy Feishu link rewrite)
    const origBillingMd = fs.readFileSync(
      path.join(fx.masterRoot, 'cloud-docs/guides/pages/billing-overview/source.md'),
      'utf8',
    )
    writeRel(
      fx.masterRoot,
      'cloud-docs/guides/pages/billing-overview/source.md',
      origBillingMd.replace('Review monthly invoice cycles', 'Review updated monthly invoice cycles v2'),
    )
    fx.masterCommit = commitAll(fx.masterRoot, 'update billing-overview source.md')
    // Inject dirty uncommitted worktree edit that MUST be ignored
    writeRel(
      fx.masterRoot,
      'cloud-docs/guides/pages/billing-overview/source.md',
      '# DIRTY_UNCOMMITTED_LEAK\n',
    )

    const mixedRecords = [
      ...driftedRecords,
      feishuBaseRecord('rec-feishu-reader', 'billing-faq', 'wikcnFeishuReader', {
        order: 2,
        labels: 'Billing FAQ',
      }),
    ]
    fx.feishuDocs.set(
      'wikcnFeishuReader',
      makeFeishuDocPayload(
        'wikcnFeishuReader',
        'billing-faq',
        'Billing FAQ',
        ['Updated Feishu ordinary content v2.'],
        [{ url: 'https://zilliverse.feishu.cn/wiki/doxcnBillingLegacy#billing-cycles', title: 'Billing Cycles', token: 'doxcnBillingLegacy' }],
      ),
    )
    const r2 = await runEnCloudRound(fx, { records: mixedRecords, runId: 's2-mixed' })
    git(fx.masterRoot, 'checkout', '--', 'cloud-docs/guides/pages/billing-overview/source.md')
    const publishedBilling = fs.readFileSync(
      path.join(fx.devRoot, 'content/en/guides/tutorials/management/billing-overview.md'),
      'utf8',
    )
    assert.match(publishedBilling, /Review updated monthly invoice cycles v2/)
    assert.doesNotMatch(publishedBilling, /DIRTY_UNCOMMITTED_LEAK/)
    const publishedReader = fs.readFileSync(
      path.join(fx.devRoot, 'content/en/guides/tutorials/management/billing-faq.md'),
      'utf8',
    )
    assert.match(publishedReader, /Updated Feishu ordinary content v2/)
    assert.match(publishedReader, /\/docs\/billing-overview#billing-cycles/)

    // Also update config/guides/en/Variables.json with unchanged Feishu records -> cache invalidation & updated MDX
    const billingReceiptBeforeVars = JSON.parse(
      fs.readFileSync(path.join(fx.devRoot, 'generated/en/manifests/cloud-pages/guides/billing-overview.json'), 'utf8'),
    )
    const varsObj = JSON.parse(fs.readFileSync(path.join(fx.masterRoot, REAL_ASSET_PATHS.enVariables), 'utf8'))
    varsObj.product_name = 'Zilliz Cloud vNext'
    writeRel(fx.masterRoot, REAL_ASSET_PATHS.enVariables, `${JSON.stringify(varsObj, null, 2)}\n`)
    fx.masterCommit = commitAll(fx.masterRoot, 'update EN Variables.json product_name')
    const r2Vars = await runEnCloudRound(fx, { records: mixedRecords, runId: 's2-vars-invalidation' })
    assert.equal(r2Vars.genResult.bundle.outcomes.find(o => o.page === 'billing-overview').status, 'success')
    const billingAfterVars = fs.readFileSync(
      path.join(fx.devRoot, 'content/en/guides/tutorials/management/billing-overview.md'),
      'utf8',
    )
    assert.match(billingAfterVars, /Zilliz Cloud vNext/)
    const billingReceiptAfterVars = JSON.parse(
      fs.readFileSync(path.join(fx.devRoot, 'generated/en/manifests/cloud-pages/guides/billing-overview.json'), 'utf8'),
    )
    assert.notEqual(billingReceiptAfterVars.shared_config_sha256, billingReceiptBeforeVars.shared_config_sha256)
    report.scenarios.push({
      id: 2,
      name: 'mixed-cloud-git-and-feishu-bitable-atomic-publish',
      status: 'passed',
      resultSha: r2Vars.pubResult.resultSha,
    })

    // 3. Localized cloud_page mode (en_source.cloud_page + ZH Variables.json + PROMOTE_EN_MISMATCH)
    const enSnapCheck = await readVerifiedEnSnapshot({
      devRoot: fx.devRoot,
      manual: 'guides',
      cloudPage: 'billing-overview',
    })
    assert.equal('snapshot' in enSnapCheck, true)
    assert.equal(enSnapCheck.snapshot.provenance.provenanceMode, 'cloud-receipt')
    const enBillingReceipt = JSON.parse(
      fs.readFileSync(path.join(fx.devRoot, 'generated/en/manifests/cloud-pages/guides/billing-overview.json'), 'utf8'),
    )
    const enBillingSaasOut = enBillingReceipt.outputs.find(o => o.manual === 'guides')

    const zhCloudSourceMd = `# 计费概览

使用 {{var.product_name}} 管理 {{var.connection_target}} 的账单。

<NextChannel action="exclude">
旧版计费说明。
</NextChannel>

<NextChannel action="include">
新版计费说明。
</NextChannel>

<include target="saas">
SaaS 按量计费说明。
</include>

<include target="paas">
BYOC 专属计费说明。
</include>
`
    writeRel(
      fx.masterRoot,
      'localized-docs/zh-CN/guides/pages/billing-overview/page.yaml',
      `schema_version: 1
mode: incremental
en_source:
  manual: guides
  cloud_page: billing-overview
publish:
  - manual: guides
    path: tutorials/management/billing-overview
  - manual: guides-byoc
    path: tutorials/management/billing-overview
`,
    )
    writeRel(fx.masterRoot, 'localized-docs/zh-CN/guides/pages/billing-overview/source.md', zhCloudSourceMd)
    writeRel(
      fx.masterRoot,
      'localized-docs/zh-CN/guides/pages/billing-overview/.baseline.json',
      makeZhCloudBaselineJson(
        'billing-overview',
        'billing-overview',
        zhCloudSourceMd,
        fx.devCommit,
        enBillingSaasOut.path,
        enBillingSaasOut.sha256,
        enBillingSaasOut.channels.next_sha256,
      ),
    )

    // 4. Seed localized zh_only page simultaneously for Scenarios 3 & 4
    writeRel(
      fx.masterRoot,
      'localized-docs/zh-CN/guides/pages/aliyun-marketplace/page.yaml',
      `schema_version: 1
mode: zh_only
publish:
  - manual: guides
    path: tutorials/management/aliyun-marketplace
metadata:
  beta: PUBLIC
`,
    )
    writeRel(
      fx.masterRoot,
      'localized-docs/zh-CN/guides/pages/aliyun-marketplace/source.md',
      `# 阿里云市场购买指南

通过阿里云市场订阅 {{var.product_name}}。
`,
    )
    fx.masterCommit = commitAll(fx.masterRoot, 'add zh cloud_page and zh_only pages')

    const zhRecords = [
      zhBaseRecord('rec-zh-billing', 'billing-overview', 'tutorials/management/billing-overview', { order: 0 }),
      zhBaseRecord('rec-zh-aliyun', 'aliyun-marketplace', 'tutorials/management/aliyun-marketplace', { order: 1 }),
    ]
    const devBeforeZh = fx.devCommit
    const r3 = await runZhLocalizedRound(fx, { records: zhRecords, runId: 's3-zh-cold' })
    assertStrictWriteBoundaryIsolation(fx, r3.pubResult.resultSha, devBeforeZh, { site: 'zh-CN' })
    assert.ok(fs.existsSync(path.join(fx.devRoot, 'content/zh-CN/guides/tutorials/management/billing-overview.md')))
    assert.ok(fs.existsSync(path.join(fx.devRoot, 'content/zh-CN/byoc/tutorials/management/billing-overview.md')))
    assert.ok(fs.existsSync(path.join(fx.devRoot, 'content/zh-CN/guides/tutorials/management/aliyun-marketplace.md')))

    // Promote mismatch check -> PROMOTE_EN_MISMATCH
    const r3Mismatch = await runZhLocalizedRound(fx, {
      records: zhRecords,
      promoteByPageUrl: {
        'tutorials/management/billing-overview': { expectedEnNextSha: 'f'.repeat(64) },
      },
      runId: 's3-zh-mismatch',
    })
    assert.equal(r3Mismatch.bundle.outcomes.find(o => o.page === 'billing-overview').code, 'PROMOTE_EN_MISMATCH')

    // Promote matching EN cloud_page next_sha256 -> succeeds
    const r3Ok = await runZhLocalizedRound(fx, {
      records: zhRecords,
      promoteByPageUrl: {
        'tutorials/management/billing-overview': { expectedEnNextSha: enBillingSaasOut.channels.next_sha256 },
      },
      runId: 's3-zh-promote',
    })
    assert.equal(r3Ok.bundle.outcomes.find(o => o.page === 'billing-overview').status, 'success')
    assert.match(
      fs.readFileSync(path.join(fx.devRoot, 'content/zh-CN/guides/tutorials/management/billing-overview.md'), 'utf8'),
      /新版计费说明/,
    )

    // Verify zh_only schedule skip & illegal .baseline.json guard
    const zhOnlyCfg = parseLocalizedPageConfig(
      'aliyun-marketplace',
      fs.readFileSync(path.join(fx.masterRoot, 'localized-docs/zh-CN/guides/pages/aliyun-marketplace/page.yaml'), 'utf8'),
    )
    assert.equal('config' in zhOnlyCfg, true)
    const sched = planPageSchedule({
      pageId: 'aliyun-marketplace',
      pageConfig: zhOnlyCfg.config,
      lifecycleState: 'zh-only-ready',
      baseline: null,
      newEn: null,
      activePr: null,
      repo: 'zilliztech/zdoc',
      baseBranch: 'master',
      nowIso: FIXED_TIME,
    })
    assert.equal(sched.action, 'skip-zh-only')

    report.scenarios.push({
      id: 3,
      name: 'localized-cloud-page-and-promote-en-mismatch',
      status: 'passed',
      resultSha: r3Ok.pubResult.resultSha,
    })
    report.scenarios.push({
      id: 4,
      name: 'localized-zh-only-without-en-source',
      status: 'passed',
      resultSha: r3.pubResult.resultSha,
    })

    // 5. Single-page build failure fallback (broken Cloud EN page preserves previous dev bytes while healthy sibling publishes)
    const savedAccessMdx = fs.readFileSync(path.join(fx.devRoot, 'content/en/guides/tutorials/management/access-overview.md'))
    const origAccessMd = fs.readFileSync(path.join(fx.masterRoot, 'cloud-docs/guides/pages/access-overview/source.md'), 'utf8')
    const origBillingHealthy = fs.readFileSync(path.join(fx.masterRoot, 'cloud-docs/guides/pages/billing-overview/source.md'), 'utf8')
    writeRel(
      fx.masterRoot,
      'cloud-docs/guides/pages/access-overview/source.md',
      '---\nslug: /forbidden-slug\n---\n# Broken Access\n',
    )
    writeRel(
      fx.masterRoot,
      'cloud-docs/guides/pages/billing-overview/source.md',
      origBillingHealthy.replace('Review updated monthly invoice cycles v2', 'Review healthy sibling update v3'),
    )
    fx.masterCommit = commitAll(fx.masterRoot, 'break access-overview and update billing-overview')
    const r5 = await runEnCloudRound(fx, { records: mixedRecords, runId: 's5-fallback' })
    assert.equal(r5.genResult.bundle.cache_eligible, false)
    assert.equal(r5.genResult.bundle.outcomes.find(o => o.page === 'access-overview').status, 'fallback')
    assert.equal(r5.genResult.bundle.outcomes.find(o => o.page === 'billing-overview').status, 'success')
    assert.deepEqual(
      fs.readFileSync(path.join(fx.devRoot, 'content/en/guides/tutorials/management/access-overview.md')),
      savedAccessMdx,
    )
    assert.match(
      fs.readFileSync(path.join(fx.devRoot, 'content/en/guides/tutorials/management/billing-overview.md'), 'utf8'),
      /Review healthy sibling update v3/,
    )
    // Restore access-overview
    writeRel(fx.masterRoot, 'cloud-docs/guides/pages/access-overview/source.md', origAccessMd)
    fx.masterCommit = commitAll(fx.masterRoot, 'restore access-overview')
    report.scenarios.push({
      id: 5,
      name: 'single-page-failure-fallback-by-page-url',
      status: 'passed',
      resultSha: r5.pubResult.resultSha,
    })

    // 6. Image offload SHA drift & zero-binary-image guard (Plan B2)
    const imgBaseCommit = fx.masterCommit
    writeRel(fx.masterRoot, 'cloud-docs/guides/pages/access-overview/assets/diagram.png', SAMPLE_PNG_V1)
    writeRel(
      fx.masterRoot,
      'cloud-docs/guides/pages/access-overview/source.md',
      `${origAccessMd}\n![Diagram](./assets/diagram.png)\n`,
    )
    const unoffloadedSha = commitAll(fx.masterRoot, 'add local image before offload')

    // PR check fails closed with CLOUD_LOCAL_IMAGE_FORBIDDEN before offload (offline reachability active)
    const offlineOk = createOfflineImageFetch({ defaultStatus: 200 })
    let preOffloadJson = ''
    const preOffloadCheck = await runPrCheck(
      {
        root: path.join(fx.masterRoot, 'cloud-docs/guides'),
        repositoryRoot: fx.masterRoot,
        pages: ['access-overview'],
        fetchImpl: offlineOk.fetchImpl,
        json: true,
      },
      text => { preOffloadJson += text },
      () => {},
    )
    assert.equal(preOffloadCheck, 1)
    assert.ok(JSON.parse(preOffloadJson).errors.some(e => e.code === 'CLOUD_LOCAL_IMAGE_FORBIDDEN'))

    // Orphaned unreferenced binary PNG triggers CLOUD_ORPHANED_LOCAL_IMAGE in offload-images
    writeRel(fx.masterRoot, 'cloud-docs/guides/pages/access-overview/assets/orphan.png', SAMPLE_PNG_V2)
    const orphanHead = commitAll(fx.masterRoot, 'add unreferenced orphan local image')
    let orphanJson = ''
    const orphanExit = await runOffloadImages(
      {
        repositoryRoot: fx.masterRoot,
        base: imgBaseCommit,
        head: orphanHead,
        enBaseUrl: EN_IMAGE_BED_URL,
        enBucket: 'zdoc-images',
        s3Client: fx.imageStore.s3Client,
        ossClient: fx.imageStore.ossClient,
        json: true,
      },
      text => { orphanJson += text },
      () => {},
    )
    assert.equal(orphanExit, 1)
    assert.ok(JSON.parse(orphanJson).errors.some(e => e.code === 'CLOUD_ORPHANED_LOCAL_IMAGE'))
    fs.rmSync(path.join(fx.masterRoot, 'cloud-docs/guides/pages/access-overview/assets/orphan.png'), { force: true })
    const cleanUnOffloadedHead = commitAll(fx.masterRoot, 'remove unreferenced orphan local image')

    // Offload uploads v1 PNG to S3, rewrites source.md to immutable HTTPS URL, removes binary PNG
    const offloadExit1 = await runOffloadImages(
      {
        repositoryRoot: fx.masterRoot,
        base: imgBaseCommit,
        head: cleanUnOffloadedHead,
        enBaseUrl: EN_IMAGE_BED_URL,
        enBucket: 'zdoc-images',
        s3Client: fx.imageStore.s3Client,
        ossClient: fx.imageStore.ossClient,
      },
      () => {},
      () => {},
    )
    assert.equal(offloadExit1, 0)
    assert.equal(fs.existsSync(path.join(fx.masterRoot, 'cloud-docs/guides/pages/access-overview/assets/diagram.png')), false)
    fx.masterCommit = commitAll(fx.masterRoot, 'offloaded v1 image')
    const v1Hash = sha256(SAMPLE_PNG_V1)
    const v1CdnUrl = `${EN_IMAGE_BED_URL}/shared/${v1Hash}.png`

    // Offline reachability check passes when CDN returns 200 and rejects CLOUD_IMAGE_UNREACHABLE on 404
    let reachableJson = ''
    const reachableCode = await runPrCheck(
      {
        root: path.join(fx.masterRoot, 'cloud-docs/guides'),
        repositoryRoot: fx.masterRoot,
        pages: ['access-overview'],
        fetchImpl: createOfflineImageFetch({ statusByUrl: { [v1CdnUrl]: 200 } }).fetchImpl,
        json: true,
      },
      text => { reachableJson += text },
      () => {},
    )
    assert.equal(reachableCode, 0, reachableJson)
    assert.ok(JSON.parse(reachableJson).checkedImageUrls.includes(v1CdnUrl))

    let unreachableJson = ''
    const unreachableCode = await runPrCheck(
      {
        root: path.join(fx.masterRoot, 'cloud-docs/guides'),
        repositoryRoot: fx.masterRoot,
        pages: ['access-overview'],
        fetchImpl: createOfflineImageFetch({ statusByUrl: { [v1CdnUrl]: 404 } }).fetchImpl,
        json: true,
      },
      text => { unreachableJson += text },
      () => {},
    )
    assert.equal(unreachableCode, 1)
    assert.ok(JSON.parse(unreachableJson).errors.some(e => e.code === 'CLOUD_IMAGE_UNREACHABLE'))

    const r6v1 = await runEnCloudRound(fx, { records: mixedRecords, runId: 's6-img-v1' })
    assert.match(
      fs.readFileSync(path.join(fx.devRoot, 'content/en/guides/tutorials/management/access-overview.md'), 'utf8'),
      new RegExp(`${EN_IMAGE_BED_URL}/shared/${v1Hash}\\.png`),
    )

    // Image SHA drift (v2 PNG) -> new immutable URL + updated MDX output
    const v2Base = fx.masterCommit
    writeRel(fx.masterRoot, 'cloud-docs/guides/pages/access-overview/assets/diagram.png', SAMPLE_PNG_V2)
    writeRel(
      fx.masterRoot,
      'cloud-docs/guides/pages/access-overview/source.md',
      `${origAccessMd}\n![Diagram](./assets/diagram.png)\n`,
    )
    const v2Head = commitAll(fx.masterRoot, 'add v2 image before offload')
    const offloadExit2 = await runOffloadImages(
      {
        repositoryRoot: fx.masterRoot,
        base: v2Base,
        head: v2Head,
        enBaseUrl: EN_IMAGE_BED_URL,
        enBucket: 'zdoc-images',
        s3Client: fx.imageStore.s3Client,
        ossClient: fx.imageStore.ossClient,
      },
      () => {},
      () => {},
    )
    assert.equal(offloadExit2, 0)
    fx.masterCommit = commitAll(fx.masterRoot, 'offloaded v2 image')
    const r6v2 = await runEnCloudRound(fx, { records: mixedRecords, runId: 's6-img-v2' })
    const v2Hash = sha256(SAMPLE_PNG_V2)
    assert.notEqual(v2Hash, v1Hash)
    assert.match(
      fs.readFileSync(path.join(fx.devRoot, 'content/en/guides/tutorials/management/access-overview.md'), 'utf8'),
      new RegExp(`${EN_IMAGE_BED_URL}/shared/${v2Hash}\\.png`),
    )
    report.scenarios.push({
      id: 6,
      name: 'image-offload-sha-drift-and-zero-binary-guard',
      status: 'passed',
      v1Sha256: v1Hash,
      v2Sha256: v2Hash,
      resultSha: r6v2.pubResult.resultSha,
    })

    // 7. Ownership, conflict & deletion/rename safety gates
    const bareBeforeViolations = git(fx.bareRemote, 'rev-parse', 'refs/heads/dev')
    const dupCtx = sharedRouting.createRoutingContext({
      site: 'en',
      tables: fx.tables,
      repositoryRoot: fx.masterRoot,
      baselineRoot: fx.devRoot,
      masterCommit: fx.masterCommit,
      records: [
        ...mixedRecords,
        feishuBaseRecord('rec-feishu-collision', 'collision', 'wikcnCollision', {
          pageUrl: 'tutorials/management/billing-overview',
          targets: ['Zilliz.SaaS'],
        }),
      ],
    })
    assert.ok(dupCtx.errors.some(e => e.code === 'CLOUD_FEISHU_DUPLICATE'))
    assert.throws(
      () => validateGuidesBasePreflight({ site: 'en', tables: fx.tables, records: mixedRecords, routingContext: dupCtx }),
      /CLOUD_FEISHU_DUPLICATE/,
    )

    const revertedCtx = sharedRouting.createRoutingContext({
      site: 'en',
      tables: fx.tables,
      repositoryRoot: fx.masterRoot,
      baselineRoot: fx.devRoot,
      masterCommit: fx.masterCommit,
      records: [
        feishuBaseRecord('rec-reverted', 'billing-overview', 'doxcnBillingLegacy', {
          pageUrl: 'tutorials/management/billing-overview',
        }),
      ],
    })
    assert.ok(revertedCtx.errors.some(e => e.code === 'OWNERSHIP_REVERTED'))
    assert.equal(
      sharedRouting.classifySourceRoute('https://github.com/zilliztech/zdoc/tree/master/cloud-docs/guides/pages/billing-overview', { site: 'zh-CN' }).code,
      'OWNERSHIP_PATH_MISMATCH',
    )
    assert.throws(
      () =>
        sharedRouting.assertFeishuWriteAllowed({
          cloudActive: cloudBundle.readCloudActiveState(fx.devRoot),
          claimedCloudOutputPaths: sharedRouting.readActiveCloudOutputPaths(fx.devRoot),
          outputPaths: ['content/en/byoc/tutorials/management/billing-overview.md'],
        }),
      /OWNERSHIP_WRITE_DENIED/,
    )
    assert.equal(git(fx.bareRemote, 'rev-parse', 'refs/heads/dev'), bareBeforeViolations)
    report.scenarios.push({
      id: 7,
      name: 'ownership-conflict-wp14-and-deletion-rename-safety',
      status: 'passed',
    })

    // 8. Real retained snapshot compatibility + checkpoint archive & dir
    // preflight. The real-head routing canary already ran right after fixture
    // creation (see `realHeadRouting`): scenarios 1-7 legitimately reshape the
    // fixture master — the shared-config convergence check removes
    // `shared-docs/` — so the canary must observe the seeded pages before
    // them.

    // Create a real checkpoint directory & .tar.gz archive from the dev workspace and verify both via verifyRetainedCheckpointRoot
    const rawCheckpointRoot = path.join(fx.root, 'raw-checkpoint-build')
    const rawCheckpointOut = path.join(rawCheckpointRoot, 'checkpoint-group')
    const retainedRoot = path.join(fx.root, 'retained-checkpoints')
    const retainedDir = path.join(retainedRoot, 'checkpoint-group')
    fs.mkdirSync(rawCheckpointRoot, { recursive: true })
    fs.mkdirSync(retainedRoot, { recursive: true })
    const prevSite = process.env.ZDOC_SITE
    process.env.ZDOC_SITE = 'en'
    try {
      await createCheckpointArtifact({
        group: 'guides',
        masterSha: fx.masterCommit,
        devBaselineSha: initialDevSha,
        baselineDir: fx.devRoot,
        workspace: fx.devRoot,
        output: rawCheckpointOut,
        validationCommands: ['node --version'],
        createdAt: FIXED_TIME,
      })
    } finally {
      if (prevSite === undefined) delete process.env.ZDOC_SITE
      else process.env.ZDOC_SITE = prevSite
    }
    fs.cpSync(fs.realpathSync(rawCheckpointOut), retainedDir, { recursive: true })
    const checkpointTar = path.join(retainedRoot, 'guides-checkpoint.tar.gz')
    execFileSync('tar', ['-czf', checkpointTar, '-C', retainedRoot, 'checkpoint-group'])
    const verifiedRetained = await verifyRetainedCheckpointRoot(retainedRoot, { expectedMasterSha: fx.masterCommit })
    assert.equal(verifiedRetained.some(item => item.kind === 'directory' && item.group === 'guides'), true)
    assert.equal(verifiedRetained.some(item => item.kind === 'archive' && item.group === 'guides'), true)

    assertStrictWriteBoundaryIsolation(fx, r6v2.pubResult.resultSha, initialDevSha, { site: 'en' })
    report.scenarios.push({
      id: 8,
      name: 'real-retained-snapshot-config-compatibility-and-isolation',
      status: 'passed',
      realSnapshotRecords: realAssets.snapshotJson.records.length,
      realHeadRoutedRecords: headScanRecords.length,
      verifiedCheckpointCount: verifiedRetained.length,
      finalDevSha: fx.devCommit,
    })

    report.final_dev_sha = fx.devCommit
    report.master_sha = fx.masterCommit
    report.scenario_count = report.scenarios.length
    report.all_passed = report.scenarios.every(s => s.status === 'passed')

    if (evidenceRoot) {
      const resolvedEvidence = path.resolve(evidenceRoot)
      fs.mkdirSync(resolvedEvidence, { recursive: true })
      fs.writeFileSync(
        path.join(resolvedEvidence, 'cloud-pages-replay-report.json'),
        `${JSON.stringify(report, null, 2)}\n`,
      )
    }

    return report
  } finally {
    fs.rmSync(fx.root, { recursive: true, force: true })
  }
}

function parseCliArgs(argv) {
  let evidenceRoot = null
  let retainedCheckpointRoot = null
  let help = false

  const readFlagValue = (index, flag) => {
    const value = argv[index + 1]
    if (!value || value.startsWith('--')) {
      throw new Error(`Missing value for ${flag}`)
    }
    return value
  }

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    if (arg === '--help' || arg === '-h') {
      help = true
    } else if (arg === '--evidence-root') {
      if (evidenceRoot !== null) throw new Error('Duplicate CLI flag: --evidence-root')
      evidenceRoot = readFlagValue(i, '--evidence-root')
      i += 1
    } else if (arg === '--retained-checkpoint-root') {
      if (retainedCheckpointRoot !== null) throw new Error('Duplicate CLI flag: --retained-checkpoint-root')
      retainedCheckpointRoot = readFlagValue(i, '--retained-checkpoint-root')
      i += 1
    } else if (arg.startsWith('-')) {
      throw new Error(`Unknown CLI flag: ${arg}`)
    } else {
      throw new Error(`Unexpected positional argument: ${arg}`)
    }
  }

  return { help, evidenceRoot, retainedCheckpointRoot }
}

if (require.main === module) {
  let parsed
  try {
    parsed = parseCliArgs(process.argv.slice(2))
  } catch (error) {
    console.error(`Error: ${error.message}`)
    process.exitCode = 1
  }
  if (parsed?.help) {
    process.stdout.write(
      'Usage: node scripts/docs-workflow/replay-cloud-pages.js [--evidence-root <dir>] [--retained-checkpoint-root <dir>]\n',
    )
  } else if (parsed) {
    runAllReplayScenarios({
      evidenceRoot: parsed.evidenceRoot,
      retainedCheckpointRoot: parsed.retainedCheckpointRoot,
    })
      .then(report => {
        process.stdout.write(`${JSON.stringify(report, null, 2)}\n`)
      })
      .catch(error => {
        console.error(error.stack || error.message)
        process.exitCode = 1
      })
  }
}

module.exports = {
  EN_IMAGE_BED_URL,
  ZH_IMAGE_BED_URL,
  REAL_ASSET_PATHS,
  SAMPLE_PNG_V1,
  SAMPLE_PNG_V2,
  assertStrictWriteBoundaryIsolation,
  cloudBaseRecord,
  commitAll,
  createInMemoryImageStore,
  createIsolatedFixture,
  createOfflineImageFetch,
  feishuBaseRecord,
  git,
  loadRealRepoAssets,
  makeFeishuDocPayload,
  makeZhCloudBaselineJson,
  parseCliArgs,
  runAllReplayScenarios,
  runEnCloudRound,
  runZhLocalizedRound,
  sha256,
  verifyRetainedCheckpointRoot,
  writeRel,
  zhBaseRecord,
}
