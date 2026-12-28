'use strict';

const {assertNoDanglingLocalRefs, pruneUnreachableComponents} = require('./componentGraph');
const {projectCurrentDownload} = require('./currentDownload');

// Pure merge/localize helpers shared by the legacy S3 compatibility upload and
// the build-time static download asset. They must not depend on AWS or the
// filesystem so tests can exercise them directly.

function mergeSpecsByTargetAndVersion(specifications) {
  const results = {};
  for (const target of ['zilliz', 'milvus']) {
    const tags = (specifications.tags || []).filter(tag => !tag['x-include-target'] || tag['x-include-target'].includes(target));
    const paths = {};
    for (const [pathUrl, methods] of Object.entries(specifications.paths || {})) {
      const selected = {};
      for (const [method, operation] of Object.entries(methods)) {
        if (!['get', 'post', 'put', 'delete', 'patch'].includes(method)) continue;
        if (!tags.some(tag => tag.name === operation.tags?.[0])) continue;
        if (operation['x-include-target'] && !operation['x-include-target'].includes(target)) continue;
        selected[method] = operation;
      }
      if (Object.keys(selected).length) paths[pathUrl] = selected;
    }
    const versions = {v1: {tags: [], paths: {}}, v2: {tags: [], paths: {}}};
    for (const tag of tags) {
      const version = tag.name.includes('(V2)') || tag.name.includes('v2') ? 'v2' : 'v1';
      versions[version].tags.push(tag);
    }
    for (const [pathUrl, methods] of Object.entries(paths)) {
      for (const [method, operation] of Object.entries(methods)) {
        const version = versions.v2.tags.some(tag => tag.name === operation.tags?.[0]) ? 'v2' : 'v1';
        versions[version].paths[pathUrl] ||= {};
        versions[version].paths[pathUrl][method] = operation;
      }
    }
    results[target] = {};
    for (const version of ['v1', 'v2']) {
      if (!versions[version].tags.length) continue;
      results[target][version] = {
        openapi: '3.0.1', info: specifications.info || {title: 'API', version: '1.0.0'},
        tags: versions[version].tags, paths: versions[version].paths,
      };
    }
  }
  return results;
}

function localizeAndCleanSpec(spec, lang) {
  const visit = value => {
    if (Array.isArray(value)) return value.map(visit);
    if (!value || typeof value !== 'object') return value;
    const result = {};
    for (const [key, child] of Object.entries(value)) {
      if (key.startsWith('x-')) {
        // Apply the requested locale's x-i18n overlay (en-US has none). This
        // mirrors refGen's localized-fields handling for zh-CN and ja-JP.
        if (key === 'x-i18n' && child?.[lang]) Object.assign(result, child[lang]);
        continue;
      }
      result[key] = visit(child);
    }
    return result;
  };
  return visit(structuredClone(spec));
}

// Builds one self-contained, single-language public spec for a target/version.
// `mergeSpecsByTargetAndVersion` drops `components`, so the recursive schema
// references that survive `loadSpecifications` inlining must be reattached and
// pruned after channel selection. The same source also feeds the runtime
// channel switch on REST pages, so only project the static download.
function buildPublicSpec(specifications, {target, version, lang}) {
  const merged = mergeSpecsByTargetAndVersion(specifications)[target]?.[version];
  if (!merged) throw new Error(`REST_PUBLIC_SPEC_MISSING: ${target} ${version}`);
  const withComponents = specifications.components
    ? {...merged, components: specifications.components}
    : merged;
  const current = projectCurrentDownload(withComponents);
  const {spec} = pruneUnreachableComponents(localizeAndCleanSpec(current, lang));
  assertNoDanglingLocalRefs(spec);
  return spec;
}

module.exports = {buildPublicSpec, localizeAndCleanSpec, mergeSpecsByTargetAndVersion};
