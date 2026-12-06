'use strict';

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')
const plugin = require('./index.js')

function writeDoc(dir, relativePath, frontMatter) {
  const target = path.join(dir, relativePath)
  fs.mkdirSync(path.dirname(target), { recursive: true })
  fs.writeFileSync(target, `---\n${frontMatter}\n---\n\n# Doc\n`)
  return target
}

function lifecycle({outDir, routesPaths, locales = [], defaultLocale = 'en', baseUrl = '/'}) {
  return {
    outDir,
    routesPaths,
    baseUrl,
    siteConfig: {i18n: {locales: ['en', ...locales], defaultLocale}},
  }
}

test('lists only NEXT-channel routes across locales', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'release-channel-routes-'))
  try {
    const content = path.join(root, 'content')
    const outDir = path.join(root, 'build')
    fs.mkdirSync(outDir)
    writeDoc(content, 'docs/stable.md', 'title: Stable\nslug: /stable')
    writeDoc(content, 'docs/pingone-sso.md', 'title: PingOne SSO\nslug: /pingone-sso\nchannel: next')
    writeDoc(content, 'docs/case-variant.md', 'title: Case\nslug: /case-variant\nchannel: NEXT')

    const instance = plugin({}, {sources: [{id: 'default', folder: content, route: 'docs'}]})
    await instance.postBuild(lifecycle({
      outDir,
      routesPaths: [
        '/docs/home',
        '/docs/stable',
        '/docs/pingone-sso',
        '/case-variant',
        '/docs/pingone-sso/',
        '/ja-JP/docs/pingone-sso',
      ],
      locales: ['ja-JP'],
    }))

    assert.equal(
      fs.readFileSync(path.join(outDir, 'release-channel-routes.txt'), 'utf8'),
      '/docs/pingone-sso\n/ja-JP/docs/pingone-sso\n',
    )
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
})

test('propagates NEXT channel to localized translations via the shared token', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'release-channel-routes-'))
  try {
    const content = path.join(root, 'content')
    const localized = path.join(root, 'i18n', 'ja-JP', 'docusaurus-plugin-content-docs', 'current')
    fs.mkdirSync(path.join(root, 'build'))
    // English source carries the channel; the stale Japanese translation does
    // not yet, but both share the Feishu document token.
    writeDoc(content, 'docs/pingone-sso.md', 'title: PingOne SSO\nslug: /pingone-sso\nchannel: next\ntoken: tok-1')
    writeDoc(localized, 'docs/pingone-sso.md', 'title: PingOne SSO\nslug: /pingone-sso\ntoken: tok-1')

    const instance = plugin({}, {sources: [{id: 'default', folder: content, route: 'docs'}]})
    await instance.postBuild({
      outDir: path.join(root, 'build'),
      routesPaths: ['/docs/pingone-sso', '/ja-JP/docs/pingone-sso'],
      baseUrl: '/',
      siteConfig: {i18n: {locales: ['en', 'ja-JP'], defaultLocale: 'en'}},
      i18n: {currentLocale: 'en', defaultLocale: 'en', localizationDir: path.join(root, 'i18n')},
    })

    assert.equal(
      fs.readFileSync(path.join(root, 'build', 'release-channel-routes.txt'), 'utf8'),
      '/docs/pingone-sso\n/ja-JP/docs/pingone-sso\n',
    )
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
})

test('writes an empty file when no NEXT pages exist', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'release-channel-routes-'))
  try {
    const content = path.join(root, 'content')
    const outDir = path.join(root, 'build')
    fs.mkdirSync(outDir)
    writeDoc(content, 'docs/stable.md', 'title: Stable\nslug: /stable')

    const instance = plugin({}, {sources: [{id: 'default', folder: content, route: 'docs'}]})
    await instance.postBuild(lifecycle({outDir, routesPaths: ['/docs/stable']}))

    assert.equal(fs.readFileSync(path.join(outDir, 'release-channel-routes.txt'), 'utf8'), '')
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
})

test('strips the baseUrl prefix when matching localized route passes', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'release-channel-routes-'))
  try {
    const content = path.join(root, 'content')
    const outDir = path.join(root, 'build')
    fs.mkdirSync(outDir)
    writeDoc(content, 'docs/preview.md', 'title: Preview\nslug: /preview\nchannel: next')

    const instance = plugin({}, {sources: [{id: 'default', folder: content, route: 'docs'}]})
    await instance.postBuild(lifecycle({
      outDir,
      baseUrl: '/zh-CN/',
      routesPaths: ['/zh-CN/docs/preview'],
      defaultLocale: 'zh-CN',
    }))

    assert.equal(
      fs.readFileSync(path.join(outDir, 'release-channel-routes.txt'), 'utf8'),
      '/zh-CN/docs/preview\n',
    )
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
})

test('rejects unsafe sources and output paths', () => {
  assert.throws(() => plugin({}, {sources: [{id: 'a', folder: 'relative/path', route: 'docs'}]}), /must be absolute/)
  assert.throws(() => plugin({}, {sources: [{id: 'a', folder: '/tmp', route: 'docs'}], outputFile: '../escape.txt'}), /safe relative path/)
  assert.throws(() => plugin({}, {sources: [{id: 'a', folder: '/tmp', route: 'docs'}], retiredOutputFile: '../escape.txt'}), /safe relative path/)
  assert.doesNotThrow(() => plugin({}, {sources: []}))
})

test('lists RETIRE-IN-NEXT routes in the dedicated retired listing', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'release-channel-routes-'))
  try {
    const content = path.join(root, 'content')
    const outDir = path.join(root, 'build')
    fs.mkdirSync(outDir)
    writeDoc(content, 'docs/live.md', 'title: Live\nslug: /live')
    writeDoc(content, 'docs/legacy-monolith.md', 'title: Legacy\nslug: /legacy-monolith\nchannel: retire-in-next')
    writeDoc(content, 'docs/split-part-a.md', 'title: Split A\nslug: /split-part-a\nchannel: next')

    const instance = plugin({}, {sources: [{id: 'default', folder: content, route: 'docs'}]})
    await instance.postBuild(lifecycle({
      outDir,
      routesPaths: ['/docs/live', '/docs/legacy-monolith', '/docs/split-part-a', '/ja-JP/docs/legacy-monolith'],
      locales: ['ja-JP'],
    }))

    // The retired listing is the mirror of the NEXT listing: it gates the
    // staged-for-removal page on NEXT deployments, so the split preview hides
    // the legacy page while production keeps serving it.
    assert.equal(
      fs.readFileSync(path.join(outDir, 'release-channel-retired-routes.txt'), 'utf8'),
      '/docs/legacy-monolith\n/ja-JP/docs/legacy-monolith\n',
    )
    // The NEXT listing only carries the genuinely unreleased pages.
    assert.equal(
      fs.readFileSync(path.join(outDir, 'release-channel-routes.txt'), 'utf8'),
      '/docs/split-part-a\n',
    )
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
})

test('propagates RETIRE-IN-NEXT to localized translations via the shared token', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'release-channel-routes-'))
  try {
    const content = path.join(root, 'content')
    const localized = path.join(root, 'i18n', 'ja-JP', 'docusaurus-plugin-content-docs', 'current')
    fs.mkdirSync(path.join(root, 'build'))
    writeDoc(content, 'docs/legacy-monolith.md', 'title: Legacy\nslug: /legacy-monolith\nchannel: retire-in-next\ntoken: tok-legacy')
    writeDoc(localized, 'docs/legacy-monolith.md', 'title: Legacy\nslug: /legacy-monolith\ntoken: tok-legacy')

    const instance = plugin({}, {sources: [{id: 'default', folder: content, route: 'docs'}]})
    await instance.postBuild({
      outDir: path.join(root, 'build'),
      routesPaths: ['/docs/legacy-monolith', '/ja-JP/docs/legacy-monolith'],
      baseUrl: '/',
      siteConfig: {i18n: {locales: ['en', 'ja-JP'], defaultLocale: 'en'}},
      i18n: {currentLocale: 'en', defaultLocale: 'en', localizationDir: path.join(root, 'i18n')},
    })

    assert.equal(
      fs.readFileSync(path.join(root, 'build', 'release-channel-retired-routes.txt'), 'utf8'),
      '/docs/legacy-monolith\n/ja-JP/docs/legacy-monolith\n',
    )
    assert.equal(
      fs.readFileSync(path.join(root, 'build', 'release-channel-routes.txt'), 'utf8'),
      '',
    )
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
})

test('gates a stale translation on every deployment while channels disagree', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'release-channel-routes-'))
  try {
    const content = path.join(root, 'content')
    const localized = path.join(root, 'i18n', 'ja-JP', 'docusaurus-plugin-content-docs', 'current')
    fs.mkdirSync(path.join(root, 'build'))
    // The canonical record already retired the page, but the stale translation
    // still carries NEXT front matter. In the localized build pass the stale
    // translation is the file being read, so the page lands in both listings
    // and stays gated on every deployment until Translation regenerates it.
    writeDoc(content, 'docs/legacy.md', 'title: Legacy\nslug: /legacy\nchannel: retire-in-next\ntoken: tok-mixed')
    writeDoc(localized, 'docs/legacy.md', 'title: Legacy\nslug: /legacy\nchannel: next\ntoken: tok-mixed')

    const instance = plugin({}, {sources: [{id: 'default', folder: content, route: 'docs'}]})
    await instance.postBuild({
      outDir: path.join(root, 'build'),
      routesPaths: ['/ja-JP/docs/legacy'],
      baseUrl: '/',
      siteConfig: {i18n: {locales: ['en', 'ja-JP'], defaultLocale: 'en'}},
      // The localized build pass resolves source folders under
      // <siteDir>/i18n/<locale>, so localizationDir already carries ja-JP.
      i18n: {currentLocale: 'ja-JP', defaultLocale: 'en', localizationDir: path.join(root, 'i18n', 'ja-JP')},
      localizationDir: path.join(root, 'i18n', 'ja-JP'),
    })

    assert.equal(
      fs.readFileSync(path.join(root, 'build', 'release-channel-routes.txt'), 'utf8'),
      '/ja-JP/docs/legacy\n',
    )
    assert.equal(
      fs.readFileSync(path.join(root, 'build', 'release-channel-retired-routes.txt'), 'utf8'),
      '/ja-JP/docs/legacy\n',
    )
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
})

test('rejects relative or unreadable nginxConfPath', async () => {
  assert.throws(
    () => plugin({}, {sources: [{id: 'a', folder: '/tmp', route: 'docs'}], nginxConfPath: 'deploy/en/nginx.conf'}),
    /nginxConfPath must be an absolute path/,
  )
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'release-channel-routes-'))
  try {
    const content = path.join(root, 'content')
    const outDir = path.join(root, 'build')
    fs.mkdirSync(outDir)
    writeDoc(content, 'docs/preview.md', 'title: Preview\nslug: /preview\nchannel: next')
    const instance = plugin({}, {
      sources: [{id: 'default', folder: content, route: 'docs'}],
      nginxConfPath: path.join(root, 'missing-nginx.conf'),
    })
    await assert.rejects(
      instance.postBuild(lifecycle({outDir, routesPaths: ['/docs/preview']})),
      /Unable to read nginx config/,
    )
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
})

test('fails postBuild when a NEXT or RETIRE-IN-NEXT route collides with nginx.conf exact locations', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'release-channel-routes-'))
  try {
    const content = path.join(root, 'content')
    const outDir = path.join(root, 'build')
    const nginxConf = path.join(root, 'nginx.conf')
    fs.mkdirSync(outDir)
    writeDoc(content, 'reference/export-cluster-metrics-v2.mdx', 'title: Export\nslug: /restful/export-cluster-metrics-v2\nchannel: next')
    writeDoc(content, 'docs/legacy.md', 'title: Legacy\nslug: /legacy\nchannel: retire-in-next')

    // Clean nginx.conf (including a commented-out rule) passes.
    fs.writeFileSync(nginxConf, [
      'server {',
      '    # location = /reference/restful/export-cluster-metrics-v2 { return 301 /reference/restful/cluster-operations-v2; }',
      '    location = /docs/unrelated { return 301 /docs/home; }',
      '}',
    ].join('\n'))
    const instance = plugin({}, {
      sources: [
        {id: 'default', folder: path.join(content, 'docs'), route: 'docs'},
        {id: 'reference', folder: path.join(content, 'reference'), route: 'reference'},
      ],
      nginxConfPath: nginxConf,
    })
    await instance.postBuild(lifecycle({
      outDir,
      routesPaths: [
        '/reference/restful/export-cluster-metrics-v2',
        '/ja-JP/reference/restful/export-cluster-metrics-v2',
        '/docs/legacy',
      ],
      locales: ['ja-JP'],
    }))

    // Localized /ja-JP NEXT route collision fails loudly (the exact regression
    // pattern where a staged REST page revived a previously redirected slug).
    fs.writeFileSync(nginxConf, [
      'server {',
      '    location = /ja-JP/reference/restful/export-cluster-metrics-v2 { return 301 /ja-JP/reference/restful/cluster-operations-v2; }',
      '}',
    ].join('\n'))
    await assert.rejects(
      instance.postBuild(lifecycle({
        outDir,
        routesPaths: ['/reference/restful/export-cluster-metrics-v2', '/ja-JP/reference/restful/export-cluster-metrics-v2'],
        locales: ['ja-JP'],
      })),
      /NEXT-channel gate route\(s\) collide.*\/ja-JP\/reference\/restful\/export-cluster-metrics-v2/,
    )

    // Trailing-slash twin emitted by 40-zdoc-env.sh also collides.
    fs.writeFileSync(nginxConf, [
      'server {',
      '    location = /reference/restful/export-cluster-metrics-v2/ { return 301 /reference/restful/cluster-operations-v2; }',
      '}',
    ].join('\n'))
    await assert.rejects(
      instance.postBuild(lifecycle({
        outDir,
        routesPaths: ['/reference/restful/export-cluster-metrics-v2'],
      })),
      /NEXT-channel gate route\(s\) collide.*\/reference\/restful\/export-cluster-metrics-v2\//,
    )

    // RETIRE-IN-NEXT collision is caught as well.
    fs.writeFileSync(nginxConf, [
      'server {',
      '    location = /docs/legacy { return 301 /docs/home; }',
      '}',
    ].join('\n'))
    await assert.rejects(
      instance.postBuild(lifecycle({
        outDir,
        routesPaths: ['/docs/legacy'],
      })),
      /RETIRE-IN-NEXT gate route\(s\) collide.*\/docs\/legacy/,
    )
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
})
