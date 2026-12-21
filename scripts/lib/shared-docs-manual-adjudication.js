'use strict'

// L1 pending-addition snapshot items and legacy ledger helpers for the shared-docs adjudication
// contract (schema v2). Everything here is host-derived and deterministic: the snapshot builder
// feeds ledger.json + the lane report into `manual_items`, and the executor updates the
// candidate ledger classification alongside the shared deterministic applier and canonical
// decisions.jsonl. No model call, network access or production write happens here.

const path = require('node:path')

const REPOSITORY_ROOT = path.resolve(__dirname, '..', '..')
const { loadTypeScript } = require(path.join(REPOSITORY_ROOT, 'scripts', 'lib', 'load-typescript'))
const adjudication = loadTypeScript(path.join(REPOSITORY_ROOT, 'packages', 'docs-tooling', 'src', 'shared-docs', 'core', 'cloud-adjudication.ts'))
const { parseManualLedger, serializeManualLedger } = loadTypeScript(path.join(REPOSITORY_ROOT, 'packages', 'docs-tooling', 'src', 'shared-docs', 'core', 'ledger.ts'))
const { DOC_HEADING_TAGS } = loadTypeScript(path.join(REPOSITORY_ROOT, 'packages', 'docs-ui', 'src', 'shared', 'utils', 'docHeadingTags.ts'))
const { parseGroupManual, validateMetadataDraft } = require(path.join(REPOSITORY_ROOT, 'scripts', 'docs-workflow', 'shared-docs-manual-decide'))

const COMMIT_HEX = /^[a-f0-9]{40}$/
const DATE = /^\d{4}-\d{2}-\d{2}$/
const ACTIONS = ['accept', 'reject', 'defer']

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function readLedger(ledgerText) {
    if (typeof ledgerText !== 'string' || ledgerText.trim() === '') return { schema_version: 1, entries: [] }
    const parsed = parseManualLedger(ledgerText)
    if ('errors' in parsed) {
        const error = new Error(`ledger.json is malformed: ${parsed.errors.map(entry => `${entry.code}: ${entry.message}`).join('; ')}`)
        error.code = 'MANUAL_LEDGER_INVALID'
        throw error
    }
    return parsed.ledger
}

function recommendedActionOf(proposal) {
    if (!isPlainObject(proposal)) return undefined
    if (proposal.action === 'adopt') return 'accept'
    if (proposal.action === 'exclude') return 'reject'
    if (proposal.action === 'defer') return 'defer'
    return undefined
}

function sourceRangeOf(laneReport, deferredByKey) {
    const pins = {}
    for (const key of ['base_pin', 'head_pin']) {
        const value = key === 'base_pin' ? laneReport?.from : laneReport?.to
        if (typeof value === 'string' && COMMIT_HEX.test(value)) pins[key] = value
    }
    if (deferredByKey !== undefined) {
        for (const key of ['base_pin', 'head_pin']) {
            if (typeof deferredByKey[key] === 'string' && COMMIT_HEX.test(deferredByKey[key])) pins[key] = deferredByKey[key]
        }
    }
    return pins
}

function sourceRef(pins) {
    if (pins.base_pin === undefined && pins.head_pin === undefined) return undefined
    return `${String(pins.base_pin ?? '?').slice(0, 12)}..${String(pins.head_pin ?? '?').slice(0, 12)}`
}

/**
 * Derive the schema-v2 `manual_items` for a shared-page candidate from the staged ledger and
 * the lane report. `state` is the adjudication state (legacy + canonical merged by the caller):
 * a previous `reject` suppresses the item, a previous `defer` keeps its source range pinned.
 */
function buildManualSnapshotItems({ groupDir, group, manualText, ledgerText, laneReport, state } = {}) {
    if (!groupDir || !manualText || !isPlainObject(laneReport)) return []
    const ledger = readLedger(ledgerText)
    const entriesByFile = new Map(ledger.entries.map(entry => [entry.file, entry]))
    const pendingSet = new Set([
        ...(Array.isArray(laneReport.addedPending) ? laneReport.addedPending : []),
        ...ledger.entries.filter(entry => entry.classification === 'deferred').map(entry => entry.file),
    ])
    const deferredByPage = new Map()
    if (isPlainObject(state) && Array.isArray(state.decisions)) {
        for (const entry of adjudication.deferredEntries(state)) {
            if (entry.kind === 'adopt_new_page') deferredByPage.set(entry.page, entry)
        }
    }
    let manualConfig
    try {
        manualConfig = parseGroupManual(manualText, groupDir, [group])
    } catch {
        manualConfig = undefined
    }
    const manualSha = adjudication.sha256Hex(manualText)
    const context = manualConfig === undefined ? undefined : {
        manuals: [manualConfig.publish.manual],
        betaValues: DOC_HEADING_TAGS.filter(tag => tag !== 'BYOC'),
    }
    const manualExcluded = page => {
        if (manualConfig === undefined || !Array.isArray(manualConfig.exclude)) return false
        return manualConfig.exclude.some(entry => entry.endsWith('/') ? page.startsWith(entry) : entry === page)
    }
    const addedPending = new Set(Array.isArray(laneReport.addedPending) ? laneReport.addedPending : [])
    const items = []
    for (const page of [...pendingSet].sort()) {
        if (isPlainObject(state) && adjudication.isSuppressed(state, { page, kind: 'adopt_new_page' })) continue
        const entry = entriesByFile.get(page)
        // An adopted or excluded ledger entry is already adjudicated; only deferred/pending
        // additions stay in the snapshot.
        if (entry !== undefined && entry.classification !== 'deferred') continue
        // The manual may have been adopted outside the ledger; only pages still excluded by the
        // candidate manual (or explicitly pending in the lane report) remain actionable.
        if (manualConfig !== undefined && !addedPending.has(page) && !manualExcluded(page)) continue
        const proposal = isPlainObject(entry?.proposal) ? entry.proposal : undefined
        let metadataDraft
        if (proposal !== undefined && proposal.metadata_draft !== undefined) {
            if (context === undefined || manualConfig === undefined) {
                metadataDraft = undefined
            } else {
                const draftError = validateMetadataDraft(page, proposal.metadata_draft, context, manualConfig.source.dir, manualConfig.publish.manual)
                // A draft the real manual-config validator refuses never becomes actionable
                // metadata; the page stays pending for a human-supplied draft.
                metadataDraft = draftError === undefined && isPlainObject(proposal.metadata_draft)
                    ? proposal.metadata_draft
                    : undefined
            }
        }
        const placement = isPlainObject(proposal?.placement) ? proposal.placement : undefined
        const pins = sourceRangeOf(laneReport, deferredByPage.get(page))
        const evidence = []
        if (entry !== undefined) evidence.push({ source: 'ledger.json', ref: `${page} (${entry.classification})` })
        else evidence.push({ source: 'lane-report', ref: `${page} (addedPending)` })
        if (proposal !== undefined && typeof proposal.action === 'string') {
            evidence.push({ source: 'manual-decide', ref: `${proposal.action}: ${String(proposal.reason ?? '')}`.trim() })
        }
        const range = sourceRef(pins)
        if (range !== undefined) evidence.push({ source: 'upstream', ref: range })
        const kind = 'adopt_new_page'
        const recommendedAction = recommendedActionOf(proposal)
        const metadataRejected = proposal !== undefined && proposal.metadata_draft !== undefined && metadataDraft === undefined
        const item = {
            id: adjudication.manualItemId({ kind, page }),
            page,
            kind,
            summary: proposal !== undefined && typeof proposal.reason === 'string' && proposal.reason.trim()
                ? proposal.reason.trim()
                : `Pending upstream addition ${page} is currently excluded from manual.yaml.`,
            ...(recommendedAction !== undefined ? { recommended_action: recommendedAction } : {}),
            action_options: [...ACTIONS],
            ...(metadataDraft !== undefined ? { metadata_draft: metadataDraft } : {}),
            ...(placement !== undefined ? { placement } : {}),
            ...(entry?.proposal?.reason !== undefined ? { reason: String(entry.proposal.reason) } : {}),
            evidence,
            gate: metadataRejected
                ? 'pending; metadata_draft rejected by manual-config and is not actionable'
                : 'pending; excluded by manual.yaml; accept applies metadata_draft with a full build proof',
            ...(pins.base_pin !== undefined ? { base_pin: pins.base_pin } : {}),
            ...(pins.head_pin !== undefined ? { head_pin: pins.head_pin } : {}),
            manual_sha256: manualSha,
            input_sha256: adjudication.sha256Hex(JSON.stringify([
                group,
                kind,
                page,
                entry?.first_seen_pin ?? null,
                metadataDraft === undefined ? null : metadataDraft,
            ])),
        }
        items.push(item)
    }
    return items
}

/** Update one candidate ledger entry classification deterministically (adopt/ reject). */
function updateCandidateLedgerEntry({ ledgerText, page, classification, reason, decidedAt } = {}) {
    if (typeof ledgerText !== 'string' || ledgerText.trim() === '') return { text: ledgerText, changed: false }
    if (!['adopted', 'excluded', 'deferred'].includes(classification)) {
        throw new Error(`unsupported ledger classification: ${JSON.stringify(classification)}`)
    }
    const ledger = readLedger(ledgerText)
    const index = ledger.entries.findIndex(entry => entry.file === page)
    if (index < 0) return { text: ledgerText, changed: false }
    const current = ledger.entries[index]
    const date = typeof decidedAt === 'string' && DATE.test(decidedAt.slice(0, 10)) ? decidedAt.slice(0, 10) : current.decided_at
    const nextReason = typeof reason === 'string' && reason.trim() ? reason.trim() : current.reason
    const next = {
        ...current,
        classification,
        reason: nextReason,
        decided_at: date,
    }
    if (next.classification === current.classification && next.reason === current.reason && next.decided_at === current.decided_at) {
        return { text: ledgerText, changed: false }
    }
    const entries = [...ledger.entries]
    entries[index] = next
    const text = serializeManualLedger({ schema_version: 1, entries })
    return { text, changed: text !== ledgerText }
}

module.exports = {
    buildManualSnapshotItems,
    readLedger,
    updateCandidateLedgerEntry,
    recommendedActionOf,
}
