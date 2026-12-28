// @vitest-environment node
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, statSync, symlinkSync, utimesSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, expect, it, vi } from 'vitest'
import { readOpenDefinitions } from '../open-definitions.ts'

const head = 'a'.repeat(40)
const feature = { number: 11, draft: true, head, id: 'studio-2', file: 'releases/features/studio-2.yaml' }
const group = { ...feature, file: 'config/promotion/groups/studio-2.yaml' }
const unavailable = { complete: false, candidates: [] }
const folders: string[] = []

function temporaryFile() {
  const dir = mkdtempSync(join(tmpdir(), 'promotion-pr-'))
  folders.push(dir)
  return join(dir, 'promotion-definitions.json')
}

afterEach(() => {
  vi.restoreAllMocks()
  for (const dir of folders.splice(0)) rmSync(dir, { recursive: true, force: true })
})

it('distinguishes a verified empty scan from missing or unreadable evidence', () => {
  const file = temporaryFile()
  expect(readOpenDefinitions()).toEqual(unavailable)
  expect(readOpenDefinitions(file)).toEqual(unavailable)
  writeFileSync(file, '{')
  expect(readOpenDefinitions(file)).toEqual(unavailable)
  writeFileSync(file, JSON.stringify({ complete: true, candidates: [] }))
  expect(readOpenDefinitions(file)).toEqual({ complete: true, candidates: [] })
})

it('keeps distinct PRs and both paths in a stable order even when the scan is incomplete', () => {
  const file = temporaryFile()
  const earlier = { ...feature, number: 2, draft: false }
  const alpha = { ...feature, id: 'alpha', file: 'releases/features/alpha.yaml' }
  for (const candidates of [[feature, earlier, group, alpha, feature], [alpha, group, earlier, feature]]) {
    writeFileSync(file, JSON.stringify({ complete: false, candidates }))
    expect(readOpenDefinitions(file)).toEqual({ complete: false, candidates: [alpha, earlier, group, feature] })
  }
})

it('rejects untrusted metadata and conflicting observations of the same PR', () => {
  const file = temporaryFile()
  const invalid = [
    { number: '11' }, { number: 0 }, { number: -1 }, { number: 1.5 }, { number: Number.MAX_SAFE_INTEGER + 1 },
    { head: 'abc' }, { head: '0'.repeat(40) }, { draft: 'false' }, { title: 'PRIVATE' }, { draft: false },
    { head: 'b'.repeat(40) }, { file: 'releases/features/other.yaml' }, { file: '../' + group.file },
    ...['undo', 'refresh', 'a--b', '@team', 'foo/bar', 'a'.repeat(251)].map(id => ({ id, file: `releases/features/${id}.yaml` })),
  ]
  for (const value of [null, {}, { complete: 'true', candidates: [] }, { complete: true, candidates: {} },
    ...invalid.map(change => ({ complete: true, candidates: [feature, { ...group, ...change }] }))]) {
    writeFileSync(file, JSON.stringify(value))
    expect(readOpenDefinitions(file), JSON.stringify(value)).toEqual(unavailable)
  }
})

it('ignores stale, oversized and symlinked snapshots', () => {
  const file = temporaryFile()
  const link = temporaryFile()
  const snapshot = JSON.stringify({ complete: true, candidates: [feature] })
  writeFileSync(file, snapshot)
  symlinkSync(file, link)
  expect(readOpenDefinitions(link)).toEqual(unavailable)
  utimesSync(file, 0, 0)
  expect(readOpenDefinitions(file)).toEqual(unavailable)
  writeFileSync(file, JSON.stringify({ complete: true, candidates: Array(1001).fill(feature) }))
  expect(readOpenDefinitions(file)).toEqual(unavailable)
  writeFileSync(file, ' '.repeat(1024 * 1024) + snapshot)
  expect(readOpenDefinitions(file)).toEqual(unavailable)
})

const require = createRequire(import.meta.url)
const workflow = require('js-yaml').load(readFileSync(
  new URL('../../../../../.github/workflows/promotion-writing-review.yml', import.meta.url), 'utf8'))
const repo = { full_name: 'fixture/docs' }
const pull = (number: number) => ({
  number, state: 'open', draft: number === 11, title: 'PRIVATE', body: 'PRIVATE',
  base: { repo, ref: 'master', sha: 'c'.repeat(40) }, head: { repo, ref: 'topic-' + number, sha: head },
})
const added = { status: 'added', filename: feature.file, patch: 'PRIVATE' }

async function collect(pulls: object) {
  const step = workflow.jobs.review.steps[0]
  expect(step.uses).toBe('actions/github-script@v8')
  const run = new Function('github', 'context', 'require', 'process', `return (async () => {${step.with.script}\n})()`)
  const context = { repo: { owner: 'fixture', repo: 'docs' }, payload: { pull_request: pull(1) } }
  const file = temporaryFile()
  await run({ rest: { pulls } }, context, require, { env: { RUNNER_TEMP: dirname(file) } })
  expect(statSync(file).mode & 0o777).toBe(0o600)
  const data = JSON.parse(readFileSync(file, 'utf8'))
  const scan = readOpenDefinitions(file)
  expect(data).toEqual({ complete: scan.complete, candidates: expect.arrayContaining(scan.candidates) })
  expect(data.candidates).toHaveLength(scan.candidates.length)
  return scan
}

it('collects only destination paths from eligible same-repository PRs including drafts', async () => {
  const fork = { ...pull(3), head: { ...pull(3).head, repo: { full_name: 'other/docs' } } }
  const list = vi.fn(async () => ({ data: [pull(1), { ...pull(2), state: 'closed' }, fork,
    { ...pull(4), base: { ...pull(4).base, ref: 'dev' } }, pull(11), pull(12)] }))
  const listFiles = vi.fn(async ({ pull_number }: { pull_number: number }) => ({ data: pull_number === 12
    ? [{ ...added, status: 'modified' }]
    : [added, { status: 'renamed', filename: group.file, previous_filename: 'releases/features/old.yaml' },
      { status: 'renamed', filename: 'README.md', previous_filename: feature.file },
      { status: 'removed', filename: 'releases/features/gone.yaml' },
      ...['releases/features/undo.yaml', 'config/promotion/groups/a--b.yaml', 'releases/features/evil.yml',
        'releases/features/a/other.yaml', 'x/releases/features/a.yaml'].map(filename => ({ ...added, filename }))] }))
  expect(await collect({ list, listFiles })).toEqual({
    complete: true, candidates: [group, feature, { ...feature, number: 12, draft: false }],
  })
  expect(list).toHaveBeenCalledWith(expect.objectContaining({ owner: 'fixture', repo: 'docs', state: 'open', base: 'master' }))
  expect(listFiles.mock.calls.map(([args]) => args.pull_number).sort()).toEqual([11, 12])
})

it('drops stale paths when PRs close, retarget, move branches or change during the scan', async () => {
  const list = vi.fn()
    .mockResolvedValueOnce({ data: [11, 12, 13, 14, 15, 16, 17].map(pull) })
    .mockResolvedValueOnce({ data: [pull(11),
      { ...pull(13), base: { ...pull(13).base, ref: 'dev' } },
      { ...pull(14), head: { ...pull(14).head, ref: 'renamed' } },
      { ...pull(15), head: { ...pull(15).head, sha: 'd'.repeat(40) } },
      { ...pull(16), draft: true }, { ...pull(17), base: { ...pull(17).base, sha: 'e'.repeat(40) } }, pull(18)] })
  const listFiles = async () => ({ data: [added] })
  expect(await collect({ list, listFiles })).toEqual({ complete: false, candidates: [feature] })
})

it('keeps verified hints when a PR or file list is malformed or unavailable', async () => {
  const list = async () => ({ data: [null, { ...pull(2), number: '2' }, { ...pull(3), draft: 'false' },
    { ...pull(4), head: { ...pull(4).head, sha: '<script>' } }, { ...pull(5), head: null }, pull(6), pull(7), pull(11)] })
  const listFiles = vi.fn(async ({ pull_number }: { pull_number: number }) => {
    if (pull_number === 6) throw new Error('PRIVATE')
    return { data: pull_number === 7 ? [null, { filename: 42, status: 'added' }] : [added] }
  })
  expect(await collect({ list, listFiles })).toEqual({ complete: false, candidates: [feature] })
  expect(listFiles.mock.calls.map(([args]) => args.pull_number)).toEqual([6, 7, 11])
  const failure = new Error('PRIVATE')
  for (const list of [vi.fn().mockRejectedValue(failure),
    vi.fn().mockResolvedValueOnce({ data: [pull(11)] }).mockRejectedValue(failure)]) {
    expect(await collect({ list, listFiles })).toEqual(unavailable)
  }
})

it('follows both PR and file pages without following arbitrary URLs from Link', async () => {
  const more = { link: '<https://example.invalid/private>; rel="next"' }
  const list = async ({ page }: { page: number }) =>
    page === 1 ? { data: [pull(1)], headers: more } : { data: [pull(11)] }
  const listFiles = async ({ page }: { page: number }) => page === 1
    ? { data: Array.from({ length: 100 }, (_, i) => ({ ...added, filename: 'docs/' + i })) } : { data: [added] }
  expect(await collect({ list, listFiles })).toEqual({ complete: true, candidates: [feature] })
})

it('reserves a second PR scan and marks request, file and result limits incomplete', async () => {
  const list = vi.fn(async ({ page }: { page: number }) => ({
    data: Array.from({ length: 100 }, (_, i) => pull(11 + (page - 1) * 100 + i)),
  }))
  const listFiles = vi.fn(async ({ pull_number }: { pull_number: number }) => ({
    data: pull_number === 11 ? [added] : [],
  }))
  expect(await collect({ list, listFiles })).toEqual({ complete: false, candidates: [feature] })
  expect(list.mock.calls.length).toBeLessThanOrEqual(6)
  expect(listFiles.mock.calls.length).toBeLessThanOrEqual(100)

  const one = async () => ({ data: [pull(11)] })
  const fullPage = (directory: string) => vi.fn(async ({ page }: { page: number }) => ({
    data: Array.from({ length: 100 }, (_, i) => ({ ...added, filename: directory + (100 * page + i) + '.yaml' })),
  }))
  const truncated = fullPage('docs/')
  expect(await collect({ list: one, listFiles: truncated })).toEqual(unavailable)
  expect(truncated.mock.calls.length).toBeLessThanOrEqual(30)
  const hints = await collect({ list: one, listFiles: fullPage('releases/features/') })
  expect(hints.complete).toBe(false)
  expect(hints.candidates).toHaveLength(1000)
})

it('treats duplicate pages or short file counts as incomplete without duplicating hints', async () => {
  const files = async () => ({ data: [added] })
  const count = async () => ({ data: [{ ...pull(11), changed_files: 2 }] })
  const one = async () => ({ data: [pull(11)] })
  const duplicate = async () => ({ data: [pull(11), { ...pull(11), draft: false }] })
  expect(await collect({ list: count, listFiles: files })).toEqual({ complete: false, candidates: [feature] })
  expect(await collect({ list: one, listFiles: async () => ({ data: [added, added] }) }))
    .toEqual({ complete: false, candidates: [feature] })
  expect(await collect({ list: duplicate, listFiles: files })).toEqual(unavailable)
})

it('cannot report a complete scan from a partial response or a late recheck', async () => {
  const list = async () => ({ data: [pull(11)] })
  const partial = async () => ({ status: 206, data: [added] })
  expect((await collect({ list, listFiles: partial })).complete).toBe(false)
  const now = Date.now()
  const time = vi.spyOn(Date, 'now').mockReturnValue(now)
  const recheck = vi.fn().mockImplementationOnce(list).mockImplementation(async () => {
    time.mockReturnValue(now + 121_000)
    return list()
  })
  expect(await collect({ list: recheck, listFiles: async () => ({ data: [added] }) })).toEqual(unavailable)
})

it('passes the target independently of the merge base, even if collection failed', () => {
  const file = temporaryFile()
  const summary = join(dirname(file), 'summary')
  const base = 'b'.repeat(40)
  const target = 'c'.repeat(40)
  const script = workflow.jobs.review.steps.at(-1).run
  const run = () => {
    writeFileSync(summary, '')
    execFileSync('bash', ['--noprofile', '--norc', '-c', `
      git() {
        case "$1" in
          rev-parse)
            if [[ "$2" == HEAD ]]; then echo "$HEAD"
            elif [[ "$2" == --verify && "$3" == "refs/remotes/origin/master^{commit}" ]]; then echo "$CURRENT_MASTER"
            else return 1
            fi ;;
          merge-base) echo "$MERGE_BASE" ;;
          *) return 1 ;;
        esac
      }
      pnpm() { printf '%s\\n' "$@"; }
      ${script}
    `], { env: { HEAD: head, BASE: 'd'.repeat(40), CURRENT_MASTER: target, MERGE_BASE: base, RUNNER_TEMP: dirname(file), GITHUB_STEP_SUMMARY: summary } })
    return readFileSync(summary, 'utf8').trim().split('\n')
  }
  const expected = ['--silent', 'docs-tooling', 'promotion', 'review', '--base', base, '--head', head,
    '--target', target, '--format', 'markdown']
  expect(run()).toEqual(expected)
  writeFileSync(file, JSON.stringify(unavailable))
  expect(run()).toEqual([...expected, '--open-prs', file])
})
