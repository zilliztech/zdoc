import type { ScanIssue } from './types.ts'

export interface RestUse {
  method: string // lower case
  path: string // endpoint
  /** Path within this operation after resolving references. Empty for the operation itself. */
  location: string[]
  parameter?: { name: string; in: string }
  languages: string[] // applicable page languages, en-US, zh-CN, ja-JP
}

export interface RestGate {
  file: string
  /** RFC 6901 pointer to the marked object in the original fragment. */
  pointer: string
  kind: 'operation' | 'parameter' | 'property'
  channel: 'include' | 'exclude'
  uses: RestUse[]
}

export interface RestScan {
  gates: RestGate[]
  issues: ScanIssue[]
}
