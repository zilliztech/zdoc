'use strict'

// Standard upstream scan report (design/14 §3.1) and the single status rule
// (§3.3). A lane adapter builds the sources and its own markdown; this module
// owns the envelope, validation, the canonical JSON writer and reportStatus.

const fs = require('node:fs')
const path = require('node:path')

const REPORT_SCHEMA_VERSION = '2.0'

function fail(message) {
  throw new Error(message)
}

// Envelope validation shared by every lane. Lane-specific checks (lock
// membership, drift detail for the lane's trigger) belong to the lane adapter
// and run after this.
function validateReport(report, {lane} = {}) {
  if (!report || report.schemaVersion !== REPORT_SCHEMA_VERSION) {
    fail(`watchdog report schemaVersion must be ${REPORT_SCHEMA_VERSION}`)
  }
  if (typeof report.lane !== 'string' || report.lane.length === 0) fail('watchdog report carries no lane id')
  if (lane && report.lane !== lane.id) fail(`watchdog report lane ${report.lane} is not ${lane.id}`)
  if (typeof report.generatedOn !== 'string' || Number.isNaN(Date.parse(report.generatedOn))) {
    fail('watchdog report carries no ISO generatedOn')
  }
  if (!Array.isArray(report.sources) || report.sources.length === 0) fail('watchdog report carries no sources')
  const seen = new Set()
  for (const source of report.sources) {
    if (typeof source?.id !== 'string' || seen.has(source.id)) fail(`watchdog report source id is missing or duplicated: ${source?.id}`)
    seen.add(source.id)
    if (source.status !== 'no-drift' && source.status !== 'drift') {
      fail(`watchdog report source ${source.id} carries an unknown status ${source.status}`)
    }
    if (typeof source.pin !== 'string' || (source.head !== null && typeof source.head !== 'string')) {
      fail(`watchdog report source ${source.id} carries no pin/head shas`)
    }
    if (source.status === 'drift' && (!source.drift || typeof source.drift.kind !== 'string')) {
      fail(`watchdog report source ${source.id} is drifting but carries no drift record`)
    }
    if (source.status === 'no-drift' && source.drift !== undefined && source.drift !== null) {
      fail(`watchdog report source ${source.id} is not drifting but carries a drift record`)
    }
  }
  return report
}

// The single status rule (design/14 §3.3): any drifting source, or an explicit
// lane attention flag, fails. Workflow cards must call this instead of their
// own copy so the lanes cannot drift apart.
function reportStatus(report) {
  const clean = report.sources.every(source => source.status === 'no-drift')
  const attention = report.details?.attention === true
  return clean && !attention ? 'success' : 'fail'
}

// Generic markdown for lanes without a bespoke renderer. REST keeps its own
// (richer) renderer; both carry the reportStatus line and per-source detail.
function renderReportMarkdown(report, {title = `${report.lane} upstream drift watchdog`, detailOf = () => ''} = {}) {
  const lines = [`## ${title} — ${report.generatedOn}`, '', `- status: **${reportStatus(report)}**`, '']
  for (const source of report.sources) {
    const label = source.status === 'no-drift' ? '✅ no drift' : '⚠️ drift'
    const detail = detailOf(source)
    lines.push(`- **${source.id}** — ${label}${detail ? `; ${detail}` : ''}`)
  }
  if (report.details?.attention) lines.push('', '- attention: lane-level signal outside the per-source drift list')
  lines.push('')
  return `${lines.join('\n')}\n`
}

function serializeDocument(value) {
  return `${JSON.stringify(value, null, 2)}\n`
}

// Canonical json + the lane-rendered markdown, both next to each other.
function writeReport(outDir, report, {markdown} = {}) {
  fs.mkdirSync(outDir, {recursive: true})
  fs.writeFileSync(path.join(outDir, 'watchdog-report.json'), serializeDocument(report))
  fs.writeFileSync(path.join(outDir, 'watchdog-report.md'), markdown ?? renderReportMarkdown(report))
}

module.exports = {REPORT_SCHEMA_VERSION, renderReportMarkdown, reportStatus, serializeDocument, validateReport, writeReport}