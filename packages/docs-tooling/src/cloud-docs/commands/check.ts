import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { join, relative, resolve } from 'node:path'
import { createCloudCompileAdapters } from '../adapters/code-variant-filter.ts'
import { DEFAULT_CLOUD_BETA_VALUES, inferCloudRepositoryRoot, readCloudGroup } from '../adapters/fs-reader.ts'
import { verifyImageUrlsReachable } from '../adapters/image-reachability.ts'
import { createCloudPreprocessAdapter } from '../adapters/md2md.ts'
import { buildZdocSiteIndex } from '../adapters/zdoc-site-index.ts'
import { compileCloudPage } from '../core/compile.ts'
import { detectPublishPathChanges, parseCloudPageConfig } from '../core/config.ts'
import type {
  CloudCompiledPage,
  CloudDocsError,
  PublishPathChangeWarning,
} from '../core/types.ts'
import { formatCloudDiagnostic } from '../core/types.ts'

const execFileAsync = promisify(execFile)

export interface CheckOptions {
  root: string
  pages?: string[]
  sharedConfig?: string
  repositoryRoot?: string
  devRoot?: string
  checkImageUrls?: boolean
  baseSha?: string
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

export function parseCloudCheckArgs(argv: readonly string[]): CheckOptions {
  let root = 'cloud-docs/guides'
  const pages: string[] = []
  let sharedConfig: string | undefined
  let repositoryRoot: string | undefined
  let devRoot: string | undefined
  let checkImageUrls = false
  let baseSha: string | undefined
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
    } else if (arg === '--check-image-urls') {
      checkImageUrls = true
    } else if (arg === '--base-sha') {
      baseSha = readValue(i, '--base-sha')
      i += 1
    } else if (arg === '--allowed-image-origin') {
      allowedImageOrigins.push(readValue(i, '--allowed-image-origin'))
      i += 1
    } else if (arg === '--image-bed-url') {
      imageBedUrl = readValue(i, '--image-bed-url')
      i += 1
    } else if (arg === '--json') {
      json = true
    } else {
      throw new Error(`Unknown or unsupported cloud-docs check option: ${arg}`)
    }
  }

  return {
    root,
    ...(pages.length > 0 ? { pages } : {}),
    ...(sharedConfig !== undefined ? { sharedConfig } : {}),
    ...(repositoryRoot !== undefined ? { repositoryRoot } : {}),
    ...(devRoot !== undefined ? { devRoot } : {}),
    ...(checkImageUrls ? { checkImageUrls } : {}),
    ...(baseSha !== undefined ? { baseSha } : {}),
    ...(allowedImageOrigins.length > 0 ? { allowedImageOrigins } : {}),
    ...(imageBedUrl !== undefined ? { imageBedUrl } : {}),
    ...(json ? { json } : {}),
  }
}

async function readGitFileAtRef(
  repoRoot: string,
  ref: string,
  repoRelativePath: string,
): Promise<string | undefined> {
  const gitPath = repoRelativePath.replace(/\\/g, '/')
  try {
    const { stdout } = await execFileAsync('git', ['show', `${ref}:${gitPath}`], {
      cwd: repoRoot,
      encoding: 'utf8',
    })
    return stdout
  } catch (error) {
    const stderr = (error as { stderr?: string }).stderr ?? ''
    if (
      stderr.includes('does not exist in') ||
      stderr.includes('exists on disk, but not in') ||
      stderr.includes('Path ')
    ) {
      return undefined
    }
    throw error
  }
}

export async function runCheck(
  options: CheckOptions,
  write: (text: string) => void = text => process.stdout.write(text),
  writeError: (text: string) => void = text => process.stderr.write(text),
): Promise<number> {
  const originalConsoleLog = console.log
  if (options.json) {
    console.log = () => {}
  }
  try {
    const inferredRepoRoot = inferCloudRepositoryRoot(options.root, options.repositoryRoot)
    const siteIndexRepoRoot = inferredRepoRoot ?? resolve(options.repositoryRoot ?? process.cwd())
    const group = await readCloudGroup({
      root: options.root,
      pages: options.pages,
      sharedConfigRoot: options.sharedConfig,
      repositoryRoot: inferredRepoRoot,
    })

    const errors: CloudDocsError[] = [...group.errors]
    const warnings: PublishPathChangeWarning[] = []
    const allNotices: CloudDocsError[] = []
    const compiledPages: CloudCompiledPage[] = []
    const allImageUrls = new Set<string>()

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

    for (const page of group.pages) {
      if (!page.config || page.sourceMdText === undefined) continue

      if (options.baseSha) {
        const relPageYaml = relative(siteIndexRepoRoot, join(group.realRoot, 'pages', page.pageId, 'page.yaml'))
        if (!relPageYaml.startsWith('..')) {
          const baseYamlText = await readGitFileAtRef(siteIndexRepoRoot, options.baseSha, relPageYaml)
          if (baseYamlText !== undefined) {
            const baseParsed = parseCloudPageConfig(page.pageId, baseYamlText, {
              file: `pages/${page.pageId}/page.yaml`,
              page: page.pageId,
              betaValues: DEFAULT_CLOUD_BETA_VALUES,
            })
            if ('config' in baseParsed) {
              warnings.push(...detectPublishPathChanges(baseParsed.config, page.config))
            }
          }
        }
      }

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
        adapters,
      })

      if ('errors' in compiled) {
        errors.push(...compiled.errors)
        continue
      }

      compiledPages.push(compiled)
      allNotices.push(...compiled.notices)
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

    if (options.json) {
      const payload = {
        ok: errors.length === 0,
        pages: compiledPages.map(page => ({
          pageId: page.pageId,
          hasChannelDiff: page.hasChannelDiff,
          outputs: page.outputs.map(output => ({
            manual: output.manual,
            publishPath: output.publishPath,
            devOutputPath: output.devOutputPath,
            sha256: output.sha256,
          })),
          uiTags: page.uiTags.map(tag => tag.text),
          imageUrls: page.imageUrls,
        })),
        warnings,
        notices: allNotices,
        imageUrls: [...allImageUrls].sort(),
        errors,
      }
      write(`${JSON.stringify(payload, null, 2)}\n`)
      return errors.length > 0 ? 1 : 0
    }

    for (const warning of warnings) {
      writeError(`WARNING [${warning.manual}] ${warning.code}: ${warning.message}\n`)
    }
    for (const notice of allNotices) {
      write(`${formatCloudDiagnostic(notice)}\n`)
    }
    for (const page of compiledPages) {
      const manuals = page.outputs.map(output => `${output.manual}:${output.publishPath}`).join(', ')
      write(
        `[${page.pageId}] status: ready (outputs=${manuals}, channelDiff=${page.hasChannelDiff}, images=${page.imageUrls.length})\n`,
      )
    }

    if (errors.length > 0) {
      for (const error of errors) {
        writeError(`${formatCloudDiagnostic(error)}\n`)
      }
      return 1
    }

    return 0
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    if (options.json) {
      write(
        `${JSON.stringify(
          {
            ok: false,
            pages: [],
            warnings: [],
            notices: [],
            imageUrls: [],
            errors: [{ code: 'CLOUD_CHECK_FAILED', message }],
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
