// @vitest-environment node
import { execFileSync } from 'node:child_process'
import { mkdtemp, mkdir, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it, onTestFinished } from 'vitest'
import { classifyLifecycle, defaultLifecyclePolicy, type LifecycleEvidence } from '../../core/updates/lifecycle'
import { extractSourceZip } from '../../adapters/updates/lifecycle'
const now = Date.parse('2026-11-02T12:00:00Z')
const targets = [{ manual: 'guides', path: 'tutorials/page' }]
const evidence = (): LifecycleEvidence => ({ reasons: [], generatedAt: new Date(now).toISOString(), identity: {}, records: [{
  source_kind: 'shared-page', shared_page: { group: 'guides', page: 'page' }, record_id: 'rec1', table_id: 'table1', slug: 'page', placement_type: 'canonical', release_channel: 'current',
  output_paths: ['content/en/guides/tutorials/page.md'] }] })
it('classifies positive facts, but absence, identity ambiguity and any missing provenance remain unknown', () => {
  const e = evidence()
  expect(classifyLifecycle(e, 'page', targets, now).state).toBe('active')
  e.records[0].release_channel = 'retire-in-next'; expect(classifyLifecycle(e, 'page', targets, now).state).toBe('retire')
  e.reasons = ['SOURCE_STAGE_UNPROVEN']; expect(classifyLifecycle(e, 'page', targets, now).state).toBe('unknown')
  e.reasons = []; e.records.push(e.records[0]); expect(classifyLifecycle(e, 'page', targets, now).reasons).toContain('AMBIGUOUS_RECORD')
  e.records = []; expect(classifyLifecycle(e, 'page', targets, now).reasons).toContain('NO_RECORD_NOT_DELETION')
})
it('applies explicit age/skew boundaries and rejects mismatched output/table/shared identities', () => {
  expect(classifyLifecycle(evidence(), 'page', targets, now + defaultLifecyclePolicy.maxAgeMs).state).toBe('active')
  expect(classifyLifecycle(evidence(), 'page', targets, now + defaultLifecyclePolicy.maxAgeMs + 1).reasons).toContain('STALE_OBSERVATION')
  expect(classifyLifecycle(evidence(), 'page', targets, now - defaultLifecyclePolicy.futureSkewMs - 1).reasons).toContain('FUTURE_OBSERVATION')
  for (const change of [{ table_id: '' }, { output_paths: ['content/en/byoc/wrong.md'] }, { shared_page: { group: 'other', page: 'page' } }]) {
    const e = evidence(); Object.assign(e.records[0], change); expect(classifyLifecycle(e, 'page', targets, now).state).toBe('unknown')
  }
})
it('preflights source ZIP/tar before extracting traversal or symlink members', async () => {
  const root = await mkdtemp(join(tmpdir(), 'update-archive-')); onTestFinished(() => rm(root, { recursive: true, force: true }))
  for (const bad of ['../escape', 'link']) {
    const zip = join(root, `${bad === 'link' ? 'link' : 'escape'}.zip`)
    execFileSync('python3', ['-c', `import tarfile,zipfile,io,sys
b=io.BytesIO()
with tarfile.open(fileobj=b,mode='w') as t:
 i=tarfile.TarInfo(sys.argv[2])
 if sys.argv[2]=='link': i.type=tarfile.SYMTYPE;i.linkname='/etc/passwd'
 t.addfile(i)
with zipfile.ZipFile(sys.argv[1],'w') as z:z.writestr('guides-source.tar',b.getvalue())`, zip, bad])
    const out = join(root, bad === 'link' ? 'out-link' : 'out-escape'); await mkdir(out)
    await expect(extractSourceZip(await readFile(zip), out)).rejects.toThrow(/Unsafe source tar/)
  }
})

it('derives producer success, attempt, source steps and requested-mode uncertainty from concrete API facts', async () => {
  const { producerReasons } = await import('../../adapters/updates/lifecycle')
  const head = 'a'.repeat(40), started = '2026-11-02T00:00:00Z', generated = '2026-11-02T00:01:00Z', created = '2026-11-02T00:02:00Z', uploaded = '2026-11-02T00:03:00Z'
  const facts = () => ({ run: { id: 1, run_attempt: 2, path: '.github/workflows/fetch-docs.yml', head_branch: 'master', head_sha: head,
    status: 'completed', conclusion: 'success', event: 'schedule', referenced_workflows: [{ path: `zilliztech/zdoc/.github/workflows/_fetch-guides-sources.yml@${head}`, sha: head }] },
    jobs: [{ id: 3, name: 'produce_guides_sources / fetch', run_id: 1, run_attempt: 2, head_sha: head, conclusion: 'success', started_at: started,
      completed_at: '2026-11-02T00:04:00Z', steps: ['Fetch shared guides sources', 'Create shared source artifact'].map(name => ({ name, conclusion: 'success', started_at: started, completed_at: created })) }],
    artifact: { created_at: uploaded } })
  const manifest = { files: [], createdAt: created }, snapshot = { generated_at: generated }
  expect(producerReasons(facts(), manifest, snapshot)).toEqual([])
  const gitSnapshot = { ...snapshot, control_plane_source: 'git-toc' }
  const gitFacts = facts()
  const steps = gitFacts.jobs[0].steps
  const gitScan = { ...steps[0], name: 'Synthesize Git TOC Guides fetch inputs' }
  const pre = { ...gitScan, name: gitScan.name + ' (pre-upstream)', completed_at: started }
  steps[0].conclusion = 'skipped'
  steps.unshift(pre)
  expect(producerReasons(gitFacts, manifest, gitSnapshot)).toContain('SOURCE_STAGE_UNPROVEN')
  steps.push(gitScan)
  expect(producerReasons(gitFacts, manifest, gitSnapshot)).toEqual([])
  expect(producerReasons(gitFacts, manifest, snapshot)).toContain('SOURCE_STAGE_UNPROVEN')
  expect(producerReasons(facts(), manifest, gitSnapshot)).toContain('SOURCE_STAGE_UNPROVEN')
  steps[1].conclusion = 'success'
  expect(producerReasons(gitFacts, manifest, gitSnapshot)).toContain('SOURCE_STAGE_UNPROVEN')
  steps[1].conclusion = 'skipped'
  steps.push(gitScan)
  expect(producerReasons(gitFacts, manifest, gitSnapshot)).toContain('SOURCE_STAGE_UNPROVEN')
  for (const mutate of [
    (f: ReturnType<typeof facts>) => { f.run.conclusion = 'failure' },
    (f: ReturnType<typeof facts>) => { f.run.event = 'workflow_dispatch' },
    (f: ReturnType<typeof facts>) => { f.run.referenced_workflows = [] },
    (f: ReturnType<typeof facts>) => { f.jobs[0].run_attempt = 1 },
    (f: ReturnType<typeof facts>) => { f.jobs[0].steps[0].conclusion = 'skipped' },
    (f: ReturnType<typeof facts>) => { f.artifact.created_at = started },
  ]) { const f = facts(); mutate(f); expect(producerReasons(f, manifest, snapshot).length).toBeGreaterThan(0) }
  expect(producerReasons(facts(), { ...manifest, files: [{ path: 'reports/guides-requested-fetch-plan.json' }] }, snapshot)).toContain('COLLECTION_MODE_UNPROVEN')
})

it('extracts bounded regular archive bytes and rejects a valid ZIP with invalid stage metadata', async () => {
  const { readLifecycle, hash } = await import('../../adapters/updates/lifecycle')
  const root = await mkdtemp(join(tmpdir(), 'update-validzip-')); onTestFinished(() => rm(root, { recursive: true, force: true }))
  const zip = join(root, 'fixture.zip')
  execFileSync('python3', ['-c', `import tarfile,zipfile,io,sys
b=io.BytesIO()
with tarfile.open(fileobj=b,mode='w') as t:
 i=tarfile.TarInfo('guides-source/manifest.json');i.size=2;t.addfile(i,io.BytesIO(b'{}'))
with zipfile.ZipFile(sys.argv[1],'w') as z:z.writestr('guides-source.tar',b.getvalue())`, zip])
  const bytes = await readFile(zip), first = join(root, 'first'); await mkdir(first)
  expect(await extractSourceZip(bytes, first)).toBe(1)
  expect(await readFile(join(first, 'guides-source/manifest.json'), 'utf8')).toBe('{}')
  const head = 'a'.repeat(40), artifact = { id: 3, name: 'guides-sources-en-1', expired: false, digest: `sha256:${hash(bytes)}`, size_in_bytes: bytes.length,
    workflow_run: { id: 1, repository_id: 660446555, head_repository_id: 660446555, head_sha: head, head_branch: 'master' } }
  const api = { zip: async () => bytes, get: async (path: string) => path.endsWith('zdoc') ? { id: 660446555 } : path.includes('/jobs?') ? { total_count: 0, jobs: [] } :
    path.includes('/artifacts?') ? { total_count: 1, artifacts: [artifact] } : { id: 1, run_attempt: 1, repository: { id: 660446555 }, head_sha: head, head_branch: 'master' } }
  const second = join(root, 'second'); await mkdir(second)
  await expect(readLifecycle(api, 1, second)).rejects.toThrow(/artifact identity/i)
  artifact.size_in_bytes = 256 * 1024 * 1024 + 1
  await expect(readLifecycle({...api, zip: async () => {throw new Error('unexpected download')}}, 1, second)).rejects.toThrow('Source ZIP exceeds 256 MiB')
  artifact.size_in_bytes = bytes.length
  artifact.digest = `sha256:${'c'.repeat(64)}`
  await expect(readLifecycle(api, 1, second)).rejects.toThrow(/digest/)
})

it('selects a canonical successful or reused Base row for downstream evidence authentication', async () => {
  const { observedRecord } = await import('../../adapters/updates/selected-lifecycle')
  const page = 'sample', link = `https://github.com/zilliztech/zdoc/tree/master/shared-docs/guides/pages/${page}`
  const fixture = () => {
    const identity = { group: 'guides', page, inputs_sha256: 'a'.repeat(64) }
    const record = { record_id: 'rec', table_id: 'table', placement_type: 'canonical', slug: page, doc_link: link, source_kind: 'shared-page',
      shared_page: identity, release_channel: 'current', publish_targets: ['Zilliz.PaaS', 'Zilliz.SaaS'] }
    const raw = { record_id: 'rec', base_table_id: 'table', fields: { 'Placement Type': 'canonical', Docs: {link}, 'Release Channel': 'CURRENT',
      Slug: page, Targets: ['Zilliz.SaaS', 'Zilliz.PaaS'] } }
    const outcome = { record_id: raw.record_id, page, status: 'success', identity: {...identity} }
    return { bundle: { preparation: { records: [raw] }, outcomes: [outcome] }, snapshot: { records: [record] }, raw, outcome, record }
  }
  const positive = fixture()
  expect(observedRecord(positive.bundle, positive.snapshot, page)?.record).toBe(positive.record)
  positive.outcome.status = 'reused'
  expect(observedRecord(positive.bundle, positive.snapshot, page)?.record).toBe(positive.record)
  for (const change of [
    (f: ReturnType<typeof fixture>) => { f.raw.fields['Release Channel'] = '' }, // the producer can default this to CURRENT
    (f: ReturnType<typeof fixture>) => { f.raw.fields['Release Channel'] = 'RETIRE-IN-NEXT' },
    (f: ReturnType<typeof fixture>) => { f.raw.fields['Placement Type'] = 'ref' },
    (f: ReturnType<typeof fixture>) => { f.raw.fields.Docs.link += '-other' },
    (f: ReturnType<typeof fixture>) => { f.raw.fields.Targets.pop() },
    (f: ReturnType<typeof fixture>) => { f.raw.base_table_id = 'other' },
    (f: ReturnType<typeof fixture>) => { f.bundle.preparation.records.push({...f.raw, record_id: 'duplicate'}) },
    (f: ReturnType<typeof fixture>) => { f.bundle.preparation.records.length = 0 },
    (f: ReturnType<typeof fixture>) => { f.outcome.status = 'fallback' },
    (f: ReturnType<typeof fixture>) => { f.outcome.identity.inputs_sha256 = 'b'.repeat(64) },
  ]) {
    const f = fixture()
    change(f)
    expect(observedRecord(f.bundle, f.snapshot, page)).toBeUndefined()
  }
  const scoped = {...evidence(), observedPage: 'another-page'}
  expect(classifyLifecycle(scoped, 'page', targets, now).state).toBe('unknown')
})
it('binds all producer tree entries and authenticates the policy bytes and mode', async () => {
  const {producerInventoryDigest} = await import('../../adapters/updates/selected-lifecycle')
  const {createHash} = await import('node:crypto')
  const bytes = Buffer.from('reviewed\n'), oid = createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex')
  const path = 'packages/docs-tooling/src/shared-docs/adapters/updates/reviewed-fetch-tree.json'
  const policy = `100644 blob ${oid}\t${path}\0`, dir = `040000 tree ${'a'.repeat(40)}\tpackages\0`
  const digest = (tree: string) => producerInventoryDigest(tree, bytes)
  const baseline = digest(dir + policy)
  expect(digest(dir.replace('a'.repeat(40), 'b'.repeat(40)) + policy)).toBe(baseline)
  for (const file of ['.env', 'extra.cjs', 'packages/docs-tooling/src/cli-main.ts', 'scripts/testing/test.js']) {
    expect(digest(dir + policy + `100644 blob ${'a'.repeat(40)}\t${file}\0`)).not.toBe(baseline)
  }
  expect(() => digest(dir)).toThrow(/Missing producer review policy/)
  expect(() => digest(dir + policy.replace(oid, 'b'.repeat(40)))).toThrow(/policy differs/)
  expect(() => digest(dir + policy.replace('100644', '120000'))).toThrow(/policy differs/)
})

it('accepts one registered scheduled attempt only for its page, immutable commit, original blob and complete inventory', async () => {
  const {producerInventoryDigest, reviewedProducerInventory} = await import('../../adapters/updates/selected-lifecycle')
  const {createHash} = await import('node:crypto')
  const raw = Buffer.from('{"strictProducerSha256":"old"}\n')
  const oid = (bytes: Buffer) => createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex')
  const sha256 = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex')
  const path = 'packages/docs-tooling/src/shared-docs/adapters/updates/reviewed-fetch-tree.json'
  const tree = (bytes: Buffer) => `100644 blob ${oid(bytes)}\t${path}\0`
  const oldTree = tree(raw), digest = producerInventoryDigest(oldTree, raw)
  const page = 'json-field-overview', producer = 'a'.repeat(40), repository = {id:660446555}
  const run = {id:120, run_attempt:2, head_sha:producer, head_branch:'master', event:'schedule', status:'completed',
    conclusion:'success', workflow_id:83360731, path:'.github/workflows/fetch-docs.yml', repository, head_repository:repository}
  const entry = {page, runId:run.id, attempt:run.run_attempt, producer, producerInventorySha256:digest,
    policyBlobOid:oid(raw), policySha256:sha256(raw)}
  const trusted = Buffer.from(JSON.stringify({strictProducerSha256:'f'.repeat(64)}))
  const read = (entries: unknown[]) => async () => Buffer.from(JSON.stringify({registrations:entries}))
  const check = (rows = read([entry]), observation = run, selected = page, listing = oldTree, bytes = raw) =>
    reviewedProducerInventory(listing, trusted, observation, selected, async () => bytes, rows)
  expect(await check()).toBe(digest)
  const strict = Buffer.from(JSON.stringify({strictProducerSha256:digest}))
  expect(await reviewedProducerInventory(tree(strict), strict, run, 'other-page', async () => {throw Error()},
    async () => {throw Error()})).toBe(digest)
  for (const change of [{head_sha:'b'.repeat(40)}, {id:121}, {run_attempt:1}, {event:'workflow_dispatch'},
    {status:'in_progress'}, {conclusion:'failure'}, {head_branch:'dev'}, {workflow_id:1},
    {path:'.github/workflows/other.yml'}, {repository:{id:1}}, {head_repository:{id:1}}])
    expect(await check(read([entry]), {...run,...change})).toBeUndefined()
  for (const rows of [[], [entry, entry], [{...entry, attempt:'2'}], [{...entry, page:'other'}],
    [{...entry, wildcard:true}], [{...entry, producerInventorySha256:'e'.repeat(64)}],
    [{...entry, policyBlobOid:'e'.repeat(40)}], [{...entry, policySha256:'e'.repeat(64)}]])
    expect(await check(read(rows))).toBeUndefined()
  expect(await check(async () => Buffer.from('{"registrations":[],"registrations":[]}'))).toBeUndefined()
  expect(await check(undefined,run,'other-page')).toBeUndefined()
  expect(await check(undefined,run,page,oldTree,Buffer.from(raw.toString().trimEnd()))).toBeUndefined()
  expect(await check(undefined,run,page,oldTree.replace('100644','120000'))).toBeUndefined()
  expect(await check(undefined,run,page,oldTree + `100644 blob ${'c'.repeat(40)}\tchanged.py\0`)).toBeUndefined()
})

it('binds complete membership to distinct record IDs in every observed table', async () => {
  const {recordMembership} = await import('../../adapters/updates/selected-lifecycle')
  const data = [{base_table_id: 'a', record_id: 'one'}, {base_table_id: 'b', record_id: 'two'}]
  const complete = recordMembership(data)
  expect(complete).toMatchObject({tableCount: 2, recordCount: 2})
  expect(recordMembership([...data].reverse())).toEqual(complete)
  expect(recordMembership([data[0]])).not.toEqual(complete)
  expect(recordMembership([data[0], {...data[1], base_table_id: 'a'}])).not.toEqual(complete)
  expect(recordMembership([data[0], {...data[1], record_id: 'one'}])).toBeUndefined()
})

it('limits the independently enumerated historical census to its own producer, run, attempt, source ZIP and page', async () => {
  const {selectedObservation} = await import('../../adapters/updates/selected-lifecycle')
  const legacy = (await import('../../adapters/updates/reviewed-fetch-tree.json')).default.legacyCensus
  const api = {get: async () => { throw new Error('Unexpected request') }, zip: async () => new Uint8Array()}
  const run = {id: legacy.runId, run_attempt: legacy.attempt, head_sha: legacy.producer, head_repository: {id: 660446555}, workflow_id: 83360731}
  const source = {id: legacy.artifactId, digest: legacy.zipDigest}
  async function observe(observed = run, artifact = source, page = legacy.page) {
    return selectedObservation(api, {run: observed, artifact, artifacts: [], jobs: []}, {},
      {base_app_token: 'Ac7xbs2k1ad7bjsCXr0ccHe9nMh'}, '', {producerRepo: '', devRepo: '', dev: '', page})
  }
  // Even the exact reviewed scan still requires successful producer and publication evidence.
  expect(await observe()).toEqual({reason: 'BASE_SCAN_ATTEMPT_UNPROVEN'})
  for (const observation of [
    observe({...run, id: run.id + 1}), observe({...run, run_attempt: 2}),
    observe(run, {...source, id: source.id + 1}), observe(run, {...source, digest: 'sha256:' + 'f'.repeat(64)}),
    observe(run, source, 'another-page'),
  ]) expect(await observation).toEqual({reason: 'BASE_SCAN_CENSUS_UNPROVEN'})
})

it('checks every dispatch window for the retired requested Fetch without treating a failed lookup as empty', async () => {
  const {latestGuidesRun} = await import('../../adapters/updates/guides-run-metadata')
  const start = Date.parse('2026-12-23T12:00:00Z')
  const repository = {id: 660446555, full_name: 'zilliztech/zdoc'}
  const run = {id: 1, repository, workflow_id: 83360731, status: 'completed', conclusion: 'success',
    head_sha: 'a'.repeat(40), run_attempt: 1, updated_at: '2026-12-23T12:30:00Z'}
  const old = {...run, id: 2, workflow_id: 355332213, path: '.github/workflows/fetch-guides-requested.yml',
    event: 'workflow_dispatch', head_branch: 'other', created_at: '2026-10-14T00:00:00Z', updated_at: '2026-12-23T11:59:59Z'}
  const unrelated = {...old, workflow_id: 42, path: '.github/workflows/other.yml', status: 'in_progress'}
  const listing = (rows: object[] = [], total = rows.length) => ({total_count: total, workflow_runs: rows})
  const root = 'repos/zilliztech/zdoc/actions/'
  const page = (range: string, n = 1) => root + 'runs?event=workflow_dispatch&created=' + range +
    '&per_page=100&page=' + n + '&exclude_pull_requests=true'
  const first = page('2026-10-14..2026-10-20'), last = page('%3E%3D2026-12-16')
  const visits: string[] = []
  const check = (pages: Record<string, unknown>, observed = run, earlier: object[] = []) => latestGuidesRun({zip: async () => new Uint8Array(), async get(path) {
    if (path.includes('fetch-docs.yml/runs?')) return listing([observed, ...earlier])
    if (path.includes('sync-master-tooling-to-dev.yml/runs?')) return listing()
    if (path.startsWith(root + 'runs/3/attempts/1/jobs?')) return {total_count: 2,
      jobs: ['produce_guides_sources', 'produce_guides'].map((name, i) => ({id: 30 + i, name, run_id: 3,
        run_attempt: 1, head_sha: run.head_sha, status: 'completed', conclusion: 'skipped'}))}
    if (!path.startsWith(root + 'runs?event=workflow_dispatch&')) throw Error('retired endpoint')
    visits.push(path)
    if (pages[path] instanceof Error) throw pages[path]
    return pages[path] ?? listing()
  }}, observed, start)
  const full = Array.from({length: 100}, (_, i) => ({...unrelated, id: i + 10}))
  const second = page('2026-10-14..2026-10-20', 2)
  const paged = {[first]: listing(full, 101), [second]: listing([old], 101)}
  expect(await check(paged)).toBe(true)
  expect(visits).toEqual([first, second, ...['2026-10-21..2026-10-27', '2026-10-28..2026-11-03', '2026-11-04..2026-11-10',
    '2026-11-11..2026-11-17', '2026-11-18..2026-11-24', '2026-11-25..2026-12-01', '2026-12-02..2026-12-08',
    '2026-12-09..2026-12-15'].map(range => page(range)), last])
  for (const patch of [{updated_at: '2026-12-23T12:00:00Z', run_attempt: 2}, {status: 'queued'}, {event: 'push'},
    {repository: {...repository, id: 9}}, {workflow_id: 99}, {path: unrelated.path}, {path: ''}, {id: run.id},
    {created_at: '2026-10-21T00:00:00Z'}, {updated_at: '2026-11-31T12:00:00Z'}, {run_attempt: 0}]) {
    expect(await check({[first]: listing([{...old, ...patch}])}), JSON.stringify(patch)).toBe(false)
  }
  const recent = {...old, created_at: '2026-12-24T00:00:00Z', updated_at: '2026-12-24T00:00:01Z'}
  for (const bad of [{[last]: listing([recent])}, {[first]: listing([old], 2)}, {[first]: listing(full, 1000)},
    {...paged, [second]: listing([old], 102)}, {...paged, [second]: listing([full[0]], 101)},
    {...paged, [second]: listing([{...old, status: 'in_progress'}], 101)},
    {...paged, [last]: listing([{...recent, workflow_id: 42, path: unrelated.path}])}]) {
    expect(await check(bad)).toBe(false)
  }
  await expect(check({[last]: Error('HTTP 404')})).rejects.toThrow('HTTP 404')
  // A manual Fetch appears both on its own timeline and among repository dispatches.
  const manual = {...run, event: 'workflow_dispatch', path: '.github/workflows/fetch-docs.yml', head_branch: 'master',
    created_at: '2026-12-23T11:58:00Z', head_repository: repository, actor: {id: 4}, triggering_actor: {id: 4}}
  expect(await check({[last]: listing([manual])}, manual)).toBe(true)
  expect(await check({[last]: listing([{...manual, run_attempt: 2}])}, manual)).toBe(false)
  expect(await check({[last]: listing([{...manual, head_branch: 'other'}])}, manual)).toBe(false)
  expect(await check({}, manual)).toBe(false)
  // A different Fetch can start or retry between the two listings.
  const prior = {...manual, id: 3, updated_at: old.updated_at}
  expect(await check({[last]: listing([prior])}, run, [prior])).toBe(true)
  const nonGuides = {...manual, id: 3}
  expect(await check({[last]: listing([nonGuides])}, run, [nonGuides])).toBe(true)
  expect(await check({[last]: listing([{...manual, id: 4, status: 'in_progress', conclusion: null}])})).toBe(false)
  expect(await check({}, run, [prior])).toBe(false)
  for (const drift of [{run_attempt: 2}, {status: 'queued'}, {updated_at: manual.updated_at}, {head_sha: 'b'.repeat(40)},
    {workflow_id: 42}, {path: unrelated.path}, {id: 7}, {conclusion: 'failure'}, {actor: {id: 7}}]) {
    expect(await check({[last]: listing([{...prior, ...drift}])}, run, [prior])).toBe(false)
  }
})

it('checks all three workflow histories and holds on newer activity, other attempts and incomplete pagination', async () => {
  const {latestGuidesRun} = await import('../../adapters/updates/selected-lifecycle')
  const row = {id: 1, repository: {id: 660446555}, workflow_id: 83360731, updated_at: new Date(now + 60000).toISOString(),
    status: 'completed', conclusion: 'success', run_attempt: 2, head_sha: 'a'.repeat(40)}
  const old = {...row, id: 2, updated_at: new Date(now - 60000).toISOString()}
  const response = (rows: typeof row[], count = rows.length) => ({workflow_runs: rows, total_count: count})
  const check = (fetchPages: ReturnType<typeof response>[], requested = response([]), sync = response([])) =>
    latestGuidesRun({zip: async () => new Uint8Array(), get: async path => {
      expect(path).toMatch(/created=%3E%3D\d{4}-\d{2}-\d{2}&per_page=100&page=\d+$/)
      if (path.includes('sync-master-tooling-to-dev.yml/runs')) return sync
      return path.includes('requested') ? requested : fetchPages[Number(path.split('page=').at(-1)) - 1]
    }}, row, now)
  const prior = Array.from({length: 100}, (_, i) => ({...old, id: 10 + i}))
  expect(await check([response(prior, 101), response([row], 101)])).toBe(true)
  expect(await check([response([row, {...old, updated_at: row.updated_at}])])).toBe(false)
  expect(await check([response([row])], response([{...old, workflow_id: 355332213, status: 'in_progress'}]))).toBe(false)
  expect(await check([response([row])], response([]), response([{...old, workflow_id: 325883305, status: 'in_progress'}]))).toBe(false)
  expect(await check([response([row])], response([]), response([], 1))).toBe(false)
  expect(await check([response([{...row, run_attempt: 3}])])).toBe(false)
  expect(await check([response([row], 2)])).toBe(false)
  expect(await check([response(prior, 101), response([prior[0]], 101)])).toBe(false)
  expect(await check([response(prior, 101), response([row], 100)])).toBe(false)
  expect(await check([response([row], 1000)])).toBe(false)
})

it('skips proven non-Guides Fetch runs in selectBatchFetchRun and latestGuidesRun while failing closed on Guides runs', async () => {
  const {latestGuidesRun, selectBatchFetchRun} = await import('../../adapters/updates/guides-run-metadata')
  const baseRun = {
    repository: {id: 660446555}, head_repository: {id: 660446555}, workflow_id: 83360731,
    path: '.github/workflows/fetch-docs.yml', head_branch: 'master', run_attempt: 1, head_sha: 'a'.repeat(40),
  }
  const guidesRun = {...baseRun, id: 10, event: 'schedule', status: 'completed', conclusion: 'success', updated_at: new Date(now + 60_000).toISOString()}
  const rustFailed = {...baseRun, id: 11, event: 'workflow_dispatch', actor: {id: 7}, triggering_actor: {id: 7}, status: 'completed', conclusion: 'failure', updated_at: new Date(now + 120_000).toISOString()}
  const rustSucceeded = {...baseRun, id: 12, event: 'workflow_dispatch', actor: {id: 7}, triggering_actor: {id: 7}, status: 'completed', conclusion: 'success', updated_at: new Date(now + 180_000).toISOString()}
  const cancelledBeforeJobs = {...baseRun, id: 14, event: 'workflow_dispatch', actor: {id: 7}, triggering_actor: {id: 7}, status: 'completed', conclusion: 'cancelled', updated_at: new Date(now + 210_000).toISOString()}
  const cancelledMidGuidesFetch = {...baseRun, id: 15, event: 'schedule', status: 'completed', conclusion: 'cancelled', updated_at: new Date(now + 220_000).toISOString()}
  const cancelledAfterGuidesFetch = {...baseRun, id: 16, event: 'schedule', status: 'completed', conclusion: 'cancelled', updated_at: new Date(now + 230_000).toISOString()}
  const guidesFailed = {...baseRun, id: 13, event: 'workflow_dispatch', actor: {id: 7}, triggering_actor: {id: 7}, status: 'completed', conclusion: 'failure', updated_at: new Date(now + 240_000).toISOString()}
  const jobsByRun = new Map<number, any[]>([
    [10, [{id: 18, run_id: 10, run_attempt: 1, head_sha: guidesRun.head_sha, name: 'produce_guides_sources / fetch', status: 'completed', conclusion: 'success'}]],
    [11, [
      {id: 1, run_id: 11, run_attempt: 1, name: 'prepare', status: 'completed', conclusion: 'success'},
      {id: 2, run_id: 11, run_attempt: 1, name: 'produce_rust / produce', status: 'completed', conclusion: 'failure'},
      {id: 3, run_id: 11, run_attempt: 1, name: 'produce_guides_sources', status: 'completed', conclusion: 'skipped'},
      {id: 4, run_id: 11, run_attempt: 1, name: 'produce_guides', status: 'completed', conclusion: 'skipped'},
    ]],
    [12, [
      {id: 5, run_id: 12, run_attempt: 1, name: 'prepare', status: 'completed', conclusion: 'success'},
      {id: 6, run_id: 12, run_attempt: 1, name: 'produce_rust / produce', status: 'completed', conclusion: 'success'},
      {id: 7, run_id: 12, run_attempt: 1, name: 'produce_guides_sources', status: 'completed', conclusion: 'skipped'},
      {id: 8, run_id: 12, run_attempt: 1, name: 'produce_guides', status: 'completed', conclusion: 'skipped'},
    ]],
    [13, [
      {id: 9, run_id: 13, run_attempt: 1, name: 'prepare', status: 'completed', conclusion: 'success'},
      {id: 10, run_id: 13, run_attempt: 1, name: 'produce_guides_sources / fetch', status: 'completed', conclusion: 'success'},
      {id: 11, run_id: 13, run_attempt: 1, name: 'produce_guides / assemble', status: 'completed', conclusion: 'failure'},
    ]],
    [15, [
      {id: 12, run_id: 15, run_attempt: 1, name: 'prepare', status: 'completed', conclusion: 'success'},
      {id: 13, run_id: 15, run_attempt: 1, name: 'produce_zh_guides_sources / fetch', status: 'completed', conclusion: 'failure'},
      {id: 14, run_id: 15, run_attempt: 1, name: 'produce_guides_sources / fetch', status: 'completed', conclusion: 'cancelled'},
    ]],
    [16, [
      {id: 15, run_id: 16, run_attempt: 1, name: 'prepare', status: 'completed', conclusion: 'success'},
      {id: 16, run_id: 16, run_attempt: 1, name: 'produce_guides_sources / fetch', status: 'completed', conclusion: 'success'},
      {id: 17, run_id: 16, run_attempt: 1, name: 'produce_guides / assemble', status: 'completed', conclusion: 'cancelled'},
    ]],
  ])
  const mkApi = (runs: any[]) => ({
    zip: async () => new Uint8Array(),
    get: async (path: string) => {
      if (path.endsWith('fetch-docs.yml/runs?branch=master&per_page=20')) return {total_count: runs.length, workflow_runs: runs}
      if (path.includes('sync-master-tooling-to-dev.yml/runs')) return {total_count: 0, workflow_runs: []}
      if (path.includes('fetch-guides-requested.yml/runs')) return {total_count: 0, workflow_runs: []}
      if (path.includes('fetch-docs.yml/runs?created=')) return {total_count: runs.length, workflow_runs: runs}
      const match = path.match(/actions\/runs\/(\d+)\/attempts\/1\/jobs/)
      if (match) {
        const jobs = jobsByRun.get(Number(match[1])) ?? []
        return {total_count: jobs.length, jobs}
      }
      throw new Error('Unexpected path: ' + path)
    },
  })
  // Both failed/succeeded non-Guides runs and cancelled-before-Guides-completion runs are skipped to select the latest Guides Fetch.
  expect((await selectBatchFetchRun(mkApi([cancelledMidGuidesFetch, cancelledBeforeJobs, rustFailed, rustSucceeded, guidesRun]))).id).toBe(10)
  expect((await selectBatchFetchRun(mkApi([rustSucceeded, guidesRun]))).id).toBe(10)
  const referenceOnlySchedule = {...rustSucceeded, event: 'schedule'}
  expect((await selectBatchFetchRun(mkApi([referenceOnlySchedule, guidesRun]))).id).toBe(10)
  expect(await latestGuidesRun(mkApi([referenceOnlySchedule, guidesRun]), guidesRun, now)).toBe(true)
  await expect(selectBatchFetchRun(mkApi([referenceOnlySchedule]))).rejects.toThrow('BATCH_FETCH_UNAVAILABLE')
  expect(await latestGuidesRun(mkApi([cancelledMidGuidesFetch, cancelledBeforeJobs, rustFailed, rustSucceeded, guidesRun]), guidesRun, now)).toBe(true)
  // A cancelled run after produce_guides_sources / fetch already succeeded still fails closed.
  expect(await latestGuidesRun(mkApi([cancelledAfterGuidesFetch, guidesRun]), guidesRun, now)).toBe(false)
  // A queued/non-cancelled zero-job run still fails closed.
  expect(await latestGuidesRun(mkApi([{...cancelledBeforeJobs, status: 'queued', conclusion: null}, guidesRun]), guidesRun, now)).toBe(false)
  // A newer Guides-affecting failure still fails closed.
  await expect(selectBatchFetchRun(mkApi([rustFailed, guidesFailed, guidesRun]))).rejects.toThrow('BATCH_FETCH_UNAVAILABLE')
  expect(await latestGuidesRun(mkApi([rustFailed, guidesFailed, guidesRun]), guidesRun, now)).toBe(false)
})

it('selects the last English Guides candidate across repeated pins, no-write syncs and rollback to Fetch', async () => {
  const {latestGuidesRun, selectBatchFetchRun} = await import('../../adapters/updates/guides-run-metadata')
  const common = {
    repository: {id: 660446555}, head_repository: {id: 660446555}, head_branch: 'master', head_sha: 'a'.repeat(40),
    actor: {id: 7}, triggering_actor: {id: 7}, run_attempt: 1, status: 'completed', conclusion: 'success',
  }
  const fetch = {...common, workflow_id: 83360731, path: '.github/workflows/fetch-docs.yml', event: 'schedule'}
  const sync = {...common, workflow_id: 325883305, path: '.github/workflows/sync-master-tooling-to-dev.yml', event: 'push'}
  const at = (minute: number) => new Date(now + minute * 60_000).toISOString()
  const legacy = {...fetch, id: 40, updated_at: at(1)}
  const first = {...sync, id: 41, updated_at: at(3)}
  const repeated = {...sync, event: 'schedule', id: 42, updated_at: at(5)}
  const noWrite = {...sync, id: 43, updated_at: at(6)}
  const manual = {...sync, id: 44, updated_at: at(7), event: 'workflow_dispatch'}
  const reference = {...fetch, id: 45, updated_at: at(8)}
  const rollback = {...fetch, id: 46, updated_at: at(10)}
  const tooling = {...sync, id: 47, updated_at: at(2)}
  const job = (run_id: number, name: string, conclusion = 'success') => ({
    id: run_id * 100 + name.length, name, run_id, run_attempt: 1, head_sha: common.head_sha, status: 'completed', conclusion,
  })
  const source = 'produce_guides_sources / fetch'
  const syncJob = (id: number, upload: string) => ({
    ...job(id, 'Merge exact master tooling into dev through a validated PR'),
    steps: [{name: 'Validate and publish Git Guides', conclusion: 'success'},
      {name: 'Retain Git Guides publication evidence', conclusion: upload}],
  })
  const toolingJob = {...syncJob(47, 'skipped'),
    steps: [{name: 'Resolve immutable master and dev identities', conclusion: 'success'}]}
  const jobs = new Map<number, ReturnType<typeof job>[]>([
    [40, [job(40, source)]], [41, [syncJob(41, 'success')]], [42, [syncJob(42, 'success')]],
    [43, [syncJob(43, 'skipped')]],
    [45, [job(45, 'produce_guides_sources', 'skipped'), job(45, 'produce_guides', 'skipped')]],
    [46, [job(46, source)]], [47, [toolingJob]],
  ])
  const listing = (workflow_runs: typeof legacy[]) => ({total_count: workflow_runs.length, workflow_runs})
  const timeline = (fetches: typeof legacy[], syncs: typeof first[], protectedMaster = true) => ({
    async zip(): Promise<Uint8Array> {throw Error('Selection cannot read archives')},
    async get(path: string) {
      if (path.endsWith('/branches/master')) return {name: 'master', protected: protectedMaster}
      if (path.includes('/workflows/fetch-docs.yml/runs?')) return listing(fetches)
      if (path.includes('/workflows/fetch-guides-requested.yml/runs?')) return listing([])
      if (path.includes('/workflows/sync-master-tooling-to-dev.yml/runs?')) return listing(syncs)
      const match = path.match(/\/runs\/(\d+)\/attempts\/1\/jobs\?per_page=100&page=1$/)
      const rows = match && jobs.get(Number(match[1]))
      if (!rows) throw Error('Unexpected endpoint ' + path)
      return {total_count: rows.length, jobs: rows}
    },
  })

  // A green sync without a write and a manual tooling sync cannot replace a prior Fetch.
  const before = timeline([reference, legacy], [manual, noWrite, tooling])
  expect(await selectBatchFetchRun(before)).toEqual(legacy)
  expect(await latestGuidesRun(before, legacy, now)).toBe(true)
  const git = timeline([reference, legacy], [manual, noWrite, repeated, first])
  expect(await selectBatchFetchRun(git)).toEqual(repeated)
  expect(await latestGuidesRun(git, repeated, Date.parse(at(4)))).toBe(true)
  expect(await latestGuidesRun(git, first, Date.parse(at(2)))).toBe(false)
  expect(await latestGuidesRun(git, legacy, now)).toBe(false)
  expect(await latestGuidesRun(timeline([legacy], [repeated], false), repeated, Date.parse(at(4)))).toBe(false)

  const restored = timeline([rollback, reference, legacy], [manual, noWrite, repeated, first])
  expect(await selectBatchFetchRun(restored)).toEqual(rollback)
  expect(await latestGuidesRun(restored, rollback, Date.parse(at(9)))).toBe(true)
  expect(await latestGuidesRun(restored, repeated, Date.parse(at(4)))).toBe(false)

  // An overlapping English write by the other workflow blocks both observations, even for identical pins.
  const concurrent = {...rollback, updated_at: repeated.updated_at}
  const overlap = timeline([concurrent], [repeated])
  expect(await latestGuidesRun(overlap, repeated, Date.parse(at(4)))).toBe(false)
  expect(await latestGuidesRun(overlap, concurrent, Date.parse(at(4)))).toBe(false)

  // A later unknown or failed write cannot silently revive earlier eligible evidence.
  for (const change of [{status: 'in_progress'}, {run_attempt: 2}, {conclusion: 'failure'}, {triggering_actor: {id: 8}}]) {
    const blocked = timeline([legacy], [{...repeated, ...change}])
    await expect(selectBatchFetchRun(blocked)).rejects.toThrow()
    expect(await latestGuidesRun(blocked, legacy, now)).toBe(false)
  }
  const missingUpload = syncJob(42, 'success')
  missingUpload.steps.pop()
  jobs.set(42, [missingUpload])
  await expect(selectBatchFetchRun(git)).rejects.toThrow('GUIDES_SYNC_UNPROVEN')
  await expect(latestGuidesRun(git, legacy, now)).rejects.toThrow('GUIDES_SYNC_UNPROVEN')
  jobs.set(42, [syncJob(42, 'failure')])
  await expect(selectBatchFetchRun(git)).rejects.toThrow('GUIDES_SYNC_UNPROVEN')
})

it.each([
  {version: 'legacy', oidc: false, firstPost: 38},
  {version: 'OIDC', oidc: true, firstPost: 40},
])('crosses a failed site validation only with complete $version pre-merge proof on both reads', async ({oidc, firstPost}) => {
  const {latestGuidesRun, selectBatchFetchRun, isGitRun, syncPath, syncId, syncJob, publishStep, uploadStep} =
    await import('../../adapters/updates/guides-run-metadata')
  const workflow = await readFile(new URL('../../../../../../.github/workflows/sync-master-tooling-to-dev.yml', import.meta.url), 'utf8')
  const names = Array.from(workflow.matchAll(/^      - name: (.+)$/gm), match => match[1])
  const credentials = 'Configure AWS image-bed credentials'
  expect(names.filter(name => name === credentials)).toHaveLength(1)
  if (!oidc) names.splice(names.indexOf(credentials), 1)
  const actor = {id: 7}, repository = {id: 660446555, full_name: 'zilliztech/zdoc'}
  const run = {workflow_id: syncId, path: syncPath, head_branch: 'master', head_sha: 'a'.repeat(40),
    name: 'sync master tooling to dev', actor, triggering_actor: actor, repository, head_repository: repository,
    id: 51, event: 'push', run_attempt: 1, status: 'completed', conclusion: 'failure', updated_at: new Date(now + 2000).toISOString()}
  const prior = {...run, id: 50, conclusion: 'success', updated_at: new Date(now + 1000).toISOString()}
  const validation = 'Dispatch exact-candidate site validation'
  const merge = 'Recheck dev identity and merge the validated PR'
  const skipped = new Set(['Report pending manual bootstrap', 'Check whether Git Guides are already published',
    ...names.slice(names.indexOf(merge)), 'Post Set up Node.js'])
  const main = ['Set up job', ...names]
  const steps = [...main, 'Post Set up Node.js', 'Post Install candidate tooling',
    'Post Check out workflow tooling', 'Complete job'].map((name, i) => ({
    name, status: 'completed', number: i < main.length ? i + 1 : firstPost + i - main.length,
    conclusion: name === validation ? 'failure' : skipped.has(name) ? 'skipped' : 'success',
  }))
  const failed = {id: 101, name: syncJob, workflow_name: run.name, run_id: run.id, run_attempt: 1,
    head_branch: 'master', head_sha: run.head_sha, status: 'completed', conclusion: 'failure', steps}
  const published = {...failed, run_id: prior.id, id: 100, conclusion: 'success',
    steps: [publishStep, uploadStep].map(name => ({name, conclusion: 'success'}))}
  function timeline(row = run, jobs = [failed]) {
    return {
      async zip(): Promise<Uint8Array> {throw Error('Unexpected archive read')},
      async get(path: string) {
        if (path.endsWith('/branches/master')) return {name: 'master', protected: true}
        if (path.includes('/workflows/')) {
          const rows = path.includes('sync-master-tooling') ? [row, prior] : []
          return {total_count: rows.length, workflow_runs: rows}
        }
        const rows = path.includes('/runs/51/') ? jobs : [published]
        return {total_count: rows.length, jobs: rows}
      },
    }
  }
  for (const event of ['push', 'schedule']) {
    const api = timeline({...run, event})
    expect(isGitRun({...run, event})).toBe(false)
    expect(await selectBatchFetchRun(api)).toEqual(prior)
    expect(await latestGuidesRun(api, prior, now)).toBe(true)
  }
  const change = (name: string, patch: Partial<typeof steps[number]>) =>
    steps.map(step => step.name === name ? {...step, ...patch} : step)
  const publish = steps.findIndex(step => step.name === publishStep)
  // A deleted credential step leaves a gap. A forged insertion can renumber
  // the main steps but still carries the legacy runner's post-step numbers.
  const otherLayout = oidc ? steps.filter(step => step.name !== credentials) : [
    ...steps.slice(0, publish), {...steps[publish], name: credentials},
    ...steps.slice(publish, main.length).map(step => ({...step, number: step.number + 1})),
    ...steps.slice(main.length),
  ]
  const invalid = [
    ...[{run_attempt: 2}, {conclusion: 'cancelled'}, {triggering_actor: {id: 8}}, {head_repository: {id: 8, full_name: 'fork/zdoc'}},
      {event: 'pull_request'}, {status: 'queued'}].map(patch => timeline({...run, ...patch})),
    timeline(run, []), timeline(run, [failed, {...failed, id: 102}]),
    ...[{head_sha: 'b'.repeat(40)}, {run_attempt: 2}, {run_id: 52}, {name: 'other'}, {status: 'in_progress'},
      {conclusion: 'success'}, {head_branch: 'dev'}].map(patch => timeline(run, [{...failed, ...patch}])),
    ...[otherLayout, steps.slice(0, -1), [...steps, steps[publish]],
      change(validation, {conclusion: 'success'}), change(merge, {conclusion: 'success'}),
      change('Pin post-sync Guides tooling and dev', {status: 'queued'}),
      change(publishStep, {number: 15}), change(publishStep, {conclusion: 'failure'}),
      change(publishStep, {conclusion: 'success'}), change(uploadStep, {conclusion: 'success'}),
      change('Post Set up Node.js', {conclusion: 'success'}), change(uploadStep, {name: 'Unknown writer'}),
      change(uploadStep, {name: publishStep}),
      steps.map(step => step.name === publishStep ? {...step, name: uploadStep}
        : step.name === uploadStep ? {...step, name: publishStep} : step),
      ...(oidc ? [change(credentials, {conclusion: 'success'}), change(credentials, {conclusion: 'failure'}),
        change(credentials, {status: 'in_progress'}), change(credentials, {name: 'Unknown credentials'})] : [])]
      .map(steps => timeline(run, [{...failed, steps}])),
  ]
  for (const api of invalid) {
    await expect(selectBatchFetchRun(api)).rejects.toThrow()
    expect(await latestGuidesRun(api, prior, now)).toBe(false)
  }
})
