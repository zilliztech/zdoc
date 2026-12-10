// @vitest-environment node
import { readFileSync } from 'node:fs'
import { it, expect } from 'vitest'
import { guidesBaseContract } from '../../adapters/contract/suites'
import { normalizeGuidesSnapshot } from '../../adapters/guides-snapshot'
import type { GuidesSnapshot } from '../../adapters/types'

const text = readFileSync(new URL('../../fixtures/guides-base.json', import.meta.url), 'utf8')
const snapshot = JSON.parse(text) as GuidesSnapshot
guidesBaseContract('normalized Guides snapshot', snapshot, () => ({ async getRecords() { return normalizeGuidesSnapshot(text) } }))

it('normalizes real snapshot product targets, empty output arrays and case-insensitive release channels', () => {
  const records = normalizeGuidesSnapshot(JSON.stringify({ records: ['current', 'NeXt', 'retire-in-next'].map((release_channel, index) => ({
    record_id: String(index), slug: `example-${index}`, title: 'Example', placement_type: 'canonical',
    publish_targets: ['Zilliz.SaaS'], output_paths: [], release_channel,
  })) }))
  expect(records.map(record => record.release_channel)).toEqual(['CURRENT', 'NEXT', 'RETIRE-IN-NEXT'])
  expect(records.every(record => record.publish_targets[0] === 'Zilliz.SaaS')).toBe(true)
  expect(records.map(record => record.output_paths)).toEqual([{}, {}, {}])
})

it('normalizes retained publication arrays through the manual registry and rejects ambiguous paths', () => {
  const record = {record_id: 'rec', slug: 'example', placement_type: 'canonical', publish_targets: [], output_paths: [
    'content/en/guides/tutorials/development/example.md', 'content/en/byoc/tutorials/development/example.mdx',
  ]}
  expect(normalizeGuidesSnapshot(JSON.stringify({records: [record]}))[0].output_paths).toEqual({
    guides: 'tutorials/development/example.md', 'guides-byoc': 'tutorials/development/example.mdx',
  })
  for (const paths of [['content/en/guides/../escape.md'], ['content/zh-CN/guides/tutorials/example.md'],
    [...record.output_paths, 'content/en/guides/tutorials/duplicate.md'], {unknown: 'tutorials/example.md'}, {guides: '../escape.md'}]) {
    expect(() => normalizeGuidesSnapshot(JSON.stringify({records: [{...record, output_paths: paths}]}))).toThrow()
  }
})

it('accepts valid cloud-page records alongside ordinary records and rejects malformed cloud-page records', () => {
  const cloudRecord = {
    record_id: 'rec-cloud', slug: 'aws-kms', placement_type: 'canonical', release_channel: 'current',
    source_kind: 'cloud-page', doc_token: null,
    doc_link: 'https://github.com/zilliztech/zdoc/tree/master/cloud-docs/guides/pages/aws-kms',
    page_url: 'tutorials/management/cmek/aws-kms',
    cloud_page: {
      group: 'guides', page: 'aws-kms', page_url: 'tutorials/management/cmek/aws-kms',
      record: 'generated/en/manifests/cloud-pages/guides/aws-kms.json',
      inputs_sha256: 'a'.repeat(64),
    },
    publish_targets: ['zilliz.paas', 'zilliz.saas'],
    output_paths: [
      'content/en/byoc/tutorials/management/cmek/aws-kms.md',
      'content/en/guides/tutorials/management/cmek/aws-kms.md',
    ],
  }
  const records = normalizeGuidesSnapshot(JSON.stringify({records: [cloudRecord]}))
  expect(records).toEqual([{
    record_id: 'rec-cloud', slug: 'aws-kms', placement_type: 'canonical', release_channel: 'CURRENT',
    publish_targets: ['zilliz.paas', 'zilliz.saas'],
    output_paths: {
      'guides-byoc': 'tutorials/management/cmek/aws-kms.md',
      guides: 'tutorials/management/cmek/aws-kms.md',
    },
  }])
  expect(() => normalizeGuidesSnapshot(JSON.stringify({records: [{...cloudRecord, cloud_page: {...cloudRecord.cloud_page, record: 'generated/en/manifests/cloud-pages/guides/wrong.json'}}]}))).toThrow()
  expect(() => normalizeGuidesSnapshot(JSON.stringify({records: [{...cloudRecord, shared_page: {group: 'guides', page: 'aws-kms'}}]}))).toThrow()
  expect(() => normalizeGuidesSnapshot(JSON.stringify({records: [{...cloudRecord, doc_link: 'https://github.com/zilliztech/zdoc/tree/master/shared-docs/guides/pages/aws-kms'}]}))).toThrow()
  expect(() => normalizeGuidesSnapshot(JSON.stringify({records: [{...cloudRecord, source_kind: 'unknown-kind'}]}))).toThrow()
})
