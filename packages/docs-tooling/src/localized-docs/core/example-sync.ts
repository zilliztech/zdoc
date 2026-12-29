import { applyTier2CodeRules, type CodeSyncRule } from './code-sync.ts'
import type { ReviewTodo } from './diff.ts'
import { exampleDecisions, inspectFacts, type ExampleUnit, type InspectExamples } from './example-review.ts'
import { normalizeCodeFenceLang, type SectionNode } from './sections.ts'
import type { ReviewProvider } from './semantic-review.ts'
import type { BaselineJson } from './types.ts'

export interface ExamplePlan {
  local: SectionNode
  synced?: { ordinal: number; enSha: string }
  raw: string
  todo: ReviewTodo
}

// Compare both rendered versions. A new channel wrapper may duplicate an
// entire Tabs group even when only a single Python call has changed.
function example(section: SectionNode, channel: 'current' | 'next') {
  const blocks = section.blocks.filter(b => b.kind !== 'channel-open' && b.kind !== 'channel-close' &&
    (b.channel === 'shared' || b.channel === channel))
  const python = blocks.filter(b => b.code && normalizeCodeFenceLang(b.code.lang) === 'python')
  if (python.length !== 1 || blocks.some(b => b.code?.directives.length)) return
  const block = python[0]
  const rest = blocks.map(b => b === block ? '<python>' : b.sha256).join('/')
  return { block, rest }
}

function compare(before: SectionNode, after: SectionNode, local: SectionNode) {
  const base = example(before, 'current'), prod = example(after, 'current'), next = example(after, 'next')
  const zh = example(local, 'current')
  if (!base || !prod || !next || !zh || base.rest !== prod.rest || base.rest !== next.rest) return
  if (before.blocks.some(b => b.channel !== 'shared') || local.blocks.some(b => b.channel !== 'shared')) return
  const old = base.block
  const updated = prod.block.raw === old.raw ? next.block : prod.block
  const other = updated === next.block ? prod.block : next.block
  if (updated.raw === old.raw || (other.raw !== old.raw && other.raw !== updated.raw)) return
  if (![old, prod.block, next.block].every(b => b.tabValue === zh.block.tabValue)) return
  const sources: [string, string, string] = [old.code!.body, updated.code!.body, zh.block.code!.body]
  if (sources[1] === sources[2] || !sources[1].includes('pymilvus')) return
  return { before, after, local, sources, updated, zh: zh.block, both: other.raw === updated.raw }
}

type Candidate = NonNullable<ReturnType<typeof compare>>

// Accept only a single, complete literal keyword line. Removing that line
// must restore the localized example byte-for-byte. Never splice model text.
function replacement(c: Candidate, unit: ExampleUnit, rules?: readonly CodeSyncRule[]) {
  const [old, revised, local] = c.sources
  const target = applyTier2CodeRules(revised, rules).transformed
  const key = unit.parameter
  const value = unit.values[1]
  // An iterator's total limit may exceed the per-request result window.
  const iterator = unit.method !== 'search'
  const paging = typeof value === 'number' && (
    (key === 'limit' && (iterator || value <= 16384)) ||
    (key === 'batch_size' && iterator && value <= 16384)
  )
  const level = key === 'search_params' && value && typeof value === 'object' &&
    !value.metric_type && !value.params?.nprobe && value.params?.level && value.params.level <= 5
  if (!paging && !level) return
  const lines = target.split('\n')
  const index = lines.findIndex(line => line.trimStart().startsWith(key + '='))
  if (index < 0 || !/^\s*\w+=(?:\d+|\{["']params["']:\s*\{["']level["']:\s*\d+\}\}),\s*$/.test(lines[index])) return
  if (unit.chinese === 'absent') lines.splice(index, 1)
  else if (unit.chinese === 'previous' && paging && typeof unit.values[0] === 'number') {
    lines[index] = lines[index].replace(/=\d+,/, '=' + unit.values[0] + ',')
  } else return
  if (lines.join('\n') !== local || (unit.change !== 'renamed' && unit.chinese === 'previous' &&
      applyTier2CodeRules(old, rules).transformed !== local)) return
  const offset = c.zh.start - c.local.start
  if (!local || c.zh.raw.split(local).length !== 2 || c.local.raw.slice(offset, offset + c.zh.raw.length) !== c.zh.raw) return
  return c.local.raw.slice(0, offset) + c.zh.raw.replace(local, () => target) + c.local.raw.slice(offset + c.zh.raw.length)
}

function settingLabel(unit: ExampleUnit): string {
  const value = unit.values[1]
  if (!value || typeof value !== 'object') return unit.parameter + '=' + value
  return [value.metric_type && 'metric_type=' + value.metric_type,
    value.params?.nprobe && 'nprobe=' + value.params.nprobe,
    value.params?.level && 'level=' + value.params.level].filter(Boolean).join('、')
}

export async function planExampleUpdates(
  before: SectionNode[], after: SectionNode[], local: SectionNode[], baseline: BaselineJson,
  aliases: ReadonlyMap<string, string>, inspect: InspectExamples, provider: ReviewProvider,
  rules?: readonly CodeSyncRule[],
) {
  const plans = new Map<string, ExamplePlan>()
  const candidates: Candidate[] = []
  for (const old of before) {
    const en = after.find(s => s.anchor === old.anchor)
    const zh = local.find(s => s.anchor === (aliases.get(old.anchor) ?? old.anchor))
    if (!en || !zh || old.sha256 === en.sha256) continue
    const prior = baseline.sections[local.indexOf(zh)]
    if (prior?.anchor !== zh.anchor || prior.en_sha256 !== old.sha256 || prior.zh_sha256 !== zh.sha256 ||
        baseline.review_state?.items.some(i => (i.section === old.anchor || i.section === zh.anchor) &&
          i.decision?.action === 'keep-local')) continue
    const candidate = compare(old, en, zh)
    if (candidate) candidates.push(candidate)
    if (candidates.length >= 24) break
  }
  if (!candidates.length) return plans
  const facts = inspectFacts(inspect, candidates.map(c => c.sources))
  const eligible = facts.flatMap((fact, i) => {
    if (!fact?.sameCall || !['search_iterator', 'search', 'query_iterator'].includes(fact.method) ||
        (fact.method === 'query_iterator' && fact.parameter === 'search_params') ||
        fact.sdk[1] !== 'MilvusClient' || fact.sdk[2] !== 'MilvusClient' || fact.chinese === 'different') return []
    const c = candidates[i]
    const migration = fact.change === 'renamed' && fact.sdk[0] === 'Collection'
    if (!migration && (fact.sdk[0] !== 'MilvusClient' || !c.both)) return []
    const unit: ExampleUnit = { ...fact, id: String(i + 1), channel: c.updated.channel, bothEnglish: true, sharedChinese: true }
    const value = unit.values[1]
    const indexSpecific = unit.parameter === 'search_params' && !!value && typeof value === 'object' &&
      !!(value.metric_type || value.params?.nprobe)
    // Leave ordinary exact/Tier 2 copies to the existing deterministic path.
    if (!indexSpecific && !aliases.has(c.before.anchor) && c.updated.channel === 'shared' &&
        applyTier2CodeRules(c.sources[0], rules).transformed === c.sources[2] &&
        !baseline.sections.find(s => s.anchor === c.local.anchor)?.code_blocks.some(b => b.customized_for_zh)) return []
    const raw = replacement(c, unit, rules)
    if (!indexSpecific && !raw) return []
    return [{ c, unit, raw, migration, indexSpecific }]
  })
  // The model may choose among locally verified patches. Product-specific
  // settings always need confirmation; the model cannot grant that permission.
  const decisions = await exampleDecisions(provider, eligible.filter(e => !e.indexSpecific).map(e => e.unit))
  for (const { c, unit, raw, migration, indexSpecific } of eligible) {
    const decision = decisions.get(unit.id)
    const applied = !indexSpecific && decision === 'sync' ? raw : undefined
    const label = settingLabel(unit)
    const delta = migration ? '中文已使用英文新版的 MilvusClient 接口。' : ''
    const reason = indexSpecific
      ? '请确认 Cloud 示例是否适用 ' + label + '。' + delta +
        '英文两版都指定了这些检索参数，中文 Python 示例' +
        (unit.chinese === 'absent' ? '未设置 search_params。' : '沿用旧配置。') +
        (label.includes('nprobe') ? 'nprobe 用于 IVF 索引，Cloud 通常使用 level 调优。' : '度量方式应与示例索引一致。') +
        '如果适用，更新两版共用的中文示例。如果不适用，先修订英文示例。'
      : applied ? '已将两版共用的中文 Python 示例同步为 ' + label + '。'
        : delta + '英文两版都指定了 ' + label + '。中文共用示例已保留，请核对该设置。'
    const todo: ReviewTodo = {
      id: 'sdk-example:' + unit.method + ':' + unit.parameter, kind: 'sdk-example', sectionAnchor: c.before.anchor,
      enLocation: { label: c.after.headingText }, title: '核对 Python 示例的检索设置', details: reason,
      ...(indexSpecific && { enAfter: c.updated.raw, zhCurrent: c.zh.raw }),
      review: applied ? { origin: 'rule', verdict: 'aligned', reason } :
        indexSpecific ? { origin: 'rule', verdict: 'partial', reason, check: {
          rule: 'search-parameters', scope: 'related', python_sha256: c.zh.sha256,
        } }
          : { origin: 'fallback', verdict: 'uncertain', reason },
    }
    const synced = applied ? {
      ordinal: c.local.blocks.filter(b => b.code).indexOf(c.zh), enSha: c.updated.sha256,
    } : undefined
    plans.set(c.before.anchor, { local: c.local, raw: applied ?? c.local.raw, todo, synced })
  }
  return plans
}
