'use strict'

// This runs inside the publisher's hydrated validation checkout, after the
// normal site build and link gate. Never serve the checkout or contact UAT.
const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
const { createHash } = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')
const { pages } = require('./replay-feature-guides-compare')

function routeInventory(folder, skipJapanese) {
  const routes = fs.readdirSync(folder, { recursive: true })
    .filter(name => name.endsWith('.html') && !(skipJapanese && name.startsWith('ja-JP/'))).sort()
  assert.ok(routes.length > 0)
  const channels = ['release-channel-routes.txt', 'release-channel-retired-routes.txt']
    .map(name => fs.readFileSync(path.join(folder, name), 'utf8'))
  return createHash('sha256').update(JSON.stringify([routes, channels])).digest('hex')
}

async function verifyPilot(folder, step) {
  const { chromium } = require('playwright')
  const browser = await chromium.launch()
  let checked = 0
  try {
    const origin = 'https://feature.invalid'
    const marker = 'If the source collection has StructArray fields'
    for (const channel of ['CURRENT', 'NEXT']) {
      const page = await browser.newPage({ serviceWorkers: 'block' })
      const errors = []
      page.on('pageerror', error => errors.push(error.message))
      await page.route('**/*', route => {
        const url = new URL(route.request().url())
        if (url.origin !== origin) return route.abort()
        if (url.pathname === '/env.js') {
          return route.fulfill({
            contentType: 'application/javascript',
            body: 'window.__ZDOC_ENV__ = ' + JSON.stringify({ RELEASE_CHANNEL: channel }),
          })
        }
        const file = path.join(folder, decodeURIComponent(url.pathname) +
          (route.request().resourceType() === 'document' ? '.html' : ''))
        if (!fs.existsSync(file) || !fs.realpathSync(file).startsWith(folder + path.sep) || !fs.statSync(file).isFile()) {
          return route.fulfill({ status: 404, body: '' })
        }
        return route.fulfill({ path: file })
      })
      for (const slug of pages) for (const prefix of ['/docs/', '/docs/byoc/']) {
        const url = origin + prefix + slug
        const response = await page.goto(url)
        assert.equal(response.status(), 200, url)
        await page.waitForSelector('html[data-has-hydrated=true] main article h1')
        assert.equal(page.url(), url)
        assert.equal(await page.evaluate(() => window.__ZDOC_ENV__.RELEASE_CHANNEL), channel)
        const exposed = slug !== pages[0] || prefix === '/docs/'
        const expected = Number(exposed && (step === 'promote' || channel === 'NEXT'))
        const article = page.locator('main article')
        if (expected) await article.getByText(marker, { exact: false }).first().waitFor({ state: 'visible' })
        await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
        assert.equal((await article.innerText()).split(marker).length - 1, expected, channel + ' ' + url)
        checked++
      }
      assert.deepEqual(errors, [])
      await page.close()
    }
    return checked
  } finally {
    await browser.close()
  }
}

async function main() {
  const { ZDOC_SITE: site, FEATURE_REPLAY_STEP: step, RUNNER_TEMP: dir } = process.env
  assert.ok(['en', 'zh-CN'].includes(site))
  assert.ok(['promote', 'withdraw'].includes(step))
  const folder = fs.realpathSync(path.join('build', site))
  const tree = execFileSync('git', ['rev-parse', 'HEAD^{tree}'], { encoding: 'utf8' }).trim()
  const routes = { [site]: routeInventory(folder, site === 'en') }
  const result = { tree, routes }
  if (site === 'en') {
    routes['ja-JP'] = routeInventory(path.join(folder, 'ja-JP'), false)
    result.views = await verifyPilot(folder, step)
  }
  fs.writeFileSync(path.join(dir, 'validated-' + site + '.json'), JSON.stringify(result), { flag: 'wx' })
}

if (require.main === module) main().catch(error => { console.error(error); process.exitCode = 1 })
module.exports = { verifyPilot, routeInventory }
