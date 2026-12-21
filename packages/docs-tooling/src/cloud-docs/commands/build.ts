import { resolve } from 'node:path'
import { createCloudCompileAdapters } from '../adapters/code-variant-filter.ts'
import {
  DEFAULT_CLOUD_BETA_VALUES,
  inferCloudRepositoryRoot,
  pathsOverlap,
  readCloudGroup,
  validateOutputDirectoryState,
  writeCloudBuildOutput,
} from '../adapters/fs-reader.ts'
import { verifyImageUrlsReachable } from '../adapters/image-reachability.ts'
import { createCloudPreprocessAdapter } from '../adapters/md2md.ts'
import { buildZdocSiteIndex } from '../adapters/zdoc-site-index.ts'
import { compileCloudPage } from '../core/compile.ts'
import type {
  CloudCompiledManualOutput,
  CloudCompiledPage,
  CloudDocsError,
  CloudPageReceipt,
  CloudReleaseChannel,
} from '../core/types.ts'
import { formatCloudDiagnostic } from '../core/types.ts'

export interface BuildOptions {
  root: string
  out: string
  pages?: string[]
  sharedConfig?: string
  repositoryRoot?: string
  devRoot?: string
  masterSha?: string
  devCommit?: string
  channel?: CloudReleaseChannel
  checkImageUrls?: boolean
  allowedImageOrigins?: string[]
  imageBedUrl?: string
  fetchImpl?: typeof fetch
  json?: boolean
}

function splitPageArg(value: string): string[] {
  return value
    .split(',')
    .map(part => part.trim())
    .filter(Boolean)
}

export function parseCloudBuildArgs(argv: readonly string[]): BuildOptions {
  let root = 'cloud-docs/guides'
  let out: string | undefined
  const pages: string[] = []
  let sharedConfig: string | undefined
  let repositoryRoot: string | undefined
  let devRoot: string | undefined
  let masterSha: string | undefined
  let devCommit: string | undefined
  let channel: CloudReleaseChannel | undefined
  let checkImageUrls = false
  const allowedImageOrigins: string[] = []
  let imageBedUrl: string | undefined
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
    if (arg === '--root') {
      root = readValue(i, '--root')
      i += 1
    } else if (arg === '--out') {
      out = readValue(i, '--out')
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
    } else if (arg === '--dev-root') {
      devRoot = readValue(i, '--dev-root')
      i += 1
    } else if (arg === '--master-sha') {
      masterSha = readValue(i, '--master-sha')
      i += 1
    } else if (arg === '--dev-commit') {
      devCommit = readValue(i, '--dev-commit')
      i += 1
    } else if (arg === '--channel') {
      const value = readValue(i, '--channel')
      if (value !== 'next' && value !== 'retire-in-next') {
        throw new Error(`Invalid --channel value "${value}": expected next or retire-in-next`)
      }
      channel = value
      i += 1
    } else if (arg === '--check-image-urls') {
      checkImageUrls = true
    } else if (arg === '--allowed-image-origin') {
      allowedImageOrigins.push(readValue(i, '--allowed-image-origin'))
      i += 1
    } else if (arg === '--image-bed-url') {
      imageBedUrl = readValue(i, '--image-bed-url')
      i += 1
    } else if (arg === '--json') {
      json = true
    } else {
      throw new Error(`Unknown or unsupported cloud-docs build option: ${arg}`)
    }
  }

  if (!out) {
    throw new Error('Missing required --out option for cloud-docs build')
  }

  return {
    root,
    out,
    ...(pages.length > 0 ? { pages } : {}),
    ...(sharedConfig !== undefined ? { sharedConfig } : {}),
    ...(repositoryRoot !== undefined ? { repositoryRoot } : {}),
    ...(devRoot !== undefined ? { devRoot } : {}),
    ...(masterSha !== undefined ? { masterSha } : {}),
    ...(devCommit !== undefined ? { devCommit } : {}),
    ...(channel !== undefined ? { channel } : {}),
    ...(checkImageUrls ? { checkImageUrls } : {}),
    ...(allowedImageOrigins.length > 0 ? { allowedImageOrigins } : {}),
    ...(imageBedUrl !== undefined ? { imageBedUrl } : {}),
    ...(json ? { json } : {}),
  }
}

export async function runBuild(
  options: BuildOptions,
  write: (text: string) => void = text => process.stdout.write(text),
  writeError: (text: string) => void = text => process.stderr.write(text),
): Promise<number> {
  const originalConsoleLog = console.log
  if (options.json) {
    console.log = () => {}
  }
  try {
    const resolvedOut = resolve(options.out)
    const resolvedRoot = resolve(options.root)
    if (pathsOverlap(resolvedOut, resolvedRoot)) {
      throw new Error(`Output directory must not overlap cloud-docs root: ${resolvedOut}`)
    }
    await validateOutputDirectoryState(resolvedOut)

    const inferredRepoRoot = inferCloudRepositoryRoot(options.root, options.repositoryRoot)
    const siteIndexRepoRoot = inferredRepoRoot ?? resolve(options.repositoryRoot ?? process.cwd())
    const group = await readCloudGroup({
      root: options.root,
      pages: options.pages,
      sharedConfigRoot: options.sharedConfig,
      repositoryRoot: inferredRepoRoot,
    })
    if (pathsOverlap(resolvedOut, group.realRoot) || pathsOverlap(resolvedOut, group.sharedConfigRoot)) {
      throw new Error(`Output directory must not overlap cloud-docs or shared-config roots: ${resolvedOut}`)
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

    const siteIndex = await buildZdocSiteIndex({
      repositoryRoot: siteIndexRepoRoot,
      devRoot: options.devRoot,
      cloudPages: siblingCloudPages
        .filter(page => page.config !== undefined)
        .map(page => ({
          pageId: page.pageId,
          config: page.config!,
          sourceMdText: page.sourceMdText,
        })),
    })

    const preprocessAdapter = createCloudPreprocessAdapter({
      sharedConfigRoot: group.sharedConfigRoot,
      hasFragmentsDir: group.hasFragmentsDir,
    })
    const adapters = createCloudCompileAdapters(preprocessAdapter)

    const imageAllowlist =
      options.imageBedUrl || options.allowedImageOrigins?.length
        ? {
            ...(options.imageBedUrl ? { imageBedUrl: options.imageBedUrl } : {}),
            ...(options.allowedImageOrigins?.length ? { allowedOrigins: options.allowedImageOrigins } : {}),
          }
        : undefined

    const errors: CloudDocsError[] = [...group.errors]
    const allNotices: CloudDocsError[] = []
    const compiledPages: CloudCompiledPage[] = []
    const builtOutputs: CloudCompiledManualOutput[] = []
    const receipts: CloudPageReceipt[] = []
    const allImageUrls = new Set<string>()

    for (const page of group.pages) {
      if (!page.config || page.sourceMdText === undefined) continue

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
        imageAllowlist,
        masterSha: options.masterSha ?? null,
        devCommit: options.devCommit ?? null,
        channel: options.channel ?? null,
        adapters,
      })

      if ('errors' in compiled) {
        errors.push(...compiled.errors)
        continue
      }

      compiledPages.push(compiled)
      allNotices.push(...compiled.notices)
      builtOutputs.push(...compiled.outputs)
      receipts.push(compiled.receipt)
      for (const url of compiled.imageUrls) {
        allImageUrls.add(url)
      }
    }

    if (options.checkImageUrls && allImageUrls.size > 0 && errors.length === 0) {
      const reachability = await verifyImageUrlsReachable([...allImageUrls], {
        fetchImpl: options.fetchImpl,
      })
      errors.push(...reachability.errors)
    }

    if (errors.length > 0) {
      if (options.json) {
        write(
          `${JSON.stringify(
            {
              ok: false,
              pages: [],
              outputs: [],
              receipts: [],
              notices: allNotices,
              errors,
            },
            null,
            2,
          )}\n`,
        )
      } else {
        for (const error of errors) {
          writeError(`${formatCloudDiagnostic(error)}\n`)
        }
      }
      return 1
    }

    await writeCloudBuildOutput({
      root: options.root,
      sharedConfigRoot: group.sharedConfigRoot,
      out: options.out,
      outputs: builtOutputs,
      receipts,
    })

    if (options.json) {
      write(
        `${JSON.stringify(
          {
            ok: true,
            out: resolvedOut,
            pages: compiledPages.map(page => page.pageId),
            outputs: builtOutputs.map(output => ({
              manual: output.manual,
              path: `${output.manual}/${output.publishPath}.mdx`,
              devOutputPath: output.devOutputPath,
              sha256: output.sha256,
            })),
            receipts,
            notices: allNotices,
            errors: [],
          },
          null,
          2,
        )}\n`,
      )
      return 0
    }

    for (const notice of allNotices) {
      write(`${formatCloudDiagnostic(notice)}\n`)
    }
    write(`Built ${compiledPages.length} page(s), ${builtOutputs.length} MDX file(s), ${receipts.length} receipt(s) -> ${resolvedOut}\n`)
    return 0
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    if (options.json) {
      write(
        `${JSON.stringify(
          {
            ok: false,
            pages: [],
            outputs: [],
            receipts: [],
            notices: [],
            errors: [{ code: 'CLOUD_BUILD_FAILED', message }],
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
