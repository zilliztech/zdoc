import { loadFeatureCatalog } from '../../../features/adapters/catalog.ts'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, lstatSync, readdirSync, readFileSync, realpathSync } from 'node:fs'
import { isAbsolute, join, relative, resolve, sep } from 'node:path'
import { resolvePinnedGuidesPathsFromTree } from '../../../shared-docs/adapters/guides-config'
import { CLOUD_RESERVED_PAGE_IDS, parseCloudPageConfig, validateCloudPageId } from '../../core/config'
import { DEFAULT_CLOUD_BETA_VALUES } from '../fs-reader'
import {
  CLOUD_GUIDES_MANIFEST_DIR,
  cloudActiveStatePath,
  cloudPublicationPath,
  cloudReceiptPath,
  validateCloudHandoffReceipt,
  validateCloudPublicationAuthority,
  type CloudPublicationAuthority,
} from '../../core/handoff/receipt'
import {
  cloudNavigationDigest,
  createCloudRoutingContext,
  normalizeCloudPageUrl,
  tryNormalizeCloudPageUrl,
  type CloudRoutingContext,
  type CloudRoutingRecordInput,
} from '../../core/handoff/routing'
import {
  CLOUD_ACTIVE_SCHEMA_VERSION,
  CLOUD_GROUP,
  CLOUD_LOCALE,
  parseActiveCloudRegistry,
  type ActiveCloudRegistry,
  type CloudPublishTarget,
  type CloudSnapshotMetadata,
} from '../../core/handoff/source-state'
import type { CloudPageReceipt } from '../../core/types'

const CLOUD_PAGES_ROOT = 'cloud-docs/guides/pages'
const CLOUD_CONFIG_ROOT = 'config/guides/en'

export interface PinnedCloudConfigTexts {
  features?: ReturnType<typeof loadFeatureCatalog>
  variablesJsonText: string
  productNamesYamlText: string | undefined
  tabsRulesYamlText: string | undefined
  fragments: Map<string, string>
  sharedConfigSha256: string
}

export interface PinnedCloudPageInput {
  page: string
  pageYamlText: string
  sourceMdText: string
  publish: CloudPublishTarget[]
  legacyFeishuDocToken: string | null
  inputsSha256: string
  treeFiles: string[]
}

function git(repositoryRoot: string, args: string[], encoding: BufferEncoding | 'buffer' = 'utf8'): string | Buffer {
  return execFileSync('git', ['-C', repositoryRoot, ...args], {
    encoding: encoding === 'buffer' ? undefined : encoding,
    maxBuffer: 64 * 1024 * 1024,
  })
}

function sha256Text(value: string | Buffer): string {
  return createHash('sha256').update(value).digest('hex')
}

function assertWithin(root: string, target: string, label: string): void {
  const realRoot = realpathSync(resolve(root))
  const realTarget = realpathSync(resolve(target))
  const rel = relative(realRoot, realTarget)
  if (rel === '..' || rel.startsWith(`..${sep}`) || isAbsolute(rel)) {
    throw new Error(`${label} escapes root ${root}: ${target}`)
  }
}

export function readRegularJsonIfExists(
  root: string,
  relPath: string,
  label: string,
): unknown | null {
  const fullPath = join(root, relPath)
  let stat
  try {
    stat = lstatSync(fullPath)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null
    throw error
  }
  if (!stat.isFile() || stat.isSymbolicLink()) {
    throw new Error(`${label} must be a regular non-symlink file: ${relPath}`)
  }
  assertWithin(root, fullPath, label)
  return JSON.parse(readFileSync(fullPath, 'utf8'))
}

export function readCloudActiveState(baselineRoot: string): ActiveCloudRegistry | null {
  const relPath = cloudActiveStatePath()
  const fullPath = join(baselineRoot, relPath)
  if (!existsSync(fullPath)) return null
  const stat = lstatSync(fullPath)
  if (!stat.isFile() || stat.isSymbolicLink()) {
    throw new Error(`Cloud active state must be a regular non-symlink file: ${relPath}`)
  }
  assertWithin(baselineRoot, fullPath, 'Cloud active state')
  return parseActiveCloudRegistry(readFileSync(fullPath, 'utf8'))
}

export function readCloudPublicationAuthority(baselineRoot: string): CloudPublicationAuthority | null {
  const data = readRegularJsonIfExists(baselineRoot, cloudPublicationPath(), 'Cloud publication authority')
  return data ? validateCloudPublicationAuthority(data) : null
}

export function readCloudReceipt(
  baselineRoot: string,
  pageId: string,
  expectedPublish?: ReadonlyArray<CloudPublishTarget>,
): CloudPageReceipt {
  const relPath = cloudReceiptPath(pageId)
  const data = readRegularJsonIfExists(baselineRoot, relPath, `Cloud page receipt (${pageId})`)
  if (!data) {
    throw new Error(`Missing cloud page receipt: ${relPath}`)
  }
  return validateCloudHandoffReceipt(data, pageId, expectedPublish)
}

export function readAllClaimedCloudOutputPaths(
  baselineRoot: string,
  active: ActiveCloudRegistry | null,
): Map<string, { page: string; page_url: string }> {
  const claimed = new Map<string, { page: string; page_url: string }>()
  const pageUrlByPageId = new Map<string, string>()
  for (const entry of active?.pages || []) {
    pageUrlByPageId.set(entry.page, entry.page_url)
    for (const out of entry.outputs || []) {
      const prefix = out.manual === 'guides-byoc' ? 'content/en/byoc/' : 'content/en/guides/'
      claimed.set(`${prefix}${out.path}.md`, { page: entry.page, page_url: entry.page_url })
    }
  }
  const manifestDir = join(baselineRoot, CLOUD_GUIDES_MANIFEST_DIR)
  if (!existsSync(manifestDir)) return claimed
  const dirStat = lstatSync(manifestDir)
  if (!dirStat.isDirectory() || dirStat.isSymbolicLink()) {
    throw new Error(`Cloud manifests directory must be a regular directory: ${CLOUD_GUIDES_MANIFEST_DIR}`)
  }
  for (const entry of readdirSync(manifestDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    if (!entry.name.endsWith('.json')) continue
    if (entry.name === 'active.json' || entry.name === '_publication.json') continue
    const full = join(manifestDir, entry.name)
    const stat = lstatSync(full)
    if (!stat.isFile() || stat.isSymbolicLink()) {
      throw new Error(`Cloud receipt entry must be a regular file: ${CLOUD_GUIDES_MANIFEST_DIR}/${entry.name}`)
    }
    const pageId = entry.name.slice(0, -'.json'.length)
    const receipt = validateCloudHandoffReceipt(JSON.parse(readFileSync(full, 'utf8')), pageId)
    const pageUrl = pageUrlByPageId.get(pageId) || pageId
    for (const out of receipt.outputs) {
      claimed.set(out.path, { page: pageId, page_url: pageUrl })
    }
  }
  return claimed
}

function listPinnedTreeEntries(
  repositoryRoot: string,
  masterCommit: string,
  repoDir: string,
): Array<{ mode: string; type: string; sha: string; path: string }> {
  let stdout: string
  try {
    stdout = git(repositoryRoot, ['ls-tree', '-r', '-z', masterCommit, '--', repoDir]) as string
  } catch {
    return []
  }
  if (!stdout) return []
  const entries: Array<{ mode: string; type: string; sha: string; path: string }> = []
  for (const record of stdout.split('\0')) {
    if (!record) continue
    const tabIndex = record.indexOf('\t')
    if (tabIndex < 0) continue
    const header = record.slice(0, tabIndex).split(' ')
    const entryPath = record.slice(tabIndex + 1)
    const mode = header[0]
    const type = header[1]
    const sha = header[2]
    if (mode === '120000') {
      throw new Error(`Symlink entry in pinned commit ${masterCommit} is forbidden: ${entryPath}`)
    }
    entries.push({ mode, type, sha, path: entryPath })
  }
  return entries.sort((a, b) => a.path.localeCompare(b.path))
}

function readPinnedBlobText(repositoryRoot: string, sha: string, displayPath: string): string {
  const buf = git(repositoryRoot, ['cat-file', 'blob', sha], 'buffer') as Buffer
  if (buf.includes(0)) {
    throw new Error(`Binary NUL byte in pinned Git text file is forbidden: ${displayPath}`)
  }
  return buf.toString('utf8')
}

export function pinnedCloudPages(repositoryRoot: string, masterCommit: string): Set<string> {
  const entries = listPinnedTreeEntries(repositoryRoot, masterCommit, CLOUD_PAGES_ROOT)
  const pages = new Set<string>()
  const prefix = `${CLOUD_PAGES_ROOT}/`
  for (const entry of entries) {
    if (!entry.path.startsWith(prefix)) continue
    const rel = entry.path.slice(prefix.length)
    const slash = rel.indexOf('/')
    if (slash <= 0) continue
    const pageId = rel.slice(0, slash)
    if (CLOUD_RESERVED_PAGE_IDS.has(pageId)) continue
    if ('errors' in validateCloudPageId(pageId, { file: entry.path, page: pageId })) continue
    pages.add(pageId)
  }
  return pages
}

export function readPinnedCloudConfigTexts(
  repositoryRoot: string,
  masterCommit: string,
): PinnedCloudConfigTexts {
  const features = loadFeatureCatalog(repositoryRoot, masterCommit)
  const configEntries = listPinnedTreeEntries(repositoryRoot, masterCommit, CLOUD_CONFIG_ROOT)
  const legacyEntries = listPinnedTreeEntries(repositoryRoot, masterCommit, 'shared-docs/guides/config/en')
  const tabsEntries = listPinnedTreeEntries(repositoryRoot, masterCommit, 'shared-docs/guides/presentation')
  const treePaths = [
    ...configEntries.map(e => e.path),
    ...legacyEntries.map(e => e.path),
  ]
  const resolved = resolvePinnedGuidesPathsFromTree('en', treePaths)
  const byPath = new Map(
    [...configEntries, ...legacyEntries, ...tabsEntries].map(e => [e.path, e.sha]),
  )

  const readRequired = (repoPath: string): string => {
    const sha = byPath.get(repoPath)
    if (!sha) {
      throw new Error(`Missing pinned cloud config file in ${masterCommit}: ${repoPath}`)
    }
    return readPinnedBlobText(repositoryRoot, sha, repoPath)
  }
  const readOptional = (repoPath: string): string | undefined => {
    const sha = byPath.get(repoPath)
    return sha ? readPinnedBlobText(repositoryRoot, sha, repoPath) : undefined
  }

  const variablesJsonText = readRequired(resolved.variablesPath)
  const productNamesYamlText = resolved.productNamesPath ? readOptional(resolved.productNamesPath) : undefined
  const tabsRulesYamlText = readOptional('shared-docs/guides/presentation/cloud-sdk-tabs.yaml')

  const fragments = new Map<string, string>()
  const fragmentPrefix = resolved.fragmentsPrefix
  for (const entry of [...configEntries, ...legacyEntries].sort((a, b) => a.path.localeCompare(b.path))) {
    if (!entry.path.startsWith(fragmentPrefix) || entry.type !== 'blob') continue
    const rel = entry.path.slice(fragmentPrefix.length)
    fragments.set(rel, readPinnedBlobText(repositoryRoot, entry.sha, entry.path))
  }

  const sharedConfigSha256 = sha256Text(
    JSON.stringify({
      ...(features.size ? { features: [...features.values()] } : {}),
      variablesPath: resolved.variablesPath,
      variablesSha256: sha256Text(variablesJsonText),
      productNamesPath: resolved.productNamesPath ?? null,
      productNamesSha256: productNamesYamlText !== undefined ? sha256Text(productNamesYamlText) : null,
      tabsRulesSha256: tabsRulesYamlText !== undefined ? sha256Text(tabsRulesYamlText) : null,
      fragments: [...fragments.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([rel, text]) => [rel, sha256Text(text)]),
    }),
  )

  return {
    features,
    variablesJsonText,
    productNamesYamlText,
    tabsRulesYamlText,
    fragments,
    sharedConfigSha256,
  }
}

export function readPinnedCloudPageInputs(
  repositoryRoot: string,
  masterCommit: string,
  pageId: string,
  sharedConfigSha256: string,
): PinnedCloudPageInput {
  const pageDir = `${CLOUD_PAGES_ROOT}/${pageId}`
  const entries = listPinnedTreeEntries(repositoryRoot, masterCommit, pageDir)
  if (entries.length === 0) {
    throw new Error(`OWNERSHIP_CONFIG_MISSING: Pinned cloud page directory is missing in ${masterCommit}: ${pageDir}`)
  }
  const byPath = new Map(entries.map(e => [e.path, e.sha]))
  const pageYamlPath = `${pageDir}/page.yaml`
  const sourceMdPath = `${pageDir}/source.md`
  const pageYamlSha = byPath.get(pageYamlPath)
  const sourceMdSha = byPath.get(sourceMdPath)
  if (!pageYamlSha || !sourceMdSha) {
    throw new Error(
      `OWNERSHIP_CONFIG_MISSING: Cloud page "${pageId}" must contain both page.yaml and source.md in ${masterCommit}`,
    )
  }
  const pageYamlText = readPinnedBlobText(repositoryRoot, pageYamlSha, pageYamlPath)
  const sourceMdText = readPinnedBlobText(repositoryRoot, sourceMdSha, sourceMdPath)
  const parsed = parseCloudPageConfig(pageId, pageYamlText, {
    file: pageYamlPath,
    page: pageId,
    betaValues: DEFAULT_CLOUD_BETA_VALUES,
  })
  if ('errors' in parsed) {
    throw new Error(`${parsed.errors[0].code}: ${parsed.errors[0].message}`)
  }
  const treeFiles = entries.map(e => e.path.slice(`${pageDir}/`.length)).sort()
  const inputsSha256 = sha256Text(
    JSON.stringify({
      page: pageId,
      pageYamlSha256: sha256Text(pageYamlText),
      sourceMdSha256: sha256Text(sourceMdText),
      sharedConfigSha256,
      publish: parsed.config.publish,
      treeFiles,
    }),
  )
  return {
    page: pageId,
    pageYamlText,
    sourceMdText,
    publish: parsed.config.publish.map(item => ({ manual: item.manual, path: item.path })),
    legacyFeishuDocToken: parsed.config.legacy_feishu?.doc_token ?? null,
    inputsSha256,
    treeFiles,
  }
}

export function computePinnedCloudInputs(input: {
  repositoryRoot: string
  masterCommit: string
  pages: Iterable<string>
  navigationByPageUrl?: Map<string, { page_url: string; digest: string; channel?: 'current' | 'next' | 'retire-in-next' }>
}): {
  availablePages: Set<string>
  configTexts: PinnedCloudConfigTexts
  byPageId: Map<string, PinnedCloudPageInput>
  publishByPageId: Map<string, CloudPublishTarget[]>
} {
  const availablePages = pinnedCloudPages(input.repositoryRoot, input.masterCommit)
  const configTexts = readPinnedCloudConfigTexts(input.repositoryRoot, input.masterCommit)
  const byPageId = new Map<string, PinnedCloudPageInput>()
  const publishByPageId = new Map<string, CloudPublishTarget[]>()
  for (const page of new Set(input.pages)) {
    if (!availablePages.has(page)) continue
    const loaded = readPinnedCloudPageInputs(
      input.repositoryRoot,
      input.masterCommit,
      page,
      configTexts.sharedConfigSha256,
    )
    byPageId.set(page, loaded)
    publishByPageId.set(page, loaded.publish)
  }
  return {
    availablePages,
    configTexts,
    byPageId,
    publishByPageId,
  }
}

export function computeCloudCacheIdentity(input: {
  page: string
  pageUrl: string
  pinnedInput: PinnedCloudPageInput
  navigation?: {
    title?: string | null
    slug?: string | null
    sidebar_label?: string | null
    sidebar_position?: number | null
    channel?: 'current' | 'next' | 'retire-in-next'
    parent_page_url?: string | null
  }
}): { inputsSha256: string; navigationDigest: string } {
  const navigationDigest = cloudNavigationDigest(input.navigation || {})
  const inputsSha256 = sha256Text(
    JSON.stringify({
      page: input.page,
      page_url: normalizeCloudPageUrl(input.pageUrl),
      pinned_inputs_sha256: input.pinnedInput.inputsSha256,
      navigation_digest: navigationDigest,
    }),
  )
  return { inputsSha256, navigationDigest }
}

export function createCloudFetchRoutingContext(input: {
  repositoryRoot: string
  baselineRoot: string
  masterCommit: string
  site?: string
  records: ReadonlyArray<CloudRoutingRecordInput>
  navigationByPageUrl?: Map<
    string,
    {
      title?: string | null
      slug?: string | null
      sidebar_label?: string | null
      sidebar_position?: number | null
      channel?: 'current' | 'next' | 'retire-in-next'
      parent_page_url?: string | null
    }
  >
}): {
  routing: CloudRoutingContext
  pinned: ReturnType<typeof computePinnedCloudInputs>
} {
  const site = input.site || 'en'
  const availablePages = site === 'en'
    ? pinnedCloudPages(input.repositoryRoot, input.masterCommit)
    : new Set<string>()
  const active = site === 'en'
    ? readCloudActiveState(input.baselineRoot)
    : null
  const claimedOutputPaths = site === 'en'
    ? readAllClaimedCloudOutputPaths(input.baselineRoot, active)
    : new Map<string, { page: string; page_url: string }>()

  const referencedPages = new Set<string>()
  for (const record of input.records) {
    const link = String(record.doc_link || '').trim()
    const match = /\/cloud-docs\/guides\/pages\/([a-z0-9]+(?:-[a-z0-9]+)*)\/?$/.exec(link)
    if (match && availablePages.has(match[1])) referencedPages.add(match[1])
  }
  const pinned = site === 'en' && referencedPages.size > 0
    ? computePinnedCloudInputs({
        repositoryRoot: input.repositoryRoot,
        masterCommit: input.masterCommit,
        pages: referencedPages,
      })
    : {
        availablePages,
        configTexts: {
          variablesJsonText: '{}',
          productNamesYamlText: undefined,
          tabsRulesYamlText: undefined,
          fragments: new Map<string, string>(),
          sharedConfigSha256: sha256Text('empty'),
        },
        byPageId: new Map<string, PinnedCloudPageInput>(),
        publishByPageId: new Map<string, CloudPublishTarget[]>(),
      }

  const cloudInputsByPageUrl = new Map<string, CloudSnapshotMetadata>()
  for (const record of input.records) {
    const link = String(record.doc_link || '').trim()
    const match = /\/cloud-docs\/guides\/pages\/([a-z0-9]+(?:-[a-z0-9]+)*)\/?$/.exec(link)
    if (!match) continue
    const page = match[1]
    const loaded = pinned.byPageId.get(page)
    const pageUrl = tryNormalizeCloudPageUrl(record.page_url)
    if (!loaded || !pageUrl) continue
    const nav = input.navigationByPageUrl?.get(pageUrl)
    const { inputsSha256, navigationDigest } = computeCloudCacheIdentity({
      page,
      pageUrl,
      pinnedInput: loaded,
      navigation: nav,
    })
    cloudInputsByPageUrl.set(pageUrl, {
      group: CLOUD_GROUP,
      page,
      page_url: pageUrl,
      record: cloudReceiptPath(page),
      inputs_sha256: inputsSha256,
      navigation_digest: navigationDigest,
      channel: nav?.channel || record.channel || 'current',
      publish: loaded.publish,
      last_seen_record_id: record.record_id,
    })
  }

  // Cut-over bootstrap aliases: canonical records already pointing at a pinned
  // cloud page claim that page's legacy Feishu token until the activation run
  // records it in the active registry, so ref records keep resolving.
  const pendingCandidates = new Map<string, Set<string>>()
  for (const record of input.records) {
    if (record.placement_type && record.placement_type !== 'canonical') continue
    const link = String(record.doc_link || '').trim()
    const match = /\/cloud-docs\/guides\/pages\/([a-z0-9]+(?:-[a-z0-9]+)*)\/?$/.exec(link)
    if (!match) continue
    const token = pinned.byPageId.get(match[1])?.legacyFeishuDocToken
    const pageUrl = tryNormalizeCloudPageUrl(record.page_url)
    if (!token || !pageUrl) continue
    if (!pendingCandidates.has(token)) pendingCandidates.set(token, new Set())
    pendingCandidates.get(token)!.add(pageUrl)
  }
  const pendingLegacyAliases = new Map<string, string>()
  const pendingLegacyAliasConflicts: Array<{ token: string; page_urls: string[] }> = []
  for (const [token, pageUrls] of pendingCandidates) {
    if (pageUrls.size === 1) pendingLegacyAliases.set(token, [...pageUrls][0])
    else pendingLegacyAliasConflicts.push({ token, page_urls: [...pageUrls].sort() })
  }

  const routing = createCloudRoutingContext({
    site,
    records: input.records,
    availablePages,
    active: active || {
      schema_version: CLOUD_ACTIVE_SCHEMA_VERSION,
      locale: CLOUD_LOCALE,
      group: CLOUD_GROUP,
      pages: [],
    },
    publishByPageId: pinned.publishByPageId,
    cloudInputsByPageUrl,
    claimedOutputPaths,
    pendingLegacyAliases,
    pendingLegacyAliasConflicts,
  })

  return { routing, pinned }
}
