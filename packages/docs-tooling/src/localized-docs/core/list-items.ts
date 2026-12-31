import type { BlockUnit } from './sections.ts'
import { sha256Hex } from './types.ts'

interface Item {
  block: BlockUnit
  marker: string
  text: string
  leading: string
}

// Keep source offsets for the locked-span gate. Require a matching marker
// (including indentation) at each depth, even in a loose numbered list.
function items(list: BlockUnit): Item[] {
  const lines = list.raw.split('\n')
  const result: Item[] = []
  let offset = 0
  let leading = ''
  for (const [i, raw] of lines.entries()) {
    if (!raw.trim()) {
      leading += raw + '\n'
    } else {
      const marker = /^[ \t]*(?:[-*+]|\d+[.)])[ \t]+/.exec(raw)?.[0]
      if (!marker) return [] // Continuations need a human to confirm the item boundary.
      const start = list.start + offset
      const line = list.startLine + i
      result.push({
        marker, leading, text: raw.slice(marker.length),
        block: { ...list, id: list.id + '.' + i, start, end: start + raw.length,
          startLine: line, endLine: line, raw, sha256: sha256Hex(raw) },
      })
      leading = '\n'
    }
    offset += raw.length + 1
  }
  return result
}

function links(s: string): string[] | null {
  const targets: string[] = []
  const rest = s.replace(/\[([^\[\]]+)\]\(([^()\s]+)\)/g, (_, label: string, url: string) => {
    targets.push(url)
    return label
  })
  if (/\]\[|\]\(|!\[|<a\s|https?:\/\//i.test(rest) || (targets.length && /!\[|`/.test(s))) return null
  return targets
}

export function validListItemDraft(input: string, output: string): boolean {
  if (/\n|^[ \t]*(?:[-*+]|\d+[.)])[ \t]+/.test(output)) return false
  const expected = links(input)
  const actual = links(output)
  return !!expected && !!actual && expected.length === actual.length && expected.every((url, i) => url === actual[i])
}

// A reviewed local URL belongs only to its original item. Never infer a
// site-wide mapping, guess between links, or override a changed EN target.
function draftText(before: string, after: string, local: string): string | null {
  const old = links(before)
  const next = links(after)
  const zh = links(local)
  if (!old || !next || !zh) return null
  if (old.length !== next.length || old.length !== zh.length) return null
  if (old.every((url, i) => url === zh[i])) return after
  if (old.length !== 1 || next[0] !== old[0] || !/^https?:\/\//.test(zh[0]) || !/^https?:\/\//.test(old[0])) return null
  return after.replace('](' + old[0] + ')', () => '](' + zh[0] + ')')
}

interface ListChange {
  baseEn: BlockUnit | null
  newEn: BlockUnit
  curZh: BlockUnit | null
  leadingRaw: string
  status: 'added' | 'modified' | 'unchanged'
  listItem?: { marker: string; text: string }
}

export function planListItems(base: BlockUnit, updated: BlockUnit, local: BlockUnit): ListChange[] | null {
  const old = items(base)
  const next = items(updated)
  const zh = items(local)
  if (!old.length || old.length !== zh.length || old.some((v, i) => v.marker !== zh[i].marker)) return null

  // Permit one pure insertion between stable neighbors. Deletion, moves
  // and mixed insertion/edit runs cannot establish what was omitted locally.
  const extra = next.length - old.length
  if (extra < 0) return null
  let prefix = 0
  while (prefix < old.length && next[prefix].block.raw === old[prefix].block.raw) prefix++
  const originals = new Set(old.map(v => v.text))
  const result: ListChange[] = []
  for (const [i, item] of next.entries()) {
    const newEn = item.block
    if (i >= prefix && i < prefix + extra) {
      if (originals.has(item.text) || links(item.text)?.length !== 0) return null
      result.push({ baseEn: null, newEn, curZh: null, leadingRaw: item.leading, status: 'added',
        listItem: { marker: item.marker, text: item.text } })
      continue
    }
    const j = i < prefix ? i : i - extra
    const baseEn = old[j].block
    const curZh = zh[j].block
    if (item.marker !== old[j].marker) return null
    const leadingRaw = zh[j].leading || item.leading
    if (newEn.raw === baseEn.raw) {
      result.push({ baseEn, newEn, curZh, leadingRaw, status: 'unchanged' })
      continue
    }
    if (extra || originals.has(item.text)) return null
    const text = draftText(old[j].text, item.text, zh[j].text)
    if (text === null) return null
    result.push({ baseEn, newEn, curZh, leadingRaw, status: 'modified', listItem: { marker: zh[j].marker, text } })
  }
  return result
}
