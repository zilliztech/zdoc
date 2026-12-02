const test = require('node:test')
const assert = require('node:assert/strict')
const {DEFAULT_BASE, changedPaths, parseArgs, preflightBase, renderSummary, runVerifyMeta, touchesDir} = require('./verify-rest-meta')

const NODE = process.execPath
const GENERATOR = `${NODE} packages/docs-tooling/src/reference/rest/conformance/inventory/generate-inventory.mjs`
const FORMAT = `${NODE} packages/docs-tooling/src/reference/rest/index.js rest-upstream-format`
const LIFECYCLE = `${NODE} scripts/verify-rest-lifecycle-evidence.mjs`
const SELECTOR = path => `${NODE} scripts/docs-workflow/select-tests-for-changes.js --json ${path}`
const SMOKE = `${NODE} scripts/rest-upstream/smoke-integrated-spec.mjs`
const AUDIT = `${NODE} scripts/rest-upstream/fragment-audit-report.mjs --json`
const LS_REMOTE = 'git ls-remote origin master'
const PS_CHECK = '/bin/sh -c ps -eo command 2>/dev/null | grep "[r]un-vitest-groups" || true'
const REMOTE_SHA = '1'.repeat(40)

function fakeSpawn(log, outcomes = {}) {
  // Preflight defaults keep existing scenarios focused on their own steps:
  // a fresh base and no concurrent grouped-gate run.
  const defaults = {
    [LS_REMOTE]: {stdout: `${REMOTE_SHA}\trefs/heads/master\n`},
    [PS_CHECK]: {stdout: ''},
  }
  return (file, args, options) => {
    const command = [file, ...args].join(' ')
    log.push({command, stdio: options?.stdio})
    const canned = outcomes[command] !== undefined ? outcomes[command] : defaults[command]
    return {status: 0, stdout: '', stderr: '', ...(canned === undefined ? {} : canned)}
  }
}

function gitFake({tracked = [], untracked = [], inventoryDirty = '', localSha = REMOTE_SHA, behindCount = '0'} = {}) {
  return args => {
    if (args[0] === 'diff' && args[1] === '--name-only') return tracked.join('\n')
    if (args[0] === 'ls-files') return untracked.join('\n')
    if (args[0] === 'status') return inventoryDirty
    if (args[0] === 'rev-parse') return `${localSha}\n`
    if (args[0] === 'rev-list' && args[1] === '--count') return `${behindCount}\n`
    throw new Error(`unexpected git call: ${args.join(' ')}`)
  }
}

test('parseArgs defaults to the origin base and collects positional paths', () => {
  const args = parseArgs(['a', 'b'])
  assert.equal(args.base, DEFAULT_BASE)
  assert.equal(args.base, 'origin/master')
  assert.deepEqual(args.paths, ['a', 'b'])
  assert.equal(args.skipPnpm, false)
  assert.equal(args.skipSmoke, false)
  assert.equal(args.allowStaleBase, false)
  assert.equal(args.json, false)
})

test('parseArgs accepts --base, flags, and a -- separator', () => {
  const args = parseArgs(['--base', 'origin/main', '--skip-pnpm', '--skip-smoke', '--allow-stale-base', '--json', '--', 'x', '--weird'])
  assert.equal(args.base, 'origin/main')
  assert.equal(args.skipPnpm, true)
  assert.equal(args.skipSmoke, true)
  assert.equal(args.allowStaleBase, true)
  assert.equal(args.json, true)
  assert.deepEqual(args.paths, ['x', '--weird'])
  assert.throws(() => parseArgs(['--unknown']), /Unsupported argument/)
  assert.throws(() => parseArgs(['--base']), /Usage/)
})

test('changedPaths merges tracked and untracked edits and dedupes', () => {
  const paths = changedPaths({
    base: 'origin/master',
    explicit: [],
    gitFn: gitFake({tracked: ['a.json', 'b.json'], untracked: ['b.json', 'c.test.js']}),
  })
  assert.deepEqual(paths, ['a.json', 'b.json', 'c.test.js'])
})

test('changedPaths uses explicit paths verbatim', () => {
  const paths = changedPaths({base: 'origin/master', explicit: ['one.js'], gitFn: () => {
    throw new Error('git must not run for explicit paths')
  }})
  assert.deepEqual(paths, ['one.js'])
})

test('touchesDir covers the directory itself and children, not siblings', () => {
  const dir = 'packages/x/meta/openapi'
  assert.equal(touchesDir(dir, dir), true)
  assert.equal(touchesDir(`${dir}/04.json`, dir), true)
  assert.equal(touchesDir('packages/x/meta/openapi-other/04.json', dir), false)
  assert.equal(touchesDir('packages/x/meta/lifecycle-evidence/a.json', dir), false)
})

test('preflightBase fails on a stale base and names the fix', () => {
  const steps = []
  const record = (name, command, status, detail) => steps.push({name, command, status, detail})
  const ok = preflightForTest({record, localSha: '2'.repeat(40)})
  assert.equal(ok, false)
  const preflight = steps[0]
  assert.equal(preflight.status, 'fail')
  assert.match(preflight.detail, /diverges from origin/)
  assert.match(preflight.detail, /merge origin\/master into this branch/)
})

test('preflightBase tolerates a stale base only under --allow-stale-base', () => {
  const steps = []
  const record = (name, command, status, detail) => steps.push({name, command, status, detail})
  assert.equal(preflightForTest({record, localSha: '2'.repeat(40), allowStaleBase: true}), true)
  assert.equal(steps[0].status, 'pass')
  assert.match(steps[0].detail, /tolerated by --allow-stale-base/)
})

test('preflightBase skips for a non-remote-tracking base', () => {
  const steps = []
  const record = (name, command, status, detail) => steps.push({name, command, status, detail})
  const args = {base: 'HEAD', allowStaleBase: false, skipSmoke: true}
  assert.equal(preflightForTest({record, args}), true)
  assert.equal(steps[0].status, 'skipped')
  assert.match(steps[0].detail, /not remote-tracking/)
})

test('preflightBase fails when the branch is behind the fetched base in default mode', () => {
  const steps = []
  const record = (name, command, status, detail) => steps.push({name, command, status, detail})
  assert.equal(preflightForTest({record, behindCount: '2'}), false)
  assert.equal(steps[0].status, 'fail')
  assert.match(steps[0].detail, /branch is 2 commit\(s\) behind/)
  assert.match(steps[0].detail, /master-side changes/)
})

test('preflightBase skips the behind check for explicit paths and tolerates it under the flag', () => {
  const steps = []
  const record = (name, command, status, detail) => steps.push({name, command, status, detail})
  assert.equal(preflightForTest({record, behindCount: '2', explicitPaths: true}), true)
  assert.match(steps[0].detail, /base fresh/)
  const tolerated = []
  const record2 = (name, command, status, detail) => tolerated.push({name, command, status, detail})
  assert.equal(preflightForTest({record: record2, behindCount: '2', allowStaleBase: true}), true)
  assert.equal(tolerated[0].status, 'pass')
  assert.match(tolerated[0].detail, /tolerated by --allow-stale-base/)
})

test('preflightBase warns when a grouped-gate run is already active', () => {
  const steps = []
  const record = (name, command, status, detail) => steps.push({name, command, status, detail})
  assert.equal(preflightForTest({record, busy: 'node run-vitest-groups.mjs --scope shared-docs\n', skipSmoke: false}), true)
  assert.equal(steps[0].status, 'pass')
  assert.match(steps[0].detail, /grouped-gate run appears active/)
})

function preflightForTest({record, args = {base: 'origin/master', allowStaleBase: false, skipSmoke: true}, localSha, busy = '', allowStaleBase, skipSmoke, behindCount = '0', explicitPaths = false}) {
  const merged = {
    ...args,
    ...(allowStaleBase !== undefined ? {allowStaleBase} : {}),
    ...(skipSmoke !== undefined ? {skipSmoke} : {}),
  }
  const spawnFn = (file, commandArgs) => {
    const command = [file, ...commandArgs].join(' ')
    if (command === LS_REMOTE) return {status: 0, stdout: `${REMOTE_SHA}\trefs/heads/master\n`}
    if (command === PS_CHECK) return {status: 0, stdout: busy}
    throw new Error(`unexpected spawn: ${command}`)
  }
  return preflightBase({args: merged, spawnFn, gitFn: gitFake({localSha, behindCount}), cwd: process.cwd(), record, explicitPaths})
}

test('a fragment edit runs the full ceremony: preflight, generator, format, smoke, audit, union, gates, whitespace', async () => {
  const log = []
  const fragment = 'packages/docs-tooling/src/reference/rest/meta/openapi/04-vector-operations-v2.json'
  const spawnFn = fakeSpawn(log, {
    [SELECTOR(fragment)]: {stdout: `${JSON.stringify({commands: ['echo one', 'echo two']})}\n`},
    [AUDIT]: {stdout: JSON.stringify({misplacedExamples: [1, 2], placeholderData: [], opaqueData: [], successNoData: [], exampleShapeMismatches: []})},
  })
  const result = await runVerifyMeta({argv: [fragment], spawnFn, gitFn: gitFake({inventoryDirty: 'M schema-inventory.json'})})
  assert.equal(result.ok, true)
  const names = log.map(entry => entry.command)
  assert.deepEqual(names.slice(0, 6), [LS_REMOTE, PS_CHECK, GENERATOR, FORMAT, SMOKE, AUDIT])
  assert.equal(names[6], SELECTOR(fragment))
  assert.deepEqual(names.slice(7), ['/bin/sh -c echo one', '/bin/sh -c echo two', 'pnpm test:rest-publication-contract', 'pnpm test:workflow-policy', `git diff --check origin/master`])
  const inventory = result.steps.find(step => step.name === 'schema-inventory')
  assert.match(inventory.detail, /commit it with the fragments/)
  assert.equal(result.steps.find(step => step.name === 'lifecycle-evidence').status, 'skipped')
  assert.equal(result.steps.find(step => step.name === 'preflight').status, 'pass')
  assert.equal(result.steps.find(step => step.name === 'integrated-spec-smoke').status, 'pass')
  const audit = result.steps.find(step => step.name === 'fragment-audit-report')
  assert.equal(audit.status, 'pass')
  assert.match(audit.detail, /2 finding\(s\) across 5 classes/)
})

test('--skip-smoke skips the generation smoke but keeps the audit report', async () => {
  const log = []
  const fragment = 'packages/docs-tooling/src/reference/rest/meta/openapi/05-collection-operations-v2.json'
  const result = await runVerifyMeta({
    argv: ['--skip-smoke', '--skip-pnpm', fragment],
    spawnFn: fakeSpawn(log, {[SELECTOR(fragment)]: {stdout: JSON.stringify({commands: []})}}),
    gitFn: gitFake({}),
  })
  assert.equal(result.ok, true)
  const commands = log.map(entry => entry.command)
  assert.equal(commands.includes(SMOKE), false)
  assert.equal(commands.includes(AUDIT), true)
  assert.equal(result.steps.find(step => step.name === 'integrated-spec-smoke').status, 'skipped')
})

test('a fragment edit that fails generation stops the ceremony', async () => {
  const log = []
  const fragment = 'packages/docs-tooling/src/reference/rest/meta/openapi/06-database-operations-v2.json'
  const result = await runVerifyMeta({
    argv: [fragment],
    spawnFn: fakeSpawn(log, {[SMOKE]: {status: 1}}),
    gitFn: gitFake({}),
  })
  assert.equal(result.ok, false)
  assert.equal(result.steps.find(step => step.name === 'integrated-spec-smoke').status, 'fail')
  assert.equal(result.steps.find(step => step.name === 'test-union'), undefined)
})

test('a clean regeneration reports the inventory as already current', async () => {
  const log = []
  const fragment = 'packages/docs-tooling/src/reference/rest/meta/openapi/05-collection-operations-v2.json'
  const result = await runVerifyMeta({
    argv: ['--skip-pnpm', fragment],
    spawnFn: fakeSpawn(log, {[SELECTOR(fragment)]: {stdout: JSON.stringify({commands: []})}}),
    gitFn: gitFake({}),
  })
  assert.equal(result.ok, true)
  const inventory = result.steps.find(step => step.name === 'schema-inventory')
  assert.match(inventory.detail, /already current/)
  assert.equal(log.some(entry => entry.command.startsWith('pnpm')), false)
  assert.equal(result.steps.find(step => step.name === 'contract-gates').status, 'skipped')
})

test('a lifecycle-evidence edit verifies the evidence tree without the fragment generator', async () => {
  const log = []
  const evidence = 'packages/docs-tooling/src/reference/rest/meta/lifecycle-evidence/milvus-2.6.x-bootstrap.json'
  const result = await runVerifyMeta({
    argv: ['--skip-pnpm', evidence],
    spawnFn: fakeSpawn(log, {[SELECTOR(evidence)]: {stdout: JSON.stringify({commands: []})}}),
    gitFn: gitFake({}),
  })
  assert.equal(result.ok, true)
  const commands = log.map(entry => entry.command)
  assert.equal(commands.includes(GENERATOR), false)
  assert.equal(commands.includes(LIFECYCLE), true)
  assert.equal(commands.includes(FORMAT), true)
  assert.equal(commands.includes(SMOKE), false)
  assert.equal(result.steps.find(step => step.name === 'integrated-spec-smoke').status, 'skipped')
})

test('a selector throw fails the run and stops before any union command', async () => {
  const log = []
  const fragment = 'packages/docs-tooling/src/reference/rest/meta/openapi/06-database-operations-v2.json'
  const result = await runVerifyMeta({
    argv: ['--skip-pnpm', fragment],
    spawnFn: fakeSpawn(log, {[SELECTOR(fragment)]: {status: 1, stdout: '', stderr: 'unmapped path'}}),
    gitFn: gitFake({}),
  })
  assert.equal(result.ok, false)
  const union = result.steps.find(step => step.name === 'test-union')
  assert.equal(union.status, 'fail')
  assert.match(union.detail, /matrix gap/)
  assert.equal(log.some(entry => entry.command === 'echo one'), false)
})

test('a failing union command stops the ceremony at the first failure', async () => {
  const log = []
  const fragment = 'packages/docs-tooling/src/reference/rest/meta/openapi/07-index-operations-v2.json'
  const result = await runVerifyMeta({
    argv: ['--skip-pnpm', fragment],
    spawnFn: fakeSpawn(log, {
      [SELECTOR(fragment)]: {stdout: JSON.stringify({commands: ['echo good', 'echo bad', 'echo never']})},
      '/bin/sh -c echo bad': {status: 1},
    }),
    gitFn: gitFake({}),
  })
  assert.equal(result.ok, false)
  const commands = log.map(entry => entry.command)
  assert.deepEqual(commands.slice(-2), ['/bin/sh -c echo good', '/bin/sh -c echo bad'])
  assert.equal(commands.includes('/bin/sh -c echo never'), false)
  assert.equal(result.steps.find(step => step.name === 'whitespace'), undefined)
})

test('a failing contract gate stops before the whitespace check', async () => {
  const log = []
  const fragment = 'packages/docs-tooling/src/reference/rest/meta/openapi/14-privilege-group-operations-v2.json'
  const result = await runVerifyMeta({
    argv: [fragment],
    spawnFn: fakeSpawn(log, {
      [SELECTOR(fragment)]: {stdout: JSON.stringify({commands: []})},
      'pnpm test:workflow-policy': {status: 1},
    }),
    gitFn: gitFake({}),
  })
  assert.equal(result.ok, false)
  const commands = log.map(entry => entry.command)
  assert.equal(commands.includes('pnpm test:rest-publication-contract'), true)
  assert.equal(commands.includes('pnpm test:workflow-policy'), true)
  assert.equal(result.steps.find(step => step.name === 'whitespace'), undefined)
})

test('no changed paths short-circuits the ceremony after the preflight', async () => {
  const log = []
  const result = await runVerifyMeta({argv: [], spawnFn: fakeSpawn(log), gitFn: gitFake({})})
  assert.equal(result.ok, true)
  assert.match(result.note, /no changed paths/)
  const commands = log.map(entry => entry.command)
  assert.deepEqual(commands, [LS_REMOTE, PS_CHECK])
})

test('renderSummary keeps failures visible in the final line', () => {
  const failing = {
    ok: false,
    base: 'origin/master',
    changedPaths: ['a'],
    steps: [
      {name: 'schema-inventory', command: 'node gen', status: 'pass', detail: 'regenerated'},
      {name: 'canonical-bytes', command: 'node fmt', status: 'fail'},
    ],
  }
  const text = renderSummary(failing)
  assert.match(text, /\[pass\] schema-inventory: node gen — regenerated/)
  assert.match(text, /\[fail\] canonical-bytes: node fmt/)
  assert.match(text, /FAILED AT: canonical-bytes/)
  assert.match(renderSummary({ok: true, note: 'no changed paths against the base; nothing to verify'}), /verify-rest-meta: no changed paths/)
})
