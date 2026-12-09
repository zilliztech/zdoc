import { describe, expect, it } from 'vitest'

import {
  applyZhCnCodeRules,
  extractFencedCodeBlocks,
  extractTableInlineCodeSpans,
  transformFencedCodeBlocks,
  transformTableInlineCodeSpans,
} from './codeReplacements.ts'

function normalize(code: string): { transformed: string; appliedRuleIds: string[] } {
  return applyZhCnCodeRules(code, { providers: false, endpointTokens: false })
}

describe('zh-CN code replacement rules', () => {
  it('maps console and endpoint hosts without touching lookalike hosts or emails', () => {
    const input = [
      'https://cloud.zilliz.com/v2/clusters',
      'https://notcloud.zilliz.com/path',
      'user@cloud.zilliz.com',
      'https://api.cloud.zilliz.com',
      'https://proj.region.api.zillizcloud.com/v2/jobs',
    ].join('\n')
    const output = normalize(input)

    expect(output.transformed).toContain('https://cloud.zilliz.com.cn/v2/clusters')
    expect(output.transformed).toContain('https://notcloud.zilliz.com/path')
    expect(output.transformed).toContain('user@cloud.zilliz.com')
    expect(output.transformed).toContain('https://api.cloud.zilliz.com.cn')
    expect(output.transformed).toContain('https://proj.region.api.cloud.zilliz.com.cn/v2/jobs')
    expect(output.appliedRuleIds).toEqual(['zh-cn-endpoint-hosts', 'zh-cn-console-domain'])
  })

  it('upgrades http to https before the console rule can block current host rules', () => {
    const output = normalize('http://proj.us-east-1.api.cloud.zilliz.com/v2/jobs')
    expect(output.transformed).toBe('https://proj.ali-cn-hangzhou.api.cloud.zilliz.com.cn/v2/jobs')
  })

  it('localizes region slots for AWS, GCP Asia/Europe, Azure, and vectordb-uat3 hosts', () => {
    const output = normalize([
      'https://in01.aws-us-west-2.vectordb.zillizcloud.com:19530',
      'https://in01.gcp-asia-southeast1.vectordb.zillizcloud.com',
      'https://in01.az-eastus.vectordb.zillizcloud.com',
      'https://in01.gcp-europe-west1.vectordb.zillizcloud.com',
      'https://in01.gcp-asia-southeast1.zillizcloud.com',
      'https://proj-x.aws-us-west-2.vectordb-uat3.zillizcloud.com',
    ].join('\n'))

    expect(output.transformed).toContain('in01.ali-cn-hangzhou.vectordb.zilliz.com.cn:19530')
    expect(output.transformed).toContain('in01.ali-cn-hangzhou.vectordb.zilliz.com.cn')
    expect(output.transformed).not.toContain('gcp-asia-southeast1')
    expect(output.transformed).not.toContain('vectordb-uat3.zillizcloud.com')
    expect(output.transformed).toContain('vectordb-uat3.zilliz.com.cn')
  })

  it('leaves hostile continuations, non-Zilliz hosts, China regions, and prose-looking tokens alone', () => {
    const input = [
      'https://cluster.aws-us-west-2.vectordb.zillizcloud.com.evil/v1/vector',
      'https://foo.us-west-2.cloud.notzilliz.com/v1',
      'address: s3.us-west-2.amazonaws.com',
      'region_hint=gcp-us-west1',
      'https://in01.aws-cn-northwest-1.vectordb.zillizcloud.com',
      '// aws-us-west-2 in a comment about a customer cluster',
    ].join('\n')
    const output = normalize(input).transformed
    expect(output).toContain('in01.aws-cn-northwest-1.vectordb.zilliz.com.cn')
    expect(output).toContain('https://cluster.aws-us-west-2.vectordb.zillizcloud.com.evil/v1/vector')
    expect(output).toContain('https://foo.us-west-2.cloud.notzilliz.com/v1')
    expect(output).toContain('address: s3.us-west-2.amazonaws.com')
    expect(output).toContain('region_hint=gcp-us-west1')
    expect(output).toContain('// aws-us-west-2 in a comment about a customer cluster')
  })

  it('collapses repeated cn suffixes for vectordb-* targets and stays idempotent', () => {
    const once = normalize('https://demo.aws-us-west-2.vectordb-uat3.zilliz.com.cn.cn')
    expect(once.transformed).toBe('https://demo.ali-cn-hangzhou.vectordb-uat3.zilliz.com.cn')
    const twice = normalize(once.transformed)
    expect(twice.appliedRuleIds).toEqual([])
    expect(twice.transformed).toBe(once.transformed)
  })

  it('maps region assignments, table cells, and storage placeholders', () => {
    const output = normalize([
      'region_id="aws-us-west-2"',
      '"regionId": "gcp-us-west1"',
      '| regionId | aws-eu-west-1 |',
      'STORAGE_PATH = "s3://your/data/path/in/external/storage"',
    ].join('\n'))

    expect(output.transformed).toContain('region_id="ali-cn-hangzhou"')
    expect(output.transformed).toContain('"regionId": "ali-cn-hangzhou"')
    expect(output.transformed).toContain('| regionId | ali-cn-hangzhou |')
    expect(output.transformed).toContain('STORAGE_PATH = "oss://{bucket_name}/your/data/in/storage/"')
  })
})

describe('fenced code block parser', () => {
  it('rewrites an unclosed fence once without duplicating its last line', () => {
    const input = '```json\n{"regionId":"aws-us-west-2"}'
    const once = transformFencedCodeBlocks(input, body => normalize(body).transformed)
    expect(once).toBe('```json\n{"regionId":"ali-cn-hangzhou"}')
    expect(transformFencedCodeBlocks(once, body => normalize(body).transformed)).toBe(once)
  })

  it('handles unclosed fences with a trailing newline idempotently', () => {
    const input = '```json\n{"regionId":"aws-us-west-2"}\n'
    const once = transformFencedCodeBlocks(input, body => normalize(body).transformed)
    const twice = transformFencedCodeBlocks(once, body => normalize(body).transformed)
    expect(twice).toBe(once)
    expect(once.match(/regionId/g)).toHaveLength(1)
  })

  it('does not treat an inline three-backtick span as a fence', () => {
    const input = 'A paragraph with ```foo``` inline.\n\n```json\n{"regionId":"aws-us-west-2"}\n```\n'
    const blocks = extractFencedCodeBlocks(input)
    expect(blocks).toHaveLength(1)
    expect(blocks[0].body).toContain('aws-us-west-2')
  })

  it('supports tildes, indented fences, CRLF, and a leading BOM', () => {
    const input = [
      '\uFEFF~~~json',
      '{"regionId":"aws-us-west-2"}',
      '~~~',
      '',
      '- item',
      '',
      '  ```bash',
      '  regionId: gcp-us-west1',
      '  ```',
    ].join('\r\n')
    const blocks = extractFencedCodeBlocks(input)
    expect(blocks).toHaveLength(2)
    const transformed = transformFencedCodeBlocks(input, body => normalize(body).transformed)
    expect(transformed).toContain('ali-cn-hangzhou')
    expect(transformed).not.toContain('aws-us-west-2')
  })
})

describe('table inline code', () => {
  it('localizes endpoint formats in table cells but leaves prose inline code alone', () => {
    const input = [
      '| 类型 | Endpoint 格式 | 说明 |',
      '| --- | --- | --- |',
      '| Free/Serverless | `https://{cluster-id}.serverless.{region}.vectordb.zillizcloud.com` | 无端口 |',
      '| Dedicated | `https://{cluster-id}.{region}.vectordb.zillizcloud.com:19530` | 端口 19530 |',
      '',
      '正文中的 `https://{project-id}.{region}.api.zillizcloud.com` 保持原样。',
    ].join('\n')

    const once = transformTableInlineCodeSpans(input, body => normalize(body).transformed)
    expect(once).toContain('`https://{cluster-id}.serverless.{region}.cloud.zilliz.com.cn`')
    expect(once).toContain('`https://{cluster-id}.{region}.vectordb.zilliz.com.cn:19530`')
    expect(once).toContain('正文中的 `https://{project-id}.{region}.api.zillizcloud.com` 保持原样。')
    expect(transformTableInlineCodeSpans(once, body => normalize(body).transformed)).toBe(once)
  })

  it('skips table-looking rows inside fences and handles multi-backtick spans', () => {
    const input = [
      '```md',
      '| 类型 | `https://{cluster-id}.{region}.vectordb.zillizcloud.com:19530` |',
      '```',
      '| 类型 | ``https://{cluster-id}.{region}.vectordb.zillizcloud.com:19530`` |',
    ].join('\n')

    const spans = extractTableInlineCodeSpans(input)
    expect(spans).toHaveLength(1)
    expect(spans[0].line).toBe(4)

    const transformed = transformTableInlineCodeSpans(input, body => normalize(body).transformed)
    expect(transformed).toContain('```md\n| 类型 | `https://{cluster-id}.{region}.vectordb.zillizcloud.com:19530` |\n```')
    expect(transformed).toContain('``https://{cluster-id}.{region}.vectordb.zilliz.com.cn:19530``')
  })

  it('keeps column offsets valid when two spans on one row change length', () => {
    const input = '| 类型 | `https://{project-id}.{region}.api.zillizcloud.com` | `https://{cluster-id}.{region}.vectordb.zillizcloud.com:19530` |'

    const transformed = transformTableInlineCodeSpans(input, body => normalize(body).transformed)
    expect(transformed).toBe(
      '| 类型 | `https://{project-id}.{region}.api.cloud.zilliz.com.cn` | `https://{cluster-id}.{region}.vectordb.zilliz.com.cn:19530` |',
    )
  })

  it('reads a table row that starts on a BOM-prefixed first line', () => {
    const input = '\uFEFF| 类型 | `https://{cluster-id}.{region}.vectordb.zillizcloud.com:19530` |'

    const spans = extractTableInlineCodeSpans(input)
    expect(spans).toHaveLength(1)
    expect(spans[0].startColumn).toBe(input.indexOf('https://'))
    expect(transformTableInlineCodeSpans(input, body => normalize(body).transformed)).toBe(
      '\uFEFF| 类型 | `https://{cluster-id}.{region}.vectordb.zilliz.com.cn:19530` |',
    )
  })
})
