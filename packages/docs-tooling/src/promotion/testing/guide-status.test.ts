// @vitest-environment node
import { spawnSync } from 'node:child_process'
import { resolve } from 'node:path'
import { expect, it, vi } from 'vitest'
import { readPinnedCloudConfigTexts } from '../../cloud-docs/adapters/handoff/routing.ts'
import { sha256Hex } from '../../cloud-docs/core/types.ts'
import { alpha, pending, released, repository, samplePage, samplePath } from '../../features/testing/release-fixture.ts'
import { guideStatus } from '../guide-status.ts'

const page = 'en/cloud/sample'
const routes = ['/docs/sample', '/docs/byoc/sample']
const record = 'generated/en/manifests/cloud-pages/guides/sample.json'
const publication = 'generated/en/manifests/cloud-pages/guides/_publication.json'
const cloud = 'content/en/guides/tutorials/sample.md'
const byoc = 'content/en/byoc/tutorials/sample.md'
const build = (commit: string, en = routes) => ({
  schemaVersion: 1, workingTree: 'external-snapshot', site: 'en', repository: 'zdoc', commit,
  artifactHash: 'b'.repeat(64), routeInventories: { en },
})

const variables = 'config/guides/en/Variables.json'
const fragment = 'config/guides/en/fragments/note.md'

function fixture(extra: Record<string, string> = {}) {
  const { root, commit, git } = repository()
  const master = commit({
    ...samplePage, [alpha]: pending, [variables]: '{}', ...extra,
    [samplePath + 'page.yaml']: 'schema_version: 1\npublish: [{manual: guides, path: tutorials/sample}, {manual: guides-byoc, path: tutorials/sample}]',
    'toc/en/guides/index.yaml': 'sections: [{group: Access, file: access.yaml}]',
    'toc/en/guides/access.yaml': 'pages: [sample]',
  })
  const plain = '---\ntitle: Sample\nslug: /sample\n---\n\n# Sample\n'
  const gated = plain + '\n<NextChannel action="include">Unpublished text</NextChannel>\n'
  const channels = { current_sha256: sha256Hex('before'), next_sha256: sha256Hex('after') }
  const outputs = [
    { manual: 'guides', path: cloud, sha256: sha256Hex(gated), channels },
    { manual: 'guides-byoc', path: byoc, sha256: sha256Hex(plain), channels },
  ]
  const receipt = {
    schema_version: 1, page_id: 'sample', master_sha: master, dev_commit: master, channel: null,
    source_sha256: sha256Hex(extra[samplePath + 'source.md'] ?? samplePage[samplePath + 'source.md']),
    shared_config_sha256: readPinnedCloudConfigTexts(root, master).sharedConfigSha256,
    active_features: { current: [], next: ['alpha'] }, outputs,
  }
  const dev = commit({
    [record]: JSON.stringify(receipt), [cloud]: gated, [byoc]: plain,
    [publication]: JSON.stringify({
      schema_version: 1, locale: 'en', group: 'guides', master_commit: master, dev_baseline_commit: null,
      cache_eligible: true, pages: [{ page_url: 'tutorials/sample', page: 'sample', status: 'published', record,
        outputs: outputs.map(({ manual, path, sha256 }) => ({ manual, path, sha256 })) }],
    }),
  })
  const args = ['--master', master, '--dev', dev, '--target', page]
  const check = async (request: typeof fetch, params = args) =>
    JSON.parse(await guideStatus(root, [...params, '--check-uat'], request))
  return { root, commit, git, master, dev, args, check, receipt }
}

it('keeps the CLI local by default and does not infer merged PRs or print bodies', async () => {
  const { root, args, git } = fixture()
  const state = () => [git(['show-ref']), git(['status', '--porcelain'])]
  const before = state()
  const request = vi.fn<typeof fetch>()
  const result = JSON.parse(await guideStatus(root, [...args, '--target', 'en/cloud/missing'], request))
  expect(request).not.toHaveBeenCalled()
  expect(result.pages).toMatchObject([
    { id: page, source: 'present', products: [
      { manual: 'guides', generated: 'verified', nextVsCurrent: 'modified', uat: { status: 'not-checked' } },
      { manual: 'guides-byoc', generated: 'verified', nextVsCurrent: 'same', uat: { status: 'not-checked' } },
    ] },
    { source: 'unverified', products: [] },
  ])
  const cli = spawnSync(process.execPath, [resolve('scripts/docs-tooling.js'), 'promotion', 'guide-status',
    ...args, '--format', 'markdown'], { cwd: root, encoding: 'utf8', timeout: 30_000 })
  expect(cli.status, cli.stderr).toBe(0)
  expect(cli.stdout).toContain('Cloud | Present | Verified | Modified | Not checked')
  expect(cli.stdout).toContain('BYOC | Present | Verified | Same text | Not checked')
  expect(cli.stdout + JSON.stringify(result)).not.toMatch(/Unpublished text|NextChannel/)
  expect(state()).toEqual(before)
}, 40_000)

it('uses the two observed site records and independent manual outputs even when dev advanced', async () => {
  const { commit, check } = fixture()
  const sha = commit({ [byoc]: 'tampered' })
  const request = vi.fn(async () => Response.json(build(sha)))
  const report = await check(request)
  expect(request).toHaveBeenCalledTimes(2)
  expect(request).toHaveBeenCalledWith('https://docs.cloud-uat3.zilliz.com/build-provenance.json',
    expect.objectContaining({ redirect: 'error', credentials: 'omit' }))
  expect(report.pages[0].products).toMatchObject([
    { generated: 'verified', uat: { status: 'matches', url: 'https://docs.cloud-uat3.zilliz.com/docs/sample' } },
    { generated: 'verified', uat: { status: 'unverified' } },
  ])
  expect(report.pages[0].products[1].uat.url).toBeUndefined()
  const absent = await check(async () => Response.json(build(sha, routes.slice(0, 1))))
  expect(absent.pages[0].products[1].uat).toEqual({ status: 'route-missing' })
})

it('counts a navigation move once per manual and withholds a retired preview link', async () => {
  const { args, commit, check } = fixture()
  const pin = commit({
    [samplePath + 'source.md']: '# Sample\n',
    'toc/en/guides/access.yaml': 'pages: [{page: sample, channel: retire-in-next}, {page: sample, channel: next, targets: [saas]}]',
  })
  const report = await check(async () => Response.json(build(pin)), ['--master', pin, '--dev', pin, ...args.slice(4)])
  const products = report.pages[0].products
  expect(products.map((p: { manual: string }) => p.manual)).toEqual(['guides', 'guides-byoc'])
  expect(products[1].uat).toEqual({ status: 'hidden-in-next' })
})

it('does not treat a matching source digest as a generated feature after its stage changed', async () => {
  const { dev, args, commit, check } = fixture()
  const master = commit({ [alpha]: released })
  const report = await check(async () => Response.json(build(dev)), ['--master', master, ...args.slice(2)])
  expect(report.pages[0].products).toMatchObject(routes.map(route => ({
    generated: 'waiting-sync', nextVsCurrent: 'unknown',
    uat: { status: 'inputs-differ', url: 'https://docs.cloud-uat3.zilliz.com' + route },
  })))
})

it('preserves generation results on missing, malformed, failed or moving observations', async () => {
  const { dev, check } = fixture()
  const data = build(dev)
  for (const [status, read] of [
    ['dirty', async () => Response.json({ ...data, workingTree: 'dirty' })],
    ['unbound', async () => Response.json({ ...data, workingTree: undefined })],
    ['unbound', async () => Response.json({ ...data, workingTree: 'other' })],
    ['missing', async () => new Response(null, { status: 404 })],
    ['failed', async () => { throw new Error('private error') }],
    ['invalid', async () => Response.json({ ...data, site: 'zh-CN' })],
    ['invalid', async () => new Response('{"site":"en",' + JSON.stringify(data).slice(1))],
    ['invalid', async () => Response.json(build(dev, [...routes, routes[0]]))],
    ['changed', async () => Response.json({ ...data, artifactHash: 'c'.repeat(64) })],
  ] as const) {
    let first = true
    const report = await check(async () => {
      if (!first) return read()
      first = false
      return Response.json(data)
    })
    expect(report.site).toEqual({ status })
    expect(report.pages[0].products).toMatchObject(routes.map(() => ({ generated: 'verified', uat: { status } })))
    expect(JSON.stringify(report)).not.toMatch(/private error|https:/)
  }
}, 30_000)

it('rejects non-pinned, duplicate, write and arbitrary host inputs before requesting anything', async () => {
  const { check, args, dev } = fixture()
  const request = vi.fn<typeof fetch>()
  for (const input of [['--master', 'HEAD', ...args.slice(2)], [...args, '--dev', dev], [...args, '--write'],
    [...args, '--target', page], [...args, '--target', 'en/cloud/../sample'], [...args, '--url', 'https://example.org']]) {
    await expect(check(request, input)).rejects.toThrow('Usage:')
  }
  expect(request).not.toHaveBeenCalled()
})

it('does not infer Shared ownership from an old navigation entry or a Cloud page', async () => {
  const { root, commit, args } = fixture()
  const legacy = commit({ 'toc/en/guides/access.yaml': 'pages: [sample, legacy]' })
  const report = JSON.parse(await guideStatus(root, [
    '--master', legacy, ...args.slice(2, 4), '--target', 'en/shared/legacy', '--target', 'en/shared/sample',
  ]))
  expect(report.pages).toEqual(['legacy', 'sample'].map(id => ({
    id: 'en/shared/' + id, source: 'unverified', products: [],
  })))
})

it('checks template changes on each consuming product against the receipt pin, including nested fragments', async () => {
  const nested = 'config/guides/en/fragments/details.md'
  const { commit, check, dev, args } = fixture({
    [samplePath + 'source.md']: samplePage[samplePath + 'source.md'] +
      '\n<include target="saas">\nUse {{var.mode}} and {{fragments/note.md}}\n</include>\n',
    [variables]: '{"mode":"initial"}', [fragment]: '{{fragments/details.md}}', [nested]: 'before',
  })
  const status = async (files: Record<string, string | null>) => {
    const head = commit(files)
    const report = await check(async () => Response.json(build(dev)), ['--master', head, ...args.slice(2)])
    expect(JSON.stringify(report)).not.toContain('private')
    return report.pages[0].products
  }
  const upToDate = { generated: 'verified', uat: { status: 'matches' } }
  const changed = { generated: 'waiting-sync', uat: { status: 'inputs-differ' } }
  expect(await status({ [variables]: '{"mode":"initial","unused":"private"}',
    'config/guides/en/fragments/unused.md': 'private' })).toMatchObject([upToDate, upToDate])
  expect(await status({ [variables]: '{"mode":"private"}' })).toMatchObject([changed, upToDate])
  expect(await status({ [variables]: '{"mode":"initial"}', [nested]: 'private' })).toMatchObject([changed, upToDate])
  expect(await status({ [nested]: null })).toMatchObject([
    { generated: 'unverified', uat: { status: 'unverified' } }, upToDate,
  ])
}, 30_000)

it('checks the receipt source and product at its own pin without requiring authoring files on UAT', async () => {
  const { commit, check, receipt, master, dev } = fixture()
  const source = samplePath + 'source.md'
  const config = samplePath + 'page.yaml'
  const changed = commit({ [source]: '# Different text\n' })
  const misbound = commit({ [record]: JSON.stringify({ ...receipt, master_sha: changed }) })
  const site = async (sha: string, generated = dev) => (await check(async () => Response.json(build(sha)),
    ['--master', master, '--dev', generated, '--target', page])).pages[0].products
  const invalid = { generated: 'verified', uat: { status: 'unverified' } }
  const valid = { generated: 'verified', uat: { status: 'matches' } }
  expect(await site(misbound)).toMatchObject([invalid, invalid])
  expect(await site(misbound, misbound)).toMatchObject(routes.map(() => ({
    generated: 'unverified', nextVsCurrent: 'unknown', uat: { status: 'unverified' },
  })))
  const saasOnly = commit({
    ...samplePage, 'toc/en/guides/access.yaml': 'pages: [{page: sample, targets: [saas]}]',
  })
  const deployed = commit({
    'toc/en/guides/access.yaml': 'pages: [sample]', [source]: null, [config]: null,
    [record]: JSON.stringify({ ...receipt, master_sha: saasOnly }),
  })
  expect(await site(deployed)).toMatchObject([valid, invalid])
  expect(await site(commit({ [record]: JSON.stringify(receipt) }))).toMatchObject([valid, valid])
}, 20_000)

it('reports changed inputs only after verifying the retained Cloud receipt', async () => {
  const { commit, check, receipt, dev } = fixture()
  const edited = commit({ [samplePath + 'source.md']: '# Updated\n' })
  const status = async (sha: string) => (await check(async () => Response.json(build(sha)),
    ['--master', edited, '--dev', sha, '--target', page])).pages[0].products
  expect(await status(dev)).toMatchObject(routes.map(() => ({
    generated: 'waiting-sync', uat: { status: 'inputs-differ' },
  })))
  for (const change of [{ master_sha: 'a'.repeat(40) }, { shared_config_sha256: 'b'.repeat(64) }]) {
    const broken = commit({ [record]: JSON.stringify({ ...receipt, ...change }) })
    const products = await status(broken)
    expect(products).toMatchObject(routes.map(() => ({ generated: 'unverified' })))
    for (const product of products) expect(product.uat).toEqual({ status: 'unverified' })
  }
}, 20_000)

it('rejects a forged configuration stamp and does not infer ordering when the UAT input is newer', async () => {
  const { root, check, dev, receipt, commit } = fixture()
  const forged = commit({ [record]: JSON.stringify({ ...receipt, shared_config_sha256: 'a'.repeat(64) }) })
  const read = async (commit: string) => (await check(async () => Response.json({ ...build(commit), workingTree: 'clean' })))
    .pages[0].products[0].uat
  expect(await read(forged)).toEqual({ status: 'unverified' })
  expect(await read('a'.repeat(40))).toEqual({ status: 'unbound' })
  const releasedFeatures = { current: ['alpha'], next: ['alpha'] }
  const inconsistent = commit({ [record]: JSON.stringify({ ...receipt, active_features: releasedFeatures }) })
  expect(await read(inconsistent)).toEqual({ status: 'unverified' })
  const release = commit({ [alpha]: released })
  const newer = commit({ [record]: JSON.stringify({ ...receipt, master_sha: release,
    shared_config_sha256: readPinnedCloudConfigTexts(root, release).sharedConfigSha256,
    active_features: releasedFeatures }) })
  expect(await read(newer)).toMatchObject({ status: 'inputs-differ' })
  expect(await read(dev)).toMatchObject({ status: 'matches' })
}, 20_000)
