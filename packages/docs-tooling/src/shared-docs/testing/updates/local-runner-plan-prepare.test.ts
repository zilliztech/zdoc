// @vitest-environment node
import { cp, readFile, readdir, rename, stat, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, it, vi } from 'vitest'
import { git, write } from '../build/demo'
import { fixtureSubject } from './fixtures/manual-provider'
import { parseLocalUpdateRequest } from '../../adapters/updates/local-runner'
import { initializeEvidence, rawSha256 } from '../../adapters/updates/evidence'
import * as evidenceModule from '../../adapters/updates/evidence'
import { canonicalBytes } from '../../core/updates/canonical'
import { fixture, installed, originalState, readJson, unit } from './fixtures/local-runner-harness'

// The hosted isolated gate measured the real Git plan phase alone at 15 seconds,
// so the per-test 15s/45s limits below had no headroom and the phase has flaked.
// One generous file-level limit keeps it hang-bounded without depending on
// runner load.
vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 })

it('strictly rejects unknown and duplicate local request fields before any output acquisition',async()=>{
  const f=await fixture()
  expect(()=>parseLocalUpdateRequest(Buffer.from(JSON.stringify({...f.request,verified:true})))).toThrow('INVALID_LOCAL_REQUEST')
  expect(()=>parseLocalUpdateRequest(Buffer.from(JSON.stringify(f.request).replace('"schemaVersion":1','"schemaVersion":1,"schemaVersion":1')))).toThrow('INVALID_LOCAL_REQUEST')
  await expect(f.runner.plan({...f.request,provider:'fixture'},join(f.root,'bad-output'))).rejects.toThrow('INVALID_LOCAL_REQUEST')
})

// The plan and prepare phases each drive a real Git repository; the file-level
// limit above covers both before the exact read counts and state are checked.
it('freshly plans and prepares real local material while preserving input repositories',async()=>{
  const f=await fixture(),plan=join(f.root,'plan'),output=join(f.root,'prepared')
  const state=async()=>Promise.all([git(f.repository,'show-ref'),git(f.repository,'count-objects','-v'),git(f.source,'show-ref'),git(f.source,'count-objects','-v')])
  const before=await state()
  await f.mark('plan.start')
  expect((await f.runner.plan(f.request,plan)).status).toBe('planned')
  await f.mark('plan.complete');await f.mark('prepare.start')
  const snapshot=await readJson(join(plan,'snapshot.json')),reads=new Map<string,number>(),initialize=evidenceModule.initializeEvidence
  const observer=vi.spyOn(evidenceModule,'initializeEvidence').mockImplementation(async options=>{
    const store=await initialize(options)
    if(options.root===plan) {
      const original=store.readBlob
      store.readBlob=async ref=>{reads.set(ref.path,(reads.get(ref.path)??0)+1);return original.call(store,ref)}
    }
    return store
  })
  let result:Awaited<ReturnType<typeof f.runner.prepare>>
  try {result=await f.runner.prepare(f.request,plan,'sdk-manual:fixture',output)}finally{observer.mockRestore()}
  await f.mark('prepare.complete',result)
  expect(result.status,result.reasons.join('\n')).toBe('prepared');expect(result.operations).toEqual([])
  expect(await git(join(output,'scratch.git'),'rev-parse',`refs/shared-update/local/${result.planSha256}`)).toBe(result.candidate)
  expect(await state()).toEqual(before);expect(f.counts().collections).toBeGreaterThanOrEqual(2)
  // Four independent snapshot checks plus the separate source-to-destination copy.
  expect(reads.get(snapshot.closure.path)).toBe(5)
  expect(f.counts()).toEqual({collections:4,accessReads:8})
  await f.mark('snapshot-read-observations',{reads:Object.fromEntries(reads),...f.counts()})
})

it.each(['sha256','bytes'] as const)('rejects conflicting snapshot ref %s before acquiring prepare output',async field=>{
  const f=await fixture(),plan=join(f.root,'plan'),output=join(f.root,'conflicting-ref'),before=await originalState(f)
  expect((await f.runner.plan(f.request,plan)).status).toBe('planned')
  const snapshot=await readJson(join(plan,'snapshot.json')),conflict={...snapshot.closure}
  if(field==='sha256')conflict.sha256='f'.repeat(64)
  else conflict.bytes++
  snapshot.collectionEvidence.push(conflict)
  await writeFile(join(plan,'snapshot.json'),canonicalBytes(snapshot))
  await expect(f.runner.prepare(f.request,plan,unit,output)).rejects.toThrow('BLOB_REF_CONFLICT')
  await expect(stat(output)).rejects.toMatchObject({code:'ENOENT'})
  expect(await originalState(f)).toEqual(before)
})

it.each(['missing','tampered'] as const)('rejects %s snapshot bytes on the first verified read',async change=>{
  const f=await fixture(),plan=join(f.root,'plan'),output=join(f.root,'bad-snapshot-bytes'),before=await originalState(f)
  expect((await f.runner.plan(f.request,plan)).status).toBe('planned')
  const snapshot=await readJson(join(plan,'snapshot.json')),path=join(plan,snapshot.closure.path)
  if(change==='missing')await unlink(path)
  else {const bytes=await readFile(path);bytes[0]^=1;await writeFile(path,bytes)}
  await expect(f.runner.prepare(f.request,plan,unit,output)).rejects.toThrow(change==='missing'?'ENOENT':'BlobRef raw SHA-256 mismatch')
  await expect(stat(output)).rejects.toMatchObject({code:'ENOENT'})
  expect(await originalState(f)).toEqual(before)
})

it('does not merge different snapshot paths with the same hash',async()=>{
  const f=await fixture(),plan=join(f.root,'plan'),output=join(f.root,'missing-distinct-path'),before=await originalState(f)
  expect((await f.runner.plan(f.request,plan)).status).toBe('planned')
  const snapshot=await readJson(join(plan,'snapshot.json'))
  snapshot.collectionEvidence.push({...snapshot.closure,path:'missing-closure-copy.json'})
  await writeFile(join(plan,'snapshot.json'),canonicalBytes(snapshot))
  await expect(f.runner.prepare(f.request,plan,unit,output)).rejects.toThrow('ENOENT')
  await expect(stat(output)).rejects.toMatchObject({code:'ENOENT'})
  expect(await originalState(f)).toEqual(before)
})

it.each([
  {phase:'prepared',location:'original'},{phase:'validated',location:'original'},
  {phase:'prepared',location:'destination'},{phase:'validated',location:'destination'},
] as const)('rereads $location snapshot evidence after $phase before the next write boundary',async({phase,location})=>{
  const f=await fixture(),plan=join(f.root,'plan'),output=join(f.root,'changed-snapshot'),before=await originalState(f)
  expect((await f.runner.plan(f.request,plan)).status).toBe('planned')
  const snapshot=await readJson(join(plan,'snapshot.json')),path=join(location==='original'?plan:output,snapshot.closure.path)
  const runner=f.makeRunner({afterPhase:async current=>{
    if(current===phase){const bytes=await readFile(path);bytes[0]^=1;await writeFile(path,bytes)}
  }})
  await expect(runner.prepare(f.request,plan,unit,output)).rejects.toThrow('BlobRef raw SHA-256 mismatch')
  expect((await readJson(join(output,'journal.json'))).phase).toBe(phase)
  expect(await git(join(output,'scratch.git'),'for-each-ref','refs/shared-update/local')).toBe('')
  expect(await originalState(f)).toEqual(before)
})

it('rejects a forward source observation change between the current plan and prepare',async()=>{
  const f=await fixture(),plan=join(f.root,'plan'),output=join(f.root,'changed-source')
  expect((await f.runner.plan(f.request,plan)).status).toBe('planned')
  await f.advance('source advanced after plan\n');const before=await originalState(f)
  const result=await f.runner.prepare(f.request,plan,unit,output)
  expect(result).toMatchObject({status:'held',reasons:['PLAN_CHANGED'],operations:[]})
  expect(await git(join(output,'scratch.git'),'for-each-ref','refs/shared-update/local')).toBe('')
  expect(await originalState(f)).toEqual(before)
})

it.each(['unit','report','pins'] as const)('rejects altered displayed %s evidence before acquiring prepare output',async kind=>{
  const f=await fixture(),plan=join(f.root,'plan'),output=join(f.root,'tampered'),before=await originalState(f)
  expect((await f.runner.plan(f.request,plan)).status).toBe('planned')
  const path=kind==='pins'?'pins.json':kind==='unit'?`units/${rawSha256(canonicalBytes(unit))}.json`:`reports/${rawSha256(canonicalBytes(fixtureSubject))}.json`
  await writeFile(join(plan,path),'{}')
  await expect(f.runner.prepare(f.request,plan,unit,output)).rejects.toThrow('PLAN_OUTPUT_CHANGED')
  await expect(stat(output)).rejects.toMatchObject({code:'ENOENT'})
  expect(await originalState(f)).toEqual(before)
})

it('keeps deterministic content failure as a local draft-failure with next-only changes',async()=>{
  const f=await fixture('FAIL deterministic content\n'),before=await originalState(f),value=await installed(f)
  expect(value.result.disposition).toBe('draft-failure');expect(value.result.operations).toEqual([])
  const scratch=join(value.output,'scratch.git')
  expect(await git(scratch,'diff-tree','--no-commit-id','--name-only','-r',f.master,value.result.candidate!)).toBe('shared-docs/fixture/lock.yaml')
  expect((await readdir(value.output)).some(path=>/receipt|publish/i.test(path))).toBe(false)
  expect(await originalState(f)).toEqual(before)
})

it('does not overwrite newly observed unit ambiguity with the submitted grouping',async()=>{
  const f=await fixture(),plan=join(f.root,'plan'),output=join(f.root,'grouping-changed')
  expect((await f.runner.plan(f.request,plan)).status).toBe('planned')
  const runner=f.makeRunner({afterPhase:async phase=>{if(phase==='prepared')await writeFile(f.groupingPath,JSON.stringify([fixtureSubject]))}})
  const result=await runner.prepare(f.request,plan,unit,output)
  expect(result).toMatchObject({status:'held',reasons:['PLAN_CHANGED']})
  expect((await readJson(join(output,'journal.json'))).candidate).toBeNull()
  expect(await git(join(output,'scratch.git'),'for-each-ref','refs/shared-update/local')).toBe('')
})

it('rejects an incidental repository HEAD change within the current prepare invocation',async()=>{
  const f=await fixture(),plan=join(f.root,'plan'),output=join(f.root,'head-moved')
  expect((await f.runner.plan(f.request,plan)).status).toBe('planned')
  const runner=f.makeRunner({afterPhase:async phase=>{
    if(phase==='prepared') {
      await write(f.repository,'content/en/fixture/human.md','concurrent checkout edit\n');await git(f.repository,'add','.');await git(f.repository,'commit','-qm','concurrent human head')
    }
  }})
  const result=await runner.prepare(f.request,plan,unit,output)
  expect(result).toMatchObject({status:'held',reasons:['PLAN_CHANGED']})
  expect(await git(join(output,'scratch.git'),'for-each-ref','refs/shared-update/local')).toBe('')
  expect((await readJson(join(output,'journal.json'))).candidate).toBeNull()
})

it('rejects a replaced object-store directory even when HEAD and all object bytes still match',async()=>{
  const f=await fixture(),plan=join(f.root,'plan'),output=join(f.root,'object-store-moved'),objects=join(f.repository,'.git/objects')
  expect((await f.runner.plan(f.request,plan)).status).toBe('planned')
  const before=await originalState(f),originalIdentity=await stat(objects,{bigint:true})
  const runner=f.makeRunner({afterPhase:async phase=>{
    if(phase==='prepared') {
      const retained=join(f.repository,'.git/objects-retained');await rename(objects,retained)
      await cp(retained,objects,{recursive:true,force:false,errorOnExist:true})
    }
  }})
  const result=await runner.prepare(f.request,plan,unit,output)
  expect((await stat(objects,{bigint:true})).ino).not.toBe(originalIdentity.ino)
  expect(result).toMatchObject({status:'held',reasons:['PLAN_CHANGED'],candidate:null,proof:null,operations:[]})
  expect(await git(join(output,'scratch.git'),'for-each-ref','refs/shared-update/local')).toBe('')
  expect(await originalState(f)).toEqual(before)
})

it('retains a noop plan without creating a candidate or proof',async()=>{
  const f=await fixture(),request={...f.request,sourceTarget:f.current},plan=join(f.root,'noop-plan'),output=join(f.root,'noop-prepare'),before=await originalState(f)
  expect((await f.runner.plan(request,plan)).status).toBe('planned')
  expect((await readJson(join(plan,'snapshot.json'))).plans[0]).toMatchObject({disposition:'noop',nextEdits:[]})
  const result=await f.runner.prepare(request,plan,unit,output)
  expect(result).toMatchObject({status:'held',disposition:'noop',candidate:null,proof:null,operations:[]})
  expect(await git(join(output,'scratch.git'),'for-each-ref','refs/shared-update/local')).toBe('')
  await expect(stat(join(output,'proof.json'))).rejects.toMatchObject({code:'ENOENT'})
  expect(await originalState(f)).toEqual(before)
})

it('refuses an existing human head without authenticated local origin metadata',async()=>{
  const f=await fixture(),request={...f.request,existing:{head:f.master,donorHeads:[],localEvidence:[]}},output=join(f.root,'unknown-origin'),before=await originalState(f)
  const result=await f.runner.plan(request,output)
  expect(result).toMatchObject({status:'held',reasons:['LOCAL_ORIGIN_UNKNOWN'],candidate:null,proof:null,operations:[]})
  expect(await git(join(output,'scratch.git'),'for-each-ref','refs/shared-update/local')).toBe('')
  expect(await originalState(f)).toEqual(before)
})
