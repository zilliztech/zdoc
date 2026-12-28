// @vitest-environment node
import { readFileSync } from 'node:fs'
import { expect, it, vi } from 'vitest'
import { sha256Hex } from '../../cloud-docs/core/types.ts'
import { renderPage as renderCli } from '../../reference/cli/cliGen.js'
import { renderPage as renderSdk } from '../../reference/cloud-sdk/cloudSdkGen.js'
import { renderPage as renderTerraform } from '../../reference/terraform/terraformGen.js'
import { readFiles } from '../git.ts'
import { buildInventory } from '../report.ts'
import { scanReferenceManuals } from '../reference-manuals.ts'

vi.mock('../git.ts', () => ({ readFiles: vi.fn() }))

const master = 'a'.repeat(40)
const dev = 'b'.repeat(40)
const meta = 'packages/docs-tooling/src/reference/'
const cli = meta + 'cli/meta/commands/DataOperations-Refresh.json'
const sdk = meta + 'cloud-sdk/meta/'
const terraform = meta + 'terraform/meta/'
const en = 'content/en/reference/'
const zh = 'content/zh-CN/reference/'
const ja = 'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/'
const output = 'cli/cli/DataOperations/DataOperations-Refresh/Refresh-trigger.md'

const sdkLane = meta + 'cloud-sdk/lane.yaml'
const tfLane = meta + 'terraform/lane.yaml'
const templates = Object.fromEntries(['cli', 'cloud-sdk', 'terraform'].map(manual => {
  const path = manual + '/templates/page.md'
  return [meta + path, readFileSync(new URL('../../reference/' + path, import.meta.url), 'utf8')]
}))
const lane = (id: string, scope = 'full', locales = ['zh-CN', 'ja-JP']) => JSON.stringify({
  id, translation: { locales, publication_locales: scope === 'summaries' ? ['zh-CN'] : locales, overlay: { scope } },
})

function scan(inputs: Record<string, string>, pages: Record<string, string> = {}, unreadable?: string) {
  const pinned = { ...templates, [sdkLane]: lane('cloud-sdk'), [tfLane]: lane('terraform'), ...inputs }
  vi.mocked(readFiles).mockImplementation((root, sha, paths, include = () => true) => {
    if (unreadable && paths.some(path => path.startsWith(unreadable))) throw new Error('unavailable')
    const files = sha === master ? pinned : sha === dev ? pages : {}
    return new Map(Object.entries(files).filter(([file]) =>
      paths.some(path => path.endsWith('/') ? file.startsWith(path) : file === path) && include(file)))
  })
  return scanReferenceManuals('.', master, dev)
}

const command = {
  command: 'zilliz refresh trigger', h1: 'trigger', dir: 'DataOperations/DataOperations-Refresh',
  baseName: 'Refresh-trigger', slug: '/cli/cli/Refresh-trigger', sidebarLabel: 'trigger', title: 'trigger', order: 1,
  lifecycle: { beta: false, addedSince: 'v1.0.x', lastModified: false, deprecatedSince: false },
  summary: 'Refresh', synopsis: 'zilliz refresh trigger', examples: 'shared\n# next-channel-start\npreview\n# next-channel-end',
  'x-i18n': { 'zh-CN': { summary: '刷新', examples: '本地示例' }, 'ja-JP': { summary: '更新' } },
}
const group = (...commands: object[]) => JSON.stringify({ schemaVersion: '1.0', category: 'DataOperations', group: 'Refresh', commands }, null, 2)
const landing = {
  schemaVersion: '1.0', kind: 'landing', mount: 'index', file: 'index.md', slug: '/cloud-sdk',
  title: 'Cloud SDK', order: 0, summary: 'SDK manual', nextChannel: 'include',
}
const provider = {
  schemaVersion: '1.0', kind: 'provider', name: 'zillizcloud', title: 'Provider', slug: '/terraform',
  file: 'index.md', order: 0, summary: 'Terraform manual', lifecycle: { beta: false, addedSince: false },
  nextChannel: 'include', attributes: [],
}

it('locates the source directive once and compares the actual locale overrides and fallbacks', () => {
  const inputs = { [cli]: group(command) }
  const pages = {
    [en + output]: renderCli(command, 'en'), [zh + output]: renderCli(command, 'zh-CN'), [ja + output]: renderCli(command, 'ja-JP'),
  }
  const [result] = scan(inputs, pages)
  expect(result).toMatchObject({ source: 'CLI', scanned: 1, issues: [], candidates: [{ label: command.baseName, file: cli }] })
  const [{ evidence, views }] = result.candidates
  expect(evidence[0]).toContain('#L' + (inputs[cli].split('\n').findIndex(l => l.includes('next-channel-start')) + 1))
  expect(evidence[0]).toContain('/commands/0/examples 第 2 行 · next-channel-start')
  expect(evidence.join(' ')).toContain('暂不支持提升')
  expect(views).toMatchObject([
    { status: 'verified', current: expect.not.stringContaining('preview'), next: expect.stringContaining('preview') },
    { status: 'verified', current: expect.stringContaining('本地示例'), next: expect.stringContaining('本地示例') },
    { status: 'verified', next: expect.stringContaining('preview') },
  ])
  expect(views[1].status === 'verified' && views[1].current === views[1].next).toBe(true)
  expect(scan(inputs, pages)[0]).toEqual(result)
})

it('retains separate commands, field pointers, localized prose and fenced directives but ignores literals', () => {
  const other = {
    ...command, order: 2, command: 'zilliz refresh show', baseName: 'Refresh-show', slug: '/cli/cli/Refresh-show',
    synopsis: '// current-channel-next-line\nlegacy', examples: 'echo "# next-channel-start"',
    summary: 'Use `<NextChannel action="include">`',
    'x-i18n': { ...command['x-i18n'], 'zh-CN': {
      summary: '<NextChannel action="exclude">旧</NextChannel>', examples: '/* next-channel-next-line */\n新',
    } },
  }
  const [result] = scan({ [cli]: group(command, other) })
  expect(result.candidates.map(c => c.label)).toEqual(['Refresh-trigger', 'Refresh-show'])
  const evidence = result.candidates[1].evidence.join(' ')
  expect(evidence).toContain('/commands/1/synopsis 第 1 行 · current-channel-next-line')
  expect(evidence).toContain('/commands/1/x-i18n/zh-CN/summary 第 1 行 · NextChannel exclude')
  expect(evidence).toContain('/commands/1/x-i18n/zh-CN/examples 第 1 行 · next-channel-next-line')
  expect(evidence).not.toMatch(/next-channel-start|NextChannel include/)
})

it('passes the full added page to the report for its fingerprint and line counts', () => {
  const service = {
    ...landing, kind: 'service', mount: 'acl', file: 'services/acl.md', slug: '/cloud-sdk/services/acl',
    title: 'ACL', order: 1, plane: 'global', clientClass: 'AclClient', module: 'sdk.acl',
  }
  const inputs = {
    [sdk + 'landing.json']: JSON.stringify(landing), [sdk + 'services/acl.json']: JSON.stringify(service),
    [sdk + 'upstream/skeleton.json']: JSON.stringify(landing), [terraform + 'provider.json']: JSON.stringify(provider),
    [terraform + 'i18n/zh-CN.json']: JSON.stringify({ locale: 'zh-CN', summaries: { '/terraform': '手册' } }),
  }
  const pages = {
    [en + 'cloud-sdk/index.md']: renderSdk(landing, 'en', null, null, [landing, service], {}),
    [en + 'cloud-sdk/services/acl.md']: renderSdk(service, 'en', null, null, [landing, service], {}),
    [en + 'terraform/index.md']: renderTerraform(provider, 'en', null),
    [zh + 'terraform/index.md']: renderTerraform(provider, 'zh-CN', JSON.parse(inputs[terraform + 'i18n/zh-CN.json'])),
  }
  const [, cloud, tf] = scan(inputs, pages)
  expect(cloud).toMatchObject({ source: 'Cloud SDK', scanned: 2, issues: [] })
  expect(cloud.candidates.map(c => c.label)).toEqual(['index', 'acl'])
  expect(cloud.candidates[0].evidence.join(' ')).toContain('landing.json#L1 /nextChannel')
  const body = pages[en + 'cloud-sdk/index.md'].split('---\n\n')[1]
  expect(body.length).toBeGreaterThan(360)
  expect(cloud.candidates[0].views[0]).toMatchObject({ status: 'verified', current: '', next: body })
  const report = buildInventory(master, dev, { pagesScanned: 0, sources: [], issues: [] }, () => [], [cloud])
  expect(report.sources[0].candidates[0].views[0]).toMatchObject({
    nextSha256: sha256Hex(body), diff: { addedLines: body.split('\n').length, removedLines: 0 },
  })
  expect(tf).toMatchObject({ source: 'Terraform', scanned: 1, issues: [] })
  expect(tf.candidates[0].views[1]).toMatchObject({ status: 'verified', current: '', next: expect.stringContaining('手册') })
  pages[en + 'cloud-sdk/index.md'] += '\nold appendix'
  expect(scan(inputs, pages)[1].candidates[0].views[0].status).toBe('waiting-sync')
})

it('distinguishes stale, missing and failed generation without mistaking them for an unchanged page', () => {
  const inputs = {
    [cli]: group(command), [terraform + 'provider.json']: JSON.stringify({
      ...provider, example: { language: 'terraform', file: 'examples/provider/provider.tf' },
    }),
  }
  const [result, , tf] = scan(inputs, {
    [en + output]: renderCli({ ...command, examples: 'earlier' }, 'en'),
    [ja + output]: renderCli(command, 'ja-JP'), [en + 'terraform/index.md']: renderTerraform(provider, 'en', null),
  })
  expect(result.candidates[0].views).toMatchObject([
    { status: 'waiting-sync' }, { status: 'unverified', reason: expect.stringContaining('缺失') }, { status: 'verified' },
  ])
  expect(tf.candidates[0].views[0]).toMatchObject({ status: 'unverified', reason: expect.stringContaining('无法从固定') })
})

it('keeps bad inputs local, flags unbalanced directives, and distinguishes zero gates from no scan', () => {
  const inputs = {
    [cli]: group({ ...command, examples: '# next-channel-start\nunfinished' }),
    [sdk + 'landing.json']: JSON.stringify(landing), [sdk + 'services/broken.json']: '{',
    [terraform + 'provider.json']: JSON.stringify({ ...provider, nextChannel: undefined }),
  }
  const [broken, cloud, zero] = scan(inputs)
  expect(broken.issues[0].reason).toContain('CHANNEL_CODE_DIRECTIVE_INVALID')
  expect(broken.candidates[0].views.every(v => v.status === 'unverified')).toBe(true)
  expect(cloud.issues[0].file).toBe(sdk + 'services/broken.json')
  expect(cloud.candidates).toHaveLength(1)
  expect(zero).toMatchObject({ scanned: 1, issues: [], candidates: [] })
  const [failed, independent] = scan(inputs, {}, meta + 'cli/')
  expect(failed.scanned).toBe(0)
  expect(failed.issues).toHaveLength(1)
  expect(independent).toEqual(cloud)
  expect(scan({}).every(source => source.scanned === 0 && source.issues.length > 0)).toBe(true)
})

it('keeps ambiguous commands separate and isolates an unreadable dev blob within the same language', () => {
  const [duplicate] = scan({ [cli]: group(command, command) })
  expect(new Set(duplicate.candidates.map(c => c.id)).size).toBe(2)
  expect(duplicate.issues).toHaveLength(2)
  expect(duplicate.candidates.every(c => c.views.every(v => v.status === 'unverified'))).toBe(true)
  const other = {
    ...command, order: 2, command: 'zilliz refresh show', baseName: 'Refresh-show', slug: '/cli/cli/Refresh-show',
  }
  const [result] = scan({ [cli]: group(command, other) }, {
    [en + output.replace('trigger', 'show')]: renderCli(other, 'en'),
  }, en + output)
  expect(result.issues).toMatchObject([{ file: en + output }])
  expect(result.candidates.map(c => c.views[0].status)).toEqual(['unverified', 'verified'])
})

it('uses the pinned Terraform example and the nested Cloud SDK method identity, with no transport fallback', () => {
  const method = {
    ...landing, kind: 'method', mount: 'acl.groups', name: 'add', file: 'services/acl/groups/add.md',
    slug: '/cloud-sdk/services/acl/groups/add', order: 2, title: 'add', signatureClass: 'GroupClient',
    example: '# next-channel-next-line\nclient.acl.groups.add()', generated: true, docstring: null, params: [],
    http: null, restAnchor: null, iterVariant: null, pagination: null, returns: null,
  }
  const code = 'common\n// current-channel-next-line\nlegacy'
  const page = { ...provider, nextChannel: undefined, example: { language: 'terraform', file: 'examples/provider/provider.tf' } }
  const inputs = {
    [sdk + 'services/acl/groups/add.json']: JSON.stringify(method),
    [terraform + 'provider.json']: JSON.stringify(page), [terraform + page.example.file]: code,
  }
  const [, cloud, tf] = scan(inputs, {
    [en + 'terraform/index.md']: renderTerraform({ ...page, exampleCode: code }, 'en', null),
  })
  expect(cloud.candidates[0].label).toBe('acl.groups#add')
  expect(cloud.candidates[0].evidence.join(' ')).toContain('/example 第 1 行 · next-channel-next-line')
  expect(cloud.candidates[0].views[0]).toMatchObject({ status: 'unverified', reason: expect.stringContaining('无法从固定') })
  expect(tf.candidates[0].evidence.join(' ')).toContain(page.example.file + ' 第 2 行 · current-channel-next-line')
  expect(tf.candidates[0].views[0]).toMatchObject({
    status: 'verified', current: expect.stringContaining('legacy'), next: expect.not.stringContaining('legacy'),
  })
})

it('does not accept matching dev bytes from stale reviewed English or a missing localized overlay', () => {
  const overlay = {
    schemaVersion: '1.0', locale: 'en', summaries: { '/cloud-sdk': { text: 'Earlier review', sourceHash: 'a'.repeat(64), provenance: 'reviewed' } },
  }
  const inputs = { [sdk + 'landing.json']: JSON.stringify(landing), [sdk + 'i18n/en.json']: JSON.stringify(overlay) }
  const pages = { [en + 'cloud-sdk/index.md']: renderSdk(landing, 'en', null, null, [landing], {}, overlay) }
  const [, cloud] = scan(inputs, pages)
  expect(cloud.candidates[0].views[0]).toMatchObject({ status: 'unverified', reason: expect.stringContaining('无法从固定') })
  overlay.summaries['/cloud-sdk'].sourceHash = sha256Hex(landing.summary)
  inputs[sdk + 'i18n/en.json'] = JSON.stringify(overlay)
  const [, corrected] = scan(inputs, pages)
  expect(corrected.candidates[0].views.map(v => v.status)).toEqual(['verified', 'unverified', 'unverified'])
})

it('checks the preserved English overview and ignores generated leftovers in master', () => {
  const path = en + 'cli/cli/Overview.md'
  const body = '# CLI overview\n\nStart here.\n\n' + 'An example\n'.repeat(100)
  const text = '---\nchannel: retire-in-next\n---\n\n' + body
  const [result] = scan({
    [cli]: group({ ...command, examples: 'ordinary' }), [path]: text, [en + output]: text,
  }, { [path]: text })
  expect(result).toMatchObject({ scanned: 2, issues: [], candidates: [{
    file: path, views: [{ language: 'en', status: 'verified', current: body, next: '' }],
  }] })
  const report = buildInventory(master, dev, { pagesScanned: 0, sources: [], issues: [] }, () => [], [result])
  expect(report.sources[0].candidates[0].views[0]).toMatchObject({
    currentSha256: sha256Hex(body), diff: { addedLines: 0, removedLines: body.split('\n').length },
  })
})

it('keeps a directive that has disappeared from the source until the generated text catches up', () => {
  const promoted = { ...command, examples: 'shared\npreview' }
  const inputs = { [cli]: group(promoted) }
  const [old] = scan(inputs, { [en + output]: renderCli(command, 'en') })
  expect(old.candidates).toMatchObject([{ label: command.baseName, views: [
    { status: 'waiting-sync' }, { status: 'unverified' }, { status: 'unverified' },
  ] }])
  const [fresh] = scan(inputs, { [en + output]: renderCli(promoted, 'en') })
  expect(fresh.candidates).toEqual([])
})

it('reports a missing Terraform example before selecting pages, even if it held the only gate', () => {
  const file = 'examples/provider/provider.tf'
  const page = { ...provider, nextChannel: undefined, example: { language: 'terraform', file } }
  const inputs = { [terraform + 'provider.json']: JSON.stringify(page) }
  const missing = scan(inputs)[2]
  expect(missing).toMatchObject({ scanned: 1, candidates: [], issues: [
    { file: terraform + file, reason: expect.stringContaining('示例') },
  ] })
  const ungated = scan({ ...inputs, [terraform + file]: 'provider "zillizcloud" {}' })[2]
  expect(ungated).toMatchObject({ scanned: 1, candidates: [], issues: [] })
})

function sdkFixture() {
  const identity = 'acl#add_acl_group_role'
  const method = {
    ...landing, kind: 'method', mount: 'acl', name: 'add_acl_group_role', file: 'services/acl/add_acl_group_role.md',
    slug: '/cloud-sdk/services/acl/add_acl_group_role', order: 2, title: 'add_acl_group_role', signatureClass: 'AclClient',
    example: 'client.acl.add_acl_group_role()', generated: true, docstring: 'Method details.', summary: 'Grant a role.',
    params: [{ name: 'group_id', variadic: false, annotation: 'str', default: null, plumbing: false, description: 'SCIM group ID.' }],
    http: null, restAnchor: null, iterVariant: null, pagination: null, returns: null,
  }
  const reviewed = (text: string) => ({ text, provenance: 'reviewed', sourceHash: sha256Hex(text) })
  const english = {
    schemaVersion: '1.0', locale: 'en', summaries: {
      [landing.slug]: reviewed(landing.summary), [method.slug]: reviewed(method.summary),
    },
    docstrings: { [identity]: { text: 'Reviewed details.', provenance: 'reviewed', sourceDocstringSha256: sha256Hex(method.docstring) } },
    paramDescriptions: { [identity]: { group_id: { ...reviewed(method.params[0].description), text: 'Reviewed group ID.' } } },
  }
  const transportParameters = 'Transport details.'
  const inputs: Record<string, string> = {
    [sdk + 'landing.json']: JSON.stringify(landing), [sdk + 'i18n/en.json']: JSON.stringify(english),
    [sdk + 'fragments/transport-parameters.md']: transportParameters,
  }
  const pages: Record<string, string> = {}
  const binding = (text: string) => ({ sourceHash: sha256Hex(text), sourceKind: 'reviewed_english', provenance: 'translated' })
  for (const [locale, root] of [['en', en], ['zh-CN', zh], ['ja-JP', ja]]) {
    const translations = {
      locale, summaries: { [landing.slug]: 'Intro ' + locale, [method.slug]: 'Grant ' + locale },
      docstrings: { [identity]: 'Details ' + locale }, paramDescriptions: { [identity]: { group_id: 'ID ' + locale } },
      transportParameters: 'Transport ' + locale,
    }
    for (const page of [landing, method]) {
      pages[root + 'cloud-sdk/' + page.file] = renderSdk(page, locale, translations, null, [landing, method],
        { transportParameters }, english, 'full')
    }
    if (locale === 'en') continue
    inputs[sdk + 'i18n/' + locale + '.json'] = JSON.stringify(translations)
    inputs[sdk + 'i18n/' + locale + '.provenance.json'] = JSON.stringify({
      schemaVersion: '1.0', locale, entries: {
        ['summary:' + landing.slug]: binding(landing.summary), ['summary:' + method.slug]: binding(method.summary),
        ['docstring:' + identity]: binding('Reviewed details.'), ['param:' + identity + '#group_id']: binding('Reviewed group ID.'),
        transportParameters: binding(transportParameters),
      },
    })
  }
  function check() {
    inputs[sdk + 'services/acl/add_acl_group_role.json'] = JSON.stringify(method)
    const [, cloud] = scan(inputs, pages)
    const intro = cloud.candidates.find(c => c.label === 'index')!
    expect(intro.views.map(v => v.status)).toEqual(['verified', 'verified', 'verified'])
    return cloud.candidates.find(c => c.label === identity)!.views
  }
  return { inputs, pages, method, check }
}

it.each(['group_id', 'docstring'])('rejects a stale English %s hidden by reviewed prose without losing other pages', field => {
  const { method, check } = sdkFixture()
  expect(check().every(v => v.status === 'verified')).toBe(true)
  if (field === 'group_id') method.params[0].description += ' Updated.'
  else method.docstring += ' Updated.'
  const views = check()
  expect(views.every(v => v.status === 'unverified' && v.reason.includes(field))).toBe(true)
})

it('isolates a missing or stale translation provenance entry to its own language and page', () => {
  const { inputs, check } = sdkFixture()
  const path = sdk + 'i18n/zh-CN.provenance.json'
  const provenance = JSON.parse(inputs[path])
  const key = 'param:acl#add_acl_group_role#group_id'
  for (const hash of [sha256Hex('old'), 'invalid']) {
    provenance.entries[key].sourceHash = hash
    inputs[path] = JSON.stringify(provenance)
    expect(check().map(v => v.status)).toEqual(['verified', 'unverified', 'verified'])
  }
  delete provenance.entries[key]
  inputs[path] = JSON.stringify(provenance)
  expect(check()).toMatchObject([
    { status: 'verified' }, { status: 'unverified', reason: expect.stringContaining(key) }, { status: 'verified' },
  ])
})

it('keeps other languages available when a pinned provenance object is unreadable', () => {
  const { inputs, pages, check } = sdkFixture()
  check()
  const path = sdk + 'i18n/zh-CN.provenance.json'
  const [, cloud] = scan(inputs, pages, path)
  expect(cloud.issues).toMatchObject([{ file: path }])
  expect(cloud.candidates).toHaveLength(2)
  for (const item of cloud.candidates) expect(item.views.map(v => v.status)).toEqual(['verified', 'unverified', 'verified'])
})

it('renders the three pinned templates independently of the generator filesystem loaders', () => {
  const suffix = '\n\nPinned appendix.'
  const inputs = {
    [cli]: group(command), [sdk + 'landing.json']: JSON.stringify(landing), [terraform + 'provider.json']: JSON.stringify(provider),
    ...Object.fromEntries(Object.entries(templates).map(([file, text]) => [file, text + suffix])),
  }
  const pages = {
    [en + output]: renderCli(command, 'en'),
    [en + 'cloud-sdk/index.md']: renderSdk(landing, 'en', null, null, [landing], {}),
    [en + 'terraform/index.md']: renderTerraform(provider, 'en', null),
  }
  const first = () => scan(inputs, pages).map(result => result.candidates[0].views[0])
  expect(first().map(view => view.status)).toEqual(['waiting-sync', 'waiting-sync', 'waiting-sync'])
  for (const path of Object.keys(pages)) pages[path] += suffix
  for (const view of first()) expect(view).toMatchObject({ status: 'verified', next: expect.stringContaining('Pinned appendix.') })
})

it('keeps the finding but never executes a pinned template or falls back to disk', () => {
  const file = meta + 'cli/templates/page.md'
  const pages = { [en + output]: renderCli(command, 'en') }
  for (const template of ['', templates[file] + '{% include "other.md" %}', templates[file] + '{{ 1 + 1 }}']) {
    const [result] = scan({ [cli]: group(command), [file]: template }, pages)
    expect(result.candidates[0].views[0]).toMatchObject({ status: 'unverified', reason: expect.stringContaining('模板') })
  }
  const [unreadable] = scan({ [cli]: group(command) }, pages, file)
  expect(unreadable.candidates[0].views[0].status).toBe('unverified')
})

it('uses summary-only Cloud SDK prose without provenance or Japanese publication on historical pins', () => {
  const { inputs, pages, method } = sdkFixture()
  inputs[sdkLane] = lane('cloud-sdk', 'summaries')
  inputs[sdk + 'services/acl/add_acl_group_role.json'] = JSON.stringify(method)
  const path = sdk + 'i18n/zh-CN.json'
  const translations = { locale: 'zh-CN', summaries: { [landing.slug]: 'Intro zh-CN', [method.slug]: '授予角色' } }
  inputs[path] = JSON.stringify(translations)
  const transportParameters = inputs[sdk + 'fragments/transport-parameters.md']
  pages[zh + 'cloud-sdk/' + method.file] = renderSdk(method, 'zh-CN', translations, null, [landing, method],
    { transportParameters }, null, 'summaries')
  const run = () => scan(inputs, pages, sdk + 'i18n/zh-CN.provenance.json')[1]
  const cloud = run()
  expect(cloud.issues).toEqual([])
  expect(cloud.candidates).toHaveLength(2)
  for (const page of cloud.candidates) expect(page.views).toMatchObject([
    { language: 'en', status: 'verified' }, { language: 'zh-CN', status: 'verified' },
  ])
  const methodView = () => run().candidates.find(c => c.label.includes('#'))!.views[1]
  expect(methodView()).toMatchObject({ next: expect.stringContaining('Method details.') })
  translations.summaries[method.slug] = ' '
  inputs[path] = JSON.stringify(translations)
  expect(methodView().status).toBe('unverified')
})

it.each(['', lane('cloud-sdk', 'unknown'), lane('cloud-sdk', 'full', ['zh-CN'])])(
  'reports missing, invalid or conflicting Cloud SDK publication settings without losing the source (%#)', config => {
    const [, cloud] = scan({ [sdkLane]: config, [sdk + 'landing.json']: JSON.stringify(landing) }, {
      [en + 'cloud-sdk/index.md']: renderSdk(landing, 'en', null, null, [landing], {}),
    })
    expect(cloud.issues).toMatchObject([{ file: sdkLane }])
    expect(cloud.candidates).toHaveLength(1)
    expect(cloud.candidates[0].views[0].status).toBe('unverified')
  })

it('skips disabled Japanese Terraform inputs and retained outputs', () => {
  const [, , tf] = scan({
    [tfLane]: lane('terraform', 'full', ['zh-CN']), [terraform + 'provider.json']: JSON.stringify(provider),
  }, { [ja + 'terraform/previous.md']: renderTerraform(provider, 'ja-JP', { summaries: { '/terraform': '旧版' } }) },
  terraform + 'i18n/ja-JP.json')
  expect(tf.issues).toEqual([])
  expect(tf.candidates).toHaveLength(1)
  expect(tf.candidates[0].views.map(view => view.language)).toEqual(['en', 'zh-CN'])
})

it('derives active languages only when the pinned lane schema predates publication_locales', () => {
  const schema = meta + 'common/upstream/lane.schema.json'
  const config = JSON.parse(lane('cloud-sdk', 'summaries'))
  delete config.translation.publication_locales
  const inputs = { [sdkLane]: JSON.stringify(config), [sdk + 'landing.json']: JSON.stringify(landing) }
  for (const properties of [{ locales: {} }, { locales: {}, publication_locales: {} }]) {
    const [, cloud] = scan({ ...inputs, [schema]: JSON.stringify({ $defs: { translation: { properties } } }) })
    expect(cloud.issues.length).toBe('publication_locales' in properties ? 1 : 0)
    expect(cloud.candidates[0].views.map(view => view.language)).toEqual(['en', 'zh-CN'])
  }
})
