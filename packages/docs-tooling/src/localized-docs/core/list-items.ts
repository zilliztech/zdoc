import type { BlockUnit } from './sections.ts'
import { sha256Hex } from './types.ts'

interface Item {
  block: BlockUnit
  marker: string
  text: string
  leading: string
  parent: number
  targets: string[]
}

// Keep source offsets for the locked-span gate. Require a matching marker
// (including indentation) at each depth, even in a loose numbered list.
function items(list: BlockUnit): Item[] {
  const lines = list.raw.split('\n')
  const result: Item[] = []
  const ancestors: number[] = []
  let offset = 0
  let leading = ''
  for (const [i, raw] of lines.entries()) {
    if (!raw.trim()) {
      leading += raw + '\n'
    } else {
      const marker = /^[ \t]*(?:[-*+]|\d+[.)])[ \t]+/.exec(raw)?.[0]
      if (!marker) return [] // Continuations need a human to confirm the item boundary.
      // A child must reach its parent's content column, including the
      // full numeric marker. Avoid guessing at tab stops or code indentation.
      if (marker.includes('\t') || / {5,}$/.test(marker)) return []
      const indent = marker.search(/\S/)
      while (ancestors.length && result[ancestors.at(-1)!].marker.length > indent) ancestors.pop()
      const parent = ancestors.at(-1) ?? -1
      ancestors.push(result.length)
      const text = raw.slice(marker.length)
      const targets = links(text)
      if (!targets) return []
      const start = list.start + offset
      const line = list.startLine + i
      result.push({
        marker, leading, parent, text, targets,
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

// A reviewed list can have a different order in Chinese. With multiple
// links, require the old destinations to identify the same slots in both
// languages. A new destination may replace one shared URL, never move from
// another slot, even when the label changed at the same time.
function alignedLinks(old: Item[], next: Item[], zh: Item[]): boolean {
  const seen = new Set<string>()
  let count = 0
  let localized = false
  for (const [i, { targets }] of old.entries()) {
    const after = next[i].targets
    const local = zh[i].targets
    if (targets.length !== after.length || targets.length !== local.length) return false
    for (const [j, url] of targets.entries()) {
      if (seen.has(url) || seen.has(after[j])) return false
      seen.add(url)
      seen.add(after[j])
      if (url !== local[j]) localized = true
      count++
    }
  }
  return !localized || count === 1
}

// Only a single localized link can reach this point. It belongs to this
// item alone and must never override a real English destination change.
function draftText(before: Item, after: Item, local: Item): string | null {
  const url = before.targets[0]
  const target = local.targets[0]
  if (url === target) return after.text
  if (after.targets[0] !== url || !/^https?:\/\//.test(target) || !/^https?:\/\//.test(url)) return null
  return after.text.replace('](' + url + ')', () => '](' + target + ')')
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
  const retained = extra ? next.slice(0, prefix).concat(next.slice(prefix + extra)) : next
  if (!alignedLinks(old, retained, zh)) return null
  const originals = new Set(old.map(v => v.text))
  const result: ListChange[] = []
  for (const [i, item] of next.entries()) {
    const newEn = item.block
    if (i >= prefix && i < prefix + extra) {
      if (originals.has(item.text) || item.targets.length !== 0) return null
      result.push({ baseEn: null, newEn, curZh: null, leadingRaw: item.leading, status: 'added',
        listItem: { marker: item.marker, text: item.text } })
      continue
    }
    const j = i < prefix ? i : i - extra
    const baseEn = old[j].block
    const curZh = zh[j].block
    // Compare identities after shifting the original indices past the
    // insertion. Equal raw text alone cannot detect a new parent.
    const parent = old[j].parent
    const expectedParent = parent < prefix ? parent : parent + extra
    if (item.marker !== old[j].marker || item.parent !== expectedParent) return null
    const leadingRaw = zh[j].leading || item.leading
    if (newEn.raw === baseEn.raw) {
      result.push({ baseEn, newEn, curZh, leadingRaw, status: 'unchanged' })
      continue
    }
    if (extra || originals.has(item.text)) return null
    const text = draftText(old[j], item, zh[j])
    if (text === null) return null
    result.push({ baseEn, newEn, curZh, leadingRaw, status: 'modified', listItem: { marker: zh[j].marker, text } })
  }
  return result
}
