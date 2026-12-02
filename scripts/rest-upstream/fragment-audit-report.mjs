#!/usr/bin/env node
// Human-readable fragment audit report: the 12-02 #1583 hand audit,
// productized. Emits markdown describing every response-quality finding in
// the fragment tree — misplaced example blocks, placeholder/opaque data
// nodes, success envelopes that declare no data, and response examples
// whose payload shape contradicts the declared schema (张冠李戴).
//
// The fragment-lint test gates the structural and placeholder/opaque
// classes; this report adds the semantic cross-checks that need a human
// decision (an example with keys outside the schema may be a deliberately
// partial sample) and is meant to be pasted into an adjudication PR body:
//
//   node scripts/rest-upstream/fragment-audit-report.mjs [--json]

import fs from 'node:fs'
import path from 'node:path'
import {scanFragmentsDir, PLACEHOLDER_DATA_DESCRIPTION} from '../../packages/docs-tooling/src/reference/rest/conformance/fragmentQualityScan.mjs'

const FRAGMENTS = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../packages/docs-tooling/src/reference/rest/meta/openapi')

const SECTIONS = [
  ['misplacedExamples', 'Misplaced example blocks (must nest under the media type)'],
  ['placeholderData', `Placeholder data descriptions (exact: "${PLACEHOLDER_DATA_DESCRIPTION}")`],
  ['opaqueData', 'Opaque data objects (type object, no properties)'],
  ['successNoData', 'Success envelopes without a declared data property'],
  ['exampleShapeMismatches', 'Response examples contradicting the declared data schema'],
]

export function renderReport(findings) {
  const lines = ['## Fragment response audit', '']
  for (const [key, title] of SECTIONS) {
    const rows = findings[key]
    lines.push(`### ${title} — ${rows.length}`)
    if (rows.length === 0) {
      lines.push('', '(none)', '')
      continue
    }
    lines.push('')
    for (const row of rows) {
      lines.push(`- ${row.id}${row.code ? ` (${row.code})` : ''}${row.where ? ` at ${row.where}` : ''}${row.detail ? ` — ${row.detail}` : ''}${row.example ? ` [example ${row.example}]` : ''}`)
    }
    lines.push('')
  }
  return lines.join('\n').trimEnd() + '\n'
}

export function buildFindings(fragmentsDir = FRAGMENTS) {
  return scanFragmentsDir(fragmentsDir)
}

function main(argv) {
  const findings = buildFindings()
  if (argv.includes('--json')) {
    console.log(JSON.stringify(findings, null, 2))
  } else {
    console.log(renderReport(findings))
  }
  const total = Object.values(findings).reduce((sum, rows) => sum + rows.length, 0)
  process.exitCode = 0 // report-only: the lint test owns the gate
  return total
}

if (process.argv[1] && process.argv[1].endsWith('fragment-audit-report.mjs')) {
  main(process.argv.slice(2))
}
