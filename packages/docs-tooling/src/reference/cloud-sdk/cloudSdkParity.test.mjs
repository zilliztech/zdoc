import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const require = createRequire(import.meta.url);
const HERE = path.dirname(fileURLToPath(import.meta.url));
const {verify} = require(path.join(HERE, 'cloudSdkParity.js'));

const META_DIR = path.join(HERE, 'meta');
const REST_META = path.join(HERE, '..', '..', 'rest', 'meta', 'openapi');

// Counts are derived from the committed skeleton, never pinned as literals:
// the refresh workflow runs this suite against an installed tree, so any
// release that adds, removes or reshuffles services or methods would fail
// here on a stale literal. The skeleton is not an independent input — the
// reproducibility gate verifies it byte-for-byte against the pinned commit.
const SKELETON = JSON.parse(fs.readFileSync(path.join(META_DIR, 'upstream', 'cloud-sdk-upstream-skeleton.json'), 'utf8'));
const ROOT_PAGES = SKELETON.services.filter(service => service.root).length;
const PAGE_COUNT = ROOT_PAGES + 1;
const SERVICE_COUNT = SKELETON.services.length;
const METHOD_COUNT = SKELETON.services.reduce((sum, service) => sum + service.methods.length, 0);

function copyMeta(filter) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-parity-'));
  fs.cpSync(META_DIR, root, {recursive: true});
  if (filter) filter(root);
  return root;
}

test('committed fragments match the pinned skeleton with computed anchors', () => {
  const result = verify();
  assert.equal(result.pages, PAGE_COUNT);
  assert.equal(result.services, SERVICE_COUNT);
  assert.equal(result.methods, METHOD_COUNT);
  // Every anchored method points into the 280-operation REST fragment universe.
  assert.ok(result.anchored > 100, `anchored=${result.anchored}`);
  assert.ok(result.anchored <= result.methods);
});

test('a mutated param fails mechanical parity', () => {
  const root = copyMeta(target => {
    const file = path.join(target, 'services/clusters.json');
    const fragment = JSON.parse(fs.readFileSync(file, 'utf8'));
    const method = fragment.sections[0].methods.find(method => method.name === 'create_dedicated');
    method.params.find(param => param.name === 'cluster_name').required = false;
    fs.writeFileSync(file, JSON.stringify(fragment, null, 2));
  });
  assert.throws(() => verify({metaDir: root}), /CLOUD_SDK_PARITY_MISMATCH: clusters\.create_dedicated/);
});

test('a reordered method fails positional parity', () => {
  const root = copyMeta(target => {
    const file = path.join(target, 'services/acl.json');
    const fragment = JSON.parse(fs.readFileSync(file, 'utf8'));
    const methods = fragment.sections[0].methods;
    [methods[0], methods[1]] = [methods[1], methods[0]];
    fs.writeFileSync(file, JSON.stringify(fragment, null, 2));
  });
  assert.throws(() => verify({metaDir: root}), /CLOUD_SDK_PARITY_ORDER: acl:/);
});

test('a dropped rest anchor on a REST-covered operation fails the computed-anchor rule', () => {
  const root = copyMeta(target => {
    const file = path.join(target, 'services/clusters.json');
    const fragment = JSON.parse(fs.readFileSync(file, 'utf8'));
    const method = fragment.sections[0].methods.find(method => method.name === 'list_clusters');
    method.restAnchor = null;
    fs.writeFileSync(file, JSON.stringify(fragment, null, 2));
  });
  assert.throws(() => verify({metaDir: root}), /CLOUD_SDK_PARITY_ANCHOR_MISSING: clusters\.list_clusters/);
});

test('an invented rest anchor outside the REST universe fails closed', () => {
  const root = copyMeta(target => {
    const file = path.join(target, 'services/notebooks.json');
    const fragment = JSON.parse(fs.readFileSync(file, 'utf8'));
    const method = fragment.sections[0].methods.find(candidate => candidate.http && !candidate.restAnchor)
      ?? fragment.sections[0].methods[0];
    method.restAnchor = {fragment: 'packages/docs-tooling/src/reference/rest/meta/openapi/99-invented.json', method: 'POST', path: '/v2/invented'};
    fs.writeFileSync(file, JSON.stringify(fragment, null, 2));
  });
  assert.throws(() => verify({metaDir: root}), /CLOUD_SDK_PARITY_ANCHOR_(UNKNOWN|MISMATCH)/);
});

test('a missing fragment fails coverage', () => {
  const root = copyMeta(target => {
    fs.rmSync(path.join(target, 'services/clusters.json'));
  });
  assert.throws(() => verify({metaDir: root}), /CLOUD_SDK_PARITY_COVERAGE: missing fragments for \[clusters\]/);
});

test('a missing skeleton file fails closed', () => {
  const root = copyMeta(target => {
    fs.rmSync(path.join(target, 'upstream', 'cloud-sdk-upstream-skeleton.json'));
  });
  assert.throws(() => verify({metaDir: root}), /ENOENT/);
});
