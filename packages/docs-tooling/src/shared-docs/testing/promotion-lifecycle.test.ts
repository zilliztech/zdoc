// @vitest-environment node
import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { deflateRawSync } from 'node:zlib'
import { afterEach, expect, it, vi } from 'vitest'
import yaml from 'js-yaml'
import { runBuild } from '../commands/build'
import type { BuiltPage } from '../adapters/build-page'
import { guidesSnapshotPath } from '../adapters/guides-snapshot'
import type { SharedReceipt, SharedRenderTarget } from '../core/handoff/source-state'
import { parseLock } from '../core/lock'
import { initializeEvidence, rawSha256 } from '../adapters/updates/evidence'
import { createRemoteReads, type RemoteTransport } from '../adapters/updates/remote-github'
import { inspectRemoteHistory } from '../adapters/updates/remote-metadata'
import { createScratchTransaction } from '../adapters/updates/transactions'
import { canonicalBytes, digest } from '../core/updates/canonical'
import { guidesUnitKey, type BotRevision, type CandidateSnapshotProof, type UpdateReportEnvelope, type UpdateUnitPlan } from '../core/updates/envelope'
import { encodeRevisionMessage, parseRevisionMessage } from '../core/updates/metadata'
import { encodeSealMessage, type RemotePolicy, type RemoteSealV1 } from '../core/updates/remote'
import { isPromotionRebuildLockMerge, patchNextLock } from '../core/updates/transaction'
import { git as asyncGit, write as asyncWrite } from './build/demo'

const toolingRoot = resolve(import.meta.dirname, '../../../../..')
const launcher = join(toolingRoot, 'scripts/docs-tooling.js')
const require = createRequire(import.meta.url)
const { receiptProjection, renderIdentity } = require('../../lark/sharedPageRenderIdentity.js')
const replaySharedPages = require('../../../../../scripts/docs-workflow/replay-shared-pages.js')
const group = 'shared-docs/guides'
const manifests = 'generated/en/manifests/shared-pages/guides'
const sha256 = (data: string | Buffer) => createHash('sha256').update(data).digest('hex')
const json = (value: unknown) => JSON.stringify(value, null, 2) + '\n'
const imageBytes = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLttAAAAABJRU5ErkJggg==', 'base64')
const imageObject = `shared/${sha256(imageBytes)}.png`
const imageBase = 'https://images.example.invalid'
const images = [{ source: './diagram.png', sha256: sha256(imageBytes), object: imageObject }]

const scratch: string[] = []
const readOnlyRoots: string[] = []
vi.setConfig({ testTimeout: 180_000 })

afterEach(() => {
  for (const root of readOnlyRoots.splice(0)) {
    chmodSync(root, 0o755)
    chmodSync(join(root, 'evidence'), 0o755)
  }
  for (const root of scratch.splice(0)) rmSync(root, { recursive: true, force: true })
})

function git(root: string, ...args: string[]) {
  return execFileSync('git', ['-C', root, ...args], {
    encoding: 'utf8',
    env: { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' },
  })
}

function put(root: string, relPath: string, content: string | Buffer) {
  const file = join(root, relPath)
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, content)
}

function initRepo(root: string, branch = 'master') {
  mkdirSync(root, { recursive: true })
  git(root, 'init', '-q', `--initial-branch=${branch}`)
}

function commit(root: string, message: string) {
  git(root, 'add', '.')
  git(root, '-c', 'user.name=Promotion Test', '-c', 'user.email=promotion-test@example.invalid', 'commit', '-qm', message)
  return git(root, 'rev-parse', 'HEAD').trim()
}

function lockYaml(current: string, next: string) {
  return `schema_version: 1\ncurrent: '${current}'\nnext: '${next}'\n`
}

function pageYaml(id: string) {
  return `schema_version: 1\nsource: {file: site/en/${id}.md}\npublish:\n  - {manual: guides, path: tutorials/${id}}\n  - {manual: guides-byoc, path: tutorials/${id}}\n`
}

function md(page: string, version: string) {
  return [
    '---', `id: ${page}.md`, `title: Lifecycle ${page}`, 'summary: Lifecycle test page', '---', '',
    '## Setup', '', '<!-- doc:block:start id="sample-prose" -->', `Version ${version}. See [setup](#Setup).`,
    '<!-- doc:block:end id="sample-prose" -->', '', '![diagram](./diagram.png)', '',
    '```python', `version = "${version}"`, '```', '',
  ].join('\n')
}

function targetsFor(page: string): SharedRenderTarget[] {
  return ['guides', 'guides-byoc'].map(manual => ({
    manual, path: `tutorials/${page}`, extension: '.mdx', navigation: { sidebar_label: page, sidebar_position: 1 }, channel: 'current',
  }))
}

async function buildFixture(master: string, upstream: string, dev: string, page: string, out: string) {
  let built: readonly BuiltPage[] = []
  let log = ''
  const status = await runBuild({ sharedDocs: join(master, group), repo: upstream, dev, page, out }, text => { log += text }, {
    repositoryRoot: master,
    onBuilt(outputs) { built = outputs },
    fetchContext: { page, targets: targetsFor(page), records: [] },
    fetcher: { async fetch(url) { throw new Error(`Unexpected external image: ${url}`) } },
  })
  expect(status, log).toBe(0)
  return new Map(built.map(output => [output.manual, output.mdx.replaceAll(imageObject, `${imageBase}/${imageObject}`)]))
}

async function promotionFixture(options: { allPromoted?: boolean; secondEligible?: boolean; channelRules?: boolean } = {}) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'wp13-lifecycle-')))
  scratch.push(root)
  const master = join(root, 'master')
  const dev = join(root, 'dev')
  const upstream = join(root, 'upstream')
  initRepo(master, 'master')
  initRepo(dev, 'dev')
  initRepo(upstream, 'v3.0.x')

  const pages = ['first', 'second']
  put(upstream, 'site/en/diagram.png', imageBytes)
  for (const manual of ['guides', 'byoc']) {
    put(dev, `content/en/${manual}/tutorials/other.md`, '---\nslug: /other\ntitle: Other\ntoken: feishu-old-other\n---\n\nHistorical page.\n')
  }
  put(dev, `${manifests}/active.json`, json({ schema_version: 1, pages: [] }))
  put(dev, guidesSnapshotPath, json({ schema_version: 1, records: [], navigation_records: [], table_digests: {} }))
  const devBaseline = commit(dev, 'Pinned Guides baseline')
  const devFiles = git(dev, 'ls-files', 'content/en/guides', 'content/en/byoc', guidesSnapshotPath, manifests)
    .trim().split('\n').map(file => ({ path: file, sha256: sha256(readFileSync(join(dev, file))) }))

  for (const page of pages) put(upstream, `site/en/${page}.md`, md(page, 'A'))
  const a = commit(upstream, 'Upstream A')
  for (const page of pages) put(upstream, `site/en/${page}.md`, md(page, 'B'))
  const b = commit(upstream, 'Upstream B')

  for (const file of ['source.yaml', 'links.yaml', 'presentation/cloud-sdk-tabs.yaml']) {
    put(master, `${group}/${file}`, readFileSync(join(toolingRoot, group, file)))
  }
  for (const file of ['Variables.json', 'product-names.yaml']) {
    put(master, `config/guides/en/${file}`, readFileSync(join(toolingRoot, 'config/guides/en', file)))
  }
  for (const page of pages) {
    put(master, `${group}/pages/${page}/page.yaml`, pageYaml(page))
    const currentPin = options.allPromoted || (page === 'second' && !options.secondEligible) ? b : a
    put(master, `${group}/pages/${page}/lock.yaml`, lockYaml(currentPin, b))
  }
  if (options.channelRules && !options.allPromoted) {
    put(master, `${group}/pages/first/page.yaml`, pageYaml('first') + [
      '', 'transforms:', '  - operation: replace', '    channel: current',
      '    target: {block: sample-prose}', '    content: {file: old.md}',
      '  - operation: replace', '    target: {block: sample-prose}',
      '    content: {file: new.md}', '    channel: next', '',
    ].join('\n'))
    put(master, `${group}/pages/first/old.md`, 'Old prod content.\n')
    put(master, `${group}/pages/first/new.md`, 'Promoted next content.\n')
  }
  const acceptedMaster = commit(master, 'Pinned Guides overlay')
  const overlay = git(master, 'ls-files', group, 'config/guides/en').trim().split('\n').map(file => ({ path: file, sha256: sha256(readFileSync(join(master, file))) }))

  const active = []
  const records = []
  const navigationRecords = []
  for (const page of pages) {
    const built = await buildFixture(master, upstream, dev, page, join(root, `built-${page}`))
    const receiptPath = `${manifests}/${page}.json`
    const recordId = `record-${page}`
    const docLink = `https://github.com/zilliztech/zdoc/tree/master/${group}/pages/${page}`
    const targets = targetsFor(page)
    const navigation = {
      record_id: recordId, table_id: 'fixture-table', table_name: 'Guides replay', placement_type: 'canonical',
      parent_record_ids: [], order: 1, title: page, labels: null, slug: page, targets: ['zilliz.paas', 'zilliz.saas'],
      progress: 'published', doc_token: null, doc_link: docLink, ref_target: null, ref_target_token: null, ref_target_anchor: null,
      source_kind: 'shared-page', shared_page: { group: 'guides', page },
    }
    const outputs = targets.map(target => {
      const file = `content/en/${target.manual === 'guides' ? 'guides' : 'byoc'}/${target.path}.mdx`
      const content = built.get(target.manual)!
      put(dev, file, content)
      return { manual: target.manual, path: file, sha256: sha256(content) }
    })
    const currentPin = options.allPromoted || (page === 'second' && !options.secondEligible) ? b : a
    const sourcePath = `site/en/${page}.md`
    const receipt: SharedReceipt = {
      schema_version: 1, page, token: `shared-${page}`,
      inputs: {
        milvus_docs: {
          repository: 'milvus-io/milvus-docs', current: currentPin, next: b,
          files: [{ path: sourcePath, current: sha256(git(upstream, 'show', `${currentPin}:${sourcePath}`)), next: sha256(git(upstream, 'show', `${b}:${sourcePath}`)) }],
        },
        zdoc: { repository: 'zilliztech/zdoc', commit: acceptedMaster, files: overlay },
        dev: { commit: devBaseline, files: devFiles },
        fetch: {
          navigation: { navigationRecords: [navigation], tableDigests: {} },
          image_base_url: imageBase,
          render_targets: { schema_version: 1, targets: [...targets] },
          active: null,
        },
        tools: { zdoc: acceptedMaster, md2md: '1.3.0' },
        images,
      },
      outputs,
      channel: null,
      notes: [],
    }
    const identity = renderIdentity(receiptProjection(receipt.inputs, page))
    active.push({ page, record: recordId, feishu_token: `wiki-${page}`, feishu_aliases: [`wiki-${page}`], anchors: {}, activated_in: '1' })
    records.push({
      record_id: recordId, table_id: navigation.table_id, table_name: navigation.table_name, placement_type: 'canonical',
      title: page, labels: null, slug: page, doc_link: docLink, source_kind: 'shared-page', shared_page: identity, parent_record_ids: [],
      order: 1, publish_status: 'published', publish_targets: ['Zilliz.PaaS', 'Zilliz.SaaS'], release_channel: 'current',
      doc_token: null, source_file: null, source_hash: null, node_metadata: null, outgoing_tokens: [], output_paths: outputs.map(output => output.path),
    })
    navigationRecords.push({ ...navigation, shared_page: identity })
    put(dev, receiptPath, json(receipt))
  }
  put(dev, `${manifests}/active.json`, json({ schema_version: 1, pages: active }))
  put(dev, guidesSnapshotPath, json({
    schema_version: 1, records, navigation_records: navigationRecords,
    table_digests: { 'fixture-table': sha256(JSON.stringify(navigationRecords)) },
  }))
  const deployed = commit(dev, 'Committed UAT outputs')

  const evidenceRoot = join(root, 'trusted')
  const buildId = 'vdc-jenkins/english-uat/42'
  const release = {
    site: 'en', environment: 'uat', status: 'succeeded', mode: 'rebuild',
    sourceRepository: 'zdoc', sourceSha: deployed,
    finalDeployedDigest: `sha256:${'1'.repeat(64)}`, jenkinsBuildIdentity: buildId,
  }
  put(evidenceRoot, 'evidence/uat-records.json', json([release]))
  put(evidenceRoot, 'evidence/resolved-images.json', json({}))
  put(evidenceRoot, 'evidence/prod-records.json', json([]))
  for (const file of readdirSync(join(evidenceRoot, 'evidence'))) chmodSync(join(evidenceRoot, 'evidence', file), 0o444)
  chmodSync(join(evidenceRoot, 'evidence'), 0o555)
  chmodSync(evidenceRoot, 0o555)
  readOnlyRoots.push(evidenceRoot)

  return {
    root, master, dev, upstream, a, b, acceptedMaster, deployed, buildId, release,
    env: {
      ...process.env,
      VDC_JENKINS_EVIDENCE_ROOT: evidenceRoot,
      VDC_JENKINS_EVIDENCE_PROTECTION: 'kernel-read-only-mount',
    },
  }
}

function buildZip(files: Record<string, Buffer>) {
  const localParts: Buffer[] = []
  const centralParts: Buffer[] = []
  let offset = 0
  for (const [name, raw] of Object.entries(files)) {
    const data = deflateRawSync(raw)
    const nameBytes = Buffer.from(name, 'utf8')
    const local = Buffer.alloc(30 + nameBytes.length)
    local.writeUInt32LE(0x04034b50, 0)
    local.writeUInt16LE(20, 4)
    local.writeUInt16LE(8, 8)
    local.writeUInt32LE(data.length, 18)
    local.writeUInt32LE(raw.length, 22)
    local.writeUInt16LE(nameBytes.length, 26)
    nameBytes.copy(local, 30)
    localParts.push(local, data)

    const central = Buffer.alloc(46 + nameBytes.length)
    central.writeUInt32LE(0x02014b50, 0)
    central.writeUInt16LE(20, 4)
    central.writeUInt16LE(20, 6)
    central.writeUInt16LE(8, 10)
    central.writeUInt32LE(data.length, 20)
    central.writeUInt32LE(raw.length, 24)
    central.writeUInt16LE(nameBytes.length, 28)
    central.writeUInt32LE(offset, 42)
    nameBytes.copy(central, 46)
    centralParts.push(central)
    offset += local.length + data.length
  }
  const centralBuf = Buffer.concat(centralParts)
  const eocd = Buffer.alloc(22)
  eocd.writeUInt32LE(0x06054b50, 0)
  eocd.writeUInt16LE(Object.keys(files).length, 8)
  eocd.writeUInt16LE(Object.keys(files).length, 10)
  eocd.writeUInt32LE(centralBuf.length, 12)
  eocd.writeUInt32LE(offset, 16)
  return Buffer.concat([...localParts, centralBuf, eocd])
}

it('[PROMOTE_PAGE_NOT_FOUND] emits non-error PROMOTE_PAGE_NOT_FOUND notices in CLI reports and workflow run summaries', async () => {
  const f = await promotionFixture()
  const { preparePromotionWorkflow } = await import(pathToFileURL(join(toolingRoot, 'scripts/docs-workflow/shared-guides-promote/prepare.mjs')).href)

  // 1. CLI single-page preview for an unknown page emits PROMOTE_PAGE_NOT_FOUND notice.
  const singleMissingOut = join(f.root, 'cli-single-missing')
  const singleMissing = spawnSync(process.execPath, [
    launcher, 'shared-docs', 'promote-guides',
    '--mode', 'preview', '--uat-build', f.buildId, '--page', 'nonexistent',
    '--repo', f.upstream, '--dev', f.dev, '--out', singleMissingOut,
  ], { cwd: f.master, encoding: 'utf8', env: f.env })
  const singleReport = JSON.parse(readFileSync(join(singleMissingOut, 'promotion-preview.json'), 'utf8'))
  expect(singleReport.notices).toEqual([expect.objectContaining({ code: 'PROMOTE_PAGE_NOT_FOUND', page: 'nonexistent' })])
  expect(singleMissing.stdout).toContain('PROMOTE_PAGE_NOT_FOUND(nonexistent)')

  // 2. CLI prepare for an absent page records PROMOTE_PAGE_NOT_FOUND notice alongside fail-closed pause.
  const multiOut = join(f.root, 'cli-multi-preview')
  const multi = spawnSync(process.execPath, [
    launcher, 'shared-docs', 'promote-guides',
    '--mode', 'preview', '--uat-build', f.buildId,
    '--repo', f.upstream, '--dev', f.dev, '--out', multiOut,
  ], { cwd: f.master, encoding: 'utf8', env: f.env })
  expect(multi.status, multi.stderr || multi.stdout).toBe(0)
  const prepareMissingOut = join(f.root, 'cli-prepare-missing')
  const prepareMissing = spawnSync(process.execPath, [
    launcher, 'shared-docs', 'promote-guides',
    '--mode', 'prepare', '--uat-build', f.buildId,
    '--repo', f.upstream, '--dev', f.dev,
    '--preview', join(multiOut, 'promotion-preview.json'),
    '--pages', 'nonexistent', '--out', prepareMissingOut,
  ], { cwd: f.master, encoding: 'utf8', env: f.env })
  const prepareReport = JSON.parse(readFileSync(join(prepareMissingOut, 'promotion-result.json'), 'utf8'))
  expect(prepareReport.notices).toEqual([expect.objectContaining({ code: 'PROMOTE_PAGE_NOT_FOUND', page: 'nonexistent' })])
  expect(prepareMissing.stdout).toContain('PROMOTE_PAGE_NOT_FOUND(nonexistent)')

  // 3. Workflow prepare treats PROMOTE_PAGE_NOT_FOUND as a non-error summary notice (exitCode 0).
  const onlyMissing = preparePromotionWorkflow({
    workspace: f.master,
    workDir: join(f.root, 'wf-only-missing'),
    upstreamRepo: f.upstream,
    devRepo: f.dev,
    launcherPath: launcher,
    masterSha: f.acceptedMaster,
    env: { ...f.env, UAT_BUILD: f.buildId, PAGES: 'nonexistent', DRY_RUN: 'false' },
  })
  expect(onlyMissing.exitCode).toBe(0)
  expect(onlyMissing.status).toBe('noop')
  expect(onlyMissing.notices).toEqual(expect.arrayContaining([
    expect.objectContaining({ code: 'PROMOTE_PAGE_NOT_FOUND', page: 'nonexistent' }),
  ]))
  expect(onlyMissing.summaryMarkdown).toContain('PROMOTE_PAGE_NOT_FOUND')

  const mixed = preparePromotionWorkflow({
    workspace: f.master,
    workDir: join(f.root, 'wf-mixed-missing'),
    upstreamRepo: f.upstream,
    devRepo: f.dev,
    launcherPath: launcher,
    masterSha: f.acceptedMaster,
    env: { ...f.env, UAT_BUILD: f.buildId, PAGES: 'first,nonexistent', DRY_RUN: 'true' },
  })
  expect(mixed.exitCode).toBe(0)
  expect(mixed.status).toBe('preview-only')
  expect(mixed.notices).toEqual([expect.objectContaining({ code: 'PROMOTE_PAGE_NOT_FOUND', page: 'nonexistent' })])
  expect(mixed.summaryMarkdown).toContain('PROMOTE_PAGE_NOT_FOUND')
})

it('[PROMOTE_NOTHING_TO_DO] emits non-error PROMOTE_NOTHING_TO_DO notices when selected or active pages are already promoted', async () => {
  const f = await promotionFixture({ allPromoted: true })
  const { preparePromotionWorkflow } = await import(pathToFileURL(join(toolingRoot, 'scripts/docs-workflow/shared-guides-promote/prepare.mjs')).href)

  // 1. CLI single-page and multi-page preview emit PROMOTE_NOTHING_TO_DO with exit code 0.
  const singleOut = join(f.root, 'cli-single-nothing')
  const single = spawnSync(process.execPath, [
    launcher, 'shared-docs', 'promote-guides',
    '--mode', 'preview', '--uat-build', f.buildId, '--page', 'first',
    '--repo', f.upstream, '--dev', f.dev, '--out', singleOut,
  ], { cwd: f.master, encoding: 'utf8', env: f.env })
  expect(single.status, single.stderr || single.stdout).toBe(0)
  const singleReport = JSON.parse(readFileSync(join(singleOut, 'promotion-preview.json'), 'utf8'))
  expect(singleReport.comparison.status).toBe('unnecessary')
  expect(singleReport.notices).toEqual([expect.objectContaining({ code: 'PROMOTE_NOTHING_TO_DO', page: 'first' })])
  expect(single.stdout).toContain('PROMOTE_NOTHING_TO_DO(first)')

  const multiOut = join(f.root, 'cli-multi-nothing')
  const multi = spawnSync(process.execPath, [
    launcher, 'shared-docs', 'promote-guides',
    '--mode', 'preview', '--uat-build', f.buildId,
    '--repo', f.upstream, '--dev', f.dev, '--out', multiOut,
  ], { cwd: f.master, encoding: 'utf8', env: f.env })
  expect(multi.status, multi.stderr || multi.stdout).toBe(0)
  const multiReport = JSON.parse(readFileSync(join(multiOut, 'promotion-preview.json'), 'utf8'))
  expect(multiReport.notices).toEqual([expect.objectContaining({ code: 'PROMOTE_NOTHING_TO_DO' })])
  expect(multi.stdout).toContain('PROMOTE_NOTHING_TO_DO')

  // 2. CLI prepare --pages all-eligible succeeds with status empty, no patch, and PROMOTE_NOTHING_TO_DO notice.
  const prepOut = join(f.root, 'cli-prepare-nothing')
  const prep = spawnSync(process.execPath, [
    launcher, 'shared-docs', 'promote-guides',
    '--mode', 'prepare', '--uat-build', f.buildId,
    '--repo', f.upstream, '--dev', f.dev,
    '--preview', join(multiOut, 'promotion-preview.json'),
    '--pages', 'all-eligible', '--out', prepOut,
  ], { cwd: f.master, encoding: 'utf8', env: f.env })
  expect(prep.status, prep.stderr || prep.stdout).toBe(0)
  const prepReport = JSON.parse(readFileSync(join(prepOut, 'promotion-result.json'), 'utf8'))
  expect(prepReport.status).toBe('empty')
  expect(prepReport.notices).toEqual([expect.objectContaining({ code: 'PROMOTE_NOTHING_TO_DO' })])
  expect(existsSync(join(prepOut, 'promotion.patch'))).toBe(false)
  expect(prep.stdout).toContain('PROMOTE_NOTHING_TO_DO')

  // 3. Workflow prepare returns noop with exitCode 0 and lists PROMOTE_NOTHING_TO_DO in summary.
  const wfAll = preparePromotionWorkflow({
    workspace: f.master,
    workDir: join(f.root, 'wf-nothing-all'),
    upstreamRepo: f.upstream,
    devRepo: f.dev,
    launcherPath: launcher,
    masterSha: f.acceptedMaster,
    env: { ...f.env, UAT_BUILD: f.buildId, PAGES: 'all-eligible', DRY_RUN: 'false' },
  })
  expect(wfAll.exitCode).toBe(0)
  expect(wfAll.status).toBe('noop')
  expect(wfAll.notices).toEqual([expect.objectContaining({ code: 'PROMOTE_NOTHING_TO_DO' })])
  expect(wfAll.summaryMarkdown).toContain('PROMOTE_NOTHING_TO_DO')
})

it('resolves a page-only dispatch across both CLI processes and refuses a superseded deployment', async () => {
  const f = await promotionFixture({ secondEligible: true })
  const { preparePromotionWorkflow } = await import(pathToFileURL(join(toolingRoot, 'scripts/docs-workflow/shared-guides-promote/prepare.mjs')).href)
  const run = (drift: boolean) => {
    const wrapper = 'deployment-' + drift + '.cjs'
    put(f.root, wrapper, `
      const assert = require('node:assert/strict')
      const environment = 'shared-guides-uat-en'
      const creator = { id: 1234, type: 'Bot' }
      const payload = ${JSON.stringify(f.release)}
      const api = 'https://api.github.com/repos/zilliztech/zdoc/deployments'
      const changed = ${drift} && process.argv.includes('prepare')
      assert.ok(!process.env.VDC_JENKINS_EVIDENCE_ROOT)
      assert.ok(process.argv.includes('--github-uat'))
      globalThis.fetch = async (url) => {
        if (url === api + '?environment=' + environment + '&per_page=1') {
          return Response.json([{ id: 10, task: 'deploy', environment, original_environment: environment,
            production_environment: false, sha: payload.sourceSha, payload, creator }])
        }
        assert.equal(url, api + '/10/statuses?per_page=1')
        return Response.json([{ id: changed ? 12 : 11, deployment_url: api + '/10', state: 'success', environment, creator }])
      }
      require(${JSON.stringify(launcher)})
    `)
    return preparePromotionWorkflow({
      workspace: f.master, workDir: join(f.root, 'wf-auto-' + drift), upstreamRepo: f.upstream, devRepo: f.dev,
      launcherPath: join(f.root, wrapper), masterSha: f.acceptedMaster,
      env: { ...f.env, GUIDES_UAT_BOT_ID: '1234', PAGES: 'first', DRY_RUN: 'false' },
    })
  }
  const prepared = run(false)
  expect(prepared.status, prepared.summaryMarkdown).toBe('prepared')
  expect(prepared.summaryMarkdown).toContain(f.release.finalDeployedDigest)
  expect(prepared.verification.uat).toMatchObject({ record: f.release, github: { deploymentId: 10, statusId: 11, botId: 1234 } })
  expect(JSON.parse(readFileSync(join(prepared.handoffDir, 'promotion-handoff.json'), 'utf8'))).toMatchObject({
    source: 'github', observation: 'github-deployment', build: f.buildId, selectedPages: ['first'],
  })
  const superseded = run(true)
  expect(superseded.status).toBe('paused')
  expect(superseded.summaryMarkdown).toMatch(/Preview no longer matches/)
  expect(superseded.handoffDir).toBeUndefined()
})

it('[8-1] enforces write-permission gating, read/write privilege split, and single-PR handoff in the Guides promotion workflow', async () => {
  const workflow = yaml.load(readFileSync(join(toolingRoot, '.github/workflows/shared-docs-promote-guides.yml'), 'utf8')) as {
    on: Record<string, { inputs: Record<string, { default: unknown }> }>
    permissions: Record<string, string>
    jobs: Record<string, { permissions: Record<string, string>; if: string }>
  }
  expect(Object.keys(workflow.on)).toEqual(['workflow_dispatch'])
  expect(workflow.on.workflow_dispatch.inputs.dry_run.default).toBe(true)
  expect(workflow.permissions).toEqual({ contents: 'read' })
  expect(workflow.jobs.prepare_promotion.permissions).toEqual({ contents: 'read' })
  expect(workflow.jobs.authenticate_publication.permissions).toEqual({ actions: 'read', contents: 'read' })
  expect(workflow.jobs.open_promotion_pr.permissions).toEqual({ actions: 'read', contents: 'write', 'pull-requests': 'write' })

  const f = await promotionFixture({ secondEligible: true, channelRules: true })
  const { preparePromotionWorkflow } = await import(pathToFileURL(join(toolingRoot, 'scripts/docs-workflow/shared-guides-promote/prepare.mjs')).href)
  const { buildPromotionBranchName, openSinglePromotionPr, validateWriterContext } = await import(
    pathToFileURL(join(toolingRoot, 'scripts/docs-workflow/shared-guides-promote/open-pr.mjs')).href,
  )

  const prepared = preparePromotionWorkflow({
    workspace: f.master,
    workDir: join(f.root, 'wf-handoff'),
    upstreamRepo: f.upstream,
    devRepo: f.dev,
    launcherPath: launcher,
    masterSha: f.acceptedMaster,
    runId: 7001,
    runAttempt: 1,
    actor: 'release-eng',
    env: { ...f.env, UAT_BUILD: f.buildId, PAGES: 'all-eligible', DRY_RUN: 'false' },
  })
  expect(prepared.exitCode).toBe(0)
  expect(prepared.status).toBe('prepared')
  expect(readdirSync(prepared.handoffDir).sort()).toEqual([
    'promotion-handoff.json', 'promotion-preview.json', 'promotion-result.json', 'promotion.patch',
  ])

  const zipBytes = buildZip({
    'promotion-handoff.json': readFileSync(join(prepared.handoffDir, 'promotion-handoff.json')),
    'promotion-preview.json': readFileSync(join(prepared.handoffDir, 'promotion-preview.json')),
    'promotion-result.json': readFileSync(join(prepared.handoffDir, 'promotion-result.json')),
    'promotion.patch': readFileSync(join(prepared.handoffDir, 'promotion.patch')),
  })
  // These independent local fixture repositories stand in for the full
  // history available to the isolated publication job.
  git(f.dev, 'fetch', '--quiet', '--no-tags', f.master, 'HEAD')
  const { verifyPromotionPublication } = await import(
    pathToFileURL(join(toolingRoot, 'scripts/docs-workflow/shared-guides-promote/publication.mjs')).href,
  )
  const artifacts = ['guides-sources-en-601', 'publication-results-fetch-601-1'].map((name, index) => ({
    id: 222 + index, name, bytes: 100, sha256: 'b'.repeat(64),
  }))
  const verify = (kind: 'git' | 'fetch', enCommitSha: string, request = prepared.verification) =>
    verifyPromotionPublication(request, {
      workspace: f.dev, masterSha: f.acceptedMaster,
      authenticate: async () => ({
        kind, enCommitSha, masterSha: f.acceptedMaster, runId: 601, headSha: f.acceptedMaster,
        actorId: 123, event: 'schedule', scanStartMs: Date.now(), artifacts,
      }),
    })
  const publication = await verify('fetch', f.deployed)
  expect(publication.resultSha256).toBe(sha256(readFileSync(join(prepared.handoffDir, 'promotion-result.json'))))
  expect(await verify('git', f.deployed)).toMatchObject({ kind: 'git', enCommitSha: f.deployed })
  const uat = { record: f.release, github: { deploymentId: 10, statusId: 11, botId: 1234 } }
  await expect(verifyPromotionPublication({ ...prepared.verification, uat }, {
    workspace: f.dev, masterSha: f.acceptedMaster,
    authenticate: async () => publication,
    readUat: async () => ({ ...uat, github: { ...uat.github, statusId: 12 } }),
  })).rejects.toThrow(/deployment changed/)
  await expect(verify('git', f.deployed, { ...prepared.verification, pages: [{ page: 'first', receipt: '0'.repeat(64) }] }))
    .rejects.toThrow(/published receipt differs/)
  put(f.dev, 'unrelated.txt', 'Same pins, newer English publication')
  const newer = commit(f.dev, 'New publication with unchanged pins')
  await expect(verify('git', newer, { ...prepared.verification, dev: newer })).rejects.toThrow(/latest authenticated/)
  put(f.dev, 'content/en/byoc/tutorials/first.mdx', 'Different bytes')
  const mismatch = commit(f.dev, 'Wrong BYOC bytes')
  await expect(verify('git', mismatch, { ...prepared.verification, deployed: mismatch, dev: mismatch }))
    .rejects.toThrow(/guides-byoc publication differs/)

  const masterTreeSha = git(f.master, 'rev-parse', 'HEAD^{tree}').trim()
  const expectedBranch = buildPromotionBranchName(f.buildId, prepared.patchSha256)
  const ctx = validateWriterContext({
    GITHUB_ACTIONS: 'true',
    GITHUB_SERVER_URL: 'https://github.com',
    GITHUB_API_URL: 'https://api.github.com',
    GITHUB_REPOSITORY: 'zilliztech/zdoc',
    GITHUB_REPOSITORY_ID: '660446555',
    GITHUB_REF: 'refs/heads/master',
    GITHUB_REF_PROTECTED: 'true',
    GITHUB_EVENT_NAME: 'workflow_dispatch',
    GITHUB_SHA: f.acceptedMaster,
    GITHUB_WORKFLOW_SHA: f.acceptedMaster,
    GITHUB_WORKFLOW_REF: 'zilliztech/zdoc/.github/workflows/shared-docs-promote-guides.yml@refs/heads/master',
    GITHUB_JOB: 'open_promotion_pr',
    GITHUB_RUN_ID: '7001',
    GITHUB_RUN_ATTEMPT: '1',
    GITHUB_ACTOR: 'release-eng',
    PROMOTION_SOURCE: 'uat-evidence',
    PROMOTION_PUBLICATION: JSON.stringify(publication),
    HANDOFF_ARTIFACT_ID: '8001',
    HANDOFF_ARTIFACT_DIGEST: sha256(zipBytes),
    HANDOFF_SHA256: prepared.handoffSha256,
  })

  function mockApi(options: { permission?: string; openPulls?: { number: number; base: { ref: string }; head: { ref: string; repo: { id: number } } }[] } = {}) {
    const mutations: { method: string; path: string; body?: unknown }[] = []
    return {
      mutations,
      async request(apiPath: string, opts: { method?: string; body?: unknown } = {}) {
        const method = opts.method ?? 'GET'
        if (method !== 'GET') mutations.push({ method, path: apiPath, body: opts.body })
        if (apiPath === '/collaborators/release-eng/permission') return { status: 200, data: { permission: options.permission ?? 'write' } }
        if (apiPath === '/actions/runs/7001/attempts/1') {
          return {
            status: 200,
            data: {
              id: 7001, run_attempt: 1, status: 'in_progress', head_sha: f.acceptedMaster, head_branch: 'master', event: 'workflow_dispatch',
              path: '.github/workflows/shared-docs-promote-guides.yml',
              repository: { id: 660446555 }, head_repository: { id: 660446555 },
            },
          }
        }
        if (apiPath === '/actions/runs/7001/attempts/1/jobs?per_page=100') {
          return {
            status: 200,
            data: { total_count: 2, jobs: ['prepare_promotion', 'authenticate_publication'].map(name => ({
              name, run_id: 7001, run_attempt: 1, head_sha: f.acceptedMaster, status: 'completed', conclusion: 'success',
            })) },
          }
        }
        if (apiPath === '/actions/runs/7001/artifacts?per_page=100') {
          return {
            status: 200,
            data: {
              total_count: 1,
              artifacts: [{
                id: 8001, name: 'shared-guides-promotion-handoff-7001-1', expired: false,
                digest: `sha256:${sha256(zipBytes)}`, size_in_bytes: zipBytes.length,
                workflow_run: { id: 7001, head_sha: f.acceptedMaster, head_branch: 'master', repository_id: 660446555, head_repository_id: 660446555 },
              }],
            },
          }
        }
        if (apiPath === '/actions/artifacts/8001/zip') return { status: 200, data: zipBytes }
        if (apiPath.startsWith('/actions/workflows/sync-master-tooling-to-dev.yml/')) return { data: { total_count: 0, workflow_runs: [] } }
        if (apiPath.startsWith('/actions/workflows/fetch-docs.yml/')) return { data: { total_count: 1, workflow_runs: [{
          id: 601, workflow_id: 83360731, run_attempt: 1, actor: { id: 123 }, triggering_actor: { id: 123 }, path: '.github/workflows/fetch-docs.yml', event: 'schedule',
          head_sha: f.acceptedMaster, head_branch: 'master', repository: { id: 660446555 }, head_repository: { id: 660446555 },
          updated_at: '2026-12-01T00:00:00Z', status: 'completed', conclusion: 'success',
        }] } }
        if (apiPath === '/actions/runs/601/artifacts?per_page=100&page=1') return { data: {
          total_count: artifacts.length, artifacts: artifacts.map(item => ({
            id: item.id, name: item.name, size_in_bytes: item.bytes, digest: 'sha256:' + item.sha256,
            expired: false, expires_at: new Date(Date.now() + 86400_000).toISOString(),
            workflow_run: { id: 601, head_sha: f.acceptedMaster, head_branch: 'master', repository_id: 660446555, head_repository_id: 660446555 },
          })),
        } }
        if (apiPath === '/actions/runs/601/attempts/1/jobs?per_page=100&page=1') return { data: { total_count: 1, jobs: [{
          id: 888, run_id: 601, run_attempt: 1, name: 'produce_guides_sources / fetch', status: 'completed', conclusion: 'success',
        }] } }
        if (apiPath === '/git/ref/heads/dev') return { status: 200, data: { object: { sha: f.deployed } } }
        if (apiPath === '/git/ref/heads/master') return { status: 200, data: { object: { sha: f.acceptedMaster } } }
        if (apiPath.startsWith('/pulls?state=open')) return { status: 200, data: options.openPulls ?? [] }
        if (apiPath === `/git/ref/heads/${expectedBranch}`) return { status: 404, data: null }
        if (apiPath === `/git/commits/${f.acceptedMaster}`) return { status: 200, data: { tree: { sha: masterTreeSha } } }
        if (method === 'POST' && apiPath === '/git/trees') return { status: 201, data: { sha: 'e'.repeat(40) } }
        if (method === 'POST' && apiPath === '/git/commits') return { status: 201, data: { sha: 'f'.repeat(40) } }
        if (method === 'POST' && apiPath === '/git/refs') return { status: 201, data: { ref: `refs/heads/${expectedBranch}` } }
        if (method === 'POST' && apiPath === '/pulls') return { status: 201, data: { number: 1901 } }
        throw new Error(`Unexpected request: ${method} ${apiPath}`)
      },
    }
  }

  // Non-write actor is blocked before any mutation.
  const deniedApi = mockApi({ permission: 'read' })
  await expect(openSinglePromotionPr({ api: deniedApi, workspace: f.master, ctx })).rejects.toThrow(/lacks write permission/)
  expect(deniedApi.mutations).toHaveLength(0)

  // Existing open promotion PR pauses cleanly without opening a duplicate PR.
  const openPrApi = mockApi({
    openPulls: [{
      number: 88,
      base: { ref: 'master' },
      head: { ref: 'shared-docs-promote/guides-old-0123456789ab', repo: { id: 660446555 } },
    }],
  })
  const paused = await openSinglePromotionPr({ api: openPrApi, workspace: f.master, ctx })
  expect(paused).toEqual({ status: 'paused', mutationRequested: false, reason: 'OPEN_PROMOTION_PR_88' })
  expect(openPrApi.mutations).toHaveLength(0)

  // Authorized write actor opens ONE single Promotion PR covering both pages for human PR review.
  const liveApi = mockApi({ permission: 'write' })
  const created = await openSinglePromotionPr({ api: liveApi, workspace: f.master, ctx })
  expect(created).toMatchObject({ status: 'created', prNumber: 1901, pages: ['first', 'second'] })
  expect(liveApi.mutations.filter(m => m.path === '/pulls')).toHaveLength(1)
  const treeMutation = liveApi.mutations.find(m => m.path === '/git/trees')!.body as { tree: { path: string; content: string }[] }
  expect(treeMutation.tree.map(entry => entry.path).sort()).toEqual([
    `${group}/pages/first/lock.yaml`,
    `${group}/pages/first/page.yaml`,
    `${group}/pages/second/lock.yaml`,
  ])
  const prBody = (liveApi.mutations.find(m => m.path === '/pulls')!.body as { body: string; base: string }).body
  expect(prBody).toContain(f.buildId)
  expect(prBody).toContain(f.deployed)
  expect(prBody).toContain('`first`')
  expect(prBody).toContain('`second`')
})

it('[8-3] publishes promoted current output with updated receipts and zero NextChannel markers on the next Fetch run after Promotion PR merge', async () => {
  const options = await replaySharedPages.replayFixture(null, { pages: ['sample'], pilot: true })
  scratch.push(options.root)

  // 1. Author valid H2+ headings (no duplicate body H1) at commit A, then advance upstream to commit B,
  //    and lock master at current: A, next: B.
  const sourceFile = 'site/en/sample.md'
  const rawSource = readFileSync(join(options.repo, sourceFile), 'utf8').replace('# Shared example\n\n', '')
  await asyncWrite(options.repo, sourceFile, rawSource)
  await asyncGit(options.repo, 'add', '.')
  await asyncGit(options.repo, 'commit', '--quiet', '-m', 'Upstream revision A')
  const commitA = (await asyncGit(options.repo, 'rev-parse', 'HEAD')).trim()

  await asyncWrite(options.repo, sourceFile, rawSource.replace('Body text.', 'Promoted UAT body B.'))
  await asyncGit(options.repo, 'add', '.')
  await asyncGit(options.repo, 'commit', '--quiet', '-m', 'Upstream revision B')
  const commitB = (await asyncGit(options.repo, 'rev-parse', 'HEAD')).trim()

  await asyncWrite(options.repositoryRoot, `${group}/pages/sample/lock.yaml`, lockYaml(commitA, commitB))
  await asyncGit(options.repositoryRoot, 'add', '.')
  await asyncGit(options.repositoryRoot, 'commit', '--quiet', '-m', 'Pin sample to A -> B')
  options.masterCommit = (await asyncGit(options.repositoryRoot, 'rev-parse', 'HEAD')).trim()

  // 2. Run first Fetch publication (before promotion): publishes dual-channel UAT/Prod output to dev.
  await replaySharedPages.prepare(options)
  await replaySharedPages.regenerate(options)
  await replaySharedPages.assemble(options)
  const prePromotionPublish = await replaySharedPages.publish(options)
  expect(prePromotionPublish.commitShas).toHaveLength(1)
  const uatDeployedSha = options.devCommit

  const preGuides = readFileSync(join(options.baselineRoot, 'content/en/guides/tutorials/manage-data/sample.md'), 'utf8')
  const preByoc = readFileSync(join(options.baselineRoot, 'content/en/byoc/tutorials/manage-data/sample.mdx'), 'utf8')
  for (const content of [preGuides, preByoc]) {
    expect(content).toContain('<NextChannel action="exclude">')
    expect(content).toContain('<NextChannel action="include">')
    expect(content).toContain('Body text.')
    expect(content).toContain('Promoted UAT body B.')
  }
  const preReceipt = JSON.parse(readFileSync(join(options.baselineRoot, `${manifests}/sample.json`), 'utf8'))
  expect(preReceipt.inputs.milvus_docs.current).toBe(commitA)
  expect(preReceipt.inputs.milvus_docs.next).toBe(commitB)

  // 3. Run real promote-guides preview + prepare against the deployed dev commit to generate promotion.patch.
  const evidenceRoot = join(options.root, 'trusted-8-3')
  const buildId = 'vdc-jenkins/english-uat/83'
  const release = {
    site: 'en', environment: 'uat', status: 'succeeded', mode: 'rebuild',
    sourceRepository: 'zdoc', sourceSha: uatDeployedSha,
    finalDeployedDigest: `sha256:${'2'.repeat(64)}`, jenkinsBuildIdentity: buildId,
  }
  put(evidenceRoot, 'evidence/uat-records.json', json([release]))
  put(evidenceRoot, 'evidence/resolved-images.json', json({}))
  put(evidenceRoot, 'evidence/prod-records.json', json([]))
  for (const file of readdirSync(join(evidenceRoot, 'evidence'))) chmodSync(join(evidenceRoot, 'evidence', file), 0o444)
  chmodSync(join(evidenceRoot, 'evidence'), 0o555)
  chmodSync(evidenceRoot, 0o555)
  readOnlyRoots.push(evidenceRoot)
  const uatEnv = {
    ...process.env,
    VDC_JENKINS_EVIDENCE_ROOT: evidenceRoot,
    VDC_JENKINS_EVIDENCE_PROTECTION: 'kernel-read-only-mount',
  }

  const previewDir = join(options.root, 'promote-preview')
  const previewRun = spawnSync(process.execPath, [
    launcher, 'shared-docs', 'promote-guides',
    '--mode', 'preview', '--uat-build', buildId,
    '--repo', options.repo, '--dev', options.baselineRoot, '--out', previewDir,
  ], { cwd: options.repositoryRoot, encoding: 'utf8', env: uatEnv })
  expect(previewRun.status, previewRun.stdout + '\n' + previewRun.stderr).toBe(0)
  const previewJson = JSON.parse(readFileSync(join(previewDir, 'promotion-preview.json'), 'utf8'))
  expect(previewJson.pages, JSON.stringify(previewJson, null, 2)).toEqual([
    expect.objectContaining({ page: 'sample', status: 'eligible' }),
  ])

  const prepareDir = join(options.root, 'promote-prepare')
  const prepareRun = spawnSync(process.execPath, [
    launcher, 'shared-docs', 'promote-guides',
    '--mode', 'prepare', '--uat-build', buildId,
    '--repo', options.repo, '--dev', options.baselineRoot,
    '--preview', join(previewDir, 'promotion-preview.json'),
    '--pages', 'sample', '--out', prepareDir,
  ], { cwd: options.repositoryRoot, encoding: 'utf8', env: uatEnv })
  expect(prepareRun.status, prepareRun.stdout + '\n' + prepareRun.stderr).toBe(0)
  const patchPath = join(prepareDir, 'promotion.patch')
  expect(existsSync(patchPath)).toBe(true)

  // 4. Simulate merging the Promotion PR onto master.
  git(options.repositoryRoot, 'apply', '--check', patchPath)
  git(options.repositoryRoot, 'apply', patchPath)
  const promotedMaster = commit(options.repositoryRoot, 'Merge Promotion PR for sample')
  options.masterCommit = promotedMaster

  // 5. Run the NEXT Fetch publication from promoted master onto dev.
  await replaySharedPages.prepare(options)
  await replaySharedPages.regenerate(options)
  await replaySharedPages.assemble(options)
  const postPromotionPublish = await replaySharedPages.publish(options)
  expect(postPromotionPublish.commitShas).toHaveLength(1)
  expect(options.devCommit).not.toBe(uatDeployedSha)

  // 6. Verify promoted current output & receipt landed on dev with zero NextChannel markers.
  const postGuides = readFileSync(join(options.baselineRoot, 'content/en/guides/tutorials/manage-data/sample.md'), 'utf8')
  const postByoc = readFileSync(join(options.baselineRoot, 'content/en/byoc/tutorials/manage-data/sample.mdx'), 'utf8')
  for (const content of [postGuides, postByoc]) {
    expect(content).toContain('Promoted UAT body B.')
    expect(content).not.toContain('Body text.')
    expect(content).not.toMatch(/NextChannel/)
  }
  const postReceipt = JSON.parse(readFileSync(join(options.baselineRoot, `${manifests}/sample.json`), 'utf8'))
  expect(postReceipt.inputs.milvus_docs.current).toBe(commitB)
  expect(postReceipt.inputs.milvus_docs.next).toBe(commitB)
  expect(postReceipt.inputs.zdoc.commit).toBe(promotedMaster)
  const activeState = JSON.parse(readFileSync(join(options.baselineRoot, `${manifests}/active.json`), 'utf8'))
  expect(activeState.pages.map((entry: { page: string }) => entry.page)).toContain('sample')
})

it('[8-4] rebuilds open upstream-update PRs against the newly promoted master version on the next run while preserving human edits', async () => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'wp13-8-4-')))
  scratch.push(root)
  const repoDir = join(root, 'zdoc')
  initRepo(repoDir, 'master')

  const pinA = '1'.repeat(40)
  const pinB = '2'.repeat(40)
  const pinC = '3'.repeat(40)
  const pinD = '4'.repeat(40)
  const lockPath = `${group}/pages/alpha/lock.yaml`
  const pageConfigPath = `${group}/pages/alpha/page.yaml`
  const cloudContentPath = `${group}/pages/alpha/extra.md`
  const dataPaths = [lockPath, pageConfigPath, cloudContentPath]

  // 1. Baseline master M0: lock.yaml at (current: A, next: B).
  put(repoDir, lockPath, lockYaml(pinA, pinB))
  put(repoDir, pageConfigPath, pageYaml('alpha') + '\ntransforms:\n  - operation: replace\n    channel: current\n    target: {block: intro}\n    content: {file: extra.md}\n')
  put(repoDir, cloudContentPath, 'Original Cloud note.\n')
  const masterM0 = commit(repoDir, 'Master M0 at A -> B')

  // 2. Open upstream-update PR branch H1 from M0:
  //    - Bot commit K1 advances next: B -> C (leaving current: A)
  //    - Human commit H1 edits Cloud content on the open PR branch
  git(repoDir, 'checkout', '-q', '-b', 'open-update-pr', masterM0)
  put(repoDir, lockPath, lockYaml(pinA, pinC))
  commit(repoDir, 'Bot update K1: advance next B -> C')
  put(repoDir, cloudContentPath, 'Human Cloud content edit on open update PR.\n')
  const openPrHead = commit(repoDir, 'Human edit on open update PR')

  // 3. Promotion PR merges on master: M0 -> M1 promotes lock.yaml to (current: B, next: B)
  //    and updates page.yaml (removing channel: current transform).
  git(repoDir, 'checkout', '-q', 'master')
  put(repoDir, lockPath, lockYaml(pinB, pinB))
  put(repoDir, pageConfigPath, pageYaml('alpha'))
  const promotedMasterM1 = commit(repoDir, 'Merge Promotion PR: promote alpha to B')

  // 4. Next WP12 upstream-update run prepares the open PR branch against promoted master M1.
  const evidence = await initializeEvidence({ root: join(root, 'evidence'), repositories: [repoDir], owner: 'wp13-8-4-rebuild' })
  const transaction = await createScratchTransaction({ evidence, gitBinary: '/usr/bin/git' })
  await transaction.importObjects(repoDir, [masterM0, openPrHead, promotedMasterM1])

  const prepared = await transaction.prepareRemote({
    master: promotedMasterM1,
    head: openPrHead,
    donorHeads: [],
    lockPaths: [lockPath],
    dataPaths,
  })
  expect(prepared.prepared.kind).toBe('existing')
  expect(prepared.merges).toHaveLength(1)

  // Verify the merged base P took promoted master's lock (B -> B) & page.yaml while preserving human edits and ancestry.
  const mergedLockBytes = await transaction.blobAt(prepared.prepared.base, lockPath)
  const mergedLock = parseLock(mergedLockBytes.toString('utf8'))
  expect('errors' in mergedLock).toBe(false)
  if (!('errors' in mergedLock)) {
    expect(mergedLock.lock).toEqual({ schema_version: 1, current: pinB, next: pinB })
  }
  expect((await transaction.blobAt(prepared.prepared.base, pageConfigPath)).toString('utf8')).toBe(pageYaml('alpha'))
  expect((await transaction.blobAt(prepared.prepared.base, cloudContentPath)).toString('utf8')).toBe('Human Cloud content edit on open update PR.\n')
  expect(await transaction.isAncestor(openPrHead, prepared.prepared.base)).toBe(true)
  expect(await transaction.isAncestor(promotedMasterM1, prepared.prepared.base)).toBe(true)

  // 5. Build the rebuilt next-only candidate commit K2 from promoted B -> D on top of P.
  const subject = { kind: 'guides-page' as const, group: 'guides' as const, pageId: 'alpha' }
  const beforeLock = { path: lockPath, current: pinB, next: pinB, sha256: rawSha256(mergedLockBytes) }
  const patched = patchNextLock({ subject, before: beforeLock, bytes: mergedLockBytes, target: pinD, mode: '100644' })
  const reportRef = await evidence.writeBlob(canonicalBytes({ kind: 'synthetic-rebuild-report' }))
  const closureRef = await evidence.writeBlob(Buffer.from('synthetic-closure\n'))
  const plan: UpdateUnitPlan = {
    kind: 'shared-update-unit',
    schemaVersion: 1,
    unitKey: guidesUnitKey([subject]),
    subjects: [subject],
    membersSha256: '3'.repeat(64),
    reports: [reportRef],
    nextEdits: [{ subject, before: beforeLock, target: pinD, afterBlob: await evidence.writeBlob(patched.bytes) }],
    disposition: 'candidate',
    holdReasons: [],
    semanticInputSha256: '4'.repeat(64),
  }
  const revision = {
    kind: 'shared-update-revision' as const,
    schemaVersion: 1 as const,
    unitKey: plan.unitKey,
    subjects: plan.subjects,
    parentHead: prepared.prepared.base,
    master: promotedMasterM1,
    dev: promotedMasterM1,
    tools: promotedMasterM1,
    memberSetSha256: plan.membersSha256,
    planSha256: digest('plan', plan),
    previousBotCommit: null,
    lockDeltas: [{ path: lockPath, current: pinB, oldNext: pinB, next: pinD }],
    preservedHumanHeads: [openPrHead],
  }
  const proof = await transaction.createCandidate({
    base: prepared,
    plan,
    revision,
    trustedTools: promotedMasterM1,
    dev: promotedMasterM1,
    toolsetSha256: '5'.repeat(64),
    executableClosure: closureRef,
  })
  const rebuiltLock = parseLock((await transaction.blobAt(proof.candidate, lockPath)).toString('utf8'))
  expect('errors' in rebuiltLock).toBe(false)
  if (!('errors' in rebuiltLock)) {
    expect(rebuiltLock.lock).toEqual({ schema_version: 1, current: pinB, next: pinD })
  }
  expect((await transaction.blobAt(proof.candidate, cloudContentPath)).toString('utf8')).toBe('Human Cloud content edit on open update PR.\n')
  expect(parseRevisionMessage((await transaction.commit(proof.candidate)).message)).toEqual(revision)
  expect(parseRevisionMessage(Buffer.from(encodeRevisionMessage(revision).commitMessage))?.master).toBe(promotedMasterM1)
  expect(await transaction.isAncestor(openPrHead, proof.candidate)).toBe(true)
  expect(await transaction.isAncestor(promotedMasterM1, proof.candidate)).toBe(true)

  // 6. Fail-closed negative checks: non-promotion dual lock changes and lock mode drift MUST hold with BOTH_SIDES_LOCK_CHANGED.
  git(repoDir, 'checkout', '-q', '-b', 'conflicting-master', masterM0)
  put(repoDir, lockPath, lockYaml(pinA, pinD))
  const conflictingMaster = commit(repoDir, 'Non-promotion master next change A -> D')
  const negEvidence = await initializeEvidence({ root: join(root, 'neg-evidence'), repositories: [repoDir], owner: 'wp13-8-4-neg' })
  const negTx = await createScratchTransaction({ evidence: negEvidence, gitBinary: '/usr/bin/git' })
  await negTx.importObjects(repoDir, [masterM0, openPrHead, conflictingMaster])
  await expect(negTx.prepareRemote({
    master: conflictingMaster,
    head: openPrHead,
    donorHeads: [],
    lockPaths: [lockPath],
    dataPaths,
  })).rejects.toThrow('BOTH_SIDES_LOCK_CHANGED')

  git(repoDir, 'checkout', '-q', '-b', 'mode-drift-master', masterM0)
  put(repoDir, lockPath, lockYaml(pinB, pinB))
  chmodSync(join(repoDir, lockPath), 0o755)
  const modeDriftMaster = commit(repoDir, 'Promotion master with lock mode drift 100644 -> 100755')
  const modeEvidence = await initializeEvidence({ root: join(root, 'mode-evidence'), repositories: [repoDir], owner: 'wp13-8-4-mode' })
  const modeTx = await createScratchTransaction({ evidence: modeEvidence, gitBinary: '/usr/bin/git' })
  await modeTx.importObjects(repoDir, [masterM0, openPrHead, modeDriftMaster])
  await expect(modeTx.prepareRemote({
    master: modeDriftMaster,
    head: openPrHead,
    donorHeads: [],
    lockPaths: [lockPath],
    dataPaths,
  })).rejects.toThrow('BOTH_SIDES_LOCK_CHANGED')

  expect(isPromotionRebuildLockMerge(
    Buffer.from(lockYaml(pinA, pinB)),
    Buffer.from(lockYaml(pinA, pinC)),
    Buffer.from(lockYaml(pinB, pinB)),
  )).toBe(true)
  expect(isPromotionRebuildLockMerge(
    Buffer.from(lockYaml(pinA, pinB)),
    Buffer.from(lockYaml(pinA, pinC)),
    Buffer.from(lockYaml(pinA, pinD)),
  )).toBe(false)
  expect(isPromotionRebuildLockMerge(
    Buffer.from(lockYaml(pinA, pinB)),
    Buffer.from(lockYaml(pinB, pinC)),
    Buffer.from(lockYaml(pinB, pinB)),
  )).toBe(false)
})

it('inspectRemoteHistory verifies promotion-rebuild merge commits and holds on non-promotion overlap or lock mode drift', async () => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'wp13-remote-meta-')))
  scratch.push(root)
  const repository = join(root, 'repo.git')
  execFileSync('/usr/bin/git', ['init', '--bare', '--quiet', repository])
  const bareGit = (args: string[], input?: Uint8Array) => execFileSync('/usr/bin/git', ['--no-replace-objects', '-C', repository, ...args], {
    input,
    env: { PATH: '/usr/bin:/bin', GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null', GIT_NO_LAZY_FETCH: '1', GIT_TERMINAL_PROMPT: '0' },
    maxBuffer: 4 * 1024 * 1024,
  })
  const hashObj = (type: string, bytes: Uint8Array) => bareGit(['hash-object', '--literally', '-w', '-t', type, '--stdin'], bytes).toString().trim()
  type Files = Record<string, { mode: string; oid: string }>
  const buildTree = (files: Files) => {
    const subtree = (prefix: string): string => {
      const names = new Map<string, { directory: boolean; entry?: { mode: string; oid: string } }>()
      for (const [p, entry] of Object.entries(files)) {
        if (!p.startsWith(prefix)) continue
        const suffix = p.slice(prefix.length)
        const slash = suffix.indexOf('/')
        const name = slash < 0 ? suffix : suffix.slice(0, slash)
        names.set(name, { directory: slash >= 0, entry })
      }
      const entries = [...names]
        .sort(([a, x], [b, y]) => Buffer.compare(Buffer.from(a + (x.directory ? '/' : '')), Buffer.from(b + (y.directory ? '/' : ''))))
        .map(([name, value]) => Buffer.concat([
          Buffer.from((value.directory ? '40000' : value.entry!.mode) + ' ' + name + '\0'),
          Buffer.from(value.directory ? subtree(prefix + name + '/') : value.entry!.oid, 'hex'),
        ]))
      return hashObj('tree', Buffer.concat(entries))
    }
    return subtree('')
  }
  const identity = 'Shared update local <shared-update-local@localhost>'
  const known = new Map<string, { tree: string; parents: string[]; raw: Buffer; time: number }>()
  const makeCommit = (files: Files, parents: string[] = [], message = 'data\n', signed = false) => {
    const oidTree = buildTree(files)
    const timestamp = Math.max(0, ...parents.map(p => known.get(p)!.time)) + 1
    const payload = Buffer.from(`tree ${oidTree}\n${parents.map(p => 'parent ' + p + '\n').join('')}author ${identity} ${timestamp} +0000\ncommitter ${identity} ${timestamp} +0000\n\n${message}`)
    const signature = '-----BEGIN PGP SIGNATURE-----\nsynthetic\n-----END PGP SIGNATURE-----\n'
    const raw = signed ? Buffer.from(payload.toString().replace('\n\n', '\ngpgsig ' + signature.trimEnd().split('\n').join('\n ') + '\n\n')) : payload
    const oid = hashObj('commit', raw)
    known.set(oid, { tree: oidTree, parents, raw, time: timestamp })
    return { oid, payload, signature }
  }
  const zipMap = (files: Map<string, Uint8Array>) => {
    const chunks: Buffer[] = []
    const entries: Buffer[] = []
    let offset = 0
    for (const [name, data] of files) {
      const bytes = Buffer.from(data)
      const nameBytes = Buffer.from(name)
      let crc = 0xffffffff
      for (const byte of bytes) {
        crc ^= byte
        for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0)
      }
      crc = (crc ^ 0xffffffff) >>> 0
      const local = Buffer.alloc(30)
      const central = Buffer.alloc(46)
      local.writeUInt32LE(0x04034b50)
      local.writeUInt32LE(crc, 14)
      local.writeUInt32LE(bytes.length, 18)
      local.writeUInt32LE(bytes.length, 22)
      local.writeUInt16LE(nameBytes.length, 26)
      central.writeUInt32LE(0x02014b50)
      central.writeUInt32LE(crc, 16)
      central.writeUInt32LE(bytes.length, 20)
      central.writeUInt32LE(bytes.length, 24)
      central.writeUInt16LE(nameBytes.length, 28)
      central.writeUInt32LE(offset, 42)
      chunks.push(local, nameBytes, bytes)
      entries.push(central, nameBytes)
      offset += 30 + nameBytes.length + bytes.length
    }
    const directory = Buffer.concat(entries)
    const end = Buffer.alloc(22)
    end.writeUInt32LE(0x06054b50)
    end.writeUInt16LE(files.size, 8)
    end.writeUInt16LE(files.size, 10)
    end.writeUInt32LE(directory.length, 12)
    end.writeUInt32LE(offset, 16)
    return Buffer.concat([...chunks, directory, end])
  }

  const pinA = 'a'.repeat(40)
  const pinB = 'b'.repeat(40)
  const pinC = 'c'.repeat(40)
  const pinD = 'd'.repeat(40)
  const pinE = 'e'.repeat(40)
  const hash = 'c'.repeat(64)
  const lockPath = `${group}/pages/alpha/lock.yaml`
  const subject = { kind: 'guides-page' as const, group: 'guides' as const, pageId: 'alpha' }
  const blobRef = (bytes: Uint8Array) => ({ path: 'blobs/' + rawSha256(bytes), sha256: rawSha256(bytes), bytes: bytes.length })
  const workflow = Buffer.from('reviewed fixture-only isolated producer v1\n')
  const policy: RemotePolicy = {
    host: 'github.com', repositoryId: 100, repositoryFullName: 'example/zdoc', baseRef: 'master', writerActorId: 27,
    sealIdentity: { scheme: 'github-app-author-v1', platformSignerActorId: 99 }, allowedHeadPrefixes: ['shared-update/'],
    checkAppId: 9, checkName: 'exact', producerArtifactName: 'producer', validatorArtifactName: 'validation',
    producer: { actorId: 7, workflowId: 8, workflowPath: '.github/workflows/producer.yml', workflowDefinitionSha256: rawSha256(workflow), event: 'workflow_dispatch' },
    validator: { actorId: 17, workflowId: 18, workflowPath: '.github/workflows/validate.yml', workflowDefinitionSha256: hash, event: 'workflow_dispatch' },
  }
  const member = { manualId: 'guides', logicalId: 'alpha', origin: 'upstream' as const, token: 'shared-alpha', outputPath: 'content/en/guides/alpha.mdx', current: true, next: true }
  const emptyRef = blobRef(Buffer.alloc(0))
  const material = { entries: [{ path: 'data/input.md', sha256: hash, bytes: 0 }] }

  const m0Lock = Buffer.from(`schema_version: 1\ncurrent: ${pinA}\nnext: ${pinB}\n`)
  const m0Files: Files = { [lockPath]: { mode: '100644', oid: hashObj('blob', m0Lock) } }
  const m0 = makeCommit(m0Files, [], 'M0\n')

  const records = new Map<string, { s: ReturnType<typeof makeCommit>; seal: RemoteSealV1; members: Map<string, Uint8Array> }>()
  const definitions = [{ tools: m0.oid, ...policy.producer, protocol: 'shared-update-producer-v1' as const }]

  function addBotRevision(opts: {
    parent: string
    baseFiles: Files
    master: string
    currentPin: string
    oldNext: string
    targetNext: string
    previous?: string
    preservedHeads?: string[]
    merges?: { commit: string; mergeBase: string }[]
  }) {
    const runId = 30 + records.size
    if (!definitions.some(def => def.tools === opts.master)) {
      definitions.push({ tools: opts.master, ...policy.producer, protocol: 'shared-update-producer-v1' })
    }
    const beforeBytes = bareGit(['cat-file', 'blob', opts.baseFiles[lockPath].oid])
    const afterBytes = Buffer.from(`schema_version: 1\ncurrent: ${opts.currentPin}\nnext: ${opts.targetNext}\n`)
    const afterBlob = blobRef(afterBytes)
    const semantic = {
      kind: 'shared-update-semantic' as const, schemaVersion: 1 as const, subject,
      source: { repository: 'source', directory: 'pages/alpha', track: 'main' }, config: material,
      lockSchema: { version: 1 as const, path: lockPath },
      upstream: { current: material, oldNext: material, target: material },
      images: [], members: [member], registry: null,
      authority: { provider: 'guides-retained-source' as const, state: 'eligible-to-propose' as const, reasons: [], policySha256: hash },
      providerPolicySha256: hash, toolsetSha256: hash,
    }
    const report: UpdateReportEnvelope = {
      kind: 'shared-update', schemaVersion: 1, subject,
      pins: {
        master: opts.master, dev: opts.master, trustedTools: opts.master, configSnapshot: opts.parent,
        configTreeOid: known.get(opts.parent)!.tree, relevantConfigSha256: hash, comparisonConfig: null,
        toolsetSha256: hash, registrySha256: hash,
        source: { repository: 'source', track: 'main', observedTrackHead: opts.targetNext, current: opts.currentPin, oldNext: opts.oldNext, target: opts.targetNext },
      },
      authority: { provider: 'guides-retained-source', subject, evidence: [emptyRef], updateState: 'eligible-to-propose', reasons: [] },
      members: [member], memberSetSha256: digest('members', [member]),
      axes: [
        { axis: 'old-next-to-target', sourceChanged: true, outputChanged: true, contentStatus: 'valid', added: [], removed: [], renameCandidates: [] },
        { axis: 'current-to-candidate-next', sourceChanged: true, outputChanged: true, contentStatus: 'valid', added: [], removed: [], renameCandidates: [] },
      ],
      configurationChanges: [], detail: { kind: 'guides-impact-v1', file: emptyRef }, diagnostics: [],
      semanticProjection: semantic, semanticInputSha256: digest('semantic', semantic),
    }
    const reportBytes = canonicalBytes(report)
    const plan: UpdateUnitPlan = {
      kind: 'shared-update-unit', schemaVersion: 1, unitKey: guidesUnitKey([subject]), subjects: [subject],
      membersSha256: digest('unit-members', [{ subject, memberSetSha256: report.memberSetSha256 }]),
      reports: [blobRef(reportBytes)],
      nextEdits: [{ subject, before: { path: lockPath, sha256: rawSha256(beforeBytes), current: opts.currentPin, next: opts.oldNext }, target: opts.targetNext, afterBlob }],
      disposition: 'candidate', holdReasons: [],
      semanticInputSha256: digest('unit-semantic', [{ subject, semanticInputSha256: report.semanticInputSha256 }]),
    }
    const heads = opts.preservedHeads ?? []
    const prev = opts.previous ? records.get(opts.previous) : undefined
    const revision: BotRevision = {
      kind: 'shared-update-revision', schemaVersion: 1, unitKey: plan.unitKey, subjects: [subject],
      parentHead: opts.parent, master: opts.master, dev: opts.master, tools: opts.master,
      memberSetSha256: plan.membersSha256, planSha256: digest('plan', plan),
      previousBotCommit: prev?.seal.candidate ?? null,
      lockDeltas: [{ path: lockPath, current: opts.currentPin, oldNext: opts.oldNext, next: opts.targetNext }],
      preservedHumanHeads: heads,
    }
    const nextFiles: Files = { ...opts.baseFiles, [lockPath]: { mode: opts.baseFiles[lockPath].mode, oid: hashObj('blob', afterBytes) } }
    const k = makeCommit(nextFiles, [opts.parent], encodeRevisionMessage(revision).commitMessage)
    const rawDiff = (a: string, b: string) => bareGit(['diff-tree', '--raw', '-r', '-z', '--no-abbrev', '--no-color', '--no-renames', '--no-ext-diff', '--no-commit-id', a, b])
    const patch = rawDiff(opts.parent, k.oid)
    const extra = new Map<string, Uint8Array>()
    const retain = (bytes: Uint8Array) => { const ref = blobRef(bytes); extra.set('evidence/' + ref.sha256, bytes); return ref }
    const mergeRows = (opts.merges ?? []).map(m => ({ commit: m.commit, parents: known.get(m.commit)!.parents, mergeBase: m.mergeBase, tree: known.get(m.commit)!.tree, diff: retain(rawDiff(known.get(m.commit)!.parents[0], m.commit)) }))
    const prepared: CandidateSnapshotProof['prepared'] = heads.length
      ? { kind: 'existing', master: opts.master, humanHead: heads[0], base: opts.parent, tree: known.get(opts.parent)!.tree, mergeEvidence: retain(canonicalBytes(mergeRows)), preservationEvidence: retain(canonicalBytes({ base: opts.parent, heads, diff: retain(rawDiff(heads[0], opts.parent)) })) }
      : { kind: 'new', master: opts.master, base: opts.parent, tree: known.get(opts.parent)!.tree }
    const proof: CandidateSnapshotProof = {
      prepared, candidate: k.oid, candidateTree: known.get(k.oid)!.tree, patch: blobRef(patch),
      preservedHumanHeads: heads, trustedToolsetSha256: hash,
      executableClosure: { path: 'historical/closure.json', sha256: hash, bytes: 23 * 1024 * 1024 },
      nextEdits: plan.nextEdits,
    }
    const seal: RemoteSealV1 = {
      kind: 'shared-update-seal', schemaVersion: 1, repositoryId: 100, transactionId: hash,
      unitKey: plan.unitKey, planSha256: digest('plan', plan), proofSha256: rawSha256(canonicalBytes(proof)),
      master: opts.master, dev: opts.master, preparedBase: opts.parent, candidate: k.oid, candidateTree: known.get(k.oid)!.tree,
      previousSeal: prev?.s.oid ?? null, preservedHumanHeads: heads, runId, runAttempt: 1,
    }
    const s = makeCommit(nextFiles, [k.oid], encodeSealMessage(seal), true)
    const bundle = new Map<string, Uint8Array>([
      ['plan.json', canonicalBytes(plan)],
      ['proof.json', canonicalBytes(proof)],
      ['patch.raw', patch],
      [`reports/${rawSha256(reportBytes)}.json`, reportBytes],
      [`locks/${afterBlob.sha256}.yaml`, afterBytes],
      ...extra,
    ])
    bundle.set('provenance.json', canonicalBytes({
      kind: 'shared-update-producer', schemaVersion: 1,
      ...Object.fromEntries(Object.entries(seal).filter(([key]) => !['kind', 'schemaVersion'].includes(key))),
      seal: s.oid, requestId: `fixture-${runId}`, tools: opts.master, workflowDefinitionSha256: policy.producer.workflowDefinitionSha256,
      members: [...bundle].map(([name, bytes]) => ({ name, sha256: rawSha256(bytes), bytes: bytes.length })),
    }))
    records.set(s.oid, { s, seal, members: bundle })
    return { s, k, seal, files: nextFiles }
  }

  const evidence = await initializeEvidence({ root: join(root, 'evidence'), repositories: [repository], owner: 'wp13-remote-meta' })
  const transport: RemoteTransport = async request => {
    const url = new URL(request.path, 'https://api.github.com')
    const part = url.pathname.replace('/repos/example/zdoc', '')
    const runMatch = /\/actions\/(?:runs|artifacts)\/(\d+)/.exec(part)
    const id = runMatch ? Number(runMatch[1]) : 30
    const record = [...records.values()].find(r => r.seal.runId === id) ?? [...records.values()][0]
    const runId = record.seal.runId
    const recordMaster = record.seal.master
    const archive = zipMap(record.members)
    const artifact = { id: runId, name: 'producer', expired: false, size_in_bytes: archive.length, digest: 'sha256:' + rawSha256(archive), workflow_run: { id: runId, repository_id: 100, head_repository_id: 100, head_sha: recordMaster, head_branch: 'master' } }
    let value: unknown
    if (part === '') value = { id: 100, full_name: 'example/zdoc' }
    else if (part === `/actions/runs/${runId}/attempts/1`) value = { id: runId, run_attempt: 1, repository: { id: 100 }, head_repository: { id: 100 }, head_sha: recordMaster, actor: { id: 7 }, event: 'workflow_dispatch', workflow_id: 8, path: policy.producer.workflowPath, status: 'completed', conclusion: 'success', check_suite_id: 50 }
    else if (part === '/actions/workflows/8') value = { id: 8, path: policy.producer.workflowPath }
    else if (part === '/contents/' + policy.producer.workflowPath) value = { type: 'file', path: policy.producer.workflowPath, encoding: 'base64', content: workflow.toString('base64') }
    else if (part === `/actions/runs/${runId}/artifacts`) value = { total_count: 1, artifacts: [artifact] }
    else if (part === `/actions/artifacts/${runId}`) value = artifact
    else if (part === `/actions/artifacts/${runId}/zip`) value = archive
    else if (part.startsWith('/commits/')) {
      const oid = part.slice(9)
      const entry = known.get(oid)!
      const signed = records.get(oid)!.s
      value = { sha: oid, author: { id: 27 }, committer: { id: 99 }, parents: entry.parents.map(sha => ({ sha })), commit: { tree: { sha: entry.tree }, verification: { verified: true, reason: 'valid', payload: signed.payload.toString(), signature: signed.signature } } }
    } else if (url.pathname === '/graphql') {
      const body = JSON.parse(Buffer.from(request.body!).toString())
      const oid = body.variables.oid
      const signed = records.get(oid)!.s
      value = { data: { repository: { databaseId: 100, object: { oid, author: { user: { databaseId: 27 } }, committer: { user: null }, signature: { isValid: true, state: 'VALID', wasSignedByGitHub: true, signer: { databaseId: 99 }, payload: signed.payload.toString(), signature: signed.signature } } } } }
    }
    return { status: value === undefined ? 404 : 200, headers: {}, body: value instanceof Uint8Array ? value : canonicalBytes(value ?? null) }
  }
  const reads = () => createRemoteReads({ policy, evidence, transport, approvedProducers: definitions })
  const objects = { read: async (oid: string, type: 'commit' | 'tree' | 'blob') => bareGit(['cat-file', type, oid]) }

  // 1. Initial bot revision S1 on M0 (A -> C), followed by human edit H1.
  const rev1 = addBotRevision({ parent: m0.oid, baseFiles: m0Files, master: m0.oid, currentPin: pinA, oldNext: pinB, targetNext: pinC })
  const humanFiles: Files = { ...rev1.files, 'content/en/guides/human.md': { mode: '100644', oid: hashObj('blob', Buffer.from('human edit\n')) } }
  const h1 = makeCommit(humanFiles, [rev1.s.oid], 'Human edit H1\n')

  // 2. Valid promotion-rebuild merge commit P = [H1, M1] (M1 promotes lock A->B to B->B, mode 100644).
  const m1PromotedFiles: Files = { [lockPath]: { mode: '100644', oid: hashObj('blob', Buffer.from(`schema_version: 1\ncurrent: ${pinB}\nnext: ${pinB}\n`)) } }
  const m1 = makeCommit(m1PromotedFiles, [m0.oid], 'Promote alpha to B\n')
  const pFiles: Files = { ...humanFiles, [lockPath]: m1PromotedFiles[lockPath] }
  const p = makeCommit(pFiles, [h1.oid, m1.oid], `Prepare shared update base\n\n${h1.oid}\n${m1.oid}\n`)
  const rev2 = addBotRevision({
    parent: p.oid, baseFiles: pFiles, master: m1.oid,
    currentPin: pinB, oldNext: pinB, targetNext: pinD,
    previous: rev1.s.oid, preservedHeads: [h1.oid], merges: [{ commit: p.oid, mergeBase: m0.oid }],
  })
  const verified = await inspectRemoteHistory({ head: rev2.s.oid, master: m1.oid, donorHeads: [], policy }, reads(), objects)
  expect(verified, JSON.stringify(verified)).toMatchObject({ status: 'verified' })

  // 3. Reject non-promotion dual lock overlap (M1_bad changes next A->D instead of promoting current to B).
  const m1BadFiles: Files = { [lockPath]: { mode: '100644', oid: hashObj('blob', Buffer.from(`schema_version: 1\ncurrent: ${pinA}\nnext: ${pinD}\n`)) } }
  const m1Bad = makeCommit(m1BadFiles, [m0.oid], 'Non-promotion master change\n')
  const pBadFiles: Files = { ...humanFiles, [lockPath]: m1BadFiles[lockPath] }
  const pBad = makeCommit(pBadFiles, [h1.oid, m1Bad.oid], `Prepare shared update base\n\n${h1.oid}\n${m1Bad.oid}\n`)
  const revBad = addBotRevision({
    parent: pBad.oid, baseFiles: pBadFiles, master: m1Bad.oid,
    currentPin: pinA, oldNext: pinD, targetNext: pinE,
    previous: rev1.s.oid, preservedHeads: [h1.oid], merges: [{ commit: pBad.oid, mergeBase: m0.oid }],
  })
  const heldOverlap = await inspectRemoteHistory({ head: revBad.s.oid, master: m1Bad.oid, donorHeads: [], policy }, reads(), objects)
  expect(heldOverlap).toMatchObject({ status: 'hold', reasons: expect.arrayContaining(['MERGE_OVERLAP']) })

  // 4. Reject promotion lock overlap with mode drift (100644 -> 100755 on promoted master).
  const m1ModeFiles: Files = { [lockPath]: { mode: '100755', oid: hashObj('blob', Buffer.from(`schema_version: 1\ncurrent: ${pinB}\nnext: ${pinB}\n`)) } }
  const m1Mode = makeCommit(m1ModeFiles, [m0.oid], 'Promotion master with mode drift\n')
  const pModeFiles: Files = { ...humanFiles, [lockPath]: m1ModeFiles[lockPath] }
  const pMode = makeCommit(pModeFiles, [h1.oid, m1Mode.oid], `Prepare shared update base\n\n${h1.oid}\n${m1Mode.oid}\n`)
  const revMode = addBotRevision({
    parent: pMode.oid, baseFiles: pModeFiles, master: m1Mode.oid,
    currentPin: pinB, oldNext: pinB, targetNext: pinD,
    previous: rev1.s.oid, preservedHeads: [h1.oid], merges: [{ commit: pMode.oid, mergeBase: m0.oid }],
  })
  const heldMode = await inspectRemoteHistory({ head: revMode.s.oid, master: m1Mode.oid, donorHeads: [], policy }, reads(), objects)
  expect(heldMode).toMatchObject({ status: 'hold', reasons: expect.arrayContaining(['MERGE_OVERLAP']) })
})
