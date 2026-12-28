import { segment } from './assignment.ts'
import type { RestRiskItem } from './rest-risk.ts'
import type { RestGate, RestUse } from './rest-types.ts'

const sourceId = (gate: Pick<RestGate, 'file' | 'pointer'>) => 'rest/' + gate.file + '#' + gate.pointer

// Keep the real JSON pointer in the report and in inventory links. Only the
// cross-revision comparison replaces inline array indexes with parameter names.
function comparisonId(gate: RestGate) {
  const use = gate.uses[0]
  if (!use?.parameter || !/^\/paths\/[^/]+\/[^/]+\/parameters\/\d+(?:\/|$)/.test(gate.pointer)) return sourceId(gate)
  return JSON.stringify([gate.file, use.method, use.path, segment(use)])
}

const coordinate = (use: RestUse, language: string, part: string) =>
  JSON.stringify([use.method, use.path, language, part])

export function restSwitches(gates: RestGate[], risks: RestRiskItem[], issues: string[]) {
  const identities = new Map<string, string>()
  const parents = new Map<string, Set<string>>()
  const changed = new Set<string>()
  const refs = gates.map(rest => {
    const id = sourceId(rest)
    identities.set(id, comparisonId(rest))
    if (rest.channel === 'include') {
      for (const use of rest.uses) {
        for (const language of use.languages) {
          const key = coordinate(use, language, segment(use))
          if (!parents.has(key)) parents.set(key, new Set())
          parents.get(key)!.add(id)
        }
      }
    }
    return { id, rest }
  })
  if (new Set(identities.values()).size !== gates.length) throw new Error('Ambiguous REST switch')

  // A shared component's source pointer need not be under the operation.
  // Walk each changed consumer, stopping at its nearest real include gate.
  let uncertain = false
  for (const risk of risks) {
    const direct = sourceId(risk)
    if (identities.has(direct)) {
      changed.add(direct)
      continue
    }
    for (const use of risk.uses) {
      if (!use.inherited || use.change === 'unchanged') continue
      const parts = segment(use).split('/')
      for (const language of use.languages) {
        let match: Set<string> | undefined
        for (let i = parts.length - 1; i >= 0 && !match; i--) {
          match = parents.get(coordinate(use, language, i ? parts.slice(0, i).join('/') : '$operation'))
        }
        if (match?.size === 1) changed.add([...match][0])
        else uncertain = true
      }
      if (!use.languages.length) uncertain = true
    }
  }
  if (uncertain) issues.push('部分接口变更无法定位唯一的上层预览开关，请核对引用位置和适用语言。')
  return { refs, identities, changed }
}
