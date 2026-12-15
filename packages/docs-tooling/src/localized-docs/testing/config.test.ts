// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  mergeVariables,
  parseLocalizedPageConfig,
  parseLocalizedVariables,
  resolvePageLifecycleState,
  validatePageId,
} from '../core/config.ts'

describe('validatePageId', () => {
  it('accepts lowercase hyphenated slugs', () => {
    expect(validatePageId('delete-entities')).toEqual({ pageId: 'delete-entities' })
    expect(validatePageId('get-and-scalar-query-v2')).toEqual({ pageId: 'get-and-scalar-query-v2' })
    expect(validatePageId('a')).toEqual({ pageId: 'a' })
  })

  it.each([
    'active',
    '',
    '.',
    '..',
    '../escape',
    'foo/bar',
    'foo\\bar',
    'Delete_Entities',
    'delete--entities',
    '-leading',
    'trailing-',
  ])('rejects invalid or reserved page ID %j', badId => {
    const res = validatePageId(badId)
    expect('errors' in res).toBe(true)
    if ('errors' in res) {
      expect(res.errors[0].code).toBe('CONFIG_PAGE_ID_INVALID')
    }
  })
})

describe('parseLocalizedVariables & mergeVariables', () => {
  it('parses valid Variables.json and rejects malformed JSON or case collisions', () => {
    const ok = parseLocalizedVariables('{"product_name":"Zilliz Cloud","region":"cn-hangzhou"}')
    expect('variables' in ok).toBe(true)

    const badJson = parseLocalizedVariables('{invalid')
    expect('errors' in badJson && badJson.errors[0].code).toBe('CONFIG_SYNTAX_INVALID')

    const nonObject = parseLocalizedVariables('["a"]')
    expect('errors' in nonObject && nonObject.errors[0].code).toBe('CONFIG_VARIABLES_INVALID')

    const collision = parseLocalizedVariables('{"region":"cn","Region":"us"}')
    expect('errors' in collision && collision.errors[0].code).toBe('CONFIG_VARIABLES_INVALID')
  })

  it('merges page-level variables over group variables including case-folded overrides', () => {
    const merged = mergeVariables(
      { product_name: 'Zilliz Cloud', Region: 'cn-shanghai' },
      { region: 'cn-hangzhou', cluster_tier: 'Enterprise' },
    )
    expect(merged).toEqual({
      variables: {
        product_name: 'Zilliz Cloud',
        region: 'cn-hangzhou',
        cluster_tier: 'Enterprise',
      },
    })
  })
})

describe('parseLocalizedPageConfig', () => {
  it('accepts incremental, manual, and paused modes', () => {
    const incremental = parseLocalizedPageConfig(
      'delete-entities',
      `schema_version: 1
mode: incremental
en_source:
  manual: guides
  shared_page: delete-entities
sync_policy: independent
variables:
  region: cn-hangzhou
`,
    )
    expect('config' in incremental).toBe(true)

    const manual = parseLocalizedPageConfig(
      'region-and-network',
      `schema_version: 1
mode: manual
en_source:
  manual: guides
  shared_page: region-and-network
notify_on_en_change: true
`,
    )
    expect('config' in manual).toBe(true)

    const paused = parseLocalizedPageConfig(
      'global-only-feature',
      `schema_version: 1
mode: paused
en_source:
  manual: guides
  shared_page: global-only-feature
pause_reason: "中国站暂未上线该能力"
follow_up: "@zilliztech/docs-team"
`,
    )
    expect('config' in paused).toBe(true)
  })

  it('explicitly rejects legacy owner and feishu_record_id fields', () => {
    const withOwner = parseLocalizedPageConfig(
      'delete-entities',
      `schema_version: 1
mode: incremental
en_source:
  manual: guides
  shared_page: delete-entities
owner: "@alice"
`,
    )
    expect('errors' in withOwner).toBe(true)
    if ('errors' in withOwner) {
      expect(withOwner.errors.map(e => e.code)).toContain('CONFIG_LEGACY_FIELD_FORBIDDEN')
      expect(withOwner.errors[0].message).toContain('owner')
    }

    const withRecordId = parseLocalizedPageConfig(
      'delete-entities',
      `schema_version: 1
mode: incremental
en_source:
  manual: guides
  shared_page: delete-entities
feishu_record_id: rec123456
`,
    )
    expect('errors' in withRecordId).toBe(true)
    if ('errors' in withRecordId) {
      expect(withRecordId.errors.map(e => e.code)).toContain('CONFIG_LEGACY_FIELD_FORBIDDEN')
      expect(withRecordId.errors[0].message).toContain('feishu_record_id')
    }
  })

  it('rejects invalid fields, wrong en_source manual, pause fields on non-paused modes, and non-scalar variables', () => {
    const badManual = parseLocalizedPageConfig(
      'delete-entities',
      `schema_version: 1
mode: incremental
en_source:
  manual: reference
  shared_page: delete-entities
`,
    )
    expect('errors' in badManual).toBe(true)

    const badPauseField = parseLocalizedPageConfig(
      'delete-entities',
      `schema_version: 1
mode: incremental
en_source:
  manual: guides
  shared_page: delete-entities
follow_up: "@zilliztech/docs-team"
`,
    )
    expect('errors' in badPauseField).toBe(true)

    const badVarValue = parseLocalizedPageConfig(
      'delete-entities',
      `schema_version: 1
mode: incremental
en_source:
  manual: guides
  shared_page: delete-entities
variables:
  nested:
    a: b
`,
    )
    expect('errors' in badVarValue).toBe(true)
    if ('errors' in badVarValue) {
      expect(badVarValue.errors[0].code).toBe('CONFIG_VARIABLES_INVALID')
    }

    const badSharedPage = parseLocalizedPageConfig(
      'delete-entities',
      `schema_version: 1
mode: incremental
en_source:
  manual: guides
  shared_page: active
`,
    )
    expect('errors' in badSharedPage).toBe(true)
  })

  it('supports cloud_page, omitted/guides-byoc manual, zh_only, publish, metadata.beta, and bilingual_sync contracts', () => {
    const cloudPage = parseLocalizedPageConfig(
      'billing-overview',
      `schema_version: 1
mode: incremental
en_source:
  cloud_page: billing-overview
publish:
  - manual: guides
    path: tutorials/management/billing/billing-overview
  - manual: guides-byoc
    path: tutorials/management/billing/billing-overview
metadata:
  beta: PUBLIC
bilingual_sync: true
sync_policy: bilingual_sync
`,
    )
    expect('config' in cloudPage).toBe(true)
    if ('config' in cloudPage) {
      expect(cloudPage.config.en_source?.manual).toBe('guides')
      expect(cloudPage.config.en_source?.cloud_page).toBe('billing-overview')
      expect(cloudPage.config.publish).toHaveLength(2)
      expect(cloudPage.config.metadata?.beta).toBe('PUBLIC')
      expect(cloudPage.config.bilingual_sync).toBe(true)
    }

    const byocSource = parseLocalizedPageConfig(
      'byoc-only',
      `schema_version: 1
mode: manual
en_source:
  manual: guides-byoc
  cloud_page: byoc-only
bilingual_sync: false
`,
    )
    expect('config' in byocSource).toBe(true)

    const zhOnly = parseLocalizedPageConfig(
      'aliyun-marketplace',
      `schema_version: 1
mode: zh_only
publish:
  - manual: guides
    path: tutorials/management/billing/aliyun-marketplace
metadata:
  beta: false
`,
    )
    expect('config' in zhOnly).toBe(true)
    if ('config' in zhOnly) {
      expect(zhOnly.config.metadata?.beta).toBe('FALSE')
    }

    const zhOnlyWithEnSource = parseLocalizedPageConfig(
      'aliyun-marketplace',
      `schema_version: 1
mode: zh_only
en_source:
  shared_page: aliyun-marketplace
`,
    )
    expect('errors' in zhOnlyWithEnSource && zhOnlyWithEnSource.errors.some(e => e.code === 'CONFIG_FIELD_INVALID')).toBe(true)

    const bothEnSources = parseLocalizedPageConfig(
      'both',
      `schema_version: 1
mode: incremental
en_source:
  shared_page: both
  cloud_page: both
`,
    )
    expect('errors' in bothEnSources && bothEnSources.errors.some(e => e.code === 'CONFIG_FIELD_INVALID')).toBe(true)

    const neitherEnSource = parseLocalizedPageConfig(
      'neither',
      `schema_version: 1
mode: incremental
en_source:
  manual: guides
`,
    )
    expect('errors' in neitherEnSource && neitherEnSource.errors.some(e => e.code === 'CONFIG_FIELD_INVALID')).toBe(true)

    const conflictingSync = parseLocalizedPageConfig(
      'conflict-sync',
      `schema_version: 1
mode: incremental
en_source:
  shared_page: conflict-sync
bilingual_sync: true
sync_policy: independent
`,
    )
    expect('errors' in conflictingSync && conflictingSync.errors.some(e => e.code === 'CONFIG_FIELD_INVALID')).toBe(true)

    const byocBeta = parseLocalizedPageConfig(
      'bad-beta',
      `schema_version: 1
mode: zh_only
metadata:
  beta: BYOC
`,
    )
    expect('errors' in byocBeta && byocBeta.errors.some(e => e.code === 'CONFIG_FIELD_INVALID')).toBe(true)

    const dupPublish = parseLocalizedPageConfig(
      'dup-publish',
      `schema_version: 1
mode: zh_only
publish:
  - manual: guides
    path: tutorials/a
  - manual: guides
    path: tutorials/b
`,
    )
    expect('errors' in dupPublish && dupPublish.errors.some(e => e.code === 'CONFIG_FIELD_INVALID')).toBe(true)
  })

  it('validates optional metadata.displayed_sidebar against supported guides sidebars', () => {
    for (const sidebar of ['default', 'releasesSidebar'] as const) {
      const parsed = parseLocalizedPageConfig(
        'release-notes-2612',
        `schema_version: 1
mode: incremental
en_source:
  manual: guides
  cloud_page: release-notes-2612
metadata:
  displayed_sidebar: ${sidebar}
`,
      )
      expect('config' in parsed, sidebar).toBe(true)
      if ('config' in parsed) {
        expect(parsed.config.metadata?.displayed_sidebar).toBe(sidebar)
      }
    }

    for (const invalid of ['releaseSidebar', '""', '123', 'true']) {
      const parsed = parseLocalizedPageConfig(
        'release-notes-2612',
        `schema_version: 1
mode: incremental
en_source:
  manual: guides
  cloud_page: release-notes-2612
metadata:
  displayed_sidebar: ${invalid}
`,
      )
      expect('errors' in parsed, invalid).toBe(true)
      if ('errors' in parsed) {
        expect(parsed.errors.some(e => e.code === 'CONFIG_FIELD_INVALID')).toBe(true)
      }
    }
  })
})

describe('resolvePageLifecycleState', () => {
  it('distinguishes pending-initial-translation from baseline-missing-error strictly', () => {
    expect(resolvePageLifecycleState('incremental', false, false)).toBe('pending-initial-translation')
    expect(resolvePageLifecycleState('incremental', true, false)).toBe('baseline-missing-error')
    expect(resolvePageLifecycleState('incremental', false, true)).toBe('source-missing-error')
    expect(resolvePageLifecycleState('incremental', true, true)).toBe('ready')

    expect(resolvePageLifecycleState('manual', false, false)).toBe('source-missing-error')
    expect(resolvePageLifecycleState('manual', true, false)).toBe('baseline-missing-error')
    expect(resolvePageLifecycleState('manual', false, true)).toBe('source-missing-error')
    expect(resolvePageLifecycleState('manual', true, true)).toBe('ready')

    expect(resolvePageLifecycleState('paused', false, false)).toBe('paused')
    expect(resolvePageLifecycleState('paused', true, false)).toBe('baseline-missing-error')
    expect(resolvePageLifecycleState('paused', false, true)).toBe('source-missing-error')
    expect(resolvePageLifecycleState('paused', true, true)).toBe('ready')

    expect(resolvePageLifecycleState('zh_only', true, false)).toBe('zh-only-ready')
    expect(resolvePageLifecycleState('zh_only', false, false)).toBe('source-missing-error')
  })
})
