import type { ParsedDocStructure, SectionNode } from './sections.ts'
import { buttonMismatch, sourceConcern } from './semantic-review.ts'
import { maskCodeAndComments } from './ui-tags.ts'
import type { ReviewTodo } from './diff.ts'
import type { ContentCheck } from './review-policy.ts'
import { candidateIssues, compareCapacity, pythonIssues, sectionProse, type PythonSyntaxCheck } from './content-rules.ts'

interface ReviewInput {
  en: ParsedDocStructure
  baseEn: ParsedDocStructure | null
  zh: ParsedDocStructure
  beforeZh: ParsedDocStructure | null
  checkPythonSyntax?: PythonSyntaxCheck
}

const byAnchor = (doc: ParsedDocStructure | null) => new Map(doc?.sections.map(s => [s.anchor, s]))

// An EN change in a parent subsection affects its examples. A change in
// the page introduction alone does not put every other section in scope.
function affectedSections(en: ParsedDocStructure, base: ParsedDocStructure | null, zh: ParsedDocStructure) {
  const old = byAnchor(base)
  const affected = new Set<string>()
  let parent = 0
  for (const section of en.sections) {
    if (section.headingLevel <= parent) parent = 0
    if (old.get(section.anchor)?.sha256 !== section.sha256) {
      if (!parent && section.headingLevel > 1) parent = section.headingLevel
      affected.add(section.anchor)
    } else if (parent) affected.add(section.anchor)
  }
  // A localized hierarchy can nest a task deeper and retain an older
  // singular slug. Use that alias for proximity only, never to pair facts.
  parent = 0
  for (const section of zh.sections) {
    if (section.headingLevel <= parent) parent = 0
    if (affected.has(section.anchor) || (affected.has(section.anchor + 's') && !en.sections.some(s => s.anchor === section.anchor))) {
      if (!parent && section.headingLevel > 1) parent = section.headingLevel
      affected.add(section.anchor)
    } else if (parent) affected.add(section.anchor)
  }
  return affected
}

function channelAt(section: SectionNode, line: number) {
  return section.blocks.find(b => b.startLine <= line && line <= b.endLine)?.channel
}

// Cover first translations and automatically drafted prose, where there may
// be no protected-change todo. Pair only unambiguous, same-channel actions.
function reviewDraftedProse(
  en: ParsedDocStructure, zh: ParsedDocStructure, baseEn: ParsedDocStructure | null, beforeZh: ParsedDocStructure | null,
): ReviewTodo[] {
  const priorEn = byAnchor(baseEn)
  const priorZh = byAnchor(beforeZh)
  const english = byAnchor(en)
  const source = maskCodeAndComments(en.bodyText)
  const page = /decimal places/i.test(source) && !/<NextChannel\b/i.test(source) ? source : ''
  const lines = source.split('\n')
  const translated = maskCodeAndComments(zh.bodyText).split('\n')
  const frontLines = zh.frontMatterRaw.split('\n').length - 1
  const todos: ReviewTodo[] = []
  let precisionReported = false
  for (const section of zh.sections) {
    const anchor = section.anchor
    const counterpart = english.get(anchor)
    if (!counterpart) continue
    const updatedEn = priorEn.get(anchor)?.sha256 !== counterpart.sha256
    const updatedZh = priorZh.get(anchor)?.sha256 !== section.sha256
    if (!updatedZh && !updatedEn) continue
    const firstEn = counterpart.blocks[0].startLine
    const firstZh = section.blocks[0].startLine
    const enText = lines.slice(firstEn - 1, counterpart.blocks.at(-1)!.endLine).join('\n')
    if (updatedEn && counterpart.blocks.every(b => b.channel === 'shared')) {
      const concern = sourceConcern(enText, precisionReported ? '' : page)
      if (concern) {
        if (concern.check?.rule === 'precision') precisionReported = true
        todos.push({
          id: `content:${concern.check!.rule}:${anchor}`, kind: 'content-check', sectionAnchor: anchor,
          title: section.headingText, details: concern.reason, review: concern,
          zhLocation: { label: section.headingText, line: frontLines + firstZh },
        })
      }
    }
    if (!updatedZh || (enText.match(/\bclick\b/gi) ?? []).length !== 1) continue
    const zhText = translated.slice(firstZh - 1, section.blocks.at(-1)!.endLine)
    const buttons = zhText.filter(line => /(?:单击|点击)/.test(line))
    if (buttons.length !== 1) continue
    const actions = enText.split('\n')
    const index = actions.findIndex(line => /\bclick\b/i.test(line))
    const action = actions[index]
    const line = firstZh + zhText.indexOf(buttons[0])
    const channel = channelAt(counterpart, firstEn + index)
    if (channel !== 'shared' && channel !== channelAt(section, line)) continue
    const review = buttonMismatch(action, buttons[0], false)
    if (review?.check?.rule !== 'button-effect') continue
    review.check.scope = 'changed'
    todos.push({
      id: `content:button-effect:${anchor}`, kind: 'content-check', sectionAnchor: anchor,
      title: section.headingText, details: review.reason, review,
      zhLocation: { label: section.headingText, line: frontLines + line }, enAfter: action, zhCandidate: buttons[0],
    })
  }
  return todos
}

export function reviewContent({ en, baseEn, zh, beforeZh, checkPythonSyntax }: ReviewInput): ReviewTodo[] {
  const todos = reviewDraftedProse(en, zh, baseEn, beforeZh)
  const previous = byAnchor(beforeZh)
  const english = byAnchor(en)
  const changed = affectedSections(en, baseEn, zh)
  const python = pythonIssues(zh, checkPythonSyntax)
  const enLines = sectionProse(en)
  const zhLines = sectionProse(zh)
  const beforeLines = beforeZh && sectionProse(beforeZh)
  const frontLines = zh.frontMatterRaw.split('\n').length - 1
  for (const section of zh.sections) {
    const lines = zhLines(section)
    const issues = candidateIssues(section, lines)
    const syntax = python.get(section.anchor)
    if (syntax) issues.push(syntax)
    const source = english.get(section.anchor)
    const englishLines = source ? enLines(source) : []
    const capacity = source && compareCapacity(englishLines, lines)
    if (capacity) issues.push(capacity)
    if (!issues.length) continue
    const seen = new Set<string>()
    const earlier = previous.get(section.anchor)
    const old = earlier && beforeLines && earlier.sha256 !== section.sha256 ? candidateIssues(earlier, beforeLines(earlier)) : issues
    for (const issue of issues) {
      const { rule, text, reason, suggestion, requiresEn } = issue
      if (seen.has(rule)) continue
      const line = issue.line ?? (section.blocks[0].startLine + Math.max(0, lines.findIndex(l => l.includes(text))))
      const channel = channelAt(section, line)
      const comparable = source ? englishLines.filter((_, i) => {
        const enChannel = channelAt(source, source.blocks[0].startLine + i)
        return enChannel === 'shared' || enChannel && enChannel === channel
      }) : []
      const reference = issue.reference ?? (requiresEn && comparable.find(line => requiresEn.test(line)))
      if ((requiresEn || issue.reference) && (!reference || !comparable.some(line => line.includes(reference)))) continue
      if (rule === 'backup-scope' && comparable.some(line => /setting only applies to newly created clusters/i.test(line))) continue
      seen.add(rule)
      const introduced = !earlier || (issue === syntax || issue === capacity
        ? !earlier.raw.replace(/\*\*/g, '').includes(text)
        : !old.some(i => i.rule === rule && i.text === text))
      const scope: ContentCheck['scope'] = introduced ? 'changed' : changed.has(section.anchor) ? 'related' : 'historical'
      if (scope === 'historical' && rule === 'python-fragment') continue
      todos.push({
        id: `content:${rule}:${section.anchor}`, kind: 'content-check', sectionAnchor: section.anchor,
        title: section.headingText, details: reason, zhLocation: { label: section.headingText, line: frontLines + line },
        enAfter: reference, zhCandidate: text,
        review: { verdict: 'partial', origin: 'rule', check: { rule, scope }, reason, suggestion },
      })
    }
  }
  return todos
}
