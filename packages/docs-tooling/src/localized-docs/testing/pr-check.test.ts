// @vitest-environment node
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { describe, expect, it, vi } from 'vitest'

vi.setConfig({ testTimeout: 60_000, hookTimeout: 60_000 })
import { resolveReview } from '../commands/resolve-review.ts'
import { parsePrCheckArgs, runPrCheck } from '../commands/pr-check.ts'
import { REVIEW_TODOS_END_MARKER, REVIEW_TODOS_START_MARKER } from '../core/review-gate.ts'
import { parseStructuredDocument } from '../core/sections.ts'
import { sha256Hex } from '../core/types.ts'
import { VALID_GROUP_VARIABLES_JSON } from './fixtures/en-samples.ts'

const repositoryRoot = path.resolve(import.meta.dirname, '../../../../..')
const cliLauncher = path.join(repositoryRoot, 'scripts/docs-tooling.js')

function tempDir(prefix = 'localized-docs-pr-check-'): string {
  return realpathSync(mkdtempSync(path.join(tmpdir(), prefix)))
}

function initSourceRepo(dir: string) {
  const git = (...args: string[]) => {
    const result = spawnSync('git', ['-C', dir, ...args], { encoding: 'utf8' })
    expect(result.status, result.stderr).toBe(0)
    return result.stdout.trim()
  }
  git('init', '--quiet', '--initial-branch=master')
  git('config', 'user.name', 'Test')
  git('config', 'user.email', 'test@example.com')
  return git
}

function makeBaseline(pageId: string, sourceMd: string) {
  const sourceSha = sha256Hex(sourceMd)
  const sha = 'a'.repeat(64)
  return JSON.stringify(
    {
      schema_version: 1,
      page_id: pageId,
      en_baseline: {
        manual: 'guides',
        shared_page: pageId,
        dev_commit: '1'.repeat(40),
        en_path: `content/en/guides/${pageId}.md`,
        manifest_path: `generated/en/manifests/shared-pages/guides/${pageId}.json`,
        file_sha256: sha,
        channels: {
          current_sha256: sha,
          next_sha256: sha,
        },
      },
      zh_reviewed: {
        source_sha256: sourceSha,
        reviewed_pr: 42,
        updated_at: '2026-11-26T08:00:00Z',
      },
      last_notified_en_sha: null,
      sections: [
        {
          anchor: 'overview',
          en_sha256: sha,
          zh_sha256: sha,
          code_blocks: [],
        },
      ],
    },
    null,
    2,
  )
}

function createSampleGroup(baseDir: string) {
  const root = path.join(baseDir, 'localized-docs/zh-CN/guides')
  mkdirSync(path.join(root, 'fragments'), { recursive: true })
  mkdirSync(path.join(root, 'pages/delete-entities'), { recursive: true })
  mkdirSync(path.join(root, 'pages/new-shared-page'), { recursive: true })
  mkdirSync(path.join(root, 'pages/global-only'), { recursive: true })

  writeFileSync(path.join(root, 'Variables.json'), VALID_GROUP_VARIABLES_JSON)
  writeFileSync(
    path.join(root, 'fragments/warning.md'),
    '<Admonition type="warning" title="注意">\n\n此操作将影响 {{var.connection_target}}。\n\n</Admonition>\n',
  )

  const deleteSource = `# 删除 Entity

您可以在 {{var.product_name}} 中按条件删除 Entity。

{{fragments/warning.md}}

点击 <UI>删除</UI> 完成操作。

<NextChannel action="exclude">

## 当前版本说明

仅当前版本展示此段。

</NextChannel>

<NextChannel action="include">

## 下一版本说明

NEXT_PROSE_SENTINEL: 提交删除请求前，请核对过滤表达式。

</NextChannel>

\`\`\`python
# current-channel-next-line
mode = "current"
# next-channel-next-line
mode = "NEXT_CODE_SENTINEL"
common = True
\`\`\`
`

  writeFileSync(
    path.join(root, 'pages/delete-entities/page.yaml'),
    `schema_version: 1
mode: incremental
en_source:
  manual: guides
  shared_page: delete-entities
sync_policy: independent
`,
  )
  writeFileSync(path.join(root, 'pages/delete-entities/source.md'), deleteSource)
  writeFileSync(
    path.join(root, 'pages/delete-entities/.baseline.json'),
    makeBaseline('delete-entities', deleteSource),
  )

  writeFileSync(
    path.join(root, 'pages/new-shared-page/page.yaml'),
    `schema_version: 1
mode: incremental
en_source:
  manual: guides
  shared_page: new-shared-page
`,
  )

  writeFileSync(
    path.join(root, 'pages/global-only/page.yaml'),
    `schema_version: 1
mode: paused
en_source:
  manual: guides
  shared_page: global-only
pause_reason: "暂未上线"
`,
  )

  return root
}

function runDocsToolingCli(args: string[]) {
  const env = Object.fromEntries(
    Object.entries(process.env).filter(
      ([key]) => !/^(NODE_PATH$|NODE_OPTIONS$|npm_|pnpm_|GIT_|LD_|DYLD_|JITI_)/i.test(key),
    ),
  )
  return spawnSync(process.execPath, [cliLauncher, 'localized-docs', ...args], {
    cwd: repositoryRoot,
    encoding: 'utf8',
    env,
    timeout: 30_000,
  })
}

describe('localized-docs pr-check CLI & command', () => {
  it('records the source pair of a bilingual PR without treating unpublished English as synchronized', async () => {
    const dir = tempDir()
    try {
      const root = createSampleGroup(dir)
      const git = initSourceRepo(dir)
      git('add', '.')
      git('commit', '--quiet', '-m', 'base')
      const base = git('rev-parse', 'HEAD')
      const folder = path.join(root, 'pages/delete-entities')
      const original = readFileSync(path.join(folder, 'source.md'), 'utf8')
      const zh = original.replace('您可以', '您必须')
      writeFileSync(path.join(folder, 'source.md'), zh)
      const baseline = makeBaseline('delete-entities', zh)
      writeFileSync(path.join(folder, '.baseline.json'), baseline)
      const enDir = 'shared-docs/guides/pages/delete-entities'
      mkdirSync(path.join(dir, enDir), { recursive: true })
      writeFileSync(path.join(dir, enDir, 'instructions.md'), 'You must specify the filter.')
      git('add', '.')
      git('commit', '--quiet', '-m', 'paired sources')
      const head = git('rev-parse', 'HEAD')
      const check = async (from: string) => {
        let output = ''
        const code = await runPrCheck({ repositoryRoot: dir, root, base: from, head, json: true },
          s => { output += s }, s => { output += s })
        expect(code, output).toBe(0)
        return JSON.parse(output).pages.find((p: { pageId: string }) => p.pageId === 'delete-entities')
      }
      expect((await check(base)).sourcePair).toEqual({ commit: head, enDirectory: enDir, zhSha256: sha256Hex(zh) })
      expect((await check(head)).sourcePair).toBeUndefined()
      expect(readFileSync(path.join(folder, '.baseline.json'), 'utf8')).toBe(baseline)
      // A local edit after checkout must not be attributed to the reviewed commit.
      writeFileSync(path.join(folder, 'source.md'), original)
      writeFileSync(path.join(folder, '.baseline.json'), makeBaseline('delete-entities', original))
      expect((await check(base)).sourcePair).toBeUndefined()
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('binds confirmations to the reviewed commit, keeps fixes blocking and retires merged confirmations', async () => {
    const dir = tempDir()
    try {
      const root = createSampleGroup(dir)
      const file = path.join(root, 'pages/delete-entities/.baseline.json')
      const original = JSON.parse(readFileSync(file, 'utf8'))
      const git = initSourceRepo(dir)
      const commit = (label: string) => {
        git('add', '.')
        git('commit', '--quiet', '-m', label)
        return git('rev-parse', 'HEAD')
      }
      const base = commit('base')
      const item = {
        id: '123456789abc', section: '__h1__', reason: '原文有两段，需确认。', verdict: 'uncertain',
        observed_en: { commit: '1'.repeat(40), sha256: 'a'.repeat(64) }, zh_section_sha256: null,
        origin: 'rule', check: { rule: 'prose-loss', scope: 'changed' }, confirm_via: 'github-review',
      }
      const save = (items: unknown[]) => writeFileSync(file, JSON.stringify({ ...original, review_state: {
        last_synced_en: { commit: '2'.repeat(40), sha256: 'b'.repeat(64) }, items,
      } }))
      save([item])
      const head = commit('draft')
      const check = async (from: string, review?: object) => {
        let text = ''
        const options = { root, repositoryRoot: dir, base: from, head: git('rev-parse', 'HEAD'), json: true }
        const exit = await runPrCheck({ ...options, translationReview: review && JSON.stringify(review) },
          s => { text += s }, s => { text += s })
        if (exit && text.startsWith('PR check failed:')) throw new Error(text)
        return JSON.parse(text)
      }
      const preview = { head, pr: 17, state: 'preview' }
      const approval = { ...preview, state: 'approved', reviewerId: 12, reviewId: 42 }
      expect((await check(base)).errors[0].code).toBe('REVIEW_CONFIRMATION_REQUIRED')
      const preflight = await check(base, preview)
      expect(preflight.ok).toBe(true)
      expect(preflight.pages[0].review.confirmations).toBe(1)
      expect(preflight.pages[0].githubConfirmation).toBeUndefined()
      const approved = await check(base, approval)
      expect(approved.ok).toBe(true)
      expect(approved.pages[0]).toMatchObject({
        review: { required: 0, pending: 0, resolved: 1 },
        githubConfirmation: { ...approval, items: [item.id] },
      })
      expect(git('status', '--porcelain')).toBe('')
      writeFileSync(path.join(dir, 'other'), 'next')
      commit('unrelated edit')
      await expect(check(base, approval)).rejects.toThrow('does not match the same-repository PR head')
      expect((await check(base)).ok).toBe(false)
      expect((await check(head)).ok).toBe(true)
      writeFileSync(file, JSON.stringify(original))
      commit('next snapshot')
      expect((await check(head)).ok).toBe(true)
      expect((await check(base, { ...approval, head: git('rev-parse', 'HEAD') })).errors[0].code).toBe('REVIEW_ITEM_LOST')
      const fix = { ...item, confirm_via: undefined, id: '223456789abc', verdict: 'partial',
        check: { rule: 'button-effect', scope: 'changed' } }
      save([item, fix])
      const mixed = commit('mixed')
      expect((await check(base, { ...approval, head: mixed })).errors.map((e: { code: string }) => e.code))
        .toEqual(['REVIEW_FIX_REQUIRED'])
      expect((await check(base, { ...preview, head: mixed })).ok).toBe(false)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('rejects losing a deferred finding when a later PR rewrites its baseline', async () => {
    const dir = tempDir()
    try {
      const root = createSampleGroup(dir)
      const file = path.join(root, 'pages/delete-entities/.baseline.json')
      const initial = JSON.parse(readFileSync(file, 'utf8'))
      const item = {
        id: 'fedcba987654', section: '__h1__', reason: '数字精度待核实。', verdict: 'partial',
        observed_en: { commit: '1'.repeat(40), sha256: 'a'.repeat(64) }, zh_section_sha256: null,
        decision: { action: 'defer', note: '待产品确认。' },
      }
      const review_state = { last_synced_en: { commit: '2'.repeat(40), sha256: 'b'.repeat(64) }, items: [item] }
      const save = (baseline: unknown) => writeFileSync(file, JSON.stringify(baseline))
      const git = initSourceRepo(dir)
      save({ ...initial, review_state })
      git('add', '.')
      git('commit', '--quiet', '-m', 'deferred')
      const base = git('rev-parse', 'HEAD')
      const check = async (next: unknown) => {
        save(next)
        git('commit', '--quiet', '-a', '-m', 'updated')
        let text = ''
        await runPrCheck({ repositoryRoot: dir, root, base, head: git('rev-parse', 'HEAD'), json: true },
          s => { text += s }, s => { text += s })
        return JSON.parse(text).errors.map((e: { code: string }) => e.code)
      }
      expect(await check(initial)).toContain('REVIEW_ITEM_LOST')
      expect(await check({ ...initial, review_state: { ...review_state, items: [{ ...item, section: 'other' }] } }))
        .toContain('REVIEW_ITEM_LOST')
      expect(await check({ ...initial, review_state: { last_synced_en: item.observed_en, items: [
        { ...item, decision: { action: 'verified', note: '已与产品核实。' } },
      ] } })).toEqual([])
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('distinguishes a proven wrong action, an English ambiguity and an unconfirmed model finding', async () => {
    const dir = tempDir()
    try {
      const root = createSampleGroup(dir)
      const folder = path.join(root, 'pages/delete-entities')
      const file = path.join(folder, '.baseline.json')
      const source = readFileSync(path.join(folder, 'source.md'), 'utf8')
      const parsed = parseStructuredDocument({ kind: 'zh', text: source })
      if ('errors' in parsed) throw new Error('fixture')
      const item = {
        id: '123456789abc', section: '__h1__', reason: '按钮用途与英文不一致。', verdict: 'partial',
        observed_en: { commit: '1'.repeat(40), sha256: 'a'.repeat(64) },
        zh_section_sha256: parsed.doc.sections[0].sha256,
      }
      const fix = { ...item, origin: 'rule', check: { rule: 'button-effect', scope: 'related' } }
      const confirm = { ...item, id: '223456789abc', origin: 'rule', verdict: 'source-conflict',
        reason: '原文精度有两种说法。', check: { rule: 'precision', scope: 'changed' } }
      const hint = { ...item, id: '323456789abc', origin: 'model' }
      const before = JSON.parse(readFileSync(file, 'utf8'))
      const write = (items: unknown[]) => writeFileSync(file, JSON.stringify({ ...before, review_state: {
        last_synced_en: { commit: '2'.repeat(40), sha256: 'b'.repeat(64) }, items,
      } }))
      const check = async () => {
        let text = ''
        await runPrCheck({ repositoryRoot: dir, root, json: true }, s => { text += s }, s => { text += s })
        return JSON.parse(text)
      }
      const decide = (id: string, action: string) => resolveReview([
        '--root', root, '--page', 'delete-entities', '--id', id, '--action', action, '--note', '已向产品负责人核实 API 的精度。',
      ], dir)
      write([fix, confirm, hint])
      const raw = await check()
      expect(raw.errors.map((e: { code: string }) => e.code)).toEqual(['REVIEW_FIX_REQUIRED', 'REVIEW_CONFIRMATION_REQUIRED'])
      expect(raw.pages[0].review).toMatchObject({ required: 2, fixes: 1, confirmations: 1, pending: 3 })
      for (const action of ['verified', 'keep-local', 'defer']) {
        await expect(decide(fix.id, action)).rejects.toThrow('必须修正')
      }
      for (const action of ['fixed', 'keep-local', 'defer']) {
        await expect(decide(confirm.id, action)).rejects.toThrow('必须确认')
      }
      await decide(confirm.id, 'verified')
      await decide(hint.id, 'defer')
      expect((await check()).errors.map((e: { code: string }) => e.code)).toEqual(['REVIEW_FIX_REQUIRED'])
      write([{ ...fix, decision: { action: 'defer', note: '稍后处理' } }, hint])
      expect((await check()).errors[0].code).toBe('REVIEW_FIX_REQUIRED')
      write([hint])
      expect((await check()).errors).toEqual([])

      const loss = { ...item, origin: 'rule', verdict: 'uncertain', reason: '中文有两段，拟替换为一段。',
        check: { rule: 'prose-loss', scope: 'changed' } }
      write([loss])
      expect((await check()).errors[0].code).toBe('REVIEW_CONFIRMATION_REQUIRED')
      await expect(decide(loss.id, 'defer')).rejects.toThrow('必须确认')
      await expect(decide(loss.id, 'fixed')).rejects.toThrow('未通过复查')
      await resolveReview(['--root', root, '--page', 'delete-entities', '--id', loss.id, '--action', 'verified',
        '--note', '已逐段核对，第二段仍适用于中国站，保留原文。'], dir)
      expect((await check()).errors).toEqual([])
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('cannot clear a bot finding by deleting its record, downgrading its evidence or editing unrelated prose', async () => {
    const dir = tempDir()
    try {
      const root = createSampleGroup(dir)
      const folder = path.join(root, 'pages/delete-entities')
      const file = path.join(folder, '.baseline.json')
      const sourceFile = path.join(folder, 'source.md')
      const original = readFileSync(sourceFile, 'utf8').replace('按条件删除 Entity', '单击**了解功能**升级集群')
      const parsed = parseStructuredDocument({ kind: 'zh', text: original })
      if ('errors' in parsed) throw new Error('fixture')
      const git = initSourceRepo(dir)
      const commit = (label: string) => {
        git('add', '.')
        git('commit', '--quiet', '-m', label)
        return git('rev-parse', 'HEAD')
      }
      const base = commit('base')
      writeFileSync(sourceFile, original)
      const initial = JSON.parse(makeBaseline('delete-entities', original))
      const issue = {
        id: '123456789abc', section: '__h1__', reason: '按钮用途与英文不一致。', verdict: 'partial',
        observed_en: { commit: '1'.repeat(40), sha256: 'a'.repeat(64) },
        zh_section_sha256: parsed.doc.sections[0].sha256, origin: 'rule',
        check: { rule: 'button-effect', scope: 'related' },
      }
      const state = { last_synced_en: { commit: '2'.repeat(40), sha256: 'b'.repeat(64) }, items: [issue] }
      const draft = JSON.stringify({ ...initial, review_state: state })
      writeFileSync(file, draft)
      commit('draft')
      const check = async (head: string) => {
        let text = ''
        await runPrCheck({ repositoryRoot: dir, root, base, head, json: true }, s => { text += s }, s => { text += s })
        return JSON.parse(text).errors.map((e: { code: string }) => e.code)
      }
      const fix = () => resolveReview(['--root', root, '--page', 'delete-entities', '--id', issue.id,
        '--action', 'fixed', '--note', '已改正按钮用途。'], dir)
      writeFileSync(sourceFile, original.replace('您可以', '可以'))
      await expect(fix()).rejects.toThrow('未通过复查')
      expect(readFileSync(file, 'utf8')).toBe(draft)
      writeFileSync(sourceFile, original)
      writeFileSync(file, draft.replace('"related"', '"historical"'))
      expect(await check(commit('downgrade'))).toContain('REVIEW_ITEM_LOST')
      writeFileSync(file, JSON.stringify(initial))
      expect(await check(commit('erase'))).toContain('REVIEW_ITEM_LOST')
      writeFileSync(file, draft)
      writeFileSync(sourceFile, original.replace('升级集群', '查看功能介绍'))
      await fix()
      expect(await check(commit('correct'))).toEqual([])
      // A later scheduled snapshot may compact resolved items. The earlier
      // commit still records the reviewed correction on this same branch.
      const next = JSON.parse(readFileSync(file, 'utf8'))
      delete next.review_state
      next.en_baseline.dev_commit = '3'.repeat(40)
      next.en_baseline.file_sha256 = 'c'.repeat(64)
      writeFileSync(file, JSON.stringify(next))
      expect(await check(commit('subsequent snapshot'))).toEqual([])
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('requires an explicit disposition for a material gap and records decisions against the reviewed source', async () => {
    const dir = tempDir()
    try {
      const root = createSampleGroup(dir)
      const folder = path.join(root, 'pages/delete-entities')
      const sourcePath = path.join(folder, 'source.md')
      const baselinePath = path.join(folder, '.baseline.json')
      const read = () => JSON.parse(readFileSync(baselinePath, 'utf8'))
      const before = read()
      const source = readFileSync(sourcePath, 'utf8')
      const parsed = parseStructuredDocument({ kind: 'zh', text: source })
      if ('errors' in parsed) throw new Error('fixture')
      const item = {
        id: 'a12345678901', verdict: 'partial', reason: '删除条件有差异。', section: '__h1__',
        observed_en: { commit: '1'.repeat(40), sha256: 'a'.repeat(64) }, zh_section_sha256: parsed.doc.sections[0].sha256,
      }
      const previous = { commit: '0'.repeat(40), sha256: 'b'.repeat(64) }
      const items = [item, { ...item, id: 'b12345678901', verdict: 'localized' }]
      writeFileSync(baselinePath, JSON.stringify({ ...before, review_state: { last_synced_en: previous, items } }))
      const args = ['resolve-review', '--root', root, '--page', 'delete-entities']
      const decide = (action: string, id = item.id) => runDocsToolingCli([...args, '--id', id, '--action', action, '--note', '核实控制台删除条件。'])
      const check = () => runDocsToolingCli(['pr-check', '--root', root])
      const preview = path.join(dir, 'material-preview')
      const failed = runDocsToolingCli(['pr-check', '--root', root, '--preview-out', preview])
      expect(failed.status).toBe(1)
      expect(existsSync(path.join(preview, 'current/delete-entities.mdx'))).toBe(true)
      expect(existsSync(path.join(preview, 'next/delete-entities.mdx'))).toBe(true)
      expect(failed.stderr + failed.stdout).toContain('REVIEW_DECISION_REQUIRED')
      expect(decide('fixed').status).not.toBe(0)
      expect(decide('verified', 'nonexistent').status).not.toBe(0)
      const deferred = decide('defer')
      expect(deferred.status).not.toBe(0)
      expect(read().review_state.last_synced_en).toEqual(previous)
      expect(check().status).toBe(1)
      expect(decide('keep-local', items[1].id).status).toBe(0)
      expect(read().review_state.last_synced_en).toEqual(previous)
      const changed = source.replace('按条件删除', '按 ID 或过滤条件删除')
      writeFileSync(sourcePath, changed)
      const fixed = decide('fixed')
      expect(fixed.status, fixed.stderr).toBe(0)
      const after = read()
      expect(after.review_state.last_synced_en).toEqual(item.observed_en)
      expect(after.review_state.items.map((i: { decision: { action: string } }) => i.decision.action)).toEqual(['fixed', 'keep-local'])
      expect(after.en_baseline).toEqual(before.en_baseline)
      expect(after.zh_reviewed.source_sha256).toBe(sha256Hex(changed))
      expect(after.sections).toEqual(before.sections)
      expect(readFileSync(sourcePath, 'utf8')).toBe(changed)
      expect(check().status).toBe(0)
      writeFileSync(sourcePath, source)
      after.zh_reviewed.source_sha256 = sha256Hex(source)
      writeFileSync(baselinePath, JSON.stringify(after))
      expect(check().status).toBe(1)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
  it('runs end-to-end through scripts/docs-tooling.js and emits CURRENT/NEXT previews, report.json, and summary.md', () => {
    const dir = tempDir()
    try {
      const root = createSampleGroup(dir)
      const previewOut = path.join(dir, 'preview-out')
      const prBodyFile = path.join(dir, 'pr-body.md')
      writeFileSync(
        prBodyFile,
        `## Review\n${REVIEW_TODOS_START_MARKER}\n- [x] Verified UI terms\n- [X] Verified dual-channel diff\n${REVIEW_TODOS_END_MARKER}\n`,
      )

      const res = runDocsToolingCli([
        'pr-check',
        '--root',
        root,
        '--pr-body-file',
        prBodyFile,
        '--preview-out',
        previewOut,
      ])
      expect(res.status, res.stderr + res.stdout).toBe(0)
      expect(res.stdout).toContain('[delete-entities] status: ready')
      expect(res.stdout).toContain('[new-shared-page] status: pending-initial-translation')
      expect(res.stdout).toContain('[global-only] status: paused')

      const currentMdx = readFileSync(path.join(previewOut, 'current/delete-entities.mdx'), 'utf8')
      const nextMdx = readFileSync(path.join(previewOut, 'next/delete-entities.mdx'), 'utf8')

      expect(currentMdx).toContain('仅当前版本展示此段。')
      expect(currentMdx).toContain('mode = "current"')
      expect(currentMdx).not.toContain('NEXT_PROSE_SENTINEL')
      expect(currentMdx).not.toContain('NEXT_CODE_SENTINEL')
      expect(currentMdx).not.toContain('<NextChannel')

      expect(nextMdx).toContain('NEXT_PROSE_SENTINEL')
      expect(nextMdx).toContain('mode = "NEXT_CODE_SENTINEL"')
      expect(nextMdx).not.toContain('仅当前版本展示此段。')
      expect(nextMdx).not.toContain('mode = "current"')
      expect(nextMdx).not.toContain('<NextChannel')

      const report = JSON.parse(readFileSync(path.join(previewOut, 'report.json'), 'utf8'))
      expect(report.schema_version).toBe(1)
      expect(report.ok).toBe(true)
      expect(report.review_todos).toEqual({
        checked: true,
        has_block: true,
        total_count: 2,
        resolved_count: 2,
        unresolved_count: 0,
      })
      expect(report.pages).toHaveLength(3)

      const summaryMd = readFileSync(path.join(previewOut, 'summary.md'), 'utf8')
      expect(summaryMd).toContain('# Localized Docs PR Validation Summary')
      expect(summaryMd).toContain('delete-entities')
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('enforces todo-zero gate on --pr-body-file while preserving preview artifacts when content is valid', async () => {
    const dir = tempDir()
    try {
      const root = createSampleGroup(dir)
      const previewUnresolved = path.join(dir, 'preview-unresolved')
      const unresolvedBody = path.join(dir, 'unresolved.md')
      writeFileSync(
        unresolvedBody,
        `${REVIEW_TODOS_START_MARKER}\n- [ ] Confirm note placement\n${REVIEW_TODOS_END_MARKER}\n`,
      )

      let errUnresolved = ''
      const codeUnresolved = await runPrCheck(
        { root, prBodyFile: unresolvedBody, previewOut: previewUnresolved },
        () => {},
        text => {
          errUnresolved += text
        },
      )
      expect(codeUnresolved).toBe(1)
      expect(errUnresolved).toContain('REVIEW_TODOS_UNRESOLVED')
      // Reviewers still get CURRENT/NEXT preview files when content checks pass
      expect(existsSync(path.join(previewUnresolved, 'current/delete-entities.mdx'))).toBe(true)
      expect(existsSync(path.join(previewUnresolved, 'next/delete-entities.mdx'))).toBe(true)
      const report = JSON.parse(readFileSync(path.join(previewUnresolved, 'report.json'), 'utf8'))
      expect(report.ok).toBe(false)

      // Malformed half-marker fails closed
      const malformedBody = path.join(dir, 'malformed.md')
      writeFileSync(malformedBody, '<!-- localized-docs:review-todos:start\n- [x] broken\n')
      let errMalformed = ''
      expect(
        await runPrCheck({ root, prBodyFile: malformedBody }, () => {}, text => {
          errMalformed += text
        }),
      ).toBe(1)
      expect(errMalformed).toContain('REVIEW_TODOS_MARKER_MALFORMED')

      // Absent markers pass by default and fail with --require-review-todos
      const plainBody = path.join(dir, 'plain.md')
      writeFileSync(plainBody, 'Manual PR without review-todos markers.\n')
      expect(await runPrCheck({ root, prBodyFile: plainBody }, () => {}, () => {})).toBe(0)

      let errMissing = ''
      expect(
        await runPrCheck({ root, prBodyFile: plainBody, requireReviewTodos: true }, () => {}, text => {
          errMissing += text
        }),
      ).toBe(1)
      expect(errMissing).toContain('REVIEW_TODOS_MARKER_MISSING')
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('exits 0 on missing --root or empty pages/ while still checking --pr-body-file, and fails without previews on content/projection errors', async () => {
    const dir = tempDir()
    try {
      const missingRoot = path.join(dir, 'does-not-exist/guides')
      const skipPreview = path.join(dir, 'skip-preview')
      let skipOut = ''
      expect(
        await runPrCheck({ root: missingRoot, previewOut: skipPreview }, text => {
          skipOut += text
        }, () => {}),
      ).toBe(0)
      expect(skipOut).toContain('does not exist')
      const skipReport = JSON.parse(readFileSync(path.join(skipPreview, 'report.json'), 'utf8'))
      expect(skipReport.ok).toBe(true)
      expect(skipReport.skipped_reason).toBe('root-missing')

      // Missing root + unresolved PR body still fails closed
      const badBody = path.join(dir, 'bad-body.md')
      writeFileSync(badBody, `${REVIEW_TODOS_START_MARKER}\n- [ ] pending\n${REVIEW_TODOS_END_MARKER}\n`)
      let missingRootTodoErr = ''
      expect(
        await runPrCheck({ root: missingRoot, prBodyFile: badBody }, () => {}, text => {
          missingRootTodoErr += text
        }),
      ).toBe(1)
      expect(missingRootTodoErr).toContain('REVIEW_TODOS_UNRESOLVED')

      // Existing root with empty pages/
      const emptyRoot = path.join(dir, 'empty-guides')
      mkdirSync(path.join(emptyRoot, 'pages'), { recursive: true })
      writeFileSync(path.join(emptyRoot, 'Variables.json'), VALID_GROUP_VARIABLES_JSON)
      let emptyOut = ''
      expect(
        await runPrCheck({ root: emptyRoot }, text => {
          emptyOut += text
        }, () => {}),
      ).toBe(0)
      expect(emptyOut).toContain('No localized pages found')

      // baseline-missing-error fails without writing --preview-out
      const sampleRoot = createSampleGroup(dir)
      rmSync(path.join(sampleRoot, 'pages/delete-entities/.baseline.json'))
      const noPreviewOnBaselineFail = path.join(dir, 'no-preview-baseline')
      let baselineErr = ''
      expect(
        await runPrCheck(
          { root: sampleRoot, previewOut: noPreviewOnBaselineFail },
          () => {},
          text => {
            baselineErr += text
          },
        ),
      ).toBe(1)
      expect(baselineErr).toContain('BASELINE_MISSING')
      expect(existsSync(noPreviewOnBaselineFail)).toBe(false)

      // Duplicate heading conflict fails with DUPLICATE_HEADING_ANCHOR without writing --preview-out
      const dupSource = `# 标题\n\n## 概览\n\n<NextChannel action="include">\n\n## 概览\n\n</NextChannel>\n`
      writeFileSync(path.join(sampleRoot, 'pages/delete-entities/source.md'), dupSource)
      writeFileSync(
        path.join(sampleRoot, 'pages/delete-entities/.baseline.json'),
        makeBaseline('delete-entities', dupSource),
      )
      const noPreviewOnDup = path.join(dir, 'no-preview-dup')
      let dupErr = ''
      expect(
        await runPrCheck(
          { root: sampleRoot, previewOut: noPreviewOnDup },
          () => {},
          text => {
            dupErr += text
          },
        ),
      ).toBe(1)
      expect(dupErr).toContain('DUPLICATE_HEADING_ANCHOR')
      expect(existsSync(noPreviewOnDup)).toBe(false)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('supports repeatable --page filtering through CLI without overwriting earlier flags and exits 2 on invalid args', () => {
    const dir = tempDir()
    try {
      const root = createSampleGroup(dir)
      // Add a broken third page that is NOT selected via --page
      mkdirSync(path.join(root, 'pages/broken-page'), { recursive: true })
      writeFileSync(
        path.join(root, 'pages/broken-page/page.yaml'),
        `schema_version: 1\nmode: incremental\nen_source:\n  manual: guides\n  shared_page: broken-page\n`,
      )
      writeFileSync(path.join(root, 'pages/broken-page/source.md'), '# Broken\n')

      const res = runDocsToolingCli([
        'pr-check',
        '--root',
        root,
        '--page',
        'delete-entities',
        '--page',
        'new-shared-page',
      ])
      expect(res.status, res.stderr + res.stdout).toBe(0)
      expect(res.stdout).toContain('[delete-entities] status: ready')
      expect(res.stdout).toContain('[new-shared-page] status: pending-initial-translation')
      expect(res.stdout).not.toContain('broken-page')

      const missingPage = runDocsToolingCli(['pr-check', '--root', root, '--page', 'does-not-exist'])
      expect(missingPage.status).toBe(1)
      expect(missingPage.stderr).toContain('CONFIG_FIELD_MISSING')

      // Invalid CLI args exit 2
      expect(runDocsToolingCli(['pr-check']).status).toBe(2)
      expect(runDocsToolingCli(['pr-check', '--root', root, '--bogus', '1']).status).toBe(2)
      expect(runDocsToolingCli(['pr-check', '--root', root, '--require-review-todos']).status).toBe(2)
      expect(runDocsToolingCli(['pr-check', '--root', root, '--root', root]).status).toBe(2)
      expect(() => parsePrCheckArgs(['--root', root, 'positional'])).toThrow()
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('rejects non-empty, overlapping, and symlinked --preview-out / --root / --pr-body-file paths', async () => {
    const dir = tempDir()
    try {
      const root = createSampleGroup(dir)

      // Non-empty --preview-out
      const nonEmpty = path.join(dir, 'non-empty')
      mkdirSync(nonEmpty)
      writeFileSync(path.join(nonEmpty, 'keep.txt'), 'existing')
      let err1 = ''
      expect(
        await runPrCheck({ root, previewOut: nonEmpty }, () => {}, text => {
          err1 += text
        }),
      ).toBe(1)
      expect(err1).toContain('empty or absent')
      expect(readFileSync(path.join(nonEmpty, 'keep.txt'), 'utf8')).toBe('existing')

      // Overlapping --preview-out inside --root
      let err2 = ''
      expect(
        await runPrCheck({ root, previewOut: path.join(root, 'preview-inside') }, () => {}, text => {
          err2 += text
        }),
      ).toBe(1)
      expect(err2).toContain('overlap')

      // Symlinked --preview-out and symlinked ancestor
      const realTarget = path.join(dir, 'real-target')
      mkdirSync(realTarget)
      const symlinkOut = path.join(dir, 'symlink-out')
      symlinkSync(realTarget, symlinkOut)
      let err3 = ''
      expect(
        await runPrCheck({ root, previewOut: symlinkOut }, () => {}, text => {
          err3 += text
        }),
      ).toBe(1)
      expect(err3).toContain('symlinks')

      let err4 = ''
      expect(
        await runPrCheck({ root, previewOut: path.join(symlinkOut, 'nested') }, () => {}, text => {
          err4 += text
        }),
      ).toBe(1)
      expect(err4).toContain('symlinks')

      // Symlinked --root
      const symlinkRoot = path.join(dir, 'symlink-root')
      symlinkSync(root, symlinkRoot)
      let err5 = ''
      expect(
        await runPrCheck({ root: symlinkRoot }, () => {}, text => {
          err5 += text
        }),
      ).toBe(1)
      expect(err5).toContain('symbolic link')

      // Symlinked --pr-body-file
      const realBody = path.join(dir, 'real-body.md')
      writeFileSync(realBody, 'ok\n')
      const symlinkBody = path.join(dir, 'symlink-body.md')
      symlinkSync(realBody, symlinkBody)
      let err6 = ''
      expect(
        await runPrCheck({ root, prBodyFile: symlinkBody }, () => {}, text => {
          err6 += text
        }),
      ).toBe(1)
      expect(err6).toContain('symbolic link')
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('validates zh_only pages with dual-manual publish and rejects .baseline.json on zh_only', async () => {
    const dir = tempDir('localized-zh-only-pr-check-')
    try {
      const root = createSampleGroup(dir)
      const configRoot = root
      const previewOut = path.join(dir, 'preview')
      const pageDir = path.join(root, 'pages/aliyun-marketplace')
      mkdirSync(pageDir, { recursive: true })
      writeFileSync(
        path.join(pageDir, 'page.yaml'),
        `schema_version: 1
mode: zh_only
publish:
  - manual: guides
    path: tutorials/billing/aliyun-marketplace
  - manual: guides-byoc
    path: tutorials/billing/aliyun-marketplace
metadata:
  beta: PUBLIC
`,
      )
      writeFileSync(
        path.join(pageDir, 'source.md'),
        `# 阿里云市场购买

<include target="saas">
通过阿里云云市场订阅 SaaS 服务。
</include>

<include target="paas">
通过阿里云部署 BYOC 服务。
</include>

![架构图](https://zdoc-images.zilliz.com.cn/zh-cn/aliyun-arch.png)
`,
      )

      let okErr = ''
      const okCode = await runPrCheck(
        {
          root,
          sharedConfig: configRoot,
          repositoryRoot: dir,
          previewOut,
          imageBedUrl: 'https://zdoc-images.zilliz.com.cn',
          fetchImpl: async () => new Response(null, { status: 200, headers: { 'content-type': 'image/png' } }),
        },
        () => {},
        text => {
          okErr += text
        },
      )
      expect(okErr).toBe('')
      expect(okCode).toBe(0)
      const report = JSON.parse(readFileSync(path.join(previewOut, 'report.json'), 'utf8'))
      expect(report.ok).toBe(true)
      expect(report.pages[0].status).toBe('zh-only-ready')
      expect(report.checkedImageUrls).toEqual(['https://zdoc-images.zilliz.com.cn/zh-cn/aliyun-arch.png'])

      // Adding forbidden .baseline.json on zh_only fails with ZH_ONLY_PAGE_HAS_BASELINE
      writeFileSync(path.join(pageDir, '.baseline.json'), makeBaseline('aliyun-marketplace', '# 阿里云市场购买\n'))
      let errText = ''
      const badCode = await runPrCheck(
        {
          root,
          sharedConfig: configRoot,
          repositoryRoot: dir,
          skipImageReachability: true,
        },
        () => {},
        text => {
          errText += text
        },
      )
      expect(badCode).toBe(1)
      expect(errText).toContain('ZH_ONLY_PAGE_HAS_BASELINE')
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('enforces zero-image gate, Amazon S3 rejection, Aliyun OSS allowlist, fork hint, and diff-scoped HEAD reachability', async () => {
    const dir = tempDir('localized-images-pr-check-')
    try {
      const git = (...args: string[]) =>
        spawnSync('git', ['-C', dir, ...args], { encoding: 'utf8' })
      expect(git('init', '--quiet', '--initial-branch=master').status).toBe(0)
      expect(git('config', 'user.name', 'Test').status).toBe(0)
      expect(git('config', 'user.email', 'test@example.com').status).toBe(0)

      const root = createSampleGroup(dir)
      const configRoot = root
      const pageDir = path.join(root, 'pages/aliyun-guide')
      mkdirSync(pageDir, { recursive: true })
      writeFileSync(path.join(pageDir, 'page.yaml'), 'schema_version: 1\nmode: zh_only\n')
      writeFileSync(
        path.join(pageDir, 'source.md'),
        '# 阿里云指南\n\n![历史图片](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/legacy.png)\n',
      )
      expect(git('add', '.').status).toBe(0)
      expect(git('commit', '--quiet', '-m', 'base').status).toBe(0)
      const baseSha = git('rev-parse', 'HEAD').stdout.trim()

      // 1. Add a new Aliyun OSS URL whose HEAD returns 404; unchanged legacy URL must NOT be checked
      writeFileSync(
        path.join(pageDir, 'source.md'),
        '# 阿里云指南\n\n![历史图片](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/legacy.png)\n\n![新图片](https://zdoc-images.zilliz.com.cn/new-missing.png)\n',
      )
      expect(git('add', '.').status).toBe(0)
      expect(git('commit', '--quiet', '-m', 'add-broken-oss').status).toBe(0)
      const brokenHeadSha = git('rev-parse', 'HEAD').stdout.trim()

      const checkedUrls: string[] = []
      let jsonOut = ''
      const unreachableCode = await runPrCheck(
        {
          root,
          sharedConfig: configRoot,
          repositoryRoot: dir,
          base: baseSha,
          head: brokenHeadSha,
          imageBedUrl: 'https://zdoc-images.zilliz.com.cn',
          json: true,
          fetchImpl: async input => {
            const url = typeof input === 'string' ? input : input.toString()
            checkedUrls.push(url)
            return new Response(null, { status: 404 })
          },
        },
        text => {
          jsonOut += text
        },
        () => {},
      )
      expect(unreachableCode).toBe(1)
      expect(checkedUrls).toEqual(['https://zdoc-images.zilliz.com.cn/new-missing.png'])
      const unreachableReport = JSON.parse(jsonOut)
      expect(unreachableReport.errors.some((e: { code: string }) => e.code === 'CLOUD_IMAGE_UNREACHABLE')).toBe(true)

      // 2. Reject Amazon S3, relative local image path, and binary image file (+ fork guidance)
      writeFileSync(
        path.join(pageDir, 'source.md'),
        '# 阿里云指南\n\n![S3](https://zdoc-images.s3.us-west-2.amazonaws.com/forbidden.png)\n\n![local](./assets/local.png)\n',
      )
      mkdirSync(path.join(pageDir, 'assets'), { recursive: true })
      writeFileSync(path.join(pageDir, 'assets/local.png'), 'not-really-png')

      let badJson = ''
      const badCode = await runPrCheck(
        {
          root,
          sharedConfig: configRoot,
          repositoryRoot: dir,
          fork: true,
          imageBedUrl: 'https://zdoc-images.zilliz.com.cn',
          skipImageReachability: true,
          json: true,
        },
        text => {
          badJson += text
        },
        () => {},
      )
      expect(badCode).toBe(1)
      const badReport = JSON.parse(badJson)
      const codes = badReport.errors.map((e: { code: string }) => e.code)
      expect(codes).toContain('CLOUD_UNTRUSTED_IMAGE_URL')
      expect(codes).toContain('CLOUD_LOCAL_IMAGE_FORBIDDEN')
      expect(codes).toContain('CLOUD_FORK_IMAGE_OFFLOAD_UNSUPPORTED')
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
})
