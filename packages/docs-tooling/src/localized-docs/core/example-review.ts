import * as z from 'zod'
import type { AlignedCodeTriplet, ReviewTodo } from './diff.ts'
import { normalizeCodeFenceLang, type ChannelScope, type ParsedDocStructure } from './sections.ts'
import type { ReviewProvider } from './semantic-review.ts'

type Sources = [string, string, string]
export type InspectExamples = (examples: Sources[]) => unknown
const name = z.string().regex(/^[a-zA-Z_]\w{0,63}$/)
const sdk = z.enum(['MilvusClient', 'Collection', 'unknown'])
const numeric = z.number().int().min(1).max(1000000)
const value = z.union([z.null(), numeric, z.enum(['L2', 'IP', 'COSINE', 'other']), z.strictObject({
  metric_type: z.enum(['L2', 'IP', 'COSINE']).optional(),
  params: z.strictObject({ nprobe: numeric.optional(), level: numeric.optional() }).optional(),
})])
const fact = z.strictObject({
  method: name, parameter: name, change: z.enum(['added', 'renamed', 'changed']),
  chinese: z.enum(['absent', 'previous', 'different']),
  sdk: z.tuple([sdk, sdk, sdk]), values: z.tuple([value, value, value]), sameCall: z.boolean(),
})
export type ExampleFact = z.infer<typeof fact>
export type ExampleUnit = ExampleFact & {
  id: string; channel: ChannelScope; sharedChinese: boolean; bothEnglish?: boolean
}

export function inspectFacts(inspect: InspectExamples, sources: Sources[]) {
  try {
    const parsed = z.array(fact.nullable()).length(sources.length).safeParse(inspect(sources))
    if (parsed.success) return parsed.data
  } catch { /* Invalid or unavailable parser. */ }
  return []
}

const response = z.strictObject({
  reviews: z.array(z.strictObject({
    id: z.string(), parameter: name, action: z.enum(['sync', 'keep', 'uncertain']),
  })),
})

export async function exampleDecisions(provider: ReviewProvider, units: ExampleUnit[]) {
  const decisions = new Map<string, 'sync' | 'keep' | 'uncertain'>()
  if (!provider.reviewExamples) return decisions
  const size = Math.min(6, Math.max(1, Math.trunc(provider.reviewBatchSize || 6)))
  for (let start = 0; start < units.length; start += size) {
    const batch = units.slice(start, start + size)
    try {
      const result = response.safeParse(await provider.reviewExamples(batch))
      if (!result.success || result.data.reviews.length !== batch.length) continue
      const replies = new Map(result.data.reviews.map(r => [r.id, r]))
      if (!batch.every(u => replies.get(u.id)?.parameter === u.parameter)) continue
      for (const u of batch) decisions.set(u.id, replies.get(u.id)!.action)
    } catch { /* An unverified recommendation cannot authorize a write. */ }
  }
  return decisions
}

// A model chooses among bounded actions. Build the explanation from the
// observed facts, never from model-supplied code, links or product claims.
function recommendation(unit: ExampleUnit, action: 'sync' | 'keep' | 'uncertain') {
  const { method, parameter, change, chinese, channel, sharedChinese } = unit
  const regional = ['uri', 'host', 'region'].includes(parameter)
  if (action === 'uncertain' || (action === 'sync' && (regional || chinese === 'different'))) return
  // A partial view of shared code cannot justify a split or a write.
  if (!regional && sharedChinese && channel !== 'shared' && !unit.bothEnglish) return
  if (parameter === 'search_params' && (!unit.sameCall || unit.sdk.includes('unknown'))) return
  const priorOmission = change !== 'added' && chinese === 'absent'
  if (action === 'keep' && !regional && chinese !== 'different' && !priorOmission) return
  const version = channel === 'next' ? '英文下一版（UAT）' : channel === 'current' ? '英文当前版（Prod）' : '新版英文'
  const delta = change === 'renamed' ? `将 param 改为 ${parameter}，配置写法不变`
    : change === 'added' ? `新增了 ${parameter}` : `修改了 ${parameter} 的设置`
  const local = chinese === 'absent' ? '中文示例未显式设置这个参数' :
    chinese === 'previous' ? '中文示例沿用旧版写法' : '中文示例的写法与新旧英文都不同'
  const decision = action === 'keep' ? '建议保留中文写法' : '建议同步中文示例'
  const scope = sharedChinese && channel !== 'shared'
    ? '中文两版共用此示例，请先核对另一版英文的设置。' : ''
  return `${decision}。${version}的 Python 示例在 ${method} 调用中${delta}。${local}。${scope}`
}

export async function reviewExamples(
  todos: ReviewTodo[], provider: ReviewProvider, inspect: InspectExamples | undefined,
  triplets: AlignedCodeTriplet[], base: ParsedDocStructure | null, updated: ParsedDocStructure, local: ParsedDocStructure | null,
): Promise<void> {
  if (!provider.reviewExamples || !inspect || !base || !local) return
  const docs = [base, updated, local]
  const candidates: { todo: ReviewTodo; sources: Sources; channel: ChannelScope; sharedChinese: boolean }[] = []
  for (const todo of todos) {
    if (todo.review?.origin !== 'fallback' || todo.autoApplied) continue
    const example = todo.exampleComparison
    const triplet = todo.kind === 'code-conflict' && triplets.find(t => t.blockId === todo.blockId)
    const blocks = triplet ? [triplet.baseEn, triplet.newEn, triplet.curZh] :
      example && todo.possibleZhAnchor ? docs.map((doc, i) =>
        doc.sections.find(s => s.anchor === (i === 2 ? todo.possibleZhAnchor : todo.sectionAnchor))
          ?.blocks.find(b => b.id === example.blockIds[i])) : []
    if (!blocks.length || !blocks.every(b => b?.code && normalizeCodeFenceLang(b.code.lang) === 'python' &&
      !b.code.directives.length && b.tabValue === blocks[0]?.tabValue)) continue
    const channel = triplet ? triplet.channel : example!.channel
    if (!blocks.every(b => b!.channel === 'shared' || b!.channel === channel)) continue
    candidates.push({ todo, channel, sharedChinese: blocks[2]!.channel === 'shared',
      sources: blocks.map(b => b!.code!.body) as Sources })
    if (candidates.length === 24) break
  }
  if (!candidates.length) return
  const facts = inspectFacts(inspect, candidates.map(c => c.sources))
  const units = facts.flatMap((entry, i) => {
    const setting = candidates[i].todo.exampleComparison?.setting
    if (!entry || (setting && setting !== entry.parameter)) return []
    return [{ ...entry, id: String(i + 1), channel: candidates[i].channel, sharedChinese: candidates[i].sharedChinese }]
  })
  const decisions = await exampleDecisions(provider, units)
  for (const unit of units) {
    const action = decisions.get(unit.id)
    const reason = action && recommendation(unit, action)
    if (!reason) continue
    const todo = candidates[Number(unit.id) - 1].todo
    todo.review = { origin: 'model', verdict: action === 'sync' ? 'partial' : 'localized', reason }
  }
}
