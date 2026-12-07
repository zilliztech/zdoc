// @vitest-environment node
import { execFileSync } from 'node:child_process'
import { readdir, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, it, vi } from 'vitest'
import { git, write } from '../build/demo'
import { createLocalRunnerWithRuntime, type LocalUpdateRuntime } from '../../adapters/updates/local-runner'
import { createRemoteRunnerWithRuntime } from '../../adapters/updates/remote-runner'
import { LocalTransactionHold } from '../../adapters/updates/transactions'
import { inspectRemoteHistory } from '../../adapters/updates/remote-metadata'
import { parseRevisionMessage } from '../../core/updates/metadata'
import { fixture, installedGuides, remoteOrigin } from './fixtures/local-runner-harness'

// Building the remote fixture and bridging genuine history both drive real Git
// subprocesses; the 5s default is below their measured runtime.
vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 })

it('bridges genuine remote P K S human history into a fresh candidate across master without a local journal',async()=>{
  const f=await fixture('new source\n',true),old=await installedGuides(f),origin=await remoteOrigin(f,old)
  await git(f.repository,'checkout','-qb','human',origin.oid)
  await write(f.repository,f.contentPath,'human Cloud content\n');await git(f.repository,'add','.');await git(f.repository,'commit','-qm','human content')
  const human=await git(f.repository,'rev-parse','HEAD')
  await git(f.repository,'checkout','master');await write(f.repository,'content/en/guides/master.mdx','master promotion\n');await write(f.repository,'scripts/tool.ts','reviewed current master tools\n');await git(f.repository,'add','.');await git(f.repository,'commit','-qm','master advance')
  const master=await git(f.repository,'rev-parse','HEAD'),target=await f.advance('third source\n')
  const authenticated=await inspectRemoteHistory({head:human,donorHeads:[],master,policy:origin.policy},origin.reads,origin.objects)
  expect(authenticated.status,JSON.stringify(authenticated)).toBe('verified');if(authenticated.status!=='verified')return
  const request={...f.request,master,dev:master,sourceTarget:target,existing:{head:human,donorHeads:[],localEvidence:[]}}
  const currentRuntime={...f.runtime,master,trustedTools:master,async compare(transaction:Parameters<LocalUpdateRuntime['compare']>[0],head:string,paths:readonly string[]){
    const before=new Map((await transaction.tree(master)).map(entry=>[entry.path,entry])),after=new Map((await transaction.tree(head)).map(entry=>[entry.path,entry]))
    for(const path of new Set([...before.keys(),...after.keys()]))if(!paths.includes(path)&&JSON.stringify(before.get(path))!==JSON.stringify(after.get(path)))throw new LocalTransactionHold('UNREVIEWED_CANDIDATE_DATA')
  }}
  const runner=createLocalRunnerWithRuntime(currentRuntime)
  const prepared=await runner.prepareRemoteCandidate(request,join(f.root,'remote-prepared'),{reads:origin.reads,policy:origin.policy,history:authenticated.history,recheck:async()=>{}})
  expect(prepared.status,prepared.reasons.join(';')).toBe('prepared')
  expect(prepared.proof?.prepared.kind).toBe('existing')
  const tx=prepared.transaction!,revision=parseRevisionMessage((await tx.commit(prepared.proof!.candidate)).message)!
  expect(revision.previousBotCommit).toBe(old.result.candidate);expect(revision.master).toBe(master)
  for(const ancestor of [old.result.candidate!,origin.oid,human,master])expect(await tx.isAncestor(ancestor,prepared.proof!.candidate)).toBe(true)
  expect((await tx.blobAt(prepared.proof!.candidate,f.contentPath)).toString()).toBe('human Cloud content\n')
  expect((await tx.blobAt(prepared.proof!.candidate,'scripts/tool.ts')).toString()).toBe('reviewed current master tools\n')
  expect(await readdir(join(f.root,'remote-prepared'))).not.toContain('journal.json')
  const originManifest=await prepared.store!.readBlob(prepared.evidence[0]),retained=JSON.parse(Buffer.from(originManifest).toString())
  for(const ref of retained.batches)await prepared.store!.readBlob(ref)
  const oldProof=retained.records.find((record:{name:string})=>record.name==='proof.json')
  expect(JSON.parse(Buffer.from(await prepared.store!.readBlob(oldProof.blob)).toString())).toEqual(origin.proof)
  origin.state.master=master;origin.state.dev=master;origin.state.refs.set('shared-update/unit',human)
  const pull={id:20,number:20,base:{repo:{id:100},ref:'master',sha:master},head:{repo:{id:100},ref:'shared-update/unit',sha:human},user:{id:27},state:'open',merged_at:null,draft:true,created_at:'2026-01-01T00:00:00Z'}
  origin.state.pulls.push(pull)
  const remote=createRemoteRunnerWithRuntime({runtime:currentRuntime,reads:origin.reads,policy:origin.policy,transactionEvidence:origin.evidence})
  const claims={local:request,producer:{runId:31,attempt:1,requestId:'producer-31'},validationRequestId:'validator-31'}
  const observed=await remote.observe(claims,join(f.root,'observed-prepare'),join(f.root,'observed-inspect'))
  expect(observed.status,observed.reasons.join(';')).toBe('planned')
  expect(observed.intent).toMatchObject({previousSeal:origin.oid,expectedHead:human})
  const observedRaw=execFileSync('/usr/bin/git',['-C',join(f.root,'observed-prepare','scratch.git'),'cat-file','commit',observed.intent!.candidate])
  const observedRevision=parseRevisionMessage(observedRaw.subarray(observedRaw.indexOf('\n\n')+2))
  expect(observedRevision?.previousBotCommit).toBe(old.result.candidate)
  const observedNoop=await remote.observe({...claims,local:{...request,sourceTarget:f.target}},join(f.root,'observed-noop'),join(f.root,'observed-noop-inspect'))
  expect(observedNoop.status,observedNoop.reasons.join(';')).toBe('noop');expect(observedNoop.intent).toBeUndefined()
  origin.state.pulls.push({...pull,id:21,number:21,state:'closed'})
  expect(await remote.observe(claims,join(f.root,'ambiguous-ref'),join(f.root,'ambiguous-inspect'))).toMatchObject({status:'held',reasons:['PULL_REF_AMBIGUOUS']})
  origin.state.pulls.pop()
  const duplicate=await remote.observe({...claims,local:{...request,existing:null}},join(f.root,'duplicate-plan'),join(f.root,'duplicate-inspect'))
  expect(duplicate).toMatchObject({status:'held',reasons:['EXISTING_UNIT_AUTHENTICATION_REQUIRED']})
  expect(origin.requests.every(request=>request.startsWith('GET ')||request==='POST /graphql')).toBe(true)

  const noop=await runner.prepareRemoteCandidate({...request,sourceTarget:f.target},join(f.root,'remote-noop'),{reads:origin.reads,policy:origin.policy,history:authenticated.history,recheck:async()=>{}})
  expect(noop.status,noop.reasons.join(';')).toBe('noop');expect(noop.proof).toBeUndefined()
  const raced=await runner.prepareRemoteCandidate(request,join(f.root,'remote-race'),{reads:origin.reads,policy:origin.policy,history:authenticated.history,recheck:async()=>{throw new LocalTransactionHold('REMOTE_OBSERVATION_CHANGED')}})
  expect(raced).toMatchObject({status:'held',reasons:['REMOTE_OBSERVATION_CHANGED'],operations:[]})
  let originChecks=0
  const missingRoot=join(f.root,'missing-origin'),missing=await runner.prepareRemoteCandidate(request,missingRoot,{reads:origin.reads,policy:origin.policy,history:authenticated.history,recheck:async()=>{if(++originChecks===2)await unlink(join(missingRoot,'blobs',origin.seal.proofSha256))}})
  expect(missing).toMatchObject({status:'held',reasons:['REMOTE_BRIDGE_UNESTABLISHED'],operations:[]})
  expect(await runner.prepareRemoteCandidate(request,join(f.root,'forged'),{reads:origin.reads,policy:origin.policy,history:JSON.parse(JSON.stringify(authenticated.history)),recheck:async()=>{}})).toMatchObject({status:'held',reasons:['REMOTE_HISTORY_CONTEXT_CHANGED'],operations:[]})
  await expect(runner.plan({...request,existing:{...request.existing,localEvidence:[join(f.root,'remote-evidence')]}},join(f.root,'remote-as-local'))).rejects.toThrow()
  await git(f.repository,'checkout','-qb','human-tools',human);await write(f.repository,'scripts/tool.ts','human untrusted tool\n');await git(f.repository,'add','.');await git(f.repository,'commit','-qm','human tool edit')
  const tools=await inspectRemoteHistory({head:await git(f.repository,'rev-parse','HEAD'),donorHeads:[],master,policy:origin.policy},origin.reads,origin.objects)
  expect(tools).toMatchObject({status:'hold',reasons:['HUMAN_EXECUTION_CHANGE']})
},120000)
