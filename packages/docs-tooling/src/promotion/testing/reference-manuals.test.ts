// @vitest-environment node
import { expect, it, vi } from 'vitest'
import { sha256Hex } from '../../cloud-docs/core/types.ts'
import { renderPage as renderCli } from '../../reference/cli/cliGen.js'
import { renderPage as renderSdk } from '../../reference/cloud-sdk/cloudSdkGen.js'
import { renderPage as renderTerraform } from '../../reference/terraform/terraformGen.js'
import { readFiles } from '../git.ts'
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

function scan(inputs: Record<string, string>, pages: Record<string, string> = {}, unreadable?: string) {
  vi.mocked(readFiles).mockImplementation((root, sha, paths, include = () => true) => {
    if (unreadable && paths.some(path => path.startsWith(unreadable))) throw new Error('unavailable')
    const files = sha === master ? inputs : sha === dev ? pages : {}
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

it('checks whole-page gates, localized rendering and full-page bytes before abbreviating additions', () => {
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
  expect(cloud.candidates[0].views[0]).toMatchObject({ status: 'verified', current: '', next: '# Cloud SDK\n\nSDK manual' })
  expect(cloud.candidates[0].evidence.join(' ')).toMatch(/SHA-256 [0-9a-f]{64}/u)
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
  const text = '---\nchannel: retire-in-next\n---\n\n# CLI overview\n'
  const [result] = scan({
    [cli]: group({ ...command, examples: 'ordinary' }), [path]: text, [en + output]: text,
  }, { [path]: text })
  expect(result).toMatchObject({ scanned: 2, issues: [], candidates: [{
    file: path, views: [{ language: 'en', status: 'verified', current: expect.stringContaining('CLI overview'), next: '' }],
  }] })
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
