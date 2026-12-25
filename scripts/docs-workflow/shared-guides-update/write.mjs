// Trusted create-only entry. GitHub calls use the job token only in this process.
// The downloaded candidate is inspected as Git objects, never checked out.
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { setTimeout as delay } from 'node:timers/promises'

const repo = 'zilliztech/zdoc'
const repoId = 660446555
const page = 'json-field-overview'
const pageIdPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const validPage = value => typeof value === 'string' && value.length >= 1 && value.length <= 128 && pageIdPattern.test(value)
const lockPathFor = id => 'shared-docs/guides/pages/' + id + '/lock.yaml'
const lock = lockPathFor(page)
const upstreamRepository = 'https://github.com/milvus-io/milvus-docs'
const workflow = '.github/workflows/shared-guides-update.yml'
const bot = 41898282
const signer = 19864447
const members = ['after.lock', 'before.lock', 'candidate.commit', 'lock.next.patch', 'plan.json', 'preparation.json', 'prepare.json', 'proof.json', 'report.json', 'unit-plan.json']
const oid = value => typeof value === 'string' && /^[0-9a-f]{40}$/.test(value) && value.length === 40 && !/^0+$/.test(value)
const hash = data => createHash('sha256').update(data).digest('hex')
const need = (condition, message) => { if (!condition) throw new Error(message) }
const number = value => {
  const n = Number(value)
  need(Number.isSafeInteger(n) && n > 0 && String(n) === String(value), 'Invalid numeric identity')
  return n
}

function workflowContext(env) {
  need(env.GITHUB_ACTIONS === 'true' && env.GITHUB_SERVER_URL === 'https://github.com' &&
    env.GITHUB_API_URL === 'https://api.github.com' && env.GITHUB_REPOSITORY === repo &&
    env.GITHUB_REPOSITORY_ID === String(repoId) && env.GITHUB_REF === 'refs/heads/master' &&
    oid(env.GITHUB_SHA) && env.GITHUB_WORKFLOW_SHA === env.GITHUB_SHA &&
    env.GITHUB_WORKFLOW_REF === repo + '/' + workflow + '@refs/heads/master' &&
    env.GITHUB_JOB === 'write' && env.GITHUB_RUN_ATTEMPT === '1' &&
    ['schedule', 'workflow_dispatch'].includes(env.GITHUB_EVENT_NAME), 'Untrusted workflow context')
  return {master:env.GITHUB_SHA,run:number(env.GITHUB_RUN_ID),attempt:1,event:env.GITHUB_EVENT_NAME}
}

export function context(env) {
  const job = workflowContext(env)
  need(job.event === 'workflow_dispatch', 'Pilot writer requires a manual run')
  const digest = env.PREPARE_ARTIFACT_DIGEST
  need(typeof digest === 'string' && /^[a-f0-9]{64}$/.test(digest) && digest.length === 64, 'Invalid prepare artifact digest')
  const targetPage = env.PILOT_PAGE ? env.PILOT_PAGE : page
  need(validPage(targetPage), 'Invalid pilot page')
  const sourceSha = env.PILOT_SOURCE_SHA ? env.PILOT_SOURCE_SHA : undefined
  if (sourceSha !== undefined) need(oid(sourceSha), 'Invalid pilot source SHA')
  return {...job,artifact:number(env.PREPARE_ARTIFACT_ID),reportArtifact:number(env.REPORT_ARTIFACT_ID),digest,
    page:targetPage,...(sourceSha ? {sourceSha} : {})}
}

export function batchWriterContext(env) {
  const job = workflowContext(env)
  need(env.GITHUB_REF_PROTECTED === 'true', 'Batch writer requires protected master')
  if (job.event === 'schedule') {
    need(!env.BATCH_ACCEPTED_RUN_ID, 'Scheduled batch writer does not accept a manual run ID')
    const {BATCH_ARTIFACT_DIGEST:digest,BATCH_HANDOFF_DIGEST:handoffDigest} = env
    need([digest,handoffDigest].every(value => typeof value === 'string' && value.length === 64 && /^[a-f0-9]{64}$/.test(value)),
      'Invalid batch artifact or witness digest')
    return {...job,artifact:number(env.BATCH_ARTIFACT_ID),digest,handoffDigest}
  }
  need(job.event === 'workflow_dispatch', 'Batch writer requires schedule or explicit run on protected master')
  need(!env.BATCH_ARTIFACT_ID && !env.BATCH_ARTIFACT_DIGEST && !env.BATCH_HANDOFF_DIGEST,
    'Manual batch writer requires an earlier read-only run ID')
  const acceptedRun = number(env.BATCH_ACCEPTED_RUN_ID)
  need(acceptedRun !== job.run, 'Batch acceptance must come from an earlier read-only run')
  return {...job,acceptedRun,runNumber:number(env.GITHUB_RUN_NUMBER),actor:number(env.GITHUB_ACTOR_ID)}
}

export function gitReader(workspace, scratch) {
  const safe = { PATH:'/usr/bin:/bin', LC_ALL:'C', GIT_CONFIG_GLOBAL:'/dev/null', GIT_CONFIG_NOSYSTEM:'1',
    GIT_NO_REPLACE_OBJECTS:'1', GIT_NO_LAZY_FETCH:'1', GIT_TERMINAL_PROMPT:'0' }
  function git(args, extra = {}, input) {
    return execFileSync('/usr/bin/git', ['-C', workspace, '-c', 'core.hooksPath=/dev/null', ...args],
      {env:{...safe, ...extra}, input, maxBuffer:2 * 1024 * 1024, timeout:180000})
  }
  const path = name => git(['rev-parse', '--path-format=absolute', '--git-path', name]).toString().trim()
  const objects = join(scratch, 'objects')
  mkdirSync(objects)
  const isolated = {GIT_OBJECT_DIRECTORY:objects, GIT_ALTERNATE_OBJECT_DIRECTORIES:path('objects'), GIT_INDEX_FILE:join(scratch, 'index')}
  const read = (extra, id, type) => {
    need(oid(id) && ['blob','tree','commit'].includes(type) &&
      git(['cat-file','-t',id], extra).toString().trim() === type, 'Invalid Git object or type')
    return git(['cat-file',type,id], extra)
  }
  return {
    head:git(['rev-parse','HEAD']).toString().trim(),
    baseFile:(m, name) => git(['show', m + ':' + name]),
    baseline:{read:(id,type) => read({},id,type), verifyConnected:async ids => {
      need(ids.every(oid) && git(['rev-parse','--is-shallow-repository']).toString().trim() === 'false' &&
        !existsSync(path('objects/info/alternates')) && !existsSync(path('info/grafts')) &&
        !readdirSync(path('objects/pack')).some(n => n.endsWith('.promisor')) &&
        !git(['for-each-ref','refs/replace']).length, 'Incomplete Git baseline')
      git(['fsck','--connectivity-only','--no-dangling',...ids])
    }},
    source:{read:(id,type) => read(isolated,id,type)},
    reconstruct(master, candidate, tree, after, commit, targetLock = lock) {
      need([master,candidate,tree].every(oid), 'Invalid candidate identity')
      git(['read-tree',master], isolated)
      const blob = git(['hash-object','-w','--stdin'],isolated,after).toString().trim()
      git(['update-index','--cacheinfo','100644,' + blob + ',' + targetLock],isolated)
      need(git(['write-tree'],isolated).toString().trim() === tree &&
        git(['hash-object','-w','-t','commit','--stdin'],isolated,commit).toString().trim() === candidate, 'Candidate tree or OID changed')
    },
    patch:(m,k,abbrev) => git(['diff','--no-ext-diff','--no-textconv','--no-color','--abbrev=' + abbrev,m,k],isolated),
    readSeal(s) {
      need(oid(s), 'Invalid seal OID')
      git(['-c','fetch.writeCommitGraph=false','fetch','--no-tags','--no-write-fetch-head','--no-auto-maintenance',
        'https://github.com/' + repo + '.git',s],isolated)
      return read(isolated,s,'commit')
    }
  }
}

export async function authenticatePrepare(contract, transport, ctx) {
  async function get(suffix, max = 2 * 1024 * 1024, zip = false) {
    const result = await transport({method:'GET',path:'/repos/' + repo + suffix,maximum:max,signal:AbortSignal.timeout(30000)})
    need(result.status === 200, 'Prepare evidence unavailable')
    return zip ? Buffer.from(result.body) : contract.parseStrictJson(result.body)
  }
  const [run, inventory, artifacts] = await Promise.all([
    get('/actions/runs/' + ctx.run + '/attempts/1'),
    get('/actions/runs/' + ctx.run + '/attempts/1/jobs?per_page=100'),
    get('/actions/runs/' + ctx.run + '/artifacts?per_page=100')
  ])
  need(run.id === ctx.run && run.run_attempt === 1 && run.head_sha === ctx.master && run.head_branch === 'master' &&
    run.event === ctx.event && run.status === 'in_progress' && run.path === workflow &&
    run.repository.id === repoId && run.head_repository.id === repoId, 'Prepare execution origin changed')
  need(inventory.total_count === inventory.jobs.length && inventory.total_count <= 100, 'Incomplete job inventory')
  const jobs = inventory.jobs.filter(j => j.name === 'prepare')
  need(jobs.length === 1 && jobs[0].run_id === ctx.run && jobs[0].run_attempt === 1 &&
    jobs[0].head_sha === ctx.master && jobs[0].status === 'completed' && jobs[0].conclusion === 'success', 'Prepare job not authenticated')
  need(artifacts.total_count === artifacts.artifacts.length && artifacts.total_count <= 100, 'Incomplete artifact inventory')
  function artifact(role, id) {
    const matches = artifacts.artifacts.filter(a => a.name === 'shared-guides-' + role + '-' + ctx.run + '-1')
    need(matches.length === 1, 'Missing or ambiguous ' + role + ' artifact')
    const a = matches[0], origin = a.workflow_run
    need(a.id === id && a.expired === false && Number.isSafeInteger(a.size_in_bytes) && a.size_in_bytes > 0 &&
      /^sha256:[0-9a-f]{64}$/.test(a.digest) && origin.id === ctx.run && origin.head_sha === ctx.master &&
      origin.head_branch === 'master' && origin.repository_id === repoId && origin.head_repository_id === repoId,
      'Artifact binding changed')
    return a
  }
  artifact('report',ctx.reportArtifact)
  const a = artifact('candidate',ctx.artifact)
  need(a.digest === 'sha256:' + ctx.digest && a.size_in_bytes <= 2 * 1024 * 1024, 'Prepare archive digest or size changed')
  const bytes = await get('/actions/artifacts/' + a.id + '/zip',a.size_in_bytes,true)
  need(bytes.length === a.size_in_bytes && hash(bytes) === ctx.digest, 'Downloaded artifact digest changed')
  const files = contract.parseRemoteZip(bytes)
  need([...files.keys()].sort().join(',') === members.join(','), 'Unexpected prepare archive membership')
  return new Map([...files].map(([key, value]) => [key,Buffer.from(value)]))
}

// Manual dispatches select a prior completed read-only run, never page data or artifact digests.
// Scheduled runs authenticate their own first-attempt prepare_batch job and exact artifact outputs.
export async function authenticateBatchPrepare(contract, transport, ctx) {
  const scheduled = ctx.event === 'schedule'
  need(ctx.attempt === 1 && oid(ctx.master) && (scheduled || ctx.event === 'workflow_dispatch'),
    'Invalid batch acceptance context')
  const accepted = scheduled ? number(ctx.run) : number(ctx.acceptedRun)
  if (scheduled) {
    need(/^[0-9a-f]{64}$/.test(ctx.digest ?? '') && /^[0-9a-f]{64}$/.test(ctx.handoffDigest ?? ''),
      'Invalid batch acceptance context')
    number(ctx.artifact)
  } else {
    need(accepted !== ctx.run, 'Invalid batch acceptance context')
  }
  const name = 'shared-guides-batch-handoff-' + accepted + '-1'
  const limit = 32 * 1024 * 1024

  async function get(suffix, maximum = limit, zip = false) {
    const response = await transport({method:'GET',path:'/repos/' + repo + suffix,maximum,signal:AbortSignal.timeout(30000)})
    need(response.status === 200 && response.body.length <= maximum && !response.headers?.link, 'Batch prepare evidence unavailable')
    return zip ? Buffer.from(response.body) : contract.parseStrictJson(response.body)
  }
  const runPath = '/actions/runs/' + accepted
  const attemptPath = runPath + '/attempts/1'
  let writer, run, jobList, artifactList
  if (scheduled) {
    ;[run, jobList, artifactList] = await Promise.all([
      get(attemptPath), get(attemptPath + '/jobs?per_page=100'), get(runPath + '/artifacts?per_page=100')
    ])
  } else {
    ;[writer, run, jobList, artifactList] = await Promise.all([
      get('/actions/runs/' + ctx.run), get(attemptPath), get(attemptPath + '/jobs?per_page=100'),
      get(runPath + '/artifacts?per_page=100')
    ])
  }
  const acceptedMaster = scheduled ? ctx.master : run.head_sha
  need(oid(acceptedMaster), 'Batch acceptance head invalid')
  function boundRun(candidateRun, id, expectedSha, expectedEvent) {
    const base = candidateRun.id === id && candidateRun.run_attempt === 1 && candidateRun.head_sha === expectedSha &&
      candidateRun.head_branch === 'master' && candidateRun.event === expectedEvent && candidateRun.path === workflow &&
      candidateRun.workflow_id === 414826845 && candidateRun.repository?.id === repoId && candidateRun.head_repository?.id === repoId
    if (expectedEvent === 'schedule') return base
    return base && Number.isSafeInteger(candidateRun.actor?.id) && candidateRun.actor.id > 0 &&
      candidateRun.triggering_actor?.id === candidateRun.actor.id
  }
  if (!scheduled) {
    need(boundRun(writer, ctx.run, ctx.master, 'workflow_dispatch') && writer.status === 'in_progress' && writer.conclusion === null &&
      writer.run_number === ctx.runNumber && writer.actor.id === ctx.actor, 'Batch writer run identity changed')
  }
  function acceptedRun(raw) {
    if (scheduled) {
      need(boundRun(raw, accepted, acceptedMaster, 'schedule') && raw.status === 'in_progress' && raw.conclusion === null,
        'Batch prepare run identity changed')
      return
    }
    need(boundRun(raw, accepted, acceptedMaster, 'workflow_dispatch') && raw.status === 'completed' && raw.conclusion === 'success' &&
      Number.isSafeInteger(raw.run_number) && raw.run_number > 0 && raw.run_number < writer.run_number &&
      raw.run_number === run.run_number && raw.actor.id === run.actor.id, 'Batch acceptance run identity changed')
  }
  acceptedRun(run)
  function completeList(value, key) {
    need(Array.isArray(value[key]) && value.total_count === value[key].length && value.total_count < 100,
      'Incomplete batch prepare inventory')
    return value[key]
  }
  const jobs = completeList(jobList,'jobs')
  function completedJob(jobName, conclusion) {
    const matches = jobs.filter(j => j.name === jobName)
    const job = matches[0]
    need(matches.length === 1 && job.run_id === accepted && job.run_attempt === 1 && job.head_sha === acceptedMaster &&
      job.status === 'completed' && job.conclusion === conclusion, 'Batch acceptance job not authenticated')
    return job
  }
  if (!scheduled) completedJob('write', 'skipped')
  const job = completedJob('prepare_batch', 'success')
  function passedStep(stepName) {
    const steps = job.steps.filter(step => step.name === stepName)
    need(steps.length === 1 && steps[0].status === 'completed' && steps[0].conclusion === 'success', 'Batch acceptance step not authenticated')
    return steps[0]
  }
  if (!scheduled) passedStep('Confirm read-only batch acceptance')
  const upload = passedStep('Upload verified batch handoff')
  const [jobStart, jobEnd, uploadStart, uploadEnd] = [job.started_at,job.completed_at,upload.started_at,upload.completed_at].map(value => Date.parse(value))
  need(jobStart <= uploadStart && uploadStart <= uploadEnd && uploadEnd <= jobEnd, 'Batch handoff upload window unknown')

  function bindArtifact(artifact) {
    const created = Date.parse(artifact.created_at)
    const origin = artifact.workflow_run
    // GitHub Actions truncates step timestamps and artifact created_at to whole seconds on
    // separate backend clocks, so created_at can legitimately land up to 2s after uploadEnd
    // while still completing inside the prepare_batch job window.
    const uploadUpperBound = Math.min(jobEnd, uploadEnd + 2000)
    need(artifact.id === artifactId && artifact.name === name && artifact.expired === false &&
      Number.isSafeInteger(artifact.size_in_bytes) && artifact.size_in_bytes > 0 && artifact.size_in_bytes <= limit &&
      artifact.digest === 'sha256:' + digest && created >= uploadStart && created <= uploadUpperBound &&
      origin?.id === accepted && origin.head_sha === acceptedMaster && origin.head_branch === 'master' &&
      origin.repository_id === repoId && origin.head_repository_id === repoId, 'Batch handoff artifact binding changed')
    return artifact
  }
  const matches = completeList(artifactList,'artifacts').filter(artifact => artifact.name === name)
  need(matches.length === 1, 'Missing or ambiguous batch handoff artifact')
  const artifactId = scheduled ? number(ctx.artifact) : number(matches[0].id)
  need(typeof matches[0].digest === 'string' && /^sha256:[0-9a-f]{64}$/.test(matches[0].digest), 'Invalid batch archive digest')
  const digest = scheduled ? ctx.digest : matches[0].digest.slice(7)
  const artifact = bindArtifact(matches[0])
  const artifactPath = '/actions/artifacts/' + artifactId
  const bytes = await get(artifactPath + '/zip',artifact.size_in_bytes,true)
  need(bytes.length === artifact.size_in_bytes && hash(bytes) === digest, 'Downloaded batch handoff digest changed')
  // An attempt-specific URL remains readable after a rerun. Check the current run independently.
  async function recheckAcceptance() {
    const [latest, metadata] = await Promise.all([get(runPath), get(artifactPath)])
    acceptedRun(latest)
    const after = bindArtifact(metadata)
    need(after.size_in_bytes === artifact.size_in_bytes && after.created_at === artifact.created_at, 'Batch handoff artifact changed after download')
  }
  await recheckAcceptance()
  const files = contract.parseBatchHandoffZip(bytes)
  need(files.size === 1 && files.has('handoff.json'), 'Unexpected batch handoff archive members')
  const handoff = Buffer.from(files.get('handoff.json'))
  const handoffDigest = hash(handoff)
  if (scheduled) need(handoffDigest === ctx.handoffDigest, 'Batch raw witness digest changed')
  return {bytes:handoff, artifact:artifactId, digest, handoffDigest, acceptedMaster, acceptedRun:accepted, recheckAcceptance}
}

function singlePageCompareLink(link, acceptedMaster, currentMaster) {
  if (!link) return true
  if (typeof link !== 'string' || link.length > 2048) return false
  // GitHub Compare API emits a single rel="first" Link header even on non-paginated page 1 responses.
  const match = /^\s*<([^<>\s]+)>;\s*rel="first"\s*$/.exec(link)
  if (!match) return false
  try {
    const url = new URL(match[1])
    const suffix = '/compare/' + acceptedMaster + '...' + currentMaster
    return url.origin === 'https://api.github.com' &&
      (url.pathname === '/repositories/' + repoId + suffix || url.pathname === '/repos/' + repo + suffix) &&
      url.searchParams.get('page') === '1'
  } catch {
    return false
  }
}

export async function inspectPreparedBatch(contract, transport, ctx, git) {
  need(git.head === ctx.master, 'Batch writer checkout identity invalid')
  const {bytes,artifact,digest,handoffDigest:sha256,acceptedMaster,acceptedRun,recheckAcceptance} = await authenticateBatchPrepare(contract, transport, ctx)
  const {manifest} = contract.parseStrictJson(bytes)
  const {pins} = manifest.base
  need(pins.master === acceptedMaster && pins.trustedTools === acceptedMaster, 'Batch tool revision changed')
  if (acceptedMaster !== ctx.master) {
    const compare = await transport({
      method: 'GET',
      path: '/repos/' + repo + '/compare/' + acceptedMaster + '...' + ctx.master + '?per_page=100',
      maximum: 16 * 1024 * 1024,
      signal: AbortSignal.timeout(30000),
    })
    need(compare.status === 200 && compare.body.length <= 16 * 1024 * 1024 && singlePageCompareLink(compare.headers?.link, acceptedMaster, ctx.master), 'Batch tool revision changed')
    contract.assertScopedForwardCompare(
      contract.parseStrictJson(compare.body),
      acceptedMaster,
      ctx.master,
      contract.isBatchMasterProtectedPath,
      'Batch tool revision changed',
    )
  }
  // The verified Actions archive binds the producer's measured toolset.
  // Git objects and live authority are independently checked by the reader.
  const result = await contract.inspectObservedBatchHandoff({
    bytes, baseline:git.baseline,
    expected:{ref:{path:'blobs/' + sha256,sha256,bytes:bytes.length},pins,executableClosure:manifest.toolset.executableClosure}
  })
  need(result.status === 'verified-witness' && result.observation === 'observed', 'Batch witness not authenticated')
  await contract.verifyBatchFinalFreshness({...result.manifest.fetch,pins:result.manifest.base.pins},Date.now(),undefined,AbortSignal.timeout(180000))
  return {witness:result, artifact, digest, handoffDigest:sha256, acceptedMaster, acceptedRun, recheckAcceptance}
}

export async function material(contract, ctx, files, git) {
  const json = name => contract.parseStrictJson(files.get(name))
  const prep = json('preparation.json'), unit = json('unit-plan.json'), proof = json('proof.json')
  const planned = json('plan.json'), result = json('prepare.json'), raw = files.get('candidate.commit')
  const planBytes = files.get('unit-plan.json'), proofBytes = files.get('proof.json'), patch = files.get('lock.next.patch')
  const planHash = contract.digest('plan',unit), proofHash = hash(proofBytes)
  const targetPage = ctx.page ?? page
  need(validPage(targetPage), 'Invalid pilot page')
  const targetLock = lockPathFor(targetPage)
  need(prep.runId === ctx.run && prep.runAttempt === ctx.attempt && prep.page === targetPage &&
    (ctx.sourceSha ? prep.source === ctx.sourceSha : prep.source === prep.sourceTrackHead) &&
    prep.status === 'prepared' && prep.master === ctx.master && [prep.dev,prep.source,prep.sourceTrackHead].every(oid) &&
    [planned,result].every(r => r.kind === 'shared-update-local-result' && r.schemaVersion === 1 &&
      Array.isArray(r.operations) && r.operations.length === 0 && Array.isArray(r.reasons) && r.reasons.length === 0) &&
    planned.status === 'planned' && result.status === 'prepared' && result.disposition === 'candidate' &&
    result.proof?.sha256 === proofHash && result.proof.path === 'blobs/' + proofHash && result.proof.bytes === proofBytes.length &&
    result.candidate === proof.candidate &&
    result.planSha256 === planHash && result.unitKey === unit.unitKey && prep.candidate === proof.candidate &&
    prep.proofSha256 === proofHash && prep.patchSha256 === hash(patch) &&
    planBytes.equals(contract.canonicalBytes(unit)) && proofBytes.equals(contract.canonicalBytes(proof)), 'Prepare result or proof binding changed')
  need(unit.subjects.length === 1 && unit.subjects[0].kind === 'guides-page' && unit.subjects[0].group === 'guides' &&
    unit.subjects[0].pageId === targetPage && unit.nextEdits.length === 1 && unit.nextEdits[0].before.path === targetLock &&
    unit.nextEdits[0].target === prep.source && git.baseFile(ctx.master,targetLock).equals(files.get('before.lock')), 'Candidate subject changed')
  git.reconstruct(ctx.master,proof.candidate,proof.candidateTree,files.get('after.lock'),raw,targetLock)
  const abbrev = /^index ([a-f0-9]{4,40})\.\.[a-f0-9]{4,40} 100644$/m.exec(patch.toString())
  need(abbrev && git.patch(ctx.master,proof.candidate,abbrev[1].length).equals(patch), 'Full candidate patch differs')
  const delta = await contract.planNewGuidesObjectTransfer({master:ctx.master,dev:prep.dev,plan:unit,proof,
    source:git.source,baseline:git.baseline})
  const reportBytes = files.get('report.json'), report = json('report.json')
  need(unit.reports.length === 1 && reportBytes.equals(contract.canonicalBytes(report)), 'Expected one canonical Guides report')
  contract.validateBlobBytes(unit.reports[0],reportBytes)
  contract.validateUnitReports(unit,[report])
  const {pins, authority} = report
  need(pins.master === ctx.master && pins.dev === prep.dev && pins.trustedTools === ctx.master &&
    pins.configSnapshot === proof.prepared.base && pins.configTreeOid === delta.baseTree &&
    pins.toolsetSha256 === proof.trustedToolsetSha256 && pins.source.repository === 'https://github.com/milvus-io/milvus-docs' &&
    pins.source.track === 'v3.0.x' && pins.source.observedTrackHead === prep.sourceTrackHead &&
    authority.provider === 'guides-retained-source' && authority.updateState === 'eligible-to-propose', 'Report pins or authority differ')
  const targetRef = 'shared-update/' + hash(contract.canonicalBytes({kind:'remote-unit',unitKey:unit.unitKey}))
  const binding = {repositoryId:repoId,repositoryFullName:repo,master:ctx.master,dev:prep.dev,unitKey:unit.unitKey,
    planSha256:planHash,proofSha256:proofHash,preparedBase:ctx.master,candidate:proof.candidate,candidateTree:proof.candidateTree,
    previousSeal:null,preservedHumanHeads:[],targetRef,expectedHead:null,pulls:[],producerRunId:ctx.run,producerRunAttempt:1,
    producerRequestId:targetPage + '/produce/' + ctx.run + '/1',requestId:targetPage + '/validate/' + ctx.run + '/1'}
  const transactionId = hash(contract.canonicalBytes({kind:'remote-transaction',...binding}))
  const seal = {kind:'shared-update-seal',schemaVersion:1,repositoryId:repoId,transactionId,unitKey:unit.unitKey,
    planSha256:planHash,proofSha256:proofHash,master:ctx.master,dev:prep.dev,preparedBase:ctx.master,candidate:proof.candidate,
    candidateTree:proof.candidateTree,previousSeal:null,preservedHumanHeads:[],runId:ctx.run,runAttempt:1}
  const clock = /^committer Shared update local <shared-update-local@localhost> (\d+) \+0000$/m.exec(raw.toString())
  need(clock, 'Unrepresentable deterministic candidate')
  const actor = {name:'Shared update local',email:'shared-update-local@localhost',
    date:new Date(Number(clock[1]) * 1000).toISOString().replace('.000Z','+00:00')}
  return {page:targetPage,lockPath:targetLock,prep,unit,proof,report,rawDiff:delta.rawDiff,reportArtifact:ctx.reportArtifact,seal,binding,targetRef,stage:'shared-update-staging/' + transactionId,
    baseTree:delta.baseTree,after:files.get('after.lock').toString('utf8'),
    commit:{tree:proof.candidateTree,parents:[ctx.master],author:actor,committer:actor,message:raw.subarray(raw.indexOf('\n\n') + 2).toString()}}
}

// The historical reader authenticates this closed member set for a new (single-parent) unit.
export function producerBundle(contract, candidate, files, signed, definitionBytes) {
  const {seal,unit,rawDiff,binding} = candidate
  const {kind, schemaVersion, ...fields} = seal
  const members = new Map([
    ['plan.json', files.get('unit-plan.json')], ['proof.json', files.get('proof.json')], ['patch.raw', rawDiff],
    ['reports/' + unit.reports[0].sha256 + '.json', files.get('report.json')],
    ['locks/' + unit.nextEdits[0].afterBlob.sha256 + '.yaml', files.get('after.lock')]
  ])
  const encoded = contract.formalValidation({op:'producer',producer:{...fields,kind:'shared-update-producer',schemaVersion,
    seal:signed,requestId:binding.producerRequestId,tools:seal.master,workflowDefinitionSha256:hash(definitionBytes),
    members:[...members].map(([name,bytes]) => ({name,sha256:hash(bytes),bytes:bytes.length}))}})
  need(encoded.status === 'encoded', 'Cannot retain seal provenance')
  members.set('provenance.json',Buffer.from(encoded.bytesBase64,'base64'))
  return members
}

function impactSummary({report,reportArtifact,prep,seal}) {
  const change = value => value === true ? 'changed' : value === false ? 'unchanged' : 'unknown'
  const names = {'old-next-to-target':'Prior next to proposed next','current-to-candidate-next':'Current to proposed next'}
  const rows = report.axes.map(axis =>
    '| ' + [names[axis.axis],change(axis.sourceChanged),change(axis.outputChanged),axis.contentStatus].join(' | ') + ' |')
  const base = 'https://github.com/' + repo + '/actions/runs/'
  return ['| Comparison | Source | Rendered output | Content |','|---|---|---|---|',...rows,'',
    'The [' + (prep.workflowHeadSha ? 'Git Guides publication run' : 'retained Fetch run') + '](' + base + number(prep.fetchRun) + ') established that this page is eligible for an update. ' +
    '[Download the page impact and authority evidence](' + base + seal.runId + '/artifacts/' + number(reportArtifact) + ').'].join('\n')
}

const signMutation = 'mutation Sign($input:CreateCommitOnBranchInput!){createCommitOnBranch(input:$input){commit{oid}}}'
const signatureQuery = 'query Signature($oid:GitObjectID!){repository(owner:"zilliztech",name:"zdoc"){databaseId object(oid:$oid){... on Commit{oid tree{oid} parents(first:2){totalCount nodes{oid}} author{user{databaseId}} signature{isValid state wasSignedByGitHub signer{databaseId} payload signature}}}}}'

function apiClient(token) {
  async function callWithMeta(path, method = 'GET', data, expected = 200, parseJson = true) {
    const res = await fetch('https://api.github.com' + path,{method,redirect:'error',signal:AbortSignal.timeout(30000),
      headers:{Accept:'application/vnd.github+json',Authorization:'Bearer ' + token,'X-GitHub-Api-Version':'2022-11-28',
        'Content-Type':'application/json'},...(data === undefined ? {} : {body:JSON.stringify(data)})})
    if (res.status === 404 && expected === 'optional') {
      await res.body?.cancel().catch(() => {})
      return {body:null,headers:res.headers,status:res.status}
    }
    const allowed = Array.isArray(expected) ? expected : [expected === 'optional' ? 200 : expected]
    if (!allowed.includes(res.status)) {
      await res.body?.cancel().catch(() => {})
      throw new Error(method + ' ' + path + ' returned ' + res.status)
    }
    if (!parseJson || res.status === 204) {
      await res.body?.cancel().catch(() => {})
      return {body:null,headers:res.headers,status:res.status}
    }
    const chunks = []
    let bytes = 0
    for await (const chunk of res.body) {
      bytes += chunk.length
      need(bytes <= 2 * 1024 * 1024, 'GitHub response exceeds limit')
      chunks.push(chunk)
    }
    return {body:JSON.parse(Buffer.concat(chunks).toString('utf8')),headers:res.headers,status:res.status}
  }
  const restWithMeta = (path,...args) => callWithMeta('/repos/' + repo + path,...args)
  const rest = async (path,...args) => (await restWithMeta(path,...args)).body
  const graph = async (query,variables = {}) => {
    const {body} = await callWithMeta('/graphql','POST',{query,variables})
    need(!body.errors && body.data, 'Unexpected GraphQL result')
    return body.data
  }
  return {rest, restWithMeta, graph}
}

// Reads may await visibility of an acknowledged mutation. Mutations are never retried.
async function awaitRef(api, branch, exact, previous) {
  for (const wait of [0,1000,2000,4000,8000,12000]) {
    if (wait) await delay(wait)
    const ref = await api.rest('/git/ref/heads/' + branch,'GET',undefined,'optional')
    if (ref === null) continue
    need(ref.ref === 'refs/heads/' + branch && ref.object.type === 'commit', 'Invalid ref readback')
    if (ref.object.sha === exact) return
    need(previous && ref.object.sha === previous, 'Concurrent ref movement')
  }
  throw new Error('Acknowledged ref did not converge')
}

export async function verifySignature(api, git, contract, seal, s) {
  const [gql, rest] = await Promise.all([api.graph(signatureQuery,{oid:s}),api.rest('/commits/' + s)])
  const q = gql.repository.object, g = q.signature, r = rest.commit.verification
  need(gql.repository.databaseId === repoId && rest.sha === s && q.oid === s && rest.author.id === q.author.user.databaseId &&
    q.tree.oid === seal.candidateTree && rest.commit.tree.sha === q.tree.oid &&
    q.parents.totalCount === 1 && q.parents.nodes.length === 1 && rest.parents.length === 1 &&
    rest.parents[0].sha === seal.candidate && q.parents.nodes[0].oid === seal.candidate &&
    r.verified === true && r.reason === 'valid' && r.payload === g.payload && r.signature === g.signature, 'GitHub seal sources disagree')
  const signature = {oid:s,tree:q.tree.oid,parents:[q.parents.nodes[0].oid],signatureValid:g.isValid,signatureState:g.state,
    wasSignedByGitHub:g.wasSignedByGitHub,authorActorId:rest.author.id,signerActorId:g.signer.databaseId,payload:g.payload,signature:g.signature}
  const raw = git.readSeal(s)
  const verified = contract.formalValidation({op:'verify-seal',seal,signature,expectedOid:s,rawCommitBase64:raw.toString('base64'),
    identity:{writerActorId:bot,platformSignerActorId:signer}})
  need(verified.status === 'verified' && verified.oid === s, 'Formal seal rejected')
  return {rawSha256:hash(raw),signatureSha256:hash(signature.signature),authorId:signature.authorActorId,signerId:signature.signerActorId}
}

function writerMutation(fresh, journal, stage, targetRef, owned) {
  return async (name, operation) => {
    await fresh(owned)
    journal({operation:name,state:'requested',stage,targetRef})
    const response = await operation()
    journal({operation:name,state:'acknowledged',responseDigest:hash(JSON.stringify(response))})
    return response
  }
}

async function createRef(api, waitRef, mutate, operation, branch, sha) {
  const ref = 'refs/heads/' + branch
  const response = await mutate(operation,() => api.rest('/git/refs','POST',{ref,sha},201))
  need(response.ref === ref && response.object.type === 'commit' && response.object.sha === sha, 'Unexpected new ref')
  await waitRef(api,branch,sha)
}

/** @typedef {Readonly<{path: string, bytes: Uint8Array, sha256: string}>} VerifiedGuidesLockOverlay */

/**
 * The caller proves the next-only diff against the exact master and candidate trees.
 * @param {string} baseTree
 * @param {readonly VerifiedGuidesLockOverlay[]} overlays
 */
function lockTreeRequest(baseTree, overlays) {
  // Reuse the revision envelope's 64 lock deltas and 128-byte subject identifier
  // bounds. The aggregate tree request stays within the existing archive limit.
  const requestLimit = 2 * 1024 * 1024
  need(Array.isArray(overlays) && overlays.length > 0 && overlays.length <= 64, 'Invalid lock overlay count')
  let previous = '', total = 0
  const tree = []
  for (const entry of overlays) {
    need(entry && Object.keys(entry).length === 3 && ['path','bytes','sha256'].every(key => Object.hasOwn(entry,key)), 'Invalid lock overlay entry')
    const {path,bytes,sha256} = entry
    const match = typeof path === 'string' && /^shared-docs\/guides\/pages\/([a-z0-9]+(?:-[a-z0-9]+)*)\/lock\.yaml$/.exec(path)
    need(match && match[0] === path && match[1].length <= 128 && previous < path, 'Invalid or noncanonical lock overlay path')
    need(bytes instanceof Uint8Array && bytes.length > 0 && bytes.length <= 1024 * 1024, 'Invalid lock overlay byte count')
    total += bytes.length
    need(total <= requestLimit, 'Lock overlay byte limit exceeded')
    const copy = Buffer.from(bytes), content = copy.toString('utf8')
    need(hash(copy) === sha256 && Buffer.from(content,'utf8').equals(copy), 'Lock overlay bytes or digest changed')
    tree.push({path,mode:'100644',type:'blob',content})
    previous = path
  }
  const body = {base_tree:baseTree,tree}
  need(Buffer.byteLength(JSON.stringify(body)) <= requestLimit, 'Lock overlay tree request exceeds limit')
  return body
}

/**
 * Stage and verify the exact K/S pair after the caller authenticates all candidate evidence.
 * @param {object} options
 * @param {readonly VerifiedGuidesLockOverlay[]} options.overlays
 */
export async function stageSignedCandidate({api, candidate, overlays, fresh, form, verify, journal, waitRef = awaitRef}) {
  const {baseTree,stage,targetRef} = candidate
  const seal = structuredClone(candidate.seal), commit = structuredClone(candidate.commit)
  const stagingMatch = typeof stage === 'string' && /^shared-update-staging\/[a-f0-9]{64}$/.exec(stage)
  need([baseTree,seal.master,seal.candidate,seal.candidateTree].every(oid) && commit.tree === seal.candidateTree &&
    Array.isArray(commit.parents) && commit.parents.length === 1 && commit.parents[0] === seal.master &&
    stagingMatch && stagingMatch[0] === stage,
  'Invalid candidate tree, parent or staging identity')
  const body = lockTreeRequest(baseTree,overlays)
  const owned = {}
  const mutate = writerMutation(fresh,journal,stage,targetRef,owned)
  const viewer = (await api.graph('query{viewer{databaseId login}}')).viewer
  need(viewer.databaseId === bot && viewer.login === 'github-actions[bot]', 'Wrong job token identity')
  // base_tree inherits all other objects. Its resulting root must match the full
  // independently verified candidate tree before creating any commit or ref.
  const tree = await mutate('create-tree',() => api.rest('/git/trees','POST',body,201))
  need(tree.sha === seal.candidateTree, 'GitHub created another tree')
  const k = await mutate('create-candidate',() => api.rest('/git/commits','POST',commit,201))
  need(k.sha === seal.candidate && k.tree.sha === tree.sha && k.parents.length === 1 &&
    k.parents[0].sha === seal.master, 'GitHub created another candidate')
  await createRef(api,waitRef,mutate,'create-staging',stage,k.sha)
  owned.ownedStage = {ref:stage,sha:k.sha}
  const message = form({op:'seal',seal})
  need(message.status === 'encoded', 'Seal encoding failed')
  const result = await mutate('sign',() => api.graph(signMutation,{input:{branch:{repositoryNameWithOwner:repo,branchName:stage},
    expectedHeadOid:k.sha,message:message.githubMessage,fileChanges:{additions:[],deletions:[]}}}))
  const s = result.createCommitOnBranch.commit.oid
  need(oid(s) && s !== k.sha, 'Unexpected signed commit identity')
  await waitRef(api,stage,s,k.sha)
  owned.ownedStage = {ref:stage,sha:s}
  const signed = await verify(seal,s)
  return {candidate:k.sha,seal:s,signed,ownedStage:owned.ownedStage}
}

export async function createDraft({api, candidate, fresh, form, verify, journal, provenance, waitRef = awaitRef}) {
  const {seal, prep, unit, targetRef, stage} = candidate
  const targetPage = candidate.page ?? prep?.page ?? page
  const targetLock = candidate.lockPath ?? lockPathFor(targetPage)
  const edit = unit.nextEdits[0]
  const overlays = [{path:targetLock,bytes:Buffer.from(candidate.after,'utf8'),sha256:edit.afterBlob.sha256}]
  const {candidate:k,seal:s,signed,ownedStage} = await stageSignedCandidate({api,candidate,overlays,fresh,form,verify,journal,waitRef})
  provenance(s)
  const guideLabel = targetPage === page ? 'JSON Field Overview guide' : '`' + targetPage + '` shared guide'
  const prNumber = await openSignedDraft({api,fresh,journal,waitRef,targetRef,stage,ownedStage,s,master:seal.master,changeCount:1,
    title:'Update the ' + targetPage + ' next lock',
    body:'Advance the Milvus source used by the next channel of the ' + guideLabel + '.\n\n' +
      'Current stays at `' + edit.before.current + '`. Next advances from `' + edit.before.next + '` to `' + edit.target + '`.\n\n' +
      impactSummary(candidate) + '\n\n' +
      'Prepared from master `' + seal.master + '` and dev `' + prep.dev + '`. Signed head `' + s + '`. ' +
      '[Preparation and writer evidence](https://github.com/' + repo + '/actions/runs/' + seal.runId + ').'
  })
  return {status:'created',repository:repo,prNumber,url:'https://github.com/' + repo + '/pull/' + prNumber,master:seal.master,
    dev:prep.dev,target:edit.target,candidate:k,seal:s,...signed,stage,targetRef}
}

async function openSignedDraft({api,fresh,journal,waitRef,targetRef,stage,ownedStage,s,master,baseMaster,changeCount,title,body}) {
  const owned = {ownedStage}
  const mutate = writerMutation(fresh,journal,stage,targetRef,owned)
  await createRef(api,waitRef,mutate,'create-target',targetRef,s)
  owned.ownedHead = {ref:targetRef,sha:s}
  const created = await mutate('open-draft',() => api.rest('/pulls','POST',{head:targetRef,base:'master',draft:true,title,body},201))
  const prNumber = number(created.number)
  const pr = await api.rest('/pulls/' + prNumber)
  need(pr.id === created.id && pr.number === prNumber && pr.state === 'open' && pr.draft === true && pr.merged === false &&
    pr.user.id === bot && pr.changed_files === changeCount && pr.base.repo.id === repoId && pr.head.repo.id === repoId &&
    pr.base.ref === 'master' && oid(pr.base.sha) && pr.head.ref === targetRef && pr.head.sha === s,
    'Draft PR readback differs')
  if (!baseMaster) need(pr.base.sha === master, 'Draft PR readback differs')
  await fresh({...owned,ownedPull:{number:prNumber,...owned.ownedHead}})
  if (baseMaster) {
    const allowedBase = baseMaster()
    need(pr.base.sha === master || pr.base.sha === allowedBase, 'Draft PR readback differs')
  }
  return prNumber
}

export function batchDraftMaterial(contract, ctx, witness) {
  need(witness.status === 'verified-witness' && witness.observation === 'observed' && witness.writeEligible === false,
    'Batch writer requires an observed verified witness')
  const {manifest, plan, proof, objects, baseTree, upstream, nextLocks} = witness
  const {master,dev,source} = manifest.base.pins
  const acceptedMaster = ctx.acceptedMaster ?? ctx.master
  need(master === acceptedMaster && ctx.attempt === 1 && manifest.members.length > 0 &&
    plan.disposition === 'candidate', 'Batch writer requires a complete candidate group')
  const blobs = new Map(objects.filter(item => item.type === 'blob').map(item => [hash(item.bytes),item.bytes]))
  const rawCommit = Buffer.from(objects.find(item => item.type === 'commit' && item.oid === proof.candidate).bytes)
  const clock = /^committer Shared update local <shared-update-local@localhost> (\d+) \+0000$/m.exec(rawCommit.toString())
  const messageStart = rawCommit.indexOf('\n\n')
  need(clock && messageStart >= 0, 'Unrepresentable batch candidate commit')
  const actor = {name:'Shared update local',email:'shared-update-local@localhost',
    date:new Date(Number(clock[1]) * 1000).toISOString().replace('.000Z','+00:00')}
  const commit = {tree:proof.candidateTree,parents:[master],author:actor,committer:actor,message:rawCommit.subarray(messageStart + 2).toString()}
  const overlays = plan.nextEdits.map(edit => ({path:edit.before.path,bytes:blobs.get(edit.afterBlob.sha256),sha256:edit.afterBlob.sha256}))
  const targetRef = 'shared-update/' + hash(contract.canonicalBytes({kind:'remote-guides-batch',group:manifest.groupSha256}))
  const acceptedRun = number(ctx.acceptedRun)
  const transactionId = hash(contract.canonicalBytes({kind:'remote-guides-batch-transaction-v2',repositoryId:repoId,master,dev,source,
    run:ctx.run,attempt:ctx.attempt,acceptedRun,binding:manifest.binding.digest,handoffSha256:ctx.handoffDigest,artifact:ctx.artifact,archiveSha256:ctx.digest}))
  const seal = {kind:'shared-update-seal',schemaVersion:1,repositoryId:repoId,transactionId,unitKey:plan.unitKey,
    planSha256:contract.digest('plan',plan),proofSha256:hash(contract.canonicalBytes(proof)),master,dev,preparedBase:proof.prepared.base,
    candidate:proof.candidate,candidateTree:proof.candidateTree,previousSeal:null,preservedHumanHeads:[],runId:ctx.run,runAttempt:ctx.attempt}
  return {manifest,unit:plan,proof,seal,baseTree,commit,overlays,upstream,nextLocks,acceptedRun,targetRef,stage:'shared-update-staging/' + transactionId}
}

export async function createBatchDraft({api,candidate,fresh,form,verify,journal,provenance,baseMaster,waitRef = awaitRef}) {
  const {manifest,seal,stage,targetRef,overlays,upstream,nextLocks} = candidate
  const changes = [
    ...upstream.pulls.map(pr => '- [milvus-io/milvus-docs#' + pr + '](' + upstreamRepository + '/pull/' + pr + ')'),
    ...upstream.directCommits.map(commit => '- [`' + commit + '`](' + upstreamRepository + '/commit/' + commit + ') (direct commit)')
  ]
  const rows = nextLocks.map(({pageId,before,after}) =>
    '| `' + pageId + '` | `' + before + '` | `' + after + '` | ' + (before === after ? 'Unchanged' : 'Advanced') + ' |')
  const {master,dev,source} = manifest.base.pins
  const draftBody = signed => ['Advance the next locks for one verified Milvus Guides batch to `' + source + '`.',
    '','### Upstream changes','',...changes,
    '','### Next locks','','| Page | Previous `next` | Proposed `next` | Result |','| --- | --- | --- | --- |',...rows,
    '','Signed head `' + signed + '`.',
    candidate.acceptedRun === seal.runId
      ? '[Qualification and writer evidence](https://github.com/' + repo + '/actions/runs/' + seal.runId + ').'
      : '[Read-only acceptance](https://github.com/' + repo + '/actions/runs/' + number(candidate.acceptedRun) + ') · ' +
        '[Writer evidence](https://github.com/' + repo + '/actions/runs/' + seal.runId + ').'].join('\n')
  // K and its signed child have the same OID width. Reject a body too
  // large to post before creating any Git objects or refs.
  need(Buffer.byteLength(draftBody(seal.candidate)) <= 65536, 'Batch Draft body exceeds limit')
  const {candidate:k,seal:s,signed,ownedStage} = await stageSignedCandidate({api,candidate,overlays,fresh,form,verify,journal,waitRef})
  provenance(s,signed)
  const prNumber = await openSignedDraft({api,fresh,journal,waitRef,targetRef,stage,ownedStage,s,master,baseMaster,changeCount:overlays.length,
    title:'Update the shared Guides batch to ' + source.slice(0,8),body:draftBody(s)})
  return {status:'created',repository:repo,prNumber,url:'https://github.com/' + repo + '/pull/' + prNumber,master,dev,target:source,
    candidate:k,seal:s,...signed,stage,targetRef,groupSha256:manifest.groupSha256}
}

export function retireWriterContext(env) {
  const job = workflowContext(env)
  need(env.GITHUB_REF_PROTECTED === 'true', 'Retirement writer requires protected master')
  return {...job, runNumber: number(env.GITHUB_RUN_NUMBER)}
}

export async function closeRetiredDrafts({api,contract,pages,pulls,journal,closeApi}) {
  const viewer = (await api.graph('query{viewer{databaseId login}}')).viewer
  need(viewer?.databaseId === bot && viewer.login === 'github-actions[bot]', 'Writer identity mismatch')
  const policy = {
    repositoryId:repoId,
    repositoryFullName:repo,
    baseRef:'master',
    writerActorId:bot,
    allowedHeadPrefixes:['shared-update/'],
  }
  const decision = contract.planRetiredPullClosures({policy,pages,pulls})
  const executorApi = closeApi ?? {
    getPull: prNumber => api.rest('/pulls/' + number(prNumber)),
    listComments: async prNumber => {
      const path = '/issues/' + number(prNumber) + '/comments?per_page=100'
      if (typeof api.restWithMeta === 'function') {
        const {body, headers} = await api.restWithMeta(path)
        need(!/rel="next"/.test(headers?.get?.('link') ?? ''), 'RETIREMENT_COMMENTS_PAGINATED')
        return body
      }
      return api.rest(path)
    },
    commentPull: (prNumber,body) => api.rest('/issues/' + number(prNumber) + '/comments','POST',{body},201),
    closePull: prNumber => api.rest('/pulls/' + number(prNumber),'PATCH',{state:'closed'},200),
    deleteBranch: async headRef => {
      need(typeof headRef === 'string' && /^shared-update\/[0-9a-f]{64}$/.test(headRef), 'INVALID_HEAD_REF')
      await api.rest('/git/refs/heads/' + headRef,'DELETE',undefined,[204,404,422],false)
    },
  }
  if (typeof journal === 'function') {
    journal({operation:'close-retired-pulls',state:'planned',count:decision.close.length,skipped:decision.skipped.length})
  }
  const outcome = await contract.closeRetiredUpdatePulls({
    policy,
    plans:decision.close,
    api:executorApi,
    onBeforeMutation:(step,prNumber) => {
      if (typeof journal === 'function') {
        journal({operation:'close-retired-pulls',state:'requested',step,prNumber})
      }
    },
  })
  if (typeof journal === 'function') {
    journal({operation:'close-retired-pulls',state:'completed',closed:outcome.closed.map(item => item.prNumber),
      skipped:outcome.skipped.length,held:outcome.held.length})
  }
  return {status:outcome.closed.length ? 'retired-closed' : 'retired-noop',decision,outcome}
}

// A successful hold is possible only while every outbound operation was read-only.
// Once a mutation request is recorded, even losing its response must fail the job.
export async function runWithJournal(work, append) {
  let requested = false
  const journal = entry => {
    append(entry)
    if (entry.state === 'requested') requested = true
  }
  journal({state:'started'})
  try {
    const result = await work(journal)
    if (result.status === 'retired-noop' && !requested) {
      journal({state:'completed',mutationRequested:false,status:'retired-noop'})
      return result
    }
    if (result.status === 'retired-closed') {
      need(requested, 'Missing confirmed retirement mutation')
      journal({state:'retired-closed',closed:result.outcome?.closed?.map(item => item.prNumber) ?? []})
      return result
    }
    need(requested && result.status === 'created', 'Missing confirmed draft')
    journal({state:'created',prNumber:result.prNumber,seal:result.seal})
    return result
  } catch (error) {
    const reason = String(error instanceof Error ? error.message : 'Writer operation failed').split(/[\r\n]/,1)[0].slice(0,250)
    if (requested) {
      journal({state:'stopped',reason})
      throw error
    }
    journal({state:'held',mutationRequested:false,reason})
    return {status:'held',mutationRequested:false,reason}
  }
}

// Use only structured scope results. A journal reason may contain remote
// exception text and can be truncated in the middle of a PR number.
export function batchWriterHoldSummary(reasons) {
  const conflicts = reasons.filter(reason => /^OPEN_UPDATE_PR_[1-9][0-9]{0,14}$/.test(reason))
    .map(reason => reason.slice('OPEN_UPDATE_PR_'.length))
  const lines = ['**Batch writer held before requesting any GitHub mutation.**']
  if (conflicts.length) {
    const links = conflicts.slice(0, 8).map(id => '[#' + id + '](https://github.com/' + repo + '/pull/' + id + ')')
    lines.push('Check existing updates ' + links.join(', ') +
      (conflicts.length > links.length ? ' and ' + (conflicts.length - links.length) + ' more' : '') + ' before retrying.')
  }
  const codes = reasons.filter(reason => /^[A-Z][A-Z0-9_]{0,95}$/.test(reason) && !reason.startsWith('OPEN_UPDATE_PR_'))
  if (codes.length) lines.push(codes.slice(0, 8).map(code => '`' + code + '`').join(', '))
  lines.push('See the retained writer journal for the hold reason.')
  return lines.join('\n\n')
}

async function main() {
  need(process.argv.length === 2, 'Writer accepts no command-line arguments')
  const token = process.env.GH_TOKEN, workspace = process.env.GITHUB_WORKSPACE, temp = process.env.RUNNER_TEMP
  const dest = process.env.WRITER_OUTPUT
  const mode = process.env.SHARED_GUIDES_WRITER_MODE ?? 'pilot'
  need(['pilot','batch','retire'].includes(mode), 'Invalid writer mode')
  need(workspace === process.cwd() && resolve(temp) === temp && dest === join(temp,'shared-guides-writer'), 'Invalid job paths or token')
  mkdirSync(dest,{mode:0o700})
  const append = entry => appendFileSync(join(dest,'journal.ndjson'),JSON.stringify({run:process.env.GITHUB_RUN_ID,
    attempt:process.env.GITHUB_RUN_ATTEMPT,master:process.env.GITHUB_SHA,
    artifactId:mode === 'pilot' ? process.env.PREPARE_ARTIFACT_ID : undefined,
    archiveSha256:mode === 'pilot' ? process.env.PREPARE_ARTIFACT_DIGEST : undefined,...entry}) + '\n',{mode:0o600})
  const write = (name,bytes) => writeFileSync(join(dest,name),bytes,{flag:'wx',mode:0o600})
  let batchReasons = []
  const result = await runWithJournal(async journal => {
    const ctx = mode === 'batch' ? batchWriterContext(process.env) : mode === 'retire' ? retireWriterContext(process.env) : context(process.env)
    need(typeof token === 'string' && token.length > 0, 'Job token unavailable')
    const contract = await import(pathToFileURL(join(temp,'writer-contract.mjs')))
    const {discover,findRetiredOpenPulls,inspectBatchWriterHistory,inspectBatchWriterScope} = await import('./discover.mjs')
    const git = gitReader(workspace,mkdtempSync(join(temp,'shared-guides-objects-')))
    need(git.head === ctx.master, 'Writer checkout differs from workflow head')
    const closeRetiredPhase = async api => {
      const history = await inspectBatchWriterHistory({token,master:ctx.master,event:ctx.event,runId:ctx.run,runNumber:number(process.env.GITHUB_RUN_NUMBER)})
      need(history.historyVerified, 'Retirement writer paused: ' + history.reasons.join(','))
      const retired = await findRetiredOpenPulls({token, master: ctx.master})
      const closeApi = contract.createRetiredPullCloseApi({repositoryFullName:repo,token})
      const closed = await closeRetiredDrafts({api,contract,pages:retired.pages,pulls:retired.pulls,journal,closeApi})
      write('retirement.json',contract.canonicalBytes({status:closed.status,dev:retired.dev,decision:closed.decision,outcome:closed.outcome}))
      return closed
    }
    if (mode === 'retire') {
      return closeRetiredPhase(apiClient(token))
    }
    const transport = contract.createRemoteTransport({repositoryFullName:repo,token})
    if (mode === 'batch') {
      const {witness,artifact,digest,handoffDigest,acceptedMaster,acceptedRun,recheckAcceptance} = await inspectPreparedBatch(contract,transport,ctx,git)
      const acceptedEvidence = {acceptedRun,acceptedAttempt:1,artifactId:artifact,archiveSha256:digest,handoffSha256:handoffDigest}
      journal({state:'acceptance-verified',...acceptedEvidence})
      const candidate = batchDraftMaterial(contract,{...ctx,acceptedMaster,acceptedRun,artifact,digest,handoffDigest},witness)
      const {manifest,seal,overlays,stage,targetRef} = candidate
      const expected = manifest.base.pins
      const pageIds = manifest.members.map(member => member.pageId)
      const changedPageIds = manifest.members.filter(member => member.disposition === 'advance').map(member => member.pageId)
      need(changedPageIds.length === overlays.length, 'Batch advance list differs from overlays')
      let liveMaster = ctx.master
      const fresh = async owned => {
        await recheckAcceptance()
        await contract.verifyBatchFinalFreshness({...manifest.fetch,pins:expected},Date.now(),undefined,AbortSignal.timeout(180000))
        const scope = await inspectBatchWriterScope({token,expected,writerMaster:ctx.master,event:ctx.event,pageIds,changedPageIds,target:targetRef,stage,...owned,
          onLivePins:pins => { liveMaster = pins.master }})
        batchReasons = scope.reasons
        need(scope.status === 'clear' && scope.historyVerified, 'Batch writer paused: ' + scope.reasons.join(','))
      }
      const provenance = (s,signed) => {
        const output = join(temp,'shared-guides-batch-producer')
        mkdirSync(output,{mode:0o700})
        const producer = {kind:'shared-guides-batch-producer',schemaVersion:2,seal:s,sealMetadata:seal,signed,
          groupSha256:manifest.groupSha256,...acceptedEvidence,
          workflowDefinitionSha256:hash(git.baseFile(ctx.master,workflow))}
        writeFileSync(join(output,'provenance.json'),contract.canonicalBytes(producer),{flag:'wx',mode:0o600})
      }
      const api = apiClient(token)
      if (process.env.HAS_RETIRED_PRS === 'true') {
        await closeRetiredPhase(api)
      }
      const draft = await createBatchDraft({api,candidate,fresh,form:contract.formalValidation,
        verify:(metadata,s) => verifySignature(api,git,contract,metadata,s),journal,provenance,baseMaster:() => liveMaster})
      write('draft.json',contract.canonicalBytes({...draft,...acceptedEvidence}))
      return draft
    }
    const files = await authenticatePrepare(contract,transport,ctx)
    const candidate = await material(contract,ctx,files,git)
    const {prep,unit} = candidate, edit = unit.nextEdits[0]
    const fresh = async owned => {
      execFileSync('/usr/bin/python3',['-B','scripts/docs-workflow/shared-guides-update/prepare.py','verify-fetch'],
        {input:files.get('preparation.json'),timeout:180000,maxBuffer:1024*1024,env:{PATH:'/usr/bin:/bin',GH_TOKEN:token}})
      const live = await discover({token,page:prep.page,sourceSha:prep.source,...owned})
      need(live.status === 'candidate' && live.master === ctx.master && live.dev === prep.dev &&
        live.page === prep.page && live.sourceHead === prep.sourceTrackHead && live.sourceTarget === prep.source &&
        live.current === edit.before.current && live.next === edit.before.next, 'Changed writer inputs: ' + live.reasons.join(','))
    }
    const api = apiClient(token)
    if (process.env.HAS_RETIRED_PRS === 'true' && process.env.GITHUB_REF_PROTECTED === 'true') {
      await closeRetiredPhase(api)
    }
    const provenance = s => {
      const members = producerBundle(contract,candidate,files,s,git.baseFile(ctx.master,workflow))
      const output = join(temp,'shared-guides-producer')
      mkdirSync(output,{mode:0o700})
      for (const dir of ['reports','locks']) mkdirSync(join(output,dir),{mode:0o700})
      for (const [name,bytes] of members) writeFileSync(join(output,name),bytes,{flag:'wx',mode:0o600})
    }
    const draft = await createDraft({api,candidate,fresh,form:contract.formalValidation,
      verify:(seal,s) => verifySignature(api,git,contract,seal,s),journal,provenance})
    write('draft.json',contract.canonicalBytes({...draft,artifactId:ctx.artifact,archiveSha256:ctx.digest}))
    return draft
  },append)
  let summary
  if (result.status === 'held') {
    write('held.json',JSON.stringify(result) + '\n')
    console.log('Held before requesting any GitHub mutation: ' + result.reason)
    summary = mode === 'batch' ? batchWriterHoldSummary(batchReasons) : 'Held before requesting any GitHub mutation. The retained writer journal contains the reason.'
  } else if (result.status === 'retired-closed' || result.status === 'retired-noop') {
    const closedNumbers = result.outcome?.closed?.map(item => '#' + item.prNumber) ?? []
    console.log('Retirement closure finished: ' + result.status + (closedNumbers.length ? ' (' + closedNumbers.join(', ') + ')' : ''))
    summary = closedNumbers.length
      ? 'Closed retired upstream-update PRs: ' + closedNumbers.join(', ') + '.'
      : 'No open upstream-update PRs required retirement closure.'
  } else {
    console.log('Created draft ' + result.url)
    summary = 'Created [Draft PR #' + result.prNumber + '](' + result.url + ') at `' + result.seal + '`.'
  }
  appendFileSync(process.env.GITHUB_STEP_SUMMARY,summary + '\n')
  appendFileSync(process.env.GITHUB_OUTPUT,'status=' + result.status + '\n')
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  main().catch(error => {
    if (process.env.SHARED_GUIDES_WRITER_MODE === 'batch' && process.env.GITHUB_STEP_SUMMARY) {
      appendFileSync(process.env.GITHUB_STEP_SUMMARY,
        'Batch writer failed. Verify the remote PRs and retained journal before retrying.\n')
    }
    console.error(error.message)
    process.exitCode = 1
  })
