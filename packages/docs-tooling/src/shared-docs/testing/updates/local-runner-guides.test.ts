// @vitest-environment node
import { readFile, rename, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, it, vi } from 'vitest'
import { git } from '../build/demo'
import { fixtureSubject } from './fixtures/manual-provider'
import { LifecycleHttpError } from '../../adapters/updates/guides-lifecycle-transport'
import { rawSha256 } from '../../adapters/updates/evidence'
import { canonicalBytes } from '../../core/updates/canonical'
import { guidesFixture, readJson } from './fixtures/local-runner-harness'

// These cases plan and prepare against a real Git repository; the per-test
// 15s/40s limits left no headroom on a shared hosted runner.
vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 })

it.each(['candidate','draft-failure'] as const)('integrates the shared Guides collection body into a local %s through the internal runtime seam',async disposition=>{
  try {
    const f=await guidesFixture(disposition==='draft-failure'),plan=join(f.root,'plan'),output=join(f.root,'prepared'),before=await f.state()
    await f.mark('plan.start');const planned=await f.runner.plan(f.request,plan);await f.mark('plan.complete')
    expect(planned.status,planned.reasons.join('\n')).toBe('planned')
    const snapshot=await readJson(join(plan,'snapshot.json')),unitPlan=snapshot.plans[0]
    expect(unitPlan.disposition).toBe(disposition);expect(unitPlan.nextEdits).toHaveLength(1)
    expect(snapshot.collectionEvidence).toHaveLength(5)
    const observation=await readJson(join(plan,snapshot.collectionEvidence[0].path)),raw=await readJson(join(f.root,'collection-1.json'))
    expect(observation.inventory).toHaveLength(2);expect(observation.holds).toEqual([])
    expect(observation.detailFiles).toHaveLength(4)
    for(const file of observation.detailFiles)expect(await readFile(join(plan,file.blob.path),'utf8')).toBe(raw.detail[file.path])
    expect(snapshot.contexts[0].collectedReport.members.map(member=>member.outputPath)).toEqual(['content/en/guides/tutorials/build-pipeline.mdx','content/en/byoc/tutorials/build-pipeline.md'])
    await f.mark('prepare.start');const result=await f.runner.prepare(f.request,plan,unitPlan.unitKey,output);await f.mark('prepare.complete')
    await f.mark('assertions.start')
    expect(result.status,result.reasons.join('\n')).toBe('prepared');expect(result.disposition).toBe(disposition);expect(result.operations).toEqual([])
    const scratch=join(output,'scratch.git'),lock='shared-docs/guides/pages/build-pipeline/lock.yaml'
    expect(await git(scratch,'diff-tree','--no-commit-id','--name-only','-r',f.master,result.candidate!)).toBe(lock)
    expect(JSON.parse(await git(scratch,'show',`${result.candidate}:${lock}`))).toEqual({schema_version:1,current:f.d.commit,next:f.target})
    const journal=await readJson(join(output,'journal.json')),proof=await readJson(join(output,result.proof!.path))
    expect(journal).toMatchObject({phase:'installed',candidate:result.candidate,proof:result.proof,validation:result.validation})
    expect(proof).toMatchObject({candidate:result.candidate,nextEdits:unitPlan.nextEdits,prepared:snapshot.prepared.prepared})
    expect(rawSha256(await readFile(join(output,'validation.json')))).toBe(result.validation!.sha256)
    for(const ref of snapshot.collectionEvidence)expect(await readFile(join(output,ref.path))).toEqual(await readFile(join(plan,ref.path)))
    const validation=await readJson(join(output,'validation.json'))
    expect(validation.collectionEvidence).toHaveLength(5)
    for(const ref of validation.collectionEvidence)expect(rawSha256(await readFile(join(output,ref.path)))).toBe(ref.sha256)
    expect(f.counts().launches).toBeGreaterThanOrEqual(4);expect(f.counts().authorityReads).toBe(f.counts().launches)
    expect(f.counts().accessReads).toBeGreaterThanOrEqual(f.counts().launches)
    expect(await f.state()).toEqual(before)
    expect(await git(process.cwd(),'rev-parse','HEAD')).toBe(f.toolsHead)
    await f.mark('assertions.complete')
  } finally {vi.restoreAllMocks()}
})

it.each(['unknown','changed'] as const)('holds %s authority through the actual Guides facade with no local candidate',async kind=>{
  try {
    const f=await guidesFixture(false,kind==='unknown'?'unknown':'eligible-to-propose'),plan=join(f.root,'plan'),output=join(f.root,'prepared'),before=await f.state()
    const planned=await f.runner.plan(f.request,plan),snapshot=await readJson(join(plan,'snapshot.json'))
    if(kind==='unknown') {
      expect(planned.status).toBe('held');expect(snapshot.plans[0]).toMatchObject({disposition:'hold',nextEdits:[]})
    } else {
      expect(planned.status).toBe('planned');await writeFile(f.authorityPath,canonicalBytes({...f.authority,state:'retired'}))
    }
    const result=await f.runner.prepare(f.request,plan,snapshot.plans[0].unitKey,output)
    expect(result).toMatchObject({status:'held',candidate:null,proof:null,operations:[]})
    expect(await git(join(output,'scratch.git'),'for-each-ref','refs/shared-update/local')).toBe('')
    expect(await f.state()).toEqual(before)
  } finally {vi.restoreAllMocks()}
})

it('retains trusted acquisition failure codes in actual local holds without injecting child authority',async()=>{
  try {
    const f=await guidesFixture(false,'unknown'),output=join(f.root,'acquisition-held'),before=await f.state()
    const fetch=vi.fn().mockRejectedValue(new LifecycleHttpError(502))
    vi.stubGlobal('fetch',fetch)
    const result=await f.runner.plan({...f.request,lifecycle:{runId:123,archive:null}},output)
    expect(result).toMatchObject({status:'held',candidate:null,proof:null,operations:[]})
    expect(result.reasons).toContain('LIFECYCLE_ACQUIRE_METADATA_HTTP_502')
    expect(result.reasons).toContain('AUTHORITY_UNKNOWN')
    const snapshot=await readJson(join(output,'snapshot.json'))
    expect(snapshot.holds).toContain('LIFECYCLE_ACQUIRE_METADATA_HTTP_502')
    const raw=await readJson(join(f.root,'collection-1.json'))
    expect(raw).not.toHaveProperty('coordinatorDiagnostics')
    expect(raw.pages[0].report.authority).toMatchObject({updateState:'unknown',reasons:['SYNTHETIC_AUTHORITY_UNAVAILABLE']})
    expect(JSON.stringify(raw)).not.toContain('LIFECYCLE_ACQUIRE_METADATA_HTTP_502')
    expect(fetch).toHaveBeenCalledTimes(2)
    expect(fetch.mock.calls.every(([url])=>String(url).startsWith('https://api.github.com/repos/zilliztech/zdoc'))).toBe(true)
    expect(await git(join(output,'scratch.git'),'for-each-ref','refs/shared-update/local')).toBe('')
    expect(await f.state()).toEqual(before)
  } finally {vi.restoreAllMocks();vi.unstubAllGlobals()}
})

it.each(['collection','context'] as const)('preserves the sole %s child hold while reserving coordinator acquisition codes',async route=>{
  try {
    const f=await guidesFixture(false,'eligible-to-propose',route),output=join(f.root,'child-code-held')
    const result=await f.runner.plan(f.request,output)
    expect(result).toMatchObject({status:'held',candidate:null,proof:null,operations:[]})
    expect(result.reasons).toEqual(['LIFECYCLE_UNAVAILABLE'])
    const snapshot=await readJson(join(output,'snapshot.json'))
    expect(snapshot.plans[0].disposition).toBe(route==='context'?'hold':'candidate')
    expect(route==='context'?snapshot.plans[0].holdReasons:snapshot.holds).toEqual(['LIFECYCLE_UNAVAILABLE'])
    const child=await readJson(join(f.root,'collection-1.json'))
    expect(route==='context'?child.pages[0].context.holdReasons:child.holds[0].diagnostics.map(diagnostic=>diagnostic.code))
      .toEqual(['LIFECYCLE_ACQUIRE_PUBLICATION_ZIP_HTTP_418'])
    expect(child.pages[0].report.authority.updateState).toBe('eligible-to-propose')
    expect(await git(join(output,'scratch.git'),'for-each-ref','refs/shared-update/local')).toBe('')
  } finally {vi.restoreAllMocks()}
})

it('keeps production SDK dispatch explicitly uninstalled without launching a collector',async()=>{
  try {
    const f=await guidesFixture(),before=await f.state(),output=join(f.root,'sdk-hold')
    const result=await f.runner.plan({...f.request,subjects:[fixtureSubject]},output)
    expect(result.status).toBe('held');expect(result.reasons).toContain('PROVIDER_NOT_INSTALLED');expect(result.operations).toEqual([])
    expect(f.counts().launches).toBe(0)
    expect(await git(join(output,'scratch.git'),'for-each-ref','refs/shared-update/local')).toBe('')
    expect(await f.state()).toEqual(before)
    expect(await git(process.cwd(),'rev-parse','HEAD')).toBe(f.toolsHead)
  } finally {vi.restoreAllMocks()}
})

it.each(['missing','tampered'] as const)('rejects %s retained Guides detail bytes before preparing a candidate',async kind=>{
  try {
    const f=await guidesFixture(),plan=join(f.root,'plan'),output=join(f.root,'refused'),before=await f.state()
    expect((await f.runner.plan(f.request,plan)).status).toBe('planned')
    const snapshot=await readJson(join(plan,'snapshot.json')),observation=await readJson(join(plan,snapshot.collectionEvidence[0].path))
    const detail=observation.detailFiles.find(file=>file.path==='guides-impact-v1/report.md').blob
    if(kind==='missing')await rename(join(plan,detail.path),join(f.root,'retained-missing-report.md'))
    else await writeFile(join(plan,detail.path),'tampered retained detail')
    await expect(f.runner.prepare(f.request,plan,snapshot.plans[0].unitKey,output)).rejects.toThrow()
    await expect(stat(output)).rejects.toMatchObject({code:'ENOENT'})
    expect(await f.state()).toEqual(before)
  } finally {vi.restoreAllMocks()}
})

it('retains full Guides inventory and unavailable-subject diagnostics without inventing reports',async()=>{
  try {
    const f=await guidesFixture(),output=join(f.root,'unavailable'),before=await f.state()
    const result=await f.runner.plan({...f.request,subjects:[{...f.subject,pageId:'not-configured'}]},output)
    expect(result.status).toBe('held');expect(result.reasons).toContain('GUIDES_INPUT_UNAVAILABLE')
    const snapshot=await readJson(join(output,'snapshot.json')),observation=await readJson(join(output,snapshot.collectionEvidence[0].path))
    expect(snapshot.contexts).toEqual([]);expect(snapshot.plans).toEqual([])
    expect(observation.inventory).toHaveLength(2)
    expect(observation.holds[0]).toMatchObject({subject:{...f.subject,pageId:'not-configured'},disposition:'hold'})
    expect(observation.holds[0].diagnostics[0].message).toContain('absent from the committed configured inventory')
    const raw=await readJson(join(f.root,'collection-1.json'))
    for(const file of observation.detailFiles)expect(await readFile(join(output,file.blob.path),'utf8')).toBe(raw.detail[file.path])
    expect(await f.state()).toEqual(before)
  } finally {vi.restoreAllMocks()}
})
