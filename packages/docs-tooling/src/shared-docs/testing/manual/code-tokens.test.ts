// @vitest-environment node
import { expect, it } from 'vitest'
import { codeOnlyLines, isCodeShapedIdentifier } from '../../core/code-tokens'

/**
 * T1 proposes identifiers, so the two rules that keep prose out of the queue are contract:
 * comments and string literals are not code, and a plain English word is not an identifier.
 * These are heuristics without an AST (the design forbids one), so the tests pin the cases
 * that actually occurred in the node SDK at pin 075cc300 — a trailing English comment next to
 * `nlist`, and object-literal keys like `Accept`/`Authorization`.
 */

it('strips line comments and keeps the code before them', () => {
  const [line] = codeOnlyLines('  nlist?: number; // The number of cluster units. This applies to IVF-related index types.', 'milvus/types/Http.ts')
  expect(line.code).toBe('  nlist?: number; ')
  expect(line.raw).toContain('The number of cluster units')
})

it('strips block comments across lines without losing line numbering', () => {
  const lines = codeOnlyLines([
    '/* The maximum',
    '   number of cluster units */',
    'const storageAlias = 1;',
  ].join('\n'), 'x.ts')
  expect(lines).toHaveLength(3)
  expect(lines[0].code).toBe('')
  expect(lines[1].code).toBe('')
  expect(lines[2].code).toBe('const storageAlias = 1;')
})

it('strips string and template literal contents but keeps the statement', () => {
  const lines = codeOnlyLines([
    'const b = "This applies to IVF";',
    "const c = 'cluster units';",
    'const d = `pinned to ${clusterId}`;',
  ].join('\n'), 'x.ts')
  expect(lines[0].code).toBe('const b = ;')
  expect(lines[1].code).toBe('const c = ;')
  // Template interpolation is not parsed: its contents are dropped with the literal, which is
  // conservative (a missed candidate, never prose in the queue).
  expect(lines[2].code).toBe('const d = ;')
})

it('treats # as a comment only where it is one', () => {
  expect(codeOnlyLines('const x = this.#state; // pinned', 'x.ts')[0].code).toBe('const x = this.#state; ')
  expect(codeOnlyLines('x = 1  # cluster note', 'x.py')[0].code.trim()).toBe('x = 1')
  expect(codeOnlyLines('value: 1 # cluster note', 'x.yaml')[0].code.trim()).toBe('value: 1')
})

it('accepts compound code names and rejects plain words', () => {
  for (const shaped of ['clientId', 'lastPKId', 'command_id', 'CLUSTER_ID', 's3Bucket', 'allowInsertAutoId']) {
    expect(isCodeShapedIdentifier(shaped), shaped).toBe(true)
  }
  for (const prose of ['The', 'This', 'applies', 'number', 'IVF', 'Accept', 'Authorization', 'cluster', 'ab']) {
    expect(isCodeShapedIdentifier(prose), prose).toBe(false)
  }
})

it('keeps a code identifier on a comment-free line, including object-literal keys it must reject', () => {
  const lines = codeOnlyLines([
    'export interface ImportParams {',
    '  headers: { Accept: string; Authorization: string };',
    '  storageAlias?: string;',
    '}',
  ].join('\n'), 'milvus/types/Http.ts')
  expect(lines[2].code).toContain('storageAlias')
  expect(isCodeShapedIdentifier('storageAlias')).toBe(true)
  // The keys are code, but not code *names*: a single capitalized word is prose-shaped.
  expect(isCodeShapedIdentifier('Accept')).toBe(false)
  expect(isCodeShapedIdentifier('Authorization')).toBe(false)
})