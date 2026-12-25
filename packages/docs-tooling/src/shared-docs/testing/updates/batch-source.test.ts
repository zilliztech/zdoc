// @vitest-environment node
import { execFileSync } from 'node:child_process'
import { mkdtemp, mkdir, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, expect, it, vi } from 'vitest'
import { BatchGitStore, batchBudget, batchDiscoveryBudget, batchPageBudget, batchRenderCommitSet, exportBatchTree, measureBatchRenderFragments } from '../../adapters/updates/batch-source'

import { collectBatchDiscovery, observeBatchDiscovery, readBatchDiscoveryCapture, replayBatchDiscovery } from '../../adapters/updates/batch-discovery'
import * as batchGitHub from '../../adapters/updates/batch-github'
import { guidesSnapshotPath } from '../../adapters/guides-snapshot'
import { validateSharedSnapshotRecord } from '../../core/handoff/source-state'
import { canonicalBytes } from '../../core/updates/canonical'
import type { RemoteTransport } from '../../adapters/updates/remote-github'

const roots: string[] = []
afterEach(async () => { for (const path of roots.splice(0)) await rm(path, { recursive: true, force: true }) })

it('bounds each page phase without restarting the page deadline or clearing its byte counters', () => {
  const clock = vi.spyOn(performance, 'now').mockReturnValue(10_000)
  try {
    const discovery = batchBudget(), page = batchPageBudget(), expiredPhase = batchPageBudget()
    expect(page.remaining()).toBe(30_000)
    expect(page.remainingImageTime()).toBe(120_000)
    page.gitBytes = 1024
    page.apiBytes = 2048
    page.calls = 3

    clock.mockReturnValue(70_000)
    expect(page.remainingImageTime()).toBe(60_000)
    expect(page.remaining()).toBe(30_000)

    for (const elapsed of [119_000, 238_000, 357_000, 476_000]) {
      clock.mockReturnValue(10_000 + elapsed)
      expect(page.remaining()).toBe(1_000)
      expect(page.remainingImageTime()).toBe(1_000)
      page.beginPhase()
      expect(page.remaining()).toBe(30_000)
    }
    expect(page).toMatchObject({gitBytes: 1024, apiBytes: 2048, calls: 3})
    expect(() => discovery.remaining()).toThrow('OBSERVATION_DEADLINE')
    expect(() => expiredPhase.beginPhase()).toThrow('OBSERVATION_DEADLINE')

    clock.mockReturnValue(10_000 + 539_000)
    expect(page.remaining()).toBe(1_000)
    page.beginPhase()
    expect(page.remainingImageTime()).toBe(1_000)
    clock.mockReturnValue(10_000 + 540_000)
    expect(() => page.remaining()).toThrow('OBSERVATION_DEADLINE')
    expect(() => page.remainingImageTime()).toThrow('OBSERVATION_DEADLINE')
  } finally { clock.mockRestore() }
})

it('gives whole-batch discovery a bounded 10-minute deadline while keeping per-request limits', () => {
  const clock = vi.spyOn(performance, 'now').mockReturnValue(10_000)
  try {
    const budget = batchDiscoveryBudget()
    expect(budget.remaining()).toBe(30_000)
    clock.mockReturnValue(10_000 + 300_000)
    expect(budget.remaining()).toBe(30_000)
    clock.mockReturnValue(10_000 + 599_000)
    expect(budget.remaining()).toBe(1_000)
    clock.mockReturnValue(10_000 + 600_000)
    expect(() => budget.remaining()).toThrow('OBSERVATION_DEADLINE')
  } finally { clock.mockRestore() }
})

async function repository() {
  const root = await mkdtemp(join(tmpdir(), 'batch-raw-git-')); roots.push(root)
  const git = (...args: string[]) => execFileSync('git', ['-C', root, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()
  git('init', '-b', 'main'); git('config', 'user.name', 'Tests'); git('config', 'user.email', 'test@example.com')
  async function change(name: string, data: string) {
    const path = join(root, name)
    await mkdir(join(path, '..'), { recursive: true }); await writeFile(path, data)
    git('add', '--', name); git('commit', '-m', 'change'); return git('rev-parse', 'HEAD')
  }
  return { root, git, change }
}

it('exports duplicate and empty blobs in one bounded Git process and refuses replaced bytes', async () => {
  const r = await repository()
  await r.change('first.md', 'same\r\n')
  await r.change('second.md', 'same\r\n')
  const original = await r.change('empty.md', '')
  const replaced = await r.change('first.md', 'else\r\n')
  const exportRoot = await mkdtemp(join(tmpdir(), 'batch-export-')); roots.push(exportRoot)
  const log = join(r.root, 'git-calls'), bin = join(r.root, 'bin')
  const binary = execFileSync('which', ['git'], {encoding: 'utf8'}).trim()
  const quote = (path: string) => "'" + path.replaceAll("'", "'\\''") + "'"
  await mkdir(bin)
  await writeFile(join(bin, 'git'), '#!/bin/sh\nprintf "%s\\n" "$*" >> ' + quote(log) + '\nexec ' + quote(binary) + ' "$@"\n', {mode: 0o700})
  vi.stubEnv('PATH', bin + ':' + process.env.PATH)
  try {
    const selected = ['first.md', 'second.md', 'empty.md'], clean = join(exportRoot, 'clean')
    await expect(exportBatchTree(r.root, original, selected, clean, exportRoot)).resolves.toBe(3)
    expect(await readFile(join(clean, 'first.md'))).toEqual(Buffer.from('same\r\n'))
    expect(await readFile(join(clean, 'second.md'))).toEqual(Buffer.from('same\r\n'))
    expect((await readFile(join(clean, 'empty.md'))).length).toBe(0)
    expect((await readFile(log, 'utf8')).split('\n').filter(line => line.endsWith('cat-file --batch'))).toHaveLength(1)

    const loose = (commit: string) => {
      const oid = r.git('rev-parse', commit + ':first.md')
      return join(r.root, '.git/objects', oid.slice(0, 2), oid.slice(2))
    }
    await rm(loose(original)); await writeFile(loose(original), await readFile(loose(replaced)))
    await expect(exportBatchTree(r.root, original, selected, join(exportRoot, 'corrupt'), exportRoot))
      .rejects.toThrow('BATCH_EXPORT_BINDING_INVALID')
  } finally {vi.unstubAllEnvs()}
})

it('rejects a linked export ancestor before creating any external directory', async () => {
  const r = await repository(), commit = await r.change('nested/page.md', 'contents')
  const root = await mkdtemp(join(tmpdir(), 'batch-export-')); roots.push(root)
  const outside = await mkdtemp(join(tmpdir(), 'batch-export-outside-')); roots.push(outside)
  const destination = join(root, 'redirect')
  await symlink(outside, destination)
  await expect(exportBatchTree(r.root, commit, ['nested'], destination, root)).rejects.toThrow('BATCH_EXPORT_INVALID')
  expect(await readdir(outside)).toEqual([])
})

it('binds exact bytes and both sides of changes across a merge DAG and overlapping intervals', async () => {
  const r = await repository(), base = await r.change('root.md', '  v1\r\n\n')
  r.git('checkout', '-b', 'side'); const side = await r.change('fragments/part.md', 'part')
  r.git('checkout', 'main'); const main = await r.change('root.md', 'v2')
  r.git('merge', '--no-ff', 'side', '-m', 'merge'); const target = r.git('rev-parse', 'HEAD')
  const store = await BatchGitStore.open(r.root, batchBudget()), history = await store.history(target)
  expect(history.range(base, target).sort()).toEqual([main, side, target].sort())
  expect(history.range(main, target).sort()).toEqual([side, target].sort())
  expect(() => history.range(main, side)).toThrow('SOURCE_NOT_ANCESTOR')
  expect((await store.file(base, 'root.md')).bytes.toString()).toBe('  v1\r\n\n')
  expect(await store.delta(base, main)).toEqual([{ path: 'root.md', before: r.git('rev-parse', base + ':root.md'),
    after: r.git('rev-parse', main + ':root.md'), beforeMode: '100644', afterMode: '100644' }])
  expect(await store.delta(main, target)).toMatchObject([{ path: 'fragments/part.md', before: null }])
})

it('prefetches immutable inventory objects and preserves the full proof for every commit', async () => {
  const r = await repository(), before = await r.change('site/en/userGuide/root.md', 'Before\r\n')
  const after = await r.change('site/en/userGuide/root.md', 'After\n')
  const unchanged = await r.change('site/zh/other.md', 'Unrelated\n')
  const original = await BatchGitStore.open(r.root, batchBudget())
  const prefetched = await BatchGitStore.open(r.root, batchBudget())
  const points = [before, after, unchanged]
  await prefetched.prefetchSourceInventoryTrees(points)
  for (const point of points) {
    const expected = new Map<string, Buffer>(), actual = new Map<string, Buffer>()
    const inventory = await prefetched.sourceInventory(point, (oid, bytes) => actual.set(oid, bytes))
    expect(inventory).toEqual(await original.sourceInventory(point, (oid, bytes) => expected.set(oid, bytes)))
    expect(actual).toEqual(expected)
  }
  const oldOid = r.git('rev-parse', before + ':site/en/userGuide/root.md')
  const newOid = r.git('rev-parse', after + ':site/en/userGuide/root.md')
  expect(await prefetched.readVerifiedBlobs([oldOid, newOid, oldOid])).toEqual(new Map([
    [oldOid, Buffer.from('Before\r\n')], [newOid, Buffer.from('After\n')],
  ]))
  const corrupt = await BatchGitStore.open(r.root, batchBudget())
  const loose = (oid: string) => join(r.root, '.git/objects', oid.slice(0, 2), oid.slice(2))
  await rm(loose(oldOid)); await writeFile(loose(oldOid), await readFile(loose(newOid)))
  await expect(corrupt.readVerifiedBlobs([oldOid, newOid])).rejects.toThrow('GIT_OBJECT_INVALID')
})

it.each(['commit', 'tree', 'blob'])('rejects different raw %s bytes stored at a requested object ID', async kind => {
  const r = await repository(), a = await r.change('root.md', 'A'), b = await r.change('root.md', 'B')
  const object = (rev: string) => kind === 'commit' ? rev : r.git('rev-parse', rev + (kind === 'tree' ? '^{tree}' : ':root.md'))
  const loose = (id: string) => join(r.root, '.git/objects', id.slice(0, 2), id.slice(2))
  const destination = loose(object(a))
  await rm(destination); await writeFile(destination, await readFile(loose(object(b))))
  const store = await BatchGitStore.open(r.root, batchBudget())
  await expect(store.file(a, 'root.md')).rejects.toThrow()
})

it.each(['shallow', 'grafts', 'replace'])('holds %s stores', async mutation => {
  const r = await repository(), a = await r.change('a', 'a'), b = await r.change('b', 'b')
  if (mutation === 'replace') r.git('replace', a, b)
  else await writeFile(join(r.root, '.git', mutation === 'grafts' ? 'info/grafts' : 'shallow'), a + '\n')
  await expect(BatchGitStore.open(r.root, batchBudget())).rejects.toThrow()
})

it('rejects symlinks, missing files and retargeted metadata', async () => {
  const r = await repository(); await r.change('a', 'a')
  await symlink('a', join(r.root, 'link')); r.git('add', 'link'); r.git('commit', '-m', 'link')
  const store = await BatchGitStore.open(r.root, batchBudget()), head = r.git('rev-parse', 'HEAD')
  await expect(store.file(head, 'link')).rejects.toThrow()
  await expect(store.file(head, 'missing')).rejects.toThrow()
  await writeFile(join(r.root, '.git/info/grafts'), head)
  await expect(store.verify()).rejects.toThrow()
})

it('excludes shared ancestors reached through a pre-oldNext side branch while including its actual new commits', async () => {
  const r = await repository(), fork = await r.change('base', 'old'), oldNext = await r.change('base', 'new')
  r.git('checkout', '-b', 'topic', fork); const side = await r.change('side', 'one')
  r.git('checkout', 'main'); r.git('merge', '--no-ff', 'topic', '-m', 'merge')
  const target = r.git('rev-parse', 'HEAD'), store = await BatchGitStore.open(r.root, batchBudget()), history = await store.history(target)
  expect(history.range(oldNext, target).sort()).toEqual([target, side].sort())
  expect(history.introduces(side, target, oldNext, side, 1)).toBe(true)
  expect(history.introduces(oldNext, target, oldNext, side, 1)).toBe(false)
  expect(history.introduces(target, target, oldNext, fork, 1)).toBe(false)
})

it('measures the exact Git interval and all its parents through shared authenticated fragment trees', async () => {
  const r = await repository()
  const absent = await r.change('README.md', 'initial')
  const fragment = 'site/en/fragments/part.md'
  const ancestor = await r.change(fragment, 'base')
  const current = await r.change('site/en/current.md', 'current')
  const oldNext = await r.change('site/en/current.md', 'next')
  r.git('checkout', '-b', 'topic', ancestor)
  const intermediate = 'intermediate fragment edit'
  const changed = [await r.change(fragment, intermediate)]
  for (let n = 0; n < 10; n++) changed.push(await r.change('site/en/topic.md', String(n)))
  const restored = await r.change(fragment, 'base')
  r.git('checkout', 'main'); r.git('merge', '--no-ff', 'topic', '-m', 'merge')
  const target = r.git('rev-parse', 'HEAD')
  const history = await (await BatchGitStore.open(r.root, batchBudget())).history(target)
  // The side branch bypasses current, but absent is already reachable from oldNext.
  // Keep ancestor as a direct parent of the first genuinely new side commit.
  expect(batchRenderCommitSet(history.records(), current, oldNext, target))
    .toEqual([ancestor, oldNext, ...changed, restored, target].sort())
  expect(batchRenderCommitSet(history.records(), current, oldNext, target, true)).toContain(absent)
  expect(() => batchRenderCommitSet(history.records().filter(row => row.oid !== absent), current, oldNext, target))
    .toThrow('SOURCE_HISTORY_INCOMPLETE')
  expect(history.range(oldNext, target).sort()).toEqual([...changed, restored, target].sort())

  const log = join(r.root, 'git-calls')
  const bin = join(r.root, 'bin')
  const git = execFileSync('which', ['git'], {encoding: 'utf8'}).trim()
  const quote = (path: string) => "'" + path.replaceAll("'", "'\\''") + "'"
  await mkdir(bin)
  await writeFile(join(bin, 'git'), '#!/bin/sh\nprintf "%s\\n" "$*" >> ' + quote(log) + '\nexec ' + quote(git) + ' "$@"\n', {mode: 0o700})
  vi.stubEnv('PATH', bin + ':' + process.env.PATH)
  try {
    expect(await measureBatchRenderFragments(r.root, [current, oldNext, target])).toEqual({
      bytes: 4 * intermediate.length, count: 12, snapshots: 3 + 2 + changed.length,
      endpoints: {bytes: 12, count: 9},
      intermediates: [
        {commit: ancestor, bytes: 4, count: 3},
        {commit: restored, bytes: 4, count: 3},
        ...changed.map(commit => ({commit, bytes: intermediate.length, count: 3})),
      ].sort((a, b) => a.commit.localeCompare(b.commit)),
    })
    const calls = (await readFile(log, 'utf8')).split('\n')
    expect(calls.filter(line => line.includes(' cat-file ')).length).toBeLessThan(12)
  } finally { vi.unstubAllEnvs() }
})

it('proves squash and rebased introductions without requiring the original PR head to survive at T', async () => {
  const r = await repository(), base = await r.change('a', '0'), first = await r.change('a', '1'), tip = await r.change('a', '2')
  const history = await (await BatchGitStore.open(r.root, batchBudget())).history(tip), original = 'c'.repeat(40)
  expect(history.introduces(tip, tip, base, original, 7)).toBe(true)
  expect(history.introduces(first, tip, base, original, 2)).toBe(true)
  expect(history.introduces(base, tip, base, original, 3)).toBe(false)
  expect(history.introduces(first, tip, 'e'.repeat(40), original, 2)).toBe(false)
})

it('shares Git byte and wall-time allowances across stores and object reads', async () => {
  const r = await repository(), oid = await r.change('a', 'old'), budget = batchBudget()
  const store = await BatchGitStore.open(r.root, budget)
  budget.gitBytes = 64 * 1024 * 1024 - 4
  await expect(store.file(oid, 'a')).rejects.toThrow('GIT_BYTE_LIMIT')
  budget.remaining = () => { throw new Error('deadline') }
  await expect(store.verify()).rejects.toThrow()
})

async function inventoryFixture(scenario: string) {
  const source = await repository(), zdoc = await repository()
  const fragment = 'site/en/fragments/shared.md'
  // #3707's topic merge 37f5505d imported primary-field.md from v3.0.x. Its PR files
  // include prepare-source-data.md, while primary-field.md has identical lock/target bytes.
  const sync = scenario.startsWith('3707-'), secondParent = scenario === 'second-parent-lock', restore = scenario.startsWith('merged-restoration')
  const split = scenario.startsWith('split-'), prCommits: string[] = []
  const lockSideCopy = scenario === 'bound-lock-side-copy'
  const atLock = scenario.startsWith('pr-path-at-lock')
  const sourcePath = sync ? 'site/en/userGuide/schema/primary-field.md' : 'site/en/a.md'
  const prPath = sync ? 'site/en/userGuide/data-import/prepare-source-data.md' : restore ? 'site/en/owned.md' : lockSideCopy ? 'site/en/b.md' : sourcePath
  async function stageSecondRoot(bytes: string) {
    await mkdir(join(source.root, 'site/en'), { recursive: true })
    await writeFile(join(source.root, 'site/en/b.md'), bytes)
    source.git('add', 'site/en/b.md')
  }
  if (scenario === 'api-failed' || lockSideCopy || atLock || split) await stageSecondRoot('old b')
  const consumesFragment = scenario === 'fragment' || scenario === 'next-required-fragment'
  let old = await source.change(sourcePath, consumesFragment ? '{{fragments/shared.md}}' : 'hello\n')
  const unrelated = await source.change('unmapped', 'unrelated')
  let t: string, topic = '', syncCommit = '', firstRestore = '', syncedBase = '', postLock = '', mergeCommit = ''
  if (sync) {
    source.git('checkout', '-b', 'topic'); await source.change(prPath, 'topic edit')
    source.git('checkout', 'main'); syncedBase = await source.change(sourcePath, 'base version')
    if (scenario !== '3707-copy-origin') old = syncedBase
    source.git('checkout', 'topic'); source.git('merge', '--no-ff', 'main', '-m', 'import base')
    syncCommit = source.git('rev-parse', 'HEAD')
    topic = scenario === '3707-later-edit' ? await source.change(sourcePath, 'later topic edit') : syncCommit
    source.git('checkout', 'main'); source.git('merge', '--no-ff', 'topic', '-m', 'merge topic')
    t = source.git('rev-parse', 'HEAD')
  } else if (split) {
    source.git('checkout', '-b', 'topic', old)
    firstRestore = await source.change(sourcePath, 'A changed')
    topic = await source.change('site/en/b.md', 'B changed')
    prCommits.push(firstRestore, topic)
    source.git('checkout', 'main')
    source.git('merge', '--no-ff', '--no-commit', 'topic')
    if (scenario === 'split-resolution') {
      await writeFile(join(source.root, sourcePath), 'A rewritten during merge')
      source.git('add', sourcePath)
    }
    source.git('commit', '-m', 'Merge separate edits')
    t = source.git('rev-parse', 'HEAD')
  } else if (restore) {
    source.git('checkout', '-b', 'topic', old)
    await writeFile(join(source.root, prPath), 'A genuine PR change.\n')
    source.git('add', prPath)
    firstRestore = await source.change(sourcePath, 'An intermediate change.\n')
    if (scenario.endsWith('-multiple')) {
      prCommits.push(await source.change('unmapped-2', 'unrelated'))
      prCommits.push(await source.change(sourcePath, 'Edited again'))
    }
    if (scenario.endsWith('-mode')) source.git('update-index', '--chmod=+x', sourcePath)
    if (scenario.endsWith('-rename')) source.git('mv', sourcePath, 'site/en/renamed.md')
    if (scenario.endsWith('-mode') || scenario.endsWith('-rename')) {
      source.git('commit', '-m', 'change identity')
      prCommits.push(source.git('rev-parse', 'HEAD'))
      if (scenario.endsWith('-rename')) source.git('mv', 'site/en/renamed.md', sourcePath)
    }
    topic = await source.change(sourcePath, 'hello\n')
    if (scenario.endsWith('-multiple') || scenario.endsWith('-early')) {
      prCommits.push(topic)
      topic = await source.change(prPath, 'An unrelated final edit')
    }
    source.git('checkout', 'main'); source.git('merge', '--no-ff', 'topic', '-m', 'Merge an edit and revert')
    t = source.git('rev-parse', 'HEAD')
  } else if (atLock) {
    source.git('checkout', '-b', 'topic')
    old = await source.change(sourcePath, 'locked feature bytes')
    if (scenario.endsWith('restore')) {
      await source.change(sourcePath, 'intermediate change')
      await source.change(sourcePath, 'locked feature bytes')
    }
    topic = postLock = await source.change('site/en/owned.md', 'post-lock PR change')
    if (scenario.endsWith('root')) {
      const tree = source.git('rev-parse', topic + '^{tree}')
      const unrelatedRoot = source.git('commit-tree', tree, '-m', 'independent history root')
      topic = source.git('commit-tree', tree, '-p', topic, '-p', unrelatedRoot, '-m', 'join independent history')
      source.git('update-ref', 'refs/heads/topic', topic)
    }
    source.git('checkout', 'main')
    source.git('merge', '--no-ff', 'topic', '-m', 'Join the already pinned feature branch')
    mergeCommit = t = source.git('rev-parse', 'HEAD')
    if (scenario === 'pr-path-at-lock-post-merge') {
      t = await source.change(sourcePath, 'later post-merge PR bytes')
    }
  } else if (lockSideCopy) {
    source.git('checkout', '-b', 'topic'); old = topic = await source.change(prPath, 'ordinary PR change')
    source.git('checkout', 'main'); syncedBase = await source.change(sourcePath, 'ordinary first-parent origin')
    source.git('merge', '--no-ff', 'topic', '-m', 'merge topic while retaining the first-parent transition')
    t = source.git('rev-parse', 'HEAD')
  } else if (secondParent) {
    source.git('checkout', '-b', 'side'); old = await source.change(sourcePath, 'lock version')
    source.git('checkout', 'main'); source.git('merge', '--no-ff', '-s', 'ours', 'side', '-m', 'resolve to first parent')
    t = source.git('rev-parse', 'HEAD')
  } else {
    if (scenario === 'api-failed') await stageSecondRoot('new b')
    t = await source.change(scenario.endsWith('fragment') ? fragment : sourcePath, 'updated\n')
  }
  async function put(path: string, value: unknown) {
    const name = join(zdoc.root, path)
    await mkdir(join(name, '..'), { recursive: true })
    await writeFile(name, typeof value === 'string' ? value : JSON.stringify(value))
  }
  const grouped = 'shared-docs/guides/', ids = ['a', 'b']
  await put(grouped + 'source.yaml', { schema_version: 1, repository: 'https://github.com/milvus-io/milvus-docs', track: 'v3.0.x' })
  for (const id of ids) {
    const prefix = grouped + 'pages/' + id + '/'
    const root = (scenario === 'api-failed' || lockSideCopy || atLock || split) && id === 'b' ? 'site/en/b.md' : sourcePath
    await put(prefix + 'page.yaml', atLock || split || restore ?
      `schema_version: 1
source:
  file: ${root}
publish:
  - manual: guides
    path: tutorials/${id}
` :
      { schema_version: 1, source: { file: root }, publish: [{ manual: 'guides', path: 'tutorials/' + id }] })
    if (id === 'a' && scenario.startsWith('variant-')) await put(prefix + scenario, 'unsupported')
    const next = scenario.endsWith('-inside') && id === 'b' ? firstRestore : atLock || split ? old : id === 'b' && (scenario === '3707-copy-origin' || lockSideCopy) ? syncedBase : id === 'b' &&
      !['inactive-member', 'api-failed', '3707-base-import', 'next-required-fragment'].includes(scenario) ? t : scenario === 'clean' ? unrelated : old
    if (id !== 'b' || scenario !== 'bad-registry') await put(prefix + 'lock.yaml', atLock || split || restore ?
      `schema_version: 1
current: ${old}
next: ${next}
` : { schema_version: 1, current: lockSideCopy ? unrelated : old, next })
  }
  zdoc.git('add', '.'); zdoc.git('commit', '-m', 'registry'); const m = zdoc.git('rev-parse', 'HEAD')
  const active = ids.map(page => ({ page, record: 'rec-' + page, feishu_token: null, anchors: {}, activated_in: '123' }))
  await put('generated/en/manifests/shared-pages/guides/active.json', { schema_version: 1, pages: scenario === 'inactive-member' ? active.slice(0, 1) : active })
  const records = ids.map(id => ({ record_id: 'rec-' + id, slug: id, release_channel: 'current', placement_type: 'canonical',
    source_kind: 'shared-page', shared_page: { group: 'guides', page: id, inputs_sha256: 'a'.repeat(64), record: 'generated/en/manifests/shared-pages/guides/' + id + '.json' },
    doc_link: 'https://github.com/zilliztech/zdoc/tree/master/shared-docs/guides/pages/' + id,
    doc_token: null, source_file: null, source_hash: null, node_metadata: null, outgoing_tokens: [], publish_targets: ['Zilliz.SaaS'],
    output_paths: ['content/en/guides/tutorials/' + id + '.md'] }))
  if (scenario === 'node-record') {
    records[0].shared_page.group = 'node'
    records[0].shared_page.record = 'generated/en/manifests/shared-pages/node/a.json'
    records[0].doc_link = 'https://github.com/zilliztech/zdoc/tree/master/shared-docs/node/pages/a'
  }
  if (scenario === 'record-mismatch') records[0].record_id = 'other-record'
  if (scenario === 'output-mismatch') records[0].output_paths.push('content/en/byoc/tutorials/a.md')
  if (scenario === 'channel-mismatch') records[0].release_channel = 'next'
  if (scenario.startsWith('next-')) records[1].release_channel = 'next'
  if (scenario === 'next-record-mismatch') records[1].record_id = 'other-record'
  if (scenario === 'invalid-snapshot') records[0].shared_page.inputs_sha256 = 'bad'
  const ordinary = scenario.endsWith('-claim') && !scenario.startsWith('cloud-page-') ? [{ record_id: 'ordinary', slug: 'ordinary', placement_type: 'canonical',
    release_channel: scenario.endsWith('current-claim') ? 'current' : 'next', doc_token: 'ordinary-token',
    output_paths: [...records[scenario.startsWith('next-') ? 1 : 0].output_paths] }] : []
  const cloudRecords = scenario.startsWith('cloud-page') ? [{
    record_id: 'rec-cloud-kms', slug: 'aws-kms', placement_type: 'canonical', release_channel: 'current',
    source_kind: 'cloud-page', doc_token: null,
    doc_link: scenario === 'cloud-page-invalid'
      ? 'https://github.com/zilliztech/zdoc/tree/master/shared-docs/guides/pages/aws-kms'
      : 'https://github.com/zilliztech/zdoc/tree/master/cloud-docs/guides/pages/aws-kms',
    page_url: 'tutorials/management/cmek/aws-kms',
    cloud_page: {
      group: 'guides', page: 'aws-kms', page_url: 'tutorials/management/cmek/aws-kms',
      record: 'generated/en/manifests/cloud-pages/guides/aws-kms.json',
      inputs_sha256: 'b'.repeat(64),
    },
    source_file: null, source_hash: null, node_metadata: null, outgoing_tokens: [], publish_targets: ['Zilliz.SaaS'],
    output_paths: scenario === 'cloud-page-current-claim'
      ? [...records[0].output_paths]
      : ['content/en/guides/tutorials/management/cmek/aws-kms.md'],
  }] : []
  await put(guidesSnapshotPath, { manual: 'guides', schema_version: 3, build_env: 'uat', source_branch: 'dev', targets_built: ['zilliz.saas'], records: [...records, ...ordinary, ...cloudRecords] })
  for (const id of ids) {
    if ((scenario === 'missing-output' && id === 'a') || (scenario === 'next-missing-output' && id === 'b')) continue
    await put('content/en/guides/tutorials/' + id + '.md', 'published')
  }
  zdoc.git('add', '.'); zdoc.git('commit', '-m', 'snapshot'); const d = zdoc.git('rev-parse', 'HEAD')
  await put(grouped + 'pages/a/page.yaml', 'invalid uncommitted config')
  let rounds = 0
  const repo = { id: 267273319, full_name: 'milvus-io/milvus-docs' }
  const transport: RemoteTransport = async ({ path, method }) => {
    expect(method).toBe('GET')
    if (path === '/repos/zilliztech/zdoc') rounds++
    const branch = path.split('/heads/')[1]
    const pr = { number: sync ? 3707 : 5, id: 55, state: 'closed', merged_at: '2026-01-01T00:00:00Z', merged: true,
      base: { repo, ref: 'v3.0.x', sha: restore || atLock ? unrelated : syncedBase || old }, head: { repo: null, sha: topic || 'f'.repeat(40) },
      merge_commit_sha: atLock ? mergeCommit : t, commits: restore ? 2 + prCommits.length : split ? 2 : 1, changed_files: scenario === '3707-later-edit' || atLock || split ? 2 : 1 }
    const postMergePr = { number: 6, id: 66, state: 'closed', merged_at: '2026-01-02T00:00:00Z', merged: true,
      base: { repo, ref: 'v3.0.x', sha: mergeCommit || old }, head: { repo: null, sha: t },
      merge_commit_sha: t, commits: 1, changed_files: 1 }
    let data: unknown
    if (branch) data = { ref: 'refs/heads/' + branch, object: { type: 'commit', sha: branch === 'master' ? m : branch === 'dev'
      ? scenario === 'missing-dev' ? 'd'.repeat(40) : d : scenario === 'ref-moved' && rounds > 1 ? unrelated : t } }
    else if (path.includes('/commits/')) {
      if (scenario === 'api-failed' && path.includes(t)) return { status: 500, headers: {}, body: Buffer.from('private-token') }
      if (scenario === 'pr-path-at-lock-post-merge' && path.includes(t)) data = [postMergePr]
      else if (scenario === 'split-missing' && path.includes(firstRestore)) data = []
      else data = prCommits.some(c => path.includes(c)) || split && path.includes(t) || scenario === 'merged' && path.includes(t) || lockSideCopy && (path.includes(t) || path.includes(topic)) ||
        atLock && (path.includes(mergeCommit) || path.includes(topic) || path.includes(postLock)) || sync && (path.includes(syncCommit) || path.includes(topic) || path.includes(t)) ||
        restore && (path.includes(firstRestore) || path.includes(topic) || path.includes(t)) ? [pr] : []
    } else if (path.endsWith('/pulls/' + postMergePr.number)) data = postMergePr
    else if (path.endsWith('/pulls/' + pr.number)) data = pr
    else if (path.includes('/files?')) {
      if (path.includes('/pulls/' + postMergePr.number + '/files?')) {
        data = [{ filename: sourcePath, sha: source.git('rev-parse', t + ':' + sourcePath), status: 'modified' }]
      } else {
        const refCommit = split ? topic : atLock ? mergeCommit : t
        const filenames = split ? [sourcePath, 'site/en/b.md'] : atLock ? [sourcePath, 'site/en/owned.md'] : scenario === '3707-later-edit' ? [prPath, sourcePath] : [prPath]
        data = filenames.map(filename => ({ filename, sha: source.git('rev-parse', refCommit + ':' + filename), status: atLock && filename !== sourcePath ? 'added' : 'modified' }))
      }
    }
    else data = path.endsWith('zdoc') ? { id: 660446555, full_name: 'zilliztech/zdoc' } : repo
    return { status: 200, body: Buffer.from(JSON.stringify(data)), headers: {} }
  }
  const run = () => collectBatchDiscovery({ zdocRepository: zdoc.root, sourceRepository: scenario === 'missing-source' ? join(source.root, 'absent') : source.root,
    tools: old }, { transport })
  return { run, t, old, m, d, unrelated, records, source, zdoc, transport, sourcePath, syncCommit, firstRestore, topic, syncedBase, mergeCommit, rounds: () => rounds }
}

it('stops observed discovery on master drift before opening the registry', async () => {
  const f = await inventoryFixture('direct')
  const create = batchGitHub.createBatchGitHub
  const isolated = vi.spyOn(batchGitHub, 'createBatchGitHub').mockImplementation((budget, _seam, mode) =>
    create(budget, {transport: f.transport}, mode))
  try {
    await expect(observeBatchDiscovery({zdocRepository: join(f.zdoc.root, 'missing'), sourceRepository: f.source.root, tools: f.d}))
      .rejects.toThrow('OBSERVED_REF_MOVED')
    expect(f.rounds()).toBe(1)
  } finally {isolated.mockRestore()}
})

it.each(['next-collateral', 'next-required-fragment', 'channel-mismatch', 'next-record-mismatch', 'next-current-claim', 'next-ordinary-claim', 'next-missing-output'])(
  'classifies an independently bound NEXT release without making it eligible (%s)', async scenario => {
    const f = await inventoryFixture(scenario), report = await f.run()
    const page = report.pages.find(row => row.pageId === (scenario === 'channel-mismatch' ? 'a' : 'b'))!
    expect(page).toMatchObject({active: true, published: scenario === 'next-missing-output' ? null : false})
    if (scenario === 'next-collateral') {
      expect(page.reasons).toEqual(['NO_DIRECT_SOURCE_CHANGE'])
      expect(report.reasons).not.toContain('PUBLISHED_RECORD_MISMATCH')
      expect(report.groups.map(group => group.pageIds)).toEqual([['a']])
    } else if (scenario === 'channel-mismatch' || scenario === 'next-required-fragment') {
      expect(page.reasons).toContain('UNPUBLISHED_NECESSARY_PAGE')
      expect(report.reasons).not.toContain('PUBLISHED_RECORD_MISMATCH')
      if (scenario === 'next-required-fragment') expect(report.groups.map(group => group.pageIds)).toEqual([['a', 'b']])
    } else if (scenario === 'next-missing-output') expect(report.reasons).toContain('PUBLISHED_OUTPUT_UNAVAILABLE')
    else expect(report.reasons).toContain('PUBLISHED_RECORD_MISMATCH')
  })

it('retains both edges of a verified merged-branch edit and revert and rejects edited retained proofs', async () => {
  const f = await inventoryFixture('merged-restoration')
  const captured = await replayBatchDiscovery({zdocRepository: f.zdoc.root, sourceRepository: f.source.root, tools: f.old},
    {fixtureBytes: Buffer.from('merged-restoration'), replayClockMs: 0}, {transport: f.transport})
  const view = readBatchDiscoveryCapture(captured)
  const restored = view.ledger.filter(edge => edge.associationResult === 'restored')
  expect(restored.map(e => e.commit).sort()).toEqual([f.firstRestore, f.topic].sort())
  expect(restored.every(e => e.restorationRef && e.seedKey === 'pr:5' && e.rangeIds.join(',') === 'a')).toBe(true)
  expect(view.ledger.find(e => e.newPath === 'site/en/owned.md' && e.commit === f.t)?.associationResult).toBe('complete')
  expect(view.report.pages.find(p => p.pageId === 'a')?.intervals[0].association).toBe('complete')
  await verifyRetainedCertificates(view, 'restored')
}, 30_000)


it.each(['early', 'multiple', 'inside', 'mode', 'rename'])('replays a linear restoration with %s history', async variant => {
  const f = await inventoryFixture('merged-restoration-' + variant)
  const view = readBatchDiscoveryCapture(await replayBatchDiscovery(
    {zdocRepository: f.zdoc.root, sourceRepository: f.source.root, tools: f.old},
    {fixtureBytes: Buffer.from(variant), replayClockMs: 0}, {transport: f.transport}))
  const rows = view.ledger.filter(e => e.associationResult === 'restored')
  if (variant === 'mode' || variant === 'rename') {
    expect(rows).toHaveLength(0)
    expect(view.report.reasons).toContain('PR_CHANGED_PATH_UNVERIFIED')
    return
  }
  expect(rows).toHaveLength(variant === 'multiple' ? 3 : 2)
  if (variant === 'inside') {
    expect(rows.find(e => e.commit === f.firstRestore)?.rangeIds).toEqual(['a'])
    expect(rows.find(e => e.commit === f.topic)?.rangeIds).toEqual(['a', 'b'])
  } else expect(rows.every(e => e.commit !== f.topic)).toBe(true)
  await verifyRetainedCertificates(view, 'restored', variant === 'inside' ? 3 : rows.length)
}, 30_000)

it.each(['split-clean', 'split-resolution', 'split-missing'])('checks each file of a split PR against the real merge (%s)', async scenario => {
  const f = await inventoryFixture(scenario)
  const view = readBatchDiscoveryCapture(await replayBatchDiscovery(
    {zdocRepository: f.zdoc.root, sourceRepository: f.source.root, tools: f.old},
    {fixtureBytes: Buffer.from(scenario), replayClockMs: 0}, {transport: f.transport}))
  const merge = view.ledger.filter(e => e.commit === f.t && e.atLockRef)
  const {BatchAtLockProofSchema, parseBatchCanonical} = await import('../../adapters/updates/batch-collection-contract')
  const {analyzeBatchClosure} = await import('../../adapters/updates/batch-collection')
  const atLocks = new Map(merge.map(e => [e.atLockRef!.sha256,
    parseBatchCanonical(view.evidence.find(v => v.ref.sha256 === e.atLockRef!.sha256)!.bytes, BatchAtLockProofSchema)]))
  const facts = {report: view.report, ledger: view.ledger, history: view.introductionOrder, pages: [], atLocks}
  const reason = 'PR_PATH_REQUIRES_COLLECTOR'
  if (scenario !== 'split-clean') {
    expect(merge.some(e => e.newPath === f.sourcePath)).toBe(false)
    expect(analyzeBatchClosure(facts).reasons).toContain(reason)
    if (scenario === 'split-resolution') {
      await verifyRetainedCertificates(view, 'rewrite', 2)
      const clue = view.report.dependencies.find(c => c.paths.includes(f.sourcePath) && c.reasons.includes(reason))!
      const sourceSnapshots = [f.old, f.firstRestore, f.topic, f.t, ...view.introductionOrder.find(c => c.oid === f.t)!.parents]
        .map(commit => ({commit, consumed: [{path: f.sourcePath, oid: f.source.git('rev-parse', commit + ':' + f.sourcePath)}]}))
      const {localMergeRewrite} = await import('../../adapters/updates/batch-scope')
      const page = {sourceFile: f.sourcePath, sourceSnapshots} as unknown as import('../../adapters/updates/batch-collection').BatchCompactPage
      const verify = (keys: string[]) => localMergeRewrite(clue, view.report, new Map([[clue.pageIds[0], page]]),
        view.ledger, new Set(keys), new Map(view.introductionOrder.map(c => [c.oid, c.parents])))
      expect(verify(clue.seedKeys)).toBe(true)
      expect(verify([])).toBe(false)
      sourceSnapshots.find(s => s.commit === f.topic)!.consumed[0].oid = '0'.repeat(40)
      expect(verify(clue.seedKeys)).toBe(false)
    }
    return
  }
  expect(merge).toHaveLength(2)
  expect(analyzeBatchClosure(facts).reasons).not.toContain(reason)
  expect(analyzeBatchClosure({...facts, ledger: view.ledger.filter(e => e.commit !== f.firstRestore)}).reasons).toContain(reason)
  await verifyRetainedCertificates(view, 'at-lock', 4)
}, 30_000)

it.each(['pr-path-at-lock', 'pr-path-at-lock-post-merge', 'pr-path-at-lock-restore', 'pr-path-at-lock-root'])('checks the full locked path interval (%s)', async scenario => {
  const f = await inventoryFixture(scenario)
  const view = readBatchDiscoveryCapture(await replayBatchDiscovery(
    {zdocRepository: f.zdoc.root, sourceRepository: f.source.root, tools: f.m},
    {fixtureBytes: Buffer.from(scenario), replayClockMs: 0}, {transport: f.transport}))
  const joinEdge = view.ledger.find(edge => edge.commit === f.mergeCommit && edge.newPath === f.sourcePath)!
  expect(joinEdge).toMatchObject({associationResult: 'complete', seedKey: 'pr:5', parent: f.unrelated, rangeIds: ['a', 'b']})
  const hint = view.report.dependencies.find(dep => dep.pageIds.includes('a') && dep.paths.includes(f.sourcePath)
    && dep.reasons.includes('PR_PATH_REQUIRES_COLLECTOR'))!
  expect(hint.reasons).toEqual(['PR_PATH_REQUIRES_COLLECTOR'])
  expect(view.report.reasons).toContain('PR_PATH_REQUIRES_COLLECTOR')
  if (scenario !== 'pr-path-at-lock' && scenario !== 'pr-path-at-lock-post-merge') {
    expect(joinEdge.atLockRef).toBeUndefined()
    expect(hint.evidence.some(e => e.startsWith('at-lock:'))).toBe(false)
    if (scenario.endsWith('restore')) expect(view.ledger.filter(e => e.newPath === f.sourcePath)).toHaveLength(3)
    return
  }
  expect(hint.evidence).toContain('at-lock:' + joinEdge.atLockRef?.sha256)
  expect(view.report.pages.find(p => p.pageId === 'a')?.seedKeys).toContain('pr:5')
  if (scenario === 'pr-path-at-lock-post-merge') {
    expect(view.report.pages.find(p => p.pageId === 'a')?.seedKeys).toContain('pr:6')
    expect(view.ledger.find(edge => edge.commit === f.t && edge.newPath === f.sourcePath)).toMatchObject({
      associationResult: 'complete', seedKey: 'pr:6', parent: f.mergeCommit, rangeIds: ['a', 'b'],
    })
  }
  await verifyRetainedCertificates(view, 'at-lock', 2)
  const {analyzeBatchClosure} = await import('../../adapters/updates/batch-collection')
  const {BatchAtLockProofSchema, parseBatchCanonical} = await import('../../adapters/updates/batch-collection-contract')
  const proofRef = joinEdge.atLockRef!
  const proofBytes = view.evidence.find(e => e.ref.sha256 === proofRef.sha256)!.bytes
  const verified = parseBatchCanonical(proofBytes, BatchAtLockProofSchema)
  const facts = {report: view.report, ledger: view.ledger, history: view.introductionOrder, pages: []}
  const reason = 'PR_PATH_REQUIRES_COLLECTOR'
  expect(analyzeBatchClosure(facts).reasons).toContain(reason)
  expect(analyzeBatchClosure({...facts, atLocks: new Map([[proofRef.sha256, {...verified, pageId: 'b'}]])}).reasons).toContain(reason)
  expect(analyzeBatchClosure({...facts, atLocks: new Map([[proofRef.sha256, {...verified, detailRef: verified.filesRef}]])}).reasons).toContain(reason)
  const atLocks = new Map([[proofRef.sha256, verified]])
  const covered = analyzeBatchClosure({...facts, atLocks})
  expect(covered.reasons).not.toContain(reason)
  expect(covered.reasons).toContain('COLLATERAL_OBSERVATION_UNAVAILABLE')
  expect(covered.obligations.some(o => o.seedKey === 'pr:5' && o.supportRefs.some(r => r.sha256 === proofRef.sha256))).toBe(true)
  const report = {...view.report, dependencies: [...view.report.dependencies,
    {...hint, evidence: hint.evidence.filter(e => !e.startsWith('at-lock:'))}]}
  expect(analyzeBatchClosure({...facts, report, atLocks}).reasons).toContain(reason)

}, 20_000)

async function verifyRetainedCertificates(view: ReturnType<typeof readBatchDiscoveryCapture>, kind: 'copied' | 'restored' | 'at-lock' | 'rewrite', obligations = 2) {
  const dir = await mkdtemp(join(tmpdir(), 'batch-retained-restore-'))
  roots.push(dir)
  await mkdir(join(dir, 'blobs'))
  for (const {ref, bytes} of view.evidence) await writeFile(join(dir, ref.path), bytes)
  const spec = join(dir, 'captured.json')
  await writeFile(spec, JSON.stringify({report: view.report, ledger: view.ledger, history: view.introductionOrder}))
  const python = `
import copy, json, os, sys
import prepare as p
root = sys.argv[1]
data = json.load(open(sys.argv[2]))
kind = sys.argv[3]
fd, blobs = (os.open(path, os.O_RDONLY) for path in (root, os.path.join(root,'blobs')))
def verify(ledger, report=data['report'], rewrites=None):
    reader = p._BatchReader(fd, blobs, {'rootIdentity': p._BatchReader.identity(fd), 'blobsIdentity': p._BatchReader.identity(blobs)})
    return p._batch_verify_source_edge_proofs(reader, report, ledger, data['history'], rewrites=rewrites)
assert len(verify(data['ledger'])) == int(sys.argv[4])
if kind == 'rewrite':
    rewrites = set()
    proved = verify(data['ledger'], rewrites=rewrites)
    (page, seed, path, head), = rewrites
    def check(members, seeds):
        p._batch_require_pr_path_proofs(data['report'], proved, rewrites=rewrites, members=members, selected_seeds=seeds)
    check(['outside'], ['other'])
    for members, seeds in (([page], ['other']), (['outside'], [seed])):
        try: check(members, seeds)
        except p.Hold as e: assert str(e) == 'BATCH_SOURCE_EDGE_PROOF_INVALID'
        else: raise AssertionError('selected a merge rewrite or its sibling')
    sys.exit(0)
if kind == 'at-lock': p._batch_require_pr_path_proofs(data['report'], verify(data['ledger']))
for mutation in ('drop-peer', 'wrong-mode', 'rename', 'wrong-range', 'wrong-parent'):
    ledger = copy.deepcopy(data['ledger'])
    indexes = [i for i,e in enumerate(ledger) if ('atLockRef' in e if kind == 'at-lock' else e['associationResult'] == kind)]
    row = ledger[indexes[0]]
    if mutation == 'drop-peer':
        if kind in ('restored', 'at-lock'): ledger.pop(indexes[-1])
        else:
            origin = next(edge for edge in ledger if edge['newPath'] == row['newPath'] and edge['associationResult'] == 'complete')
            ledger.remove(origin)
    if mutation == 'wrong-mode': row['newMode'] = '100755'
    if mutation == 'rename': row['oldPath'] = 'site/en/old-a.md'
    if mutation == 'wrong-range': row['rangeIds'] = []
    if mutation == 'wrong-parent': row['parent'] = row['commit']
    try: verify(ledger)
    except p.Hold as e: assert str(e) == 'BATCH_SOURCE_EDGE_PROOF_INVALID'
    else: raise AssertionError(mutation)
if kind == 'at-lock':
    marker = 'pr-path:' if any(e.startswith('pr-path:') for c in data['report']['dependencies'] for e in c['evidence']) else 'at-lock:'
    for mutation in ('missing-certificate', 'missing-clue', 'remove-marker-and-certificate', 'remove-clue-and-certificate',
                     'corrupt-certificate', 'drop-registry-page', 'drop-collateral-range',
                     'wrong-page', 'rehashed-wrong-page-and-source', 'wrong-lock', 'shortened-history'):
        ledger = copy.deepcopy(data['ledger'])
        report = copy.deepcopy(data['report'])
        row = next(e for e in ledger if 'atLockRef' in e)
        clue = next(c for c in report['dependencies'] if marker + row['atLockRef']['sha256'] in c['evidence'])
        if mutation == 'missing-certificate': del row['atLockRef']
        if mutation == 'missing-clue': report['dependencies'].remove(clue)
        if mutation in ('remove-marker-and-certificate', 'remove-clue-and-certificate'):
            del row['atLockRef']
            clue['evidence'] = [e for e in clue['evidence'] if not e.startswith(marker)]
            if mutation == 'remove-clue-and-certificate': report['dependencies'].remove(clue)
        if mutation == 'corrupt-certificate':
            cert_path = os.path.join(root, row['atLockRef']['path'])
            with open(cert_path, 'rb') as fixture: original = fixture.read()
            with open(cert_path, 'wb') as fixture: fixture.write(b'!' + original[1:])
        if mutation == 'drop-registry-page':
            row['rangeIds'].remove('b')
            report['pages'] = [page for page in report['pages'] if page['pageId'] != 'b']
        if mutation == 'drop-collateral-range': row['rangeIds'].remove('b')
        if mutation == 'wrong-page': clue['pageIds'] = ['b']
        if mutation == 'rehashed-wrong-page-and-source':
            # Update the commitment digest and both refs to authenticate different bytes.
            original = row['atLockRef']
            body = json.load(open(os.path.join(root, original['path'])))
            body['pageId'] = 'b'
            clue['pageIds'] = ['b']
            next(page for page in report['pages'] if page['pageId'] == 'b')['sourceFile'] = row['newPath']
            forged = p.batch_canonical(body)
            digest = p.sha256(forged)
            path = f'blobs/{digest}'
            with open(os.path.join(root, path), 'wb') as out: out.write(forged)
            row['atLockRef'] = {'path': path, 'sha256': digest, 'bytes': len(forged)}
            clue['evidence'] = sorted(e if not e.startswith(marker) else marker + digest for e in clue['evidence'])
        if mutation == 'wrong-lock':
            next(page for page in report['pages'] if page['pageId'] == 'a')['oldNext'] = report['pins']['source']
        if mutation == 'shortened-history':
            next(c for c in data['history'] if c['oid'] == row['commit'])['parents'].pop()
        try: p._batch_require_pr_path_proofs(report, verify(ledger, report))
        except p.Hold as e:
            assert str(e) == ('BATCH_BLOB_BINDING_INVALID' if mutation == 'corrupt-certificate' else 'BATCH_SOURCE_EDGE_PROOF_INVALID')
        else: raise AssertionError(mutation)
        finally:
            if mutation == 'corrupt-certificate':
                with open(cert_path, 'wb') as fixture: fixture.write(original)
`
  expect(() => execFileSync('python3', ['-B', '-c', python, dir, spec, kind, String(obligations)], {
    cwd: join(process.cwd(), 'scripts/docs-workflow/shared-guides-update'), timeout: 15_000,
  })).not.toThrow()
}

it('keeps an imported physical edge but assigns only its proven earlier origin to the affected interval', async () => {
  const f = await inventoryFixture('3707-copy-origin'), options = {zdocRepository: f.zdoc.root, sourceRepository: f.source.root, tools: f.old}
  const replay = {fixtureBytes: Buffer.from('authored-origin'), replayClockMs: 0}
  const view = readBatchDiscoveryCapture(await replayBatchDiscovery(options, replay, {transport: f.transport}))
  const copy = view.ledger.find(row => row.commit === f.syncCommit && row.newPath === f.sourcePath)!
  expect(copy).toMatchObject({associationResult: 'copied', seedKey: null, introductionOid: null, rangeIds: ['a', 'b']})
  expect(copy.copyRef).toBeDefined()
  const a = view.report.pages.find(p => p.pageId === 'a')!, b = view.report.pages.find(p => p.pageId === 'b')!
  expect(a.seedKeys).toEqual(['commit:' + f.syncedBase])
  expect(a.intervals[0]).toMatchObject({association: 'complete', commits: [f.syncedBase]})
  expect(b.seedKeys).toEqual([])
  expect(b.intervals[0]).toMatchObject({association: 'complete', commits: []})
  await verifyRetainedCertificates(view, 'copied')

  const missingOrigin: RemoteTransport = async request => request.path.includes('/commits/' + f.syncedBase)
    ? {status: 503, headers: {}, body: Buffer.from('missing-origin')} : f.transport(request)
  const blocked = readBatchDiscoveryCapture(await replayBatchDiscovery(options, replay, {transport: missingOrigin}))
  expect(blocked.ledger.find(row => row.commit === f.syncCommit && row.newPath === f.sourcePath))
    .toMatchObject({associationResult: 'unknown', seedKey: 'pr:3707'})
}, 30_000)

it('retains the raw lock-side edge of an ours merge even when its first parent has the target bytes', async () => {
  const f = await inventoryFixture('second-parent-lock'), report = await f.run()
  const before = f.source.git('rev-parse', f.old + ':' + f.sourcePath), after = f.source.git('rev-parse', f.t + ':' + f.sourcePath)
  expect(before).not.toBe(after)
  expect(report.changes.find(c => c.path === f.sourcePath)?.evidence).toContain(`edge:${f.old}:${f.t}:100644:${before}:100644:${after}`)
  expect(report.pages[0].intervals[0]).toMatchObject({ commits: [f.t], changePaths: [f.sourcePath], association: 'unknown' })
  expect(report.pages[0].reasons).not.toContain('NO_DIRECT_SOURCE_CHANGE')
  expect(report.groups.map(g => g.pageIds)).toEqual([['a']])
  expect(report.status).toBe('held')
})

it('retains a proven lock-side copy only for locks that select that edge and keeps the merge’s own change', async () => {
  const f = await inventoryFixture('bound-lock-side-copy')
  const run = async (transport = f.transport) => readBatchDiscoveryCapture(await replayBatchDiscovery(
    {zdocRepository: f.zdoc.root, sourceRepository: f.source.root, tools: f.old},
    {fixtureBytes: Buffer.from('lock-side-copy'), replayClockMs: 0}, {transport}))
  const view = await run()
  const sideCopy = view.ledger.find(row => row.commit === f.t && row.parent === f.old && row.newPath === f.sourcePath)
  expect(sideCopy).toMatchObject({associationResult: 'copied', seedKey: null, introductionOid: null, rangeIds: ['a']})
  expect(sideCopy?.copyRef).toBeDefined()
  expect(view.ledger.find(row => row.commit === f.t && row.parent === f.syncedBase && row.newPath === 'site/en/b.md'))
    .toMatchObject({associationResult: 'complete', seedKey: 'pr:5', rangeIds: ['a', 'b']})
  expect(view.report.pages.find(page => page.pageId === 'a')).toMatchObject({seedKeys: ['commit:' + f.syncedBase],
    intervals: [{association: 'complete', commits: [f.syncedBase]}]})
  expect(view.report.pages.find(page => page.pageId === 'b')).toMatchObject({seedKeys: ['pr:5']})
  await verifyRetainedCertificates(view, 'copied', 1)

  const missingOrigin: RemoteTransport = async request => request.path.includes('/commits/' + f.syncedBase)
    ? {status: 503, headers: {}, body: Buffer.from('missing-origin')} : f.transport(request)
  const blocked = await run(missingOrigin)
  expect(blocked.ledger.find(row => row.commit === f.t && row.parent === f.old && row.newPath === f.sourcePath))
    .toMatchObject({associationResult: 'unknown', reasons: ['LOCK_SIDE_MERGE_REQUIRES_COLLECTOR']})
  expect(blocked.report.pages.find(page => page.pageId === 'a')?.reasons).toContain('LOCK_SIDE_MERGE_REQUIRES_COLLECTOR')
}, 30_000)

it('prefetches only authenticated relevant commits and keeps the report and ledger bytes in edge order', async () => {
  const f = await inventoryFixture('direct')
  const second = await f.source.change(f.sourcePath, 'another edit')
  for (let i = 0; i < 5; i++) await f.source.change('site/en/unrelated.json', String(i))
  const newest = await f.source.change(f.sourcePath, 'last edit')
  const captures = (transport: RemoteTransport) => replayBatchDiscovery(
    {zdocRepository: f.zdoc.root, sourceRepository: f.source.root, tools: f.old},
    {fixtureBytes: Buffer.from('ordered-discovery'), replayClockMs: 0}, {transport}).then(readBatchDiscoveryCapture)
  const completed: string[] = [], started: string[] = []
  let release!: () => void
  const wait = new Promise<void>(resolve => { release = resolve })
  const transport = (reorder: boolean): RemoteTransport => async request => {
    if (request.path.endsWith('/heads/v3.0.x')) return {status: 200, headers: {}, body: Buffer.from(JSON.stringify({
      ref: 'refs/heads/v3.0.x', object: {type: 'commit', sha: newest},
    }))}
    const commit = /\/commits\/([a-f0-9]{40})\/pulls/.exec(request.path)?.[1]
    if (!reorder || !commit) return f.transport(request)
    started.push(commit)
    if (commit === newest) await wait
    const result = await f.transport(request)
    completed.push(commit)
    return result
  }
  const baseline = await captures(transport(false))
  const pending = captures(transport(true))
  try { await vi.waitFor(() => expect(completed).toContain(second), {timeout: 5_000}) } finally { release() }
  const delayed = await pending
  expect(started).toEqual([newest, second, f.t])
  expect(completed[0]).toBe(second)
  expect(delayed.ledger.filter(row => row.newPath === f.sourcePath).map(row => row.commit)).toEqual([newest, second, f.t])
  for (const field of ['report', 'ledger', 'introductionOrder'] as const) {
    expect(canonicalBytes(delayed[field])).toEqual(canonicalBytes(baseline[field]))
  }
}, 20_000)

it('keeps a #3707-style imported base path as a held clue without assigning the PR as a page seed', async () => {
  const f = await inventoryFixture('3707-base-import'), report = await f.run()
  const blob = (rev: string) => f.source.git('rev-parse', rev + ':' + f.sourcePath)
  expect(blob(f.syncCommit)).toBe(blob(f.syncCommit + '^2')); expect(blob(f.old)).toBe(blob(f.t))
  expect(blob(f.syncCommit)).not.toBe(blob(f.syncCommit + '^1'))
  expect(report.seeds.map(s => s.key)).toContain('pr:3707')
  for (const page of report.pages) {
    expect(page.seedKeys).toEqual([])
    expect(page.intervals[0]).toMatchObject({ commits: [f.syncCommit], changePaths: [f.sourcePath], association: 'unknown' })
    expect(report.dependencies).toContainEqual({ pageIds: [page.pageId], seedKeys: ['pr:3707'], paths: [f.sourcePath],
      evidence: ['git:' + f.syncCommit], reasons: ['PR_CHANGED_PATH_UNVERIFIED'] })
  }
  expect(report.groups.map(g => g.pageIds)).toEqual([['a', 'b']])
  expect(report.status).toBe('held')
})

it('keeps the imported transition uncertain when a later real PR edit also touches the same path', async () => {
  const f = await inventoryFixture('3707-later-edit'), report = await f.run()
  expect(report.pages[0].seedKeys).toEqual(['pr:3707'])
  expect(report.dependencies).toContainEqual({ pageIds: ['a'], seedKeys: ['pr:3707'], paths: [f.sourcePath],
    evidence: ['git:' + f.syncCommit], reasons: ['PR_CHANGED_PATH_UNVERIFIED'] })
  expect(report.pages[0].intervals[0].association).toBe('unknown')
})

it.each(['ordinary-current-claim', 'ordinary-next-claim'])('checks current shared output ownership across record types: %s', async scenario => {
  const f = await inventoryFixture(scenario), report = await f.run()
  expect(report.pages[1].published).toBe(true)
  if (scenario === 'ordinary-current-claim') {
    expect(report.pages[0].published).toBeNull()
    expect(report.reasons).toContain('PUBLISHED_OUTPUT_OWNERSHIP_AMBIGUOUS')
  } else expect(report.pages[0].published).toBe(true)
})

it('accepts valid cloud-page records, enforces output-path collision checks, and fails closed on invalid cloud-page identity', async () => {
  const valid = await (await inventoryFixture('cloud-page')).run()
  expect(valid.inventory).toMatchObject({ configured: 2, published: 2, publishedUnknown: 0 })
  expect(valid.reasons).not.toContain('PUBLISHED_INVENTORY_UNAVAILABLE')

  const collision = await (await inventoryFixture('cloud-page-current-claim')).run()
  expect(collision.pages[0].published).toBeNull()
  expect(collision.pages[1].published).toBe(true)
  expect(collision.reasons).toContain('PUBLISHED_OUTPUT_OWNERSHIP_AMBIGUOUS')

  const invalid = await (await inventoryFixture('cloud-page-invalid')).run()
  expect(invalid.inventory.publishedUnknown).toBe(2)
  expect(invalid.reasons).toContain('PUBLISHED_INVENTORY_UNAVAILABLE')
})

it('holds Guides publication inventory when a valid node record shares the Guides page and targets', async () => {
  const fixture = await inventoryFixture('node-record')
  const nodeRecord = fixture.records[0]
  expect(validateSharedSnapshotRecord(nodeRecord)).toBe(nodeRecord)
  const report = await fixture.run()
  expect(report.pages.find(page => page.pageId === 'a')).toMatchObject({ active: true, published: null })
  expect(report.reasons).toContain('PUBLISHED_INVENTORY_UNAVAILABLE')
  expect(report.status).toBe('held')
})

it.each(['direct', 'merged', 'ref-moved', 'api-failed', 'missing-source', 'missing-dev', 'bad-registry', 'record-mismatch',
  'output-mismatch', 'channel-mismatch', 'invalid-snapshot', 'missing-output', 'clean', 'fragment', 'inactive-member', 'variant-current.md', 'variant-next.provenance.json'])('assembles committed independent M/D/T inventory in the %s case', async scenario => {
  const f = await inventoryFixture(scenario)
  if (scenario === 'bad-registry') { await expect(f.run()).rejects.toThrow(/^[A-Z_]+$/); return }
  const report = await f.run(), [a, b] = report.pages
  expect(f.rounds()).toBe(2); expect(report.writeEligible).toBe(false)
  expect(report.inventory.configured).toBe(2); expect(report.pins.master).toBe(f.m); expect(report.tools).toBe(f.old)
  if (scenario === 'invalid-snapshot' || scenario === 'missing-dev') expect(report.inventory.publishedUnknown).toBe(2)
  else if (scenario === 'missing-output') expect(a.published).toBeNull()
  else if (scenario.endsWith('mismatch')) expect(a.published).toBe(false)
  else if (scenario === 'inactive-member') expect(report.inventory.published).toBe(1)
  else expect(report.inventory.published).toBe(2)
  if (scenario === 'ref-moved') expect(report.reasons).toContain('OBSERVED_REF_MOVED')
  if (scenario === 'api-failed') {
    expect(a.seedKeys).toEqual([]); expect(a.intervals[0].association).toBe('unknown')
    expect(b.intervals[0].commits).toContain(f.t); expect(b.seedKeys).toEqual([])
    expect(report.seeds).toEqual([])
    expect(report.groups.map(g => [g.pageIds, g.seedKeys])).toEqual([[['a', 'b'], []]])
    expect(report.dependencies).toContainEqual({ pageIds: ['a', 'b'], seedKeys: [], paths: [f.sourcePath, 'site/en/b.md'],
      evidence: ['git:' + f.t], reasons: ['METADATA_READ_FAILED'] })
    expect(report.reasons).toContain('METADATA_READ_FAILED'); expect(JSON.stringify(report)).not.toContain('private-token')
  }
  if (scenario === 'missing-source') { expect(a.intervals).toEqual([]); expect(a.reasons).not.toContain('NO_DIRECT_SOURCE_CHANGE'); return }
  if (scenario === 'merged' || scenario === 'direct') {
    expect(a.seedKeys).toEqual([scenario === 'merged' ? 'pr:5' : 'commit:' + f.t]); expect(a.intervals[0].commits).toEqual([f.t])
    expect(b.seedKeys).toEqual([]); expect(b.reasons).toContain('NO_DIRECT_SOURCE_CHANGE'); expect(report.groups[0].pageIds).toEqual(['a'])
    expect(report.reasons).toContain('UNMAPPED_SOURCE_CHANGE')
  }
  if (scenario === 'fragment') {
    expect(a.intervals[0].changePaths).toEqual(['site/en/fragments/shared.md'])
    expect(report.dependencies.some(clue => clue.pageIds.includes('a') && clue.reasons.includes('FRAGMENT_REQUIRES_COLLECTOR'))).toBe(true)
  }
  if (scenario.startsWith('variant-')) {
    expect(a.reasons).toContain('ADOPTED_VARIANT_UNSUPPORTED')
    expect(a.evidence.some(ref => ref.startsWith('variant:' + scenario + ':'))).toBe(true)
  }
  if (scenario === 'inactive-member') {
    expect(report.groups[0].pageIds).toEqual(['a', 'b'])
    expect(b.reasons).toContain('INACTIVE_NECESSARY_PAGE')
  }
  expect(report.status).toBe(scenario === 'clean' ? 'provisional' : 'held')
})

it('rejects a history exceeding the 50,000-commit traversal limit before consuming its bodies', { timeout: 30_000 }, async () => {
  const r = await repository()
  const commits = Array.from({ length: 50_001 }, (_, i) => 'commit refs/heads/long\ncommitter Test <test@example.com> ' + (1000 + i) + ' +0000\ndata 1\nx\n\n')
  execFileSync('git', ['-C', r.root, 'fast-import', '--quiet'], { input: commits.join(''), stdio: ['pipe', 'ignore', 'pipe'] })
  const store = await BatchGitStore.open(r.root, batchBudget())
  await expect(store.history(r.git('rev-parse', 'long'))).rejects.toThrow('SOURCE_HISTORY_LIMIT')
})

it('does not accept a regular tree entry with an unavailable object as a published output or source blob', async () => {
  const r = await repository(), tip = await r.change('page.md', 'doc'), oid = r.git('rev-parse', tip + ':page.md')
  await rm(join(r.root, '.git/objects', oid.slice(0, 2), oid.slice(2)))
  const store = await BatchGitStore.open(r.root, batchBudget())
  await expect(store.regularOid(tip, 'page.md')).rejects.toThrow('GIT_OBJECT_UNAVAILABLE')
  await expect(store.file(tip, 'page.md')).rejects.toThrow('GIT_OBJECT_UNAVAILABLE')
})

it('authenticates a private fragment ledger before any public group exists', async () => {
  const f = await inventoryFixture('orphan-fragment')
  const discovery = await import('../../adapters/updates/batch-discovery')
  expect(discovery.replayBatchDiscovery).toBeTypeOf('function')
  // The public report is intentionally insufficient to manufacture this operation ledger.
  expect(() => discovery.readBatchDiscoveryCapture(awaitablePlain())).toThrow()
  function awaitablePlain() {return {} as never}
  const captured = await discovery.replayBatchDiscovery({zdocRepository: f.zdoc.root, sourceRepository: f.source.root, tools: f.old},
    {fixtureBytes: Buffer.from('private-ledger'), replayClockMs: 0}, {transport: f.transport})
  const view = discovery.readBatchDiscoveryCapture(captured)
  expect(view.report.groups).toEqual([])
  const edge = view.ledger.find(e => e.newPath === 'site/en/fragments/shared.md')!
  expect(edge).toMatchObject({commit: f.t, associationResult: 'complete', seedKey: `commit:${f.t}`, introductionOid: f.t})
  expect(edge.rangeIds).toEqual(['a'])
  expect(edge.evidenceRefs.length).toBeGreaterThan(0)
  expect(view.origin.kind).toBe('replay')
  expect(() => discovery.readBatchDiscoveryCapture(view.report as never)).toThrow()

})

it('authenticates the complete per-commit source inventory from raw hashed trees', async () => {
  const r = await repository(), tip = await r.change('site/en/fragments/nested/item.md', 'raw fragment')
  const store = await BatchGitStore.open(r.root, batchBudget())
  expect(store.inventory).toBeTypeOf('function')
  const entries = await store.inventory(tip, 'site/en')
  expect(entries).toEqual([{path: 'site/en/fragments/nested/item.md', oid: r.git('rev-parse', tip + ':site/en/fragments/nested/item.md'), mode: '100644'}])
  await expect(store.inventory(tip, 'site/absent')).resolves.toEqual([])
})

it('resolves multi-level inventories via BFS tree prefetch and verifies in-memory ancestry across branches and merges', async () => {
  const r = await repository()
  const base = await r.change('site/en/a/b/c/leaf1.md', 'v1')
  await r.change('site/en/a/d/leaf2.md', 'v2')
  const mainTip = await r.change('site/en/x/y/z/leaf3.md', 'v3')
  r.git('checkout', '-qb', 'side', base)
  const sideTip = await r.change('site/en/side/only.md', 'side')
  r.git('checkout', '-q', 'main')
  r.git('merge', '--no-ff', '-qm', 'merge side', sideTip)
  const merged = r.git('rev-parse', 'HEAD')

  const store = await BatchGitStore.open(r.root, batchBudget())
  const history = await store.history(merged)
  expect(history.has(base)).toBe(true)
  expect(history.has(sideTip)).toBe(true)
  expect(history.has('0'.repeat(40))).toBe(false)
  expect(history.isAncestor(base, base)).toBe(true)
  expect(history.isAncestor(base, merged)).toBe(true)
  expect(history.isAncestor(sideTip, merged)).toBe(true)
  expect(history.isAncestor(sideTip, mainTip)).toBe(false)
  expect(history.isAncestor(mainTip, sideTip)).toBe(false)
  expect(history.isAncestor(merged, base)).toBe(false)
  expect(history.isAncestor('0'.repeat(40), merged)).toBe(false)

  const entries = await store.inventory(merged, 'site/en')
  expect(entries.map(e => e.path)).toEqual([
    'site/en/a/b/c/leaf1.md',
    'site/en/a/d/leaf2.md',
    'site/en/side/only.md',
    'site/en/x/y/z/leaf3.md',
  ])
  for (const entry of entries) {
    expect(entry.oid).toBe(r.git('rev-parse', `${merged}:${entry.path}`))
  }
})
