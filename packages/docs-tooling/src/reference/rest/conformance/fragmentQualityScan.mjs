// Shared fragment-quality scan core for the fragment lint test, the audit
// report, and any future consumer. One traversal, precise predicates:
//
// - misplacedExamples: `examples` sitting on `content` (a sibling of the
//   media type) instead of inside `content/<media-type>` — invalid OpenAPI
//   placement that every other gate silently ignores (the #1583 finding).
// - placeholderData: success-branch `data` whose description is exactly the
//   upstream placeholder sentence. Exact equality, not substring: fragments
//   carry authored per-op descriptions that legitimately start with
//   "Response payload ..." and must not be flagged.
// - opaqueData: success-branch `data` typed `object` with neither
//   `properties` nor `additionalProperties` — renders as an opaque blob.
// - successNoData: success-branch envelope without a `data` property at all
//   (the `GET /v2/clusters/versions` class: examples prove a payload the
//   schema does not declare).
// - exampleShapeMismatches: response examples whose `value.data` shape
//   contradicts the declared success `data` node (object-vs-array, unknown
//   top-level keys) — the 张冠李戴 detector from the 12-02 audit.
//
// Success branch = first branch of oneOf/anyOf, else the schema itself.
// The failure branch never carries `data` by construction and must not be
// scanned.

import fs from 'node:fs'
import path from 'node:path'

export const PLACEHOLDER_DATA_DESCRIPTION = 'Response payload; the type varies by endpoint.'

const SUCCESS_CODES = new Set(['200', '201', '202'])
const HTTP_METHODS = new Set(['get', 'put', 'post', 'delete', 'patch', 'options', 'head', 'trace'])

const opKey = (file, method, p) => `${file.slice(0, 2)} ${method.toUpperCase()} ${p}`

function dataShape(value) {
  if (value === undefined || value === null) return 'absent'
  if (Array.isArray(value)) return 'array'
  if (typeof value === 'object') return 'object'
  return 'primitive'
}

function declaredDataShape(dataNode) {
  if (!dataNode || typeof dataNode !== 'object') return 'unknown'
  if (dataNode.type === 'array') return 'array'
  if (dataNode.type === 'object' || dataNode.properties || dataNode.additionalProperties) return 'object'
  if (dataNode.type) return 'primitive'
  if (dataNode.$ref) return 'object'
  return 'unknown'
}

function declaredDataKeys(dataNode) {
  if (!dataNode || typeof dataNode !== 'object') return null
  if (dataNode.type === 'object' && dataNode.properties) return new Set(Object.keys(dataNode.properties))
  if (dataNode.$ref) return null // resolved refs are expanded by the loader, not here
  return null
}

export function scanFragmentDoc(file, doc) {
  const findings = {
    misplacedExamples: [],
    placeholderData: [],
    opaqueData: [],
    successNoData: [],
    exampleShapeMismatches: [],
  }
  for (const [p, pathItem] of Object.entries(doc.paths || {})) {
    for (const [method, op] of Object.entries(pathItem || {})) {
      if (!HTTP_METHODS.has(method) || !op || typeof op !== 'object' || !op.responses) continue
      for (const [code, response] of Object.entries(op.responses)) {
        const content = response && response.content
        if (!content || typeof content !== 'object') continue
        for (const key of Object.keys(content)) {
          if (key === 'examples' || key === 'example') {
            findings.misplacedExamples.push({ id: opKey(file, method, p), code, where: `responses.${code}.content.${key}` })
          }
        }
        if (!SUCCESS_CODES.has(code)) continue
        const media = content['application/json']
        const schema = media && media.schema
        if (!schema || typeof schema !== 'object') continue
        const success = Array.isArray(schema.oneOf) ? schema.oneOf[0] : Array.isArray(schema.anyOf) ? schema.anyOf[0] : schema
        const data = success && success.properties && success.properties.data
        if (!data) {
          if (schema.oneOf || schema.anyOf) findings.successNoData.push({ id: opKey(file, method, p), code })
          continue
        }
        if (data.description === PLACEHOLDER_DATA_DESCRIPTION) {
          findings.placeholderData.push({ id: opKey(file, method, p), code })
        }
        if (data.type === 'object' && !data.properties && !data.additionalProperties) {
          findings.opaqueData.push({ id: opKey(file, method, p), code })
        }
        // Example payloads must agree with the declared data shape.
        const examples = media.examples
        if (!examples || typeof examples !== 'object') continue
        for (const [name, example] of Object.entries(examples)) {
          const value = example && example.value
          if (!value || typeof value !== 'object' || !('data' in value)) continue
          const actual = dataShape(value.data)
          const expected = declaredDataShape(data)
          if (expected === 'unknown' || actual === 'absent') continue
          if (actual !== expected) {
            findings.exampleShapeMismatches.push({
              id: opKey(file, method, p),
              code,
              example: name,
              detail: `example data is ${actual} but declared data is ${expected}`,
            })
            continue
          }
          const keys = declaredDataKeys(data)
          if (actual === 'object' && keys && typeof value.data === 'object' && !Array.isArray(value.data)) {
            const unknown = Object.keys(value.data).filter(key => !keys.has(key))
            if (unknown.length > 0) {
              findings.exampleShapeMismatches.push({
                id: opKey(file, method, p),
                code,
                example: name,
                detail: `example data keys not in declared schema: ${unknown.join(', ')}`,
              })
            }
          }
        }
      }
    }
  }
  return findings
}

export function scanFragmentsDir(fragmentsDir) {
  const files = fs.readdirSync(fragmentsDir).filter(name => name.endsWith('.json')).sort()
  const findings = {
    misplacedExamples: [],
    placeholderData: [],
    opaqueData: [],
    successNoData: [],
    exampleShapeMismatches: [],
  }
  for (const file of files) {
    const doc = JSON.parse(fs.readFileSync(path.join(fragmentsDir, file), 'utf8'))
    const one = scanFragmentDoc(file, doc)
    for (const key of Object.keys(findings)) findings[key].push(...one[key])
  }
  return findings
}
