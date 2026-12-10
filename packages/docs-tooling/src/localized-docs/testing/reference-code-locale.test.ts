// @vitest-environment node
import { describe, expect, it } from 'vitest'

import { applyZhCnCodeLocale } from '../core/code-locale.ts'

const sample = [
  '---',
  'title: "Data import"',
  '---',
  '',
  '正文里的 Endpoint 为 `https://api.cloud.zilliz.com`，控制台为 [Zilliz Cloud](https://cloud.zilliz.com)。',
  '',
  '```python',
  'client = MilvusClient(',
  '    uri="https://inxx-xxxxxxxxxxxx.api.gcp-us-west1.zillizcloud.com:19530",',
  '    masked="https://in03-************.api.gcp-us-west1.zillizcloud.com:19541",',
  '    masked_html="https://in01-&ast;&ast;.ali-cn-hangzhou.vectordb-uat3.zillizcloud.com:19540",',
  '    token="YOUR_API_KEY",',
  ')',
  'placeholder_client = MilvusClient(uri=YOUR_CLUSTER_ENDPOINT)',
  'client.create_import_jobs(',
  '    url="https://api.cloud.zilliz.com",',
  '    region_id="aws-us-west-2",',
  ')',
  '```',
  '',
  '可选地域：`aws-us-west-2`。',
  '',
  '```json',
  '{"regions": ["aws-us-west-2", "gcp-us-west1"], "cloudId": "aws"}',
  '```',
].join('\n')

describe('applyZhCnCodeLocale for the Chinese Reference producer', () => {
  it('localizes endpoint hosts, console links, region assignments, bare regions, and region arrays', () => {
    const result = applyZhCnCodeLocale(sample)

    expect(result.appliedRuleIds).toEqual([
      'zh-cn-bare-region',
      'zh-cn-console-domain',
      'zh-cn-endpoint-hosts',
      'zh-cn-endpoint-region',
      'zh-cn-region-array',
    ])
    expect(result.transformed).toContain('`https://api.cloud.zilliz.com.cn`')
    expect(result.transformed).toContain('[Zilliz Cloud](https://cloud.zilliz.com.cn)')
    expect(result.transformed).toContain('inxx-xxxxxxxxxxxx.ali-cn-hangzhou.vectordb.zilliz.com.cn:19530')
    expect(result.transformed).toContain('in03-************.ali-cn-hangzhou.vectordb.zilliz.com.cn:19541')
    expect(result.transformed).toContain('in01-&ast;&ast;.ali-cn-hangzhou.vectordb-uat3.zilliz.com.cn:19540')
    expect(result.transformed).not.toContain('vectordb-uat3.zillizcloud.com')
    expect(result.transformed).toContain('region_id="ali-cn-hangzhou"')
    expect(result.transformed).toContain('url="https://api.cloud.zilliz.com.cn"')
    expect(result.transformed).toContain('可选地域：`ali-cn-hangzhou`。')
    expect(result.transformed).toContain('{"regions": ["ali-cn-hangzhou", "ali-cn-shanghai"], "cloudId": "aws"}')
  })

  it('localizes an api-before-region project endpoint in a Python comment-shaped sample output', () => {
    // Mirrors Connections-get_connection_addr: the Python SDK documents project
    // endpoints with the api segment before the region slot, and the sample
    // output sits in a `# {'address': ...}` comment rather than a string.
    const page = [
      '---',
      'title: "get_connection_addr"',
      '---',
      '',
      '## 示例\\{#examples}',
      '',
      '```python',
      'from pymilvus import connections',
      '',
      'connections.get_connection_addr(alias="default")',
      '',
      '# Output',
      "# {'address': 'in03-**************.api.gcp-us-west1.cloud.zilliz.com:443', 'user': ''}",
      '```',
      '',
    ].join('\n')

    const once = applyZhCnCodeLocale(page)
    expect(once.transformed).toContain("# {'address': 'in03-**************.api.ali-cn-hangzhou.cloud.zilliz.com.cn:443', 'user': ''}")
    expect(once.appliedRuleIds).toContain('zh-cn-bare-endpoint-hosts')

    const twice = applyZhCnCodeLocale(once.transformed)
    expect(twice.transformed).toBe(once.transformed)
    expect(twice.appliedRuleIds).toEqual([])
  })

  it('leaves endpoint placeholders and provider assignments untouched', () => {
    const result = applyZhCnCodeLocale(sample)

    expect(result.transformed).toContain('YOUR_API_KEY')
    expect(result.transformed).toContain('placeholder_client = MilvusClient(uri=YOUR_CLUSTER_ENDPOINT)')
    expect(result.transformed).toContain('"cloudId": "aws"')
  })

  it('is idempotent', () => {
    const once = applyZhCnCodeLocale(sample)
    const twice = applyZhCnCodeLocale(once.transformed)

    expect(twice.transformed).toBe(once.transformed)
    expect(twice.appliedRuleIds).toEqual([])
  })
})