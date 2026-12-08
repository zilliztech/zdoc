// @vitest-environment node
import { chmod, mkdtemp, mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'

import {
  backfillCodeRules,
  backfillCodeRulesInMarkdown,
  parseBackfillCodeRulesArgs,
  renderBackfillReport,
} from '../commands/backfill-code-rules.ts'

const temporaryRoots: string[] = []

async function makeRoot(): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), 'zh-backfill-'))
  temporaryRoots.push(root)
  return root
}

afterEach(async () => {
  await Promise.all(temporaryRoots.splice(0).map(root => rm(root, { recursive: true, force: true })))
})

const sample = [
  '---',
  'title: 示例',
  '---',
  '',
  '正文里的 regionId: aws-us-west-2 不应被修改。',
  '',
  '```json',
  '{"regionId":"aws-us-west-2"}',
  '```',
  '',
  '```bash',
  'curl https://in01.aws-us-west-2.vectordb.zillizcloud.com',
  '```',
  '',
  '```json',
  '{"regionId":"ali-cn-hangzhou"}',
  '```',
].join('\n')

describe('localized-docs backfill-code-rules', () => {
  it('rewrites Global values inside code fences only and stays idempotent', () => {
    const result = backfillCodeRulesInMarkdown(sample)
    expect(result.appliedRuleIds).toEqual([
      'zh-cn-endpoint-hosts',
      'zh-cn-endpoint-region',
      'zh-cn-region-assignment',
    ])
    expect(result.transformed).toContain('正文里的 regionId: aws-us-west-2 不应被修改。')
    expect(result.transformed).toContain('{"regionId":"ali-cn-hangzhou"}')
    expect(result.transformed).toContain('in01.ali-cn-hangzhou.vectordb.zilliz.com.cn')
    expect(result.transformed).not.toContain('zillizcloud.com')
    expect(backfillCodeRulesInMarkdown(result.transformed).appliedRuleIds).toEqual([])
  })

  it('dry-runs by default and writes only with apply', async () => {
    const root = await makeRoot()
    const page = join(root, 'guides', 'page.md')
    await mkdir(join(root, 'guides'), { recursive: true })
    await writeFile(page, sample, 'utf8')

    const dry = await backfillCodeRules(root, ['guides'], false)
    expect(dry.scanned).toBe(1)
    expect(dry.changed).toBe(1)
    expect(await readFile(page, 'utf8')).toBe(sample)

    const applied = await backfillCodeRules(root, ['guides'], true)
    expect(applied.changed).toBe(1)
    const written = await readFile(page, 'utf8')
    expect(written).toContain('ali-cn-hangzhou.vectordb.zilliz.com.cn')
    expect(await readFile(page, 'utf8')).toBe(written)

    const again = await backfillCodeRules(root, ['guides'], true)
    expect(again.changed).toBe(0)
  })

  it('preserves the staged file mode when rewriting', async () => {
    const root = await makeRoot()
    const page = join(root, 'guides', 'page.md')
    await mkdir(join(root, 'guides'), { recursive: true })
    await writeFile(page, sample, 'utf8')
    await chmod(page, 0o640)

    await backfillCodeRules(root, ['guides'], true)

    expect((await stat(page)).mode & 0o777).toBe(0o640)
    expect(await readFile(page, 'utf8')).toContain('ali-cn-hangzhou.vectordb.zilliz.com.cn')
  })

  it('parses defaults and validates root', () => {
    expect(parseBackfillCodeRulesArgs(['--root', 'content/zh-CN'])).toEqual({
      root: 'content/zh-CN',
      apply: false,
      include: ['guides', 'byoc', 'agents'],
      json: false,
    })
    expect(parseBackfillCodeRulesArgs(['--root', 'x', '--apply', '--include', 'guides,byoc', '--json']))
      .toEqual({ root: 'x', apply: true, include: ['guides', 'byoc'], json: true })
    expect(() => parseBackfillCodeRulesArgs([])).toThrow(/--root is required/)
    expect(() => parseBackfillCodeRulesArgs(['--root', 'x', '--unknown', '1']))
      .toThrow(/Unknown backfill-code-rules option/)
  })

  it('renders a dry-run summary with rule counts', () => {
    const text = renderBackfillReport({
      root: '/repo/content/zh-CN',
      apply: false,
      include: ['guides'],
      scanned: 3,
      changed: 1,
      files: [{ path: 'guides/page.md', changed: true, appliedRuleIds: ['zh-cn-endpoint-hosts'] }],
    })
    expect(text).toContain('Dry run: 1 file(s) would change')
    expect(text).toContain('zh-cn-endpoint-hosts×1')
  })
})
