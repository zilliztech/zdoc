import type { CloudManual, CloudPublishTarget, CloudReleaseChannel } from '../cloud-docs/core/types.ts'

/** A single source can contribute to several feature groups and product views. */
export interface GuideSource {
  page: string
  file: string
  sourceSha256: string
  publish: CloudPublishTarget[]
  channel: CloudReleaseChannel
  /** Body declarations only, for comparison with the page receipt. */
  activeFeatures: { current: string[]; next: string[] }
  bindings: {
    kind: 'feature' | 'retired_by' | 'channel' | 'NextChannel' | 'code-directive'
    file: string
    feature?: string
    line?: number
  }[]
}

export interface ScanIssue {
  file: string
  reason: string
}

export interface GuideScan {
  pagesScanned: number
  sources: GuideSource[]
  issues: ScanIssue[]
}

/** Raw projections for local comparison only. Never dump a whole unchanged page. */
export type GuideOutput = { manual: CloudManual; path: string } & (
  | { status: 'verified'; current: string; next: string }
  | { status: 'waiting-sync' | 'unverified'; reason: string }
)
