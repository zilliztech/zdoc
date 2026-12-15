import { execFile as execFileCallback } from 'node:child_process'
import { lstat, mkdir, mkdtemp, readFile, readdir, realpath, rename, rmdir, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { promisify } from 'node:util'
import { manualRegistry } from '../../manuals/registry'
import { DOC_HEADING_TAGS } from '../../../../docs-ui/src/shared/utils/docHeadingTags'
import { groupContext, groupFile, groupManuals } from '../adapters/group-context'
import { inspectFragmentsTree, resolveGuidesSharedConfigSafe } from '../adapters/guides-config'
import { buildPage, createBuildReader, createBuildRuntime } from '../adapters/build-page'
import type { BuiltPage, SharedDocsInputs, FetchBuildContext } from '../adapters/build-page'
import { createGuidesControlPlaneAdapter } from '../adapters/toc-guides'
import { HttpImageFetcher } from '../adapters/images'
import type { ImageFetcher } from '../adapters/images'
import { RealMd2md } from '../adapters/md2md'
import { createZdocContentReader } from '../adapters/zdoc-content'
import { parsePageConfig, parseSourceConfig } from '../core/config'
import { parseManualConfig } from '../core/manual-config'
import { parseLock } from '../core/lock'
import type { Variables } from '../core/types'
import { readGroupLayout } from '../adapters/group-layout'
import { buildManualPage, expandManualPages, MANUAL_TABS_RULES } from '../adapters/manual-page'
import type { ManualGroupInputs } from '../adapters/manual-page'
import { parseLinkMap } from '../core/links'
import type { ImageRecord } from '../core/links'
import { parseProductNames } from '../core/product-names'
import { parseTabsRules } from '../core/site'
import type { PageVariant, RawVariantFiles, SharedDocsError } from '../core/types'
import { parseVariants, variantFileName, variantSidecarName } from '../core/variants'
import { parseVariables } from '../core/variables'
import { yamlLine } from '../core/yaml'
import type { ContentFile } from '../core/transforms'
import { buildManualRecord, manualRecordPath, sha256, validateManualRecord } from '../core/records/manual-record'

export interface BuildOptions { sharedDocs: string; repo: string; dev: string; out: string; page?: string; imageTimeout?: number; imageBaseUrl?: string; sharedConfig?: string
  /** Manual groups only: fail when `content/` holds a file no declaration owns. The validating
   * build enables it so a staged new page cannot merge before its `manual.yaml` registration
   * (decision D4) lands; the drafting and refresh sandboxes leave it off because they stage the
   * unregistered draft on purpose. */
  requireRegisteredContent?: boolean }

const execFile = promisify(execFileCallback)
/** The record's fixed tooling identity: the commit of the checkout running the build.
 * Production Fetch passes its resolved tooling SHA through dependencies.toolingCommit. */
async function resolveToolingCommit(root?: string): Promise<string> {
  try {
    const { stdout } = await execFile('git', ['rev-parse', 'HEAD'], { cwd: root ?? process.cwd() })
    return stdout.trim()
  } catch (error) {
    throw new Error(`Cannot resolve the tooling commit for the manual record: ${error instanceof Error ? error.message : String(error)}`)
  }
}

// Loaded through Node's real CJS loader: the repository's jiti 1 launcher lowers
// import() to require() (see adapters/mdx.ts), which would break this module's
// internal dynamic import of the ESM-only MDX toolchain. A native require keeps
// that dynamic import working under both the jiti launcher and vitest.
const require = createRequire(import.meta.url)
const { repairAccidentalMathSpans } = require('../../markdown/accidentalMathSpans.js') as {
  repairAccidentalMathSpans: (markdown: string, maxRounds?: number) => Promise<{ markdown: string; repaired: readonly { value: string }[]; remaining: readonly { value: string }[] }>
}

// remark-math pairs `$` delimiters across JSX tags the same way the Lark writer
// path repairs (larkDocWriter's __repair_accidental_math_spans): two inline-code
// chips whose text starts with `$` swallow the tags between them into one math
// node that renders as broken pseudo-math. Translated pages fail closed on
// exactly this damage at source preflight, so the build applies the same exact,
// lossless escape before the bytes leave runBuild — writeBuild, onBuilt and the
// summary all consume the repaired strings. Never fail the build for this: the
// repair returns either clean bytes or the untouched original, and a surviving
// span stays attributable downstream.
async function repairBuiltPages(pages: BuiltPage[], write: (text: string) => void) {
  for (const page of pages) {
    const { markdown: repaired, repaired: spans, remaining } = await repairAccidentalMathSpans(page.mdx)
    const file = `${page.manual}/${page.path}${page.extension ?? '.mdx'}`
    if (spans.length) {
      page.mdx = repaired
      write(`[${file}] repaired ${spans.length} accidental math span(s): ${spans.map(span => JSON.stringify(String(span.value).slice(0, 80))).join('; ')}\n`)
    }
    if (remaining.length) write(`[${file}] accidental math span(s) survived the repair: ${remaining.map(span => JSON.stringify(String(span.value).slice(0, 80))).join('; ')}\n`)
  }
}

const within = (parent: string, path: string) => {
  const child = relative(parent, path)
  return child === '' || (!child.startsWith(`..${sep}`) && child !== '..' && !isAbsolute(child))
}
const overlap = (a: string, b: string) => within(a, b) || within(b, a)

/** Refuse every symlink component, including ancestors of a not-yet-created output. */
async function outputState(path: string): Promise<'absent' | 'empty'> {
  const ancestors: string[] = []
  for (let current = path; ; current = dirname(current)) {
    ancestors.push(current)
    if (dirname(current) === current) break
  }
  let absent = false
  for (const current of ancestors.reverse()) {
    try {
      const stat = await lstat(current)
      if (stat.isSymbolicLink() || !stat.isDirectory()) throw new Error(`Output path must use regular directories: ${current}`)
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
      absent = true
    }
  }
  if (absent) return 'absent'
  if ((await readdir(path)).length) throw new Error(`Output directory must be empty or absent: ${path}`)
  return 'empty'
}

export async function readSharedDocs(directory: string, repositoryRoot = process.cwd(), selectedPages?: readonly string[], sharedConfigOverride?: string): Promise<SharedDocsInputs | { errors: SharedDocsError[] }> {
  const group = groupContext(directory, repositoryRoot)
  if ('errors' in group) return group
  const { root, file } = group
  let sharedConfigRoot = root
  let sharedConfigPath: string | undefined
  let hasFragmentsDir = false
  if (group.name === 'guides') {
    const resolved = resolveGuidesSharedConfigSafe({
      site: 'en',
      groupRoot: root,
      repositoryRoot,
      sharedConfigRoot: sharedConfigOverride,
      channel: 'both',
    })
    if ('errors' in resolved) return resolved
    sharedConfigRoot = resolved.configRoot
    if (resolved.configRoot !== root) sharedConfigPath = resolved.configPath
    try {
      hasFragmentsDir = inspectFragmentsTree(resolved.configRoot, resolved.realConfigRoot).exists
    } catch (error) {
      const err = error as Error & { code?: string; file?: string }
      if (err.code) {
        return { errors: [{ code: err.code, message: err.message, file: groupFile(sharedConfigPath ?? group.path, err.file ?? 'fragments'), line: 1, channel: 'both' }] }
      }
      throw error
    }
  }
  const configFileLabel = (name: string) => groupFile(sharedConfigPath ?? group.path, name)
  const errors: SharedDocsError[] = []
  async function read(path: string, optional = false) {
    try { return await readFile(join(root, path), 'utf8') }
    catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
      if (!optional) errors.push({ code: 'CONFIG_FIELD_MISSING', message: `Required file not found: ${file(path)}`,
        file: file(path), line: 1, channel: 'both' })
      return undefined
    }
  }
  async function readSharedConfigFile(path: string, optional = false) {
    try { return await readFile(join(sharedConfigRoot, path), 'utf8') }
    catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
      if (!optional) errors.push({ code: 'CONFIG_FIELD_MISSING', message: `Required file not found: ${configFileLabel(path)}`,
        file: configFileLabel(path), line: 1, channel: 'both' })
      return undefined
    }
  }
  const context = { manuals: groupManuals(group.name), betaValues: DOC_HEADING_TAGS.filter(tag => tag !== 'BYOC') }
  const sourceYaml = await read('source.yaml')
  const variablesJson = await readSharedConfigFile('Variables.json')
  const linksYaml = await read('links.yaml')
  const productYaml = await readSharedConfigFile('product-names.yaml')
  const tabsYaml = await read('presentation/cloud-sdk-tabs.yaml')
  const pages = new Map<string, SharedDocsInputs['pages'] extends ReadonlyMap<string, infer P> ? P : never>()
  let entries: string[] = []
  try { entries = selectedPages ? [...selectedPages] : await readdir(join(root, 'pages')) }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
    errors.push({ code: 'CONFIG_FIELD_MISSING', message: 'Required pages directory not found', file: group.file('pages'), line: 1, channel: 'both' })
  }
  for (const pageId of entries.sort()) {
    const stat = await lstat(join(root, 'pages', pageId))
    if (stat.isSymbolicLink()) throw new Error(`Symbolic link in shared pages: ${pageId}`)
    if (!stat.isDirectory()) continue
    const pageYaml = await read(`pages/${pageId}/page.yaml`)
    const lockYaml = await read(`pages/${pageId}/lock.yaml`, true)
    if (pageYaml === undefined) continue
    const parsed = parsePageConfig(pageId, pageYaml, { ...context, file: group.file(`pages/${pageId}/page.yaml`) })
    if ('errors' in parsed) errors.push(...parsed.errors)
    else {
      const contentFiles = new Map<string, ContentFile>()
      const pageDirectory = await realpath(join(root, 'pages', pageId))
      for (const [index, transform] of (parsed.config.transforms ?? []).entries()) {
        const name = transform.content?.file
        if (!name || contentFiles.has(name)) continue
        try {
          if (isAbsolute(name) || /[\\/\x00]/.test(name) || name === '.' || name === '..') throw new Error('Expected a file in the page directory')
          const path = await realpath(join(pageDirectory, name))
          if (dirname(path) !== pageDirectory || !(await lstat(path)).isFile()) throw new Error('Content must resolve to a regular file in the page directory')
          contentFiles.set(name, { file: file(`pages/${pageId}/${name}`), text: await readFile(path, 'utf8') })
        } catch (error) {
          errors.push({ code: 'TRANSFORM_CONTENT_NOT_FOUND', message: `Cannot read Cloud content ${name}: ${error instanceof Error ? error.message : String(error)}`,
            file: file(`pages/${pageId}/page.yaml`), line: yamlLine(pageYaml, ['transforms', index, 'content', 'file']), page: pageId, channel: transform.channel ?? 'both' })
        }
      }
      // Adopted variants live flat beside the page config; a sidecar without its content
      // file is a manual-authoring mistake and fails the build like any other variant error.
      const rawVariants: Partial<Record<'current' | 'next', RawVariantFiles>> = {}
      for (const channel of ['current', 'next'] as const) {
        const text = await read(`pages/${pageId}/${variantFileName(channel)}`, true)
        const provenanceText = await read(`pages/${pageId}/${variantSidecarName(channel)}`, true)
        if (text === undefined && provenanceText !== undefined) {
          errors.push({ code: 'VARIANT_INVALID', message: `${variantSidecarName(channel)} requires ${variantFileName(channel)}`,
            file: file(`pages/${pageId}/${variantSidecarName(channel)}`), line: 1, page: pageId, channel: 'both' })
          continue
        }
        if (text !== undefined) rawVariants[channel] = { text, provenanceText }
      }
      const variants = parseVariants(rawVariants, { file: group.file(`pages/${pageId}/page.yaml`), page: pageId, channel: 'both' })
      if ('errors' in variants) errors.push(...variants.errors)
      else {
        pages.set(pageId, { pageYaml, lockYaml, config: parsed.config, contentFiles,
          ...(Object.keys(variants.variants).length ? { variants: variants.variants } : {}) })
      }
    }
  }
  const source = sourceYaml === undefined ? undefined : parseSourceConfig(sourceYaml, { file: group.file('source.yaml'), channel: 'both' })
  const variables = variablesJson === undefined ? undefined : parseVariables(variablesJson, { file: configFileLabel('Variables.json') })
  const links = linksYaml === undefined ? undefined : parseLinkMap(linksYaml, { file: group.file('links.yaml'), channel: 'both' })
  const product = productYaml === undefined ? undefined : parseProductNames(productYaml, { file: configFileLabel('product-names.yaml'), channel: 'both' })
  const tabs = tabsYaml === undefined ? undefined : parseTabsRules(tabsYaml, { file: group.file('presentation/cloud-sdk-tabs.yaml'), channel: 'both' })
  for (const parsed of [source, variables, links, product, tabs]) if (parsed && 'errors' in parsed) errors.push(...parsed.errors)
  if (errors.length) return { errors }
  if (!source || 'errors' in source || !variables || 'errors' in variables || !links || 'errors' in links
    || !product || 'errors' in product || !tabs || 'errors' in tabs) throw new Error('Missing shared-docs build input')
  return { sharedDocsPath: group.path, sharedConfigPath, sharedConfigRoot, hasFragmentsDir, sourceYaml: sourceYaml!, sourceConfig: source.config, variablesJson: variablesJson!, variables: variables.variables,
    pages, linkMap: links.map, productNames: product.rules, tabsRules: tabs.rules, context }
}

/** Manual-layout inputs: whole-manual configuration, one group lock, and optional variables/product rules. */
export async function readManualSharedDocs(directory: string, repositoryRoot = process.cwd(),
  options: { requireRegisteredContent?: boolean } = {}): Promise<ManualGroupInputs | { errors: SharedDocsError[] }> {
  const group = groupContext(directory, repositoryRoot)
  if ('errors' in group) return group
  const { root, file } = group
  const errors: SharedDocsError[] = []
  async function read(path: string, optional = false) {
    try { return await readFile(join(root, path), 'utf8') }
    catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
      if (!optional) errors.push({ code: 'CONFIG_FIELD_MISSING', message: `Required file not found: ${file(path)}`,
        file: file(path), line: 1, channel: 'both',
        ...(path === 'lock.yaml' ? { fix: 'Run `pnpm docs-tooling shared-docs lock` to create the manual lock' } : {}) })
      return undefined
    }
  }
  // Manual-layout groups declare their manual explicitly; validate against the same
  // per-group scope the lock command uses, not the whole registry.
  const context = { manuals: groupManuals(group.name), betaValues: DOC_HEADING_TAGS.filter(tag => tag !== 'BYOC') }
  const sourceYaml = await read('source.yaml')
  const manualYaml = await read('manual.yaml')
  const lockYaml = await read('lock.yaml')
  const variablesText = await read('Variables.json', true)
  const productYaml = await read('product-names.yaml')
  const source = sourceYaml === undefined ? undefined : parseSourceConfig(sourceYaml, { file: file('source.yaml'), channel: 'both' })
  // Variables parse before manual.yaml: milvus_values entries must resolve against them.
  const variables = parseVariables(variablesText ?? '{}', { file: file('Variables.json') })
  const manual = manualYaml === undefined ? undefined
    : parseManualConfig(manualYaml, { ...context, file: file('manual.yaml'), variables: 'variables' in variables ? variables.variables : {} })
  const lock = lockYaml === undefined ? undefined : parseLock(lockYaml, { file: file('lock.yaml'), channel: 'both' })
  const product = productYaml === undefined ? undefined : parseProductNames(productYaml, { file: file('product-names.yaml'), channel: 'both' })
  const productNamesYaml = productYaml ?? ''
  for (const parsed of [source, manual, lock, variables, product]) if (parsed && 'errors' in parsed) errors.push(...parsed.errors)
  if (errors.length) return { errors }
  if (!source || 'errors' in source || !manual || 'errors' in manual || !lock || 'errors' in lock
    || !variables || 'errors' in variables || !product || 'errors' in product) throw new Error('Missing manual build input')
  // cloud_pages and transform content read from the group's content/ directory with the
  // same path safety: no traversal, no symbolic links, regular files inside content/ only.
  const cloudFiles = new Map<string, ContentFile>()
  const transformContentFiles = new Map<string, ContentFile>()
  const transformNames = new Set<string>()
  for (const rules of Object.values(manual.config.transforms ?? {})) for (const rule of rules) {
    const name = rule?.content?.file
    if (typeof name === 'string') transformNames.add(name)
  }
  if (manual.config.cloud_pages || transformNames.size) {
    let contentRoot: string | undefined
    try { contentRoot = await realpath(join(root, 'content')) }
    catch {
      errors.push({ code: 'TRANSFORM_CONTENT_NOT_FOUND', message: 'cloud_pages and transforms require a content directory in the group',
        file: file('manual.yaml'), line: 1, channel: 'both' })
    }
    const readCache = new Map<string, ContentFile>()
    const readContent = async (name: string, pathSpec: (string | number)[]): Promise<ContentFile | undefined> => {
      try {
        if (isAbsolute(name) || /[\\/\x00]/.test(name) || name === '.' || name === '..') throw new Error('Expected a file in the content directory')
        const cached = readCache.get(name)
        if (cached) return cached
        const path = join(contentRoot!, name)
        if ((await lstat(path)).isSymbolicLink()) throw new Error('Content must not be a symbolic link')
        const resolved = await realpath(path)
        if (dirname(resolved) !== contentRoot || !(await lstat(resolved)).isFile()) throw new Error('Content must resolve to a regular file in the content directory')
        const loaded = { file: file(`content/${name}`), text: await readFile(resolved, 'utf8') }
        readCache.set(name, loaded)
        return loaded
      } catch (error) {
        errors.push({ code: 'TRANSFORM_CONTENT_NOT_FOUND', message: `Cannot read Cloud content ${name}: ${error instanceof Error ? error.message : String(error)}`,
          file: file('manual.yaml'), line: yamlLine(manualYaml, pathSpec), page: String(pathSpec[1] ?? pathSpec[0]), channel: 'both' })
        return undefined
      }
    }
    if (contentRoot) {
      for (const [logical, entry] of Object.entries(manual.config.cloud_pages ?? {})) {
        const content = await readContent(entry.file, ['cloud_pages', logical, 'file'])
        if (content) cloudFiles.set(logical, content)
      }
      for (const name of [...transformNames].sort()) {
        const content = await readContent(name, ['transforms'])
        if (content) transformContentFiles.set(name, content)
      }
    }
  }
  if (options.requireRegisteredContent) {
    // `content/` is the group's declaration surface, not a staging area: the build reads only
    // the files `cloud_pages` and `transforms` name, so an undeclared file is silently ignored.
    // A new Cloud page staged before its `manual.yaml` registration is exactly that orphan, and
    // merging such a page would publish nothing. The validating build fails closed; the
    // drafting and refresh sandboxes pass no flag because they stage the unregistered draft on
    // purpose. The scan runs even when the group declares no content at all, which is the
    // first-new-page case on a manual that has never had a `cloud_pages:` block.
    let contentRoot: string | undefined
    try {
      const resolved = await realpath(join(root, 'content'))
      if ((await lstat(resolved)).isDirectory()) contentRoot = resolved
    } catch { /* no content directory: nothing to check */ }
    if (contentRoot !== undefined) {
      const declared = new Set<string>(transformNames)
      for (const entry of Object.values(manual.config.cloud_pages ?? {})) declared.add(entry.file)
      for (const name of (await readdir(contentRoot)).sort()) {
        if (name.startsWith('.')) continue
        if (declared.has(name)) continue
        errors.push({ code: 'CONTENT_NOT_REGISTERED', message: `content/${name} is not registered in manual.yaml (cloud_pages or transforms)`,
          file: file('manual.yaml'), line: 1, channel: 'both',
          fix: `Register the page in manual.yaml under cloud_pages with \`file: ${name}\` (and a channel), or remove the file.` })
      }
    }
  }
  if (source.config.source_dir !== undefined && source.config.source_dir !== manual.config.source.dir) {
    return { errors: [{ code: 'CONFIG_FIELD_UNKNOWN',
      message: `source.yaml source_dir (${source.config.source_dir}) must match manual.yaml source.dir (${manual.config.source.dir}) in manual groups`,
      file: file('source.yaml'), line: 1, channel: 'both' }] }
  }
  if (errors.length) return { errors }
  return { sharedDocsPath: group.path, sourceYaml: sourceYaml!, sourceConfig: source.config,
    manualYaml: manualYaml!, manualConfig: manual.config, lockYaml: lockYaml!, lock: lock.lock,
    variablesJson: variablesText ?? '{}', variables: variables.variables, productNames: product.rules, productNamesYaml, cloudFiles,
    transformContentFiles, context }
}

/** Assemble the group-relative config files attested in the manual build record.
 * Both `cloud_pages` and `transforms` read from `<group>/content/<name>`, so a shared
 * filename may appear in both maps; identical bytes collapse to one entry, while any
 * non-identical content under the same key fails closed instead of making the digest
 * depend on insertion order. Canonical ordering is enforced by `buildManualRecord`. */
export function collectManualConfigFiles(shared: Pick<ManualGroupInputs,
  'manualYaml' | 'sourceYaml' | 'variablesJson' | 'productNamesYaml' | 'manualConfig' | 'cloudFiles' | 'transformContentFiles'>): Map<string, string> {
  const configFiles = new Map<string, string>([
    ['manual.yaml', shared.manualYaml], ['source.yaml', shared.sourceYaml],
    ['Variables.json', shared.variablesJson], ['product-names.yaml', shared.productNamesYaml],
  ])
  const add = (path: string, text: string) => {
    const existing = configFiles.get(path)
    if (existing !== undefined && existing !== text) {
      throw new Error(`Conflicting config file content for ${path}`)
    }
    configFiles.set(path, text)
  }
  for (const [logical, entry] of Object.entries(shared.manualConfig.cloud_pages ?? {})) {
    add(`content/${entry.file}`, shared.cloudFiles.get(logical)?.text ?? '')
  }
  for (const [name, content] of shared.transformContentFiles) {
    add(`content/${name}`, content.text)
  }
  return configFiles
}

export function buildImageManifest(pages: readonly BuiltPage[]): ImageRecord[] {
  const records = new Map<string, ImageRecord>()
  for (const page of pages) for (const image of page.images) records.set(JSON.stringify([image.original, image.sha256, image.address]), image)
  return [...records.values()].sort((a, b) => {
    for (const field of ['original', 'sha256', 'address'] as const) {
      if (a[field] !== b[field]) return a[field] < b[field] ? -1 : 1
    }
    return 0
  })
}

async function writeBuild(out: string, pages: readonly BuiltPage[], images: readonly ImageRecord[],
  extra: readonly { path: string; text: string }[] = []) {
  await mkdir(dirname(out), { recursive: true })
  await outputState(out)
  const stage = await mkdtemp(join(dirname(out), '.shared-docs-build-'))
  try {
    for (const page of pages) {
      const file = join(stage, page.manual, `${page.path}${page.extension ?? '.mdx'}`)
      if (!within(stage, file)) throw new Error(`Output escapes staging directory: ${file}`)
      await mkdir(dirname(file), { recursive: true })
      await writeFile(file, page.mdx, { flag: 'wx' })
    }
    await writeFile(join(stage, 'images.json'), JSON.stringify(images, null, 2) + '\n', { flag: 'wx' })
    for (const file of extra) {
      const target = join(stage, file.path)
      if (!within(stage, target)) throw new Error(`Output escapes staging directory: ${target}`)
      await mkdir(dirname(target), { recursive: true })
      await writeFile(target, file.text, { flag: 'wx' })
    }
    if (await outputState(out) === 'empty') await rmdir(out)
    await rename(stage, out)
  } finally { await rm(stage, { recursive: true, force: true }) }
}

export async function runBuild(options: BuildOptions, write: (text: string) => void = text => process.stdout.write(text),
  dependencies: { readAcceptedImage?: (source: string, sha256: string) => Promise<Uint8Array>; fetcher?: ImageFetcher; repositoryRoot?: string; fetchContext?: FetchBuildContext; onErrors?: (errors: readonly SharedDocsError[]) => void; onBuilt?: (pages: readonly BuiltPage[]) => void | Promise<void>; toolingCommit?: string; fetchImages?: boolean } = {}): Promise<number> {
  const print = (errors: readonly SharedDocsError[]) => {
    dependencies.onErrors?.(errors)
    for (const error of errors) {
      const detail = error.detail
      const reason = detail && typeof detail === 'object' && 'reason' in detail && typeof detail.reason === 'string' && detail.reason
        ? ` (${detail.reason})` : ''
      write(`${error.file ?? '<input>'}${error.line ? `:${error.line}` : ''} [${error.page ?? '*'}/${error.channel ?? 'both'}] ${error.code}: ${error.message}${reason}\n`)
    }
  }
  const group = groupContext(options.sharedDocs, dependencies.repositoryRoot)
  if ('errors' in group) { print(group.errors); return 1 }
  try {
    const imageTimeoutMs = Math.ceil((options.imageTimeout ?? 120) * 1_000)
    // Larger delays overflow Node's timer range and would time out almost immediately.
    if (!Number.isFinite(imageTimeoutMs) || imageTimeoutMs <= 0 || imageTimeoutMs > 2_147_483_647) {
      throw new Error('--image-timeout must be a positive number of seconds no greater than 2147483.647')
    }
    const layout = await readGroupLayout(group.root, group.path)
    if ('errors' in layout) { print(layout.errors); return 1 }
    if (layout.kind === 'manual') {
      if (options.page !== undefined) throw new Error('--page is not supported for manual groups')
    } else if (options.page !== undefined && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(options.page)) {
      throw new Error('--page must be a lowercase page ID')
    }
    // Manual groups generate from the pinned upstream tree alone; the dev checkout is a per-page input.
    const sharedRoot = await realpath(group.root), repo = await realpath(resolve(options.repo))
    const dev = layout.kind === 'pages' ? await realpath(resolve(options.dev)) : undefined
    const out = resolve(options.out)
    await outputState(out)
    for (const input of [sharedRoot, repo, ...(dev ? [dev] : [])]) if (overlap(out, input)) throw new Error(`Output overlaps an input directory: ${input}`)
    if (layout.kind === 'manual') {
      const shared = await readManualSharedDocs(group.root, dependencies.repositoryRoot,
        { requireRegisteredContent: options.requireRegisteredContent === true })
      if ('errors' in shared) { print(shared.errors); return 1 }
      const manualReader = createBuildReader(repo, undefined, undefined, shared.manualConfig.source.dir)
      const pages: BuiltPage[] = []
      const builtByPage = new Map<BuiltPage, string>()
      try {
        // Design 10: list both locked trees; expansion covers their union, so one-sided
        // upstream pages (added or removed between the commits) become whole-page channels.
        const [currentFiles, nextFiles] = await Promise.all([
          manualReader.listFiles(shared.lock.current, shared.manualConfig.source.dir),
          manualReader.listFiles(shared.lock.next, shared.manualConfig.source.dir),
        ])
        const expanded = expandManualPages({ current: currentFiles, next: nextFiles }, shared.manualConfig, shared.cloudFiles)
        if (expanded.errors.length) { print(expanded.errors); return 1 }
        if (!expanded.pages.size) throw new Error(`No manual pages found under ${shared.manualConfig.source.dir} between ${shared.lock.current} and ${shared.lock.next}`)
        const manualInputs = { ...shared, pages: expanded.pages, excluded: expanded.excluded, channelAbsent: expanded.channelAbsent }
        const runtime = createBuildRuntime({
          sharedDocs: { sharedDocsPath: shared.sharedDocsPath, sourceYaml: shared.sourceYaml,
            // The manual layout always resolves group-relative links; source_dir mirrors manual.yaml for the runtime.
            sourceConfig: { ...shared.sourceConfig, source_dir: shared.manualConfig.source.dir },
            variablesJson: shared.variablesJson, variables: shared.variables, pages: expanded.pages,
            linkMap: new Map(), productNames: shared.productNames, tabsRules: MANUAL_TABS_RULES, context: shared.context },
          reader: manualReader, fetcher: dependencies.fetcher ?? new HttpImageFetcher(imageTimeoutMs), zdoc: new Map(),
          guides: { async getRecords() { return [] } }, readAcceptedImage: dependencies.readAcceptedImage })
        const presentation = shared.sourceConfig.presentation?.[shared.manualConfig.publish.manual]
        const md2md = new RealMd2md()
        let failed = false
        for (const [pageId] of expanded.pages) {
          try {
            const result = await buildManualPage({ pageId, sharedDocs: manualInputs, reader: manualReader, md2md, runtime,
              ...(dependencies.fetchImages ? { fetchImages: true } : {}),
              ...(presentation ? { presentation: { titleSuffix: presentation.title_suffix,
                ...(presentation.slug_prefix !== undefined ? { slugPrefix: presentation.slug_prefix } : {}),
                ...(presentation.displayed_sidebar !== undefined ? { displayedSidebar: presentation.displayed_sidebar } : {}) } } : {}) })
            if ('errors' in result) { failed = true; print(result.errors) }
            else for (const page of result.pages) { pages.push(page); builtByPage.set(page, pageId) }
          } catch (error) { failed = true; write(`Build failed for ${pageId}: ${error instanceof Error ? error.message : String(error)}\n`) }
        }
        if (failed) return 1
        await repairBuiltPages(pages, write)
        // Fetch mode rewrites image links to their published image-bed address before the
        // record attests the bytes, so the record's output digests cover exactly the bytes
        // the publication stages. The addresses themselves are deterministic (shared/<sha>),
        // so the sandbox build — no image bed configured — keeps its unprefixed bytes.
        // The uploader module loads lazily: its top level requires the AWS S3 client.
        if (options.imageBaseUrl !== undefined) {
          const { validateImageBaseUrl } = await import('../../lark/sharedImageUploader.js')
          const imageBaseUrl = validateImageBaseUrl(options.imageBaseUrl)
          for (const page of pages) for (const address of new Set(page.images.map(image => image.address))) {
            page.mdx = page.mdx.split(address).join(`${imageBaseUrl}/${address}`)
          }
        }
        const images = buildImageManifest(pages)
        // The manual record attests the final (repaired) bytes with the full input identity,
        // then a pure validation self-check fails the build before anything is staged.
        const tooling = dependencies.toolingCommit ?? await resolveToolingCommit(dependencies.repositoryRoot)
        const imagesJson = `${JSON.stringify(images, null, 2)}\n`
        const upstream = { repository: shared.sourceConfig.repository, dir: shared.manualConfig.source.dir,
          current: shared.lock.current, next: shared.lock.next }
        // Record identities stay group-relative so equal builds in different checkouts
        // (sandbox vs production) produce byte-identical records; record.group carries
        // the group directory itself.
        const configFiles = collectManualConfigFiles(shared)
        const cloudRecordFiles = new Map([...Object.entries(shared.manualConfig.cloud_pages ?? {})]
          .map(([logical, entry]) => [logical, `content/${entry.file}`]))
        const recordPages = [...builtByPage].map(([page, pageId]) => {
          const entry = expanded.pages.get(pageId)!
          return {
            logical: entry.cloud ? entry.cloud.logical : entry.config.source.file.slice(shared.manualConfig.source.dir.length + 1),
            ...(entry.config.metadata?.token !== undefined ? { token: entry.config.metadata.token } : {}),
            source: entry.cloud ? { kind: 'cloud' as const, file: cloudRecordFiles.get(entry.cloud.logical) ?? entry.config.source.file }
              : { kind: 'upstream' as const, file: entry.config.source.file,
                commit: entry.channel === 'next' ? shared.lock.next : entry.channel === 'retire-in-next' ? shared.lock.current : null },
            channel: entry.channel ?? ('current' as const),
            output: { path: `${page.manual}/${page.path}${page.extension ?? '.mdx'}`, mdx: page.mdx },
          }
        })
        const record = buildManualRecord({ group: group.name, manual: shared.manualConfig.publish.manual, upstream,
          tools: { zdoc: tooling }, config: { files: [...configFiles].map(([path, text]) => ({ path, text })) },
          images, pages: recordPages, artifacts: [{ path: 'images.json', text: imagesJson }] })
        const problems = validateManualRecord(record, { group: group.name, manual: shared.manualConfig.publish.manual, upstream,
          tools: { zdoc: tooling },
          config: { files: [...configFiles].map(([path, text]) => ({ path, sha256: sha256(text) })) },
          images: images.map(image => ({ source: image.original, sha256: image.sha256, address: image.address })),
          pages: recordPages.map(({ output: { path, mdx }, ...rest }) => ({ ...rest, output: { path, sha256: sha256(mdx) } })),
          outputs: [...recordPages.map(({ output: { path, mdx } }) => ({ path, sha256: sha256(mdx) })), { path: 'images.json', sha256: sha256(imagesJson) }] })
        if (problems.length) { print(problems); return 1 }
        await writeBuild(out, pages, images, [{ path: manualRecordPath(shared.manualConfig.publish.manual), text: `${JSON.stringify(record, null, 2)}\n` }])
        await dependencies.onBuilt?.(pages)
        for (const page of pages) print(page.notices)
        write(JSON.stringify({ pages: pages.map(page => ({ manual: page.manual, path: `${page.path}${page.extension ?? '.mdx'}`, notes: page.notes })), images: images.length,
          record: manualRecordPath(shared.manualConfig.publish.manual), plannedLocks: [] }, null, 2) + '\n')
        return 0
      } finally { await manualReader.dispose() }
    }
    const sharedDocs = await readSharedDocs(group.root, dependencies.repositoryRoot, dependencies.fetchContext ? [dependencies.fetchContext.page] : undefined, options.sharedConfig)
    if ('errors' in sharedDocs) { print(sharedDocs.errors); return 1 }
    const selected = [...sharedDocs.pages].filter(([page]) => options.page === undefined || page === options.page)
    if (!selected.length) throw new Error(options.page ? `Unknown shared page: ${options.page}` : 'No shared pages configured')
    const destinations = new Map<string, string>()
    for (const [page, { config }] of selected) for (const target of config.publish) {
      const destination = `${target.manual}/${target.path}.mdx`
      if (destinations.has(destination)) throw new Error(`Conflicting output destination ${destination}: ${destinations.get(destination)} and ${page}`)
      // A file cannot also serve as another output's parent directory.
      for (const existing of destinations.keys()) if (overlap(existing, destination)) throw new Error(`Conflicting output destinations: ${existing} and ${destination}`)
      destinations.set(destination, page)
    }
    const zdoc = new Map<string, ReturnType<typeof createZdocContentReader>>()
    for (const [, { config }] of selected) for (const { manual } of config.publish) {
      const publication = manualRegistry.find(entry => entry.id === manual)?.publications.en
      if (publication && !zdoc.has(manual)) zdoc.set(manual, createZdocContentReader({ checkout: dev, manualDirectory: publication.contentRoot }))
    }
    const reader = createBuildReader(repo, undefined, undefined, sharedDocs.sourceConfig.source_dir ?? 'site/en')
    const tocRepositoryRoot = dependencies.repositoryRoot
      ?? (basename(dirname(group.root)) === 'shared-docs' ? resolve(group.root, '../..') : undefined)
    let guidesAdapter: ReturnType<typeof createGuidesControlPlaneAdapter> | null = null
    const runtime = createBuildRuntime({ sharedDocs, reader, fetcher: dependencies.fetcher ?? new HttpImageFetcher(imageTimeoutMs), zdoc,
      // The Guides control plane stays lazy: non-guides groups must not require guides metadata.
      guides: dependencies.fetchContext
        ? { async getRecords() { return structuredClone(dependencies.fetchContext!.records) } }
        : { async getRecords() {
            if (!guidesAdapter) guidesAdapter = createGuidesControlPlaneAdapter({ repositoryRoot: tocRepositoryRoot, devRoot: dev })
            return guidesAdapter.getRecords()
          } },
      fetchContext: dependencies.fetchContext, readAcceptedImage: dependencies.readAcceptedImage })
    const pages: BuiltPage[] = [], plannedLocks: string[] = [], leftoverNotices: SharedDocsError[] = []
    let failed = false
    let retiredPages = new Set<string>()
    let knownGuidesSlugs: Set<string> | null = null
    if (!dependencies.fetchContext && dev && group.name === 'guides') {
      const readOptionalJson = async (rel: string): Promise<Record<string, unknown> | null> => {
        try { return JSON.parse(await readFile(join(dev, rel), 'utf8')) as Record<string, unknown> }
        catch (error) {
          if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null
          throw error
        }
      }
      const snapshotJson = await readOptionalJson('packages/docs-tooling/src/lark/meta/snapshots/guides-uat-last-success.json')
      const pubJson = await readOptionalJson(`generated/en/manifests/shared-pages/${group.name}/_publication.json`)
      const retiredNames = [
        ...(Array.isArray(snapshotJson?.retired_shared_pages) ? snapshotJson.retired_shared_pages : []),
        ...(Array.isArray(pubJson?.retired_shared_pages) ? pubJson.retired_shared_pages : []),
        ...(Array.isArray(pubJson?.retired_pages) ? pubJson.retired_pages.map((entry: any) => entry?.page) : []),
      ].filter((value): value is string => typeof value === 'string' && value.length > 0)
      if (retiredNames.length) {
        retiredPages = new Set(retiredNames)
        try {
          knownGuidesSlugs = new Set(
            (await runtime.records())
              .filter(record => record.placement_type === 'canonical')
              .map(record => record.slug),
          )
        } catch (error) {
          const errno = error as NodeJS.ErrnoException
          const message = error instanceof Error ? error.message : String(error)
          const isMissingFeishuSnapshot =
            (errno?.code === 'ENOENT' || /ENOENT/i.test(message)) &&
            /guides-uat-last-success\.json/i.test(message)
          if (!isMissingFeishuSnapshot) {
            write(`Build failed while loading Guides control plane: ${message}\n`)
            await reader.dispose()
            return 1
          }
          knownGuidesSlugs = new Set()
        }
      }
    }
    try {
      for (const [pageId] of selected) {
        if (!dependencies.fetchContext && retiredPages.has(pageId) && !knownGuidesSlugs?.has(pageId)) {
          leftoverNotices.push({
            code: 'RETIRE_DIR_LEFTOVER',
            page: pageId,
            file: group.file(`pages/${pageId}/page.yaml`),
            line: 1,
            channel: 'both',
            message: `Base record for retired page "${pageId}" was deleted; delete leftover directory ${group.file(`pages/${pageId}`)}/`,
          })
          continue
        }
        try {
          const result = await buildPage({ pageId, sharedDocs, reader, runtime, md2md: new RealMd2md() })
          if ('errors' in result) { failed = true; print(result.errors) }
          else { pages.push(...result.pages); if (result.planned) plannedLocks.push(pageId) }
        } catch (error) { failed = true; write(`Build failed for ${pageId}: ${error instanceof Error ? error.message : String(error)}\n`) }
      }
    } finally { await reader.dispose() }
    if (failed) return 1
    await repairBuiltPages(pages, write)
    const images = buildImageManifest(pages)
    await writeBuild(out, pages, images)
    await dependencies.onBuilt?.(pages)
    for (const notice of leftoverNotices) {
      write(`${notice.file ?? '<input>'}${notice.line ? `:${notice.line}` : ''} [${notice.page ?? '*'}/${notice.channel ?? 'both'}] ${notice.code}: ${notice.message}\n`)
    }
    for (const page of pages) print(page.notices)
    write(JSON.stringify({ pages: pages.map(page => ({ manual: page.manual, path: `${page.path}${page.extension ?? '.mdx'}`, notes: page.notes })), images: images.length, plannedLocks, ...(leftoverNotices.length ? { notices: leftoverNotices } : {}) }, null, 2) + '\n')
    return 0
  } catch (error) { write(`Build failed: ${error instanceof Error ? error.message : String(error)}\n`); return 1 }
}
