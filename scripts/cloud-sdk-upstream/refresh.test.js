'use strict'

const assert = require('node:assert/strict')
const {execFileSync, spawnSync} = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const yaml = require('js-yaml')

const {DEFAULT_LOCK, main, parseArgs, resolveAgentMode, resolveAgentStage, resolveRefreshMode, resolveTranslationLocales, resolveTranslationMode, resolveTranslationScope, resolveTranslationStage} = require('./refresh')

const WORKFLOW = path.join(__dirname, '..', '..', '.github', 'workflows', 'cloud-sdk-upstream-refresh.yml')
const META = 'packages/docs-tooling/src/reference/cloud-sdk/meta'
const PRIVATE_TOKEN_CHAIN = '${{ secrets.CLOUD_SDK_UPSTREAM_GITHUB_TOKEN || secrets.REST_UPSTREAM_GITHUB_TOKEN || secrets.PRODUCT_DOC_LINKS_GITHUB_TOKEN }}'

test('the committed lock is the default target and the defaults match the lane toolchain', () => {
    assert.equal(fs.existsSync(DEFAULT_LOCK), true)
    assert.equal(DEFAULT_LOCK, path.join(__dirname, '..', '..', 'packages', 'docs-tooling', 'src', 'reference', 'cloud-sdk', 'meta', 'upstream', 'cloud-sdk-upstream-lock.json'))
    const args = parseArgs([])
    assert.deepEqual(args, {
        lock: DEFAULT_LOCK,
        meta: undefined,
        skeleton: undefined,
        'rest-meta': undefined,
        out: null,
        release: null,
        'python-bin': 'python3',
        'git-bin': 'git',
        'token-env': 'CLOUD_SDK_UPSTREAM_GITHUB_TOKEN',
        apply: false,
        'agent-mode': undefined,
        'agent-model': undefined,
        'agent-base-url': undefined,
        'api-key-env': 'AGENTIC_PROVIDER_API_KEY',
        'agent-decisions': undefined,
        'agent-max-items': undefined,
        'agent-timeout-ms': undefined,
        'agent-retries': undefined,
        'agent-deadline-ms': undefined,
        'agent-min-confidence': undefined,
        mode: undefined,
        'translation-mode': undefined,
        'translation-scope': undefined,
        'translation-locales': undefined,
        'translation-model': undefined,
        'translation-base-url': undefined,
        'translation-api-key-env': undefined,
        'p3b-translation': undefined,
        'translation-max-items': undefined,
        'translation-budget-usd': undefined,
        'translation-deadline-ms': undefined,
        'translation-max-concurrency': undefined,
        'translation-retry-attempts': undefined,
        'translation-retry-delay-ms': undefined,
        'translation-overflow': undefined,
        'translation-replay': undefined,
        'translation-pilot-sections': undefined,
        'translation-pilot-page-slugs': undefined,
        help: false,
    })
    assert.equal(parseArgs(['--apply']).apply, true, 'the lane is read-only unless --apply is passed')
    assert.throws(() => parseArgs(['--release']), /missing value for --release/)
    assert.throws(() => parseArgs(['--force']), /unknown argument: --force/)
})

test('parseArgs accepts the refresh workflow invocation', () => {
    const args = parseArgs(['--apply', '--out', 'tmp/cloud-sdk-upstream-refresh', '--release', '0.1.3'])
    assert.equal(args.apply, true)
    assert.equal(args.out, 'tmp/cloud-sdk-upstream-refresh')
    assert.equal(args.release, '0.1.3')
    const agentArgs = parseArgs([
        '--apply', '--agent-mode', 'apply', '--agent-model', 'm', '--agent-base-url', 'https://gateway.invalid/v1',
        '--agent-max-items', '30', '--agent-deadline-ms', '300000', '--agent-min-confidence', '0.7',
    ])
    assert.equal(agentArgs['agent-mode'], 'apply')
    assert.equal(agentArgs['agent-max-items'], '30')
    assert.throws(() => parseArgs(['--agent-mode']), /missing value for --agent-mode/)
    assert.throws(() => parseArgs(['--agent-decisions-nope']), /unknown argument/)
})

// Agent stage wiring (plan 2026-12-19 §7.3): the mode is whitelisted, an
// unconfigured gateway degrades to the seeder floor, a bad value is a wiring
// error, and the decisions replay needs no gateway at all.
test('resolveAgentMode whitelists the mode and prefers the flag over the repo var', () => {
    const original = process.env.CLOUD_SDK_UPSTREAM_AGENT_MODE
    try {
        delete process.env.CLOUD_SDK_UPSTREAM_AGENT_MODE
        assert.equal(resolveAgentMode(undefined), 'off', 'the rollout default is off')
        process.env.CLOUD_SDK_UPSTREAM_AGENT_MODE = 'proposals'
        assert.equal(resolveAgentMode(undefined), 'proposals')
        assert.equal(resolveAgentMode('apply'), 'apply', 'the flag wins over the var')
        assert.throws(() => resolveAgentMode('always-on'), /CLOUD_SDK_AGENT_MODE_INVALID/)
        process.env.CLOUD_SDK_UPSTREAM_AGENT_MODE = 'watch-the-world-burn\n'
        assert.throws(() => resolveAgentMode(undefined), /CLOUD_SDK_AGENT_MODE_INVALID/, 'a multi-line var can never select a mode')
    } finally {
        if (original === undefined) delete process.env.CLOUD_SDK_UPSTREAM_AGENT_MODE
        else process.env.CLOUD_SDK_UPSTREAM_AGENT_MODE = original
    }
})

test('resolveAgentStage: off never builds a client; a missing gateway degrades; replay needs no gateway', () => {
    const original = {...process.env}
    try {
        for (const name of ['AGENTIC_PROVIDER_API_KEY', 'DEEPSEEK_API_KEY', 'CLOUD_SDK_AGENT_MODEL', 'REST_UPSTREAM_AGENT_MODEL', 'AGENTIC_TRANSLATION_MODEL', 'CLOUD_SDK_AGENT_BASE_URL', 'REST_UPSTREAM_AGENT_BASE_URL', 'AGENTIC_BASE_URL', 'DEEPSEEK_BASE_URL']) delete process.env[name]
        assert.deepEqual(resolveAgentStage(parseArgs(['--apply']), 'off'), {agentClient: null, replayContent: null, limits: {}})
        assert.throws(() => resolveAgentStage(parseArgs([]), 'proposals'), /CLOUD_SDK_AGENT_WIRING.*needs --apply/, 'the stage runs on the staged tree only, so it needs --apply')
        const unwired = resolveAgentStage(parseArgs(['--apply']), 'proposals')
        assert.equal(unwired.agentClient, null, 'an unconfigured gateway is a degrade, not an error')
        assert.equal(unwired.replayContent, null)
        process.env.AGENTIC_PROVIDER_API_KEY = 'test-key'
        const wired = resolveAgentStage(
            parseArgs(['--apply', '--agent-mode', 'apply', '--agent-model', 'gateway-model', '--agent-base-url', 'https://gateway.invalid/v1']),
            'apply',
        )
        assert.equal(wired.agentClient.model, 'gateway-model', 'the flag-supplied wiring builds a real client')
        assert.throws(
            () => resolveAgentStage(parseArgs(['--apply', '--agent-decisions', path.join(os.tmpdir(), 'cloud-sdk-nope', 'decisions.jsonl')]), 'apply'),
            /CLOUD_SDK_AGENT_WIRING.*not readable/,
        )
        const decisionsPath = path.join(os.tmpdir(), `cloud-sdk-decisions-${Date.now()}.jsonl`)
        fs.writeFileSync(decisionsPath, '{"id":"hub:x","verdict":"skip","reason":"seed is adequate"}\n')
        const replay = resolveAgentStage(parseArgs(['--apply', '--agent-decisions', decisionsPath]), 'apply')
        assert.match(replay.replayContent, /hub:x/)
        assert.equal(replay.agentClient, null, 'a replay makes no gateway call')
        assert.equal(replay.replayPath, decisionsPath, 'the replay source path is carried so the artifact writer never overwrites it')
        const badLimit = parseArgs(['--apply', '--agent-max-items', 'lots'])
        assert.throws(() => resolveAgentStage(badLimit, 'apply'), /CLOUD_SDK_AGENT_WIRING.*positive integer/)
        assert.throws(
            () => resolveAgentStage(parseArgs(['--apply', '--agent-max-items', '0']), 'apply'),
            /CLOUD_SDK_AGENT_WIRING.*positive integer/,
        )
        const limits = resolveAgentStage(parseArgs(['--apply', '--agent-max-items', '7']), 'apply').limits
        assert.deepEqual(limits, {maxItems: 7})
    } finally {
        for (const [name, value] of Object.entries(original)) process.env[name] = value
    }
})

test('the refresh workflow resolves the agent mode through the whitelisting step and the exact REST chain', () => {
    const workflow = yaml.load(fs.readFileSync(WORKFLOW, 'utf8'))
    const steps = workflow.jobs.refresh.steps
    const byName = name => steps.find(step => step.name === name)
    const inputs = workflow.on.workflow_dispatch.inputs
    assert.deepEqual(inputs.agent_mode.options, ['default', 'off', 'proposals', 'apply'])
    assert.equal(inputs.agent_mode.default, 'default')
    assert.equal(inputs.agent_model.type, 'string')
    assert.equal(inputs.agent_model.default, '')
    assert.equal(inputs.agent_max_items.type, 'string')
    assert.equal(inputs.agent_max_items.default, 'default')
    assert.match(inputs.agent_max_items.description, /CLOUD_SDK_UPSTREAM_AGENT_MAX_ITEMS/)
    assert.equal(workflow.jobs.refresh['timeout-minutes'], 45, 'the agent stage deadline rides beside the deterministic steps')
    const agent = byName('Resolve the agent stage mode')
    assert.equal(agent.id, 'agent')
    assert.equal(agent.env.AGENT_MODE_INPUT, "${{ inputs.agent_mode || 'default' }}")
    assert.equal(agent.env.AGENT_MODE_VAR, "${{ vars.CLOUD_SDK_UPSTREAM_AGENT_MODE || '' }}")
    assert.match(agent.run, /case "\$mode" in/)
    assert.match(agent.run, /''\|off\|proposals\|apply\)/, 'the whole-value case glob whitelists the mode before anything echoes it')
    const limits = byName('Resolve the agent item cap')
    assert.equal(limits.id, 'agent_limits')
    assert.equal(limits.env.AGENT_MAX_ITEMS_INPUT, "${{ inputs.agent_max_items || 'default' }}")
    assert.equal(limits.env.AGENT_MAX_ITEMS_VAR, "${{ vars.CLOUD_SDK_UPSTREAM_AGENT_MAX_ITEMS || '' }}")
    assert.match(limits.run, /case "\$raw" in/)
    assert.match(limits.run, /\*\[!0-9\]\*\)/, 'the whole-value digit case rejects non-integer and multi-line values')
    assert.match(limits.run, /echo "max_items=\$raw" >> "\$GITHUB_OUTPUT"/)
    assert.doesNotMatch(limits.run, /\$\{\{/, 'no GitHub expression is substituted inside the resolution script')
    const resolve = byName('Resolve and apply the pin bump')
    assert.equal(resolve.env.CLOUD_SDK_UPSTREAM_AGENT_MODE, '${{ steps.agent.outputs.mode }}')
    assert.equal(resolve.env.CLOUD_SDK_UPSTREAM_AGENT_MAX_ITEMS, '${{ steps.agent_limits.outputs.max_items }}')
    assert.equal(resolve.env.CLOUD_SDK_AGENT_MODEL, '${{ inputs.agent_model || vars.REST_UPSTREAM_AGENT_MODEL || vars.AGENTIC_TRANSLATION_MODEL }}')
    assert.equal(resolve.env.CLOUD_SDK_AGENT_BASE_URL, '${{ vars.REST_UPSTREAM_AGENT_BASE_URL || vars.AGENTIC_BASE_URL || vars.DEEPSEEK_BASE_URL }}')
    assert.equal(
        resolve.env.AGENTIC_PROVIDER_API_KEY,
        '${{ secrets.AGENTIC_PROVIDER_API_KEY || secrets.DEEPSEEK_API_KEY }}',
        'the gateway key rides the exact provisioned chain for the translation and agent stages',
    )
    assert.match(resolve.run, /--agent-mode "\$\{CLOUD_SDK_UPSTREAM_AGENT_MODE:-off\}"/)
    assert.match(resolve.run, /if \[ -n "\$CLOUD_SDK_UPSTREAM_AGENT_MAX_ITEMS" \]; then agent_args\+=\(--agent-max-items "\$CLOUD_SDK_UPSTREAM_AGENT_MAX_ITEMS"\); fi/)
    assert.match(resolve.run, /--api-key-env AGENTIC_PROVIDER_API_KEY/)
    assert.match(resolve.run, /--agent-model "\$CLOUD_SDK_AGENT_MODEL"/)
    assert.match(resolve.run, /--agent-base-url "\$CLOUD_SDK_AGENT_BASE_URL"/)
})

test('the workflow agent item cap resolution validates safely and falls back to the lane default', () => {
    const workflow = yaml.load(fs.readFileSync(WORKFLOW, 'utf8'))
    const step = workflow.jobs.refresh.steps.find(candidate => candidate.name === 'Resolve the agent item cap')
    assert.equal(typeof step?.run, 'string', 'the item cap resolution step exists')
    const runStep = env => {
        const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-max-items-'))
        try {
            const output = path.join(root, 'github-output.txt')
            fs.writeFileSync(output, '')
            const result = spawnSync('bash', ['-e', '-c', step.run], {
                cwd: root,
                encoding: 'utf8',
                env: {...process.env, GITHUB_OUTPUT: output, ...env},
            })
            return {status: result.status, stdout: result.stdout, stderr: result.stderr, output: fs.readFileSync(output, 'utf8')}
        } finally {
            fs.rmSync(root, {recursive: true, force: true})
        }
    }
    const resolved = runStep({AGENT_MAX_ITEMS_INPUT: 'default', AGENT_MAX_ITEMS_VAR: '30'})
    assert.equal(resolved.status, 0, resolved.stderr)
    assert.equal(resolved.output, 'max_items=30\n')
    assert.equal(resolved.stderr, '')

    const overridden = runStep({AGENT_MAX_ITEMS_INPUT: '15', AGENT_MAX_ITEMS_VAR: '30'})
    assert.equal(overridden.status, 0, overridden.stderr)
    assert.equal(overridden.output, 'max_items=15\n', 'the dispatch input wins over the repository variable')

    const normalized = runStep({AGENT_MAX_ITEMS_INPUT: 'default', AGENT_MAX_ITEMS_VAR: '007'})
    assert.equal(normalized.output, 'max_items=7\n', 'leading zeros are normalized safely')

    const unset = runStep({AGENT_MAX_ITEMS_INPUT: 'default', AGENT_MAX_ITEMS_VAR: ''})
    assert.equal(unset.status, 0, unset.stderr)
    assert.equal(unset.output, '', 'unset falls back to the lane default (60)')
    assert.equal(unset.stderr, '')

    for (const [label, env] of [
        ['zero', {AGENT_MAX_ITEMS_INPUT: 'default', AGENT_MAX_ITEMS_VAR: '0'}],
        ['zero with leading zeros', {AGENT_MAX_ITEMS_INPUT: 'default', AGENT_MAX_ITEMS_VAR: '000'}],
        ['negative', {AGENT_MAX_ITEMS_INPUT: 'default', AGENT_MAX_ITEMS_VAR: '-5'}],
        ['non-numeric', {AGENT_MAX_ITEMS_INPUT: 'default', AGENT_MAX_ITEMS_VAR: 'lots'}],
        ['whitespace', {AGENT_MAX_ITEMS_INPUT: 'default', AGENT_MAX_ITEMS_VAR: ' 30 '}],
        ['multi-line injection', {AGENT_MAX_ITEMS_INPUT: 'default', AGENT_MAX_ITEMS_VAR: '12\n::warning::forged-by-input'}],
        ['invalid explicit input', {AGENT_MAX_ITEMS_INPUT: '10x', AGENT_MAX_ITEMS_VAR: '30'}],
    ]) {
        const result = runStep(env)
        assert.equal(result.status, 0, `${label}: ${result.stderr}`)
        assert.equal(result.output, '', `${label}: falls back to the lane default instead of emitting a value`)
        assert.match(result.stderr, /::warning::CLOUD_SDK_UPSTREAM_AGENT_MAX_ITEMS must be a positive integer; using the lane default \(60\)/, `${label}: warning`)
        assert.doesNotMatch(result.output, /forged/, `${label}: the multi-line value never reaches GITHUB_OUTPUT`)
    }
})


test('the refresh workflow P3b translation steps validate the switch, limits and pilot scope safely (PR-8)', () => {
    const workflow = yaml.load(fs.readFileSync(WORKFLOW, 'utf8'))
    const steps = workflow.jobs.refresh.steps
    const byName = name => steps.find(step => step.name === name)
    const inputs = workflow.on.workflow_dispatch.inputs
    assert.deepEqual(inputs.translation_p3b.options, ['default', 'off', 'on'])
    assert.equal(inputs.translation_p3b.default, 'default')
    assert.match(inputs.translation_p3b.description, /CLOUD_SDK_P3B_TRANSLATION_ENABLED/)
    assert.equal(inputs.translation_max_items.type, 'string')
    assert.equal(inputs.translation_max_items.default, 'default')
    assert.match(inputs.translation_budget_usd.description, /budget/i)
    assert.equal(inputs.translation_pilot_sections.type, 'string')
    assert.equal(inputs.translation_pilot_page_slugs.type, 'string')

    const runStep = (stepName, env) => {
        const step = byName(stepName)
        assert.equal(typeof step?.run, 'string', `${stepName} exists`)
        const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-p3b-step-'))
        try {
            const output = path.join(root, 'github-output.txt')
            fs.writeFileSync(output, '')
            const result = spawnSync('bash', ['-e', '-c', step.run], {
                cwd: root,
                encoding: 'utf8',
                env: {...process.env, GITHUB_OUTPUT: output, ...env},
            })
            return {status: result.status, stderr: result.stderr, output: fs.readFileSync(output, 'utf8')}
        } finally {
            fs.rmSync(root, {recursive: true, force: true})
        }
    }

    const switchOn = runStep('Resolve the P3b translation switch', {P3B_INPUT: 'on', P3B_VAR: ''})
    assert.equal(switchOn.status, 0, switchOn.stderr)
    assert.equal(switchOn.output, 'enabled=true\n')
    const switchVar = runStep('Resolve the P3b translation switch', {P3B_INPUT: 'default', P3B_VAR: 'true'})
    assert.equal(switchVar.output, 'enabled=true\n', 'the repo variable applies when the dispatch input is default')
    const switchOff = runStep('Resolve the P3b translation switch', {P3B_INPUT: 'default', P3B_VAR: ''})
    assert.equal(switchOff.output, 'enabled=false\n', 'unset stays off (the committed lane default)')
    assert.equal(switchOff.stderr, '')
    for (const [label, env] of [
        ['invalid boolean', {P3B_INPUT: 'default', P3B_VAR: 'maybe'}],
        ['multi-line injection', {P3B_INPUT: 'default', P3B_VAR: 'true\n::warning::forged'}],
    ]) {
        const result = runStep('Resolve the P3b translation switch', env)
        assert.equal(result.status, 0, `${label}: ${result.stderr}`)
        assert.equal(result.output, 'enabled=false\n', `${label}: falls back to off instead of emitting the value`)
        assert.match(result.stderr, /::warning::CLOUD_SDK_P3B_TRANSLATION_ENABLED is not a boolean/, `${label}: warning`)
        assert.doesNotMatch(result.output, /forged/, `${label}: the multi-line value never reaches GITHUB_OUTPUT`)
    }

    const limits = runStep('Resolve the P3b translation limits and pilot scope', {
        MAX_ITEMS_INPUT: 'default', MAX_ITEMS_VAR: '12',
        BUDGET_INPUT: '', BUDGET_VAR: '2.50',
        PILOT_SECTIONS_INPUT: 'docstrings,transportParameters', PILOT_PAGE_SLUGS_INPUT: '',
    })
    assert.equal(limits.status, 0, limits.stderr)
    assert.match(limits.output, /max_items=12/)
    assert.match(limits.output, /budget_usd=2\.50/)
    assert.match(limits.output, /pilot_sections=docstrings,transportParameters/)
    assert.doesNotMatch(limits.output, /pilot_page_slugs/)

    const pilotFlag = runStep('Resolve the P3b translation limits and pilot scope', {
        MAX_ITEMS_INPUT: 'default', MAX_ITEMS_VAR: '',
        BUDGET_INPUT: '', BUDGET_VAR: '',
        PILOT_SECTIONS_INPUT: 'examples', PILOT_PAGE_SLUGS_INPUT: 'bad slug!',
    })
    assert.equal(pilotFlag.status, 0, pilotFlag.stderr)
    assert.doesNotMatch(pilotFlag.output, /pilot_sections/, 'an unknown pilot section is dropped with a warning, never emitted')
    assert.doesNotMatch(pilotFlag.output, /pilot_page_slugs/, 'a non-slug page list is dropped with a warning, never emitted')
    assert.match(pilotFlag.stderr, /pilot sections must be a subset/)

    const injection = runStep('Resolve the P3b translation limits and pilot scope', {
        MAX_ITEMS_INPUT: 'default', MAX_ITEMS_VAR: '8\n::warning::forged',
        BUDGET_INPUT: '', BUDGET_VAR: '',
        PILOT_SECTIONS_INPUT: '', PILOT_PAGE_SLUGS_INPUT: '',
    })
    assert.equal(injection.status, 0, injection.stderr)
    assert.doesNotMatch(injection.output, /forged/, 'the multi-line item cap never reaches GITHUB_OUTPUT')

    const resolve = byName('Resolve and apply the pin bump')
    assert.equal(resolve.env.CLOUD_SDK_P3B_TRANSLATION_ENABLED, '${{ steps.translation_p3b.outputs.enabled }}')
    assert.equal(resolve.env.CLOUD_SDK_TRANSLATION_SCOPE, "${{ steps.translation_p3b.outputs.enabled == 'true' && 'full' || '' }}")
    assert.equal(resolve.env.CLOUD_SDK_P3B_TRANSLATION_MAX_ITEMS, '${{ steps.translation_limits.outputs.max_items }}')
    assert.equal(resolve.env.CLOUD_SDK_P3B_TRANSLATION_BUDGET_USD, '${{ steps.translation_limits.outputs.budget_usd }}')
    assert.equal(resolve.env.CLOUD_SDK_P3B_TRANSLATION_PILOT_SECTIONS, '${{ steps.translation_limits.outputs.pilot_sections }}')
    assert.equal(resolve.env.CLOUD_SDK_P3B_TRANSLATION_PILOT_PAGE_SLUGS, '${{ steps.translation_limits.outputs.pilot_page_slugs }}')
})

test('staging and translation modes parse, default safely and whitelist values', () => {    assert.equal(resolveRefreshMode(parseArgs([])), 'report')
    assert.equal(resolveRefreshMode(parseArgs(['--apply'])), 'apply')
    assert.equal(resolveRefreshMode(parseArgs(['--mode', 'stage'])), 'stage')
    assert.equal(resolveRefreshMode(parseArgs(['--mode', 'apply'])), 'apply')
    assert.throws(() => resolveRefreshMode(parseArgs(['--mode', 'publish'])), /CLOUD_SDK_REFRESH_MODE_INVALID/)
    assert.equal(resolveTranslationMode(parseArgs([]), 'report', {}), 'report')
    assert.equal(resolveTranslationMode(parseArgs(['--apply']), 'apply', {}), 'apply')
    assert.equal(resolveTranslationMode(parseArgs(['--mode', 'stage']), 'stage', {}), 'apply')
    assert.equal(resolveTranslationMode(parseArgs(['--apply', '--translation-mode', 'off']), 'apply', {}), 'off')
    assert.equal(resolveTranslationMode(parseArgs(['--apply']), 'apply', {CLOUD_SDK_TRANSLATION_MODE: 'proposals'}), 'proposals')
    assert.throws(() => resolveTranslationMode(parseArgs(['--apply', '--translation-mode', 'always']), 'apply', {}), /CLOUD_SDK_TRANSLATION_MODE_INVALID/)
    const parsed = parseArgs([
        '--apply', '--mode', 'stage', '--translation-mode', 'apply',
        '--translation-model', 'm', '--translation-base-url', 'https://gateway.invalid/v1',
        '--translation-api-key-env', 'DEEPSEEK_API_KEY',
    ])
    assert.equal(parsed.mode, 'stage')
    assert.equal(parsed['translation-mode'], 'apply')
    assert.equal(parsed['translation-model'], 'm')
    assert.equal(parsed['translation-base-url'], 'https://gateway.invalid/v1')
    assert.equal(parsed['translation-api-key-env'], 'DEEPSEEK_API_KEY')
})

test('P3b translation scope and locale flags whitelist values and default to legacy summaries/zh-CN', () => {
    assert.equal(resolveTranslationScope(parseArgs([]), {}), 'summaries')
    assert.equal(resolveTranslationScope(parseArgs(['--translation-scope', 'full']), {}), 'full')
    assert.equal(resolveTranslationScope(parseArgs([]), {CLOUD_SDK_TRANSLATION_SCOPE: 'full'}), 'full')
    assert.equal(resolveTranslationScope(parseArgs([]), {}, {defaultScope: 'full'}), 'full')
    assert.equal(resolveTranslationScope(parseArgs(['--translation-scope', 'summaries']), {}, {defaultScope: 'full'}), 'summaries')
    assert.throws(() => resolveTranslationScope(parseArgs(['--translation-scope', 'everything']), {}), /CLOUD_SDK_TRANSLATION_SCOPE_INVALID/)
    assert.equal(resolveTranslationLocales(parseArgs([]), {}), null)
    assert.deepEqual(resolveTranslationLocales(parseArgs(['--translation-locales', 'zh-CN,ja-JP']), {}), ['zh-CN', 'ja-JP'])
    assert.deepEqual(resolveTranslationLocales(parseArgs(['--translation-locales', 'ja-JP']), {}), ['ja-JP'])
    assert.deepEqual(resolveTranslationLocales(parseArgs([]), {CLOUD_SDK_TRANSLATION_LOCALES: 'zh-CN,ja-JP'}), ['zh-CN', 'ja-JP'])
    assert.throws(() => resolveTranslationLocales(parseArgs(['--translation-locales', 'fr-FR'])), /CLOUD_SDK_TRANSLATION_LOCALE/)
    assert.throws(() => resolveTranslationLocales(parseArgs(['--translation-locales', 'zh-CN,zh-CN'])), /CLOUD_SDK_TRANSLATION_LOCALE/)
    assert.throws(() => resolveTranslationLocales(parseArgs(['--translation-locales', ' , '])), /CLOUD_SDK_TRANSLATION_LOCALE/)
    const parsed = parseArgs(['--translation-scope', 'full', '--translation-locales', 'zh-CN,ja-JP'])
    assert.equal(parsed['translation-scope'], 'full')
    assert.equal(parsed['translation-locales'], 'zh-CN,ja-JP')
})

test('resolveTranslationStage uses the shared D6 chain and never builds a client for report/off', () => {
    const originalWrite = process.stderr.write.bind(process.stderr)
    let warnings = ''
    process.stderr.write = chunk => {
        warnings += chunk
        return true
    }
    try {
        const report = resolveTranslationStage(parseArgs(['--apply']), 'report', {env: {DEEPSEEK_API_KEY: 'k'}})
        assert.equal(report.translationClient, null, 'report mode never needs a gateway client')
        const off = resolveTranslationStage(parseArgs(['--apply']), 'off', {env: {DEEPSEEK_API_KEY: 'k'}})
        assert.equal(off.translationClient, null)
        const missing = resolveTranslationStage(parseArgs(['--apply']), 'apply', {env: {}})
        assert.equal(missing.translationClient, null, 'an unconfigured gateway degrades and the gate fails closed')
        assert.match(warnings, /translation stage degrades/)
        const created = []
        const wired = resolveTranslationStage(
            parseArgs(['--apply', '--translation-model', 'deepseek-model', '--translation-base-url', 'https://gateway.invalid/v1']),
            'apply',
            {
                env: {DEEPSEEK_API_KEY: 'secret-key'},
                createClient: options => {
                    created.push(options)
                    return {model: options.model, async decide() { return '{}' }}
                },
            },
        )
        assert.equal(created.length, 1)
        assert.deepEqual(created[0], {model: 'deepseek-model', baseUrl: 'https://gateway.invalid/v1', apiKey: 'secret-key'})
        assert.equal(wired.translationClient.model, 'deepseek-model')
        const envChain = resolveTranslationStage(
            parseArgs(['--apply']),
            'apply',
            {
                env: {
                    AGENTIC_PROVIDER_API_KEY: 'agentic-key',
                    DEEPSEEK_API_KEY: 'deepseek-key',
                    REST_UPSTREAM_AGENT_MODEL: 'chain-model',
                    AGENTIC_BASE_URL: 'https://agentic.invalid/v1',
                },
                createClient: options => {
                    created.push(options)
                    return {model: options.model, async decide() { return '{}' }}
                },
            },
        )
        assert.deepEqual(created[1], {model: 'chain-model', baseUrl: 'https://agentic.invalid/v1', apiKey: 'agentic-key'})
        assert.equal(envChain.translationClient.model, 'chain-model')
    } finally {
        process.stderr.write = originalWrite
    }
})

test('--help prints the usage and exits 0', async () => {
    const original = process.stdout.write.bind(process.stdout)
    let printed = ''
    process.stdout.write = chunk => {
        printed += chunk
        return true
    }
    try {
        assert.equal(await main(['--help']), 0)
    } finally {
        process.stdout.write = original
    }
    assert.match(printed, /^Usage: refresh\.js \[--release X\.Y\.Z\] \[--apply\]/)
})

test('a lock that cannot be read is a resolution failure, not a refresh', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-refresh-cli-'))
    try {
        await assert.rejects(
            () => main(['--lock', path.join(dir, 'missing-lock.json'), '--out', path.join(dir, 'out')]),
            /CLOUD_SDK_UPSTREAM_LOCK_INVALID/,
        )
        assert.equal(fs.existsSync(path.join(dir, 'out')), false, 'no plan is written for a lock that never loaded')
    } finally {
        fs.rmSync(dir, {recursive: true, force: true})
    }
})

// Lane-local workflow wiring beyond the shared lane contract (the contract
// asserts the gate/refresh job shape, the dispatch inputs reaching `run:`
// only through env, and the bot delivery that never reads the PAT).
test('the refresh workflow keeps the lane-specific wiring the shared contract does not cover', () => {
    const workflow = yaml.load(fs.readFileSync(WORKFLOW, 'utf8'))
    const steps = workflow.jobs.refresh.steps
    const byName = name => steps.find(step => step.name === name)

    // The resolve step rides the same private-token fallback chain as the
    // watchdog's scan and verify steps, with the built-in token as the public
    // fallback, and runs the CLI exactly as the README documents it.
    const resolve = byName('Resolve and apply the pin bump')
    assert.equal(resolve.env.CLOUD_SDK_UPSTREAM_GITHUB_TOKEN, PRIVATE_TOKEN_CHAIN)
    assert.equal(resolve.env.GITHUB_TOKEN, '${{ github.token }}')
    assert.equal(resolve.env.RELEASE_INPUT, '${{ inputs.release }}')
    assert.doesNotMatch(resolve.run, /\$\{\{/, 'no GitHub expression is substituted inside the script')
    assert.match(resolve.run, /node scripts\/cloud-sdk-upstream\/refresh\.js --apply --out tmp\/cloud-sdk-upstream-refresh/)
    assert.match(resolve.run, /args\+=\(--release "\$RELEASE_INPUT"\)/)
    // "changed" is the working-tree status of the whole meta tree (a new page
    // lands as an untracked file), so a current pin skips everything below.
    assert.match(resolve.run, /git status --porcelain -- "\$meta"/)
    const onlyWhenChanged = "${{ steps.refresh.outputs.changed == 'true' }}"
    for (const name of [
        'Run the cloud-sdk upstream suite',
        'Run the cloud-sdk publication contract',
        'Stage the pin bump and check whitespace',
        'Commit the pin bump',
        'Open the refresh pull request',
    ]) {
        assert.equal(byName(name).if, onlyWhenChanged, `${name} runs only for a changed tree`)
    }
    assert.equal(byName('Upload refresh evidence').if, "${{ always() && hashFiles('tmp/cloud-sdk-upstream-refresh/**') != '' }}")

    // The gate job only lists pull requests, so it holds read permissions
    // only, and nothing in the refresh job ever reads the dispatch PAT. The
    // single-flight check validates the source with a whole-string `case`
    // glob (not `grep -E`, which matches per line and would let a multi-line
    // value slip a forged line past).
    assert.deepEqual(workflow.jobs.gate.permissions, {contents: 'read', 'pull-requests': 'read'})
    const gateRun = workflow.jobs.gate.steps.find(step => step.name === 'Gate the single-flight refresh').run
    assert.match(gateRun, /case "\$SOURCE" in/)
    assert.match(gateRun, /\*\[!A-Za-z0-9\._-\]\*/)
    assert.doesNotMatch(gateRun, /grep -Eq .*SOURCE/)
    assert.doesNotMatch(JSON.stringify(workflow.jobs.refresh), /REST_UPSTREAM_REFRESH_PAT/)
})

// Client hub and method fragments shaped like the real ones. The staging
// step is git plumbing — it never parses the fragments — so the shapes only
// need to exercise the file layout, including a nested method page.
function clientFragment(mount, summary = `Service ${mount}.`) {
    return `${JSON.stringify({
        schemaVersion: '1.0',
        kind: 'service',
        mount,
        file: `services/${mount}.md`,
        slug: `/cloud-sdk/services/${mount}`,
        title: mount,
        order: 1,
        plane: 'global',
        clientClass: 'AclClient',
        module: `zilliz_sdk.control.${mount}`,
        summary,
        nextChannel: 'include',
    }, null, 2)}\n`
}

function methodFragment(mount, name) {
    return `${JSON.stringify({
        schemaVersion: '1.0',
        kind: 'method',
        mount,
        name,
        file: `services/${mount}/${name}.md`,
        slug: `/cloud-sdk/services/${mount}/${name}`,
        title: name,
        order: 2,
        clientClass: 'AclClient',
        summary: `The ${name} operation.`,
        docstring: null,
        nextChannel: 'include',
        signatureClass: 'AclClient',
        generated: true,
        http: {plane: 'global', method: 'GET', path: `/v2/${mount}/${name}`},
        restAnchor: null,
        params: [{name: 'filter', variadic: false, annotation: 'str | None', default: {literal: null}, required: false, plumbing: false}],
        pagination: null,
        iterVariant: null,
        returns: 'Any',
    }, null, 2)}\n`
}

// Runs the workflow's staging step verbatim (`bash -e`, as Actions does)
// inside a throwaway repository whose only history is a committed meta tree.
function runStagingStep(mutate, {gitignore = ''} = {}) {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-refresh-staging-'))
    try {
        const git = (...args) => execFileSync('git', args, {cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']})
        git('init', '-q')
        git('config', 'user.name', 'test')
        git('config', 'user.email', 'test@example.com')
        fs.mkdirSync(path.join(root, META, 'services'), {recursive: true})
        fs.writeFileSync(path.join(root, META, 'services', 'old.json'), clientFragment('old'))
        fs.mkdirSync(path.join(root, META, 'services', 'old'), {recursive: true})
        fs.writeFileSync(path.join(root, META, 'services', 'old', 'list.json'), methodFragment('old', 'list'))
        fs.writeFileSync(path.join(root, META, 'landing.json'), '{}\n')
        if (gitignore) fs.writeFileSync(path.join(root, '.gitignore'), `${gitignore}\n`)
        git('add', '-A')
        // -c commit.gpgsign=false: a developer machine with mandatory
        // signing would otherwise fail every fixture commit (CI never sets
        // commit.gpgsign).
        git('-c', 'commit.gpgsign=false', 'commit', '-qm', 'base')
        mutate(root)
        const workflow = yaml.load(fs.readFileSync(WORKFLOW, 'utf8'))
        const step = workflow.jobs.refresh.steps.find(candidate => candidate.name === 'Stage the pin bump and check whitespace')
        assert.equal(typeof step?.run, 'string', 'the staging step exists')
        const result = spawnSync('bash', ['-e', '-c', step.run], {cwd: root, encoding: 'utf8', env: {...process.env, META}})
        // `git diff --check` reports whitespace errors on stdout.
        return {status: result.status, stdout: result.stdout, stderr: result.stderr}
    } finally {
        fs.rmSync(root, {recursive: true, force: true})
    }
}

test('the staging step accepts renamed, added, modified and deleted fragments', {skip: process.platform === 'win32'}, () => {
    const service = name => path.join(META, 'services', name)
    // A client renamed upstream is a directory move (its hub plus its method
    // pages); the guard must not read any of it as an unstaged change.
    const renamed = runStagingStep(root => {
        fs.mkdirSync(path.join(root, service('renamed')), {recursive: true})
        fs.writeFileSync(path.join(root, service('renamed.json')), clientFragment('renamed'))
        fs.writeFileSync(path.join(root, service('renamed'), 'list.json'), methodFragment('renamed', 'list'))
        fs.rmSync(path.join(root, service('old.json')))
        fs.rmSync(path.join(root, service('old')), {recursive: true})
    })
    assert.equal(renamed.status, 0, renamed.stderr)
    const mixed = runStagingStep(root => {
        fs.writeFileSync(path.join(root, service('added.json')), clientFragment('added'))
        fs.writeFileSync(path.join(root, service('old.json')), clientFragment('old', 'Service old, reworded.'))
        fs.writeFileSync(path.join(root, service('old'), 'added.json'), methodFragment('old', 'added'))
        fs.writeFileSync(path.join(root, META, 'landing.json'), '{"title": "reworded"}\n')
    })
    assert.equal(mixed.status, 0, `${mixed.stdout}${mixed.stderr}`)
})

test('the staging step stops the commit on a whitespace error', {skip: process.platform === 'win32'}, () => {
    // `git diff --check` exits 2 and reports on stdout; under `bash -e` that
    // is the step's exit status, so nothing below it (commit, PR) runs.
    const result = runStagingStep(root => fs.writeFileSync(path.join(root, META, 'landing.json'), '{}\n\n'))
    assert.equal(result.status, 2)
    assert.match(result.stdout, /landing\.json:2: new blank line at EOF/)
})

test('the staging step refuses a fragment the ignore rules kept out of the commit', {skip: process.platform === 'win32'}, () => {
    // Parity ran against the working tree, so a page an ignore rule keeps
    // out would be missing from the committed fragments while every other
    // gate passed; a plain `git status` never lists ignored files.
    const result = runStagingStep(
        root => fs.writeFileSync(path.join(root, META, 'services', 'hidden.json'), clientFragment('hidden')),
        {gitignore: `${META}/services/hidden.json`},
    )
    assert.equal(result.status, 1)
    assert.match(result.stderr, /are ignored and would be missing from the commit/)
    assert.match(result.stderr, /hidden\.json/)
})

test('the gate step rejects a non-plain-id source before any GitHub call', {skip: process.platform === 'win32'}, () => {
    // Behavioural pin for the whole-string `case` glob: `grep -Eq` matches
    // per line, so a multi-line value could smuggle a forged workflow
    // command past a text-only pin. The check runs before `gh`, so a
    // throwaway directory is enough; `gh` would fail anyway and the test
    // asserts nothing reached it (exit 1, empty stdout).
    const runGate = (env = {}) => {
        const workflow = yaml.load(fs.readFileSync(WORKFLOW, 'utf8'))
        const step = workflow.jobs.gate.steps.find(candidate => candidate.name === 'Gate the single-flight refresh')
        assert.equal(typeof step?.run, 'string', 'the gate step exists')
        const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-gate-'))
        try {
            return spawnSync('bash', ['-e', '-c', step.run], {cwd, encoding: 'utf8', env: {...process.env, ...env}})
        } finally {
            fs.rmSync(cwd, {recursive: true, force: true})
        }
    }
    const forged = runGate({SOURCE: 'zilliz-sdk\n::warning::forged-by-input'})
    assert.equal(forged.status, 1, `the multi-line source is refused (${forged.stderr.trim()})`)
    assert.match(forged.stderr, /source must be a plain id/, 'the refusal is the validation itself, not a failing gh')
    assert.equal(forged.stdout, '', 'nothing reaches stdout, so no forged workflow command can be parsed')
    const junk = runGate({SOURCE: 'zilliz sdk'})
    assert.equal(junk.status, 1, 'a value with a space is refused')
})

test('the staging step refuses any write outside the lane meta tree', {skip: process.platform === 'win32'}, () => {
    const result = runStagingStep(root => {
        fs.mkdirSync(path.join(root, 'content', 'en', 'reference', 'cloud-sdk'), {recursive: true})
        fs.writeFileSync(path.join(root, 'content', 'en', 'reference', 'cloud-sdk', 'index.md'), '# leak\n')
    })
    assert.equal(result.status, 1)
    assert.match(result.stderr, /changed paths outside/)
})
