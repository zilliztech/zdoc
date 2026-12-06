// @vitest-environment node
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'
import { auditRecoveryInputs, createRecoverInputMissingError, RECOVER_INPUT_MISSING } from '../core/handoff/recovery'
import { git, pageYaml, write } from './build/demo'

const require = createRequire(import.meta.url)
const REPO_ROOT = resolve(fileURLToPath(new URL('../../../../..', import.meta.url)))

const replay = require(resolve(REPO_ROOT, 'scripts/docs-workflow/replay-shared-pages.js'))
const regeneration = require(resolve(REPO_ROOT, 'scripts/docs-workflow/guides-shared-regeneration.js'))
const sourceCache = require(resolve(REPO_ROOT, 'scripts/docs-workflow/guides-source-cache.js'))
const sourceCacheGeneration = require(resolve(REPO_ROOT, 'scripts/docs-workflow/guides-source-cache-generation.js'))
const assemblyIdentity = require(resolve(REPO_ROOT, 'scripts/docs-workflow/guides-assembly-identity.js'))
const sharedFetch = require(resolve(REPO_ROOT, 'packages/docs-tooling/src/lark/sharedPageFetch.js'))
const sharedRouting = require(resolve(REPO_ROOT, 'packages/docs-tooling/src/lark/sharedPageRouting.js'))
const sharedPublication = require(resolve(REPO_ROOT, 'packages/docs-tooling/src/lark/sharedPagePublication.js'))
const sharedBundle = require(resolve(REPO_ROOT, 'packages/docs-tooling/src/lark/sharedPageBundle.js'))
const renderIdentity = require(resolve(REPO_ROOT, 'packages/docs-tooling/src/lark/sharedPageRenderIdentity.js'))
const incrementalPlanner = require(resolve(REPO_ROOT, 'packages/docs-tooling/src/lark/incrementalFetchPlanner.js'))
const incrementalReceipts = require(resolve(REPO_ROOT, 'packages/docs-tooling/src/lark/incrementalSharedReceipts.js'))
const sourceCompleteness = require(resolve(REPO_ROOT, 'packages/docs-tooling/src/lark/sourceCompleteness.js'))
const protectedContent = require(resolve(REPO_ROOT, 'scripts/translation/protectedContent.js'))
const localeContract = require(resolve(REPO_ROOT, 'scripts/translation/localeContract.js'))
const translationSelection = require(resolve(REPO_ROOT, 'scripts/translation/selection.js'))
const translationManifest = require(resolve(REPO_ROOT, 'scripts/translation/manifest.js'))
const translationSourceChanges = require(resolve(REPO_ROOT, 'scripts/translation/sourceChanges.js'))

const tempRoots: string[] = []

afterEach(() => {
  while (tempRoots.length) {
    const dir = tempRoots.pop()!
    rmSync(dir, { recursive: true, force: true })
  }
})

function makeTempDir(prefix: string): string {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), prefix)))
  tempRoots.push(dir)
  return dir
}

function bundleOutput(options: any, bundle: any, manual: string): string {
  const outcome = bundle.outcomes.find((row: any) => row.record_id === 'rec0')
  const page = outcome.outputs.find((entry: any) => entry.manual === manual)
  return readFileSync(join(options.out, page.file), 'utf8')
}

function sha256(bytes: Buffer | string): string {
  return createHash('sha256').update(bytes).digest('hex')
}

function writeLocal(root: string, relative: string, content: string | Buffer): string {
  const file = join(root, relative)
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, content)
  return file
}

async function commitRepo(root: string, message: string): Promise<string> {
  await git(root, 'add', '.')
  await git(root, '-c', 'user.name=WP15 Test', '-c', 'user.email=wp15@example.test', 'commit', '--quiet', '-m', message)
  return git(root, 'rev-parse', 'HEAD')
}

async function commitConfigChange(options: any, relativePath: string, content: string | null, message = 'WP15 config update') {
  if (content === null) rmSync(join(options.repositoryRoot, relativePath))
  else await write(options.repositoryRoot, relativePath, content)
  options.masterCommit = await commitRepo(options.repositoryRoot, message)
}

async function createPublishedFixture() {
  const options = await replay.replayFixture(null, { pages: ['sample'], imageSource: true })
  tempRoots.push(options.root)

  // Add a Cloud transform with a Cloud content file + real ENGINE_PATHS files inside repositoryRoot
  // so T08 can exercise Cloud content file and tooling invalidation against the real pipeline.
  const cloudIntro = 'Cloud-only introduction for {{var.example_endpoint}}.\n'
  await write(options.repositoryRoot, 'shared-docs/guides/pages/sample/cloud-intro.md', cloudIntro)
  const samplePageYaml =
    pageYaml('site/en/sample.md', 'tutorials/manage-data/sample') +
    'transforms:\n' +
    '  - operation: add\n' +
    '    target:\n' +
    '      block: connect\n' +
    '    position: before\n' +
    '    content:\n' +
    '      file: cloud-intro.md\n'
  await write(options.repositoryRoot, 'shared-docs/guides/pages/sample/page.yaml', samplePageYaml)
  await write(options.repositoryRoot, 'packages/docs-ui/src/shared/utils/docHeadingTags.ts', 'export const DOC_HEADING_TAGS = ["PUBLIC PREVIEW"]\n')
  await write(options.repositoryRoot, 'packages/docs-tooling/src/markdown/accidentalMathSpans.js', 'module.exports = { version: 1 }\n')
  options.masterCommit = await commitRepo(options.repositoryRoot, 'Add Cloud transform and engine fixtures')

  // Round 1: initial activation.
  await replay.prepare(options)
  await replay.regenerate(options)
  expect(options.bundle.outcomes.every((row: any) => row.status === 'success')).toBe(true)
  await replay.assemble(options)
  await replay.publish(options)

  // Round 2: transition round once active.json is embedded in the receipt so Round 3 is true zero-drift reuse.
  await replay.prepare(options)
  await replay.regenerate(options)
  expect(options.bundle.outcomes.every((row: any) => row.status === 'success')).toBe(true)
  await replay.assemble(options)
  await replay.publish(options)

  return options
}

describe('WP15 cache invalidation, translation boundary, and recovery', () => {
  it(
    '[T08] re-checks and rebuilds when only Variables.json, Cloud content file, tooling, resource, or ownership changes despite zero Feishu delta',
    { timeout: 240_000 },
    async () => {
      const options = await createPublishedFixture()

      // Confirm baseline steady-state zero-drift reuse with zero Feishu changes.
      await replay.prepare(options)
      const baselineSnapshot = JSON.parse(readFileSync(join(options.baselineRoot, replay.SNAPSHOT), 'utf8'))
      const steadyPlan = incrementalPlanner.planIncrementalFetch({
        manualName: 'guides',
        docSourceDir: options.sourceDir,
        records: options.records,
        previousSnapshot: baselineSnapshot,
        buildEnv: 'uat',
        routingContext: options.prepared.context,
      })
      expect(steadyPlan.mode).toBe('incremental')
      expect(steadyPlan.changed_records.filter((r: any) => r.record_id === 'rec0')).toHaveLength(0)

      await replay.regenerate(options)
      expect(options.bundle.outcomes.find((r: any) => r.record_id === 'rec0').status).toBe('reused')

      // 1. Only Variables.json changes (Feishu unchanged).
      await commitConfigChange(
        options,
        'shared-docs/guides/Variables.json',
        JSON.stringify({ example_endpoint: 'https://t08-vars.example.test', example_token: 'T08_VAR_TOKEN' }),
        'T08 variables only',
      )
      await replay.prepare(options)
      const varPlan = incrementalPlanner.planIncrementalFetch({
        manualName: 'guides',
        docSourceDir: options.sourceDir,
        records: options.records,
        previousSnapshot: JSON.parse(readFileSync(join(options.baselineRoot, replay.SNAPSHOT), 'utf8')),
        buildEnv: 'uat',
        routingContext: options.prepared.context,
      })
      expect(varPlan.changed_records.find((r: any) => r.record_id === 'rec0')?.reasons).toContain('shared inputs changed')
      await replay.regenerate(options)
      expect(options.bundle.outcomes.find((r: any) => r.record_id === 'rec0').status).toBe('success')
      expect(bundleOutput(options, options.bundle, 'guides')).toContain('https://t08-vars.example.test')
      await replay.assemble(options)
      await replay.publish(options)

      // 2. Only Cloud content file changes (Feishu unchanged).
      await commitConfigChange(
        options,
        'shared-docs/guides/pages/sample/cloud-intro.md',
        'Updated Cloud-only transform content for {{var.example_endpoint}}.\n',
        'T08 cloud content file only',
      )
      await replay.prepare(options)
      const contentPlan = incrementalPlanner.planIncrementalFetch({
        manualName: 'guides',
        docSourceDir: options.sourceDir,
        records: options.records,
        previousSnapshot: JSON.parse(readFileSync(join(options.baselineRoot, replay.SNAPSHOT), 'utf8')),
        buildEnv: 'uat',
        routingContext: options.prepared.context,
      })
      expect(contentPlan.changed_records.find((r: any) => r.record_id === 'rec0')?.reasons).toContain('shared inputs changed')
      await replay.regenerate(options)
      expect(options.bundle.outcomes.find((r: any) => r.record_id === 'rec0').status).toBe('success')
      expect(bundleOutput(options, options.bundle, 'guides')).toContain('Updated Cloud-only transform content')
      await replay.assemble(options)
      await replay.publish(options)

      // 3. Only tooling changes (docHeadingTags.ts and accidentalMathSpans.js under ENGINE_PATHS; Feishu unchanged).
      await commitConfigChange(
        options,
        'packages/docs-ui/src/shared/utils/docHeadingTags.ts',
        'export const DOC_HEADING_TAGS = ["PUBLIC PREVIEW", "BETA"]\n',
        'T08 docHeadingTags tooling change',
      )
      await replay.prepare(options)
      const toolPlan = incrementalPlanner.planIncrementalFetch({
        manualName: 'guides',
        docSourceDir: options.sourceDir,
        records: options.records,
        previousSnapshot: JSON.parse(readFileSync(join(options.baselineRoot, replay.SNAPSHOT), 'utf8')),
        buildEnv: 'uat',
        routingContext: options.prepared.context,
      })
      expect(toolPlan.changed_records.find((r: any) => r.record_id === 'rec0')?.reasons).toContain('shared inputs changed')
      await replay.regenerate(options)
      expect(options.bundle.outcomes.find((r: any) => r.record_id === 'rec0').status).toBe('success')
      await replay.assemble(options)
      await replay.publish(options)

      await commitConfigChange(
        options,
        'packages/docs-tooling/src/markdown/accidentalMathSpans.js',
        'module.exports = { version: 2 }\n',
        'T08 markdown math-span tooling change',
      )
      await replay.prepare(options)
      const mathToolPlan = incrementalPlanner.planIncrementalFetch({
        manualName: 'guides',
        docSourceDir: options.sourceDir,
        records: options.records,
        previousSnapshot: JSON.parse(readFileSync(join(options.baselineRoot, replay.SNAPSHOT), 'utf8')),
        buildEnv: 'uat',
        routingContext: options.prepared.context,
      })
      expect(mathToolPlan.changed_records.find((r: any) => r.record_id === 'rec0')?.reasons).toContain('shared inputs changed')
      await replay.regenerate(options)
      expect(options.bundle.outcomes.find((r: any) => r.record_id === 'rec0').status).toBe('success')
      await replay.assemble(options)
      await replay.publish(options)

      // 4. Only image resource changes: (a) image bed base URL change bypasses planReuse; (b) new image asset flips identity.
      await replay.prepare(options)
      const prevImageBase = options.imageBaseUrl
      options.imageBaseUrl = 'https://images-v2.example.test'
      await replay.regenerate(options)
      expect(options.bundle.outcomes.find((r: any) => r.record_id === 'rec0').status).toBe('success')
      expect(bundleOutput(options, options.bundle, 'guides')).toContain('https://images-v2.example.test/shared/')
      options.imageBaseUrl = prevImageBase

      await write(
        options.repo,
        'site/en/assets/diagram-v2.png',
        Buffer.concat([replay.image, Buffer.from('t08-resource-v2')]),
      )
      await write(
        options.repo,
        'site/en/sample.md',
        readFileSync(join(options.repo, 'site/en/sample.md'), 'utf8').replace('assets/diagram.png', 'assets/diagram-v2.png'),
      )
      const newUpstream = await commitRepo(options.repo, 'T08 image resource change')
      await commitConfigChange(
        options,
        'shared-docs/guides/pages/sample/lock.yaml',
        JSON.stringify({ schema_version: 1, current: newUpstream, next: newUpstream }),
        'T08 pin new image resource',
      )
      await replay.prepare(options)
      const resourcePlan = incrementalPlanner.planIncrementalFetch({
        manualName: 'guides',
        docSourceDir: options.sourceDir,
        records: options.records,
        previousSnapshot: JSON.parse(readFileSync(join(options.baselineRoot, replay.SNAPSHOT), 'utf8')),
        buildEnv: 'uat',
        routingContext: options.prepared.context,
      })
      expect(resourcePlan.changed_records.find((r: any) => r.record_id === 'rec0')?.reasons).toContain('shared inputs changed')
      await replay.regenerate(options)
      expect(options.bundle.outcomes.find((r: any) => r.record_id === 'rec0').status).toBe('success')
      await replay.assemble(options)
      await replay.publish(options)

      // 5. Only ownership / channel changes: (a) Feishu -> shared-page ownership transition; (b) Release Channel flip.
      const feishuPrevSnapshot = structuredClone(JSON.parse(readFileSync(join(options.baselineRoot, replay.SNAPSHOT), 'utf8')))
      const prevRec0 = feishuPrevSnapshot.records.find((r: any) => r.record_id === 'rec0')
      delete prevRec0.source_kind
      delete prevRec0.shared_page
      prevRec0.doc_token = 'old'
      const ownershipPlan = incrementalPlanner.planIncrementalFetch({
        manualName: 'guides',
        docSourceDir: options.sourceDir,
        records: options.records,
        previousSnapshot: feishuPrevSnapshot,
        buildEnv: 'uat',
        routingContext: options.prepared.context,
      })
      expect(ownershipPlan.changed_records.find((r: any) => r.record_id === 'rec0')?.reasons).toContain('source ownership changed')

      // Release Channel flip on an already active shared page forces re-check and rebuild.
      options.records.find((r: any) => r.record_id === 'rec0').fields['Release Channel'] = 'CURRENT'
      await replay.prepare(options)
      const channelPlan = incrementalPlanner.planIncrementalFetch({
        manualName: 'guides',
        docSourceDir: options.sourceDir,
        records: options.records,
        previousSnapshot: JSON.parse(readFileSync(join(options.baselineRoot, replay.SNAPSHOT), 'utf8')),
        buildEnv: 'uat',
        routingContext: options.prepared.context,
      })
      expect(channelPlan.changed_records.find((r: any) => r.record_id === 'rec0')?.reasons).toEqual(
        expect.arrayContaining(['shared inputs changed', 'release channel changed']),
      )
      await replay.regenerate(options)
      expect(options.bundle.outcomes.find((r: any) => r.record_id === 'rec0').status).toBe('success')
    },
  )

  it(
    '[T08] cold and warm builds produce byte-identical outputs, and corrupted caches fail closed without publishing stale results',
    { timeout: 240_000 },
    async () => {
      const options = await createPublishedFixture()

      // Warm build (reuses pinned receipt & outputs with zero drift).
      await replay.prepare(options)
      await replay.regenerate(options)
      expect(options.bundle.outcomes.find((r: any) => r.record_id === 'rec0').status).toBe('reused')
      const warmBundle = sharedBundle.loadBundle(options.out)

      // Cold build from the exact same pinned receipt & Git commits with zero cache / scratch / bundle.
      const publishedReceipt = JSON.parse(
        readFileSync(join(options.baselineRoot, sharedPublication.MANIFEST, 'sample.json'), 'utf8'),
      )
      const coldScratch = makeTempDir('wp15-cold-scratch-')
      const coldRecovered = await regeneration.recoverSharedPage(
        {
          receipt: publishedReceipt,
          repositoryRoot: options.repositoryRoot,
          baselineRoot: options.baselineRoot,
          repo: options.repo,
          scratch: coldScratch,
          readAcceptedImage: async (_source: string, _sha256: string, object: string) =>
            readFileSync(join(options.store.root, object)),
        },
        { assertToolIdentity: () => {} },
      )
      const warmOutcome = warmBundle.bundle.outcomes.find((r: any) => r.record_id === 'rec0')
      expect(coldRecovered.outputs).toHaveLength(warmOutcome.outputs.length)
      for (const warmOutput of warmOutcome.outputs) {
        const coldOutput = coldRecovered.outputs.find((o: any) => o.path === warmOutput.path)
        expect(coldOutput).toBeDefined()
        expect(Buffer.compare(coldOutput.bytes, warmBundle.files.get(warmOutput.file))).toBe(0)
        expect(coldOutput.sha256).toBe(warmOutput.sha256)
      }

      // Corrupted source-cache manifest & generation payload must fail closed and force a full fetch (never publish stale bytes).
      const cacheRoot = makeTempDir('wp15-corrupt-cache-')
      const snapshot = JSON.parse(readFileSync(join(options.baselineRoot, replay.SNAPSHOT), 'utf8'))
      const snapshotPath = writeLocal(cacheRoot, 'snapshot.json', JSON.stringify(snapshot, null, 2))
      const sourceDir = join(cacheRoot, 'sources')
      mkdirSync(sourceDir, { recursive: true })
      for (const name of ['root.json', 'reader.json']) {
        writeLocal(sourceDir, name, readFileSync(join(options.sourceDir, name)))
      }
      const mediaManifestPath = writeLocal(cacheRoot, 'media.json', JSON.stringify({ schemaVersion: 1, entries: [] }))
      const manifestPath = join(cacheRoot, 'packages/docs-tooling/src/lark/meta/source-cache/guides-manifest.json')
      sourceCache.createSourceCacheManifest({
        workspace: options.baselineRoot,
        site: 'en',
        sourceDir,
        snapshotPath,
        manifestPath,
        mediaManifestPath,
        rootToken: 'root',
      })
      // Valid cache passes.
      expect(
        sourceCache.validateSourceCache({
          site: 'en',
          sourceDir,
          snapshotPath,
          manifestPath,
          rootToken: 'root',
        }).complete,
      ).toBe(true)

      // Corrupt cached source JSON -> validateSourceCache rejects.
      writeLocal(sourceDir, 'reader.json', '{"corrupted": true}')
      expect(() =>
        sourceCache.validateSourceCache({
          site: 'en',
          sourceDir,
          snapshotPath,
          manifestPath,
          rootToken: 'root',
        }),
      ).toThrow(/file manifest mismatch|invalid/i)

      // Corrupt source-cache manifest JSON -> incrementalSharedReceipts ignores corrupt cache; without authority
      // completeness fails and incrementalFetchPlanner falls back to full rebuild (never reusing corrupt cache).
      const corruptWorkspace = makeTempDir('wp15-corrupt-ws-')
      writeLocal(corruptWorkspace, 'packages/docs-tooling/src/lark/meta/source-cache/guides-manifest.json', '{ corrupt json')
      const diagnostics: string[] = []
      const receipts = incrementalReceipts.sharedReceiptsForPlanning({
        workspace: corruptWorkspace,
        sourceDirName: 'guides',
        snapshot,
        diagnostics,
      })
      expect(receipts.size).toBe(0)
      expect(diagnostics.some(d => d.includes('source cache manifest'))).toBe(true)
      const completeness = sourceCompleteness.validateSourceCompleteness({
        manual: 'guides',
        buildEnv: 'uat',
        rootToken: 'root',
        sourceDir: options.sourceDir,
        snapshot,
        sharedReceiptsByRecordId: receipts,
      })
      expect(completeness.complete).toBe(false)
      const degradedPlan = incrementalPlanner.planIncrementalFetch({
        manualName: 'guides',
        docSourceDir: options.sourceDir,
        records: options.records,
        previousSnapshot: snapshot,
        buildEnv: 'uat',
        sourceCompleteness: completeness,
        routingContext: options.prepared.context,
      })
      expect(degradedPlan.mode).toBe('full')

      // Corrupt cache generation payload fails validation and never promotes.
      const badPayload = makeTempDir('wp15-bad-payload-')
      writeLocal(badPayload, 'snapshot.json', JSON.stringify(snapshot))
      writeLocal(badPayload, 'source-manifest.json', '{ not valid json')
      writeLocal(badPayload, 'media-manifest.json', JSON.stringify({ schemaVersion: 1, entries: [] }))
      mkdirSync(join(badPayload, 'sources'), { recursive: true })
      writeLocal(badPayload, 'sources/root.json', readFileSync(join(options.sourceDir, 'root.json')))
      expect(() =>
        sourceCacheGeneration.validateGenerationPayload({
          site: 'en',
          payloadDir: badPayload,
          snapshotPath,
          rootToken: 'root',
        }),
      ).toThrow()

      // Corrupt assembly baseline descriptor forces mode: 'regenerate', never 'reuse'.
      const corruptAssemblyBaseline = makeTempDir('wp15-corrupt-assembly-')
      writeLocal(corruptAssemblyBaseline, 'packages/docs-tooling/src/lark/meta/assembly/guides.json', '{ corrupt descriptor')
      writeLocal(corruptAssemblyBaseline, 'generated/en/sidebars/guides.sidebar.js', 'module.exports = []\n')
      writeLocal(corruptAssemblyBaseline, 'generated/en/sidebars/guides-byoc.sidebar.js', 'module.exports = []\n')
      const assemblyDecision = assemblyIdentity.decideAssembly({
        candidateSnapshot: snapshot,
        incrementalPlan: {
          mode: 'incremental',
          changed_tokens: [],
          removed_tokens: [],
          changed_records: [],
          removed_records: [],
          expanded_tokens: [],
        },
        tableCount: 0,
        repositoryRoot: REPO_ROOT,
        baselineRoot: corruptAssemblyBaseline,
        baselineDescriptorPath: 'packages/docs-tooling/src/lark/meta/assembly/guides.json',
        baselineSaasSidebarPath: 'generated/en/sidebars/guides.sidebar.js',
        baselineByocSidebarPath: 'generated/en/sidebars/guides-byoc.sidebar.js',
        masterSha: options.masterCommit,
        devBaselineSha: options.devCommit,
        baselineSourceSha: options.devCommit,
      })
      expect(assemblyDecision.mode).toBe('regenerate')
      expect(assemblyDecision.reasons).toContain('baseline-descriptor-invalid')
    },
  )

  it(
    '[T09] consumes final generated Cloud MDX with technical content protected, skips unchanged valid ja-JP translations, queues missing translations, and enforces en/ja-JP/zh-CN boundaries',
    { timeout: 180_000 },
    async () => {
      const options = await createPublishedFixture()

      // Read the real final generated Cloud MDX bodies published to dev.
      const guidesRelPath = 'content/en/guides/tutorials/manage-data/sample.md'
      const byocRelPath = 'content/en/byoc/tutorials/manage-data/sample.mdx'
      const guidesMdx = readFileSync(join(options.baselineRoot, guidesRelPath), 'utf8')
      const byocMdx = readFileSync(join(options.baselineRoot, byocRelPath), 'utf8')

      // Confirm the translation input is the final Cloud body (variables expanded, Cloud transform applied, Tabs + image bed URLs present).
      expect(guidesMdx).toContain('https://endpoint.example.test')
      expect(guidesMdx).toContain('Cloud-only introduction')
      expect(guidesMdx).toContain('<Tabs')
      expect(guidesMdx).toContain('https://images.example.test/shared/')
      expect(guidesMdx).not.toContain('{{var.')
      expect(guidesMdx).not.toContain('doc:block:start')

      // 1. Technical content protection on real final Cloud MDX.
      const jaContract = localeContract.loadLocaleContract('ja-JP', REPO_ROOT)
      const protectedResult = protectedContent.protectTranslationInput(guidesMdx, {
        literalTokens: jaContract.doNotTranslate,
      })
      const categories = new Set(protectedResult.manifest.entries.map((entry: any) => entry.category))
      expect(categories.has('fenced_code_block')).toBe(true)
      expect(categories.has('frontmatter_structure')).toBe(true)
      expect(categories.has('frontmatter_value')).toBe(true)
      expect(categories.has('esm_statement')).toBe(true)
      expect(categories.has('jsx_tag')).toBe(true)
      expect(categories.has('heading_anchor')).toBe(true)
      expect(categories.has('markdown_destination')).toBe(true)

      // Translating only human prose preserves every protected technical span byte-for-byte.
      const simulatedJaProtected = protectedResult.content
        .replace('Body text.', '本文テキストです。')
        .replace('Cloud-only introduction for', 'クラウド専用の紹介:')
      const restoredJaMdx = protectedContent.restoreProtectedContent(simulatedJaProtected, protectedResult.manifest)
      expect(restoredJaMdx).toContain('本文テキストです。')
      expect(restoredJaMdx).toContain('connect("https://endpoint.example.test");')
      expect(restoredJaMdx).toContain('connect("EXAMPLE_TOKEN")')
      expect(restoredJaMdx).toContain('https://images.example.test/shared/')
      expect(restoredJaMdx).toContain('## Current heading\\{#current-heading}')
      expect(
        protectedContent.validateProtectedContent(guidesMdx, restoredJaMdx, {
          literalTokens: jaContract.doNotTranslate,
        }),
      ).toEqual([])

      // Corrupting a protected code block in translation output is rejected.
      const tamperedJaMdx = restoredJaMdx.replace('connect("EXAMPLE_TOKEN")', 'connect("CORRUPTED_TOKEN")')
      const tamperingErrors = protectedContent.validateProtectedContent(guidesMdx, tamperedJaMdx, {
        literalTokens: jaContract.doNotTranslate,
      })
      expect(tamperingErrors.length).toBeGreaterThan(0)

      // 2. Unchanged output with valid existing ja-JP translation is NOT re-translated; missing translation IS queued.
      const siteDir = makeTempDir('wp15-translation-site-')
      const jaGuidesTarget = 'i18n/ja-JP/docusaurus-plugin-content-docs/current/tutorials/manage-data/sample.md'
      const jaByocTarget = 'i18n/ja-JP/docusaurus-plugin-content-docs-byoc/current/tutorials/manage-data/sample.mdx'
      writeLocal(siteDir, guidesRelPath, guidesMdx)
      writeLocal(siteDir, byocRelPath, byocMdx)
      writeLocal(siteDir, jaGuidesTarget, restoredJaMdx)
      writeLocal(siteDir, jaByocTarget, byocMdx.replace('Body text.', 'BYOC 本文テキストです。'))
      writeLocal(
        siteDir,
        '.translation-cache/ja-JP.json',
        JSON.stringify(
          {
            files: {
              [guidesRelPath]: { sourceHash: sha256(guidesMdx), targetPath: jaGuidesTarget },
              [byocRelPath]: { sourceHash: sha256(byocMdx), targetPath: jaByocTarget },
            },
          },
          null,
          2,
        ),
      )

      const checkpointSha = 'a'.repeat(40)
      const unchangedManifest = translationManifest.buildManifest({
        siteDir,
        target: 'ja-JP',
        group: 'guides',
        sourceCheckpointSha: checkpointSha,
        sourceChanges: { changedEnglish: [guidesRelPath, byocRelPath] },
        mode: 'incremental',
      })
      expect(unchangedManifest.items).toEqual([])

      // Delete the ja-JP Guides translation -> must be queued as missing_target while unchanged BYOC stays skipped.
      rmSync(join(siteDir, jaGuidesTarget))
      const missingManifest = translationManifest.buildManifest({
        siteDir,
        target: 'ja-JP',
        group: 'guides',
        sourceCheckpointSha: checkpointSha,
        mode: 'incremental',
      })
      expect(missingManifest.items).toHaveLength(1)
      expect(missingManifest.items[0]).toMatchObject({
        sourcePath: guidesRelPath,
        targetPath: jaGuidesTarget,
        locale: 'ja-JP',
        reason: 'missing_target',
      })

      // Change the final Cloud MDX body -> queued as current_delta.
      writeLocal(siteDir, jaGuidesTarget, restoredJaMdx)
      const updatedGuidesMdx = guidesMdx.replace('Body text.', 'Updated Cloud body text.')
      writeLocal(siteDir, guidesRelPath, updatedGuidesMdx)
      const changedManifest = translationManifest.buildManifest({
        siteDir,
        target: 'ja-JP',
        group: 'guides',
        sourceCheckpointSha: checkpointSha,
        sourceChanges: { changedEnglish: [guidesRelPath] },
        mode: 'incremental',
      })
      expect(changedManifest.items).toHaveLength(1)
      expect(changedManifest.items[0]).toMatchObject({
        sourcePath: guidesRelPath,
        targetPath: jaGuidesTarget,
        reason: 'current_delta',
      })

      // 3. Strict en / ja-JP / zh-CN boundaries.
      // Guides translation selection targets ja-JP ONLY — never zh-CN.
      const guidesAllSelection = translationSelection.buildTranslationSelection({ locale: 'all', group: 'guides' })
      expect(guidesAllSelection.map((item: any) => item.locale)).toEqual(['ja-JP'])
      expect(() =>
        translationSelection.buildTranslationSelection({ locale: 'zh-CN', group: 'guides' }),
      ).toThrow(/Unsupported translation selection: zh-CN\/guides/)

      // Chinese edits under content/zh-CN/ never trigger ja-JP Guides translation.
      const zhOnlyChanges = translationSourceChanges.classifySourceChanges({
        group: 'guides',
        target: 'ja-JP',
        changes: [
          { status: 'M', path: 'content/zh-CN/guides/tutorials/manage-data/sample.md' },
          { status: 'A', path: 'content/zh-CN/byoc/tutorials/manage-data/sample.mdx' },
        ],
      })
      expect(zhOnlyChanges.changedEnglish).toEqual([])

      // Shared-docs Guides pipeline never runs on site 'zh-CN'.
      expect(
        sharedFetch.prepareSharedSources({
          records: options.records,
          repositoryRoot: options.repositoryRoot,
          baselineRoot: options.baselineRoot,
          masterCommit: options.masterCommit,
          devCommit: options.devCommit,
          site: 'zh-CN',
        }),
      ).toBeNull()

      // Localized-docs URLs cannot route on site 'en'.
      expect(
        sharedRouting.classifySourceRoute(
          'https://github.com/zilliztech/zdoc/tree/master/localized-docs/zh-CN/guides/pages/sample',
        ),
      ).toMatchObject({
        kind: 'invalid',
        code: 'OWNERSHIP_PATH_MISMATCH',
      })
    },
  )

  it(
    '[T10] recovers shared pages from Git and from pinned inputs without temporary artifacts with identical provenance records',
    { timeout: 180_000 },
    async () => {
      const options = await createPublishedFixture()
      const snapshotBefore = JSON.parse(readFileSync(join(options.baselineRoot, replay.SNAPSHOT), 'utf8'))
      const sampleRecord = snapshotBefore.records.find((row: any) => row.record_id === 'rec0')
      const receiptPath = sampleRecord.shared_page.record
      const publishedReceipt = JSON.parse(readFileSync(join(options.baselineRoot, receiptPath), 'utf8'))
      const originalOutputs = Object.fromEntries(
        publishedReceipt.outputs.map((output: any) => [
          output.path,
          readFileSync(join(options.baselineRoot, output.path)),
        ]),
      )

      // Destroy EVERY temporary Fetch artifact (source bundle, image scratch, source-stage, table, checkpoint, assembly).
      for (const tempPath of [
        options.out,
        options.scratch,
        options.last.artifact,
        ...options.last.tableArtifacts,
        options.last.checkpoint,
        options.last.assembly,
      ]) {
        rmSync(tempPath, { recursive: true, force: true })
        expect(existsSync(tempPath)).toBe(false)
      }

      // Path A: Git recovery into a completely fresh clone of the dev bare remote.
      const gitRestored = makeTempDir('wp15-git-restored-')
      await git(gitRestored, 'clone', '--quiet', '--branch', 'dev', options.bareRemote, 'checkout')
      const restoredCheckout = join(gitRestored, 'checkout')
      const restoredSnapshot = JSON.parse(readFileSync(join(restoredCheckout, replay.SNAPSHOT), 'utf8'))
      const evidence = sharedPublication.publishedEvidence(restoredCheckout, restoredSnapshot)
      expect(evidence.receipts.has('rec0')).toBe(true)
      expect(evidence.active.pages.some((p: any) => p.page === 'sample')).toBe(true)
      for (const [relativePath, expectedBytes] of Object.entries(originalOutputs)) {
        expect(Buffer.compare(readFileSync(join(restoredCheckout, relativePath)), expectedBytes as Buffer)).toBe(0)
      }

      // Path B: Full rebuild from pinned Git inputs + accepted image store with ZERO temporary artifacts.
      const rebuildRoot = makeTempDir('wp15-pinned-rebuild-')
      const recoveredOut = join(rebuildRoot, 'recovered')
      const recoveredScratch = join(rebuildRoot, 'scratch')
      const recovered = await regeneration.recoverSharedPage(
        {
          receipt: publishedReceipt,
          repositoryRoot: options.repositoryRoot,
          baselineRoot: restoredCheckout,
          repo: options.repo,
          scratch: recoveredScratch,
          out: recoveredOut,
          readAcceptedImage: async (_source: string, _sha256: string, object: string) =>
            readFileSync(join(options.store.root, object)),
        },
        { assertToolIdentity: () => {} },
      )

      expect(recovered.page).toBe('sample')
      expect(recovered.identity.inputs_sha256).toBe(sampleRecord.shared_page.inputs_sha256)
      expect(recovered.outputs).toHaveLength(publishedReceipt.outputs.length)
      for (const output of recovered.outputs) {
        expect(Buffer.compare(output.bytes, originalOutputs[output.path] as Buffer)).toBe(0)
        expect(Buffer.compare(readFileSync(join(recoveredOut, output.path)), originalOutputs[output.path] as Buffer)).toBe(0)
      }
      // Provenance record written to recoveredOut matches published receipt and passes regeneration evidence verification.
      const recoveredReceipt = JSON.parse(readFileSync(join(recoveredOut, receiptPath), 'utf8'))
      expect(recoveredReceipt).toEqual(publishedReceipt)
      expect(() =>
        regeneration.validateRegenerationEvidence(recovered.proof, recoveredReceipt, recovered.outputs),
      ).not.toThrow()
    },
  )

  it(
    '[T10][RECOVER_INPUT_MISSING] halts with RECOVER_INPUT_MISSING and writes no output when source, config, dev baseline, or image is missing',
    { timeout: 180_000 },
    async () => {
      const options = await createPublishedFixture()
      const publishedReceipt = JSON.parse(
        readFileSync(join(options.baselineRoot, sharedPublication.MANIFEST, 'sample.json'), 'utf8'),
      )

      // Pure recovery contract check: missing upstream source, config, and image are all reported deterministically.
      const pureMissing = auditRecoveryInputs(publishedReceipt, {
        zdocCommitPresent: true,
        devCommitPresent: true,
        upstreamCommitsPresent: { current: true, next: true },
        presentZdocPaths: new Set(
          publishedReceipt.inputs.zdoc.files
            .map((f: any) => f.path)
            .filter((p: string) => !p.endsWith('Variables.json')),
        ),
        presentDevPaths: new Set(publishedReceipt.inputs.dev.files.map((f: any) => f.path)),
        presentUpstreamPaths: {
          current: new Set<string>(),
          next: new Set(publishedReceipt.inputs.milvus_docs.files.map((f: any) => f.path)),
        },
        missingImages: [
          {
            source: publishedReceipt.inputs.images[0].source,
            sha256: publishedReceipt.inputs.images[0].sha256,
            object: publishedReceipt.inputs.images[0].object,
            reason: 'NoSuchKey',
          },
        ],
      })
      expect(pureMissing.map(item => item.kind)).toEqual(
        expect.arrayContaining(['config', 'upstream-source', 'image']),
      )
      const pureError = createRecoverInputMissingError(publishedReceipt.page, pureMissing)
      expect(pureError.code).toBe(RECOVER_INPUT_MISSING)
      expect(pureError.message).toContain('[RECOVER_INPUT_MISSING]')

      const readStoredImage = async (_source: string, _sha256: string, object: string) =>
        readFileSync(join(options.store.root, object))

      // Case 1: Missing upstream commit.
      const emptyUpstream = makeTempDir('wp15-empty-upstream-')
      await git(emptyUpstream, 'init', '--quiet', '--initial-branch=release/docs', '--template=')
      await write(emptyUpstream, 'README.md', 'empty\n')
      await commitRepo(emptyUpstream, 'Unrelated commit')
      const outMissingUpstream = join(makeTempDir('wp15-out-1-'), 'recovered')
      await expect(
        regeneration.recoverSharedPage(
          {
            receipt: publishedReceipt,
            repositoryRoot: options.repositoryRoot,
            baselineRoot: options.baselineRoot,
            repo: emptyUpstream,
            scratch: makeTempDir('wp15-scratch-1-'),
            out: outMissingUpstream,
            readAcceptedImage: readStoredImage,
          },
          { assertToolIdentity: () => {} },
        ),
      ).rejects.toMatchObject({
        code: 'RECOVER_INPUT_MISSING',
        detail: expect.arrayContaining([
          expect.objectContaining({ kind: 'upstream-commit', page: 'sample', commit: publishedReceipt.inputs.milvus_docs.current }),
        ]),
      })
      expect(existsSync(outMissingUpstream)).toBe(false)

      // Case 2: Missing upstream source file at pinned commit (commit exists, file absent).
      const receiptMissingSource = structuredClone(publishedReceipt)
      receiptMissingSource.inputs.milvus_docs.files.push({
        path: 'site/en/missing-source.md',
        current: '1'.repeat(64),
        next: '1'.repeat(64),
      })
      const outMissingSourceFile = join(makeTempDir('wp15-out-2-'), 'recovered')
      await expect(
        regeneration.recoverSharedPage(
          {
            receipt: receiptMissingSource,
            repositoryRoot: options.repositoryRoot,
            baselineRoot: options.baselineRoot,
            repo: options.repo,
            scratch: makeTempDir('wp15-scratch-2-'),
            out: outMissingSourceFile,
            readAcceptedImage: readStoredImage,
          },
          { assertToolIdentity: () => {} },
        ),
      ).rejects.toMatchObject({
        code: 'RECOVER_INPUT_MISSING',
        detail: expect.arrayContaining([
          expect.objectContaining({ kind: 'upstream-source', page: 'sample', path: 'site/en/missing-source.md' }),
        ]),
      })
      expect(existsSync(outMissingSourceFile)).toBe(false)

      // Case 3: Missing config / Cloud content file at pinned zdoc commit.
      const receiptMissingConfig = structuredClone(publishedReceipt)
      receiptMissingConfig.inputs.zdoc.files.push({
        path: 'shared-docs/guides/pages/sample/missing-cloud.md',
        sha256: '2'.repeat(64),
      })
      const outMissingConfig = join(makeTempDir('wp15-out-3-'), 'recovered')
      await expect(
        regeneration.recoverSharedPage(
          {
            receipt: receiptMissingConfig,
            repositoryRoot: options.repositoryRoot,
            baselineRoot: options.baselineRoot,
            repo: options.repo,
            scratch: makeTempDir('wp15-scratch-3-'),
            out: outMissingConfig,
            readAcceptedImage: readStoredImage,
          },
          { assertToolIdentity: () => {} },
        ),
      ).rejects.toMatchObject({
        code: 'RECOVER_INPUT_MISSING',
        detail: expect.arrayContaining([
          expect.objectContaining({ kind: 'config', page: 'sample', path: 'shared-docs/guides/pages/sample/missing-cloud.md' }),
        ]),
      })
      expect(existsSync(outMissingConfig)).toBe(false)

      // Case 4: Missing accepted image asset in image store.
      const outMissingImage = join(makeTempDir('wp15-out-4-'), 'recovered')
      await expect(
        regeneration.recoverSharedPage(
          {
            receipt: publishedReceipt,
            repositoryRoot: options.repositoryRoot,
            baselineRoot: options.baselineRoot,
            repo: options.repo,
            scratch: makeTempDir('wp15-scratch-4-'),
            out: outMissingImage,
            readAcceptedImage: async (_source: string, _sha256: string, object: string) => {
              throw Object.assign(new Error(`NoSuchKey: ${object}`), { name: 'NoSuchKey' })
            },
          },
          { assertToolIdentity: () => {} },
        ),
      ).rejects.toMatchObject({
        code: 'RECOVER_INPUT_MISSING',
        detail: expect.arrayContaining([
          expect.objectContaining({
            kind: 'image',
            page: 'sample',
            path: publishedReceipt.inputs.images[0].object,
            sha256: publishedReceipt.inputs.images[0].sha256,
          }),
        ]),
      })
      expect(existsSync(outMissingImage)).toBe(false)

      // Case 5: Missing pinned dev baseline commit.
      const emptyDev = makeTempDir('wp15-empty-dev-')
      await git(emptyDev, 'init', '--quiet', '--initial-branch=dev', '--template=')
      await write(emptyDev, 'README.md', 'empty dev\n')
      await commitRepo(emptyDev, 'Unrelated dev commit')
      const outMissingDevCommit = join(makeTempDir('wp15-out-dev-commit-'), 'recovered')
      await expect(
        regeneration.recoverSharedPage(
          {
            receipt: publishedReceipt,
            repositoryRoot: options.repositoryRoot,
            baselineRoot: emptyDev,
            repo: options.repo,
            scratch: makeTempDir('wp15-scratch-dev-commit-'),
            out: outMissingDevCommit,
            readAcceptedImage: readStoredImage,
          },
          { assertToolIdentity: () => {} },
        ),
      ).rejects.toMatchObject({
        code: 'RECOVER_INPUT_MISSING',
        detail: expect.arrayContaining([
          expect.objectContaining({ kind: 'dev-commit', page: 'sample', commit: publishedReceipt.inputs.dev.commit }),
        ]),
      })
      expect(existsSync(outMissingDevCommit)).toBe(false)

      // Case 6: Missing pinned dev baseline file (commit exists, file absent).
      const receiptMissingDevFile = structuredClone(publishedReceipt)
      receiptMissingDevFile.inputs.dev.files.push({
        path: 'content/en/guides/tutorials/manage-data/missing-baseline.md',
        sha256: '3'.repeat(64),
      })
      const outMissingDevFile = join(makeTempDir('wp15-out-dev-file-'), 'recovered')
      await expect(
        regeneration.recoverSharedPage(
          {
            receipt: receiptMissingDevFile,
            repositoryRoot: options.repositoryRoot,
            baselineRoot: options.baselineRoot,
            repo: options.repo,
            scratch: makeTempDir('wp15-scratch-dev-file-'),
            out: outMissingDevFile,
            readAcceptedImage: readStoredImage,
          },
          { assertToolIdentity: () => {} },
        ),
      ).rejects.toMatchObject({
        code: 'RECOVER_INPUT_MISSING',
        detail: expect.arrayContaining([
          expect.objectContaining({
            kind: 'dev-file',
            page: 'sample',
            path: 'content/en/guides/tutorials/manage-data/missing-baseline.md',
            commit: publishedReceipt.inputs.dev.commit,
          }),
        ]),
      })
      expect(existsSync(outMissingDevFile)).toBe(false)

      // Case 7: Missing pinned zdoc commit.
      const emptyZdoc = makeTempDir('wp15-empty-zdoc-')
      await git(emptyZdoc, 'init', '--quiet', '--initial-branch=master', '--template=')
      await write(emptyZdoc, 'README.md', 'empty zdoc\n')
      await commitRepo(emptyZdoc, 'Unrelated zdoc commit')
      const outMissingZdocCommit = join(makeTempDir('wp15-out-zdoc-commit-'), 'recovered')
      await expect(
        regeneration.recoverSharedPage(
          {
            receipt: publishedReceipt,
            repositoryRoot: emptyZdoc,
            baselineRoot: options.baselineRoot,
            repo: options.repo,
            scratch: makeTempDir('wp15-scratch-zdoc-commit-'),
            out: outMissingZdocCommit,
            readAcceptedImage: readStoredImage,
          },
          { assertToolIdentity: () => {} },
        ),
      ).rejects.toMatchObject({
        code: 'RECOVER_INPUT_MISSING',
        detail: expect.arrayContaining([
          expect.objectContaining({ kind: 'config', page: 'sample', commit: publishedReceipt.inputs.zdoc.commit }),
        ]),
      })
      expect(existsSync(outMissingZdocCommit)).toBe(false)

      // Case 8: Corrupted accepted image bytes (present, wrong digest) fail closed with PUBLISH_REGEN_MISMATCH.
      const outCorruptImage = join(makeTempDir('wp15-out-5-'), 'recovered')
      await expect(
        regeneration.recoverSharedPage(
          {
            receipt: publishedReceipt,
            repositoryRoot: options.repositoryRoot,
            baselineRoot: options.baselineRoot,
            repo: options.repo,
            scratch: makeTempDir('wp15-scratch-5-'),
            out: outCorruptImage,
            readAcceptedImage: async () => Buffer.from('corrupt-image-bytes'),
          },
          { assertToolIdentity: () => {} },
        ),
      ).rejects.toMatchObject({ code: 'PUBLISH_REGEN_MISMATCH' })
      expect(existsSync(outCorruptImage)).toBe(false)
    },
  )

  it(
    '[T10] rolling back a deployed site image or commit never restores Feishu write ownership',
    { timeout: 180_000 },
    async () => {
      const options = await createPublishedFixture()
      const commitC1 = options.devCommit

      // Publish a later update C2 on dev.
      await commitConfigChange(
        options,
        'shared-docs/guides/Variables.json',
        JSON.stringify({ example_endpoint: 'https://post-cutover-c2.example.test', example_token: 'C2_TOKEN' }),
        'Post-cutover C2 update',
      )
      await replay.prepare(options)
      await replay.regenerate(options)
      await replay.assemble(options)
      await replay.publish(options)
      const commitC2 = options.devCommit
      expect(commitC2).not.toBe(commitC1)

      // Simulate deployment image rollback to commit C1 while dev branch remains at C2.
      const rollbackCheckout = makeTempDir('wp15-rollback-deploy-')
      await git(rollbackCheckout, 'clone', '--quiet', options.bareRemote, 'site')
      const siteDir = join(rollbackCheckout, 'site')
      await git(siteDir, 'checkout', '--quiet', '--detach', commitC1)

      // Ownership stays Git-owned at BOTH the rolled-back deployment commit C1 and dev HEAD C2.
      const activeAtC1 = sharedRouting.readActiveState(siteDir, 'guides')
      const activeAtC2 = sharedRouting.readActiveState(options.baselineRoot, 'guides')
      expect(activeAtC1.pages.find((entry: any) => entry.page === 'sample')?.record).toBe('rec0')
      expect(activeAtC2.pages.find((entry: any) => entry.page === 'sample')?.record).toBe('rec0')

      // Attempting to revert Docs in Base back to Feishu after image rollback fails closed with OWNERSHIP_REVERTED.
      const revertedRecords = structuredClone(options.records)
      revertedRecords.find((row: any) => row.record_id === 'rec0').fields.Docs.link = 'https://example.feishu.cn/wiki/old'

      expect(() =>
        sharedFetch.prepareSharedSources({
          records: revertedRecords,
          repositoryRoot: options.repositoryRoot,
          baselineRoot: siteDir,
          masterCommit: options.masterCommit,
          devCommit: commitC1,
        }),
      ).toThrow(/OWNERSHIP_REVERTED/)

      expect(() =>
        sharedFetch.prepareSharedSources({
          records: revertedRecords,
          repositoryRoot: options.repositoryRoot,
          baselineRoot: options.baselineRoot,
          masterCommit: options.masterCommit,
          devCommit: commitC2,
        }),
      ).toThrow(/OWNERSHIP_REVERTED/)

      // Remote dev branch was never modified by the failed Feishu takeover attempt.
      const remoteDevHead = execFileSync('git', ['-C', options.bareRemote, 'rev-parse', 'refs/heads/dev'], {
        encoding: 'utf8',
      }).trim()
      expect(remoteDevHead).toBe(commitC2)
    },
  )

  it(
    'recoverSharedPage rejects unsafe output paths (live symlink, dangling symlink, symlink ancestor, non-empty dir, root) and invalid receipts without leaving temp dirs',
    { timeout: 180_000 },
    async () => {
      const options = await createPublishedFixture()
      const publishedReceipt = JSON.parse(
        readFileSync(join(options.baselineRoot, sharedPublication.MANIFEST, 'sample.json'), 'utf8'),
      )
      const readStoredImage = async (_source: string, _sha256: string, object: string) =>
        readFileSync(join(options.store.root, object))

      // Null/invalid receipt fails with a clean validation error (never a raw TypeError).
      let nullErr: unknown
      try {
        await regeneration.recoverSharedPage(
          {
            receipt: null,
            repositoryRoot: options.repositoryRoot,
            baselineRoot: options.baselineRoot,
            repo: options.repo,
            scratch: makeTempDir('wp15-sec-null-'),
            readAcceptedImage: readStoredImage,
          },
          { assertToolIdentity: () => {} },
        )
      } catch (error) {
        nullErr = error
      }
      expect(nullErr).toBeInstanceOf(Error)
      expect(nullErr).not.toBeInstanceOf(TypeError)
      expect((nullErr as Error).message).toMatch(/Invalid shared group\/page/)

      const sandbox = makeTempDir('wp15-sec-out-')
      const externalTarget = makeTempDir('wp15-sec-external-')
      const assertNoStageResidue = (dir: string) => {
        expect(readdirSync(dir).filter(name => name.startsWith('.shared-recovery-'))).toEqual([])
      }

      // 1. Live symlink as --out.
      const liveLink = join(sandbox, 'live-link')
      symlinkSync(externalTarget, liveLink)
      await expect(
        regeneration.recoverSharedPage(
          {
            receipt: publishedReceipt,
            repositoryRoot: options.repositoryRoot,
            baselineRoot: options.baselineRoot,
            repo: options.repo,
            scratch: makeTempDir('wp15-sec-scratch-1-'),
            out: liveLink,
            readAcceptedImage: readStoredImage,
          },
          { assertToolIdentity: () => {} },
        ),
      ).rejects.toThrow(/empty or absent/)
      expect(lstatSync(liveLink).isSymbolicLink()).toBe(true)
      expect(readdirSync(externalTarget)).toEqual([])
      assertNoStageResidue(sandbox)

      // 2. Dangling symlink as --out.
      const danglingLink = join(sandbox, 'dangling-link')
      const danglingTarget = join(externalTarget, 'never-created')
      symlinkSync(danglingTarget, danglingLink)
      await expect(
        regeneration.recoverSharedPage(
          {
            receipt: publishedReceipt,
            repositoryRoot: options.repositoryRoot,
            baselineRoot: options.baselineRoot,
            repo: options.repo,
            scratch: makeTempDir('wp15-sec-scratch-2-'),
            out: danglingLink,
            readAcceptedImage: readStoredImage,
          },
          { assertToolIdentity: () => {} },
        ),
      ).rejects.toThrow(/empty or absent/)
      expect(lstatSync(danglingLink).isSymbolicLink()).toBe(true)
      expect(existsSync(danglingTarget)).toBe(false)
      assertNoStageResidue(sandbox)

      // 3. Symlinked parent directory ancestor.
      const parentLink = join(sandbox, 'parent-link')
      symlinkSync(externalTarget, parentLink)
      const underSymlinkParent = join(parentLink, 'nested', 'recovered')
      await expect(
        regeneration.recoverSharedPage(
          {
            receipt: publishedReceipt,
            repositoryRoot: options.repositoryRoot,
            baselineRoot: options.baselineRoot,
            repo: options.repo,
            scratch: makeTempDir('wp15-sec-scratch-3-'),
            out: underSymlinkParent,
            readAcceptedImage: readStoredImage,
          },
          { assertToolIdentity: () => {} },
        ),
      ).rejects.toThrow(/ancestor must be a regular non-symlink directory/)
      expect(readdirSync(externalTarget)).toEqual([])
      assertNoStageResidue(sandbox)

      // 4. Existing non-empty directory leaves existing files untouched and zero stage dirs.
      const nonEmpty = join(sandbox, 'non-empty')
      const sentinel = writeLocal(nonEmpty, 'keep.txt', 'sentinel-bytes\n')
      await expect(
        regeneration.recoverSharedPage(
          {
            receipt: publishedReceipt,
            repositoryRoot: options.repositoryRoot,
            baselineRoot: options.baselineRoot,
            repo: options.repo,
            scratch: makeTempDir('wp15-sec-scratch-4-'),
            out: nonEmpty,
            readAcceptedImage: readStoredImage,
          },
          { assertToolIdentity: () => {} },
        ),
      ).rejects.toThrow(/empty or absent/)
      expect(readFileSync(sentinel, 'utf8')).toBe('sentinel-bytes\n')
      expect(readdirSync(nonEmpty)).toEqual(['keep.txt'])
      assertNoStageResidue(sandbox)

      // 5. Filesystem root rejected.
      await expect(
        regeneration.recoverSharedPage(
          {
            receipt: publishedReceipt,
            repositoryRoot: options.repositoryRoot,
            baselineRoot: options.baselineRoot,
            repo: options.repo,
            scratch: makeTempDir('wp15-sec-scratch-5-'),
            out: '/',
            readAcceptedImage: readStoredImage,
          },
          { assertToolIdentity: () => {} },
        ),
      ).rejects.toThrow(/filesystem root/)
    },
  )
})
