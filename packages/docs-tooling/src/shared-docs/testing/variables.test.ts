// @vitest-environment node
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'
import { parseVariables } from '../core/variables'

it('[CONFIG_SYNTAX_INVALID] reports invalid JSON with the parser line and Variables.json location', () => {
  expect(parseVariables('{\n product: "x"}', { page: 'delete-entities' })).toMatchObject({ errors: [{
    code: 'CONFIG_SYNTAX_INVALID', file: 'config/guides/en/Variables.json', page: 'delete-entities', line: 2,
  }] })
  // Some V8 syntax errors expose no position; do not invent a line number.
  expect(parseVariables('{\n "product": }')).toMatchObject({ errors: [{ code: 'CONFIG_SYNTAX_INVALID' }] })
})

it('[CONFIG_VARIABLES_INVALID] rejects non-object roots and case-colliding keys at every depth', () => {
  for (const text of ['null', '[]', '1', '"text"', '{"Product":1,"product":2}', '{"unused":{"Region":1,"region":2}}']) {
    expect(parseVariables(text, { page: 'delete-entities' })).toMatchObject({ errors: [{
      code: 'CONFIG_VARIABLES_INVALID', file: 'config/guides/en/Variables.json', page: 'delete-entities',
    }] })
  }
  const errors = parseVariables('{"a":{"X":1,"x":2},"b":{"Y":1,"y":2}}')
  expect('errors' in errors && errors.errors).toHaveLength(2)
})

it('preserves keys and all leaf values without pre-validating referenced scalars', () => {
  const input = { Product: 'Cloud', count: 3, enabled: false, unused: [1, null, { X: 1, x: 2 }], nil: null, nested: { endpoint: 'x' } }
  expect(parseVariables(JSON.stringify(input))).toEqual({ variables: input })
})

// Cloud-side values are substituted into generated pages verbatim, so a local or pre-production
// host in this file ships to readers. One did: the node group's example_endpoint carried a UAT3
// dedicated endpoint from 2026-11-18 to 2026-12-06. product-names.yaml cannot catch that class —
// its scanner requires ASCII word boundaries, which a hostname inside a URL never has.
const LOCAL_OR_PREPRODUCTION = ['localhost', '127.0.0.1', 'root:Milvus', '-uat', 'uat3', '.uat.']

function stringLeaves(value: unknown): string[] {
  if (typeof value === 'string') return [value]
  if (Array.isArray(value)) return value.flatMap(stringLeaves)
  if (value && typeof value === 'object') return Object.values(value).flatMap(stringLeaves)
  return []
}

// Deliberately untagged: this is a repository-hygiene guard, not a PRD requirement, so it must
// not claim a requirement ID in the coverage matrix (coverage.test.ts rejects unknown IDs).
it('keeps every shared-docs group and config/guides Variables.json free of local and pre-production hosts', () => {
  const root = fileURLToPath(new URL('../../../../../', import.meta.url))
  const sharedDocs = join(root, 'shared-docs')
  const files = [
    join(root, 'config/guides/en/Variables.json'),
    join(root, 'config/guides/zh-CN/Variables.json'),
    ...readdirSync(sharedDocs, { withFileTypes: true })
      .filter(entry => entry.isDirectory())
      .map(entry => join(sharedDocs, entry.name, 'Variables.json'))
      .filter(file => existsSync(file)),
  ]
  expect(files.length).toBeGreaterThanOrEqual(4)
  for (const file of files) {
    expect(existsSync(file), `${file} must exist`).toBe(true)
    const values = stringLeaves(JSON.parse(readFileSync(file, 'utf8')))
    for (const marker of LOCAL_OR_PREPRODUCTION) {
      expect(values.filter(value => value.toLowerCase().includes(marker.toLowerCase())),
        `${file} must not carry a local or pre-production host (${marker})`).toEqual([])
    }
  }
})
