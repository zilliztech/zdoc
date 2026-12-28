import type { RestGate } from './rest-types.ts'
import type { ScanIssue } from './types.ts'

/** Evidence for one projection of a target. The caller renders text as inert local diffs. */
export type Evidence = { product: string; language: string; path?: string; operation?: string } & (
  | { status: 'verified'; current: string; next: string }
  | { status: 'unverified' | 'waiting-sync'; reason: string }
)

export interface DownloadCheck {
  operation: string
  language: string
  asset: string
  status: 'absent' | 'present' | 'waiting-sync' | 'unverified'
}

export interface Candidate {
  id: string
  label: string
  file: string
  revision?: string
  /** Explicit source bindings, lock details or coordinates within a definition. */
  evidence: string[]
  views: Evidence[]
  rest?: RestGate
  downloads?: DownloadCheck[]
}

export interface SourceResult {
  source: string
  scanned: number
  candidates: Candidate[]
  issues: ScanIssue[]
}

/** Keep independent inventories available even if a source is unavailable. */
export function collect(source: string, scan: () => SourceResult): SourceResult {
  try {
    return scan()
  } catch {
    return { source, scanned: 0, candidates: [], issues: [{ file: source, reason: '扫描未完成，请核对本地提交及所需文件' }] }
  }
}
