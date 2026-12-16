import { detectImportableComponents, validateChannelTags } from '../../localized-docs/core/assemble.ts'
import { matchEsmImportAt } from '../../localized-docs/core/strip-en.ts'
import { maskCodeAndComments } from '../../localized-docs/core/ui-tags.ts'
import { cloudAnchor, headingText } from '../../shared-docs/core/links/anchors.ts'
import { componentImports } from '../../shared-docs/core/site/components.ts'
import { parseYaml } from '../../shared-docs/core/yaml.ts'
import { customEditUrlForPage } from './compile.ts'
import { rewriteFeishuLinks, type FeishuLinkIndex } from './feishu-link-rewriter.ts'
import { extractImageReferences } from './images.ts'
import { collectPageAnchors, parseMdxHeadingTokens } from './links.ts'
import { projectCurrentNext } from './project-channel.ts'
import { devOutputPathForTarget } from './receipt.ts'
import type { Channel, CloudManual } from './types.ts'

export type EquivalenceAxis =
  | 'manual-coverage'
  | 'front-matter'
  | 'component-imports'
  | 'body-prose'
  | 'code-blocks'
  | 'table-structure'
  | 'headings-and-anchors'
  | 'next-channel'
  | 'image-urls'

export interface DisclosedNormalizationRule {
  id: string
  description: string
  appliedCount: number
}

export interface EquivalenceFailure {
  axis: EquivalenceAxis
  manual?: CloudManual
  channel?: Channel | 'both'
  message: string
  unifiedDiff?: string
  detail?: unknown
}

export interface ExpectedFrontMatterDiff {
  field: string
  manual: CloudManual
  devValue: unknown
  cloudValue: unknown
  reason: string
}

export interface EquivalenceChannelSummary {
  channel: Channel
  devAnchorCount: number
  cloudAnchorCount: number
  devHeadingCount: number
  cloudHeadingCount: number
  proseIdentical: boolean
}

export interface EquivalenceManualReport {
  manual: CloudManual
  devOutputPath: string
  ok: boolean
  imageUrls: string[]
  expectedFrontMatterDiffs: ExpectedFrontMatterDiff[]
  channelSummaries: EquivalenceChannelSummary[]
  failures: EquivalenceFailure[]
}

export interface EquivalencePageReport {
  pageId: string
  ok: boolean
  manuals: EquivalenceManualReport[]
  disclosedNormalizations: DisclosedNormalizationRule[]
  failures: EquivalenceFailure[]
}

export interface EquivalenceManualInput {
  manual: CloudManual
  publishPath: string
  devOutputPath?: string
  devMdx: string
  cloudMdx: string
}

const HEADING_ANCHOR_RE = /^([ \t]*#{1,6}[ \t]+.+?)[ \t]*\\?\{#([A-Za-z0-9_.:-]+)\}[ \t]*$/u
const DOUBLE_SITE_SUFFIX_RE = /\|[ \t]*(?:Cloud|BYOC|PRIVATE)[ \t]*\|[ \t]*(?:Cloud|BYOC|PRIVATE)[ \t]*$/i
const SITE_SUFFIX_CASE_RE = /([ \t]*\|[ \t]*)(CLOUD|BYOC|PRIVATE|Cloud)$/i
const EXPECTED_FM_DIFF_REASONS: Readonly<Record<string, string>> = {
  custom_edit_url: 'Points to master/cloud-docs/guides/pages/<page-id>/source.md',
  token: 'Migrated from Feishu token to canonical cloud-<page-id> identity',
  next_token: 'Legacy paired-NEXT Feishu token retired in cloud-docs',
  sidebar_label: 'Navigation label managed by TOC/Base rather than front matter drift',
  sidebar_position: 'Navigation order managed by TOC/Base rather than front matter',
}

interface ParsedMdxParts {
  frontMatter: Record<string, unknown>
  bodyWithoutImports: string
  importedComponents: string[]
  importedBindings: Record<string, string>
}

const DOCUSAURUS_IMPORT_SPECIFIER_RE = /^@(?:theme|site|docusaurus)\//

function isOnlyWhitespaceOrComments(text: string): boolean {
  let i = 0
  while (i < text.length) {
    const ch = text[i]
    if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n') {
      i += 1
      continue
    }
    if (ch === '/' && text[i + 1] === '/') {
      return true
    }
    if (ch === '/' && text[i + 1] === '*') {
      const end = text.indexOf('*/', i + 2)
      if (end < 0) return false
      i = end + 2
      continue
    }
    return false
  }
  return true
}

function stripJsCommentsFromImport(statement: string): string {
  let out = ''
  let inString: "'" | '"' | null = null
  let inBlockComment = false
  for (let i = 0; i < statement.length; i += 1) {
    const ch = statement[i]
    if (inBlockComment) {
      if (ch === '*' && statement[i + 1] === '/') {
        inBlockComment = false
        out += ' '
        i += 1
      }
      continue
    }
    if (inString !== null) {
      out += ch
      if (ch === '\\' && i + 1 < statement.length) {
        out += statement[i + 1]
        i += 1
      } else if (ch === inString) {
        inString = null
      }
      continue
    }
    if (ch === '/' && statement[i + 1] === '/') {
      while (i < statement.length && statement[i] !== '\n') i += 1
      out += ' '
      continue
    }
    if (ch === '/' && statement[i + 1] === '*') {
      inBlockComment = true
      out += ' '
      i += 1
      continue
    }
    if (ch === "'" || ch === '"') {
      inString = ch
      out += ch
      continue
    }
    out += ch
  }
  return out
}

/**
 * Extract the default-imported identifier from an already-validated ESM import statement
 * (`import Foo from '...'`, `import Foo, { ... } from '...'`, `import Foo, * as Bar from '...'`),
 * rejecting type-only imports (`import type Foo`), named-only (`import { Foo }`),
 * namespace-only (`import * as Foo`), and side-effect (`import '...'`) forms.
 */
function extractDefaultImportBinding(statement: string): string | null {
  const normalized = stripJsCommentsFromImport(statement).replace(/\s+/g, ' ').trim()
  const match = /^import\s+([A-Za-z_$][\w$]*)\s*(?:from\s*['"]|,)/.exec(normalized)
  return match ? match[1] : null
}

function splitFrontMatterAndBody(rawMdx: string): ParsedMdxParts {
  const normalized = rawMdx.replace(/^\uFEFF/, '').replace(/\r\n|\r/g, '\n')
  const lines = normalized.split('\n')

  let bodyStart = 0
  let frontMatter: Record<string, unknown> = {}

  if (/^---[ \t]*$/.test(lines[0] ?? '')) {
    const end = lines.findIndex((line, index) => index > 0 && /^(?:---|\.\.\.)[ \t]*$/.test(line))
    if (end >= 0) {
      bodyStart = end + 1
      const yamlText = lines.slice(1, end).join('\n')
      if (yamlText.trim()) {
        const parsed = parseYaml(yamlText, 'EQUIVALENCE_YAML_ERROR', {})
        if (!('errors' in parsed) && parsed.document.value && typeof parsed.document.value === 'object' && !Array.isArray(parsed.document.value)) {
          frontMatter = parsed.document.value as Record<string, unknown>
        }
      }
    }
  }

  const rawBodyLines = lines.slice(bodyStart)
  const maskedBodyLines = maskCodeAndComments(rawBodyLines.join('\n'), {
    preserveEmptyOrCommentBraces: true,
  }).split('\n')

  const importedComponents: string[] = []
  const importedBindings: Record<string, string> = {}
  const bodyLines: string[] = []
  let seenBodyContent = false

  for (let i = 0; i < rawBodyLines.length; i += 1) {
    const rawLine = rawBodyLines[i]
    const maskedLine = maskedBodyLines[i] ?? ''

    if (!seenBodyContent && !rawLine.trim()) {
      continue
    }

    const firstNonWs = maskedLine.search(/\S/)
    const isTopLevelCandidate =
      firstNonWs >= 0 &&
      !/^(?: {0,3}\t| {4})/.test(rawLine) &&
      !/^(?: {0,3}\t| {4})/.test(maskedLine) &&
      rawLine.slice(0, firstNonWs).trim() === ''

    if (isTopLevelCandidate) {
      const importMatch = matchEsmImportAt(maskedBodyLines, i, {
        specifierPattern: DOCUSAURUS_IMPORT_SPECIFIER_RE,
        stopAtSemicolon: true,
      })
      if (importMatch) {
        const endRawLine = rawBodyLines[importMatch.endIndex] ?? ''
        const endMaskedLine = maskedBodyLines[importMatch.endIndex] ?? ''
        const restOnEndLine = endRawLine.slice(importMatch.endColumn)
        if (isOnlyWhitespaceOrComments(restOnEndLine)) {
          const statementLines = maskedBodyLines.slice(i, importMatch.endIndex + 1)
          statementLines[statementLines.length - 1] = endMaskedLine.slice(0, importMatch.endColumn)
          const defaultBinding = extractDefaultImportBinding(statementLines.join('\n'))
          importedComponents.push(importMatch.specifier)
          if (defaultBinding !== null) {
            importedBindings[defaultBinding] = importMatch.specifier
          }
          i = importMatch.endIndex
          continue
        }
      }
    }

    seenBodyContent = true
    bodyLines.push(rawLine)
  }

  return {
    frontMatter,
    bodyWithoutImports: bodyLines.join('\n'),
    importedComponents: [...new Set(importedComponents)].sort(),
    importedBindings,
  }
}

interface ExtractedCodeBlock {
  lang: string
  body: string
}

function extractCodeBlocks(body: string): ExtractedCodeBlock[] {
  const lines = body.replace(/\r\n|\r/g, '\n').split('\n')
  const blocks: ExtractedCodeBlock[] = []
  let fenceChar: string | null = null
  let fenceLen = 0
  let lang = ''
  let curLines: string[] = []

  for (const line of lines) {
    const m = /^\s*(`{3,}|~{3,})(.*)$/.exec(line)
    if (!fenceChar && m) {
      fenceChar = m[1][0]
      fenceLen = m[1].length
      lang = m[2].trim()
      curLines = []
    } else if (
      fenceChar &&
      m &&
      m[1][0] === fenceChar &&
      m[1].length >= fenceLen &&
      m[2].trim() === ''
    ) {
      blocks.push({ lang, body: curLines.join('\n') })
      fenceChar = null
      fenceLen = 0
      lang = ''
      curLines = []
    } else if (fenceChar) {
      curLines.push(line)
    }
  }
  return blocks
}

interface ExtractedTable {
  rows: number
  columnCounts: number[]
  raw: string
}

function countTableColumns(rowLine: string): number {
  const trimmed = rowLine.trim()
  const withoutEdges = trimmed.replace(/^\|/, '').replace(/\|$/, '')
  let cols = 1
  for (let i = 0; i < withoutEdges.length; i += 1) {
    if (withoutEdges[i] === '\\' && i + 1 < withoutEdges.length) {
      i += 1
      continue
    }
    if (withoutEdges[i] === '|') {
      cols += 1
    }
  }
  return cols
}

function extractMarkdownTables(body: string): ExtractedTable[] {
  const lines = body.replace(/\r\n|\r/g, '\n').split('\n')
  const tables: ExtractedTable[] = []
  let inFence = false

  for (let i = 0; i < lines.length; i += 1) {
    if (/^\s*(?:`{3,}|~{3,})/.test(lines[i])) {
      inFence = !inFence
      continue
    }
    if (inFence) continue

    if (/^\s*\|/.test(lines[i]) && i + 1 < lines.length && /^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1])) {
      let endIdx = i + 2
      while (endIdx < lines.length && /^\s*\|/.test(lines[endIdx])) {
        endIdx += 1
      }
      const tableLines = lines.slice(i, endIdx)
      tables.push({
        rows: tableLines.length,
        columnCounts: tableLines.map(countTableColumns),
        raw: tableLines.join('\n'),
      })
      i = endIdx - 1
    }
  }
  return tables
}

interface NormalizedBodyResult {
  normalized: string
  appliedRules: Map<string, number>
}

function normalizeProseSafely(
  body: string,
  options: { channel?: Channel } = {},
): NormalizedBodyResult {
  const appliedRules = new Map<string, number>()
  const bump = (id: string, count = 1) => {
    if (count > 0) appliedRules.set(id, (appliedRules.get(id) ?? 0) + count)
  }

  let text = body
  if (/\r/.test(text)) {
    bump('crlf-to-lf')
    text = text.replace(/\r\n|\r/g, '\n')
  }

  const lines = text.split('\n')
  const outLines: string[] = []
  let fenceChar: string | null = null
  let fenceLen = 0

  for (let i = 0; i < lines.length; i += 1) {
    let line = lines[i]
    const fenceMatch = /^\s*(`{3,}|~{3,})/.exec(line)
    if (!fenceChar && fenceMatch) {
      fenceChar = fenceMatch[1][0]
      fenceLen = fenceMatch[1].length
      outLines.push(line)
      continue
    }
    if (
      fenceChar &&
      fenceMatch &&
      fenceMatch[1][0] === fenceChar &&
      fenceMatch[1].length >= fenceLen &&
      /^\s*(`{3,}|~{3,})\s*$/.test(line)
    ) {
      fenceChar = null
      fenceLen = 0
      outLines.push(line)
      continue
    }
    if (fenceChar) {
      // NEVER touch indentation or whitespace inside fenced code blocks!
      outLines.push(line)
      continue
    }

    // Channel heading aliasing normalization in `next` view:
    // <a id="X"></a> (plus blank line) followed by `## Heading{#X-next}` -> `## Heading{#X}`
    if (options.channel === 'next') {
      const anchorTagMatch = /^[ \t]*<a\s+id="([A-Za-z0-9_.:-]+)"\s*(?:\/>|><\/a>)[ \t]*$/.exec(line)
      if (anchorTagMatch) {
        const aliasId = anchorTagMatch[1]
        let lookahead = i + 1
        while (lookahead < lines.length && !lines[lookahead].trim()) {
          lookahead += 1
        }
        if (lookahead < lines.length) {
          const nextHeading = HEADING_ANCHOR_RE.exec(lines[lookahead])
          if (
            nextHeading &&
            new RegExp(`^${aliasId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}-next(?:-\\d+)?$`).test(
              nextHeading[2],
            )
          ) {
            bump('channel-heading-aliasing')
            const contentText = nextHeading[1].replace(/^[ \t]*#{1,6}[ \t]+/, '')
            const defaultAnchor = cloudAnchor(headingText(contentText))
            if (aliasId === defaultAnchor) {
              bump('implicit-default-heading-anchor')
              outLines.push(nextHeading[1])
            } else {
              outLines.push(`${nextHeading[1]}{#${aliasId}}`)
            }
            i = lookahead
            continue
          }
        }
      }
    }

    // Trailing whitespace outside code blocks
    const trimmedRight = line.replace(/[ \t]+$/, '')
    if (trimmedRight !== line) {
      bump('trailing-whitespace-outside-code')
      line = trimmedRight
    }

    // Normalize <a id="..." /> -> <a id="..."></a>
    const selfClosedAnchor = line.replace(/<a\s+id="([^"]+)"\s*\/>/g, '<a id="$1"></a>')
    if (selfClosedAnchor !== line) {
      bump('html-anchor-self-closing')
      line = selfClosedAnchor
    }

    // Normalize escaped heading brace \{#id} -> {#id} for comparison, and
    // strip implicit default {#id} ONLY when id === cloudAnchor(headingText)
    // (custom anchors or collision suffixes like -1 are NEVER masked).
    const headingMatch = HEADING_ANCHOR_RE.exec(line)
    if (headingMatch) {
      const prefixAndText = headingMatch[1]
      const anchorId = headingMatch[2]
      const contentText = prefixAndText.replace(/^[ \t]*#{1,6}[ \t]+/, '')
      const defaultAnchor = cloudAnchor(headingText(contentText))
      if (anchorId === defaultAnchor) {
        bump('implicit-default-heading-anchor')
        line = prefixAndText
      } else if (line.includes('\\{#')) {
        bump('mdx-heading-anchor-escape')
        line = `${prefixAndText}{#${anchorId}}`
      }
    }

    outLines.push(line)
  }

  // Collapse 3+ consecutive newlines outside fenced code blocks
  const collapsedLines: string[] = []
  let blankRun = 0
  fenceChar = null
  fenceLen = 0
  for (const line of outLines) {
    const fenceMatch = /^\s*(`{3,}|~{3,})/.exec(line)
    if (!fenceChar && fenceMatch) {
      fenceChar = fenceMatch[1][0]
      fenceLen = fenceMatch[1].length
      blankRun = 0
      collapsedLines.push(line)
      continue
    }
    if (
      fenceChar &&
      fenceMatch &&
      fenceMatch[1][0] === fenceChar &&
      fenceMatch[1].length >= fenceLen &&
      /^\s*(`{3,}|~{3,})\s*$/.test(line)
    ) {
      fenceChar = null
      fenceLen = 0
      blankRun = 0
      collapsedLines.push(line)
      continue
    }
    if (fenceChar) {
      collapsedLines.push(line)
      continue
    }
    if (!line.trim()) {
      blankRun += 1
      if (blankRun <= 1) {
        collapsedLines.push('')
      } else {
        bump('excess-blank-lines-outside-code')
      }
    } else {
      blankRun = 0
      collapsedLines.push(line)
    }
  }

  while (collapsedLines.length > 0 && collapsedLines[0] === '') {
    collapsedLines.shift()
    bump('excess-blank-lines-outside-code')
  }
  while (collapsedLines.length > 0 && collapsedLines.at(-1) === '') {
    collapsedLines.pop()
    bump('excess-blank-lines-outside-code')
  }

  return {
    normalized: collapsedLines.join('\n'),
    appliedRules,
  }
}

interface ExtractedHeading {
  level: number
  text: string
  anchor: string | null
}

function extractNormalizedHeadings(
  projectedMarkdown: string,
  channel: Channel,
): { headings: ExtractedHeading[]; anchors: Set<string>; syntheticChannelAliases: Set<string> } {
  const tokens = parseMdxHeadingTokens(projectedMarkdown, {})
  const lines = projectedMarkdown.replace(/\r\n|\r/g, '\n').split('\n')

  const syntheticChannelAliases = new Set<string>()
  const aliasedLineToPublicId = new Map<number, string>()

  if (channel === 'next') {
    let fenceChar: string | null = null
    let fenceLen = 0
    for (let i = 0; i < lines.length; i += 1) {
      const fenceMatch = /^[ \t]*(`{3,}|~{3,})(.*)$/.exec(lines[i])
      if (!fenceChar && fenceMatch && !(fenceMatch[1][0] === '`' && fenceMatch[2].includes('`'))) {
        fenceChar = fenceMatch[1][0]
        fenceLen = fenceMatch[1].length
        continue
      }
      if (
        fenceChar &&
        fenceMatch &&
        fenceMatch[1][0] === fenceChar &&
        fenceMatch[1].length >= fenceLen &&
        /^[ \t]*$/.test(fenceMatch[2])
      ) {
        fenceChar = null
        fenceLen = 0
        continue
      }
      if (fenceChar) continue

      const m = /^[ \t]*<a\s+id="([A-Za-z0-9_.:-]+)"\s*(?:\/>|><\/a>)[ \t]*$/.exec(lines[i])
      if (!m) continue
      const aliasId = m[1]
      let lookahead = i + 1
      while (lookahead < lines.length && !lines[lookahead].trim()) lookahead += 1
      if (lookahead < lines.length) {
        const hm = HEADING_ANCHOR_RE.exec(lines[lookahead])
        if (
          hm &&
          new RegExp(`^${aliasId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}-next(?:-\\d+)?$`).test(hm[2])
        ) {
          syntheticChannelAliases.add(hm[2])
          aliasedLineToPublicId.set(lookahead, aliasId)
        }
      }
    }
  }

  const headings: ExtractedHeading[] = []
  const usedAnchors = new Set<string>()
  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i]
    if (token.type !== 'heading_open' || !token.map) continue
    const level = Number(token.tag.slice(1))
    const raw = tokens[i + 1]?.content ?? ''
    const anchorMatch = /\s*\\?\{#([A-Za-z0-9_.:-]+)\}\s*$/u.exec(raw)
    const stripped = raw.replace(/\s*\\?\{#[^}]*\}\s*$/u, '')
    const text = headingText(stripped)
    const lineIdx = token.map[0]
    const rawExplicit = aliasedLineToPublicId.get(lineIdx) ?? anchorMatch?.[1] ?? null
    let anchor: string | null = rawExplicit
    if (anchor !== null && level !== 1) {
      let resolved = anchor
      for (let suffix = 1; usedAnchors.has(resolved); suffix += 1) {
        resolved = `${anchor}-${suffix}`
      }
      anchor = resolved
      usedAnchors.add(anchor)
    } else if (anchor === null && level !== 1) {
      const base = cloudAnchor(text)
      if (base) {
        let resolved = base
        for (let suffix = 1; usedAnchors.has(resolved); suffix += 1) {
          resolved = `${base}-${suffix}`
        }
        anchor = resolved
        usedAnchors.add(anchor)
      }
    }
    headings.push({
      level,
      text,
      anchor,
    })
  }

  const anchors = collectPageAnchors(projectedMarkdown)
  for (const synthetic of syntheticChannelAliases) {
    anchors.delete(synthetic)
  }

  return { headings, anchors, syntheticChannelAliases }
}

export function createUnifiedDiff(
  labelA: string,
  labelB: string,
  textA: string,
  textB: string,
  contextLines = 3,
): string {
  const a = textA.split('\n')
  const b = textB.split('\n')
  const n = a.length
  const m = b.length

  const dp: Uint32Array[] = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1))
  for (let i = n - 1; i >= 0; i -= 1) {
    for (let j = m - 1; j >= 0; j -= 1) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1])
    }
  }

  type Op = { type: ' ' | '-' | '+'; line: string; aLine: number; bLine: number }
  const ops: Op[] = []
  let i = 0
  let j = 0
  while (i < n || j < m) {
    if (i < n && j < m && a[i] === b[j]) {
      ops.push({ type: ' ', line: a[i], aLine: i + 1, bLine: j + 1 })
      i += 1
      j += 1
    } else if (i < n && (j === m || dp[i + 1][j] >= dp[i][j + 1])) {
      ops.push({ type: '-', line: a[i], aLine: i + 1, bLine: j + 1 })
      i += 1
    } else {
      ops.push({ type: '+', line: b[j], aLine: i + 1, bLine: j + 1 })
      j += 1
    }
  }

  const changeIndices = ops
    .map((op, idx) => (op.type !== ' ' ? idx : -1))
    .filter(idx => idx >= 0)
  if (changeIndices.length === 0) return ''

  const hunks: string[] = [`--- ${labelA}`, `+++ ${labelB}`]
  let idxPtr = 0
  while (idxPtr < changeIndices.length) {
    const start = Math.max(0, changeIndices[idxPtr] - contextLines)
    let end = Math.min(ops.length - 1, changeIndices[idxPtr] + contextLines)
    while (idxPtr + 1 < changeIndices.length && changeIndices[idxPtr + 1] - contextLines <= end + 1) {
      idxPtr += 1
      end = Math.min(ops.length - 1, changeIndices[idxPtr] + contextLines)
    }
    const slice = ops.slice(start, end + 1)
    const aStart = slice[0].aLine
    const bStart = slice[0].bLine
    const aCount = slice.filter(op => op.type !== '+').length
    const bCount = slice.filter(op => op.type !== '-').length
    hunks.push(`@@ -${aStart},${aCount} +${bStart},${bCount} @@`)
    for (const op of slice) {
      hunks.push(`${op.type}${op.line}`)
    }
    idxPtr += 1
  }

  return hunks.join('\n')
}

function normalizeFrontMatterTitleOrDesc(value: unknown, kind: 'title' | 'description'): {
  normalized: string
  hasDoubleSuffix: boolean
  rules: string[]
} {
  if (typeof value !== 'string') {
    return { normalized: '', hasDoubleSuffix: false, rules: [] }
  }
  const rules: string[] = []
  const hasDoubleSuffix = DOUBLE_SITE_SUFFIX_RE.test(value)
  let out = value
  const suffixMatch = SITE_SUFFIX_CASE_RE.exec(out)
  if (suffixMatch) {
    const suffixWord = suffixMatch[2].toUpperCase() === 'CLOUD' ? 'Cloud' : suffixMatch[2].toUpperCase()
    const prefix = out.slice(0, suffixMatch.index).trim()
    if (prefix !== out.slice(0, suffixMatch.index) || suffixMatch[2] !== suffixWord) {
      rules.push(`frontmatter-${kind}-suffix-spacing-or-case`)
    }
    out = `${prefix} | ${suffixWord}`
  }
  if (kind === 'description') {
    const collapsed = out.replace(/\s{2,}/g, ' ').trim()
    if (collapsed !== out) rules.push('frontmatter-description-whitespace')
    out = collapsed
  }
  return { normalized: out, hasDoubleSuffix, rules }
}

function normalizeBoolLike(value: unknown): string {
  if (value === undefined || value === null) return 'FALSE'
  if (typeof value === 'boolean') return value ? 'true' : 'false'
  return String(value).trim()
}

function normalizeDisplayedSidebar(value: unknown): string {
  if (value === undefined || value === null) return 'default'
  const trimmed = String(value).trim()
  return trimmed || 'default'
}

export function compareMigrationEquivalence(input: {
  pageId: string
  manuals: readonly EquivalenceManualInput[]
  expectedManuals?: readonly CloudManual[]
  feishuLinkIndex?: FeishuLinkIndex
}): EquivalencePageReport {
  const disclosedCounts = new Map<string, number>()
  const addDisclosed = (id: string, count = 1) => {
    disclosedCounts.set(id, (disclosedCounts.get(id) ?? 0) + count)
  }

  const pageFailures: EquivalenceFailure[] = []
  const manualReports: EquivalenceManualReport[] = []

  // Axis 4: Complete SaaS / BYOC output coverage
  if (input.expectedManuals) {
    const expectedSet = new Set(input.expectedManuals)
    const actualSet = new Set(input.manuals.map(m => m.manual))
    for (const exp of expectedSet) {
      if (!actualSet.has(exp)) {
        pageFailures.push({
          axis: 'manual-coverage',
          manual: exp,
          message: `Missing compiled output for manual "${exp}" (present in origin/dev)`,
        })
      }
    }
    for (const act of actualSet) {
      if (!expectedSet.has(act)) {
        pageFailures.push({
          axis: 'manual-coverage',
          manual: act,
          message: `Unexpected compiled output for manual "${act}" (absent in origin/dev)`,
        })
      }
    }
  }

  const pageManuals = input.manuals.map(m => m.manual)

  for (const item of input.manuals) {
    const expectedDevPath = item.devOutputPath ?? devOutputPathForTarget(item.manual, item.publishPath)
    const failures: EquivalenceFailure[] = []
    const expectedFrontMatterDiffs: ExpectedFrontMatterDiff[] = []
    const channelSummaries: EquivalenceChannelSummary[] = []

    const devParts = splitFrontMatterAndBody(item.devMdx)
    const cloudParts = splitFrontMatterAndBody(item.cloudMdx)

    let devBodyForCompare = devParts.bodyWithoutImports
    if (input.feishuLinkIndex) {
      const rewrittenDev = rewriteFeishuLinks({
        markdown: devBodyForCompare,
        currentPageId: input.pageId,
        currentManuals: pageManuals,
        index: input.feishuLinkIndex,
      })
      if (rewrittenDev.errors.length === 0 && rewrittenDev.rewrites.length > 0) {
        devBodyForCompare = rewrittenDev.markdown
        addDisclosed('feishu-link-rewrite', rewrittenDev.rewrites.length)
      }
    }

    // Axis 1A: Front matter parity & explicit expected diffs
    const expectedEditUrl = customEditUrlForPage(input.pageId)
    if (cloudParts.frontMatter.custom_edit_url !== expectedEditUrl) {
      failures.push({
        axis: 'front-matter',
        manual: item.manual,
        message: `custom_edit_url mismatch: expected "${expectedEditUrl}", got ${JSON.stringify(cloudParts.frontMatter.custom_edit_url)}`,
      })
    }

    for (const key of Object.keys(EXPECTED_FM_DIFF_REASONS)) {
      const dv = devParts.frontMatter[key]
      const cv = cloudParts.frontMatter[key]
      if (JSON.stringify(dv) !== JSON.stringify(cv)) {
        expectedFrontMatterDiffs.push({
          field: key,
          manual: item.manual,
          devValue: dv ?? null,
          cloudValue: cv ?? null,
          reason: EXPECTED_FM_DIFF_REASONS[key],
        })
      }
    }

    const devTitle = normalizeFrontMatterTitleOrDesc(devParts.frontMatter.title, 'title')
    const cloudTitle = normalizeFrontMatterTitleOrDesc(cloudParts.frontMatter.title, 'title')
    for (const r of [...devTitle.rules, ...cloudTitle.rules]) addDisclosed(r)
    if (cloudTitle.hasDoubleSuffix) {
      failures.push({
        axis: 'front-matter',
        manual: item.manual,
        message: `Double site suffix detected in compiled title: ${JSON.stringify(cloudParts.frontMatter.title)}`,
      })
    } else if (devTitle.normalized !== cloudTitle.normalized) {
      failures.push({
        axis: 'front-matter',
        manual: item.manual,
        message: `Front matter title mismatch: dev=${JSON.stringify(devTitle.normalized)} vs cloud=${JSON.stringify(cloudTitle.normalized)}`,
      })
    }

    const devDesc = normalizeFrontMatterTitleOrDesc(devParts.frontMatter.description, 'description')
    const cloudDesc = normalizeFrontMatterTitleOrDesc(cloudParts.frontMatter.description, 'description')
    for (const r of [...devDesc.rules, ...cloudDesc.rules]) addDisclosed(r)
    if (cloudDesc.hasDoubleSuffix) {
      failures.push({
        axis: 'front-matter',
        manual: item.manual,
        message: `Double site suffix detected in compiled description: ${JSON.stringify(cloudParts.frontMatter.description)}`,
      })
    } else if (devDesc.normalized !== cloudDesc.normalized) {
      failures.push({
        axis: 'front-matter',
        manual: item.manual,
        message: `Front matter description mismatch: dev=${JSON.stringify(devDesc.normalized)} vs cloud=${JSON.stringify(cloudDesc.normalized)}`,
      })
    }

    if (devParts.frontMatter.slug !== cloudParts.frontMatter.slug) {
      failures.push({
        axis: 'front-matter',
        manual: item.manual,
        message: `Front matter slug mismatch: dev=${JSON.stringify(devParts.frontMatter.slug)} vs cloud=${JSON.stringify(cloudParts.frontMatter.slug)}`,
      })
    }

    if (normalizeBoolLike(devParts.frontMatter.beta) !== normalizeBoolLike(cloudParts.frontMatter.beta)) {
      failures.push({
        axis: 'front-matter',
        manual: item.manual,
        message: `Front matter beta mismatch: dev=${JSON.stringify(devParts.frontMatter.beta)} vs cloud=${JSON.stringify(cloudParts.frontMatter.beta)}`,
      })
    }

    const devDisplayedSidebar = normalizeDisplayedSidebar(devParts.frontMatter.displayed_sidebar)
    const cloudDisplayedSidebar = normalizeDisplayedSidebar(cloudParts.frontMatter.displayed_sidebar)
    if (devDisplayedSidebar !== cloudDisplayedSidebar) {
      failures.push({
        axis: 'front-matter',
        manual: item.manual,
        message: `Front matter displayed_sidebar mismatch: dev=${JSON.stringify(devDisplayedSidebar)} vs cloud=${JSON.stringify(cloudDisplayedSidebar)}`,
      })
    }

    // Axis 1B: Required JSX component imports completeness in compiled cloud MDX
    const requiredComponents = detectImportableComponents(cloudParts.bodyWithoutImports)
    const missingComponents = requiredComponents.filter(
      component => cloudParts.importedBindings[component] !== componentImports[component],
    )
    if (missingComponents.length > 0) {
      failures.push({
        axis: 'component-imports',
        manual: item.manual,
        channel: 'both',
        message: `Missing required component import(s) in compiled MDX: ${missingComponents.map(c => `${c} (${componentImports[c]})`).join(', ')}`,
        detail: {
          missingComponents,
          requiredSpecifiers: requiredComponents.map(c => componentImports[c]),
          importedSpecifiers: cloudParts.importedComponents,
        },
      })
    }

    // Check structural invariants BEFORE prose normalization:
    // 1. Code blocks (exact indentation & byte-for-byte content)
    const devCodeBlocks = extractCodeBlocks(devBodyForCompare)
    const cloudCodeBlocks = extractCodeBlocks(cloudParts.bodyWithoutImports)
    if (
      devCodeBlocks.length !== cloudCodeBlocks.length ||
      devCodeBlocks.some(
        (b, idx) =>
          b.lang !== cloudCodeBlocks[idx]?.lang || b.body !== cloudCodeBlocks[idx]?.body,
      )
    ) {
      failures.push({
        axis: 'code-blocks',
        manual: item.manual,
        channel: 'both',
        message: `Fenced code block count, language, or indentation drifted (${devCodeBlocks.length} vs ${cloudCodeBlocks.length})`,
        unifiedDiff: createUnifiedDiff(
          `origin/dev:${expectedDevPath} (code-blocks)`,
          `cloud-docs:${item.manual}/${item.publishPath} (code-blocks)`,
          devCodeBlocks.map((b, idx) => `[${idx}:${b.lang}]\n${b.body}`).join('\n---\n'),
          cloudCodeBlocks.map((b, idx) => `[${idx}:${b.lang}]\n${b.body}`).join('\n---\n'),
        ),
      })
    }

    // 2. Table column counts & row structure
    const devTables = extractMarkdownTables(devBodyForCompare)
    const cloudTables = extractMarkdownTables(cloudParts.bodyWithoutImports)
    if (
      devTables.length !== cloudTables.length ||
      devTables.some(
        (t, idx) =>
          t.rows !== cloudTables[idx]?.rows ||
          JSON.stringify(t.columnCounts) !== JSON.stringify(cloudTables[idx]?.columnCounts),
      )
    ) {
      failures.push({
        axis: 'table-structure',
        manual: item.manual,
        channel: 'both',
        message: `Markdown table count, row count, or column count drifted`,
        unifiedDiff: createUnifiedDiff(
          `origin/dev:${expectedDevPath} (tables)`,
          `cloud-docs:${item.manual}/${item.publishPath} (tables)`,
          devTables.map(t => t.raw).join('\n\n'),
          cloudTables.map(t => t.raw).join('\n\n'),
        ),
      })
    }

    // Axis 3: <NextChannel> boundaries & validity
    const channelErrors = validateChannelTags(cloudParts.bodyWithoutImports, undefined, {
      file: `${item.manual}/${item.publishPath}`,
      page: input.pageId,
    })
    if (channelErrors.length > 0) {
      failures.push({
        axis: 'next-channel',
        manual: item.manual,
        channel: 'both',
        message: `Invalid <NextChannel> structure in compiled output: ${channelErrors[0].message}`,
      })
    }

    const devProj = projectCurrentNext(devBodyForCompare)
    const cloudProj = projectCurrentNext(cloudParts.bodyWithoutImports)
    if (devProj.hasChannelDiff !== cloudProj.hasChannelDiff) {
      failures.push({
        axis: 'next-channel',
        manual: item.manual,
        channel: 'both',
        message: `<NextChannel> boundary presence mismatch (dev hasChannelDiff=${devProj.hasChannelDiff}, cloud hasChannelDiff=${cloudProj.hasChannelDiff})`,
      })
    }

    // Axis 2 & Axis 3 per-channel: headings, anchors, and projected prose
    for (const channel of ['current', 'next'] as const) {
      const devChannelRaw = channel === 'current' ? devProj.currentMarkdown : devProj.nextMarkdown
      const cloudChannelRaw = channel === 'current' ? cloudProj.currentMarkdown : cloudProj.nextMarkdown

      const devHeadingInfo = extractNormalizedHeadings(devChannelRaw, channel)
      const cloudHeadingInfo = extractNormalizedHeadings(cloudChannelRaw, channel)
      if (cloudHeadingInfo.syntheticChannelAliases.size > 0) {
        addDisclosed('channel-heading-aliasing', cloudHeadingInfo.syntheticChannelAliases.size)
      }

      const missingAnchors = [...devHeadingInfo.anchors].filter(a => !cloudHeadingInfo.anchors.has(a)).sort()
      const extraAnchors = [...cloudHeadingInfo.anchors].filter(a => !devHeadingInfo.anchors.has(a)).sort()
      const headingsMatch =
        JSON.stringify(devHeadingInfo.headings) === JSON.stringify(cloudHeadingInfo.headings)

      if (missingAnchors.length > 0 || extraAnchors.length > 0 || !headingsMatch) {
        failures.push({
          axis: 'headings-and-anchors',
          manual: item.manual,
          channel,
          message: `Heading or anchor mismatch in ${channel} channel (missing=[${missingAnchors.join(', ')}], extra=[${extraAnchors.join(', ')}])`,
          unifiedDiff: createUnifiedDiff(
            `origin/dev:${expectedDevPath} (${channel} headings)`,
            `cloud-docs:${item.manual}/${item.publishPath} (${channel} headings)`,
            devHeadingInfo.headings.map(h => `${'#'.repeat(h.level)} ${h.text} {#${h.anchor ?? ''}}`).join('\n'),
            cloudHeadingInfo.headings.map(h => `${'#'.repeat(h.level)} ${h.text} {#${h.anchor ?? ''}}`).join('\n'),
          ),
          detail: { missingAnchors, extraAnchors },
        })
      }

      const devNorm = normalizeProseSafely(devChannelRaw, { channel })
      const cloudNorm = normalizeProseSafely(cloudChannelRaw, { channel })
      for (const [ruleId, count] of devNorm.appliedRules) addDisclosed(ruleId, count)
      for (const [ruleId, count] of cloudNorm.appliedRules) addDisclosed(ruleId, count)

      const proseIdentical = devNorm.normalized === cloudNorm.normalized
      if (!proseIdentical) {
        const diff = createUnifiedDiff(
          `origin/dev:${expectedDevPath} (${channel})`,
          `cloud-docs:${item.manual}/${item.publishPath} (${channel})`,
          devNorm.normalized,
          cloudNorm.normalized,
        )
        failures.push({
          axis: channel === 'current' ? 'body-prose' : 'next-channel',
          manual: item.manual,
          channel,
          message: `Projected ${channel} prose differs between origin/dev and cloud-docs`,
          unifiedDiff: diff,
        })
      }

      channelSummaries.push({
        channel,
        devAnchorCount: devHeadingInfo.anchors.size,
        cloudAnchorCount: cloudHeadingInfo.anchors.size,
        devHeadingCount: devHeadingInfo.headings.length,
        cloudHeadingCount: cloudHeadingInfo.headings.length,
        proseIdentical,
      })
    }

    // Axis 5: Image URL sets 100% identical
    const devImages = [...new Set(extractImageReferences(devBodyForCompare).map(r => r.url))].sort()
    const cloudImages = [...new Set(extractImageReferences(cloudParts.bodyWithoutImports).map(r => r.url))].sort()
    const missingImages = devImages.filter(url => !cloudImages.includes(url))
    const extraImages = cloudImages.filter(url => !devImages.includes(url))
    if (missingImages.length > 0 || extraImages.length > 0) {
      failures.push({
        axis: 'image-urls',
        manual: item.manual,
        channel: 'both',
        message: `Image URL set mismatch (missing=${missingImages.length}, extra=${extraImages.length})`,
        unifiedDiff: createUnifiedDiff(
          `origin/dev:${expectedDevPath} (images)`,
          `cloud-docs:${item.manual}/${item.publishPath} (images)`,
          devImages.join('\n'),
          cloudImages.join('\n'),
        ),
        detail: { missingImages, extraImages },
      })
    }

    manualReports.push({
      manual: item.manual,
      devOutputPath: expectedDevPath,
      ok: failures.length === 0,
      imageUrls: cloudImages,
      expectedFrontMatterDiffs,
      channelSummaries,
      failures,
    })
    pageFailures.push(...failures)
  }

  const ruleDescriptions: Record<string, string> = {
    'crlf-to-lf': 'Normalized CRLF/CR line endings to LF before line-by-line comparison.',
    'excess-blank-lines-outside-code':
      'Collapsed 3+ consecutive blank lines and leading/trailing blank lines outside fenced code blocks.',
    'trailing-whitespace-outside-code':
      'Trimmed trailing spaces/tabs on lines outside fenced code blocks (code indentation untouched).',
    'html-anchor-self-closing':
      'Normalized <a id="..." /> and <a id="..."></a> anchor tags outside code blocks.',
    'mdx-heading-anchor-escape':
      'Normalized escaped heading anchor braces (\\{#id} vs {#id}) outside code blocks.',
    'implicit-default-heading-anchor':
      'Normalized implicit H2..H6 heading anchors matching cloudAnchor(heading) (custom or collision anchors never masked).',
    'feishu-link-rewrite':
      'Normalized residual Feishu internal links on origin/dev to their snapshot-mapped canonical site paths for equivalence comparison.',
    'channel-heading-aliasing':
      'Normalized CD-WP1 aliasChannelHeadings pairs (<a id="X"></a> + {#X-next}) back to {#X} in NEXT view.',
    'frontmatter-title-suffix-spacing-or-case':
      'Normalized trailing whitespace before " | Cloud" / " | BYOC" and "| CLOUD" -> "| Cloud" case.',
    'frontmatter-description-suffix-spacing-or-case':
      'Normalized trailing whitespace before " | Cloud" / " | BYOC" and "| CLOUD" -> "| Cloud" case in description.',
    'frontmatter-description-whitespace':
      'Collapsed repeated spaces in front matter description.',
  }

  const disclosedNormalizations: DisclosedNormalizationRule[] = [...disclosedCounts.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([id, appliedCount]) => ({
      id,
      description: ruleDescriptions[id] ?? id,
      appliedCount,
    }))

  return {
    pageId: input.pageId,
    ok: pageFailures.length === 0,
    manuals: manualReports,
    disclosedNormalizations,
    failures: pageFailures,
  }
}
