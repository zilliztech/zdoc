'use strict'

// Unit tests for the generic codex thread runner. The real SDK is never loaded:
// `loadSdk` is injected and records exactly what the runner asked for, so the
// gateway configuration and the thread arguments are pinned here.

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {
    AGENT_SANDBOX_MODES,
    DEFAULT_SANDBOX_MODE,
    runAgentThread,
    threadConfig,
} = require('./agent-thread')

function fakeSdk({finalResponse = 'DONE', usage = {input_tokens: 11, output_tokens: 7}} = {}) {
    const record = {constructed: [], threads: [], runs: []}
    const Codex = class {
        constructor(options) {
            record.constructed.push(options)
        }

        startThread(options) {
            record.threads.push(options)
            return {
                run: async (prompt, runOptions) => {
                    record.runs.push({prompt, runOptions})
                    return {finalResponse, usage}
                },
            }
        }
    }
    return {record, loadSdk: async () => ({Codex})}
}

test('runAgentThread opens one thread with the gateway config and returns its text and usage', async() => {
    const fake = fakeSdk()
    const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-thread-'))
    try {
        const result = await runAgentThread({
            prompt: 'write out/draft.md',
            workingDirectory: workspace,
            model: 'test-model',
            baseUrl: 'https://gateway.example/v1',
            apiKey: 'secret-key',
            loadSdk: fake.loadSdk,
        })
        assert.deepEqual(result, {text: 'DONE', usage: {input_tokens: 11, output_tokens: 7}})
        assert.equal(fake.record.constructed.length, 1)
        const [{config, env}] = fake.record.constructed
        assert.equal(config.model_provider, 'agenticgateway')
        assert.equal(config.model_reasoning_effort, 'medium')
        assert.equal(config.model_providers.agenticgateway.base_url, 'https://gateway.example/v1')
        assert.equal(config.model_providers.agenticgateway.env_key, 'AGENTIC_PROVIDER_KEY')
        assert.equal(env.AGENTIC_PROVIDER_KEY, 'secret-key')
        // The credential reaches the gateway through env only; it is never a
        // thread argument the model can read out of its own context.
        assert.deepEqual(fake.record.threads, [{
            model: 'test-model',
            sandboxMode: 'danger-full-access',
            workingDirectory: workspace,
            approvalPolicy: 'never',
            skipGitRepoCheck: true,
        }])
        assert.equal(fake.record.runs.length, 1)
        assert.equal(fake.record.runs[0].prompt, 'write out/draft.md')
        assert.ok(fake.record.runs[0].runOptions.signal, 'a turn must be cancellable')
    } finally {
        fs.rmSync(workspace, {recursive: true, force: true})
    }
})

test('runAgentThread honours an explicit sandbox mode and reasoning effort', async() => {
    const fake = fakeSdk({finalResponse: '', usage: null})
    const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-thread-'))
    try {
        const result = await runAgentThread({
            prompt: 'p',
            workingDirectory: workspace,
            model: 'm',
            baseUrl: 'https://gateway.example/v1',
            sandboxMode: 'workspace-write',
            reasoningEffort: 'high',
            loadSdk: fake.loadSdk,
        })
        assert.deepEqual(result, {text: '', usage: null})
        assert.equal(fake.record.constructed[0].config.model_reasoning_effort, 'high')
        assert.equal(fake.record.threads[0].sandboxMode, 'workspace-write')
    } finally {
        fs.rmSync(workspace, {recursive: true, force: true})
    }
})

test('the default sandbox mode is danger-full-access with its documented caveat', () => {
    // Pinning the default keeps the D8 note honest: if this ever changes to
    // workspace-write, hosted runners start failing instead of silently
    // losing the collector-only boundary.
    assert.equal(DEFAULT_SANDBOX_MODE, 'danger-full-access')
    assert.deepEqual([...AGENT_SANDBOX_MODES], ['read-only', 'workspace-write', 'danger-full-access'])
    const header = fs.readFileSync(path.join(__dirname, 'agent-thread.js'), 'utf8')
    assert.match(header, /CONTEXT isolation/)
    assert.match(header, /NOT a write barrier/)
    assert.match(header, /bubblewrap/)
})

test('threadConfig pins the provider block that carries the gateway credential', () => {
    const config = threadConfig({baseUrl: 'https://gateway.example/v1', reasoningEffort: 'low'})
    assert.deepEqual(config, {
        model_provider: 'agenticgateway',
        model_reasoning_effort: 'low',
        model_reasoning_summary: 'none',
        model_providers: {
            agenticgateway: {
                name: 'agentic gateway',
                base_url: 'https://gateway.example/v1',
                env_key: 'AGENTIC_PROVIDER_KEY',
                wire_api: 'responses',
                query_params: {},
            },
        },
    })
})

test('runAgentThread refuses invalid wiring before loading the SDK', async() => {
    const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-thread-'))
    let loads = 0
    const loadSdk = async () => {
        loads += 1
        return fakeSdk().loadSdk()
    }
    const base = {prompt: 'p', workingDirectory: workspace, model: 'm', baseUrl: 'https://gateway.example/v1', loadSdk}
    try {
        await assert.rejects(runAgentThread({...base, prompt: '   '}), /AGENT_THREAD_PROMPT_REQUIRED/)
        await assert.rejects(runAgentThread({...base, workingDirectory: 'relative/dir'}), /AGENT_THREAD_WORKDIR_NOT_ABSOLUTE/)
        await assert.rejects(runAgentThread({...base, model: ''}), /AGENT_THREAD_MODEL_REQUIRED/)
        await assert.rejects(runAgentThread({...base, baseUrl: ''}), /AGENT_THREAD_BASE_URL_REQUIRED/)
        await assert.rejects(runAgentThread({...base, sandboxMode: 'unconfined'}), /AGENT_THREAD_SANDBOX_MODE/)
        await assert.rejects(runAgentThread({...base, reasoningEffort: 'turbo'}), /AGENT_THREAD_REASONING_EFFORT/)
        await assert.rejects(runAgentThread({...base, timeoutMs: 0}), /AGENT_THREAD_TIMEOUT/)
        assert.equal(loads, 0, 'a wiring error must not pay for an SDK load')
    } finally {
        fs.rmSync(workspace, {recursive: true, force: true})
    }
})