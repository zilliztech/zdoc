'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')
const { renderGuidesTable, tableOutputPath } = require('./render-guides-table')

test('Client Libraries and Tools always own their target table directories', () => {
  assert.equal(tableOutputPath({ site: 'en', table_slug: 'client-libraries', target: 'zilliz.saas' }), 'tmp/docs-tooling/en/guides/content/en/guides/tutorials/client-libraries')
  assert.equal(tableOutputPath({ site: 'zh-CN', table_slug: 'tools', target: 'zilliz.paas' }), 'tmp/docs-tooling/zh-CN/guides-byoc/content/zh-CN/byoc/tutorials/tools')
  assert.equal(tableOutputPath({ site: 'zh-CN', table_slug: 'tools', target: 'zilliz.saas' }), 'tmp/docs-tooling/zh-CN/guides/content/zh-CN/guides/tutorials/tools')
})

test('table render clears only its directory and renders the Base table subtree', () => {
  const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'render-guides-table-'))
  const owned = path.join(workspace, 'tmp/docs-tooling/en/guides/content/en/guides/tutorials/tools')
  fs.mkdirSync(owned, { recursive: true })
  fs.writeFileSync(path.join(owned, 'stale.md'), 'stale')
  fs.mkdirSync(path.join(workspace, 'tmp/docs-tooling/en/guides/content/en/guides/tutorials/management'), { recursive: true })
  fs.writeFileSync(path.join(workspace, 'tmp/docs-tooling/en/guides/content/en/guides/tutorials/management/keep.md'), 'keep')
  let command
  const spawnSync = (bin, args) => {
    command = [bin, ...args]
    fs.mkdirSync(path.join(owned, 'agents'), { recursive: true })
    fs.writeFileSync(path.join(owned, 'agents/_category_.json'), '{}')
    fs.writeFileSync(path.join(owned, 'agents/agent.md'), 'canonical')
    return { status: 0 }
  }

  const result = renderGuidesTable({
    workspace, site: 'en', table_id: 'tbl-tools', table_name: 'Tools', table_slug: 'tools', target: 'zilliz.saas', cleanup: false, spawnSync,
  })

  assert.equal(result.outputPath, 'tmp/docs-tooling/en/guides/content/en/guides/tutorials/tools')
  assert.equal(fs.existsSync(path.join(owned, 'stale.md')), false)
  assert.equal(fs.existsSync(path.join(owned, 'agents/_category_.json')), true)
  assert.equal(fs.existsSync(path.join(owned, 'agents/agent.md')), true)
  assert.equal(fs.existsSync(path.join(owned, 'agents/link.md')), false)
  assert.equal(fs.existsSync(path.join(workspace, 'tmp/docs-tooling/en/guides/content/en/guides/tutorials/management/keep.md')), true)
  assert.deepEqual(command.slice(0, 7), [
    process.execPath,
    path.join(workspace, 'packages/docs-tooling/src/lark/standalone-cli.js'),
    'fetch-lark-docs', '-man', 'guides', '-tar', 'zilliz.saas',
  ])
  assert.equal(command.includes('base:tbl-tools'), true)
  assert.equal(command.includes('--offline'), true)
  assert.equal(command.includes('--mediaManifest'), true)
})

test('cleanup render removes the owned directory without invoking Docusaurus', () => {
  const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'render-guides-table-'))
  const owned = path.join(workspace, 'tmp/docs-tooling/en/guides-byoc/content/en/byoc/tutorials/tools')
  fs.mkdirSync(owned, { recursive: true })
  fs.writeFileSync(path.join(owned, 'old.md'), 'old')
  let called = false
  renderGuidesTable({ workspace, site: 'en', table_id: 'tbl-tools', table_name: 'Tools', table_slug: 'tools', target: 'zilliz.paas', cleanup: true, spawnSync() { called = true } })
  assert.equal(fs.existsSync(owned), false)
  assert.equal(called, false)
})

test('Chinese table render uses the site-owned media manifest', () => {
  const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'render-guides-table-'))
  const root = path.join(workspace, 'tmp/docs-tooling/zh-CN/guides/content/zh-CN/guides/tutorials')
  const owned = path.join(root, 'tools')
  let command
  renderGuidesTable({
    workspace, site: 'zh-CN', table_id: 'tbl-tools', table_name: '工具', table_slug: 'tools', target: 'zilliz.saas', cleanup: false,
    spawnSync(bin, args) {
      command = [bin, ...args]
      fs.mkdirSync(path.join(root, 'agents'), { recursive: true })
      fs.writeFileSync(path.join(root, 'agents/agent.md'), 'agent')
      fs.writeFileSync(path.join(root, 'install.md'), 'install')
      return { status: 0 }
    },
  })
  const mediaIndex = command.indexOf('--mediaManifest')
  assert.equal(command[mediaIndex + 1], 'packages/docs-tooling/src/lark/meta/media-cache/guides-zh-CN.json')
  assert.equal(fs.readFileSync(path.join(owned, 'agents/agent.md'), 'utf8'), 'agent')
  assert.equal(fs.readFileSync(path.join(owned, 'install.md'), 'utf8'), 'install')
  assert.equal(fs.existsSync(path.join(root, 'agents')), false)
})

test('Chinese mixed-table render wraps in-table publish outputs without collision and skips cross-path outputs', () => {
  const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'render-zh-mixed-table-'))
  try {
    const localized = require('../../packages/docs-tooling/src/lark/localizedPageBundle')
    const bundleRoot = path.join(workspace, localized.ROOT)
    fs.mkdirSync(path.join(bundleRoot, 'pages/in-table'), { recursive: true })
    fs.mkdirSync(path.join(bundleRoot, 'pages/cross-path'), { recursive: true })

    const crypto = require('node:crypto')
    const sha256 = v => crypto.createHash('sha256').update(v).digest('hex')
    const inTableMdx = '---\ntoken: zh-in-table\n---\n\n# In Table\n'
    const crossMdx = '---\ntoken: zh-cross-path\n---\n\n# Cross Path\n'
    const makeReceipt = (page, pageUrl, outPath, outSha) => ({
      schema_version: 1,
      locale: 'zh-CN',
      group: 'guides',
      page,
      page_url: pageUrl,
      inputs: {
        master_commit: 'a'.repeat(40),
        dev_commit: 'b'.repeat(40),
        source_files: [
          { path: 'config/guides/zh-CN/Variables.json', sha256: 'c'.repeat(64) },
          { path: `localized-docs/zh-CN/guides/pages/${page}/page.yaml`, sha256: 'c'.repeat(64) },
          { path: `localized-docs/zh-CN/guides/pages/${page}/source.md`, sha256: 'c'.repeat(64) },
        ],
        md2md_version: '1.0.0',
        navigation_digest: 'd'.repeat(64),
        image_base_url: 'https://zdoc-images.zilliz.com.cn',
        images: [],
      },
      output: { path: outPath, sha256: outSha },
      outputs: [{ manual: 'guides', path: outPath, sha256: outSha }],
      channel: null,
      fetch_run_id: '10',
    })
    const r1 = `${JSON.stringify(makeReceipt('in-table', 'tutorials/development/in-table', 'content/zh-CN/guides/tutorials/development/in-table.md', sha256(inTableMdx)), null, 2)}\n`
    const r2 = `${JSON.stringify(makeReceipt('cross-path', 'tutorials/development/cross-path', 'content/zh-CN/guides/tutorials/billing/cross-path.md', sha256(crossMdx)), null, 2)}\n`
    fs.writeFileSync(path.join(bundleRoot, 'pages/in-table/guides.md'), inTableMdx)
    fs.writeFileSync(path.join(bundleRoot, 'pages/in-table/receipt.json'), r1)
    fs.writeFileSync(path.join(bundleRoot, 'pages/cross-path/guides.md'), crossMdx)
    fs.writeFileSync(path.join(bundleRoot, 'pages/cross-path/receipt.json'), r2)
    fs.writeFileSync(path.join(bundleRoot, 'bundle.json'), JSON.stringify({
      schema_version: 1,
      locale: 'zh-CN',
      group: 'guides',
      master_commit: 'a'.repeat(40),
      dev_commit: 'b'.repeat(40),
      run_id: '10',
      cache_eligible: true,
      baseline_active: { schema_version: 1, locale: 'zh-CN', group: 'guides', pages: [] },
      effective_active: { schema_version: 1, locale: 'zh-CN', group: 'guides', pages: [] },
      outcomes: [
        {
          status: 'success',
          page: 'in-table',
          page_url: 'tutorials/development/in-table',
          record_id: 'rec-in',
          identity: {
            locale: 'zh-CN',
            group: 'guides',
            page: 'in-table',
            page_url: 'tutorials/development/in-table',
            inputs_sha256: 'e'.repeat(64),
            record: 'generated/zh-CN/manifests/localized-pages/guides/in-table.json',
          },
          output: { manual: 'guides', path: 'content/zh-CN/guides/tutorials/development/in-table.md', file: 'pages/in-table/guides.md', sha256: sha256(inTableMdx) },
          outputs: [{ manual: 'guides', path: 'content/zh-CN/guides/tutorials/development/in-table.md', file: 'pages/in-table/guides.md', sha256: sha256(inTableMdx) }],
          receipt: { path: 'generated/zh-CN/manifests/localized-pages/guides/in-table.json', file: 'pages/in-table/receipt.json', sha256: sha256(r1) },
        },
        {
          status: 'success',
          page: 'cross-path',
          page_url: 'tutorials/development/cross-path',
          record_id: 'rec-cross',
          identity: {
            locale: 'zh-CN',
            group: 'guides',
            page: 'cross-path',
            page_url: 'tutorials/development/cross-path',
            inputs_sha256: 'f'.repeat(64),
            record: 'generated/zh-CN/manifests/localized-pages/guides/cross-path.json',
          },
          output: { manual: 'guides', path: 'content/zh-CN/guides/tutorials/billing/cross-path.md', file: 'pages/cross-path/guides.md', sha256: sha256(crossMdx) },
          outputs: [{ manual: 'guides', path: 'content/zh-CN/guides/tutorials/billing/cross-path.md', file: 'pages/cross-path/guides.md', sha256: sha256(crossMdx) }],
          receipt: { path: 'generated/zh-CN/manifests/localized-pages/guides/cross-path.json', file: 'pages/cross-path/receipt.json', sha256: sha256(r2) },
        },
      ],
      errors: [],
    }))

    const root = path.join(workspace, 'tmp/docs-tooling/zh-CN/guides/content/zh-CN/guides/tutorials')
    const owned = path.join(root, 'development')
    let envSeen
    renderGuidesTable({
      workspace,
      site: 'zh-CN',
      table_id: 'tbl-dev',
      table_name: '开发指南',
      table_slug: 'development',
      target: 'zilliz.saas',
      cleanup: false,
      spawnSync(_bin, _args, opts) {
        envSeen = opts.env.ZDOC_GUIDES_TABLE_SLUG
        const handoff = localized.loadBundle(bundleRoot)
        const baseWriter = pageMeta => ({
          localizedBundle: handoff,
          localizedWorkspace: workspace,
          localizedTableSlug: envSeen,
          targets: 'zilliz.saas',
          __fetch_base_source_meta: () => pageMeta,
        })
        fs.mkdirSync(path.join(root, 'feishu-dir'), { recursive: true })
        fs.writeFileSync(path.join(root, 'feishu-dir/native.md'), 'feishu-native')
        localized.emitPrebuilt(baseWriter({
          source_kind: 'localized-page',
          localized_page: { page: 'in-table', page_url: 'tutorials/development/in-table' },
        }), { path: root, page_title: 'In Table', page_slug: 'in-table', page_token: 'tok1' })
        localized.emitPrebuilt(baseWriter({
          source_kind: 'localized-page',
          localized_page: { page: 'cross-path', page_url: 'tutorials/development/cross-path' },
        }), { path: root, page_title: 'Cross Path', page_slug: 'cross-path', page_token: 'tok2' })
        return { status: 0 }
      },
    })

    assert.equal(envSeen, 'development')
    assert.equal(fs.readFileSync(path.join(owned, 'feishu-dir/native.md'), 'utf8'), 'feishu-native')
    assert.equal(fs.readFileSync(path.join(owned, 'in-table.md'), 'utf8'), inTableMdx)
    assert.equal(fs.existsSync(path.join(owned, 'development')), false)
    assert.equal(fs.existsSync(path.join(owned, 'billing/cross-path.md')), false)
    assert.equal(fs.existsSync(path.join(root, 'billing/cross-path.md')), false)
  } finally {
    fs.rmSync(workspace, { recursive: true, force: true })
  }
})

test('renderGuidesTable preserves table_slug prefix when Chinese table already renders inside tutorials/<table_slug>/', () => {
  const crypto = require('node:crypto')
  const sha256 = value => crypto.createHash('sha256').update(value).digest('hex')
  const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'render-zh-table-nested-'))
  try {
    const localized = require('../../packages/docs-tooling/src/lark/localizedPageBundle')
    const bundleRoot = path.join(workspace, localized.ROOT)
    const sfMdx = '---\ntitle: "硅基流动 | Cloud"\nslug: /siliconflow\n---\n# 硅基流动\n'
    const receipt = `${JSON.stringify({
      schema_version: 1,
      locale: 'zh-CN',
      group: 'guides',
      page: 'siliconflow',
      page_url: 'tutorials/development/function/text-embedding-funcs/siliconflow',
      inputs: {
        master_commit: 'a'.repeat(40),
        dev_commit: 'b'.repeat(40),
        source_files: [
          { path: 'config/guides/zh-CN/Variables.json', sha256: 'c'.repeat(64) },
          { path: 'localized-docs/zh-CN/guides/pages/siliconflow/page.yaml', sha256: 'c'.repeat(64) },
          { path: 'localized-docs/zh-CN/guides/pages/siliconflow/source.md', sha256: 'c'.repeat(64) },
        ],
        md2md_version: '1.0.0',
        navigation_digest: 'd'.repeat(64),
        image_base_url: 'https://zdoc-images.zilliz.com.cn',
        images: [],
      },
      output: {
        path: 'content/zh-CN/guides/tutorials/development/function/text-embedding-funcs/siliconflow.md',
        sha256: sha256(sfMdx),
      },
      outputs: [{
        manual: 'guides',
        path: 'content/zh-CN/guides/tutorials/development/function/text-embedding-funcs/siliconflow.md',
        sha256: sha256(sfMdx),
      }],
      channel: null,
      fetch_run_id: '10',
    }, null, 2)}\n`
    fs.mkdirSync(path.join(bundleRoot, 'pages/siliconflow'), { recursive: true })
    fs.writeFileSync(path.join(bundleRoot, 'pages/siliconflow/guides.md'), sfMdx)
    fs.writeFileSync(path.join(bundleRoot, 'pages/siliconflow/receipt.json'), receipt)
    fs.writeFileSync(path.join(bundleRoot, 'bundle.json'), JSON.stringify({
      schema_version: 1,
      locale: 'zh-CN',
      group: 'guides',
      master_commit: 'a'.repeat(40),
      dev_commit: 'b'.repeat(40),
      run_id: '10',
      cache_eligible: true,
      baseline_active: { schema_version: 1, locale: 'zh-CN', group: 'guides', pages: [] },
      effective_active: { schema_version: 1, locale: 'zh-CN', group: 'guides', pages: [] },
      outcomes: [{
        status: 'success',
        page: 'siliconflow',
        page_url: 'tutorials/development/function/text-embedding-funcs/siliconflow',
        record_id: 'rec-sf',
        identity: {
          locale: 'zh-CN',
          group: 'guides',
          page: 'siliconflow',
          page_url: 'tutorials/development/function/text-embedding-funcs/siliconflow',
          inputs_sha256: 'd'.repeat(64),
          record: 'generated/zh-CN/manifests/localized-pages/guides/siliconflow.json',
        },
        output: {
          manual: 'guides',
          path: 'content/zh-CN/guides/tutorials/development/function/text-embedding-funcs/siliconflow.md',
          file: 'pages/siliconflow/guides.md',
          sha256: sha256(sfMdx),
        },
        outputs: [{
          manual: 'guides',
          path: 'content/zh-CN/guides/tutorials/development/function/text-embedding-funcs/siliconflow.md',
          file: 'pages/siliconflow/guides.md',
          sha256: sha256(sfMdx),
        }],
        receipt: {
          path: 'generated/zh-CN/manifests/localized-pages/guides/siliconflow.json',
          file: 'pages/siliconflow/receipt.json',
          sha256: sha256(receipt),
        },
      }],
      errors: [],
    }))

    const root = path.join(workspace, 'tmp/docs-tooling/zh-CN/guides/content/zh-CN/guides/tutorials')
    const owned = path.join(root, 'development')
    renderGuidesTable({
      workspace,
      site: 'zh-CN',
      table_id: 'tbl-dev',
      table_name: '开发指南',
      table_slug: 'development',
      target: 'zilliz.saas',
      cleanup: false,
      spawnSync(_bin, _args, opts) {
        const handoff = localized.loadBundle(bundleRoot)
        fs.mkdirSync(path.join(owned, 'analyzer'), { recursive: true })
        fs.writeFileSync(path.join(owned, 'analyzer/overview.md'), 'feishu-dev-page')
        const sfDir = path.join(owned, 'function/text-embedding-funcs')
        fs.mkdirSync(sfDir, { recursive: true })
        localized.emitPrebuilt({
          localizedBundle: handoff,
          localizedWorkspace: workspace,
          localizedTableSlug: opts.env.ZDOC_GUIDES_TABLE_SLUG,
          targets: 'zilliz.saas',
          __fetch_base_source_meta: () => ({
            source_kind: 'localized-page',
            localized_page: {
              page: 'siliconflow',
              page_url: 'tutorials/development/function/text-embedding-funcs/siliconflow',
            },
          }),
        }, { path: sfDir, page_title: '硅基流动', page_slug: 'siliconflow', page_token: 'zh-siliconflow' })
        return { status: 0 }
      },
    })

    assert.equal(fs.readFileSync(path.join(owned, 'analyzer/overview.md'), 'utf8'), 'feishu-dev-page')
    assert.equal(fs.readFileSync(path.join(owned, 'function/text-embedding-funcs/siliconflow.md'), 'utf8'), sfMdx)
    assert.equal(fs.existsSync(path.join(root, 'function')), false)
  } finally {
    fs.rmSync(workspace, { recursive: true, force: true })
  }
})
