'use strict'

// Shared-docs post-merge translation handoff (PR-9 / H15).
//
// When a master push touches shared-docs English sources, the brief
// English-only translation window starts. This module is the deterministic
// brain of the lightweight handoff workflow that closes it:
//
//   1. parse the push diff and map `shared-docs/<group>/...` paths to the
//      affected Fetch group(s), excluding Guides when Git publishes them;
//   2. dispatch the existing `fetch-docs.yml` with `group=<affected>`,
//      `publish=true`, `target_branch=dev` (the Fetch run joins the existing
//      `docs-production-dev` durable queue — the handoff never bypasses it);
//   3. only after the dispatched Fetch run succeeds, dispatch the existing
//      `translation-dispatcher.yml` WITHOUT the `dispatch` input, so the
//      dispatcher's own armed setting (`TRANSLATION_DISPATCHER_DISPATCH`),
//      selection, budget and single-flight controls decide whether any paid
//      producer actually starts. The handoff never dispatches
//      `translate-codex.yml` directly.
//
// The report marks `translation-handoff: pending -> dispatched` with run
// links so a self-production PR's "pending" state is visibly closed.
// Idempotency: a push with no shared-docs group changes dispatches nothing;
// the workflow runs single-flight; a Fetch dispatch failure stops before any
// dispatcher dispatch; a watcher timeout keeps `translation-handoff: pending`
// and the hourly dispatcher schedule picks the work up on its own.

const {spawnSync} = require('node:child_process')

const FETCH_WORKFLOW = 'fetch-docs.yml'
const DISPATCHER_WORKFLOW = 'translation-dispatcher.yml'
// The group vocabulary `fetch-docs.yml` documents for its `group` input.
const FETCH_SUPPORTED_GROUPS = Object.freeze([
    'all', 'guides', 'python', 'java', 'node', 'go', 'cli', 'cloud-sdk', 'rest', 'cpp', 'rust',
])
const SHARED_DOCS_PATH_PREFIX = 'shared-docs/'

function fail(code, message) {
    const error = new Error(`${code}: ${message}`)
    error.code = code
    throw error
}

function nonEmptyString(value) {
    return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null
}

/** Map changed paths to the affected shared-docs Fetch groups. Unknown
 * directories under `shared-docs/` fail closed: dispatching a group Fetch
 * cannot resolve would strand the window silently. Paths outside
 * `shared-docs/` are ignored. */
function affectedSharedDocsGroups({paths, knownGroups} = {}) {
    if (!Array.isArray(paths)) fail('HANDOFF_PATHS_INVALID', 'paths must be an array')
    const known = knownGroups ?? FETCH_SUPPORTED_GROUPS
    const affected = new Set()
    for (const rawPath of paths) {
        const value = nonEmptyString(rawPath)
        if (!value) continue
        const normalized = value.replace(/^\.\//u, '')
        if (!normalized.startsWith(SHARED_DOCS_PATH_PREFIX)) continue
        const remainder = normalized.slice(SHARED_DOCS_PATH_PREFIX.length)
        const group = remainder.split('/')[0]
        if (!group) continue
        if (!known.includes(group)) {
            fail('HANDOFF_GROUP_UNKNOWN', `shared-docs path ${normalized} maps to unknown group ${JSON.stringify(group)}; known groups: ${known.join(', ')}`)
        }
        affected.add(group)
    }
    return [...affected].sort()
}

/** Build the deterministic handoff plan for the affected groups. The
 * dispatcher inputs never include the `dispatch` flag: the repository's
 * `TRANSLATION_DISPATCHER_DISPATCH` variable stays the single armed control
 * for paid producer runs. */
function buildHandoffPlan({groups, guidesPublishMode = 'fetch', budget = '300', guidesMaxFiles = '150'} = {}) {
    const affected = [...new Set(groups ?? [])].sort()
    if (affected.some(group => !FETCH_SUPPORTED_GROUPS.includes(group))) {
        fail('HANDOFF_GROUP_UNKNOWN', `groups must be Fetch-supported: ${affected.join(', ')}`)
    }
    // Match fetch-docs.yml's dev writer guard. Shadow still publishes via Fetch.
    if (!['', 'fetch', 'shadow', 'git'].includes(guidesPublishMode)) {
        fail('HANDOFF_MODE_UNKNOWN', 'Invalid GUIDES_PUBLISH_MODE')
    }
    const skipGuides = guidesPublishMode === 'git' && affected.includes('guides')
    const fetchGroups = skipGuides ? affected.filter(group => group !== 'guides') : affected
    const skipped = skipGuides ? {skippedGroups: ['guides']} : {}
    if (fetchGroups.length === 0) {
        return {
            schemaVersion: '1.0',
            translationHandoff: skipGuides ? 'skipped' : 'pending',
            state: 'no-op',
            reason: skipGuides ? 'Guides Fetch skipped' : 'no shared-docs group changes',
            ...skipped,
            groups: [],
            fetch: null,
            dispatcher: null,
        }
    }
    return {
        schemaVersion: '1.0',
        translationHandoff: 'pending',
        state: 'planned',
        ...skipped,
        groups: fetchGroups,
        fetch: {
            workflow: FETCH_WORKFLOW,
            inputs: {
                group: fetchGroups.join(','),
                publish: 'true',
                target_branch: 'dev',
            },
        },
        dispatcher: {
            workflow: DISPATCHER_WORKFLOW,
            inputs: {
                budget,
                guides_max_files: guidesMaxFiles,
            },
        },
    }
}

function runGitDiffPaths({baseSha, headSha, cwd = process.cwd()}) {
    const base = nonEmptyString(baseSha)
    const head = nonEmptyString(headSha)
    if (!base || !head) fail('HANDOFF_SHAS_REQUIRED', '--base-sha and --head-sha are required')
    const result = spawnSync('git', ['diff', '--name-only', base, head], {cwd, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024})
    if (result.status !== 0) {
        fail('HANDOFF_DIFF_FAILED', (result.stderr || `git diff exited ${result.status}`).trim())
    }
    return result.stdout.split('\n').map(line => line.trim()).filter(Boolean)
}

function defaultGhRunner(env) {
    return (args, options = {}) => {
        const result = spawnSync('gh', args, {encoding: 'utf8', env, cwd: options.cwd ?? process.cwd(), maxBuffer: 32 * 1024 * 1024})
        return {status: result.status ?? 1, stdout: result.stdout ?? '', stderr: result.stderr ?? ''}
    }
}

function runGh(args, {env = process.env, runner = null, cwd = process.cwd()} = {}) {
    const effectiveRunner = runner ?? defaultGhRunner(env)
    const result = effectiveRunner(args, {env, cwd})
    if (result.status !== 0) {
        fail('HANDOFF_GH_FAILED', `gh ${args.join(' ')} failed: ${(result.stderr || result.stdout || `exit ${result.status}`).trim()}`)
    }
    return result
}

function dispatchInputsArgs(inputs) {
    const args = []
    for (const [key, value] of Object.entries(inputs ?? {})) {
        args.push('-f', `${key}=${value}`)
    }
    return args
}

// Statuses a dispatched-but-not-yet-running run can report while it waits in
// the run list. `pending` is what GitHub currently reports for a run blocked
// on its concurrency group (the dispatched Fetch joins `docs-production-dev`
// behind the master-to-dev sync), and `requested` is the pre-queue state.
const ALIVE_RUN_STATUSES = Object.freeze(['requested', 'pending', 'queued', 'in_progress'])

/** Blocking sleep for the real (non-injected) production poll loop: parks
 * the main thread for `ms` without a busy-wait. Node allows `Atomics.wait`
 * on the main thread, unlike browsers. */
function blockingSleep(ms) {
    if (!(ms > 0)) return
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms)
}

/** Dispatch a workflow and resolve the created run id from the run list
 * (workflow + event + created-after window). The just-dispatched run may not
 * appear in the list immediately and may sit `pending` behind its
 * concurrency queue, so resolution polls — bounded by the resolve window —
 * instead of trusting a single listing. */
function dispatchWorkflow({workflow, inputs, repository, branch = 'master', afterIso, env, runner, cwd, resolveTimeoutSeconds = 300, pollIntervalSeconds = 60, sleep, now = () => new Date()}) {
    runGh(['workflow', 'run', workflow, '--repo', repository, '--ref', branch, ...dispatchInputsArgs(inputs)], {env, runner, cwd})
    const deadline = now().getTime() + resolveTimeoutSeconds * 1000
    for (;;) {
        const listing = runGh([
            'run', 'list', '--repo', repository, '--workflow', workflow, '--event', 'workflow_dispatch',
            '--created', `>=${afterIso}`, '--limit', '5', '--json', 'databaseId,createdAt,status',
        ], {env, runner, cwd})
        let runs = []
        try {
            runs = JSON.parse(listing.stdout)
        } catch (error) {
            fail('HANDOFF_RUN_ID_UNRESOLVED', `could not parse the ${workflow} run list: ${error.message}`)
        }
        const run = runs.find(entry => ALIVE_RUN_STATUSES.includes(entry.status))
        if (run) {
            return {runId: run.databaseId, url: `https://github.com/${repository}/actions/runs/${run.databaseId}`}
        }
        if (now().getTime() >= deadline) {
            fail('HANDOFF_RUN_ID_UNRESOLVED', `no alive ${workflow} run (${ALIVE_RUN_STATUSES.join('/')}) found within ${resolveTimeoutSeconds}s after ${afterIso}`)
        }
        sleep(pollIntervalSeconds * 1000)
    }
}

/** Wait for a run to reach a terminal state. Returns 'success',
 * 'failure-timeout' (watch window exceeded; the hourly dispatcher schedule
 * still owns the work) or 'failure' for a conclusively failed run. */
function watchRun({runId, repository, env, runner, cwd, timeoutSeconds = 3600, intervalSeconds = 60, sleep = null}) {
    const deadline = Date.now() + timeoutSeconds * 1000
    while (Date.now() < deadline) {
        const listing = runGh([
            'run', 'view', String(runId), '--repo', repository, '--json', 'status,conclusion',
        ], {env, runner, cwd})
        let view = null
        try {
            view = JSON.parse(listing.stdout)
        } catch (error) {
            fail('HANDOFF_RUN_VIEW_INVALID', `could not parse run view for ${runId}: ${error.message}`)
        }
        if (view.status === 'completed') {
            return view.conclusion === 'success' ? 'success' : 'failure'
        }
        sleep(intervalSeconds * 1000)
    }
    return 'failure-timeout'
}

/**
 * Execute the handoff plan with an injected gh runner (tests) or the real gh
 * CLI (workflow). Returns the machine-readable report.
 */
function runSharedDocsTranslationHandoff({
    groups,
    repository,
    budget,
    guidesMaxFiles,
    env = process.env,
    runner = null,
    cwd = process.cwd(),
    fetchTimeoutSeconds = 10800,
    pollIntervalSeconds = 60,
    resolveTimeoutSeconds = 300,
    sleep = null,
    now = () => new Date(),
} = {}) {
    if (!nonEmptyString(repository)) fail('HANDOFF_REPOSITORY_REQUIRED', 'repository is required')
    // Tests inject a sleep hook; production falls back to a blocking sleep so
    // the resolve/watch loops actually wait between polls.
    const loopSleep = sleep ?? blockingSleep
    const plan = buildHandoffPlan({groups, budget, guidesMaxFiles, guidesPublishMode: env.GUIDES_PUBLISH_MODE})
    const report = {
        ...plan,
        repository,
        fetchRun: null,
        dispatcherRun: null,
    }
    if (plan.state === 'no-op') {
        return report
    }
    const afterIso = now().toISOString()
    const dispatched = dispatchWorkflow({
        workflow: plan.fetch.workflow,
        inputs: plan.fetch.inputs,
        repository,
        afterIso,
        env,
        runner,
        cwd,
        resolveTimeoutSeconds,
        pollIntervalSeconds,
        sleep: loopSleep,
        now,
    })
    report.fetchRun = dispatched
    report.state = 'fetch-dispatched'
    const watched = watchRun({
        runId: dispatched.runId,
        repository,
        env,
        runner,
        cwd,
        timeoutSeconds: fetchTimeoutSeconds,
        intervalSeconds: pollIntervalSeconds,
        sleep: loopSleep,
    })
    report.fetchWatch = {conclusion: watched}
    if (watched !== 'success') {
        report.translationHandoff = 'pending'
        report.state = watched === 'failure-timeout' ? 'fetch-watch-timeout' : 'fetch-failed'
        report.reason = watched === 'failure-timeout'
            ? `the dispatched Fetch run did not finish within ${fetchTimeoutSeconds}s; the hourly translation-dispatcher schedule still owns the work`
            : 'the dispatched Fetch run failed; fix Fetch before translation'
        return report
    }
    const dispatcherDispatched = dispatchWorkflow({
        workflow: plan.dispatcher.workflow,
        inputs: plan.dispatcher.inputs,
        repository,
        afterIso: now().toISOString(),
        env,
        runner,
        cwd,
        resolveTimeoutSeconds,
        pollIntervalSeconds,
        sleep: loopSleep,
        now,
    })
    report.dispatcherRun = dispatcherDispatched
    report.translationHandoff = 'dispatched'
    report.state = 'dispatched'
    return report
}

function renderReportMarkdown(report) {
    const lines = [
        '## shared-docs translation handoff',
        '',
        `\`translation-handoff: ${report.translationHandoff}\` — state: \`${report.state}\``,
        '',
    ]
    if (report.groups.length > 0) lines.push(`Affected groups: ${report.groups.join(', ')}`)
    if (report.fetchRun) lines.push(`Fetch (${report.fetch.workflow}): ${report.fetchRun.url}`)
    if (report.dispatcherRun) lines.push(`Translation dispatcher (${report.dispatcher.workflow}): ${report.dispatcherRun.url}`)
    if (report.reason) lines.push(`Note: ${report.reason}`)
    if (report.skippedGroups?.includes('guides')) {
        lines.push('The Git publisher owns Guides on dev. The hourly dispatcher checks for pending translations.')
    } else if (report.state === 'no-op') {
        lines.push('No shared-docs group changes; nothing dispatched.')
    }
    return lines.join('\n')
}

async function main() {
    const args = process.argv.slice(2)
    const readFlag = name => {
        const index = args.indexOf(`--${name}`)
        return index >= 0 ? args[index + 1] : null
    }
    const hasFlag = name => args.includes(`--${name}`)
    if (hasFlag('summary')) {
        // Render a saved handoff report (JSON on stdin) as the step summary
        // markdown; never dispatches.
        const fs = require('node:fs')
        const report = JSON.parse(fs.readFileSync(0, 'utf8'))
        console.log(renderReportMarkdown(report))
        return
    }
    const repository = readFlag('repository') ?? process.env.GITHUB_REPOSITORY ?? null
    const dryRun = hasFlag('dry-run')
    const groupsFromFlag = readFlag('groups')
    let groups
    if (groupsFromFlag !== null) {
        groups = affectedSharedDocsGroups({paths: groupsFromFlag.split(',').map(entry => `shared-docs/${entry}/`), knownGroups: FETCH_SUPPORTED_GROUPS})
    } else {
        groups = affectedSharedDocsGroups({
            paths: runGitDiffPaths({baseSha: readFlag('base-sha'), headSha: readFlag('head-sha')}),
        })
    }
    const options = {
        groups,
        budget: readFlag('budget') ?? '300',
        guidesMaxFiles: readFlag('guides-max-files') ?? '150',
    }
    const report = dryRun
        ? {...buildHandoffPlan({...options, guidesPublishMode: process.env.GUIDES_PUBLISH_MODE}), repository, fetchRun: null, dispatcherRun: null}
        : runSharedDocsTranslationHandoff({
            ...options,
            repository,
            fetchTimeoutSeconds: Number(readFlag('fetch-timeout-seconds') ?? '10800'),
            pollIntervalSeconds: Number(readFlag('poll-interval-seconds') ?? '60'),
            resolveTimeoutSeconds: Number(readFlag('resolve-timeout-seconds') ?? '300'),
        })
    const output = readFlag('out')
    const serialized = `${JSON.stringify(report, null, 2)}\n`
    if (readFlag('summary')) {
        console.log(renderReportMarkdown(report))
        return
    }
    if (output) {
        const fs = require('node:fs')
        fs.mkdirSync(require('node:path').dirname(output), {recursive: true})
        fs.writeFileSync(output, serialized)
    } else {
        process.stdout.write(serialized)
    }
    console.log(renderReportMarkdown(report))
    if (report.state === 'no-op' || report.translationHandoff === 'dispatched') return
    if (dryRun) return
    process.exitCode = 1
}

module.exports = {
    DISPATCHER_WORKFLOW,
    FETCH_SUPPORTED_GROUPS,
    FETCH_WORKFLOW,
    SHARED_DOCS_PATH_PREFIX,
    affectedSharedDocsGroups,
    buildHandoffPlan,
    renderReportMarkdown,
    runGitDiffPaths,
    runSharedDocsTranslationHandoff,
}

if (require.main === module) {
    main().catch(error => {
        console.error(error.message)
        process.exit(1)
    })
}
