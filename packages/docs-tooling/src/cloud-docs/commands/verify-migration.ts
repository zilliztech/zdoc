import { existsSync } from 'node:fs'
import { lstat, mkdir, readFile, realpath, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { collectReferences } from '../../shared-docs/core/links/references.ts'
import { createCloudCompileAdapters } from '../adapters/code-variant-filter.ts'
import { DevSnapshotReader } from '../adapters/dev-snapshot-reader.ts'
import {
  DEFAULT_CLOUD_BETA_VALUES,
  inferCloudRepositoryRoot,
  readCloudGroup,
} from '../adapters/fs-reader.ts'
import { createCloudPreprocessAdapter } from '../adapters/md2md.ts'
import { buildZdocSiteIndex } from '../adapters/zdoc-site-index.ts'
import { compileCloudPage } from '../core/compile.ts'
import {
  compareMigrationEquivalence,
  type EquivalenceManualInput,
  type EquivalencePageReport,
} from '../core/equivalence-diff.ts'
import {
  buildFeishuLinkIndex,
  parseLinkOverridesJson,
  type LinkOverrideEntry,
} from '../core/feishu-link-rewriter.ts'
import { normalizeRoutePath, pageRouteForManual } from '../core/links.ts'
import type { CloudDocsError, CloudManual, CloudReleaseChannel } from '../core/types.ts'
import { formatCloudDiagnostic } from '../core/types.ts'

export interface VerifyMigrationOptions {
  devRef: string
  root: string
  pages?: string[]
  sharedConfig?: string
  repositoryRoot?: string
  devSha?: string
  linkOverrides?: string
  reportOut?: string
  json?: boolean
}

function splitPageArg(value: string): string[] {
  return value
    .split(',')
    .map(part => part.trim())
    .filter(Boolean)
}

export function parseVerifyMigrationArgs(argv: readonly string[]): VerifyMigrationOptions {
  let devRef: string | undefined
  let root = 'cloud-docs/guides'
  const pages: string[] = []
  let sharedConfig: string | undefined
  let repositoryRoot: string | undefined
  let devSha: string | undefined
  let linkOverrides: string | undefined
  let reportOut: string | undefined
  let json = false

  const readValue = (index: number, flag: string): string => {
    const value = argv[index + 1]
    if (!value || value.startsWith('--')) {
      throw new Error(`Missing value for ${flag}`)
    }
    return value
  }

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    if (arg === '--dev-ref') {
      devRef = readValue(i, '--dev-ref')
      i += 1
    } else if (arg === '--root') {
      root = readValue(i, '--root')
      i += 1
    } else if (arg === '--page' || arg === '--pages') {
      pages.push(...splitPageArg(readValue(i, arg)))
      i += 1
    } else if (arg === '--shared-config') {
      sharedConfig = readValue(i, '--shared-config')
      i += 1
    } else if (arg === '--repository-root') {
      repositoryRoot = readValue(i, '--repository-root')
      i += 1
    } else if (arg === '--dev-sha') {
      devSha = readValue(i, '--dev-sha')
      i += 1
    } else if (arg === '--link-overrides') {
      linkOverrides = readValue(i, '--link-overrides')
      i += 1
    } else if (arg === '--report-out') {
      reportOut = readValue(i, '--report-out')
      i += 1
    } else if (arg === '--json') {
      json = true
    } else {
      throw new Error(`Unknown or unsupported cloud-docs verify-migration option: ${arg}`)
    }
  }

  if (!devRef) {
    throw new Error('Missing required --dev-ref option for cloud-docs verify-migration')
  }

  return {
    devRef,
    root,
    ...(pages.length > 0 ? { pages } : {}),
    ...(sharedConfig !== undefined ? { sharedConfig } : {}),
    ...(repositoryRoot !== undefined ? { repositoryRoot } : {}),
    ...(devSha !== undefined ? { devSha } : {}),
    ...(linkOverrides !== undefined ? { linkOverrides } : {}),
    ...(reportOut !== undefined ? { reportOut } : {}),
    ...(json ? { json } : {}),
  }
}

async function writeReportFile(reportPath: string, content: string): Promise<void> {
  const resolved = resolve(reportPath)
  await mkdir(dirname(resolved), { recursive: true })
  await writeFile(resolved, content, 'utf8')
}

export interface VerifyMigrationExecutionResult {
  ok: boolean
  devRef: string
  devCommitSha?: string
  pages: EquivalencePageReport[]
  errors: CloudDocsError[]
}

export async function executeVerifyMigration(
  options: VerifyMigrationOptions,
): Promise<VerifyMigrationExecutionResult> {
  const inferredRepoRoot = options.repositoryRoot
    ? resolve(options.repositoryRoot)
    : inferCloudRepositoryRoot(options.root)
  const repoRoot = inferredRepoRoot ?? process.cwd()

  const reader = await DevSnapshotReader.create({
    devRef: options.devRef,
    repositoryRoot: repoRoot,
    explicitDevSha: options.devSha,
  })
  const loaded = await reader.loadSnapshot()

  let parsedOverrides:
    | { byToken: Map<string, LinkOverrideEntry>; byUrl: Map<string, LinkOverrideEntry> }
    | undefined
  if (options.linkOverrides) {
    const resolvedOverrides = resolve(options.linkOverrides)
    const st = await lstat(resolvedOverrides)
    if (st.isSymbolicLink() || !st.isFile()) {
      throw new Error(`Link overrides must be a non-symlink regular file: ${options.linkOverrides}`)
    }
    parsedOverrides = parseLinkOverridesJson(await readFile(resolvedOverrides, 'utf8'), options.linkOverrides)
  }

  const feishuLinkIndex = buildFeishuLinkIndex({
    snapshot: loaded.snapshot,
    activePages: loaded.activePages,
    linkOverrides: parsedOverrides,
  })

  const group = await readCloudGroup({
    root: options.root,
    pages: options.pages,
    sharedConfigRoot: options.sharedConfig,
    repositoryRoot: inferredRepoRoot,
  })

  if (group.errors.length > 0) {
    return {
      ok: false,
      devRef: options.devRef,
      ...(loaded.commitSha ? { devCommitSha: loaded.commitSha } : {}),
      pages: [],
      errors: group.errors,
    }
  }

  let siblingCloudPages = group.pages
  if (options.pages?.length) {
    const fullGroup = await readCloudGroup({
      root: options.root,
      sharedConfigRoot: options.sharedConfig,
      repositoryRoot: inferredRepoRoot,
    })
    if (fullGroup.pages.length > 0) {
      siblingCloudPages = fullGroup.pages
    }
  }

  // Build dev route map & populate anchors on demand for cross-page links referenced by verified pages
  const devRoutes = await reader.buildDevRouteMap(loaded)
  for (const page of group.pages) {
    if (!page.config || page.sourceMdText === undefined) continue
    const refs = collectReferences(page.sourceMdText)
    for (const link of refs.links) {
      const url = link.url.trim()
      if (/^(?:https?:|mailto:|tel:)/i.test(url)) continue
      const [rawPath, rawFragment] = url.split('#')
      if (!rawFragment) continue
      const pathPart = rawPath.split('?')[0]
      if (!pathPart) continue
      for (const target of page.config.publish) {
        const currentRoute = pageRouteForManual(target.manual, page.pageId)
        const resolvedRoute = pathPart.startsWith('/')
          ? normalizeRoutePath(pathPart)
          : normalizeRoutePath(new URL(pathPart, `https://zdoc.local${currentRoute}`).pathname)
        await reader.populateAnchorsForRoute(loaded, devRoutes, resolvedRoute)
      }
    }
  }

  const siteIndex = await buildZdocSiteIndex({
    repositoryRoot: repoRoot,
    ...(reader.mode === 'dir' ? { devRoot: reader.dirRoot } : {}),
    cloudPages: siblingCloudPages
      .filter(page => page.config !== undefined)
      .map(page => ({
        pageId: page.pageId,
        config: page.config!,
        sourceMdText: page.sourceMdText,
      })),
    extraRoutes: devRoutes,
  })

  const preprocessAdapter = createCloudPreprocessAdapter({
    sharedConfigRoot: group.sharedConfigRoot,
    hasFragmentsDir: group.hasFragmentsDir,
  })
  const adapters = createCloudCompileAdapters(preprocessAdapter)

  const pageReports: EquivalencePageReport[] = []
  const errors: CloudDocsError[] = []

  for (const page of group.pages) {
    if (!page.config || page.sourceMdText === undefined) continue

    const matchingRecord = loaded.snapshot.records.find(
      r =>
        r.slug === page.pageId ||
        (page.config?.legacy_feishu?.doc_token &&
          r.doc_token === page.config.legacy_feishu.doc_token &&
          r.slug !== 'faqs'),
    )
    const channel: CloudReleaseChannel =
      matchingRecord?.release_channel === 'next' || matchingRecord?.release_channel === 'retire-in-next'
        ? matchingRecord.release_channel
        : null

    const compiled = await compileCloudPage({
      pageId: page.pageId,
      pageYamlText: page.pageYamlText,
      sourceMdText: page.sourceMdText,
      features: group.features,
      variablesJsonText: group.variablesJsonText,
      productNamesYamlText: group.productNamesYamlText,
      productNamesRules: group.productNames,
      tabsRulesYamlText: group.tabsRulesYamlText,
      betaValues: DEFAULT_CLOUD_BETA_VALUES,
      siteIndex,
      channel,
      adapters,
    })

    if ('errors' in compiled) {
      errors.push(...compiled.errors)
      continue
    }

    // Discover ALL origin/dev outputs for the page's publish paths (both guides and guides-byoc)
    // so an accidentally omitted BYOC target in page.yaml is caught by Axis 4!
    const candidateTargets: { manual: CloudManual; path: string }[] = []
    const seenTargetKey = new Set<string>()
    for (const p of page.config.publish) {
      for (const m of ['guides', 'guides-byoc'] as const) {
        const key = `${m}:${p.path}`
        if (!seenTargetKey.has(key)) {
          seenTargetKey.add(key)
          candidateTargets.push({ manual: m, path: p.path })
        }
      }
    }
    const devByPublishPaths = await reader.resolveManualMdxByPublishTargets(candidateTargets)
    const devByRecord = matchingRecord
      ? await reader.resolveManualMdxForRecord(loaded, matchingRecord)
      : []

    const devByManual = new Map<CloudManual, (typeof devByPublishPaths)[number]>()
    for (const entry of [...devByPublishPaths, ...devByRecord]) {
      if (!devByManual.has(entry.manual)) {
        devByManual.set(entry.manual, entry)
      }
    }

    const expectedManuals = [...devByManual.keys()]
    const manualInputs: EquivalenceManualInput[] = []
    for (const compiledOut of compiled.outputs) {
      const devEntry = devByManual.get(compiledOut.manual)
      if (!devEntry) {
        continue
      }
      manualInputs.push({
        manual: compiledOut.manual,
        publishPath: compiledOut.publishPath,
        devOutputPath: devEntry.repoPath,
        devMdx: devEntry.rawMdx,
        cloudMdx: compiledOut.mdx,
      })
    }

    const report = compareMigrationEquivalence({
      pageId: page.pageId,
      manuals: manualInputs,
      expectedManuals,
      feishuLinkIndex,
    })
    pageReports.push(report)
  }

  const allReportsOk = errors.length === 0 && pageReports.every(r => r.ok)
  return {
    ok: allReportsOk,
    devRef: options.devRef,
    ...(loaded.commitSha ? { devCommitSha: loaded.commitSha } : {}),
    pages: pageReports,
    errors,
  }
}

export async function runVerifyMigration(
  options: VerifyMigrationOptions,
  write: (text: string) => void = text => process.stdout.write(text),
  writeError: (text: string) => void = text => process.stderr.write(text),
): Promise<number> {
  const originalConsoleLog = console.log
  if (options.json) {
    console.log = () => {}
  }
  try {
    const result = await executeVerifyMigration(options)
    if (options.reportOut) {
      await writeReportFile(options.reportOut, `${JSON.stringify(result, null, 2)}\n`)
    }

    if (options.json) {
      write(`${JSON.stringify(result, null, 2)}\n`)
      return result.ok ? 0 : 1
    }

    for (const err of result.errors) {
      writeError(`${formatCloudDiagnostic(err)}\n`)
    }
    for (const page of result.pages) {
      const status = page.ok ? 'PASS (0 unexpected diffs)' : `FAIL (${page.failures.length} failure(s))`
      write(`[${page.pageId}] verify-migration: ${status}\n`)
      for (const failure of page.failures) {
        writeError(
          `  - [${failure.axis}${failure.manual ? `/${failure.manual}` : ''}${failure.channel ? `/${failure.channel}` : ''}] ${failure.message}\n`,
        )
        if (failure.unifiedDiff) {
          writeError(`${failure.unifiedDiff}\n`)
        }
      }
    }

    return result.ok ? 0 : 1
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    if (options.json) {
      write(
        `${JSON.stringify(
          {
            ok: false,
            devRef: options.devRef,
            pages: [],
            errors: [{ code: 'CLOUD_VERIFY_MIGRATION_FAILED', message }],
          },
          null,
          2,
        )}\n`,
      )
    } else {
      writeError(`Error: ${message}\n`)
    }
    return 1
  } finally {
    console.log = originalConsoleLog
  }
}
