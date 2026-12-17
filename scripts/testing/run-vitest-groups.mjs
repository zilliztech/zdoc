import {spawn,execFileSync} from 'node:child_process'
import {createHash,randomUUID} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {open,mkdir,mkdtemp,readFile,writeFile,realpath,stat,lstat,readdir,link} from 'node:fs/promises'
import {homedir} from 'node:os'
import {basename,dirname,isAbsolute,join,relative,resolve,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createRequire} from 'node:module'

const repository=fileURLToPath(new URL('../../',import.meta.url))
const require=createRequire(import.meta.url)
const reporter=fileURLToPath(new URL('./vitest-stop-reporter.mjs',import.meta.url))
const ISOLATED_SHARED_PHASES=[
  {name:'transactions',file:'packages/docs-tooling/src/shared-docs/testing/updates/transactions.test.ts'},
  {name:'local-runner-plan-prepare',file:'packages/docs-tooling/src/shared-docs/testing/updates/local-runner-plan-prepare.test.ts'},
  {name:'local-runner-recovery-history',file:'packages/docs-tooling/src/shared-docs/testing/updates/local-runner-recovery-history.test.ts'},
  {name:'local-runner-guides',file:'packages/docs-tooling/src/shared-docs/testing/updates/local-runner-guides.test.ts'},
  {name:'local-runner-remote-bridge',file:'packages/docs-tooling/src/shared-docs/testing/updates/local-runner-remote-bridge.test.ts'},
  {name:'update-prepare',file:'packages/docs-tooling/src/shared-docs/testing/updates/update-prepare.test.ts'},
]
export const HEAVY_FILES=ISOLATED_SHARED_PHASES.map(phase=>phase.file)
/** Names of the isolated shared-docs phases, for consumers that must cover the
 * complete partition (e.g. the CI phase-completeness contract). */
export const ISOLATED_SHARED_PHASE_NAMES=ISOLATED_SHARED_PHASES.map(phase=>phase.name)
/** The light selection is deterministically split into parallel CI jobs by
 * round-robin over the sorted discovered manifest, so these names must cover
 * the complete partition too. */
const LIGHT_PHASE_COUNT=3
export const LIGHT_PHASE_NAMES=Array.from({length:LIGHT_PHASE_COUNT},(_,slot)=>`light-${slot+1}`)
export const REFERENCE_FILE='packages/docs-tooling/src/reference/translationManifest.integration.test.ts'
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const within=(root,path)=>{const r=relative(root,path);return r===''||r!=='..'&&!r.startsWith(`..${sep}`)&&!isAbsolute(r)}
const jsonWrite=(path,value)=>writeFile(path,JSON.stringify(value,null,2)+'\n',{flag:'wx',mode:0o600})
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')

/** One monotonic budget for setup, children, transitions and final output.
 * The short duration is injectable only through this internal contract-test API.
 * Every continuation checks it before starting another operation or side effect.
 */
export async function withGateDeadline(work,{milliseconds=15*60*1000,evidenceRoot=null}={}) {
  const started=performance.now(),expires=started+milliseconds,owned=new Set()
  let stage='preflight',expired=false,rejectExpiry
  const error=new Error('Grouped gate 15-minute outer deadline exhausted')
  error.code='ZDOC_GATE_DEADLINE'
  const expiry=new Promise((_,reject)=>{rejectExpiry=reject})
  expiry.catch(()=>{})
  const expire=()=>{expired=true;rejectExpiry(error)}
  const timer=setTimeout(expire,milliseconds)
  const budget={evidenceRoot,deadline:Date.now()+milliseconds,
    elapsed(){return performance.now()-started},limitMs:milliseconds,
    check(){if(expired||performance.now()>=expires){expire();throw error}},
    remaining(){this.check();return Math.max(1,Math.ceil(expires-performance.now()))},
    get expired(){return expired||performance.now()>=expires},
    register(owner){owned.add(owner)},release(owner){owned.delete(owner)},
    async step(name,action){this.check();stage=name;const result=await Promise.race([action(),expiry]);this.check();return result}}
  try {
    const result=await Promise.race([work(budget),expiry])
    budget.check()
    return result
  } catch(cause) {
    const failure={success:false,failure:cause.message,stage,at:Date.now(),rawCountsComplete:false,
      owners:[...owned].map(o=>({pid:o.pid,directory:o.directory}))}
    // Record the abort before stopping this invocation's registered groups. A
    // preflight without a root still emits a retained stderr failure record.
    console.error(JSON.stringify(failure))
    // Diagnostic persistence must not hold the owned-group stop indefinitely.
    const record=async(name,value)=>{
      if(!budget.evidenceRoot)return
      let timeout
      try{await Promise.race([jsonWrite(join(budget.evidenceRoot,name),value),new Promise(resolve=>{timeout=setTimeout(resolve,250)})])}
      catch{/* The stderr record remains available if the evidence path fails. */}
      finally{clearTimeout(timeout)}
    }
    await record('gate-failure.json',failure)
    const stopped=await Promise.all([...owned].map(async o=>{
      let settled=false;const errors=[]
      try{settled=await o.stop()===true}catch(error){errors.push(cleanupError('stop',null,o.pid,error))}
      return {pid:o.pid,settled,cleanupErrors:[...o.cleanupErrors??[],...errors],signals:[...o.signals??[]],exit:o.exit??null,observedFailure:o.observedFailure??null}
    }))
    await record('gate-stop.json',{failure,stopped})
    throw cause
  } finally {clearTimeout(timer)}
}

const PHASE_NAMES=[...LIGHT_PHASE_NAMES,'reference-integration',...ISOLATED_SHARED_PHASE_NAMES]
export function parseOptions(args) {
  const options={scope:null,output:null,reporters:[],phases:null,continueOnFailure:false}
  for(let i=0;i<args.length;i++) {
    // Bare switches carry no value; checked before the value-consuming branch.
    if(args[i]==='--continue-on-failure'){options.continueOnFailure=true;continue}
    const [key,...rest]=args[i].split('='),value=rest.length?rest.join('='):args[++i]
    if(!value||value.startsWith('--'))throw new Error(`Missing value or unsupported option: ${key}`)
    if(key==='--scope'&&options.scope===null&&['all','shared-docs'].includes(value))options.scope=value
    else if(key==='--outputFile.json'&&options.output===null)options.output=resolve(value)
    else if(key==='--reporter'&&['default','json'].includes(value))options.reporters.push(value)
    else if(key==='--phases'&&options.phases===null) {
      const names=value.split(',').map(name=>name.trim())
      if(names.some(name=>!name)||new Set(names).size!==names.length)throw new Error('Invalid --phases selection: expected distinct comma-separated phase names')
      const unknown=names.filter(name=>!PHASE_NAMES.includes(name))
      if(unknown.length)throw new Error(`Unknown grouped-gate phase: ${unknown.join(', ')}`)
      options.phases=names
    }
    else throw new Error(`Unsupported grouped-gate option: ${key}; use direct Vitest for narrowed diagnostics`)
  }
  if(!options.scope)throw new Error('Expected --scope all or --scope shared-docs')
  if(options.continueOnFailure&&options.scope!=='all')throw new Error('--continue-on-failure is a full-scope diagnostic mode')
  return options
}

function normalizedFiles(files,root) {
  if(!Array.isArray(files)||!files.length)throw new Error('Empty or invalid file manifest')
  const normalized=files.map(file=>{
    if(typeof file!=='string'||!isAbsolute(file)||resolve(file)!==file||!within(root,file)||file===root)throw new Error('Invalid manifest path')
    return file
  })
  if(new Set(normalized).size!==normalized.length)throw new Error('Duplicate manifest file')
  return normalized.sort()
}
function equalFiles(actual,expected,root) {
  const a=normalizedFiles(actual,root),b=normalizedFiles(expected,root)
  if(JSON.stringify(a)!==JSON.stringify(b))throw new Error('File manifest mismatch')
}
export function partitionFiles(discovery,root,scope) {
  if(!['all','shared-docs'].includes(scope))throw new Error('Unknown gate scope')
  if(!Array.isArray(discovery)||discovery.some(x=>!x||typeof x!=='object'||x.projectName))throw new Error('Unsupported discovery manifest/project')
  const files=normalizedFiles(discovery.map(x=>x.file),root)
  if(scope==='shared-docs'&&files.some(f=>!within(join(root,'packages/docs-tooling/src/shared-docs'),f)))throw new Error('Out-of-scope discovered file')
  const isolated=[...scope==='all'?[{name:'reference-integration',file:REFERENCE_FILE}]:[],
    ...ISOLATED_SHARED_PHASES]
  const heavy=isolated.map(p=>join(root,p.file))
  if(heavy.some(f=>!files.includes(f)))throw new Error('Missing heavy test file')
  const lightFiles=files.filter(f=>!heavy.includes(f))
  if(!lightFiles.length)throw new Error('Empty light selection')
  // Deterministic round-robin over the sorted manifest: each file lands in
  // exactly one light sub-phase, and the parallel CI jobs stay disjoint and
  // exhaustive over this partition. Appending a new file after the sorted tail
  // keeps every existing file in its current phase; inserting earlier in sort
  // order re-buckets later files, which is safe because the partition is
  // re-derived from discovery on every run.
  const lightPhases=LIGHT_PHASE_NAMES.map((name,slot)=>({name,files:lightFiles.filter((_,index)=>index%LIGHT_PHASE_COUNT===slot),heavy:false}))
    .filter(phase=>phase.files.length)
  const phases=[...lightPhases,...isolated.map(p=>({name:p.name,files:[join(root,p.file)],heavy:true}))]
  equalFiles(phases.flatMap(p=>p.files),files,root)
  return {files,phases}
}

export function inspectEvents(text,{runId,expected,root,heavy,final=false}) {
  const chunks=text.split('\n'),tail=chunks.pop()
  if(final&&tail)throw new Error('Incomplete reporter event')
  let start=null,terminal=null,initialized=false,failure=null
  for(let i=0;i<chunks.length;i++) {
    const e=JSON.parse(chunks[i])
    if(!e||e.version!==1||e.runId!==runId||e.sequence!==i||terminal)throw new Error('Invalid or foreign reporter event')
    if(e.kind==='init'&&i===0&&Number.isSafeInteger(e.pid)&&e.pid>0)initialized=true
    else if(e.kind==='start'&&initialized&&!start) {
      equalFiles(e.files,expected,root)
      if(!Array.isArray(e.configuration)||!e.configuration.length)throw new Error('Missing resolved configuration')
      if(heavy&&e.configuration.some(c=>c.pool!=='forks'||c.maxWorkers!==1||c.isolate!==true))throw new Error('Heavy worker policy mismatch')
      start=e
    } else if(e.kind==='failure'&&initialized&&typeof e.name==='string')failure??=e
    else if(e.kind==='terminal'&&start&&Array.isArray(e.errors)&&Array.isArray(e.files)) {
      equalFiles(e.files.map(x=>x.file),expected,root)
      if(!['passed','failed','interrupted'].includes(e.reason)||e.files.some(x=>!['passed','failed','skipped'].includes(x.state)))throw new Error('Invalid terminal state')
      terminal=e
      if(e.reason!=='passed'||e.errors.length||e.files.some(x=>x.state==='failed'))failure??=e
    } else throw new Error('Unexpected reporter event sequence')
  }
  if(final&&(!start||!terminal))throw new Error('Missing reporter terminal')
  return {start,terminal,failure}
}

function cleanupError(operation,signal,pid,error) {
  return {operation,signal,processGroup:pid,code:error.code??null,message:error.message,at:Date.now()}
}
function groupAlive(pid,errors) {
  try{process.kill(-pid,0);return true}catch(error){
    if(error.code==='ESRCH')return false
    errors.push(cleanupError('probe',0,pid,error));return null
  }
}
async function stopGroup(pid,signals,graceMs,errors) {
  const initial=groupAlive(pid,errors)
  if(initial!==true)return initial===false
  for(const signal of ['SIGTERM','SIGKILL']) {
    try{process.kill(-pid,signal);signals.push({pid,signal,at:Date.now()})}catch(error){
      if(error.code==='ESRCH')return true
      errors.push(cleanupError('signal',signal,pid,error));return false
    }
    // Leader exit may precede group teardown. Wait the full monotonic grace,
    // rechecking early timers, before probing or escalating this signal round.
    const until=performance.now()+graceMs
    while(true) {
      const remaining=until-performance.now()
      if(remaining<=0)break
      await pause(Math.min(25,remaining))
    }
    const state=groupAlive(pid,errors)
    if(state!==true)return state===false
  }
  return false
}

/** Internal process primitive: each call owns only its newly detached POSIX group. */
export async function supervise({argv,cwd,env,directory,deadline,protocol=null,graceMs=1000,budget=null}) {
  if(!['darwin','linux'].includes(process.platform))throw new Error('Grouped test ownership supports macOS/Linux only')
  const beforeSpawn=()=>{budget?.check();if(Date.now()>=deadline)throw new Error('Grouped gate deadline expired before spawn')}
  beforeSpawn()
  await mkdir(directory,{mode:0o700})
  const stdout=await open(join(directory,'stdout'),'wx',0o600),stderr=await open(join(directory,'stderr'),'wx',0o600)
  const started=Date.now(),signals=[],cleanupErrors=[],persistenceErrors=[]
  let child,owner,stopping,exit=null,reason=null,spawnError=null,observed=null,settled=false,supervisorError=null
  const stopOwned=()=>stopping??=(cleanupErrors.length?Promise.resolve(false):child?.pid?stopGroup(child.pid,signals,graceMs,cleanupErrors):Promise.resolve(true))
  const persistError=(operation,error)=>{persistenceErrors.push({operation,code:error.code??null,message:error.message,at:Date.now()})}
  const interrupt=signal=>{reason??=`Supervisor interrupted: ${signal}`}
  const onInt=()=>interrupt('SIGINT'),onTerm=()=>interrupt('SIGTERM')
  process.on('SIGINT',onInt);process.on('SIGTERM',onTerm)
  try {
    beforeSpawn()
    child=spawn(argv[0],argv.slice(1),{cwd,env,detached:true,stdio:['ignore',stdout.fd,stderr.fd]})
    owner={pid:child.pid,directory,stop:stopOwned,cleanupErrors,signals,get exit(){return exit},get observedFailure(){return observed?.failure??null}};if(child.pid)budget?.register(owner)
    child.once('error',e=>{spawnError=e;reason??=`Spawn failed: ${e.message}`;exit={code:null,signal:null}})
    child.once('exit',(code,signal)=>{exit={code,signal}})
    await jsonWrite(join(directory,'owner.json'),{pid:child.pid??null,processGroup:child.pid??null,started,argv,cwd})
    while(true) {
      // The exit state is sampled before the event read. A child that exits during
      // the read is re-read on the next pass instead of being judged final with a
      // stale event file.
      const exited=exit!==null
      if(protocol) {
        try {
          const path=join(directory,'events.jsonl')
          const info=await stat(path)
          if(info.size>4*1024*1024)throw new Error('Reporter event channel exceeded bound; raw file retained')
          observed=inspectEvents(await readFile(path,'utf8'),{...protocol,final:exited})
          if(observed.failure)reason??='Reported test/module failure'
        }catch(e){if(e.code!=='ENOENT'||exited)reason??=`Reporter protocol: ${e.message}`}
      }
      if(budget?.expired||Date.now()>=deadline)reason??='Grouped gate 15-minute outer deadline exhausted'
      if(reason) {
        await jsonWrite(join(directory,'failure.json'),{reason,observed,exit,at:Date.now()})
        if(child.pid)settled=await stopOwned()
        break
      }
      if(exited)break
      await pause(25)
    }
    if(!exit&&child.pid) {
      const until=Date.now()+graceMs
      while(!exit&&Date.now()<until)await pause(25)
    }
    // A denied cleanup is already an unknown result. Do not probe/escalate
    // again through the natural-exit branch or retry the same rejected action.
    if(child.pid&&!settled&&!stopping) {
      const until=Date.now()+250
      let state=groupAlive(child.pid,cleanupErrors)
      while(state===true&&Date.now()<until){await pause(25);state=groupAlive(child.pid,cleanupErrors)}
      if(state===false)settled=true
      else {
        reason??=state===null?'Owned process group state unknown':'Owned child processes survived invocation exit'
        if(!await stat(join(directory,'failure.json')).catch(()=>null))await jsonWrite(join(directory,'failure.json'),{reason,observed,exit,at:Date.now()})
        if(state===true)settled=await stopOwned()
      }
    }
  } catch(error) {
    supervisorError={code:error.code??null,message:error.message,stack:error.stack,at:Date.now()}
    reason??=`Supervisor failed: ${error.message}`
    try{await jsonWrite(join(directory,'supervisor-error.json'),supervisorError)}catch(e){persistError('supervisor-error',e)}
    if(child?.pid)settled=await stopOwned()
  } finally {
    process.off('SIGINT',onInt);process.off('SIGTERM',onTerm)
    if(settled&&owner)budget?.release(owner)
    for(const [name,handle] of [['stdout',stdout],['stderr',stderr]]) {
      try{await handle.close()}catch(error){persistError(`close ${name}`,error);reason??=`Could not close ${name}`}
    }
  }
  const result={argv,cwd,started,ended:Date.now(),exitCode:exit?.code??null,signal:exit?.signal??null,reason,
    settled:spawnError?true:settled,signals,observed,cleanupErrors,supervisorError,persistenceErrors,
    cleanupStatus:cleanupErrors.length?'unknown':settled?'settled':child?.pid?'unsettled':'not-started',
    success:!reason&&!cleanupErrors.length&&!persistenceErrors.length&&exit?.code===0&&settled}
  try {
    await jsonWrite(join(directory,'receipt.json'),result)
    return {...result,receiptPersistence:'confirmed'}
  } catch(error) {
    persistError('receipt',error)
    result.success=false;result.reason??='Supervisor receipt persistence unconfirmed'
    console.error(JSON.stringify({supervisorFailure:{reason:result.reason,observedFailure:observed?.failure??null,cleanupErrors,persistenceErrors,exitCode:result.exitCode,settled:result.settled}}))
    return {...result,receiptPersistence:'unconfirmed'}
  }
}

export function validateRawReport(raw,expected,root) {
  if(!raw||raw.success!==true||raw.numFailedTests!==0||!Array.isArray(raw.testResults))throw new Error('Missing or unsuccessful raw result')
  equalFiles(raw.testResults.map(f=>f.name),expected,root)
  for(const file of raw.testResults) {
    if(file.status!=='passed'||!Array.isArray(file.assertionResults)||file.assertionResults.some(t=>!['passed','skipped','pending','todo'].includes(t.status)))throw new Error('Failed/incomplete file result')
  }
  const cases=raw.testResults.flatMap(f=>f.assertionResults)
  if(raw.numTotalTests!==cases.length||raw.numPassedTests!==cases.filter(t=>t.status==='passed').length)throw new Error('Raw result count mismatch')
}

/** The text printed for one reported test error. A framework failure keeps its
 * cause in the message and an opaque stack, so the message is printed ahead of
 * a stack that does not already carry it; ordinary stacks start with their own
 * assertion text and are printed unchanged. */
export function failureErrorText(error) {
  const message=String(error?.message??''),stack=error?.stack?String(error.stack):''
  if(!message)return stack||String(error)
  if(!stack||stack.includes(message))return stack||message
  return `${message}\n${stack}`
}

/** A failed phase must name its failure in the console. Retained evidence alone
 * leaves CI without the failing test, so the detail is printed before the gate
 * decides. The report never changes the gate outcome. */
async function reportPhaseFailure(phase,completed,directory) {
  try {
    const lines=[`${phase.name}: FAILED`]
    const reason=completed.receipt?.reason
    if(reason)lines.push(`reason: ${reason}`)
    const observed=completed.receipt?.observed?.failure
    if(observed) {
      lines.push(`failed: ${observed.file??'(unknown file)'} :: ${observed.name??'(unknown case)'}`)
      for(const error of observed.errors??[])lines.push(failureErrorText(error))
    }
    if(completed.error)lines.push(`report error: ${completed.error}`)
    const failed=completed.raw?.testResults?.flatMap(file=>(file.assertionResults??[])
      .filter(test=>test.status==='failed')
      .map(test=>`${file.name} :: ${test.fullName??test.title}\n${(test.failureMessages??[]).join('\n')}`))??[]
    for(const message of failed)lines.push(message)
    for(const name of ['stdout','stderr']) {
      const text=await readFile(join(directory,name),'utf8').catch(()=> '')
      if(text.trim())lines.push(`--- ${name} tail ---`,text.slice(-16000))
    }
    console.error(lines.join('\n'))
  } catch(error) {
    console.error(`Unable to report ${phase.name} failure detail: ${error.message}`)
  }
}

/** The declared platform skip inventory. Every skipped test must be declared for
 * the running platform, so a muted suite cannot pass as complete coverage. */
export function readPlatformSkipDeclaration(cwd,platform=process.platform) {
  const path=join(cwd,'scripts/testing/expected-platform-skips.json')
  let declaration
  try{declaration=JSON.parse(readFileSync(path,'utf8'))}
  catch(error){throw new Error(`Unreadable platform skip declaration: ${error.message}`)}
  if(declaration?.version!==1||!declaration.platforms||typeof declaration.platforms!=='object'||Array.isArray(declaration.platforms))throw new Error('Invalid platform skip declaration')
  const declared=declaration.platforms[platform]
  if(!declared||typeof declared!=='object'||Array.isArray(declared))throw new Error(`Missing platform skip declaration for ${platform}`)
  for(const [file,count] of Object.entries(declared)) {
    if(typeof file!=='string'||!file||!Number.isSafeInteger(count)||count<0)throw new Error('Invalid platform skip declaration entry')
  }
  return declared
}
/** Skipped and pending assertions per repository-relative test file. */
export function observedPlatformSkips(reports,root) {
  const observed={}
  for(const raw of reports??[])for(const file of raw?.testResults??[]) {
    const skipped=(file.assertionResults??[]).filter(test=>['skipped','pending','todo'].includes(test.status)).length
    if(!skipped)continue
    const name=relative(root,file.name)
    observed[name]=(observed[name]??0)+skipped
  }
  return observed
}
/** Declared values are the maximum skips a file may show on that platform. An
 * undeclared file that skips, or a file that exceeds its declared maximum, fails
 * the gate until the declaration is updated. A declared file that skips less is
 * not a failure: the coverage only grew. */
export function comparePlatformSkips(observed,declared) {
  const problems=[]
  for(const [file,count] of Object.entries(observed)) {
    if(!(file in declared))problems.push(`undeclared ${count} skipped test(s) in ${file}`)
    else if(count>declared[file])problems.push(`observed ${count} skipped test(s) in ${file} exceeds the declared maximum ${declared[file]}`)
  }
  return problems.sort()
}

export async function runPhases(phases,execute,{continueOnFailure=false}={}) {
  const completed=[]
  const runOne=async phase=>{
    try{return await execute(phase)}
    catch(e){return {name:phase.name,files:phase.files,success:false,error:e.message,raw:null,receipt:{exitCode:null,settled:false,reason:'Supervisor failed'}}}
  }
  // The phases run in order. The isolated phases are measured against their own
  // per-case deadlines, so running them together only adds scheduler contention:
  // a measured local run lost a 15s case to that contention.
  //
  // `continueOnFailure` keeps going after a failed phase so one local run
  // surfaces every failing phase instead of only the first (the CI gate keeps
  // the fail-fast default: its jobs are per-phase already).
  for(let index=0;index<phases.length;index++) {
    const phase=phases[index]
    const result=await runOne(phase)
    completed.push(result)
    if(!result.success&&!continueOnFailure)return {success:false,completed,unrun:phases.slice(index+1).flatMap(p=>p.files)}
  }
  const failed=completed.filter(phase=>!phase.success)
  if(failed.length)return {success:false,completed,unrun:[]}
  return {success:true,completed,unrun:[]}
}

export function summarizeReports(completed) {
  const reports=completed.filter(p=>Array.isArray(p.raw?.testResults)&&p.raw.testResults.every(f=>Array.isArray(f?.assertionResults)))
  const testResults=reports.flatMap(p=>p.raw.testResults),cases=testResults.flatMap(f=>f.assertionResults)
  const skipped=t=>['skipped','pending'].includes(t.status)
  const suites=Object.fromEntries(['numTotalTestSuites','numPassedTestSuites','numFailedTestSuites','numPendingTestSuites']
    .map(key=>[key,reports.reduce((sum,p)=>sum+(Number.isSafeInteger(p.raw[key])?p.raw[key]:0),0)]))
  const snapshot={}
  for(const phase of reports)for(const [key,value] of Object.entries(phase.raw.snapshot??{})) {
    if(typeof value==='number')snapshot[key]=(snapshot[key]??0)+value
    else if(typeof value==='boolean')snapshot[key]=(snapshot[key]??false)||value
    else if(Array.isArray(value))snapshot[key]=[...snapshot[key]??[],...value]
  }
  const observedFailures=completed.flatMap(p=>p.receipt?.observed?.failure?[{phase:p.name,event:p.receipt.observed.failure}]:[])
  return {...suites,snapshot,testResults,observedFailures,rawCountsComplete:reports.length===completed.length&&completed.every(p=>p.success),
    numTotalTests:cases.length,numPassedTests:cases.filter(t=>t.status==='passed').length,
    numFailedTests:cases.filter(t=>t.status==='failed').length,
    numPendingTests:reports.filter(p=>p.success).flatMap(p=>p.raw.testResults).flatMap(f=>f.assertionResults).filter(skipped).length,
    unqualifiedSkippedTests:reports.filter(p=>!p.success).flatMap(p=>p.raw.testResults).flatMap(f=>f.assertionResults).filter(skipped).length,
    numTodoTests:cases.filter(t=>t.status==='todo').length}
}

export function tempParentPath(platform,home,override) {
  if(typeof home!=='string'||!home||!isAbsolute(home)||resolve(home)!==home)throw new Error('Missing or unsafe home directory')
  const parent=override??join(home,'.cache/zdoc-vitest')
  if(!['darwin','linux'].includes(platform)||!isAbsolute(parent)||resolve(parent)!==parent||parent.split(sep).includes('.git'))throw new Error('Invalid grouped test temporary parent')
  return parent
}
async function canonicalCandidate(path) {
  const suffix=[];let existing=path
  while(true) {
    try{return join(await realpath(existing),...suffix.reverse())}
    catch(e){if(e.code!=='ENOENT')throw e;suffix.push(basename(existing));existing=dirname(existing)}
  }
}
async function directoryPins(path,{allowMissing=false}={}) {
  const pins=[]
  for(let current=path;;current=dirname(current)) {
    const s=await lstat(current,{bigint:true}).catch(e=>{if(allowMissing&&e.code==='ENOENT')return null;throw e})
    if(s) {
      if(!s.isDirectory()||s.isSymbolicLink())throw new Error('Directory ancestor alias or non-directory')
      const parent=dirname(current),names=parent===current?[]:await readdir(parent),name=basename(current)
      if(names.some(n=>n!==name&&n.toLocaleLowerCase('en-US')===name.toLocaleLowerCase('en-US')))throw new Error('Directory case alias')
      pins.push({path:current,device:s.dev.toString(),inode:s.ino.toString(),mode:Number(s.mode&0o777n),uid:s.uid.toString(),entries:(await readdir(current)).length})
    }
    if(dirname(current)===current)break
  }
  return pins
}
export async function verifyTemporaryRoot(layout) {
  for(const pin of layout.ancestors) {
    const s=await lstat(pin.path,{bigint:true})
    if(!s.isDirectory()||s.isSymbolicLink()||s.dev.toString()!==pin.device||s.ino.toString()!==pin.inode||Number(s.mode&0o777n)!==pin.mode||s.uid.toString()!==pin.uid)throw new Error('Temporary directory identity changed')
  }
}
export async function resolveProtectedInputs(cwd,output=null,budget=null) {
  const git=args=>execFileSync('git',['--no-replace-objects','rev-parse','--path-format=absolute',...args],{cwd,encoding:'utf8',timeout:Math.min(10000,budget?.remaining()??10000),killSignal:'SIGKILL'}).trim()
  const gitdir=await realpath(git(['--git-dir'])),common=await realpath(git(['--git-common-dir']))
  const paths=[await realpath(cwd),gitdir,common],pending=[git(['--git-path','objects'])],seen=new Set()
  if(process.env.GIT_ALTERNATE_OBJECT_DIRECTORIES) {
    const alternates=process.env.GIT_ALTERNATE_OBJECT_DIRECTORIES
    if(/["\0\r\n]/.test(alternates))throw new Error('Unsupported ambient object alternate path')
    pending.push(...alternates.split(':').filter(Boolean).map(p=>resolve(cwd,p)))
  }
  while(pending.length) {
    budget?.check()
    const objects=await realpath(pending.pop())
    if(seen.has(objects))continue
    if(seen.size>=256)throw new Error('Too many protected object stores')
    seen.add(objects);paths.push(objects)
    const file=join(objects,'info/alternates'),info=await stat(file).catch(e=>{if(e.code==='ENOENT')return null;throw e})
    if(info) {
      if(!info.isFile()||info.size>1024*1024)throw new Error('Unsupported object alternates')
      for(const line of (await readFile(file,'utf8')).split('\n').filter(Boolean)) {
        if(/[\0\r]/.test(line)||line.startsWith('"'))throw new Error('Unsupported object alternate path')
        pending.push(resolve(objects,line))
      }
    }
  }
  if(output)paths.push(await canonicalCandidate(output))
  return [...new Set(paths)]
}
export async function createTemporaryRoot(cwd,{platform=process.platform,home=homedir(),override=process.env.ZDOC_TEST_TMP_PARENT,protectedPaths=[],budget=null}={}) {
  // A dedicated user-owned parent avoids assuming a crowded system temp root is
  // equivalent to a retained-artifact layout. Existing directories are never chmodded.
  const requested=tempParentPath(platform,home,override)
  const homePins=await directoryPins(home)
  if(homePins[0].uid!==String(process.getuid()))throw new Error('Home directory must be owned by the current user')
  const initialPins=await directoryPins(requested,{allowMissing:true}),canonical=await canonicalCandidate(requested)
  const protectedActual=await Promise.all([cwd,...protectedPaths].map(canonicalCandidate))
  if(protectedActual.some(p=>within(p,canonical)||within(canonical,p))||canonical.split(sep).includes('.git'))throw new Error('Test temporary parent overlaps a protected input/output')
  const protectedIdentities=await Promise.all(protectedActual.map(p=>lstat(p,{bigint:true}).catch(e=>{if(e.code==='ENOENT')return null;throw e})))
  if(initialPins.some(pin=>protectedIdentities.some(s=>s&&s.dev.toString()===pin.device&&s.ino.toString()===pin.inode)))throw new Error('Physical alias of protected input/output')
  await verifyTemporaryRoot({ancestors:initialPins})
  budget?.check()
  await mkdir(canonical,{recursive:true,mode:0o700})
  await verifyTemporaryRoot({ancestors:initialPins})
  const parentInfo=await lstat(canonical)
  if(!parentInfo.isDirectory()||parentInfo.isSymbolicLink()||parentInfo.uid!==process.getuid()||(parentInfo.mode&0o777)!==0o700)throw new Error('Temporary parent must be an owned0700 directory, not a symlink')
  const parent=await realpath(canonical),parentPins=await directoryPins(canonical)
  if(parent!==canonical)throw new Error('Temporary parent changed during creation')
  budget?.check()
  const root=await mkdtemp(join(parent,'run-'))
  if(budget)budget.evidenceRoot=root
  budget?.check()
  await verifyTemporaryRoot({ancestors:parentPins})
  if(within(cwd,root)||root.split(sep).includes('.git'))throw new Error('Test temporary root must be outside the checkout and Git metadata')
  const info=await stat(root)
  if((info.mode&0o777)!==0o700||info.uid!==process.getuid())throw new Error('Temporary root is not privately owned')
  const ancestors=await directoryPins(root),layout={root,parent,ancestors,requested,protectedPaths:protectedActual,override:override??null,
    policy:'dedicated owned0700 ~/.cache/zdoc-vitest parent on macOS/Linux, or explicit ZDOC_TEST_TMP_PARENT; new canonical gate/phase roots; no chmod, cleanup or global TMPDIR change'}
  await verifyTemporaryRoot(layout);return layout
}
function sourceIdentity(cwd,budget) {
  const files=['package.json','vitest.config.ts','scripts/testing/run-vitest-groups.mjs','scripts/testing/vitest-stop-reporter.mjs','scripts/testing/run-vitest-groups.test.mjs','scripts/testing/expected-platform-skips.json']
  // A tracked diff can exceed the default 1 MiB capture buffer. The identity hash
  // needs the complete diff, so the bound is raised instead of failing the preflight.
  const git=args=>execFileSync('git',args,{cwd,timeout:Math.min(10000,budget.remaining()),killSignal:'SIGKILL',maxBuffer:256*1024*1024})
  return {head:git(['rev-parse','HEAD']).toString().trim(),
    trackedDiffSha256:sha(git(['diff','HEAD','--binary','--no-ext-diff','--no-textconv'])),
    harnessSha256:sha(Buffer.concat(files.flatMap(file=>[Buffer.from(file+'\0'),readFileSync(join(cwd,file)),Buffer.from('\0')])))}
}

async function boundFile(path,expected=null,maxBytes=64*1024*1024) {
  const info=await lstat(path,{bigint:true})
  if(!info.isFile()||info.size>BigInt(maxBytes))throw new Error('Invalid report/evidence file')
  const bytes=await readFile(path),binding={path,bytes:bytes.length,sha256:sha(bytes),device:String(info.dev),inode:String(info.ino)}
  const after=await lstat(path,{bigint:true})
  if(after.dev!==info.dev||after.ino!==info.ino||after.size!==info.size||BigInt(bytes.length)!==info.size)throw new Error('Report identity changed while reading')
  if(expected&&JSON.stringify(binding)!==JSON.stringify(expected))throw new Error('Report/evidence binding mismatch')
  return {binding,bytes}
}

/** Provisional reports never grant qualification. All fallible report work is
 * inside the execution budget; this returns an immutable, measured verdict.
 */
export async function prepareGateReports(aggregate,paths,budget) {
  const terminalPath=join(aggregate.evidenceRoot,'terminal.json'),runId=aggregate.runId
  const {success:phaseResultsPassed,...details}=aggregate
  const report={...details,phaseResultsPassed,qualification:'provisional; requires validated committed terminal',terminalPath}
  const reports=[]
  for(const path of paths) {
    await budget.step('report directory',()=>mkdir(dirname(path),{recursive:true}))
    await budget.step('provisional report',()=>jsonWrite(path,report))
    reports.push((await budget.step('report binding',()=>boundFile(path))).binding)
  }
  const phases=[]
  for(const phase of aggregate.phases) {
    const base=join(aggregate.evidenceRoot,phase.name)
    const capture=async file=>{
      try{return (await budget.step('phase evidence binding',()=>boundFile(join(base,file)))).binding}
      catch(error){if(!phaseResultsPassed&&error.code==='ENOENT')return null;throw error}
    }
    phases.push({...phase,raw:await capture('raw.json'),receipt:await capture('receipt.json')})
  }
  let discovery=null
  try{discovery=(await budget.step('discovery evidence binding',()=>boundFile(join(aggregate.evidenceRoot,'discovery.json')))).binding}
  catch(error){if(phaseResultsPassed||error.code!=='ENOENT')throw error}
  const verdict={version:3,runId,terminalPath,reports,phases,scope:aggregate.scope,discovery,selectedPhases:aggregate.selectedPhases,
    execution:{status:phaseResultsPassed?'passed':'failed',elapsedMs:budget.elapsed(),limitMs:budget.limitMs}}
  // Validate the exact artifact relationships before freezing; settlement only
  // persists/confirms these bytes and never runs tests or copies reports.
  await budget.step('prepared verdict validation',()=>validateGateVerdict(verdict,paths[0]))
  verdict.execution.elapsedMs=budget.elapsed();budget.check()
  return {terminalPath,reportPath:paths[0],terminalBytes:JSON.stringify(verdict,null,2)+'\n'}
}

async function validateGateVerdict(verdict,reportPath) {
  if(verdict?.version!==3||!['all','shared-docs'].includes(verdict.scope)||typeof verdict.runId!=='string'||!verdict.runId||
    !Array.isArray(verdict.reports)||!verdict.reports.length||verdict.reports.length>2||
    new Set(verdict.reports.map(r=>r.path)).size!==verdict.reports.length||
    !verdict.reports.some(r=>r.path===reportPath)||!Array.isArray(verdict.phases))throw new Error('Invalid terminal manifest')
  const execution=verdict.execution
  if(!['passed','failed'].includes(execution?.status)||!Number.isFinite(execution.elapsedMs)||execution.elapsedMs<0||
    !Number.isFinite(execution.limitMs)||execution.limitMs<=0||execution.limitMs>15*60*1000||execution.elapsedMs>=execution.limitMs)throw new Error('Invalid measured execution verdict')
  let report
  for(const binding of verdict.reports) {
    const value=JSON.parse((await boundFile(binding.path,binding)).bytes)
    if(value.runId!==verdict.runId||value.scope!==verdict.scope||value.terminalPath!==verdict.terminalPath||
      value.terminalPath!==join(value.evidenceRoot,'terminal.json')||value.success!==undefined||
      value.qualification!=='provisional; requires validated committed terminal'||value.phaseResultsPassed!==(execution.status==='passed'))throw new Error('Invalid provisional report identity')
    if(binding.path===reportPath)report=value
  }
  let policy
  if(execution.status==='passed') {
    if(!Array.isArray(verdict.selectedPhases)||!verdict.selectedPhases.length||
      new Set(verdict.selectedPhases).size!==verdict.selectedPhases.length)throw new Error('Invalid phase selection manifest')
    if(verdict.discovery?.path!==join(report.evidenceRoot,'discovery.json'))throw new Error('Missing bound discovery')
    const discovery=JSON.parse((await boundFile(verdict.discovery.path,verdict.discovery)).bytes)
    policy=partitionFiles(discovery,report.checkout,verdict.scope)
    // The expected phases are the full partition intersected with the recorded
    // selection, while discoveredFiles stays pinned to the complete manifest.
    const expectedPhases=policy.phases.filter(p=>verdict.selectedPhases.includes(p.name))
    if(expectedPhases.length!==verdict.selectedPhases.length)throw new Error('Unknown selected phase')
    if(verdict.phases.length!==expectedPhases.length||report.phases.length!==expectedPhases.length||
      report.unrunFiles.length||report.unaccountedFiles.length||!report.rawCountsComplete)throw new Error('Incomplete successful phase manifest')
    equalFiles(policy.files,report.discoveredFiles,report.checkout)
    for(const [i,expected] of expectedPhases.entries()) {
      if(verdict.phases[i].name!==expected.name||report.phases[i].name!==expected.name)throw new Error('Unexpected phase order or name')
      equalFiles(verdict.phases[i].files,expected.files,report.checkout)
    }
  }
  for(const phase of verdict.phases) {
    const summary=report.phases.find(p=>p.name===phase.name)
    const {raw,receipt,...terminalSummary}=phase
    if(!summary||JSON.stringify(summary)!==JSON.stringify(terminalSummary))throw new Error('Phase summary mismatch')
    const rawData=raw?JSON.parse((await boundFile(raw.path,raw)).bytes):null
    const receiptData=receipt?JSON.parse((await boundFile(receipt.path,receipt)).bytes):null
    if(execution.status==='passed') {
      if(!phase.success||phase.exitCode!==0||!phase.settled||!receiptData?.success||receiptData.exitCode!==0||!receiptData.settled||
        receiptData.observed?.terminal?.reason!=='passed'||receiptData.observed.terminal.errors.length)throw new Error('Non-passing phase terminal')
      equalFiles(receiptData.observed.terminal.files.map(f=>f.file),phase.files,report.checkout)
      const start=receiptData.observed.start
      if(!start)throw new Error('Missing phase start evidence')
      equalFiles(start.files,phase.files,report.checkout)
      if(policy.phases.find(p=>p.name===phase.name).heavy&&(!Array.isArray(start.configuration)||!start.configuration.length||
        start.configuration.some(c=>c.pool!=='forks'||c.maxWorkers!==1||c.isolate!==true)))throw new Error('Isolated phase worker policy mismatch')
      validateRawReport(rawData,phase.files,report.checkout)
    }
  }
  return {success:execution.status==='passed',committed:true,executionStatus:execution.status,
    commandStatus:'not-established-by-artifacts',report,terminal:verdict}
}

/** The only artifact qualification reader. A committed execution result does
 * not prove that the CLI received acknowledgment or exited successfully. */
export async function readGateReport(reportPath) {
  try {
    reportPath=resolve(reportPath)
    const report=JSON.parse((await boundFile(reportPath)).bytes)
    if(report.terminalPath!==join(report.evidenceRoot,'terminal.json'))throw new Error('Invalid terminal location')
    const terminal=JSON.parse((await boundFile(report.terminalPath,null,128*1024)).bytes)
    return await validateGateVerdict(terminal,reportPath)
  } catch(error){return {success:false,committed:false,executionStatus:'unknown',commandStatus:'not-established-by-artifacts',reason:error.message}}
}

/** Single attempt after the execution verdict is frozen. A publish call can
 * commit and lose its acknowledgment; unknown command delivery is not rollback.
 * Short limits/publish injection are private contract seams, never CLI options.
 */
export async function settleGateVerdict(prepared,{milliseconds=1000,publish=link,confirm=readGateReport}={}) {
  const started=performance.now();let aborted=false,timer
  const check=()=>{if(aborted||performance.now()-started>=milliseconds)throw new Error('Terminal settlement deadline exhausted')}
  const attempt=async()=>{
    const staged=join(dirname(prepared.terminalPath),'terminal-staged.json')
    check();const handle=await open(staged,'wx',0o600)
    try {check();await handle.writeFile(prepared.terminalBytes);check();await handle.sync();check()}
    finally{await handle.close()}
    check();await publish(staged,prepared.terminalPath);check()
    const verified=await confirm(prepared.reportPath);check()
    if(!verified.committed)throw new Error(`Terminal confirmation failed: ${verified.reason}`)
    return {...verified,settlementStatus:'acknowledged',commandStatus:verified.success?'passed':'failed'}
  }
  try {
    return await Promise.race([attempt(),new Promise((_,reject)=>{timer=setTimeout(()=>{aborted=true;reject(new Error('Terminal settlement deadline exhausted'))},milliseconds)})])
  } catch(error) {
    aborted=true
    const result={success:false,committed:null,executionStatus:'unknown',commandStatus:'unknown',settlementStatus:'unknown',reason:error.message,
      reportPath:prepared.reportPath,terminalPath:prepared.terminalPath}
    console.error(JSON.stringify(result));return result
  } finally{clearTimeout(timer)}
}

/** The reason a failed gate must be reported with. An unknown settlement means
 * vitest was stopped before its JSON report was written, so there is no report
 * at all; dropping to the settlement reason keeps the failure explainable
 * instead of raising a TypeError over the missing report. */
export function gateFailureReason(result) {
  return result.report?.failure??result.reason??'unknown failure'
}

export async function runGate(options) {
  const prepared=await withGateDeadline(async budget=>{
    const started=Date.now(),deadline=budget.deadline,step=(name,action)=>budget.step(name,action)
    const cwd=await step('checkout preflight',()=>realpath(repository))
    if(!['darwin','linux'].includes(process.platform))throw new Error('Grouped gates support macOS/Linux process ownership only')
    if(options.output&&await step('output preflight',()=>stat(options.output).catch(e=>{if(e.code==='ENOENT')return null;throw e})))throw new Error('Requested aggregate output already exists; preserve or choose a fresh path')
    const protectedPaths=await step('Git preflight',()=>resolveProtectedInputs(cwd,options.output,budget))
    const layout=await step('temporary directory preflight',()=>createTemporaryRoot(cwd,{protectedPaths,budget})),root=layout.root
    const before=await step('source preflight',()=>sourceIdentity(cwd,budget)),vitest=join(dirname(require.resolve('vitest/package.json')),'vitest.mjs')
    const filters=options.scope==='shared-docs'?['packages/docs-tooling/src/shared-docs']:[]
    await step('setup record',()=>jsonWrite(join(root,'setup.json'),{started,deadline,cwd,scope:options.scope,layout,before,
      environment:{node:process.version,platform:process.platform,VITEST_MAX_WORKERS:process.env.VITEST_MAX_WORKERS??null,CI:process.env.CI??null}}))
    console.log(`Grouped Vitest evidence: ${root}`)
    let manifest=[],selectedFiles=[],selectedPhaseNames=[],expectedPhaseCount=0,result={success:false,completed:[],unrun:[]},failure=null,observedSkips={}
    try {
      const discovery=join(root,'discovery.json')
      await step('discovery identity',()=>verifyTemporaryRoot(layout))
      const discovered=await step('discovery',()=>supervise({argv:[process.execPath,vitest,'list',...filters,'--filesOnly',`--json=${discovery}`],cwd,
        env:{...process.env,TMPDIR:root},directory:join(root,'discovery'),deadline,budget}))
      if(!discovered.success)throw new Error('Test discovery failed; see retained discovery logs/receipt')
      await step('discovery result identity',()=>verifyTemporaryRoot(layout))
      const partition=partitionFiles(JSON.parse(await step('discovery manifest',()=>readFile(discovery,'utf8'))),cwd,options.scope)
      manifest=partition.files
      // A --phases subset narrows execution to the selected names while the
      // partition evidence (manifest.json/discoveredFiles) stays the complete
      // discovered manifest: validateGateVerdict re-derives the expected phases
      // as partition ∩ selectedPhases and keeps pinning the full file manifest.
      const selectedPhases=options.phases
        ?partition.phases.filter(p=>options.phases.includes(p.name))
        :partition.phases
      if(!selectedPhases.length)throw new Error('Phase selection matched no partition phase')
      // A partially applicable selection must fail loudly: silently running the
      // applicable subset would pass CI while the request was never honored.
      if(options.phases&&selectedPhases.length!==options.phases.length)throw new Error('Phase selection includes phases outside the scope partition')
      selectedFiles=selectedPhases.flatMap(p=>p.files)
      selectedPhaseNames=selectedPhases.map(p=>p.name)
      expectedPhaseCount=selectedPhases.length
      await step('partition record',()=>jsonWrite(join(root,'manifest.json'),partition))
      result=await runPhases(selectedPhases,async phase=>{
        const directory=join(root,phase.name),temp=join(root,`${phase.name}-tmp`),runId=randomUUID()
        await step(`${phase.name} identity`,()=>verifyTemporaryRoot(layout))
        await step(`${phase.name} temporary root`,()=>mkdir(temp,{mode:0o700}))
        const phaseLayout={ancestors:await step(`${phase.name} pins`,()=>directoryPins(temp))}
        await step(`${phase.name} root recheck`,()=>verifyTemporaryRoot(layout))
        await step(`${phase.name} phase recheck`,()=>verifyTemporaryRoot(phaseLayout))
        const rawPath=join(directory,'raw.json'),argv=[process.execPath,vitest,'run',...phase.files,'--allowOnly=false',
          '--reporter=default','--reporter=json',`--reporter=${reporter}`,`--outputFile.json=${rawPath}`,
          ...(phase.heavy?['--pool=forks','--isolate','--maxWorkers=1','--bail=1']:[])]
        console.log(`Starting ${phase.name}: ${phase.files.length} complete files${phase.heavy?' (one worker)':''}`)
        const receipt=await step(phase.name,()=>supervise({argv,cwd,env:{...process.env,...phase.heavy?{VITEST_MAX_WORKERS:'1'}:{},TMPDIR:temp,ZDOC_TEST_RUN_ID:runId,ZDOC_TEST_EVENTS:join(directory,'events.jsonl')},
          directory,deadline,budget,protocol:{runId,expected:phase.files,root:cwd,heavy:phase.heavy}}))
        let raw=null,error=null
        try {
          await step(`${phase.name} completed root`,()=>verifyTemporaryRoot(layout))
          await step(`${phase.name} completed phase`,()=>verifyTemporaryRoot(phaseLayout))
          raw=JSON.parse(await step(`${phase.name} raw report`,()=>readFile(rawPath,'utf8')))
          validateRawReport(raw,phase.files,cwd)
        }catch(e){error=e.message}
        const completed={name:phase.name,files:phase.files,success:receipt.success&&!error,receipt,raw,error}
        await step(`${phase.name} validated record`,()=>jsonWrite(join(directory,'validated.json'),{success:completed.success,error,rawPath,temporaryIdentity:phaseLayout}))
        console.log(`${phase.name}: ${completed.success?'PASS':'FAIL'}; evidence ${directory}`)
        if(!completed.success)await reportPhaseFailure(phase,completed,directory)
        return completed
      },{continueOnFailure:options.continueOnFailure})
      const declaredSkips=await step('platform skip declaration',()=>readPlatformSkipDeclaration(cwd))
      observedSkips=observedPlatformSkips(result.completed.map(phase=>phase.raw).filter(Boolean),cwd)
      const skipProblems=result.completed.every(phase=>phase.success)?comparePlatformSkips(observedSkips,declaredSkips):[]
      if(skipProblems.length)failure??=`Platform skip declaration mismatch: ${skipProblems.join('; ')}`
    } catch(e){failure??=e.message}
    const after=await step('final source identity',()=>sourceIdentity(cwd,budget))
    if(JSON.stringify(before)!==JSON.stringify(after))failure??='Source identity changed during grouped gate'
    const success=!failure&&result.success&&expectedPhaseCount>0&&result.completed.length===expectedPhaseCount
    const reports=summarizeReports(result.completed)
    reports.rawCountsComplete&&=expectedPhaseCount>0&&result.completed.length===expectedPhaseCount&&!result.unrun.length
    const aggregate={success,runId:randomUUID(),checkout:cwd,startTime:started,endTime:Date.now(),evidenceRoot:root,scope:options.scope,before,after,failure,
      platformSkips:{platform:process.platform,observed:observedSkips},selectedPhases:selectedPhaseNames,
      discoveredFiles:manifest,phases:result.completed.map(p=>({name:p.name,files:p.files,success:p.success,exitCode:p.receipt.exitCode,settled:p.receipt.settled,error:p.error,reason:p.receipt.reason,cleanupStatus:p.receipt.cleanupStatus??'unknown',cleanupErrors:p.receipt.cleanupErrors??[],receiptPersistence:p.receipt.receiptPersistence??'unconfirmed'})),
      unrunFiles:result.unrun,unaccountedFiles:selectedFiles.filter(file=>!reports.testResults.some(f=>f.name===file)),...reports,
      qualification:success?'Complete discovered selection passed and every owned group settled':'Failed/incomplete; raw counts cover only available reports, unrun files and cancelled tests are not ordinary platform skips'}
    await step('final root identity',()=>verifyTemporaryRoot(layout))
    return prepareGateReports(aggregate,[join(root,'aggregate.json'),...options.output?[options.output]:[]],budget)
  })
  const result=await settleGateVerdict(prepared),report=result.report
  if(result.settlementStatus==='acknowledged')console.log(`${result.success?'PASS':'FAIL'} grouped ${options.scope}${options.phases?` (${options.phases.join(',')})`:''}: ${report.rawCountsComplete?`${report.numPassedTests} passed, ${report.numFailedTests} failed, ${report.numPendingTests} skipped`:`INCOMPLETE raw counts; at least ${report.observedFailures.length} observed failure event(s)`}; ${report.evidenceRoot}`)
  // The aggregate reason names the failing condition, so it belongs in the log
  // and not only inside the retained report.
  if(!result.success)console.error(`grouped ${options.scope} failure: ${gateFailureReason(result)}`)
  return result
}

export function finishGateCommand(result) {
  if(result.settlementStatus==='unknown'||result.report?.phases.some(p=>p.settled!==true))process.exit(1)
  process.exitCode=result.success?0:1
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  try{finishGateCommand(await runGate(parseOptions(process.argv.slice(2))))}
  catch(e){console.error(e.stack??e);if(e.code==='ZDOC_GATE_DEADLINE')process.exit(1);process.exitCode=1}
}
