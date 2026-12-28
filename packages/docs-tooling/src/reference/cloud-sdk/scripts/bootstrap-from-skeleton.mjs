#!/usr/bin/env node
'use strict'

// Bootstrap the cloud-sdk meta/ tree from a pinned skeleton (P0 and refresh
// absorption, design/15 §6). Reads the extractor's skeleton JSON, computes
// the rest anchors against the REST fragment universe, and writes:
//
//   meta/landing.json
//   meta/services/<mount-path>.json                     — one hub page per
//     client, root or nested (the pymilvus class-page analog; <mount-path>
//     is the dotted mount with dots turned into slashes)
//   meta/services/<mount-path>/<method>.json            — one method page per
//     skeleton method (the pymilvus method-page analog)
//   meta/categories.json
//   meta/fragment-inventory.json
//   meta/upstream/cloud-sdk-upstream-skeleton.json
//   meta/upstream/cloud-sdk-upstream-lock.json
//
// The bootstrap is mechanical: summaries are seeded from the first docstring
// line (falling back to the method name) and are the layer reviewers curate
// in place — re-running the bootstrap overwrites curated summaries, so a
// refresh absorption must diff the summary layer the way the Terraform lane
// reconciles descriptions (design/13 §4.3.4); the refresh lane
// (upstream/cloudSdkUpstreamRefresh.js) mirrors the narrative layer back after
// calling this. Parameter descriptions are seeded from
// cloudSdkParamDescriptions.js (the upstream docstrings carry no structured
// parameter documentation); reviewers then curate the wording in the
// fragments, and parity exempts `description`. The bootstrap never stamps
// anything it does not derive:
// nextChannel comes from the bootstrap argument (a hand re-run decides the
// gate); the refresh lane passes the manual's landing gate and then mirrors
// each page's committed gate back, so a pin bump never flips a channel.
//
// Usage:
//   node scripts/bootstrap-from-skeleton.mjs \
//     --skeleton /path/to/skeleton.json \
//     --rest-meta packages/docs-tooling/src/reference/rest/meta/openapi \
//     --verified-at 2026-12-16T00:00:00.000Z \
//     [--out packages/docs-tooling/src/reference/cloud-sdk/meta] \
//     [--next-channel include]
//
// The module exports bootstrapFromSkeleton for the refresh lane; the CLI runs
// only when the file is executed directly.

import fs from 'node:fs'
import path from 'node:path'
import {createRequire} from 'node:module'
import {fileURLToPath, pathToFileURL} from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const laneRoot = path.resolve(HERE, '..')
const require = createRequire(import.meta.url)

const {restUniverse, REST_META_RELATIVE} = require(path.join(laneRoot, 'cloudSdkParity.js'))
const {LOCALE_ROOTS, assertInventoryShape, docstringBody, mountPath, normalizeInlineCode} = require(path.join(laneRoot, 'cloudSdkFragments.js'))
const {defaultMethodExample} = require(path.join(laneRoot, 'cloudSdkExamples.js'))
const {defaultParamDescription} = require(path.join(laneRoot, 'cloudSdkParamDescriptions.js'))

const PLANE_ORDER = {global: 0, region: 1, data: 2}
const CATEGORIES = Object.freeze({
  schemaVersion: '1.0',
  landing: {
    documentId: 'cloud-sdk/index',
    labels: {en: 'Zilliz SDK (Python)', 'zh-CN': 'Zilliz SDK (Python)'},
  },
  categories: [
    {dir: 'global-plane', labels: {en: 'Global Control Plane', 'zh-CN': '全局控制面'}},
    {dir: 'region-plane', labels: {en: 'Region Control Plane', 'zh-CN': '区域控制面'}},
    {dir: 'data-plane', labels: {en: 'Data Plane', 'zh-CN': '数据面'}},
  ],
})

const LANDING_SUMMARY = 'ZillizCloudClient reference for the zilliz-sdk Python package: install the package, construct the client, and locate every service client across the global control plane, the region control plane and the data plane.'

function fail(message) {
  throw new Error(`CLOUD_SDK_BOOTSTRAP: ${message}`)
}

function parseArgs(argv) {
  const args = {out: path.join(laneRoot, 'meta'), nextChannel: 'include'}
  for (let index = 0; index < argv.length; index += 2) {
    const flag = argv[index]
    const value = argv[index + 1]
    if (flag === '--skeleton') args.skeleton = value
    else if (flag === '--rest-meta') args.restMeta = value
    else if (flag === '--verified-at') args.verifiedAt = value
    else if (flag === '--out') args.out = value
    else if (flag === '--next-channel') args.nextChannel = value
    else fail(`unknown argument ${flag}`)
  }
  return validateOptions(args)
}

function validateOptions(args) {
  if (!args.skeleton) fail('--skeleton is required')
  if (!args.restMeta) fail('--rest-meta is required (repo-relative openapi fragment directory)')
  if (!args.verifiedAt) fail('--verified-at is required (canonical ISO timestamp)')
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(args.verifiedAt)) {
    fail(`--verified-at must be a canonical ISO timestamp, got ${args.verifiedAt}`)
  }
  if (args.nextChannel !== 'include' && args.nextChannel !== 'none') {
    fail(`--next-channel must be include or none, got ${args.nextChannel}`)
  }
  return args
}

function firstDocLine(docstring, fallback) {
  if (!docstring) return fallback
  const line = docstring.split('\n').map(candidate => candidate.trim()).find(candidate => candidate !== '')
  return normalizeInlineCode(line) || fallback
}

function humanize(name) {
  return name.replace(/_/g, ' ')
}

function buildMethodPage(service, skeletonMethod, universe, order, gate) {
  let restAnchor = null
  if (skeletonMethod.http) {
    const key = `${skeletonMethod.http.method} ${skeletonMethod.http.path}`
    const restFile = universe.get(key)
    if (restFile) {
      restAnchor = {
        fragment: `${REST_META_RELATIVE}/${restFile}`,
        method: skeletonMethod.http.method,
        path: skeletonMethod.http.path,
      }
    }
  }
  const clientPath = mountPath(service.mount)
  return {
    schemaVersion: '1.0',
    kind: 'method',
    mount: service.mount,
    name: skeletonMethod.name,
    file: `services/${clientPath}/${skeletonMethod.name}.md`,
    slug: `/cloud-sdk/services/${clientPath}/${skeletonMethod.name}`,
    title: skeletonMethod.name,
    order,
    clientClass: service.client_class,
    summary: firstDocLine(skeletonMethod.docstring, humanize(skeletonMethod.name)),
    docstring: docstringBody(skeletonMethod.docstring),
    ...(gate ? {nextChannel: gate} : {}),
    example: defaultMethodExample({
      mount: service.mount,
      name: skeletonMethod.name,
      params: skeletonMethod.params,
      returns: skeletonMethod.returns,
      iterVariant: skeletonMethod.iter_variant,
    }),
    signatureClass: skeletonMethod.signature_class,
    generated: skeletonMethod.generated,
    http: skeletonMethod.http,
    restAnchor,
    // Key order mirrors the extractor byte-for-byte so parity can compare
    // serialized JSON directly. Visible parameters also carry a seeded
    // `description`; parity strips that curated field before comparing.
    params: skeletonMethod.params.map(param => {
      const copy = {
        name: param.name,
        variadic: param.variadic,
        annotation: param.annotation,
        default: param.default,
      }
      if (!copy.variadic) copy.required = param.required
      copy.plumbing = param.plumbing
      const description = defaultParamDescription({
        mount: service.mount,
        name: skeletonMethod.name,
        param: copy,
      })
      if (description) copy.description = description
      return copy
    }),
    pagination: skeletonMethod.pagination,
    iterVariant: skeletonMethod.iter_variant,
    returns: skeletonMethod.returns,
  }
}

// Writes the whole meta/ tree for one skeleton. `nextChannel` is the gate the
// bootstrap stamps on every page ('include' stages the whole manual on the
// NEXT release channel, 'none' stamps nothing).
export function bootstrapFromSkeleton(options) {
  const args = validateOptions({out: path.join(laneRoot, 'meta'), nextChannel: 'include', ...options})
  const skeleton = JSON.parse(fs.readFileSync(args.skeleton, 'utf8'))
  const universe = restUniverse(path.resolve(args.restMeta))

  const methodsByMount = new Map(skeleton.services.map(service => [service.mount, service.methods]))

  const services = [...skeleton.services].sort(
    (left, right) => PLANE_ORDER[left.plane] - PLANE_ORDER[right.plane] || left.mount.localeCompare(right.mount, 'en'),
  )
  const out = path.resolve(args.out)
  fs.rmSync(path.join(out, 'services'), {recursive: true, force: true})
  fs.mkdirSync(path.join(out, 'services'), {recursive: true})
  fs.mkdirSync(path.join(out, 'upstream'), {recursive: true})

  const pages = []
  let order = 1
  const landingChannel = args.nextChannel === 'include' ? 'include' : undefined
  const landing = {
    schemaVersion: '1.0',
    kind: 'landing',
    mount: 'index',
    file: 'index.md',
    slug: '/cloud-sdk',
    title: 'Zilliz SDK (Python)',
    order: 0,
    plane: 'global',
    clientClass: 'ZillizCloudClient',
    summary: LANDING_SUMMARY,
    ...(landingChannel ? {nextChannel: landingChannel} : {}),
  }
  fs.writeFileSync(path.join(out, 'landing.json'), `${JSON.stringify(landing, null, 2)}\n`)
  pages.push({
    filePath: 'index.md',
    kind: 'landing',
    mount: 'index',
    slug: '/cloud-sdk',
    fragment: 'landing.json',
    order: 0,
  })

  for (const service of services) {
    const parentMount = service.mount.includes('.') ? service.mount.split('.').slice(0, -1).join('.') : null
    if (parentMount && !methodsByMount.has(parentMount)) {
      fail(`nested mount ${service.mount} has no parent fragment ${parentMount}`)
    }
  }

  // Every client — root or nested — gets a hub page followed by its method
  // pages (alphabetical), walking the client tree parent-first so a client's
  // whole block stays contiguous in the sidebar order.
  const servicesByMount = new Map(skeleton.services.map(service => [service.mount, service]))
  const writeFragment = relative => {
    const target = path.join(out, relative)
    fs.mkdirSync(path.dirname(target), {recursive: true})
    return target
  }
  const emitClient = service => {
    const clientPath = mountPath(service.mount)
    const hub = {
      schemaVersion: '1.0',
      kind: 'service',
      mount: service.mount,
      file: `services/${clientPath}.md`,
      slug: `/cloud-sdk/services/${clientPath}`,
      title: service.mount.split('.').pop(),
      order,
      plane: service.plane,
      clientClass: service.client_class,
      module: service.module,
      summary: firstDocLine(
        service.docstring,
        `${humanize(service.mount)} client (${service.client_class}) on the ${service.plane} plane.`,
      ),
      ...(landingChannel ? {nextChannel: landingChannel} : {}),
    }
    fs.writeFileSync(writeFragment(hub.file.replace(/\.md$/, '.json')), `${JSON.stringify(hub, null, 2)}\n`)
    pages.push({
      filePath: hub.file,
      kind: 'service',
      mount: service.mount,
      slug: hub.slug,
      fragment: hub.file.replace(/\.md$/, '.json'),
      order,
    })
    order += 1
    for (const method of [...service.methods].sort((left, right) => left.name.localeCompare(right.name, 'en'))) {
      const methodPage = buildMethodPage(service, method, universe, order, landingChannel)
      fs.writeFileSync(writeFragment(methodPage.file.replace(/\.md$/, '.json')), `${JSON.stringify(methodPage, null, 2)}\n`)
      pages.push({
        filePath: methodPage.file,
        kind: 'method',
        mount: methodPage.mount,
        slug: methodPage.slug,
        fragment: methodPage.file.replace(/\.md$/, '.json'),
        order,
      })
      order += 1
    }
    for (const childMount of [...service.nested].sort((left, right) => left.localeCompare(right, 'en'))) {
      const child = servicesByMount.get(childMount)
      if (!child) fail(`${service.mount} lists nested client ${childMount}, which the skeleton does not define`)
      emitClient(child)
    }
  }
  for (const service of services.filter(candidate => candidate.root)) {
    emitClient(service)
  }

  fs.writeFileSync(path.join(out, 'categories.json'), `${JSON.stringify(CATEGORIES, null, 2)}\n`)

  const inventory = {
    schemaVersion: '1.0',
    pageCount: pages.length,
    locales: Object.fromEntries(Object.entries(LOCALE_ROOTS).map(([locale, root]) => [locale, {root}])),
    pages,
  }
  assertInventoryShape(inventory)
  fs.writeFileSync(path.join(out, 'fragment-inventory.json'), `${JSON.stringify(inventory, null, 2)}\n`)

  // Shared markdown fragments are curated inputs, not derived from the
  // skeleton. A staging directory starts empty, so copy the committed
  // fragments unless this run is rewriting the committed meta tree itself.
  const committedFragments = path.join(laneRoot, 'meta', 'fragments')
  const outFragments = path.join(out, 'fragments')
  if (fs.existsSync(committedFragments) && path.resolve(out) !== path.resolve(path.join(laneRoot, 'meta'))) {
    fs.cpSync(committedFragments, outFragments, {recursive: true})
  }

  const skeletonOut = path.join(out, 'upstream', 'cloud-sdk-upstream-skeleton.json')
  fs.copyFileSync(args.skeleton, skeletonOut)

  const lock = {
    schemaVersion: '1.0',
    source: {
      id: 'zilliz-sdk',
      repository: 'zilliztech/zilliz-cloud',
      path: 'vdc/zilliz-cloud-sdk',
      package: 'zilliz-sdk',
      release: {version: skeleton.source.version, tag: skeleton.source.tag},
      pin: {commit: skeleton.source.commit},
      trackedRef: skeleton.source.tag,
      lastVerifiedAt: args.verifiedAt,
      provenance: {kind: 'release-tag', ref: `zilliztech/zilliz-cloud/releases/tag/${skeleton.source.tag}`},
    },
  }
  const lockOut = path.join(out, 'upstream', 'cloud-sdk-upstream-lock.json')
  fs.writeFileSync(lockOut, `${JSON.stringify(lock, null, 2)}\n`)

  const counts = {pages: pages.length, services: skeleton.services.length}
  for (const page of pages.filter(candidate => candidate.kind === 'method')) {
    const fragment = JSON.parse(fs.readFileSync(path.join(out, page.fragment), 'utf8'))
    counts.methods = (counts.methods ?? 0) + 1
    if (fragment.restAnchor) counts.anchored = (counts.anchored ?? 0) + 1
  }
  counts.hubs = pages.filter(candidate => candidate.kind === 'service').length
  return {
    out,
    counts,
    pages,
    inventory,
    skeleton: {path: skeletonOut, ...skeleton.source},
    lock: {path: lockOut, ...lock},
  }
}

function main() {
  const {out, counts} = bootstrapFromSkeleton(parseArgs(process.argv.slice(2)))
  console.log(JSON.stringify(counts))
  console.log(`bootstrap written: ${out}`)
}

const executedDirectly = Boolean(process.argv[1]) && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
if (executedDirectly) {
  main()
}
