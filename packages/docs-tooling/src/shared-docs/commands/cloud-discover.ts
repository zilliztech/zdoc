import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { basename, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { DOC_HEADING_TAGS } from '../../../../docs-ui/src/shared/utils/docHeadingTags'
import { groupManuals } from '../adapters/group-context'
import { parseLock } from '../core/lock'
import { parseManualConfig } from '../core/manual-config'
import { parseVariables } from '../core/variables'
import type { PageLock } from '../core/types'
import {
  CLOUD_DISCOVERY_KIND,
  discoverCloudSurfaces,
  renderCloudDiscoveryMarkdown,
  type CloudDiscoveryInput,
  type CloudDiscoverySource,
  type PagePresence,
} from '../core/cloud-discovery'
import { loadCloudParamLexicon } from '../core/cloud-param-lexicon'
import { sdkRepositoryFor } from '../core/groups'
import { parseCloudStateConfig } from '../core/cloud-state'
import type { CloudCapabilitiesInput } from '../core/cloud-capabilities'

const requireFromHere = createRequire(import.meta.url)
const { parseLaneConfig } = requireFromHere('../../reference/common/upstream/lane-config.js') as {
  parseLaneConfig: (text: string, options?: { file?: string }) => {
    id: string
    capabilities?: CloudCapabilitiesInput
  }
}

/**
 * `shared-docs cloud-discover`: the manual-level shared-docs discovery entry point.
 *
 * It answers the question the proposal lanes structurally cannot ask: "for this group, which
 * Cloud-only surfaces exist at all?" Layer 1 only sees declared transforms and layer 2 only sees
 * `cloud-source.yaml` watchers, so a group with neither (every new SDK) is invisible. This
 * command scans the pinned upstream pages and the SDK tree, writes a read-only report, and with
 * `--emit-config` writes the proposed `cloud-source.yaml` + `cloud-source.lock.yaml` bytes into
 * its own output directory. The caller (the scheduled workflow) is the only thing that may copy
 * them into the repository, and a human merging that PR is the adoption decision (D4).
 *
 * It never writes into `shared-docs/`: the group files are hashed before and after the scan and
 * a changed hash fails the run, because a discovery that mutates its own input is not a report.
 */

export interface CloudDiscoverOptions {
  sharedDocs: string
  repo: string
  out: string
  sourceRepo?: string
  sourceRef?: string
  sourceTrack?: string
  /** Scan only files under this checkout-relative subtree (monorepo SDKs, e.g. go's `client`). */
  sourceSubpath?: string
  emitConfig?: boolean
  json?: boolean
}

const LEXICON_PATH = fileURLToPath(new URL('../core/cloud-param-lexicon.yaml', import.meta.url))
const MAX_BUFFER = 64 * 1024 * 1024

function git(repository: string, args: readonly string[]): string {
  return execFileSync('git', ['-C', repository, ...args], { encoding: 'utf8', maxBuffer: MAX_BUFFER, timeout: 120_000 })
}

function sha256(text: string): string {
  return createHash('sha256').update(text).digest('hex')
}

function listPagesAt(repository: string, pin: string, sourceDir: string): Set<string> {
  const listing = git(repository, ['ls-tree', '-r', '--name-only', '-z', pin, '--', sourceDir])
  const prefix = `${sourceDir}/`
  const pages = new Set<string>()
  for (const file of listing.split('\0')) {
    if (file.startsWith(prefix) && file.endsWith('.md')) pages.add(file.slice(prefix.length))
  }
  return pages
}

function readAt(repository: string, commit: string, file: string): string | undefined {
  try {
    return execFileSync('git', ['-C', repository, 'show', `${commit}:${file}`], { encoding: 'utf8', maxBuffer: MAX_BUFFER, timeout: 120_000 })
  } catch {
    return undefined
  }
}

/**
 * A deliberately light group reader: discovery needs `manual.yaml`, `lock.yaml` and (for
 * `milvus_values`) `Variables.json`, not the product-name/link/tab inputs a build needs. Reading
 * only these keeps a new group discoverable before its full publication surface exists, and it
 * lets a test point `--shared-docs` at a fixture outside the repository.
 */
async function readGroup(groupDir: string): Promise<{ manualConfig: import('../core/types').ManualConfig; lock: PageLock } | { errors: string[] }> {
  const read = async (file: string, optional = false): Promise<string | undefined> => {
    try {
      return await readFile(join(groupDir, file), 'utf8')
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT' || optional) return undefined
      throw error
    }
  }
  const groupName = basename(groupDir)
  const manualText = await read('manual.yaml')
  if (manualText === undefined) return { errors: [`${groupName}/manual.yaml does not exist`] }
  const variablesText = await read('Variables.json', true)
  const variables = parseVariables(variablesText ?? '{}', { file: 'Variables.json' })
  if ('errors' in variables) return { errors: variables.errors.map(error => `${error.code}: ${error.message}`) }
  const manual = parseManualConfig(manualText, {
    file: 'manual.yaml',
    manuals: groupManuals(groupName),
    betaValues: DOC_HEADING_TAGS.filter(tag => tag !== 'BYOC'),
    variables: variables.variables,
  })
  if ('errors' in manual) return { errors: manual.errors.map(error => `${error.code}: ${error.message}`) }
  const lockText = await read('lock.yaml')
  if (lockText === undefined) return { errors: [`${groupName}/lock.yaml does not exist`] }
  const lock = parseLock(lockText, { file: 'lock.yaml' })
  if ('errors' in lock) return { errors: lock.errors.map(error => `${error.code}: ${error.message}`) }
  return { manualConfig: manual.config, lock: lock.lock }
}

async function hashGroupFiles(groupDir: string): Promise<Record<string, string>> {
  const files = ['manual.yaml', 'source.yaml', 'lock.yaml', 'Variables.json', 'product-names.yaml', 'lane.yaml', 'cloud-source.yaml', 'cloud-source.lock.yaml']
  const hashes: Record<string, string> = {}
  for (const file of files) {
    try {
      hashes[file] = sha256(await readFile(join(groupDir, file), 'utf8'))
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
    }
  }
  return hashes
}

/**
 * The repository slug is part of the proposal, not of the checkout: the workflow passes
 * `--source-repo` as a local clone, while `cloud-source.yaml` must name `owner/repo`. The
 * checkout only proves the commit; a run without a slug still reports pages and surfaces but
 * cannot emit a config.
 */
function resolveSource(options: CloudDiscoverOptions, repository: string): CloudDiscoverySource | undefined {
  if (options.sourceRepo === undefined) return undefined
  const sourceRepo = resolve(options.sourceRepo)
  const ref = options.sourceRef ?? 'HEAD'
  const sha = git(sourceRepo, ['rev-parse', '--verify', `${ref}^{commit}`]).trim()
  if (!/^[0-9a-f]{40}$/.test(sha)) throw new Error(`source ref ${ref} did not resolve to a commit: ${sha}`)
  let track = options.sourceTrack
  if (track === undefined) {
    try {
      track = git(sourceRepo, ['rev-parse', '--abbrev-ref', 'HEAD']).trim()
    } catch {
      track = 'main'
    }
  }
  if (track === 'HEAD') track = 'main'
  return { repository, track, ref, sha, pinned: false }
}

export async function runCloudDiscover(
  options: CloudDiscoverOptions & { sourceRepository?: string },
  write: (text: string) => void = text => process.stdout.write(text),
  repositoryRoot = process.cwd(),
): Promise<number> {
  if (!options.sharedDocs) { write('cloud-discover requires --shared-docs\n'); return 2 }
  if (!options.repo) { write('cloud-discover requires --repo (the upstream docs checkout)\n'); return 2 }
  if (!options.out) { write('cloud-discover requires --out\n'); return 2 }

  const groupDir = resolve(repositoryRoot, options.sharedDocs)
  const groupName = basename(groupDir)
  const before = await hashGroupFiles(groupDir)

  const group = await readGroup(groupDir)
  if ('errors' in group) {
    for (const error of group.errors) write(`${error}\n`)
    return 2
  }
  // The group's lane.yaml declares capabilities (markers, lexicon exclusions/test globs,
  // upstream-contribution policy). It is optional for synthetic fixtures; when present it is
  // validated fail-closed by the shared lane-config loader.
  let laneCapabilities: CloudCapabilitiesInput | undefined
  try {
    const laneText = await readFile(join(groupDir, 'lane.yaml'), 'utf8')
    const laneConfig = parseLaneConfig(laneText, { file: `shared-docs/${groupName}/lane.yaml` })
    if (laneConfig.id !== groupName) {
      write(`LANE_CONFIG_SEMANTIC_INVALID: lane.yaml id ${laneConfig.id} does not match group ${groupName}\n`)
      return 2
    }
    laneCapabilities = laneConfig.capabilities
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
      write(`${error instanceof Error ? error.message : String(error)}\n`)
      return 2
    }
  }
  const lexiconFile = laneCapabilities?.lexicon?.file
  const lexiconPath = lexiconFile !== undefined && lexiconFile !== ''
    ? resolve(repositoryRoot, lexiconFile)
    : LEXICON_PATH
  const lexiconText = await readFile(lexiconPath, 'utf8')
  const parsedLexicon = loadCloudParamLexicon(lexiconText, { file: 'cloud-param-lexicon.yaml' })
  if ('errors' in parsedLexicon) {
    for (const error of parsedLexicon.errors) write(`${error.code}: ${error.message}\n`)
    return 2
  }

  const sourceDir = group.manualConfig.source.dir
  const docsRepo = resolve(options.repo)
  let currentPages: Set<string> | undefined
  let nextPages: Set<string> | undefined
  try {
    currentPages = listPagesAt(docsRepo, group.lock.current, sourceDir)
    nextPages = listPagesAt(docsRepo, group.lock.next, sourceDir)
  } catch (error) {
    // An unreadable pin degrades presence to `unknown`; it must not abort a page-prose scan
    // that does not need the tree.
    write(`warning: upstream pins are unreadable (${error instanceof Error ? error.message.split('\n')[0] : String(error)}); presence is unknown\n`)
  }
  const pages = [...(nextPages ?? currentPages ?? new Set<string>())].sort()
  const presence = (page: string): PagePresence => {
    if (currentPages === undefined || nextPages === undefined) return 'unknown'
    if (currentPages.has(page) && nextPages.has(page)) return 'present'
    if (!currentPages.has(page) && !nextPages.has(page)) return 'absent'
    // A page that exists at only one pin is still an upstream identity; registering it as a
    // cloud page would collide in the channel that publishes it.
    return 'present'
  }
  const bodyCache = new Map<string, string | undefined>()
  const pageBody = (page: string): string | undefined => {
    if (nextPages === undefined) return undefined
    if (!bodyCache.has(page)) bodyCache.set(page, readAt(docsRepo, group.lock.next, `${sourceDir}/${page}`))
    return bodyCache.get(page)
  }

  const sourceRepo = options.sourceRepo === undefined ? undefined : resolve(options.sourceRepo)
  const repository = options.sourceRepository ?? sdkRepositoryFor(groupName) ?? ''
  let source: CloudDiscoverySource | undefined
  let sourceFiles: string[] = []
  const sourceSubpath = options.sourceSubpath?.replace(/^\/+|\/+$/g, '')
  try {
    source = resolveSource(options, repository)
    if (source !== undefined) {
      sourceFiles = git(sourceRepo!, ['ls-tree', '-r', '--name-only', '-z', source.sha]).split('\0').filter(Boolean)
      // A monorepo checkout is narrowed before the caps apply, so a subtree-sized SDK is not
      // billed against a monorepo-sized file count.
      if (sourceSubpath !== undefined && sourceSubpath !== '') {
        sourceFiles = sourceFiles.filter(file => file === sourceSubpath || file.startsWith(`${sourceSubpath}/`))
      }
    }
  } catch (error) {
    write(`cloud-discover: cannot read the SDK checkout: ${error instanceof Error ? error.message.split('\n')[0] : String(error)}\n`)
    return 2
  }
  if (source !== undefined && !source.repository) {
    write('warning: no SDK repository slug is known for this group; the report has no config proposal\n')
  }

  const configPresent = await readFile(join(groupDir, 'cloud-source.yaml'), 'utf8').then(() => true, error => {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return false
    throw error
  })

  const stateText = await readFile(join(groupDir, 'cloud-state.yaml'), 'utf8').catch(error => {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined
    throw error
  })
  const parsedState = parseCloudStateConfig(stateText, { file: 'shared-docs/' + groupName + '/cloud-state.yaml' })
  if ('errors' in parsedState) {
    for (const error of parsedState.errors) write(`${error.code}: ${error.message}\n`)
    return 2
  }

  // A new watcher must start before the files that introduced its surface. Pinning the scanned
  // head would make the first layer-2 refresh diff an empty range and wait for an unrelated
  // change; the parent of the earliest "add" commit makes the whole surface visible once.
  const pinCache = new Map<string, string>()
  const sourcePin = (files: readonly string[]): string | undefined => {
    if (source === undefined || sourceRepo === undefined) return undefined
    const key = [...files].sort().join('\n')
    if (pinCache.has(key)) return pinCache.get(key)
    try {
      const first = execFileSync('git', ['-C', sourceRepo, 'log', '--reverse', '--format=%H', '--diff-filter=AR', '--', ...files], {
        encoding: 'utf8', maxBuffer: MAX_BUFFER, timeout: 120_000,
      }).split('\n').map(line => line.trim()).find(Boolean)
      if (!first) return undefined
      let pin: string
      try {
        pin = git(sourceRepo, ['rev-parse', `${first}^`]).trim()
      } catch {
        // The surface was introduced by the root commit; no parent exists. The root is the
        // closest honest pin and the caller falls back to the scanned head only if history is
        // missing entirely (a shallow clone).
        pin = git(sourceRepo, ['rev-list', '--max-parents=0', 'HEAD']).trim()
      }
      if (!/^[0-9a-f]{40}$/.test(pin)) return undefined
      pinCache.set(key, pin)
      return pin
    } catch {
      return undefined
    }
  }

  const input: CloudDiscoveryInput = {
    group: groupName,
    manual: group.manualConfig,
    lexicon: parsedLexicon.lexicon,
    ...(laneCapabilities === undefined ? {} : { capabilities: laneCapabilities }),
    source: source !== undefined && source.repository ? source : null,
    configPresent,
    pages,
    pageBody,
    pagePresence: presence,
    sourceFiles,
    sourceText: file => (source === undefined ? undefined : readAt(sourceRepo!, source.sha, file)),
    sourcePin,
    cloudState: parsedState.state,
  }
  const report = discoverCloudSurfaces(input)

  const outDir = resolve(options.out)
  await mkdir(outDir, { recursive: true })
  await writeFile(join(outDir, 'cloud-discovery.json'), `${JSON.stringify(report, null, 2)}\n`)
  await writeFile(join(outDir, 'cloud-discovery.md'), renderCloudDiscoveryMarkdown(report))
  if (options.emitConfig && report.proposal !== null) {
    const proposed = join(outDir, 'proposed')
    await mkdir(proposed, { recursive: true })
    await writeFile(join(proposed, 'cloud-source.yaml'), report.proposal.configText)
    await writeFile(join(proposed, 'cloud-source.lock.yaml'), report.proposal.lockText)
  }

  const after = await hashGroupFiles(groupDir)
  if (JSON.stringify(before) !== JSON.stringify(after)) {
    write('cloud-discover changed its own input; the run is invalid\n')
    return 3
  }

  if (options.json) {
    write(`${JSON.stringify(report, null, 2)}\n`)
  } else {
    write(`${CLOUD_DISCOVERY_KIND}: ${groupName}\n`)
    write(`source: ${report.source === null ? '(none)' : `${report.source.repository || '(unknown repository)'} ${report.source.track} @ ${report.source.sha}`}\n`)
    write(`page candidates: ${report.pages.candidates.length} (omitted ${report.pages.omitted_candidates}, unscanned pages ${report.pages.unscanned_pages}); source surfaces: ${report.surfaces.candidates.length} (omitted ${report.surfaces.omitted_candidates}); lexicon gaps: ${report.lexicon_gaps.length} (omitted ${report.lexicon_gaps_omitted})\n`)
    write(`truncation: pages=${report.pages.truncated}, surfaces=${report.surfaces.truncated} (skipped files ${report.surfaces.skipped_files}, filtered test ${report.surfaces.filtered_files.test} / generated ${report.surfaces.filtered_files.generated})\n`)
    write(`config proposal: ${report.proposal === null ? `none (${report.proposal_skipped ?? 'nothing actionable'})` : `${report.proposal.watchers.length} watcher(s)`}\n`)
    write(`report: ${join(outDir, 'cloud-discovery.md')}\n`)
  }
  return 0
}