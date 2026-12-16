import {describe, expect, it} from 'vitest';

import {referenceManualForPath, specGeneratedReferenceManuals} from './referenceOwnership';

describe('reference ownership derivation', () => {
  it('derives the spec-generated reference manuals from the registry', () => {
    // Pin the exact set: validation skips translation provenance for these manuals,
    // and cli.ts excludes them from landing derivation — a registry change that
    // adds or drops one must update this expectation deliberately.
    expect([...specGeneratedReferenceManuals()].sort()).toEqual(['cli', 'cloud-sdk', 'rest', 'terraform']);
  });

  it('maps published and retired reference paths to their owning manual', () => {
    expect(referenceManualForPath('content/en/reference/api/python/python/pymilvus/v3.0.x/Collection.md')).toBe('python');
    expect(referenceManualForPath('content/en/reference/api/rust/rust/v3.0.x/Vector.md')).toBe('rust');
    expect(referenceManualForPath('content/en/reference/api/restful/restful/v2/vectordb/operations/search')).toBe('rest');
    expect(referenceManualForPath('content/en/reference/cli/cli/install.md')).toBe('cli');
  });

  it('owns retired paths through the declaring manual', () => {
    expect(referenceManualForPath('content/en/reference/api/go/go/v1/Collection.md')).toBe('go');
    expect(referenceManualForPath('content/en/reference/api/java/java/v1/Collection.md')).toBe('java');
  });

  it('keeps the supplemental Guides home inside reference ownership', () => {
    expect(referenceManualForPath('content/en/guides/tutorials/home.md')).toBe('guides');
  });

  it('also answers for Chinese reference targets (the manifest resolves ownership on both sites)', () => {
    expect(referenceManualForPath('content/zh-CN/reference/api/python/python/python.md')).toBe('python');
    expect(referenceManualForPath('content/zh-CN/reference/cli/cli/cli.md')).toBe('cli');
  });

  it('returns undefined outside registered ownership', () => {
    expect(referenceManualForPath('content/en/reference/api/unknown/manual.md')).toBeUndefined();
    expect(referenceManualForPath('content/en/guides/tutorials/other.md')).toBeUndefined();
  });
});
