import { lstatSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { validateSourceShell } from '../localized-docs/core/assemble.ts'
import { parseYaml } from '../shared-docs/core/yaml.ts'
import { readFeatureFiles } from './adapters/catalog.ts'
import { projectFeatures } from './project.ts'
import { parseFeatureCatalog, requireFeature, type FeatureSite } from './schema.ts'

type Reference = { file: string; page: string; binding: 'feature' | 'retired_by' }

function entries(root: string, directory: string) {
  let path = root
  for (const part of directory.split('/')) {
    path = join(path, part)
    const stat = lstatSync(path, { throwIfNoEntry: false })
    if (!stat) return []
    if (!stat.isDirectory()) throw new Error(`Expected a directory at ${path}`)
  }
  return readdirSync(path).sort()
}

function read(root: string, file: string) {
  const path = join(root, file)
  if (!lstatSync(path).isFile()) throw new Error(`Expected a regular file at ${file}`)
  return readFileSync(path, 'utf8')
}

// Report source references before TOC projection removes retired pages.
// The regular TOC validator remains responsible for routes, targets and mounts.
export function releaseReport(root: string, promote?: string) {
  const files = readFeatureFiles(root)
  const original = parseFeatureCatalog(files)
  if (promote !== undefined) {
    const feature = original.get(promote)
    if (!feature) throw new Error(`FEATURE_UNKNOWN_ID: ${promote}`)
    files.set(`releases/features/${promote}.yaml`, JSON.stringify({ ...feature, stage: 'current' }))
  }
  const catalog = promote === undefined ? original : parseFeatureCatalog(files)
  const byId = new Map([...catalog].map(([id, feature]) => [
    id, { ...feature, body: [] as string[], navigation: [] as Reference[] },
  ]))
  const changedCurrentBodies: string[] = []
  const pages = 'cloud-docs/guides/pages'
  for (const page of entries(root, pages)) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(page)) continue
    const directory = `${pages}/${page}`
    if (!entries(root, directory).includes('source.md')) continue
    const file = `${directory}/source.md`
    const source = read(root, file)
    if (!source.includes('Feature')) continue
    const shell = validateSourceShell(source, { file })
    if ('errors' in shell) throw new Error(`${file}: ${shell.errors[0].message}`)
    try {
      const result = projectFeatures(shell.bodyText, catalog, 'en')
      for (const id of result.featureIds) byId.get(id)!.body.push(file)
      if (promote && result.featureIds.includes(promote) &&
          projectFeatures(shell.bodyText, original, 'en').currentMarkdown !== result.currentMarkdown) {
        changedCurrentBodies.push(file)
      }
    } catch (error) {
      throw new Error(`${file}: ${String(error)}`)
    }
  }

  function collect(value: unknown, file: string, site: FeatureSite, seen: Set<object>) {
    if (!value || typeof value !== 'object' || seen.has(value)) return
    seen.add(value)
    const node = value as Record<string, unknown>
    for (const binding of ['feature', 'retired_by'] as const) {
      if (!Object.hasOwn(node, binding)) continue
      const id = node[binding]
      if (typeof id !== 'string' || typeof node.page !== 'string') throw new Error(`Invalid ${binding} in ${file}`)
      requireFeature(catalog, id, site)
      byId.get(id)!.navigation.push({ file, page: node.page, binding })
    }
    if (Array.isArray(node.pages)) for (const child of node.pages) collect(child, file, site, seen)
  }
  for (const site of ['en', 'zh-CN'] as const) {
    const directory = `toc/${site}/guides`
    for (const name of entries(root, directory)) {
      if (!name.endsWith('.yaml')) continue
      const file = `${directory}/${name}`
      const parsed = parseYaml(read(root, file), 'TOC_SCHEMA_INVALID', { file })
      if ('errors' in parsed) throw new Error(`${file}: ${parsed.errors[0].message}`)
      collect(parsed.document.value, file, site, new Set())
    }
  }
  return { simulatedPromotion: promote ?? null, changedCurrentBodies, features: [...byId.values()] }
}
