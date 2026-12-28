// @vitest-environment node
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'
import { createCloudCompileAdapters } from '../../cloud-docs/adapters/code-variant-filter.ts'
import { DEFAULT_CLOUD_BETA_VALUES, readCloudGroup } from '../../cloud-docs/adapters/fs-reader.ts'
import { createCloudPreprocessAdapter } from '../../cloud-docs/adapters/md2md.ts'
import { compileCloudPage } from '../../cloud-docs/core/compile.ts'
import { collectPageAnchors } from '../../cloud-docs/core/links.ts'
import { projectCurrentNext } from '../../cloud-docs/core/project-channel.ts'
import { projectFeatures } from '../../features/project.ts'
import { parseFeatureCatalog } from '../../features/schema.ts'
import { alpha, pending, released } from '../../features/testing/release-fixture.ts'
import { guideAnchors, guideLinkIssues, type GuideLinkRoute } from '../guide-links.ts'

function mount(page: string, before: string | null, after = before, manual: GuideLinkRoute['manual'] = 'guides'): GuideLinkRoute {
  return { page, manual, route: (manual === 'guides' ? '/docs/' : '/docs/byoc/') + page, path: 'tutorials/' + page, before, after }
}

it('checks the selected Studio overview against the other pages still on next, without disclosing prose', () => {
  const overview = mount('what-is-zilliz-studio', null, [
    '# Unpublished title', '', 'See [private link label](./quick-start-to-zilliz-studio?token=private).',
    '- [setup][start]', '', '| Action |', '| --- |', '| [start][] |', '',
    '[start]: </docs/quick-start-to-zilliz-studio> "private title"', '[unused]: ./absent',
  ].join('\r\n'))
  const start = { ...mount('quick-start-to-zilliz-studio', null), path: 'tutorials/quickstarts/quick-start-to-zilliz-studio' }
  const input = [overview, start]
  const original = structuredClone(input)
  const issues = guideLinkIssues(input)
  expect(issues).toMatchObject([3, 4, 8].map(line => ({
    page: overview.page, manual: 'guides', line, target: start.route, reason: expect.stringContaining('不可见'),
  })))
  expect(JSON.stringify(issues)).not.toMatch(/Unpublished|private|token|Action/)
  expect(input).toEqual(original)
  expect(guideLinkIssues([overview, { ...start, after: '# Start' }])).toEqual([])
})

it('uses the source mount for relative links, explicit mounts for absolute links, and the English site redirects', () => {
  const body = [
    '[relative](./setup)', '[SaaS](/docs/setup)', '[BYOC](/docs/byoc/setup/)',
    '<https://docs.zilliz.com/docs/byoc/setup>', '[alias](/docs/on-zilliz-cloud-console)',
    '[other](https://elsewhere.test/docs/setup)', '[external](//elsewhere.test/docs/setup)',
    '[mail](mailto:help@example.test)', '[reference](/reference/api/other)', '[locale](/ja-JP/docs/setup)',
  ].join('\n')
  const issues = guideLinkIssues([
    mount('overview', '', body), mount('overview', '', body, 'guides-byoc'),
    mount('setup', ''), mount('setup', null, null, 'guides-byoc'), mount('quick-start', '', '', 'guides-byoc'),
  ])
  expect(issues.map(({ manual, line, target }) => [manual, line, target])).toEqual([
    ['guides', 3, '/docs/byoc/setup'], ['guides', 4, '/docs/byoc/setup'],
    ['guides-byoc', 1, '/docs/byoc/setup'], ['guides-byoc', 3, '/docs/byoc/setup'], ['guides-byoc', 4, '/docs/byoc/setup'],
  ])
})

it('resolves relative files against publish.path and extensionless routes against the compiled URL', () => {
  const source = { ...mount('source', '', [
    '[file](../setup/install.md#step)', '[file](../setup/install.mdx?tab=a#missing)',
    '[route](./install#step)', '[parent](../target#step)',
  ].join('\n')), path: 'tutorials/intro/readme', route: '/docs/intro/overview' }
  const target = { ...mount('target', '## Step'), path: 'tutorials/setup/install' }
  expect(guideLinkIssues([source, target, { ...mount('install', null), route: '/docs/intro/install' }])).toMatchObject([
    { line: 2, target: '/docs/target#missing', reason: expect.stringContaining('锚点') },
    { line: 3, target: '/docs/intro/install#step', reason: expect.stringContaining('不可见') },
  ])
})

it('rechecks surviving inbound links when a page or anchor disappears and ignores old problems and hidden sources', () => {
  const text = '[old](./lost) [old](./target#absent)\n[use](./target#step)\n[read](./retiring)'
  const routes = [
    mount('overview', text), mount('retiring', text, null), mount('target', '## Step', '## Replacement'),
    mount('lost', null), mount('still-hidden', null),
  ]
  expect(guideLinkIssues(routes)).toMatchObject([
    { page: 'overview', line: 2, target: '/docs/target#step', reason: expect.stringContaining('锚点') },
    { page: 'overview', line: 3, target: '/docs/retiring', reason: expect.stringContaining('不可见') },
  ])
})

it('reports the loss of a Cloud compatibility anchor when a feature removes the original HTML ID', async () => {
  const root = fileURLToPath(new URL('../../cloud-docs/testing/fixtures', import.meta.url))
  const group = await readCloudGroup({ root })
  const adapters = createCloudCompileAdapters(createCloudPreprocessAdapter(group))
  const sourceMdText = [
    '# Old', '', 'Shared instructions.', '', '<Feature id="alpha" action="remove">', '<a id="Step"></a>', '</Feature>', '',
  ].join('\n')
  async function view(declaration: string) {
    const features = parseFeatureCatalog(new Map([[alpha, declaration]]))
    const result = await compileCloudPage({
      pageId: 'old', pageYamlText: 'schema_version: 1\npublish: [{manual: guides, path: tutorials/old}]',
      sourceMdText, features, adapters, variablesJsonText: group.variablesJsonText, betaValues: DEFAULT_CLOUD_BETA_VALUES,
    })
    if ('errors' in result) throw Error(result.errors.map(error => error.code).join(', '))
    const compiled = projectCurrentNext(result.outputs[0].mdx).currentMarkdown
    const body = projectFeatures(sourceMdText, features, 'en').currentMarkdown
    return { body, anchors: collectPageAnchors(compiled) }
  }
  const before = await view(pending)
  const after = await view(released)
  expect(guideAnchors(before.body)).toEqual(before.anchors)
  expect(guideAnchors(after.body)).toEqual(after.anchors)
  for (const id of ['Step', 'step']) {
    expect(before.anchors.has(id)).toBe(true)
    expect(after.anchors.has(id)).toBe(false)
  }
  const intro = mount('intro', '[read](./old#step)')
  expect(guideLinkIssues([intro, mount('old', before.body, after.body)])).toMatchObject([
    { page: 'intro', line: 1, target: '/docs/old#step', reason: expect.stringContaining('锚点') },
  ])
})

it('adds disclosure bookmarks without inventing inline aliases or moving the reported link', () => {
  const body = [
    '<details id="First-Step">', '<summary>Setup</summary>', '</details>',
    '| Step |', '| --- |', '| <a id="In-Table"></a> |', '[ok](#first-step) [broken](#in-table)',
  ].join('\n')
  expect(guideAnchors(body)).toEqual(new Set(['First-Step', 'first-step', 'In-Table']))
  expect(guideLinkIssues([mount('intro', null, body)])).toMatchObject([
    { line: 7, target: '/docs/intro#in-table' },
  ])
})

it('matches old issues independently of line shifts, without masking additional occurrences or new unknown destinations', () => {
  const old = '[old](./missing) [other](./unknown)'
  const revised = ['## Extra', old, '[new](./missing)', '[unknown](./unmapped)'].join('\n')
  expect(guideLinkIssues([mount('a', old, revised), mount('missing', null)])).toMatchObject([
    { line: 3, target: '/docs/missing' }, { line: 4, target: '/docs/unmapped', reason: expect.stringContaining('待核实') },
  ])
})

it('honors explicit and deduplicated heading IDs, fragments and static HTML anchors in the projected view', () => {
  const links = [
    '[here](#local) [one](#first-step) [two](#first%2Dstep-1) [custom](#override)',
    '[legacy](#legacy) [details](?tab=2#more) [bad](#missing)',
  ].join('\n')
  const sections = ['## Local', '## First step', '## First step', '## Other {#override}',
    '<a id="legacy"></a>', '<details id="more"></details>', '```', '## Missing', '```'].join('\n')
  expect(guideLinkIssues([mount('a', '', links + '\n' + sections)])).toMatchObject([
    { line: 2, target: '/docs/a#missing', reason: expect.stringContaining('锚点') },
  ])
})

it('reads common MDX destinations without evaluating expressions, leaking values, or treating code as links', () => {
  const body = [
    '---', 'title: "[sample](./hidden)"', '---', '`[example](./hidden)`', '`<Link to="/docs/hidden" />`',
    '<!-- [sample](./hidden) -->', '{/* <Link to="/docs/hidden" /> [sample](./hidden) */}',
    '<pre><a href="./hidden">example</a></pre>', '<code>[sample](./hidden)</code>',
    '```mdx', '<Link to="./hidden" />', '[sample](./hidden)', '```',
    '![sample](./hidden)', '<a href="./hidden">text</a>', '<Link to="/docs/hidden">text</Link>',
    '<Link', '  to={\'./hidden\'} />', '<Card href={"./hidden"} />', '<Link to={privateVariable} />',
  ].join('\n')
  const issues = guideLinkIssues([mount('a', null, body), mount('hidden', null)])
  expect(issues).toMatchObject([
    ...[15, 16, 17, 19].map(line => ({ line, target: '/docs/hidden' })),
    { line: 20, reason: expect.stringContaining('待核实') },
  ])
  expect(JSON.stringify(issues)).not.toContain('privateVariable')
})

it('ignores links and anchor IDs inside code examples and MDX comments, including nested fences', () => {
  const text = [
    '<CodeBlock language="md">', '[sample](./hidden)', '## Sample', '</CodeBlock>',
    '> ~~~mdx', '> <Link to="./hidden" />', '> ~~~', '{/* <a id="old" /> */}',
    '<div class="multipleCode"><a href="./hidden">JS</a></div>',
    '[deleted](#old) [example](#sample)', '- <Link to={`./hidden`} />',
  ].join('\n')
  expect(guideLinkIssues([mount('example', null, text), mount('hidden', null)])).toMatchObject([
    { line: 10, target: '/docs/example#old' }, { line: 10, target: '/docs/example#sample' },
    { line: 11, target: '/docs/hidden' },
  ])
})

it('identifies a new use before an existing broken link, without flagging a changed label alone', () => {
  const old = '[original](./old) [label](./unknown)'
  const next = '[new](./old)\n[original](/docs/old) [updated](./unknown)'
  expect(guideLinkIssues([mount('a', old, next), mount('old', null)])).toMatchObject([
    { line: 1, target: '/docs/old' },
  ])
})

it('reports uncertain internal addresses without echoing malformed payloads or query data', () => {
  const text = '[bad](./broken%0Aprivate) [bad](./a#%FF) [bad](./a#%3Cprivate%3E)'
  const issues = guideLinkIssues([mount('a', null, text)])
  expect(issues).toHaveLength(3)
  expect(issues.every(issue => issue.reason.includes('待核实'))).toBe(true)
  expect(JSON.stringify(issues)).not.toContain('private')
})

it('keeps noncanonical English URLs for review without treating other manuals as Guides', () => {
  const body = [
    '[other manual](/reference/api/a#tab=value)', '[noncanonical](/en/docs/other)',
    '[same site](https://docs.zilliz.com.cn/docs/other?from=preview)',
  ].join('\n')
  expect(guideLinkIssues([mount('a', null, body), mount('other', null)])).toMatchObject([
    { line: 2, target: '/en/docs/other', reason: expect.stringContaining('待核实') },
    { line: 3, target: '/docs/other', reason: expect.stringContaining('不可见') },
  ])
})
