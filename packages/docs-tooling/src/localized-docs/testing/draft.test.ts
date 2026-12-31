// @vitest-environment node
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import type { ReviewUnit } from '../core/semantic-review.ts'
import * as diffEngine from '../core/diff.ts'
import { cloudReceiptPath } from '../../cloud-docs/core/receipt.ts'
import { runDraft } from '../commands/draft.ts'
import { loadLocalizedContractSupport } from '../adapters/contract.ts'
import { unsubstantiatedFixes } from '../core/review-state.ts'
import { inspectExamples } from '../adapters/example-review.ts'
import { FakeDraftLlmProvider, createDraftLlmProvider, OpenAiCompatibleDraftLlmProvider } from '../adapters/llm.ts'
import { buildPrBodyInputFromDraftResult, projectChannelPreview, renderPrBody } from '../core/pr-body.ts'
import {
  executeDraftEngine,
  maskProtectedTokensForLlm,
  restoreProtectedTokensFromLlm,
  type DraftLlmRequest,
  type DraftLlmProvider,
  type VerifiedEnSnapshot,
} from '../core/draft.ts'
import { buildBaselineSections, computeChannelDigests, parseStructuredDocument } from '../core/sections.ts'
import { stripEnShell } from '../core/strip-en.ts'
import type { BaselineJson, PageConfig } from '../core/types.ts'
import { sha256Hex } from '../core/types.ts'

const repoRoot = path.resolve(import.meta.dirname, '../../../../..')

function makeEnSnapshot(rawMdx: string, sharedPage = 'delete-entities', devCommit = '1'.repeat(40)): VerifiedEnSnapshot {
  const stripped = stripEnShell(rawMdx)
  if ('errors' in stripped) throw new Error(`stripEnShell failed: ${stripped.errors[0].message}`)
  return {
    rawMdx,
    stripped,
    provenance: {
      manual: 'guides',
      sharedPage,
      devCommit,
      enPath: `content/en/guides/${sharedPage}.md`,
      manifestPath: `generated/en/manifests/shared-pages/guides/${sharedPage}.json`,
      fileSha256: sha256Hex(rawMdx),
      channels: computeChannelDigests(stripped.body),
      receiptChannel: null,
      provenanceMode: 'file-direct',
      verified: true,
      verificationErrors: [],
    },
  }
}

function makeBaseline(pageId: string, baseEn: VerifiedEnSnapshot, zhSourceMd: string, lastNotified: string | null = null): BaselineJson {
  const enDoc = parseStructuredDocument({ kind: 'en', text: baseEn.stripped.body, isAlreadyStripped: true })
  const zhDoc = parseStructuredDocument({ kind: 'zh', text: zhSourceMd })
  if (!('doc' in enDoc) || !('doc' in zhDoc)) throw new Error('parse failed')
  return {
    schema_version: 1,
    page_id: pageId,
    en_baseline: {
      manual: 'guides',
      shared_page: pageId,
      dev_commit: baseEn.provenance.devCommit,
      en_path: baseEn.provenance.enPath,
      manifest_path: baseEn.provenance.manifestPath,
      file_sha256: baseEn.provenance.fileSha256,
      channels: {
        current_sha256: baseEn.provenance.channels.currentSha256,
        next_sha256: baseEn.provenance.channels.nextSha256,
      },
    },
    zh_reviewed: {
      source_sha256: sha256Hex(zhSourceMd),
      reviewed_pr: 42,
      updated_at: '2026-11-26T08:00:00Z',
    },
    last_notified_en_sha: lastNotified,
    sections: buildBaselineSections(enDoc.doc, zhDoc.doc),
  }
}

const incrementalConfig: PageConfig = {
  schema_version: 1,
  mode: 'incremental',
  en_source: { manual: 'guides', shared_page: 'delete-entities' },
  sync_policy: 'independent',
}

describe('localized-docs core/draft & adapters/contract & adapters/llm', () => {
  async function draftChange(before: string, after: string, sourceMdText: string, provider?: DraftLlmProvider,
    setup?: (baseline: BaselineJson) => void) {
    const baseEn = makeEnSnapshot(before)
    const baseline = makeBaseline('delete-entities', baseEn, sourceMdText)
    setup?.(baseline)
    const units: string[] = []
    const result = await executeDraftEngine({
      pageId: 'delete-entities', pageConfig: incrementalConfig,
      curZh: { hasSourceMd: true, sourceMdText, hasBaselineJson: true, baseline, lifecycleState: 'ready' },
      baseEn, newEn: makeEnSnapshot(after, 'delete-entities', '2'.repeat(40)),
      inspectExamples,
      llmProvider: provider ?? new FakeDraftLlmProvider({ responder: unit => {
        units.push(unit.sectionAnchor)
        return unit.maskedEnText
      } }),
      contractSupport: loadLocalizedContractSupport({ repositoryRoot: repoRoot }),
    })
    if (result.status !== 'drafted') throw new Error(JSON.stringify(result))
    return { result, units, body: renderPrBody(buildPrBodyInputFromDraftResult(result)) }
  }

  const tab = (call: string) => ['<Tabs>', '<TabItem value="python">', '```python\n' + call + '\n```', '</TabItem>', '</Tabs>'].join('\n\n')
  const split = (a: string, b: string) => ['<NextChannel action="exclude">', tab(a), '</NextChannel>',
    '<NextChannel action="include">', tab(b), '</NextChannel>'].join('\n\n')
  const oldExamples = ['# Demo', tab('add(1)'), 'Tip', tab('index(1)')].join('\n\n') + '\n'
  const localExamples = oldExamples.replace('Tip', '人工提示').replace('index(1)', 'index(local)')
  const newExamples = ['# Demo', split('add(1)', 'add(2)'), 'Tip', split('index(1)', 'index(2)')].join('\n\n') + '\n'

  describe('independent channel splits', () => {
    const table = (value: string) => '| Item | Value |\n| --- | --- |\n| A | ' + value + ' |'
    const pair = (current: string, next: string) => [
      '<NextChannel action="exclude">', current, '</NextChannel>',
      '<NextChannel action="include">', next, '</NextChannel>',
    ].join('\n\n')
    const title = '# Demo\n\n## Rules\\{#rules}\n\n'

    it.each([
      ['append', 'Intro.\n\n' + table('old') + '\n\nExtra.'],
      ['table edit', 'Intro.\n\n' + table('updated')],
      ['intro edit', 'Changed.\n\n' + table('old')],
    ])('retains an unmatched Chinese split on a shared English %s', async (_, next) => {
      const before = title + 'Intro.\n\n' + table('old')
      const local = title + pair(table('旧版'), table('新版')) + '\n'
      const { result, units } = await draftChange(before, title + next, local)
      expect(result.candidateSourceMd).toBe(local)
      expect(units).toEqual([])
      expect(result.todos).toMatchObject([{ sectionAnchor: 'rules', review: { origin: 'rule', verdict: 'uncertain' } }])
      for (const channel of ['current', 'next'] as const) {
        const view = projectChannelPreview(result.candidateSourceMd, channel)
        expect(view.match(/\| Item \| Value \|/g)).toHaveLength(1)
        expect(view).toContain(channel === 'current' ? '旧版' : '新版')
      }
    })

    it('does not flag unchanged local splits when a separate gap in the same section changes', async () => {
      const before = title + table('old') + '\n\n' + tab('run()') + '\n\nTail.'
      const local = title + pair(table('旧版'), table('新版')) + '\n\n' + tab('run()') + '\n\n结尾。\n'
      const { result, units } = await draftChange(before, before.replace('Tail.', 'Updated.'), local)
      expect(result.candidateSourceMd).toBe(local.replace('结尾。', 'Updated.'))
      expect(units).toEqual(['rules'])
      expect(result.todos).toEqual([])
    })

    it.each([true, false])('keeps a pre-existing local split when English catches up (edited=%s)', async edited => {
      const before = title + 'Intro.\n\n' + table('old')
      const after = title + 'Intro.\n\n' + pair(table('old'), table('new'))
      const local = title + pair(table('旧版'), table('新版')) + '\n'
      const { result, units } = await draftChange(before, after, local, undefined, baseline => {
        if (edited) baseline.sections.find(s => s.anchor === 'rules')!.zh_sha256 = '0'.repeat(64)
      })
      expect(units).toEqual([])
      expect(result.candidateSourceMd).toBe(local)
      expect(result.updatedBaseline.review_state?.items).toContainEqual(expect.objectContaining({
        section: 'rules', origin: 'rule', verdict: 'uncertain',
      }))
      for (const channel of ['current', 'next'] as const) {
        const view = projectChannelPreview(result.candidateSourceMd, channel)
        expect(view.match(/\| Item \| Value \|/g)).toHaveLength(1)
        expect(view).toContain(channel === 'current' ? '旧版' : '新版')
      }
    })

    it('protects independently split paragraphs and still translates a separate section', async () => {
      const before = title + 'Intro.\n\nOld.\n\n## End\\{#end}\n\nOriginal.'
      const after = before.replace('Old.', pair('Old.', 'New.')).replace('Original.', 'Updated.')
      const local = title + pair('旧版', '新版') + '\n\n## 末尾\\{#end}\n\n原文。'
      const { result, units } = await draftChange(before, after, local)
      expect(units).toEqual(['end'])
      expect(result.candidateSourceMd).toContain(pair('旧版', '新版'))
      expect(result.candidateSourceMd).toContain('Updated.')
    })

    it('updates only the changed table when both languages already have the same boundaries', async () => {
      const before = title + pair(table('old'), table('next'))
      const after = title + pair(table('old'), table('changed'))
      const { result, units } = await draftChange(before, after, title + pair(table('旧版'), table('新版')))
      expect(units).toEqual(['rules'])
      expect(projectChannelPreview(result.candidateSourceMd, 'current')).toContain(table('旧版'))
      expect(projectChannelPreview(result.candidateSourceMd, 'next')).toContain(table('changed'))
      expect(result.todos).toEqual([])
    })

    it('creates the English split for a shared Chinese table and preserves its current text', async () => {
      const { result } = await draftChange(title + table('old'), title + pair(table('old'), table('new')), title + table('本地'))
      expect(projectChannelPreview(result.candidateSourceMd, 'current')).toContain(table('本地'))
      expect(projectChannelPreview(result.candidateSourceMd, 'next')).toContain(table('new'))
    })
  })

  it('keeps the switch around an example when the Chinese summary omits its trailing prose', async () => {
    const before = ['# Demo', tab('add(1)'), 'Details omitted locally.'].join('\n\n')
    const after = ['# Demo', '<NextChannel action="exclude">', tab('add(1)'), 'Details omitted locally.',
      '</NextChannel>', '<NextChannel action="include">', tab('add(2)'), '</NextChannel>'].join('\n\n')
    const { result } = await draftChange(before, after, '# 示例\n\n' + tab('add(local)'))
    expect(projectChannelPreview(result.candidateSourceMd, 'current')).toContain('add(local)')
    expect(projectChannelPreview(result.candidateSourceMd, 'next')).not.toContain('add(local)')
    expect(projectChannelPreview(result.candidateSourceMd, 'next')).toContain('add(2)')
  })

  it('keeps a new Next heading with its opener when the preceding section is unmapped', async () => {
    const before = '# Demo\n\n## Old\\{#old}\n\nDetail.'
    const after = before + '\n\n<NextChannel action="include">\n\n## New\\{#new}\n\nDetails.\n\n</NextChannel>'
    const { result } = await draftChange(before, after, '# 示例\n\n## 原有内容\\{#legacy}\n\n人工提示。')
    expect(projectChannelPreview(result.candidateSourceMd, 'current')).not.toContain('{#new}')
    expect(projectChannelPreview(result.candidateSourceMd, 'next')).toContain('{#new}')
    expect(result.candidateSourceMd).toContain('人工提示。')
  })

  it('pins unchanged shared examples around an inserted Next-only Tabs group', async () => {
    const intro = '# Demo\n\n' + tab('add(1)')
    const tail = '\n\nMore.\n\n' + tab('index(1)')
    const next = ['<NextChannel action="include">', 'More.', tab('add(2)'), 'New.', '</NextChannel>'].join('\n\n')
    const { result } = await draftChange(intro + tail, intro + '\n\n' + next + tail, intro + tail.replace('More.', '中文说明。'))
    expect(projectChannelPreview(result.candidateSourceMd, 'current')).not.toContain('add(2)')
    expect(projectChannelPreview(result.candidateSourceMd, 'next')).toContain('add(2)')
    expect(result.candidateSourceMd).toContain('中文说明。')
  })

  it('does not duplicate the next explicit heading id or discard a local alias across an inserted section', async () => {
    const alias = '<a id="target"></a>'
    const tail = alias + '\n\n## Target\\{#target}\n\nBody.'
    const before = '# Demo\n\n' + tail
    const after = '# Demo\n\n<NextChannel action="include">\n\n## New\\{#new}\n\nText.\n\n</NextChannel>\n\n' + tail
    const { result } = await draftChange(before, after, before.replace(alias, '<a id="legacy"></a>'))
    expect(result.candidateSourceMd).not.toContain(alias)
    expect(result.candidateSourceMd).toContain('<a id="legacy"></a>')
    expect(result.candidateSourceMd).toContain('{#target}')
  })

  it('keeps shared code inside its tabs after a Next-only heading splits the old section', async () => {
    const old = '## Old\\{#old}\n\nCurrent.'
    const before = ['# Demo', old, tab('query()')].join('\n\n')
    const after = ['# Demo', '<NextChannel action="exclude">', old, '</NextChannel>',
      '<NextChannel action="include">', '<a id="old"></a>', '## New\\{#new}', 'Next.', '</NextChannel>', tab('query()')].join('\n\n')
    const { result } = await draftChange(before, after, before.replace('query()', 'localQuery()'))
    for (const channel of ['current', 'next'] as const) {
      const view = projectChannelPreview(result.candidateSourceMd, channel)
      expect(view).toContain(channel === 'current' ? '## Old' : '## New')
      expect(view).toContain(tab('localQuery()'))
      expect(view.match(/<Tabs>/g)).toHaveLength(1)
    }
    expect(projectChannelPreview(result.candidateSourceMd, 'next')).toContain('<a id="old"></a>')
    expect(result.updatedBaseline.sections.find(s => s.anchor === 'old')?.code_blocks).toHaveLength(0)
    expect(result.updatedBaseline.sections.find(s => s.anchor === 'new')?.code_blocks).toHaveLength(1)
  })

  it('leaves existing heading IDs and omitted sections alone for explicit slug-only changes', async () => {
    const before = '# Demo\n\n## Title\n\nText.\n\n## Omitted\n\nRegional details.'
    const after = before.replace('Title', 'Title\\{#title}').replace('Omitted', 'Omitted\\{#omitted}')
    const baseEn = makeEnSnapshot(before)
    const sourceMdText = '# 示例\n\n## 标题\\{#title}\n\n说明。'
    const draft = vi.fn(async () => { throw new Error('unexpected draft') })
    const result = await executeDraftEngine({
      pageId: 'delete-entities', pageConfig: incrementalConfig,
      curZh: { hasSourceMd: true, sourceMdText, hasBaselineJson: true,
        baseline: makeBaseline('delete-entities', baseEn, sourceMdText), lifecycleState: 'ready' },
      baseEn, newEn: makeEnSnapshot(after, 'delete-entities', '2'.repeat(40)),
      llmProvider: { name: 'offline', draft },
      contractSupport: loadLocalizedContractSupport({ repositoryRoot: repoRoot }),
    })
    expect(draft).not.toHaveBeenCalled()
    expect(result.status).toBe('skipped')
  })

  it('preserves a differently ordered SDK tab set when only one Next sample changes', async () => {
    const tabs = (...langs: string[]) => ['<Tabs>', ...langs.flatMap(lang => [
      '<TabItem value="' + lang + '">', '```' + lang + '\n' + lang + '()\n```', '</TabItem>',
    ]), '</Tabs>'].join('\n\n')
    const english = tabs('python', 'go', 'rust', 'java')
    const local = tabs('python', 'java', 'go').replace('java()', 'custom()')
    const after = ['# Demo', '<NextChannel action="exclude">', english, '</NextChannel>',
      '<NextChannel action="include">', english.replace('go()', 'update()'), '</NextChannel>'].join('\n\n')
    const { result } = await draftChange('# Demo\n\n' + english, after, '# 示例\n\n' + local)
    expect(projectChannelPreview(result.candidateSourceMd, 'current')).toContain(local)
    expect(projectChannelPreview(result.candidateSourceMd, 'next')).toContain('update()')
    expect(result.candidateSourceMd).not.toContain('rust()')
  })

  it('preserves localized chapter order when a different section gains a Next example', async () => {
    const sections = ['## A\\{#a}', '## B\\{#b}']
    const before = ['# Demo', ...sections, '## C\\{#c}', 'Rule.'].join('\n\n')
    const local = ['# Demo', ...sections.reverse(), '## C\\{#c}', '说明。'].join('\n\n')
    const { result } = await draftChange(before, before + '\n\n<NextChannel action="include">\n\nNew.\n\n</NextChannel>', local)
    expect(result.candidateSourceMd.indexOf('{#b}')).toBeLessThan(result.candidateSourceMd.indexOf('{#a}'))
  })

  it('carries Next intro across an unmapped heading without importing the original shared tail twice', async () => {
    const before = '# Demo\n\n## Original\\{#old}\n\nEnd.'
    const after = ['# Demo', '<NextChannel action="exclude">', '## Original\\{#old}', '</NextChannel>',
      '<NextChannel action="include">', 'Introduction.', '## New\\{#new}', 'New text.', '</NextChannel>', 'End.'].join('\n\n')
    const { result } = await draftChange(before, after, '# 示例\n\n## 原文\\{#legacy}\n\n结尾。')
    const text = result.candidateSourceMd
    expect(text).not.toContain('End.')
    expect(text.indexOf('结尾。')).toBeLessThan(text.indexOf('Introduction.'))
    expect(projectChannelPreview(text, 'next')).toContain('Introduction.')
    expect(projectChannelPreview(text, 'current')).not.toContain('Introduction.')
    expect(result.todos.some(item => item.kind === 'heading-rename')).toBe(true)
  })

  it('blocks a duplicate element ID even when the heading is in a different section', async () => {
    const before = '# Demo\n\n## Name\\{#name}\n\nDetails.'
    const after = before + '\n\n## Other\\{#other}\n\n<a id="name"></a>'
    await expect(draftChange(before, after, before)).rejects.toThrow(/Duplicate anchor/)
  })

  it('rejects repeated explicit heading IDs on one line and empty SDK tabs', async () => {
    const before = '# Demo\n\nText.'
    await expect(draftChange(before, before + '\n\n## Name\\{#name}\\{#name}', before))
      .rejects.toThrow(/Multiple anchor IDs/)
    const empty = '<Tabs>\n<TabItem value="python">\n\n</TabItem>\n</Tabs>'
    await expect(draftChange(before, before + '\n\n' + empty, before)).rejects.toThrow(/Empty TabItem/)
  })

  describe('incremental lists', () => {
    const title = '# Demo\n\n## Rules\\{#rules}\n\n'
    const en = title + '1. Check.\n\n1. [Help](https://global.example)\n'
    const zh = title + '1. 检查。\n\n1. [工单](https://cn.example)\n'

    it('drafts just the changed item and keeps loose spacing and the local support entry', async () => {
      const sent: string[] = []
      const { result } = await draftChange(en, en.replace('Check.', 'Retry.'), zh,
        new FakeDraftLlmProvider({ responder: unit => { sent.push(unit.maskedEnText); return unit.maskedEnText } }))
      expect(sent).toEqual(['Retry.'])
      expect(result.candidateSourceMd).toBe(zh.replace('检查。', 'Retry.'))
    })

    it('protects the reviewed destination when the label changes without changing the English receipt', async () => {
      const after = en.replace('Help', 'Contact support')
      const { result } = await draftChange(en, after, zh)
      expect(result.candidateSourceMd).toBe(zh.replace('工单', 'Contact support'))
      expect(result.updatedBaseline.en_baseline.file_sha256).toBe(sha256Hex(after))
      expect(result.todos).toEqual([])
    })

    it('updates a real English link change when the previous destination was shared', async () => {
      const shared = zh.replace('cn.example', 'global.example')
      const { result } = await draftChange(en, en.replace('global.example', 'new.example'), shared)
      expect(result.candidateSourceMd).toBe(shared.replace('工单', 'Help').replace('global.example', 'new.example'))
      expect(result.todos).toEqual([])
    })

    it('preserves unchanged neighbors of a new item in a tight list', async () => {
      const { result, units } = await draftChange(title + '- A\n- B', title + '- A\n- New\n- B', title + '- 甲\n- 乙')
      expect(result.candidateSourceMd).toBe(title + '- 甲\n- New\n- 乙\n')
      expect(units).toEqual(['rules'])
    })

    it('retains the hierarchy, drafting only the nested body', async () => {
      const old = title + '1. Pay\n    1. Trial\n    2. Confirm'
      const local = title + '1. 支付\n    1. 试用\n    2. 确认'
      const { result } = await draftChange(old, old.replace('Trial', 'Updated'), local,
        new FakeDraftLlmProvider({ responder: () => '最新说明' }))
      expect(result.candidateSourceMd).toBe(local.replace('试用', '最新说明') + '\n')
    })

    it('rejects a missing protected link instead of accepting a free-form replacement', async () => {
      await expect(draftChange(en, en.replace('Help', 'Support'), zh,
        new FakeDraftLlmProvider({ responder: () => '[工单](https://cn.example)' })))
        .rejects.toThrow(/llm-gate-rejected/)
    })

    it('keeps a conflicting list but drafts a separate paragraph in the section', async () => {
      const before = title + 'Intro.\n\n- Cards\n- Trial'
      const after = title + 'Updated.\n\n- Cards\n- Trial extended'
      const local = title + '简介。\n\n- 试用\n'
      const { result, units } = await draftChange(before, after, local)
      expect(result.candidateSourceMd).toBe(local.replace('简介。', 'Updated.'))
      expect(units).toEqual(['rules'])
      expect(result.todos).toMatchObject([{ review: { verdict: 'uncertain' } }])
    })

    const support = '- [Support](https://example.org/help)'
    const billing = '- [Billing](https://example.org/pay)'
    const linked = support + '\n' + billing
    const translated = '- [支持](https://example.org/help)\n- [支付](https://example.org/pay)'
    const renamed = linked.replace('Support', 'Contact support')

    it.each([
      ['relabel', renamed, translated.replace('支持', 'Contact support')],
      ['replace a shared destination', linked.replace('/pay', '/billing'), translated.replace('支付', 'Billing').replace('/pay', '/billing')],
    ])('can %s when unique shared targets identify the items', async (_, after, expected) => {
      const { result, units } = await draftChange(title + linked, title + after, title + translated)
      expect(result.candidateSourceMd).toBe(title + expected + '\n')
      expect(units).toEqual(['rules'])
      expect(result.todos).toEqual([])
    })

    it('inserts siblings without changing the parent of any existing child', async () => {
      const old = '- Pay\n  - Sales\n  - Support\n- Retry'
      const local = '- 支付\n  - 销售\n  - 支持\n- 重试'
      for (const [before, zhBefore, insertion] of [
        ['- Pay', '- 支付', '- Trial\n'],
        ['  - Support', '  - 支持', '  - Billing\n'],
        ['- Retry', '- 重试', '- Trial\n'],
      ]) {
        const after = old.replace(before, insertion + before)
        const { result, units } = await draftChange(title + old, title + after, title + local)
        expect(result.candidateSourceMd).toBe(title + local.replace(zhBefore, insertion + zhBefore) + '\n')
        expect(units).toEqual(['rules'])
        expect(result.todos).toEqual([])
      }
    })

    it.each([
      ['an insertion between reordered links', linked, support + '\n- Retry\n' + billing, translated.split('\n').reverse().join('\n')],
      ['reordered shared links', linked, renamed, translated.split('\n').reverse().join('\n')],
      ['reordered localized links', linked, renamed, translated.split('\n').reverse().join('\n').replaceAll('.org', '.cn')],
      ['moved and relabeled targets', linked, billing.replace('Billing', 'Pay') + '\n' + support.replace('Support', 'Help'), translated],
      ['a duplicate target', linked, linked.replace('/help', '/pay'), translated],
      ['an inserted parent', '- Pay\n  - Sales\n- Retry', '- Pay\n- Trial\n  - Sales\n- Retry', '- 支付\n  - 销售\n- 重试'],
      ['a new parent deeper in a numbered list', '1. A\n   - B\n     - C', '1. A\n   - B\n   - New\n     - C', '1. 甲\n   - 乙\n     - 丙'],
      ['an omitted business option', '- Cards\n- Trial', '- Cards\n- Updated trial', '- 试用'],
      ['a flattened procedure', '1. Pay\n    1. Trial', '1. Pay\n    1. Updated', '1. 支付\n1. 试用'],
      ['a reorder', '- One\n- Two', '- Two\n- One', '- 甲\n- 乙'],
      ['a renumbered reorder', '1. One\n2. Two', '1. Two\n2. One', '1. 甲\n2. 乙'],
      ['an unverified insertion', '- A', '- A\n- [More](/new)', '- 甲'],
      ['an unverified bare link', '- Go https://a', '- Visit https://a', '- 访问 https://cn'],
      ['a competing destination', '- [Help](https://a)', '- [Help](https://b)', '- [工单](https://cn)'],
      ['unmapped links', '- [A](/a) [B](/b)', '- [A](/a) [More](/b)', '- [甲](/local)'],
    ])('retains the list and records a pending decision for %s', async (_, old, next, local) => {
      const { result, units } = await draftChange(title + old, title + next, title + local + '\n')
      expect(result.candidateSourceMd).toBe(title + local + '\n')
      expect(units).toEqual([])
      expect(result.todos).toMatchObject([{ kind: 'manual-zh-conflict', enAfter: next,
        review: { origin: 'rule', verdict: 'uncertain' } }])
      expect(result.updatedBaseline.review_state?.items[0].verdict).toBe('uncertain')
    })

    it('asks for review when the English baseline does not authenticate the mapping', async () => {
      const { result, units } = await draftChange(en, en.replace('Help', 'Support'), zh, undefined, b => {
        b.sections.find(s => s.anchor === 'rules')!.en_sha256 = '0'.repeat(64)
      })
      expect(units).toEqual([])
      expect(result.candidateSourceMd).toBe(zh)
      expect(result.todos).toMatchObject([{ review: { origin: 'rule', verdict: 'uncertain' } }])
    })

    it.each(['\n1. Duplicate', ' [Other](https://global.example)'])('rejects extra item content %s', async extra => {
      await expect(draftChange(en, en.replace('Help', 'Support'), zh,
        new FakeDraftLlmProvider({ responder: unit => unit.maskedEnText + extra })))
        .rejects.toThrow(/llm-gate-rejected/)
    })

    it('respects keep-local before subdividing a list', async () => {
      const { result, units } = await draftChange(en, en.replace('Check.', 'Retry.'), zh, undefined, b => {
        const observed = { commit: b.en_baseline.dev_commit, sha256: b.en_baseline.file_sha256 }
        b.review_state = { last_synced_en: observed, items: [{
          id: 'abcdef012345', section: 'rules', origin: 'model', verdict: 'localized',
          reason: '保留本地流程', observed_en: observed, zh_section_sha256: b.sections[1].zh_sha256,
          decision: { action: 'keep-local', note: '本地流程' },
        }] }
      })
      expect(result.candidateSourceMd).toBe(zh)
      expect(units).toEqual([])
    })
  })

  it('keeps consecutive channel-split Tabs with their own examples and a single shared Chinese tip', async () => {
    const { result, units } = await draftChange(oldExamples, newExamples, localExamples)
    const text = result.candidateSourceMd
    expect(text.match(/人工提示/g)).toHaveLength(1)
    for (const channel of ['current', 'next'] as const) {
      const view = projectChannelPreview(text, channel)
      expect(view.match(/(?:index|add)\(\w+\)/g)).toEqual(channel === 'current'
        ? ['add(1)', 'index(local)'] : ['add(2)', 'index(2)'])
      expect(view).toContain('人工提示')
    }
    expect(units).toEqual([])
  })

  it.each(['missing switch', 'swapped code'])('blocks a balanced candidate with a damaged plan (%s)', async fault => {
    const original = diffEngine.computeThreeWayDiff
    const spy = vi.spyOn(diffEngine, 'computeThreeWayDiff').mockImplementationOnce(input => {
      const diff = original(input)
      const blocks = diff.sections[0].blocks
      if (fault === 'missing switch') {
        const boundary = blocks.findIndex(b => b.kind === 'channel-close')
        blocks.splice(boundary, 2)
      } else {
        const first = blocks.findIndex(b => b.kind === 'code')
        const second = blocks.findIndex(b => b.kind === 'code' && b.channel === 'next')
        const saved = blocks[first]
        blocks[first] = blocks[second]
        blocks[second] = saved
      }
      return diff
    })
    try {
      await expect(draftChange(oldExamples, newExamples, localExamples)).rejects.toThrow(/CODE_CHANNEL_MISMATCH/)
    } finally {
      spy.mockRestore()
    }
  })

  it('reviews only the changed Next REST rule when the localized section omits SDK tabs', async () => {
    const head = '# Add a field\n\nUse a path.\n\n'
    const rule = 'Set `nullable=True` in the SDK.'
    const before = head + tab('add()') + '\n\n' + rule + '\n'
    const after = head + split('add()', 'addNext()') + '\n\n' + [
      '<NextChannel action="exclude">', rule, '</NextChannel>',
      '<NextChannel action="include">', 'Allow element-level null with `elementNullable=true` in raw REST.', '</NextChannel>',
    ].join('\n\n') + '\n'
    const sourceMdText = '# 添加字段\n\n按路径设置可空。\n'
    const baseEn = makeEnSnapshot(before)
    const review = vi.fn(async (units: readonly ReviewUnit[]) => ({
      reviews: units.map(({ id }) => ({ id, verdict: 'missing', evidence: ['in raw REST', '设置可空'],
        reason: '中文缺少原生接口的可空规则。', suggestion: '原生接口需要允许元素为空。' })),
    }))
    const result = await executeDraftEngine({
      pageId: 'delete-entities', pageConfig: incrementalConfig,
      curZh: { hasSourceMd: true, sourceMdText, hasBaselineJson: true,
        baseline: makeBaseline('delete-entities', baseEn, sourceMdText), lifecycleState: 'ready' },
      baseEn, newEn: makeEnSnapshot(after, 'delete-entities', '2'.repeat(40)),
      llmProvider: { name: 'offline', review, draft: async () => { throw new Error('unexpected draft') } },
      contractSupport: loadLocalizedContractSupport({ repositoryRoot: repoRoot }),
    })
    expect(result.status).toBe('drafted')
    if (result.status !== 'drafted') return
    expect(result.candidateSourceMd).toBe(sourceMdText)
    expect(review.mock.calls).toMatchObject([[[{
      channel: 'next', enAfter: expect.stringContaining('in raw REST'), zhCurrent: '按路径设置可空。',
    }]]])
    expect(JSON.stringify(review.mock.calls)).not.toMatch(/addNext|NextChannel|elementNullable/)
    expect(result.todos[0].enAfter).toContain('elementNullable=true')
    expect(result.updatedBaseline.review_state?.items).toMatchObject([{
      origin: 'model', verdict: 'missing', reason: expect.stringContaining('Next'),
    }])
  })

  it('requires confirmation before replacing two Chinese paragraphs with a single revised English block', async () => {
    const before = '# Match\n\n## Enable\\{#enable}\n\nSupports strings. Set both parameters.\n\n### Set flags\\{#set-flags}\n\nUse a string.\n'
    const after = before.replace('strings. Set both parameters.', 'strings and text.').replace('a string.', 'either type.')
    const zh = '# 匹配\n\n## 开启\\{#enable}\n\n支持字符串和文本。\n\n分词后构建带位置信息的倒排索引。\n\n### 设置\\{#fields}\n\n两种类型均可。\n'
    const { result, units, body } = await draftChange(before, after, zh)
    expect(units).toEqual([])
    expect(result.candidateSourceMd).toBe(zh)
    const state = result.updatedBaseline.review_state!
    expect(state.last_synced_en?.commit).toBe('1'.repeat(40))
    const item = state.items.find(i => i.section === 'enable')!
    expect(item.check?.rule).toBe('prose-loss')
    expect(body).toContain('1 项必须确认')
    expect(body).toContain('带位置信息的倒排索引')
    expect(item.confirm_via).toBe('github-review')
    expect(item.decision).toBeUndefined()
    expect(body).toContain('Approve')
    expect(body).not.toContain('resolve-review')
    expect(body).not.toContain('暂不能合并')
  })


  it('keeps a removed section until its deletion is explicitly confirmed', async () => {
    const before = '# Match\n\n## Index\\{#index}\n\nStores positions.\n'
    const zh = '# 匹配\n\n## 索引\\{#index}\n\n保存词元位置。\n'
    const { result, body } = await draftChange(before, '# Match\n', zh)
    expect(result.candidateSourceMd).toBe(zh)
    expect(body).toContain('1 项必须确认')
    expect(result.updatedBaseline.review_state?.items[0].section).toBe('index')
  })


  it('reuses an already translated alternative and advances the baseline without drafting', async () => {
    const before = '# Match\n\nUse a `VARCHAR` field.\n'
    const after = before.replace('`VARCHAR`', '`VARCHAR` or `TEXT`')
    const zh = '# 匹配\n\n使用 `VARCHAR` 或 `TEXT` 字段。\n'
    const { result, units, body } = await draftChange(before, after, zh)
    expect(units).toEqual([])
    expect(result.candidateSourceMd).toBe(zh)
    expect(result.updatedBaseline.en_baseline.dev_commit).toBe('2'.repeat(40))
    expect(result.updatedBaseline.review_state).toBeUndefined()
    expect(body).toContain('1 处初判已同步')
    expect(body).toContain('中文已列出英文新增的选项')
    for (const [source, local] of [
      [after.replace('Use a', 'Use a match-enabled'), zh],
      [after, zh.replace(' 或 ', ' 字段，不支持 ')],
      [after, zh.replace('使用', '不支持')],
    ]) {
      expect((await draftChange(before, source, local)).units).toEqual(['__h1__'])
    }
  })

  it('sends only observed SDK facts and rejects one-sided advice about a shared example', async () => {
    const heading = '# Search\n\n## Create\\{#searchiterator}\n\n'
    const old = 'collection.search_iterator(param={"metric_type": "L2"}, limit=500)'
    const current = 'client.search_iterator(\n    limit=500,\n)'
    const next = current.replace('    limit', '    search_params={"metric_type": "L2"},\n    limit')
    const zh = '# 搜索\n\n## 创建\\{#search-iterator}\n\n' + tab('# internal note\n' + current) + '\n'
    const sent: unknown[] = []
    const provider = new OpenAiCompatibleDraftLlmProvider({
      baseUrl: 'https://example.test', apiKey: 'test', model: 'review-test',
      fetchImpl: async (_, request) => {
        const { messages } = JSON.parse(String(request?.body))
        sent.push(JSON.parse(messages[1].content))
        const reply = { reviews: [{ id: '1', parameter: 'search_params', action: 'sync' }] }
        return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(reply) } }] }))
      },
    })
    const { result, body } = await draftChange(heading + tab(old) + '\n', heading + split(old, next) + '\n', zh, provider)
    expect(sent).toEqual([{ units: [{
      id: '1', method: 'search_iterator', parameter: 'search_params', channel: 'next',
      change: 'renamed', chinese: 'absent', sharedChinese: true,
      sdk: ['unknown', 'unknown', 'unknown'], sameCall: true,
      values: [{ metric_type: 'L2' }, { metric_type: 'L2' }, null],
    }] }])
    expect(result.candidateSourceMd).toBe(zh)
    expect(result.updatedBaseline.review_state?.items).toMatchObject([{
      origin: 'fallback', verdict: 'uncertain', section: 'searchiterator', zh_section_sha256: null,
    }])
    const visible = body.split('<details>')[0]
    expect(visible).not.toContain('AI 建议同步')
    expect(visible).toContain('UAT')
    expect(visible).toContain('中文 · 创建')
    expect(visible).toContain('search_params=')
    expect(visible).not.toContain('保留当前版')
  })


  describe('shared Python examples on verified legacy headings', () => {
    const header = '# Search\n\n## Create\\{#create-searchiterator}\n\n'
    const localHeader = '# 搜索\n\n## 创建\\{#create-search-iterator}\n\n'
    const client = (line = '') => [
      'from pymilvus import MilvusClient', 'client = MilvusClient(token="not-for-the-model")',
      'it = client.search_iterator(', '    collection_name="example",', '    data=vectors,',
      ...(line ? ['    ' + line + ','] : []), '    batch_size=50,', ')',
    ].join('\n')
    const old = (value: string) => [
      'from pymilvus import Collection', 'collection = Collection("example")',
      'it = collection.search_iterator(', '    data=vectors,', '    param=' + value + ',', '    batch_size=50,', ')',
    ].join('\n')
    const local = localHeader + tab(client()) + '\n'
    const tuning = '{"metric_type": "L2", "params": {"nprobe": 16}}'
    const portable = '{"params": {"level": 2}}'
    function fixture(value: string) {
      const before = header + tab(old(value)) + '\n'
      const revised = client('search_params=' + value)
      const after = header + split(old(value), revised) + '\n'
      const expected = localHeader + tab(revised) + '\n'
      const pair = (b: BaselineJson) => {
        const parsed = parseStructuredDocument({ kind: 'en', text: before })
        if ('errors' in parsed) throw Error('fixture')
        b.sections[1].en_sha256 = parsed.doc.sections[1].sha256
        b.sections[1].code_blocks[0].customized_for_zh = true
      }
      return { before, after, expected, pair }
    }
    function reviewer(action = 'sync', id = '1') {
      const reviewExamples = vi.fn(async () => ({ reviews: [{ id, parameter: 'search_params', action }] }))
      return { name: 'test', draft: async () => { throw Error('Unexpected prose draft') }, reviewExamples }
    }

    it('binds a Cloud tuning question to the real Chinese section and never delegates product policy', async () => {
      const { before, after, expected, pair } = fixture(tuning)
      const provider = reviewer()
      const { result, body } = await draftChange(before, after, local, provider, pair)
      expect(provider.reviewExamples).not.toHaveBeenCalled()
      expect(result.candidateSourceMd).toBe(local)
      expect(body).toContain('nprobe=16')
      expect(body).toContain('1 项必须确认')
      expect(body).not.toMatch(/同步到中文下一版|找不到对应的中文|请保留当前版/)
      const b = result.updatedBaseline
      const item = b.review_state!.items[0]
      expect(item).toMatchObject({ section: 'create-searchiterator', confirm_via: 'github-review',
        zh_section_sha256: b.sections[1].zh_sha256, check: { rule: 'search-parameters' } })
      expect(b.sections[1].en_sha256).not.toBe(sha256Hex(''))
      item.decision = { action: 'fixed', note: 'Test correction' }
      expect(unsubstantiatedFixes(b, local)).toHaveLength(1)
      expect(unsubstantiatedFixes(b, local.replace('# 搜索', '# 搜索指南'))).toHaveLength(1)
      expect(unsubstantiatedFixes(b, local.replace('## 创建', '## 创建示例'))).toHaveLength(1)
      expect(unsubstantiatedFixes(b, expected)).toHaveLength(0)
      expect(unsubstantiatedFixes(b, local + '\n## 冒名\\{#create-searchiterator}\n')).toHaveLength(1)
      // Old bot drafts recorded a null fingerprint and an empty English hash.
      const legacy = { ...item, verdict: 'uncertain' as const, origin: 'fallback' as const,
        check: undefined, confirm_via: undefined, zh_section_sha256: null }
      b.review_state!.items = [legacy]
      b.sections[1].en_sha256 = sha256Hex('')
      expect(unsubstantiatedFixes(b, local)).toHaveLength(1)
      expect(unsubstantiatedFixes(b, expected)).toHaveLength(0)
    })

    it('writes a validated literal once for both versions and never sends raw code', async () => {
      const { before, after, expected, pair } = fixture(portable)
      const provider = reviewer()
      const { result, body } = await draftChange(before, after, local, provider, pair)
      expect(provider.reviewExamples).toHaveBeenCalledWith([expect.objectContaining({
        sdk: ['Collection', 'MilvusClient', 'MilvusClient'], bothEnglish: true, channel: 'next',
        values: [{ params: { level: 2 } }, { params: { level: 2 } }, null],
      })])
      expect(JSON.stringify(provider.reviewExamples.mock.calls)).not.toContain('not-for-the-model')
      expect(result.candidateSourceMd).toBe(expected)
      expect(result.updatedBaseline.review_state).toBeUndefined()
      expect(result.updatedBaseline.zh_reviewed.source_sha256).toBe(sha256Hex(expected))
      const revised = parseStructuredDocument({ kind: 'en', text: after })
      if ('errors' in revised) throw Error('fixture')
      const next = revised.doc.sections[1].blocks.find(b => b.code && b.channel === 'next')!
      expect(result.updatedBaseline.sections[1].code_blocks[0].en_sha256).toBe(next.sha256)
      expect(body).toContain('已将两版共用的中文 Python 示例同步为 level=2')
      expect(result.candidateSourceMd).not.toContain('NextChannel')
    })

    it('leaves human overrides, unverified links, other channel settings and uncertain answers untouched', async () => {
      const { before, after, pair } = fixture(portable)
      for (const [source, updated, provider, setup] of [
        [local, after, reviewer('keep'), pair],
        [local, after, reviewer('uncertain'), pair],
        [local, after, reviewer('sync', 'not-this-call'), pair],
        [local, after, undefined, pair],
        [local, after, reviewer(), undefined],
        [local, after, reviewer(), (b: BaselineJson) => { pair(b); b.sections[1].zh_sha256 = 'a'.repeat(64) }],
        [local, after.replace('"level": 2', '"level": 4'), reviewer(), pair],
        [local, after.replace('## Create', '## New heading'), reviewer(), pair],
        [local.replace('batch_size=50', 'batch_size=70'), after, reviewer(), pair],
        [local.replace('    data=', '    search_params={"params": {"level": 3}},\n    data='), after, reviewer(), pair],
      ] as const) {
        const { result } = await draftChange(before, updated, source, provider, setup)
        expect(result.candidateSourceMd).toBe(source)
        expect(result.updatedBaseline.review_state?.items.length).toBeGreaterThan(0)
      }
    })

    it('does not trust an ambiguous SDK receiver, an invalid level, or an explicit local exception', async () => {
      const { before, after, pair } = fixture(portable)
      const shadow = (text: string) => text.replace('it = client.', 'client = unrelated()\nit = client.')
      const bad = fixture('{"params": {"level": 6}}')
      for (const [base, next, current, setup] of [
        [before, shadow(after), shadow(local), pair],
        [bad.before, bad.after, local, bad.pair],
        [before, after, local, (b: BaselineJson) => {
          pair(b)
          const observed = { commit: b.en_baseline.dev_commit, sha256: b.en_baseline.file_sha256 }
          b.review_state = { last_synced_en: observed, items: [{
            id: 'abcdef012345', section: 'create-searchiterator', origin: 'model', verdict: 'localized',
            reason: '已确认本地例外', observed_en: observed, zh_section_sha256: b.sections[1].zh_sha256,
            decision: { action: 'keep-local', note: '保留中国站要求' },
          }] }
        }],
      ] as const) {
        const { result } = await draftChange(base, next, current, reviewer(), setup)
        expect(result.candidateSourceMd).toBe(current)
      }
    })

    it('supports a single shared paging change and does not copy a setting unique to UAT', async () => {
      const before = header + tab(client()) + '\n'
      const parsed = parseStructuredDocument({ kind: 'en', text: before })
      if ('errors' in parsed) throw Error('fixture')
      const pair = (b: BaselineJson) => { b.sections[1].en_sha256 = parsed.doc.sections[1].sha256 }
      const provider = { name: 'test', draft: async () => { throw Error() },
        reviewExamples: async () => ({ reviews: [{ id: '1', parameter: 'batch_size', action: 'sync' }] }) }
      const revised = client().replace('batch_size=50', 'batch_size=80')
      const changed = await draftChange(before, header + tab(revised) + '\n', local, provider, pair)
      expect(changed.result.candidateSourceMd).toBe(local.replace('batch_size=50', 'batch_size=80'))
      const splitOnly = await draftChange(before, header + split(client(), revised) + '\n', local, provider, pair)
      expect(splitOnly.result.candidateSourceMd).toBe(local)
      expect(splitOnly.body).not.toContain('AI 建议同步')
    })
  })

  it('preserves a customized Chinese endpoint and rejects an unsafe or misrouted AI recommendation', async () => {
    const page = (uri: string) => '# Test\n\n' + tab('client = MilvusClient(uri="' + uri + '", token="private")') + '\n'
    const zh = page('custom.cn')
    for (const reply of [
      { id: '1', parameter: 'uri', action: 'keep' },
      { id: '1', parameter: 'uri', action: 'sync' },
      { id: '2', parameter: 'uri', action: 'keep' },
      { id: '1', parameter: 'other', action: 'keep' },
      { id: '1', parameter: 'uri', action: 'keep', text: 'UNTRUSTED' },
    ]) {
      const reviewExamples = vi.fn(async () => ({ reviews: [reply] }))
      const { result, body } = await draftChange(page('old.com'), page('new.com'), zh, {
        name: 'offline', draft: async () => { throw Error('unexpected draft') }, reviewExamples,
      })
      expect(reviewExamples).toHaveBeenCalledOnce()
      expect(JSON.stringify(reviewExamples.mock.calls)).not.toMatch(/private|custom.cn|new.com|old.com/)
      expect(result.candidateSourceMd).toBe(zh)
      const valid = reply.action === 'keep' && reply.id === '1' && reply.parameter === 'uri' && !('text' in reply)
      expect(result.todos[0].review?.origin).toBe(valid ? 'model' : 'fallback')
      if (valid) expect(body).toContain('建议保留中文写法')
      expect(body).not.toMatch(/UNTRUSTED|建议同步到/)
    }
  })

  it('falls back to manual review if parsing is ambiguous or the provider is unavailable', async () => {
    const page = (code: string) => '# Demo\n\n' + tab(code) + '\n'
    const reviewExamples = vi.fn(async () => { throw Error('never show this') })
    const provider = { name: 'offline', draft: async () => { throw Error('unexpected draft') }, reviewExamples }
    for (const after of ['client.search(limit=2)\nclient.search(limit=3)', 'client.search(limit=2, timeout=2)', 'client.search(limit=2)']) {
      const zh = page('client.search(limit=1) # local')
      const { result, body } = await draftChange(page('client.search(limit=1)'), page(after), zh, provider)
      expect(result.candidateSourceMd).toBe(zh)
      expect(result.todos[0].review?.origin).toBe('fallback')
      expect(body).not.toContain('never show this')
    }
    expect(reviewExamples).toHaveBeenCalledOnce()
  })

  it('locates a unique hyphen variant and shows the changed UAT example without rewriting Chinese', async () => {
    const heading = '# Search Iterator\n\n## Create SearchIterator\\{#create-searchiterator}\n\n'
    const before = heading + tab('collection.search_iterator()') + '\n'
    const after = heading + split('collection.search_iterator()', 'client.search_iterator(search_params=params)') + '\n'
    const zh = '# 搜索\n\n## 创建 Search Iterator\\{#create-search-iterator}\n\n' + tab('client.search_iterator()') +
      '\n\n## 获取结果\\{#use-search-iterator}\n\n调用 next()。\n'
    const { result, units, body } = await draftChange(before, after, zh)
    expect(units).toEqual([])
    expect(result.candidateSourceMd).toBe(zh)
    expect(result.todos).toMatchObject([{
      sectionAnchor: 'create-searchiterator', possibleZhAnchor: 'create-search-iterator',
      zhLocation: { line: 3, approximate: true },
    }])
    expect(result.updatedBaseline.review_state?.items).toMatchObject([{
      section: 'create-searchiterator', verdict: 'uncertain', zh_section_sha256: null,
    }])
    const visible = body.split('<details>')[0]
    expect(visible).toContain('建议查看')
    expect(visible).toContain('中文 · 创建 Search Iterator')
    expect(visible).toContain('英文 · Create SearchIterator')
    expect(visible).toContain('中文 Python 示例需要更新吗？')
    expect(visible).toContain('英文下一版（UAT）')
    expect(visible).toContain('当前中文')
    expect(visible).toContain('client.search_iterator(search_params=params)')
    expect(visible).toContain('client.search_iterator()')
    expect(body).not.toMatch(/可能对应|可能核对|− |@@ -/)
    expect(visible).not.toMatch(/锚点|heading-rename|create-searchiterator/)
    expect(body).not.toContain('找不到对应的中文小节')
    expect(body).not.toContain('collection.search_iterator()')
  })

  it('puts the decision and the one extra Python setting above the fold', async () => {
    const heading = '# Search\n\n## SearchIterator\\{#searchiterator}\n\n'
    const local = 'client.search_iterator(\n    batch_size=50,\n)'
    const setting = 'search_params={"metric_type": "L2"},'
    const next = local.replace('    batch_size', '    ' + setting + '\n    batch_size')
    const zh = '# 搜索\n\n## 迭代器\\{#search-iterator}\n\n' + tab(local) + '\n'
    const { body, result } = await draftChange(heading + tab('old()') + '\n', heading + split('old()', next) + '\n', zh)
    const visible = body.split('<details>')[0]
    expect(visible).toContain('中文 Python 示例也需要设置 `search_params` 吗？')
    expect(visible).toContain('英文下一版（UAT）比当前中文示例多了这一行')
    expect(visible).toContain(setting)
    expect(visible).not.toMatch(/batch_size|old\(\)|可能对应/)
    expect(result.updatedBaseline.review_state?.items[0].reason).toContain('search_params')
    expect(result.candidateSourceMd).toBe(zh)
  })

  it.each([
    ['two Chinese candidates', '', '\n## 第二节\\{#createsearch-iterator}\n', '##'],
    ['two English candidates', '\n## Other\\{#createsearch-iterator}\n', '', '##'],
    ['different levels', '', '', '###'],
  ])('does not suggest an ambiguous hyphen match (%s)', async (_, extraEn, extraZh, level) => {
    const before = '# Search\n\n## Create\\{#create-searchiterator}\n\nOld.\n' + extraEn
    const zh = '# 搜索\n\n' + level + ' 创建\\{#create-search-iterator}\n\n中文。\n' + extraZh
    const { result, body } = await draftChange(before, before.replace('Old.', 'New.'), zh)
    expect(result.candidateSourceMd).toBe(zh)
    expect(result.todos[0].possibleZhAnchor).toBeUndefined()
    expect(body).toContain('无法自动定位中文小节')
  })

  it('omits code comparisons for repeated tabs or an already updated example', async () => {
    const heading = '# Search\n\n## Create\\{#create-searchiterator}\n\n'
    const before = heading + tab('old()') + '\n'
    const after = heading + tab('new()') + '\n'
    for (const examples of [tab('local()') + '\n\n' + tab('other()'), tab('new()')]) {
      const zh = '# 搜索\n\n## 创建\\{#create-search-iterator}\n\n' + examples + '\n'
      const { result, body } = await draftChange(before, after, zh)
      expect(result.todos[0].possibleZhAnchor).toBe('create-search-iterator')
      expect(body).not.toContain('中文 Python 示例需要更新吗？')
    }
  })

  it('uses identifiers and example code to locate a unique legacy heading without granting write access', async () => {
    const example = '\n\n```python\nschema.add_field(enable_match=True)\n```\n'
    const before = '# Match\n\n## Set `enable_match` and `enable_analyzer`\\{#set-flags}\n\nUse both settings.' + example
    const after = before.replace('both settings', 'both settings on text fields')
    const section = '使用 `enable_match` 和 `enable_analyzer`。'
    const zh = '# 匹配\n\n## 字段\\{#fields}\n\n' + section + example + '\n## 集合\\{#collection}\n\n' + section
    for (const tied of [false, true]) {
      const source = zh + (tied ? example : '\n')
      const { result, units, body } = await draftChange(before, after, source)
      expect(result.candidateSourceMd).toBe(source)
      expect(units).toEqual([])
      expect(result.updatedBaseline.review_state?.items[0]).toMatchObject({
        section: 'set-flags', verdict: 'uncertain', zh_section_sha256: null,
      })
      if (tied) expect(body).not.toContain('建议查看')
      else {
        expect(body).toContain('中文 · 字段')
        expect(body).toContain(section)
        expect(body).not.toContain('schema.add_field')
      }
    }
  })


  it('loads zh-CN-guides locale contract + style guide Ch 0-1 and detects terminology warnings', () => {
    const support = loadLocalizedContractSupport({ repositoryRoot: repoRoot })
    expect(support.contractId).toMatch(/^zh-CN-guides/)
    expect(support.styleGuideExcerpt).toContain('## 0. 总则')
    expect(support.styleGuideExcerpt).toContain('## 1. 人称、敬体与操作句式')
    expect(support.styleGuideExcerpt).not.toContain('## 2. 参数 / 返回值')

    // Verify validateDraft surfaces missing mandatory term when 'Entity' is improperly translated instead of preserved
    const issues = support.validateDraft(
      'Delete an Entity from the Collection.',
      '从集合中删除实体。',
    )
    expect(issues.length).toBeGreaterThan(0)
  })

  it('skips paused pages with zero LLM calls', async () => {
    let calls = 0
    const provider = new FakeDraftLlmProvider({
      responder: () => {
        calls += 1
        return 'unused'
      },
    })
    const contractSupport = loadLocalizedContractSupport({ repositoryRoot: repoRoot })
    const newEn = makeEnSnapshot('---\ntitle: "Global Only"\n---\n\n# Global Only\n\nText.\n', 'global-only')

    const res = await executeDraftEngine({
      pageId: 'global-only',
      pageConfig: {
        schema_version: 1,
        mode: 'paused',
        en_source: { manual: 'guides', shared_page: 'global-only' },
        pause_reason: '中国站暂未上线',
      },
      curZh: {
        hasSourceMd: false,
        hasBaselineJson: false,
        lifecycleState: 'paused',
      },
      newEn,
      baseEn: null,
      llmProvider: provider,
      contractSupport,
    })

    expect(res.status).toBe('skipped')
    if (res.status === 'skipped') expect(res.reason).toBe('paused')
    expect(calls).toBe(0)
  })

  it('handles manual mode with manual-notify, unchanged skip, and last_notified_en_sha deduplication (never drafts source.md)', async () => {
    let llmCalls = 0
    const provider = new FakeDraftLlmProvider({
      responder: () => {
        llmCalls += 1
        return 'never'
      },
    })
    const contractSupport = loadLocalizedContractSupport({ repositoryRoot: repoRoot })
    const baseEn = makeEnSnapshot('---\ntitle: "Region"\n---\n\n# Region\n\n## China\\{#china}\n\nOld text.\n', 'region', '1'.repeat(40))
    const newEn = makeEnSnapshot('---\ntitle: "Region"\n---\n\n# Region\n\n## China\\{#china}\n\nNew text.\n', 'region', '2'.repeat(40))
    const zhMd = '# 地域\n\n## 中国区\\{#china}\n\n手工维护中文。\n'
    const baseline = makeBaseline('region', baseEn, zhMd)
    const manualConfig: PageConfig = {
      schema_version: 1,
      mode: 'manual',
      en_source: { manual: 'guides', shared_page: 'region' },
      notify_on_en_change: true,
    }

    // 1. New EN SHA -> manual-notify
    const notifyRes = await executeDraftEngine({
      pageId: 'region',
      pageConfig: manualConfig,
      curZh: {
        hasSourceMd: true,
        sourceMdText: zhMd,
        hasBaselineJson: true,
        baseline,
        lifecycleState: 'ready',
      },
      newEn,
      baseEn,
      llmProvider: provider,
      contractSupport,
    })
    expect(notifyRes.status).toBe('manual-notify')
    if (notifyRes.status !== 'manual-notify') return
    expect(notifyRes.newEnSha).toBe(newEn.provenance.fileSha256)
    expect(notifyRes.enDiffSummary.changedSections).toContain('china')
    expect(notifyRes.updatedBaseline.last_notified_en_sha).toBe(newEn.provenance.fileSha256)
    expect(llmCalls).toBe(0)

    // 2. Repeat same EN SHA -> skipped (manual-already-notified)
    const dedupRes = await executeDraftEngine({
      pageId: 'region',
      pageConfig: manualConfig,
      curZh: {
        hasSourceMd: true,
        sourceMdText: zhMd,
        hasBaselineJson: true,
        baseline: notifyRes.updatedBaseline,
        lifecycleState: 'ready',
      },
      newEn,
      baseEn,
      llmProvider: provider,
      contractSupport,
    })
    expect(dedupRes.status).toBe('skipped')
    if (dedupRes.status === 'skipped') expect(dedupRes.reason).toBe('manual-already-notified')
    expect(llmCalls).toBe(0)

    // 3. Unchanged EN SHA -> skipped (unchanged)
    const unchangedRes = await executeDraftEngine({
      pageId: 'region',
      pageConfig: manualConfig,
      curZh: {
        hasSourceMd: true,
        sourceMdText: zhMd,
        hasBaselineJson: true,
        baseline,
        lifecycleState: 'ready',
      },
      newEn: baseEn,
      baseEn,
      llmProvider: provider,
      contractSupport,
    })
    expect(unchangedRes.status).toBe('skipped')
    if (unchangedRes.status === 'skipped') expect(unchangedRes.reason).toBe('unchanged')
  })

  it('strictly distinguishes pending-initial-translation from baseline-missing-error', async () => {
    const contractSupport = loadLocalizedContractSupport({ repositoryRoot: repoRoot })
    const provider = new FakeDraftLlmProvider()
    const newEn = makeEnSnapshot(`---
title: "New Shared Page"
---

# New Shared Page

Click <UI>Create Cluster</UI> to start.

\`\`\`python
print("hello")
\`\`\`
`, 'new-shared-page')

    // 1. Legitimate initial translation (no source.md, no .baseline.json)
    const initRes = await executeDraftEngine({
      pageId: 'new-shared-page',
      pageConfig: {
        schema_version: 1,
        mode: 'incremental',
        en_source: { manual: 'guides', shared_page: 'new-shared-page' },
      },
      curZh: {
        hasSourceMd: false,
        hasBaselineJson: false,
        lifecycleState: 'pending-initial-translation',
      },
      newEn,
      baseEn: null,
      llmProvider: provider,
      contractSupport,
      reviewedPr: 101,
      nowIso: '2026-11-27T01:00:00Z',
    })
    expect(initRes.status).toBe('drafted')
    if (initRes.status !== 'drafted') return
    expect(initRes.isInitialTranslation).toBe(true)
    expect(initRes.candidateSourceMd).toContain('<UI>Create Cluster</UI>')
    expect(initRes.candidateSourceMd).toContain('print("hello")')
    expect(initRes.todos.some(t => t.kind === 'ui-term' && t.enAfter === '<UI>Create Cluster</UI>')).toBe(true)
    expect(initRes.updatedBaseline.zh_reviewed.reviewed_pr).toBe(101)

    // 2. baseline-missing-error (source.md exists without .baseline.json) -> MUST block, never initial translate!
    const blockedRes = await executeDraftEngine({
      pageId: 'new-shared-page',
      pageConfig: {
        schema_version: 1,
        mode: 'incremental',
        en_source: { manual: 'guides', shared_page: 'new-shared-page' },
      },
      curZh: {
        hasSourceMd: true,
        sourceMdText: '# 已有中文\n\n正文。\n',
        hasBaselineJson: false,
        lifecycleState: 'baseline-missing-error',
      },
      newEn,
      baseEn: null,
      llmProvider: provider,
      contractSupport,
    })
    expect(blockedRes.status).toBe('blocked')
    if (blockedRes.status === 'blocked') {
      expect(blockedRes.reason).toBe('baseline-missing-error')
    }
  })

  it('masks <UI> and protected tokens, excludes code blocks from LLM, preserves untouched bytes & human edits, and flags overlapping human edits', async () => {
    const contractSupport = loadLocalizedContractSupport({ repositoryRoot: repoRoot })
    let capturedRequest: DraftLlmRequest | undefined
    const provider = new FakeDraftLlmProvider({
      responder: (unit, req) => {
        capturedRequest = req
        return unit.maskedEnText.replace('Click', '点击').replace('updated', '已更新')
      },
    })

    const baseEn = makeEnSnapshot(`---
title: "Delete Entities"
---

# Delete Entities

## Intro\\{#intro}

Intro unchanged paragraph.

## Action\\{#action}

Click <UI>Create Cluster</UI> with \`{{var.cluster_id}}\` and see [Guide](./guide).

\`\`\`python
# EN comment kept in English
print("https://cloud.zilliz.com/v1")
\`\`\`
`)

    const newEn = makeEnSnapshot(`---
title: "Delete Entities"
---

# Delete Entities

## Intro\\{#intro}

Intro unchanged paragraph.

## Action\\{#action}

Click <UI>Create Cluster</UI> updated with \`{{var.cluster_id}}\` and see [Guide](./guide).

\`\`\`python
# EN comment kept in English
print("https://cloud.zilliz.com/v2")
\`\`\`
`, 'delete-entities', '2'.repeat(40))

    // Human edited the Intro section (untouched in EN), while Action matches baseline
    const reviewedZh = `# 删除 Entity

## 简介\\{#intro}

原始简介段落。

## 操作\\{#action}

点击 <UI>Create Cluster</UI> 使用 \`{{var.cluster_id}}\`，参见 [指南](./guide)。

\`\`\`python
# EN comment kept in English
print("https://cloud.zilliz.com.cn/v1")
\`\`\`
`
    const baseline = makeBaseline('delete-entities', baseEn, reviewedZh)
    const humanEditedZh = reviewedZh.replace('原始简介段落。', '人工润色后的简介段落   保留排版。')

    const res = await executeDraftEngine({
      pageId: 'delete-entities',
      pageConfig: incrementalConfig,
      curZh: {
        hasSourceMd: true,
        sourceMdText: humanEditedZh,
        hasBaselineJson: true,
        baseline,
        lifecycleState: 'ready',
      },
      newEn,
      baseEn,
      llmProvider: provider,
      contractSupport,
    })

    expect(res.status).toBe('drafted')
    if (res.status !== 'drafted') return

    // Code block was NEVER sent to LLM
    expect(capturedRequest).toBeDefined()
    expect(capturedRequest!.units.every(u => u.blockKind !== 'code')).toBe(true)
    expect(capturedRequest!.units).toHaveLength(1)
    expect(capturedRequest!.units[0].maskedEnText).toContain('[[ZDOC-UI:')
    expect(capturedRequest!.units[0].maskedEnText).not.toContain('<UI>')

    // Human edit in untouched Intro section preserved byte-for-byte
    expect(res.candidateSourceMd).toContain('人工润色后的简介段落   保留排版。')
    // Tier 2 deterministic code transform applied
    expect(res.candidateSourceMd).toContain('https://cloud.zilliz.com.cn/v2')
    // <UI> restored verbatim + ui-term ReviewTodo emitted
    expect(res.candidateSourceMd).toContain('<UI>Create Cluster</UI>')
    expect(res.todos.some(t => t.kind === 'ui-term' && t.enAfter === '<UI>Create Cluster</UI>')).toBe(true)
  })

  it('adversarial gate rejects out-of-bounds keys, <NextChannel> fabrication, code fences, and dropped <UI>/protected placeholders', async () => {
    const contractSupport = loadLocalizedContractSupport({ repositoryRoot: repoRoot })
    const baseEn = makeEnSnapshot(`---
title: "T"
---

# T

## S1\\{#s1}

Untouched prose.

## S2\\{#s2}

Click <UI>Save</UI> and \`{{var.token}}\`.
`)
    const newEn = makeEnSnapshot(`---
title: "T"
---

# T

## S1\\{#s1}

Untouched prose.

## S2\\{#s2}

Click <UI>Save</UI> now and \`{{var.token}}\`.
`, 'delete-entities', '2'.repeat(40))
    const curZh = `# 标题

## 第一节\\{#s1}

未改动段落。

## 第二节\\{#s2}

点击 <UI>Save</UI> 和 \`{{var.token}}\`。
`
    const baseline = makeBaseline('delete-entities', baseEn, curZh)

    // 1. Out-of-bounds extra key
    const extraKeyRes = await executeDraftEngine({
      pageId: 'delete-entities',
      pageConfig: incrementalConfig,
      curZh: { hasSourceMd: true, sourceMdText: curZh, hasBaselineJson: true, baseline, lifecycleState: 'ready' },
      newEn,
      baseEn,
      llmProvider: {
        name: 'bad-extra-key',
        async draft(req) {
          return {
            providerName: 'bad',
            proposals: {
              [req.units[0].blockId]: req.units[0].maskedEnText,
              'sec:s1:b1': '恶意越界修改',
            },
          }
        },
      },
      contractSupport,
    })
    expect(extraKeyRes.status).toBe('blocked')
    if (extraKeyRes.status === 'blocked') {
      expect(extraKeyRes.reason).toBe('llm-gate-rejected')
      expect(extraKeyRes.gateViolations?.some(v => v.includes('out-of-bounds'))).toBe(true)
    }

    // 2. Fabricated <NextChannel>
    const badChannelRes = await executeDraftEngine({
      pageId: 'delete-entities',
      pageConfig: incrementalConfig,
      curZh: { hasSourceMd: true, sourceMdText: curZh, hasBaselineJson: true, baseline, lifecycleState: 'ready' },
      newEn,
      baseEn,
      llmProvider: new FakeDraftLlmProvider({
        responder: unit => `<NextChannel action="include">${unit.maskedEnText}</NextChannel>`,
      }),
      contractSupport,
    })
    expect(badChannelRes.status).toBe('blocked')
    if (badChannelRes.status === 'blocked') {
      expect(badChannelRes.reason).toBe('llm-gate-rejected')
      expect(badChannelRes.gateViolations?.some(v => v.includes('NextChannel'))).toBe(true)
    }

    // 3. Dropped <UI> placeholder
    const droppedUiRes = await executeDraftEngine({
      pageId: 'delete-entities',
      pageConfig: incrementalConfig,
      curZh: { hasSourceMd: true, sourceMdText: curZh, hasBaselineJson: true, baseline, lifecycleState: 'ready' },
      newEn,
      baseEn,
      llmProvider: new FakeDraftLlmProvider({
        responder: () => '点击保存按钮。',
      }),
      contractSupport,
    })
    expect(droppedUiRes.status).toBe('blocked')
    if (droppedUiRes.status === 'blocked') {
      expect(droppedUiRes.reason).toBe('llm-gate-rejected')
    }

    // 4. Direct helper check for fenced code injection
    const masked = maskProtectedTokensForLlm('Hello `world`')
    expect('result' in masked).toBe(true)
    if ('result' in masked) {
      const restored = restoreProtectedTokensFromLlm(
        `\`\`\`bash\necho hi\n\`\`\`\n${masked.result.orderedTokens[0]}`,
        masked.result,
        'b0',
      )
      expect('violations' in restored).toBe(true)
    }
  })

  it('skips sidebar-only changes without drafting and keeps NEXT-only prose changes eligible', async () => {
    const pageId = 'delete-entities'
    const mdx = '---\nsidebar_position: 1\n---\n\n# Title\n\n<NextChannel action="include">\n\nFuture text.\n\n</NextChannel>\n'
    const baseEn = makeEnSnapshot(mdx)
    const sourceMdText = '# 标题\n\n<NextChannel action="include">\n\n下个版本。\n\n</NextChannel>\n'
    const baseline = makeBaseline(pageId, baseEn, sourceMdText)
    const requests: DraftLlmRequest[] = []
    const run = (newMdx: string) => executeDraftEngine({
      pageId, pageConfig: incrementalConfig, baseEn,
      curZh: { hasSourceMd: true, sourceMdText, hasBaselineJson: true, baseline, lifecycleState: 'ready' },
      newEn: makeEnSnapshot(newMdx, pageId, '2'.repeat(40)),
      llmProvider: {
        name: 'fake',
        async draft(request) {
          requests.push(request)
          return { providerName: 'fake', proposals: Object.fromEntries(request.units.map(u => [u.blockId, '新版本。'])) }
        },
      },
      contractSupport: loadLocalizedContractSupport({ repositoryRoot: repoRoot }),
    })
    const moved = mdx.replace('position: 1', 'position: 2')
    expect(await run(moved)).toMatchObject({ status: 'skipped', reason: 'unchanged' })
    expect(requests).toHaveLength(0)
    expect(await run(moved.replace('Future text.', 'Updated text.'))).toMatchObject({ status: 'drafted' })
    expect(requests).toHaveLength(1)
    expect(requests[0].units.map(u => u.maskedEnText)).toEqual(['Updated text.'])
  })

  it('blocks when baseEn digest mismatches .baseline.json or EN provenance is unverified', async () => {
    const contractSupport = loadLocalizedContractSupport({ repositoryRoot: repoRoot })
    const provider = new FakeDraftLlmProvider()
    const baseEn = makeEnSnapshot('# T\n\nBody.\n')
    const wrongBase = makeEnSnapshot('# T\n\nDifferent body.\n')
    const newEn = makeEnSnapshot('# T\n\nUpdated body.\n', 'delete-entities', '2'.repeat(40))
    const curZh = '# 标题\n\n正文。\n'
    const baseline = makeBaseline('delete-entities', baseEn, curZh)

    const mismatchRes = await executeDraftEngine({
      pageId: 'delete-entities',
      pageConfig: incrementalConfig,
      curZh: { hasSourceMd: true, sourceMdText: curZh, hasBaselineJson: true, baseline, lifecycleState: 'ready' },
      newEn,
      baseEn: wrongBase,
      llmProvider: provider,
      contractSupport,
    })
    expect(mismatchRes.status).toBe('blocked')
    if (mismatchRes.status === 'blocked') {
      expect(mismatchRes.reason).toBe('base-en-missing-or-mismatch')
    }

    const unverifiedNew: VerifiedEnSnapshot = {
      ...newEn,
      provenance: { ...newEn.provenance, verified: false },
    }
    const unverifiedRes = await executeDraftEngine({
      pageId: 'delete-entities',
      pageConfig: incrementalConfig,
      curZh: { hasSourceMd: true, sourceMdText: curZh, hasBaselineJson: true, baseline, lifecycleState: 'ready' },
      newEn: unverifiedNew,
      baseEn,
      llmProvider: provider,
      contractSupport,
    })
    expect(unverifiedRes.status).toBe('blocked')
    if (unverifiedRes.status === 'blocked') {
      expect(unverifiedRes.reason).toBe('en-provenance-invalid')
    }
  })

  it('pauses overlapping human ZH edits with manual-zh-conflict ReviewTodo and preserves human text verbatim', async () => {
    const contractSupport = loadLocalizedContractSupport({ repositoryRoot: repoRoot })
    let llmCalls = 0
    const provider = new FakeDraftLlmProvider({
      responder: unit => {
        llmCalls += 1
        return unit.maskedEnText
      },
    })
    const baseEn = makeEnSnapshot('# Title\n\n## Guide\\{#guide}\n\nOriginal sentence.\n')
    const newEn = makeEnSnapshot('# Title\n\n## Guide\\{#guide}\n\nUpdated EN sentence.\n', 'delete-entities', '2'.repeat(40))
    const reviewedZh = '# 标题\n\n## 指南\\{#guide}\n\n已审中文句子。\n'
    const baseline = makeBaseline('delete-entities', baseEn, reviewedZh)
    const humanEditedOverlapZh = '# 标题\n\n## 指南\\{#guide}\n\n文档工程师在同一段手工重写的内容。\n'

    const res = await executeDraftEngine({
      pageId: 'delete-entities',
      pageConfig: incrementalConfig,
      curZh: {
        hasSourceMd: true,
        sourceMdText: humanEditedOverlapZh,
        hasBaselineJson: true,
        baseline,
        lifecycleState: 'ready',
      },
      newEn,
      baseEn,
      llmProvider: provider,
      contractSupport,
    })

    expect(res.status).toBe('drafted')
    if (res.status !== 'drafted') return
    expect(llmCalls).toBe(0)
    expect(res.candidateSourceMd).toContain('文档工程师在同一段手工重写的内容。')
    expect(res.todos.some(t => t.kind === 'manual-zh-conflict')).toBe(true)
  })

  it('carries deferred work through an unrelated draft and refuses a direct overwrite in the same section', async () => {
    const sourceMdText = '# 标题\n\n## 限制\\{#limits}\n\n最大容量为 50 GB。\n\n## 配置\\{#setup}\n\n点击这里。\n'
    const base = '# Title\n\n## Limits\\{#limits}\n\nMax 80 GB.\n\n## Setup\\{#setup}\n\nClick here.\n'
    const baseEn = makeEnSnapshot(base, 'delete-entities', '2'.repeat(40))
    const baseline = makeBaseline('delete-entities', baseEn, sourceMdText)
    baseline.review_state = {
      last_synced_en: { commit: '1'.repeat(40), sha256: 'a'.repeat(64) },
      items: [{
        id: '123456789abc', section: 'limits', verdict: 'partial', reason: '上次容量差异未确认。',
        observed_en: { commit: baseEn.provenance.devCommit, sha256: baseEn.provenance.fileSha256 },
        zh_section_sha256: baseline.sections[1].zh_sha256, decision: { action: 'defer', note: '待产品确认。' },
      }],
    }
    const draft = (en: string) => executeDraftEngine({
      pageId: 'delete-entities', pageConfig: incrementalConfig,
      curZh: { hasSourceMd: true, sourceMdText, hasBaselineJson: true, baseline, lifecycleState: 'ready' },
      newEn: makeEnSnapshot(en, 'delete-entities', '3'.repeat(40)), baseEn,
      llmProvider: new FakeDraftLlmProvider({ responder: () => '选择一个区域。' }),
      contractSupport: loadLocalizedContractSupport({ repositoryRoot: repoRoot }),
    })
    const updated = await draft(base.replace('Click here.', 'Select a region.'))
    expect(updated.status).toBe('drafted')
    if (updated.status !== 'drafted') return
    expect(updated.updatedBaseline.review_state).toEqual(baseline.review_state)
    expect(updated.candidateSourceMd).toContain('最大容量为 50 GB。')
    expect(updated.candidateSourceMd).toContain('选择一个区域。')
    const body = renderPrBody(buildPrBodyInputFromDraftResult(updated))
    expect(body).toContain('上次容量差异未确认。')
    expect(body).toContain('123456789abc')
    const overlaps = await draft(base.replace('80 GB', '100 GB'))
    expect(overlaps).toMatchObject({ status: 'blocked', reason: 'review-pending' })
    // Local-only headings may have no matching EN anchor in either snapshot.
    baseline.review_state.items[0].section = 'local-only'
    const absent = await draft(base.replace('Click here.', 'Select a region.'))
    expect(absent.status).toBe('drafted')
    if (absent.status === 'drafted') expect(absent.updatedBaseline.review_state).toEqual(baseline.review_state)
  })

  it('preserves a confirmed China-specific exception across unrelated and later overlapping English changes', async () => {
    const sourceMdText = '# 标题\n\n## 限制\\{#limits}\n\n中国站最大容量为 50 GB。\n\n## 配置\\{#setup}\n\n点击这里。\n'
    const base = '# Title\n\n## Limits\\{#limits}\n\nMax 80 GB.\n\n## Setup\\{#setup}\n\nClick here.\n'
    const baseEn = makeEnSnapshot(base, 'delete-entities', '2'.repeat(40))
    const baseline = makeBaseline('delete-entities', baseEn, sourceMdText)
    const version = { commit: baseEn.provenance.devCommit, sha256: baseEn.provenance.fileSha256 }
    baseline.review_state = {
      last_synced_en: version,
      items: [{
        id: '123456789abc', section: 'limits', verdict: 'localized', reason: '中国站上限不同。',
        observed_en: version, zh_section_sha256: baseline.sections[1].zh_sha256,
        decision: { action: 'keep-local', note: '产品团队核实中国站上限为 50 GB。' },
      }],
    }
    const draft = (baseEn: VerifiedEnSnapshot, newEn: VerifiedEnSnapshot, baseline: BaselineJson, sourceMdText: string) =>
      executeDraftEngine({
        pageId: 'delete-entities', pageConfig: incrementalConfig,
        curZh: { hasSourceMd: true, sourceMdText, hasBaselineJson: true, baseline, lifecycleState: 'ready' },
        newEn, baseEn, llmProvider: new FakeDraftLlmProvider({ responder: () => '请选择区域。' }),
        contractSupport: loadLocalizedContractSupport({ repositoryRoot: repoRoot }),
      })
    const other = makeEnSnapshot(base.replace('Click here.', 'Choose a region.'), 'delete-entities', '3'.repeat(40))
    const first = await draft(baseEn, other, baseline, sourceMdText)
    expect(first.status).toBe('drafted')
    if (first.status !== 'drafted') return
    expect(first.updatedBaseline.review_state?.items).toEqual(baseline.review_state.items)
    expect(first.updatedBaseline.review_state?.last_synced_en?.commit).toBe(other.provenance.devCommit)
    const changed = makeEnSnapshot(other.rawMdx.replace('80 GB', '100 GB'), 'delete-entities', '4'.repeat(40))
    const second = await draft(other, changed, first.updatedBaseline, first.candidateSourceMd)
    expect(second.status).toBe('drafted')
    if (second.status !== 'drafted') return
    expect(second.candidateSourceMd).toContain('中国站最大容量为 50 GB。')
    expect(second.providerUsed.unitCount).toBe(0)
    expect(second.todos.some(t => t.kind === 'manual-zh-conflict')).toBe(true)
  })

  it('links a unique older Chinese heading as a lead only, leaving ambiguous matches unlinked', async () => {
    const baseEn = makeEnSnapshot('# Title\n\n## Custom groups\\{#custom-groups}\n\nPreview.\n')
    const newEn = makeEnSnapshot(baseEn.rawMdx.replace('Preview.', 'Available.'), 'delete-entities', '2'.repeat(40))
    for (const ambiguous of [false, true]) {
      const sourceMdText = '# 标题\n\n## 权限组\\{#custom-group}\n\n旧版。\n' +
        (ambiguous ? '\n## 权限组预览\\{#custom-groups-private-preview}\n\n旧版。\n' : '')
      const baseline = makeBaseline('delete-entities', baseEn, sourceMdText)
      const result = await executeDraftEngine({
        pageId: 'delete-entities', pageConfig: incrementalConfig, newEn, baseEn,
        curZh: { hasSourceMd: true, sourceMdText, hasBaselineJson: true, baseline, lifecycleState: 'ready' },
        llmProvider: { name: 'offline', draft: async () => { throw new Error('Unexpected write') } },
        contractSupport: loadLocalizedContractSupport({ repositoryRoot: repoRoot }),
      })
      expect(result.status).toBe('drafted')
      if (result.status !== 'drafted') return
      expect(result.candidateSourceMd).toBe(sourceMdText)
      const body = renderPrBody(buildPrBodyInputFromDraftResult(result, { repo: 'zilliztech/zdoc', branch: 'translate/zh-guides-delete-entities' }))
      expect(result.todos.find(t => t.kind === 'heading-rename')?.sectionAnchor).toBe('custom-groups')
      if (ambiguous) {
        expect(body).not.toContain('source.md?plain=1#L')
        expect(body).toContain('无法自动定位中文小节')
      } else {
        expect(body).toContain('建议查看')
        expect(body).toContain('中文 · 权限组')
        expect(body).toContain('英文 · Custom groups')
        expect(body).toContain('delete-entities.md?plain=1#L3)')
        expect(body).toContain('source.md?plain=1#L3)')
        expect(body).not.toContain('找不到对应的中文小节')
      }
    }
  })

  it('flags a change in button behavior even when the reviewer says aligned, without drafting over human text', async () => {
    const baseEn = makeEnSnapshot('# Title\n\nClick **Try Preview Features** to upgrade your cluster.\n')
    const newEn = makeEnSnapshot('# Title\n\nClick **Try Preview Features** to learn more about available features.\n', 'delete-entities', '2'.repeat(40))
    const original = '# 标题\n\n升级。\n'
    const sourceMdText = '---\ntitle: "标题"\n---\n\n# 标题\n\n单击**试用公测版新功能**升级集群。\n'
    const baseline = makeBaseline('delete-entities', baseEn, original)
    const result = await executeDraftEngine({
      pageId: 'delete-entities',
      pageConfig: incrementalConfig,
      curZh: { hasSourceMd: true, sourceMdText, hasBaselineJson: true, baseline, lifecycleState: 'ready' },
      newEn, baseEn,
      llmProvider: {
        name: 'offline',
        draft: async () => { throw new Error('Protected prose must not be drafted') },
        review: async () => ({ reviews: [{ id: '1', verdict: 'aligned', reason: '公测标记已经清理。' }] }),
      },
      contractSupport: loadLocalizedContractSupport({ repositoryRoot: repoRoot }),
    })
    expect(result.status).toBe('drafted')
    if (result.status !== 'drafted') return
    expect(result.candidateSourceMd).toBe(sourceMdText)
    expect(result.providerUsed.unitCount).toBe(0)
    const body = renderPrBody(buildPrBodyInputFromDraftResult(result, { repo: 'zilliztech/zdoc', branch: 'translate/zh-guides-delete-entities' }))
    expect(body).toContain('source.md?plain=1#L7)')
    expect(result.updatedBaseline.en_baseline.file_sha256).toBe(newEn.provenance.fileSha256)
    expect(result.updatedBaseline.review_state).toMatchObject({
      last_synced_en: { commit: baseEn.provenance.devCommit, sha256: baseEn.provenance.fileSha256 },
      items: [{
        id: expect.stringMatching(/^[a-f0-9]{12}$/), section: '__h1__', verdict: 'partial',
        observed_en: { commit: newEn.provenance.devCommit, sha256: newEn.provenance.fileSha256 },
      }],
    })
    expect(result.todos[0].review).toMatchObject({
      verdict: 'partial', reason: expect.stringContaining('升级集群'),
      suggestion: expect.stringMatching(/试用公测版新功能.*了解/),
    })
  })

  it('checks the resulting draft even for a new page and never invents a previous synced English version', async () => {
    const newEn = makeEnSnapshot('# New page\n\nThe cost goes down.\n')
    const result = await executeDraftEngine({
      pageId: 'delete-entities', pageConfig: incrementalConfig,
      curZh: { hasSourceMd: false, hasBaselineJson: false, lifecycleState: 'pending-initial-translation' },
      newEn, baseEn: null, contractSupport: loadLocalizedContractSupport({ repositoryRoot: repoRoot }),
      llmProvider: new FakeDraftLlmProvider({ responder: unit =>
        unit.maskedEnText.startsWith('#') ? '# 新页' : '费用从 4 元降至 1 元，降幅为 50%。' }),
    })
    expect(result.status).toBe('drafted')
    if (result.status !== 'drafted') return
    expect(result.candidateSourceMd).toContain('降幅为 50%')
    expect(result.updatedBaseline.review_state).toMatchObject({
      last_synced_en: null, items: [{ origin: 'rule', check: { rule: 'discount', scope: 'changed' } }],
    })
    expect(result.todos.find(t => t.kind === 'content-check')?.review?.suggestion).toContain('75%')
  })

  it('fails closed when openai provider env variables are missing', () => {
    expect(() =>
      createDraftLlmProvider({ provider: 'openai', env: {} }),
    ).toThrow(/ZDOC_DRAFT_LLM_BASE_URL/)
  })

  it('preserves Tier-3 customized ZH code block verbatim and retains customized_for_zh in baseline when EN deletes the code block', async () => {
    const contractSupport = loadLocalizedContractSupport({ repositoryRoot: repoRoot })
    const provider = new FakeDraftLlmProvider({
      responder: unit => unit.maskedEnText.replace('Updated intro.', '更新后的简介。'),
    })

    const baseEn = makeEnSnapshot(`---
title: "Tier3Remove"
---

# Tier3Remove

## Connect\\{#connect}

Intro.

\`\`\`python
print("en-original")
\`\`\`

\`\`\`bash
echo "kept-en-code"
\`\`\`

Outro.
`)
    const newEn = makeEnSnapshot(`---
title: "Tier3Remove"
---

# Tier3Remove

## Connect\\{#connect}

Updated intro.

\`\`\`bash
echo "kept-en-code-v2"
\`\`\`

Outro.
`, 'delete-entities', '2'.repeat(40))

    const curZh = `# Tier3Remove

## 连接\\{#connect}

简介。

\`\`\`python
# 中国站定制代码不能被静默删除
uri = "https://in01-cn.zillizcloud.com.cn"
\`\`\`

\`\`\`bash
echo "kept-en-code"
\`\`\`

结尾。
`
    const baseline = makeBaseline('delete-entities', baseEn, curZh)
    baseline.sections[1].code_blocks[0].customized_for_zh = true

    const res = await executeDraftEngine({
      pageId: 'delete-entities',
      pageConfig: incrementalConfig,
      curZh: {
        hasSourceMd: true,
        sourceMdText: curZh,
        hasBaselineJson: true,
        baseline,
        lifecycleState: 'ready',
      },
      newEn,
      baseEn,
      llmProvider: provider,
      contractSupport,
    })

    expect(res.status).toBe('drafted')
    if (res.status !== 'drafted') return

    expect(res.candidateSourceMd).toContain('# 中国站定制代码不能被静默删除')
    expect(res.candidateSourceMd).toContain('uri = "https://in01-cn.zillizcloud.com.cn"')
    expect(res.candidateSourceMd).toContain('echo "kept-en-code-v2"')
    expect(res.todos.some(t => t.kind === 'code-conflict' && t.zhCurrent?.includes('中国站定制代码不能被静默删除'))).toBe(true)

    const connectSec = res.updatedBaseline.sections.find(s => s.anchor === 'connect')!
    expect(connectSec.code_blocks).toHaveLength(2)
    expect(connectSec.code_blocks[0].customized_for_zh).toBe(true)
    expect(connectSec.code_blocks[0].lang).toBe('python')
    expect(connectSec.code_blocks[1].customized_for_zh).toBe(false)
    expect(connectSec.code_blocks[1].lang).toBe('bash')

    // Verify single-code-block section when EN deletes the only code block
    const singleBaseEn = makeEnSnapshot(`---
title: "SingleRemove"
---

# SingleRemove

## Code\\{#code}

Intro.

\`\`\`python
print("en")
\`\`\`
`)
    const singleNewEn = makeEnSnapshot(`---
title: "SingleRemove"
---

# SingleRemove

## Code\\{#code}

Updated intro.
`, 'delete-entities', '3'.repeat(40))
    const singleCurZh = `# SingleRemove

## 代码\\{#code}

简介。

\`\`\`python
print("zh-custom")
\`\`\`
`
    const singleBaseline = makeBaseline('delete-entities', singleBaseEn, singleCurZh)
    singleBaseline.sections[1].code_blocks[0].customized_for_zh = true

    const singleRes = await executeDraftEngine({
      pageId: 'delete-entities',
      pageConfig: incrementalConfig,
      curZh: {
        hasSourceMd: true,
        sourceMdText: singleCurZh,
        hasBaselineJson: true,
        baseline: singleBaseline,
        lifecycleState: 'ready',
      },
      newEn: singleNewEn,
      baseEn: singleBaseEn,
      llmProvider: provider,
      contractSupport,
    })
    expect(singleRes.status).toBe('drafted')
    if (singleRes.status !== 'drafted') return
    expect(singleRes.candidateSourceMd).toContain('print("zh-custom")')
    const singleCodeSec = singleRes.updatedBaseline.sections.find(s => s.anchor === 'code')!
    expect(singleCodeSec.code_blocks).toHaveLength(1)
    expect(singleCodeSec.code_blocks[0].customized_for_zh).toBe(true)
  })

  it('preserves ZH-only code block alongside an EN code block in the same section', async () => {
    const contractSupport = loadLocalizedContractSupport({ repositoryRoot: repoRoot })
    const provider = new FakeDraftLlmProvider({
      responder: unit => unit.maskedEnText.replace('Intro updated.', '更新后的简介。'),
    })

    const baseEn = makeEnSnapshot(`---
title: "ZhOnlyCode"
---

# ZhOnlyCode

## Setup\\{#setup}

Intro.

\`\`\`python
print("en-v1")
\`\`\`
`)
    const newEn = makeEnSnapshot(`---
title: "ZhOnlyCode"
---

# ZhOnlyCode

## Setup\\{#setup}

Intro updated.

\`\`\`python
print("en-v2")
\`\`\`
`, 'delete-entities', '2'.repeat(40))

    const curZh = `# ZhOnlyCode

## 安装\\{#setup}

简介。

\`\`\`bash
# 中国站独有镜像源配置
pip config set global.index-url https://pypi.tuna.tsinghua.edu.cn/simple
\`\`\`

\`\`\`python
print("en-v1")
\`\`\`
`
    const baseline = makeBaseline('delete-entities', baseEn, curZh)

    const res = await executeDraftEngine({
      pageId: 'delete-entities',
      pageConfig: incrementalConfig,
      curZh: {
        hasSourceMd: true,
        sourceMdText: curZh,
        hasBaselineJson: true,
        baseline,
        lifecycleState: 'ready',
      },
      newEn,
      baseEn,
      llmProvider: provider,
      contractSupport,
    })

    expect(res.status).toBe('drafted')
    if (res.status !== 'drafted') return
    expect(res.candidateSourceMd).toContain('# 中国站独有镜像源配置')
    expect(res.candidateSourceMd).toContain('https://pypi.tuna.tsinghua.edu.cn/simple')
    expect(res.candidateSourceMd).toContain('print("en-v2")')
    expect(res.todos.some(t => t.kind === 'code-conflict')).toBe(false)

    const setupSec = res.updatedBaseline.sections.find(s => s.anchor === 'setup')!
    expect(setupSec.code_blocks).toHaveLength(2)
    expect(setupSec.code_blocks[0]).toMatchObject({ lang: 'bash', customized_for_zh: true })
    expect(setupSec.code_blocks[1]).toMatchObject({ lang: 'python', customized_for_zh: false })
  })

  it('does not emit empty <NextChannel action="include"> wrapper on ambiguous merge with added NEXT wrapper', async () => {
    const contractSupport = loadLocalizedContractSupport({ repositoryRoot: repoRoot })
    let llmCalls = 0
    const provider = new FakeDraftLlmProvider({
      responder: () => {
        llmCalls += 1
        return 'unused'
      },
    })

    const baseEn = makeEnSnapshot(`---
title: "MergeNext"
---

# MergeNext

## Steps\\{#steps}

Step 1 original.

Step 2 original.
`)
    const curZh = `# MergeNext

## 步骤\\{#steps}

第一步原文。

**提示：** 中文独有夹层提示。

第二步原文。
`
    const newEn = makeEnSnapshot(`---
title: "MergeNext"
---

# MergeNext

## Steps\\{#steps}

<NextChannel action="include">

Step 1 and Step 2 merged into one step.

</NextChannel>
`, 'delete-entities', '2'.repeat(40))
    const baseline = makeBaseline('delete-entities', baseEn, curZh)

    const res = await executeDraftEngine({
      pageId: 'delete-entities',
      pageConfig: incrementalConfig,
      curZh: {
        hasSourceMd: true,
        sourceMdText: curZh,
        hasBaselineJson: true,
        baseline,
        lifecycleState: 'ready',
      },
      newEn,
      baseEn,
      llmProvider: provider,
      contractSupport,
    })

    expect(res.status).toBe('drafted')
    if (res.status !== 'drafted') return
    expect(llmCalls).toBe(0)
    expect(res.candidateSourceMd).not.toContain('<NextChannel')
    expect(res.candidateSourceMd).not.toContain('</NextChannel>')
    expect(res.candidateSourceMd).toContain('第一步原文。')
    expect(res.candidateSourceMd).toContain('**提示：** 中文独有夹层提示。')
    expect(res.candidateSourceMd).toContain('第二步原文。')
    const todo = res.todos.find(t => t.sectionAnchor === 'steps')
    expect(todo).toBeDefined()
    expect(todo?.enAfter).toContain('<NextChannel action="include">')
    expect(todo?.enAfter).toContain('Step 1 and Step 2 merged into one step.')
  })

  it('handles same-language multi-code-block deletion (1D & 1E) and ZH-only python before EN python (1F & 1H) end-to-end', async () => {
    const contractSupport = loadLocalizedContractSupport({ repositoryRoot: repoRoot })
    const provider = new FakeDraftLlmProvider({
      responder: unit => unit.maskedEnText,
    })

    // 1D: 2 python blocks; B1 customized deleted by EN, B2 uncustomized kept by EN
    const baseEn1D = makeEnSnapshot(`---
title: "CodeAlign1D"
---

# CodeAlign1D

## Connect\\{#connect}

Intro.

\`\`\`python
print("block-1-en")
\`\`\`

\`\`\`python
client = 1
\`\`\`
`)
    const newEn1D = makeEnSnapshot(`---
title: "CodeAlign1D"
---

# CodeAlign1D

## Connect\\{#connect}

Intro.

\`\`\`python
client = 1
\`\`\`
`, 'delete-entities', '2'.repeat(40))
    const curZh1D = `# CodeAlign1D

## 连接\\{#connect}

简介。

\`\`\`python
# 中国站定制 block 1
uri = "https://in01-cn.zillizcloud.com.cn"
\`\`\`

\`\`\`python
client = 1
\`\`\`
`
    const baseline1D = makeBaseline('delete-entities', baseEn1D, curZh1D)
    baseline1D.sections[1].code_blocks[0].customized_for_zh = true

    const res1D = await executeDraftEngine({
      pageId: 'delete-entities',
      pageConfig: incrementalConfig,
      curZh: { hasSourceMd: true, sourceMdText: curZh1D, hasBaselineJson: true, baseline: baseline1D, lifecycleState: 'ready' },
      newEn: newEn1D,
      baseEn: baseEn1D,
      llmProvider: provider,
      contractSupport,
    })
    expect(res1D.status).toBe('drafted')
    if (res1D.status !== 'drafted') return
    expect(res1D.candidateSourceMd).toContain('# 中国站定制 block 1')
    expect(res1D.candidateSourceMd).toContain('client = 1')
    expect(res1D.todos.some(t => t.kind === 'code-conflict')).toBe(true)
    expect(res1D.todos.some(t => t.kind === 'ambiguous-merge')).toBe(false)
    expect(res1D.updatedBaseline.sections[1].code_blocks).toHaveLength(2)

    // 1E: 2 python blocks; B1 uncustomized deleted by EN, B2 customized kept by EN (with EN modification or kept unchanged)
    const baseEn1E = makeEnSnapshot(`---
title: "CodeAlign1E"
---

# CodeAlign1E

## Connect\\{#connect}

Intro.

\`\`\`python
print("block-1-en")
\`\`\`

\`\`\`python
# block 2 keep unchanged
uri = "https://cloud.zilliz.com"
\`\`\`
`)
    const newEn1E = makeEnSnapshot(`---
title: "CodeAlign1E"
---

# CodeAlign1E

## Connect\\{#connect}

Intro.

\`\`\`python
# block 2 keep unchanged
uri = "https://cloud.zilliz.com"
\`\`\`
`, 'delete-entities', '3'.repeat(40))
    const curZh1E = `# CodeAlign1E

## 连接\\{#connect}

简介。

\`\`\`python
print("block-1-en")
\`\`\`

\`\`\`python
# 中国站定制 block 2 (kept by EN)
uri = "https://in01-cn.zillizcloud.com.cn"
\`\`\`
`
    const baseline1E = makeBaseline('delete-entities', baseEn1E, curZh1E)
    baseline1E.sections[1].code_blocks[1].customized_for_zh = true

    const res1E = await executeDraftEngine({
      pageId: 'delete-entities',
      pageConfig: incrementalConfig,
      curZh: { hasSourceMd: true, sourceMdText: curZh1E, hasBaselineJson: true, baseline: baseline1E, lifecycleState: 'ready' },
      newEn: newEn1E,
      baseEn: baseEn1E,
      llmProvider: provider,
      contractSupport,
    })
    expect(res1E.status).toBe('drafted')
    if (res1E.status !== 'drafted') return
    expect(res1E.candidateSourceMd).not.toContain('print("block-1-en")')
    expect(res1E.candidateSourceMd).toContain('# 中国站定制 block 2 (kept by EN)')
    expect(res1E.candidateSourceMd.match(/```python/g)?.length).toBe(1)
    expect(res1E.todos.some(t => t.kind === 'code-conflict')).toBe(false)
    expect(res1E.updatedBaseline.sections[1].code_blocks).toHaveLength(1)
    expect(res1E.updatedBaseline.sections[1].code_blocks[0].customized_for_zh).toBe(true)

    // 1E variant where EN also modifies kept block B2 slightly (e.g. cloud.zilliz.com -> in01.zillizcloud.com)
    const newEn1EMod = makeEnSnapshot(`---
title: "CodeAlign1E"
---

# CodeAlign1E

## Connect\\{#connect}

Intro.

\`\`\`python
# block 2 keep unchanged
uri = "https://in01.zillizcloud.com"
\`\`\`
`, 'delete-entities', '4'.repeat(40))
    const res1EMod = await executeDraftEngine({
      pageId: 'delete-entities',
      pageConfig: incrementalConfig,
      curZh: { hasSourceMd: true, sourceMdText: curZh1E, hasBaselineJson: true, baseline: baseline1E, lifecycleState: 'ready' },
      newEn: newEn1EMod,
      baseEn: baseEn1E,
      llmProvider: provider,
      contractSupport,
    })
    expect(res1EMod.status).toBe('drafted')
    if (res1EMod.status !== 'drafted') return
    expect(res1EMod.candidateSourceMd).not.toContain('print("block-1-en")')
    expect(res1EMod.candidateSourceMd).toContain('# 中国站定制 block 2 (kept by EN)')
    expect(res1EMod.candidateSourceMd.match(/```python/g)?.length).toBe(1)
    expect(res1EMod.todos.filter(t => t.kind === 'code-conflict')).toHaveLength(1)

    // 1F & 1H: ZH-only python block BEFORE EN python block
    const baseEn1FH = makeEnSnapshot(`---
title: "CodeAlign1FH"
---

# CodeAlign1FH

## Connect\\{#connect}

Intro.

\`\`\`python
val = 1
\`\`\`
`)
    const curZh1FH = `# CodeAlign1FH

## 连接\\{#connect}

简介。

\`\`\`python
zh_extra = "cn-only"
\`\`\`

\`\`\`python
val = 1
\`\`\`
`
    const baseline1FH = makeBaseline('delete-entities', baseEn1FH, curZh1FH)

    // 1F: EN deletes val = 1
    const newEn1F = makeEnSnapshot(`---
title: "CodeAlign1FH"
---

# CodeAlign1FH

## Connect\\{#connect}

Intro.
`, 'delete-entities', '5'.repeat(40))
    const res1F = await executeDraftEngine({
      pageId: 'delete-entities',
      pageConfig: incrementalConfig,
      curZh: { hasSourceMd: true, sourceMdText: curZh1FH, hasBaselineJson: true, baseline: baseline1FH, lifecycleState: 'ready' },
      newEn: newEn1F,
      baseEn: baseEn1FH,
      llmProvider: provider,
      contractSupport,
    })
    expect(res1F.status).toBe('drafted')
    if (res1F.status !== 'drafted') return
    expect(res1F.candidateSourceMd).toContain('zh_extra = "cn-only"')
    expect(res1F.candidateSourceMd).not.toContain('val = 1')
    expect(res1F.todos.some(t => t.kind === 'code-conflict')).toBe(false)

    // 1H: EN modifies val = 1 -> val = 2
    const newEn1H = makeEnSnapshot(`---
title: "CodeAlign1FH"
---

# CodeAlign1FH

## Connect\\{#connect}

Intro.

\`\`\`python
val = 2
\`\`\`
`, 'delete-entities', '6'.repeat(40))
    const res1H = await executeDraftEngine({
      pageId: 'delete-entities',
      pageConfig: incrementalConfig,
      curZh: { hasSourceMd: true, sourceMdText: curZh1FH, hasBaselineJson: true, baseline: baseline1FH, lifecycleState: 'ready' },
      newEn: newEn1H,
      baseEn: baseEn1FH,
      llmProvider: provider,
      contractSupport,
    })
    expect(res1H.status).toBe('drafted')
    if (res1H.status !== 'drafted') return
    expect(res1H.candidateSourceMd).toContain('zh_extra = "cn-only"')
    expect(res1H.candidateSourceMd).toContain('val = 2')
    expect(res1H.candidateSourceMd).not.toContain('val = 1')
    expect(res1H.todos.some(t => t.kind === 'code-conflict')).toBe(false)
  })

  it('preserves human-edited Prod prose in CURRENT view when 1:1 paragraph is wrapped in <NextChannel action="include"> (2D)', async () => {
    const contractSupport = loadLocalizedContractSupport({ repositoryRoot: repoRoot })
    let llmCalls = 0
    const provider = new FakeDraftLlmProvider({
      responder: () => {
        llmCalls += 1
        return 'unused'
      },
    })

    const baseEn = makeEnSnapshot(`---
title: "ZhEdited2D"
---

# ZhEdited2D

## Steps\\{#steps}

Step 1 original.
`)
    const reviewedZh = `# ZhEdited2D

## 步骤\\{#steps}

第一步原译文。
`
    const humanEditedZh = `# ZhEdited2D

## 步骤\\{#steps}

第一步人工精修（现网可见）。
`
    const newEn = makeEnSnapshot(`---
title: "ZhEdited2D"
---

# ZhEdited2D

## Steps\\{#steps}

<NextChannel action="include">

Step 1 updated in NEXT.

</NextChannel>
`, 'delete-entities', '2'.repeat(40))
    const baseline = makeBaseline('delete-entities', baseEn, reviewedZh)

    const res = await executeDraftEngine({
      pageId: 'delete-entities',
      pageConfig: incrementalConfig,
      curZh: {
        hasSourceMd: true,
        sourceMdText: humanEditedZh,
        hasBaselineJson: true,
        baseline,
        lifecycleState: 'ready',
      },
      newEn,
      baseEn,
      llmProvider: provider,
      contractSupport,
    })

    expect(res.status).toBe('drafted')
    if (res.status !== 'drafted') return
    expect(llmCalls).toBe(0)
    expect(res.candidateSourceMd).not.toContain('<NextChannel')
    expect(res.candidateSourceMd).not.toContain('</NextChannel>')
    expect(projectChannelPreview(res.candidateSourceMd, 'current')).toContain('第一步人工精修（现网可见）。')
    const todo = res.todos.find(t => t.kind === 'manual-zh-conflict')
    expect(todo).toBeDefined()
    expect(todo?.enAfter).toContain('<NextChannel action="include">')
    expect(todo?.enAfter).toContain('Step 1 updated in NEXT.')
    expect(todo?.zhCurrent).toBe('第一步人工精修（现网可见）。')
  })

  it('runDraft rejects zh_only with ZH_ONLY_DRAFT_FORBIDDEN and validates cloud_page + multi-manual publish targets', async () => {
    const dir = realpathSync(mkdtempSync(path.join(tmpdir(), 'localized-draft-cdwp4-')))
    try {
      const root = path.join(dir, 'localized-docs/zh-CN/guides')
      const devRoot = path.join(dir, 'dev')
      mkdirSync(path.join(root, 'pages/zh-only-page'), { recursive: true })
      mkdirSync(path.join(root, 'pages/cloud-byoc-page'), { recursive: true })
      writeFileSync(joinPath(root, 'Variables.json'), JSON.stringify({ endpoint: 'https://cloud.zilliz.com.cn' }))

      // 1) zh_only -> blocked with ZH_ONLY_DRAFT_FORBIDDEN
      writeFileSync(
        joinPath(root, 'pages/zh-only-page/page.yaml'),
        'schema_version: 1\nmode: zh_only\npublish:\n  - manual: guides\n    path: tutorials/zh-only-page\n',
      )
      writeFileSync(joinPath(root, 'pages/zh-only-page/source.md'), '# 仅中文页\n\n仅中文说明。\n')

      const outZhOnly = path.join(dir, 'out-zh-only')
      const codeZhOnly = await runDraft(
        {
          root,
          page: 'zh-only-page',
          enNew: path.join(dir, 'unused.md'),
          out: outZhOnly,
        },
        () => {},
        () => {},
        repoRoot,
      )
      expect(codeZhOnly).toBe(1)
      const zhOnlyReport = JSON.parse(readFileSync(path.join(outZhOnly, 'draft-report.json'), 'utf8'))
      expect(zhOnlyReport.status).toBe('blocked')
      expect(zhOnlyReport.diagnostics[0].code).toBe('ZH_ONLY_DRAFT_FORBIDDEN')

      // 2) cloud_page + guides-byoc + dual-manual publish
      const devCommit = '3'.repeat(40)
      const enText = '---\ntitle: "BYOC Cloud"\nslug: /cloud-byoc-page\n---\n\n# BYOC Cloud\n\n## Intro {#intro}\n\nHello BYOC world.\n'
      const strippedEn = stripEnShell(enText)
      if ('errors' in strippedEn) throw new Error('stripEnShell failed')
      const channels = computeChannelDigests(strippedEn.body)
      const enPath = 'content/en/byoc/cloud-byoc-page.md'
      const receiptRel = cloudReceiptPath('cloud-byoc-page')
      mkdirSync(path.dirname(path.join(devRoot, enPath)), { recursive: true })
      mkdirSync(path.dirname(path.join(devRoot, receiptRel)), { recursive: true })
      writeFileSync(path.join(devRoot, enPath), enText)
      writeFileSync(
        path.join(devRoot, receiptRel),
        JSON.stringify({
          schema_version: 1,
          page_id: 'cloud-byoc-page',
          master_sha: '9'.repeat(40),
          dev_commit: '2'.repeat(40),
          channel: null,
          source_sha256: sha256Hex('source'),
          shared_config_sha256: sha256Hex('shared-config'),
          outputs: [{
            manual: 'guides-byoc',
            path: enPath,
            sha256: sha256Hex(enText),
            channels: { current_sha256: channels.currentSha256, next_sha256: channels.nextSha256 },
          }],
        }, null, 2),
      )
      writeFileSync(
        joinPath(root, 'pages/cloud-byoc-page/page.yaml'),
        `schema_version: 1
mode: incremental
en_source:
  manual: guides-byoc
  cloud_page: cloud-byoc-page
publish:
  - manual: guides
    path: tutorials/cloud-byoc-page
  - manual: guides-byoc
    path: tutorials/byoc/cloud-byoc-page
`,
      )

      const provider = new FakeDraftLlmProvider({
        responder: unit => unit.maskedEnText.replace('Hello BYOC world.', '你好 BYOC 世界。'),
      })
      const outCloud = path.join(dir, 'out-cloud')
      const codeCloud = await runDraft(
        {
          root,
          page: 'cloud-byoc-page',
          enNew: path.join(devRoot, enPath),
          enNewManifest: path.join(devRoot, receiptRel),
          devRoot,
          devCommit,
          out: outCloud,
          localeContractRoot: repoRoot,
          llmProvider: provider,
        },
        () => {},
        () => {},
        repoRoot,
      )
      expect(codeCloud).toBe(0)
      const cloudReport = JSON.parse(readFileSync(path.join(outCloud, 'draft-report.json'), 'utf8'))
      expect(cloudReport.status).toBe('drafted')
      const draftedBaseline = JSON.parse(readFileSync(path.join(outCloud, '.baseline.json'), 'utf8')) as BaselineJson
      expect(draftedBaseline.en_baseline.cloud_page).toBe('cloud-byoc-page')
      expect(draftedBaseline.en_baseline.manual).toBe('guides-byoc')
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('translates promoted <NextChannel> Admonition with inner prose and post-assembly gate rejects empty <Admonition> shells', async () => {
    const contractSupport = loadLocalizedContractSupport({ repositoryRoot: repoRoot })
    const baseEnRaw = `---\ntitle: "Filtering"\n---\n\nimport Admonition from '@theme/Admonition';\n\n# Filtering\n\n## Logical operators\\{#logical-operators}\n\nLogical operators combine conditions.\n\n<NextChannel action="include">\n\n<Admonition type="info" icon="📘" title="Notes">\n\nEach condition can use its own index.\n\n</Admonition>\n\n</NextChannel>\n`
    const newEnRaw = `---\ntitle: "Filtering"\n---\n\nimport Admonition from '@theme/Admonition';\n\n# Filtering\n\n## Logical operators\\{#logical-operators}\n\nLogical operators combine conditions.\n\n<Admonition type="info" icon="📘" title="Notes">\n\nEach condition can use its own index.\n\n</Admonition>\n`
    const curZhRaw = `# 过滤\n\n## 逻辑操作符\\{#logical-operators}\n\n逻辑操作符用于组合多个条件。\n`

    const baseEn = makeEnSnapshot(baseEnRaw, 'basic-filtering-operators', 'a'.repeat(40))
    const newEn = makeEnSnapshot(newEnRaw, 'basic-filtering-operators', 'b'.repeat(40))
    const baseline = makeBaseline('basic-filtering-operators', baseEn, curZhRaw)
    const provider = new FakeDraftLlmProvider({
      responder: unit =>
        unit.maskedEnText.replace(
          'Each condition can use its own index.',
          '每个条件都可以使用各自匹配的索引。',
        ),
    })

    const res = await executeDraftEngine({
      pageId: 'basic-filtering-operators',
      pageConfig: {
        schema_version: 1,
        mode: 'incremental',
        en_source: { manual: 'guides', shared_page: 'basic-filtering-operators' },
        publish: [{ manual: 'guides', path: 'tutorials/basic-filtering-operators' }],
      },
      curZh: {
        hasSourceMd: true,
        sourceMdText: curZhRaw,
        hasBaselineJson: true,
        baseline,
        lifecycleState: 'ready',
      },
      newEn,
      baseEn,
      llmProvider: provider,
      contractSupport,
    })

    expect(res.status).toBe('drafted')
    if (res.status !== 'drafted') return
    expect(res.candidateSourceMd).toContain('<Admonition type="info" icon="📘" title="说明">')
    expect(res.candidateSourceMd).toContain('每个条件都可以使用各自匹配的索引。')
    expect(res.candidateSourceMd).not.toMatch(/<Admonition\b[^>]*>\s*<\/Admonition>/u)

    // Defense-in-depth gate: an empty <Admonition> directly in EN must be rejected rather than emitted
    const emptyEnRaw = `---\ntitle: "Empty"\n---\n\nimport Admonition from '@theme/Admonition';\n\n# Empty\n\n## Details\\{#details}\n\n<Admonition type="info" title="Notes">\n\n</Admonition>\n`
    const emptyNewEn = makeEnSnapshot(emptyEnRaw, 'empty-admonition-page', 'c'.repeat(40))
    const gateRes = await executeDraftEngine({
      pageId: 'empty-admonition-page',
      pageConfig: {
        schema_version: 1,
        mode: 'incremental',
        en_source: { manual: 'guides', shared_page: 'empty-admonition-page' },
        publish: [{ manual: 'guides', path: 'tutorials/empty-admonition-page' }],
      },
      curZh: {
        hasSourceMd: false,
        hasBaselineJson: false,
        lifecycleState: 'pending-initial-translation',
      },
      newEn: emptyNewEn,
      baseEn: null,
      llmProvider: new FakeDraftLlmProvider(),
      contractSupport,
    })
    expect(gateRes.status).toBe('blocked')
    if (gateRes.status === 'blocked') {
      expect(gateRes.reason).toBe('llm-gate-rejected')
      expect(gateRes.gateViolations?.some(v => v.includes('EMPTY_ADMONITION_BLOCK'))).toBe(true)
    }
  })

  it('keeps both paragraphs behind a table and requires a decision before merging them', async () => {
    const contractSupport = loadLocalizedContractSupport({ repositoryRoot: repoRoot })
    const baseEnRaw = `---\ntitle: "Filtering"\n---\n\n# Filtering\n\n## Vector NULL\\{#vector-null}\n\nLead-in paragraph.\n\n| Expr | Hits |\n| --- | --- |\n| a | 1 |\n\nFirst trailing paragraph.\n\nSecond trailing paragraph.\n`
    const newEnRaw = `---\ntitle: "Filtering"\n---\n\n# Filtering\n\n## Vector NULL\\{#vector-null}\n\nLead-in paragraph.\n\n| Expr | Hits |\n| --- | --- |\n| a | 1 |\n\nMerged single trailing paragraph.\n`
    const curZhRaw = `# 过滤\n\n## 向量 NULL\\{#vector-null}\n\n导语段落。\n\n| 表达式 | 命中 |\n| --- | --- |\n| a | 1 |\n\n第一段结尾说明。\n\n第二段结尾说明。\n`

    const baseEn = makeEnSnapshot(baseEnRaw, 'basic-filtering-operators', 'a'.repeat(40))
    const newEn = makeEnSnapshot(newEnRaw, 'basic-filtering-operators', 'b'.repeat(40))
    const baseline = makeBaseline('basic-filtering-operators', baseEn, curZhRaw)

    const seenUnits: DraftLlmRequest['units'][number][] = []
    const provider = new FakeDraftLlmProvider({
      responder: unit => {
        seenUnits.push(unit)
        return '合并后的精简结尾说明。'
      },
    })

    const res = await executeDraftEngine({
      pageId: 'basic-filtering-operators',
      pageConfig: {
        schema_version: 1,
        mode: 'incremental',
        en_source: { manual: 'guides', shared_page: 'basic-filtering-operators' },
        publish: [{ manual: 'guides', path: 'tutorials/basic-filtering-operators' }],
      },
      curZh: {
        hasSourceMd: true,
        sourceMdText: curZhRaw,
        hasBaselineJson: true,
        baseline,
        lifecycleState: 'ready',
      },
      newEn,
      baseEn,
      llmProvider: provider,
      contractSupport,
    })

    expect(res.status).toBe('drafted')
    if (res.status !== 'drafted') return
    expect(seenUnits).toHaveLength(0)
    expect(res.candidateSourceMd).toBe(curZhRaw)
    const todo = res.todos.find(t => t.sectionAnchor === 'vector-null')!
    expect(todo.kind).toBe('ambiguous-merge')
    expect(todo.review?.check?.rule).toBe('prose-loss')
    expect(todo.zhCandidate).toBeUndefined()
  })

  it('protects the translation of an explicitly deleted paragraph with zero LLM calls', async () => {
    const contractSupport = loadLocalizedContractSupport({ repositoryRoot: repoRoot })
    const baseEnRaw = `---\ntitle: "Filtering"\n---\n\n# Filtering\n\n## Range\\{#range}\n\nUse range operators.\n\nThis is useful when you want to check for membership in a list of values.\n`
    const newEnRaw = `---\ntitle: "Filtering"\n---\n\n# Filtering\n\n## Range\\{#range}\n\nUse range operators.\n`
    const curZhRaw = `# 过滤\n\n## 范围\\{#range}\n\n使用范围操作符。\n\n需要检查某个值是否属于值列表时，这种方法非常有用。\n`

    const baseEn = makeEnSnapshot(baseEnRaw, 'basic-filtering-operators', 'a'.repeat(40))
    const newEn = makeEnSnapshot(newEnRaw, 'basic-filtering-operators', 'b'.repeat(40))
    const baseline = makeBaseline('basic-filtering-operators', baseEn, curZhRaw)

    let llmCalls = 0
    const provider = new FakeDraftLlmProvider({
      responder: () => {
        llmCalls += 1
        return 'unused'
      },
    })

    const res = await executeDraftEngine({
      pageId: 'basic-filtering-operators',
      pageConfig: {
        schema_version: 1,
        mode: 'incremental',
        en_source: { manual: 'guides', shared_page: 'basic-filtering-operators' },
        publish: [{ manual: 'guides', path: 'tutorials/basic-filtering-operators' }],
      },
      curZh: {
        hasSourceMd: true,
        sourceMdText: curZhRaw,
        hasBaselineJson: true,
        baseline,
        lifecycleState: 'ready',
      },
      newEn,
      baseEn,
      llmProvider: provider,
      contractSupport,
    })

    expect(res.status).toBe('drafted')
    if (res.status !== 'drafted') return
    expect(llmCalls).toBe(0)
    expect(res.candidateSourceMd).toContain('使用范围操作符。')
    expect(res.candidateSourceMd).toContain('这种方法非常有用')
    expect(renderPrBody(buildPrBodyInputFromDraftResult(res))).toContain('1 项必须确认')
    const todo = res.todos.find(t => t.sectionAnchor === 'range')!
    expect(todo.kind).toBe('en-deleted')
    expect(todo.enAfter).toBe('')
  })

  it('preserves ZH-only <TabItem> and enclosed code block order inside unchanged Tabs gaps (get-and-scalar-query regression)', async () => {
    const contractSupport = loadLocalizedContractSupport({ repositoryRoot: repoRoot })
    const baseEnRaw = `---
title: "Get and Scalar Query"
---

# Get and Scalar Query

## Query\\{#query}

Run a query.

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

\`\`\`python
res = client.query(collection_name="test")
\`\`\`

</TabItem>

<TabItem value='bash'>

\`\`\`bash
curl --request POST https://example.com
\`\`\`

</TabItem>
</Tabs>
`
    const newEnRaw = baseEnRaw.replace('Run a query.', 'Run a scalar query.')
    const curZhRaw = `# 查询

## 查询\\{#query}

执行查询。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"cURL","value":"bash"},{"label":"Zilliz CLI","value":"shell"}]}>
<TabItem value='python'>

\`\`\`python
res = client.query(collection_name="test")
\`\`\`

</TabItem>

<TabItem value='bash'>

\`\`\`bash
curl --request POST https://example.com
\`\`\`

</TabItem>

<TabItem value='shell'>

\`\`\`shell
# Zilliz CLI
\`\`\`

</TabItem>
</Tabs>
`
    const baseEn = makeEnSnapshot(baseEnRaw, 'get-and-scalar-query', 'a'.repeat(40))
    const newEn = makeEnSnapshot(newEnRaw, 'get-and-scalar-query', 'b'.repeat(40))
    const baseline = makeBaseline('get-and-scalar-query', baseEn, curZhRaw)
    const provider = new FakeDraftLlmProvider({
      responder: () => '执行标量查询。',
    })

    const res = await executeDraftEngine({
      pageId: 'get-and-scalar-query',
      pageConfig: {
        schema_version: 1,
        mode: 'incremental',
        en_source: { manual: 'guides', shared_page: 'get-and-scalar-query' },
        publish: [{ manual: 'guides', path: 'tutorials/get-and-scalar-query' }],
      },
      curZh: {
        hasSourceMd: true,
        sourceMdText: curZhRaw,
        hasBaselineJson: true,
        baseline,
        lifecycleState: 'ready',
      },
      newEn,
      baseEn,
      llmProvider: provider,
      contractSupport,
    })

    expect(res.status).toBe('drafted')
    if (res.status !== 'drafted') return
    expect(res.candidateSourceMd).toContain('执行标量查询。')
    const shellOpen = res.candidateSourceMd.indexOf("<TabItem value='shell'>")
    const shellCode = res.candidateSourceMd.indexOf('```shell\n# Zilliz CLI\n```')
    expect(shellOpen).toBeGreaterThan(-1)
    expect(shellCode).toBeGreaterThan(shellOpen)
  })

  it('preserves differently ordered/subset ZH <Tabs> verbatim when EN Tabs gap is unchanged (use-number-field regression)', async () => {
    const contractSupport = loadLocalizedContractSupport({ repositoryRoot: repoRoot })
    const baseEnRaw = `---
title: "Use Number Field"
---

# Use Number Field

## Set index params\\{#set-index-params}

Refer to [Index Explained](./indexes).

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

\`\`\`python
idx = "py"
\`\`\`

</TabItem>

<TabItem value='go'>

\`\`\`go
idx := "go"
\`\`\`

</TabItem>

<TabItem value='rust'>

\`\`\`rust
let idx = "rs";
\`\`\`

</TabItem>

<TabItem value='javascript'>

\`\`\`javascript
const idx = "js";
\`\`\`

</TabItem>

<TabItem value='csharp'>

\`\`\`csharp
var idx = "cs";
\`\`\`

</TabItem>

<TabItem value='bash'>

\`\`\`bash
echo "sh"
\`\`\`

</TabItem>
</Tabs>
`
    const newEnRaw = baseEnRaw.replace('./indexes', './autoindex-explained')
    const curZhRaw = `# 使用数值字段

## 设置索引参数\\{#set-index-params}

请参考 [索引说明](./indexes)。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"NodeJS","value":"javascript"},{"label":"Go","value":"go"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

\`\`\`python
idx = "py"
\`\`\`

</TabItem>

<TabItem value='javascript'>

\`\`\`javascript
const idx = "js";
\`\`\`

</TabItem>

<TabItem value='go'>

\`\`\`go
idx := "go"
\`\`\`

</TabItem>

<TabItem value='bash'>

\`\`\`bash
echo "sh"
\`\`\`

</TabItem>
</Tabs>
`
    const baseEn = makeEnSnapshot(baseEnRaw, 'use-number-field', 'a'.repeat(40))
    const newEn = makeEnSnapshot(newEnRaw, 'use-number-field', 'b'.repeat(40))
    const baseline = makeBaseline('use-number-field', baseEn, curZhRaw)
    const provider = new FakeDraftLlmProvider({
      responder: unit => `请参考 [AUTOINDEX]${unit.expectedPlaceholders.join('')}。`,
    })

    const res = await executeDraftEngine({
      pageId: 'use-number-field',
      pageConfig: {
        schema_version: 1,
        mode: 'incremental',
        en_source: { manual: 'guides', shared_page: 'use-number-field' },
        publish: [{ manual: 'guides', path: 'tutorials/use-number-field' }],
      },
      curZh: {
        hasSourceMd: true,
        sourceMdText: curZhRaw,
        hasBaselineJson: true,
        baseline,
        lifecycleState: 'ready',
      },
      newEn,
      baseEn,
      llmProvider: provider,
      contractSupport,
    })

    expect(res.status).toBe('drafted')
    if (res.status !== 'drafted') return
    expect(res.candidateSourceMd).toContain('请参考 [AUTOINDEX](./autoindex-explained)。')
    expect(res.candidateSourceMd).not.toContain("<TabItem value='csharp'>")
    const goOpen = res.candidateSourceMd.indexOf("<TabItem value='go'>")
    const goCode = res.candidateSourceMd.indexOf('```go\nidx := "go"\n```')
    expect(goOpen).toBeGreaterThan(-1)
    expect(goCode).toBeGreaterThan(goOpen)
  })
})

function joinPath(...parts: string[]): string {
  return path.join(...parts)
}
