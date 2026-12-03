import { execFileSync } from 'node:child_process'
import { appendFile, mkdtemp, readFile, readdir, realpath, writeFile } from 'node:fs/promises'
import { tmpdir, release } from 'node:os'
import { dirname, join } from 'node:path'
import { expect, vi } from 'vitest'
import { createBuildDemo, externalImage, git, imageBytes, write } from '../../build/demo'
import { fixtureMaterial, fixtureSubject } from './manual-provider'
import { collectFixedGuidesUnits, createLocalRunnerWithRuntime, type LocalFaultHooks, type LocalUpdateRequest, type LocalUpdateRuntime } from '../../../adapters/updates/local-runner'
import { LocalTransactionHold } from '../../../adapters/updates/transactions'
import { bindClosure } from '../../../adapters/updates/toolset'
import { createRemoteReads, type RemoteTransport } from '../../../adapters/updates/remote-github'
import { encodeSealMessage, type RemotePolicy, type RemoteSealV1 } from '../../../core/updates/remote'
import { initializeEvidence, rawSha256 } from '../../../adapters/updates/evidence'
import { canonicalBytes, digest } from '../../../core/updates/canonical'
import { patchNextLock } from '../../../core/updates/transaction'
import { parseLock } from '../../../core/lock'
import { captureUnitMaterial } from '../../../core/updates/unit-plan'
import { validateUpdateReportEnvelope, type AuthorityObservation } from '../../../core/updates/envelope'
import * as toolset from '../../../adapters/updates/toolset'
import { collectGuidesWithDependencies, GuidesCollectionRequestSchema, selectedWorkerInput } from '../../../adapters/updates/guides-provider'
import { FakeImageFetcher } from '../../../adapters/images'
import { publicGuidesReads } from '../../../adapters/updates/guides-lifecycle-transport'

/** Actual local Git/material/authority-file observations through the internal seam.
 * This is a synthetic manual fixture, never a production SDK provider installation. */
export async function fixture(targetText='new source\n',guides=false) {
  const subject=guides?{kind:'guides-page' as const,group:'guides' as const,pageId:'alpha'}:fixtureSubject
  const contentPath=guides?'content/en/guides/alpha.mdx':'content/en/fixture/a.md'
  const started=process.hrtime.bigint()
  const root=await realpath(await mkdtemp(join(tmpdir(),'local-runner-'))),repository=join(root,'repository'),source=join(root,'source')
  const mark=async(event:string,detail:unknown=null)=>appendFile(join(root,'phase-timings.jsonl'),JSON.stringify({event,milliseconds:Number(process.hrtime.bigint()-started)/1e6,detail})+'\n',{mode:0o600})
  await mark('fixture.start')
  const sourceUrl='https://github.com/example/transaction-fixture'
  await write(source,'api/Client.md','old source\n');await git(source,'init','-q','-b','main','--template=')
  await git(source,'remote','add','origin',sourceUrl);await git(source,'add','.');await git(source,'commit','-qm','source current')
  const current=await git(source,'rev-parse','HEAD')
  async function advance(text:string) {await write(source,'api/Client.md',text);await git(source,'add','.');await git(source,'commit','-qm','source advance');return git(source,'rev-parse','HEAD')}
  const target=await advance(targetText),lockPath=guides?'shared-docs/guides/pages/alpha/lock.yaml':'shared-docs/fixture/lock.yaml'
  await write(repository,lockPath,`schema_version: 1\ncurrent: '${current}'\nnext: '${current}'\n`)
  await write(repository,contentPath,'local fixture config\n')
  await git(repository,'init','-q','-b','master','--template=');await git(repository,'add','.');await git(repository,'commit','-qm','trusted config')
  const master=await git(repository,'rev-parse','HEAD')
  const authorityPath=join(root,'authority.txt'),runtimePath=join(root,'runtime.txt'),groupingPath=join(root,'grouping.json')
  await writeFile(authorityPath,'eligible\n');await writeFile(runtimePath,'trusted fixture runtime\n')
  await writeFile(groupingPath,'[]')
  const bound=bindClosure({kind:'shared-update-executable-closure',schemaVersion:1,
    hostTcb:{kind:'host-os-tcb',schemaVersion:1,policy:'host-os-tcb-v1',platform:process.platform,release:release(),architecture:process.arch,systemLibraries:'trusted-host-unmeasured'},
    entries:[],packageLocators:[],resolutions:[]},
    {kind:'shared-update-toolset',schemaVersion:1,runtime:{name:'synthetic-local-runtime',version:'1',platform:process.platform,architecture:process.arch},flags:[],environment:[],dependencies:[]})
  let collections=0,accessReads=0
  const runtime:LocalUpdateRuntime={master,trustedTools:master,gitBinary:'/usr/bin/git',toolset:bound.material,closureBytes:bound.bytes,
    async fresh(evidence) {
      await mark('fresh.start')
      const bytes=await readFile(runtimePath);accessReads++
      if(bytes.toString()!=='trusted fixture runtime\n')throw new LocalTransactionHold('TRUSTED_CONTEXT_CHANGED')
      const result=await evidence.writeBlob(canonicalBytes({kind:'synthetic-fresh-access',sha256:rawSha256(bytes),observation:accessReads}))
      await mark('fresh.complete');return result
    },
    async dataPaths(transaction,heads) {
      const paths=new Set<string>();for(const head of heads)for(const entry of await transaction.tree(head))if(['shared-docs/fixture/','content/en/fixture/',...(guides?['shared-docs/guides/','content/en/guides/']:[])].some(prefix=>entry.path.startsWith(prefix)))paths.add(entry.path)
      return [...paths].sort()
    },
    async compare(transaction,head,paths) {
      const before=await transaction.tree(master),after=await transaction.tree(head)
      for(const entry of after)if(!paths.includes(entry.path)&&!before.some(old=>old.path===entry.path&&old.oid===entry.oid&&old.mode===entry.mode))throw new LocalTransactionHold('UNREVIEWED_CANDIDATE_DATA')
    },
    async collect({request,base,transaction,evidence}) {
      await mark('collect.start')
      collections++
      const before=await transaction.blobAt(base.prepared.base,lockPath),parsed=parseLock(before.toString())
      if('errors' in parsed)throw new Error('fixture lock invalid')
      const pins=parsed.lock,head=await git(source,'rev-parse','refs/heads/main')
      await transaction.importObjects(source,[pins.current,pins.next,request.sourceTarget,head])
      const initial=fixtureMaterial({subject,...guides?{members:[{logicalId:'alpha',manualId:'guides',token:'shared-alpha',outputPath:'content/en/guides/alpha.mdx',origin:'upstream',current:true,next:true}]}:{},current:pins.current,target:request.sourceTarget,master:request.master}),report=structuredClone(initial.collectedReport)
      const config=await transaction.blobAt(base.prepared.base,contentPath),configRef=await evidence.writeBlob(config)
      const inventories=[]
      for(const oid of [pins.current,pins.next,request.sourceTarget]) {
        const bytes=await transaction.blobAt(oid,'api/Client.md'),ref=await evidence.writeBlob(bytes)
        inventories.push({entries:[{path:'api/Client.md',sha256:ref.sha256,bytes:ref.bytes}]})
      }
      const authorityBytes=await readFile(authorityPath),eligible=authorityBytes.toString()==='eligible\n'
      const authorityRef=await evidence.writeBlob(authorityBytes),detail=await evidence.writeBlob(canonicalBytes({kind:'synthetic-detail',observation:collections,target:request.sourceTarget}))
      report.pins={...report.pins,master:request.master,dev:request.dev,trustedTools:request.master,configSnapshot:base.prepared.base,configTreeOid:base.prepared.tree,
        comparisonConfig:request.comparisonConfig,toolsetSha256:bound.toolsetSha256,source:{repository:sourceUrl,track:'main',observedTrackHead:head,current:pins.current,oldNext:pins.next,target:request.sourceTarget}}
      report.authority={...report.authority,evidence:[authorityRef],updateState:eligible?'eligible-to-propose':'retired',reasons:eligible?[]:['FIXTURE_AUTHORITY_REVOKED']}
      report.detail.file=detail
      const semantic=report.semanticProjection!
      semantic.source.repository=sourceUrl;semantic.config={entries:[{path:contentPath,sha256:configRef.sha256,bytes:configRef.bytes}]}
      semantic.upstream={current:inventories[0],oldNext:inventories[1],target:inventories[2]};semantic.toolsetSha256=bound.toolsetSha256
      semantic.authority={...semantic.authority,state:report.authority.updateState,reasons:report.authority.reasons}
      report.semanticInputSha256=digest('semantic',semantic)
      const targetBytes=await transaction.blobAt(request.sourceTarget,'api/Client.md')
      report.axes=report.axes.map((axis,index)=>({...axis,sourceChanged:!Buffer.from(canonicalBytes(inventories[index])).equals(Buffer.from(canonicalBytes(inventories[2]))),
        contentStatus:targetBytes.toString().includes('FAIL')?'content-failure':'valid'}))
      validateUpdateReportEnvelope(report)
      const beforeRef=await evidence.writeBlob(before),patch=request.sourceTarget===pins.next?null:patchNextLock({subject,before:{path:lockPath,current:pins.current,next:pins.next,sha256:beforeRef.sha256},bytes:before,target:request.sourceTarget,mode:'100644'})
      const ids=[pins.current,pins.next,request.sourceTarget,head],history=[]
      for(const oid of [...new Set(ids)]) {const facts=await transaction.commit(oid);history.push({oid,parents:facts.parents})}
      if(guides){history.length=0;for(const row of (await git(source,'rev-list','--parents',...ids)).split('\n')){const [oid,...parents]=row.split(' ');history.push({oid,parents})}}
      const sourceInventories=await Promise.all(ids.slice(0,3).map(async(oid,index)=>({commit:oid,treeOid:(await transaction.commit(oid)).tree,inventory:await evidence.writeBlob(canonicalBytes(inventories[index])),absentPaths:[]})))
      const context=captureUnitMaterial({...initial,collectedReport:report,reportBlob:await evidence.writeBlob(canonicalBytes(report)),history,sourceInventories,
        lock:{path:lockPath,before:{blob:beforeRef,text:before.toString()},preparedNext:patch?{blob:await evidence.writeBlob(patch.bytes),text:patch.text}:null},relevantSource:semantic.upstream})
      await mark('collect.complete');return {contexts:[context],grouping:{ambiguousExistingSubjects:JSON.parse(await readFile(groupingPath,'utf8'))},holds:[]}
    },
  }
  const request:LocalUpdateRequest={kind:'shared-update-local-request',schemaVersion:1,repository,devRepository:repository,sourceRepository:source,master,dev:master,sourceTarget:target,
    comparisonConfig:null,subjects:[subject],existing:null,lifecycle:null}
  const makeRunner=(hooks:LocalFaultHooks={})=>createLocalRunnerWithRuntime(runtime,{afterPhase:async(phase,journal)=>{
    await mark(`journal.${phase}`);await hooks.afterPhase?.(phase,journal)
  }})
  const runner=makeRunner()
  await mark('fixture.complete')
  return {root,source,repository,master,current,target,runtime,runner,request,subject,lockPath,contentPath,advance,authorityPath,runtimePath,groupingPath,mark,makeRunner,counts:()=>({collections,accessReads})}
}
export type Fixture=Awaited<ReturnType<typeof fixture>>
export const unit='sdk-manual:fixture'
export const readJson=async(path:string)=>JSON.parse(await readFile(path,'utf8'))
export async function originalState(f:Fixture) {
  return Promise.all([git(f.repository,'show-ref'),git(f.repository,'count-objects','-v'),git(f.repository,'status','--porcelain'),
    git(f.source,'show-ref'),git(f.source,'count-objects','-v'),git(f.source,'status','--porcelain')])
}
export async function files(root:string):Promise<Record<string,string>> {
  const result:Record<string,string>={}
  for(const entry of await readdir(root,{withFileTypes:true})) {
    if(entry.isDirectory())for(const [path,hash] of Object.entries(await files(join(root,entry.name))))result[`${entry.name}/${path}`]=hash
    else result[entry.name]=rawSha256(await readFile(join(root,entry.name)))
  }
  return result
}
export async function installed(f:Fixture) {
  const plan=join(f.root,'plan'),output=join(f.root,'installed')
  await f.mark('plan.start');expect((await f.runner.plan(f.request,plan)).status).toBe('planned');await f.mark('plan.complete')
  await f.mark('prepare.start');const result=await f.runner.prepare(f.request,plan,unit,output);await f.mark('prepare.complete',result)
  expect(result.status,result.reasons.join('\n')).toBe('prepared')
  return {plan,output,result}
}

/** Internal runtime seam -> shared production Guides collection body -> provider/B1
 * collector/build -> planner -> Git transaction (NOT the public factory's full chain).
 * Capability/launcher and authority acquisition are explicitly test-local substitutes.
 * This does NOT qualify the measured worker, real access policy or production authority. */
export async function guidesFixture(failure=false,authorityState:AuthorityObservation['updateState']='eligible-to-propose',spoofRoute?:'collection'|'context') {
  const started=process.hrtime.bigint(),root=await realpath(await mkdtemp(join(tmpdir(),'guides-local-runner-')))
  const mark=async(event:string)=>appendFile(join(root,'phase-timings.jsonl'),JSON.stringify({event,milliseconds:Number(process.hrtime.bigint()-started)/1e6})+'\n')
  await mark('fixture.start')
  const toolsHead=await git(process.cwd(),'rev-parse','HEAD')
  const d=await createBuildDemo(join(root,'inputs'))
  const repository=dirname(dirname(d.sharedDocs)),authorityPath=join(root,'synthetic-authority.json')
  await git(d.repo,'remote','add','origin','https://github.com/milvus-io/milvus-docs')
  await git(repository,'init','-q','-b','master','--template=');await git(repository,'add','shared-docs');await git(repository,'commit','-qm','synthetic Guides configuration')
  const master=await git(repository,'rev-parse','HEAD'),source=await readFile(join(d.repo,'site/en/build-pipeline.md'),'utf8')
  await write(d.repo,'site/en/build-pipeline.md',failure?source.replace('title: Pipeline example\n',''):source.replaceAll('Pipeline example','Forward pipeline example'))
  await git(d.repo,'add','.');await git(d.repo,'commit','-qm','actual Guides source change')
  const target=await git(d.repo,'rev-parse','HEAD'),subject={kind:'guides-page' as const,group:'guides' as const,pageId:'build-pipeline'}
  const authority={kind:'synthetic-guides-authority',subject,repository:'https://github.com/milvus-io/milvus-docs',track:'v3.0.x',state:authorityState}
  await writeFile(authorityPath,canonicalBytes(authority))
  const capture={root:process.cwd(),...bindClosure({kind:'shared-update-executable-closure',schemaVersion:1,
    hostTcb:{kind:'host-os-tcb',schemaVersion:1,policy:'host-os-tcb-v1',platform:process.platform,release:release(),architecture:process.arch,systemLibraries:'trusted-host-unmeasured'},
    entries:[],packageLocators:[],resolutions:[]},{kind:'shared-update-toolset',schemaVersion:1,runtime:{name:'synthetic-guides-runtime',version:'1',platform:process.platform,architecture:process.arch},flags:[],environment:[],dependencies:[]})}
  let launches=0,accessReads=0,authorityReads=0
  vi.spyOn(toolset,'describeTrustedToolset').mockImplementation(value=>{
    expect(value).toBe(capture)
    return {root:process.cwd(),commit:toolsHead,git:'/usr/bin/git',gitVersion:'synthetic-capability/actual-git',runtime:[],hostExclusions:[],
      access:{inspected:0,identity:null,homeRestriction:null,inspectors:[]}}
  })
  vi.spyOn(toolset,'retainTrustedAccessEvidence').mockImplementation(async(value,evidence)=>{
    expect(value).toBe(capture);accessReads++
    return evidence.writeBlob(canonicalBytes({kind:'synthetic-capability-access',observation:accessReads}))
  })
  vi.spyOn(toolset,'compareCandidateToolset').mockImplementation(async(value,candidate)=>{
    expect(value).toBe(capture)
    const original=await git(repository,'ls-tree','-r','-z',master),actual=await git(candidate.root,'ls-tree','-r','-z',candidate.commit)
    const entries=(raw:string)=>new Map(raw.split('\0').filter(Boolean).map(line=>{const [value,path]=line.split('\t');return [path,value]}))
    const before=entries(original),after=entries(actual)
    for(const path of new Set([...before.keys(),...after.keys()]))if(before.get(path)!==after.get(path)) {
      if(!candidate.dataPaths.includes(path)||toolset.protectedToolsetPath(path))throw new LocalTransactionHold('UNREVIEWED_CANDIDATE_DATA')
    }
  })
  vi.spyOn(toolset,'prepareTrustedLauncher').mockImplementation(async value=>{
    expect(value).toBe(capture)
    return {bin:root,cwd:process.cwd(),environment:{},run:async()=>{throw new Error('Unexpected test launcher entry')},
      async runGuidesCollector(data) {
        launches++;await mark(`collector.${launches}.start`)
        const selected=selectedWorkerInput.safeParse(data)
        const request=selected.success?selected.data.request:GuidesCollectionRequestSchema.parse(data)
        expect(request.trustedTools).toBe(toolsHead);expect(request.sourceRepository).toBe(d.repo)
        const collectedValue=await collectGuidesWithDependencies(request,{b1:{fetcher:new FakeImageFetcher(new Map([[externalImage,imageBytes]])),
          ...(selected.success?{github:publicGuidesReads(selected.data.archives)}:{})},
          authority:{async observe(input) {
            const bytes=await readFile(authorityPath),observed=JSON.parse(bytes.toString());authorityReads++
            expect(observed.kind).toBe('synthetic-guides-authority');expect(observed.subject).toEqual(input.subject)
            expect(observed.repository).toBe(input.pins.source.repository);expect(observed.track).toBe(input.pins.source.track)
            expect(['eligible-to-propose','unknown','retired']).toContain(observed.state)
            return {provider:'guides-retained-source',subject:input.subject,evidence:[input.retain(bytes)],updateState:observed.state,
              reasons:observed.state==='eligible-to-propose'?[]:['SYNTHETIC_AUTHORITY_UNAVAILABLE']}
          }}})
        const value=spoofRoute?structuredClone(collectedValue):collectedValue
        const forged='LIFECYCLE_ACQUIRE_PUBLICATION_ZIP_HTTP_418'
        if(spoofRoute==='collection')value.holds.push({subject,disposition:'hold',diagnostics:[{code:forged,message:'synthetic child hold',file:null,line:null}]})
        if(spoofRoute==='context')value.pages[0].context=captureUnitMaterial({...value.pages[0].context,holdReasons:[forged]})
        await writeFile(join(root,`collection-${launches}.json`),canonicalBytes(value))
        await mark(`collector.${launches}.complete`)
        // Synthetic adapter fixture: no real worker/group settlement is claimed.
        return {value,stdout:'',stderr:'',settlement:{pid:null,born:false,close:null,group:'unknown' as const,signals:[],cleanupErrors:[]}}
      }}
  })
  const request:LocalUpdateRequest={kind:'shared-update-local-request',schemaVersion:1,repository,devRepository:d.dev,sourceRepository:d.repo,
    master,dev:d.devCommit,sourceTarget:target,comparisonConfig:null,subjects:[subject],existing:null,lifecycle:null}
  const state=()=>Promise.all([repository,d.repo,d.dev].flatMap(path=>[git(path,'show-ref'),git(path,'status','--porcelain'),git(path,'count-objects','-v')]))
  const runner=createLocalRunnerWithRuntime({master,trustedTools:toolsHead,gitBinary:'/usr/bin/git',toolset:capture.material,closureBytes:capture.bytes,
    fresh:evidence=>toolset.retainTrustedAccessEvidence(capture,evidence),
    async dataPaths(transaction,heads) {
      const paths=new Set<string>()
      for(const head of heads)for(const entry of await transaction.tree(head))if(['shared-docs/guides/','content/en/guides/','content/en/byoc/'].some(prefix=>entry.path.startsWith(prefix)))paths.add(entry.path)
      return [...paths].sort()
    },
    compare:(transaction,commit,dataPaths)=>toolset.compareCandidateToolset(capture,{root:transaction.repository,commit,dataPaths:[...dataPaths]}),
    collect:input=>collectFixedGuidesUnits(capture,{},input)},{afterPhase:async phase=>mark(`journal.${phase}`)})
  await mark('fixture.complete')
  return {root,d,repository,master,toolsHead,target,subject,authority,authorityPath,request,runner,state,mark,counts:()=>({launches,accessReads,authorityReads})}
}

function originZip(files:Map<string,Uint8Array>) {
  const chunks:Buffer[]=[],entries:Buffer[]=[];let offset=0
  for(const [name,data] of files){const bytes=Buffer.from(data),nameBytes=Buffer.from(name);let crc=0xffffffff;for(const byte of bytes){crc^=byte;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}crc=(crc^0xffffffff)>>>0
    const local=Buffer.alloc(30),central=Buffer.alloc(46);local.writeUInt32LE(0x04034b50);local.writeUInt32LE(crc,14);local.writeUInt32LE(bytes.length,18);local.writeUInt32LE(bytes.length,22);local.writeUInt16LE(nameBytes.length,26)
    central.writeUInt32LE(0x02014b50);central.writeUInt32LE(crc,16);central.writeUInt32LE(bytes.length,20);central.writeUInt32LE(bytes.length,24);central.writeUInt16LE(nameBytes.length,28);central.writeUInt32LE(offset,42);chunks.push(local,nameBytes,bytes);entries.push(central,nameBytes);offset+=30+nameBytes.length+bytes.length}
  const directory=Buffer.concat(entries),end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50);end.writeUInt16LE(files.size,8);end.writeUInt16LE(files.size,10);end.writeUInt32LE(directory.length,12);end.writeUInt32LE(offset,16);return Buffer.concat([...chunks,directory,end])
}
/** API and signatures are fixture code; raw candidate/ancestry bytes are real Git objects. */
export async function remoteOrigin(f:Fixture,old:Awaited<ReturnType<typeof installed>>) {
  const scratch=join(old.output,'scratch.git'),candidate=old.result.candidate!
  const journal=await readJson(join(old.output,'journal.json')),snapshot=await readJson(join(old.output,'blobs',journal.snapshot.sha256))
  const plan=await readJson(join(old.output,'blobs',journal.plan.sha256)),proof=await readJson(join(old.output,'proof.json'))
  await git(f.repository,'fetch','--no-tags',scratch,candidate)
  const tree=await git(f.repository,'rev-parse',`${candidate}^{tree}`),time=Number(await git(f.repository,'show','-s','--format=%ct',candidate))+1
  const payload=`tree ${tree}\nparent ${candidate}\nauthor Fixture <fixture@example.test> ${time} +0000\ncommitter Fixture <fixture@example.test> ${time} +0000\n\n`
  const workflow=Buffer.from('name: producer\n'),workflowHash=rawSha256(workflow)
  const policy:RemotePolicy={host:'github.com',repositoryId:100,repositoryFullName:'example/zdoc',baseRef:'master',writerActorId:27,
    sealIdentity:{scheme:'github-app-author-v1',platformSignerActorId:99},allowedHeadPrefixes:['shared-update/'],checkAppId:10,checkName:'exact-validation',
    producer:{workflowId:8,workflowPath:'.github/workflows/producer.yml',workflowDefinitionSha256:workflowHash,actorId:7,event:'workflow_dispatch'},
    validator:{workflowId:9,workflowPath:'.github/workflows/validator.yml',workflowDefinitionSha256:workflowHash,actorId:7,event:'workflow_dispatch'},producerArtifactName:'producer',validatorArtifactName:'validator'}
  const seal:RemoteSealV1={kind:'shared-update-seal',schemaVersion:1,repositoryId:100,transactionId:'a'.repeat(64),unitKey:plan.unitKey,planSha256:digest('plan',plan),proofSha256:rawSha256(canonicalBytes(proof)),master:f.master,dev:f.master,preparedBase:proof.prepared.base,candidate,candidateTree:tree,previousSeal:null,preservedHumanHeads:[],runId:30,runAttempt:1}
  const message=encodeSealMessage(seal),signature='fixture signature\n',unsigned=payload+message
  const signed=payload.replace('\n\n',`\ngpgsig ${signature.trim()}\n\n`)+message
  const sealFile=join(f.root,'seal.raw');await writeFile(sealFile,signed)
  const oid=await git(f.repository,'hash-object','-w','-t','commit',sealFile)
  const members=new Map<string,Uint8Array>([['plan.json',canonicalBytes(plan)],['proof.json',canonicalBytes(proof)]])
  const retained=async(ref:{sha256:string})=>readFile(join(old.output,'blobs',ref.sha256))
  members.set('patch.raw',await retained(proof.patch))
  for(const ref of plan.reports)members.set(`reports/${ref.sha256}.json`,await retained(ref))
  for(const edit of plan.nextEdits)members.set(`locks/${edit.afterBlob.sha256}.yaml`,await retained(edit.afterBlob))
  members.set('provenance.json',canonicalBytes({kind:'shared-update-producer',schemaVersion:1,...Object.fromEntries(Object.entries(seal).filter(([key])=>!['kind','schemaVersion'].includes(key))),seal:oid,requestId:'producer-30',tools:f.master,workflowDefinitionSha256:workflowHash,members:[...members].map(([name,bytes])=>({name,sha256:rawSha256(bytes),bytes:bytes.length}))}))
  const evidence=await initializeEvidence({root:join(f.root,'remote-evidence'),repositories:[f.repository,f.source],owner:'remote-fixture'})
  const archive=originZip(members),artifact={id:30,name:'producer',expired:false,size_in_bytes:archive.length,digest:'sha256:'+rawSha256(archive),workflow_run:{id:30,repository_id:100,head_repository_id:100,head_sha:f.master,head_branch:'master'}}
  const state={master:f.master,dev:f.master,pulls:[] as unknown[],refs:new Map<string,string>()},requests:string[]=[]
  const transport:RemoteTransport=async request=>{
    requests.push(request.method+' '+request.path)
    const url=new URL(request.path,'https://api.github.com'),part=url.pathname.replace('/repos/example/zdoc','');let value:unknown
    if(part==='')value={id:100,full_name:'example/zdoc'}
    else if(part==='/pulls')value=state.pulls
    else if(part==='/git/matching-refs/heads/')value=[]
    else if(part.startsWith('/git/ref/heads/')){const ref=part.slice('/git/ref/heads/'.length),sha=ref==='master'?state.master:ref==='dev'?state.dev:state.refs.get(ref);if(sha)value={ref:'refs/heads/'+ref,object:{sha,type:'commit'}}}
    else if(part==='/actions/runs/30/attempts/1')value={id:30,run_attempt:1,repository:{id:100},head_repository:{id:100},head_sha:f.master,actor:{id:7},event:'workflow_dispatch',workflow_id:8,path:policy.producer.workflowPath,status:'completed',conclusion:'success',check_suite_id:50}
    else if(part==='/actions/workflows/8')value={id:8,path:policy.producer.workflowPath}
    else if(part==='/contents/'+policy.producer.workflowPath)value={type:'file',path:policy.producer.workflowPath,encoding:'base64',content:workflow.toString('base64')}
    else if(part==='/actions/runs/30/artifacts')value={total_count:1,artifacts:[artifact]}
    else if(part==='/actions/artifacts/30')value=artifact
    else if(part==='/actions/artifacts/30/zip')value=archive
    else if(part===`/commits/${oid}`)value={sha:oid,author:{id:27},committer:{id:99},parents:[{sha:candidate}],commit:{tree:{sha:tree},verification:{verified:true,reason:'valid',payload:unsigned,signature}}}
    else if(url.pathname==='/graphql')value={data:{repository:{databaseId:100,object:{oid,author:{user:{databaseId:27}},committer:{user:null},signature:{isValid:true,state:'VALID',wasSignedByGitHub:true,signer:{databaseId:99},payload:unsigned,signature}}}}}
    return {status:value===undefined?404:200,headers:{},body:value instanceof Uint8Array?value:canonicalBytes(value??null)}
  }
  const reads=createRemoteReads({policy,evidence,transport,approvedProducers:[{tools:f.master,...policy.producer,protocol:'shared-update-producer-v1'}]})
  // cat-file must preserve bytes rather than the text wrapper's trim operation.
  const rawObjects={read:async(oid:string,type:'commit'|'tree'|'blob')=>execFileSync('/usr/bin/git',['-C',f.repository,'cat-file',type,oid])}
  return {oid,reads,policy,evidence,objects:rawObjects,plan,proof,snapshot,seal,state,requests}
}

export async function installedGuides(f:Fixture) {
  const plan=join(f.root,'plan'),output=join(f.root,'installed')
  expect((await f.runner.plan(f.request,plan)).status).toBe('planned')
  const snapshot=await readJson(join(plan,'snapshot.json')),unitKey=snapshot.plans[0].unitKey
  const result=await f.runner.prepare(f.request,plan,unitKey,output)
  expect(result.status,result.reasons.join(';')).toBe('prepared');return {plan,output,result}
}
