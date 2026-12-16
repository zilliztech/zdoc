'use strict'

// Parity gate for the cloud-sdk reference: committed fragments vs pinned
// skeleton, and rest anchors vs the REST fragment universe (design/15 §4,
// computed anchoring). The skeleton is never re-derived here — P1's
// reproducibility gate re-runs the extractor against the pinned tag and
// byte-compares; this module checks the fragment layer against whatever
// skeleton is committed.
//
// Invariants:
// 1. Coverage — exactly one fragment per skeleton mount plus the landing;
//    every skeleton method appears in its mount's fragment in skeleton order,
//    nested sections in skeleton order. No fragment may invent a method.
// 2. Mechanical identity — signatureClass, generated, params, pagination,
//    iterVariant, returns and the http triple must deep-equal the skeleton.
//    Summaries are narrative and exempt.
// 3. Computed rest anchors — a fragment method with an http triple whose
//    (method, path) exists in the REST fragment universe MUST carry a
//    restAnchor naming the fragment that carries the pair; a restAnchor for
//    a pair outside the universe fails (anchors are never hand-invented);
//    SDK operations with no REST counterpart (the whole Region face, the
//    spec-dispatch milvus_rest methods) record null and are fine.
// 4. Metadata identity — plane / clientClass / generated per mount.

const fs = require('node:fs')
const path = require('node:path')

const {loadPages} = require('./cloudSdkFragments')

const REST_META_RELATIVE = 'packages/docs-tooling/src/reference/rest/meta/openapi'
const HTTP_METHODS = ['get', 'post', 'put', 'patch', 'delete', 'head', 'options']

function restUniverse(restMetaDir) {
  const universe = new Map()
  if (!fs.existsSync(restMetaDir)) {
    throw new Error(`CLOUD_SDK_PARITY_REST_META_MISSING: ${restMetaDir}`)
  }
  for (const name of fs.readdirSync(restMetaDir).sort()) {
    if (!name.endsWith('.json')) continue
    const document = JSON.parse(fs.readFileSync(path.join(restMetaDir, name), 'utf8'))
    for (const [route, item] of Object.entries(document.paths ?? {})) {
      for (const method of HTTP_METHODS) {
        if (item[method]) {
          const key = `${method.toUpperCase()} ${route}`
          if (universe.has(key)) {
            throw new Error(`CLOUD_SDK_PARITY_REST_DUPLICATE: ${key} (${universe.get(key)} and ${name})`)
          }
          universe.set(key, name)
        }
      }
    }
  }
  return universe
}

function mechanicalMethod(method) {
  // Narrative and anchor fields are excluded; anchors are checked by the
  // computed-anchor rules below, never by deep equality.
  const {summary, restAnchor, ...mechanical} = method
  return mechanical
}

function skeletonMethodKey(method) {
  return `${method.signature_class}.${method.name}`
}

function fragmentMethodKey(method) {
  return `${method.signatureClass}.${method.name}`
}

function verify({metaDir = path.join(__dirname, 'meta'), skeletonPath, restMetaDir} = {}) {
  const meta = metaDir
  const skeleton = skeletonPath
    ? JSON.parse(fs.readFileSync(skeletonPath, 'utf8'))
    : JSON.parse(fs.readFileSync(path.join(meta, 'upstream', 'cloud-sdk-upstream-skeleton.json'), 'utf8'))
  const restDirectory = restMetaDir ?? path.join(__dirname, '..', '..', '..', '..', '..', REST_META_RELATIVE)
  const universe = restUniverse(restDirectory)

  const {pages, byMount} = loadPages(meta)
  const landing = pages.find(page => page.kind === 'landing')
  if (!landing) throw new Error('CLOUD_SDK_PARITY_LANDING_MISSING')

  // Root mounts own fragments; nested mounts are sections of their parent
  // page (checked per page below).
  // One nesting level (root + sub-clients) is the modeled shape; deeper
  // trees would escape the section equality checks below, so they fail here
  // until the page model grows a section tree.
  const deep = skeleton.services.filter(service => (service.mount.match(/\./g) ?? []).length > 1).map(service => service.mount)
  if (deep.length > 0) {
    throw new Error(`CLOUD_SDK_PARITY_NESTING: nested sub-client mounts deeper than one level are not modeled: ${deep.join(', ')}`)
  }

  const skeletonRootMounts = skeleton.services.filter(service => service.root).map(service => service.mount)
  const fragmentServiceMounts = pages.filter(page => page.kind === 'service').map(page => page.mount)
  const missing = skeletonRootMounts.filter(mount => !byMount.has(mount))
  if (missing.length > 0) {
    throw new Error(`CLOUD_SDK_PARITY_COVERAGE: missing fragments for [${missing.join(', ')}]`)
  }
  const invented = fragmentServiceMounts.filter(mount => !skeletonRootMounts.includes(mount))
  if (invented.length > 0) {
    throw new Error(`CLOUD_SDK_PARITY_COVERAGE: fragments without skeleton mounts [${invented.join(', ')}]`)
  }

  let methods = 0
  let anchored = 0
  for (const service of skeleton.services) {
    const page = byMount.get(service.mount)
    if (!page) {
      // Nested mount — validated as a section of its parent below.
      continue
    }
    if (page.kind !== 'service') throw new Error(`CLOUD_SDK_PARITY_MOUNT_KIND: ${service.mount}`)
    if (page.clientClass !== service.client_class) {
      throw new Error(`CLOUD_SDK_PARITY_METADATA: ${service.mount}: clientClass ${page.clientClass} != ${service.client_class}`)
    }
    if (page.plane !== service.plane) {
      throw new Error(`CLOUD_SDK_PARITY_METADATA: ${service.mount}: plane ${page.plane} != ${service.plane}`)
    }
    const expectedSections = [service.mount, ...service.nested]
    const fragmentSections = page.sections.map(section => section.mount)
    if (JSON.stringify(fragmentSections) !== JSON.stringify(expectedSections)) {
      throw new Error(`CLOUD_SDK_PARITY_SECTIONS: ${service.mount}: [${fragmentSections.join(', ')}] != [${expectedSections.join(', ')}]`)
    }
    const expectedBySection = new Map([[service.mount, service]])
    for (const child of skeleton.services.filter(candidate => service.nested.includes(candidate.mount))) {
      expectedBySection.set(child.mount, child)
    }
    for (const section of page.sections) {
      const expectedService = expectedBySection.get(section.mount)
      if (!expectedService) throw new Error(`CLOUD_SDK_PARITY_SECTIONS: ${service.mount}: no skeleton service for section ${section.mount}`)
      const expected = expectedService.methods
      if (section.clientClass !== expectedService.client_class || section.generated !== expectedService.generated) {
        throw new Error(`CLOUD_SDK_PARITY_METADATA: ${section.mount}: section metadata differs from skeleton`)
      }
      if (section.methods.length !== expected.length) {
        throw new Error(
          `CLOUD_SDK_PARITY_METHODS: ${section.mount}: ${section.methods.length} methods != skeleton ${expected.length}`,
        )
      }
      for (let index = 0; index < expected.length; index += 1) {
        const skeletonMethod = expected[index]
        const fragmentMethod = section.methods[index]
        const expectedKey = skeletonMethodKey(skeletonMethod)
        const fragmentKey = fragmentMethodKey(fragmentMethod)
        if (fragmentKey !== expectedKey) {
          throw new Error(`CLOUD_SDK_PARITY_ORDER: ${section.mount}: ${fragmentKey} != skeleton ${expectedKey} at #${index}`)
        }
        const actual = mechanicalMethod(fragmentMethod)
        const wanted = {
          name: skeletonMethod.name,
          signatureClass: skeletonMethod.signature_class,
          generated: skeletonMethod.generated,
          http: skeletonMethod.http,
          params: skeletonMethod.params,
          pagination: skeletonMethod.pagination,
          iterVariant: skeletonMethod.iter_variant,
          returns: skeletonMethod.returns,
        }
        if (JSON.stringify(actual) !== JSON.stringify(wanted)) {
          throw new Error(`CLOUD_SDK_PARITY_MISMATCH: ${section.mount}.${fragmentMethod.name} differs from skeleton`)
        }
        methods += 1
        if (fragmentMethod.http) {
          const key = `${fragmentMethod.http.method} ${fragmentMethod.http.path}`
          const restFile = universe.get(key)
          if (restFile && !fragmentMethod.restAnchor) {
            throw new Error(`CLOUD_SDK_PARITY_ANCHOR_MISSING: ${section.mount}.${fragmentMethod.name}: ${key} exists in ${restFile}`)
          }
          if (fragmentMethod.restAnchor) {
            if (!restFile) {
              throw new Error(`CLOUD_SDK_PARITY_ANCHOR_UNKNOWN: ${section.mount}.${fragmentMethod.name}: ${key} is not in the REST fragment universe`)
            }
            if (
              fragmentMethod.restAnchor.method !== fragmentMethod.http.method ||
              fragmentMethod.restAnchor.path !== fragmentMethod.http.path ||
              fragmentMethod.restAnchor.fragment !== `${REST_META_RELATIVE}/${restFile}`
            ) {
              throw new Error(`CLOUD_SDK_PARITY_ANCHOR_MISMATCH: ${section.mount}.${fragmentMethod.name}`)
            }
            anchored += 1
          }
        } else if (fragmentMethod.restAnchor) {
          throw new Error(`CLOUD_SDK_PARITY_ANCHOR_UNKNOWN: ${section.mount}.${fragmentMethod.name}: no http triple but a restAnchor`)
        }
      }
    }
  }

  return {pages: pages.length, services: skeleton.services.length, methods, anchored, restOps: universe.size}
}

module.exports = {verify, restUniverse, REST_META_RELATIVE}
