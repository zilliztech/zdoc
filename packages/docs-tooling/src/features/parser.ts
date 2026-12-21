import { FEATURE_ID, requireFeature, type Feature, type FeatureCatalog, type FeatureSite } from './schema.ts'

interface Tag {
  name: string
  closing: boolean
  start: number
  end: number
  id?: string
  remove?: boolean
}

export interface FeatureBlock {
  start: number
  end: number
  feature: Feature
  before: string
  after: string
  successor?: { feature: Feature; text: string }
}

function invalid(source: string, offset: number, reason: string): never {
  const line = source.slice(0, offset).split('\n').length
  throw new Error(`FEATURE_TAG_INVALID: line ${line}: ${reason}`)
}

// The Markdown mask hides quoted attribute values. Use it only for locations,
// then validate the original text so hidden attributes cannot bypass the grammar.
function scan(source: string, masked: string): Tag[] {
  const tags: Tag[] = []
  const products: string[] = []
  let inside = false
  for (const match of masked.matchAll(/<(\/?)(Feature|Current|Next|include|exclude)(?![\w.:-])/g)) {
    const start = match.index
    const name = match[2]
    const closing = Boolean(match[1])
    const end = masked.indexOf('>', start) + 1
    if (!end || masked.slice(start + 1, end).includes('<')) invalid(source, start, `Unterminated ${name} tag`)
    const raw = source.slice(start, end)
    if (name === 'include' || name === 'exclude') {
      if (closing) {
        if (products.pop() !== name) throw new Error(`FEATURE_TAG_ORDER_INVALID: unexpected ${raw}`)
      } else if (!raw.endsWith('/>')) products.push(name)
      continue
    }
    if (name === 'Feature') {
      if (!closing && inside) throw new Error('FEATURE_NESTING_FORBIDDEN: nested Feature')
      inside = !closing
    }
    if (products.length) throw new Error(`FEATURE_TAG_ORDER_INVALID: ${raw} inside ${products.at(-1)}`)
    const tag: Tag = { name, closing, start, end }
    let attrs = raw.slice(match[0].length, -1)
    while (attrs.trim()) {
      const attr = /^\s+(id|action)\s*=\s*"([^"]*)"/.exec(attrs)
      if (!attr || closing) invalid(source, start, raw)
      if (attr[1] === 'id' && name !== 'Current' && tag.id === undefined && FEATURE_ID.test(attr[2])) {
        tag.id = attr[2]
      } else if (attr[1] === 'action' && name === 'Feature' && !tag.remove && attr[2] === 'remove') {
        tag.remove = true
      } else invalid(source, start, raw)
      attrs = attrs.slice(attr[0].length)
    }
    if (!closing && name === 'Feature' && !tag.id) invalid(source, start, 'Feature requires id')
    tags.push(tag)
  }
  if (products.length) throw new Error(`FEATURE_TAG_ORDER_INVALID: unclosed ${products.at(-1)}`)
  return tags
}

function body(source: string, open: Tag, close: Tag): string {
  // Strip wrapper line breaks. Inline bodies keep their surrounding spaces.
  const text = source.slice(open.end, close.start).replace(/^[ \t]*\n/, '').replace(/\n[ \t]*$/, '')
  if (!text.trim()) invalid(source, open.start, `Empty ${open.name}`)
  // Nested branch indentation must not turn rows and headings into code.
  const indent = source.slice(source.lastIndexOf('\n', open.start - 1) + 1, open.start)
  if (open.name !== 'Feature' && /^[ \t]+$/.test(indent) && /^[ \t]*\n/.test(source.slice(open.end, close.start))) {
    const lines = text.split('\n')
    if (lines.every(line => !line || line.startsWith(indent))) {
      return lines.map(line => line.slice(indent.length)).join('\n')
    }
  }
  return text
}

/** Parse the flat grammar Feature(body | Current Next [Next id]) in source order. */
export function parseFeatureBlocks(source: string, masked: string, catalog: FeatureCatalog, site: FeatureSite): FeatureBlock[] {
  const tags = scan(source, masked)
  const blocks: FeatureBlock[] = []
  let index = 0
  function take(name: string, closing = false): Tag {
    const tag = tags[index++]
    if (!tag || tag.name !== name || tag.closing !== closing) {
      invalid(source, tag?.start ?? source.length, `Expected <${closing ? '/' : ''}${name}>`)
    }
    return tag
  }

  while (index < tags.length) {
    const open = take('Feature')
    const feature = requireFeature(catalog, open.id!, site)
    let before = ''
    let after = ''
    let successor: FeatureBlock['successor']
    let close: Tag
    if (tags[index]?.name === 'Current' && !open.remove) {
      let cursor = open.end
      function branch(name: 'Current' | 'Next', named = false) {
        const start = take(name)
        if (source.slice(cursor, start.start).trim() || named !== Boolean(start.id)) {
          invalid(source, start.start, `Unexpected content or id before ${name} body`)
        }
        const end = take(name, true)
        cursor = end.end
        return body(source, start, end)
      }
      before = branch('Current')
      after = branch('Next')
      if (tags[index]?.name === 'Next') {
        const id = tags[index].id
        if (!id) throw new Error('FEATURE_CONFLICT_UNORDERED: duplicate Next')
        const next = requireFeature(catalog, id, site)
        if (!next.depends_on.includes(feature.id) || tags[index + 2]?.name === 'Next') {
          throw new Error(`FEATURE_CONFLICT_UNORDERED: expected one direct successor to ${feature.id}`)
        }
        successor = { feature: next, text: branch('Next', true) }
      }
      close = take('Feature', true)
      if (source.slice(cursor, close.start).trim()) invalid(source, cursor, 'Unexpected content after Next')
    } else {
      close = take('Feature', true)
      if (open.remove) before = body(source, open, close)
      else after = body(source, open, close)
    }

    // Own the complete wrapper line so removing a row never splits a GFM table.
    const lineStart = source.lastIndexOf('\n', open.start - 1) + 1
    const newline = source.indexOf('\n', close.end)
    const lineEnd = newline < 0 ? source.length : newline
    const standalone = !source.slice(lineStart, open.start).trim() && !source.slice(close.end, lineEnd).trim()
    const start = standalone ? lineStart : open.start
    const end = standalone ? (newline < 0 ? lineEnd : newline + 1) : close.end
    if (standalone) {
      const indent = source.slice(lineStart, open.start)
      const unwrap = (text: string) => {
        if (!text) return ''
        const lines = text.split('\n')
        // Retain the list item's position for inline bodies. Already indented
        // multiline bodies keep the whitespace they carried inside the tags.
        const nested = indent && lines.every(line => !line || line.startsWith(indent))
        return (nested ? text : lines.map(line => line && indent + line).join('\n')) + (newline < 0 ? '' : '\n')
      }
      before = unwrap(before)
      after = unwrap(after)
      if (successor) successor.text = unwrap(successor.text)
    }
    blocks.push({ start, end, feature, before, after, successor })
  }
  return blocks
}
