// @vitest-environment node
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { expect, it } from 'vitest'
import { repository } from '../../features/testing/release-fixture.ts'
import { folder } from '../rest-provenance.ts'
import { inventoryCommand } from '../inventory.ts'

const workflow = () => createRequire(import.meta.url)('js-yaml').load(readFileSync(
  new URL('../../../../../.github/workflows/promotion-writing-review.yml', import.meta.url), 'utf8'))

it('reviews the entire branch, even if the last commit only makes a correction', () => {
  const { root, commit, git } = repository()
  const nav = 'toc/en/guides/access.yaml'
  const page = (id: string, content: string) => ({
    ['cloud-docs/guides/pages/' + id + '/page.yaml']: 'schema_version: 1\npublish: [{manual: guides, path: ' + id + '}]\n',
    ['cloud-docs/guides/pages/' + id + '/source.md']: '# Title\n\n' + content + '\n',
  })
  const file = folder + 'api.json'
  const api = (parameters: object[]) => JSON.stringify({ openapi: '3.0.1', tags: [{ name: 'Demo (V2)' }], paths: {
    '/v2/demo': { post: { 'x-include-target': ['zilliz'], summary: 'Demo', tags: ['Demo (V2)'], parameters, responses: {} } },
  } })
  const add = (name: string) => ({ in: 'query', name, schema: { type: 'integer' }, description: 'PRIVATE' })
  const base = commit({ [file]: api([]), 'toc/en/guides/index.yaml': 'sections: [{group: Access, file: access.yaml}]',
    [nav]: 'pages: [old]\n', ...page('old', 'typo') })
  commit({ [file]: api([add('offset'), add('BAD@team\n<!--')]), [nav]: 'pages: [old, example]\n', ...page('example', 'CONFIDENTIAL @team') })
  const head = commit(page('old', 'correction'))
  const args = ['review', '--base', base, '--head', head]
  const result = JSON.parse(inventoryCommand(root, args))
  expect(result).toMatchObject({ base, head, guides: { issues: [] } })
  expect(result.guides.items.map((r: { kind: string }) => r.kind).sort()).toEqual(['body', 'new-page'])
  const summary = inventoryCommand(root, [...args, '--format', 'markdown'])
  expect(result.scope).toMatchObject({ target: base, open: { complete: false, candidates: [] } })
  expect(summary).toContain('特性归属')
  expect(result.rest.items).toHaveLength(2)
  expect(summary).toContain('POST /v2/demo')
  expect(summary).toContain('offset')
  expect(summary).toContain('待核实')
  expect(summary).toContain('build/en/ja-JP/openapi/zilliz-v2-ja-JP.json')
  expect(summary).toContain('仅提示')
  expect(summary).toContain('example')
  expect(summary).toContain('channel: next')
  expect(summary).not.toMatch(/CONFIDENTIAL|@team|correction|typo|PRIVATE|BAD/)
  expect(git(['status', '--porcelain'])).toEqual('')
  for (const invalid of [['--approve'], ['--target', 'master'], ['--open-prs', ''], ['--base', base], ['--format', 'html'], ['--write']]) {
    expect(() => inventoryCommand(root, [...args, ...invalid])).toThrow()
  }
  expect(() => inventoryCommand(root, ['review', '--base', 'master', '--head', head])).toThrow()
}, 25_000)

it('runs a single advisory review on writing PRs with read-only credentials and no event text in shell', () => {
  const w = workflow()
  expect(Object.keys(w.on)).toEqual(['pull_request'])
  expect(w.on.pull_request.branches).toEqual(['master'])
  expect(w.on.pull_request.paths).toContain('packages/docs-tooling/src/reference/rest/meta/openapi/**')
  expect(w.on.pull_request.paths).toContain('config/guides/en/**')
  expect(w.permissions).toEqual({ contents: 'read', 'pull-requests': 'read' })
  expect(Object.keys(w.jobs)).toEqual(['review'])
  const job = w.jobs.review
  expect(job['continue-on-error']).toBe(true)
  expect(job.steps[0].uses).toBe('actions/github-script@v8')
  expect(job.steps[1].with).toMatchObject({ ref: '$' + '{{ github.event.pull_request.head.sha }}',
    'persist-credentials': false, 'fetch-depth': 0 })
  const script = job.steps.at(-1).run
  expect(script).toContain('git merge-base')
  expect(script).toContain('promotion review')
  expect(script).toContain('--target "$BASE"')
  expect(script).toContain('--open-prs')
  expect(script).toContain('GITHUB_STEP_SUMMARY')
  expect(script).not.toContain('$' + '{{')
  expect(JSON.stringify(w)).not.toMatch(/secrets\.|github.token|issues:|pull_request_target|upload-artifact|: write/)
})
