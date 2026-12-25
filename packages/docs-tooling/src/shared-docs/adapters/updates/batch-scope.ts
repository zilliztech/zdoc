import {compareUtf8} from '../../core/updates/canonical'
import type {BatchDependencyClue, BatchDiscoveryReport} from '../../core/updates/batch-discovery'
import type {BatchEdge} from './batch-collection-contract'
import type {BatchClosureAnalysis, BatchCompactPage} from './batch-collection'

type Group = BatchClosureAnalysis['groups'][number]

/** Only a known merge rewrite may be set aside. A missing split certificate
 * alone is never evidence of a rewrite. A verified sibling binds the file list
 * and the two merge parents. The independent verifier checks the raw trees. */
export function localMergeRewrite(clue: BatchDependencyClue, report: BatchDiscoveryReport,
  pages: ReadonlyMap<string, BatchCompactPage>, ledger: readonly BatchEdge[],
  verifiedSplits: ReadonlySet<string>, parents: ReadonlyMap<string, readonly string[]>) {
  if (clue.pageIds.length !== 1 || clue.seedKeys.length !== 1 || clue.paths.length !== 1 ||
      clue.evidence.length !== 1 || clue.reasons.length !== 1) return false
  const [id] = clue.pageIds, [key] = clue.seedKeys, [path] = clue.paths
  const page = pages.get(id), seed = report.seeds.find(s => s.key === key), pr = seed?.pr
  if (!seed || !page || page.sourceFile !== path || !verifiedSplits.has(key) || !pr?.merged || !pr.mergeCommit ||
      key !== 'pr:' + pr.number || seed.reasons.length || path.startsWith('site/en/fragments/')) return false
  const merge = pr.mergeCommit, ps = parents.get(merge)
  if (ps?.length !== 2 || ps[1] !== pr.head) return false
  const raw = (commit: string) => page.sourceSnapshots.find(s => s.commit === commit)?.consumed.find(e => e.path === path)?.oid
  const head = raw(pr.head), merged = raw(merge)
  if (!head || !merged || merged === head || clue.evidence[0] !== 'pr-file:' + pr.number + ':modified:' + head) return false
  const edges = ledger.filter(e => e.seedKey === key && (e.oldPath === path || e.newPath === path))
  return edges.some(e => e.commit === merge && e.parent === ps[0] && e.newOid === merged) &&
    edges.some(e => e.commit !== merge && e.newOid === head) &&
    edges.every(e => e.associationResult === 'complete' && !e.reasons.length && e.introductionOid === merge &&
      e.rangeIds.includes(id) && !!e.parent && e.oldPath === path && e.newPath === path &&
      e.oldMode === e.newMode && !!e.oldOid && raw(e.parent) === e.oldOid && raw(e.commit) === e.newOid &&
      e.evidenceRefs.length === 1 && e.evidence.length > 0)
}

/** Run after all local checks. A held component cannot influence the
 * introduction order of two eligible components. */
export function orderBatchGroups(groups: Group[], ledger: readonly BatchEdge[],
  history: ReadonlyMap<string, readonly string[]>, verified: (edge: BatchEdge) => boolean, add: (reason: string) => void) {
  const readyGroups = groups.filter(g => !g.dispositions.some(d => d.disposition === 'held'))
  const eligible = readyGroups.filter(g => g.dispositions.some(d => d.disposition === 'advance'))
  if (!eligible.length && readyGroups.length === groups.length) eligible.push(...readyGroups)
  const ancestors = (from: string, to: string) => {
    const todo = [to], seen = new Set<string>()
    while (todo.length) {
      const oid = todo.pop()!
      if (oid === from) return true
      if (seen.has(oid)) continue
      seen.add(oid)
      const parents = history.get(oid)
      if (!parents) {add('INTRODUCTION_ORDER_UNPROVEN'); return false}
      todo.push(...parents)
    }
    return false
  }
  const earliest = eligible.map(group => {
    const commits = new Set<string>()
    for (const key of group.seedKeys) {
      const rows = ledger.filter(e => e.seedKey === key)
      if (!rows.length) add('INTRODUCTION_ORDER_UNPROVEN')
      for (const row of rows) {
        if (!row.introductionOid || !history.has(row.introductionOid) || !verified(row)) add('INTRODUCTION_ORDER_UNPROVEN')
        else commits.add(row.introductionOid)
      }
    }
    return [...commits].sort(compareUtf8).filter(a => ![...commits].some(b => a !== b && ancestors(b, a)))
  })
  const remaining = new Set(eligible.keys()), ordered: Group[] = []
  while (remaining.size) {
    const ready = [...remaining].filter(i => ![...remaining].some(j => j !== i &&
      earliest[j].some(a => earliest[i].some(b => a !== b && ancestors(a, b)))))
    ready.sort((a,b) => compareUtf8(earliest[a][0] ?? '', earliest[b][0] ?? '') ||
      compareUtf8(eligible[a].memberIds[0], eligible[b].memberIds[0]))
    if (!ready.length) {add('COMPONENT_ORDER_UNPROVEN'); break}
    ordered.push(eligible[ready[0]])
    remaining.delete(ready[0])
  }
  return [...ordered, ...groups.filter(g => !ordered.includes(g))]
}
