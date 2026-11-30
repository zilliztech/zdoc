'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const {execFileSync} = require('node:child_process')
const test = require('node:test')

const {collectGateSources, parseLocalizedLocales, parseProfileRoots} = require('./gate-routes.js')

// Fixture profile mirroring packages/site-config/src/sites/<site>.ts: same
// (sourcePath, routeBasePath) pair shape, same docusaurus-i18n locale marker.
const EN_PROFILE = `export const site = {
  locales: [
    {id: 'en', htmlLang: 'en', source: 'canonical'},
    {id: 'ja-JP', htmlLang: 'ja-JP', source: 'docusaurus-i18n'},
  ],
  content: [
    {
      id: 'default',
      sourcePath: 'content/en/guides',
      routeBasePath: 'docs',
      sidebarPath: 'sidebars/en/guides.ts',
    },
    {
      id: 'byoc',
      sourcePath: 'content/en/byoc',
      routeBasePath: 'docs/byoc',
      sidebarPath: 'sidebars/en/byoc.ts',
    },
  ],
}
`

const ZH_PROFILE = `export const site = {
  locales: [
    {id: 'zh-CN', htmlLang: 'zh-CN', source: 'canonical'},
  ],
  content: [
    {id: 'default', sourcePath: 'content/zh-CN/guides', routeBasePath: 'docs', sidebarPath: 'sidebars/zh-CN/guides.ts'},
    {id: 'byoc', sourcePath: 'content/zh-CN/byoc', routeBasePath: 'docs/byoc', sidebarPath: 'sidebars/zh-CN/byoc.ts'},
  ],
}
`

function writeFixtureRepo({profile = EN_PROFILE, siteDir = 'en', siteFile = 'en.ts'} = {}) {
  const repoRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gate-routes-fixture-'))
  const run = args => execFileSync('git', args, {cwd: repoRoot, encoding: 'utf8'})
  const write = (relativePath, content) => {
    const absolute = path.join(repoRoot, relativePath)
    fs.mkdirSync(path.dirname(absolute), {recursive: true})
    fs.writeFileSync(absolute, content)
  }

  fs.mkdirSync(path.join(repoRoot, 'packages', 'site-config', 'src', 'sites'), {recursive: true})
  write(path.join('packages/site-config/src/sites', siteFile), profile)
  write(`content/${siteDir}/guides/next-page.md`, `---
title: Next page
slug: /next-page
token: TOKEN_A
channel: next
---

Body.
`)
  write(`content/${siteDir}/guides/retire-page.md`, `---
title: Retire page
slug: /retire-page
channel: retire-in-next
---

Body.
`)
  // Token propagation: the byoc copy shares TOKEN_A but carries no channel
  // front matter, mirroring a locale copy between regenerations.
  write(`content/${siteDir}/byoc/next-page.md`, `---
title: Next page (byoc)
token: TOKEN_A
---

Body.
`)
  write(`content/${siteDir}/guides/plain-page.md`, `---
title: Plain page
slug: /plain-page
---

Body.
`)
  // No slug front matter: the route falls back to the path under the root.
  write(`content/${siteDir}/guides/path-derived.md`, `---
title: Path derived
channel: next
---

Body.
`)
  run(['init', '-b', 'main'])
  run(['config', 'user.email', 'fixture@example.com'])
  run(['config', 'user.name', 'fixture'])
  run(['add', '-A'])
  run(['commit', '-m', 'fixture'])
  return repoRoot
}

test('collectGateSources derives the full gate location family from the fixture repo', () => {
  const repoRoot = writeFixtureRepo()
  const sources = collectGateSources({repoRoot, site: 'en', ref: 'main'})

  // Front-matter slug route with bare + trailing-slash shapes and the ja
  // mirror the English build generates for its docusaurus-i18n locale.
  for (const shape of ['/docs/next-page', '/docs/next-page/', '/ja-JP/docs/next-page', '/ja-JP/docs/next-page/']) {
    assert.ok(sources.has(shape), `missing ${shape}`)
  }
  // RETIRE-IN-NEXT is gated on NEXT deployments and collides the same way.
  for (const shape of ['/docs/retire-page', '/docs/retire-page/', '/ja-JP/docs/retire-page', '/ja-JP/docs/retire-page/']) {
    assert.ok(sources.has(shape), `missing ${shape}`)
  }
  // Token propagation gates the byoc copy of TOKEN_A.
  for (const shape of ['/docs/byoc/next-page', '/docs/byoc/next-page/', '/ja-JP/docs/byoc/next-page', '/ja-JP/docs/byoc/next-page/']) {
    assert.ok(sources.has(shape), `missing ${shape}`)
  }
  // Path-derived route when the front matter carries no slug.
  assert.ok(sources.has('/docs/path-derived'))
  assert.ok(sources.has('/docs/path-derived/'))
  // Plain pages stay out.
  assert.ok(!sources.has('/docs/plain-page'))
  assert.ok(!sources.has('/docs/plain-page/'))
})

test('collectGateSources omits ja mirrors for a site without docusaurus-i18n locales', () => {
  const repoRoot = writeFixtureRepo({profile: ZH_PROFILE, siteDir: 'zh-CN', siteFile: 'zh-CN.ts'})
  const sources = collectGateSources({repoRoot, site: 'zh-CN', ref: 'main'})
  assert.ok(sources.has('/docs/next-page'))
  assert.ok(sources.has('/docs/next-page/'))
  assert.ok(!sources.has('/ja-JP/docs/next-page'))
  assert.ok(!sources.has('/ja-JP/docs/byoc/next-page'))
})

test('profile parsing is fail-closed against shape drift', () => {
  assert.throws(() => parseProfileRoots('export const site = {content: []}\n', 'en.ts'), /no \(sourcePath, routeBasePath\) pairs/)
  assert.throws(
    () => parseProfileRoots("content: [{sourcePath: 'docs', routeBasePath: ''}]\n", 'en.ts'),
    /unexpected sourcePath|routeBasePath/,
  )
  assert.deepEqual(parseLocalizedLocales(EN_PROFILE), ['ja-JP'])
  assert.deepEqual(parseLocalizedLocales(ZH_PROFILE), [])
})

test('collectGateSources fails loudly when the ref is missing', () => {
  const repoRoot = writeFixtureRepo()
  assert.throws(
    () => collectGateSources({repoRoot, site: 'en', ref: 'origin/dev'}),
    /git grep for gate channels failed/,
  )
})
