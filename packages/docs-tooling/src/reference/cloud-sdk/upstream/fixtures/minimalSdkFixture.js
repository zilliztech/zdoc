'use strict'

// Frozen minimal synthetic cloud-sdk metadata fixture (US-11 / PR-11).
//
// The upstream refresh, translation and generator suites exercise the real
// bootstrap, narrative mirror, parity, generator and agent code paths, but
// must not depend on the 495-page committed skeleton or on specific mounts
// that the current pinned release happens to carry. This fixture is a small
// synthetic SDK (`acl`, `clusters`, `notebooks`, `billing`, `milvus`, `alerts`,
// `models`) frozen under `minimal-sdk/`: the skeleton, a minimal REST OpenAPI
// universe, the bootstrap-generated meta tree and a complete reviewed zh-CN
// summary overlay. Refresh scenarios clone/mutate a temp copy of that tree.
//
// The fixture is deliberately offline and immutable. Tests that mutate meta
// copy it into a temporary directory first.

const fs = require('node:fs')
const path = require('node:path')

const FIXTURE_ROOT = path.join(__dirname, 'minimal-sdk')
const META_DIR = path.join(FIXTURE_ROOT, 'meta')
const REST_META_DIR = path.join(FIXTURE_ROOT, 'rest-meta', 'openapi')
const SKELETON_PATH = path.join(META_DIR, 'upstream', 'cloud-sdk-upstream-skeleton.json')
const LOCK_PATH = path.join(META_DIR, 'upstream', 'cloud-sdk-upstream-lock.json')
const DECISIONS_STORE_PATH = path.join(META_DIR, 'upstream', 'decisions.jsonl')

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'))
}

function readSkeleton() {
  return readJson(SKELETON_PATH)
}

function readLock() {
  return readJson(LOCK_PATH)
}

/** Copy the frozen fixture meta tree into a caller-owned temp directory. */
function copyMeta(destination) {
  fs.cpSync(META_DIR, destination, {recursive: true})
  return destination
}

module.exports = {
  DECISIONS_STORE_PATH,
  FIXTURE_ROOT,
  LOCK_PATH,
  META_DIR,
  REST_META_DIR,
  SKELETON_PATH,
  copyMeta,
  readJson,
  readLock,
  readSkeleton,
}
