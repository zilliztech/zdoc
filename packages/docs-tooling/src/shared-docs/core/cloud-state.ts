import { ConfigValidation, diagnostic, parseYaml } from './yaml'
import type { DiagnosticContext, SharedDocsError } from './types'

export const CLOUD_STATE_SCHEMA_VERSION = 1
export const CLOUD_STATE_FILE = 'cloud-state.yaml'

/**
 * The delivery states a manual group holds in the layer-0/layer-2 cloud-content pipeline.
 * Only `exited` changes behavior: discovery keeps scanning an exited group but delivers no
 * config proposal, so an opted-out group is never re-proposed on a schedule (the rust
 * precedent, #1945). Re-entry is a human edit of the state file.
 */
export type CloudGroupStateStatus = 'proposed' | 'adopted' | 'exited'

export interface CloudGroupState {
  status: CloudGroupStateStatus
  /** Why the group holds this state; surfaced in the discovery report and required for `exited`. */
  reason: string
  decided_at?: string
}

const STATUSES: readonly CloudGroupStateStatus[] = ['proposed', 'adopted', 'exited']

const fail = (code: string, message: string, context: DiagnosticContext, line = 1): SharedDocsError =>
  diagnostic(code, message, context, line)

/** Fail-closed parser for a group's `cloud-state.yaml`. A missing file yields `state: null`
 * (the default is "not exited"); a malformed one yields errors so a typo can never silently
 * flip delivery back on. */
export function parseCloudStateConfig(text: string | undefined, context: DiagnosticContext = {}): { state: CloudGroupState | null } | { errors: SharedDocsError[] } {
  const location = { file: CLOUD_STATE_FILE, channel: 'both' as const, ...context }
  if (text === undefined || text.trim() === '') return { state: null }
  const parsed = parseYaml(text, 'CLOUD_STATE_SYNTAX', location)
  if ('errors' in parsed) return parsed
  const check = new ConfigValidation(parsed.document, location, 'CLOUD_STATE_FIELD_UNKNOWN', 'CLOUD_STATE_FIELD_MISSING')
  const value = parsed.document.value
  if (!check.object(value, [], ['schema_version', 'status', 'reason', 'decided_at'], ['schema_version', 'status'])) {
    return { errors: check.errors }
  }
  if (value.schema_version !== CLOUD_STATE_SCHEMA_VERSION) {
    check.error(['schema_version'], `Unsupported schema_version; expected ${CLOUD_STATE_SCHEMA_VERSION}`, 'CLOUD_STATE_SCHEMA_VERSION')
  }
  const status = value.status
  if (typeof status !== 'string' || !STATUSES.includes(status as CloudGroupStateStatus)) {
    check.error(['status'], `status must be one of ${STATUSES.join(', ')}`, 'CLOUD_STATE_STATUS_INVALID')
  }
  let reason = ''
  if ('reason' in value) {
    if (!check.string(value.reason, ['reason'])) return { errors: check.errors }
    reason = value.reason.trim()
  }
  if (status === 'exited' && reason === '') {
    check.error(['reason'], 'an exited state must carry a reason naming the decision', 'CLOUD_STATE_REASON_MISSING')
  }
  if ('decided_at' in value && !check.string(value.decided_at, ['decided_at'])) return { errors: check.errors }
  if (check.errors.length > 0) return { errors: check.errors }
  return {
    state: {
      status: status as CloudGroupStateStatus,
      reason,
      ...('decided_at' in value ? { decided_at: (value.decided_at as string).trim() } : {}),
    },
  }
}

/** Suppression note for the discovery report: when the group is exited, a planned config
 * proposal is dropped (the scan and the report stay) and the reason names the state file. */
export function exitedDeliveryNote(state: CloudGroupState | null | undefined): string | null {
  if (state?.status !== 'exited') return null
  const reason = state.reason === '' ? 'no reason recorded' : state.reason
  return `the group is exited in ${CLOUD_STATE_FILE}: ${reason}`
}
