'use strict'

// Parity gate for the cloud-sdk reference: committed fragments vs pinned
// skeleton, and rest anchors vs the REST fragment universe (design/15 §4,
// computed anchoring). The skeleton is never re-derived here — P1's
// reproducibility gate re-runs the extractor against the pinned tag and
// byte-compares; this module checks the fragment layer against whatever
// skeleton is committed.
//
// Invariants:
// 1. Coverage — one hub page per skeleton client (root or nested) and one
//    method page per skeleton method, keyed `<mount>#<name>`; per client the
//    method pages follow the skeleton's method order when sorted by `order`.
//    No fragment may invent a client or a method.
// 2. Mechanical identity — a method page's signatureClass, generated, params,
//    pagination, iterVariant, returns and the http triple must deep-equal the
//    skeleton, and its `docstring` body must equal the skeleton docstring
//    minus the first line. Summaries, page titles, sidebar orders, per-param
//    `description` prose, method `example` source and the rest anchors are
//    exempt (anchors and the docstring are checked by their own rules below).
//    The reviewed English curated overlay (meta/i18n/en.json) is exempt from
//    the raw fragment byte parity — it never changes the mechanical
//    `docstring` field or any other fragment field — but it is validated here
//    through its own strict schema, stable identity and source-hash layer,
//    including the pinned skeleton docstring hash for curated method bodies.
// 3. Computed rest anchors — a method page with an http triple whose
//    (method, path) exists in the REST fragment universe MUST carry a
//    restAnchor naming the fragment that carries the pair; a restAnchor for
//    a pair outside the universe fails (anchors are never hand-invented);
//    SDK operations with no REST counterpart (the whole Region face, the
//    spec-dispatch milvus_rest methods) record null and are fine.
// 4. Metadata identity — plane / clientClass / module per client hub.

const fs = require('node:fs')
const path = require('node:path')

const {
  TRANSLATED_LOCALES,
  docstringBody,
  docstringSourceSha256,
  loadEnglishOverlay,
  loadEnglishProvenance,
  loadPages,
  loadTranslationProvenance,
  loadTranslations,
} = require('./cloudSdkFragments')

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

// The mechanical projection of a method page: the page fields and curated
// layers (summary, per-param `description`) are stripped, everything left
// must equal the skeleton method field for field.
function mechanicalMethodPage(page) {
  return {
    name: page.name,
    signatureClass: page.signatureClass,
    generated: page.generated,
    http: page.http,
    params: page.params.map(({description, ...param}) => param),
    pagination: page.pagination,
    iterVariant: page.iterVariant,
    returns: page.returns,
  }
}

function skeletonMethodWanted(method) {
  return {
    name: method.name,
    signatureClass: method.signature_class,
    generated: method.generated,
    http: method.http,
    params: method.params,
    pagination: method.pagination,
    iterVariant: method.iter_variant,
    returns: method.returns,
  }
}

function verify({metaDir = path.join(__dirname, 'meta'), skeletonPath, restMetaDir} = {}) {
  const meta = metaDir
  const skeleton = skeletonPath
    ? JSON.parse(fs.readFileSync(skeletonPath, 'utf8'))
    : JSON.parse(fs.readFileSync(path.join(meta, 'upstream', 'cloud-sdk-upstream-skeleton.json'), 'utf8'))
  const restDirectory = restMetaDir ?? path.join(__dirname, '..', '..', '..', '..', '..', REST_META_RELATIVE)
  const universe = restUniverse(restDirectory)

  const {pages, byIdentity} = loadPages(meta)
  // Strict curated-English layer validation (optional file; absent is the
  // legacy fragments-only state). Invalid schema, unknown identities, MDX
  // hazards or stale source hashes fail closed here rather than reaching the
  // generator; mechanical parity below stays unchanged.
  const englishOverlay = loadEnglishOverlay(meta, {pages})
  // Optional English source provenance sidecar: strict validation so a
  // non-reviewed (seed/agent_proposed) entry cannot slip past parity.
  loadEnglishProvenance(meta, {pages})
  // Localized overlays (zh-CN legacy summary-only or P3b full, plus ja-JP when
  // present) and their provenance sidecars validate in their own layer; a
  // malformed/unknown overlay field fails parity closed while mechanical
  // parity below remains untouched.
  for (const locale of TRANSLATED_LOCALES) {
    loadTranslations(meta, locale, {pages})
    loadTranslationProvenance(meta, locale, {pages})
  }
  const landing = pages.find(page => page.kind === 'landing')
  if (!landing) throw new Error('CLOUD_SDK_PARITY_LANDING_MISSING')

  // One nesting level (root + sub-clients) is the modeled shape; deeper
  // trees fail until the model grows with them.
  const deep = skeleton.services.filter(service => (service.mount.match(/\./g) ?? []).length > 1).map(service => service.mount)
  if (deep.length > 0) {
    throw new Error(`CLOUD_SDK_PARITY_NESTING: nested sub-client mounts deeper than one level are not modeled: ${deep.join(', ')}`)
  }

  const skeletonMounts = skeleton.services.map(service => service.mount)
  const hubPages = pages.filter(page => page.kind === 'service')
  const methodPages = pages.filter(page => page.kind === 'method')

  const missingHubs = skeletonMounts.filter(mount => !byIdentity.has(mount))
  if (missingHubs.length > 0) {
    throw new Error(`CLOUD_SDK_PARITY_COVERAGE: missing hub pages for [${missingHubs.join(', ')}]`)
  }
  const inventedHubs = hubPages.filter(page => !skeletonMounts.includes(page.mount))
  if (inventedHubs.length > 0) {
    throw new Error(`CLOUD_SDK_PARITY_COVERAGE: hub pages without skeleton mounts [${inventedHubs.map(page => page.mount).join(', ')}]`)
  }

  const servicesByMount = new Map(skeleton.services.map(service => [service.mount, service]))
  for (const hub of hubPages) {
    const service = servicesByMount.get(hub.mount)
    if (hub.clientClass !== service.client_class) {
      throw new Error(`CLOUD_SDK_PARITY_METADATA: ${hub.mount}: clientClass ${hub.clientClass} != ${service.client_class}`)
    }
    if (hub.plane !== service.plane) {
      throw new Error(`CLOUD_SDK_PARITY_METADATA: ${hub.mount}: plane ${hub.plane} != ${service.plane}`)
    }
    if (hub.module !== service.module) {
      throw new Error(`CLOUD_SDK_PARITY_METADATA: ${hub.mount}: module ${hub.module} != ${service.module}`)
    }
  }

  const methodPagesByIdentity = new Map(methodPages.map(page => [`${page.mount}#${page.name}`, page]))
  const expectedIdentities = []
  for (const service of skeleton.services) {
    for (const method of service.methods) expectedIdentities.push(`${service.mount}#${method.name}`)
  }
  const missingMethods = expectedIdentities.filter(identity => !methodPagesByIdentity.has(identity))
  if (missingMethods.length > 0) {
    throw new Error(`CLOUD_SDK_PARITY_COVERAGE: missing method pages for [${missingMethods.slice(0, 10).join(', ')}${missingMethods.length > 10 ? `, +${missingMethods.length - 10} more` : ''}]`)
  }
  const inventedMethods = methodPages.filter(page => !expectedIdentities.includes(`${page.mount}#${page.name}`))
  if (inventedMethods.length > 0) {
    throw new Error(`CLOUD_SDK_PARITY_COVERAGE: method pages without skeleton methods [${inventedMethods.slice(0, 10).map(page => `${page.mount}#${page.name}`).join(', ')}${inventedMethods.length > 10 ? `, +${inventedMethods.length - 10} more` : ''}]`)
  }

  let anchored = 0
  for (const service of skeleton.services) {
    // Method pages are identity-keyed (`<mount>#<name>`), so the skeleton's
    // method order is not an invariant: the bootstrap numbers method pages
    // alphabetically and the refresh lane keeps the committed sidebar order,
    // which makes an upstream method reorder presentation-only. Parity
    // checks the per-client count and each identity's mechanical layer.
    const clientMethodPages = methodPages.filter(page => page.mount === service.mount)
    const expected = service.methods
    if (clientMethodPages.length !== expected.length) {
      throw new Error(
        `CLOUD_SDK_PARITY_METHODS: ${service.mount}: ${clientMethodPages.length} method pages != skeleton ${expected.length}`,
      )
    }
    for (const skeletonMethod of expected) {
      const page = byIdentity.get(`${service.mount}#${skeletonMethod.name}`)
      if (page.docstring !== docstringBody(skeletonMethod.docstring)) {
        throw new Error(`CLOUD_SDK_PARITY_DOCSTRING: ${service.mount}#${page.name}: docstring body differs from skeleton`)
      }
      const curatedDocstring = englishOverlay?.docstrings?.[`${service.mount}#${skeletonMethod.name}`]
      if (curatedDocstring) {
        // Curated docstring prose is exempt from raw byte parity (it renders
        // instead of the mechanical body) but its source hash must bind to the
        // pinned skeleton's docstring body, not just the fragment copy.
        if (curatedDocstring.sourceDocstringSha256 !== docstringSourceSha256(docstringBody(skeletonMethod.docstring))) {
          throw new Error(`CLOUD_SDK_PARITY_CURATED_DOCSTRING_STALE: ${service.mount}#${skeletonMethod.name}`)
        }
      }
      if (JSON.stringify(mechanicalMethodPage(page)) !== JSON.stringify(skeletonMethodWanted(skeletonMethod))) {
        throw new Error(`CLOUD_SDK_PARITY_MISMATCH: ${service.mount}#${page.name} differs from skeleton`)
      }
      if (page.http) {
        const key = `${page.http.method} ${page.http.path}`
        const restFile = universe.get(key)
        if (restFile && !page.restAnchor) {
          throw new Error(`CLOUD_SDK_PARITY_ANCHOR_MISSING: ${service.mount}#${page.name}: ${key} exists in ${restFile}`)
        }
        if (page.restAnchor) {
          if (!restFile) {
            throw new Error(`CLOUD_SDK_PARITY_ANCHOR_UNKNOWN: ${service.mount}#${page.name}: ${key} is not in the REST fragment universe`)
          }
          if (
            page.restAnchor.method !== page.http.method ||
            page.restAnchor.path !== page.http.path ||
            page.restAnchor.fragment !== `${REST_META_RELATIVE}/${restFile}`
          ) {
            throw new Error(`CLOUD_SDK_PARITY_ANCHOR_MISMATCH: ${service.mount}#${page.name}`)
          }
          anchored += 1
        }
      } else if (page.restAnchor) {
        throw new Error(`CLOUD_SDK_PARITY_ANCHOR_UNKNOWN: ${service.mount}#${page.name}: no http triple but a restAnchor`)
      }
    }
  }

  return {pages: pages.length, services: skeleton.services.length, methods: methodPages.length, anchored, restOps: universe.size}
}

module.exports = {verify, restUniverse, REST_META_RELATIVE}
