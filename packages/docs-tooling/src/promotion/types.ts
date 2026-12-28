import type { CloudManual, CloudPublishTarget, CloudReleaseChannel } from '../cloud-docs/core/types.ts'

/** A single source can contribute to several feature groups and product views. */
export interface GuideSource {
  page: string
  file: string
  sourceSha256: string
  /** Historical source for a target no longer mounted on master. */
  revision?: string
  /** Mixed product routes may differ from the channel on the shared receipt. */
  publish: (CloudPublishTarget & { routeChannel?: CloudReleaseChannel })[]
  channel: CloudReleaseChannel
  /** Body declarations only, for comparison with the page receipt. */
  activeFeatures: { current: string[]; next: string[] }
  bindings: {
    kind: 'feature' | 'retired_by' | 'channel' | 'NextChannel' | 'code-directive'
    file: string
    feature?: string
    line?: number
    /** Structural path of the controlling YAML node within this revision. */
    tocNode?: string
    /** Authored channel, independent of the combined product receipt. */
    tocChannel?: 'next' | 'retire-in-next'
    /** Enclosing declarations exposed by removing this node's channel. */
    tocParents?: { tocNode: string; channel: 'next' | 'retire-in-next' }[]
    /** Scope of this exact switch, including mounts outside the Cloud scan. */
    tocManuals?: CloudManual[]
    tocExternalPages?: string[]
    /** Inherited links or paired placements not covered by a route gate. */
    tocNavigationPeers?: string[]
    /** Present only for a removed binding that still governs the published page. */
    revision?: string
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
