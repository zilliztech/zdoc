import { validateSourceShell } from './assemble.ts'
import type { ReviewTodo, ReviewTodoKind } from './diff.ts'
import type { DraftPageResult } from './draft.ts'
import { isMaterialVerdict, needsDecision, pendingItems, type ReviewItem } from './review-state.ts'
import { projectChannelText } from './sections.ts'

export type { ReviewTodo, ReviewTodoKind }

export const REVIEW_TODOS_START_MARKER = '<!-- localized-docs:review-todos:start -->'
export const REVIEW_TODOS_END_MARKER = '<!-- localized-docs:review-todos:end -->'

const SAFE_REPO_RE = /^[A-Za-z0-9][A-Za-z0-9-]*\/[A-Za-z0-9_.-]+$/
const SAFE_BRANCH_RE = /^[A-Za-z0-9._/-]+$/
const SAFE_COMMIT_RE = /^[0-9a-f]{7,40}$/
const SAFE_REL_PATH_RE = /^[A-Za-z0-9._/@-]+$/
const MAX_DIFF_SECTION_LINES = 60
const EN_DIFF_CONTEXT_LINES = 3
const EN_DIFF_AUTO_OPEN_MAX_LINES = 30
const EN_DIFF_MAX_LINES = 200
const MAX_LCS_CELLS = 4_000_000

export interface PrBodySectionChange {
  sectionAnchor: string
  summary: string
}

export interface PrBodyChannelDiffSection {
  label: string
  currentMarkdown: string
  nextMarkdown: string
}

export interface PrBodyLinks {
  enSourceUrl?: string
  enHistoryUrl?: string
  zhRenderedUrl?: string
}

export interface PrBodyEnglishDiff {
  fileLabel: string
  addedLines: number
  removedLines: number
  unifiedDiff: string
  totalLines: number
  omittedLines: number
}

export interface PrBodyInput {
  pageId: string
  manualLabel?: string
  mode: 'initial' | 'incremental'
  enBaseVersion?: { devCommit: string; summary?: string } | null
  enNewVersion: { devCommit: string; summary: string }
  links?: PrBodyLinks
  englishDiff?: PrBodyEnglishDiff | null
  sectionChanges: PrBodySectionChange[]
  codeBlockSyncNotes?: string[]
  autoChecks: {
    untouchedBytePreserved: boolean
    codeProtectionPassed: boolean
    localeContractPassed: boolean
    mdxAndChannelPassed: boolean
    linksAndImagesChecked?: boolean
  }
  draftedUnits?: number
  previousFindings?: ReviewItem[]
  sourceChanged?: boolean
  reviewTodos: ReviewTodo[]
  localeContractWarnings?: string[]
  /**
   * Sections where Prod (CURRENT) and UAT (NEXT) differ due to `<NextChannel>`.
   * Empty means Prod and UAT are byte-identical and no duplicate preview is shown.
   */
  channelDiffSections?: PrBodyChannelDiffSection[]
}

export function projectChannelPreview(markdown: string, channel: 'current' | 'next'): string {
  const normalized = markdown.replace(/^\uFEFF/, '').replace(/\r\n|\r/g, '\n')
  const shell = validateSourceShell(normalized)
  const body = 'errors' in shell ? normalized : shell.bodyText
  return projectChannelText(body, channel)
}

function sanitizeControlledMarkerText(text: string): string {
  return text
    .replace(/<!--\s*localized-docs:review-todos:(?:start|end)\s*-->/gi, '[marker-sanitized]')
    .replace(/^([ \t]*[-*+]\s*\[)[ xX](\])/gm, '$1sanitized$2')
}

function sanitizeInline(text: string): string {
  return sanitizeControlledMarkerText(text).replace(/\r?\n+/g, ' ').trim()
}

function sanitizeTableCell(text: string): string {
  return sanitizeInline(text).replace(/\|/g, '\\|')
}

function formatSectionLabel(anchor: string): string {
  const cleaned = sanitizeInline(anchor).replace(/^#/, '')
  if (!cleaned || cleaned === '__h1__') return '文首概览'
  return `\`#${cleaned}\``
}

function formatIndentedEvidence(label: string, value: string): string {
  const text = sanitizeControlledMarkerText(value).trim()
  const sanitized = text.length > 1600 ? text.slice(0, 1600) + '…（节选，请参阅完整页面）' : text
  const lines = sanitized.split(/\r?\n/)
  if (lines.length === 1) {
    return `  - ${label}：\`${lines[0].replace(/`/g, "'")}\``
  }
  return [`  - ${label}：`, ...lines.map(line => `    ${line}`)].join('\n')
}

function shortCommit(commit: string): string {
  return commit.slice(0, 7)
}

function formatSafeUrl(url: string | undefined): string | undefined {
  if (!url) return undefined
  const trimmed = url.trim()
  if (!/^https:\/\/github\.com\/[^\s<>()]+$/.test(trimmed)) return undefined
  return trimmed
}

function buildSafeGitHubLinks(options: {
  repo?: string
  branch?: string
  enPath?: string
  baseCommit?: string | null
  newCommit?: string
  sourcePath?: string
}): PrBodyLinks {
  const links: PrBodyLinks = {}
  const repo = options.repo?.trim()
  if (!repo || !SAFE_REPO_RE.test(repo)) return links

  const newCommit = options.newCommit?.trim()
  const enPath = options.enPath?.trim().replace(/^\/+/, '')
  if (newCommit && SAFE_COMMIT_RE.test(newCommit) && enPath && SAFE_REL_PATH_RE.test(enPath) && !enPath.includes('..')) {
    links.enSourceUrl = `https://github.com/${repo}/blob/${newCommit}/${enPath}`
    links.enHistoryUrl = `https://github.com/${repo}/commits/${newCommit}/${enPath}`
  }

  const branch = options.branch?.trim()
  const sourcePath = options.sourcePath?.trim().replace(/^\/+/, '')
  if (
    branch &&
    SAFE_BRANCH_RE.test(branch) &&
    !branch.includes('..') &&
    sourcePath &&
    SAFE_REL_PATH_RE.test(sourcePath) &&
    !sourcePath.includes('..')
  ) {
    links.zhRenderedUrl = `https://github.com/${repo}/blob/${branch}/${sourcePath}`
  }

  return links
}

interface ProjectedSection {
  key: string
  label: string
  body: string
}

function splitProjectedSections(markdown: string): ProjectedSection[] {
  const lines = markdown.replace(/\r\n|\r/g, '\n').split('\n')
  const sections: ProjectedSection[] = []
  let currentKey = '__h1__'
  let currentLabel = '文首概览'
  let buf: string[] = []
  let inFence = false

  const flush = () => {
    const body = buf.join('\n').trim()
    if (body.length > 0 || sections.length > 0) {
      sections.push({ key: currentKey, label: currentLabel, body })
    }
    buf = []
  }

  for (const line of lines) {
    if (/^[ \t]*(`{3,}|~{3,})/.test(line)) {
      inFence = !inFence
      buf.push(line)
      continue
    }
    if (!inFence) {
      const headingMatch = /^(#{2,6})\s+(.+?)\s*$/.exec(line)
      if (headingMatch) {
        flush()
        const rawHeading = headingMatch[2]
        const anchorMatch = /(?:\\)?\{#([^}]+)\}\s*$/.exec(rawHeading)
        const titleOnly = rawHeading.replace(/\s*(?:\\)?\{#[^}]+\}\s*$/, '').trim()
        currentKey = anchorMatch ? anchorMatch[1] : titleOnly.toLowerCase()
        currentLabel = anchorMatch ? `${titleOnly} (\`#${anchorMatch[1]}\`)` : titleOnly
        buf.push(line)
        continue
      }
    }
    buf.push(line)
  }
  flush()
  return sections
}

function formatBoundedMarkdownBlock(markdown: string): string {
  const trimmed = sanitizeControlledMarkerText(markdown).trim()
  if (!trimmed) return '_（该通道此小节无内容）_'
  const lines = trimmed.split('\n')
  if (lines.length <= MAX_DIFF_SECTION_LINES) {
    return trimmed
  }
  // Cut cleanly on a line boundary outside fenced code blocks so we never break syntax.
  let inFence = false
  let cutIndex = MAX_DIFF_SECTION_LINES
  for (let i = 0; i < lines.length; i += 1) {
    if (/^[ \t]*(`{3,}|~{3,})/.test(lines[i])) {
      inFence = !inFence
    }
    if (i + 1 >= MAX_DIFF_SECTION_LINES && !inFence) {
      cutIndex = i + 1
      break
    }
  }
  const omitted = lines.length - cutIndex
  if (omitted <= 0) return trimmed
  return `${lines.slice(0, cutIndex).join('\n')}\n\n_……已省略后续 ${omitted} 行，完整内容请点上方中文渲染页链接查看。_`
}

export function extractChannelDiffSections(
  currentMarkdown: string,
  nextMarkdown: string,
): PrBodyChannelDiffSection[] {
  if (currentMarkdown.trim() === nextMarkdown.trim()) {
    return []
  }
  const currentSections = splitProjectedSections(currentMarkdown)
  const nextSections = splitProjectedSections(nextMarkdown)
  const currentByKey = new Map(currentSections.map(s => [s.key, s]))
  const nextByKey = new Map(nextSections.map(s => [s.key, s]))

  const orderedKeys: string[] = []
  const seen = new Set<string>()
  for (const s of [...currentSections, ...nextSections]) {
    if (!seen.has(s.key)) {
      seen.add(s.key)
      orderedKeys.push(s.key)
    }
  }

  const diffs: PrBodyChannelDiffSection[] = []
  for (const key of orderedKeys) {
    const cur = currentByKey.get(key)
    const nxt = nextByKey.get(key)
    const curBody = cur?.body ?? ''
    const nxtBody = nxt?.body ?? ''
    if (curBody !== nxtBody) {
      diffs.push({
        label: cur?.label ?? nxt?.label ?? formatSectionLabel(key),
        currentMarkdown: curBody,
        nextMarkdown: nxtBody,
      })
    }
  }
  return diffs
}

function chooseSafeBacktickFence(text: string): string {
  let maxRun = 2
  for (const match of text.matchAll(/`+/g)) {
    if (match[0].length > maxRun) maxRun = match[0].length
  }
  return '`'.repeat(maxRun + 1)
}

interface DiffOp {
  type: 'equal' | 'delete' | 'insert'
  oldLine: number
  newLine: number
  text: string
}

export function buildSingleFileEnglishDiff(
  beforeText: string,
  afterText: string,
  fileLabel: string,
): PrBodyEnglishDiff | null {
  const normBefore = beforeText.replace(/^\uFEFF/, '').replace(/\r\n|\r/g, '\n')
  const normAfter = afterText.replace(/^\uFEFF/, '').replace(/\r\n|\r/g, '\n')
  if (normBefore === normAfter) return null

  const oldLines = normBefore.length === 0 ? [] : normBefore.split('\n')
  const newLines = normAfter.length === 0 ? [] : normAfter.split('\n')

  let prefix = 0
  while (prefix < oldLines.length && prefix < newLines.length && oldLines[prefix] === newLines[prefix]) {
    prefix += 1
  }
  let suffix = 0
  while (
    suffix < oldLines.length - prefix &&
    suffix < newLines.length - prefix &&
    oldLines[oldLines.length - 1 - suffix] === newLines[newLines.length - 1 - suffix]
  ) {
    suffix += 1
  }

  const oldMid = oldLines.slice(prefix, oldLines.length - suffix)
  const newMid = newLines.slice(prefix, newLines.length - suffix)
  const ops: DiffOp[] = []

  for (let i = 0; i < prefix; i += 1) {
    ops.push({ type: 'equal', oldLine: i + 1, newLine: i + 1, text: oldLines[i] })
  }

  if (oldMid.length * newMid.length <= MAX_LCS_CELLS) {
    const m = oldMid.length
    const n = newMid.length
    const dp = new Int32Array((m + 1) * (n + 1))
    const stride = n + 1
    for (let i = m - 1; i >= 0; i -= 1) {
      for (let j = n - 1; j >= 0; j -= 1) {
        if (oldMid[i] === newMid[j]) {
          dp[i * stride + j] = dp[(i + 1) * stride + (j + 1)] + 1
        } else {
          const down = dp[(i + 1) * stride + j]
          const right = dp[i * stride + (j + 1)]
          dp[i * stride + j] = down >= right ? down : right
        }
      }
    }
    let i = 0
    let j = 0
    while (i < m && j < n) {
      if (oldMid[i] === newMid[j]) {
        ops.push({ type: 'equal', oldLine: prefix + i + 1, newLine: prefix + j + 1, text: oldMid[i] })
        i += 1
        j += 1
      } else if (dp[(i + 1) * stride + j] >= dp[i * stride + (j + 1)]) {
        ops.push({ type: 'delete', oldLine: prefix + i + 1, newLine: prefix + j + 1, text: oldMid[i] })
        i += 1
      } else {
        ops.push({ type: 'insert', oldLine: prefix + i + 1, newLine: prefix + j + 1, text: newMid[j] })
        j += 1
      }
    }
    while (i < m) {
      ops.push({ type: 'delete', oldLine: prefix + i + 1, newLine: prefix + j + 1, text: oldMid[i] })
      i += 1
    }
    while (j < n) {
      ops.push({ type: 'insert', oldLine: prefix + i + 1, newLine: prefix + j + 1, text: newMid[j] })
      j += 1
    }
  } else {
    for (let i = 0; i < oldMid.length; i += 1) {
      ops.push({ type: 'delete', oldLine: prefix + i + 1, newLine: prefix + 1, text: oldMid[i] })
    }
    for (let j = 0; j < newMid.length; j += 1) {
      ops.push({ type: 'insert', oldLine: prefix + oldMid.length + 1, newLine: prefix + j + 1, text: newMid[j] })
    }
  }

  for (let k = 0; k < suffix; k += 1) {
    const oi = oldLines.length - suffix + k
    const ni = newLines.length - suffix + k
    ops.push({ type: 'equal', oldLine: oi + 1, newLine: ni + 1, text: oldLines[oi] })
  }

  let addedLines = 0
  let removedLines = 0
  const changeIndices: number[] = []
  for (let idx = 0; idx < ops.length; idx += 1) {
    if (ops[idx].type === 'insert') {
      addedLines += 1
      changeIndices.push(idx)
    } else if (ops[idx].type === 'delete') {
      removedLines += 1
      changeIndices.push(idx)
    }
  }
  if (changeIndices.length === 0) return null

  const ranges: { start: number; end: number }[] = []
  for (const idx of changeIndices) {
    const start = Math.max(0, idx - EN_DIFF_CONTEXT_LINES)
    const end = Math.min(ops.length - 1, idx + EN_DIFF_CONTEXT_LINES)
    const last = ranges[ranges.length - 1]
    if (last && start <= last.end + 1) {
      last.end = Math.max(last.end, end)
    } else {
      ranges.push({ start, end })
    }
  }

  const hunks: string[][] = []
  for (const range of ranges) {
    const slice = ops.slice(range.start, range.end + 1)
    let oldCount = 0
    let newCount = 0
    for (const op of slice) {
      if (op.type !== 'insert') oldCount += 1
      if (op.type !== 'delete') newCount += 1
    }
    const oldStart = oldCount === 0 ? Math.max(0, slice[0].oldLine - 1) : slice[0].oldLine
    const newStart = newCount === 0 ? Math.max(0, slice[0].newLine - 1) : slice[0].newLine
    const hunkLines = [`@@ -${oldStart},${oldCount} +${newStart},${newCount} @@`]
    for (const op of slice) {
      const marker = op.type === 'insert' ? '+' : op.type === 'delete' ? '-' : ' '
      hunkLines.push(`${marker}${op.text}`)
    }
    hunks.push(hunkLines)
  }

  const allDiffLines = hunks.flat()
  const totalLines = allDiffLines.length
  let keptLines: string[]
  if (totalLines <= EN_DIFF_MAX_LINES) {
    keptLines = allDiffLines
  } else {
    // Prefer truncating cleanly on a complete hunk boundary when at least one hunk fits.
    const byHunk: string[] = []
    for (const hunk of hunks) {
      if (byHunk.length > 0 && byHunk.length + hunk.length > EN_DIFF_MAX_LINES) break
      byHunk.push(...hunk)
    }
    keptLines = byHunk.length > EN_DIFF_MAX_LINES ? byHunk.slice(0, EN_DIFF_MAX_LINES) : byHunk
  }

  const omittedLines = Math.max(0, totalLines - keptLines.length)
  const sanitizedDiff = sanitizeControlledMarkerText(keptLines.join('\n'))

  return {
    fileLabel: sanitizeInline(fileLabel),
    addedLines,
    removedLines,
    unifiedDiff: sanitizedDiff,
    totalLines,
    omittedLines,
  }
}

// A writer reviews the outcome. The alignment algorithm and raw identifiers
// are useful when debugging, so keep them inside the evidence disclosure.
const reviewActions = ['先核实英文', '建议改中文', '需要判断', '复核已写入的中文', '初判已同步'] as const
type ReviewAction = typeof reviewActions[number]

function reviewAction(todo: ReviewTodo): ReviewAction {
  if (todo.autoApplied) return '复核已写入的中文'
  switch (todo.review?.verdict) {
    case 'source-conflict': return '先核实英文'
    case 'partial':
    case 'missing': return '建议改中文'
    case 'aligned': return '初判已同步'
    default: return '需要判断'
  }
}

function writerContext(todo: ReviewTodo): string {
  switch (todo.kind) {
    case 'interstitial-zh':
    case 'ambiguous-merge':
    case 'ambiguous-split':
      return todo.autoApplied ? '中英文分段不同，已按新英文起草，请检查衔接和遗漏。'
        : '中英文分段不同，保留了中文原有的段落安排。'
    case 'manual-zh-conflict': return '中文经过人工修订，保留原文。'
    case 'heading-rename': return todo.zhCurrent
      ? '标题或链接锚点有变化，请核对小节标题和旧链接。'
      : '找不到对应的中文小节，请先核对标题和旧链接。'
    case 'code-conflict': return '核对中国站定制代码，确认是否需要同步本次英文修改。'
    case 'en-deleted': return todo.autoApplied === 'removed' ? '英文已删除，中文已同步删除。'
      : '英文已删除，请判断中文是否仍需保留。'
    default: return sanitizeInline(todo.title)
  }
}

function reviewProse(value: string): string {
  return sanitizeInline(value).replace(/@/g, '＠').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/([`\\[\]()*_])/g, '\\$1')
}

function reviewLocation(todo: ReviewTodo, input: PrBodyInput): string {
  const anchor = todo.sectionAnchor ?? '__h1__'
  const section = todo.zhLocation
  const title = section?.label || (todo.kind === 'heading-rename' ? todo.enAfter?.split('\n')[0]?.replace(/^\s*#{1,6}\s+|\\?\{#.*\}$/g, '') : '')
  const label = title && anchor !== '__h1__' ? reviewProse(title) : formatSectionLabel(anchor)
  const url = formatSafeUrl(input.links?.zhRenderedUrl)
  return section?.line && url ? `[${label}](${url}?plain=1#L${section.line})` : label
}

function requiresDecision(todo: ReviewTodo): boolean {
  return Boolean(todo.reviewId && todo.review && isMaterialVerdict(todo.review.verdict))
}

function renderDecisionHelp(lines: string[], input: PrBodyInput): void {
  const pending = input.reviewTodos.filter(t => t.reviewId)
  const previous = input.previousFindings ?? []
  if (!pending.length && !previous.length) return
  const required = pending.filter(requiresDecision)
  const held = previous.filter(needsDecision)
  const requiredCount = required.length + held.length
  const first = required[0]?.reviewId ?? held[0]?.id ?? pending[0]?.reviewId ?? previous[0].id
  if (previous.length) {
    lines.push('### 上次审校尚未确认的内容', '')
    for (const item of previous) {
      const note = item.decision ? ` 暂缓原因　${reviewProse(item.decision.note)}` : ''
      lines.push(`- \`${item.id}\` · dev@${shortCommit(item.observed_en.commit)} · ${formatSectionLabel(item.section)}　${reviewProse(item.reason)}${note}`)
    }
    lines.push('')
  }
  lines.push('### 记录审校决定', '')
  if (requiredCount) {
    lines.push(`合并前请处理 **${requiredCount} 项**。请在本 PR 的分支上记录决定，提交更新后的 \`.baseline.json\` 和正文改动。`, '')
  }
  for (const item of pending) {
    const action = requiresDecision(item) ? '需处理' : '待核实'
    lines.push(`- ${action} · ${reviewLocation(item, input)} · \`${item.reviewId}\``)
  }
  lines.push('')
  lines.push('选择已修改正文（`fixed`）、已核实无须修改（`verified`）、保留中国站差异（`keep-local`）或暂缓（`defer`）。未确认或暂缓的事项会保留在每日摘要中。', '')
  lines.push('例如，修正对应小节后可运行这条命令。请根据实际决定修改编号和理由。', '')
  lines.push('```sh', `pnpm docs-tooling localized-docs resolve-review --page ${input.pageId} --id ${first} --action fixed --note "已按英文修正对应中文小节"`,
    '```', '')
}

export function renderPrBody(input: PrBodyInput): string {
  const manualLabel = input.manualLabel ?? 'Cloud Guides'
  const isInitial = input.mode === 'initial'
  const modeLabel = isInitial ? '新页首译' : '增量更新'

  const enSourceUrl = formatSafeUrl(input.links?.enSourceUrl)
  const enHistoryUrl = formatSafeUrl(input.links?.enHistoryUrl)
  const zhRenderedUrl = formatSafeUrl(input.links?.zhRenderedUrl)

  const newCommitShort = shortCommit(input.enNewVersion.devCommit)
  const newCommitLink = enSourceUrl
    ? `[\`dev@${newCommitShort}\`](${enSourceUrl})`
    : `\`dev@${newCommitShort}\``

  const enVersionLine = isInitial
    ? `${newCommitLink}（新页首译，无上次基线）`
    : [
        input.enBaseVersion ? `\`dev@${shortCommit(input.enBaseVersion.devCommit)}\` ➔ ${newCommitLink}` : newCommitLink,
        enHistoryUrl ? `（[英文单文件提交历史](${enHistoryUrl})）` : '',
        input.enNewVersion.summary ? ` · ${sanitizeInline(input.enNewVersion.summary)}` : '',
      ].join('')

  const reviewEntryLine = zhRenderedUrl
    ? `[查看完整中文渲染页（\`source.md\`）](${zhRenderedUrl})`
    : '请打开中文原文，对照本次英文改动审校。'
  const scope = input.sourceChanged === false
    ? '仅更新翻译基线，中文正文未改动。请核对下方英文变化和中文原稿。'
    : '请在 **Files changed** 中核对 `source.md` 的改动。'

  const channelDiffs = input.channelDiffSections ?? []
  const channelStatusLine =
    channelDiffs.length === 0
      ? 'Prod 与 UAT 通道内容一致（无 `<NextChannel>` 差异）'
      : `存在 \`<NextChannel>\` 差异（共 ${channelDiffs.length} 个小节不同，见下方折叠对照）`

  const todoCount = input.reviewTodos.length
  const checkBadges: string[] = []
  if (!isInitial) {
    checkBadges.push(`${input.autoChecks.untouchedBytePreserved ? '✅' : '❌'} 未涉及段落逐字保留`)
  }
  checkBadges.push(
    `${input.autoChecks.codeProtectionPassed ? '✅' : '❌'} 术语契约与代码块保护${input.autoChecks.localeContractPassed ? '通过' : '含告警'}`,
  )
  checkBadges.push(`${input.autoChecks.mdxAndChannelPassed ? '✅' : '❌'} MDX 与双通道边界校验`)

  const groups = reviewActions.map(action => ({
    action, items: input.reviewTodos.filter(todo => reviewAction(todo) === action),
  })).filter(g => g.items.length)
  const summary = groups.map(g => `${g.action} ${g.items.length}`).join(' · ')
  const required = input.reviewTodos.filter(requiresDecision).length + (input.previousFindings?.filter(needsDecision).length ?? 0)
  const modeled = input.reviewTodos.filter(t => t.review?.origin === 'model').length
  const disposition = required ? `**合并前需处理 ${required} 项。** ` : ''
  const units = input.draftedUnits !== undefined ? `送译 ${input.draftedUnits} 个单元` : ''
  const reviewed = modeled ? `模型审校 ${modeled} 项` : ''
  const lines = [
    `## 中文 Guides 翻译审校：\`${sanitizeInline(input.pageId)}\``,
    '',
    disposition + scope, '',
    [summary, units, reviewed].filter(Boolean).join(' · '),
    '',
    [reviewEntryLine, enSourceUrl ? `[查看英文原文](${enSourceUrl})` : ''].filter(Boolean).join(' · '),
    '',
    `### 审校重点（${todoCount} 项）`, '',
    REVIEW_TODOS_START_MARKER, '',
  ]

  if (!todoCount) lines.push('本次没有额外的审校重点。', '')
  for (const { action, items } of groups) {
    lines.push(`#### ${action}（${items.length}）`, '')
    for (const todo of items) {
      const review = todo.review
      const id = todo.reviewId ? ` · \`${todo.reviewId}\`` : ''
      const location = reviewLocation(todo, input)
      const reason = review ? reviewProse(review.reason) : writerContext(todo)
      lines.push(`**${location}**　${reason}`, '')
      if (review?.verdict === 'localized') lines.push('请确认是否保留中国站的差异。', '')
      if (review?.evidence) {
        for (const quote of review.evidence) lines.push(`> ${reviewProse(quote)}`, '')
      }
      if (review?.suggestion) {
        lines.push(`**建议替换（未写入）**　\`${sanitizeInline(review.suggestion).replace(/`/g, "'").replace(/@/g, '＠')}\``, '')
      }
      const anchorTag = todo.sectionAnchor ? ` · ${formatSectionLabel(todo.sectionAnchor)}` : ''
      const context = review ? writerContext(todo) : ''
      lines.push('<details>', '<summary>查看改前、改后英文和中文对照</summary>', '')
      if (context) lines.push(context, '')
      const trace = `（\`${todo.kind}\`${anchorTag}${id}）`
      if (review) {
        const source = { model: '模型审校', rule: '本地规则', fallback: '需人工核对' }[review.origin]
        lines.push(`- ${source}${trace}`)
        if (todo.kind === 'heading-rename') lines.push(`  - ${sanitizeInline(todo.details)}`)
      } else {
        lines.push(`- **${sanitizeInline(todo.title)}**${trace}：${sanitizeInline(todo.details)}`)
      }

      if (todo.enBefore !== undefined && todo.enBefore.trim()) {
        lines.push(formatIndentedEvidence('英文改前', todo.enBefore))
      }
      if (todo.enAfter !== undefined && todo.enAfter.trim()) {
        lines.push(formatIndentedEvidence('英文改后', todo.enAfter))
      } else if (todo.kind === 'en-deleted') {
        lines.push('  - 英文改后：（已删除）')
      }
      const hasZhCurrent = todo.zhCurrent !== undefined && todo.zhCurrent.trim().length > 0
      const hasZhCandidate = todo.zhCandidate !== undefined && todo.zhCandidate.trim().length > 0
      if (hasZhCurrent) {
        lines.push(formatIndentedEvidence('原中文', todo.zhCurrent!))
      }
      if (todo.autoApplied === 'removed') {
        lines.push('  - 更新后中文：（已同步删除）')
      } else if (todo.autoApplied === 'drafted') {
        if (hasZhCandidate) {
          lines.push(formatIndentedEvidence('更新后中文（已写入）', todo.zhCandidate!))
        } else {
          lines.push('  - 更新后中文：（已按最新英文重新起草并写入，详见 Files changed）')
        }
      } else if (hasZhCandidate) {
        lines.push(formatIndentedEvidence('候选建议', todo.zhCandidate!))
      } else if (hasZhCurrent && todo.kind !== 'ui-term') {
        lines.push('  - 更新后中文：（未自动改写，已逐字保留，请按需人工调整）')
      }
      lines.push('', '</details>', '')
    }
  }
  lines.push(REVIEW_TODOS_END_MARKER, '')
  renderDecisionHelp(lines, input)
  lines.push('### 提交审校', '',
    '- **确认无误**　进入 **Files changed → Review changes → Approve → Submit review**，一次批准整篇译文。',
    '- **需要修改**　选择 **Request changes** 并说明原因。',
    '',
    '若 `localized-docs-validate` 提示「等待审校」，批准后会自动重跑。若有新提交，请重新审校。',
    '',
    `- **类型**：${modeLabel}（${sanitizeInline(manualLabel)}）`,
    `- **英文来源**：${enVersionLine}`,
    `- **通道差异**：${channelStatusLine}`,
    `- **自动检查**：${checkBadges.join(' · ')}`,
    '',
    '以上检查覆盖格式和保护规则。请审校人确认内容是否准确。',
    '',
  )

  if (input.localeContractWarnings && input.localeContractWarnings.length > 0) {
    lines.push('### 术语契约告警')
    lines.push('')
    for (const warning of input.localeContractWarnings) {
      lines.push(`- ${sanitizeInline(warning)}`)
    }
    lines.push('')
  }

  if (input.sourceChanged !== false && (input.sectionChanges.length > 0 || input.codeBlockSyncNotes?.length)) {
    lines.push('### 变更摘要')
    lines.push('')
    if (input.sectionChanges.length > 0) {
      lines.push('| 小节 | 变更内容 |')
      lines.push('| --- | --- |')
      for (const sec of input.sectionChanges) {
        lines.push(`| ${formatSectionLabel(sec.sectionAnchor)} | ${sanitizeTableCell(sec.summary)} |`)
      }
      lines.push('')
    }
    if (input.codeBlockSyncNotes && input.codeBlockSyncNotes.length > 0) {
      lines.push('- **代码块自动同步**：')
      for (const note of input.codeBlockSyncNotes) {
        lines.push(`  - ${sanitizeInline(note)}`)
      }
      lines.push('')
    }
  }

  if (!isInitial && input.englishDiff) {
    const diff = input.englishDiff
    const openAttr = diff.totalLines <= EN_DIFF_AUTO_OPEN_MAX_LINES ? ' open' : ''
    const fence = chooseSafeBacktickFence(diff.unifiedDiff)
    const actionVerb = diff.totalLines <= EN_DIFF_AUTO_OPEN_MAX_LINES ? '本次英文正文 Diff' : '展开查看本次英文正文 Diff'
    lines.push('### 本次英文改动')
    lines.push('')
    lines.push(`<details${openAttr}>`)
    lines.push(
      `<summary>${actionVerb}（<code>${sanitizeInline(diff.fileLabel)}</code>，+${diff.addedLines} / -${diff.removedLines} 行）</summary>`,
    )
    lines.push('')
    lines.push(`${fence}diff`)
    lines.push(diff.unifiedDiff)
    lines.push(fence)
    if (diff.omittedLines > 0) {
      lines.push('')
      lines.push(`_……已省略后续 ${diff.omittedLines} 行，完整历史请点上方「英文单文件提交历史」。_`)
    }
    lines.push('')
    lines.push('</details>')
    lines.push('')
    if (input.sourceChanged !== false) {
      lines.push('_对照中文逐行改动，请切换至上方 **Files changed** 查看 `source.md`。_')
      lines.push('')
    }
  }

  if (channelDiffs.length > 0) {
    lines.push('')
    lines.push('### Prod / UAT 通道差异小节')
    lines.push('')
    lines.push('_仅列出包含 `<NextChannel>` 差异的小节，其余小节两通道一致。_')
    lines.push('')
    for (const diff of channelDiffs) {
      lines.push('<details>')
      lines.push(`<summary>展开对照差异小节：${sanitizeInline(diff.label)}（Prod vs UAT）</summary>`)
      lines.push('')
      lines.push('**Prod（当前版）**')
      lines.push('')
      lines.push(formatBoundedMarkdownBlock(diff.currentMarkdown))
      lines.push('')
      lines.push('**UAT（下一版）**')
      lines.push('')
      lines.push(formatBoundedMarkdownBlock(diff.nextMarkdown))
      lines.push('')
      lines.push('</details>')
      lines.push('')
    }
  } else {
    lines.push('')
  }

  return lines.join('\n')
}

export function buildPrBodyInputFromDraftResult(
  result: Extract<DraftPageResult, { status: 'drafted' }>,
  options: {
    baseCommit?: string
    newCommit?: string
    manualLabel?: string
    repo?: string
    branch?: string
    sourcePath?: string
    baseEnBody?: string
    newEnBody?: string
  } = {},
): PrBodyInput {
  const newCommit = options.newCommit ?? result.updatedBaseline.en_baseline.dev_commit
  const baseCommit = options.baseCommit ?? null
  const isInitial = result.isInitialTranslation

  const sectionChanges: PrBodySectionChange[] = []
  for (const sec of result.diff.sections) {
    if (sec.status === 'added' || sec.status === 'modified') {
      const changedProse = sec.blocks.filter(
        b => (b.status === 'modified' || b.status === 'added') && b.kind !== 'code',
      )
      if (changedProse.length > 0) {
        const verb = isInitial || sec.status === 'added' ? '新增' : '更新'
        sectionChanges.push({
          sectionAnchor: sec.anchor,
          summary: `${verb} ${changedProse.length} 处正文`,
        })
      }
    }
  }

  const codeBlockSyncNotes: string[] = []
  for (const codeRes of result.codeSyncResults) {
    if (codeRes.action === 'tier1-synced' || codeRes.action === 'tier2-mapped') {
      codeBlockSyncNotes.push(`\`${codeRes.blockId}\`（${codeRes.lang ?? 'code'}）：${codeRes.note}`)
    }
  }

  const channelSummaryText = isInitial
    ? '新页首译'
    : !result.diff.channelImpact.currentChanged && result.diff.channelImpact.nextChanged
      ? 'Prod 无变化；仅 UAT 通道更新'
      : result.diff.channelImpact.currentChanged && !result.diff.channelImpact.nextChanged
        ? '仅 Prod 通道更新；UAT 无变化'
        : 'Prod 与 UAT 通道均有更新'

  const currentMarkdown = projectChannelPreview(result.candidateSourceMd, 'current')
  const nextMarkdown = projectChannelPreview(result.candidateSourceMd, 'next')
  const channelDiffSections = extractChannelDiffSections(currentMarkdown, nextMarkdown)

  const links = buildSafeGitHubLinks({
    repo: options.repo,
    branch: options.branch,
    enPath: result.updatedBaseline.en_baseline.en_path,
    baseCommit,
    newCommit,
    sourcePath:
      options.sourcePath ?? `localized-docs/zh-CN/guides/pages/${result.pageId}/source.md`,
  })

  const enPath = result.updatedBaseline.en_baseline.en_path
  const fileLabel = enPath.split('/').pop() || enPath
  const englishDiff =
    !isInitial && options.baseEnBody !== undefined && options.newEnBody !== undefined
      ? buildSingleFileEnglishDiff(options.baseEnBody, options.newEnBody, fileLabel)
      : null

  return {
    pageId: result.pageId,
    manualLabel: options.manualLabel ?? 'Cloud Guides',
    mode: isInitial ? 'initial' : 'incremental',
    enBaseVersion: baseCommit ? { devCommit: baseCommit } : null,
    enNewVersion: {
      devCommit: newCommit,
      summary: channelSummaryText,
    },
    links,
    englishDiff,
    sectionChanges,
    codeBlockSyncNotes,
    autoChecks: {
      untouchedBytePreserved: result.gateChecks.unchangedBytesVerified,
      codeProtectionPassed: result.gateChecks.codeProtectionVerified,
      localeContractPassed: result.localeWarnings.length === 0,
      mdxAndChannelPassed: result.gateChecks.channelBoundariesVerified && result.gateChecks.sourceShellVerified,
      linksAndImagesChecked: false,
    },
    previousFindings: pendingItems(result.updatedBaseline).filter(item => !result.todos.some(t => t.reviewId === item.id)),
    draftedUnits: result.providerUsed.unitCount,
    reviewTodos: result.todos,
    localeContractWarnings: result.localeWarnings.map(
      w => `[${w.severity}/${w.type}] ${w.location}: ${w.comment}`,
    ),
    channelDiffSections,
  }
}
