import { JSON_SCHEMA, load } from 'js-yaml'
import * as z from 'zod'

export type FeatureSite = 'en' | 'zh-CN'
export type Feature = z.infer<typeof declaration>
export type FeatureCatalog = ReadonlyMap<string, Feature>

export const FEATURE_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const id = z.string().regex(FEATURE_ID)
const unique = (values: string[]) => new Set(values).size === values.length
const declaration = z.strictObject({
  schema_version: z.literal(1).default(1),
  id,
  stage: z.enum(['current', 'next']),
  summary: z.string().trim().min(1),
  depends_on: z.array(id).refine(unique, 'Duplicate dependency').default([]),
  sites: z.array(z.enum(['en', 'zh-CN'])).min(1).refine(unique, 'Duplicate site').default(['en', 'zh-CN']),
})

export function requireFeature(catalog: FeatureCatalog, id: string, site: FeatureSite): Feature {
  const feature = catalog.get(id)
  if (!feature?.sites.includes(site)) throw new Error(`FEATURE_UNKNOWN_ID: ${id} is not declared for ${site}`)
  return feature
}

export function parseFeatureCatalog(files: ReadonlyMap<string, string>): FeatureCatalog {
  const catalog = new Map<string, Feature>()
  for (const [path, yaml] of files) {
    let feature: Feature
    try {
      feature = declaration.parse(load(yaml, { schema: JSON_SCHEMA }))
    } catch (error) {
      throw new Error(`FEATURE_SCHEMA_INVALID: ${path}: ${String(error)}`)
    }
    if (path !== `releases/features/${feature.id}.yaml`) {
      throw new Error(`FEATURE_ID_FILENAME_MISMATCH: ${path} declares ${feature.id}`)
    }
    catalog.set(feature.id, feature)
  }

  // Resolve forward references and validate prerequisites before dependents.
  const visiting = new Set<string>()
  const visited = new Set<string>()
  function visit(feature: Feature) {
    if (visited.has(feature.id)) return
    if (visiting.has(feature.id)) throw new Error(`FEATURE_DEPENDENCY_CYCLE: ${[...visiting, feature.id].join(' -> ')}`)
    visiting.add(feature.id)
    for (const id of feature.depends_on) {
      const required = catalog.get(id)
      if (!required) throw new Error(`FEATURE_UNKNOWN_ID: ${feature.id} depends on ${id}`)
      visit(required)
      if (feature.stage === 'current' && required.stage === 'next') {
        throw new Error(`FEATURE_DEPENDENCY_ORDER_INVALID: release ${id} before ${feature.id}`)
      }
    }
    visiting.delete(feature.id)
    visited.add(feature.id)
  }
  for (const feature of catalog.values()) visit(feature)
  return catalog
}
