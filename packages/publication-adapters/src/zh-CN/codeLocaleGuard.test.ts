import { describe, expect, it } from 'vitest'

import type { PublicationContext } from '../types.ts'
import {
  findZhCnCodeLocaleViolations,
  zhCnCodeLocaleGuard,
} from './codeLocaleGuard.ts'

function context(manual: string, site: 'en' | 'zh-CN' = 'zh-CN'): PublicationContext {
  return {
    site,
    manual,
    publicationRoot: '/tmp/zh-cn-guard',
    baselineCommit: 'sha256:test',
    sourceIdentity: { type: 'git' },
  }
}

describe('zh-CN code locale guard', () => {
  it('flags Global region assignments, endpoint regions, and Global endpoint hosts inside code fences only', () => {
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
    expect(violations.map(item => item.kind)).toEqual([
      'region-assignment',
      'endpoint-region',
      'global-endpoint',
    ])
    expect(violations.map(item => item.line)).toEqual([6, 10, 11])
  })

  it('ignores China regions and Global values outside the code fences', () => {
    const contents = [
      '# Page',
      'Use `regionId: aws-us-west-2` in a sentence.',
      '',
      '```json',
      '{"regionId":"aws-cn-northwest-1"}',
      '```',
    ].join('\n')

    expect(findZhCnCodeLocaleViolations(contents)).toEqual([])
  })

  it('fails the Chinese guides publication when a code example still uses Global values', () => {
    const document = {
      path: 'guides/tutorials/example.md',
      contents: '```json\n{"regionId":"aws-us-west-2"}\n```\n',
    }

    expect(() => zhCnCodeLocaleGuard.transformDocument(document, context('guides')))
      .toThrow(/Chinese code examples still use Global cloud regions or endpoints/)
    expect(() => zhCnCodeLocaleGuard.transformDocument(document, context('guides')))
      .toThrow(/localized-docs backfill-code-rules --root content\/zh-CN --apply/)
  })

  it('does not gate REST, English, or clean Chinese documents', () => {
    const dirty = {
      path: 'reference/api.md',
      contents: '```json\n{"regionId":"aws-us-west-2"}\n```\n',
    }
    const clean = {
      path: 'guides/tutorials/example.md',
      contents: '```json\n{"regionId":"ali-cn-hangzhou"}\n```\n',
    }

    expect(zhCnCodeLocaleGuard.transformDocument(dirty, context('rest'))).toBe(dirty)
    expect(zhCnCodeLocaleGuard.transformDocument(dirty, context('guides', 'en'))).toBe(dirty)
    expect(zhCnCodeLocaleGuard.transformDocument(clean, context('guides'))).toBe(clean)
    expect(zhCnCodeLocaleGuard.transformDocument(dirty, context('cli'))).toBe(dirty)
  })
})
