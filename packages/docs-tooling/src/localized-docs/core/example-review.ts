import * as z from 'zod'
import type { AlignedCodeTriplet, ReviewTodo } from './diff.ts'
import { normalizeCodeFenceLang, type ChannelScope, type ParsedDocStructure } from './sections.ts'
import type { ReviewProvider } from './semantic-review.ts'

type Sources = [string, string, string]
export type InspectExamples = (examples: Sources[]) => unknown
const name = z.string().regex(/^[a-zA-Z_]\w{0,63}$/)
const fact = z.strictObject({
  method: name, parameter: name, change: z.enum(['added', 'renamed', 'changed']),
  chinese: z.enum(['absent', 'previous', 'different']),
})
export type ExampleUnit = z.infer<typeof fact> & { id: string; channel: ChannelScope; sharedChinese: boolean }

const response = z.strictObject({
  reviews: z.array(z.strictObject({
    id: z.string(), parameter: name, action: z.enum(['sync', 'keep', 'uncertain']),
  })),
})

// A model chooses among bounded actions. Build the explanation from the
// observed facts, never from model-supplied code, links or product claims.
function recommendation(unit: ExampleUnit, action: 'sync' | 'keep' | 'uncertain') {
  const { method, parameter, change, chinese, channel, sharedChinese } = unit
  const regional = ['uri', 'host', 'region'].includes(parameter)
  if (action === 'uncertain' || (action === 'sync' && (regional || chinese === 'different'))) return
  const priorOmission = change !== 'added' && chinese === 'absent'
  if (action === 'keep' && !regional && chinese !== 'different' && !priorOmission) return
  const version = channel === 'next' ? '英文下一版（UAT）' : channel === 'current' ? '英文当前版（Prod）' : '新版英文'
  const delta = change === 'renamed' ? `将 param 改为 ${parameter}，配置写法不变`
    : change === 'added' ? `新增了 ${parameter}` : `修改了 ${parameter} 的设置`
  const local = chinese === 'absent' ? '中文示例未显式设置这个参数' :
    chinese === 'previous' ? '中文示例沿用旧版写法' : '中文示例的写法与新旧英文都不同'
  const scope = sharedChinese && channel !== 'shared' && action === 'sync'
    ? `中文两版共用此示例，请保留${channel === 'next' ? '当前版' : '下一版'}的原有写法。` : ''
  const decision = action === 'keep' ? '建议保留中文写法' :
    channel === 'next' ? '建议同步到中文下一版' : channel === 'current' ? '建议同步到中文当前版' : '建议同步到中文示例'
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
  try {
    const parsed = z.array(fact.nullable()).length(candidates.length).safeParse(inspect(candidates.map(c => c.sources)))
    if (!parsed.success) return
    const units = parsed.data.flatMap((entry, i) => {
      const setting = candidates[i].todo.exampleComparison?.setting
      if (!entry || (setting && setting !== entry.parameter)) return []
      return [{
        ...entry, id: String(i + 1), channel: candidates[i].channel, sharedChinese: candidates[i].sharedChinese,
      }]
    })
    const size = Math.min(6, Math.max(1, Math.trunc(provider.reviewBatchSize || 6)))
    for (let start = 0; start < units.length; start += size) {
      const batch = units.slice(start, start + size)
      const result = response.safeParse(await provider.reviewExamples(batch))
      if (!result.success || result.data.reviews.length !== batch.length) continue
      const replies = new Map(result.data.reviews.map(r => [r.id, r]))
      if (!batch.every(u => replies.get(u.id)?.parameter === u.parameter)) continue
      for (const unit of batch) {
        const action = replies.get(unit.id)!.action
        const reason = recommendation(unit, action)
        if (!reason) continue
        const todo = candidates[Number(unit.id) - 1].todo
        todo.review = { origin: 'model', verdict: action === 'sync' ? 'partial' : 'localized', reason }
      }
    }
  } catch {
    // Offline, malformed or unavailable analysis leaves the original reminder intact.
  }
}
