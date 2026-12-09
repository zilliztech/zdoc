// @vitest-environment node
import { describe, expect, it } from 'vitest'

import { applyZhCnReferenceCodeLocale } from '../core/code-locale.ts'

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
  '    token="YOUR_API_KEY",',
  ')',
  'placeholder_client = MilvusClient(uri=YOUR_CLUSTER_ENDPOINT)',
  'client.create_import_jobs(',
  '    url="https://api.cloud.zilliz.com",',
  '    region_id="aws-us-west-2",',
  ')',
  '```',
  '',
  '可选地域保持原样：`aws-us-west-2`、`gcp-us-west1`。',
  '',
  '```json',
  '{"regions": ["aws-us-west-2", "gcp-us-west1"], "cloudId": "aws"}',
  '```',
].join('\n')

describe('applyZhCnReferenceCodeLocale', () => {
  it('localizes endpoint hosts, console links, and region assignments across fences and prose', () => {
    const result = applyZhCnReferenceCodeLocale(sample)

    expect(result.appliedRuleIds).toEqual([
      'zh-cn-console-domain',
      'zh-cn-endpoint-hosts',
      'zh-cn-endpoint-region',
      'zh-cn-region-assignment',
    ])
    expect(result.transformed).toContain('`https://api.cloud.zilliz.com.cn`')
    expect(result.transformed).toContain('[Zilliz Cloud](https://cloud.zilliz.com.cn)')
    expect(result.transformed).toContain('inxx-xxxxxxxxxxxx.ali-cn-hangzhou.vectordb.zilliz.com.cn:19530')
    expect(result.transformed).toContain('region_id="ali-cn-hangzhou"')
    expect(result.transformed).toContain('url="https://api.cloud.zilliz.com.cn"')
  })

  it('leaves placeholders, provider assignments, bare regions, and region arrays untouched', () => {
    const result = applyZhCnReferenceCodeLocale(sample)

    expect(result.transformed).toContain('YOUR_API_KEY')
    expect(result.transformed).toContain('placeholder_client = MilvusClient(uri=YOUR_CLUSTER_ENDPOINT)')
    expect(result.transformed).toContain('"cloudId": "aws"')
    expect(result.transformed).toContain('可选地域保持原样：`aws-us-west-2`、`gcp-us-west1`。')
    expect(result.transformed).toContain('{"regions": ["aws-us-west-2", "gcp-us-west1"], "cloudId": "aws"}')
  })

  it('is idempotent', () => {
    const once = applyZhCnReferenceCodeLocale(sample)
    const twice = applyZhCnReferenceCodeLocale(once.transformed)

    expect(twice.transformed).toBe(once.transformed)
    expect(twice.appliedRuleIds).toEqual([])
  })
})