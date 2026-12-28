import { segment } from './assignment.ts'
import type { RestRiskItem } from './rest-risk.ts'
import { locator, revision, type SourceUse } from './rest-risk-sources.ts'
import type { RestGate, RestUse } from './rest-types.ts'

const sourceId = (gate: Pick<RestGate, 'file' | 'pointer'>) => 'rest/' + gate.file + '#' + gate.pointer

// Array positions are safe within one revision. Join the inventory to the
// risk reader's resolved parameters, including scopes inherited through $ref.
const position = (use: RestUse) => JSON.stringify([use.method, use.path, use.location])

function parameterIndex(root: string, sha: string, gates: RestGate[]) {
  const index = new Map<string, SourceUse>()
  if (!gates.some(gate => gate.uses.some(use => use.parameter))) return index
  try {
    for (const { use } of revision(root, sha, 'head', [])?.positions.values() ?? []) {
      if (use.parameter && !use.pathLevel) index.set(position(use), use)
    }
  } catch {
    // Missing positions are flagged below. Never discard assignable sources
    // just because the more detailed risk reader rejected a parameter.
  }
  return index
}

const coordinate = (use: SourceUse, language: string, part: string) =>
  JSON.stringify([use.method, use.path, language, part, part === '$operation' ? undefined : use.baseUrls])

export function restSwitches(root: string, sha: string, gates: RestGate[], risks: RestRiskItem[], issues: string[]) {
  const index = parameterIndex(root, sha, gates)
  const identities = new Map<string, string>()
  const seen = new Set<string>()
  const ambiguous = new Set<string>()
  const parents = new Map<string, Set<string>>()
  const changed = new Set<string>()
  const refs = gates.map(gate => {
    const id = sourceId(gate)
    const uses = gate.uses.map((use): SourceUse => {
      if (!use.parameter) return use
      const resolved = index.get(position(use))
      if (!resolved) ambiguous.add(locator(use))
      return resolved ?? use
    })
    const rest = { ...gate, uses }
    const use = uses[0]
    const inline = use?.parameter && /^\/paths\/[^/]+\/[^/]+\/parameters\/\d+(?:\/|$)/.test(gate.pointer)
    const key = inline ? 'rest/' + JSON.stringify([gate.file, locator(use)]) : id
    if (seen.has(key)) ambiguous.add(locator(gate.uses[0]))
    seen.add(key)
    identities.set(id, key)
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
  // A duplicate or missing position invalidates just that comparison. Keep
  // the original pointers for assign(), including independent plan bindings.
  const unverified = new Set(gates.filter(gate => gate.uses.some(use => ambiguous.has(locator(use))))
    .map(gate => identities.get(sourceId(gate))!))
  if (unverified.size) issues.push('部分接口参数无法唯一定位，请核对参数名称和基础 URL 范围。')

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
  return { refs, identities, changed, unverified }
}
