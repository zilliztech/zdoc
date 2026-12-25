import {compareUtf8} from '../../core/updates/canonical'
import type {BatchPullIdentity} from '../../core/updates/batch-discovery'
import type {BatchEdge, BatchRestoreProof, BatchLinearPath} from './batch-collection-contract'
import type {BatchGitStore, BatchHistory} from './batch-source'

export function stepMatches(proof: BatchLinearPath, edge: BatchEdge) {
  const step = proof.steps.find(s => s.commit === edge.commit)
  return !!step && edge.oldPath === proof.path && edge.newPath === proof.path && edge.oldMode === proof.mode && edge.newMode === proof.mode &&
    edge.seedKey === `pr:${proof.number}` && edge.introductionOid === proof.merge &&
    edge.parent === step.parent && edge.oldOid === step.before && edge.newOid === step.after &&
    edge.rangeIds.length === step.rangeIds.length && edge.rangeIds.every((id, n) => id === step.rangeIds[n])
}

export function restoreEdgeMatches(proof: BatchRestoreProof, edge: BatchEdge) {
  if (proof.kind === 'guides-merged-restore-v2') return stepMatches(proof, edge)
  if (edge.oldPath !== proof.path || edge.newPath !== proof.path || edge.oldMode !== proof.mode || edge.newMode !== proof.mode ||
      edge.seedKey !== `pr:${proof.number}` || edge.introductionOid !== proof.merge || edge.rangeIds.length !== proof.rangeIds.length ||
      edge.rangeIds.some((id, n) => id !== proof.rangeIds[n])) return false
  if (edge.commit === proof.first) return edge.parent === proof.prefix && edge.oldOid === proof.original && edge.newOid === proof.changed
  return edge.commit === proof.head && edge.parent === proof.first && edge.oldOid === proof.changed && edge.newOid === proof.original
}

interface RangeMembership {page: {pageId: string}; members: ReadonlySet<string>}

/** Walk back to actual base ancestry. Even a commit with no path delta must
 * preserve the path, mode and file type. The verifier repeats this walk. */
export async function linearPathFacts(store: Pick<BatchGitStore, 'regularIdentity'>,
  history: Pick<BatchHistory, 'parents' | 'range' | 'isAncestor'>, pull: BatchPullIdentity, path: string,
  ranges: readonly RangeMembership[], expected?: string) {
  const {head, mergeCommit: merge} = pull
  if (!merge || !pull.merged || pull.baseBranch !== 'v3.0.x' || !/^site\/en\/.+\.mdx?$/.test(path)) return null
  const parents = history.parents(merge), [base] = parents
  if (parents.length !== 2 || parents[1] !== head || !history.isAncestor(pull.base, base)) return null
  const branch = new Set(history.range(base, merge))
  if (!branch.has(head) || branch.size > 129) return null
  const chain: string[] = []
  let fork = head
  while (branch.has(fork)) {
    const ps = history.parents(fork)
    if (ps.length !== 1) return null
    chain.push(fork)
    fork = ps[0]
  }
  const start = await store.regularIdentity(fork, path)
  if (!start || start.mode !== '100644' && start.mode !== '100755') return null
  const {mode, oid: original} = start
  const steps = []
  let parent = fork, before = original
  for (const commit of chain.reverse()) {
    const value = await store.regularIdentity(commit, path)
    if (!value || value.mode !== mode) return null
    if (value.oid !== before) {
      const rangeIds = ranges.filter(r => r.members.has(commit)).map(r => r.page.pageId).sort(compareUtf8)
      steps.push({commit, parent, before, after: value.oid, rangeIds})
    }
    parent = commit
    before = value.oid
  }
  const main = await store.regularIdentity(base, path), merged = await store.regularIdentity(merge, path)
  if (!steps.length || main?.mode !== mode || main.oid !== original || merged?.mode !== mode || merged.oid !== before ||
      before !== (expected ?? original) || expected === original) return null
  return {path, mode, fork, base, head, merge, number: pull.number, steps} as const
}
