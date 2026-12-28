'use strict'

const assert = require('node:assert/strict')
const {spawnSync} = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')
const yaml = require('js-yaml')

const {sha256Text} = require('../../packages/docs-tooling/src/reference/cloud-sdk/cloudSdkFragments')
const {loadEnglishProposals, promoteEnglishProposals, writeEnglishProposalDocument} = require('../../packages/docs-tooling/src/reference/cloud-sdk/upstream/cloudSdkEnglishProposals')
const {META_DIR, copyMeta} = require('../../packages/docs-tooling/src/reference/cloud-sdk/upstream/fixtures/minimalSdkFixture')
const {limitsFromArgs, parseArgs, resolveEnglishPolishRun, runEnglishPolishCli} = require('./english-polish')

const WORKFLOW = path.join(__dirname, '..', '..', '.github', 'workflows', 'cloud-sdk-english-curation.yml')

function tempDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix))
}

function treeDigest(root) {
  const entries = {}
  const walk = (directory, relative = '') => {
    for (const entry of fs.readdirSync(directory, {withFileTypes: true}).sort((left, right) => left.name.localeCompare(right.name, 'en'))) {
      const childRelative = relative ? `${relative}/${entry.name}` : entry.name
      if (entry.isDirectory()) walk(path.join(directory, entry.name), childRelative)
      else entries[childRelative] = sha256Text(fs.readFileSync(path.join(directory, entry.name)))
    }
  }
  walk(root)
  return entries
}

function fakeClient({calls = []} = {}) {
  return {
    model: 'fake-cli-model',
    async decide({user}) {
      calls.push(user)
      const payload = JSON.parse(user)
      return JSON.stringify({
        decisions: payload.items.map(item => ({
          id: item.id,
          kind: item.kind,
          sourceHash: item.sourceHash,
          text: `Curated ${item.kind}: ${item.seedText}`,
          evidence: [{source: 'identity'}],
          confidence: 0.85,
          reason: 'grounded rewrite from candidate facts',
        })),
      })
    },
  }
}

test('CLI parseArgs defaults to the lane toolchain and accepts the workflow invocation', () => {
  const args = parseArgs([])
  assert.equal(args.meta.endsWith('packages/docs-tooling/src/reference/cloud-sdk/meta'), true)
  assert.equal(args.out, 'tmp/cloud-sdk-english-curation')
  assert.equal(args.mode, undefined)
  assert.equal(args['api-key-env'], 'AGENTIC_PROVIDER_API_KEY')
  assert.equal(args.promote, false)
  assert.throws(() => parseArgs(['--apply']), /unknown argument: --apply/)
  assert.throws(() => parseArgs(['--force']), /unknown argument: --force/)
  assert.throws(() => parseArgs(['--mode']), /missing value for --mode/)
  const invocation = parseArgs([
    '--mode', 'apply', '--out', 'tmp/out', '--max-items', '7', '--candidate-set', 'backfill',
    '--paths', 'notebooks,acl#list_acl_groups', '--api-key-env', 'DEEPSEEK_API_KEY', '--promote',
  ])
  assert.equal(invocation.mode, 'apply')
  assert.equal(invocation['max-items'], '7')
  assert.equal(invocation['candidate-set'], 'backfill')
  assert.equal(invocation.paths, 'notebooks,acl#list_acl_groups')
  assert.equal(invocation.promote, true)
  assert.deepEqual(limitsFromArgs({}), {})
  assert.deepEqual(limitsFromArgs({'max-items': '12'}), {maxItems: 12, maxBatches: 12})
  assert.throws(() => limitsFromArgs({'max-items': '12x'}), /positive integer/)
  assert.throws(() => limitsFromArgs({'max-items': '0'}), /positive integer/)
})

test('CLI resolve defaults off, resolves env/replay/explicit fake clients and validates limits', () => {
  const off = resolveEnglishPolishRun({args: parseArgs([]), env: {}})
  assert.equal(off.settings.mode, 'off')
  assert.equal(off.client, null)
  assert.equal(off.replayPath, null)

  const bulk = resolveEnglishPolishRun({args: parseArgs(['--mode', 'apply', '--max-items', '5000']), env: {}})
  assert.equal(bulk.settings.limits.maxBatches, 5000)
  assert.equal(bulk.settings.limits.deadlineMs, off.settings.limits.deadlineMs)

  const proposals = resolveEnglishPolishRun({
    args: parseArgs(['--mode', 'proposals', '--candidate-set', 'backfill', '--paths', 'notebooks']),
    env: {},
  })
  assert.equal(proposals.settings.mode, 'proposals')
  assert.equal(proposals.settings.candidateSet, 'backfill')
  assert.deepEqual(proposals.settings.paths, ['notebooks'])
  assert.equal(proposals.client, null, 'missing key degrades, never creates a gateway client')

  const explicit = {model: 'fake', decide() {}}
  const injected = resolveEnglishPolishRun({args: parseArgs(['--mode', 'apply']), env: {}, explicitClient: explicit})
  assert.equal(injected.client, explicit)

  const replayDir = tempDir('cloud-sdk-polish-cli-replay-')
  try {
    const replayFile = path.join(replayDir, 'agent-decisions.jsonl')
    fs.writeFileSync(replayFile, '{"id":"summary:/cloud-sdk"}\n')
    const replay = resolveEnglishPolishRun({args: parseArgs(['--mode', 'apply', '--agent-decisions', replayFile]), env: {}})
    assert.equal(replay.client, null)
    assert.equal(replay.replayPath, replayFile)
    assert.match(replay.replayContent, /summary:\/cloud-sdk/)
    assert.throws(
      () => resolveEnglishPolishRun({args: parseArgs(['--mode', 'apply', '--agent-decisions', path.join(replayDir, 'missing.jsonl')]), env: {}}),
      /CLOUD_SDK_ENGLISH_POLISH_WIRING.*not readable/,
    )
  } finally {
    fs.rmSync(replayDir, {recursive: true, force: true})
  }
  assert.throws(() => resolveEnglishPolishRun({args: parseArgs(['--mode', 'apply', '--max-items', '0']), env: {}}), /CLOUD_SDK_ENGLISH_POLISH_WIRING/)
})

test('CLI off makes no calls/writes; proposals/apply stage only an isolated tree and keep the source meta untouched', async () => {
  const originalFetch = globalThis.fetch
  let fetchCalls = 0
  globalThis.fetch = async () => {
    fetchCalls += 1
    throw new Error('network must not be called in tests')
  }
  const root = tempDir('cloud-sdk-polish-cli-')
  try {
    const sourceMeta = path.join(root, 'meta')
    copyMeta(sourceMeta)
    const sourceBefore = treeDigest(sourceMeta)

    const offOut = path.join(root, 'off-out')
    const off = await runEnglishPolishCli({argv: ['--meta', sourceMeta, '--out', offOut], env: {}})
    assert.equal(off.code, 0)
    assert.equal(off.mode, 'off')
    assert.equal(fs.existsSync(offOut), false)
    assert.deepEqual(treeDigest(sourceMeta), sourceBefore)

    const proposalsOut = path.join(root, 'proposals-out')
    const calls = []
    const proposals = await runEnglishPolishCli({
      argv: ['--meta', sourceMeta, '--out', proposalsOut, '--mode', 'proposals', '--paths', 'notebooks#clone'],
      env: {},
      client: fakeClient({calls}),
    })
    assert.equal(proposals.code, 0)
    assert.equal(proposals.mode, 'proposals')
    assert.equal(calls.length, 1)
    assert.equal(fetchCalls, 0, 'injected fake client makes zero network calls')
    assert.deepEqual(treeDigest(sourceMeta), sourceBefore, 'CLI never writes the source meta tree')
    assert.equal(fs.existsSync(path.join(proposals.stagedMeta, 'i18n', 'en.proposals.json')), false)
    for (const file of ['agent-candidates.json', 'agent-report.json', 'agent-decisions.jsonl', 'english-polish.proposals.json', 'english-curation.md']) {
      assert.equal(fs.existsSync(path.join(proposalsOut, file)), true, file)
    }
    assert.match(proposals.markdown, /agent_proposed — NOT reviewed/)
    assert.match(proposals.markdown, /Proposed \(proposal channel only/)

    const decisions = path.join(proposalsOut, 'agent-decisions.jsonl')
    const recorded = fs.readFileSync(decisions, 'utf8')
    const replay = await runEnglishPolishCli({
      argv: ['--meta', sourceMeta, '--out', path.join(root, 'replay-out'), '--mode', 'apply',
        '--paths', 'notebooks#clone', '--agent-decisions', decisions],
      env: {},
    })
    assert.equal(replay.result.report.counts.calls, 0)
    assert.equal(replay.result.report.counts.applied, proposals.result.report.counts.accepted)
    assert.equal(fs.readFileSync(decisions, 'utf8'), recorded)

    const applyOut = path.join(root, 'apply-out')
    const applyCalls = []
    const apply = await runEnglishPolishCli({
      argv: ['--meta', sourceMeta, '--out', applyOut, '--mode', 'apply', '--paths', 'notebooks#clone'],
      env: {},
      client: fakeClient({calls: applyCalls}),
    })
    assert.equal(apply.code, 0)
    assert.equal(apply.mode, 'apply')
    assert.equal(applyCalls.length, 1)
    assert.equal(fetchCalls, 0)
    assert.deepEqual(treeDigest(sourceMeta), sourceBefore, 'source meta is still untouched after apply')
    assert.equal(apply.proposalOverlayPath, 'i18n/en.proposals.json')
    assert.deepEqual(apply.deliveryFiles.map(file => path.relative(apply.stagedMeta, file)).sort(), ['i18n/en.proposals.json', 'upstream/decisions.jsonl'])
    assert.equal(fs.existsSync(path.join(apply.stagedMeta, 'i18n', 'en.proposals.json')), true)
    assert.equal(fs.existsSync(path.join(apply.stagedMeta, 'i18n', 'en.json')), false)
    const proposalText = fs.readFileSync(path.join(apply.stagedMeta, 'i18n', 'en.proposals.json'), 'utf8')
    assert.equal(proposalText.includes('"agent_proposed"'), true)
    assert.equal(proposalText.includes('"reviewed"'), false)
    assert.match(apply.markdown, /### Review checklist/)
    assert.match(apply.markdown, /never rendered, translated or marked reviewed until a human promotes/)
    assert.equal(fs.existsSync(path.join(sourceMeta, 'i18n', 'en.proposals.json')), false, 'source tree never receives the proposal channel')
  } finally {
    globalThis.fetch = originalFetch
    fs.rmSync(root, {recursive: true, force: true})
  }
})

test('CLI missing key degrades with pending items, zero calls and no writes; --promote is the explicit human promotion', async () => {
  const root = tempDir('cloud-sdk-polish-cli-degrade-')
  try {
    const sourceMeta = path.join(root, 'meta')
    copyMeta(sourceMeta)
    const sourceBefore = treeDigest(sourceMeta)
    const outDir = path.join(root, 'degraded-out')
    const degraded = await runEnglishPolishCli({
      argv: ['--meta', sourceMeta, '--out', outDir, '--mode', 'apply', '--paths', 'notebooks#clone'],
      env: {},
    })
    assert.equal(degraded.code, 0)
    assert.equal(degraded.result.report.status, 'degraded')
    assert.equal(degraded.result.report.counts.calls, 0)
    assert.ok(degraded.result.report.results.pending.every(entry => entry.reason === 'missing-provider-key'))
    assert.equal(degraded.proposalOverlayPath, null)
    assert.equal(fs.existsSync(path.join(degraded.stagedMeta, 'i18n', 'en.proposals.json')), false)
    assert.deepEqual(treeDigest(sourceMeta), sourceBefore)
    assert.match(degraded.markdown, /#### Pending/)
    assert.match(degraded.markdown, /missing-provider-key/)

    const promoteOut = path.join(root, 'promote-out')
    await runEnglishPolishCli({
      argv: ['--meta', sourceMeta, '--out', promoteOut, '--mode', 'apply', '--paths', 'notebooks#clone'],
      env: {},
      client: fakeClient(),
    })
    const delivery = path.join(promoteOut, 'stage', 'meta', 'i18n', 'en.proposals.json')
    assert.equal(fs.existsSync(delivery), true)
    // Simulate the workflow delivering only the proposal channel into the
    // reviewed PR branch, then the explicit human promotion command.
    fs.mkdirSync(path.join(sourceMeta, 'i18n'), {recursive: true})
    fs.copyFileSync(delivery, path.join(sourceMeta, 'i18n', 'en.proposals.json'))
    assert.equal(loadEnglishProposals(sourceMeta).proposals.summaries['/cloud-sdk/services/notebooks/clone'].provenance, 'agent_proposed')
    const promotion = await runEnglishPolishCli({argv: ['--meta', sourceMeta, '--promote'], env: {}})
    assert.equal(promotion.code, 0)
    assert.equal(promotion.promotion.promoted.length > 0, true)
    assert.equal(JSON.parse(fs.readFileSync(path.join(sourceMeta, 'i18n', 'en.json'), 'utf8')).summaries['/cloud-sdk/services/notebooks/clone'].provenance, 'reviewed')
    assert.equal(fs.existsSync(path.join(sourceMeta, 'i18n', 'en.proposals.json')), false)
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
})

test('the curation workflow is dispatch-only, default off and delivers only the non-reviewed proposal channel', () => {
  const workflow = yaml.load(fs.readFileSync(WORKFLOW, 'utf8'))
  const triggers = workflow.on ?? workflow[true]
  assert.deepEqual(Object.keys(triggers), ['workflow_dispatch'])
  const inputs = triggers.workflow_dispatch.inputs
  assert.deepEqual(inputs.mode.options, ['default', 'off', 'proposals', 'apply'])
  assert.equal(inputs.mode.default, 'default')
  assert.equal(inputs.max_items.default, 'default')
  assert.match(inputs.max_items.description, /CLOUD_SDK_ENGLISH_POLISH_MAX_ITEMS/)
  assert.deepEqual(inputs.candidate_set.options, ['default', 'new-or-changed', 'backfill'])
  assert.equal(inputs.candidate_set.default, 'default')
  assert.match(inputs.candidate_set.description, /CLOUD_SDK_ENGLISH_POLISH_CANDIDATE_SET/)
  assert.equal(inputs.paths.default, '')
  assert.match(inputs.paths.description, /CLOUD_SDK_ENGLISH_POLISH_PATHS/)
  assert.deepEqual(workflow.permissions, {contents: 'write', 'pull-requests': 'write', issues: 'write', actions: 'write'})

  const job = workflow.jobs.curate
  assert.ok(job)
  assert.equal(job['timeout-minutes'], 45)
  const steps = job.steps
  const byName = name => steps.find(step => step.name === name)
  const modeStep = byName('Resolve the English curation mode')
  assert.equal(modeStep.id, 'curation_mode')
  assert.equal(modeStep.env.CURATION_MODE_INPUT, "${{ inputs.mode || 'default' }}")
  assert.equal(modeStep.env.CURATION_MODE_VAR, "${{ vars.CLOUD_SDK_ENGLISH_POLISH_MODE || '' }}")
  const maxStep = byName('Resolve the English curation item cap')
  assert.equal(maxStep.id, 'curation_max_items')
  assert.equal(maxStep.env.CURATION_MAX_ITEMS_INPUT, "${{ inputs.max_items || 'default' }}")
  assert.equal(maxStep.env.CURATION_MAX_ITEMS_VAR, "${{ vars.CLOUD_SDK_ENGLISH_POLISH_MAX_ITEMS || '' }}")
  const setStep = byName('Resolve the English curation candidate set')
  assert.equal(setStep.id, 'curation_candidate_set')
  assert.equal(setStep.env.CURATION_CANDIDATE_SET_INPUT, "${{ inputs.candidate_set || 'default' }}")
  assert.equal(setStep.env.CURATION_CANDIDATE_SET_VAR, "${{ vars.CLOUD_SDK_ENGLISH_POLISH_CANDIDATE_SET || '' }}")
  const pathsStep = byName('Resolve the English curation paths')
  assert.equal(pathsStep.id, 'curation_paths')
  assert.equal(pathsStep.env.CURATION_PATHS_INPUT, "${{ inputs.paths || '' }}")
  assert.equal(pathsStep.env.CURATION_PATHS_VAR, "${{ vars.CLOUD_SDK_ENGLISH_POLISH_PATHS || '' }}")
  {
    const run = pathsStep.run || ''
    // The validator mirrors the polish CLI contract: an optional
    // summary:/docstring:/param: prefix is stripped before the character
    // class, so param candidate ids (param:ray#cluster.use_gpu) pass while
    // '..' traversal and unknown colons fail closed.
    assert.doesNotMatch(run, /\$\{\{/)
    for (const prefix of ['summary', 'docstring', 'param']) {
      assert.ok(
        run.includes(`${prefix}:*) body="\${body#${prefix}:}";;`),
        `paths validator must strip the ${prefix}: prefix`,
      )
    }
    assert.ok(run.includes('*..*|*[!A-Za-z0-9_./#-]*|\'\''), 'paths validator must reject traversal and unknown characters')
    assert.ok(run.includes(`no '..')`), 'paths validator error must mention traversal')
    assert.ok(run.includes('ok=false'), 'paths validator must fail closed per token')
    assert.ok(run.includes('[ "$ok" = true ] || exit 1'), 'paths validator must gate the output on validation')
  }

  const runStep = byName('Run the English polish stage')
  assert.equal(runStep.id, 'curate_run')
  assert.equal(runStep.if, "${{ steps.curation_mode.outputs.mode != 'off' }}")
  assert.equal(runStep.env.CURATION_MODE, '${{ steps.curation_mode.outputs.mode }}')
  assert.equal(runStep.env.CURATION_MAX_ITEMS, '${{ steps.curation_max_items.outputs.max_items }}')
  assert.equal(runStep.env.CURATION_CANDIDATE_SET, '${{ steps.curation_candidate_set.outputs.candidate_set }}')
  assert.equal(runStep.env.CURATION_PATHS, '${{ steps.curation_paths.outputs.paths }}')
  assert.equal(runStep.env.CLOUD_SDK_AGENT_MODEL, '${{ vars.REST_UPSTREAM_AGENT_MODEL || vars.AGENTIC_TRANSLATION_MODEL }}')
  assert.equal(runStep.env.CLOUD_SDK_AGENT_BASE_URL, '${{ vars.REST_UPSTREAM_AGENT_BASE_URL || vars.AGENTIC_BASE_URL || vars.DEEPSEEK_BASE_URL }}')
  assert.equal(runStep.env.AGENTIC_PROVIDER_API_KEY, '${{ secrets.AGENTIC_PROVIDER_API_KEY || secrets.DEEPSEEK_API_KEY }}')
  assert.match(runStep.run, /node scripts\/cloud-sdk-upstream\/english-polish\.js "\$\{args\[@\]\}"/)

  const delivery = byName('Stage the English curation delivery and run gates')
  assert.equal(delivery.id, 'delivery')
  assert.equal(delivery.if, "${{ steps.curation_mode.outputs.mode == 'apply' }}")
  assert.match(delivery.run, /cp "\$staged\/i18n\/en\.proposals\.json" "\$META\/i18n\/en\.proposals\.json"/)
  assert.match(delivery.run, /cp "\$staged\/upstream\/decisions\.jsonl" "\$META\/upstream\/decisions\.jsonl"/)
  assert.match(delivery.run, /pnpm test:cloud-sdk-publication-contract/)
  assert.match(delivery.run, /pnpm test:cloud-sdk-upstream/)
  assert.match(delivery.run, /git add "\$META"/)
  assert.doesNotMatch(delivery.run, /en\.json/)

  const prStep = byName('Open the English curation Draft PR')
  assert.match(prStep.run, /--draft/)
  assert.match(prStep.run, /--label 'cloud-sdk-english-curation'/)
  assert.match(prStep.run, /dispatch-pr-validation\.js/)
  assert.doesNotMatch(prStep.run, /--auto-merge|gh pr merge/)
  assert.equal(prStep.env.GITHUB_TOKEN, '${{ github.token }}')
  assert.equal(prStep.env.GH_TOKEN, '${{ github.token }}')
  for (const step of steps) {
    if (typeof step.run === 'string') {
      assert.doesNotMatch(step.run, /\$\{\{\s*(github\.event\.)?inputs\./)
      assert.doesNotMatch(step.run, /--promote/, 'the curation workflow never promotes proposals into reviewed en.json')
    }
  }
})

test('the workflow resolver steps whitelist mode/candidate-set, validate max items/paths and default off', () => {
  const workflow = yaml.load(fs.readFileSync(WORKFLOW, 'utf8'))
  const steps = workflow.jobs.curate.steps
  const stepByName = name => steps.find(step => step.name === name)
  const runStep = (name, env) => {
    const root = tempDir('cloud-sdk-polish-resolver-')
    try {
      const output = path.join(root, 'github-output.txt')
      fs.writeFileSync(output, '')
      const result = spawnSync('bash', ['-e', '-c', stepByName(name).run], {
        cwd: root,
        encoding: 'utf8',
        env: {...process.env, GITHUB_OUTPUT: output, ...env},
      })
      return {status: result.status, stdout: result.stdout, stderr: result.stderr, output: fs.readFileSync(output, 'utf8')}
    } finally {
      fs.rmSync(root, {recursive: true, force: true})
    }
  }
  assert.equal(runStep('Resolve the English curation mode', {CURATION_MODE_INPUT: 'default', CURATION_MODE_VAR: ''}).output, 'mode=off\n')
  assert.equal(runStep('Resolve the English curation mode', {CURATION_MODE_INPUT: 'default', CURATION_MODE_VAR: 'apply'}).output, 'mode=apply\n')
  assert.equal(runStep('Resolve the English curation mode', {CURATION_MODE_INPUT: 'proposals', CURATION_MODE_VAR: 'apply'}).output, 'mode=proposals\n')
  const invalidMode = runStep('Resolve the English curation mode', {CURATION_MODE_INPUT: 'default', CURATION_MODE_VAR: 'always\n::warning::forged'})
  assert.equal(invalidMode.output, 'mode=off\n')
  assert.doesNotMatch(invalidMode.output, /forged/)

  assert.equal(runStep('Resolve the English curation item cap', {CURATION_MAX_ITEMS_INPUT: 'default', CURATION_MAX_ITEMS_VAR: '007'}).output, 'max_items=7\n')
  const badMax = runStep('Resolve the English curation item cap', {CURATION_MAX_ITEMS_INPUT: 'default', CURATION_MAX_ITEMS_VAR: '12x'})
  assert.equal(badMax.output, '')
  assert.match(badMax.stderr, /must be a positive integer/)

  assert.equal(runStep('Resolve the English curation candidate set', {CURATION_CANDIDATE_SET_INPUT: 'default', CURATION_CANDIDATE_SET_VAR: ''}).output, 'candidate_set=new-or-changed\n')
  assert.equal(runStep('Resolve the English curation candidate set', {CURATION_CANDIDATE_SET_INPUT: 'backfill', CURATION_CANDIDATE_SET_VAR: ''}).output, 'candidate_set=backfill\n')
  assert.equal(runStep('Resolve the English curation candidate set', {CURATION_CANDIDATE_SET_INPUT: 'default', CURATION_CANDIDATE_SET_VAR: 'everything'}).output, 'candidate_set=new-or-changed\n')

  assert.equal(runStep('Resolve the English curation paths', {CURATION_PATHS_INPUT: '', CURATION_PATHS_VAR: ''}).output, '')
  assert.equal(runStep('Resolve the English curation paths', {CURATION_PATHS_INPUT: 'notebooks,/cloud-sdk/services/acl', CURATION_PATHS_VAR: ''}).output, 'paths=notebooks,/cloud-sdk/services/acl\n')
  const badPaths = runStep('Resolve the English curation paths', {CURATION_PATHS_INPUT: 'notebooks;rm -rf /', CURATION_PATHS_VAR: ''})
  assert.notEqual(badPaths.status, 0)
  assert.equal(badPaths.output, '')
})
