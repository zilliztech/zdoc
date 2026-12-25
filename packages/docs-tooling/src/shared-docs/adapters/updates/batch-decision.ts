// A lossy operator view. None of these fields belong to a closure, receipt or handoff.
import type {BatchClosureAnalysis, BatchCompactPage} from './batch-collection'
import type {BatchBase, BatchBlobRef} from './batch-collection-contract'
import type {BatchDependencyClue} from '../../core/updates/batch-discovery'
import type {EvidenceStore} from './evidence'

interface Problem {
  code: string
  channel?: 'current' | 'next' | 'both'
  file?: string
  line?: number
  detail?: string
}

export interface ProblemLocation {
  code: string
  version: 'current' | 'target' | 'both' | 'endpoint' | 'history'
  commit?: string
  manual?: string
  file?: string
  line?: number
  evidence: string
}

// Keep a representative location per issue, version and manual. A long history
// can contain hundreds of identical failures. Never copy messages or raw detail.
export function sampleProblems(samples: Map<string, ProblemLocation>, errors: readonly Problem[],
  ref: BatchBlobRef, current: string, target: string, historicalCommit?: string) {
  for (const error of errors) {
    if (samples.size >= 64) return
    const version = historicalCommit ? 'history' : error.channel === 'next' ? 'target' : error.channel ?? 'endpoint'
    const commit = historicalCommit ?? (version === 'target' ? target : version === 'current' ? current : undefined)
    let manual
    if (error.detail && error.detail.length < 4096) {
      try { manual = JSON.parse(error.detail)?.manual } catch { /* free text */ }
    }
    const key = [error.code, version, manual === 'guides' || manual === 'guides-byoc' ? manual : ''].join('/')
    if (samples.has(key)) continue
    samples.set(key, {code: error.code, version, commit, evidence: ref.sha256,
      manual: manual === 'guides' || manual === 'guides-byoc' ? manual : undefined,
      file: error.file, line: error.line})
  }
}

export async function recordBatchDecision(store: Pick<EvidenceStore, 'writeJournal'>, base: BatchBase,
  analysis: BatchClosureAnalysis, pages: BatchCompactPage[]) {
  try {
    const groups = analysis.groups.map(group => ({
      selected: group === analysis.selected, seeds: group.seedKeys,
      pages: group.dispositions.map(({pageId, disposition, reasons}) => ({pageId, disposition, reasons})),
      dependencies: group.adoption.map(({from, to}) => ({from: from.pageId, to: to.pageId, manual: from.manual})),
    }))
    const locations = pages.flatMap(page => (page.problemLocations ?? []).map(location => ({
      ...location, pageId: page.header.pageId, scope: page.reasons.includes(location.code) ? 'batch' : 'page',
    })))
    const paths = analysis.unresolvedPaths.map(({pageIds, seedKeys, paths, evidence, reasons}: BatchDependencyClue) =>
      ({pageIds, seeds: seedKeys, paths, commits: evidence.filter(e => e.startsWith('git:')).map(e => e.slice(4)), reasons}))
    const bytes = Buffer.from(JSON.stringify({kind: 'guides-batch-decision-v1', base, checkedPages: pages.length,
      globalReasons: analysis.globalReasons, groups, locations, paths}))
    if (bytes.length <= 1024 * 1024) await store.writeJournal('decision.json', bytes)
  } catch {
    // Reporting is optional. The owner still verifies the store and enforces
    // deadlines independently. A missing journal is visible to the operator.
  }
}
