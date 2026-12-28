/**
 * Pure dependency-graph incremental publish planner for Pure-Git Guides.
 *
 * Classifies repository-relative `git diff` paths between the last published
 * `master` SHA and candidate `master` HEAD into:
 * - route (`noop` | `guides-only` | `tooling-only` | `mixed`),
 * - exact per-site incremental rebuild plans (`en`, `zh`),
 * - upstream `milvus-docs` checkout requirement (`en.needsUpstreamMilvusRepo`),
 * - fail-closed `forbiddenDevOwned` violations.
 *
 * 100% pure core: zero filesystem, process, network, or adapter dependencies.
 */

export type GuidesPublishRoute = 'noop' | 'guides-only' | 'tooling-only' | 'mixed'

export interface GuidesEnIncrementalPlan {
  readonly affected: boolean
  readonly rebuildAll: boolean
  readonly tocChanged: boolean
  readonly needsUpstreamMilvusRepo: boolean
  readonly sharedPages: readonly string[]
  readonly cloudPages: readonly string[]
  readonly changedTocFiles: readonly string[]
  readonly reasons: readonly string[]
}

export interface GuidesZhIncrementalPlan {
  readonly affected: boolean
  readonly rebuildAll: boolean
  readonly tocChanged: boolean
  readonly localizedPages: readonly string[]
  readonly changedTocFiles: readonly string[]
  readonly reasons: readonly string[]
}

export interface PlanGuidesIncrementalPublishInput {
  readonly changedPaths: readonly string[]
  readonly masterAuthoritativePaths?: readonly string[]
  readonly devOwnedPaths?: readonly string[]
  readonly forceBootstrap?: boolean
}

export interface GuidesIncrementalPublishPlan {
  readonly schemaVersion: 1
  readonly route: GuidesPublishRoute
  readonly needsToolingSync: boolean
  readonly needsGuidesPublish: boolean
  readonly forceBootstrap: boolean
  readonly en: GuidesEnIncrementalPlan
  readonly zh: GuidesZhIncrementalPlan
  readonly changedPaths: readonly string[]
  readonly guidesPaths: readonly string[]
  readonly toolingPaths: readonly string[]
  readonly compilerKernelPaths: readonly string[]
  readonly forbiddenDevOwned: readonly string[]
}

/**
 * Default dev-owned roots mirroring `deploy/contracts/master-tooling-sync.json`.
 * Callers may pass the live contract's `devOwnedPaths` to stay locked to it.
 */
export const DEFAULT_DEV_OWNED_PATHS: readonly string[] = Object.freeze([
  '.translation-cache',
  'config/generated',
  'content',
  'docs',
  'docs-byoc',
  'generated',
  'i18n',
  'packages/docs-tooling/src/lark/meta/assembly',
  'packages/docs-tooling/src/lark/meta/reports',
  'packages/docs-tooling/src/lark/meta/snapshots',
  'reference',
  'sidebar-overrides/en',
])

/**
 * Default master-authoritative exceptions mirroring `deploy/contracts/master-tooling-sync.json`.
 * Callers may pass the live contract's `masterAuthoritativePaths` to stay locked to it.
 */
export const DEFAULT_MASTER_AUTHORITATIVE_PATHS: readonly string[] = Object.freeze([
  'config/reference-retirements.json',
  'config/translation/reconciliation-policy.json',
  'config/translation/reconciliation-policy-exceptions.json',
  'content/en/guides/tutorials/home.md',
  'content/en/reference/api/cpp/cpp/cpp.md',
  'content/en/reference/api/go/go/go.md',
  'content/en/reference/api/java/java/java.md',
  'content/en/reference/api/nodejs/nodejs/nodejs.md',
  'content/en/reference/api/python/python/python.md',
  'content/en/reference/api/rust/rust/rust.md',
  'content/en/reference/api/restful/restful/restful.md',
  'content/en/reference/api/restful/restful/v1/error-codes.md',
  'content/en/reference/api/restful/restful/v2/error-codes-v2.md',
  'content/en/reference/api/restful/restful/versioning.md',
  'content/en/reference/cli/cli/Overview.md',
])

const SHARED_GUIDES_PAGE_RE = /^shared-docs\/guides\/pages\/([^/]+)\/(.+)$/u
const CLOUD_GUIDES_PAGE_RE = /^cloud-docs\/guides\/pages\/([^/]+)\/(.+)$/u
const LOCALIZED_GUIDES_PAGE_RE = /^localized-docs\/zh-CN\/guides\/pages\/([^/]+)\/.+$/u
const TEST_ONLY_PATH_RE = /(?:\.(?:test|spec)\.[cm]?[jt]sx?$|(?:^|\/)testing\/)/u

function compareCodePoints(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0
}

function normalizePath(rawPath: string): string {
  if (typeof rawPath !== 'string') {
    throw new Error(`Repository path must be a string; received ${typeof rawPath}`)
  }
  if (/[\x00-\x1f\x7f]/u.test(rawPath)) {
    throw new Error(`Unsafe repository path contains control characters: ${JSON.stringify(rawPath)}`)
  }
  const trimmed = rawPath.trim().replaceAll('\\', '/')
  if (!trimmed) return ''
  const stripped = trimmed.replace(/^\/+/u, '').replace(/\/+$/u, '')
  if (!stripped) return ''
  const segments: string[] = []
  for (const segment of stripped.split('/')) {
    if (!segment || segment === '.') continue
    if (segment === '..') {
      throw new Error(`Unsafe repository path contains parent traversal: ${rawPath}`)
    }
    segments.push(segment)
  }
  return segments.join('/')
}

function matchesPathRoot(filePath: string, root: string): boolean {
  const normalizedRoot = normalizePath(root)
  if (!normalizedRoot) return false
  return filePath === normalizedRoot || filePath.startsWith(`${normalizedRoot}/`)
}

// Only these CLI modules consume the compiler without feeding it. The import
// direction is checked in replay-feature-guides.test.js. New adapters,
// including the catalog reader, remain compiler inputs by default.
export const FEATURE_RELEASE_TOOL_PATHS: readonly string[] = Object.freeze([
  'packages/docs-tooling/src/features/release.ts',
  'packages/docs-tooling/src/features/hotfix.ts',
  'packages/docs-tooling/src/features/adapters/audit.ts',
  'packages/docs-tooling/src/features/adapters/github.ts',
  'packages/docs-tooling/src/features/adapters/pilot.ts',
  'packages/docs-tooling/src/features/adapters/release.ts',
  'packages/docs-tooling/src/features/adapters/review.ts',
  'packages/docs-tooling/src/features/adapters/uat.ts',
])

// Manual proposal decisions and package prose are not render inputs. The
// Feature replay checks the import boundary and matching engine exclusions.
export const SHARED_DOCS_TOOL_PATHS: readonly string[] = Object.freeze([
  'packages/docs-tooling/src/shared-docs/core/cloud-adjudication.ts',
  'packages/docs-tooling/src/shared-docs/README.md',
])

// Reference review changes can accompany manual adjudication without
// invalidating the last English producer. Keep this list narrower than the
// producer exclusions. An unknown companion still requests a Cloud refresh.
export const REFERENCE_REVIEW_COMPANIONS: readonly string[] = Object.freeze([
  '.github/workflows/cloud-only-upstream-adjudicate.yml',
  'packages/docs-tooling/src/reference/common/upstream/cloud-only-adjudication.js',
  'packages/docs-tooling/src/reference/common/upstream/cloud-only-adjudication.test.js',
  'packages/docs-tooling/src/reference/cli/upstream/cliUpstreamRefresh.test.js',
  'packages/docs-tooling/src/reference/terraform/upstream/terraformUpstreamRefresh.test.js',
  'packages/docs-tooling/src/shared-docs/testing/manual/cloud-adjudication.test.ts',
  'scripts/rest-upstream/build-refresh-pr-body.test.js',
  ...['cpp', 'go', 'java', 'node', 'python', 'rust'].flatMap(group => [
    `shared-docs/${group}/lane.yaml`, `shared-docs/${group}/decisions.jsonl`,
  ]),
])

function isTestOnlyPath(filePath: string): boolean {
  return TEST_ONLY_PATH_RE.test(filePath)
}

function freezeSorted(values: Iterable<string>): readonly string[] {
  return Object.freeze([...new Set(values)].sort(compareCodePoints))
}

export function planGuidesIncrementalPublish(
  input: PlanGuidesIncrementalPublishInput,
): GuidesIncrementalPublishPlan {
  const rawChanged = Array.isArray(input?.changedPaths) ? input.changedPaths : []
  const changedPaths = freezeSorted(
    rawChanged.map(normalizePath).filter(entry => entry.length > 0),
  )
  const devOwnedPaths = (input?.devOwnedPaths ?? DEFAULT_DEV_OWNED_PATHS)
    .map(normalizePath)
    .filter(entry => entry.length > 0)
  const masterAuthoritativePaths = (input?.masterAuthoritativePaths ?? DEFAULT_MASTER_AUTHORITATIVE_PATHS)
    .map(normalizePath)
    .filter(entry => entry.length > 0)
  const forceBootstrap = Boolean(input?.forceBootstrap)
  const needsProducerRefresh = changedPaths.some(file =>
    !SHARED_DOCS_TOOL_PATHS.includes(file) && !REFERENCE_REVIEW_COMPANIONS.includes(file))

  const guidesPaths: string[] = []
  const toolingPaths: string[] = []
  const compilerKernelPaths: string[] = []
  const forbiddenDevOwned: string[] = []

  const enSharedPages = new Set<string>()
  const enCloudPages = new Set<string>()
  const enChangedTocFiles: string[] = []
  const enReasons = new Set<string>()
  let enRebuildAll = false
  let enTocChanged = false
  let enPageConfigChanged = false
  let enNeedsUpstreamMilvusRepo = false

  const zhLocalizedPages = new Set<string>()
  const zhChangedTocFiles: string[] = []
  const zhReasons = new Set<string>()
  let zhRebuildAll = false
  let zhTocChanged = false

  if (forceBootstrap) {
    enRebuildAll = true
    enNeedsUpstreamMilvusRepo = true
    enReasons.add('force-bootstrap')
    zhRebuildAll = true
    zhReasons.add('force-bootstrap')
  }

  for (const filePath of changedPaths) {
    const isMasterAuthoritative = masterAuthoritativePaths.some(root => matchesPathRoot(filePath, root))
    const isDevOwned = devOwnedPaths.some(root => matchesPathRoot(filePath, root))

    // Fail-closed ownership check: dev-owned paths outside masterAuthoritativePaths are forbidden on master.
    if (isDevOwned && !isMasterAuthoritative) {
      forbiddenDevOwned.push(filePath)
      continue
    }

    // Master-authoritative exceptions (e.g., content/en/guides/tutorials/home.md) always route to tooling-only.
    if (isMasterAuthoritative) {
      toolingPaths.push(filePath)
      continue
    }

    if (SHARED_DOCS_TOOL_PATHS.includes(filePath)) {
      toolingPaths.push(filePath)
      // Other changes may invalidate the preceding English producer profile.
      // Refresh Cloud and let the publisher prove Shared reuse independently.
      if (needsProducerRefresh) {
        enRebuildAll = true
        enReasons.add('shared-docs-tooling-batch')
      }
      continue
    }

    // 1. EN shared-docs Guides (page-scoped vs overlay-wide)
    const sharedPageMatch = SHARED_GUIDES_PAGE_RE.exec(filePath)
    if (sharedPageMatch) {
      guidesPaths.push(filePath)
      enSharedPages.add(sharedPageMatch[1])
      enPageConfigChanged ||= sharedPageMatch[2] === 'page.yaml'
      enNeedsUpstreamMilvusRepo = true
      enReasons.add(`shared-page:${sharedPageMatch[1]}`)
      continue
    }
    if (matchesPathRoot(filePath, 'shared-docs/guides')) {
      guidesPaths.push(filePath)
      enRebuildAll = true
      enNeedsUpstreamMilvusRepo = true
      enReasons.add('shared-docs-guides-config')
      continue
    }

    // 2. EN cloud-docs Guides (page-scoped vs root-wide; NEVER requires upstream milvus-docs repo)
    const cloudPageMatch = CLOUD_GUIDES_PAGE_RE.exec(filePath)
    if (cloudPageMatch) {
      guidesPaths.push(filePath)
      enCloudPages.add(cloudPageMatch[1])
      enPageConfigChanged ||= cloudPageMatch[2] === 'page.yaml'
      enReasons.add(`cloud-page:${cloudPageMatch[1]}`)
      continue
    }
    if (matchesPathRoot(filePath, 'cloud-docs/guides')) {
      guidesPaths.push(filePath)
      enRebuildAll = true
      enReasons.add('cloud-docs-guides-config')
      continue
    }

    // 3. ZH localized-docs Guides (page-scoped vs root-wide)
    const localizedPageMatch = LOCALIZED_GUIDES_PAGE_RE.exec(filePath)
    if (localizedPageMatch) {
      guidesPaths.push(filePath)
      zhLocalizedPages.add(localizedPageMatch[1])
      zhReasons.add(`localized-page:${localizedPageMatch[1]}`)
      continue
    }
    if (matchesPathRoot(filePath, 'localized-docs/zh-CN/guides')) {
      guidesPaths.push(filePath)
      zhRebuildAll = true
      zhReasons.add('localized-docs-guides-config')
      continue
    }

    // A declaration can change both bodies and navigation without touching either source.
    // Include removals and transitive dependencies even when the old graph is unavailable.
    if (matchesPathRoot(filePath, 'releases/features')) {
      guidesPaths.push(filePath)
      enTocChanged = zhTocChanged = true
      enRebuildAll = zhRebuildAll = true
      enNeedsUpstreamMilvusRepo = true
      enReasons.add('feature-declarations')
      zhReasons.add('feature-declarations')
      continue
    }

    // 4. Declarative Git TOC trees
    if (matchesPathRoot(filePath, 'toc/en/guides')) {
      guidesPaths.push(filePath)
      enTocChanged = true
      enNeedsUpstreamMilvusRepo = true
      enChangedTocFiles.push(filePath)
      enReasons.add('toc-en-guides')
      continue
    }
    if (matchesPathRoot(filePath, 'toc/zh-CN/guides')) {
      guidesPaths.push(filePath)
      zhTocChanged = true
      zhChangedTocFiles.push(filePath)
      zhReasons.add('toc-zh-guides')
      continue
    }

    // 5. Guides configuration roots
    if (matchesPathRoot(filePath, 'config/guides/en')) {
      guidesPaths.push(filePath)
      enRebuildAll = true
      enNeedsUpstreamMilvusRepo = true
      enReasons.add('config-guides-en')
      continue
    }
    if (matchesPathRoot(filePath, 'config/guides/zh-CN')) {
      guidesPaths.push(filePath)
      zhRebuildAll = true
      zhReasons.add('config-guides-zh-CN')
      continue
    }

    // 6. Phase 4 reservation: feature release manifests affect both Guides sites
    if (matchesPathRoot(filePath, 'releases')) {
      guidesPaths.push(filePath)
      enRebuildAll = true
      enNeedsUpstreamMilvusRepo = true
      zhRebuildAll = true
      enReasons.add('releases')
      zhReasons.add('releases')
      continue
    }

    // 7. Production compiler kernels -> tooling + Guides site full rebuild (mixed route)
    //    Test-only files (*.test.*, *.spec.*, */testing/*) stay tooling-only.
    if (!isTestOnlyPath(filePath) && !FEATURE_RELEASE_TOOL_PATHS.includes(filePath)) {
      if (
        matchesPathRoot(filePath, 'packages/docs-tooling/src/shared-docs') ||
        matchesPathRoot(filePath, 'packages/docs-tooling/src/mdx')
      ) {
        toolingPaths.push(filePath)
        compilerKernelPaths.push(filePath)
        enRebuildAll = true
        enNeedsUpstreamMilvusRepo = true
        enReasons.add(
          matchesPathRoot(filePath, 'packages/docs-tooling/src/mdx')
            ? 'compiler-kernel:mdx'
            : 'compiler-kernel:shared-docs',
        )
        continue
      }
      if (matchesPathRoot(filePath, 'packages/docs-tooling/src/cloud-docs')) {
        toolingPaths.push(filePath)
        compilerKernelPaths.push(filePath)
        enRebuildAll = true
        enReasons.add('compiler-kernel:cloud-docs')
        continue
      }
      if (
        matchesPathRoot(filePath, 'packages/docs-tooling/src/localized-docs') ||
        matchesPathRoot(filePath, 'packages/publication-adapters/src')
      ) {
        toolingPaths.push(filePath)
        compilerKernelPaths.push(filePath)
        zhRebuildAll = true
        zhReasons.add(
          matchesPathRoot(filePath, 'packages/publication-adapters/src')
            ? 'compiler-kernel:publication-adapters'
            : 'compiler-kernel:localized-docs',
        )
        continue
      }
      if (
        matchesPathRoot(filePath, 'packages/docs-tooling/src/features') ||
        matchesPathRoot(filePath, 'packages/docs-tooling/src/toc') ||
        matchesPathRoot(filePath, 'packages/docs-tooling/src/manuals') ||
        matchesPathRoot(filePath, 'packages/docs-tooling/src/markdown') ||
        filePath === 'packages/docs-ui/src/shared/utils/docHeadingTags.ts'
      ) {
        toolingPaths.push(filePath)
        compilerKernelPaths.push(filePath)
        enRebuildAll = true
        enNeedsUpstreamMilvusRepo = true
        zhRebuildAll = true
        const kernelName = filePath === 'packages/docs-ui/src/shared/utils/docHeadingTags.ts'
          ? 'docHeadingTags'
          : matchesPathRoot(filePath, 'packages/docs-tooling/src/toc')
            ? 'toc'
            : matchesPathRoot(filePath, 'packages/docs-tooling/src/manuals')
              ? 'manuals'
              : matchesPathRoot(filePath, 'packages/docs-tooling/src/features') ? 'features' : 'markdown'
        enReasons.add(`compiler-kernel:${kernelName}`)
        zhReasons.add(`compiler-kernel:${kernelName}`)
        continue
      }
    }

    // 8. Everything else (including shared-docs/<non-guides>/**, ja-JP-sidebar-labels.json,
    //    deploy/**, apps/docs/**, packages/site-config/**, packages/docs-ui/**, reference/**,
    //    .github/**, scripts/**, package.json, pnpm-lock.yaml, and test-only files) -> tooling-only.
    toolingPaths.push(filePath)
  }

  const enAffected =
    enRebuildAll || enTocChanged || enSharedPages.size > 0 || enCloudPages.size > 0
  // A translation may inherit an English path under a different page ID.
  // Let the ZH receipt checks identify changed outputs and reuse the rest.
  if (enPageConfigChanged) zhReasons.add('inherited-english-publish')
  const zhAffected =
    zhRebuildAll || zhTocChanged || zhLocalizedPages.size > 0 || enPageConfigChanged

  const hasGuides = enAffected || zhAffected
  const hasTooling = toolingPaths.length > 0

  let route: GuidesPublishRoute
  if (!hasGuides && !hasTooling) {
    route = 'noop'
  } else if (hasGuides && !hasTooling) {
    route = 'guides-only'
  } else if (!hasGuides && hasTooling) {
    route = 'tooling-only'
  } else {
    route = 'mixed'
  }

  return Object.freeze({
    schemaVersion: 1 as const,
    route,
    needsToolingSync: hasTooling,
    needsGuidesPublish: hasGuides,
    forceBootstrap,
    en: Object.freeze({
      affected: enAffected,
      rebuildAll: enRebuildAll,
      tocChanged: enTocChanged,
      needsUpstreamMilvusRepo: enNeedsUpstreamMilvusRepo,
      sharedPages: freezeSorted(enSharedPages),
      cloudPages: freezeSorted(enCloudPages),
      changedTocFiles: freezeSorted(enChangedTocFiles),
      reasons: freezeSorted(enReasons),
    }),
    zh: Object.freeze({
      affected: zhAffected,
      rebuildAll: zhRebuildAll,
      tocChanged: zhTocChanged,
      localizedPages: freezeSorted(zhLocalizedPages),
      changedTocFiles: freezeSorted(zhChangedTocFiles),
      reasons: freezeSorted(zhReasons),
    }),
    changedPaths,
    guidesPaths: freezeSorted(guidesPaths),
    toolingPaths: freezeSorted(toolingPaths),
    compilerKernelPaths: freezeSorted(compilerKernelPaths),
    forbiddenDevOwned: freezeSorted(forbiddenDevOwned),
  })
}
