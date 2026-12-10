import { describe, expect, it } from 'vitest'

import {
  applyZhCnCodeRules,
  extractFencedCodeBlocks,
  extractNonFencedLines,
  localizeZhCnRegionArrays,
  transformFencedCodeBlocks,
  transformNonFencedText,
} from './codeReplacements.ts'

function normalize(code: string): { transformed: string; appliedRuleIds: string[] } {
  return applyZhCnCodeRules(code, { providers: false, endpointTokens: false })
}

function normalizeDocumentText(code: string): { transformed: string; appliedRuleIds: string[] } {
  return applyZhCnCodeRules(code, { providers: false, endpointTokens: false, bareRegions: true })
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

  it('localizes masked cluster ids without treating a pure wildcard domain as an id', () => {
    const output = normalizeDocumentText([
      'https://in03-************.api.aws-us-west-2.zillizcloud.com:19541',
      'https://in01-&ast;&ast;.ali-cn-hangzhou.vectordb-uat3.zillizcloud.com:19540',
      'https://in01-******.ali-cn-hangzhou.vectordb.zillizcloud.com:19531',
      '"domain":"*.api.aws-us-west-2.zillizcloud.com"',
      '"domain":"&ast;.api.aws-us-west-2.zillizcloud.com"',
    ].join('\n'))

    expect(output.transformed).toContain('https://in03-************.ali-cn-hangzhou.vectordb.zilliz.com.cn:19541')
    expect(output.transformed).toContain('https://in01-&ast;&ast;.ali-cn-hangzhou.vectordb-uat3.zilliz.com.cn:19540')
    expect(output.transformed).toContain('https://in01-******.ali-cn-hangzhou.vectordb.zilliz.com.cn:19531')
    // A pure `*` is a wildcard domain sample, not a masked cluster id: its
    // region is localized by the bare-region pass, but its host stays Global.
    expect(output.transformed).toContain('"domain":"*.api.ali-cn-hangzhou.zillizcloud.com"')
    expect(output.transformed).toContain('"domain":"&ast;.api.ali-cn-hangzhou.zillizcloud.com"')
  })

  it('collapses masked .cn repair hosts and localizes bare masked hosts', () => {
    const repaired = normalizeDocumentText('https://in03-***.aws-us-west-2.vectordb.zilliz.com.cn.cn')
    expect(repaired.transformed).toBe('https://in03-***.ali-cn-hangzhou.vectordb.zilliz.com.cn')

    const bare = normalizeDocumentText('Host: in03-***.api.aws-us-west-2.zillizcloud.com')
    expect(bare.transformed).toContain('in03-***.ali-cn-hangzhou.vectordb.zilliz.com.cn')
  })

  it('localizes api-before-region project endpoint hosts without touching the region-first family', () => {
    const output = normalizeDocumentText([
      'Host: in03-**************.api.ali-cn-hangzhou.cloud.zilliz.com:443',
      'https://in03-**************.api.gcp-us-west1.cloud.zilliz.com:443',
      'https://proj.aws-us-west-2.api.cloud.zilliz.com/v2/jobs',
      'https://api.cloud.zilliz.com',
      '"domain":"*.api.ali-cn-hangzhou.cloud.zilliz.com"',
      '"domain":"&ast;.api.ali-cn-hangzhou.cloud.zilliz.com"',
    ].join('\n'))

    expect(output.transformed).toContain('in03-**************.api.ali-cn-hangzhou.cloud.zilliz.com.cn:443')
    expect(output.transformed).toContain('https://in03-**************.api.ali-cn-hangzhou.cloud.zilliz.com.cn:443')
    // The region-first project family keeps its own rewrite.
    expect(output.transformed).toContain('https://proj.ali-cn-hangzhou.api.cloud.zilliz.com.cn/v2/jobs')
    // The control-plane host is not an id-prefixed endpoint and stays on its rule.
    expect(output.transformed).toContain('https://api.cloud.zilliz.com.cn')
    // A pure wildcard segment is a domain pattern, not a masked id.
    expect(output.transformed).toContain('"domain":"*.api.ali-cn-hangzhou.cloud.zilliz.com"')
    expect(output.transformed).toContain('"domain":"&ast;.api.ali-cn-hangzhou.cloud.zilliz.com"')

    // Already-localized hosts are idempotent: no double .cn suffix.
    const twice = normalizeDocumentText('in03-**************.api.ali-cn-hangzhou.cloud.zilliz.com.cn:443')
    expect(twice.transformed).toBe('in03-**************.api.ali-cn-hangzhou.cloud.zilliz.com.cn:443')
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

describe('whole-document text', () => {
  it('rewrites prose, inline code, and table cells but not fenced blocks', () => {
    const input = [
      '# Page',
      '',
      '正文中的 `aws-us-west-2` 应被本地化。',
      '位于 gcp-us-west1 的集群。',
      '',
      '| 类型 | Endpoint 格式 |',
      '| --- | --- |',
      '| Dedicated | `https://{cluster-id}.{region}.vectordb.zillizcloud.com:19530` |',
      '',
      '```json',
      '{"regionId":"aws-us-east-1"}',
      '```',
    ].join('\n')

    const once = transformNonFencedText(input, body => normalizeDocumentText(body).transformed)
    expect(once).toContain('正文中的 `ali-cn-hangzhou` 应被本地化。')
    expect(once).toContain('位于 ali-cn-hangzhou 的集群。')
    expect(once).toContain('`https://{cluster-id}.{region}.vectordb.zilliz.com.cn:19530`')
    // The fenced block belongs to the fenced pass, not the line pass.
    expect(once).toContain('{"regionId":"aws-us-east-1"}')
    expect(transformNonFencedText(once, body => normalizeDocumentText(body).transformed)).toBe(once)
  })

  it('reports non-fenced lines with 1-based line numbers', () => {
    const input = ['line1', '```', 'code', '```', 'line5'].join('\n')
    expect(extractNonFencedLines(input)).toEqual([
      { line: 1, text: 'line1' },
      { line: 5, text: 'line5' },
    ])
  })

  it('localizes standalone Global region ids outside arrays', () => {
    const input = [
      '在 gcp-us-west1 创建一个集群。',
      '/v2/projects/proj-xxx/regions/aws-us-east-1',
      '{"data": ["aws-us-west-2"]}',
      '"regions": ["ali-cn-hangzhou", "aws-cn-northwest-1"]',
    ].join('\n')

    const result = normalizeDocumentText(input)
    expect(result.transformed).toContain('在 ali-cn-hangzhou 创建一个集群。')
    expect(result.transformed).toContain('/v2/projects/proj-xxx/regions/ali-cn-hangzhou')
    expect(result.transformed).toContain('{"data": ["ali-cn-hangzhou"]}')
    expect(result.transformed).toContain('"regions": ["ali-cn-hangzhou", "aws-cn-northwest-1"]')
    expect(result.appliedRuleIds).toContain('zh-cn-bare-region')
  })

  it('leaves bare Global region ids alone unless bareRegions is enabled', () => {
    const input = '在 gcp-us-west1 创建一个集群。'
    expect(normalize(input).transformed).toBe(input)
  })
})

describe('region arrays', () => {
  it('maps a multi-region list to successive valid Chinese regions', () => {
    const input = '"regions": ["aws-us-west-2", "gcp-us-west1"]'
    expect(localizeZhCnRegionArrays(input)).toBe('"regions": ["ali-cn-hangzhou", "ali-cn-shanghai"]')
    expect(localizeZhCnRegionArrays(localizeZhCnRegionArrays(input))).toBe(localizeZhCnRegionArrays(input))
  })

  it('continues after regions the list already keeps', () => {
    expect(localizeZhCnRegionArrays('["ali-cn-hangzhou", "gcp-us-west1"]'))
      .toBe('["ali-cn-hangzhou", "ali-cn-shanghai"]')
    expect(localizeZhCnRegionArrays('["ali-cn-hangzhou", "aws-cn-northwest-1"]'))
      .toBe('["ali-cn-hangzhou", "aws-cn-northwest-1"]')
  })

  it('handles a pretty-printed array without touching other content', () => {
    const input = '"regionIds": [\n    "aws-us-east-1"\n  ],\n"note": "keep"'
    expect(localizeZhCnRegionArrays(input)).toBe('"regionIds": [\n    "ali-cn-hangzhou"\n  ],\n"note": "keep"')
  })

  it('wraps after the four valid regions', () => {
    const input = '["aws-us-east-1", "aws-us-west-2", "gcp-us-west1", "gcp-us-central1", "azure-eastus2"]'
    expect(localizeZhCnRegionArrays(input)).toBe(
      '["ali-cn-hangzhou", "ali-cn-shanghai", "ali-cn-beijing", "ali-cn-shenzhen", "ali-cn-hangzhou"]',
    )
  })
})
