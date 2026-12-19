const nunjucks = require("nunjucks")
const fs = require('node:fs')
const path = require('node:path')
const { resolveRefs } = require('./specLoader')
const { resolveIncludeSpans } = require('./includeSpans')
const { resolveBetaForTarget } = require('./betaTier')
const { compareReleaseTracks } = require('./releaseTrack')

const META_DIR = path.join(__dirname, 'meta')
const TEMPLATES_DIR = path.join(__dirname, 'templates')
const I18N_LOCALE = /^[a-z]{2}(?:-[A-Z]{2})?$/
const I18N_FIELDS = new Set([
  'content',
  'description',
  'enum',
  'example',
  'label',
  'name',
  'prompt',
  'summary',
  'title',
  'url',
])

// Runtime twin lives in packages/docs-ui/src/shared/components/RestSpecs/utils.js
// (AFTER_ENDPOINT_MARKER): RestSpecs splits an operation description here and
// renders the tail below the endpoint information block. The tooling/runtime
// boundary forbids importing that ESM module from this CommonJS file, so the
// two copies must stay identical; refGen.route-scope.test.js pins both.
const AFTER_ENDPOINT_MARKER = '<!-- zdoc:after-endpoint -->'

// Zilliz availability tier for one parameter/schema node (CUSTOM_ATTRIBUTES.md
// §1.14). The vocabulary mirrors availability/zillizPriors.js; absence means
// GA — fail-open like x-zilliz-cluster-types. refGen materializes the
// effective tier onto every parameter/schema-property node of zilliz v2
// pages so the RestSpecs runtime renders parameter badges without knowing
// about lifecycle evidence.
const AVAILABILITY_KEY = 'x-zilliz-availability'
// Authoring vocabulary accepted today. GA suppresses the derived badge and
// PUBLIC_PREVIEW renders the chip; the remaining release-notes tiers
// (PRIVATE_PREVIEW, ON_REQUEST, NOT_AVAILABLE) are reserved until their chip
// captions ship — RestSpecs renders unknown tiers as nothing, which would
// silently present a marked parameter as plain GA. §1.14 documents the full
// taxonomy; widen this set in the same change that adds the captions.
const AVAILABILITY_TIERS = new Set(['GA', 'PUBLIC_PREVIEW'])
// The track separating GA cluster behavior from the Milvus 3.0 public preview
// on Zilliz Cloud: nodes introduced at or after it badge as PUBLIC_PREVIEW
// unless an explicit mark overrides the derivation. Verified live by the
// availability suites (3.0.x surface absent from 2.6 GA clusters, present on
// 3.0 preview clusters — conformance/reports cross-track evidence).
const AVAILABILITY_DERIVATION_FLOOR = '3.0.x'

// Internal lifecycle evidence keys. They drive track projection and the
// availability derivation, but must not reach the public page payload: the
// integrated-spec lane strips every x-* key (integratedSpecBuilder
// stripInternalExtensions), and the MDX lane — which keeps the
// runtime-consumed extensions — drops exactly these three here.
const LIFECYCLE_KEYS = ['x-added-at', 'x-last-modified', 'x-deprecated-since']

const HTTP_METHODS = ['get', 'post', 'put', 'delete', 'patch']

const planeConfig = JSON.parse(fs.readFileSync(path.join(META_DIR, 'plane-config.json'), 'utf-8'))

const CONFIG = {
  dataPlaneKeywords: planeConfig.dataPlaneKeywords || {},
  controlPlaneKeywords: planeConfig.controlPlaneKeywords,
  betaDefaults: { v1: 'DEPRECATED', v2: 'FALSE' },
  betaOverrides: { extract: 'PRIVATE', merge: 'PRIVATE' },
  maxRefDepth: 20,
}

/** Map an x-next-channel value onto the release-channel vocabulary used by
 * the docs runtime (releaseChannel.ts). Returns null for unmarked content so
 * templates fall back to the CURRENT default. */
function resolveNextChannel(value) {
  if (value === 'include') return 'next'
  if (value === 'exclude') return 'retire-in-next'
  return null
}

/** Effective availability tier for one node: an explicit x-zilliz-availability
 * mark wins, then the lifecycle track derives PUBLIC_PREVIEW at/after the
 * derivation floor, else the node stays unmarked (GA by absence). A malformed
 * track value skips the derivation rather than throwing mid-write (after
 * earlier pages are already on disk) — the lifecycle evidence gate
 * (verify-rest-lifecycle-evidence.mjs) is the real format guard. */
function resolveAvailabilityTier(node) {
  const explicit = node?.[AVAILABILITY_KEY]
  if (typeof explicit === 'string') return explicit
  const addedAt = node?.['x-added-at']
  if (typeof addedAt !== 'string') return undefined
  try {
    if (compareReleaseTracks(addedAt, AVAILABILITY_DERIVATION_FLOOR) >= 0) {
      return 'PUBLIC_PREVIEW'
    }
  } catch {
    // REST_RELEASE_TRACK_INVALID — leave the node unmarked; the evidence
    // gate rejects malformed tracks before fragments can land.
  }
  return undefined
}

/** Transform one page-private operation tree into its public page payload.
 * Internal lifecycle evidence and raw availability input marks are removed
 * everywhere — they are authoring input, never payload. On qualifying pages
 * (zilliz v2, no page-level preview badge) the effective tier is
 * materialized onto the annotated surface: parameters[], requestBody, and
 * responses['200'] — the same surface the admonition overlay walks. */
function includesLang(entity, lang) {
  const includeLangs = entity?.['x-include-langs']
  if (!includeLangs) return true
  const langs = Array.isArray(includeLangs) ? includeLangs : [includeLangs]
  return langs.includes(lang)
}

/** Drop parameters, schema properties, and combinator branches whose
 * `x-include-langs` excludes the page language. Operation/tag filtering still
 * decides whether the page is generated; this walk keeps language-scoped
 * fields out of the MDX payload RestSpecs renders. */
function filterSpecByLang(value, lang) {
  if (Array.isArray(value)) {
    return value
      .filter(child => includesLang(child, lang))
      .map(child => filterSpecByLang(child, lang))
  }
  if (!value || typeof value !== 'object') return value

  const result = {}
  for (const [key, child] of Object.entries(value)) {
    if (key === 'properties' && child && typeof child === 'object' && !Array.isArray(child)) {
      result.properties = {}
      for (const [propertyName, propertySchema] of Object.entries(child)) {
        if (!includesLang(propertySchema, lang)) continue
        result.properties[propertyName] = filterSpecByLang(propertySchema, lang)
      }
      continue
    }
    result[key] = filterSpecByLang(child, lang)
  }

  if (Array.isArray(result.required) && result.properties && typeof result.properties === 'object' && !Array.isArray(result.properties)) {
    const retained = new Set(Object.keys(result.properties))
    result.required = result.required.filter(name => retained.has(name))
  }
  return result
}

function materializePageSpec(specification, applyTier) {
  const walk = (value, annotateSurface) => {
    if (Array.isArray(value)) return value.map((child) => walk(child, annotateSurface))
    if (!value || typeof value !== 'object') return value
    // Read the raw marks before they are stripped from the result.
    const tier = applyTier && annotateSurface ? resolveAvailabilityTier(value) : undefined
    const result = {}
    for (const [key, child] of Object.entries(value)) {
      if (LIFECYCLE_KEYS.includes(key) || key === AVAILABILITY_KEY) continue
      result[key] = walk(child, annotateSurface)
    }
    if (tier) result[AVAILABILITY_KEY] = tier
    return result
  }
  const result = {}
  for (const [key, child] of Object.entries(specification)) {
    if (LIFECYCLE_KEYS.includes(key) || key === AVAILABILITY_KEY) continue
    if (key === 'parameters') {
      result[key] = (child || []).map((param) => walk(param, true))
    } else if (key === 'requestBody') {
      result[key] = walk(child, true)
    } else if (key === 'responses' && child && typeof child === 'object' && !Array.isArray(child)) {
      // Only the documented success schema joins the annotated surface; other
      // statuses keep their content but carry neither tiers nor evidence.
      result[key] = {}
      for (const [code, response] of Object.entries(child)) {
        result[key][code] = walk(response, code === '200')
      }
    } else {
      result[key] = walk(child, false)
    }
  }
  return result
}

/** Fail-closed validation for the after-endpoint description marker. The
 * runtime only honors it on operation descriptions (including each operation
 * x-i18n description), so anywhere else it would ride along as invisible
 * markup. Each allowed site may carry the marker once and must have content
 * after it, otherwise the page silently loses its tail block. */
function validateAfterEndpointMarkerUsage(spec) {
  const checkAllowedSite = (text, jsonPath) => {
    const occurrences = text.split(AFTER_ENDPOINT_MARKER).length - 1
    if (occurrences > 1) {
      throw new Error(`Invalid after-endpoint marker at ${jsonPath}: expected at most one marker, found ${occurrences}`)
    }
    if (occurrences === 1 && !text.slice(text.indexOf(AFTER_ENDPOINT_MARKER) + AFTER_ENDPOINT_MARKER.length).trim()) {
      throw new Error(`Invalid after-endpoint marker at ${jsonPath}: no content after the marker`)
    }
  }
  const forbid = (value, jsonPath) => {
    if (typeof value === 'string') {
      if (value.includes(AFTER_ENDPOINT_MARKER)) {
        throw new Error(`Invalid after-endpoint marker at ${jsonPath}: only operation descriptions (and their x-i18n description fields) may carry the marker`)
      }
    } else if (Array.isArray(value)) {
      value.forEach((child, index) => forbid(child, `${jsonPath}[${index}]`))
    } else if (value && typeof value === 'object') {
      for (const [key, child] of Object.entries(value)) forbid(child, `${jsonPath}.${key}`)
    }
  }
  for (const [pathKey, methods] of Object.entries(spec.paths)) {
    for (const [method, operation] of Object.entries(methods)) {
      if (!HTTP_METHODS.includes(method) || !operation || typeof operation !== 'object') continue
      const operationPath = `$.paths["${pathKey}"].${method}`
      if (typeof operation.description === 'string') {
        checkAllowedSite(operation.description, `${operationPath}.description`)
      }
      const i18n = operation['x-i18n']
      if (i18n && typeof i18n === 'object' && !Array.isArray(i18n)) {
        for (const [locale, localized] of Object.entries(i18n)) {
          if (localized && typeof localized === 'object' && !Array.isArray(localized) && typeof localized.description === 'string') {
            checkAllowedSite(localized.description, `${operationPath}["x-i18n"].${locale}.description`)
          }
        }
      }
      const { description, 'x-i18n': operationI18n, ...siblings } = operation
      forbid(siblings, `${operationPath}`)
      if (operationI18n && typeof operationI18n === 'object' && !Array.isArray(operationI18n)) {
        for (const [locale, localized] of Object.entries(operationI18n)) {
          if (!(localized && typeof localized === 'object' && !Array.isArray(localized))) continue
          const { description: localizedDescription, ...localizedSiblings } = localized
          forbid(localizedSiblings, `${operationPath}["x-i18n"].${locale}`)
        }
      }
    }
  }
}

/** Placement and publication-scope rules for x-next-channel marks. The
 * runtime gate (RestSpecs isVisibleInChannel) only evaluates operations,
 * parameter entries, and values of a schema `properties` map — a mark
 * anywhere else (array items, anyOf/oneOf branches, component roots,
 * examples) would silently degrade to always-visible, which for staged
 * content means accidental publishing. Parameter/property-level staging is
 * additionally zilliz-publication-only: the shared-fragment milvus
 * regeneration lane strips internal x-* keys, so a staged field that reached
 * it would be republished there without the mark (fail-open). Requiring the
 * node or its operation to be zilliz-scoped keeps staged fields out of that
 * lane entirely. */
function validateNextChannelUsage(spec) {
  const isZillizScoped = (node) => {
    const targets = node?.['x-include-target']
    return Array.isArray(targets) && targets.includes('zilliz') && !targets.includes('milvus')
  }
  const check = (node, jsonPath, kind, operation) => {
    if (!node || typeof node !== 'object') return
    if (Array.isArray(node)) {
      node.forEach((child, index) => check(child, `${jsonPath}[${index}]`, kind, operation))
      return
    }
    if (Object.hasOwn(node, 'x-next-channel')) {
      if (kind !== 'operation' && kind !== 'parameter' && kind !== 'property') {
        throw new Error(`Invalid x-next-channel at ${jsonPath}: only operations, parameter entries, and schema properties (values of a "properties" map) may carry the mark`)
      }
      if (kind !== 'operation' && !isZillizScoped(node) && !isZillizScoped(operation)) {
        throw new Error(`Invalid x-next-channel at ${jsonPath}: parameter-level staging is zilliz-publication-only — scope the node or its operation with "x-include-target": ["zilliz"] so the shared milvus regeneration lane never receives it`)
      }
    }
    for (const [key, child] of Object.entries(node)) {
      if (key === 'properties' && child && typeof child === 'object' && !Array.isArray(child)) {
        for (const [propName, propNode] of Object.entries(child)) {
          check(propNode, `${jsonPath}.properties.${JSON.stringify(propName)}`, 'property', operation)
        }
      } else if (key === 'parameters' && (kind === 'operation' || kind === 'root')) {
        check(child, `${jsonPath}.parameters`, kind === 'operation' ? 'parameter' : 'parameter', operation)
      } else {
        check(child, `${jsonPath}.${key}`, 'other', operation)
      }
    }
  }
  for (const [pathKey, methods] of Object.entries(spec.paths || {})) {
    for (const [method, operation] of Object.entries(methods || {})) {
      if (!HTTP_METHODS.includes(method) || !operation || typeof operation !== 'object') continue
      check(operation, `$.paths["${pathKey}"].${method}`, 'operation', operation)
    }
  }
  for (const [tagIndex, tag] of (spec.tags || []).entries()) {
    check(tag, `$.tags[${tagIndex}]`, 'other', null)
  }
  for (const [schemaName, schema] of Object.entries(spec.components?.schemas || {})) {
    check(schema, `$.components.schemas.${JSON.stringify(schemaName)}`, 'other', null)
  }
  for (const [paramName, parameter] of Object.entries(spec.components?.parameters || {})) {
    check(parameter, `$.components.parameters.${JSON.stringify(paramName)}`, 'parameter', null)
  }
}

class refGen {
  constructor(options) {
    this.options = options
    this.options.parents = []
    this.routeRegistry = new Map()

    this.validateSpec(options.specifications)

    for (const x of Object.keys(this.options.specifications.tags)) {
      this.options.parents.push(this.options.specifications.tags[x].name)
    }

    this.descriptions = JSON.parse(fs.readFileSync(path.join(META_DIR, 'descriptions.json'), 'utf-8'))

    this.positions = { tags: {}, endpoints: {} }
    try {
      this.positions = JSON.parse(fs.readFileSync(path.join(META_DIR, 'positions.json'), 'utf-8'))
    } catch (err) {
      // Optional file — leave defaults empty
    }

    this.admonitions = {}
    try {
      this.admonitions = JSON.parse(fs.readFileSync(path.join(META_DIR, 'admonitions.json'), 'utf-8'))
    } catch (err) {
      // Optional file — leave defaults empty
    }
  }

  validateSpec(spec) {
    const validateExtensionFields = (value, jsonPath) => {
      if (!value || typeof value !== 'object') {
        return
      }
      if (Object.hasOwn(value, 'x-i18n')) {
        const i18n = value['x-i18n']
        if (!i18n || typeof i18n !== 'object' || Array.isArray(i18n)) {
          throw new Error(`Invalid x-i18n at ${jsonPath}["x-i18n"]: expected an object keyed by locale`)
        }
        for (const [locale, localized] of Object.entries(i18n)) {
          const localePath = `${jsonPath}["x-i18n"][${JSON.stringify(locale)}]`
          if (!I18N_LOCALE.test(locale)) {
            throw new Error(`Invalid x-i18n locale at ${localePath}: expected a language tag such as zh-CN`)
          }
          if (!localized || typeof localized !== 'object' || Array.isArray(localized)) {
            throw new Error(`Invalid x-i18n value at ${localePath}: expected an object of localized fields`)
          }
          for (const field of Object.keys(localized)) {
            if (!I18N_FIELDS.has(field)) {
              throw new Error(`Invalid x-i18n field at ${localePath}[${JSON.stringify(field)}]: unsupported localized field`)
            }
          }
        }
      }
      if (Object.hasOwn(value, AVAILABILITY_KEY)) {
        const tier = value[AVAILABILITY_KEY]
        if (typeof tier !== 'string' || !AVAILABILITY_TIERS.has(tier)) {
          throw new Error(`Invalid ${AVAILABILITY_KEY} at ${jsonPath}["${AVAILABILITY_KEY}"]: expected one of ${[...AVAILABILITY_TIERS].join(', ')}`)
        }
      }
      if (Object.hasOwn(value, 'x-next-channel')) {
        // Same strict two-value domain as resolveNextChannel: any other
        // spelling would silently degrade to an unmarked (always-visible)
        // node at runtime, which for staged content means accidentally
        // publishing it.
        const staged = value['x-next-channel']
        if (staged !== 'include' && staged !== 'exclude') {
          throw new Error(`Invalid x-next-channel at ${jsonPath}["x-next-channel"]: expected "include" or "exclude"`)
        }
      }
      if (Array.isArray(value)) {
        value.forEach((child, index) => validateExtensionFields(child, `${jsonPath}[${index}]`))
        return
      }
      for (const [key, child] of Object.entries(value)) {
        if (key !== 'x-i18n') validateExtensionFields(child, `${jsonPath}[${JSON.stringify(key)}]`)
      }
    }

    validateExtensionFields(spec, '$')
    if (!spec.tags || !Array.isArray(spec.tags) || spec.tags.length === 0) {
      throw new Error('OpenAPI spec must have a non-empty "tags" array')
    }
    for (let i = 0; i < spec.tags.length; i++) {
      if (!spec.tags[i].name || typeof spec.tags[i].name !== 'string') {
        throw new Error(`Tag at index ${i} is missing a "name" string`)
      }
    }
    if (!spec.paths || typeof spec.paths !== 'object' || Object.keys(spec.paths).length === 0) {
      throw new Error('OpenAPI spec must have a non-empty "paths" object')
    }
    for (const [path, methods] of Object.entries(spec.paths)) {
      const httpMethods = Object.keys(methods).filter(m => HTTP_METHODS.includes(m))
      if (httpMethods.length === 0) {
        console.warn(`Warning: Path "${path}" has no HTTP methods`)
      }
      for (const method of httpMethods) {
        if (!methods[method].summary) {
          console.warn(`Warning: ${method.toUpperCase()} ${path} is missing a "summary"`)
        }
      }
    }
    validateAfterEndpointMarkerUsage(spec)
    validateNextChannelUsage(spec)
  }

  getPlane(slug, target) {
    if (this.options.apiSurface) return this.options.apiSurface
    const normalizedSlug = slug.toLowerCase()
    const dataKeywords = CONFIG.dataPlaneKeywords[target] || CONFIG.dataPlaneKeywords.zilliz || []
    if (dataKeywords.some(k => normalizedSlug.includes(k.toLowerCase()))) {
      return 'data-plane'
    }

    const controlKeywords = CONFIG.controlPlaneKeywords[target] || CONFIG.controlPlaneKeywords.zilliz || []
    return controlKeywords.some(k => normalizedSlug.includes(k.toLowerCase())) ? 'control-plane' : 'data-plane'
  }

  getBetaTag(slug, version, target) {
    for (const [keyword, tag] of Object.entries(CONFIG.betaOverrides)) {
      if (!slug.includes(keyword)) continue
      // Zilliz release-notes tiers (PRIVATE here) do not badge the milvus
      // target; fall through to the target-neutral default.
      const tier = resolveBetaForTarget(tag, target)
      if (tier) return tier
    }
    return CONFIG.betaDefaults[version] || 'FALSE'
  }

  shouldIncludeByLang(entity) {
    return includesLang(entity, this.options.lang)
  }

  lookupDescription(slug, specDescription) {
    const entry = this.descriptions.find(x => x.name === slug)
    if (!entry) {
      console.warn(`Warning: No description entry for slug "${slug}", falling back to spec description`)
      return specDescription || ''
    }
    return entry?.["x-i18n"]?.[this.options.lang]?.description || entry.description
  }

  lookupMilvusName(slug) {
    const entry = this.descriptions.find(x => x.name === slug)
    return entry?.milvus?.name || null
  }

  toSlug(name) {
    return name.replace("&", "and").split(' ').join('-').replace(/\(|\)|,/g, '').toLowerCase()
  }

  async write_refs() {
    const { lang, target, parents, specifications } = this.options

    const env = new nunjucks.Environment(
      new nunjucks.FileSystemLoader(TEMPLATES_DIR),
      {
        autoescape: false,
      }
    )

    const template = env.getTemplate("reference.mdx")
    const autoPositions = {}
    for (const page_url of Object.keys(specifications.paths)) {
      for (const method of Object.keys(specifications.paths[page_url])) {
        // resolveRefs returns shared component objects (its visited-set hands
        // back the same references for repeated nodes), so every per-page
        // mutation below — v1 deprecation, the admonition overlay, the
        // availability materialization — must run on a page-private clone or
        // it leaks into sibling pages sharing the same component schema.
        const specification = filterSpecByLang(
          JSON.parse(JSON.stringify(resolveRefs(specifications.paths[page_url][method], specifications))),
          lang,
        )

        if (specification?.["x-include-target"] && !specification["x-include-target"].includes(target)) {
          continue
        }
        if (!this.shouldIncludeByLang(specification)) {
          continue
        }

        const tagObj = specifications.tags.find(t => t.name === specification.tags?.[0])
        if (tagObj?.["x-include-target"] && !tagObj["x-include-target"].includes(target)) {
          continue
        }
        if (!this.shouldIncludeByLang(tagObj)) {
          continue
        }

        const i18n = specification?.["x-i18n"]?.[lang]
        const localized = lang === "zh-CN" || lang === "ja-JP"
        const page_title = localized ? (i18n?.summary || specification.summary) : specification.summary
        const rawDescription = localized ? (i18n?.description || specification.description) : specification.description
        // split('<') also cuts at the after-endpoint marker, so descriptions
        // that park their reference table behind it excerpt cleanly instead
        // of dragging the table into the frontmatter description.
        const page_excerpt = this.__filter_content(rawDescription ?? '', target).split('<')[0].trim()
        var page_parent = parents.filter(x => x === specification.tags[0])[0]
        if (!page_parent) {
          console.warn(`Warning: No matching parent tag for "${specification.tags?.[0]}" in ${method.toUpperCase()} ${page_url}, skipping`)
          continue
        }
        const tag = page_parent

        page_parent = this.toSlug(page_parent)
        if (target === 'milvus') {
          const name = this.lookupMilvusName(page_parent)
          if (name) {
            page_parent = name
          }
        }
        const version = page_parent.includes('v2') ? 'v2' : 'v1'
        var slug_suffix = version === 'v2' ? '-v2' : ''
        if (target === 'milvus') {
          slug_suffix = ''
        }
        var upper_folder = this.getPlane(page_parent, target)

        const slug_title = lang === "zh-CN" ? page_title : specification.summary
        var page_slug = (this.get_slug(slug_title, target)) + slug_suffix
        const page_route = `/restful/${page_slug}`
        // zdoc sites publish every page under a flat /restful/<slug> URL, so
        // slug uniqueness is enforced there. milvus.io namespaces pages by
        // version and group folder — its slug convention drops the -v2 suffix
        // on purpose, so same-verb v1/v2 pages (List, Get, Insert, ...) are
        // expected, and its real URL space is the physical page path. Only
        // collisions within that path would overwrite an actual file.
        const route_key = target === 'milvus'
            ? `${version}/${upper_folder}/${page_parent}/${page_slug}`
            : page_route
        const existingRoute = this.routeRegistry.get(route_key)
        if (existingRoute) throw new Error(`REST_PAGE_ROUTE_CONFLICT: ${route_key} for ${existingRoute} and ${method}`)
        this.routeRegistry.set(route_key, `${method.toUpperCase()} ${page_url}`)

        // x-next-channel stages this operation for the NEXT release channel,
        // mirroring the <NextChannel> authoring tag: "include" ships only on
        // NEXT (page hidden wherever the runtime channel is unknown/current),
        // "exclude" ships the final CURRENT wording and retires in NEXT.
        const next_channel = resolveNextChannel(specification['x-next-channel'])

        // Check x-beta on operation, then tag, then fall back to defaults.
        // Zilliz release-notes tiers (PUBLIC, ON REQUEST, PRIVATE, ...) are
        // zdoc-site marks: under the milvus target they resolve as unset and
        // the chain falls through (betaTier.js owns the vocabulary).
        let beta_tag = resolveBetaForTarget(specification['x-beta'], target)
        if (!beta_tag) {
          beta_tag = resolveBetaForTarget(tagObj?.['x-beta'], target)
        }
        if (!beta_tag) {
          beta_tag = this.getBetaTag(page_slug, version, target)
        }

        // Auto-deprecate all v1 endpoints
        if (version === 'v1') {
          specification.deprecated = true
        }

        let sidebar_position
        const metaPos = this.positions.endpoints?.[page_slug]
        if (metaPos !== undefined) {
          sidebar_position = metaPos
        } else {
          if (!autoPositions[tag]) {
            autoPositions[tag] = 0
          }
          sidebar_position = autoPositions[tag]
          autoPositions[tag]++
        }

        const page_method = method.toLowerCase()

        const meta = this.admonitions[page_slug] || {}

        // 1. Page-level admonitions
        const specAdmonitions = specification['x-admonition'] || []
        const pageMetaAdmonitions = meta.admonitions || []
        const mergedPage = [...specAdmonitions, ...pageMetaAdmonitions]
        if (mergedPage.length > 0) {
          specification['x-admonition'] = mergedPage
        }

        // 2. Parameter-level admonitions
        if (specification.parameters && meta.parameters) {
          for (const param of specification.parameters) {
            const paramMeta = meta.parameters[param.name]
            if (paramMeta && paramMeta.length > 0) {
              param['x-admonition'] = [...(param['x-admonition'] || []), ...paramMeta]
            }
          }
        }

        // 3. Property-level admonitions
        const injectPropertyAdmonitions = (schema, propertyMap) => {
          if (!schema || !propertyMap) return
          for (const [path, admonitions] of Object.entries(propertyMap)) {
            const parts = path.split('.')
            let current = schema
            for (let i = 0; i < parts.length; i++) {
              if (!current) break
              if (i === parts.length - 1) {
                if (current.properties && current.properties[parts[i]]) {
                  const prop = current.properties[parts[i]]
                  prop['x-admonition'] = [...(prop['x-admonition'] || []), ...admonitions]
                }
              } else {
                if (current.properties && current.properties[parts[i]]) {
                  current = current.properties[parts[i]]
                } else if (current.items) {
                  current = current.items
                } else {
                  break
                }
              }
            }
          }
        }

        if (meta.properties) {
          if (specification.requestBody?.content?.['application/json']?.schema) {
            injectPropertyAdmonitions(
              specification.requestBody.content['application/json'].schema,
              meta.properties.requestBody
            )
          }
          if (specification.responses?.['200']?.content?.['application/json']?.schema) {
            injectPropertyAdmonitions(
              specification.responses['200'].content['application/json'].schema,
              meta.properties.responses
            )
          }
        }

        // Materialize parameter-level availability tiers onto zilliz v2 pages
        // whose page-level beta badge does not already express preview
        // maturity (FALSE/DEPRECATED) — the page badge covers the whole
        // operation, so per-parameter chips would only repeat it. Every page
        // loses the internal lifecycle evidence and the raw availability
        // input marks; the milvus target additionally receives no tier keys.
        const pageBadgeIsPreview = beta_tag !== 'FALSE' && beta_tag !== 'DEPRECATED'
        const applyTier = target === 'zilliz' && version === 'v2' && !pageBadgeIsPreview
        const specs = JSON.stringify(materializePageSpec(specification, applyTier))

        const t = template.render({
          page_title: page_title + (version === 'v2' ? ' (V2)' : ' (V1)'),
          page_excerpt,
          page_slug,
          page_route,
          beta_tag,
          next_channel,
          page_url,
          page_method,
          specs,
          sidebar_position,
          target,
          lang,
        }).replaceAll(/<br>/g, '<br/>')

        fs.writeFileSync(`${this.options.target_path}/${version}/${upper_folder}/${page_parent}/${page_slug}.mdx`, t)
      }
    }
  }

  make_groups() {
    const { specifications, target, target_path } = this.options
    const env = new nunjucks.Environment(
      new nunjucks.FileSystemLoader(TEMPLATES_DIR),
      { autoescape: false }
    )

    const template = env.getTemplate("group.mdx")

    for (const group of Object.keys(specifications.tags)) {
      if (specifications.tags[group]['x-include-target'] && !(specifications.tags[group]['x-include-target']?.includes(target))) continue;
      if (!this.shouldIncludeByLang(specifications.tags[group])) continue;

      const slug = this.toSlug(specifications.tags[group].name)
      const version = slug.includes('v2') ? 'v2' : 'v1'
      var upper_folder = this.getPlane(slug, target)

      console.log(slug)
      const group_name = version === 'v2' ? specifications.tags[group].name.slice(0, -5) : specifications.tags[group].name
      const description = this.lookupDescription(slug, specifications.tags[group].description)

      const tagName = specifications.tags[group].name
      let position
      const metaPos = this.positions.tags?.[slug]
      if (metaPos !== undefined) {
        position = metaPos
      } else {
        position = specifications.tags.map(x => x.name).indexOf(tagName)
      }

      // Check x-beta on tag, then fall back to defaults; zilliz-only tier
      // values do not badge the milvus target (betaTier.js).
      let beta_tag = resolveBetaForTarget(specifications.tags[group]?.['x-beta'], target)
      if (!beta_tag) {
        beta_tag = this.getBetaTag(slug, version, target)
      }

      const t = template.render({
        group_name: group_name + (version === 'v2' ? ' (V2)' : ' (V1)'),
        position,
        slug,
        beta_tag,
        description,
        group_route: `/restful/${slug}`
      })

      var folder_path = `${target_path}/${version}/${upper_folder}/${slug}`

      if (target === 'milvus') {
        const name = this.lookupMilvusName(slug)
        if (name) {
          folder_path = `${target_path}/${version}/${upper_folder}/${name}`
        }
      }

      if (!fs.existsSync(folder_path)) {
        fs.mkdirSync(folder_path, { recursive: true })
      }

      if (target === 'zilliz') {
        if (!fs.existsSync(`${target_path}/${version}/${version}.mdx`)) {
          fs.writeFileSync(`${target_path}/${version}/${version}.mdx`, template.render({
            group_name: version === 'v2' ? 'V2' : 'V1',
            position: version === 'v2' ? 1 : 2,
            slug: version,
            group_route: `/restful/${version}`,
            beta_tag: CONFIG.betaDefaults[version],
            description: this.lookupDescription(version)
          }))
        }

        if (!fs.existsSync(`${target_path}/${version}/${upper_folder}/${upper_folder}.mdx`)) {
          const title = upper_folder.startsWith('control') ? 'Control Plane' : 'Data Plane'
          const pos = upper_folder.startsWith('control') ? 1 : 2
          const desc = upper_folder.startsWith('control') ? 'This provide API endpoints for managing Zilliz Cloud clusters and resources.' : 'This provide API endpoints for managing data stored in Zilliz Cloud clusters.'

          fs.writeFileSync(`${target_path}/${version}/${upper_folder}/${upper_folder}.mdx`, template.render({
            group_name: title + (version === 'v2' ? ' (V2)' : ' (V1)'),
            position: pos,
            slug: `${upper_folder}-${version}`,
            group_route: `/restful/${upper_folder}-${version}`,
            beta_tag: CONFIG.betaDefaults[version],
            description: desc
          }))
        }

        fs.writeFileSync(`${folder_path}/${slug}.mdx`, t)
      }
    }
  }

  get_slug(page_title, target) {
    console.log(page_title)
    var page_slug = 0
    const { lang } = this.options
    if (lang == 'zh-CN') {
      const titles = JSON.parse(fs.readFileSync(path.join(META_DIR, 'titles.json'), 'utf-8'))
      page_slug = titles[page_title]
      if (!page_slug) {
        throw new Error(`Missing Chinese title mapping for: "${page_title}" in titles.json`)
      }
    } else {
      page_slug = page_title.replace("&", "and").split(' ').join('-').replace(/\(|\)/g, '').toLowerCase()
    }

    if (target === 'milvus') {
      const ruleSet = JSON.parse(fs.readFileSync(path.join(META_DIR, 'fileNameRuleSet.json'), 'utf-8'))
      var slug = undefined
      for (let rule of ruleSet) {
        switch (rule.match) {
          case 'endsWith':
            if (page_slug.endsWith(rule.path)) {
              slug = rule.name
            }
            break;
          case 'contains':
            if (page_slug.includes(rule.path)) {
              slug = rule.name
            }
            break;
          case 'removeAndCapitalize':
            if (page_slug.includes(rule.path)) {
              slug = page_slug.replace(rule.path, '').replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
            }
            break;
        }

        if (slug) {
          page_slug = slug;
          break;
        }
      }
    }

    return page_slug
  }

  __filter_content (markdown, targets) {
    const resolved = resolveIncludeSpans(typeof markdown === 'string' ? markdown : '', targets)

    return resolved.replace(/(\s*\n){3,}/g, '\n\n')
        .replace(/<br>/g, '<br/>')
        .replace(/(<br\/>){2,}/g, "<br/>")
        .replace(/<br\/><\/p>/g, "</p>")
        .replace(/\n\s*<tr>\n(\s*<td.*><p><\/p><\/td>\n)*\s*<\/tr>/g, '');
  }

}

module.exports = refGen
module.exports.resolveNextChannel = resolveNextChannel
