// @vitest-environment node
import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { afterEach, expect, it, vi } from 'vitest'
import { runBuild } from '../commands/build'
import type { BuiltPage } from '../adapters/build-page'
import { guidesSnapshotPath } from '../adapters/guides-snapshot'
import type { SharedReceipt, SharedRenderTarget } from '../core/handoff/source-state'

const toolingRoot = resolve(import.meta.dirname, '../../../../..')
const launcher = join(toolingRoot, 'scripts/docs-tooling.js')
const require = createRequire(import.meta.url)
const { receiptProjection, renderIdentity } = require('../../lark/sharedPageRenderIdentity.js')
const group = 'shared-docs/guides'
const manifests = 'generated/en/manifests/shared-pages/guides'
const sha256 = (data: string | Buffer) => createHash('sha256').update(data).digest('hex')
const json = (value: unknown) => JSON.stringify(value, null, 2) + '\n'
const scratch: string[] = []
const readOnlyEvidence: string[] = []
vi.setConfig({ testTimeout: 60_000 })
const imageBytes = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLttAAAAABJRU5ErkJggg==', 'base64')
const imageObject = `shared/${sha256(imageBytes)}.png`
const imageBase = 'https://images.example.invalid'
const publishedImageBase = 'https://zdoc-images.s3.us-west-2.amazonaws.com'
const externalImage = 'https://upstream.example.invalid/diagram.png'
const images = [{ source: './diagram.png', sha256: sha256(imageBytes), object: imageObject }]

afterEach(() => {
  for (const root of readOnlyEvidence.splice(0)) {
    chmodSync(root, 0o755)
    chmodSync(join(root, 'evidence'), 0o755)
  }
  for (const root of scratch.splice(0)) rmSync(root, { recursive: true, force: true })
})

function git(root: string, ...args: string[]) {
  return execFileSync('git', ['-C', root, ...args], { encoding: 'utf8' })
}
function put(root: string, path: string, content: string | Buffer) {
  const file = join(root, path)
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, content)
}
function init(root: string) {
  mkdirSync(root)
  git(root, 'init', '-q')
  git(root, 'config', 'user.name', 'Replay')
  git(root, 'config', 'user.email', 'replay@example.invalid')
}
function commit(root: string, message: string) {
  git(root, 'add', '.')
  git(root, '-c', 'user.name=Replay', '-c', 'user.email=replay@example.invalid', 'commit', '-qm', message)
  return git(root, 'rev-parse', 'HEAD').trim()
}
function lock(a: string, b: string) { return `schema_version: 1\ncurrent: '${a}' # reviewed pin\nnext:    ${b}\n` }
function pageYaml(id: string) {
  return `schema_version: 1\nsource: {file: site/en/${id}.md}\npublish:\n  - {manual: guides, path: tutorials/${id}}\n  - {manual: guides-byoc, path: tutorials/${id}}\n`
}
function md(page: string, version: string, href?: string) {
  return [
    '---', `id: ${page}.md`, `title: Replay ${page}`, 'summary: Test page', '---', '',
    '## Setup', '', '<!-- doc:block:start id="sample-prose" -->', `Version ${version}. See [setup](#Setup).`,
    '<!-- doc:block:end id="sample-prose" -->', '', ...(href ? [`[Related page](${href})`, ''] : []), '![diagram](./diagram.png)', '',
    '```python', `version = "${version}"`, '```', '',
  ].join('\n')
}

function targetsFor(page: string): SharedRenderTarget[] {
  return ['guides', 'guides-byoc'].map(manual => ({
    manual, path: `tutorials/${page}`, extension: '.mdx', navigation: { sidebar_label: page, sidebar_position: 1 }, channel: 'current',
  }))
}

async function buildFixture(master: string, upstream: string, dev: string, page: string, out: string, targets: SharedRenderTarget[] = targetsFor(page), external = false) {
  let built: readonly BuiltPage[] = []
  let log = ''
  const status = await runBuild({ sharedDocs: join(master, group), repo: upstream, dev, page, out }, text => { log += text }, {
    repositoryRoot: master, onBuilt(outputs) { built = outputs },
    fetchContext: { page, targets, records: [] },
    fetcher: { async fetch(url) {
      if (external && url === externalImage) return imageBytes
      throw new Error(`Unexpected network image: ${url}`)
    } },
  })
  expect(status, log).toBe(0)
  return new Map(built.map(output => [output.manual, output.mdx.replaceAll(imageObject, `${external ? publishedImageBase : imageBase}/${imageObject}`)]))
}

async function fixture(options: { secondEligible?: boolean; missingTarget?: boolean; badDigest?: boolean; mismatchedOutput?: string;
  omittedTarget?: boolean; channelRules?: boolean; openUpdatePages?: readonly string[];
  devInventory?: 'missing' | 'mismatched'; dependencyHref?: string; snapshotMismatch?: 'targets' | 'navigation';
  malformedYaml?: 'lock.yaml' | 'page.yaml'; nextAliasForSelected?: boolean; reverseActive?: boolean;
  cloudOnlyPage?: string; emptyActive?: boolean; title?: string; externalImages?: boolean } = {}) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'wp13-replay-')))
  scratch.push(root)
  const repos = Object.fromEntries(['master', 'dev', 'upstream'].map(name => {
    const path = join(root, name)
    init(path)
    return [name, path]
  }))
  const { master, dev, upstream } = repos
  const pages = ['first', 'second', 'third']
  put(upstream, 'site/en/diagram.png', imageBytes)
  for (const manual of ['guides', 'byoc']) {
    put(dev, `content/en/${manual}/tutorials/other.md`, '---\nslug: /other\ntitle: Other\ntoken: feishu-old-other\n---\n\nHistorical page.\n')
  }
  put(dev, `${manifests}/active.json`, json({ schema_version: 1, pages: [] }))
  put(dev, guidesSnapshotPath, json({ schema_version: 1, records: [], navigation_records: [], table_digests: {} }))
  const devBaseline = commit(dev, 'Pinned Guides destination context')
  const devFiles = git(dev, 'ls-files', 'content/en/guides', 'content/en/byoc', guidesSnapshotPath, manifests)
    .trim().split('\n').map(path => ({ path, sha256: sha256(readFileSync(join(dev, path))) }))
  function writeUpstreamVersion(version: string) {
    for (const page of pages) {
      const href = page === 'first' ? options.dependencyHref
        : page === 'second' && options.dependencyHref ? 'https://external.example/docs/byoc/other' : undefined
      let source = md(page, version, href)
      if (options.title) source = source.replace('## Setup', `${options.title}\n\n## Setup`)
      if (options.externalImages) source = source.replace('./diagram.png', externalImage)
      put(upstream, `site/en/${page}.md`, source)
    }
  }
  writeUpstreamVersion('A')
  const a = commit(upstream, 'Initial upstream pages')
  writeUpstreamVersion('B')
  const b = commit(upstream, 'UAT upstream pages')
  writeUpstreamVersion('C')
  const c = commit(upstream, 'Later upstream pages')
  git(upstream, 'branch', 'v3.0.x')
  for (const file of ['source.yaml', 'links.yaml', 'presentation/cloud-sdk-tabs.yaml']) {
    put(master, `${group}/${file}`, readFileSync(join(toolingRoot, group, file)))
  }
  for (const file of ['Variables.json', 'product-names.yaml']) {
    put(master, `config/guides/en/${file}`, readFileSync(join(toolingRoot, 'config/guides/en', file)))
  }
  for (const page of [...pages, 'inactive']) {
    const yaml = options.cloudOnlyPage === page
      ? `schema_version: 1\nsource: {file: site/en/${page}.md}\npublish:\n  - {manual: guides, path: tutorials/${page}}\n`
      : pageYaml(page)
    put(master, `${group}/pages/${page}/page.yaml`, yaml)
    put(master, `${group}/pages/${page}/lock.yaml`, lock(page === 'second' && !options.secondEligible ? b : a, b))
  }
  if (options.channelRules) {
    put(master, `${group}/pages/first/page.yaml`, pageYaml('first') + [
      '', 'transforms:', '  # Review note outside both rules.', '  - operation: replace', '    channel: current',
      '    target: {block: sample-prose}', '    content: {file: old.md}', '  - operation: replace',
      '    target: {block: sample-prose}', '    content: {file: new.md}', '    channel: next', '',
    ].join('\n'))
    put(master, `${group}/pages/first/old.md`, 'Previous Cloud settings.\n')
    put(master, `${group}/pages/first/new.md`, 'Accepted Cloud settings.\n')
  }
  if (options.malformedYaml) {
    const file = `${group}/pages/first/${options.malformedYaml}`
    put(master, file, Buffer.concat([Buffer.from('# invalid Git bytes: '), Buffer.from([0xff]), Buffer.from('\n'), readFileSync(join(master, file))]))
  }
  const acceptedMaster = commit(master, 'Pinned Guides overlay')
  const overlay = git(master, 'ls-files', group, 'config/guides/en').trim().split('\n').map(path => ({ path, sha256: sha256(readFileSync(join(master, path))) }))
  const historicalBuilds = new Map<string, Awaited<ReturnType<typeof buildFixture>>>()
  for (const page of pages) {
    const buildTargets = options.cloudOnlyPage === page ? targetsFor(page).slice(0, 1) : targetsFor(page)
    historicalBuilds.set(page, await buildFixture(master, upstream, dev, page, join(root, `built-${page}`), buildTargets, options.externalImages))
  }
  const active = [], records = [], navigationRecords = []
  for (const page of pages) {
    const path = `${manifests}/${page}.json`
    const recordId = `record-${page}`
    const docLink = `https://github.com/zilliztech/zdoc/tree/master/${group}/pages/${page}`
    const targets = (options.omittedTarget && page === 'first') || options.cloudOnlyPage === page
      ? targetsFor(page).slice(0, 1) : targetsFor(page)
    const snapshotTargets = targets.length === 1 || options.snapshotMismatch === 'targets' && page === 'first'
      ? ['Zilliz.SaaS'] : ['Zilliz.PaaS', 'Zilliz.SaaS']
    const navigation = { record_id: recordId, table_id: 'fixture-table', table_name: 'Guides replay', placement_type: 'canonical',
      parent_record_ids: [], order: 1, title: page, labels: null, slug: page, targets: snapshotTargets.map(value => value.toLowerCase()),
      progress: 'published', doc_token: null, doc_link: docLink, ref_target: null, ref_target_token: null, ref_target_anchor: null,
      source_kind: 'shared-page', shared_page: { group: 'guides', page } }
    const built = historicalBuilds.get(page)!
    const outputs = targets.map(target => {
      const file = `content/en/${target.manual === 'guides' ? 'guides' : 'byoc'}/${target.path}.mdx`
      const generated = built.get(target.manual)!
      const content = page === options.mismatchedOutput ? generated.replace('Version B.', 'Unapproved deployment content.') : generated
      if (!(options.missingTarget && page === 'first' && target.manual === 'guides-byoc')) put(dev, file, content)
      return { manual: target.manual, path: file, sha256: options.badDigest && page === 'first' ? 'f'.repeat(64) : sha256(content) }
    })
    const current = page === 'second' && !options.secondEligible ? b : a
    const sourcePath = `site/en/${page}.md`
    const upstreamFiles = [{ path: sourcePath,
      current: sha256(git(upstream, 'show', `${current}:${sourcePath}`)), next: sha256(git(upstream, 'show', `${b}:${sourcePath}`)) }]
    const historicalFiles = page !== 'first' ? devFiles : options.devInventory === 'missing' ? devFiles.slice(1)
      : options.devInventory === 'mismatched' ? [{ ...devFiles[0], sha256: 'f'.repeat(64) }, ...devFiles.slice(1)] : devFiles
    const receipt: SharedReceipt = { schema_version: 1, page, token: `shared-${page}`, inputs: {
      milvus_docs: { repository: 'milvus-io/milvus-docs', current, next: b, files: upstreamFiles },
      zdoc: { repository: 'zilliztech/zdoc', commit: acceptedMaster, files: overlay },
      dev: { commit: devBaseline, files: historicalFiles },
      fetch: { navigation: { navigationRecords: [navigation], tableDigests: {} }, image_base_url: options.externalImages ? publishedImageBase : imageBase,
        render_targets: { schema_version: 1, targets: [...targets] }, active: null },
      tools: { zdoc: acceptedMaster, md2md: '1.3.0' },
      images: options.externalImages ? [{ ...images[0], source: externalImage }] : images,
    }, outputs, channel: null, notes: [] }
    const identity = renderIdentity(receiptProjection(receipt.inputs, page))
    expect(identity.record).toBe(path)
    active.push({ page, record: recordId, feishu_token: `wiki-${page}`, feishu_aliases: [`wiki-${page}`], anchors: {}, activated_in: '1' })
    records.push({ record_id: recordId, table_id: navigation.table_id, table_name: navigation.table_name, placement_type: 'canonical',
      title: page, labels: null, slug: page, doc_link: docLink, source_kind: 'shared-page', shared_page: identity, parent_record_ids: [],
      order: 1, publish_status: 'published', publish_targets: snapshotTargets, release_channel: 'current',
      doc_token: null, source_file: null, source_hash: null, node_metadata: null, outgoing_tokens: [], output_paths: outputs.map(output => output.path) })
    navigationRecords.push({ ...navigation, shared_page: identity,
      title: options.snapshotMismatch === 'navigation' && page === 'first' ? 'Unapproved navigation title' : navigation.title })
    put(dev, path, json(receipt))
  }
  const orderedActive = options.emptyActive ? [] : options.reverseActive ? [...active].reverse() : active
  put(dev, `${manifests}/active.json`, json({ schema_version: 1, pages: orderedActive }))
  put(dev, guidesSnapshotPath, json({ schema_version: 1, records, navigation_records: navigationRecords,
    table_digests: { 'fixture-table': sha256(JSON.stringify(navigationRecords)) } }))
  const byocDependency = options.dependencyHref ? 'channel: next\n' : ''
  put(dev, 'content/en/byoc/tutorials/other.md', `---\nslug: /other\ntitle: Other\ntoken: feishu-old-other\n${byocDependency}---\n\nPublished page after the historical dev pin.\n`)
  if (options.nextAliasForSelected) {
    put(dev, 'content/en/reference/sdk-forward.mdx', '---\nslug: /sdk-forward\ntoken: shared-first\nchannel: next\n---\n\nNEXT Reference copy.\n')
  }
  const deployed = commit(dev, 'Committed UAT outputs')
  put(master, `${group}/pages/third/lock.yaml`, lock(a, c))
  const currentMaster = commit(master, 'Advance third after acceptance')
  const recordPath = join(root, 'uat.json')
  writeFileSync(recordPath, json({ schema_version: 1, observation: 'replay', openUpdatePages: options.openUpdatePages ?? [], release: {
    site: 'en', environment: 'uat', status: 'succeeded', mode: 'rebuild', sourceRepository: 'zdoc', sourceSha: deployed,
    finalDeployedDigest: `sha256:${'1'.repeat(64)}`, jenkinsBuildIdentity: 'vdc-jenkins/english-uat/1',
  } }))
  return { root, master, dev, upstream, recordPath, currentMaster, deployed, devBaseline, a, b, c }
}

type Fixture = Awaited<ReturnType<typeof fixture>>

function deploymentFixture(f: Fixture, root = join(f.root, 'trusted')) {
  const { release } = JSON.parse(readFileSync(f.recordPath, 'utf8'))
  const uat = 'evidence/uat-records.json'
  put(root, uat, json([release]))
  put(root, 'evidence/resolved-images.json', json({}))
  put(root, 'evidence/prod-records.json', json([]))
  for (const file of readdirSync(join(root, 'evidence'))) chmodSync(join(root, 'evidence', file), 0o444)
  chmodSync(join(root, 'evidence'), 0o555)
  chmodSync(root, 0o555)
  readOnlyEvidence.push(root)
  return { release, root, env: { ...process.env, VDC_JENKINS_EVIDENCE_ROOT: root,
    VDC_JENKINS_EVIDENCE_PROTECTION: 'kernel-read-only-mount' } }
}

function deploymentPreview(f: Fixture, evidence: ReturnType<typeof deploymentFixture>, out: string, page: string | null = 'first') {
  return spawnSync(process.execPath, [launcher, 'shared-docs', 'promote-guides',
    '--mode', 'preview', '--repo', f.upstream, '--dev', f.dev,
    '--uat-build', evidence.release.jenkinsBuildIdentity, ...(page !== null ? ['--page', page] : []), '--out', out],
  { cwd: f.master, encoding: 'utf8', env: evidence.env })
}

function deploymentPrepare(
  f: Fixture,
  evidence: ReturnType<typeof deploymentFixture>,
  previewPath: string,
  selection: string,
  out: string,
  nodeArgs: string[] = [],
  envOverride?: NodeJS.ProcessEnv,
) {
  const command = spawnSync(process.execPath, [...nodeArgs, launcher, 'shared-docs', 'promote-guides',
    '--mode', 'prepare', '--repo', f.upstream, '--dev', f.dev,
    '--uat-build', evidence.release.jenkinsBuildIdentity, '--preview', previewPath, '--pages', selection, '--out', out],
  { cwd: f.master, encoding: 'utf8', env: envOverride ?? evidence.env })
  const reportPath = join(out, 'promotion-result.json')
  const report = existsSync(reportPath) ? JSON.parse(readFileSync(reportPath, 'utf8')) : undefined
  const patch = join(out, 'promotion.patch')
  return { command, report, reportPath, patch, out }
}

function cli(f: Fixture, args: string[], nodeArgs: string[] = []) {
  return spawnSync(process.execPath, [...nodeArgs, launcher, 'shared-docs', 'promote-guides',
    '--repo', f.upstream, '--dev', f.dev, '--uat-record', f.recordPath, ...args], { cwd: f.master, encoding: 'utf8' })
}
function preview(f: Fixture) {
  const out = join(f.root, 'preview')
  const result = cli(f, ['--mode', 'preview', '--out', out])
  expect(result.status, result.stderr || result.stdout).toBe(0)
  return JSON.parse(readFileSync(join(out, 'promotion-preview.json'), 'utf8'))
}

it('previews only activated pages from the pinned English UAT deployment', async () => {
  const f = await fixture()
  put(f.dev, 'content/en/byoc/tutorials/first.mdx', 'Uncommitted bytes must be ignored.\n')
  const report = preview(f)
  expect(report).toMatchObject({ observation: 'replay', status: 'preview',
    baseline: { master: f.currentMaster, dev: f.deployed }, uat: { record: { sourceSha: f.deployed } } })
  expect(report.pages.map((page: { page: string; status: string }) => [page.page, page.status])).toEqual([
    ['first', 'eligible'], ['second', 'unnecessary'], ['third', 'blocked'],
  ])
  expect(report.pages[0]).toMatchObject({ lock: { current: f.a, next: f.b }, acceptedNext: f.b,
    targets: [{ manual: 'guides' }, { manual: 'guides-byoc' }] })
  expect(report.pages[2].reason).toMatch(/locked next changed/i)
})

it.each([
  [{ missingTarget: true }, /missing Git blob/i],
  [{ badDigest: true }, /output digest mismatch/i],
  [{ omittedTarget: true }, /cover every configured/i],
  [{ openUpdatePages: ['first'] }, /open upstream update/i],
] as const)('holds an active page when its replay evidence is incomplete or conflicted (%j)', async (options, reason) => {
  const f = await fixture(options)
  expect(preview(f).pages[0]).toMatchObject({ page: 'first', status: 'blocked', reason: expect.stringMatching(reason) })
})

function prepare(f: Fixture, selection: string, name = 'prepare', nodeArgs: string[] = []) {
  const out = join(f.root, name)
  const command = cli(f, ['--mode', 'prepare', '--preview', join(f.root, 'preview/promotion-preview.json'),
    '--pages', selection, '--out', out], nodeArgs)
  const report = JSON.parse(readFileSync(join(out, 'promotion-result.json'), 'utf8'))
  const patch = join(out, 'promotion.patch')
  return { out, command, report, patch }
}

const jenkinsOrigin = 'https://jenkins.example.invalid'
const jenkinsJob = 'documentation/release-fixture'
const jenkinsNumber = '150'
const jenkinsBuildUrl = `${jenkinsOrigin}/job/documentation/job/release-fixture/${jenkinsNumber}/`
const jenkinsDigest = `sha256:${'1'.repeat(64)}`
const jenkinsCredentials = { user: 'test-reader', token: 'fake-read-token' }

function jenkinsResponses(deployed: string) {
  return {
    metadata: {
      number: Number(jenkinsNumber), building: false, result: 'SUCCESS', url: jenkinsBuildUrl,
      artifacts: [{ fileName: 'output.json', relativePath: 'output.json' }],
    },
    stages: { id: jenkinsNumber, name: `#${jenkinsNumber}`, status: 'SUCCESS', stages: [
      { id: '131', name: 'uat-en', status: 'SUCCESS', _links: { self: { href: new URL('execution/node/131/wfapi/describe', jenkinsBuildUrl).pathname } } },
      { id: '132', name: 'uat-cn', status: 'SUCCESS' },
      { id: '133', name: 'prod-en', status: 'SUCCESS' },
    ] },
    archive: {
      status: 'SUCCESS', job_name: jenkinsJob, build_number: jenkinsNumber, build_url: jenkinsBuildUrl,
      jenkins_build_id: `jenkins-documentation-release-fixture-${jenkinsNumber}`, zdoc_sha: deployed,
      build_from_branch: 'true', release_source: `branch:dev@${deployed.slice(0, 9)}`, image_tag: 'fixture-150',
      targets: { environments: ['uat'], sites: ['oversea', 'cn'] }, images: { oversea: {
        selected: true, source_image: 'registry.example.invalid/site-en:fixture-150', source_digest: jenkinsDigest, revision: deployed,
        deployments: {
          uat: { selected: true, deployment_image: 'registry.example.invalid/uat-en:fixture-150', deployment_digest: jenkinsDigest },
          prod: { selected: false, deployment_image: null, deployment_digest: null as string | null },
        },
      } },
    },
  }
}

type JenkinsResponses = ReturnType<typeof jenkinsResponses>
type JenkinsReply = {
  body?: string; status?: number; headers?: Record<string, string>; size?: number; stall?: boolean; close?: boolean; upgrade?: boolean;
  moveRef?: { repo: string; commit: string };
}

function jenkinsReplies(data: JenkinsResponses): JenkinsReply[] {
  return [data.metadata, data.stages, data.archive].map(body => ({ body: json(body) }))
}

function jenkinsCli(f: Fixture, name: string, replies: JenkinsReply[], options: {
  number?: string; page?: string | null; args?: string[]; env?: NodeJS.ProcessEnv; traceGit?: boolean; mode?: 'preview' | 'prepare'; nodeTlsDebug?: string;
} = {}) {
  const preload = join(f.root, options.nodeTlsDebug ? 'block-jenkins-tls.cjs' : 'fake-jenkins-https.cjs')
  const out = join(f.root, name)
  const log = join(f.root, `${name}-requests.log`)
  const gitLog = join(f.root, `${name}-git.log`)
  if (options.nodeTlsDebug) writeFileSync(preload, `
require('node:tls').connect = () => {
  process.stderr.write('Offline Jenkins TLS connection intercepted\\n')
  throw new Error('Offline Jenkins TLS connection intercepted')
}
`)
  else writeFileSync(preload, `
const { EventEmitter } = require('node:events')
const { Readable } = require('node:stream')
const { appendFileSync } = require('node:fs')
const { execFileSync } = require('node:child_process')
const https = require('node:https')
const replies = JSON.parse(process.env.WP13_TEST_REPLIES)
let capturedDeadline
const realTimeout = AbortSignal.timeout
AbortSignal.timeout = time => {
  capturedDeadline = time
  return realTimeout(replies[0]?.stall ? 40 : time)
}
https.request = (url, options, respond) => {
  const reply = replies.shift()
  const request = new EventEmitter()
  request.destroy = () => {}
  const requestHeaders = {}
  request.setHeader = (name, value) => { requestHeaders[name] = value }
  request.end = (...body) => {
    const { method, headers, agent, rejectUnauthorized, signal, maxHeaderSize } = options
    appendFileSync(process.env.WP13_TEST_REQUEST_LOG, JSON.stringify({ url: url.href, method, headers, agent,
      rejectUnauthorized, maxHeaderSize, bounded: signal instanceof AbortSignal, deadline: capturedDeadline, body, requestHeaders }) + '\\n')
    if (!reply) return setImmediate(() => request.emit('error', new Error('Unexpected HTTPS request')))
    if (reply.stall) {
      const keepalive = setTimeout(() => request.emit('error', new Error('Missing abort signal')), 2000)
      signal.addEventListener('abort', () => {
        clearTimeout(keepalive)
        request.emit('error', new Error('Test abort'))
      }, { once: true })
      return
    }
    setImmediate(() => {
      if (reply.close) return request.emit('close')
      if (reply.upgrade) {
        const socket = { destroy() { request.emit('close') } }
        return request.emit('upgrade', { statusCode: 101 }, socket, Buffer.alloc(0))
      }
      if (reply.moveRef) execFileSync('git', ['-C', reply.moveRef.repo, 'update-ref', 'HEAD', reply.moveRef.commit])
      const response = Readable.from(reply.size ? [Buffer.alloc(reply.size)] : [Buffer.from(reply.body || '')])
      response.statusCode = reply.status ?? 200
      response.headers = reply.headers ?? {}
      response.complete = true
      response.once('end', () => setImmediate(() => request.emit('close')))
      respond(response)
    })
  }
  return request
}
require('node:module').syncBuiltinESMExports()
`)
  const env: NodeJS.ProcessEnv = { ...process.env, VDC_JENKINS_PREVIEW_ORIGIN: jenkinsOrigin, VDC_JENKINS_PREVIEW_JOB: jenkinsJob,
    VDC_JENKINS_PREVIEW_USER: jenkinsCredentials.user, VDC_JENKINS_PREVIEW_API_TOKEN: jenkinsCredentials.token,
    WP13_TEST_REPLIES: JSON.stringify(replies), WP13_TEST_REQUEST_LOG: log, ...options.env,
    ...(options.nodeTlsDebug ? { NODE_DEBUG: options.nodeTlsDebug } : {}) }
  if (options.traceGit) {
    const gitBin = execFileSync('/bin/sh', ['-c', 'command -v git'], { encoding: 'utf8' }).trim()
    const bin = join(f.root, 'bin')
    put(bin, 'git', '#!/bin/sh\nif [ "${VDC_JENKINS_PREVIEW_API_TOKEN+present}" ]; then echo present; else echo absent; fi >> "$WP13_TEST_GIT_LOG"\nexec "$WP13_TEST_GIT_BIN" "$@"\n')
    chmodSync(join(bin, 'git'), 0o755)
    Object.assign(env, { PATH: `${bin}:${process.env.PATH}`, WP13_TEST_GIT_BIN: gitBin, WP13_TEST_GIT_LOG: gitLog })
  }
  const command = spawnSync(process.execPath, ['--require', preload, launcher, 'shared-docs', 'promote-guides',
    '--mode', options.mode ?? 'preview', '--repo', f.upstream, '--dev', f.dev, '--jenkins-build', options.number ?? jenkinsNumber,
    ...(options.page === null ? [] : ['--page', options.page ?? 'first']), '--out', out, ...options.args ?? []],
  { cwd: f.master, encoding: 'utf8', env, timeout: 30_000 })
  const reportPath = join(out, options.mode === 'prepare' ? 'promotion-result.json' : 'promotion-preview.json')
  const report = existsSync(reportPath) ? JSON.parse(readFileSync(reportPath, 'utf8')) : undefined
  const patch = join(out, 'promotion.patch')
  const requests = existsSync(log) ? readFileSync(log, 'utf8').trim().split('\n').map(line => JSON.parse(line)) : []
  return { command, report, reportPath, patch, requests, out, gitLog }
}

function assertJenkinsPaused(run: ReturnType<typeof jenkinsCli>, reason: RegExp, calls: number) {
  expect(run.command.status, run.command.stderr || run.command.stdout).toBe(1)
  expect(run.report).toMatchObject({ observation: 'jenkins-direct', status: 'paused', deployment: { reason: expect.stringMatching(reason) } })
  expect(run.requests).toHaveLength(calls)
  expect(run.command.stdout + run.command.stderr + JSON.stringify(run.report)).not.toContain(jenkinsCredentials.token)
}

function releaseBuild(sha: string) {
  const response = jenkinsResponses(sha)
  const tag = 'release-20261231-150-' + sha.slice(0, 9)
  response.archive.images.oversea.source_image = 'registry.example.invalid:5000/docs/site-en:' + tag
  response.archive.images.oversea.deployments.uat.deployment_image = 'mirror.example.invalid/uat-en:accepted@' + jenkinsDigest
  return { ...response, archive: { ...response.archive,
    release_source: 'branch:release@' + sha.slice(0, 9), image_tag: tag,
    release_sync: { approved_sha: sha, checkout_sha: sha, run_id: 321 },
  } }
}

// Exercise the actual --verify-release verifier. Only the read-only gh transport is fake.
function releaseGitHub(f: Fixture) {
  const bin = join(f.root, 'release-bin')
  const repo = { full_name: 'zilliztech/zdoc' }
  const head = 'b'.repeat(40)
  const run = { repository: repo, head_repository: repo, head_sha: head, id: 321, run_attempt: 1, workflow_id: 474605024,
    path: '.github/workflows/sync-dev-to-release.yml', head_branch: 'master', event: 'workflow_run',
    status: 'completed', conclusion: 'success' }
  const jobs = { total_count: 1, jobs: [{ id: 25, run_id: 321, name: 'advance ' + f.deployed, head_sha: head,
    conclusion: 'success', steps: [{ name: 'Verify live controls and advance release once', conclusion: 'success' }] }] }
  const status = { context: 'zdoc/release-ready', creator: { login: 'github-actions[bot]' }, state: 'success',
    target_url: 'https://github.com/zilliztech/zdoc/actions/runs/321' }
  put(bin, 'gh', `#!/bin/sh
set -eu
test "$1 $2 $3" = "api --hostname github.com"
test -z "\${VDC_JENKINS_PREVIEW_API_TOKEN-}"
case "$*" in *--method*) exit 1;; esac
case "$4" in
  repos/zilliztech/zdoc/git/ref/heads/release)
    echo ref >> "$REF_LOG"
    if [ "$(wc -l < "$REF_LOG")" -ge "$MOVE_AT" ]; then echo '{}'
    else echo '{"object":{"sha":"${f.deployed}"}}'; fi ;;
  'repos/zilliztech/zdoc/commits/${f.deployed}/statuses?per_page=100') echo '${JSON.stringify([status])}' ;;
  repos/zilliztech/zdoc/actions/runs/321/attempts/1) echo '${JSON.stringify(run)}' ;;
  'repos/zilliztech/zdoc/compare/${head}...master?per_page=1') echo '{"merge_base_commit":{"sha":"${head}"}}' ;;
  'repos/zilliztech/zdoc/actions/runs/321/attempts/1/jobs?per_page=100') echo "$WRITER_JOBS" ;;
  *) exit 1 ;;
esac
`)
  chmodSync(join(bin, 'gh'), 0o755)
  return { PATH: bin + ':' + process.env.PATH, REF_LOG: join(bin, 'refs'), MOVE_AT: '100', WRITER_JOBS: JSON.stringify(jobs) }
}

it('rechecks a release writer and both live refs on every Jenkins preview and prepare read', async () => {
  const f = await fixture()
  const env = releaseGitHub(f)
  const data = releaseBuild(f.deployed)
  const args = ['--release-sha', f.deployed]
  const replies = [...jenkinsReplies(data), ...jenkinsReplies(data)]
  const preview = jenkinsCli(f, 'release-preview', replies, { args, env, page: null })
  expect(preview.command.status, preview.command.stderr || JSON.stringify(preview.report)).toBe(0)
  const release = { runId: 321, imageTag: data.archive.image_tag }
  expect(preview.report.deployment).toMatchObject({ sourceSha: f.deployed, release, finalDeployedDigest: jenkinsDigest })
  const prepare = { mode: 'prepare' as const, page: null, env, args: [...args, '--preview', preview.reportPath, '--pages', 'first'] }
  const result = jenkinsCli(f, 'release-prepare', replies, prepare)
  expect(result.command.status, JSON.stringify(result.report)).toBe(0)
  expect(result.report.deployment.release).toEqual(release)
  expect(existsSync(result.patch)).toBe(true)
  expect(readFileSync(env.REF_LOG, 'utf8')).toBe('ref\n'.repeat(8))

  const drift = jenkinsCli(f, 'release-drift', replies, { ...prepare, env: { ...env, MOVE_AT: '12' } })
  expect(drift.command.status).toBe(1)
  expect(drift.report.deployment).toMatchObject({ status: 'changed', reason: expect.stringMatching(/live release ref/) })
  expect(readFileSync(env.REF_LOG, 'utf8')).toBe('ref\n'.repeat(12))
  expect(existsSync(drift.patch)).toBe(false)
  delete preview.report.deployment.release
  writeFileSync(preview.reportPath, json(preview.report))
  const tampered = jenkinsCli(f, 'release-missing-proof', replies, prepare)
  expect(tampered.report.reasons.join(' ')).toMatch(/Preview no longer matches/)
  expect(existsSync(tampered.patch)).toBe(false)
})

it('rejects a dev build, a release label alone, and mixed or incomplete release identities', async () => {
  const f = await fixture()
  const env = releaseGitHub(f)
  const args = ['--release-sha', f.deployed]
  const release = releaseBuild(f.deployed)
  const { release_sync, ...unproved } = release.archive
  assertJenkinsPaused(jenkinsCli(f, 'dev-for-release', jenkinsReplies(jenkinsResponses(f.deployed)), { args, env }), /successful release rebuild/, 3)
  assertJenkinsPaused(jenkinsCli(f, 'release-for-dev', jenkinsReplies(release), { env }), /successful dev rebuild/, 3)
  assertJenkinsPaused(jenkinsCli(f, 'unproved', jenkinsReplies({ ...release, archive: unproved }), { args, env }), /release sync proof/, 3)
  const other = f.deployed.slice(0, 9) + '0'.repeat(31)
  assertJenkinsPaused(jenkinsCli(f, 'same-prefix', jenkinsReplies(release), { args: ['--release-sha', other], env }), /successful release rebuild/, 3)
  for (const sha of [f.deployed.slice(0, 9), '0'.repeat(40)]) {
    const invalid = jenkinsCli(f, 'invalid-' + sha, [], { args: ['--release-sha', sha], env })
    expect(invalid.command.status).not.toBe(0)
    expect(invalid.requests).toHaveLength(0)
  }
  const cases: [string, (archive: typeof release.archive) => void, RegExp][] = [
    ['approval', a => { a.release_sync.approved_sha = other }, /approval/],
    ['checkout', a => { a.release_sync.checkout_sha = other }, /checkout/],
    ['run', a => { a.release_sync.run_id = 0 }, /writer run/],
    ['tag', a => { a.image_tag = 'dev-old' }, /tagged release/],
    ['image', a => { a.images.oversea.source_image = 'registry.example.invalid/site-en:other' }, /tagged release/],
    ['no-name', a => { a.images.oversea.source_image = ':' + a.image_tag }, /tagged release/],
    ['no-path', a => { a.images.oversea.source_image = 'registry.example.invalid/:' + a.image_tag }, /tagged release/],
    ['source-pin', a => { a.images.oversea.source_image += '@sha256:' + 'a'.repeat(64) }, /tagged release/],
    ['uat-pin', a => { a.images.oversea.deployments.uat.deployment_image = 'mirror/site@sha256:' + 'b'.repeat(64) }, /UAT image reference/],
    ['uat-partial', a => { a.images.oversea.deployments.uat.deployment_image = 'mirror/site@sha256:abc' }, /UAT image reference/],
    ['prod', a => { a.targets.environments.push('prod') }, /English UAT/],
    ['cn', a => { a.targets.sites = ['cn'] }, /English UAT/],
    ['digest', a => { a.images.oversea.deployments.uat.deployment_digest = 'sha256:' + 'b'.repeat(64) }, /immutable digest/],
    ['identity', a => { a.job_name = 'other' }, /identity/],
    ['reuse', a => { a.build_from_branch = 'false' }, /successful release rebuild/],
  ]
  for (const [name, change, reason] of cases) {
    const data = structuredClone(release)
    change(data.archive)
    assertJenkinsPaused(jenkinsCli(f, 'release-' + name, jenkinsReplies(data), { args, env }), reason, 3)
  }
  expect(existsSync(env.REF_LOG)).toBe(false)
  const noWriter = { ...env, WRITER_JOBS: '{"total_count":0,"jobs":[]}' }
  assertJenkinsPaused(jenkinsCli(f, 'no-writer', jenkinsReplies(release), { args, env: noWriter }), /successful release writer/, 3)
  release_sync.run_id++
  assertJenkinsPaused(jenkinsCli(f, 'wrong-writer', jenkinsReplies(release), { args, env }), /does not match GitHub/, 3)
})

it('previews the two Guides views by rereading one numbered Jenkins build with a read-only credential', async () => {
  const f = await fixture()
  const evidence = jenkinsResponses(f.deployed)
  const replies = jenkinsReplies(evidence)
  git(f.dev, 'commit', '--allow-empty', '-qm', 'Advance dev without republishing the page')
  const devHead = git(f.dev, 'rev-parse', 'HEAD').trim()
  const run = jenkinsCli(f, 'jenkins-preview', [...replies, ...replies], { traceGit: true })
  expect(run.command.status, run.command.stderr || run.command.stdout).toBe(0)
  expect(run.report).toMatchObject({
    observation: 'jenkins-direct', status: 'preview', page: 'first', build: jenkinsNumber,
    baseline: { master: f.currentMaster, dev: devHead, upstream: f.c },
    deployment: { status: 'build-validated', job: jenkinsJob, number: jenkinsNumber, buildId: evidence.archive.jenkins_build_id,
      stage: { id: '131', name: 'uat-en', status: 'SUCCESS' }, archivePath: 'output.json', archiveSha256: sha256(replies[2].body!),
      buildMetadataSha256: sha256(replies[0].body!), stagesSha256: sha256(replies[1].body!),
      sourceSha: f.deployed, finalDeployedDigest: jenkinsDigest },
    comparison: { status: 'matched', deployedNext: f.b, views: [{ manual: 'guides' }, { manual: 'guides-byoc' }] },
    imageLabels: { status: 'pending' }, operatorAcceptance: { status: 'pending' }, openUpdatePrs: { status: 'unobserved' },
  })
  expect(run.report.deployment).not.toHaveProperty('jenkinsBuildIdentity')
  expect(JSON.stringify(run.report) + run.command.stdout + run.command.stderr).not.toContain('registry.example.invalid')
  expect(run.command.stdout).toContain('Guides Jenkins UAT evidence preview written')
  for (const view of run.report.comparison.views) expect(view.uatViewSha256).toBe(view.candidateProdViewSha256)
  expect(readdirSync(run.out)).toEqual(['promotion-preview.json'])
  expect(git(f.master, 'status', '--porcelain')).toBe('')
  expect(git(f.dev, 'status', '--porcelain')).toBe('')
  expect(new Set(readFileSync(run.gitLog, 'utf8').trim().split('\n'))).toEqual(new Set(['absent']))
  const metadata = new URL('api/json', jenkinsBuildUrl)
  metadata.searchParams.set('tree', 'number,building,result,url,artifacts[fileName,relativePath]')
  const urls = [metadata.href, jenkinsBuildUrl + 'wfapi/describe', jenkinsBuildUrl + 'artifact/output.json']
  expect(run.requests.map(request => request.url)).toEqual([...urls, ...urls])
  for (const request of run.requests) expect(request).toMatchObject({ method: 'GET', body: [], agent: false,
    rejectUnauthorized: true, bounded: true, deadline: 10_000, maxHeaderSize: 16 * 1024,
    headers: { Accept: 'application/json', 'Accept-Encoding': 'identity' },
    requestHeaders: { Authorization: 'Basic ' + Buffer.from(`${jenkinsCredentials.user}:${jenkinsCredentials.token}`).toString('base64') },
  })
  for (const request of run.requests) expect(request.headers).not.toHaveProperty('Authorization')
  const out = join(f.root, 'jenkins-prepare')
  // A nonexistent replay record proves prepare rejects the Jenkins report before loading replay evidence.
  rmSync(f.recordPath)
  const prepare = cli(f, ['--mode', 'prepare', '--preview', run.reportPath, '--pages', 'first', '--out', out])
  expect(prepare.status, prepare.stderr || prepare.stdout).toBe(1)
  expect(prepare.stdout).toContain('Prepare requires a replay preview')
  expect(readdirSync(out)).toEqual(['promotion-result.json'])
})

it('pauses an otherwise verified historical Jenkins deployment when its dev publication receipt changed', async () => {
  const f = await fixture()
  const replies = jenkinsReplies(jenkinsResponses(f.deployed))
  const relative = `${manifests}/first.json`
  const receipt: SharedReceipt = JSON.parse(readFileSync(join(f.dev, relative), 'utf8'))
  put(f.dev, relative, json({ ...receipt, notes: ['Receipt republished after the deployment'] }))
  const currentDev = commit(f.dev, 'Republish first Guides receipt after UAT')
  const run = jenkinsCli(f, 'jenkins-stale', [...replies, ...replies])
  expect(run.command.status, run.command.stderr || run.command.stdout).toBe(1)
  expect(run.report).toMatchObject({ observation: 'jenkins-direct', status: 'paused', baseline: { dev: currentDev },
    deployment: { status: 'build-validated', sourceSha: f.deployed },
    comparison: { status: 'blocked', reason: 'Published page evidence changed after UAT' } })
  expect(run.requests).toHaveLength(6)
})

it('rejects failed, ambiguous or cross-target Jenkins evidence before comparison', async () => {
  const f = await fixture()
  const cases: [string, (data: JenkinsResponses) => void, RegExp, number][] = [
    ['building', v => { v.metadata.building = true }, /completed successfully/, 1],
    ['failed-build', v => { v.metadata.result = 'FAILURE' }, /completed successfully/, 1],
    ['cross-build-metadata', v => { v.metadata.number++ }, /metadata identity/, 1],
    ['cross-origin-metadata', v => { v.metadata.url = 'https://untrusted.example.invalid' }, /metadata identity/, 1],
    ['alternate-artifact', v => { v.metadata.artifacts[0].relativePath = 'elsewhere/output.json' }, /fixed archive path/, 1],
    ['duplicate-archive', v => { v.metadata.artifacts.push({ fileName: 'output.json', relativePath: 'elsewhere/output.json' }) }, /one output.json/, 1],
    ['cross-build-stages', v => { v.stages.id = '149' }, /same successful build/, 2],
    ['failed-uat', v => { v.stages.stages[0].status = 'FAILED' }, /successful uat-en/, 2],
    ['ambiguous-stage', v => { v.stages.stages.push({ id: '517', name: 'uat-en', status: 'SUCCESS' }) }, /one successful uat-en/, 2],
    ['ambiguous-id', v => { v.stages.stages[1].id = v.stages.stages[0].id }, /unique stage ID/, 2],
    ['cross-job-archive', v => { v.archive.job_name = 'ambiguous/release-fixture' }, /output.json identity/, 3],
    ['numeric-archive-build', v => { Object.assign(v.archive, { build_number: 150 }) }, /output.json identity/, 3],
    ['cross-build-id', v => { v.archive.jenkins_build_id = `vdc-jenkins/english-uat/${jenkinsNumber}` }, /Jenkins build ID/, 3],
    ['cross-build-url', v => { v.archive.build_url = jenkinsBuildUrl.replace('/150/', '/149/') }, /output.json identity/, 3],
    ['prod-only', v => { v.archive.targets.environments = ['prod']; v.archive.images.oversea.deployments.prod.selected = true;
      v.archive.images.oversea.deployments.prod.deployment_digest = jenkinsDigest }, /select English UAT/, 3],
    ['cn-only', v => { v.archive.targets.sites = ['cn'] }, /select English UAT/, 3],
    ['image-not-selected', v => { v.archive.images.oversea.selected = false }, /must select the English image/, 3],
    ['uat-not-selected', v => { v.archive.images.oversea.deployments.uat.selected = false }, /its UAT deployment/, 3],
    ['not-a-dev-rebuild', v => { v.archive.release_source = `branch:master@${f.deployed.slice(0, 9)}` }, /successful dev rebuild/, 3],
    ['short-sha', v => { v.archive.zdoc_sha = f.deployed.slice(0, 9) }, /full zdoc SHA/, 3],
    ['wrong-revision', v => { v.archive.images.oversea.revision = f.devBaseline }, /image revision/, 3],
    ['tag-only', v => { v.archive.images.oversea.source_digest = 'fixture-150' }, /same immutable digest/, 3],
    ['wrong-deploy-digest', v => { v.archive.images.oversea.deployments.uat.deployment_digest = `sha256:${'2'.repeat(64)}` }, /same immutable digest/, 3],
  ]
  for (const [name, change, reason, count] of cases) {
    const data = jenkinsResponses(f.deployed)
    change(data)
    const run = jenkinsCli(f, name, jenkinsReplies(data))
    assertJenkinsPaused(run, reason, count)
    expect(run.report.comparison.status).toBe('not-run')
  }
})

it('pauses when Jenkins facts drift and rechecks Git after the final archive read', async () => {
  const f = await fixture()
  const evidence = jenkinsResponses(f.deployed)
  const replies = jenkinsReplies(evidence)
  const newMetadata = { ...evidence.metadata, artifacts: [...evidence.metadata.artifacts, { fileName: 'other.txt', relativePath: 'other.txt' }] }
  const newStages = { ...evidence.stages, stages: [{ ...evidence.stages.stages[0], id: '211' }, ...evidence.stages.stages.slice(1)] }
  for (const [name, second, reason] of [
    ['metadata-drift', [{ body: json(newMetadata) }, replies[1], replies[2]], /build metadata changed/],
    ['stage-drift', [replies[0], { body: json(newStages) }, replies[2]], /stage evidence changed/],
    ['archive-drift', [replies[0], replies[1], { body: replies[2].body + '\n' }], /output.json changed/],
  ] as const) {
    const run = jenkinsCli(f, name, [...replies, ...second])
    assertJenkinsPaused(run, reason, 6)
    expect(run.report).toMatchObject({ deployment: { status: 'changed' }, comparison: { status: 'blocked' } })
  }
  const refDrift = jenkinsCli(f, 'git-drift', [...replies, replies[0], replies[1],
    { ...replies[2], moveRef: { repo: f.dev, commit: f.devBaseline } }])
  expect(refDrift.command.status, refDrift.command.stderr || refDrift.command.stdout).toBe(1)
  expect(refDrift.report).toMatchObject({ status: 'paused', baseline: { dev: f.deployed },
    deployment: { status: 'build-validated' }, comparison: { status: 'blocked', reason: 'Pinned repositories changed during UAT preview' } })
  expect(refDrift.requests).toHaveLength(6)
})

it('blocks Jenkins transport errors without retrying or falling through to an archive URL', async () => {
  const f = await fixture()
  const evidence = jenkinsResponses(f.deployed)
  const replies = jenkinsReplies(evidence)
  for (const [name, response, reason] of [
    ['unauthorized', { status: 401 }, /HTTP 401/],
    ['forbidden', { status: 403 }, /HTTP 403/],
    ['missing', { status: 404 }, /HTTP 404/],
    ['redirected', { status: 302, headers: { location: 'https://untrusted.example.invalid/download' } }, /redirect was rejected/],
    ['declared-oversize', { headers: { 'content-length': '524289' } }, /byte limit/],
    ['stream-oversize', { size: 524_289 }, /byte limit/],
    ['compressed', { headers: { 'content-encoding': 'gzip' } }, /encoding is unsupported/],
    ['premature-close', { close: true }, /closed before a complete response/],
    ['unexpected-upgrade', { upgrade: true }, /HTTP upgrade was rejected/],
    ['deadline', { stall: true }, /timed out/],
  ] as const) assertJenkinsPaused(jenkinsCli(f, name, [response, ...replies]), reason, 1)
  const duplicate = { body: replies[2].body!.replace('"status": "SUCCESS"', '"status": "SUCCESS", "status": "SUCCESS"') }
  assertJenkinsPaused(jenkinsCli(f, 'duplicate-json-key', [replies[0], replies[1], duplicate]), /strict JSON/, 3)
})

it('keeps Jenkins credentials out of native Node HTTPS diagnostics', async () => {
  const f = await fixture()
  const encoded = Buffer.from(`${jenkinsCredentials.user}:${jenkinsCredentials.token}`).toString('base64')
  for (const [name, nodeTlsDebug] of [['names', 'http,https'], ['wildcard', 'htt*']]) {
    const run = jenkinsCli(f, `node-debug-${name}`, [], { nodeTlsDebug })
    assertJenkinsPaused(run, /build metadata read failed/, 0)
    expect(run.command.stderr).toMatch(/HTTPS \d+: createConnection/)
    expect(run.command.stderr).toContain('Offline Jenkins TLS connection intercepted')
    expect(run.command.stderr).not.toContain(encoded)
  }
})

it('requires runner configuration and rejects caller-controlled Jenkins selectors', async () => {
  const f = await fixture()
  put(f.master, '.env', ['VDC_JENKINS_PREVIEW_ORIGIN=https://untrusted.example.invalid',
    'VDC_JENKINS_PREVIEW_JOB=untrusted/job', 'VDC_JENKINS_PREVIEW_USER=untrusted',
    'VDC_JENKINS_PREVIEW_API_TOKEN=untrusted-token'].join('\n'))
  const noRunnerOrigin = jenkinsCli(f, 'dotenv-origin', [], { env: { VDC_JENKINS_PREVIEW_ORIGIN: undefined }, traceGit: true })
  assertJenkinsPaused(noRunnerOrigin, /must be an HTTPS origin/, 0)
  expect(new Set(readFileSync(noRunnerOrigin.gitLog, 'utf8').trim().split('\n'))).toEqual(new Set(['absent']))
  for (const [name, env, reason] of [
    ['http', { VDC_JENKINS_PREVIEW_ORIGIN: 'http://jenkins.example.invalid' }, /must be an HTTPS origin/],
    ['origin-path', { VDC_JENKINS_PREVIEW_ORIGIN: jenkinsOrigin + '/job/some-job' }, /must be an HTTPS origin/],
    ['origin-userinfo', { VDC_JENKINS_PREVIEW_ORIGIN: 'https://user@jenkins.example.invalid' }, /must be an HTTPS origin/],
    ['job-traversal', { VDC_JENKINS_PREVIEW_JOB: 'documentation/../other' }, /job full name/],
    ['missing-token', { VDC_JENKINS_PREVIEW_API_TOKEN: undefined }, /read-only user and API token/],
  ] as const) assertJenkinsPaused(jenkinsCli(f, name, [], { env }), reason, 0)

  const prepareMode = jenkinsCli(f, 'direct-prepare-mode', [], { mode: 'prepare' })
  expect(prepareMode.command.status).toBe(2)
  expect(prepareMode.command.stdout).toMatch(/--page is preview only/)
  expect(prepareMode.requests).toHaveLength(0)
  expect(existsSync(prepareMode.out)).toBe(false)

  for (const [name, number, args, reason] of [
    ['caller-url', 'https://untrusted.example.invalid/build/150', [], /exact positive build number/],
    ['caller-build-path', '../150', [], /exact positive build number/],
    ['zero-build', '0', [], /exact positive build number/],
    ['leading-zero-build', '0150', [], /exact positive build number/],
    ['caller-origin', jenkinsNumber, ['--jenkins-origin', jenkinsOrigin], /unknown or repeated option/i],
    ['caller-job', jenkinsNumber, ['--jenkins-job', jenkinsJob], /unknown or repeated option/i],
    ['mixed-mount', jenkinsNumber, ['--uat-build', 'vdc-jenkins/english-uat/150'], /mutually exclusive/],
    ['mixed-replay', jenkinsNumber, ['--uat-record', f.recordPath], /mutually exclusive/],
    ['prepare-flags', jenkinsNumber, ['--pages', 'first'], /prepare options/],
  ] as [string, string, string[], RegExp][]) {
    const run = jenkinsCli(f, name, [], { number, args })
    expect(run.command.status, run.command.stderr || run.command.stdout).toBe(2)
    expect(run.command.stdout).toMatch(reason)
    expect(run.requests).toHaveLength(0)
    expect(existsSync(run.out)).toBe(false)
  }
})

it('compares both target views through the mounted-deployment preview CLI', async () => {
  const f = await fixture()
  const evidence = deploymentFixture(f)
  const out = join(f.root, 'preview')
  const command = deploymentPreview(f, evidence, out)
  expect(command.status, command.stderr || command.stdout).toBe(0)
  const report = JSON.parse(readFileSync(join(out, 'promotion-preview.json'), 'utf8'))
  expect(report).toMatchObject({
    observation: 'uat-evidence', status: 'preview', page: 'first',
    deployment: { status: 'record-validated', record: evidence.release, recordSha256: expect.stringMatching(/^[0-9a-f]{64}$/) },
    comparison: { status: 'matched', deployedNext: f.b, views: [{ manual: 'guides' }, { manual: 'guides-byoc' }] },
    imageLabels: { status: 'pending' }, operatorAcceptance: { status: 'pending' }, openUpdatePrs: { status: 'unobserved' },
  })
  for (const view of report.comparison.views) expect(view.uatViewSha256).toBe(view.candidateProdViewSha256)
  expect(readdirSync(out)).toEqual(['promotion-preview.json'])
  const nested = join(evidence.root, '..output')
  const invalid = deploymentPreview(f, evidence, nested)
  expect(invalid.status).toBe(2)
  expect(invalid.stdout).toContain('overlaps input data')
  expect(existsSync(nested)).toBe(false)
  expect(git(f.master, 'status', '--porcelain')).toBe('')
  expect(git(f.dev, 'status', '--porcelain')).toBe('')
  const replay = prepare(f, 'first')
  expect(replay.command.status).toBe(1)
  expect(existsSync(replay.patch)).toBe(false)

  // A nonexistent replay record proves prepare rejects the UAT evidence report before loading replay evidence.
  const uatPrepareOut = join(f.root, 'uat-prepare')
  const unknownPreviewPath = join(f.root, 'unknown-preview.json')
  writeFileSync(unknownPreviewPath, json({ ...report, observation: 'other-preview' }))
  rmSync(f.recordPath)
  const uatPrepare = cli(f, ['--mode', 'prepare', '--preview', join(out, 'promotion-preview.json'), '--pages', 'first', '--out', uatPrepareOut])
  expect(uatPrepare.status, uatPrepare.stderr || uatPrepare.stdout).toBe(1)
  expect(uatPrepare.stdout).toContain('Prepare requires a replay preview, not a uat-evidence preview.')
  expect(readdirSync(uatPrepareOut)).toEqual(['promotion-result.json'])

  const unknownPrepareOut = join(f.root, 'unknown-prepare')
  const unknownPrepare = cli(f, ['--mode', 'prepare', '--preview', unknownPreviewPath, '--pages', 'first', '--out', unknownPrepareOut])
  expect(unknownPrepare.status, unknownPrepare.stderr || unknownPrepare.stdout).toBe(1)
  expect(unknownPrepare.stdout).toContain('Prepare requires a replay preview.')
  expect(readdirSync(unknownPrepareOut)).toEqual(['promotion-result.json'])
})

it('ignores untrusted checkout dotenv for --uat-build and isolates Git child environments across promote-guides modes', async () => {
  const f = await fixture()
  const evidence = deploymentFixture(f)
  put(f.master, '.env', [
    `VDC_JENKINS_EVIDENCE_ROOT=${evidence.root}`,
    'VDC_JENKINS_EVIDENCE_PROTECTION=kernel-read-only-mount',
    'VDC_JENKINS_PREVIEW_API_TOKEN=dotenv-leaked-token',
    'GIT_CONFIG_GLOBAL=/tmp/untrusted-gitconfig',
    'UNTRUSTED_DOTENV_VAR=polluted',
  ].join('\n'))

  const gitBin = execFileSync('/bin/sh', ['-c', 'command -v git'], { encoding: 'utf8' }).trim()
  const bin = join(f.root, 'trace-bin')
  const gitLog = join(f.root, 'git-env.log')
  put(bin, 'git', [
    '#!/bin/sh',
    'printf "%s|%s|%s|%s\\n" "${VDC_JENKINS_PREVIEW_API_TOKEN+present}" "${GIT_CONFIG_NOSYSTEM:-}" "${GIT_CONFIG_GLOBAL:-}" "${UNTRUSTED_DOTENV_VAR+present}" >> "$WP13_TEST_GIT_LOG"',
    'exec "$WP13_TEST_GIT_BIN" "$@"',
  ].join('\n') + '\n')
  chmodSync(join(bin, 'git'), 0o755)

  const baseEnv: NodeJS.ProcessEnv = {
    ...process.env,
    PATH: `${bin}:${process.env.PATH}`,
    WP13_TEST_GIT_BIN: gitBin,
    WP13_TEST_GIT_LOG: gitLog,
    VDC_JENKINS_PREVIEW_API_TOKEN: 'runner-secret-token',
  }
  delete baseEnv.VDC_JENKINS_EVIDENCE_ROOT
  delete baseEnv.VDC_JENKINS_EVIDENCE_PROTECTION
  delete baseEnv.UNTRUSTED_DOTENV_VAR

  // 1. Neither evidence env var in runner: checkout .env must not inject them.
  const noEnvOut = join(f.root, 'dotenv-uat-none')
  const noEnvRun = spawnSync(process.execPath, [launcher, 'shared-docs', 'promote-guides',
    '--mode', 'preview', '--repo', f.upstream, '--dev', f.dev,
    '--uat-build', evidence.release.jenkinsBuildIdentity, '--page', 'first', '--out', noEnvOut],
  { cwd: f.master, encoding: 'utf8', env: baseEnv })
  expect(noEnvRun.status, noEnvRun.stderr || noEnvRun.stdout).toBe(1)
  expect(JSON.parse(readFileSync(join(noEnvOut, 'promotion-preview.json'), 'utf8'))).toMatchObject({
    observation: 'uat-evidence', status: 'paused',
    deployment: { status: 'unavailable', reason: expect.stringContaining('VDC_JENKINS_EVIDENCE_ROOT') },
  })

  // 2. Only root in runner: checkout .env must not inject VDC_JENKINS_EVIDENCE_PROTECTION.
  const noProtOut = join(f.root, 'dotenv-uat-no-prot')
  const noProtRun = spawnSync(process.execPath, [launcher, 'shared-docs', 'promote-guides',
    '--mode', 'preview', '--repo', f.upstream, '--dev', f.dev,
    '--uat-build', evidence.release.jenkinsBuildIdentity, '--page', 'first', '--out', noProtOut],
  { cwd: f.master, encoding: 'utf8', env: { ...baseEnv, VDC_JENKINS_EVIDENCE_ROOT: evidence.root } })
  expect(noProtRun.status, noProtRun.stderr || noProtRun.stdout).toBe(1)
  expect(JSON.parse(readFileSync(join(noProtOut, 'promotion-preview.json'), 'utf8'))).toMatchObject({
    observation: 'uat-evidence', status: 'paused',
    deployment: { status: 'unavailable', reason: expect.stringContaining('VDC_JENKINS_EVIDENCE_PROTECTION') },
  })

  // 3. Valid runner env for --uat-build and replay --uat-record: child git sees hardened config and no token/dotenv leakage.
  const okOut = join(f.root, 'dotenv-uat-ok')
  const okRun = spawnSync(process.execPath, [launcher, 'shared-docs', 'promote-guides',
    '--mode', 'preview', '--repo', f.upstream, '--dev', f.dev,
    '--uat-build', evidence.release.jenkinsBuildIdentity, '--page', 'first', '--out', okOut],
  { cwd: f.master, encoding: 'utf8', env: { ...baseEnv, VDC_JENKINS_EVIDENCE_ROOT: evidence.root, VDC_JENKINS_EVIDENCE_PROTECTION: 'kernel-read-only-mount' } })
  expect(okRun.status, okRun.stderr || okRun.stdout).toBe(0)

  const replayOut = join(f.root, 'dotenv-replay-ok')
  const replayRun = spawnSync(process.execPath, [launcher, 'shared-docs', 'promote-guides',
    '--mode', 'preview', '--repo', f.upstream, '--dev', f.dev,
    '--uat-record', f.recordPath, '--out', replayOut],
  { cwd: f.master, encoding: 'utf8', env: baseEnv })
  expect(replayRun.status, replayRun.stderr || replayRun.stdout).toBe(0)

  const traceLines = readFileSync(gitLog, 'utf8').trim().split('\n')
  expect(traceLines.length).toBeGreaterThan(0)
  expect(new Set(traceLines)).toEqual(new Set(['|1|/dev/null|']))
})

it('accepts a single page title before explicit section anchors and rejects multiple H1s', async () => {
  for (const title of ['# NGRAM', '# NGRAM\n\n# Duplicate']) {
    const f = await fixture({ title })
    const out = join(f.root, 'headings')
    const command = deploymentPreview(f, deploymentFixture(f), out)
    const report = JSON.parse(readFileSync(join(out, 'promotion-preview.json'), 'utf8'))
    if (title === '# NGRAM') {
      expect(command.status, command.stderr || command.stdout).toBe(0)
      expect(report.comparison.status).toBe('matched')
    } else {
      expect(command.status).toBe(1)
      expect(report.comparison).toMatchObject({ status: 'blocked', reason: expect.stringMatching(/heading anchor map/) })
    }
  }
})

it('proves only unique static anchors visible on the current target, including disclosure aliases', async () => {
  const f = await fixture({
    dependencyHref: 'https://docs.zilliz.com/docs/byoc/other#Filter-execution',
    title: '# Index\n\n<details id="String-pattern-indexes">\n<summary>Filters</summary>\n</details>\n\n[Filters](#String-pattern-indexes)',
  })
  const evidence = deploymentFixture(f)
  const alias = '<a id="Filter-execution"></a>'
  const disclosure = '<details id="Filter-execution">\n<summary>Filters</summary>\n</details>'
  const next = `<NextChannel action="include">\n\n${alias}\n\n</NextChannel>`
  for (const [name, body, blocked] of [
    ['current', `<NextChannel action="exclude">\n\n${disclosure}\n\n</NextChannel>\n\n${next}`, false],
    ['next-only', next, true],
    ['code', '```html\n' + alias + '\n```', true],
    ['duplicate', disclosure + '\n\n' + alias, true],
  ] as const) {
    put(f.dev, 'content/en/byoc/tutorials/other.md', `---\nslug: /other\ntitle: Other\ntoken: feishu-old-other\n---\n\n${body}\n`)
    commit(f.dev, `Target anchor ${name}`)
    const out = join(f.root, name)
    const command = deploymentPreview(f, evidence, out)
    const report = JSON.parse(readFileSync(join(out, 'promotion-preview.json'), 'utf8'))
    expect(command.status, JSON.stringify(report.comparison)).toBe(blocked ? 1 : 0)
    if (blocked) expect(report.comparison.reason).toMatch(/anchor dependency|unambiguous explicit anchor map/)
    else expect(report.comparison.status).toBe('matched')
  }
})

it('stages each immutable image once for both renditions and channels, keeping local replay offline', async () => {
  const f = await fixture({ secondEligible: true, externalImages: true, title: '# NGRAM' })
  const mounted = deploymentFixture(f)
  const preload = join(f.root, 'published-image.cjs')
  const log = join(f.root, 'image-requests.txt')
  writeFileSync(preload, `
    globalThis.fetch = async (url, options) => {
      require('node:fs').appendFileSync(${JSON.stringify(log)}, url + '\\n')
      if (url !== '${publishedImageBase}/${imageObject}' || options.redirect !== 'error') throw Error('Unsafe image request')
      return new Response(Buffer.from('${imageBytes.toString('base64')}', 'base64'))
    }
  `)
  const evidence = { ...mounted, env: { ...mounted.env, NODE_OPTIONS: `--require=${preload}` } }
  const out = join(f.root, 'images')
  const command = deploymentPreview(f, evidence, out, null)
  expect(command.status, command.stderr || command.stdout).toBe(0)
  const path = join(out, 'promotion-preview.json')
  const report = JSON.parse(readFileSync(path, 'utf8'))
  expect(report.pages.filter((row: { status: string }) => row.status === 'eligible').map((row: { page: string }) => row.page))
    .toEqual(['first', 'second'])
  const prepared = deploymentPrepare(f, evidence, path, 'all-eligible', join(f.root, 'image-prepare'))
  expect(prepared.command.status, prepared.command.stderr || prepared.command.stdout).toBe(0)
  expect(prepared.report.status).toBe('prepared')
  preview(f)
  const offline = prepare(f, 'first', 'local-replay', ['--require', preload])
  expect(offline.command.status).toBe(1)
  expect(offline.report.pages[0].reason).toContain('IMAGE_FETCH_FAILED')
  expect(readFileSync(log, 'utf8')).toEqual(`${publishedImageBase}/${imageObject}\n`.repeat(2))
})

it('holds a deployment preview for a page whose next pin advanced after deployment', async () => {
  const f = await fixture()
  const out = join(f.root, 'stale')
  const command = deploymentPreview(f, deploymentFixture(f), out, 'third')
  expect(command.status, command.stderr || command.stdout).toBe(1)
  const report = JSON.parse(readFileSync(join(out, 'promotion-preview.json'), 'utf8'))
  expect(report).toMatchObject({ observation: 'uat-evidence', status: 'paused', page: 'third',
    deployment: { status: 'record-validated' }, comparison: { status: 'blocked', reason: expect.stringMatching(/locked next changed/i) } })
  expect(readdirSync(out)).toEqual(['promotion-preview.json'])
})

it('holds a deployment preview when BYOC evidence is missing', async () => {
  const f = await fixture({ omittedTarget: true })
  const out = join(f.root, 'missing-target')
  const command = deploymentPreview(f, deploymentFixture(f), out)
  expect(command.status, command.stderr || command.stdout).toBe(1)
  const report = JSON.parse(readFileSync(join(out, 'promotion-preview.json'), 'utf8'))
  expect(report).toMatchObject({ observation: 'uat-evidence', status: 'paused',
    deployment: { status: 'record-validated' }, comparison: { status: 'blocked', reason: expect.stringMatching(/cover every configured/i) } })
  expect(readdirSync(out)).toEqual(['promotion-preview.json'])
})

it('keeps repositories and output paths separate from the mounted deployment evidence', async () => {
  const f = await fixture()
  const evidence = deploymentFixture(f, join(f.master, 'trusted'))
  const out = join(f.root, 'overlapping-root')
  expect(deploymentPreview(f, evidence, out).status).toBe(1)
  const report = JSON.parse(readFileSync(join(out, 'promotion-preview.json'), 'utf8'))
  expect(report).toMatchObject({ status: 'paused', deployment: { status: 'unavailable', reason: expect.stringMatching(/must not overlap/i) } })
  expect(readdirSync(join(evidence.root, 'evidence')).sort()).toEqual(['prod-records.json', 'resolved-images.json', 'uat-records.json'])
})

it('protects the whole Git worktree when the request names a subdirectory', async () => {
  const f = await fixture()
  const evidence = deploymentFixture(f, join(f.dev, 'trusted'))
  const devSubdirectory = { ...f, dev: join(f.dev, 'content') }

  const insideWorktree = join(f.dev, 'preview')
  const outputOverlap = deploymentPreview(devSubdirectory, evidence, insideWorktree)
  expect(outputOverlap.status).toBe(2)
  expect(outputOverlap.stdout).toContain('overlaps input data')
  expect(existsSync(insideWorktree)).toBe(false)

  const outsideWorktree = join(f.root, 'preview')
  const evidenceOverlap = deploymentPreview(devSubdirectory, evidence, outsideWorktree)
  expect(evidenceOverlap.status).toBe(1)
  const report = JSON.parse(readFileSync(join(outsideWorktree, 'promotion-preview.json'), 'utf8'))
  expect(report).toMatchObject({ status: 'paused', deployment: { status: 'unavailable', reason: expect.stringMatching(/must not overlap/i) } })
})

it('holds a deployment preview before using a local Git history overlay or shallow repository', async () => {
  const f = await fixture()
  const evidence = deploymentFixture(f)
  put(f.dev, '.git/info/grafts', '')
  const out = join(f.root, 'grafted')
  const command = deploymentPreview(f, evidence, out)
  expect(command.status, command.stderr || command.stdout).toBe(1)
  const report = JSON.parse(readFileSync(join(out, 'promotion-preview.json'), 'utf8'))
  expect(report).toMatchObject({ status: 'paused',
    deployment: { status: 'record-validated' }, comparison: { status: 'blocked', reason: expect.stringMatching(/Git grafts/i) } })
  expect(readdirSync(out)).toEqual(['promotion-preview.json'])

  rmSync(join(f.dev, '.git/info/grafts'))
  put(f.master, '.git/shallow', `${f.currentMaster}\n`)
  const shallowOut = join(f.root, 'shallow')
  const shallowCommand = deploymentPreview(f, evidence, shallowOut)
  expect(shallowCommand.status, shallowCommand.stderr || shallowCommand.stdout).toBe(1)
  const shallowReport = JSON.parse(readFileSync(join(shallowOut, 'promotion-preview.json'), 'utf8'))
  expect(shallowReport).toMatchObject({ status: 'paused',
    deployment: { status: 'record-validated' }, comparison: { status: 'blocked', reason: expect.stringMatching(/shallow Git history/i) } })
  expect(readdirSync(shallowOut)).toEqual(['promotion-preview.json'])
})

it('protects a worktree with a trailing space in its canonical path', async () => {
  const f = await fixture()
  const dev = f.dev + ' '
  renameSync(f.dev, dev)
  mkdirSync(f.dev)
  const evidence = deploymentFixture(f)
  const out = join(dev, 'preview')
  const command = deploymentPreview({ ...f, dev: join(dev, 'content') }, evidence, out)
  expect(command.status).toBe(2)
  expect(command.stdout).toContain('overlaps input data')
  expect(existsSync(out)).toBe(false)
})

it('checks grafts in spaced Git and common directories even when a lookalike exists', async () => {
  const f = await fixture()
  const gitDir = join(f.root, 'metadata ')
  git(f.dev, 'init', '--separate-git-dir', gitDir)
  mkdirSync(gitDir.trimEnd())
  const linked = join(f.root, 'linked')
  git(f.dev, 'worktree', 'add', '--detach', linked)
  put(gitDir, 'info/grafts', '')
  const evidence = deploymentFixture(f)
  for (const [name, dev] of [['separate', f.dev], ['linked', linked]]) {
    const out = join(f.root, `${name}-preview`)
    const command = deploymentPreview({ ...f, dev }, evidence, out)
    expect(command.status, command.stderr || command.stdout).toBe(1)
    const report = JSON.parse(readFileSync(join(out, 'promotion-preview.json'), 'utf8'))
    expect(report).toMatchObject({ status: 'paused', comparison: { status: 'blocked', reason: expect.stringMatching(/Git grafts/i) } })
  }
})

it('prepares one selected page and the fixed eligible group as exact patches', async () => {
  const f = await fixture({ secondEligible: true })
  const reviewed = preview(f)
  expect(reviewed.pages.filter((page: { status: string }) => page.status === 'eligible').map((page: { page: string }) => page.page)).toEqual(['first', 'second'])
  const before = readFileSync(join(f.dev, 'content/en/guides/tutorials/first.mdx'), 'utf8')
  expect(before).toContain('<NextChannel action="exclude">')
  expect(before).toContain('<NextChannel action="include">')
  expect(before).toContain('Version A.')
  expect(before).toContain('Version B.')

  const single = prepare(f, 'first')
  expect(single.command.status, single.command.stderr || single.command.stdout).toBe(0)
  expect(single.report).toMatchObject({ observation: 'replay', status: 'prepared', selected: ['first'],
    pages: [{ page: 'first', lock: { from: { current: f.a, next: f.b }, to: { current: f.b, next: f.b } },
      views: [{ manual: 'guides' }, { manual: 'guides-byoc' }] }] })
  expect(single.report.patchSha256).toBe(sha256(readFileSync(single.patch)))
  for (const view of single.report.pages[0].views) expect(view.uatViewSha256).toBe(view.candidateProdViewSha256)

  const isolated = join(f.root, 'isolated')
  git(f.root, 'clone', '-q', f.master, isolated)
  git(isolated, 'apply', '--check', single.patch)
  git(isolated, 'apply', single.patch)
  expect(git(isolated, 'diff', '--name-only').trim()).toBe(`${group}/pages/first/lock.yaml`)
  expect(readFileSync(join(isolated, group, 'pages/first/lock.yaml'), 'utf8')).toBe(lock(f.b, f.b))
  const built = await buildFixture(isolated, f.upstream, f.dev, 'first', join(f.root, 'candidate-built'))
  for (const output of built.values()) {
    expect(output).toContain('Version B.')
    expect(output).toContain('version = "B"')
    expect(output).toContain('{#setup}')
    expect(output).toContain('[setup](#setup)')
    expect(output).toContain(`${imageBase}/${imageObject}`)
    expect(output).not.toMatch(/Version A\.|NextChannel/)
  }

  const all = prepare(f, 'all-eligible', 'all')
  expect(all.command.status, all.command.stderr || all.command.stdout).toBe(0)
  expect(all.report).toMatchObject({ status: 'prepared', selected: ['first', 'second'] })
  git(f.master, 'apply', '--check', all.patch)
  expect(readFileSync(all.patch, 'utf8').match(/^diff --git.*$/gm)).toEqual(['first', 'second'].map(page =>
    `diff --git a/${group}/pages/${page}/lock.yaml b/${group}/pages/${page}/lock.yaml`))
  expect(git(f.master, 'status', '--porcelain')).toBe('')
  const preload = join(f.root, 'fail-report-link.cjs')
  writeFileSync(preload, [
    'const fs = require("node:fs/promises")',
    'const link = fs.link',
    'fs.link = async (from, to) => {',
    '  if (to.endsWith("/promotion-result.json")) throw new Error("Injected report publication failure")',
    '  return link(from, to)',
    '}',
    'require("node:module").syncBuiltinESMExports()',
  ].join('\n'))
  const failed = prepare(f, 'first', 'publication-failed', ['--require', preload])
  expect(failed.command.status).toBe(1)
  expect(failed.report).toMatchObject({ status: 'paused', reasons: [expect.stringMatching(/Injected report publication failure/)] })
  expect(existsSync(failed.patch)).toBe(false)
  if (process.env.ZDOC_KEEP_PROMOTION_REPLAY === '1') {
    scratch.splice(scratch.indexOf(f.root), 1)
    process.stdout.write(`WP13 replay sample: ${f.root}\n`)
  }
})

it('holds every pick when one deployed artifact cannot be independently reproduced', async () => {
  const f = await fixture({ secondEligible: true, mismatchedOutput: 'second' })
  preview(f)
  const outcome = prepare(f, 'all-eligible')
  expect(outcome.command.status).toBe(1)
  expect(outcome.report).toMatchObject({ observation: 'replay', status: 'paused', selected: ['first', 'second'], pages: [
    { page: 'first', views: expect.any(Array) }, { page: 'second', reason: expect.stringMatching(/differs from deployed UAT/) },
  ] })
  expect(existsSync(outcome.patch)).toBe(false)
})

it('holds stale or altered preview input and reports empty or rejected picks without a patch', async () => {
  const f = await fixture()
  const original = preview(f)
  const empty = prepare(f, '', 'empty')
  expect(empty.command.status).toBe(0)
  expect(empty.report).toMatchObject({ status: 'empty', selected: [], pages: [] })
  expect(existsSync(empty.patch)).toBe(false)

  const blocked = prepare(f, 'first,third', 'blocked')
  expect(blocked.command.status).toBe(1)
  expect(blocked.report.reasons).toEqual([expect.stringMatching(/^third: Locked next changed/)])
  expect(existsSync(blocked.patch)).toBe(false)

  const file = join(f.root, 'preview/promotion-preview.json')
  original.pages[1].status = 'eligible'
  writeFileSync(file, json(original))
  const edited = prepare(f, 'all-eligible', 'edited')
  expect(edited.command.status).toBe(1)
  expect(edited.report.reasons[0]).toMatch(/preview no longer matches/i)
  expect(existsSync(edited.patch)).toBe(false)
  original.pages[1].status = 'unnecessary'
  writeFileSync(file, json(original))

  const envelope = JSON.parse(readFileSync(f.recordPath, 'utf8'))
  envelope.release.jenkinsBuildIdentity = 'vdc-jenkins/english-uat/2'
  writeFileSync(f.recordPath, json(envelope))
  const swapped = prepare(f, 'all-eligible', 'swapped')
  expect(swapped.command.status).toBe(1)
  expect(existsSync(swapped.patch)).toBe(false)
  envelope.release.jenkinsBuildIdentity = 'vdc-jenkins/english-uat/1'
  writeFileSync(f.recordPath, json(envelope))

  put(f.master, `${group}/pages/first/lock.yaml`, lock(f.a, f.c))
  commit(f.master, 'Move a selected lock after preview')
  const stale = prepare(f, 'all-eligible', 'stale')
  expect(stale.command.status).toBe(1)
  expect(stale.report.reasons[0]).toMatch(/preview no longer matches/i)
  expect(existsSync(stale.patch)).toBe(false)
})

it('edits only the selected lock and channel rule lines, and holds when Cloud content drifts', async () => {
  const f = await fixture({ channelRules: true })
  preview(f)
  const result = prepare(f, 'first')
  expect(result.command.status, result.command.stderr || result.command.stdout).toBe(0)
  const isolated = join(f.root, 'rules-candidate')
  git(f.root, 'clone', '-q', f.master, isolated)
  git(isolated, 'apply', '--check', result.patch)
  git(isolated, 'apply', result.patch)
  expect(git(isolated, 'diff', '--name-only').trim().split('\n')).toEqual(['lock.yaml', 'page.yaml'].map(file => `${group}/pages/first/${file}`))
  const config = readFileSync(join(isolated, group, 'pages/first/page.yaml'), 'utf8')
  expect(config).toContain('# Review note outside both rules.')
  expect(config).toContain('    content: {file: new.md}')
  expect(config).not.toMatch(/channel:|old\.md/)
  const rebuilt = await buildFixture(isolated, f.upstream, f.dev, 'first', join(f.root, 'rule-output'))
  for (const output of rebuilt.values()) expect(output).toContain('Accepted Cloud settings.')

  put(f.master, `${group}/pages/first/new.md`, 'Changed after UAT.\n')
  commit(f.master, 'Alter the accepted Cloud dependency')
  const stale = prepare(f, 'first', 'cloud-drift')
  expect(stale.command.status).toBe(1)
  expect(existsSync(stale.patch)).toBe(false)
  const out = join(f.root, 'cloud-drift-preview')
  expect(cli(f, ['--mode', 'preview', '--out', out]).status).toBe(0)
  const fresh = JSON.parse(readFileSync(join(out, 'promotion-preview.json'), 'utf8'))
  expect(fresh.pages[0]).toMatchObject({ status: 'blocked', reason: expect.stringMatching(/Cloud content changed after UAT/) })
})

it('holds an entire release group when an absolute cross-manual link targets a NEXT route', async () => {
  const url = 'https://docs.zilliz.com/docs/byoc/other?from=guides'
  const f = await fixture({ secondEligible: true, dependencyHref: url })
  expect(git(f.dev, 'show', `${f.devBaseline}:content/en/byoc/tutorials/other.md`)).toContain('Historical page.')
  expect(git(f.dev, 'show', `${f.deployed}:content/en/byoc/tutorials/other.md`)).toContain('channel: next')
  expect(git(f.dev, 'show', `${f.deployed}:content/en/guides/tutorials/first.mdx`)).toContain(url)
  preview(f)

  const result = prepare(f, 'all-eligible')
  expect(result.command.status, result.command.stderr || result.command.stdout).toBe(1)
  expect(result.report).toMatchObject({ status: 'paused', selected: ['first', 'second'], pages: [
    { page: 'first', reason: expect.stringContaining(`Unproved current page dependency: guides ${url}`) },
    { page: 'second', views: expect.any(Array) },
  ] })
  expect(existsSync(result.patch)).toBe(false)
  expect(git(f.master, 'status', '--porcelain')).toBe('')
  expect(git(f.dev, 'status', '--porcelain')).toBe('')
  const externalOnly = prepare(f, 'second', 'external-only')
  expect(externalOnly.command.status, externalOnly.command.stderr || externalOnly.command.stdout).toBe(0)
  expect(externalOnly.report).toMatchObject({ status: 'prepared', selected: ['second'] })
})

it('holds a Cloud link to a current page whose BYOC copy shares a NEXT token', async () => {
  const url = 'https://docs.zilliz.com/docs/other'
  const f = await fixture({ dependencyHref: url })
  const cloud = git(f.dev, 'show', `${f.deployed}:content/en/guides/tutorials/other.md`)
  const byoc = git(f.dev, 'show', `${f.deployed}:content/en/byoc/tutorials/other.md`)
  expect(cloud).toContain('token: feishu-old-other')
  expect(cloud).not.toContain('channel: next')
  expect(byoc).toContain('token: feishu-old-other')
  expect(byoc).toContain('channel: next')
  preview(f)
  const result = prepare(f, 'first')
  expect(result.command.status, result.command.stderr || result.command.stdout).toBe(1)
  expect(result.report).toMatchObject({ status: 'paused', pages: [
    { page: 'first', reason: expect.stringContaining(`Unproved current page dependency: guides ${url} (NEXT route)`) },
  ] })
  expect(existsSync(result.patch)).toBe(false)
})

it('holds selected routes that share their token with a NEXT Reference page', async () => {
  const f = await fixture({ nextAliasForSelected: true })
  preview(f)
  const result = prepare(f, 'first')
  expect(result.command.status, result.command.stderr || result.command.stdout).toBe(1)
  expect(result.report).toMatchObject({ status: 'paused', pages: [
    { page: 'first', reason: expect.stringContaining('Selected route is gated on English Prod: /docs/first') },
  ] })
  expect(existsSync(result.patch)).toBe(false)
})

it.each(['missing', 'mismatched'] as const)('holds a selected page with %s historical dev inventory', async devInventory => {
  const f = await fixture({ devInventory })
  expect(preview(f).pages[0].status).toBe('eligible')
  const result = prepare(f, 'first')
  expect(result.command.status).toBe(1)
  expect(result.report).toMatchObject({ status: 'paused', pages: [
    { page: 'first', reason: expect.stringContaining('Historical dev inventory missing or mismatched: content/en/byoc/tutorials/other.md') },
  ] })
  expect(existsSync(result.patch)).toBe(false)
})

it.each([
  ['targets', /snapshot publication targets do not match receipt renditions/],
  ['navigation', /receipt navigation differs from effective snapshot/],
] as const)('holds a page when committed snapshot %s disagrees with its receipt', async (snapshotMismatch, reason) => {
  const f = await fixture({ snapshotMismatch })
  expect(preview(f).pages[0]).toMatchObject({ status: 'blocked', reason: expect.stringMatching(reason) })
  const result = prepare(f, 'first')
  expect(result.command.status).toBe(1)
  expect(existsSync(result.patch)).toBe(false)
})

it.each(['lock.yaml', 'page.yaml'] as const)('holds the page when committed %s contains invalid UTF-8', async malformedYaml => {
  const f = await fixture({ malformedYaml })
  expect(preview(f).pages[0]).toMatchObject({ status: 'blocked', reason: expect.stringContaining(`Editable ${malformedYaml} must round-trip as UTF-8`) })
  const result = prepare(f, 'first')
  expect(result.command.status).toBe(1)
  expect(existsSync(result.patch)).toBe(false)
})

it('classifies all active Guides pages deterministically for multi-page --uat-build previews and fast-rejects prepare', async () => {
  const f = await fixture({ reverseActive: true })
  const evidence = deploymentFixture(f)
  const out = join(f.root, 'uat-multipage')
  const secondOut = join(f.root, 'uat-multipage-repeat')
  const command = deploymentPreview(f, evidence, out, null)
  expect(command.status, command.stderr || command.stdout).toBe(0)
  const repeat = deploymentPreview(f, evidence, secondOut, null)
  expect(repeat.status, repeat.stderr || repeat.stdout).toBe(0)
  const raw = readFileSync(join(out, 'promotion-preview.json'), 'utf8')
  expect(raw).toBe(readFileSync(join(secondOut, 'promotion-preview.json'), 'utf8'))
  const report = JSON.parse(raw)
  expect(report).toMatchObject({
    schema_version: 1,
    observation: 'uat-evidence',
    status: 'preview',
    build: evidence.release.jenkinsBuildIdentity,
    baseline: { master: f.currentMaster, dev: f.deployed, upstream: f.c },
    deployment: { status: 'record-validated', record: evidence.release, recordSha256: expect.stringMatching(/^[0-9a-f]{64}$/) },
    imageLabels: { status: 'pending' },
    operatorAcceptance: { status: 'pending' },
    openUpdatePrs: { status: 'unobserved' },
  })
  expect(report).not.toHaveProperty('page')
  expect(report).not.toHaveProperty('comparison')
  expect(report).not.toHaveProperty('reason')
  expect(report.pages.map((page: { page: string; status: string }) => [page.page, page.status])).toEqual([
    ['first', 'eligible'], ['second', 'unnecessary'], ['third', 'blocked'],
  ])
  expect(report.pages[0]).toMatchObject({
    page: 'first', status: 'eligible', lock: { current: f.a, next: f.b }, acceptedNext: f.b,
    targets: [{ manual: 'guides' }, { manual: 'guides-byoc' }],
    views: [{ manual: 'guides' }, { manual: 'guides-byoc' }],
  })
  for (const view of report.pages[0].views) expect(view.uatViewSha256).toBe(view.candidateProdViewSha256)
  expect(report.pages[1]).toMatchObject({
    page: 'second', status: 'unnecessary', lock: { current: f.b, next: f.b }, acceptedNext: f.b,
    targets: [{ manual: 'guides' }, { manual: 'guides-byoc' }],
  })
  expect(report.pages[1]).not.toHaveProperty('views')
  expect(report.pages[2]).toMatchObject({ page: 'third', status: 'blocked', reason: expect.stringMatching(/locked next changed/i) })
  expect(report.pages[2]).not.toHaveProperty('views')
  expect(command.stdout).toContain('Guides UAT evidence preview written. 1 eligible, 1 unnecessary, 1 blocked.')
  expect(command.stdout).toContain('Image label verification and operator acceptance are pending. Open update PRs were not checked.')
  expect(readdirSync(out)).toEqual(['promotion-preview.json'])
  expect(git(f.master, 'status', '--porcelain')).toBe('')
  expect(git(f.dev, 'status', '--porcelain')).toBe('')

  // Prepare fast-rejects multi-page uat-evidence reports before reading --uat-record.
  const uatPrepareOut = join(f.root, 'uat-multipage-prepare')
  rmSync(f.recordPath)
  const uatPrepare = cli(f, ['--mode', 'prepare', '--preview', join(out, 'promotion-preview.json'), '--pages', 'all-eligible', '--out', uatPrepareOut])
  expect(uatPrepare.status, uatPrepare.stderr || uatPrepare.stdout).toBe(1)
  expect(uatPrepare.stdout).toContain('Prepare requires a replay preview, not a uat-evidence preview.')
  expect(readdirSync(uatPrepareOut)).toEqual(['promotion-result.json'])

  // Pauses globally and clears pages when Git grafts are present.
  put(f.dev, '.git/info/grafts', '')
  const graftedOut = join(f.root, 'uat-multipage-grafted')
  const grafted = deploymentPreview(f, evidence, graftedOut, null)
  expect(grafted.status, grafted.stderr || grafted.stdout).toBe(1)
  expect(JSON.parse(readFileSync(join(graftedOut, 'promotion-preview.json'), 'utf8'))).toMatchObject({
    observation: 'uat-evidence', status: 'paused', pages: [], reason: expect.stringMatching(/Git grafts/i),
  })
})

it('blocks single-target, tampered, and empty-manifest pages accurately in multi-page --uat-build previews', async () => {
  const unchanged = await fixture({ cloudOnlyPage: 'second' })
  const unchangedOut = join(unchanged.root, 'already-promoted')
  const verified = deploymentPreview(unchanged, deploymentFixture(unchanged), unchangedOut, null)
  expect(verified.status, verified.stderr || verified.stdout).toBe(0)
  const existing = JSON.parse(readFileSync(join(unchangedOut, 'promotion-preview.json'), 'utf8'))
  expect(existing.pages[1]).toMatchObject({ page: 'second', status: 'unnecessary' })

  const missingByoc = await fixture({ secondEligible: true, cloudOnlyPage: 'first' })
  const missingByocOut = join(missingByoc.root, 'cloud-only')
  const missingByocRun = deploymentPreview(missingByoc, deploymentFixture(missingByoc), missingByocOut, null)
  expect(missingByocRun.status, missingByocRun.stderr || missingByocRun.stdout).toBe(0)
  const missingByocReport = JSON.parse(readFileSync(join(missingByocOut, 'promotion-preview.json'), 'utf8'))
  expect(missingByocReport.pages.map((page: { page: string; status: string }) => [page.page, page.status])).toEqual([
    ['first', 'blocked'], ['second', 'eligible'], ['third', 'blocked'],
  ])
  expect(missingByocReport.pages[0].reason).toMatch(/requires both English Cloud and BYOC targets/i)
  expect(missingByocReport.pages[1].views).toHaveLength(2)

  const tampered = await fixture({ secondEligible: true, mismatchedOutput: 'first' })
  const tamperedOut = join(tampered.root, 'tampered')
  const tamperedRun = deploymentPreview(tampered, deploymentFixture(tampered), tamperedOut, null)
  expect(tamperedRun.status, tamperedRun.stderr || tamperedRun.stdout).toBe(0)
  const tamperedReport = JSON.parse(readFileSync(join(tamperedOut, 'promotion-preview.json'), 'utf8'))
  expect(tamperedReport.pages.map((page: { page: string; status: string }) => [page.page, page.status])).toEqual([
    ['first', 'blocked'], ['second', 'eligible'], ['third', 'blocked'],
  ])
  expect(tamperedReport.pages[0].reason).toMatch(/differs from deployed UAT/i)
  expect(tamperedReport.pages[0]).not.toHaveProperty('views')
  expect(tamperedReport.pages[1].views).toHaveLength(2)

  const empty = await fixture({ emptyActive: true })
  const emptyOut = join(empty.root, 'empty')
  const emptyRun = deploymentPreview(empty, deploymentFixture(empty), emptyOut, null)
  expect(emptyRun.status, emptyRun.stderr || emptyRun.stdout).toBe(0)
  expect(JSON.parse(readFileSync(join(emptyOut, 'promotion-preview.json'), 'utf8'))).toMatchObject({
    observation: 'uat-evidence', status: 'preview', pages: [],
  })
})

it('previews all active Guides pages via --jenkins-build with one initial fetch, one reobserve, drift pausing, and zero credential leakage', async () => {
  const f = await fixture({ secondEligible: true })
  put(f.master, '.env', [
    'VDC_JENKINS_PREVIEW_ORIGIN=https://untrusted.example.invalid',
    'VDC_JENKINS_PREVIEW_JOB=untrusted/job',
    'VDC_JENKINS_PREVIEW_USER=untrusted',
    'VDC_JENKINS_PREVIEW_API_TOKEN=dotenv-leaked-token',
    'GIT_CONFIG_GLOBAL=/tmp/untrusted-gitconfig',
  ].join('\n'))
  const evidence = jenkinsResponses(f.deployed)
  const replies = jenkinsReplies(evidence)
  git(f.dev, 'commit', '--allow-empty', '-qm', 'Advance dev without republishing pages')
  const devHead = git(f.dev, 'rev-parse', 'HEAD').trim()

  const run = jenkinsCli(f, 'jenkins-multipage', [...replies, ...replies], { page: null, traceGit: true })
  expect(run.command.status, run.command.stderr || run.command.stdout).toBe(0)
  expect(run.report).toMatchObject({
    schema_version: 1,
    observation: 'jenkins-direct',
    status: 'preview',
    build: jenkinsNumber,
    baseline: { master: f.currentMaster, dev: devHead, upstream: f.c },
    deployment: {
      status: 'build-validated', job: jenkinsJob, number: jenkinsNumber, buildId: evidence.archive.jenkins_build_id,
      stage: { id: '131', name: 'uat-en', status: 'SUCCESS' }, archivePath: 'output.json',
      archiveSha256: sha256(replies[2].body!), buildMetadataSha256: sha256(replies[0].body!), stagesSha256: sha256(replies[1].body!),
      sourceSha: f.deployed, finalDeployedDigest: jenkinsDigest,
    },
    imageLabels: { status: 'pending' },
    operatorAcceptance: { status: 'pending' },
    openUpdatePrs: { status: 'unobserved' },
  })
  expect(run.report).not.toHaveProperty('page')
  expect(run.report).not.toHaveProperty('comparison')
  expect(run.report.pages.map((page: { page: string; status: string }) => [page.page, page.status])).toEqual([
    ['first', 'eligible'], ['second', 'eligible'], ['third', 'blocked'],
  ])
  for (const page of run.report.pages.slice(0, 2)) {
    expect(page.views).toHaveLength(2)
    for (const view of page.views) expect(view.uatViewSha256).toBe(view.candidateProdViewSha256)
  }
  expect(run.report.pages[2].reason).toMatch(/locked next changed/i)
  expect(run.command.stdout).toContain('Guides Jenkins UAT evidence preview written. 2 eligible, 0 unnecessary, 1 blocked.')
  expect(readdirSync(run.out)).toEqual(['promotion-preview.json'])
  expect(new Set(readFileSync(run.gitLog, 'utf8').trim().split('\n'))).toEqual(new Set(['absent']))
  const outputBundle = run.command.stdout + run.command.stderr + JSON.stringify(run.report)
  expect(outputBundle).not.toContain(jenkinsCredentials.token)
  expect(outputBundle).not.toContain('dotenv-leaked-token')
  expect(outputBundle).not.toContain('registry.example.invalid')
  const metadata = new URL('api/json', jenkinsBuildUrl)
  metadata.searchParams.set('tree', 'number,building,result,url,artifacts[fileName,relativePath]')
  const urls = [metadata.href, jenkinsBuildUrl + 'wfapi/describe', jenkinsBuildUrl + 'artifact/output.json']
  expect(run.requests.map(request => request.url)).toEqual([...urls, ...urls])

  // Mid-flight Jenkins archive drift pauses multi-page preview and clears stale pages.
  const drifted = jenkinsCli(f, 'jenkins-multipage-drift', [...replies, replies[0], replies[1], { body: replies[2].body + '\n' }], { page: null })
  assertJenkinsPaused(drifted, /output\.json changed/, 6)
  expect(drifted.report).toMatchObject({
    observation: 'jenkins-direct', status: 'paused',
    deployment: { status: 'changed' },
    pages: [],
    reason: 'Deployment evidence changed during UAT preview',
  })

  // Mid-flight Git ref drift after reobserve pauses multi-page preview and clears stale pages.
  const refDrift = jenkinsCli(f, 'jenkins-multipage-git-drift', [...replies, replies[0], replies[1],
    { ...replies[2], moveRef: { repo: f.dev, commit: f.devBaseline } }], { page: null })
  expect(refDrift.command.status, refDrift.command.stderr || refDrift.command.stdout).toBe(1)
  expect(refDrift.report).toMatchObject({
    observation: 'jenkins-direct', status: 'paused',
    deployment: { status: 'build-validated' },
    pages: [],
    reason: 'Pinned repositories changed during UAT preview',
  })
  expect(refDrift.requests).toHaveLength(6)

  // Prepare fast-rejects multi-page jenkins-direct reports before loading replay evidence.
  const prepareOut = join(f.root, 'jenkins-multipage-prepare')
  rmSync(f.recordPath)
  const prepareRun = cli(f, ['--mode', 'prepare', '--preview', run.reportPath, '--pages', 'all-eligible', '--out', prepareOut])
  expect(prepareRun.status, prepareRun.stderr || prepareRun.stdout).toBe(1)
  expect(prepareRun.stdout).toContain('Prepare requires a replay preview, not a jenkins-direct preview.')
  expect(readdirSync(prepareOut)).toEqual(['promotion-result.json'])
})

it('[8-2] prepares exact promotion patches from authenticated --uat-build evidence and removes generated channel wrappers on rebuild', async () => {
  const f = await fixture({ secondEligible: true, channelRules: true })
  const evidence = deploymentFixture(f)
  const previewOut = join(f.root, 'uat-prepare-preview')
  const previewRun = deploymentPreview(f, evidence, previewOut, null)
  expect(previewRun.status, previewRun.stderr || previewRun.stdout).toBe(0)
  const previewPath = join(previewOut, 'promotion-preview.json')
  const previewBytes = readFileSync(previewPath)
  const previewReport = JSON.parse(previewBytes.toString('utf8'))
  expect(previewReport.pages.map((page: { page: string; status: string }) => [page.page, page.status])).toEqual([
    ['first', 'eligible'], ['second', 'eligible'], ['third', 'blocked'],
  ])

  const beforeFirst = readFileSync(join(f.dev, 'content/en/guides/tutorials/first.mdx'), 'utf8')
  expect(beforeFirst).toContain('<NextChannel action="exclude">')
  expect(beforeFirst).toContain('<NextChannel action="include">')
  expect(beforeFirst).toContain('Previous Cloud settings.')
  expect(beforeFirst).toContain('Accepted Cloud settings.')

  const prepared = deploymentPrepare(f, evidence, previewPath, 'all-eligible', join(f.root, 'uat-prepare-all'))
  expect(prepared.command.status, prepared.command.stderr || prepared.command.stdout).toBe(0)
  expect(readdirSync(prepared.out).sort()).toEqual(['promotion-result.json', 'promotion.patch'])
  const patchBytes = readFileSync(prepared.patch)
  expect(prepared.report).toMatchObject({
    schema_version: 1,
    observation: 'uat-evidence',
    status: 'prepared',
    build: evidence.release.jenkinsBuildIdentity,
    previewSha256: sha256(previewBytes),
    deployment: { status: 'record-validated', record: evidence.release, recordSha256: previewReport.deployment.recordSha256 },
    baseline: { master: f.currentMaster, dev: f.deployed, upstream: f.c },
    selected: ['first', 'second'],
    pages: [
      {
        page: 'first',
        lock: { from: { current: f.a, next: f.b }, to: { current: f.b, next: f.b } },
        edits: [`${group}/pages/first/lock.yaml`, `${group}/pages/first/page.yaml`],
        views: [{ manual: 'guides' }, { manual: 'guides-byoc' }],
      },
      {
        page: 'second',
        lock: { from: { current: f.a, next: f.b }, to: { current: f.b, next: f.b } },
        edits: [`${group}/pages/second/lock.yaml`],
        views: [{ manual: 'guides' }, { manual: 'guides-byoc' }],
      },
    ],
    reasons: [],
    patchSha256: sha256(patchBytes),
    imageLabels: { status: 'pending' },
    operatorAcceptance: { status: 'pending' },
    openUpdatePrs: { status: 'unobserved' },
  })
  for (const page of prepared.report.pages) {
    for (const view of page.views) expect(view.uatViewSha256).toBe(view.candidateProdViewSha256)
  }
  expect(prepared.command.stdout).toContain('Guides UAT promotion patch and report written.')
  expect(prepared.command.stdout).toContain('Image label verification and operator acceptance are pending. Open update PRs were not checked.')
  expect(git(f.master, 'status', '--porcelain')).toBe('')
  expect(git(f.dev, 'status', '--porcelain')).toBe('')

  // Apply the verified patch to a clean candidate clone and confirm post-promotion Prod output matches UAT with no tool-generated channel markers.
  const isolated = join(f.root, 'uat-promoted-clone')
  git(f.root, 'clone', '-q', f.master, isolated)
  git(isolated, 'apply', '--check', prepared.patch)
  git(isolated, 'apply', prepared.patch)
  expect(git(isolated, 'diff', '--name-only').trim().split('\n').sort()).toEqual([
    `${group}/pages/first/lock.yaml`,
    `${group}/pages/first/page.yaml`,
    `${group}/pages/second/lock.yaml`,
  ])
  expect(readFileSync(join(isolated, group, 'pages/first/lock.yaml'), 'utf8')).toBe(lock(f.b, f.b))
  expect(readFileSync(join(isolated, group, 'pages/second/lock.yaml'), 'utf8')).toBe(lock(f.b, f.b))
  const firstConfig = readFileSync(join(isolated, group, 'pages/first/page.yaml'), 'utf8')
  expect(firstConfig).toContain('# Review note outside both rules.')
  expect(firstConfig).toContain('    content: {file: new.md}')
  expect(firstConfig).not.toMatch(/channel:|old\.md/)
  commit(isolated, 'Apply verified UAT promotion patch')

  const rebuiltFirst = await buildFixture(isolated, f.upstream, f.dev, 'first', join(f.root, 'uat-rebuilt-first'))
  for (const output of rebuiltFirst.values()) {
    expect(output).toContain('Accepted Cloud settings.')
    expect(output).toContain('version = "B"')
    expect(output).not.toMatch(/Previous Cloud settings\.|Version A\.|NextChannel/)
  }
  const rebuiltSecond = await buildFixture(isolated, f.upstream, f.dev, 'second', join(f.root, 'uat-rebuilt-second'))
  for (const output of rebuiltSecond.values()) {
    expect(output).toContain('Version B.')
    expect(output).toContain('version = "B"')
    expect(output).not.toMatch(/Version A\.|NextChannel/)
  }

  // Empty selection succeeds without writing a patch.
  const empty = deploymentPrepare(f, evidence, previewPath, '', join(f.root, 'uat-prepare-empty'))
  expect(empty.command.status, empty.command.stderr || empty.command.stdout).toBe(0)
  expect(empty.report).toMatchObject({
    observation: 'uat-evidence', status: 'empty', selected: [], pages: [], reasons: [],
    imageLabels: { status: 'pending' }, operatorAcceptance: { status: 'pending' }, openUpdatePrs: { status: 'unobserved' },
  })
  expect(empty.report).not.toHaveProperty('patchSha256')
  expect(readdirSync(empty.out)).toEqual(['promotion-result.json'])

  // Atomic publishPrepared unlinks promotion.patch when linking promotion-result.json fails.
  const preload = join(f.root, 'uat-fail-report-link.cjs')
  writeFileSync(preload, [
    'const fs = require("node:fs/promises")',
    'const link = fs.link',
    'fs.link = async (from, to) => {',
    '  if (to.endsWith("/promotion-result.json")) throw new Error("Injected UAT report publication failure")',
    '  return link(from, to)',
    '}',
    'require("node:module").syncBuiltinESMExports()',
  ].join('\n'))
  const failed = deploymentPrepare(f, evidence, previewPath, 'first', join(f.root, 'uat-prepare-link-fail'), ['--require', preload])
  expect(failed.command.status).toBe(1)
  expect(failed.report).toMatchObject({
    observation: 'uat-evidence', status: 'paused',
    reasons: [expect.stringMatching(/Injected UAT report publication failure/)],
  })
  expect(failed.report).not.toHaveProperty('patchSha256')
  expect(readdirSync(failed.out)).toEqual(['promotion-result.json'])
})

it('[8-2] prepares exact promotion patches from --jenkins-build with 6 fixed requests, credential isolation, and mid-flight drift pausing', async () => {
  const f = await fixture({ secondEligible: true })
  put(f.master, '.env', [
    'VDC_JENKINS_PREVIEW_ORIGIN=https://untrusted.example.invalid',
    'VDC_JENKINS_PREVIEW_JOB=untrusted/job',
    'VDC_JENKINS_PREVIEW_USER=untrusted',
    'VDC_JENKINS_PREVIEW_API_TOKEN=dotenv-leaked-token',
    'GIT_CONFIG_GLOBAL=/tmp/untrusted-gitconfig',
  ].join('\n'))
  const evidence = jenkinsResponses(f.deployed)
  const replies = jenkinsReplies(evidence)
  const previewRun = jenkinsCli(f, 'jenkins-prepare-preview', [...replies, ...replies], { page: null })
  expect(previewRun.command.status, previewRun.command.stderr || previewRun.command.stdout).toBe(0)
  const previewBytes = readFileSync(previewRun.reportPath)

  const prepared = jenkinsCli(f, 'jenkins-prepare-single', [...replies, ...replies], {
    mode: 'prepare',
    page: null,
    traceGit: true,
    args: ['--preview', previewRun.reportPath, '--pages', 'first'],
  })
  expect(prepared.command.status, prepared.command.stderr || prepared.command.stdout).toBe(0)
  expect(readdirSync(prepared.out).sort()).toEqual(['promotion-result.json', 'promotion.patch'])
  const patchBytes = readFileSync(prepared.patch)
  expect(prepared.report).toMatchObject({
    schema_version: 1,
    observation: 'jenkins-direct',
    status: 'prepared',
    build: jenkinsNumber,
    previewSha256: sha256(previewBytes),
    deployment: {
      status: 'build-validated', job: jenkinsJob, number: jenkinsNumber, buildId: evidence.archive.jenkins_build_id,
      stage: { id: '131', name: 'uat-en', status: 'SUCCESS' }, archivePath: 'output.json',
      archiveSha256: sha256(replies[2].body!), buildMetadataSha256: sha256(replies[0].body!), stagesSha256: sha256(replies[1].body!),
      sourceSha: f.deployed, finalDeployedDigest: jenkinsDigest,
    },
    baseline: { master: f.currentMaster, dev: f.deployed, upstream: f.c },
    selected: ['first'],
    pages: [{
      page: 'first',
      lock: { from: { current: f.a, next: f.b }, to: { current: f.b, next: f.b } },
      edits: [`${group}/pages/first/lock.yaml`],
      views: [{ manual: 'guides' }, { manual: 'guides-byoc' }],
    }],
    reasons: [],
    patchSha256: sha256(patchBytes),
    imageLabels: { status: 'pending' },
    operatorAcceptance: { status: 'pending' },
    openUpdatePrs: { status: 'unobserved' },
  })
  for (const view of prepared.report.pages[0].views) expect(view.uatViewSha256).toBe(view.candidateProdViewSha256)
  expect(prepared.command.stdout).toContain('Guides Jenkins UAT promotion patch and report written.')
  expect(prepared.command.stdout).toContain('Image label verification and operator acceptance are pending. Open update PRs were not checked.')
  expect(new Set(readFileSync(prepared.gitLog, 'utf8').trim().split('\n'))).toEqual(new Set(['absent']))
  const outputBundle = prepared.command.stdout + prepared.command.stderr + JSON.stringify(prepared.report) + patchBytes.toString('utf8')
  expect(outputBundle).not.toContain(jenkinsCredentials.token)
  expect(outputBundle).not.toContain('dotenv-leaked-token')
  expect(outputBundle).not.toContain('registry.example.invalid')
  const metadata = new URL('api/json', jenkinsBuildUrl)
  metadata.searchParams.set('tree', 'number,building,result,url,artifacts[fileName,relativePath]')
  const urls = [metadata.href, jenkinsBuildUrl + 'wfapi/describe', jenkinsBuildUrl + 'artifact/output.json']
  expect(prepared.requests.map(request => request.url)).toEqual([...urls, ...urls])
  expect(git(f.master, 'status', '--porcelain')).toBe('?? .env\n')

  const isolated = join(f.root, 'jenkins-promoted-clone')
  git(f.root, 'clone', '-q', f.master, isolated)
  git(isolated, 'apply', '--check', prepared.patch)
  git(isolated, 'apply', prepared.patch)
  expect(readFileSync(join(isolated, group, 'pages/first/lock.yaml'), 'utf8')).toBe(lock(f.b, f.b))
  commit(isolated, 'Apply verified Jenkins promotion patch')
  const rebuilt = await buildFixture(isolated, f.upstream, f.dev, 'first', join(f.root, 'jenkins-rebuilt-first'))
  for (const output of rebuilt.values()) {
    expect(output).toContain('Version B.')
    expect(output).toContain('version = "B"')
    expect(output).not.toMatch(/Version A\.|NextChannel/)
  }

  // Mid-flight Jenkins output.json drift during prepare pauses and omits promotion.patch.
  const drifted = jenkinsCli(f, 'jenkins-prepare-drift', [...replies, replies[0], replies[1], { body: replies[2].body + '\n' }], {
    mode: 'prepare', page: null, args: ['--preview', previewRun.reportPath, '--pages', 'first'],
  })
  expect(drifted.command.status, drifted.command.stderr || drifted.command.stdout).toBe(1)
  expect(drifted.report).toMatchObject({
    observation: 'jenkins-direct', status: 'paused',
    deployment: { status: 'changed', reason: expect.stringMatching(/output\.json changed/) },
    reasons: ['Deployment evidence changed during prepare'],
  })
  expect(drifted.report).not.toHaveProperty('patchSha256')
  expect(drifted.requests).toHaveLength(6)
  expect(readdirSync(drifted.out)).toEqual(['promotion-result.json'])

  // Mid-flight drift on empty selection still pauses instead of reporting empty.
  const emptyDrift = jenkinsCli(f, 'jenkins-prepare-empty-drift', [...replies, replies[0], replies[1], { body: replies[2].body + '\n' }], {
    mode: 'prepare', page: null, args: ['--preview', previewRun.reportPath, '--pages', ''],
  })
  expect(emptyDrift.command.status, emptyDrift.command.stderr || emptyDrift.command.stdout).toBe(1)
  expect(emptyDrift.report).toMatchObject({
    observation: 'jenkins-direct', status: 'paused',
    deployment: { status: 'changed', reason: expect.stringMatching(/output\.json changed/) },
  })
  expect(emptyDrift.requests).toHaveLength(6)
  expect(readdirSync(emptyDrift.out)).toEqual(['promotion-result.json'])

  // Mid-flight Git ref drift after final archive read pauses and omits promotion.patch.
  const refDrift = jenkinsCli(f, 'jenkins-prepare-git-drift', [...replies, replies[0], replies[1],
    { ...replies[2], moveRef: { repo: f.dev, commit: f.devBaseline } }], {
    mode: 'prepare', page: null, args: ['--preview', previewRun.reportPath, '--pages', 'first'],
  })
  expect(refDrift.command.status, refDrift.command.stderr || refDrift.command.stdout).toBe(1)
  expect(refDrift.report).toMatchObject({
    observation: 'jenkins-direct', status: 'paused',
    deployment: { status: 'build-validated' },
    reasons: ['Pinned repositories or preview changed during prepare'],
  })
  expect(refDrift.report).not.toHaveProperty('patchSha256')
  expect(refDrift.requests).toHaveLength(6)
  expect(readdirSync(refDrift.out)).toEqual(['promotion-result.json'])
})

it('fast-rejects mismatched, single-page, paused, tampered, blocked, drifted, and grafted inputs in authenticated prepare', async () => {
  const f = await fixture()
  const evidence = deploymentFixture(f)
  const jenkinsData = jenkinsResponses(f.deployed)
  const replies = jenkinsReplies(jenkinsData)

  // Generate one replay preview, one single-page and multi-page uat-evidence preview, and one single-page and multi-page jenkins-direct preview.
  preview(f)
  const replayPreviewPath = join(f.root, 'preview/promotion-preview.json')
  const uatSingleOut = join(f.root, 'reject-uat-single')
  expect(deploymentPreview(f, evidence, uatSingleOut, 'first').status).toBe(0)
  const uatMultiOut = join(f.root, 'reject-uat-multi')
  expect(deploymentPreview(f, evidence, uatMultiOut, null).status).toBe(0)
  const uatMultiPath = join(uatMultiOut, 'promotion-preview.json')
  const jenkinsSingle = jenkinsCli(f, 'reject-jenkins-single', [...replies, ...replies], { page: 'first' })
  expect(jenkinsSingle.command.status).toBe(0)
  const jenkinsMulti = jenkinsCli(f, 'reject-jenkins-multi', [...replies, ...replies], { page: null })
  expect(jenkinsMulti.command.status).toBe(0)
  const pausedPreviewPath = join(f.root, 'paused-jenkins-preview.json')
  writeFileSync(pausedPreviewPath, json({ ...jenkinsMulti.report, status: 'paused', pages: [], reason: 'Paused earlier' }))

  // All structural/source mismatches fast-reject with 0 Jenkins HTTP requests.
  for (const [name, previewPath, number, expectedReason] of [
    ['jenkins-given-single', jenkinsSingle.reportPath, jenkinsNumber, /multi-page preview/],
    ['jenkins-given-uat', uatMultiPath, jenkinsNumber, /requires a jenkins-direct preview/],
    ['jenkins-given-replay', replayPreviewPath, jenkinsNumber, /requires a jenkins-direct preview/],
    ['jenkins-given-paused', pausedPreviewPath, jenkinsNumber, /Preview is paused/],
    ['jenkins-wrong-build', jenkinsMulti.reportPath, '151', /Preview build does not match/],
  ] as const) {
    const run = jenkinsCli(f, name, [], {
      mode: 'prepare', page: null, number, args: ['--preview', previewPath, '--pages', 'first'],
    })
    expect(run.command.status, run.command.stderr || run.command.stdout).toBe(1)
    expect(run.report).toMatchObject({
      observation: 'jenkins-direct', status: 'paused',
      deployment: { status: 'unavailable', reason: expect.stringMatching(/preview input was rejected/) },
      reasons: [expect.stringMatching(expectedReason)],
    })
    expect(run.requests).toHaveLength(0)
    expect(readdirSync(run.out)).toEqual(['promotion-result.json'])
  }

  // --uat-build fast-rejects wrong observation and single-page previews even without mount env configured.
  const noMountEnv = { ...process.env }
  delete noMountEnv.VDC_JENKINS_EVIDENCE_ROOT
  delete noMountEnv.VDC_JENKINS_EVIDENCE_PROTECTION
  for (const [name, previewPath, expectedReason] of [
    ['uat-given-jenkins', jenkinsMulti.reportPath, /requires a uat-evidence preview/],
    ['uat-given-single', join(uatSingleOut, 'promotion-preview.json'), /multi-page preview/],
  ] as const) {
    const run = deploymentPrepare(f, evidence, previewPath, 'first', join(f.root, name), [], noMountEnv)
    expect(run.command.status, run.command.stderr || run.command.stdout).toBe(1)
    expect(run.report).toMatchObject({
      observation: 'uat-evidence', status: 'paused',
      deployment: { status: 'unavailable', reason: expect.stringMatching(/preview input was rejected/) },
      reasons: [expect.stringMatching(expectedReason)],
    })
    expect(readdirSync(run.out)).toEqual(['promotion-result.json'])
  }

  // Tampered preview fails closed on Jenkins (stops after 3 requests, before patch or reobserve) and UAT mount.
  const tamperedJenkinsPath = join(f.root, 'tampered-jenkins-preview.json')
  const tamperedJenkins = JSON.parse(readFileSync(jenkinsMulti.reportPath, 'utf8'))
  tamperedJenkins.pages[1].status = 'eligible'
  writeFileSync(tamperedJenkinsPath, json(tamperedJenkins))
  const tamperedJenkinsRun = jenkinsCli(f, 'tampered-jenkins-prepare', [...replies, ...replies], {
    mode: 'prepare', page: null, args: ['--preview', tamperedJenkinsPath, '--pages', 'all-eligible'],
  })
  expect(tamperedJenkinsRun.command.status).toBe(1)
  expect(tamperedJenkinsRun.report.reasons[0]).toMatch(/Preview no longer matches/)
  expect(tamperedJenkinsRun.requests).toHaveLength(3)
  expect(readdirSync(tamperedJenkinsRun.out)).toEqual(['promotion-result.json'])

  // Blocked or absent page selection pauses cleanly with no patch.
  const blockedPick = deploymentPrepare(f, evidence, uatMultiPath, 'first,third', join(f.root, 'uat-blocked-pick'))
  expect(blockedPick.command.status).toBe(1)
  expect(blockedPick.report.reasons).toEqual([expect.stringMatching(/^third: Locked next changed/)])
  expect(readdirSync(blockedPick.out)).toEqual(['promotion-result.json'])

  const missingPick = deploymentPrepare(f, evidence, uatMultiPath, 'nonexistent', join(f.root, 'uat-missing-pick'))
  expect(missingPick.command.status).toBe(1)
  expect(missingPick.report.reasons).toEqual(['nonexistent: Absent from the approved preview'])
  expect(readdirSync(missingPick.out)).toEqual(['promotion-result.json'])

  // Git grafts pause authenticated prepare before generating any patch.
  put(f.dev, '.git/info/grafts', '')
  const graftedPrepare = deploymentPrepare(f, evidence, uatMultiPath, 'first', join(f.root, 'uat-grafted-prepare'))
  expect(graftedPrepare.command.status).toBe(1)
  expect(graftedPrepare.report.reasons[0]).toMatch(/Git grafts/)
  expect(readdirSync(graftedPrepare.out)).toEqual(['promotion-result.json'])
  rmSync(join(f.dev, '.git/info/grafts'))

  // Advancing master after preview pauses prepare.
  put(f.master, `${group}/pages/first/lock.yaml`, lock(f.a, f.c))
  commit(f.master, 'Advance first lock after preview')
  const staleMaster = deploymentPrepare(f, evidence, uatMultiPath, 'first', join(f.root, 'uat-stale-master'))
  expect(staleMaster.command.status).toBe(1)
  expect(staleMaster.report.reasons[0]).toMatch(/Preview no longer matches/)
  expect(readdirSync(staleMaster.out)).toEqual(['promotion-result.json'])
})
