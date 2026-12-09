import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { PublicationContext } from '../types.ts'
import {
  ZH_CN_CODE_LOCALE_GUARD_ENV,
  findZhCnCodeLocaleViolations,
  zhCnCodeLocaleGuard,
} from './codeLocaleGuard.ts'

const roots: string[] = []

function context(root: string, manual = 'guides', site: 'en' | 'zh-CN' = 'zh-CN', outputDir = 'content/zh-CN/guides/tutorials'): PublicationContext {
  return {
    site,
    manual,
    outputDir,
    publicationRoot: root,
    baselineCommit: 'sha256:test',
    sourceIdentity: { type: 'git' },
  }
}

async function makeRoot(files: Record<string, string>): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), 'zh-cn-guard-'))
  roots.push(root)
  for (const [relativePath, contents] of Object.entries(files)) {
    const target = join(root, relativePath)
    await mkdir(join(target, '..'), { recursive: true })
    await writeFile(target, contents, 'utf8')
  }
  return root
}

afterEach(async () => {
  delete process.env[ZH_CN_CODE_LOCALE_GUARD_ENV]
  vi.restoreAllMocks()
  await Promise.all(roots.splice(0).map(root => rm(root, { recursive: true, force: true })))
})

describe('zh-CN code locale guard', () => {
  it('flags Global values inside code fences and prose', () => {
    const contents = [
      '# Page',
      '',
      'Prose may mention regionId: aws-us-west-2 and https://api.cloud.zilliz.com without being an example.',
      '',
      '```json',
      '{"regionId":"aws-us-west-2"}',
      '```',
      '',
      '```bash',
      'curl https://in01.aws-us-west-2.vectordb.zillizcloud.com',
      'curl https://api.cloud.zilliz.com',
      '```',
      '',
      '```bash',
      'curl https://in01.ali-cn-hangzhou.vectordb.zilliz.com.cn',
      'regionId: ali-cn-hangzhou',
      '```',
    ].join('\n')

    const violations = findZhCnCodeLocaleViolations(contents)
    expect(violations.map(item => item.line)).toEqual([3, 6, 10, 11])
    expect(violations.every(item => item.ruleIds.length > 0)).toBe(true)
  })

  it('ignores China regions', () => {
    const contents = [
      '# Page',
      'Use `regionId: aws-cn-northwest-1` in a sentence.',
      '',
      '```json',
      '{"regionId":"ali-cn-hangzhou"}',
      '```',
    ].join('\n')

    expect(findZhCnCodeLocaleViolations(contents)).toEqual([])
  })

  it('flags Global endpoint formats and region ids in table cells and prose inline code', () => {
    const contents = [
      '# Page',
      '| 类型 | Endpoint 格式 |',
      '| --- | --- |',
      '| Dedicated | `https://{cluster-id}.{region}.vectordb.zillizcloud.com:19530` |',
      '',
      '正文里的 `https://{cluster-id}.{region}.vectordb.zillizcloud.com:19530` 和 `aws-us-west-2` 也要处理。',
    ].join('\n')

    const violations = findZhCnCodeLocaleViolations(contents)
    expect(violations.map(item => item.line)).toEqual([4, 6])
    expect(violations[0].snippet).toContain('vectordb.zillizcloud.com:19530')
    expect(violations[0].ruleIds).toContain('zh-cn-endpoint-hosts')
    expect(violations[1].ruleIds).toContain('zh-cn-bare-region')
  })

  it('warns by default and enforces only when the rollout flag is set', async () => {
    const root = await makeRoot({
      'content/zh-CN/guides/tutorials/page.md': '```json\n{"regionId":"aws-us-west-2"}\n```\n',
    })
    const warn = vi.spyOn(process.stderr, 'write').mockImplementation(() => true)

    await expect(zhCnCodeLocaleGuard.validatePublication(root, context(root))).resolves.toBeUndefined()
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('Chinese code examples still use Global'))

    process.env[ZH_CN_CODE_LOCALE_GUARD_ENV] = 'enforce'
    await expect(zhCnCodeLocaleGuard.validatePublication(root, context(root)))
      .rejects.toThrow(/Chinese code examples still use Global cloud regions or endpoints/)
    await expect(zhCnCodeLocaleGuard.validatePublication(root, context(root)))
      .rejects.toThrow(/localized-docs backfill-code-rules --root content\/zh-CN --apply/)
  })

  it('guards guides and guides-byoc, not REST, English, or clean content', async () => {
    const root = await makeRoot({
      'content/zh-CN/guides/tutorials/page.md': '```json\n{"regionId":"aws-us-west-2"}\n```\n',
      'content/zh-CN/byoc/tutorials/page.md': '```json\n{"regionId":"aws-us-west-2"}\n```\n',
    })
    process.env[ZH_CN_CODE_LOCALE_GUARD_ENV] = 'enforce'

    await expect(zhCnCodeLocaleGuard.validatePublication(root, context(root, 'guides-byoc', 'zh-CN', 'content/zh-CN/byoc/tutorials')))
      .rejects.toThrow(/Chinese code examples/)
    await expect(zhCnCodeLocaleGuard.validatePublication(root, context(root, 'rest', 'zh-CN', 'content/zh-CN/guides/tutorials')))
      .resolves.toBeUndefined()
    await expect(zhCnCodeLocaleGuard.validatePublication(root, context(root, 'guides', 'en')))
      .resolves.toBeUndefined()

    const cleanRoot = await makeRoot({
      'content/zh-CN/guides/tutorials/page.md': '```json\n{"regionId":"ali-cn-hangzhou"}\n```\n',
    })
    await expect(zhCnCodeLocaleGuard.validatePublication(cleanRoot, context(cleanRoot))).resolves.toBeUndefined()
  })

  it('keeps transformDocument a pass-through so validation runs on the final staged tree', () => {
    const document = { path: 'content/zh-CN/guides/tutorials/page.md', contents: '```json\n{"regionId":"aws-us-west-2"}\n```\n' }
    expect(zhCnCodeLocaleGuard.transformDocument(document, context('/tmp'))).toBe(document)
  })
})