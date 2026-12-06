'use strict'

// Shared watchdog runner (design/14 §3.1 / §3.3). The lane adapter scans; the
// runner owns the report envelope and the write. Drift is data, never an
// error: the runner returns the report, and the entry point keeps the loop's
// exit contract (drift -> 0, real failures non-zero).

const {REPORT_SCHEMA_VERSION, renderReportMarkdown, validateReport, writeReport} = require('./report')

async function runWatchdogLoop({lane, scan, outDir, now = new Date(), markdown, title, detailOf} = {}) {
  if (typeof scan !== 'function') throw new Error('UPSTREAM_WATCHDOG_SCAN_REQUIRED: a lane scan function is required')
  if (!(now instanceof Date) || Number.isNaN(now.getTime())) throw new Error('UPSTREAM_WATCHDOG_NOW_INVALID: now must be a valid Date')
  const result = await scan({now})
  if (!result || !Array.isArray(result.sources)) throw new Error('UPSTREAM_WATCHDOG_SCAN_INVALID: scan must return {sources}')
  const report = {
    schemaVersion: REPORT_SCHEMA_VERSION,
    lane: lane.id,
    generatedOn: now.toISOString(),
    sources: result.sources,
    ...(result.details === undefined ? {} : {details: result.details}),
  }
  validateReport(report, {lane})
  if (outDir) writeReport(outDir, report, {markdown: markdown ? markdown(report) : renderReportMarkdown(report, {title, detailOf})})
  return report
}

module.exports = {runWatchdogLoop}