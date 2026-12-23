'use strict'

function origin(value) {
  const address = new URL(value)
  const local = address.protocol === 'http:' && address.hostname === '127.0.0.1'
  if ((!local && address.protocol !== 'https:') || address.origin !== value) {
    throw new Error('Expected an HTTPS origin or a loopback rehearsal origin without a path')
  }
  return address.origin
}

function requirePage({ lang, classes, title, canonical }, { manual, slug, url }) {
  const tokens = (classes || '').split(/\s+/u)
  const ids = tokens.filter(token => token.startsWith('docs-doc-id-'))
  const plugin = manual === 'guides' ? 'plugin-id-default' : 'plugin-id-byoc'
  if (!/^en(?:-US)?$/i.test(lang || '') || !title.includes(manual === 'guides' ? '| Cloud |' : '| BYOC |') ||
      !tokens.includes(plugin) || ids.length !== 1 || ids[0].slice('docs-doc-id-'.length).split('/').pop() !== slug ||
      !canonical || new URL(canonical).pathname !== new URL(url).pathname) {
    throw new Error('Unexpected page identity')
  }
}

// Exclude layout, title and feedback text when the expected marker count is zero.
const markdown = 'main article > .theme-doc-markdown'
const prose = ':not(header, h1, nav, footer, script, style)'

// A client-side route change can hide a fallback document served with HTTP 200.
function checkResponse(source, target) {
  const $ = require('cheerio').load(source)
  const body = $(markdown)
  if (body.length !== 1 || body.find('h1').length !== 1 || !body.children(prose).text().trim() ||
      $('link[rel=canonical]').length !== 1) {
    throw new Error('Missing or ambiguous document')
  }
  requirePage({
    lang: $('html').attr('lang'), classes: $('html').attr('class'),
    title: $('title').first().text(), canonical: $('link[rel=canonical]').attr('href'),
  }, target)
}

// A fresh context per page prevents the previous view, service workers and
// cookies from influencing the next observation. Never inject a channel.
async function visit(browser, base, { page: slug, manual, view, marker }) {
  const url = origin(base) + (manual === 'guides' ? '/docs/' : '/docs/byoc/') + slug
  const context = await browser.newContext({ serviceWorkers: 'block', acceptDownloads: false })
  try {
    // Route callbacks run outside the caller's error boundary. Never let
    // Playwright log a rejected handler with its raw request details.
    let failed = false
    await context.routeWebSocket('**/*', async socket => {
      try { await socket.close() } catch { failed = true }
    })
    await context.route('**/*', async route => {
      try {
        const request = route.request()
        if (request.method() !== 'GET' || new URL(request.url()).origin !== base ||
            (request.isNavigationRequest() && request.url() !== url)) {
          await route.abort()
          return
        }
        // Inspect redirects before the browser follows a response to another host.
        const response = await route.fetch({ maxRedirects: 0, timeout: 15000 })
        if (response.status() >= 300 && response.status() < 400) await route.abort()
        else await route.fulfill({ response })
      } catch {
        failed = true
        try { await route.abort() } catch { /* The route may already be closed. */ }
      }
    })
    const page = await context.newPage()
    page.on('pageerror', () => { failed = true })
    page.setDefaultTimeout(20000)
    const response = await page.goto(url, { waitUntil: 'load' })
    if (response?.status() !== 200 || response.url() !== url) throw new Error('Unexpected page response')
    const target = { manual, slug, url }
    checkResponse(await response.text(), target)
    const body = page.locator('html[data-has-hydrated=true] ' + markdown)
    await body.locator('h1').waitFor({ state: 'visible' })
    await page.waitForFunction(async expected => {
      await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))
      return window.__ZDOC_ENV__?.RELEASE_CHANNEL === expected
    }, view, { timeout: 20000 })
    const html = page.locator('html')
    requirePage({
      lang: await html.getAttribute('lang'), classes: await html.getAttribute('class'),
      canonical: await page.locator('link[rel=canonical]').getAttribute('href'), title: await page.title(),
    }, target)
    if (await body.count() !== 1) throw new Error('Missing or ambiguous rendered body')
    const text = (await body.locator(':scope > ' + prose + ':visible').allInnerTexts()).join('\n')
    if (failed || page.url() !== url || !text.trim()) throw new Error('Unexpected rendered article')
    return text.replace(/\s+/gu, ' ').split(marker).length - 1
  } finally {
    await context.close()
  }
}

async function withBrowser(views, run) {
  const { chromium } = require('playwright')
  const current = origin(views.current)
  const next = origin(views.next)
  if (current === next || new URL(current).protocol !== new URL(next).protocol) {
    throw new Error('Expected two distinct view origins in the same mode')
  }
  const browser = await chromium.launch({
    chromiumSandbox: true,
    env: { PATH: process.env.PATH, LANG: 'en_US.UTF-8' },
  })
  try {
    return await run(row => visit(browser, views[row.view], row))
  } finally {
    await browser.close()
  }
}

module.exports = { origin, visit, withBrowser }
