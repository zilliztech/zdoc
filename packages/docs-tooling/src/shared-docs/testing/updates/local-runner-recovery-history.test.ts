// @vitest-environment node
import { readFile, readdir, rename, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { git, write } from '../build/demo'
import { fixtureSubject } from './fixtures/manual-provider'
import { type LocalUpdateRequest } from '../../adapters/updates/local-runner'
import { parseRevisionMessage } from '../../core/updates/metadata'
import { rawSha256 } from '../../adapters/updates/evidence'
import { fixture, files, installed, originalState, readJson, unit } from './fixtures/local-runner-harness'

// Reviewed case budgets: ordinary plan/prepare 15s, interruption/resume 60s, complete K1/K2 60s.
// Recovery includes planning, an interrupted prepare and a fully revalidated resume.
// Give these combined filesystem/Git stages headroom under complete-gate load.
it.each(['prepared','created','validated','installed'] as const)('revalidates the %s journal after interruption and reuses existing candidate objects',async phase=>{
  const f=await fixture(),plan=join(f.root,'plan'),output=join(f.root,`resume-${phase}`),before=await originalState(f)
  await f.mark('plan.start');expect((await f.runner.plan(f.request,plan)).status).toBe('planned');await f.mark('plan.complete')
  const interrupted=f.makeRunner({afterPhase:async current=>{if(current===phase)throw new Error('FIXTURE_INTERRUPTION')}})
  await f.mark('interrupted-prepare.start')
  await expect(interrupted.prepare(f.request,plan,unit,output)).rejects.toThrow('FIXTURE_INTERRUPTION')
  await f.mark('interrupted-prepare.complete')
  const journal=await readJson(join(output,'journal.json')),counts=f.counts()
  expect(journal.phase).toBe(phase)
  if(phase==='prepared')expect(journal.candidate).toBeNull()
  else expect(journal.candidate).toMatch(/^[a-f0-9]{40}$/)
  if(phase!=='installed')expect(await git(join(output,'scratch.git'),'for-each-ref','refs/shared-update/local')).toBe('')
  await f.mark('resume.start')
  const result=await f.runner.prepare(f.request,plan,unit,output,{resume:true});await f.mark('resume.complete',result)
  expect(result.status,result.reasons.join('\n')).toBe(phase==='installed'?'reused':'prepared')
  if(journal.candidate)expect(result.candidate).toBe(journal.candidate)
  expect(f.counts().collections-counts.collections).toBeGreaterThanOrEqual(3)
  expect(f.counts().accessReads-counts.accessReads).toBeGreaterThanOrEqual(3)
  expect((await readJson(join(output,'journal.json'))).phase).toBe('installed')
  expect(await git(join(output,'scratch.git'),'rev-parse',`refs/shared-update/local/${result.planSha256}`)).toBe(result.candidate)
  expect(await originalState(f)).toEqual(before)
},60_000)

it('revalidates installed K1 at its original target after source advancement and prepares fresh K2',async()=>{
  const f=await fixture(),first=await installed(f),oldFiles=await files(first.output),oldPlan=await files(first.plan)
  const next=await f.advance('second source change\n'),before=await originalState(f)
  const request:LocalUpdateRequest={...f.request,sourceTarget:next,existing:{head:first.result.candidate!,donorHeads:[],localEvidence:[first.output]}}
  const plan=join(f.root,'plan-k2'),output=join(f.root,'prepared-k2')
  await f.mark('history-plan.start')
  const planned=await f.runner.plan(request,plan);await f.mark('history-plan.complete',planned)
  expect(planned.status,planned.reasons.join('\n')).toBe('planned')
  await f.mark('history-prepare.start')
  const result=await f.runner.prepare(request,plan,unit,output);await f.mark('history-prepare.complete',result)
  expect(result.status,result.reasons.join('\n')).toBe('prepared')
  const scratch=join(output,'scratch.git'),message=await git(scratch,'show','-s','--format=%B',result.candidate!)
  const revision=parseRevisionMessage(Buffer.from(message+'\n'))!
  expect(revision.previousBotCommit).toBe(first.result.candidate)
  expect(revision.parentHead).toBe(first.result.candidate)
  expect(revision.lockDeltas).toEqual([{path:'shared-docs/fixture/lock.yaml',current:f.current,oldNext:f.target,next}])
  expect(await git(scratch,'merge-base','--is-ancestor',first.result.candidate!,result.candidate!)).toBe('')
  const validationFiles=await readdir(join(output,'blobs')),validations=[]
  for(const path of validationFiles) {
    try {const value=await readJson(join(output,'blobs',path));if(value.kind==='historical-local-validation')validations.push(value)}catch{}
  }
  expect(validations.length).toBeGreaterThan(0)
  for(const value of validations) {
    expect(value.candidate).toBe(first.result.candidate)
    expect(value.headTransitions).toEqual([{subject:fixtureSubject,target:f.target,before:f.target,after:next,repository:'https://github.com/example/transaction-fixture',track:'main'}])
    for(const ref of [value.snapshot,value.plan,...value.originalReports,...value.freshReports,value.access])expect(rawSha256(await readFile(join(output,ref.path)))).toBe(ref.sha256)
  }
  expect(await files(first.output)).toEqual(oldFiles);expect(await files(first.plan)).toEqual(oldPlan)
  expect(await originalState(f)).toEqual(before)
},60_000)

it.each(['prepared','validated'] as const)('rechecks current authority after %s before creating or installing K',async phase=>{
  const f=await fixture(),plan=join(f.root,'plan'),output=join(f.root,'revoked'),before=await originalState(f)
  expect((await f.runner.plan(f.request,plan)).status).toBe('planned')
  const runner=f.makeRunner({afterPhase:async current=>{if(current===phase)await writeFile(f.authorityPath,'retired\n')}})
  const result=await runner.prepare(f.request,plan,unit,output)
  expect(result).toMatchObject({status:'held',reasons:['PLAN_CHANGED'],operations:[]})
  const journal=await readJson(join(output,'journal.json'));expect(journal.phase).toBe(phase)
  if(phase==='prepared')expect(journal.candidate).toBeNull()
  expect(await git(join(output,'scratch.git'),'for-each-ref','refs/shared-update/local')).toBe('')
  expect(await originalState(f)).toEqual(before)
},15_000)

it.each(['source','authority','runtime','ref'] as const)('refuses created-only recovery after %s changes',async change=>{
  const f=await fixture(),plan=join(f.root,'plan'),output=join(f.root,'changed-resume')
  expect((await f.runner.plan(f.request,plan)).status).toBe('planned')
  await expect(f.makeRunner({afterPhase:async phase=>{if(phase==='created')throw new Error('FIXTURE_INTERRUPTION')}})
    .prepare(f.request,plan,unit,output)).rejects.toThrow('FIXTURE_INTERRUPTION')
  const journal=await readJson(join(output,'journal.json')),scratch=join(output,'scratch.git'),ref=`refs/shared-update/local/${journal.planSha256}`
  if(change==='source')await f.advance('changed during interruption\n')
  if(change==='authority')await writeFile(f.authorityPath,'retired\n')
  if(change==='runtime')await writeFile(f.runtimePath,'changed runtime\n')
  if(change==='ref')await git(scratch,'update-ref',ref,f.master,'0'.repeat(40))
  const before=await originalState(f)
  const result=await f.runner.prepare(f.request,plan,unit,output,{resume:true})
  expect(result.status).toBe('held');expect(result.operations).toEqual([])
  expect(result.reasons.join(';')).toContain(change==='runtime'?'TRUSTED_CONTEXT_CHANGED':change==='ref'?'LOCAL_REF_CHANGED':'PLAN_CHANGED')
  expect((await readJson(join(output,'journal.json'))).phase).toBe('created')
  expect(await git(scratch,'for-each-ref','--format=%(objectname)',ref)).toBe(change==='ref'?f.master:'')
  expect(await originalState(f)).toEqual(before)
},30_000)

it('revalidates and regenerates a missing installed proof without creating another candidate',async()=>{
  const f=await fixture(),first=await installed(f),journal=await readJson(join(first.output,'journal.json')),before=await originalState(f),counts=f.counts()
  await unlink(join(first.output,journal.proof.path));await unlink(join(first.output,'proof.json'))
  const result=await f.runner.prepare(f.request,first.plan,unit,first.output,{resume:true})
  expect(result.status,result.reasons.join('\n')).toBe('reused');expect(result.candidate).toBe(first.result.candidate)
  expect(rawSha256(await readFile(join(first.output,result.proof!.path)))).toBe(journal.proof.sha256)
  expect(await readJson(join(first.output,'proof.json'))).toEqual(await readJson(join(first.output,result.proof!.path)))
  expect(f.counts().collections-counts.collections).toBeGreaterThanOrEqual(3)
  expect(await originalState(f)).toEqual(before)
},30_000)

it.each(['rewind','fork'] as const)('rejects historical source %s even when the original target remains an ancestor',async change=>{
  const f=await fixture(),observed=await f.advance('observed beyond original target\n'),first=await installed(f),old=await files(first.output)
  let head=f.target
  if(change==='fork') {
    await git(f.source,'checkout','-q','-b','fork',f.target);head=await f.advance('divergent source\n')
  }
  await git(f.source,'update-ref','refs/heads/main',head,observed)
  const request={...f.request,sourceTarget:head,existing:{head:first.result.candidate!,donorHeads:[],localEvidence:[first.output]}}
  const before=await originalState(f),result=await f.runner.plan(request,join(f.root,'rewritten-history'))
  expect(result.status).toBe('held');expect(result.reasons.join(';')).toContain('HISTORICAL_SOURCE_REWRITTEN')
  expect(await git(f.source,'merge-base','--is-ancestor',f.target,head)).toBe('')
  expect(await files(first.output)).toEqual(old);expect(await originalState(f)).toEqual(before)
},30_000)

it.each(['authority','report','objects'] as const)('rejects historical %s changes without rewriting installed evidence',async change=>{
  const f=await fixture(),first=await installed(f)
  if(change==='authority')await writeFile(f.authorityPath,'retired\n')
  if(change==='report') {
    const journal=await readJson(join(first.output,'journal.json')),snapshot=await readJson(join(first.output,journal.snapshot.path))
    await writeFile(join(first.output,snapshot.contexts[0].reportBlob.path),'tampered report')
  }
  if(change==='objects')await rename(join(f.source,'.git','objects'),join(f.source,'.git','objects-retained'))
  const old=await files(first.output),request={...f.request,existing:{head:first.result.candidate!,donorHeads:[],localEvidence:[first.output]}}
  // Missing/corrupt owned evidence may fail before a result can be durably written;
  // neither such failure nor a classified hold may authorize a local candidate.
  let result
  try{result=await f.runner.plan(request,join(f.root,'invalid-history'))}catch(error){expect(error).toBeInstanceOf(Error)}
  if(result)expect(result.status).toBe('held')
  expect(await files(first.output)).toEqual(old)
},30_000)

it('revalidates historical repository checkout observations and preserves a newly pinned human H',async()=>{
  const f=await fixture(),first=await installed(f),old=await files(first.output)
  // Only the test fixture is changed before the invocation; the runner still only
  // writes its owned scratch database and never fetches into an input repository.
  await git(f.repository,'fetch','--no-tags',join(first.output,'scratch.git'),first.result.candidate!)
  await git(f.repository,'checkout','-q','-b','human',first.result.candidate!)
  await write(f.repository,'content/en/fixture/human.md','preserve human text\n');await git(f.repository,'add','.');await git(f.repository,'commit','-qm','human continuation')
  const human=await git(f.repository,'rev-parse','HEAD'),target=await f.advance('next target after human edit\n'),before=await originalState(f)
  const request:LocalUpdateRequest={...f.request,sourceTarget:target,existing:{head:human,donorHeads:[],localEvidence:[first.output]}}
  const plan=join(f.root,'human-plan'),output=join(f.root,'human-output')
  const planned=await f.runner.plan(request,plan);expect(planned.status,planned.reasons.join('\n')).toBe('planned')
  const result=await f.runner.prepare(request,plan,unit,output)
  expect(result.status,result.reasons.join('\n')).toBe('prepared')
  expect(await git(join(output,'scratch.git'),'show',`${result.candidate}:content/en/fixture/human.md`)).toBe('preserve human text')
  expect(await git(join(output,'scratch.git'),'merge-base','--is-ancestor',human,result.candidate!)).toBe('')
  const snapshot=await readJson(join(plan,'snapshot.json'));expect(snapshot.prepared.prepared.humanHead).toBe(human)
  expect(snapshot.prepared.prepared.base).toBe(human)
  const validations=[]
  for(const path of await readdir(join(output,'blobs')))try{const value=await readJson(join(output,'blobs',path));if(value.kind==='historical-local-validation')validations.push(value)}catch{}
  expect(validations.length).toBeGreaterThan(0)
  for(const value of validations)for(const role of ['repository','dev'])expect(value.checkoutObservations).toContainEqual({role,before:f.master,after:human})
  expect(await files(first.output)).toEqual(old);expect(await originalState(f)).toEqual(before)
},60_000)

it('rejects changed explicit D while inspecting a historical K',async()=>{
  const f=await fixture(),first=await installed(f),old=await files(first.output)
  await write(f.repository,'content/en/fixture/dev.md','changed publication snapshot\n');await git(f.repository,'add','.');await git(f.repository,'commit','-qm','new dev observation')
  const request={...f.request,dev:await git(f.repository,'rev-parse','HEAD'),existing:{head:first.result.candidate!,donorHeads:[],localEvidence:[first.output]}}
  const before=await originalState(f),result=await f.runner.plan(request,join(f.root,'changed-dev'))
  expect(result).toMatchObject({status:'held',reasons:['HISTORICAL_PINS_CHANGED']})
  expect(await files(first.output)).toEqual(old);expect(await originalState(f)).toEqual(before)
},30_000)

it('holds missing original source observation objects in the historical scratch instead of guessing from the current track',async()=>{
  const f=await fixture(),observed=await f.advance('old observed source\n'),first=await installed(f),scratch=join(first.output,'scratch.git')
  const packs=join(scratch,'objects/pack'),retained=join(f.root,'retained-source-packs');await write(retained,'reason.txt','Test-owned missing-history fault; preserve removed pack bytes.\n')
  let moved=0
  for(const name of await readdir(packs))if(name.endsWith('.idx')) {
    const listing=await git(scratch,'verify-pack','-v',join(packs,name))
    if(listing.split('\n').some(line=>line.startsWith(observed+' commit '))) {
      for(const extension of ['.idx','.pack']) {const file=name.slice(0,-4)+extension;await rename(join(packs,file),join(retained,file))}
      moved++
    }
  }
  expect(moved).toBeGreaterThan(0)
  await expect(git(scratch,'cat-file','-t',observed)).rejects.toThrow()
  // The original source still has this object; historical evidence must not
  // silently substitute that other source for a missing retained journal object.
  expect(await git(f.source,'cat-file','-t',observed)).toBe('commit')
  await git(f.source,'update-ref','refs/heads/main',f.target,observed)
  const before=await originalState(f),old=await files(first.output),output=join(f.root,'missing-history')
  const result=await f.runner.plan({...f.request,existing:{head:first.result.candidate!,donorHeads:[],localEvidence:[first.output]}},output)
  expect(result).toMatchObject({status:'held',candidate:null,proof:null,operations:[]})
  expect(await git(join(output,'scratch.git'),'for-each-ref','refs/shared-update/local')).toBe('')
  expect(await files(first.output)).toEqual(old);expect(await originalState(f)).toEqual(before)
},30_000)
