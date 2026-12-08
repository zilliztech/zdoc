import { collectReferences } from '../../shared-docs/core/links/references.ts'
import type { Variables } from './types.ts'

export interface SaasByocVariablePair {
  key: string
  saasValue: string
  paasValue: string
}

export interface SaasByocDiffFinding {
  kind: 'variable-normalized' | 'substantive-diff' | 'saas-only' | 'byoc-only'
  saasLines?: [number, number]
  byocLines?: [number, number]
  appliedVariables?: string[]
  summary: string
}

export interface SaasByocDiffResult {
  mergedBody: string
  needsManualReview: boolean
  findings: SaasByocDiffFinding[]
  normalizedVariableCount: number
  substantiveDiffCount: number
}

interface MarkdownBlock {
  text: string
  startLine: number
  endLine: number
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function scalarString(value: unknown): string | null {
  if (typeof value === 'string') return value
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  if (typeof value === 'boolean') return String(value)
  return null
}

function collectLeafScalars(obj: Record<string, unknown>, prefix = ''): Map<string, string> {
  const out = new Map<string, string>()
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k
    const s = scalarString(v)
    if (s !== null) {
      out.set(key, s)
    } else if (isPlainRecord(v)) {
      for (const [subKey, subVal] of collectLeafScalars(v, key)) {
        out.set(subKey, subVal)
      }
    }
  }
  return out
}

export function extractSaasByocVariablePairs(
  variables: Variables,
  explicitPairs: readonly SaasByocVariablePair[] = [],
): SaasByocVariablePair[] {
  const pairs: SaasByocVariablePair[] = [...explicitPairs]
  const seenKeys = new Set(pairs.map(p => `${p.key}\0${p.saasValue}\0${p.paasValue}`))

  const pushPair = (key: string, saasVal: string | null, paasVal: string | null) => {
    if (!key || !saasVal || !paasVal || saasVal === paasVal) return
    const sig = `${key}\0${saasVal}\0${paasVal}`
    if (seenKeys.has(sig)) return
    seenKeys.add(sig)
    pairs.push({ key, saasValue: saasVal, paasValue: paasVal })
  }

  // Form 1: Per-key paired object ({ saas, paas } | { "zilliz.saas", "zilliz.paas" } | { guides, "guides-byoc" })
  const visit = (node: Record<string, unknown>, path: string[]) => {
    const saasDirect =
      scalarString(node.saas) ?? scalarString(node['zilliz.saas']) ?? scalarString(node.guides)
    const paasDirect =
      scalarString(node.paas) ??
      scalarString(node['zilliz.paas']) ??
      scalarString(node['guides-byoc']) ??
      scalarString(node.byoc)

    if (path.length > 0 && saasDirect !== null && paasDirect !== null) {
      pushPair(path.join('.'), saasDirect, paasDirect)
      return
    }

    // Form 2: Sibling saas/paas subtrees
    const saasTree = isPlainRecord(node.saas)
      ? node.saas
      : isPlainRecord(node['zilliz.saas'])
        ? node['zilliz.saas']
        : isPlainRecord(node.guides)
          ? node.guides
          : null
    const paasTree = isPlainRecord(node.paas)
      ? node.paas
      : isPlainRecord(node['zilliz.paas'])
        ? node['zilliz.paas']
        : isPlainRecord(node['guides-byoc'])
          ? node['guides-byoc']
          : isPlainRecord(node.byoc)
            ? node.byoc
            : null

    if (saasTree && paasTree) {
      const saasScalars = collectLeafScalars(saasTree)
      const paasScalars = collectLeafScalars(paasTree)
      for (const [subKey, saasVal] of saasScalars) {
        const paasVal = paasScalars.get(subKey)
        if (paasVal !== undefined) {
          pushPair([...path, subKey].join('.'), saasVal, paasVal)
        }
      }
    }

    for (const [k, v] of Object.entries(node)) {
      if (['saas', 'paas', 'zilliz.saas', 'zilliz.paas', 'guides', 'guides-byoc', 'byoc'].includes(k)) {
        continue
      }
      if (isPlainRecord(v)) {
        visit(v, [...path, k])
      }
    }
  }

  if (isPlainRecord(variables)) {
    visit(variables, [])
  }

  return pairs.sort(
    (a, b) =>
      Math.max(b.saasValue.length, b.paasValue.length) -
        Math.max(a.saasValue.length, a.paasValue.length) || a.key.localeCompare(b.key),
  )
}

function mergeSpanIntervals(intervals: readonly [number, number][]): [number, number][] {
  if (intervals.length === 0) return []
  const sorted = [...intervals].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const merged: [number, number][] = []
  for (const [start, end] of sorted) {
    if (end <= start) continue
    const prev = merged.at(-1)
    if (prev && start <= prev[1]) {
      prev[1] = Math.max(prev[1], end)
    } else {
      merged.push([start, end])
    }
  }
  return merged
}

/**
 * Compute spans that must NEVER be altered by reverse variable normalization:
 * fenced code blocks, inline code spans, link/image URLs, `<UI>...</UI>` tags,
 * and JSX/HTML tags/attributes.
 */
function computeUnsafeNormalizationRanges(text: string): [number, number][] {
  const ranges: [number, number][] = []

  // 1. Fenced code blocks
  const lines = text.split('\n')
  let offset = 0
  let fenceChar: string | null = null
  let fenceLen = 0
  let fenceStart = 0
  for (const line of lines) {
    const lineEnd = offset + line.length
    const m = /^\s*(`{3,}|~{3,})/.exec(line)
    if (!fenceChar && m) {
      fenceChar = m[1][0]
      fenceLen = m[1].length
      fenceStart = offset
    } else if (
      fenceChar &&
      m &&
      m[1][0] === fenceChar &&
      m[1].length >= fenceLen &&
      /^\s*(`{3,}|~{3,})\s*$/.test(line)
    ) {
      ranges.push([fenceStart, lineEnd])
      fenceChar = null
      fenceLen = 0
    }
    offset = lineEnd + 1
  }
  if (fenceChar) {
    ranges.push([fenceStart, text.length])
  }

  const fenceRanges = [...ranges]
  const findFenceContaining = (offset: number): [number, number] | undefined =>
    fenceRanges.find(([start, end]) => offset >= start && offset < end)

  // 2. Inline code spans (never scan inside or pair across fenced code blocks)
  for (let i = 0; i < text.length; i += 1) {
    const insideFence = findFenceContaining(i)
    if (insideFence) {
      i = insideFence[1] - 1
      continue
    }
    if (text[i] !== '`') continue
    let runLen = 1
    while (text[i + runLen] === '`') runLen += 1
    let close = -1
    for (let j = i + runLen; j < text.length; j += 1) {
      if (findFenceContaining(j)) {
        break
      }
      if (text[j] !== '`') continue
      let closeLen = 1
      while (text[j + closeLen] === '`') closeLen += 1
      if (closeLen === runLen) {
        close = j + closeLen
        break
      }
      j += closeLen - 1
    }
    if (close >= 0) {
      ranges.push([i, close])
      i = close - 1
    }
  }

  // 3. Link & image destination URLs
  const refs = collectReferences(text)
  for (const link of refs.links) {
    ranges.push([link.start, link.end])
  }
  for (const img of refs.images) {
    ranges.push([img.start, img.end])
  }

  // 4. <UI>...</UI> tags and their inner text
  for (const uiMatch of text.matchAll(/<UI\b[^>]*>[\s\S]*?<\/UI>|<UI\b[^>]*\/>/giu)) {
    const start = uiMatch.index ?? 0
    ranges.push([start, start + uiMatch[0].length])
  }

  // 5. Bare URLs and JSX/HTML tags (tag names & attributes)
  for (const urlMatch of text.matchAll(/https?:\/\/[^\s)>\]"']+/giu)) {
    const start = urlMatch.index ?? 0
    ranges.push([start, start + urlMatch[0].length])
  }
  for (const tagMatch of text.matchAll(/<\/?[A-Za-z][A-Za-z0-9.-]*(?:\s+[^<>]*)?\/?>/g)) {
    const start = tagMatch.index ?? 0
    ranges.push([start, start + tagMatch[0].length])
  }

  return mergeSpanIntervals(ranges)
}

function isWordBoundaryOk(text: string, start: number, end: number, value: string): boolean {
  if (/^[A-Za-z0-9_]/.test(value) && start > 0 && /[A-Za-z0-9_]/.test(text[start - 1])) {
    return false
  }
  if (/[A-Za-z0-9_]$/.test(value) && end < text.length && /[A-Za-z0-9_]/.test(text[end])) {
    return false
  }
  return true
}

function findSafeOccurrences(
  text: string,
  value: string,
  unsafeRanges: readonly [number, number][],
): [number, number][] {
  if (!value) return []
  const matches: [number, number][] = []
  let searchFrom = 0
  while (searchFrom <= text.length - value.length) {
    const idx = text.indexOf(value, searchFrom)
    if (idx < 0) break
    const end = idx + value.length
    const overlapsUnsafe = unsafeRanges.some(([uStart, uEnd]) => idx < uEnd && end > uStart)
    if (!overlapsUnsafe && isWordBoundaryOk(text, idx, end, value)) {
      matches.push([idx, end])
      searchFrom = end
    } else {
      searchFrom = idx + 1
    }
  }
  return matches
}

function replaceSafeOccurrences(
  text: string,
  spans: readonly [number, number][],
  replacement: string,
): string {
  if (spans.length === 0) return text
  let out = ''
  let cursor = 0
  for (const [start, end] of spans) {
    out += text.slice(cursor, start) + replacement
    cursor = end
  }
  out += text.slice(cursor)
  return out
}

export function tryNormalizeVariableSegment(
  saasSegment: string,
  byocSegment: string,
  pairs: readonly SaasByocVariablePair[],
): { matched: true; normalized: string; appliedVariables: string[] } | { matched: false } {
  if (saasSegment === byocSegment) {
    return { matched: true, normalized: saasSegment, appliedVariables: [] }
  }
  if (pairs.length === 0) {
    return { matched: false }
  }

  let curSaas = saasSegment
  let curByoc = byocSegment
  const applied: string[] = []

  for (const pair of pairs) {
    if (curSaas === curByoc) break
    const saasUnsafe = computeUnsafeNormalizationRanges(curSaas)
    const byocUnsafe = computeUnsafeNormalizationRanges(curByoc)
    const saasHits = findSafeOccurrences(curSaas, pair.saasValue, saasUnsafe)
    const byocHits = findSafeOccurrences(curByoc, pair.paasValue, byocUnsafe)

    // Only normalize when both sides carry matching opposing occurrences
    if (saasHits.length > 0 && saasHits.length === byocHits.length) {
      const marker = `{{var.${pair.key}}}`
      curSaas = replaceSafeOccurrences(curSaas, saasHits, marker)
      curByoc = replaceSafeOccurrences(curByoc, byocHits, marker)
      applied.push(pair.key)
    }
  }

  if (curSaas === curByoc && applied.length > 0) {
    return {
      matched: true,
      normalized: curSaas,
      appliedVariables: applied,
    }
  }
  return { matched: false }
}

const CONTAINER_TAG_NAMES = new Set(['NextChannel', 'Tabs', 'Admonition', 'Procedures', 'Grid', 'details', 'table'])

export function segmentMarkdownBlocks(markdown: string): MarkdownBlock[] {
  const normalized = markdown.replace(/\r\n|\r/g, '\n')
  const lines = normalized.split('\n')
  const blocks: MarkdownBlock[] = []

  let i = 0
  while (i < lines.length) {
    if (!lines[i].trim()) {
      i += 1
      continue
    }

    const startLine = i + 1
    const first = lines[i]

    // 1. Fenced code block
    const fenceMatch = /^\s*(`{3,}|~{3,})/.exec(first)
    if (fenceMatch) {
      const markerChar = fenceMatch[1][0]
      const markerLen = fenceMatch[1].length
      let endIdx = i + 1
      while (endIdx < lines.length) {
        const closeMatch = /^\s*(`{3,}|~{3,})\s*$/.exec(lines[endIdx])
        if (closeMatch && closeMatch[1][0] === markerChar && closeMatch[1].length >= markerLen) {
          endIdx += 1
          break
        }
        endIdx += 1
      }
      blocks.push({
        text: lines.slice(i, endIdx).join('\n'),
        startLine,
        endLine: endIdx,
      })
      i = endIdx
      continue
    }

    // 2. JSX / HTML container block (<NextChannel>, <Tabs>, <Admonition>, <details>, <table>)
    const openContainer = /^<([A-Za-z][A-Za-z0-9]*)\b[^>]*>$/.exec(first.trim())
    if (openContainer && CONTAINER_TAG_NAMES.has(openContainer[1]) && !first.trim().endsWith('/>')) {
      const tagName = openContainer[1]
      const openRe = new RegExp(`^<${tagName}\\b[^>]*>$`)
      const closeRe = new RegExp(`^</${tagName}>$`)
      let depth = 1
      let endIdx = i + 1
      let inFence = false
      while (endIdx < lines.length && depth > 0) {
        const cur = lines[endIdx].trim()
        if (/^(?:`{3,}|~{3,})/.test(cur)) {
          inFence = !inFence
        } else if (!inFence) {
          if (openRe.test(cur) && !cur.endsWith('/>')) depth += 1
          else if (closeRe.test(cur)) depth -= 1
        }
        endIdx += 1
      }
      blocks.push({
        text: lines.slice(i, endIdx).join('\n'),
        startLine,
        endLine: endIdx,
      })
      i = endIdx
      continue
    }

    // 3. ATX Heading
    if (/^ {0,3}#{1,6}(?:\s|$)/.test(first)) {
      blocks.push({
        text: first,
        startLine,
        endLine: startLine,
      })
      i += 1
      continue
    }

    // 4. Markdown pipe table
    if (/^\s*\|/.test(first) && i + 1 < lines.length && /^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1])) {
      let endIdx = i + 2
      while (endIdx < lines.length && /^\s*\|/.test(lines[endIdx])) {
        endIdx += 1
      }
      blocks.push({
        text: lines.slice(i, endIdx).join('\n'),
        startLine,
        endLine: endIdx,
      })
      i = endIdx
      continue
    }

    // 5. Ordinary paragraph / list / blockquote separated by blank lines, headings, fences, or container opens
    let endIdx = i + 1
    while (endIdx < lines.length) {
      const cur = lines[endIdx]
      if (!cur.trim()) break
      if (/^\s*(?:`{3,}|~{3,})/.test(cur)) break
      if (/^ {0,3}#{1,6}(?:\s|$)/.test(cur)) break
      const maybeContainer = /^<([A-Za-z][A-Za-z0-9]*)\b[^>]*>$/.exec(cur.trim())
      if (maybeContainer && CONTAINER_TAG_NAMES.has(maybeContainer[1]) && !cur.trim().endsWith('/>')) break
      if (/^\s*\|/.test(cur) && endIdx + 1 < lines.length && /^\s*\|[\s:|-]+\|\s*$/.test(lines[endIdx + 1])) break
      endIdx += 1
    }
    blocks.push({
      text: lines.slice(i, endIdx).join('\n'),
      startLine,
      endLine: endIdx,
    })
    i = endIdx
  }

  return blocks
}

type BlockAlignment =
  | { kind: 'common'; saasIndex: number; byocIndex: number }
  | { kind: 'change'; saasIndices: number[]; byocIndices: number[] }

function alignMarkdownBlocks(
  saasBlocks: readonly MarkdownBlock[],
  byocBlocks: readonly MarkdownBlock[],
): BlockAlignment[] {
  const n = saasBlocks.length
  const m = byocBlocks.length
  const dp: Uint32Array[] = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1))

  for (let i = n - 1; i >= 0; i -= 1) {
    for (let j = m - 1; j >= 0; j -= 1) {
      dp[i][j] =
        saasBlocks[i].text === byocBlocks[j].text
          ? dp[i + 1][j + 1] + 1
          : Math.max(dp[i + 1][j], dp[i][j + 1])
    }
  }

  const out: BlockAlignment[] = []
  let pendingSaas: number[] = []
  let pendingByoc: number[] = []
  const flush = () => {
    if (pendingSaas.length > 0 || pendingByoc.length > 0) {
      out.push({ kind: 'change', saasIndices: pendingSaas, byocIndices: pendingByoc })
      pendingSaas = []
      pendingByoc = []
    }
  }

  let i = 0
  let j = 0
  while (i < n || j < m) {
    if (i < n && j < m && saasBlocks[i].text === byocBlocks[j].text) {
      flush()
      out.push({ kind: 'common', saasIndex: i, byocIndex: j })
      i += 1
      j += 1
    } else if (i < n && (j === m || dp[i + 1][j] >= dp[i][j + 1])) {
      pendingSaas.push(i)
      i += 1
    } else {
      pendingByoc.push(j)
      j += 1
    }
  }
  flush()
  return out
}

function lineSpan(blocks: readonly MarkdownBlock[]): [number, number] | undefined {
  if (blocks.length === 0) return undefined
  return [blocks[0].startLine, blocks.at(-1)!.endLine]
}

function previewText(text: string): string {
  const singleLine = text.replace(/\s+/g, ' ').trim()
  return singleLine.length > 100 ? `${singleLine.slice(0, 97)}...` : singleLine
}

export function diffSaasAndByocBodies(input: {
  saasBody: string
  byocBody: string
  variables?: Variables
  variablePairs?: readonly SaasByocVariablePair[]
}): SaasByocDiffResult {
  const pairs = extractSaasByocVariablePairs(input.variables ?? {}, input.variablePairs)
  const saasBlocks = segmentMarkdownBlocks(input.saasBody)
  const byocBlocks = segmentMarkdownBlocks(input.byocBody)
  const alignment = alignMarkdownBlocks(saasBlocks, byocBlocks)

  const outputParts: string[] = []
  const findings: SaasByocDiffFinding[] = []
  let normalizedVariableCount = 0
  let substantiveDiffCount = 0

  for (const item of alignment) {
    if (item.kind === 'common') {
      outputParts.push(saasBlocks[item.saasIndex].text)
      continue
    }

    const sBlocks = item.saasIndices.map(idx => saasBlocks[idx])
    const bBlocks = item.byocIndices.map(idx => byocBlocks[idx])

    // Try 1:1 safe variable normalization across paired blocks
    if (sBlocks.length > 0 && sBlocks.length === bBlocks.length) {
      const normalizedBlocks: string[] = []
      const appliedVars: string[] = []
      let allMatched = true

      for (let k = 0; k < sBlocks.length; k += 1) {
        const res = tryNormalizeVariableSegment(sBlocks[k].text, bBlocks[k].text, pairs)
        if (!res.matched) {
          allMatched = false
          break
        }
        normalizedBlocks.push(res.normalized)
        for (const v of res.appliedVariables) {
          if (!appliedVars.includes(v)) appliedVars.push(v)
        }
      }

      if (allMatched) {
        outputParts.push(...normalizedBlocks)
        normalizedVariableCount += 1
        findings.push({
          kind: 'variable-normalized',
          saasLines: lineSpan(sBlocks),
          byocLines: lineSpan(bBlocks),
          appliedVariables: appliedVars,
          summary: `Normalized SaaS/BYOC difference with variable(s): ${appliedVars.join(', ')}`,
        })
        continue
      }
    }

    // Substantive difference: NEVER overwrite BYOC with SaaS — emit <include target="saas|paas">
    substantiveDiffCount += 1
    if (sBlocks.length > 0) {
      outputParts.push(`<include target="saas">\n\n${sBlocks.map(b => b.text).join('\n\n')}\n\n</include>`)
    }
    if (bBlocks.length > 0) {
      outputParts.push(`<include target="paas">\n\n${bBlocks.map(b => b.text).join('\n\n')}\n\n</include>`)
    }

    const kind: SaasByocDiffFinding['kind'] =
      sBlocks.length > 0 && bBlocks.length > 0
        ? 'substantive-diff'
        : sBlocks.length > 0
          ? 'saas-only'
          : 'byoc-only'

    findings.push({
      kind,
      ...(sBlocks.length > 0 ? { saasLines: lineSpan(sBlocks) } : {}),
      ...(bBlocks.length > 0 ? { byocLines: lineSpan(bBlocks) } : {}),
      summary:
        kind === 'substantive-diff'
          ? `Substantive SaaS/BYOC difference (SaaS: "${previewText(sBlocks[0].text)}" vs BYOC: "${previewText(bBlocks[0].text)}")`
          : kind === 'saas-only'
            ? `SaaS-only block: "${previewText(sBlocks[0].text)}"`
            : `BYOC-only block: "${previewText(bBlocks[0].text)}"`,
    })
  }

  const mergedBody = outputParts.length > 0 ? `${outputParts.join('\n\n')}\n` : ''
  return {
    mergedBody,
    needsManualReview: substantiveDiffCount > 0,
    findings,
    normalizedVariableCount,
    substantiveDiffCount,
  }
}
