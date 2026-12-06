'use strict'

// One model turn in a caller-owned working directory (CA-WP8).
//
// This is the translation lane's `createCodexCall` (scripts/translation/
// agenticProvider.js) lifted into a product-neutral runner: it opens a codex
// thread on an agentic gateway, runs exactly one prompt, and returns the reply
// text plus token usage. It knows nothing about prompts, workspaces, drafts, or
// validation — the caller owns all of that, so the same runner serves every
// lane that writes a file into a workspace.
//
// ⚠️ What this does and does not enforce (CA-WP8 D8). Production runs with
// `sandboxMode: 'danger-full-access'`, not `workspace-write`: GitHub-hosted
// runners reject the bubblewrap namespace `workspace-write` needs, so the
// restricted mode cannot be used where the agents actually run. The runner
// therefore provides CONTEXT isolation — the thread starts in a directory that
// holds only the declared materials — NOT a write barrier. A misbehaving agent
// can still reach any absolute path that appears in its prompt. The three
// consequences every caller must honour:
//   1. never put repository absolute paths, credentials, or internal URLs in a
//      prompt (materials are staged files, the prompt lists relative names);
//   2. never stage a symlink or a reference back into the repository;
//   3. treat whatever comes back as untrusted: safety is the collector's and the
//      downstream gates' job, never the model's good behaviour.

const os = require('node:os')
const path = require('node:path')

// The codex CLI's reasoning-effort vocabulary, mirrored so a caller can pass an
// operator-provided value without importing the translation lane.
const AGENT_REASONING_EFFORTS = Object.freeze(['none', 'minimal', 'low', 'medium', 'high', 'xhigh', 'ultra', 'max'])
const DEFAULT_REASONING_EFFORT = 'medium'
const AGENT_SANDBOX_MODES = Object.freeze(['read-only', 'workspace-write', 'danger-full-access'])
// Hosted runners cannot honour `workspace-write` (see the header): production
// uses the unconfined mode, which is why the collector is the real boundary.
const DEFAULT_SANDBOX_MODE = 'danger-full-access'
const DEFAULT_TIMEOUT_MS = 20 * 60 * 1000
const API_KEY_ENV = 'AGENTIC_PROVIDER_KEY'

function fail(code, message) {
  throw new Error(`${code}: ${message}`)
}

/** The gateway provider block the codex SDK reads from `config`. */
function threadConfig({baseUrl, reasoningEffort}) {
  return {
    model_provider: 'agenticgateway',
    model_reasoning_effort: reasoningEffort,
    model_reasoning_summary: 'none',
    model_providers: {
      agenticgateway: {
        name: 'agentic gateway',
        base_url: baseUrl,
        env_key: API_KEY_ENV,
        wire_api: 'responses',
        query_params: {},
      },
    },
  }
}

/**
 * Run one prompt in `workingDirectory` and return `{text, usage}`.
 *
 * `loadSdk` is injected so tests never load (or install) the real SDK. The
 * thread is opened with `approvalPolicy: 'never'` and `skipGitRepoCheck: true`:
 * the workspace is a throwaway directory, not a repository, and a turn must not
 * block on an interactive approval that no runner can answer.
 */
async function runAgentThread({
  prompt,
  workingDirectory,
  model,
  baseUrl,
  apiKey,
  sandboxMode = DEFAULT_SANDBOX_MODE,
  reasoningEffort = DEFAULT_REASONING_EFFORT,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  loadSdk = () => import('@openai/codex-sdk'),
}) {
  if (typeof prompt !== 'string' || prompt.trim() === '') fail('AGENT_THREAD_PROMPT_REQUIRED', 'prompt must be a nonempty string')
  if (typeof workingDirectory !== 'string' || !path.isAbsolute(workingDirectory)) {
    fail('AGENT_THREAD_WORKDIR_NOT_ABSOLUTE', String(workingDirectory))
  }
  if (!model) fail('AGENT_THREAD_MODEL_REQUIRED', 'model id is required')
  if (!baseUrl) fail('AGENT_THREAD_BASE_URL_REQUIRED', 'gateway base URL is required')
  if (!AGENT_SANDBOX_MODES.includes(sandboxMode)) fail('AGENT_THREAD_SANDBOX_MODE', String(sandboxMode))
  if (!AGENT_REASONING_EFFORTS.includes(reasoningEffort)) fail('AGENT_THREAD_REASONING_EFFORT', String(reasoningEffort))
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) fail('AGENT_THREAD_TIMEOUT', String(timeoutMs))

  const {Codex} = await loadSdk()
  const codex = new Codex({
    config: threadConfig({baseUrl, reasoningEffort}),
    env: Object.fromEntries(Object.entries({
      PATH: process.env.PATH || '/usr/local/bin:/usr/bin:/bin',
      HOME: process.env.HOME || path.join(os.tmpdir(), 'agent-thread-home'),
      LANG: process.env.LANG || 'en_US.UTF-8',
      TMPDIR: process.env.TMPDIR || os.tmpdir(),
      [API_KEY_ENV]: apiKey,
    }).filter(([, value]) => value !== undefined)),
  })
  const thread = codex.startThread({
    model,
    sandboxMode,
    workingDirectory,
    approvalPolicy: 'never',
    skipGitRepoCheck: true,
  })
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(new Error('agent turn timeout')), timeoutMs)
  try {
    const turn = await thread.run(prompt, {signal: controller.signal})
    return {text: String(turn?.finalResponse || ''), usage: turn?.usage ?? null}
  } finally {
    clearTimeout(timer)
  }
}

module.exports = {
  AGENT_REASONING_EFFORTS,
  AGENT_SANDBOX_MODES,
  DEFAULT_REASONING_EFFORT,
  DEFAULT_SANDBOX_MODE,
  DEFAULT_TIMEOUT_MS,
  runAgentThread,
  threadConfig,
}