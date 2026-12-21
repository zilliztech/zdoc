// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { parseFeatureCatalog, requireFeature } from '../schema.ts'

function catalog(a: string, b?: string) {
  const files = new Map([['releases/features/a.yaml', a]])
  if (b) files.set('releases/features/b.yaml', b)
  return parseFeatureCatalog(files)
}

const base = 'id: a\nstage: next\nsummary: First\n'

describe('feature declarations', () => {
  it('accepts an empty catalog and supplies defaults for version 1', () => {
    expect(parseFeatureCatalog(new Map()).size).toBe(0)
    const features = catalog(base, 'schema_version: 1\nid: b\nstage: next\nsummary: Second\nsites: [zh-CN]\ndepends_on: [a]')
    expect(requireFeature(features, 'a', 'en')).toMatchObject({ sites: ['en', 'zh-CN'], depends_on: [] })
    expect(requireFeature(features, 'b', 'zh-CN').depends_on).toEqual(['a'])
    expect(() => requireFeature(features, 'b', 'en')).toThrow(/FEATURE_UNKNOWN_ID.*b.*en/)
    expect(() => requireFeature(features, 'c', 'en')).toThrow(/FEATURE_UNKNOWN_ID.*c/)
  })

  it.each([
    '', '[]', 'id: [', 'id: a\nstage: next', base.replace('First', '"  "'), base.replace('First', 'false'),
    base.replace('next', 'preview'), base.replace('id: a', 'id: Bad_Id'),
    ...['id: a', 'schema_version: 2', 'owner: Alice', 'sites: [ja-JP]', 'sites: []', 'sites: [en, en]',
      'depends_on: b', 'depends_on: [b, b]'].map(extra => base + extra),
  ])('rejects malformed declarations %s', yaml => {
    expect(() => catalog(yaml)).toThrow(/FEATURE_SCHEMA_INVALID/)
  })

  it('requires a canonical filename matching id', () => {
    expect(() => catalog(base.replace('id: a', 'id: b'))).toThrow(/FEATURE_ID_FILENAME_MISMATCH/)
    expect(() => parseFeatureCatalog(new Map([['a.yaml', base]]))).toThrow(/FEATURE_ID_FILENAME_MISMATCH/)
  })

  it('validates dependencies after reading all declarations', () => {
    const a = base + 'depends_on: [b]'
    const b = base.replace('id: a', 'id: b')
    expect(catalog(a, b).size).toBe(2)
    expect(() => catalog(a)).toThrow(/FEATURE_UNKNOWN_ID.*b/)
    expect(() => catalog(a, b + 'depends_on: [a]')).toThrow(/FEATURE_DEPENDENCY_CYCLE/)
    expect(() => catalog(base + 'depends_on: [a]')).toThrow(/FEATURE_DEPENDENCY_CYCLE/)
    expect(() => catalog(a.replace('next', 'current'), b)).toThrow(/FEATURE_DEPENDENCY_ORDER_INVALID/)
  })
})
