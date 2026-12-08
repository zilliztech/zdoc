// @vitest-environment node
import { execFileSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { release, tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { afterEach, describe, expect, it, vi } from 'vitest'
import yaml from 'js-yaml'
import { parseLock } from '../../core/lock'
import { parseSourceConfig } from '../../core/config'
import { canonicalBytes, digest } from '../../core/updates/canonical'
import { discoverBatches } from '../../core/updates/batch-discovery'
import { discoverPage } from '../../core/updates/discovery'
import { guidesUnitKey, type BotRevision, type CandidateSnapshotProof, type UpdateReportEnvelope, type UpdateUnitPlan } from '../../core/updates/envelope'
import { analyzeUpdates, renderImpactJson } from '../../core/updates/impact'
import { classifyLifecycle, type LifecycleEvidence } from '../../core/updates/lifecycle'
import { encodeRevisionMessage, parseRevisionMessage } from '../../core/updates/metadata'
import { encodeSealMessage, RemoteTransactionIntentSchema, type RemotePolicy, type RemoteSealV1 } from '../../core/updates/remote'
import { planRetiredPullClosures, RetirementPolicySchema, type OpenUpstreamUpdatePull, type RetirementPolicy } from '../../core/updates/retirement'
import { assertNextOnlyDiff, isPromotionRebuildLockMerge, patchNextLock } from '../../core/updates/transaction'
import { planUpdateBatch, planUpdateUnit } from '../../core/updates/unit-plan'
import { computeUpdateUnits } from '../../core/updates/units'
import { buildPage, createBuildReader, createBuildRuntime } from '../../adapters/build-page'
import { createGuidesSnapshot } from '../../adapters/guides-snapshot'
import { FakeImageFetcher } from '../../adapters/images'
import { RealMd2md } from '../../adapters/md2md'
import { collectUpdateInputs, readUpdateConfiguration } from '../../adapters/update-inputs'
import { createZdocContentReader } from '../../adapters/zdoc-content'
import { initializeEvidence, rawSha256 } from '../../adapters/updates/evidence'
import { createLocalRunnerWithRuntime, type LocalUpdateRuntime } from '../../adapters/updates/local-runner'
import { createRemoteReads, REMOTE_REF_CAS, type RemoteTransport } from '../../adapters/updates/remote-github'
import { remoteSubjectOverlap } from '../../adapters/updates/remote-runner'
import { createRemoteTransactionFixture } from '../../adapters/updates/remote-transaction'
import { closeRetiredUpdatePulls, createRetiredPullCloseApi, type LivePullSnapshot } from '../../adapters/updates/retirement'
import { bindClosure } from '../../adapters/updates/toolset'
import { createScratchTransaction } from '../../adapters/updates/transactions'
import { runUpdate } from '../../commands/update'
import { createBuildDemo, externalImage, git as demoGit, imageBytes, pageYaml as demoPageYaml, write as demoWrite } from '../build/demo'
import { fixtureMaterial } from './fixtures/manual-provider'

vi.setConfig({ testTimeout: 180_000, hookTimeout: 180_000 })

const toolingRoot = resolve(import.meta.dirname, '../../../../../..')
const require = createRequire(import.meta.url)
const replaySharedPages = require('../../../../../../scripts/docs-workflow/replay-shared-pages.js')
const group = 'shared-docs/guides'
const manifests = 'generated/en/manifests/shared-pages/guides'

const scratch: string[] = []

afterEach(() => {
  for (const root of scratch.splice(0)) rmSync(root, { recursive: true, force: true })
})

function tempRoot(prefix: string): string {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), prefix)))
  scratch.push(dir)
  return dir
}

function gitSync(root: string, ...args: string[]): string {
  return execFileSync('git', ['-C', root, ...args], {
    encoding: 'utf8',
    env: { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' },
  }).trim()
}

function putFile(root: string, relPath: string, content: string | Buffer): void {
  const full = join(root, relPath)
  mkdirSync(dirname(full), { recursive: true })
  writeFileSync(full, content)
}

function commitSync(root: string, message: string): string {
  gitSync(root, 'add', '.')
  gitSync(root, '-c', 'user.name=WP12 Acceptance', '-c', 'user.email=wp12-acceptance@example.invalid', 'commit', '-qm', message)
  return gitSync(root, 'rev-parse', 'HEAD')
}

function initGitRepo(root: string, branch = 'master'): void {
  mkdirSync(root, { recursive: true })
  gitSync(root, 'init', '-q', `--initial-branch=${branch}`)
}

function lockYaml(current: string, next: string): string {
  return `schema_version: 1\ncurrent: '${current}'\nnext: '${next}'\n`
}

function guidesPageYaml(id: string): string {
  return `schema_version: 1\nsource: {file: site/en/${id}.md}\npublish:\n  - {manual: guides, path: tutorials/${id}}\n  - {manual: guides-byoc, path: tutorials/${id}}\n`
}

function activeLifecycleRecord(
  pageId: string,
  channel: 'current' | 'next' | 'retire-in-next' = 'current',
  recordId = `rec_${pageId}`,
) {
  return {
    record_id: recordId,
    table_id: 'tbl_guides',
    slug: pageId,
    placement_type: 'canonical',
    release_channel: channel,
    source_kind: 'shared-page',
    shared_page: { group: 'guides', page: pageId },
    output_paths: [`content/en/guides/tutorials/${pageId}.mdx`, `content/en/byoc/tutorials/${pageId}.md`],
  }
}

describe('WP12 upstream update acceptance suite', () => {
  it('[7-1] checks the milvus-docs tracking branch daily combining multiple commits and supports manual dispatch for a specific page and commit', async () => {
    const workflow = yaml.load(
      readFileSync(join(toolingRoot, '.github/workflows/shared-guides-update.yml'), 'utf8'),
    ) as {
      on: { schedule?: { cron: string }[]; workflow_dispatch?: { inputs?: Record<string, unknown> } }
      jobs: Record<string, { steps?: { run?: string }[] }>
    }
    expect(workflow.on.schedule).toEqual([{ cron: '37 22 * * 0-4' }])
    expect(workflow.on.workflow_dispatch).toBeDefined()
    expect(workflow.on.workflow_dispatch?.inputs?.page).toMatchObject({ type: 'string', required: false })
    expect(workflow.on.workflow_dispatch?.inputs?.source_sha).toMatchObject({ type: 'string', required: false })
    const prepareStage = workflow.jobs.prepare_batch.steps?.find(s => s.run?.includes('milvus-io/milvus-docs.git'))
    expect(prepareStage?.run).toContain('--branch v3.0.x')

    const root = tempRoot('wp12-7-1-')
    const demo = await createBuildDemo(root)
    const configRoot = dirname(dirname(demo.sharedDocs))
    const baseCommit = demo.commit
    await demoGit(demo.repo, 'remote', 'add', 'origin', 'https://github.com/milvus-io/milvus-docs')
    await demoGit(configRoot, 'init', '-q', '-b', 'master')
    await demoGit(configRoot, 'add', 'shared-docs')
    await demoGit(configRoot, 'commit', '-qm', 'Baseline config')

    // Three separate commits landed on v3.0.x during one day.
    const originalPage = readFileSync(join(demo.repo, 'site/en/build-pipeline.md'), 'utf8')
    await demoWrite(demo.repo, 'site/en/build-pipeline.md', originalPage.replace('Use {{VAR.Cloud.Product}}', 'Daily commit 1 for {{VAR.Cloud.Product}}'))
    await demoGit(demo.repo, 'add', '.')
    await demoGit(demo.repo, 'commit', '-qm', 'Day commit 1: update build-pipeline')
    const commit1 = await demoGit(demo.repo, 'rev-parse', 'HEAD')

    await demoWrite(demo.repo, 'site/en/fragments/used.md', 'Updated daily fragment for {{var.cloud.Product}}.\n')
    await demoGit(demo.repo, 'add', '.')
    await demoGit(demo.repo, 'commit', '-qm', 'Day commit 2: update shared fragment')
    const commit2 = await demoGit(demo.repo, 'rev-parse', 'HEAD')

    const originalTarget = readFileSync(join(demo.repo, 'site/en/source-target.md'), 'utf8')
    await demoWrite(demo.repo, 'site/en/source-target.md', originalTarget + '\nDaily commit 3 target note.\n')
    await demoGit(demo.repo, 'add', '.')
    await demoGit(demo.repo, 'commit', '-qm', 'Day commit 3: update source-target')
    const commit3 = await demoGit(demo.repo, 'rev-parse', 'HEAD')
    expect(new Set([baseCommit, commit1, commit2, commit3]).size).toBe(4)

    const now = Date.parse('2026-11-05T14:37:00Z')
    const evidence: LifecycleEvidence = {
      reasons: [],
      generatedAt: new Date(now).toISOString(),
      identity: {},
      records: [activeLifecycleRecord('build-pipeline'), activeLifecycleRecord('shared-target')],
    }
    const deps = {
      fetcher: new FakeImageFetcher(new Map([[externalImage, imageBytes]])),
      clock: { kind: 'offline-replay' as const, now },
      lifecycleEvidence: evidence,
    }

    // 1. Daily full-range run combines all 3 commits into one update from baseCommit -> commit3.
    const dailyOut = join(configRoot, 'out-daily')
    const dailyCode = await runUpdate({ sharedDocs: demo.sharedDocs, repo: demo.repo, dev: demo.dev, out: dailyOut }, () => {}, configRoot, deps)
    expect(dailyCode).toBe(0)
    const dailyReport = JSON.parse(readFileSync(join(dailyOut, 'report.json'), 'utf8'))
    expect(dailyReport.counts).toMatchObject({ configured: 2, selected: 2, analyzed: 2 })
    const dailyPipeline = dailyReport.impact.pages.find((p: any) => p.pageId === 'build-pipeline')
    expect(dailyPipeline.sourceImpact.from).toBe(baseCommit)
    expect(dailyPipeline.sourceImpact.to).toBe(commit3)
    expect(dailyPipeline.sourceImpact.changes.some((c: any) => c.kind === 'source')).toBe(true)
    expect(dailyPipeline.sourceImpact.changes.some((c: any) => c.kind === 'fragment')).toBe(true)
    expect(dailyReport.pages.find((p: any) => p.pageId === 'build-pipeline').proposedNext).toEqual({
      current: baseCommit,
      oldNext: baseCommit,
      next: commit3,
    })
    expect(dailyReport.pages.find((p: any) => p.pageId === 'shared-target').proposedNext).toEqual({
      current: baseCommit,
      oldNext: baseCommit,
      next: commit3,
    })

    // 2. Manual trigger targeting ONE specific page and ONE specific intermediate commit (commit1).
    const manualOut = join(configRoot, 'out-manual')
    const manualCode = await runUpdate(
      { sharedDocs: demo.sharedDocs, repo: demo.repo, dev: demo.dev, out: manualOut, pages: 'build-pipeline', sourceSha: commit1 },
      () => {},
      configRoot,
      deps,
    )
    expect(manualCode).toBe(0)
    const manualPins = JSON.parse(readFileSync(join(manualOut, 'pins.json'), 'utf8'))
    const manualReport = JSON.parse(readFileSync(join(manualOut, 'report.json'), 'utf8'))
    expect(manualPins.source.target).toBe(commit1)
    expect(manualPins.source.head).toBe(commit3)
    expect(manualReport.counts).toMatchObject({ configured: 2, selected: 1, analyzed: 1 })
    expect(manualReport.pages.find((p: any) => p.pageId === 'shared-target').status).toBe('not-selected')
    const manualPipeline = manualReport.impact.pages.find((p: any) => p.pageId === 'build-pipeline')
    expect(manualPipeline.sourceImpact.to).toBe(commit1)
    expect(manualPipeline.sourceImpact.changes.some((c: any) => c.kind === 'source')).toBe(true)
    // Fragment was edited in commit2, so pinning to commit1 must not include commit2's fragment change.
    expect(manualPipeline.sourceImpact.changes.some((c: any) => c.kind === 'fragment')).toBe(false)
    expect(manualReport.pages.find((p: any) => p.pageId === 'build-pipeline').proposedNext).toEqual({
      current: baseCommit,
      oldNext: baseCommit,
      next: commit1,
    })
  })

  it('[7-2] opens only a next-only Draft PR without auto-adoption and keeps unmerged PR output out of formal publication', async () => {
    const options = await replaySharedPages.replayFixture(null, { pages: ['sample'], pilot: true })
    scratch.push(options.root)

    const sourceFile = 'site/en/sample.md'
    const baseSource = readFileSync(join(options.repo, sourceFile), 'utf8').replace('# Shared example\n\n', '')
    await demoWrite(options.repo, sourceFile, baseSource)
    await demoGit(options.repo, 'add', '.')
    await demoGit(options.repo, 'commit', '--quiet', '-m', 'Upstream revision A')
    const commitA = await demoGit(options.repo, 'rev-parse', 'HEAD')

    await demoWrite(options.repo, sourceFile, baseSource.replace('Body text.', 'Unmerged upstream candidate B.'))
    await demoGit(options.repo, 'add', '.')
    await demoGit(options.repo, 'commit', '--quiet', '-m', 'Upstream revision B')
    const commitB = await demoGit(options.repo, 'rev-parse', 'HEAD')

    const lockRel = `${group}/pages/sample/lock.yaml`
    await demoWrite(options.repositoryRoot, lockRel, lockYaml(commitA, commitA))
    await demoGit(options.repositoryRoot, 'add', '.')
    await demoGit(options.repositoryRoot, 'commit', '--quiet', '-m', 'Pin sample to A -> A on master')
    const masterSha = await demoGit(options.repositoryRoot, 'rev-parse', 'HEAD')
    options.masterCommit = masterSha

    // Prepare the next-only lock patch on an unmerged PR branch (simulating an open Draft PR).
    const beforeBytes = readFileSync(join(options.repositoryRoot, lockRel))
    const subject = { kind: 'guides-page' as const, group: 'guides' as const, pageId: 'sample' }
    const beforeLock = { path: lockRel, sha256: rawSha256(beforeBytes), current: commitA, next: commitA }
    const patched = patchNextLock({ subject, before: beforeLock, bytes: beforeBytes, target: commitB, mode: '100644' })
    const parsedAfter = parseLock(patched.text)
    expect('errors' in parsedAfter).toBe(false)
    if (!('errors' in parsedAfter)) {
      expect(parsedAfter.lock.current).toBe(commitA)
      expect(parsedAfter.lock.next).toBe(commitB)
    }
    assertNextOnlyDiff([{
      edit: { subject, before: beforeLock, target: commitB, afterBlob: { path: `blobs/${patched.afterSha256}`, sha256: patched.afterSha256, bytes: patched.bytes.byteLength } },
      path: lockRel,
      beforeBytes,
      afterBytes: patched.bytes,
      beforeMode: '100644',
      afterMode: '100644',
    }])

    // Commit the candidate on an unmerged PR branch; master stays at commitA -> commitA.
    gitSync(options.repositoryRoot, 'checkout', '-q', '-b', 'shared-update/sample-pr', masterSha)
    putFile(options.repositoryRoot, lockRel, Buffer.from(patched.bytes))
    const prHeadSha = commitSync(options.repositoryRoot, 'Open Draft PR: advance sample next A -> B')
    gitSync(options.repositoryRoot, 'checkout', '-q', 'master')
    expect(gitSync(options.repositoryRoot, 'rev-parse', 'HEAD')).toBe(masterSha)
    expect(prHeadSha).not.toBe(masterSha)

    // Run formal Fetch publication while PR is still unmerged: dev must still publish commitA only!
    await replaySharedPages.prepare(options)
    await replaySharedPages.regenerate(options)
    await replaySharedPages.assemble(options)
    const published = await replaySharedPages.publish(options)
    expect(published.commitShas).toHaveLength(1)

    const liveGuides = readFileSync(join(options.baselineRoot, 'content/en/guides/tutorials/manage-data/sample.md'), 'utf8')
    const liveByoc = readFileSync(join(options.baselineRoot, 'content/en/byoc/tutorials/manage-data/sample.mdx'), 'utf8')
    for (const content of [liveGuides, liveByoc]) {
      expect(content).toContain('Body text.')
      expect(content).not.toContain('Unmerged upstream candidate B.')
      expect(content).not.toMatch(/NextChannel/)
    }
    const receipt = JSON.parse(readFileSync(join(options.baselineRoot, `${manifests}/sample.json`), 'utf8'))
    expect(receipt.inputs.milvus_docs.current).toBe(commitA)
    expect(receipt.inputs.milvus_docs.next).toBe(commitA)
  })

  it('[7-3] displays merged upstream update in UAT (next channel) while keeping Prod (current channel) unchanged until promotion', async () => {
    const options = await replaySharedPages.replayFixture(null, { pages: ['sample'], pilot: true })
    scratch.push(options.root)

    const sourceFile = 'site/en/sample.md'
    const baseSource = readFileSync(join(options.repo, sourceFile), 'utf8').replace('# Shared example\n\n', '')
    await demoWrite(options.repo, sourceFile, baseSource.replace('Body text.', 'Stable Prod text A.'))
    await demoGit(options.repo, 'add', '.')
    await demoGit(options.repo, 'commit', '--quiet', '-m', 'Upstream revision A')
    const commitA = await demoGit(options.repo, 'rev-parse', 'HEAD')

    await demoWrite(options.repo, sourceFile, baseSource.replace('Body text.', 'Merged UAT text B.'))
    await demoGit(options.repo, 'add', '.')
    await demoGit(options.repo, 'commit', '--quiet', '-m', 'Upstream revision B')
    const commitB = await demoGit(options.repo, 'rev-parse', 'HEAD')

    // Merge the next-only upstream-update PR onto master: current stays A, next advances to B.
    await demoWrite(options.repositoryRoot, `${group}/pages/sample/lock.yaml`, lockYaml(commitA, commitB))
    await demoGit(options.repositoryRoot, 'add', '.')
    await demoGit(options.repositoryRoot, 'commit', '--quiet', '-m', 'Merge upstream update PR: sample next A -> B')
    options.masterCommit = await demoGit(options.repositoryRoot, 'rev-parse', 'HEAD')

    await replaySharedPages.prepare(options)
    await replaySharedPages.regenerate(options)
    await replaySharedPages.assemble(options)
    const published = await replaySharedPages.publish(options)
    expect(published.commitShas).toHaveLength(1)

    const guidesOut = readFileSync(join(options.baselineRoot, 'content/en/guides/tutorials/manage-data/sample.md'), 'utf8')
    const byocOut = readFileSync(join(options.baselineRoot, 'content/en/byoc/tutorials/manage-data/sample.mdx'), 'utf8')
    for (const content of [guidesOut, byocOut]) {
      expect(content).toContain('<NextChannel action="exclude">')
      expect(content).toContain('Stable Prod text A.')
      expect(content).toContain('<NextChannel action="include">')
      expect(content).toContain('Merged UAT text B.')
    }
    const receipt = JSON.parse(readFileSync(join(options.baselineRoot, `${manifests}/sample.json`), 'utf8'))
    expect(receipt.inputs.milvus_docs.current).toBe(commitA)
    expect(receipt.inputs.milvus_docs.next).toBe(commitB)
  })

  it('[7-4] maintains one PR per independent page and updates an existing open upstream-update PR in place without opening a duplicate', async () => {
    // Part A: Two independent pages produce two distinct single-page units with distinct deterministic keys.
    const alpha = { pageId: 'alpha', manual: 'guides', path: 'tutorials/alpha' }
    const beta = { pageId: 'beta', manual: 'guides', path: 'tutorials/beta' }
    const units = computeUpdateUnits({ pages: [alpha, beta], dependencies: [] })
    expect(units).toHaveLength(2)
    expect(units.map(u => u.pages.map(p => p.pageId))).toEqual([['alpha'], ['beta']])
    expect(units[0].id).not.toBe(units[1].id)

    // Subject overlap check blocks opening a duplicate unit PR when an open PR already owns that page.
    const alphaSubject = { kind: 'guides-page' as const, group: 'guides' as const, pageId: 'alpha' }
    const authenticatedOpenUnits = new Map([[Buffer.from(canonicalBytes(alphaSubject)).toString('base64'), guidesUnitKey([alphaSubject])]])
    expect(remoteSubjectOverlap([alphaSubject], authenticatedOpenUnits)).toBe(true)
    expect(remoteSubjectOverlap([{ kind: 'guides-page', group: 'guides', pageId: 'beta' }], authenticatedOpenUnits)).toBe(false)

    // Part B: Updating an already-open PR updates its branch via CAS and never invokes POST /pulls.
    const root = tempRoot('wp12-7-4-')
    const gitEnv = { PATH: '/usr/bin:/bin', GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null', GIT_NO_REPLACE_OBJECTS: '1', GIT_NO_LAZY_FETCH: '1' }
    const makeBare = (name: string) => {
      const dir = join(root, name)
      execFileSync('/usr/bin/git', ['init', '--bare', '--quiet', dir], { env: gitEnv })
      return (args: string[], input?: Uint8Array) =>
        execFileSync('/usr/bin/git', ['--no-replace-objects', '-C', dir, ...args], { input, env: gitEnv, stdio: ['pipe', 'pipe', 'pipe'] })
    }
    const scratchGit = makeBare('scratch.git')
    const remoteGit = makeBare('remote.git')
    const hashObj = (type: string, bytes: Uint8Array, run = scratchGit) =>
      run(['hash-object', '--literally', '-w', '-t', type, '--stdin'], bytes).toString().trim()
    const buildTree = (blob: string, run = scratchGit) => {
      let oid = hashObj('tree', Buffer.concat([Buffer.from('100644 lock.yaml\0'), Buffer.from(blob, 'hex')]), run)
      for (const seg of ['alpha', 'pages', 'guides', 'shared-docs']) {
        oid = hashObj('tree', Buffer.concat([Buffer.from(`40000 ${seg}\0`), Buffer.from(oid, 'hex')]), run)
      }
      return oid
    }
    const actorLine = 'Shared update local <shared-update-local@localhost>'
    const makeRawCommit = (treeOid: string, parents: string[], message: string, sec = 1) =>
      Buffer.from(`tree ${treeOid}\n${parents.map(p => `parent ${p}\n`).join('')}author ${actorLine} ${sec} +0000\ncommitter ${actorLine} ${sec} +0000\n\n${message}`)

    const pinA = 'a'.repeat(40), pinB = 'b'.repeat(40), pinC = 'c'.repeat(40), h = 'a'.repeat(64)
    const lockPath = 'shared-docs/guides/pages/alpha/lock.yaml'
    const lockA = Buffer.from(`schema_version: 1\ncurrent: ${pinA}\nnext: ${pinA}\n`)
    const lockB = Buffer.from(`schema_version: 1\ncurrent: ${pinA}\nnext: ${pinB}\n`)
    const lockC = Buffer.from(`schema_version: 1\ncurrent: ${pinA}\nnext: ${pinC}\n`)
    const masterTree = buildTree(hashObj('blob', lockA))
    const master = hashObj('commit', makeRawCommit(masterTree, [], 'master\n', 1))
    const syncToRemote = (oid: string) => remoteGit(['unpack-objects', '-q'], scratchGit(['pack-objects', '--stdout'], scratchGit(['rev-list', '--objects', oid])))
    syncToRemote(master)
    remoteGit(['update-ref', 'refs/heads/master', master])
    remoteGit(['update-ref', 'refs/heads/dev', master])

    const evidence = await initializeEvidence({ root: join(root, 'evidence'), repositories: [], owner: 'wp12-7-4' })
    const workflow = Buffer.from('fixture workflow\n')
    const policy: RemotePolicy = {
      host: 'github.com', repositoryId: 100, repositoryFullName: 'example/zdoc', baseRef: 'master', writerActorId: 27,
      sealIdentity: { scheme: 'github-app-author-v1', platformSignerActorId: 99 },
      allowedHeadPrefixes: ['shared-update/'], checkAppId: 9, checkName: 'exact',
      producerArtifactName: 'producer', validatorArtifactName: 'validation',
      producer: { actorId: 7, workflowId: 8, workflowPath: '.github/workflows/producer.yml', workflowDefinitionSha256: rawSha256(workflow), event: 'workflow_dispatch' },
      validator: { actorId: 17, workflowId: 18, workflowPath: '.github/workflows/validate.yml', workflowDefinitionSha256: rawSha256(workflow), event: 'workflow_dispatch' },
    }
    const empty = await evidence.writeBlob(Buffer.alloc(0))
    const unitKey = guidesUnitKey([alphaSubject])
    const zip = (entriesMap: Map<string, Uint8Array>): Buffer => {
      const chunks: Buffer[] = [], entries: Buffer[] = []
      let offset = 0
      for (const [name, data] of entriesMap) {
        const bytes = Buffer.from(data), nameBytes = Buffer.from(name)
        let crc = 0xffffffff
        for (const byte of bytes) {
          crc ^= byte
          for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0)
        }
        crc = (crc ^ 0xffffffff) >>> 0
        const local = Buffer.alloc(30), central = Buffer.alloc(46)
        local.writeUInt32LE(0x04034b50); local.writeUInt32LE(crc, 14); local.writeUInt32LE(bytes.length, 18); local.writeUInt32LE(bytes.length, 22); local.writeUInt16LE(nameBytes.length, 26)
        central.writeUInt32LE(0x02014b50); central.writeUInt32LE(crc, 16); central.writeUInt32LE(bytes.length, 20); central.writeUInt32LE(bytes.length, 24); central.writeUInt16LE(nameBytes.length, 28); central.writeUInt32LE(offset, 42)
        chunks.push(local, nameBytes, bytes); entries.push(central, nameBytes)
        offset += 30 + nameBytes.length + bytes.length
      }
      const directory = Buffer.concat(entries), end = Buffer.alloc(22)
      end.writeUInt32LE(0x06054b50); end.writeUInt16LE(entriesMap.size, 8); end.writeUInt16LE(entriesMap.size, 10); end.writeUInt32LE(directory.length, 12); end.writeUInt32LE(offset, 16)
      return Buffer.concat([...chunks, directory, end])
    }
    const blobMeta = (bytes: Uint8Array) => ({ path: `blobs/${rawSha256(bytes)}`, sha256: rawSha256(bytes), bytes: bytes.length })
    const member = { manualId: 'guides', logicalId: 'alpha', origin: 'upstream' as const, token: 'shared-alpha', outputPath: 'content/en/guides/alpha.mdx', current: true, next: true }
    const material = { entries: [{ path: 'data/input.md', sha256: h, bytes: 0 }] }
    const semantic1 = {
      kind: 'shared-update-semantic' as const, schemaVersion: 1 as const, subject: alphaSubject,
      source: { repository: 'source', directory: 'pages/alpha', track: 'main' }, config: material,
      lockSchema: { version: 1, path: lockPath }, upstream: { current: material, oldNext: material, target: material },
      images: [], members: [member], registry: null,
      authority: { provider: 'guides-retained-source' as const, state: 'eligible-to-propose' as const, reasons: [], policySha256: h },
      providerPolicySha256: h, toolsetSha256: h,
    }
    const report1: UpdateReportEnvelope = {
      kind: 'shared-update', schemaVersion: 1, subject: alphaSubject,
      pins: { master, dev: master, trustedTools: master, configSnapshot: master, configTreeOid: masterTree, relevantConfigSha256: h, comparisonConfig: null, toolsetSha256: h, registrySha256: h, source: { repository: 'source', track: 'main', observedTrackHead: pinB, current: pinA, oldNext: pinA, target: pinB } },
      authority: { provider: 'guides-retained-source', subject: alphaSubject, evidence: [blobMeta(Buffer.alloc(0))], updateState: 'eligible-to-propose', reasons: [] },
      members: [member], memberSetSha256: digest('members', [member]),
      axes: [
        { axis: 'old-next-to-target', sourceChanged: true, outputChanged: true, contentStatus: 'valid', added: [], removed: [], renameCandidates: [] },
        { axis: 'current-to-candidate-next', sourceChanged: true, outputChanged: true, contentStatus: 'valid', added: [], removed: [], renameCandidates: [] },
      ],
      configurationChanges: [], detail: { kind: 'guides-impact-v1', file: blobMeta(Buffer.alloc(0)) }, diagnostics: [],
      semanticProjection: semantic1, semanticInputSha256: digest('semantic', semantic1),
    }
    const report1Bytes = canonicalBytes(report1)
    const lockBRef = blobMeta(lockB)

    // First revision (existing open PR #20 at seal1 for pinA -> pinB, with authentic producer archive).
    const plan1: UpdateUnitPlan = {
      kind: 'shared-update-unit', schemaVersion: 1, unitKey, subjects: [alphaSubject],
      membersSha256: digest('unit-members', [{ subject: alphaSubject, memberSetSha256: report1.memberSetSha256 }]),
      reports: [blobMeta(report1Bytes)],
      nextEdits: [{ subject: alphaSubject, before: { path: lockPath, sha256: rawSha256(lockA), current: pinA, next: pinA }, target: pinB, afterBlob: lockBRef }],
      disposition: 'candidate', holdReasons: [],
      semanticInputSha256: digest('unit-semantic', [{ subject: alphaSubject, semanticInputSha256: report1.semanticInputSha256! }]),
    }
    const rev1: BotRevision = {
      kind: 'shared-update-revision', schemaVersion: 1, unitKey, subjects: [alphaSubject], parentHead: master,
      master, dev: master, tools: master, memberSetSha256: plan1.membersSha256, planSha256: digest('plan', plan1), previousBotCommit: null,
      lockDeltas: [{ path: lockPath, current: pinA, oldNext: pinA, next: pinB }], preservedHumanHeads: [],
    }
    const tree1 = buildTree(hashObj('blob', lockB))
    const cand1 = hashObj('commit', makeRawCommit(tree1, [master], encodeRevisionMessage(rev1).commitMessage, 2))
    const patch1Bytes = scratchGit(['diff-tree', '--raw', '-r', '-z', '--no-abbrev', '--no-color', '--no-renames', '--no-ext-diff', '--no-commit-id', master, cand1])
    const proof1: CandidateSnapshotProof = {
      prepared: { kind: 'new', master, base: master, tree: masterTree },
      candidate: cand1, candidateTree: tree1, patch: blobMeta(patch1Bytes), preservedHumanHeads: [],
      trustedToolsetSha256: h, executableClosure: { path: 'historical/closure.json', sha256: h, bytes: 0 }, nextEdits: plan1.nextEdits,
    }
    const signCommit = (treeOid: string, parent: string, message: string, sec: number) => {
      const payload = makeRawCommit(treeOid, [parent], message, sec)
      const sig = '-----BEGIN PGP SIGNATURE-----\nfixture\n-----END PGP SIGNATURE-----'
      const signedRaw = Buffer.from(payload.toString().replace('\n\n', `\ngpgsig ${sig.split('\n').join('\n ')}\n\n`))
      const oid = hashObj('commit', signedRaw, remoteGit)
      hashObj('commit', signedRaw, scratchGit)
      return oid
    }
    syncToRemote(cand1)
    const seal1Meta: RemoteSealV1 = {
      kind: 'shared-update-seal', schemaVersion: 1, repositoryId: 100, transactionId: h, unitKey,
      planSha256: digest('plan', plan1), proofSha256: rawSha256(canonicalBytes(proof1)), master, dev: master, preparedBase: master,
      candidate: cand1, candidateTree: tree1, previousSeal: null, preservedHumanHeads: [], runId: 30, runAttempt: 1,
    }
    const seal1 = signCommit(tree1, cand1, encodeSealMessage(seal1Meta), 3)
    const targetRef = 'shared-update/alpha'
    remoteGit(['update-ref', `refs/heads/${targetRef}`, seal1])

    const members1 = new Map<string, Uint8Array>([
      ['plan.json', canonicalBytes(plan1)],
      ['proof.json', canonicalBytes(proof1)],
      ['patch.raw', patch1Bytes],
      [`reports/${rawSha256(report1Bytes)}.json`, report1Bytes],
      [`locks/${lockBRef.sha256}.yaml`, lockB],
    ])
    const receipt1 = {
      kind: 'shared-update-producer', schemaVersion: 1,
      ...Object.fromEntries(Object.entries(seal1Meta).filter(([k]) => !['kind', 'schemaVersion'].includes(k))),
      seal: seal1, requestId: 'producer-30', tools: master, workflowDefinitionSha256: policy.producer.workflowDefinitionSha256,
      members: [...members1].map(([name, bytes]) => ({ name, sha256: rawSha256(bytes), bytes: bytes.length })),
    }
    members1.set('provenance.json', canonicalBytes(receipt1))
    const archive1 = zip(members1)
    const artifact1 = {
      id: 30, name: 'producer', expired: false, size_in_bytes: archive1.length, digest: `sha256:${rawSha256(archive1)}`,
      workflow_run: { id: 30, repository_id: 100, head_repository_id: 100, head_sha: master, head_branch: 'master' },
    }

    // Second revision (in-place update of PR #20 from seal1 to pinC).
    const plan2: UpdateUnitPlan = {
      kind: 'shared-update-unit', schemaVersion: 1, unitKey, subjects: [alphaSubject],
      membersSha256: plan1.membersSha256, reports: [empty],
      nextEdits: [{ subject: alphaSubject, before: { path: lockPath, sha256: rawSha256(lockB), current: pinA, next: pinB }, target: pinC, afterBlob: await evidence.writeBlob(lockC) }],
      disposition: 'candidate', holdReasons: [], semanticInputSha256: plan1.semanticInputSha256,
    }
    const rev2: BotRevision = {
      kind: 'shared-update-revision', schemaVersion: 1, unitKey, subjects: [alphaSubject], parentHead: seal1,
      master, dev: master, tools: master, memberSetSha256: plan2.membersSha256, planSha256: digest('plan', plan2), previousBotCommit: cand1,
      lockDeltas: [{ path: lockPath, current: pinA, oldNext: pinB, next: pinC }], preservedHumanHeads: [seal1],
    }
    const tree2 = buildTree(hashObj('blob', lockC))
    const cand2 = hashObj('commit', makeRawCommit(tree2, [seal1], encodeRevisionMessage(rev2).commitMessage, 4))
    const patch2 = await evidence.writeBlob(scratchGit(['diff-tree', '--raw', '-r', '-z', '--no-abbrev', '--no-color', '--no-renames', '--no-ext-diff', '--no-commit-id', seal1, cand2]))
    const mergeEvidence2 = await evidence.writeBlob(canonicalBytes([]))
    const preservationEvidence2 = await evidence.writeBlob(canonicalBytes({ base: seal1, heads: [seal1], diff: empty }))
    const proof2: CandidateSnapshotProof = {
      prepared: { kind: 'existing', master, humanHead: seal1, base: seal1, tree: tree1, mergeEvidence: mergeEvidence2, preservationEvidence: preservationEvidence2 },
      candidate: cand2, candidateTree: tree2, patch: patch2, preservedHumanHeads: [seal1],
      trustedToolsetSha256: h, executableClosure: empty, nextEdits: plan2.nextEdits,
    }
    const plan2Ref = await evidence.writeBlob(canonicalBytes(plan2))
    const proof2Ref = await evidence.writeBlob(canonicalBytes(proof2))
    const tx2 = 'b'.repeat(64)
    const intent2 = RemoteTransactionIntentSchema.parse({
      kind: 'shared-update-remote-intent', schemaVersion: 1, repositoryId: 100, repositoryFullName: 'example/zdoc',
      master, dev: master, transactionId: tx2, unitKey, planSha256: digest('plan', plan2), proofSha256: proof2Ref.sha256,
      plan: plan2Ref, proof: proof2Ref, preparedBase: seal1, candidate: cand2, candidateTree: tree2,
      previousSeal: seal1, preservedHumanHeads: [seal1], targetRef, expectedHead: seal1,
      stagingRef: `shared-update-staging/${tx2}`,
      pulls: [{ number: 20, head: seal1, headRef: targetRef, createdAt: '2026-01-01T00:00:00Z', state: 'open' }],
      producerRunId: 31, producerRunAttempt: 1, producerRequestId: 'producer-31', requestId: 'validate-31',
    })

    const seal2Meta: RemoteSealV1 = {
      kind: 'shared-update-seal', schemaVersion: 1, repositoryId: 100, transactionId: tx2, unitKey,
      planSha256: digest('plan', plan2), proofSha256: proof2Ref.sha256, master, dev: master, preparedBase: seal1,
      candidate: cand2, candidateTree: tree2, previousSeal: seal1, preservedHumanHeads: [seal1], runId: 31, runAttempt: 1,
    }
    syncToRemote(cand2)
    const seal2 = signCommit(tree2, cand2, encodeSealMessage(seal2Meta), 5)
    remoteGit(['update-ref', `refs/heads/${intent2.stagingRef}`, seal2])
    const pulls = [{
      number: 20, id: 20, created_at: '2026-01-01T00:00:00Z',
      base: { repo: { id: 100 }, ref: 'master', sha: master },
      head: { repo: { id: 100 }, ref: targetRef, sha: seal1 },
      user: { id: 27 }, state: 'open', merged_at: null, draft: true,
    }]
    const writes: string[] = []
    const getRef = (name: string) => {
      try { return remoteGit(['rev-parse', '--verify', `refs/heads/${name}`]).toString().trim() } catch { return null }
    }
    const commitFact = (oid: string) => {
      const raw = remoteGit(['cat-file', 'commit', oid]).toString()
      const [headers, ...msg] = raw.split('\n\n')
      const lines = headers.split('\n')
      const sigAt = lines.findIndex(line => line.startsWith('gpgsig '))
      const parents = lines.filter(line => line.startsWith('parent ')).map(line => ({ sha: line.slice(7) }))
      let end = sigAt + 1
      while (lines[end]?.startsWith(' ')) end++
      const signature = sigAt < 0 ? null : [lines[sigAt].slice(7), ...lines.slice(sigAt + 1, end).map(l => l.slice(1))].join('\n') + '\n'
      const payload = sigAt < 0 ? null : [...lines.slice(0, sigAt), ...lines.slice(end)].join('\n') + '\n\n' + msg.join('\n\n')
      return { sha: oid, author: { id: 27 }, committer: { id: 99 }, parents, commit: { tree: { sha: lines[0].slice(5) }, verification: { verified: true, reason: 'valid', payload, signature } }, payload, signature }
    }
    const transport: RemoteTransport = async req => {
      const body = req.body?.length ? JSON.parse(Buffer.from(req.body).toString()) : undefined
      const path = req.path.split('?')[0].replace('/repos/example/zdoc', '')
      const isWrite = req.method === 'POST' && !(path === '/graphql' && String(body.query).startsWith('query '))
      let status = 200
      let value: any
      if (isWrite) {
        const action = path === '/graphql' ? (body.query === REMOTE_REF_CAS ? 'cas' : 'seal') : path.endsWith('/pulls') ? 'draft' : path.split('/').pop()!
        writes.push(action)
        if (action === 'blobs') { value = { sha: hashObj('blob', Buffer.from(body.content, 'base64'), remoteGit) }; status = 201 }
        else if (action === 'trees') { value = { sha: hashObj('tree', Buffer.concat(body.tree.map((e: any) => Buffer.concat([Buffer.from(`${e.mode === '040000' ? '40000' : e.mode} ${e.path}\0`), Buffer.from(e.sha, 'hex')]))), remoteGit) }; status = 201 }
        else if (action === 'commits') {
          const person = (p: any) => `${p.name} <${p.email}> ${Date.parse(p.date) / 1000} ${p.date.slice(-6).replace(':', '')}`
          const raw = Buffer.from(`tree ${body.tree}\n${body.parents.map((p: string) => `parent ${p}\n`).join('')}author ${person(body.author)}\ncommitter ${person(body.committer)}\n\n${body.message}`)
          value = { sha: hashObj('commit', raw, remoteGit) }; status = 201
        } else if (action === 'cas') {
          const u = body.variables.input.refUpdates[0]
          remoteGit(['update-ref', u.name, u.afterOid, u.beforeOid])
          value = { data: { updateRefs: { clientMutationId: body.variables.input.clientMutationId } } }
        } else if (action === 'seal') {
          const inp = body.variables.input
          const seal2 = signCommit(tree2, cand2, `${inp.message.headline}\n\n${inp.message.body}`, 5)
          remoteGit(['update-ref', `refs/heads/${intent2.stagingRef}`, seal2, cand2])
          value = { data: { createCommitOnBranch: { commit: { oid: seal2 } } } }
        } else if (action === 'draft') {
          throw new Error('Must not create a duplicate PR when PR #20 is already open')
        }
      } else if (path === '') value = { id: 100, node_id: 'R_fixture', full_name: 'example/zdoc' }
      else if (path === '/git/matching-refs/heads/') {
        value = remoteGit(['for-each-ref', '--format=%(refname) %(objectname)', 'refs/heads/']).toString().trim().split('\n').filter(Boolean)
          .map(line => { const [ref, sha] = line.split(' '); return { ref, node_id: 'REF_fixture', object: { type: 'commit', sha } } })
      } else if (path.startsWith('/git/ref/heads/')) {
        const name = path.slice('/git/ref/heads/'.length), sha = getRef(name)
        if (!sha) { status = 404; value = null } else value = { ref: `refs/heads/${name}`, object: { type: 'commit', sha } }
      } else if (path === '/pulls') {
        for (const p of pulls) p.head.sha = getRef(p.head.ref) ?? p.head.sha
        value = pulls
      } else if (path.startsWith('/pulls/')) {
        const n = Number(path.split('/').pop())
        for (const p of pulls) p.head.sha = getRef(p.head.ref) ?? p.head.sha
        value = pulls.find(p => p.number === n) ?? null
        if (!value) status = 404
      } else if (path === '/actions/runs/30/attempts/1') {
        value = { id: 30, run_attempt: 1, repository: { id: 100 }, head_repository: { id: 100 }, head_sha: master, actor: { id: 7 }, event: 'workflow_dispatch', workflow_id: 8, path: policy.producer.workflowPath, status: 'completed', conclusion: 'success', check_suite_id: 50 }
      } else if (path === '/actions/workflows/8') {
        value = { id: 8, path: policy.producer.workflowPath }
      } else if (path === `/contents/${policy.producer.workflowPath}`) {
        value = { type: 'file', path: policy.producer.workflowPath, encoding: 'base64', content: workflow.toString('base64') }
      } else if (path === '/actions/runs/30/artifacts') {
        value = { total_count: 1, artifacts: [artifact1] }
      } else if (path === '/actions/artifacts/30') {
        value = artifact1
      } else if (path === '/actions/artifacts/30/zip') {
        return { status: 200, headers: {}, body: archive1 }
      } else if (path.startsWith('/commits/')) value = commitFact(path.split('/').pop()!)
      else if (path === '/graphql') {
        const f = commitFact(body.variables.oid)
        value = { data: { repository: { databaseId: 100, object: { oid: f.sha, author: { user: { databaseId: 27 } }, committer: { user: null }, signature: { isValid: true, state: 'VALID', wasSignedByGitHub: true, signer: { databaseId: 99 }, payload: f.payload, signature: f.signature } } } } }
      } else { status = 404; value = null }
      return { status, headers: {}, body: canonicalBytes(value) }
    }
    const reads = createRemoteReads({ policy, transport, evidence, approvedProducers: [{ tools: master, ...policy.producer, protocol: 'shared-update-producer-v1' }] })
    const remoteObjects = {
      async read(oid: string, type: 'commit' | 'tree' | 'blob') {
        try { return { kind: 'found' as const, value: remoteGit(['cat-file', type, oid]) } }
        catch { return { kind: 'absent' as const, evidence: [empty] } }
      },
    }
    const tx = createRemoteTransactionFixture({
      reads, evidence, transport,
      scratch: { read: async (oid, type) => scratchGit(['cat-file', type, oid]) },
      remoteObjects,
      authenticate: async () => {},
    })
    const result = await tx.apply(intent2)
    expect(result.reasons).toEqual(['VALIDATOR_NOT_INSTALLED'])
    expect(result.prNumber).toBe(20)
    expect(result.seal).toBeTruthy()
    expect(result.seal).not.toBe(seal1)
    expect(getRef(targetRef)).toBe(result.seal)
    expect(pulls).toHaveLength(1)
    expect(writes).not.toContain('draft')
    expect(writes).toContain('cas')
  })

  it('[7-5] bundles mutually dependent pages from the same upstream batch into one single PR while keeping unrelated pages separate', async () => {
    const root = tempRoot('wp12-7-5-')
    const demo = await createBuildDemo(root)
    const configRoot = dirname(dirname(demo.sharedDocs))

    // Add a third independent page that shares the same fragment but has no anchor dependency.
    await demoWrite(demo.repo, 'site/en/independent.md', '---\nid: independent.md\ntitle: Independent\n---\n# Independent\n\n{{fragments/used.md}}\n\nStandalone text.\n')
    await demoWrite(demo.sharedDocs, 'pages/independent/page.yaml', demoPageYaml('site/en/independent.md', 'tutorials/independent'))
    await demoWrite(demo.dev, 'content/en/guides/tutorials/independent.mdx', '---\nslug: /independent\ntitle: independent\nsidebar_label: guides navigation\nsidebar_position: 9\n---\n\nExisting.\n')
    await demoWrite(demo.dev, 'content/en/byoc/tutorials/independent.md', '---\nslug: /independent\ntitle: independent\nsidebar_label: byoc navigation\nsidebar_position: 9\n---\n\nExisting.\n')
    await demoGit(demo.dev, 'add', '.')
    await demoGit(demo.dev, 'commit', '-qm', 'Add independent dev target')
    const devCommit = await demoGit(demo.dev, 'rev-parse', 'HEAD')

    // Put the heading in source-target.md inside a named block so its rename is confirmed with stable identity.
    const targetPath = join(demo.repo, 'site/en/source-target.md')
    const targetInitial = readFileSync(targetPath, 'utf8').replace(
      '## Target & API',
      '<!-- doc:block:start id="target-heading" -->\n## Target & API\n<!-- doc:block:end id="target-heading" -->',
    )
    await demoWrite(demo.repo, 'site/en/source-target.md', targetInitial)
    await demoGit(demo.repo, 'add', '.')
    await demoGit(demo.repo, 'commit', '-qm', 'Baseline with stable heading block and independent page')
    const baseCommit = await demoGit(demo.repo, 'rev-parse', 'HEAD')
    for (const id of ['build-pipeline', 'shared-target', 'independent']) {
      await demoWrite(demo.sharedDocs, `pages/${id}/lock.yaml`, JSON.stringify({ schema_version: 1, current: baseCommit, next: baseCommit }))
    }

    // One upstream batch: source-target renames its heading, build-pipeline updates its link to the renamed anchor,
    // and independent edits its own body + shared fragment.
    await demoWrite(demo.repo, 'site/en/source-target.md', targetInitial.replace('## Target & API', '## Target & API Renamed'))
    const pipelineInitial = readFileSync(join(demo.repo, 'site/en/build-pipeline.md'), 'utf8')
    await demoWrite(demo.repo, 'site/en/build-pipeline.md', pipelineInitial.replace('public-target.md#Target--API', 'public-target.md#Target--API-Renamed'))
    await demoWrite(demo.repo, 'site/en/independent.md', '---\nid: independent.md\ntitle: Independent\n---\n# Independent\n\n{{fragments/used.md}}\n\nUpdated standalone text.\n')
    await demoGit(demo.repo, 'add', '.')
    await demoGit(demo.repo, 'commit', '-qm', 'Coordinated heading rename + link update + unrelated page edit')
    const nextCommit = await demoGit(demo.repo, 'rev-parse', 'HEAD')

    const config = await readUpdateConfiguration(demo.sharedDocs, configRoot)
    if ('errors' in config) throw new Error(JSON.stringify(config.errors))
    const reader = createBuildReader(demo.repo)
    try {
      const build = async ({ pageId, sharedDocs, observe }: Parameters<NonNullable<Parameters<typeof collectUpdateInputs>[0]['build']>>[0]) => {
        const runtime = createBuildRuntime({
          sharedDocs, reader,
          fetcher: new FakeImageFetcher(new Map([[externalImage, imageBytes]])),
          guides: createGuidesSnapshot(demo.dev),
          zdoc: new Map(['guides', 'guides-byoc'].map(manual => [manual, createZdocContentReader({ checkout: demo.dev, manualDirectory: `content/en/${manual === 'guides' ? 'guides' : 'byoc'}` })])),
        })
        return buildPage({ pageId, sharedDocs, reader, md2md: new RealMd2md(), runtime, observe })
      }
      const input = await collectUpdateInputs({
        versions: { master: baseCommit, dev: devCommit, tools: { zdoc: baseCommit, md2md: '1.3.0' } },
        reader, md2md: new RealMd2md(), build,
        pages: ['build-pipeline', 'shared-target', 'independent'].map(pageId => ({
          pageId,
          oldNext: { commit: baseCommit, configuration: config },
          current: { commit: baseCommit, configuration: config },
          candidateNext: { commit: nextCommit, configuration: config },
        })),
      })
      const report = analyzeUpdates(input)
      const coupled = report.units.find(u => u.pages.some(p => p.pageId === 'build-pipeline'))!
      expect([...new Set(coupled.pages.map(p => p.pageId))].sort()).toEqual(['build-pipeline', 'shared-target'])
      expect(coupled.dependencies.length).toBeGreaterThan(0)
      expect(coupled.dependencies[0].evidence.relation.kind).toBe('renamed')
      expect(coupled.dependencies[0].evidence.relation.status).toBe('confirmed')

      const standalone = report.units.find(u => u.pages.some(p => p.pageId === 'independent'))!
      expect([...new Set(standalone.pages.map(p => p.pageId))]).toEqual(['independent'])
      expect(report.units).toHaveLength(2)

      // Feed the confirmed dependencies into planUpdateBatch: coupled pages share ONE UpdateUnitPlan (one PR),
      // while the independent page gets its own separate UpdateUnitPlan (separate PR).
      const outputPathOf = (pageId: string, manual: string) =>
        manual === 'guides' ? `content/en/guides/tutorials/${pageId}.mdx` : `content/en/byoc/tutorials/${pageId}.md`
      const mkCtx = (pageId: string) => fixtureMaterial({
        subject: { kind: 'guides-page', group: 'guides', pageId },
        members: [
          { logicalId: pageId, manualId: 'guides', token: `shared-${pageId}`, outputPath: outputPathOf(pageId, 'guides'), origin: 'upstream', current: true, next: true },
          { logicalId: pageId, manualId: 'guides-byoc', token: `shared-${pageId}`, outputPath: outputPathOf(pageId, 'guides-byoc'), origin: 'upstream', current: true, next: true },
        ],
      })
      const mappedDependencies = coupled.dependencies.map(dep => ({
        ...dep,
        from: { ...dep.from, path: outputPathOf(dep.from.pageId, dep.from.manual) },
        to: { ...dep.to, path: outputPathOf(dep.to.pageId, dep.to.manual) },
        evidence: { ...dep.evidence, relation: { ...dep.evidence.relation, path: outputPathOf(dep.to.pageId, dep.to.manual) } },
      }))
      const plans = planUpdateBatch([mkCtx('build-pipeline'), mkCtx('shared-target'), mkCtx('independent')], {
        dependencies: mappedDependencies,
      })
      expect(plans).toHaveLength(2)
      const coupledPlan = plans.find(p => p.subjects.length === 2)!
      expect(coupledPlan.subjects.map(s => s.kind === 'guides-page' ? s.pageId : '')).toEqual(['build-pipeline', 'shared-target'])
      expect(coupledPlan.nextEdits).toHaveLength(2)
      const independentPlan = plans.find(p => p.subjects.length === 1)!
      expect(independentPlan.subjects[0]).toEqual({ kind: 'guides-page', group: 'guides', pageId: 'independent' })
      expect(independentPlan.nextEdits).toHaveLength(1)
    } finally {
      reader.dispose()
    }
  })

  it('[7-6] isolates a held, deferred, or failing page so other independent pages still plan and proceed normally', async () => {
    // Part A: Planner-level isolation across independent units.
    const mkGuides = (pageId: string, disposition: 'candidate' | 'draft-failure' | 'hold') => fixtureMaterial({
      subject: { kind: 'guides-page', group: 'guides', pageId },
      disposition,
      members: [{ logicalId: pageId, manualId: 'guides', token: `shared-${pageId}`, outputPath: `content/en/guides/${pageId}.mdx`, origin: 'upstream', current: true, next: true }],
    })
    const plans = planUpdateBatch([mkGuides('alpha', 'hold'), mkGuides('beta', 'draft-failure'), mkGuides('gamma', 'candidate')])
    expect(plans).toHaveLength(3)
    expect(plans.find(p => p.subjects[0].kind === 'guides-page' && p.subjects[0].pageId === 'alpha')?.disposition).toBe('hold')
    expect(plans.find(p => p.subjects[0].kind === 'guides-page' && p.subjects[0].pageId === 'beta')?.disposition).toBe('draft-failure')
    const gammaPlan = plans.find(p => p.subjects[0].kind === 'guides-page' && p.subjects[0].pageId === 'gamma')!
    expect(gammaPlan.disposition).toBe('candidate')
    expect(gammaPlan.nextEdits).toHaveLength(1)
    expect(gammaPlan.holdReasons).toEqual([])

    // Part B: End-to-end runUpdate isolation — one broken page config does not block another active page.
    const root = tempRoot('wp12-7-6-')
    const demo = await createBuildDemo(root)
    const configRoot = dirname(dirname(demo.sharedDocs))
    await demoGit(demo.repo, 'remote', 'add', 'origin', 'https://github.com/milvus-io/milvus-docs')
    await demoWrite(demo.sharedDocs, 'pages/build-pipeline/page.yaml', 'broken: [yaml')
    await demoGit(configRoot, 'init', '-q', '-b', 'master')
    await demoGit(configRoot, 'add', 'shared-docs')
    await demoGit(configRoot, 'commit', '-qm', 'Config with one broken page')

    const originalTarget = readFileSync(join(demo.repo, 'site/en/source-target.md'), 'utf8')
    await demoWrite(demo.repo, 'site/en/source-target.md', originalTarget + '\nHealthy sibling change.\n')
    await demoGit(demo.repo, 'add', '.')
    await demoGit(demo.repo, 'commit', '-qm', 'Advance healthy page')
    const head = await demoGit(demo.repo, 'rev-parse', 'HEAD')

    const now = Date.parse('2026-11-05T14:37:00Z')
    const out = join(configRoot, 'out')
    const exitCode = await runUpdate(
      { sharedDocs: demo.sharedDocs, repo: demo.repo, dev: demo.dev, out },
      () => {},
      configRoot,
      {
        fetcher: new FakeImageFetcher(new Map([[externalImage, imageBytes]])),
        clock: { kind: 'offline-replay', now },
        lifecycleEvidence: {
          reasons: [],
          generatedAt: new Date(now).toISOString(),
          identity: {},
          records: [activeLifecycleRecord('build-pipeline'), activeLifecycleRecord('shared-target')],
        },
      },
    )
    expect(exitCode).toBe(0)
    const report = JSON.parse(readFileSync(join(out, 'report.json'), 'utf8'))
    expect(report.pages.find((p: any) => p.pageId === 'build-pipeline').status).toBe('content-failure')
    const healthy = report.pages.find((p: any) => p.pageId === 'shared-target')
    expect(healthy.status).toBe('analyzed')
    expect(healthy.futureEligible).toBe(true)
    expect(healthy.proposedNext).toEqual({ current: demo.commit, oldNext: demo.commit, next: head })
  })

  it('[7-7] opens no PR for unchanged pages and produces byte-identical deterministic outputs for identical inputs', async () => {
    const root = tempRoot('wp12-7-7-')
    const demo = await createBuildDemo(root)
    const configRoot = dirname(dirname(demo.sharedDocs))
    await demoGit(demo.repo, 'remote', 'add', 'origin', 'https://github.com/milvus-io/milvus-docs')
    await demoGit(configRoot, 'init', '-q', '-b', 'master')
    await demoGit(configRoot, 'add', 'shared-docs')
    await demoGit(configRoot, 'commit', '-qm', 'Baseline config')

    // Upstream commit touches only an unused fragment and unrelated file.
    await demoWrite(demo.repo, 'site/en/fragments/unused.md', 'Unrelated change only.\n')
    await demoWrite(demo.repo, 'site/en/other-untracked.md', '# Unrelated\n')
    await demoGit(demo.repo, 'add', '.')
    await demoGit(demo.repo, 'commit', '-qm', 'Unrelated upstream commit')

    const now = Date.parse('2026-11-05T14:37:00Z')
    const deps = {
      fetcher: new FakeImageFetcher(new Map([[externalImage, imageBytes]])),
      clock: { kind: 'offline-replay' as const, now },
      lifecycleEvidence: {
        reasons: [],
        generatedAt: new Date(now).toISOString(),
        identity: {},
        records: [activeLifecycleRecord('build-pipeline'), activeLifecycleRecord('shared-target')],
      },
    }
    const out1 = join(configRoot, 'out-1')
    const out2 = join(configRoot, 'out-2')
    expect(await runUpdate({ sharedDocs: demo.sharedDocs, repo: demo.repo, dev: demo.dev, out: out1 }, () => {}, configRoot, deps)).toBe(0)
    expect(await runUpdate({ sharedDocs: demo.sharedDocs, repo: demo.repo, dev: demo.dev, out: out2 }, () => {}, configRoot, deps)).toBe(0)

    const report1 = JSON.parse(readFileSync(join(out1, 'report.json'), 'utf8'))
    const plan1 = JSON.parse(readFileSync(join(out1, 'plan.json'), 'utf8'))
    const plan2 = JSON.parse(readFileSync(join(out2, 'plan.json'), 'utf8'))
    for (const page of report1.pages) {
      expect(page.sourceChanged).toBe(false)
      expect(page.proposedNext).toBeNull()
      expect(page.futureEligible).toBe(false)
      expect(page.reasons).toContain('NO_FORWARD_RELEVANT_DELTA')
    }
    expect(plan1).toEqual(plan2)
    expect(renderImpactJson(report1.impact)).toBe(renderImpactJson(JSON.parse(readFileSync(join(out2, 'report.json'), 'utf8')).impact))

    // Planner emits disposition 'noop' with zero lock edits (no PR opened) and deterministic output.
    const noopCtx = fixtureMaterial({
      subject: { kind: 'guides-page', group: 'guides', pageId: 'build-pipeline' },
      disposition: 'noop',
      members: [{ logicalId: 'build-pipeline', manualId: 'guides', token: 'shared-build-pipeline', outputPath: 'content/en/guides/tutorials/build-pipeline.mdx', origin: 'upstream', current: true, next: true }],
    })
    const unitPlan1 = planUpdateUnit([noopCtx.collectedReport], [noopCtx])
    const unitPlan2 = planUpdateUnit([noopCtx.collectedReport], [noopCtx])
    expect(unitPlan1.disposition).toBe('noop')
    expect(unitPlan1.nextEdits).toEqual([])
    expect(Buffer.from(canonicalBytes(unitPlan1)).equals(Buffer.from(canonicalBytes(unitPlan2)))).toBe(true)
  })

  it('[7-8] rebuilds an open upstream-update PR against the newly promoted master version on the next run while rejecting non-promotion lock conflicts', async () => {
    const root = tempRoot('wp12-7-8-')
    const repoDir = join(root, 'zdoc')
    initGitRepo(repoDir, 'master')

    const pinA = '1'.repeat(40), pinB = '2'.repeat(40), pinC = '3'.repeat(40), pinD = '4'.repeat(40)
    const lockPath = `${group}/pages/alpha/lock.yaml`
    const pageConfigPath = `${group}/pages/alpha/page.yaml`
    const cloudNotePath = `${group}/pages/alpha/note.md`
    const dataPaths = [lockPath, pageConfigPath, cloudNotePath]

    // Baseline M0: current A, next B.
    putFile(repoDir, lockPath, lockYaml(pinA, pinB))
    putFile(repoDir, pageConfigPath, guidesPageYaml('alpha'))
    putFile(repoDir, cloudNotePath, 'Initial Cloud note.\n')
    const masterM0 = commitSync(repoDir, 'Master M0 (A -> B)')

    // Open upstream-update PR branch H1: bot advanced next B -> C and human edited Cloud note.
    gitSync(repoDir, 'checkout', '-q', '-b', 'open-update-pr', masterM0)
    putFile(repoDir, lockPath, lockYaml(pinA, pinC))
    commitSync(repoDir, 'Bot update: next B -> C')
    putFile(repoDir, cloudNotePath, 'Human edit on open upstream-update PR.\n')
    const openPrHead = commitSync(repoDir, 'Human Cloud note edit on PR')

    // Master promotes alpha: current B, next B.
    gitSync(repoDir, 'checkout', '-q', 'master')
    putFile(repoDir, lockPath, lockYaml(pinB, pinB))
    const promotedM1 = commitSync(repoDir, 'Merge Promotion PR (B -> B)')

    // Verify pure promotion lock-merge predicate accepts promotion and rejects non-promotion dual-lock edits.
    expect(isPromotionRebuildLockMerge(Buffer.from(lockYaml(pinA, pinB)), Buffer.from(lockYaml(pinA, pinC)), Buffer.from(lockYaml(pinB, pinB)))).toBe(true)
    expect(isPromotionRebuildLockMerge(Buffer.from(lockYaml(pinA, pinB)), Buffer.from(lockYaml(pinA, pinC)), Buffer.from(lockYaml(pinA, pinD)))).toBe(false)

    // Next upstream-update run prepares the open PR against promoted M1 and builds rebuilt candidate B -> D.
    const evidence = await initializeEvidence({ root: join(root, 'evidence'), repositories: [repoDir], owner: 'wp12-7-8' })
    const tx = await createScratchTransaction({ evidence, gitBinary: '/usr/bin/git' })
    await tx.importObjects(repoDir, [masterM0, openPrHead, promotedM1])

    const prepared = await tx.prepareRemote({ master: promotedM1, head: openPrHead, donorHeads: [], lockPaths: [lockPath], dataPaths })
    expect(prepared.prepared.kind).toBe('existing')
    const mergedLockBytes = await tx.blobAt(prepared.prepared.base, lockPath)
    const mergedLock = parseLock(mergedLockBytes.toString('utf8'))
    expect('errors' in mergedLock).toBe(false)
    if (!('errors' in mergedLock)) expect(mergedLock.lock).toEqual({ schema_version: 1, current: pinB, next: pinB })
    expect((await tx.blobAt(prepared.prepared.base, cloudNotePath)).toString('utf8')).toBe('Human edit on open upstream-update PR.\n')

    const subject = { kind: 'guides-page' as const, group: 'guides' as const, pageId: 'alpha' }
    const beforeLock = { path: lockPath, current: pinB, next: pinB, sha256: rawSha256(mergedLockBytes) }
    const patched = patchNextLock({ subject, before: beforeLock, bytes: mergedLockBytes, target: pinD, mode: '100644' })
    const reportRef = await evidence.writeBlob(canonicalBytes({ kind: 'rebuild-report' }))
    const closureRef = await evidence.writeBlob(Buffer.from('closure\n'))
    const plan: UpdateUnitPlan = {
      kind: 'shared-update-unit', schemaVersion: 1, unitKey: guidesUnitKey([subject]), subjects: [subject],
      membersSha256: '3'.repeat(64), reports: [reportRef],
      nextEdits: [{ subject, before: beforeLock, target: pinD, afterBlob: await evidence.writeBlob(patched.bytes) }],
      disposition: 'candidate', holdReasons: [], semanticInputSha256: '4'.repeat(64),
    }
    const revision = {
      kind: 'shared-update-revision' as const, schemaVersion: 1 as const, unitKey: plan.unitKey, subjects: plan.subjects,
      parentHead: prepared.prepared.base, master: promotedM1, dev: promotedM1, tools: promotedM1,
      memberSetSha256: plan.membersSha256, planSha256: digest('plan', plan), previousBotCommit: null,
      lockDeltas: [{ path: lockPath, current: pinB, oldNext: pinB, next: pinD }], preservedHumanHeads: [openPrHead],
    }
    const proof = await tx.createCandidate({
      base: prepared, plan, revision, trustedTools: promotedM1, dev: promotedM1, toolsetSha256: '5'.repeat(64), executableClosure: closureRef,
    })
    const rebuiltLock = parseLock((await tx.blobAt(proof.candidate, lockPath)).toString('utf8'))
    expect('errors' in rebuiltLock).toBe(false)
    if (!('errors' in rebuiltLock)) expect(rebuiltLock.lock).toEqual({ schema_version: 1, current: pinB, next: pinD })
    expect((await tx.blobAt(proof.candidate, cloudNotePath)).toString('utf8')).toBe('Human edit on open upstream-update PR.\n')
    expect(parseRevisionMessage((await tx.commit(proof.candidate)).message)).toEqual(revision)
    expect(parseRevisionMessage(Buffer.from(encodeRevisionMessage(revision).commitMessage))?.master).toBe(promotedM1)
    expect(await tx.isAncestor(openPrHead, proof.candidate)).toBe(true)
    expect(await tx.isAncestor(promotedM1, proof.candidate)).toBe(true)

    // Non-promotion concurrent lock edit on master must still fail closed with BOTH_SIDES_LOCK_CHANGED.
    gitSync(repoDir, 'checkout', '-q', '-b', 'non-promotion-master', masterM0)
    putFile(repoDir, lockPath, lockYaml(pinA, pinD))
    const conflictingMaster = commitSync(repoDir, 'Non-promotion next change on master')
    await tx.importObjects(repoDir, [conflictingMaster])
    await expect(tx.prepareRemote({
      master: conflictingMaster, head: openPrHead, donorHeads: [], lockPaths: [lockPath], dataPaths,
    })).rejects.toThrow('BOTH_SIDES_LOCK_CHANGED')
  })

  it('[7-9] stops checking RETIRE-IN-NEXT and deleted-record pages and closes their open upstream-update PRs with explicit reasons while failing closed on unsafe targets', async () => {
    const now = Date.parse('2026-11-05T14:37:00Z')
    const targets = [{ manual: 'guides', path: 'tutorials/page' }, { manual: 'guides-byoc', path: 'tutorials/page' }]

    // 1. Lifecycle classification distinguishes RETIRE-IN-NEXT, proven complete-census record deletion, and unproven absence.
    const retireNextLife = classifyLifecycle({
      reasons: [], generatedAt: new Date(now).toISOString(), identity: {}, completeCensus: true,
      records: [activeLifecycleRecord('page', 'retire-in-next', 'rec_retire_1')],
    }, 'page', targets, now)
    expect(retireNextLife).toMatchObject({ state: 'retire', retireReason: 'retire-in-next', recordId: 'rec_retire_1', reasons: [] })

    const deletedLife = classifyLifecycle({
      reasons: [], generatedAt: new Date(now).toISOString(), identity: {}, completeCensus: true, records: [],
    }, 'page', targets, now)
    expect(deletedLife).toMatchObject({ state: 'retire', retireReason: 'record-deleted', reasons: [] })

    // Fail-closed: absence WITHOUT completeCensus OR with stale timestamp must remain 'unknown'.
    const unprovenAbsence = classifyLifecycle({
      reasons: [], generatedAt: new Date(now).toISOString(), identity: {}, records: [],
    }, 'page', targets, now)
    expect(unprovenAbsence).toMatchObject({ state: 'unknown', reasons: ['NO_RECORD_NOT_DELETION'] })

    const staleDeletion = classifyLifecycle({
      reasons: [], generatedAt: new Date(now - 48 * 3600_000).toISOString(), identity: {}, completeCensus: true, records: [],
    }, 'page', targets, now)
    expect(staleDeletion.state).toBe('unknown')
    expect(staleDeletion.reasons).toContain('STALE_OBSERVATION')

    // 2. End-to-end runUpdate skips upstream checking for both RETIRE-IN-NEXT and deleted-record pages
    //    while continuing to check active sibling pages.
    const root = tempRoot('wp12-7-9-')
    const demo = await createBuildDemo(root)
    const configRoot = dirname(dirname(demo.sharedDocs))
    await demoWrite(demo.repo, 'site/en/deleted-page.md', '---\nid: deleted-page.md\ntitle: Deleted\n---\n# Deleted\n\nBody.\n')
    await demoGit(demo.repo, 'add', '.')
    await demoGit(demo.repo, 'commit', '-qm', 'Add deleted-page source')
    const baseCommit = await demoGit(demo.repo, 'rev-parse', 'HEAD')
    await demoWrite(demo.sharedDocs, 'pages/deleted-page/page.yaml', demoPageYaml('site/en/deleted-page.md', 'tutorials/deleted-page'))
    for (const id of ['build-pipeline', 'shared-target', 'deleted-page']) {
      await demoWrite(demo.sharedDocs, `pages/${id}/lock.yaml`, JSON.stringify({ schema_version: 1, current: baseCommit, next: baseCommit }))
    }
    await demoGit(demo.repo, 'remote', 'add', 'origin', 'https://github.com/milvus-io/milvus-docs')
    await demoGit(configRoot, 'init', '-q', '-b', 'master')
    await demoGit(configRoot, 'add', 'shared-docs')
    await demoGit(configRoot, 'commit', '-qm', 'Three pages configured')

    // Upstream changes ALL three pages (even deletes the retired pages' source files to prove they are never checked!).
    await demoGit(demo.repo, 'rm', 'site/en/build-pipeline.md', 'site/en/deleted-page.md')
    const targetText = readFileSync(join(demo.repo, 'site/en/source-target.md'), 'utf8')
    await demoWrite(demo.repo, 'site/en/source-target.md', targetText + '\nActive page upstream change.\n')
    await demoGit(demo.repo, 'add', '.')
    await demoGit(demo.repo, 'commit', '-qm', 'Advance active page and delete retired sources')
    const nextCommit = await demoGit(demo.repo, 'rev-parse', 'HEAD')

    const out = join(configRoot, 'out')
    const frozenIdentity = Object.freeze({ runId: 9001 })
    const code = await runUpdate(
      { sharedDocs: demo.sharedDocs, repo: demo.repo, dev: demo.dev, out },
      () => {},
      configRoot,
      {
        fetcher: new FakeImageFetcher(new Map([[externalImage, imageBytes]])),
        clock: { kind: 'offline-replay', now },
        lifecycleEvidence: {
          reasons: [],
          generatedAt: new Date(now).toISOString(),
          identity: frozenIdentity as Record<string, number>,
          completeCensus: true,
          records: [
            activeLifecycleRecord('build-pipeline', 'retire-in-next', 'rec_retire_pipeline'),
            activeLifecycleRecord('shared-target', 'current', 'rec_active_target'),
            // deleted-page is intentionally absent from this complete Feishu table census!
          ],
        },
      },
    )
    expect(code).toBe(0)
    // Caller's frozen identity object must never be mutated.
    expect(frozenIdentity).toEqual({ runId: 9001 })
    // proveIndependentPage targeting a retired pilot stops scanning sibling pages immediately.
    const pilotRetireOut = join(configRoot, 'out-pilot-retire')
    const pilotRetireCode = await runUpdate(
      { sharedDocs: demo.sharedDocs, repo: demo.repo, dev: demo.dev, out: pilotRetireOut, lifecyclePage: 'build-pipeline', proveIndependentPage: true },
      () => {},
      configRoot,
      {
        fetcher: new FakeImageFetcher(new Map([[externalImage, imageBytes]])),
        clock: { kind: 'offline-replay', now },
        lifecycleEvidence: {
          reasons: [],
          generatedAt: new Date(now).toISOString(),
          identity: frozenIdentity as Record<string, number>,
          observedPage: 'build-pipeline',
          records: [activeLifecycleRecord('build-pipeline', 'retire-in-next', 'rec_retire_pipeline')],
        },
      },
    )
    expect(pilotRetireCode).toBe(0)
    const pilotRetireReport = JSON.parse(readFileSync(join(pilotRetireOut, 'report.json'), 'utf8'))
    expect(pilotRetireReport.pages.find((p: any) => p.pageId === 'build-pipeline').status).toBe('retired')
    expect(pilotRetireReport.pages.find((p: any) => p.pageId === 'shared-target').status).toBe('not-selected')
    expect(pilotRetireReport.counts.analyzed).toBe(0)
    const report = JSON.parse(readFileSync(join(out, 'report.json'), 'utf8'))
    const retiredNext = report.pages.find((p: any) => p.pageId === 'build-pipeline')
    const retiredDeleted = report.pages.find((p: any) => p.pageId === 'deleted-page')
    const activeTarget = report.pages.find((p: any) => p.pageId === 'shared-target')

    expect(retiredNext).toMatchObject({ status: 'retired', proposedNext: null, futureEligible: false, reasons: ['LIFECYCLE_RETIRE', 'RETIRE_IN_NEXT'] })
    expect(retiredDeleted).toMatchObject({ status: 'retired', proposedNext: null, futureEligible: false, reasons: ['LIFECYCLE_RETIRE', 'RECORD_DELETED'] })
    expect(activeTarget).toMatchObject({ status: 'analyzed', futureEligible: true, proposedNext: { current: baseCommit, oldNext: baseCommit, next: nextCommit } })
    // Retired pages were NOT checked against upstream, so only the active page appears in impact observations.
    expect(report.impact.pages.map((p: any) => p.pageId)).toEqual(['shared-target'])

    // 3. Planner + fail-closed PR closer: closes open PRs for RETIRE-IN-NEXT and deleted-record pages
    //    with explicit explanatory comments, while refusing forks, human PRs, active siblings, unknown states, and moved heads.
    const policy: RetirementPolicy = {
      repositoryId: 660446555,
      repositoryFullName: 'zilliztech/zdoc',
      baseRef: 'master',
      writerActorId: 41898282,
      allowedHeadPrefixes: ['shared-update/'],
    }
    const head1 = 'a'.repeat(40), head2 = 'b'.repeat(40), headMoved = 'c'.repeat(40)
    const mkSubj = (pageId: string) => ({ kind: 'guides-page' as const, group: 'guides' as const, pageId })
    const basePr = (overrides: Partial<OpenUpstreamUpdatePull> & { number: number; headRef: string; subjects: OpenUpstreamUpdatePull['subjects'] }): OpenUpstreamUpdatePull => ({
      repositoryId: 660446555, baseRepositoryId: 660446555, headRepositoryId: 660446555,
      baseRef: 'master', head: head1, state: 'open', draft: true, actorId: 41898282,
      unitKey: overrides.unitKey ?? guidesUnitKey([...overrides.subjects]),
      ...overrides,
    })

    const decision = planRetiredPullClosures({
      policy,
      pages: [
        { pageId: 'build-pipeline', lifecycle: retiredNext.lifecycle },
        { pageId: 'deleted-page', lifecycle: retiredDeleted.lifecycle },
        { pageId: 'shared-target', lifecycle: activeTarget.lifecycle },
        { pageId: 'unknown-page', lifecycle: unprovenAbsence },
        { pageId: 'moved-head-page', lifecycle: deletedLife },
      ],
      pulls: [
        basePr({ number: 101, headRef: 'shared-update/retire-next', subjects: [mkSubj('build-pipeline')] }),
        basePr({ number: 102, headRef: 'shared-update/deleted-rec', head: head2, subjects: [mkSubj('deleted-page')] }),
        basePr({ number: 103, headRef: 'shared-update/active-only', subjects: [mkSubj('shared-target')] }),
        basePr({ number: 104, headRef: 'shared-update/mixed-unit', subjects: [mkSubj('build-pipeline'), mkSubj('shared-target')] }),
        basePr({ number: 105, headRef: 'shared-update/unproven', subjects: [mkSubj('unknown-page')] }),
        basePr({ number: 106, headRef: 'shared-update/fork-attack', headRepositoryId: 999999, subjects: [mkSubj('build-pipeline')] }),
        basePr({ number: 107, headRef: 'shared-update/human-authored', actorId: 12345, subjects: [mkSubj('build-pipeline')] }),
        basePr({ number: 108, headRef: 'feat/ordinary-branch', subjects: [mkSubj('build-pipeline')] }),
        basePr({ number: 109, headRef: 'shared-update/moved-head', head: head1, subjects: [mkSubj('moved-head-page')] }),
      ],
    })

    expect(decision.close.map(c => c.prNumber)).toEqual([101, 102, 109])
    expect(decision.close[0].commentBody).toContain('build-pipeline')
    expect(decision.close[0].commentBody).toContain('RETIRE-IN-NEXT')
    expect(decision.close[0].commentBody).toContain('rec_retire_pipeline')
    expect(decision.close[1].commentBody).toContain('deleted-page')
    expect(decision.close[1].commentBody).toMatch(/deleted/i)
    expect(decision.skipped).toEqual([
      { prNumber: 103, reason: 'PAGES_ACTIVE' },
      { prNumber: 104, reason: 'PARTIAL_UNIT_RETIREMENT_HOLD' },
      { prNumber: 105, reason: 'LIFECYCLE_UNKNOWN' },
      { prNumber: 106, reason: 'PR_FOREIGN_OR_FORK_REPOSITORY' },
      { prNumber: 107, reason: 'PR_ACTOR_NOT_WRITER' },
      { prNumber: 108, reason: 'PR_HEAD_PREFIX_OUT_OF_SCOPE' },
    ])

    // Strict planner security checks: reject .. repo segments, injected recordId, mismatched unitKey, duplicate subjects.
    expect(() => RetirementPolicySchema.parse({ ...policy, repositoryFullName: '../evil' })).toThrow()
    expect(() => RetirementPolicySchema.parse({ ...policy, repositoryFullName: 'zilliztech/..' })).toThrow()
    expect(() => planRetiredPullClosures({
      policy,
      pages: [{ pageId: 'build-pipeline', lifecycle: { state: 'retire', retireReason: 'retire-in-next', recordId: 'rec` @everyone\ninject', reasons: [] } }],
      pulls: [],
    })).toThrow()
    const badMetaDecision = planRetiredPullClosures({
      policy,
      pages: [{ pageId: 'build-pipeline', lifecycle: retiredNext.lifecycle }],
      pulls: [
        basePr({ number: 198, headRef: 'shared-update/bad-key', unitKey: 'guides:forged', subjects: [mkSubj('build-pipeline')] }),
        basePr({ number: 199, headRef: 'shared-update/dup-subj', unitKey: guidesUnitKey([mkSubj('build-pipeline')]), subjects: [mkSubj('build-pipeline'), mkSubj('build-pipeline')] }),
      ],
    })
    expect(badMetaDecision.close).toEqual([])
    expect(badMetaDecision.skipped).toEqual([
      { prNumber: 198, reason: 'PR_UNIT_KEY_MISMATCH' },
      { prNumber: 199, reason: 'PR_DUPLICATE_SUBJECTS' },
    ])

    // Execute through real HTTP allowlisted adapter (with mock fetchImpl) to verify exact REST calls, order,
    // idempotent comment reuse, concurrent-merge refusal, and streaming byte limits.
    const liveState = new Map<number, LivePullSnapshot>([
      [101, { number: 101, state: 'open', merged: false, draft: true, base: { ref: 'master', repo: { id: 660446555 } }, head: { ref: 'shared-update/retire-next', sha: head1, repo: { id: 660446555 } }, user: { id: 41898282 } }],
      [102, { number: 102, state: 'open', merged: false, draft: true, base: { ref: 'master', repo: { id: 660446555 } }, head: { ref: 'shared-update/deleted-rec', sha: head2, repo: { id: 660446555 } }, user: { id: 41898282 } }],
      // PR #109 received a concurrent push before closing -> must hold with ZERO mutations!
      [109, { number: 109, state: 'open', merged: false, draft: true, base: { ref: 'master', repo: { id: 660446555 } }, head: { ref: 'shared-update/moved-head', sha: headMoved, repo: { id: 660446555 } }, user: { id: 41898282 } }],
    ])
    const existingComments = new Map<number, { id: number; body: string; user: { id: number } }[]>([
      [101, []],
      // PR #102 already has an identical bot comment from a prior interrupted attempt -> must NOT double-post!
      [102, [{ id: 888, body: decision.close[1].commentBody, user: { id: 41898282 } }]],
    ])
    const calls: { method: string; path: string; body?: any }[] = []
    let nextCommentId = 500
    const api = createRetiredPullCloseApi({
      repositoryFullName: 'zilliztech/zdoc',
      token: 'fixture-token',
      fetchImpl: (async (url: URL | string, init?: RequestInit) => {
        const parsed = new URL(String(url))
        expect(parsed.origin).toBe('https://api.github.com')
        const method = init?.method ?? 'GET'
        const body = init?.body ? JSON.parse(String(init.body)) : undefined
        calls.push({ method, path: parsed.pathname, body })
        const pullMatch = /^\/repos\/zilliztech\/zdoc\/pulls\/(\d+)$/.exec(parsed.pathname)
        if (pullMatch && method === 'GET') {
          return new Response(JSON.stringify(liveState.get(Number(pullMatch[1]))), { status: 200 })
        }
        const commentMatch = /^\/repos\/zilliztech\/zdoc\/issues\/(\d+)\/comments$/.exec(parsed.pathname)
        if (commentMatch && method === 'GET') {
          return new Response(JSON.stringify(existingComments.get(Number(commentMatch[1])) ?? []), { status: 200 })
        }
        if (commentMatch && method === 'POST') {
          return new Response(JSON.stringify({ id: ++nextCommentId }), { status: 201 })
        }
        if (pullMatch && method === 'PATCH') {
          const n = Number(pullMatch[1])
          const updated = { ...liveState.get(n)!, state: 'closed' as const }
          liveState.set(n, updated)
          return new Response(JSON.stringify(updated), { status: 200 })
        }
        throw new Error(`Unexpected HTTP call: ${method} ${parsed.pathname}`)
      }) as typeof fetch,
    })

    const beforeMutations: string[] = []
    const outcome = await closeRetiredUpdatePulls({
      policy,
      plans: decision.close,
      api,
      onBeforeMutation: (kind, prNumber) => beforeMutations.push(`${kind}:${prNumber}`),
    })
    expect(outcome.closed.map(c => c.prNumber)).toEqual([101, 102])
    expect(outcome.closed[1].commentId).toBe(888)
    expect(outcome.closed[1].commentReused).toBe(true)
    expect(outcome.held).toEqual([{ prNumber: 109, reason: 'PR_HEAD_SHA_CHANGED' }])
    expect(outcome.skipped).toEqual([])
    expect(liveState.get(101)?.state).toBe('closed')
    expect(liveState.get(102)?.state).toBe('closed')
    expect(liveState.get(109)?.state).toBe('open')
    expect(beforeMutations).toEqual(['comment:101', 'close:101', 'close:102'])

    // Comment must be posted BEFORE closing PR #101, PR #102 reuses its existing comment without duplicate POST,
    // and PR #109 must have ZERO POST/PATCH calls.
    const mutations = calls.filter(c => c.method !== 'GET')
    expect(mutations.map(m => `${m.method} ${m.path}`)).toEqual([
      'POST /repos/zilliztech/zdoc/issues/101/comments',
      'PATCH /repos/zilliztech/zdoc/pulls/101',
      'PATCH /repos/zilliztech/zdoc/pulls/102',
    ])
    expect(mutations[0].body.body).toContain('RETIRE-IN-NEXT')

    // Concurrent merge race on closePull readback MUST reject rather than report closed.
    await expect(closeRetiredUpdatePulls({
      policy,
      plans: [decision.close[0]],
      api: {
        async getPull() {
          return { number: 101, state: 'open', merged: false, draft: true, base: { ref: 'master', repo: { id: 660446555 } }, head: { ref: 'shared-update/retire-next', sha: head1, repo: { id: 660446555 } }, user: { id: 41898282 } }
        },
        async listComments() { return [] },
        async commentPull() { return { id: 700 } },
        async closePull() {
          return { number: 101, state: 'closed', merged: true, draft: true, base: { ref: 'master', repo: { id: 660446555 } }, head: { ref: 'shared-update/retire-next', sha: head1, repo: { id: 660446555 } }, user: { id: 41898282 } }
        },
      },
    })).rejects.toThrow('RETIREMENT_CLOSE_CONCURRENT_MERGE')

    // Duplicate prNumber in plans MUST reject before any API call.
    await expect(closeRetiredUpdatePulls({
      policy,
      plans: [decision.close[0], decision.close[0]],
      api: {
        async getPull() { throw new Error('must not call') },
        async commentPull() { throw new Error('must not call') },
        async closePull() { throw new Error('must not call') },
      },
    })).rejects.toThrow('DUPLICATE_PULL_NUMBER')

    // Streaming >2 MiB response is cancelled early and normalized to RESPONSE_LIMIT; non-2xx cancels stream cleanly.
    let cancelledOversized = false
    const oversizedApi = createRetiredPullCloseApi({
      repositoryFullName: 'zilliztech/zdoc',
      token: 'secret-token-must-not-leak',
      fetchImpl: (async () => new Response(new ReadableStream({
        pull(controller) { controller.enqueue(new Uint8Array(512 * 1024)) },
        cancel() { cancelledOversized = true },
      }), { status: 200 })) as typeof fetch,
    })
    await expect(oversizedApi.getPull(101)).rejects.toThrow('RESPONSE_LIMIT')
    expect(cancelledOversized).toBe(true)

    let cancelledErrorBody = false
    const errStatusApi = createRetiredPullCloseApi({
      repositoryFullName: 'zilliztech/zdoc',
      token: 'secret-token-must-not-leak',
      fetchImpl: (async () => new Response(new ReadableStream({
        start(controller) { controller.enqueue(new TextEncoder().encode('secret-token-must-not-leak')) },
        cancel() { cancelledErrorBody = true },
      }), { status: 502 })) as typeof fetch,
    })
    await expect(errStatusApi.getPull(101)).rejects.toThrow(/^RETIREMENT_API_HTTP_502$/)
    expect(cancelledErrorBody).toBe(true)

    // [P1-1] Real classifyLifecycle output for an unactivated 'feishu' record is accepted by planRetiredPullClosures and held as LIFECYCLE_UNKNOWN.
    const feishuLifecycle = classifyLifecycle(
      {
        reasons: [],
        generatedAt: '2026-11-05T14:00:00Z',
        observedPage: 'feishu-owned-page',
        identity: {},
        records: [{
          record_id: 'rec_feishu_1',
          table_id: 'tblGuides',
          slug: 'feishu-owned-page',
          placement_type: 'canonical',
          release_channel: 'current',
          source_kind: 'feishu',
          output_paths: ['content/en/guides/feishu-owned-page.mdx'],
        }],
      },
      'feishu-owned-page',
      [{ manual: 'guides', path: 'feishu-owned-page' }],
      Date.parse('2026-11-05T15:00:00Z'),
    )
    expect(feishuLifecycle.retainedSource).toBe('feishu')
    expect(feishuLifecycle.state).toBe('unknown')
    const feishuPlan = planRetiredPullClosures({
      policy,
      pages: [{ pageId: 'feishu-owned-page', lifecycle: feishuLifecycle }],
      pulls: [basePr({ number: 199, headRef: `shared-update/${'f'.repeat(64)}`, subjects: [{ kind: 'guides-page', group: 'guides', pageId: 'feishu-owned-page' }] })],
    })
    expect(feishuPlan.close).toEqual([])
    expect(feishuPlan.skipped).toEqual([{ prNumber: 199, reason: 'LIFECYCLE_UNKNOWN' }])

    // [P0-2b] createRetiredPullCloseApi.deleteBranch deletes verified shared-update/<64hex> refs, tolerates 404/422, and rejects non-owned refs.
    const deletedUrls: string[] = []
    let deleteStatus = 204
    const deleteApi = createRetiredPullCloseApi({
      repositoryFullName: 'zilliztech/zdoc',
      token: 'secret-token-must-not-leak',
      fetchImpl: (async (url: URL | RequestInfo, init?: RequestInit) => {
        deletedUrls.push(`${init?.method ?? 'GET'} ${String(url)}`)
        return new Response(null, { status: deleteStatus })
      }) as typeof fetch,
    })
    const ownedRef = `shared-update/${'e'.repeat(64)}`
    await deleteApi.deleteBranch!(ownedRef)
    deleteStatus = 404
    await deleteApi.deleteBranch!(ownedRef)
    deleteStatus = 422
    await deleteApi.deleteBranch!(ownedRef)
    expect(deletedUrls).toEqual([
      `DELETE https://api.github.com/repos/zilliztech/zdoc/git/refs/heads/${ownedRef}`,
      `DELETE https://api.github.com/repos/zilliztech/zdoc/git/refs/heads/${ownedRef}`,
      `DELETE https://api.github.com/repos/zilliztech/zdoc/git/refs/heads/${ownedRef}`,
    ])
    await expect(deleteApi.deleteBranch!('master')).rejects.toThrow('INVALID_HEAD_REF')
    await expect(deleteApi.deleteBranch!('shared-update/not-a-64-hex-sha')).rejects.toThrow('INVALID_HEAD_REF')
  })

  it('[10-3] discovers retired RETIRE-IN-NEXT and dev retired_shared_pages PRs, closes them via writer, and isolates retired siblings in local-runner', async () => {
    const { findRetiredOpenPulls } = await import(pathToFileURL(join(toolingRoot, 'scripts/docs-workflow/shared-guides-update/discover.mjs')).href)
    const { closeRetiredDrafts, runWithJournal } = await import(pathToFileURL(join(toolingRoot, 'scripts/docs-workflow/shared-guides-update/write.mjs')).href)

    const shaDev = 'd'.repeat(40)
    const headRetiredNext = 'a'.repeat(40)
    const headRetiredDeleted = 'b'.repeat(40)
    const headUnproven = 'c'.repeat(40)
    const unitRetiredNext = guidesUnitKey([{ kind: 'guides-page', group: 'guides', pageId: 'retire-next-page' }])
    const unitRetiredDeleted = guidesUnitKey([{ kind: 'guides-page', group: 'guides', pageId: 'deleted-dev-page' }])
    const unitUnproven = guidesUnitKey([{ kind: 'guides-page', group: 'guides', pageId: 'unproven-missing-page' }])
    const refFor = (unitKey: string) => `shared-update/${rawSha256(canonicalBytes({ kind: 'remote-unit', unitKey }))}`
    const devSnapshot = {
      schema_version: 1,
      generated_at: '2026-11-05T14:00:00Z',
      records: [
        activeLifecycleRecord('retire-next-page', 'retire-in-next', 'rec_wp14_next'),
        activeLifecycleRecord('still-active-page', 'current', 'rec_wp14_active'),
      ],
      retired_shared_pages: ['deleted-dev-page'],
    }
    const devActive = { schema_version: 1, pages: [{ page: 'still-active-page', record: 'rec_wp14_active' }] }
    const devFiles: Record<string, Buffer> = {
      'packages/docs-tooling/src/lark/meta/snapshots/guides-uat-last-success.json': Buffer.from(JSON.stringify(devSnapshot), 'utf8'),
      'generated/en/manifests/shared-pages/guides/active.json': Buffer.from(JSON.stringify(devActive), 'utf8'),
    }
    const gitBlobs = new Map<string, { sha: string; size: number; encoding: 'base64'; content: string }>()
    const gitTrees = new Map<string, { sha: string; truncated: false; tree: { path: string; mode: string; type: string; sha: string; size?: number }[] }>()
    const treeRoot: Record<string, any> = {}
    for (const [relPath, bytes] of Object.entries(devFiles)) {
      const oid = execFileSync('git', ['hash-object', '--stdin'], { input: bytes }).toString().trim()
      gitBlobs.set(oid, { sha: oid, size: bytes.length, encoding: 'base64', content: bytes.toString('base64') })
      const parts = relPath.split('/')
      let cur = treeRoot
      for (let i = 0; i < parts.length - 1; i++) {
        cur[parts[i]] ??= {}
        cur = cur[parts[i]]
      }
      cur[parts[parts.length - 1]] = { type: 'blob', mode: '100644', sha: oid, size: bytes.length }
    }
    const buildTree = (dir: Record<string, any>): string => {
      const entries = Object.entries(dir).sort(([a], [b]) => a.localeCompare(b)).map(([name, val]) => {
        if (val.type === 'blob') return { path: name, mode: val.mode, type: 'blob', sha: val.sha, size: val.size }
        const subSha = buildTree(val)
        return { path: name, mode: '040000', type: 'tree', sha: subSha }
      })
      const treeSha = rawSha256(canonicalBytes(entries)).slice(0, 40)
      gitTrees.set(treeSha, { sha: treeSha, truncated: false, tree: entries })
      return treeSha
    }
    const rootTreeSha = buildTree(treeRoot)
    const openPrs = [
      { number: 301, state: 'open', draft: true, user: { id: 41898282 }, base: { ref: 'master', sha: shaDev, repo: { id: 660446555, full_name: 'zilliztech/zdoc' } }, head: { ref: refFor(unitRetiredNext), sha: headRetiredNext, repo: { id: 660446555, full_name: 'zilliztech/zdoc' } }, changed_files: 1 },
      { number: 302, state: 'open', draft: true, user: { id: 41898282 }, base: { ref: 'master', sha: shaDev, repo: { id: 660446555, full_name: 'zilliztech/zdoc' } }, head: { ref: refFor(unitRetiredDeleted), sha: headRetiredDeleted, repo: { id: 660446555, full_name: 'zilliztech/zdoc' } }, changed_files: 1 },
      { number: 303, state: 'open', draft: true, user: { id: 41898282 }, base: { ref: 'master', sha: shaDev, repo: { id: 660446555, full_name: 'zilliztech/zdoc' } }, head: { ref: refFor(unitUnproven), sha: headUnproven, repo: { id: 660446555, full_name: 'zilliztech/zdoc' } }, changed_files: 1 },
    ]
    const prFiles = new Map<number, { filename: string; status: string }[]>([
      [301, [{ filename: 'shared-docs/guides/pages/retire-next-page/lock.yaml', status: 'modified' }]],
      [302, [{ filename: 'shared-docs/guides/pages/deleted-dev-page/lock.yaml', status: 'modified' }]],
      [303, [{ filename: 'shared-docs/guides/pages/unproven-missing-page/lock.yaml', status: 'modified' }]],
    ])
    const mockRead = async (repository: string, path: string) => {
      if (path.startsWith('/contents/')) throw new Error('MUST_NOT_USE_CONTENTS_FOR_DEV_SNAPSHOT')
      if (repository === 'zilliztech/zdoc' && path === '') return { id: 660446555, full_name: 'zilliztech/zdoc', default_branch: 'master' }
      if (repository === 'milvus-io/milvus-docs' && path === '') return { id: 267273319, full_name: 'milvus-io/milvus-docs' }
      if (path === '/git/ref/heads/dev') return { ref: 'refs/heads/dev', object: { type: 'commit', sha: shaDev } }
      if (path === `/git/commits/${shaDev}`) return { sha: shaDev, tree: { sha: rootTreeSha } }
      const treeMatch = /^\/git\/trees\/([0-9a-f]{40})$/.exec(path)
      if (treeMatch) return gitTrees.get(treeMatch[1])
      const blobMatch = /^\/git\/blobs\/([0-9a-f]{40})$/.exec(path)
      if (blobMatch) return gitBlobs.get(blobMatch[1])
      if (path.startsWith('/pulls?state=open')) return openPrs
      const prMatch = /^\/pulls\/(\d+)$/.exec(path)
      if (prMatch) return openPrs.find(p => p.number === Number(prMatch[1]))
      const filesMatch = /^\/pulls\/(\d+)\/files/.exec(path)
      if (filesMatch) return prFiles.get(Number(filesMatch[1]))
      throw new Error(`Unexpected read: ${repository} ${path}`)
    }

    const discovered = await findRetiredOpenPulls({ read: mockRead, nowMs: Date.parse('2026-11-05T15:00:00Z') })
    expect(discovered.hasRetiredPrs).toBe(true)
    expect(discovered.pages.find((p: any) => p.pageId === 'retire-next-page')?.lifecycle).toMatchObject({ state: 'retire', retireReason: 'retire-in-next' })
    expect(discovered.pages.find((p: any) => p.pageId === 'deleted-dev-page')?.lifecycle).toMatchObject({ state: 'retire', retireReason: 'record-deleted' })
    // Page absent from active records AND absent from dev retired_shared_pages remains fail-closed unknown!
    expect(discovered.pages.find((p: any) => p.pageId === 'unproven-missing-page')?.lifecycle).toMatchObject({ state: 'unknown', reasons: ['NO_RECORD_NOT_DELETION'] })

    // Wire discovered retirement plans directly into closeRetiredDrafts + runWithJournal.
    const livePrs = new Map(openPrs.map(pr => [pr.number, { ...pr, merged: false }]))
    const posted: { prNumber: number; body: string }[] = []
    const deletedRefs: string[] = []
    const journal: Record<string, unknown>[] = []
    const writerOutcome = await runWithJournal(
      j => closeRetiredDrafts({
        api: {
          graph: async () => ({ viewer: { databaseId: 41898282, login: 'github-actions[bot]' } }),
          rest: async () => { throw new Error('use closeApi') },
        },
        contract: { planRetiredPullClosures, closeRetiredUpdatePulls },
        pages: discovered.pages,
        pulls: discovered.pulls,
        journal: j,
        closeApi: {
          async getPull(n: number) { return livePrs.get(n) as any },
          async listComments() { return [] },
          async commentPull(n: number, body: string) { posted.push({ prNumber: n, body }); return { id: 600 + n } },
          async closePull(n: number) {
            const next = { ...livePrs.get(n)!, state: 'closed' as const }
            livePrs.set(n, next)
            return next as any
          },
          async deleteBranch(headRef: string) { deletedRefs.push(headRef) },
        },
      }),
      entry => journal.push(entry),
    )
    expect(writerOutcome.status).toBe('retired-closed')
    expect(writerOutcome.outcome.closed.map((c: any) => ({ prNumber: c.prNumber, branchDeleted: c.branchDeleted }))).toEqual([
      { prNumber: 301, branchDeleted: true },
      { prNumber: 302, branchDeleted: true },
    ])
    expect(deletedRefs).toEqual([refFor(unitRetiredNext), refFor(unitRetiredDeleted)])
    expect(writerOutcome.decision.skipped).toEqual([{ prNumber: 303, reason: 'LIFECYCLE_UNKNOWN' }])
    expect(livePrs.get(301)?.state).toBe('closed')
    expect(livePrs.get(302)?.state).toBe('closed')
    expect(livePrs.get(303)?.state).toBe('open')
    expect(posted.map(p => p.prNumber)).toEqual([301, 302])
    expect(posted[0].body).toContain('RETIRE-IN-NEXT')
    expect(posted[1].body).toMatch(/deleted/i)
    expect(journal.some(e => e.state === 'requested' && e.step === 'comment' && e.prNumber === 301)).toBe(true)
    expect(journal.some(e => e.state === 'requested' && e.step === 'close' && e.prNumber === 302)).toBe(true)
    expect(journal.some(e => e.state === 'requested' && e.step === 'delete-ref' && e.prNumber === 301)).toBe(true)
    expect(journal.some(e => e.state === 'requested' && e.step === 'delete-ref' && e.prNumber === 302)).toBe(true)

    // Multi-page local-runner isolation [P0-3]: a retired sibling in the same request does NOT hold an active sibling!
    const isoRoot = tempRoot('wp12-10-3-local-iso-')
    const repo = join(isoRoot, 'zdoc'), srcRepo = join(isoRoot, 'milvus')
    initGitRepo(srcRepo, 'v3.0.x')
    putFile(srcRepo, 'site/en/active.md', '# Active v1\n')
    const src1 = commitSync(srcRepo, 'source v1')
    putFile(srcRepo, 'site/en/active.md', '# Active v2\n')
    const src2 = commitSync(srcRepo, 'source v2')
    gitSync(srcRepo, 'remote', 'add', 'origin', srcRepo)
    initGitRepo(repo, 'master')
    putFile(repo, 'shared-docs/guides/pages/active/lock.yaml', `schema_version: 1\ncurrent: '${src1}'\nnext: '${src1}'\n`)
    putFile(repo, 'shared-docs/guides/pages/retired/lock.yaml', `schema_version: 1\ncurrent: '${src1}'\nnext: '${src1}'\n`)
    const masterHead = commitSync(repo, 'master baseline')

    const activeSubject = { kind: 'guides-page' as const, group: 'guides' as const, pageId: 'active' }
    const retiredSubject = { kind: 'guides-page' as const, group: 'guides' as const, pageId: 'retired' }
    const bound = bindClosure(
      {
        kind: 'shared-update-executable-closure',
        schemaVersion: 1,
        hostTcb: { kind: 'host-os-tcb', schemaVersion: 1, policy: 'host-os-tcb-v1', platform: process.platform, release: release(), architecture: process.arch, systemLibraries: 'trusted-host-unmeasured' },
        entries: [],
        packageLocators: [],
        resolutions: [],
      },
      { kind: 'shared-update-toolset', schemaVersion: 1, runtime: { name: 'synthetic-local-runtime', version: '1', platform: process.platform, architecture: process.arch }, flags: [], environment: [], dependencies: [] },
    )
    const toolsetSha256 = digest('toolset', bound.material)
    const runtime: LocalUpdateRuntime = {
      master: masterHead,
      trustedTools: masterHead,
      gitBinary: '/usr/bin/git',
      toolset: bound.material,
      closureBytes: bound.bytes,
      async fresh(store) { return store.writeBlob(canonicalBytes({ kind: 'access' })) },
      async dataPaths() { return ['shared-docs/guides/pages/active/lock.yaml', 'shared-docs/guides/pages/retired/lock.yaml'] },
      async compare() {},
      async collect({ base, transaction, evidence }) {
        const lockPath = 'shared-docs/guides/pages/active/lock.yaml'
        const beforeBytes = await transaction.blobAt(base.prepared.base, lockPath)
        const beforeRef = await evidence.writeBlob(beforeBytes)
        const patched = patchNextLock({
          subject: activeSubject,
          before: { path: lockPath, current: src1, next: src1, sha256: beforeRef.sha256 },
          bytes: beforeBytes,
          target: src2,
          mode: '100644',
        })
        const afterRef = await evidence.writeBlob(patched.bytes)
        const emptyRef = await evidence.writeBlob(Buffer.alloc(0))
        const src1Bytes = await transaction.blobAt(src1, 'site/en/active.md')
        const src1Ref = await evidence.writeBlob(src1Bytes)
        const src2Bytes = await transaction.blobAt(src2, 'site/en/active.md')
        const src2Ref = await evidence.writeBlob(src2Bytes)
        const inv1 = { entries: [{ path: 'site/en/active.md', sha256: src1Ref.sha256, bytes: src1Ref.bytes }] }
        const inv2 = { entries: [{ path: 'site/en/active.md', sha256: src2Ref.sha256, bytes: src2Ref.bytes }] }
        const inv1Ref = await evidence.writeBlob(canonicalBytes(inv1))
        const inv2Ref = await evidence.writeBlob(canonicalBytes(inv2))
        const mat = fixtureMaterial({
          subject: activeSubject,
          master: masterHead,
          current: src1,
          target: src2,
          members: [{ logicalId: 'active', manualId: 'guides', token: 'shared-active', outputPath: 'content/en/guides/active.mdx', origin: 'upstream', current: true, next: true }],
        })
        const semanticProjection = {
          ...mat.collectedReport.semanticProjection!,
          source: { ...mat.collectedReport.semanticProjection!.source, repository: srcRepo, track: 'v3.0.x' },
          upstream: { current: inv1, oldNext: inv1, target: inv2 },
          toolsetSha256,
        }
        const rpt: UpdateReportEnvelope = {
          ...mat.collectedReport,
          pins: { ...mat.collectedReport.pins, master: masterHead, dev: masterHead, trustedTools: masterHead, configSnapshot: base.prepared.base, configTreeOid: base.prepared.tree, comparisonConfig: null, toolsetSha256, source: { repository: srcRepo, track: 'v3.0.x', observedTrackHead: src2, current: src1, oldNext: src1, target: src2 } },
          authority: { ...mat.collectedReport.authority, evidence: [emptyRef] },
          detail: { ...mat.collectedReport.detail, file: emptyRef },
          semanticProjection,
          semanticInputSha256: digest('semantic', semanticProjection),
        }
        const rptRef = await evidence.writeBlob(canonicalBytes(rpt))
        const src1Facts = await transaction.commit(src1)
        const src2Facts = await transaction.commit(src2)
        const history = [
          { oid: src1, parents: src1Facts.parents },
          { oid: src2, parents: src2Facts.parents },
        ]
        const sourceInventories = [
          { commit: src1, treeOid: src1Facts.tree, inventory: inv1Ref, absentPaths: [] },
          { commit: src1, treeOid: src1Facts.tree, inventory: inv1Ref, absentPaths: [] },
          { commit: src2, treeOid: src2Facts.tree, inventory: inv2Ref, absentPaths: [] },
        ]
        const ctx = {
          ...mat,
          reportBlob: rptRef,
          collectedReport: rpt,
          lock: { path: lockPath, before: { blob: beforeRef, text: beforeBytes.toString('utf8') }, preparedNext: { blob: afterRef, text: patched.text } },
          history,
          sourceInventories,
          relevantSource: semanticProjection.upstream,
        }
        return { contexts: [ctx], grouping: {}, holds: [], retiredSubjects: [retiredSubject], collectionEvidence: [] }
      },
    }
    const localRunner = createLocalRunnerWithRuntime(runtime)
    const req = {
      kind: 'shared-update-local-request' as const, schemaVersion: 1 as const,
      repository: repo, devRepository: repo, sourceRepository: srcRepo,
      master: masterHead, dev: masterHead, sourceTarget: src2, comparisonConfig: null,
      subjects: [activeSubject, retiredSubject], existing: null, lifecycle: null,
    }
    const planDir = join(isoRoot, 'plan')
    const planned = await localRunner.plan(req, planDir)
    expect(planned.status).toBe('planned')
    expect(planned.reasons).toEqual([])
    const snap = JSON.parse(readFileSync(join(planDir, 'snapshot.json'), 'utf8'))
    expect(snap.retiredSubjects).toEqual([retiredSubject])
    expect(snap.plans).toHaveLength(1)
    expect(snap.plans[0].subjects).toEqual([activeSubject])

    const prepDir = join(isoRoot, 'prepared')
    const prepared = await localRunner.prepare(req, planDir, snap.plans[0].unitKey, prepDir)
    expect(prepared.status).toBe('prepared')
    expect(prepared.disposition).toBe('candidate')
    expect(prepared.candidate).toBeTruthy()
  }, 45_000)

  it('[7-10] ensures community PRs in milvus-docs never run zdoc code or access Cloud credentials', () => {
    // 1. Audit all shared-guides and shared-docs validation workflows: no pull_request_target,
    //    no milvus-docs PR triggers, no Cloud/Feishu/OSS/Jenkins secrets, and credential-free public clone.
    for (const file of [
      '.github/workflows/shared-guides-update.yml',
      '.github/workflows/shared-guides-validate.yml',
      '.github/workflows/shared-guides-finalize.yml',
      '.github/workflows/shared-guides-batch-qualify.yml',
      '.github/workflows/shared-docs-validate.yml',
    ]) {
      const raw = readFileSync(join(toolingRoot, file), 'utf8')
      const parsed = yaml.load(raw) as { on: Record<string, unknown>; permissions?: Record<string, string> }
      expect(parsed.on, file).not.toHaveProperty('pull_request_target')
      expect(parsed.on, file).not.toHaveProperty('repository_dispatch')
      expect(parsed.permissions, file).toEqual({ contents: 'read' })
      // None of these upstream-update / validation workflows may expose Cloud/Feishu/OSS/Jenkins credentials.
      expect(raw, file).not.toMatch(/secrets\.(?:APP_SECRET|FEISHU_|LARK_|OSS_|AWS_|VDC_JENKINS_|DEEPSEEK_|AGENTIC_)/)
    }

    const updateWfRaw = readFileSync(join(toolingRoot, '.github/workflows/shared-guides-update.yml'), 'utf8')
    const updateWf = yaml.load(updateWfRaw) as {
      jobs: Record<string, { if?: string; permissions?: Record<string, string>; steps?: { uses?: string; with?: Record<string, unknown>; run?: string }[] }>
    }
    // Pull requests on zdoc run ONLY the offline test job with contents: read and persist-credentials: false.
    expect(updateWf.jobs.test.if).toBe("github.event_name == 'pull_request'")
    expect(updateWf.jobs.test.permissions).toEqual({ contents: 'read' })
    expect(updateWf.jobs.prepare_batch_shard.steps?.find(s => s.run?.includes('milvus-docs.git'))?.run).toContain('GIT_CONFIG_GLOBAL=/dev/null')
    expect(updateWf.jobs.prepare_batch_shard.steps?.find(s => s.run?.includes('milvus-docs.git'))?.run).toContain('GIT_TERMINAL_PROMPT=0')
    expect(updateWf.jobs.prepare_batch_shard.steps?.find(s => s.run?.includes('milvus-docs.git'))?.run).toContain('--branch v3.0.x')

    // 2. Unmerged upstream PRs in milvus-docs are strictly rejected as UPSTREAM_UNMERGED by batch discovery.
    const shaA = '1'.repeat(40), shaB = '2'.repeat(40), shaC = '3'.repeat(40)
    const report = discoverBatches({
      observation: 'observed',
      tools: shaA,
      pins: { master: shaA, dev: shaA, source: shaC },
      pages: [{
        pageId: 'alpha',
        sourceFile: 'site/en/alpha.md',
        publish: [{ manual: 'guides', path: 'tutorials/alpha' }],
        active: true,
        published: true,
        current: shaA,
        oldNext: shaA,
        target: shaC,
        intervals: [{ from: shaA, to: shaC, commits: [shaB], changePaths: ['site/en/alpha.md'], association: 'complete', evidence: ['git:1'] }],
        seedKeys: ['pr:4201'],
        evidence: ['page:1'],
        reasons: [],
      }],
      seeds: [{
        key: 'pr:4201',
        kind: 'pr',
        commits: [shaB],
        pr: { number: 4201, repository: 'milvus-io/milvus-docs', baseBranch: 'v3.0.x', base: shaA, head: shaB, mergeCommit: null, merged: false },
        evidence: ['pr:4201'],
        reasons: [],
      }],
      changes: [{ path: 'site/en/alpha.md', status: 'modified', previousPath: null, pageIds: ['alpha'], kind: 'source', evidence: ['git:1'] }],
      dependencies: [],
      reasons: [],
    })
    expect(report.status).toBe('held')
    expect(report.writeEligible).toBe(false)
    expect(report.reasons).toContain('UPSTREAM_UNMERGED')

    // 3. Source configuration only permits clean repository URLs (no credentials in URL).
    const parsedSource = parseSourceConfig(readFileSync(join(toolingRoot, 'shared-docs/guides/source.yaml'), 'utf8'))
    expect('errors' in parsedSource).toBe(false)
    if (!('errors' in parsedSource)) {
      const url = new URL(parsedSource.config.repository)
      expect(url.username).toBe('')
      expect(url.password).toBe('')
      expect(url.origin).toBe('https://github.com')
    }
  })

  it('[T05] end-to-end upstream update PR acceptance: alerts on replaced-block changes, opens PR without auto-adoption, keeps unmerged output off dev, fails validation on renamed/deleted named blocks while old version stays valid, and stops updating retired pages', async () => {
    const root = tempRoot('wp12-t05-')
    const demo = await createBuildDemo(root)
    const configRoot = dirname(dirname(demo.sharedDocs))
    const pageYamlPath = join(demo.sharedDocs, 'pages/build-pipeline/page.yaml')
    const basePageYaml = readFileSync(pageYamlPath, 'utf8')

    // Cloud replaces the named block `connect` with a Cloud-specific snippet.
    await demoWrite(
      demo.sharedDocs,
      'pages/build-pipeline/page.yaml',
      basePageYaml + '\ntransforms:\n  - operation: replace\n    target: {block: connect}\n    content: {file: cloud-connect.md}\n',
    )
    await demoWrite(demo.sharedDocs, 'pages/build-pipeline/cloud-connect.md', '```python\nconnect_cloud("{{var.cloud.region}}")\n```\n')
    await demoGit(demo.repo, 'remote', 'add', 'origin', 'https://github.com/milvus-io/milvus-docs')
    await demoGit(configRoot, 'init', '-q', '-b', 'master')
    await demoGit(configRoot, 'add', 'shared-docs')
    await demoGit(configRoot, 'commit', '-qm', 'Baseline master with replace transform on connect')
    const baseCommit = demo.commit

    const config = await readUpdateConfiguration(demo.sharedDocs, configRoot)
    if ('errors' in config) throw new Error(JSON.stringify(config.errors))
    const reader = createBuildReader(demo.repo)
    try {
      const build = async ({ pageId, sharedDocs, observe }: Parameters<NonNullable<Parameters<typeof collectUpdateInputs>[0]['build']>>[0]) => {
        const runtime = createBuildRuntime({
          sharedDocs, reader,
          fetcher: new FakeImageFetcher(new Map([[externalImage, imageBytes]])),
          guides: createGuidesSnapshot(demo.dev),
          zdoc: new Map(['guides', 'guides-byoc'].map(manual => [manual, createZdocContentReader({ checkout: demo.dev, manualDirectory: `content/en/${manual === 'guides' ? 'guides' : 'byoc'}` })])),
        })
        return buildPage({ pageId, sharedDocs, reader, md2md: new RealMd2md(), runtime, observe })
      }
      const versions = { master: baseCommit, dev: demo.devCommit, tools: { zdoc: baseCommit, md2md: '1.3.0' } }

      // 1. Upstream modifies source INSIDE the Cloud-replaced block `connect`:
      //    rendered Cloud output is identical, yet update detection STILL alerts on the replaced block!
      const sourceText = readFileSync(join(demo.repo, 'site/en/build-pipeline.md'), 'utf8')
      await demoWrite(demo.repo, 'site/en/build-pipeline.md', sourceText.replace('connect("{{var.cloud.region}}")', 'connect_v2("{{var.cloud.region}}")'))
      await demoGit(demo.repo, 'add', '.')
      await demoGit(demo.repo, 'commit', '-qm', 'Upstream edit inside replaced connect block')
      const replacedEditCommit = await demoGit(demo.repo, 'rev-parse', 'HEAD')

      const replacedImpact = analyzeUpdates(await collectUpdateInputs({
        versions, reader, md2md: new RealMd2md(), build,
        pages: [{
          pageId: 'build-pipeline',
          oldNext: { commit: baseCommit, configuration: config },
          current: { commit: baseCommit, configuration: config },
          candidateNext: { commit: replacedEditCommit, configuration: config },
        }],
      }))
      expect(replacedImpact.pages[0].sourceImpact.candidate).toBe(true)
      expect(replacedImpact.pages[0].sourceImpact.outputChanged).toBe(false)
      expect(replacedImpact.pages[0].sourceImpact.blocks.some(b => b.id === 'connect')).toBe(true)

      // 2 & 3. Upstream change in unreplaced prose only produces a next-only candidate (no auto-adoption);
      //        before PR merge, building master's pinned lock keeps serving the original version without unmerged text.
      await demoWrite(
        demo.repo,
        'site/en/build-pipeline.md',
        sourceText
          .replace('connect("{{var.cloud.region}}")', 'connect_v2("{{var.cloud.region}}")')
          .replace('Use {{VAR.Cloud.Product}} in {{var.cloud.region}}.', 'Use {{VAR.Cloud.Product}} in {{var.cloud.region}} UNMERGED_UPSTREAM_MARKER.'),
      )
      await demoGit(demo.repo, 'add', '.')
      await demoGit(demo.repo, 'commit', '-qm', 'Upstream edit including unreplaced prose marker')
      const unreplacedEditCommit = await demoGit(demo.repo, 'rev-parse', 'HEAD')

      const beforeLockBytes = readFileSync(join(demo.sharedDocs, 'pages/build-pipeline/lock.yaml'))
      const beforeLock = parseLock(beforeLockBytes.toString('utf8'))
      expect('errors' in beforeLock).toBe(false)
      if (!('errors' in beforeLock)) {
        expect(beforeLock.lock).toEqual({ schema_version: 1, current: baseCommit, next: baseCommit })
      }
      const unreplacedReader = createBuildReader(demo.repo)
      try {
        const unreplacedBuild = async ({ pageId, sharedDocs, observe }: Parameters<NonNullable<Parameters<typeof collectUpdateInputs>[0]['build']>>[0]) => {
          const runtime = createBuildRuntime({
            sharedDocs, reader: unreplacedReader,
            fetcher: new FakeImageFetcher(new Map([[externalImage, imageBytes]])),
            guides: createGuidesSnapshot(demo.dev),
            zdoc: new Map(['guides', 'guides-byoc'].map(manual => [manual, createZdocContentReader({ checkout: demo.dev, manualDirectory: `content/en/${manual === 'guides' ? 'guides' : 'byoc'}` })])),
          })
          return buildPage({ pageId, sharedDocs, reader: unreplacedReader, md2md: new RealMd2md(), runtime, observe })
        }
        const unreplacedImpact = analyzeUpdates(await collectUpdateInputs({
          versions, reader: unreplacedReader, md2md: new RealMd2md(), build: unreplacedBuild,
          pages: [{
            pageId: 'build-pipeline',
            oldNext: { commit: baseCommit, configuration: config },
            current: { commit: baseCommit, configuration: config },
            candidateNext: { commit: unreplacedEditCommit, configuration: config },
          }],
        }))
        expect(unreplacedImpact.pages[0].sourceImpact.outputChanged).toBe(true)
        const decision = discoverPage(unreplacedImpact.input.pages[0], unreplacedImpact.pages[0], { state: 'active', reasons: [] })
        expect(decision.futureEligible).toBe(true)
        expect(decision.proposedNext).toEqual({ current: baseCommit, oldNext: baseCommit, next: unreplacedEditCommit })

        // Candidate build WOULD emit UNMERGED_UPSTREAM_MARKER, whereas master's pinned build MUST NOT!
        expect(unreplacedImpact.input.pages[0].candidateNext.manuals[0].output).toContain('UNMERGED_UPSTREAM_MARKER')
        const unmergedMasterBuild = await unreplacedBuild({ pageId: 'build-pipeline', sharedDocs: config.sharedDocs, observe: () => {} })
        expect('errors' in unmergedMasterBuild).toBe(false)
        if (!('errors' in unmergedMasterBuild)) {
          expect(unmergedMasterBuild.pages[0].mdx).toContain('connect_cloud("eu-west")')
          expect(unmergedMasterBuild.pages[0].mdx).not.toContain('UNMERGED_UPSTREAM_MARKER')
        }
      } finally {
        await unreplacedReader.dispose()
      }

      // 4. Upstream renames or deletes the named block `connect`:
      //    candidate validation FAILS with TRANSFORM_TARGET_NOT_FOUND, while the old pinned version remains valid!
      for (const mutation of ['rename', 'delete'] as const) {
        const mutatedSource = mutation === 'rename'
          ? sourceText.replace('id="connect"', 'id="connect-renamed"').replace('<!-- doc:block:end id="connect" -->', '<!-- doc:block:end id="connect-renamed" -->')
          : sourceText.replace(/<!-- doc:block:start id="connect" -->[\s\S]*?<!-- doc:block:end id="connect" -->/, '')
        await demoWrite(demo.repo, 'site/en/build-pipeline.md', mutatedSource)
        await demoGit(demo.repo, 'add', '.')
        await demoGit(demo.repo, 'commit', '-qm', `Upstream ${mutation} connect block`)
        const brokenCommit = await demoGit(demo.repo, 'rev-parse', 'HEAD')

        const mutationReader = createBuildReader(demo.repo)
        try {
          const mutationBuild = async ({ pageId, sharedDocs, observe }: Parameters<NonNullable<Parameters<typeof collectUpdateInputs>[0]['build']>>[0]) => {
            const runtime = createBuildRuntime({
              sharedDocs, reader: mutationReader,
              fetcher: new FakeImageFetcher(new Map([[externalImage, imageBytes]])),
              guides: createGuidesSnapshot(demo.dev),
              zdoc: new Map(['guides', 'guides-byoc'].map(manual => [manual, createZdocContentReader({ checkout: demo.dev, manualDirectory: `content/en/${manual === 'guides' ? 'guides' : 'byoc'}` })])),
            })
            return buildPage({ pageId, sharedDocs, reader: mutationReader, md2md: new RealMd2md(), runtime, observe })
          }
          const brokenImpact = analyzeUpdates(await collectUpdateInputs({
            versions, reader: mutationReader, md2md: new RealMd2md(), build: mutationBuild,
            pages: [{
              pageId: 'build-pipeline',
              oldNext: { commit: baseCommit, configuration: config },
              current: { commit: baseCommit, configuration: config },
              candidateNext: { commit: brokenCommit, configuration: config },
            }],
          }))
          expect(brokenImpact.pages[0].errors.map(e => e.code)).toContain('TRANSFORM_TARGET_NOT_FOUND')
          // Old pinned commit on master STILL builds cleanly with zero errors!
          const oldStillValid = await mutationBuild({ pageId: 'build-pipeline', sharedDocs: config.sharedDocs, observe: () => {} })
          expect('errors' in oldStillValid).toBe(false)
        } finally {
          await mutationReader.dispose()
        }
      }

      // 5. Retired page (RETIRE-IN-NEXT or deleted record) is no longer updated and its open PR is closed with reason.
      const now = Date.parse('2026-11-05T14:37:00Z')
      const retireOut = join(configRoot, 'out-retired')
      const retireCode = await runUpdate(
        { sharedDocs: demo.sharedDocs, repo: demo.repo, dev: demo.dev, out: retireOut },
        () => {},
        configRoot,
        {
          fetcher: new FakeImageFetcher(new Map([[externalImage, imageBytes]])),
          clock: { kind: 'offline-replay', now },
          lifecycleEvidence: {
            reasons: [],
            generatedAt: new Date(now).toISOString(),
            identity: {},
            completeCensus: true,
            records: [
              activeLifecycleRecord('build-pipeline', 'retire-in-next', 'rec_t05_retired'),
              // shared-target deleted from Feishu table!
            ],
          },
        },
      )
      expect(retireCode).toBe(0)
      const retireReport = JSON.parse(readFileSync(join(retireOut, 'report.json'), 'utf8'))
      expect(retireReport.pages.find((p: any) => p.pageId === 'build-pipeline')).toMatchObject({ status: 'retired', futureEligible: false, proposedNext: null })
      expect(retireReport.pages.find((p: any) => p.pageId === 'shared-target')).toMatchObject({ status: 'retired', futureEligible: false, proposedNext: null })

      const policy: RetirementPolicy = {
        repositoryId: 660446555, repositoryFullName: 'zilliztech/zdoc', baseRef: 'master', writerActorId: 41898282, allowedHeadPrefixes: ['shared-update/'],
      }
      const headSha = 'd'.repeat(40)
      const openPr: OpenUpstreamUpdatePull = {
        number: 205, repositoryId: 660446555, baseRepositoryId: 660446555, headRepositoryId: 660446555,
        baseRef: 'master', headRef: 'shared-update/build-pipeline', head: headSha, state: 'open', draft: true, actorId: 41898282,
        unitKey: guidesUnitKey([{ kind: 'guides-page', group: 'guides', pageId: 'build-pipeline' }]),
        subjects: [{ kind: 'guides-page', group: 'guides', pageId: 'build-pipeline' }],
      }
      const closePlan = planRetiredPullClosures({
        policy,
        pages: [{ pageId: 'build-pipeline', lifecycle: retireReport.pages.find((p: any) => p.pageId === 'build-pipeline').lifecycle }],
        pulls: [openPr],
      })
      expect(closePlan.close).toHaveLength(1)
      let commented = ''
      let closed = false
      const closeOutcome = await closeRetiredUpdatePulls({
        policy,
        plans: closePlan.close,
        api: {
          async getPull() {
            return { number: 205, state: 'open', merged: false, draft: true, base: { ref: 'master', repo: { id: 660446555 } }, head: { ref: 'shared-update/build-pipeline', sha: headSha, repo: { id: 660446555 } }, user: { id: 41898282 } }
          },
          async commentPull(_n, body) { commented = body; return { id: 901 } },
          async closePull() {
            closed = true
            return { number: 205, state: 'closed', merged: false, draft: true, base: { ref: 'master', repo: { id: 660446555 } }, head: { ref: 'shared-update/build-pipeline', sha: headSha, repo: { id: 660446555 } }, user: { id: 41898282 } }
          },
        },
      })
      expect(closeOutcome.closed).toHaveLength(1)
      expect(closed).toBe(true)
      expect(commented).toContain('RETIRE-IN-NEXT')
      expect(commented).toContain('build-pipeline')
    } finally {
      reader.dispose()
    }
  })
})
