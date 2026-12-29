// @vitest-environment node
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {tmpdir} from 'node:os'
import {dirname, join} from 'node:path'
import {expect, it, onTestFinished} from 'vitest'
import {computeTocTreeSha256FromGit} from '../../../toc/adapters/control-plane'
import {tocBaseAppToken, tocRecordId, tocTableId} from '../../adapters/toc-guides'
import {authenticateGuidesPublication} from '../../adapters/updates/selected-lifecycle'
import {verifyBatchFinalFreshness} from '../../adapters/updates/batch-github'
import {BatchReplayFixtureSchema} from '../../adapters/updates/batch-collection-contract'
import {acquireBatchRunLease, publicGuidesReads} from '../../adapters/updates/guides-lifecycle-transport'
import {initializeEvidence} from '../../adapters/updates/evidence'
import {gitSnapshot, verifyGitPublication, verifyNonEnglishPublication} from '../../adapters/updates/git-publication'
import {decodeGitPublication, inspectGitPublication, type NonEnglishPublication} from '../../adapters/updates/git-publication-binding'
import {retainedMetadata} from '../../adapters/updates/github'
import {readLifecycle} from '../../adapters/updates/lifecycle'
import {syncJob, syncPath, uploadStep, publishStep} from '../../adapters/updates/guides-run-metadata'

const require = createRequire(import.meta.url)
const {hashSnapshot} = require('../../../lark/sourceCompleteness.js')
const {retainedReceiptIdentity} = require('../../../lark/sharedPageRenderIdentity.js')
const hash = (bytes: string | Uint8Array) => createHash('sha256').update(bytes).digest('hex')
const pin = 'c'.repeat(40)
const manifest = 'generated/en/manifests/shared-pages/guides/'
function fixture(both = false) {
  const repo = mkdtempSync(join(tmpdir(), 'guides-v1-'))
  onTestFinished(() => rmSync(repo, {recursive: true, force: true}))
  const git = (...args: string[]) => execFileSync('git', ['-C', repo, '-c', 'user.name=fixture', '-c', 'user.email=fixture@example.invalid',
    ...args], {encoding: 'utf8', env: {...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1'}}).trim()
  const put = (file: string, value: unknown) => {
    const path = join(repo, file)
    mkdirSync(dirname(path), {recursive: true})
    writeFileSync(path, typeof value === 'string' ? value : JSON.stringify(value))
  }
  const commit = (message: string) => {
    git('add', '.'); git('commit', '-qm', message)
    return git('rev-parse', 'HEAD')
  }
  git('init', '-q', '-b', 'master')
  put(syncPath, 'name: test controller')
  const head = commit('event head')
  put('toc/en/guides/index.yaml', 'sections:\n  - { group: Get Started, file: get-started.yaml, key: category:tutorials/get-started }\n')
  put('toc/en/guides/get-started.yaml', 'pages:\n  - alpha\n')
  const stem = 'tutorials/get-started/alpha'
  put('shared-docs/guides/pages/alpha/page.yaml', 'schema_version: 1\nsource:\n  file: site/en/alpha.md\npublish:\n  - manual: guides\n    path: ' + stem + '\n')
  put('shared-docs/guides/pages/alpha/lock.yaml', 'schema_version: 1\ncurrent: ' + pin + '\nnext: ' + pin + '\n')
  const master = commit('coalesced master')
  git('switch', '-qc', 'dev')
  put('README.md', 'synced')
  const baseline = commit('dev baseline')
  const table = tocTableId('en', 'get-started.yaml'), id = tocRecordId('en', 'alpha')
  const toc = computeTocTreeSha256FromGit(repo, master, 'en')
  const active = {schema_version: 1, pages: [{page: 'alpha', record: id, anchors: {}, activated_in: '123', feishu_token: null}]}
  const path = 'content/en/guides/' + stem + '.mdx', text = '---\ntoken: shared-alpha\n---\n# Alpha\n'
  const nav = {record_id: id, table_id: table, slug: 'alpha', placement_type: 'canonical', source_kind: 'shared-page',
    shared_page: {group: 'guides', page: 'alpha'}, doc_link: 'https://github.com/zilliztech/zdoc/tree/master/shared-docs/guides/pages/alpha'}
  const navigation = {navigationRecords: [nav], tableDigests: {[table]: pin.padEnd(64, '1')}}
  const inputs = {milvus_docs: {repository: 'milvus-io/milvus-docs', current: pin, next: pin, files: []},
    zdoc: {repository: 'zilliztech/zdoc', commit: master, files: []}, dev: {commit: baseline, files: []},
    tools: {zdoc: master, md2md: '1.3.0'}, images: [], fetch: {navigation, active: null, image_base_url: 'https://images.example.invalid',
      render_targets: {schema_version: 1, targets: [{manual: 'guides', path: stem, extension: '.mdx',
        navigation: {sidebar_label: 'Alpha', sidebar_position: 1}, channel: 'current'}]}}}
  const receipt = {schema_version: 1, page: 'alpha', token: 'shared-alpha', channel: null, inputs, notes: [],
    outputs: [{manual: 'guides', path, sha256: hash(text)}]}
  const record = {...nav, shared_page: {...nav.shared_page, inputs_sha256: retainedReceiptIdentity(inputs, 'alpha', 'guides').current,
    record: manifest + 'alpha.json'}, release_channel: 'current', doc_token: null, source_file: null, source_hash: null,
    node_metadata: null, outgoing_tokens: [], publish_targets: ['zilliz.saas'], output_paths: [path]}
  const now = Date.now(), time = (s: number) => new Date(now + s * 1000).toISOString()
  const snapshot = {schema_version: 3, manual: 'guides', build_env: 'uat', source_branch: 'dev', source_dir: 'sources',
    base_app_token: tocBaseAppToken('en'), control_plane_source: 'git-toc', toc_tree_sha256: toc, generated_at: time(-10),
    records: [record], navigation_records: [nav], table_digests: navigation.tableDigests}
  const draft = {...inputs, fetch: {...inputs.fetch, navigation: hash(JSON.stringify(navigation))}}
  put(path, text); put(manifest + 'alpha.json', receipt); put(gitSnapshot, snapshot); put(manifest + 'active.json', active)
  put(manifest + '_publication.json', {schema_version: 1, active, effective_sha256: hashSnapshot(snapshot), fallbacks: [],
    regeneration: {[id]: {schema_version: 1, page: 'alpha', inputs_sha256: hash(JSON.stringify(draft)), channel: null,
      tools: inputs.tools, outputs: receipt.outputs}}})
  const state = {schema_version: 1, last_published_master_sha: master, dev_baseline_sha: baseline,
    sites: {en: {published: true, toc_tree_sha256: toc}, 'zh-CN': {published: both}}}
  const publish = (site: string, subject: string) => commit([subject, '', 'group: guides', 'site: ' + site,
    'mode: pure-git-incremental', 'masterSha: ' + master, 'devBaselineSha: ' + baseline, 'GITHUB_RUN_ID: 123'].join('\n'))
  if (!both) put('generated/guides-publish-state.json', state)
  const en = publish('en', 'docs(guides): publish fetched content')
  if (both) {
    put('generated/guides-publish-state.json', state)
    put('content/zh-CN/guides/alpha.md', 'alpha')
  }
  const zh = both ? publish('zh-CN', 'docs(guides-zh-CN): publish pure-git guides') : null
  put('unrelated', 'translation')
  const dev = commit('dev advanced')
  const doc = {schema_version: 1, repository: 'zilliztech/zdoc', workflow_path: syncPath, event: 'push', run_id: '123',
    run_attempt: '1', head_sha: head, master_sha: master, dev_baseline_sha: baseline, result_sha: zh ?? en,
    en_commit_sha: en, zh_commit_sha: zh, mode: 'git', toc_source: 'git', status: 'published'}
  const run = {id: 123, run_attempt: 1, head_sha: head, head_branch: 'master', event: 'push', status: 'completed', conclusion: 'success',
    repository: {id: 660446555}, head_repository: {id: 660446555}, workflow_id: 325883305, path: syncPath,
    actor: {id: 42}, triggering_actor: {id: 42}, updated_at: time(-1)}
  const job = {name: syncJob, run_id: 123, id: 202, run_attempt: 1, head_sha: head, status: 'completed', conclusion: 'success',
    steps: [{name: publishStep, conclusion: 'success', started_at: time(-20), completed_at: time(-6)},
      {name: uploadStep, conclusion: 'success', started_at: time(-5), completed_at: time(-2)}]}
  const artifact = {id: 321, name: 'guides-git-publication-123-1', expired: false, created_at: time(-4), digest: '', size_in_bytes: 0,
    workflow_run: {id: 123, repository_id: 660446555, head_repository_id: 660446555, head_sha: head, head_branch: 'master'}}
  let bytes: Uint8Array
  function pack(value: unknown, name = 'publication.json') {
    bytes = execFileSync('python3', ['-c', 'import sys,io,zipfile\nb=io.BytesIO()\nwith zipfile.ZipFile(b,"w") as z: z.writestr(sys.argv[1],sys.stdin.buffer.read())\nsys.stdout.buffer.write(b.getvalue())', name],
      {input: typeof value === 'string' ? value : JSON.stringify(value)})
    artifact.digest = 'sha256:' + hash(bytes); artifact.size_in_bytes = bytes.length
    return bytes
  }
  pack(doc)
  const api = {async get(endpoint: string) {
    if (endpoint.endsWith('/zdoc')) return run.repository
    if (endpoint.endsWith('/branches/master')) return {name: 'master', protected: true, commit: {sha: master}}
    if (endpoint.endsWith('/branches/dev')) return {name: 'dev', commit: {sha: dev}}
    if (endpoint.endsWith('/runs/123')) return run
    if (endpoint.includes('/actions/runs?event=workflow_dispatch&')) return {total_count: 0, workflow_runs: []}
    if (endpoint.includes('/workflows/')) return endpoint.includes('sync-master-tooling') ?
      {total_count: 1, workflow_runs: [run]} : {total_count: 0, workflow_runs: []}
    if (endpoint.includes('/jobs?')) return {total_count: 1, jobs: [job]}
    if (endpoint.includes('/artifacts?')) return {total_count: 1, artifacts: [artifact]}
    throw Error(endpoint)
  }, async zip(id: number) {expect(id).toBe(321); return bytes}}
  return {repo, api, dev, en, master, head, doc, run, job, artifact, pack, time, commit, put, path, git}
}

it.each([true, false])('authenticates a coalesced master and the exact English commit (both sites %s)', async both => {
  const f = fixture(both)
  await expect(authenticateGuidesPublication(f.api, f.repo, f.dev)).resolves.toMatchObject({
    artifacts: [{id: 321, name: f.artifact.name, sha256: f.artifact.digest.slice(7), bytes: f.artifact.size_in_bytes}],
    actorId: 42, event: 'push', headSha: f.head, scanStartMs: Date.parse(f.time(-20)),
    kind: 'git', runId: 123, masterSha: f.master, enCommitSha: f.en})
  const result = await readLifecycle(f.api, 123, f.repo, undefined, tocBaseAppToken('en'),
    {page: 'alpha', producerRepo: f.repo, devRepo: f.repo, dev: f.dev})
  expect(result).toMatchObject({reasons: [], observedPage: 'alpha', generatedAt: f.time(-20),
    identity: {workflowHeadSha: f.head, masterSha: f.master, publicationResultSha: f.en, publicationArtifactId: 321}})
  f.put(f.path, 'changed output, same pin')
  await expect(verifyGitPublication(await retainedMetadata(f.api, 123), await f.api.zip(321), f.repo,
    f.commit('drift'))).rejects.toThrow('PUBLISHED_OUTPUT_MISMATCH')
}, 30000)

it('rejects malformed, non-English, non-published, wrong-attempt, unbound and diagnostic artifacts', async () => {
  const f = fixture()
  const facts = await retainedMetadata(f.api, 123)
  for (const patch of [{schema_version: '1'}, {run_id: 123}, {run_attempt: '2'}, {head_sha: pin}, {event: 'schedule'},
    {repository: 'fork/zdoc'}, {workflow_path: 'other'}, {en_commit_sha: null}, {result_sha: pin}, {mode: 'shadow'},
    {toc_source: 'feishu'}, {status: 'no_changes'}, {extra: true}]) {
    expect(() => decodeGitPublication(facts, f.pack({...f.doc, ...patch}))).toThrow()
  }
  expect(() => decodeGitPublication(facts, f.pack('{"status":"published",' + JSON.stringify(f.doc).slice(1)))).toThrow()
  expect(() => decodeGitPublication(facts, f.pack(f.doc, 'checks.json'))).toThrow()
  const valid = f.pack(f.doc)
  f.artifact.digest = 'sha256:' + 'a'.repeat(64)
  expect(() => decodeGitPublication(facts, valid)).toThrow('PUBLICATION_ARCHIVE_BINDING_INVALID')
  f.artifact.name = 'guides-checks-123-1'
  await expect(retainedMetadata(f.api, 123)).rejects.toThrow('Missing or ambiguous artifact')
}, 30000)

it('holds on wrong ancestry, a forged actor, an expired scan and a changed dev tip', async () => {
  const f = fixture()
  const facts = await retainedMetadata(f.api, 123)
  for (const patch of [{master_sha: f.dev}, {dev_baseline_sha: f.head}, {en_commit_sha: f.dev, result_sha: f.dev}])
    await expect(verifyGitPublication(facts, f.pack({...f.doc, ...patch}), f.repo, f.dev)).rejects.toThrow()
  f.pack(f.doc)
  await expect(authenticateGuidesPublication(f.api, f.repo, f.en)).rejects.toThrow('DEV_TIP_CHANGED')
  f.job.steps[0].started_at = f.time(-37 * 3600)
  await expect(authenticateGuidesPublication(f.api, f.repo, f.dev)).rejects.toThrow('LATEST_OBSERVATION_UNPROVEN')
  f.run.triggering_actor.id++
  await expect(authenticateGuidesPublication(f.api, f.repo, f.dev)).rejects.toThrow('GUIDES_SYNC_UNPROVEN')
}, 30000)

async function handoffFixture() {
  const f = fixture(true)
  const evidence = await initializeEvidence({root: join(f.repo, 'evidence'), owner: 'test', repositories: [], maxBytes: 1024 * 1024})
  const bytes = f.pack(f.doc)
  writeFileSync(join(f.repo, 'publication.zip'), bytes)
  const file = {path: 'publication.zip', bytes: bytes.length, id: 321, sha256: hash(bytes)}
  const row = (path: string, value: unknown) => {
    const raw = Buffer.from(JSON.stringify(value))
    return {path, bytes: raw.length, base64: raw.toString('base64'), sha256: hash(raw)}
  }
  const root = 'repos/zilliztech/zdoc', workflows = root + '/actions/workflows/'
  const jobs = row(root + '/actions/runs/123/attempts/1/jobs?per_page=100&page=1', {total_count: 1, jobs: [f.job]})
  const recent = '?branch=master&per_page=20'
  const empty = {total_count: 0, workflow_runs: []}, latest = {total_count: 1, workflow_runs: [f.run]}
  const acquisition = [row(workflows + 'fetch-docs.yml/runs' + recent, empty),
    row(workflows + 'sync-master-tooling-to-dev.yml/runs' + recent, latest), jobs,
    row(root, f.run.repository), row(root + '/actions/runs/123', f.run), jobs,
    row(root + '/actions/runs/123/artifacts?per_page=100&page=1', {total_count: 1, artifacts: [f.artifact]})]
  const lease = await acquireBatchRunLease(evidence, {kind: 'guides-batch-replay-fixture-v1', root: f.repo,
    acquisition: [...acquisition, row(root + '/branches/master', {name: 'master', protected: true, commit: {sha: f.master}}),
      ...acquisition.slice(3)], qualification: [], pins: [], archives: {source: file, publication: file}, images: []})
  expect(lease.run.head).toBe(f.master)
  expect(lease.archives.source).toEqual(lease.archives.publication)
  expect(hash(await publicGuidesReads(lease.archives).zip(321))).toEqual(file.sha256)
  const scanStartMs = Date.parse(f.job.steps[0].started_at)
  const query = (days: number) => '?created=%3E%3D' + new Date(scanStartMs - days * 86400_000).toISOString().slice(0, 10) + '&per_page=100&page=1'
  const upstream = 'repos/milvus-io/milvus-docs'
  const ref = (base: string, branch: string, sha: string) => row(base + '/git/ref/heads/' + branch, {ref: 'refs/heads/' + branch, object: {type: 'commit', sha}})
  const final = [...acquisition, row(root + '/branches/master', {name: 'master', protected: true, commit: {sha: f.master}}),
    row(workflows + 'fetch-docs.yml/runs' + query(70), empty),
    ...Array.from({length: 10}, (_, i) => {
      const day = (offset: number) => new Date(scanStartMs + (i * 7 - 70 + offset) * 86400_000).toISOString().slice(0, 10)
      const range = i === 9 ? '%3E%3D' + day(0) : day(0) + '..' + day(6)
      return row(root + '/actions/runs?event=workflow_dispatch&created=' + range + '&per_page=100&page=1&exclude_pull_requests=true', empty)
    }),
    row(workflows + 'sync-master-tooling-to-dev.yml/runs' + query(35), latest),
    row(root, {id: 660446555, full_name: 'zilliztech/zdoc'}), row(upstream, {id: 267273319, full_name: 'milvus-io/milvus-docs'}),
    ref(root, 'master', f.master), ref(root, 'dev', f.dev), ref(upstream, 'v3.0.x', pin)]
  const expected = {run: lease.run, sourceArtifact: lease.source, publicationArtifact: lease.publication, scanStartMs,
    sourceJobId: 202, gitPublication: {masterSha: f.master, headSha: f.head}, pins: {master: f.master, dev: f.dev, source: pin}}
  return {f, expected, final, scanStartMs, lease, acquisition, row, root, workflows, file, recent, query}
}

it('stages one Git ZIP and independently rechecks both heads, the latest scan and the artifact at batch handoff', async () => {
  const {f, expected, final, scanStartMs, lease} = await handoffFixture()
  await expect(verifyBatchFinalFreshness(expected, Date.now(), final)).resolves.toBeUndefined()
  await expect(verifyBatchFinalFreshness({...expected, gitPublication: {masterSha: f.master, headSha: f.master}},
    Date.now(), final)).rejects.toThrow('BATCH_FINAL_RUN_CHANGED')
  await expect(verifyBatchFinalFreshness({...expected, publicationArtifact: {...lease.publication, id: 322}},
    Date.now(), final)).rejects.toThrow('BATCH_FINAL_ARTIFACT_CHANGED')
  await expect(verifyBatchFinalFreshness(expected, scanStartMs + 37 * 3600_000, final)).rejects.toThrow('BATCH_FRESHNESS_EXPIRED')
}, 30000)

it('bounds final selection and history independently after a burst of no-write syncs', async () => {
  const {f, expected, final, acquisition, row, root, workflows, file, recent, query} = await handoffFixture()
  const sync = workflows + 'sync-master-tooling-to-dev.yml/runs'
  const history = final.findIndex(r => r.path === sync + query(35))
  function burst(count: number) {
    const runs = [...Array.from({length: count}, (_, i) => ({...f.run, id: 1000 + i})), f.run]
    const jobs = runs.slice(0, -1).map(({id}) => row(root + '/actions/runs/' + id + '/attempts/1/jobs?per_page=100&page=1',
      {total_count: 1, jobs: [{...f.job, id: id + 1000, run_id: id, steps: f.job.steps.map(s => ({...s, conclusion: 'skipped'}))}]}))
    const pages = [acquisition[0]]
    for (let offset = 0; offset < runs.length; offset += 20) {
      const path = sync + recent + (offset ? '&page=' + (1 + offset / 20) : '')
      pages.push(row(path, {total_count: runs.length, workflow_runs: runs.slice(offset, offset + 20)}),
        ...jobs.slice(offset, offset + 20))
    }
    // Selection and history must each authenticate the no-write jobs.
    return [...pages, ...final.slice(2, history), row(sync + query(35), {total_count: runs.length, workflow_runs: runs}),
      ...jobs, ...final.slice(history + 1)]
  }
  const complete = burst(82) // 93 selection reads and exactly 100 history and pin reads
  expect(complete).toHaveLength(193)
  await expect(verifyBatchFinalFreshness(expected, Date.now(), complete)).resolves.toBeUndefined()
  // A second history page fits even when all 100 ordinary reads are needed.
  // Its contents must still be verified, including duplicates across pages.
  const paged = complete.slice()
  const index = paged.findIndex(item => item.path === sync + query(35))
  const runs = JSON.parse(Buffer.from(paged[index].base64, 'base64').toString()).workflow_runs
  const older = Array.from({length: 18}, (_, i) => ({...f.run, id: 2000 + i, updated_at: f.time(-60)}))
  const nextPage = sync + query(35).replace('&page=1', '&page=2')
  paged[index] = row(sync + query(35), {total_count: 101, workflow_runs: [...runs, ...older.slice(0, 17)]})
  paged.splice(paged.length - 5, 0, row(nextPage, {total_count: 101, workflow_runs: older.slice(17)}))
  await expect(verifyBatchFinalFreshness(expected, Date.now(), paged)).resolves.toBeUndefined()
  paged[paged.length - 6] = row(nextPage, {total_count: 101, workflow_runs: [older[0]]})
  await expect(verifyBatchFinalFreshness(expected, Date.now(), paged)).rejects.toThrow('BATCH_FINAL_HISTORY_CHANGED')
  await expect(verifyBatchFinalFreshness(expected, Date.now(), burst(83))).rejects.toThrow('BATCH_FINAL_METADATA_LIMIT')
  await expect(verifyBatchFinalFreshness(expected, Date.now(), burst(90).slice(0, 101))).rejects.toThrow('BATCH_FINAL_METADATA_LIMIT')
  const drift = complete.slice()
  drift[drift.length - 6] = row(drift[drift.length - 6].path, {total_count: 0, jobs: []})
  await expect(verifyBatchFinalFreshness(expected, Date.now(), drift)).rejects.toThrow('GUIDES_SYNC_UNPROVEN')
  const replay = {kind: 'guides-batch-replay-fixture-v1', root: f.repo, acquisition: complete.slice(0, 93),
    qualification: complete.slice(93), finalPass: complete, pins: [], archives: {source: file, publication: file}, images: []}
  expect(BatchReplayFixtureSchema.safeParse(replay).success).toBe(true)
  for (const [key, n] of [['acquisition', 101], ['qualification', 151], ['finalPass', 251]] as const)
    expect(BatchReplayFixtureSchema.safeParse({...replay, [key]: Array(n).fill(complete[0])}).success).toBe(false)
}, 30000)

// Start with an authenticated English publication and the next synchronized
// master. Neither an unchanged site nor a watermark is a new English receipt.
async function nonEnglishFixture(stale = false) {
  const f = fixture()
  const inventory = 'deploy/contracts/localization-inputs.inventory.json'
  const tools = 'generated/zh-CN/sidebars/tools.sidebar.js'
  const statePath = 'generated/guides-publish-state.json'
  const inventoryBytes = (paths: string[]) => JSON.stringify({schemaVersion: 1, paths}, null, 2) + '\n'
  f.git('switch', '-q', 'master')
  f.put('toc/zh-CN/guides/index.yaml', 'sections: []\n')
  const master = f.commit('next master')
  f.git('switch', '-q', 'dev')
  f.git('merge', '--no-edit', '--no-ff', master)
  if (stale) f.put(statePath, {schema_version: 1, last_published_master_sha: master, dev_baseline_sha: f.git('rev-parse', 'HEAD')})
  f.put(inventory, inventoryBytes([]))
  const baseline = f.commit('synchronized dev')
  const facts = await retainedMetadata(f.api, 123)
  const state = {
    schema_version: 1, last_published_master_sha: master, dev_baseline_sha: baseline,
    route: 'guides-only', updated_at: f.time(-10), sites: {en: {published: false, affected: false},
      'zh-CN': {published: true, affected: true, toc_tree_sha256: computeTocTreeSha256FromGit(f.repo, master, 'zh-CN')}},
  }
  const publish = (zh: boolean, change = (message: string) => message): NonEnglishPublication => {
    if (!zh) state.sites['zh-CN'].published = false
    f.put(statePath, state)
    const subject = zh ? 'docs(guides-zh-CN): publish pure-git guides' : 'chore(guides): advance pure-git publish state'
    const result = f.commit(change([subject, '', 'group: guides', ...(zh ? ['site: zh-CN'] : []),
      'mode: pure-git-incremental', 'route: guides-only', 'masterSha: ' + master, 'devBaselineSha: ' + baseline,
      'GITHUB_RUN_ID: 123'].join('\n')))
    const bytes = f.pack({...f.doc, master_sha: master, dev_baseline_sha: baseline, en_commit_sha: null,
      zh_commit_sha: zh ? result : null, result_sha: result})
    expect(() => decodeGitPublication(facts, bytes)).toThrow('GUIDES_ENGLISH_PUBLICATION_REQUIRED')
    return {...inspectGitPublication(facts, bytes).doc, en_commit_sha: null}
  }
  return {...f, inventory, tools, state, inventoryBytes, publish}
}

it.each(['zh-CN', 'watermark'])('proves a %s publication left the prior English outputs intact', async mode => {
  const f = await nonEnglishFixture()
  if (mode === 'zh-CN') {
    f.put('content/zh-CN/byoc/alpha.md', '# 中文')
    f.put(f.tools, 'module.exports = []')
    f.put(f.inventory, f.inventoryBytes([f.tools]))
  }
  const doc = f.publish(mode === 'zh-CN')
  f.put('unrelated', 'translation advanced')
  await expect(verifyNonEnglishPublication(doc, f.repo, f.commit('later translation'))).resolves.toBeUndefined()
  await expect(verifyNonEnglishPublication(doc, f.repo, f.dev)).rejects.toThrow('PUBLICATION_ANCESTRY_UNPROVEN')
  f.put(mode === 'zh-CN' ? manifest + 'alpha.json' : 'generated/en/sidebars/guides-byoc.sidebar.js', 'drift')
  await expect(verifyNonEnglishPublication(doc, f.repo, f.commit('later English drift'))).rejects.toThrow('PUBLISHED_OUTPUT_MISMATCH')
}, 30000)

it.each([
  ['content/zh-CN/guides/tutorials/home.md', true],
  ['content/zh-CN/reference/rest.md', true],
  ['generated/en/manifests/cloud-pages/guides/alpha.json', true],
  ['content/en/guides/alpha.md', true],
  ['content/zh-CN/guides/alpha.md', false],
  ['deploy/contracts/localization-inputs.inventory.json', false],
] as const)('rejects an out-of-scope write to %s (Chinese commit %s)', async (path, zh) => {
  const f = await nonEnglishFixture()
  f.put(path, 'unexpected')
  const doc = f.publish(zh)
  await expect(verifyNonEnglishPublication(doc, f.repo, doc.result_sha)).rejects.toThrow('PUBLICATION_PATH_UNEXPECTED')
}, 30000)

it.each(['extra-parent', 'stale-watermark', 'no-delta', 'wrong-site', 'wrong-run', 'invalid-state', 'bad-toc', 'inventory', 'symlink'])(
  'rejects a forged non-English publication (%s)', async scenario => {
    const f = await nonEnglishFixture(scenario === 'stale-watermark')
    if (scenario === 'extra-parent') {f.put('other', 'intervening'); f.commit('intervening')}
    if (scenario === 'invalid-state') f.state.sites.en.published = true
    if (scenario === 'bad-toc') f.state.sites['zh-CN'].toc_tree_sha256 = '0'.repeat(64)
    if (scenario === 'inventory') {
      f.put(f.tools, 'module.exports = []')
      f.put(f.inventory, f.inventoryBytes(['generated/en/sidebars/extra.sidebar.js', f.tools]))
    }
    if (scenario === 'symlink') {
      mkdirSync(join(f.repo, 'content/zh-CN/guides'), {recursive: true})
      symlinkSync('../../../README.md', join(f.repo, 'content/zh-CN/guides/alpha.md'))
    }
    const doc = f.publish(['no-delta', 'inventory', 'symlink'].includes(scenario), message =>
      scenario === 'wrong-site' ? message + '\nsite: zh-CN' :
        scenario === 'wrong-run' ? message.replace('GITHUB_RUN_ID: 123', 'GITHUB_RUN_ID: 99') : message)
    await expect(verifyNonEnglishPublication(doc, f.repo, doc.result_sha)).rejects.toThrow({
      'extra-parent': 'PUBLICATION_COMMIT_MISMATCH', 'wrong-site': 'PUBLICATION_COMMIT_MISMATCH',
      'wrong-run': 'PUBLICATION_COMMIT_MISMATCH', 'no-delta': 'PUBLICATION_OUTPUT_DELTA_MISSING',
      'stale-watermark': 'GUIDES_STATE_MISMATCH', 'invalid-state': 'GUIDES_STATE_MISMATCH', 'bad-toc': 'GUIDES_STATE_MISMATCH',
      inventory: 'PUBLICATION_INVENTORY_MISMATCH', symlink: 'PUBLICATION_PATH_UNEXPECTED',
    }[scenario])
  }, 30000)

it.each(['zh-CN', 'watermark'])('keeps the original English scan across a verified %s run only', async mode => {
  const f = await nonEnglishFixture()
  const originalZip = f.pack(f.doc), original = structuredClone(f.artifact)
  if (mode === 'zh-CN') f.put('content/zh-CN/guides/alpha.md', '中文')
  const doc = f.publish(mode === 'zh-CN', m => m.replace('GITHUB_RUN_ID: 123', 'GITHUB_RUN_ID: 124'))
  const zip = f.pack({...doc, run_id: '124'})
  const newer = {...f.run, id: 124, updated_at: f.time(0)}
  const job = {...f.job, id: 203, run_id: 124}
  const artifact = {...f.artifact, name: 'guides-git-publication-124-1', id: 322,
    workflow_run: {...f.artifact.workflow_run, id: 124}}
  const dev = doc.result_sha
  const api = {async get(path: string) {
    if (path.endsWith('/branches/master')) return {name: 'master', protected: true, commit: {sha: doc.master_sha}}
    if (path.endsWith('/branches/dev')) return {name: 'dev', commit: {sha: dev}}
    if (path.includes('/workflows/sync-master-tooling')) return {total_count: 2, workflow_runs: [newer, f.run]}
    if (path.endsWith('/runs/124')) return newer
    if (path.includes('/runs/124/attempts/')) return {total_count: 1, jobs: [job]}
    if (path.includes('/artifacts?')) return {total_count: 1, artifacts: [path.includes('/124/') ? artifact : original]}
    return f.api.get(path)
  }, async zip(id: number) {return id === 322 ? zip : originalZip}}
  const expected = {runId: 124, actorId: 42, headSha: f.head, event: 'push',
    artifact: {id: 322, name: artifact.name, bytes: zip.length, sha256: hash(zip)}}
  await expect(authenticateGuidesPublication(api, f.repo, dev)).resolves.toMatchObject({
    runId: 123, enCommitSha: f.en, scanStartMs: Date.parse(f.job.steps[0].started_at), skipped: [expected]})
  await expect(readLifecycle(api, 123, f.repo, undefined, tocBaseAppToken('en'),
    {page: 'alpha', producerRepo: f.repo, devRepo: f.repo, dev})).resolves.toMatchObject({
      reasons: [], identity: {publicationResultSha: f.en}, generatedAt: f.time(-20)})
  const start = f.job.steps[0].started_at
  f.job.steps[0] = {...f.job.steps[0], started_at: f.time(-37 * 3600)}
  await expect(authenticateGuidesPublication(api, f.repo, dev)).rejects.toThrow('LATEST_OBSERVATION_UNPROVEN')
  f.job.steps[0].started_at = start
  artifact.expired = true
  await expect(authenticateGuidesPublication(api, f.repo, dev)).rejects.toThrow('Artifact identity/digest/expiry mismatch')
  artifact.expired = false
  artifact.digest = 'sha256:' + 'a'.repeat(64)
  await expect(authenticateGuidesPublication(api, f.repo, dev)).rejects.toThrow('PUBLICATION_ARCHIVE_BINDING_INVALID')
}, 30000)
