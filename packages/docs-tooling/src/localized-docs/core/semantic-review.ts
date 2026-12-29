import * as z from 'zod'
import { validateChannelTags } from './assemble.ts'
import { projectChannelText } from './sections.ts'
import { upgradeButton } from './content-rules.ts'
import type { ContentCheck } from './review-policy.ts'
import type { ExampleUnit } from './example-review.ts'
import type { ReviewTodo } from './diff.ts'
import { maskCodeAndComments } from './ui-tags.ts'

export const verdictSchema = z.enum(['aligned', 'partial', 'missing', 'localized', 'source-conflict', 'uncertain'])
export type ReviewVerdict = z.infer<typeof verdictSchema>

export interface SemanticReview {
  check?: ContentCheck
  verdict: ReviewVerdict
  reason: string
  suggestion?: string
  evidence?: [string, string]
  origin: 'rule' | 'model' | 'fallback'
}

type ReviewChannel = 'current' | 'next'

export interface ReviewUnit {
  channel?: ReviewChannel
  id: string
  enBefore: string
  enAfter: string
  zhCurrent: string
}

export interface ReviewProvider {
  readonly reviewBatchSize?: number
  reviewExamples?(units: readonly ExampleUnit[]): Promise<unknown>
  review?(units: readonly ReviewUnit[]): Promise<unknown>
}

// Compare the purpose of the specific action, not the presence of "upgrade"
// elsewhere in a paragraph or in a localized UI label.
export function buttonMismatch(en: string, zh: string, hasImage: boolean): SemanticReview | undefined {
  const button = upgradeButton.exec(zh)
  if (button && /\bclick\b[^.!?\n]{1,180}\bto (?:learn more about|view|review) (?:the |available |new )*features\b/i.test(en)) {
    const available = /\*\*(Milvus [\dv.x]+)\*\* features are available after the upgrade/i.exec(en)
    const version = /\*\*(Milvus [\dv.x]+)\*\*/i.exec(zh)?.[1]
    const intro = available && version && available[1].replace(' v', ' ') === version.replace(' v', ' ')
      ? `升级集群后，您即可使用 **${version}** 的新功能。` : ''
    const location = /\bCluster Details\b/i.test(en) ? '在 Zilliz Cloud 控制台的集群详情页面' : ''
    return {
      origin: 'rule', verdict: 'partial',
      check: { rule: 'button-effect', scope: 'related' },
      reason: '英文说明单击按钮可以了解新功能，中文却说会升级集群，容易让用户误以为单击就会触发升级。',
      suggestion: `${intro}${location}单击${button[1]}，即可了解这些功能。`,
    }
  }
  if (/\b(?:view|review) (?:newly released |new )?features in the console before (?:you )?us(?:e|ing) them\b/i.test(en)
      && !/\bupgrad(?:e|ing)\b/i.test(en) && /升级按钮/.test(zh)) {
    const image = hasImage ? '请一并核对下方截图是否仍适用。' : ''
    return {
      origin: 'rule', verdict: 'partial',
      check: { rule: 'console-button', scope: 'related' },
      reason: `英文只说明可在使用前查看功能，中文还提到升级按钮。${image}`,
      suggestion: '使用新发布的功能前，您可以在控制台查看功能介绍。',
    }
  }
  return undefined
}

// Only escalate when the changed passage itself contains one of the claims.
// Keep both excerpts for the author. Never decide the correct product fact.
export function sourceConcern(en: string, page: string): SemanticReview | undefined {
  const precision = /RESTful API\**(?: are precise to|:[^\n]{0,150}returned with exactly)\s+\**(\d+)\s+decimal places/i
  const current = precision.exec(en)
  if (current) {
    for (const line of page.split('\n')) {
      const other = precision.exec(line)
      if (other && other[1] !== current[1]) {
        return {
          origin: 'rule', verdict: 'source-conflict',
          check: { rule: 'precision', scope: 'changed' },
          reason: `同一页对 RESTful API 的精度分别写了 ${current[1]} 位和 ${other[1]} 位小数。请英文作者核对口径，再同步中文。`,
          evidence: [excerpt(en, current.index), excerpt(line, other.index)],
        }
      }
    }
  }
  const released = /^(#{1,6} [^\n]*?\b([A-Za-z][\w-]* v?\d+(?:\.\d+)+)(?:\.x)?\b[^\n]{0,80}\b(?:GA|Generally Available)\b[^\n]*)/im.exec(en)
  const unstable = /\b([A-Za-z][\w-]* v?\d+(?:\.\d+)+)(?:\.x)? (?:has not reached a stable version|is not yet stable)\b/i.exec(en)
  if (released && unstable && released[2].toLowerCase() === unstable[1].toLowerCase()) {
    return {
      origin: 'rule', verdict: 'source-conflict',
      check: { rule: 'release-status', scope: 'changed' },
      reason: `标题宣布 ${released[2]} 的功能正式可用，正文却提示版本尚未稳定。请确认正式可用的范围和升级建议。`,
      evidence: [released[1], excerpt(en, unstable.index)],
    }
  }
}

function excerpt(text: string, index: number): string {
  const start = Math.max(text.lastIndexOf('\n', index), text.lastIndexOf('. ', index)) + 1
  const end = text.indexOf('. ', index)
  return text.slice(Math.max(start, index - 90), Math.min(end < 0 ? text.length : end + 1, index + 200)).trim()
}

function changedLimit(before: string, after: string, zh: string): SemanticReview | undefined {
  const units = /(?<![\d.,-])(\d+(?:\.\d+)?)\s*(KiB|MiB|GiB|TiB|KB|MB|GB|TB|ms|QPS)(?![A-Za-z])/g
  const [old, next, cur] = [before, after, zh].map(text => [...text.matchAll(units)])
  if (old.length !== 1 || next.length !== 1 || cur.length !== 1 || zh.length > 240 ||
      old[0][2] !== next[0][2] || old[0][2] !== cur[0][2] ||
      old[0][1] !== cur[0][1] || old[0][1] === next[0][1] ||
      before.replace(units, '#') !== after.replace(units, '#')) return
  return {
    verdict: 'partial', origin: 'rule',
    check: { rule: 'limit', scope: 'changed' },
    reason: `英文已从 ${old[0][0]} 改成 ${next[0][0]}，中文仍为 ${cur[0][0]}。请核实中国站是否适用。`,
    suggestion: zh.replace(cur[0][0], next[0][0]),
  }
}

// The completion is displayed on GitHub. Accept only single-line prose and
// never use a model-supplied identifier to route content into source.md.
const plainText = z.string().trim().min(4).max(360).regex(/\p{Script=Han}/u)
  .refine(value => !/[<>\x00-\x1f\x7f@`\u2028\u2029\u202a-\u202e\u2066-\u2069]/u.test(value)
    && !/localized-docs:|ZDOC-|https?:\/\/|\]\(/i.test(value))
const quote = z.string().trim().min(2).max(240).regex(/^[^\x00-\x1f<>`@]+$/)
const response = z.strictObject({
  reviews: z.array(z.strictObject({
    id: z.string(),
    verdict: verdictSchema,
    reason: plainText,
    suggestion: plainText.optional(),
    evidence: z.tuple([quote, quote]).transform(([a, b]): [string, string] => [a, b]).optional(),
  }).refine(r => (r.verdict === 'partial' || r.verdict === 'missing') === Boolean(r.suggestion))),
})

function unsafePassage(raw: string): boolean {
  return raw.length > 8000 || raw.trimEnd().endsWith('…') || /`{3}|~{3}|<pre\b|<code\b/i.test(raw)
}

function removeCommonMargin(raw: string): string {
  // MDX components commonly indent every paragraph. Strip only the common
  // margin. Trimming just the first line makes the rest look like code.
  const lines = raw.split(/\r?\n/)
  const margin = Math.min(...lines.filter(line => line.trim()).map(line => line.search(/\S/)))
  return lines.map(line => line.slice(margin)).join('\n')
}

function reviewText(raw: string | undefined, channel?: ReviewChannel): string | undefined {
  if (!raw || unsafePassage(raw)) return
  // Remove the common margin only once, before channel projection. Taking
  // a second margin from a code-only projection could expose indented code.
  const prose = channel ? raw : removeCommonMargin(raw)
  const text = maskCodeAndComments(prose)
    .replace(/^(?: {4}|\t)(?![ \t]*(?:[-+*]|\d+[.)])\s).*$/gm, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<UI>[\s\S]*?<\/UI>/g, '[UI]')
    .replace(/!\[[^\]\n]*\]\([^\n)]*\)/g, '[图片]')
    .replace(/\]\([^\n)]*\)/g, ']')
    .replace(/\\?\{#[^}\n]+\}/g, '')
    .replace(/\{\{[^}\n]+\}\}|\$\{[^}\n]+\}/g, '[变量]')
    .replace(/https?:\/\/\S+/g, '[URL]')
    .trim()
  return /[`<>]|ZDOC-/i.test(text) || !text ? undefined : text
}

const uncertain = (reason: string): SemanticReview => ({ origin: 'fallback', verdict: 'uncertain', reason })

function reviewCustomCode(todo: ReviewTodo): SemanticReview {
  // A customized plaintext example can be thousands of lines long. Prove
  // the narrow case of a single deleted preview notice entirely locally.
  const { enBefore = '', enAfter = '', zhCurrent = '' } = todo
  if ([enBefore, enAfter, zhCurrent].every(s => /^```plaintext\s*\n/i.test(s.trim()))) {
    const lines = enBefore.split('\n')
    const deleted = lines.findIndex(line => /^- .{1,100} is in (?:Public|Private) Preview\.$/i.test(line))
    if (deleted >= 0 && lines.filter((_, i) => i !== deleted).join('\n') === enAfter &&
        !/公测|内测|预览|试用|preview/i.test(zhCurrent)) {
      return {
        verdict: 'aligned', origin: 'rule',
        reason: '英文只删去了一行公测或内测说明，中文定制示例里已无此标记。已保留中国站的其他内容。',
      }
    }
  }
  return uncertain('核对中国站定制代码。英文示例已变，原中文代码已保留，请对照改动判断。')
}

const protectedKinds = new Set(['manual-zh-conflict', 'interstitial-zh', 'ambiguous-merge', 'ambiguous-split'])

interface ReviewView {
  todo: ReviewTodo
  channel?: ReviewChannel
  fallback?: string
}

function reviewViews(todo: ReviewTodo): ReviewView[] {
  if (todo.autoApplied || todo.review?.origin === 'rule' || !protectedKinds.has(todo.kind)) return [{ todo }]
  const { enBefore = '', enAfter = '', zhCurrent = '' } = todo
  const raw = [enBefore, enAfter, zhCurrent]
  const marker = /<\/?NextChannel\b/
  if (!raw.some(s => marker.test(s))) return [{ todo }]
  // Enforce the original input limits before splitting. A broken fragment
  // cannot establish which channel owns the text on either side of it.
  const invalid = { todo, fallback: '渠道边界或审校范围无法安全确认，请分别核对 Current 和 Next 原文。' }
  if (raw.some(unsafePassage)) return [invalid]
  const passages = raw.map(removeCommonMargin)
  if (!passages.some(s => marker.test(maskCodeAndComments(s)))) return [{ todo }]
  if (passages.some(s => validateChannelTags(s).length)) return [invalid]

  const views: ReviewView[] = []
  for (const channel of ['current', 'next'] as const) {
    const [before, after, zh] = passages.map(s => projectChannelText(s, channel))
    if ([before, after, zh].some(s => marker.test(maskCodeAndComments(s)))) return [invalid]
    if (before === after) continue
    const scoped = { ...todo, id: todo.id + ':' + channel }
    // Show the original boundaries to the maintainer if a projection is
    // empty. Never fill missing evidence with text from the other channel.
    if (!before || !after || !zh) {
      views.push({ channel, todo: scoped, fallback: '缺少对应渠道的原文或译文，请核对新增、删除和保留范围。' })
    } else {
      views.push({ channel, todo: { ...scoped, enBefore: before, enAfter: after, zhCurrent: zh } })
    }
  }
  return views.length ? views : [{ todo }]
}

export async function reviewProtectedChanges(todos: ReviewTodo[], provider: ReviewProvider, enBody = ''): Promise<ReviewTodo[]> {
  const page = /decimal places/i.test(enBody) && !/<NextChannel\b/i.test(enBody) ? maskCodeAndComments(enBody) : ''
  const candidates: { index: number; unit: ReviewUnit }[] = []
  const views = todos.flatMap(reviewViews)
  const result = views.map(({ todo, channel, fallback }, index) => {
    if (fallback) return { ...todo, review: uncertain(fallback) }
    if (todo.autoApplied || todo.review?.origin === 'rule' || todo.kind === 'sdk-example') return todo
    if (todo.kind === 'code-conflict') return { ...todo, review: reviewCustomCode(todo) }
    const enAfter = reviewText(todo.enAfter, channel)
    const conflict = enAfter && sourceConcern(enAfter, page)
    if (conflict) return { ...todo, review: conflict }
    if (todo.possibleZhAnchor) {
      const example = todo.exampleComparison
      const question = example?.setting ? `中文 Python 示例也需要设置 ${example.setting} 吗？`
        : example?.lang === 'python' ? '中文 Python 示例需要更新吗？'
          : example ? '中文代码示例需要更新吗？' : '英文小节有改动，中文也需要更新吗？'
      return { ...todo, review: uncertain(question) }
    }
    if (todo.kind === 'heading-rename' && !todo.zhCurrent?.trim()) {
      return { ...todo, review: uncertain('无法自动定位中文小节。请在中文页搜索相关关键词，确认是否需要补充内容。') }
    }
    if (todo.kind === 'en-deleted') {
      return { ...todo, review: uncertain('英文已删除，中文仍保留这段内容。请确认中国站是否仍然适用。') }
    }
    if (!protectedKinds.has(todo.kind)) return todo
    const enBefore = reviewText(todo.enBefore, channel)
    const zhCurrent = reviewText(todo.zhCurrent, channel)
    if (!enBefore || !enAfter || !zhCurrent) {
      return { ...todo, review: uncertain('缺少完整、可比对的文字，请核对原文和当前中文。') }
    }
    if (enBefore === enAfter) {
      return { ...todo, review: uncertain('去掉受保护的内容后文字相同，请核对链接、代码或界面名称。') }
    }
    const review = buttonMismatch(enAfter, zhCurrent, Boolean(todo.zhCurrent?.includes('![')))
      ?? changedLimit(enBefore, enAfter, zhCurrent)
    if (review) return { ...todo, review }
    candidates.push({ index, unit: { id: String(index + 1), ...(channel && { channel }), enBefore, enAfter, zhCurrent } })
    return { ...todo, review: uncertain('未获得有效的语义审校结果，请人工核对这段中文。') }
  })

  // Bound incremental cost even if a large page has many protected sections.
  const batchSize = Math.max(1, Math.min(Math.trunc(provider.reviewBatchSize || 6), 6))
  for (let start = 0; provider.review && start < candidates.length;) {
    const batch = candidates.slice(start, start + batchSize)
    while (batch.length && JSON.stringify({ units: batch.map(c => c.unit) }).length > 24_000) batch.pop()
    start += batch.length || 1
    if (!batch.length) continue
    try {
      const parsed = response.safeParse(await provider.review(batch.map(c => c.unit)))
      if (!parsed.success || parsed.data.reviews.length !== batch.length) continue
      const byId = new Map(parsed.data.reviews.map(r => [r.id, r]))
      if (!batch.every(c => byId.has(c.unit.id))) continue
      for (const { index, unit } of batch) {
        const { verdict, reason, suggestion, evidence } = byId.get(unit.id)!
        const second = verdict === 'source-conflict' ? unit.enAfter : unit.zhCurrent
        if (evidence && (!unit.enAfter.includes(evidence[0]) || !second.includes(evidence[1]) || evidence[0] === evidence[1])) continue
        if (!evidence && ['partial', 'missing', 'source-conflict'].includes(verdict)) continue
        result[index] = {
          ...result[index],
          review: { verdict, origin: 'model', reason, ...(suggestion && { suggestion }), ...(evidence && { evidence }) },
        }
      }
    } catch {
      // Preserve protected prose on timeout. Do not leak provider errors to PRs.
      break
    }
  }
  return result.map((todo, index) => {
    const { channel } = views[index]
    if (!channel || !todo.review) return todo
    const label = channel === 'current' ? 'Current' : 'Next'
    return { ...todo, review: { ...todo.review, reason: label + ' · ' + todo.review.reason } }
  })
}
