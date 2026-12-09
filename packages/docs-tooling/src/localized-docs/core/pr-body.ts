import { validateSourceShell } from './assemble.ts'
import type { ReviewTodo, ReviewTodoKind } from './diff.ts'
import type { DraftPageResult } from './draft.ts'
import { projectChannelText } from './sections.ts'

export type { ReviewTodo, ReviewTodoKind }

export const REVIEW_TODOS_START_MARKER = '<!-- localized-docs:review-todos:start -->'
export const REVIEW_TODOS_END_MARKER = '<!-- localized-docs:review-todos:end -->'

const SAFE_REPO_RE = /^[A-Za-z0-9][A-Za-z0-9-]*\/[A-Za-z0-9_.-]+$/
const SAFE_BRANCH_RE = /^[A-Za-z0-9._/-]+$/
const SAFE_COMMIT_RE = /^[0-9a-f]{7,40}$/
const SAFE_REL_PATH_RE = /^[A-Za-z0-9._/@-]+$/
const MAX_DIFF_SECTION_LINES = 60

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
  enCompareUrl?: string
  zhRenderedUrl?: string
}

export interface PrBodyInput {
  pageId: string
  manualLabel?: string
  mode: 'initial' | 'incremental'
  enBaseVersion?: { devCommit: string; summary?: string } | null
  enNewVersion: { devCommit: string; summary: string }
  links?: PrBodyLinks
  sectionChanges: PrBodySectionChange[]
  codeBlockSyncNotes?: string[]
  autoChecks: {
    untouchedBytePreserved: boolean
    codeProtectionPassed: boolean
    localeContractPassed: boolean
    mdxAndChannelPassed: boolean
    linksAndImagesChecked?: boolean
  }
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
  const sanitized = sanitizeControlledMarkerText(value).trim()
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
  }

  const baseCommit = options.baseCommit?.trim()
  if (
    baseCommit &&
    newCommit &&
    baseCommit !== newCommit &&
    SAFE_COMMIT_RE.test(baseCommit) &&
    SAFE_COMMIT_RE.test(newCommit)
  ) {
    links.enCompareUrl = `https://github.com/${repo}/compare/${baseCommit}...${newCommit}`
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

export function renderPrBody(input: PrBodyInput): string {
  const manualLabel = input.manualLabel ?? 'Cloud Guides'
  const isInitial = input.mode === 'initial'
  const modeLabel = isInitial ? '新页首译' : '增量更新'

  const enSourceUrl = formatSafeUrl(input.links?.enSourceUrl)
  const enCompareUrl = formatSafeUrl(input.links?.enCompareUrl)
  const zhRenderedUrl = formatSafeUrl(input.links?.zhRenderedUrl)

  const newCommitShort = shortCommit(input.enNewVersion.devCommit)
  const newCommitLink = enSourceUrl
    ? `[\`dev@${newCommitShort}\`](${enSourceUrl})`
    : `\`dev@${newCommitShort}\``

  const enVersionLine = isInitial
    ? `${newCommitLink}（新页首译，无上次基线）`
    : [
        input.enBaseVersion ? `\`dev@${shortCommit(input.enBaseVersion.devCommit)}\` ➔ ${newCommitLink}` : newCommitLink,
        enCompareUrl ? `（[查看英文 Diff](${enCompareUrl})）` : '',
        input.enNewVersion.summary ? ` · ${sanitizeInline(input.enNewVersion.summary)}` : '',
      ].join('')

  const reviewEntryLine = zhRenderedUrl
    ? `[查看完整中文渲染页（\`source.md\`）](${zhRenderedUrl}) · 如需修改译文，请直接在本 PR 的 **Files changed** 编辑 \`source.md\` 并提交`
    : '请在本 PR 的 **Files changed** 中打开 `source.md`（点击右上角 `···` → `View file` 查看完整渲染效果并在线编辑）'

  const channelDiffs = input.channelDiffSections ?? []
  const channelStatusLine =
    channelDiffs.length === 0
      ? 'Prod 与 UAT 通道内容一致（无 `<NextChannel>` 差异）'
      : `存在 \`<NextChannel>\` 差异（共 ${channelDiffs.length} 个小节不同，见下方折叠对照）`

  const todoCount = input.reviewTodos.length
  const todoStatusBadge =
    todoCount > 0
      ? `⏳ 待确认项（${todoCount} 项未清零，合入已拦截）`
      : '✅ 待确认项（0 项）'

  const checkBadges: string[] = []
  if (!isInitial) {
    checkBadges.push(`${input.autoChecks.untouchedBytePreserved ? '✅' : '❌'} 未涉及段落逐字保留`)
  }
  checkBadges.push(
    `${input.autoChecks.codeProtectionPassed ? '✅' : '❌'} 术语契约与代码块保护${input.autoChecks.localeContractPassed ? '通过' : '含告警'}`,
  )
  checkBadges.push(`${input.autoChecks.mdxAndChannelPassed ? '✅' : '❌'} MDX 与双通道边界校验`)
  checkBadges.push(todoStatusBadge)

  const lines: string[] = [
    `## 中文 Guides 翻译审校：\`${sanitizeInline(input.pageId)}\``,
    '',
    `- **类型**：${modeLabel}（${sanitizeInline(manualLabel)}）`,
    `- **英文来源**：${enVersionLine}`,
    `- **直达审校**：${reviewEntryLine}`,
    `- **通道差异**：${channelStatusLine}`,
    `- **自动检查**：${checkBadges.join(' · ')}`,
    '',
  ]

  if (input.sectionChanges.length > 0 || (input.codeBlockSyncNotes && input.codeBlockSyncNotes.length > 0)) {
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

  if (input.localeContractWarnings && input.localeContractWarnings.length > 0) {
    lines.push('### 术语契约告警')
    lines.push('')
    for (const warning of input.localeContractWarnings) {
      lines.push(`- ${sanitizeInline(warning)}`)
    }
    lines.push('')
  }

  lines.push(`### 待主审确认（${todoCount} 项${todoCount > 0 ? '，清零前拦住合入' : ''}）`)
  lines.push('')
  lines.push(REVIEW_TODOS_START_MARKER)
  if (todoCount === 0) {
    lines.push('_当前无待主审确认项，审校译文无误即可合入。_')
  } else {
    for (const todo of input.reviewTodos) {
      const anchorTag = todo.sectionAnchor ? ` · ${formatSectionLabel(todo.sectionAnchor)}` : ''
      lines.push(
        `- [ ] **${sanitizeInline(todo.title)}**（\`${todo.kind}\`${anchorTag}）：${sanitizeInline(todo.details)}`,
      )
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
    }
  }
  lines.push(REVIEW_TODOS_END_MARKER)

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
    sectionChanges,
    codeBlockSyncNotes,
    autoChecks: {
      untouchedBytePreserved: result.gateChecks.unchangedBytesVerified,
      codeProtectionPassed: result.gateChecks.codeProtectionVerified,
      localeContractPassed: result.localeWarnings.length === 0,
      mdxAndChannelPassed: result.gateChecks.channelBoundariesVerified && result.gateChecks.sourceShellVerified,
      linksAndImagesChecked: false,
    },
    reviewTodos: result.todos,
    localeContractWarnings: result.localeWarnings.map(
      w => `[${w.severity}/${w.type}] ${w.location}: ${w.comment}`,
    ),
    channelDiffSections,
  }
}
