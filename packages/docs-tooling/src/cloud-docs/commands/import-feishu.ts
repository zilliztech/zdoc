import { existsSync } from 'node:fs'
import { lstat, mkdir, mkdtemp, readFile, realpath, rename, rm, writeFile } from 'node:fs/promises'
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { resolveGuidesSharedConfigSafe } from '../../shared-docs/adapters/guides-config.ts'
import {
  DevSnapshotReader,
  readSharedDocsPageIds,
  type DevSnapshotRecordView,
} from '../adapters/dev-snapshot-reader.ts'
import { DEFAULT_CLOUD_BETA_VALUES, inferCloudRepositoryRoot } from '../adapters/fs-reader.ts'
import { parseCloudVariables } from '../core/config.ts'
import { splitFaqSubpages, type FaqsCutoverManifest } from '../core/faq-splitter.ts'
import {
  buildFeishuLinkIndex,
  parseLinkOverridesJson,
  type LinkOverrideEntry,
} from '../core/feishu-link-rewriter.ts'
import { importSingleFeishuPage, type ImportedCloudPage } from '../core/import-feishu.ts'
import type { SaasByocDiffFinding } from '../core/saas-byoc-diff.ts'
import type { CloudDocsError, Variables } from '../core/types.ts'
import { cloudError, formatCloudDiagnostic } from '../core/types.ts'
import {
  executeVerifyMigration,
  type VerifyMigrationExecutionResult,
} from './verify-migration.ts'

export interface ImportFeishuOptions {
  devRef: string
  pages: string[]
  outRoot: string
  reportOut?: string
  linkOverrides?: string
  skipVerify?: boolean
  sharedConfig?: string
  repositoryRoot?: string
  devSha?: string
  json?: boolean
}

export interface ImportedPageSummary {
  pageId: string
  docToken: string
  publish: { manual: string; path: string }[]
  needsManualReview: boolean
  normalizedVariableCount: number
  substantiveDiffCount: number
  diffFindings: SaasByocDiffFinding[]
  rewrittenLinkCount: number
  imageUrls: string[]
}

export interface ImportFeishuReport {
  ok: boolean
  devRef: string
  migratedFromDevSha?: string
  outRoot: string
  importedPages: ImportedPageSummary[]
  excludedSharedPages: string[]
  needsManualReviewPages: string[]
  imageInventory: Record<string, string[]>
  faqsCutover?: FaqsCutoverManifest
  verification?: VerifyMigrationExecutionResult
  errors: CloudDocsError[]
}

function splitPageArg(value: string): string[] {
  return value
    .split(',')
    .map(part => part.trim())
    .filter(Boolean)
}

export function parseImportFeishuArgs(argv: readonly string[]): ImportFeishuOptions {
  let devRef: string | undefined
  const pages: string[] = []
  let outRoot = 'cloud-docs/guides'
  let reportOut: string | undefined
  let linkOverrides: string | undefined
  let skipVerify = false
  let sharedConfig: string | undefined
  let repositoryRoot: string | undefined
  let devSha: string | undefined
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
    } else if (arg === '--page' || arg === '--pages') {
      pages.push(...splitPageArg(readValue(i, arg)))
      i += 1
    } else if (arg === '--out-root') {
      outRoot = readValue(i, '--out-root')
      i += 1
    } else if (arg === '--report-out') {
      reportOut = readValue(i, '--report-out')
      i += 1
    } else if (arg === '--link-overrides') {
      linkOverrides = readValue(i, '--link-overrides')
      i += 1
    } else if (arg === '--skip-verify') {
      skipVerify = true
    } else if (arg === '--shared-config') {
      sharedConfig = readValue(i, '--shared-config')
      i += 1
    } else if (arg === '--repository-root') {
      repositoryRoot = readValue(i, '--repository-root')
      i += 1
    } else if (arg === '--dev-sha') {
      devSha = readValue(i, '--dev-sha')
      i += 1
    } else if (arg === '--json') {
      json = true
    } else {
      throw new Error(`Unknown or unsupported cloud-docs import-feishu option: ${arg}`)
    }
  }

  if (!devRef) {
    throw new Error('Missing required --dev-ref option for cloud-docs import-feishu')
  }
  if (pages.length === 0) {
    throw new Error('Missing required --pages option for cloud-docs import-feishu')
  }

  return {
    devRef,
    pages,
    outRoot,
    ...(reportOut !== undefined ? { reportOut } : {}),
    ...(linkOverrides !== undefined ? { linkOverrides } : {}),
    ...(skipVerify ? { skipVerify } : {}),
    ...(sharedConfig !== undefined ? { sharedConfig } : {}),
    ...(repositoryRoot !== undefined ? { repositoryRoot } : {}),
    ...(devSha !== undefined ? { devSha } : {}),
    ...(json ? { json } : {}),
  }
}

function withinPath(parent: string, target: string): boolean {
  const child = relative(parent, target)
  return child === '' || (!child.startsWith(`..${sep}`) && child !== '..' && !isAbsolute(child))
}

async function assertNoSymlinks(targetPath: string, label: string): Promise<void> {
  const resolved = resolve(targetPath)
  const ancestors: string[] = []
  for (let cur = resolved; ; cur = dirname(cur)) {
    ancestors.push(cur)
    if (dirname(cur) === cur) break
  }
  for (const cur of ancestors.reverse()) {
    if (!existsSync(cur)) break
    const st = await lstat(cur)
    if (st.isSymbolicLink()) {
      throw new Error(`${label} must not use symbolic links: ${cur}`)
    }
  }
}

async function resolveVariablesJson(options: {
  outRoot: string
  sharedConfig?: string
  repositoryRoot: string
}): Promise<{ sharedConfigDir: string; variables: Variables }> {
  const resolvedOut = resolve(options.outRoot)
  if (options.sharedConfig) {
    const dir = resolve(options.sharedConfig)
    await assertNoSymlinks(dir, 'Shared config directory')
    const raw = await readFile(join(dir, 'Variables.json'), 'utf8')
    const parsed = parseCloudVariables(raw, { file: join(dir, 'Variables.json') })
    if ('errors' in parsed) {
      throw new Error(parsed.errors.map(e => formatCloudDiagnostic(e)).join('\n'))
    }
    return { sharedConfigDir: dir, variables: parsed.variables }
  }

  const resolvedConfig = resolveGuidesSharedConfigSafe({
    site: 'en',
    groupRoot: resolvedOut,
    repositoryRoot: options.repositoryRoot,
  })
  if (!('errors' in resolvedConfig) && existsSync(join(resolvedConfig.realConfigRoot, 'Variables.json'))) {
    const raw = await readFile(join(resolvedConfig.realConfigRoot, 'Variables.json'), 'utf8')
    const parsed = parseCloudVariables(raw)
    if ('errors' in parsed) {
      throw new Error(parsed.errors.map(e => formatCloudDiagnostic(e)).join('\n'))
    }
    return { sharedConfigDir: resolvedConfig.realConfigRoot, variables: parsed.variables }
  }

  const canonicalVars = join(options.repositoryRoot, 'config/guides/en/Variables.json')
  if (existsSync(canonicalVars)) {
    const raw = await readFile(canonicalVars, 'utf8')
    const parsed = parseCloudVariables(raw)
    if ('errors' in parsed) {
      throw new Error(parsed.errors.map(e => formatCloudDiagnostic(e)).join('\n'))
    }
    return { sharedConfigDir: dirname(canonicalVars), variables: parsed.variables }
  }

  return { sharedConfigDir: resolvedOut, variables: {} }
}

async function writeImportedPagesAtomic(
  outRoot: string,
  pages: readonly ImportedCloudPage[],
): Promise<void> {
  const resolvedOut = resolve(outRoot)
  await assertNoSymlinks(resolvedOut, 'Output root')
  const pagesDir = join(resolvedOut, 'pages')
  await mkdir(pagesDir, { recursive: true })
  const realPagesDir = await realpath(pagesDir)

  for (const page of pages) {
    const targetDir = join(realPagesDir, page.pageId)
    if (!withinPath(realPagesDir, targetDir)) {
      throw new Error(`Page output directory escapes pages/: ${page.pageId}`)
    }
    const stageDir = await mkdtemp(join(realPagesDir, `.import-${page.pageId}-`))
    try {
      await writeFile(join(stageDir, 'page.yaml'), page.pageYamlText, { encoding: 'utf8', flag: 'wx' })
      await writeFile(join(stageDir, 'source.md'), page.sourceMdText, { encoding: 'utf8', flag: 'wx' })
      if (existsSync(targetDir)) {
        const st = await lstat(targetDir)
        if (st.isSymbolicLink()) {
          throw new Error(`Target page directory must not be a symlink: ${targetDir}`)
        }
        await rm(targetDir, { recursive: true, force: true })
      }
      await rename(stageDir, targetDir)
    } finally {
      await rm(stageDir, { recursive: true, force: true })
    }
  }
}

export async function runImportFeishu(
  options: ImportFeishuOptions,
  write: (text: string) => void = text => process.stdout.write(text),
  writeError: (text: string) => void = text => process.stderr.write(text),
): Promise<number> {
  const originalConsoleLog = console.log
  if (options.json) {
    console.log = () => {}
  }

  const report: ImportFeishuReport = {
    ok: false,
    devRef: options.devRef,
    outRoot: resolve(options.outRoot),
    importedPages: [],
    excludedSharedPages: [],
    needsManualReviewPages: [],
    imageInventory: {},
    errors: [],
  }

  try {
    const inferredRepoRoot = options.repositoryRoot
      ? resolve(options.repositoryRoot)
      : inferCloudRepositoryRoot(options.outRoot)
    const repositoryRoot = inferredRepoRoot ?? process.cwd()

    const reader = await DevSnapshotReader.create({
      devRef: options.devRef,
      repositoryRoot,
      explicitDevSha: options.devSha,
    })
    const loaded = await reader.loadSnapshot()
    if (loaded.commitSha) {
      report.migratedFromDevSha = loaded.commitSha
    }

    const sharedPageIds = await readSharedDocsPageIds(repositoryRoot)
    for (const rec of loaded.snapshot.records) {
      if (rec.source_kind === 'shared-page') {
        if (rec.shared_page?.page) sharedPageIds.add(rec.shared_page.page)
        if (rec.slug) sharedPageIds.add(rec.slug)
      }
    }

    let linkOverrides:
      | { byToken: Map<string, LinkOverrideEntry>; byUrl: Map<string, LinkOverrideEntry> }
      | undefined
    if (options.linkOverrides) {
      const resolvedOverrides = resolve(options.linkOverrides)
      await assertNoSymlinks(resolvedOverrides, 'Link overrides file')
      const overridesText = await readFile(resolvedOverrides, 'utf8')
      linkOverrides = parseLinkOverridesJson(overridesText, options.linkOverrides)
    }

    const { sharedConfigDir, variables } = await resolveVariablesJson({
      outRoot: options.outRoot,
      sharedConfig: options.sharedConfig,
      repositoryRoot,
    })

    const linkIndex = buildFeishuLinkIndex({
      snapshot: loaded.snapshot,
      activePages: loaded.activePages,
      linkOverrides,
    })

    // Determine target records
    const batchAll = options.pages.length === 1 && options.pages[0].toLowerCase() === 'all'
    const requestedTokensOrSlugs = batchAll ? [] : [...new Set(options.pages)]

    const selectedNormalRecords: DevSnapshotRecordView[] = []
    let includeFaqs = false

    if (batchAll) {
      for (const rec of loaded.snapshot.records) {
        const slug = rec.shared_page?.page || rec.slug
        if (rec.source_kind === 'shared-page' || (slug && sharedPageIds.has(slug))) {
          if (slug && !report.excludedSharedPages.includes(slug)) {
            report.excludedSharedPages.push(slug)
          }
          continue
        }
        if (rec.source_kind === 'localized-page') continue
        if (rec.slug === 'faqs') {
          includeFaqs = true
          continue
        }
        if (rec.doc_token) {
          selectedNormalRecords.push(rec)
        }
      }
      report.excludedSharedPages.sort()
    } else {
      const faqsRecord = loaded.snapshot.records.find(r => r.slug === 'faqs')
      const faqChildIds = new Set<string>()
      if (faqsRecord) {
        const faqFiles = await reader.resolveFaqSubpages(loaded, {
          record_id: faqsRecord.record_id,
          doc_token: faqsRecord.doc_token ?? 'faqs',
          title: faqsRecord.title ?? 'FAQs',
          slug: 'faqs',
        })
        for (const f of faqFiles) {
          const base = f.relativePath.split('/').at(-1)?.replace(/\.mdx?$/i, '')
          if (base && base !== 'faqs') faqChildIds.add(base)
        }
      }

      for (const req of requestedTokensOrSlugs) {
        if (sharedPageIds.has(req)) {
          report.errors.push(
            cloudError(
              'IMPORT_SHARED_PAGE_FORBIDDEN',
              `Cannot import "${req}": page is owned by shared-docs/guides/pages/${req}`,
              { page: req },
            ),
          )
          continue
        }

        if (req === 'faqs') {
          includeFaqs = true
          continue
        }

        if (faqChildIds.has(req)) {
          report.errors.push(
            cloudError(
              'IMPORT_FAQ_PARTIAL_UNSUPPORTED',
              `Partial cutover of FAQ subpage "${req}" is unsupported in Phase 2; import the entire "faqs" group atomically with --pages faqs`,
              { page: req },
            ),
          )
          continue
        }

        const matched = loaded.snapshot.records.find(
          r => r.slug === req || r.record_id === req || r.doc_token === req,
        )
        if (!matched) {
          report.errors.push(
            cloudError(
              'IMPORT_PAGE_NOT_FOUND',
              `Page "${req}" not found in certified snapshot ${options.devRef}`,
              { page: req },
            ),
          )
          continue
        }
        if (matched.slug === 'faqs') {
          includeFaqs = true
          continue
        }
        if (!matched.doc_token) {
          report.errors.push(
            cloudError(
              'IMPORT_PAGE_MISSING_TOKEN',
              `Snapshot record for "${req}" does not carry a Feishu doc_token`,
              { page: req },
            ),
          )
          continue
        }
        selectedNormalRecords.push(matched)
      }
    }

    if (report.errors.length > 0) {
      if (options.reportOut) {
        await mkdir(dirname(resolve(options.reportOut)), { recursive: true })
        await writeFile(resolve(options.reportOut), `${JSON.stringify(report, null, 2)}\n`, 'utf8')
      }
      if (options.json) {
        write(`${JSON.stringify(report, null, 2)}\n`)
      } else {
        for (const err of report.errors) writeError(`${formatCloudDiagnostic(err)}\n`)
      }
      return 1
    }

    const importedPages: ImportedCloudPage[] = []

    // Import normal pages
    for (const rec of selectedNormalRecords) {
      const manuals = await reader.resolveManualMdxForRecord(loaded, rec)
      const res = importSingleFeishuPage({
        pageId: rec.slug,
        docToken: rec.doc_token!,
        migratedFromDevSha: loaded.commitSha,
        manuals: manuals.map(m => ({
          manual: m.manual,
          path: m.publishPath,
          rawMdx: m.rawMdx,
        })),
        variables,
        linkIndex,
        betaValues: DEFAULT_CLOUD_BETA_VALUES,
      })

      if ('errors' in res) {
        report.errors.push(...res.errors)
      } else {
        importedPages.push(res)
      }
    }

    // Import faqs group atomically if requested
    if (includeFaqs) {
      const faqsRecord = loaded.snapshot.records.find(r => r.slug === 'faqs')
      if (!faqsRecord || !faqsRecord.doc_token) {
        report.errors.push(
          cloudError(
            'IMPORT_PAGE_NOT_FOUND',
            'Container record "faqs" with doc_token not found in certified snapshot',
            { page: 'faqs' },
          ),
        )
      } else {
        const subpageFiles = await reader.resolveFaqSubpages(loaded, {
          record_id: faqsRecord.record_id,
          doc_token: faqsRecord.doc_token,
          title: faqsRecord.title ?? 'FAQs',
          slug: 'faqs',
        })
        const splitRes = splitFaqSubpages({
          containerRecord: {
            record_id: faqsRecord.record_id,
            doc_token: faqsRecord.doc_token,
            title: faqsRecord.title ?? 'FAQs',
            slug: 'faqs',
            publish_targets: faqsRecord.publish_targets,
          },
          subpageFiles,
          migratedFromDevSha: loaded.commitSha,
          variables,
          linkIndex,
          betaValues: DEFAULT_CLOUD_BETA_VALUES,
        })
        if ('errors' in splitRes) {
          report.errors.push(...splitRes.errors)
        } else {
          importedPages.push(...splitRes.pages)
          report.faqsCutover = splitRes.cutoverManifest
        }
      }
    }

    if (report.errors.length > 0) {
      if (options.reportOut) {
        await mkdir(dirname(resolve(options.reportOut)), { recursive: true })
        await writeFile(resolve(options.reportOut), `${JSON.stringify(report, null, 2)}\n`, 'utf8')
      }
      if (options.json) {
        write(`${JSON.stringify(report, null, 2)}\n`)
      } else {
        for (const err of report.errors) writeError(`${formatCloudDiagnostic(err)}\n`)
      }
      return 1
    }

    // Write all imported pages atomically
    await writeImportedPagesAtomic(options.outRoot, importedPages)

    for (const page of importedPages) {
      report.importedPages.push({
        pageId: page.pageId,
        docToken: page.config.legacy_feishu?.doc_token ?? '',
        publish: page.config.publish.map(p => ({ manual: p.manual, path: p.path })),
        needsManualReview: page.needsManualReview,
        normalizedVariableCount: page.normalizedVariableCount,
        substantiveDiffCount: page.substantiveDiffCount,
        diffFindings: page.diffFindings,
        rewrittenLinkCount: page.rewrites.length,
        imageUrls: page.imageUrls,
      })
      report.imageInventory[page.pageId] = page.imageUrls
      if (page.needsManualReview) {
        report.needsManualReviewPages.push(page.pageId)
      }
    }

    // Zero-regression verification unless --skip-verify
    if (!options.skipVerify && importedPages.length > 0) {
      const verification = await executeVerifyMigration({
        devRef: options.devRef,
        root: options.outRoot,
        pages: importedPages.map(p => p.pageId),
        sharedConfig: sharedConfigDir,
        repositoryRoot,
        devSha: loaded.commitSha,
        ...(options.linkOverrides !== undefined ? { linkOverrides: options.linkOverrides } : {}),
      })
      report.verification = verification
      if (!verification.ok) {
        report.errors.push(...verification.errors)
        for (const pageReport of verification.pages) {
          for (const failure of pageReport.failures) {
            report.errors.push(
              cloudError(
                'IMPORT_VERIFICATION_DRIFT',
                `[${failure.axis}${failure.manual ? `/${failure.manual}` : ''}] ${failure.message}`,
                { page: pageReport.pageId },
                undefined,
                failure.unifiedDiff ? { unifiedDiff: failure.unifiedDiff } : undefined,
              ),
            )
          }
        }
      }
    }

    report.ok = report.errors.length === 0

    if (options.reportOut) {
      await mkdir(dirname(resolve(options.reportOut)), { recursive: true })
      await writeFile(resolve(options.reportOut), `${JSON.stringify(report, null, 2)}\n`, 'utf8')
    }

    if (options.json) {
      write(`${JSON.stringify(report, null, 2)}\n`)
      return report.ok ? 0 : 1
    }

    if (report.excludedSharedPages.length > 0) {
      write(`Excluded shared-docs pages (${report.excludedSharedPages.length}): ${report.excludedSharedPages.join(', ')}\n`)
    }
    for (const p of report.importedPages) {
      const reviewTag = p.needsManualReview ? ' [NEEDS_MANUAL_REVIEW]' : ''
      write(
        `[${p.pageId}] imported (manuals=${p.publish.map(x => x.manual).join('+')}, rewrites=${p.rewrittenLinkCount}, images=${p.imageUrls.length}, varNorm=${p.normalizedVariableCount}, substantiveDiffs=${p.substantiveDiffCount})${reviewTag}\n`,
      )
    }
    if (report.faqsCutover) {
      write(
        `[faqs] split into ${report.faqsCutover.childCount} independent page(s); Feishu Base cutover manifest included in report.\n`,
      )
    }
    if (!report.ok) {
      for (const err of report.errors) {
        writeError(`${formatCloudDiagnostic(err)}\n`)
      }
      return 1
    }

    return 0
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    report.errors.push(cloudError('CLOUD_IMPORT_FEISHU_FAILED', message))
    if (options.reportOut) {
      try {
        await mkdir(dirname(resolve(options.reportOut)), { recursive: true })
        await writeFile(resolve(options.reportOut), `${JSON.stringify(report, null, 2)}\n`, 'utf8')
      } catch {
        // Best-effort report write on fatal error
      }
    }
    if (options.json) {
      write(`${JSON.stringify(report, null, 2)}\n`)
    } else {
      writeError(`Error: ${message}\n`)
    }
    return 1
  } finally {
    console.log = originalConsoleLog
  }
}
