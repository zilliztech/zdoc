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
const {docstringSourceSha256, englishOverlayPath, sha256Text} = require(path.join(HERE, 'cloudSdkFragments.js'));

const META_DIR = path.join(HERE, 'meta');
const REST_META = path.join(HERE, '..', '..', 'rest', 'meta', 'openapi');

// Counts are derived from the committed skeleton, never pinned as literals:
// the refresh workflow runs this suite against an installed tree, so any
// release that adds, removes or reshuffles clients or methods would fail
// here on a stale literal. The skeleton is not an independent input — the
// reproducibility gate verifies it byte-for-byte against the pinned commit.
const SKELETON = JSON.parse(fs.readFileSync(path.join(META_DIR, 'upstream', 'cloud-sdk-upstream-skeleton.json'), 'utf8'));
const SERVICE_COUNT = SKELETON.services.length;
const METHOD_COUNT = SKELETON.services.reduce((sum, service) => sum + service.methods.length, 0);
const PAGE_COUNT = 1 + SERVICE_COUNT + METHOD_COUNT;
// A sample method page to mutate, derived from the committed skeleton.
const SAMPLE_MOUNT = SKELETON.services.find(service => service.methods.some(method => method.http && method.params.length > 0)).mount;
const SAMPLE_METHOD = SKELETON.services.find(service => service.mount === SAMPLE_MOUNT).methods.find(method => method.http && method.params.length > 0).name;

function copyMeta(filter) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-parity-'));
  fs.cpSync(META_DIR, root, {recursive: true});
  if (filter) filter(root);
  return root;
}

function writeEnglishOverlay(root, overlay) {
  fs.mkdirSync(path.dirname(englishOverlayPath(root)), {recursive: true});
  fs.writeFileSync(englishOverlayPath(root), JSON.stringify(overlay, null, 2));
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
    const mountPath = SAMPLE_MOUNT.replace(/\./g, '/');
    const file = path.join(target, 'services', mountPath, `${SAMPLE_METHOD}.json`);
    const fragment = JSON.parse(fs.readFileSync(file, 'utf8'));
    const paramName = SKELETON.services
      .find(service => service.mount === SAMPLE_MOUNT)
      .methods.find(method => method.name === SAMPLE_METHOD)
      .params[0].name;
    const param = fragment.params.find(candidate => candidate.name === paramName);
    param.required = !param.required;
    fs.writeFileSync(file, JSON.stringify(fragment, null, 2));
  });
  assert.throws(() => verify({metaDir: root}), new RegExp(`CLOUD_SDK_PARITY_MISMATCH: ${SAMPLE_MOUNT}#${SAMPLE_METHOD}`));
});

// Method pages are identity-keyed, so an upstream method reorder is
// presentation-only: parity checks the per-client count and each identity's
// mechanical layer, not the skeleton's positional order.
test('a reordered method page set still passes parity (order is curated)', () => {
  const root = copyMeta(target => {
    const mountPath = SAMPLE_MOUNT.replace(/\./g, '/');
    const dir = path.join(target, 'services', mountPath);
    const names = fs.readdirSync(dir).filter(name => name.endsWith('.json')).sort();
    const first = JSON.parse(fs.readFileSync(path.join(dir, names[0]), 'utf8'));
    const second = JSON.parse(fs.readFileSync(path.join(dir, names[1]), 'utf8'));
    const left = first.order;
    first.order = second.order;
    second.order = left;
    fs.writeFileSync(path.join(dir, names[0]), JSON.stringify(first, null, 2));
    fs.writeFileSync(path.join(dir, names[1]), JSON.stringify(second, null, 2));
  });
  // The loader only requires distinct orders, and parity does not pin the
  // skeleton's positional order — a swapped pair of method pages verifies.
  assert.doesNotThrow(() => verify({metaDir: root}));
});

test('a dropped rest anchor on a REST-covered operation fails the computed-anchor rule', () => {
  const root = copyMeta(target => {
    const file = path.join(target, 'services/clusters/list_clusters.json');
    const fragment = JSON.parse(fs.readFileSync(file, 'utf8'));
    fragment.restAnchor = null;
    fs.writeFileSync(file, JSON.stringify(fragment, null, 2));
  });
  assert.throws(() => verify({metaDir: root}), /CLOUD_SDK_PARITY_ANCHOR_MISSING: clusters#list_clusters/);
});

test('an invented rest anchor outside the REST universe fails closed', () => {
  const root = copyMeta(target => {
    const file = path.join(target, 'services/clusters/list_clusters.json');
    const fragment = JSON.parse(fs.readFileSync(file, 'utf8'));
    fragment.restAnchor = {fragment: 'packages/docs-tooling/src/reference/rest/meta/openapi/99-invented.json', method: 'POST', path: '/v2/invented'};
    fs.writeFileSync(file, JSON.stringify(fragment, null, 2));
  });
  assert.throws(() => verify({metaDir: root}), /CLOUD_SDK_PARITY_ANCHOR_(UNKNOWN|MISMATCH): clusters#list_clusters/);
});

test('a drifted docstring body fails parity', () => {
  const root = copyMeta(target => {
    // Exercise raw parity independently of the optional reviewed docstring hash.
    fs.rmSync(englishOverlayPath(target), {force: true});
    // notebooks.clone carries one of the multi-line upstream docstrings.
    const file = path.join(target, 'services/notebooks/clone.json');
    const fragment = JSON.parse(fs.readFileSync(file, 'utf8'));
    assert.equal(typeof fragment.docstring, 'string', 'the committed clone fragment has a docstring body');
    fragment.docstring = `${fragment.docstring}\nDrifted sentence.`;
    fs.writeFileSync(file, JSON.stringify(fragment, null, 2));
  });
  assert.throws(() => verify({metaDir: root}), /CLOUD_SDK_PARITY_DOCSTRING: notebooks#clone/);
});

test('a missing hub page fails coverage', () => {
  // Removing a hub leaves its method pages orphaned: the loader's
  // hub-integrity check fires before parity's coverage check.
  const root = copyMeta(target => {
    fs.rmSync(path.join(target, 'services/clusters.json'));
  });
  assert.throws(() => verify({metaDir: root}), /CLOUD_SDK_FRAGMENT_HUB_MISSING: clusters#.*: no hub fragment for clusters/);
});

test('a missing method page fails coverage', () => {
  const root = copyMeta(target => {
    // Isolate skeleton coverage from stale English and localized overlay references.
    fs.renameSync(path.join(target, 'i18n'), path.join(target, 'excluded-i18n'));
    fs.rmSync(path.join(target, 'services/clusters/list_clusters.json'));
  });
  assert.throws(() => verify({metaDir: root}), /CLOUD_SDK_PARITY_COVERAGE: missing method pages for \[clusters#list_clusters\]/);
});

test('a missing skeleton file fails closed', () => {
  const root = copyMeta(target => {
    fs.rmSync(path.join(target, 'upstream', 'cloud-sdk-upstream-skeleton.json'));
  });
  assert.throws(() => verify({metaDir: root}), /ENOENT/);
});

function methodFragment(root, mount, name) {
  const mountPath = mount.replace(/\./g, '/');
  return {file: path.join(root, 'services', mountPath, `${name}.json`), fragment: JSON.parse(fs.readFileSync(path.join(root, 'services', mountPath, `${name}.json`), 'utf8'))};
}

test('a reviewed curated English overlay validates and is exempt from raw docstring byte parity', () => {
  const root = copyMeta();
  try {
    const {file: cloneFile, fragment: clone} = methodFragment(root, 'notebooks', 'clone');
    assert.equal(typeof clone.docstring, 'string');
    const {file: listFile, fragment: list} = methodFragment(root, 'clusters', 'list_clusters');
    const param = list.params.find(candidate => !candidate.plumbing && candidate.description);
    writeEnglishOverlay(root, {
      schemaVersion: '1.0',
      locale: 'en',
      summaries: {
        [clone.slug]: {text: 'Curated clone summary.', sourceHash: sha256Text(clone.summary), provenance: 'reviewed'},
      },
      docstrings: {
        'notebooks#clone': {
          text: 'Curated docstring prose that deliberately differs from the upstream body.',
          sourceDocstringSha256: docstringSourceSha256(clone.docstring),
          provenance: 'reviewed',
        },
      },
      paramDescriptions: {
        'clusters#list_clusters': {
          [param.name]: {text: 'Curated parameter description.', sourceHash: sha256Text(param.description), provenance: 'reviewed'},
        },
      },
    });
    assert.equal(JSON.parse(fs.readFileSync(cloneFile, 'utf8')).docstring, clone.docstring, 'fragment docstring stays untouched');
    const result = verify({metaDir: root});
    assert.equal(result.pages, PAGE_COUNT);
    assert.equal(result.methods, METHOD_COUNT);
    assert.ok(fs.existsSync(listFile));
  } finally {
    fs.rmSync(root, {recursive: true, force: true});
  }
});

test('stale or invalid curated English overlay entries fail parity validation', () => {
  const root = copyMeta();
  try {
    const {fragment: clone} = methodFragment(root, 'notebooks', 'clone');
    writeEnglishOverlay(root, {
      schemaVersion: '1.0',
      locale: 'en',
      docstrings: {
        'notebooks#clone': {text: 'Curated docstring prose.', sourceDocstringSha256: '0'.repeat(64), provenance: 'reviewed'},
      },
    });
    assert.throws(() => verify({metaDir: root}), /CLOUD_SDK_EN_OVERLAY_STALE/);
    writeEnglishOverlay(root, {
      schemaVersion: '1.0',
      locale: 'en',
      docstrings: {
        'notebooks#clone': {
          text: 'Curated docstring prose.',
          sourceDocstringSha256: docstringSourceSha256(clone.docstring),
          provenance: 'reviewed',
        },
      },
      unknownSection: {},
    });
    assert.throws(() => verify({metaDir: root}), /CLOUD_SDK_EN_OVERLAY_SCHEMA_INVALID/);
  } finally {
    fs.rmSync(root, {recursive: true, force: true});
  }
});

test('tampered mechanical docstring still fails parity when a curated overlay is present', () => {
  const root = copyMeta();
  try {
    const {file, fragment} = methodFragment(root, 'notebooks', 'clone');
    assert.equal(typeof fragment.docstring, 'string');
    fragment.docstring = `${fragment.docstring}\nDrifted sentence.`;
    fs.writeFileSync(file, JSON.stringify(fragment, null, 2));
    writeEnglishOverlay(root, {
      schemaVersion: '1.0',
      locale: 'en',
      docstrings: {
        'notebooks#clone': {
          text: 'Curated docstring prose.',
          sourceDocstringSha256: docstringSourceSha256(fragment.docstring),
          provenance: 'reviewed',
        },
      },
    });
    assert.throws(() => verify({metaDir: root}), /CLOUD_SDK_PARITY_DOCSTRING: notebooks#clone/);
  } finally {
    fs.rmSync(root, {recursive: true, force: true});
  }
});

test('localized overlay and provenance sidecar validation fails parity closed on malformed or unknown fields', () => {
  const root = copyMeta();
  try {
    const i18n = path.join(root, 'i18n');
    fs.mkdirSync(i18n, {recursive: true});
    fs.writeFileSync(path.join(i18n, 'ja-JP.json'), JSON.stringify({locale: 'ja-JP', summaries: {}, unknownField: true}));
    assert.throws(() => verify({metaDir: root}), /CLOUD_SDK_TRANSLATION_SCHEMA_INVALID/);
    fs.writeFileSync(path.join(i18n, 'ja-JP.json'), JSON.stringify({
      locale: 'ja-JP',
      summaries: {},
      docstrings: {'invented#method': '孤立译文'},
    }));
    assert.throws(() => verify({metaDir: root}), /CLOUD_SDK_TRANSLATION_UNKNOWN_KEY/);
    fs.rmSync(path.join(i18n, 'ja-JP.json'));
    fs.writeFileSync(path.join(i18n, 'zh-CN.provenance.json'), JSON.stringify({
      schemaVersion: '1.0',
      locale: 'zh-CN',
      entries: {'summary:/cloud-sdk': {sourceHash: 'not-a-hash', provenance: 'reviewed'}},
    }));
    assert.throws(() => verify({metaDir: root}), /CLOUD_SDK_TRANSLATION_PROVENANCE_INVALID/);
    fs.rmSync(path.join(i18n, 'zh-CN.provenance.json'));
    fs.writeFileSync(path.join(i18n, 'en.provenance.json'), JSON.stringify({
      schemaVersion: '1.0',
      locale: 'en',
      entries: {'summary:/cloud-sdk/services/invented': {provenance: 'agent_proposed'}},
    }));
    assert.throws(() => verify({metaDir: root}), /CLOUD_SDK_EN_PROVENANCE_UNKNOWN_KEY/);
  } finally {
    fs.rmSync(root, {recursive: true, force: true});
  }
});
