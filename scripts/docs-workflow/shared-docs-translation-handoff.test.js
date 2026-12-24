'use strict'

// Contract tests for the shared-docs post-merge translation handoff (PR-9 /
// H15): fake gh runners only, zero network, zero paid producer dispatches.

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')
const yaml = require('js-yaml')

const {
    DISPATCHER_WORKFLOW,
    FETCH_WORKFLOW,
    affectedSharedDocsGroups,
    buildHandoffPlan,
    renderReportMarkdown,
    runSharedDocsTranslationHandoff,
} = require('./shared-docs-translation-handoff')

const WORKFLOW_PATH = path.resolve(__dirname, '..', '..', '.github', 'workflows', 'shared-docs-translation-handoff.yml')

function ghRecorder() {
    const calls = []
    const runner = (args) => {
        calls.push(args.join(' '))
        if (args[0] === 'run' && args[1] === 'list') {
            return {status: 0, stdout: JSON.stringify([{databaseId: 4242, createdAt: new Date().toISOString(), status: 'queued'}]), stderr: ''}
        }
        if (args[0] === 'run' && args[1] === 'view') {
            return {status: 0, stdout: JSON.stringify({status: 'completed', conclusion: 'success'}), stderr: ''}
        }
        return {status: 0, stdout: '', stderr: ''}
    }
    return {calls, runner}
}

test('affectedSharedDocsGroups maps shared-docs paths to groups and ignores everything else', () => {
    assert.deepEqual(
        affectedSharedDocsGroups({paths: [
            'shared-docs/python/manual.yaml',
            'shared-docs/java/content/Client.md',
            'shared-docs/node/lane.yaml',
            'packages/docs-tooling/src/reference/cli/meta/commands/x.json',
            'README.md',
            'content/en/guides/x.md',
        ]}),
        ['java', 'node', 'python'],
    )
})

test('affectedSharedDocsGroups fails closed on an unknown shared-docs directory', () => {
    assert.throws(
        () => affectedSharedDocsGroups({paths: ['shared-docs/haskell/manual.yaml']}),
        /HANDOFF_GROUP_UNKNOWN.*haskell/,
    )
    assert.throws(
        () => affectedSharedDocsGroups({paths: ['shared-docs/core/cloud-adjudication.ts']}),
        /HANDOFF_GROUP_UNKNOWN.*core/,
    )
})

test('the plan dispatches fetch with publish=true and target_branch=dev, and never arms the dispatcher', () => {
    const plan = buildHandoffPlan({groups: ['python', 'java']})
    assert.equal(plan.translationHandoff, 'pending')
    assert.deepEqual(plan.groups, ['java', 'python'])
    assert.equal(plan.fetch.workflow, FETCH_WORKFLOW)
    assert.deepEqual(plan.fetch.inputs, {group: 'java,python', publish: 'true', target_branch: 'dev'})
    assert.equal(plan.dispatcher.workflow, DISPATCHER_WORKFLOW)
    assert.deepEqual(Object.keys(plan.dispatcher.inputs).sort(), ['budget', 'guides_max_files'])
    assert.equal('dispatch' in plan.dispatcher.inputs, false, 'the dispatcher armed variable must stay the only paid-run control')
    assert.equal(plan.dispatcher.inputs.budget, '300')
})

test('the plan is a no-op without group changes', () => {
    const plan = buildHandoffPlan({groups: []})
    assert.equal(plan.state, 'no-op')
    assert.equal(plan.fetch, null)
    assert.equal(plan.dispatcher, null)
    assert.throws(() => buildHandoffPlan({groups: ['unknown-lane']}), /HANDOFF_GROUP_UNKNOWN/)
})

test('Git-owned Guides skip both dispatches and leave translation to the schedule', () => {
    const {calls, runner} = ghRecorder()
    const report = runSharedDocsTranslationHandoff({
        groups: ['guides'],
        env: {GUIDES_PUBLISH_MODE: 'git'},
        repository: 'zilliztech/zdoc',
        runner,
    })
    assert.deepEqual(calls, [])
    assert.deepEqual(report.groups, [])
    assert.deepEqual(report.skippedGroups, ['guides'])
    assert.equal(report.state, 'no-op')
    assert.equal(report.translationHandoff, 'skipped')
    assert.equal(report.fetch, null)
    assert.equal(report.dispatcher, null)
    const summary = renderReportMarkdown(report)
    assert.match(summary, /Git publisher.*hourly dispatcher/)
    assert.doesNotMatch(summary, /translation-handoff: pending|No shared-docs group changes/)
})

test('a mixed Git push keeps Reference groups and chains only after their Fetch succeeds', () => {
    const {calls, runner} = ghRecorder()
    const report = runSharedDocsTranslationHandoff({
        groups: ['python', 'guides', 'node', 'guides'],
        env: {GUIDES_PUBLISH_MODE: 'git'},
        repository: 'zilliztech/zdoc',
        runner,
        sleep: () => {},
    })
    assert.deepEqual(report.groups, ['node', 'python'])
    assert.deepEqual(report.skippedGroups, ['guides'])
    assert.equal(report.translationHandoff, 'dispatched')
    assert.match(renderReportMarkdown(report), /Git publisher/)
    const runs = calls.filter(call => call.startsWith('workflow run'))
    assert.equal(runs.length, 2)
    assert.match(runs[0], /fetch-docs\.yml .* -f group=node,python -f publish=true -f target_branch=dev/)
    assert.match(runs[1], /translation-dispatcher\.yml/)
    assert.doesNotMatch(runs[1], /-f dispatch=/)
})

test('handoff modes match Fetch ownership and unknown groups or modes fail closed', () => {
    const groups = ['guides', 'rest']
    const legacy = buildHandoffPlan({groups})
    assert.equal(legacy.fetch.inputs.group, 'guides,rest')
    for (const guidesPublishMode of ['fetch', 'shadow', '']) {
        assert.deepEqual(buildHandoffPlan({groups, guidesPublishMode}), legacy)
    }
    assert.deepEqual(buildHandoffPlan({groups: ['rest'], guidesPublishMode: 'git'}), buildHandoffPlan({groups: ['rest']}))
    assert.throws(() => buildHandoffPlan({groups, guidesPublishMode: 'other'}), /GUIDES_PUBLISH_MODE/)
    assert.throws(() => buildHandoffPlan({groups: ['guides', 'unknown'], guidesPublishMode: 'git'}), /HANDOFF_GROUP_UNKNOWN/)
})

test('runSharedDocsTranslationHandoff dispatches fetch, waits for success, then chains the dispatcher', () => {
    const {calls, runner} = ghRecorder()
    const report = runSharedDocsTranslationHandoff({
        groups: ['python'],
        repository: 'zilliztech/zdoc',
        runner,
        sleep: () => {},
    })
    assert.equal(report.translationHandoff, 'dispatched')
    assert.equal(report.state, 'dispatched')
    assert.equal(report.fetchRun.runId, 4242)
    assert.equal(report.dispatcherRun.runId, 4242)
    assert.match(report.fetchRun.url, /actions\/runs\/4242$/)
    const runArgs = calls.filter(call => call.startsWith('workflow run'))
    assert.equal(runArgs.length, 2, 'exactly two workflow dispatches')
    assert.match(runArgs[0], /run fetch-docs\.yml --repo zilliztech\/zdoc --ref master -f group=python -f publish=true -f target_branch=dev/)
    // The dispatcher dispatch must NOT carry -f dispatch=true.
    assert.match(runArgs[1], /run translation-dispatcher\.yml --repo zilliztech\/zdoc --ref master/)
    assert.doesNotMatch(runArgs[1], /-f dispatch=/)
    const markdown = renderReportMarkdown(report)
    assert.match(markdown, /translation-handoff: dispatched/)
    assert.match(markdown, /Fetch \(fetch-docs\.yml\): https:\/\/github\.com\/zilliztech\/zdoc\/actions\/runs\/4242/)
})

test('a no-op push dispatches nothing (idempotency)', () => {
    const {calls, runner} = ghRecorder()
    const report = runSharedDocsTranslationHandoff({
        groups: [],
        repository: 'zilliztech/zdoc',
        runner,
        sleep: () => {},
    })
    assert.equal(report.translationHandoff, 'pending')
    assert.equal(report.state, 'no-op')
    assert.equal(calls.length, 0, 'no gh calls at all')
})

test('a failed Fetch run stops before any dispatcher dispatch and the handoff stays pending', () => {
    const calls = []
    const runner = (args) => {
        calls.push(args.join(' '))
        if (args[0] === 'run' && args[1] === 'view') {
            return {status: 0, stdout: JSON.stringify({status: 'completed', conclusion: 'failure'}), stderr: ''}
        }
        if (args[0] === 'run' && args[1] === 'list') {
            return {status: 0, stdout: JSON.stringify([{databaseId: 43, createdAt: new Date().toISOString(), status: 'queued'}]), stderr: ''}
        }
        return {status: 0, stdout: '', stderr: ''}
    }
    const report = runSharedDocsTranslationHandoff({
        groups: ['node'],
        repository: 'zilliztech/zdoc',
        runner,
        sleep: () => {},
    })
    assert.equal(report.translationHandoff, 'pending')
    assert.equal(report.state, 'fetch-failed')
    assert.equal(report.dispatcherRun, null)
    assert.equal(calls.filter(call => call.includes('workflow run')).length, 1, 'no dispatcher dispatch after a failed Fetch')
    assert.match(renderReportMarkdown(report), /translation-handoff: pending/)
})

test('a Fetch watch timeout keeps the handoff pending and defers to the hourly dispatcher', () => {
    const calls = []
    const runner = (args) => {
        calls.push(args.join(' '))
        if (args[0] === 'run' && args[1] === 'view') {
            return {status: 0, stdout: JSON.stringify({status: 'in_progress', conclusion: null}), stderr: ''}
        }
        if (args[0] === 'run' && args[1] === 'list') {
            return {status: 0, stdout: JSON.stringify([{databaseId: 44, createdAt: new Date().toISOString(), status: 'in_progress'}]), stderr: ''}
        }
        return {status: 0, stdout: '', stderr: ''}
    }
    const report = runSharedDocsTranslationHandoff({
        groups: ['node'],
        repository: 'zilliztech/zdoc',
        runner,
        sleep: () => {},
        fetchTimeoutSeconds: 0.05,
        pollIntervalSeconds: 0.01,
    })
    assert.equal(report.translationHandoff, 'pending')
    assert.equal(report.state, 'fetch-watch-timeout')
    assert.equal(report.dispatcherRun, null)
    assert.equal(calls.filter(call => call.includes('workflow run')).length, 1)
    assert.match(report.reason, /hourly translation-dispatcher schedule still owns the work/)
})

test('a gh dispatch failure fails closed without chaining', () => {
    const runner = () => ({status: 1, stdout: '', stderr: 'gh: not authorized'})
    assert.throws(
        () => runSharedDocsTranslationHandoff({groups: ['go'], repository: 'zilliztech/zdoc', runner}),
        /HANDOFF_GH_FAILED.*not authorized/,
    )
})

test('run resolution accepts a concurrency-blocked (pending) dispatched run', () => {
    // A dispatched Fetch joins the docs-production-dev queue behind the
    // master-to-dev sync and reports `pending` (not `queued`) while it waits.
    const calls = []
    const runner = (args) => {
        calls.push(args.join(' '))
        if (args[0] === 'run' && args[1] === 'list') {
            return {status: 0, stdout: JSON.stringify([{databaseId: 45, createdAt: new Date().toISOString(), status: 'pending'}]), stderr: ''}
        }
        if (args[0] === 'run' && args[1] === 'view') {
            return {status: 0, stdout: JSON.stringify({status: 'completed', conclusion: 'success'}), stderr: ''}
        }
        return {status: 0, stdout: '', stderr: ''}
    }
    const report = runSharedDocsTranslationHandoff({
        groups: ['cli'],
        repository: 'zilliztech/zdoc',
        runner,
        sleep: () => {},
    })
    assert.equal(report.translationHandoff, 'dispatched')
    assert.equal(report.fetchRun.runId, 45)
})

test('run resolution retries the listing until the dispatched run appears', () => {
    let listCalls = 0
    const calls = []
    const runner = (args) => {
        calls.push(args.join(' '))
        if (args[0] === 'run' && args[1] === 'list') {
            listCalls += 1
            if (listCalls === 1) return {status: 0, stdout: '[]', stderr: ''}
            return {status: 0, stdout: JSON.stringify([{databaseId: 46, createdAt: new Date().toISOString(), status: 'pending'}]), stderr: ''}
        }
        if (args[0] === 'run' && args[1] === 'view') {
            return {status: 0, stdout: JSON.stringify({status: 'completed', conclusion: 'success'}), stderr: ''}
        }
        return {status: 0, stdout: '', stderr: ''}
    }
    const report = runSharedDocsTranslationHandoff({
        groups: ['python'],
        repository: 'zilliztech/zdoc',
        runner,
        sleep: () => {},
        resolveTimeoutSeconds: 30,
        pollIntervalSeconds: 1,
    })
    assert.equal(report.translationHandoff, 'dispatched')
    assert.equal(report.fetchRun.runId, 46)
    assert.ok(listCalls >= 2, 'the resolution must poll again instead of failing after one listing')
})

test('run resolution fails closed only after the resolve window elapses', () => {
    let fakeNowMs = 0
    const calls = []
    const runner = (args) => {
        calls.push(args.join(' '))
        if (args[0] === 'run' && args[1] === 'list') {
            return {status: 0, stdout: '[]', stderr: ''}
        }
        return {status: 0, stdout: '', stderr: ''}
    }
    assert.throws(
        () => runSharedDocsTranslationHandoff({
            groups: ['python'],
            repository: 'zilliztech/zdoc',
            runner,
            sleep: ms => { fakeNowMs += ms },
            now: () => new Date(fakeNowMs),
            resolveTimeoutSeconds: 30,
            pollIntervalSeconds: 10,
        }),
        /HANDOFF_RUN_ID_UNRESOLVED/,
    )
    const listCalls = calls.filter(call => call.startsWith('run list')).length
    assert.ok(listCalls >= 2, `expected at least two listings before failing, got ${listCalls}`)
})

test('without an injected sleep the watch loop uses a real blocking sleep', () => {
    // Production main() cannot inject a sleep hook: the watch loop must fall
    // back to a blocking sleep instead of failing with HANDOFF_SLEEP_REQUIRED.
    // pollIntervalSeconds 0 keeps the test instant.
    let viewCalls = 0
    const runner = (args) => {
        if (args[0] === 'run' && args[1] === 'list') {
            return {status: 0, stdout: JSON.stringify([{databaseId: 47, createdAt: new Date().toISOString(), status: 'pending'}]), stderr: ''}
        }
        if (args[0] === 'run' && args[1] === 'view') {
            viewCalls += 1
            return viewCalls === 1
                ? {status: 0, stdout: JSON.stringify({status: 'in_progress', conclusion: null}), stderr: ''}
                : {status: 0, stdout: JSON.stringify({status: 'completed', conclusion: 'success'}), stderr: ''}
        }
        return {status: 0, stdout: '', stderr: ''}
    }
    const report = runSharedDocsTranslationHandoff({
        groups: ['cli'],
        repository: 'zilliztech/zdoc',
        runner,
        pollIntervalSeconds: 0,
    })
    assert.equal(report.translationHandoff, 'dispatched')
    assert.equal(report.dispatcherRun.runId, 47)
    assert.ok(viewCalls >= 2, 'the watch loop polled again')
})

test('the handoff watch window spans a Fetch queued behind the master-to-dev sync', () => {
    // Observed production totals: a content master push holds
    // docs-production-dev in the master-to-dev sync for 20-45 minutes and a
    // Guides Fetch can run 28 minutes up to ~2.5 hours. The watch must cover
    // queue wait plus run time (3h) with job headroom for checkout and the
    // two bounded run resolutions (<=300s each).
    const workflow = yaml.load(fs.readFileSync(WORKFLOW_PATH, 'utf8'))
    assert.equal(workflow.jobs.handoff['timeout-minutes'], 210)
    const handoffStep = workflow.jobs.handoff.steps.find(step => step.id === 'handoff')
    assert.equal(handoffStep.env.FETCH_TIMEOUT_SECONDS, '10800')
})

test('the handoff workflow stays single-flight, least-privilege, and never arms paid runs', () => {
    const workflow = yaml.load(fs.readFileSync(WORKFLOW_PATH, 'utf8'))
    assert.deepEqual(workflow.concurrency, {group: 'shared-docs-translation-handoff', 'cancel-in-progress': false})
    assert.deepEqual(workflow.permissions, {contents: 'read', actions: 'write'})
    assert.deepEqual(workflow['on'].push.branches, ['master'])
    assert.match(workflow['on'].push.paths[0], /shared-docs/)
    const source = fs.readFileSync(WORKFLOW_PATH, 'utf8')
    // The workflow must never RUN the codex producer directly (mentioning it
    // in a comment is fine — dispatching it is not) and must not create its
    // own production queue reference.
    assert.doesNotMatch(source, /workflow run.*translate-codex|gh workflow run.*translate-codex/)
    const handoffStep = workflow.jobs.handoff.steps.find(step => step.id === 'handoff')
    assert.ok(handoffStep, 'the dispatch step must exist')
    assert.doesNotMatch(handoffStep.run, /translate-codex/)
    assert.doesNotMatch(handoffStep.run, /docs-production-dev/)
    assert.match(source, /fetch-docs\.yml/)
    assert.match(source, /translation-dispatcher\.yml/)
    assert.match(source, /TRANSLATION_DISPATCHER_DISPATCH/, 'the armed variable is documented in the workflow')
    assert.doesNotMatch(handoffStep.run, /-f dispatch/)
    // Dispatch inputs reach gh through env, never through shell interpolation.
    assert.doesNotMatch(handoffStep.run, /\$\{\{ inputs\./)
    assert.doesNotMatch(handoffStep.run, /\$\{\{ github\.event\./)
})

test('the workflow uses the Fetch mode for planning and preserves the skipped Guides evidence', () => {
    const workflow = yaml.load(fs.readFileSync(WORKFLOW_PATH, 'utf8'))
    assert.equal(workflow.env.GUIDES_PUBLISH_MODE, "${{ vars.GUIDES_PUBLISH_MODE || 'fetch' }}")
    const steps = workflow.jobs.handoff.steps
    assert.match(steps.find(step => step.id === 'handoff').if, /steps\.groups\.outputs\.groups != ''/)
    assert.match(steps.find(step => step.uses?.startsWith('actions/upload-artifact')).if, /steps\.groups\.outcome == 'success'/)
    assert.match(steps.find(step => step.name === 'Report the handoff state').run, /plan\.json/)
})

test('the planning step gates on Fetch groups and passes the original groups to the CLI', () => {
    const {spawnSync} = require('node:child_process')
    const {steps} = yaml.load(fs.readFileSync(WORKFLOW_PATH, 'utf8')).jobs.handoff
    const script = steps.find(step => step.id === 'groups').run
    const handoff = steps.find(step => step.id === 'handoff')
    assert.equal(handoff.env.AFFECTED_GROUPS, '${{ steps.groups.outputs.requested }}')
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'handoff-step-'))
    // Only the list of changed paths is synthetic. Run the actual Bash and planning CLI.
    fs.writeFileSync(path.join(dir, 'git'), '#!/bin/sh\nprintf "%s\\n" "$CHANGED_PATHS"\n', {mode: 0o700})
    for (const [paths, expected] of [
        ['shared-docs/guides/pages/example/lock.yaml', 'groups=\nrequested=guides'],
        ['shared-docs/guides/pages/example/lock.yaml\nshared-docs/node/lane.yaml', 'groups=node\nrequested=node,guides'],
    ]) {
        const output = path.join(dir, 'output')
        fs.writeFileSync(output, '')
        const run = spawnSync('bash', ['-c', script], {
            cwd: path.resolve(__dirname, '../..'),
            encoding: 'utf8',
            env: {
                PATH: dir + path.delimiter + process.env.PATH, CHANGED_PATHS: paths,
                BASE_SHA: 'a'.repeat(40), HEAD_SHA: 'b'.repeat(40), GUIDES_PUBLISH_MODE: 'git',
                RUNNER_TEMP: dir, GITHUB_OUTPUT: output, GITHUB_REPOSITORY: 'zilliztech/zdoc',
            },
        })
        assert.equal(run.status, 0, run.stderr)
        assert.equal(fs.readFileSync(output, 'utf8').trim(), expected)
    }
})

test('the CLI applies Git ownership to dry runs and explicit groups without invoking gh', () => {
    const {spawnSync} = require('node:child_process')
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'handoff-git-'))
    for (const args of [['--groups', 'guides,java', '--dry-run'], ['--groups', 'guides']]) {
        const out = path.join(dir, args[1] + '.json')
        const run = spawnSync(process.execPath, [
            path.join(__dirname, 'shared-docs-translation-handoff.js'),
            '--repository', 'zilliztech/zdoc', ...args, '--out', out,
        ], {encoding: 'utf8', env: {GUIDES_PUBLISH_MODE: 'git', PATH: dir}})
        assert.equal(run.status, 0, run.stderr)
        const report = JSON.parse(fs.readFileSync(out, 'utf8'))
        assert.deepEqual(report.groups, args.includes('--dry-run') ? ['java'] : [])
        assert.deepEqual(report.skippedGroups, ['guides'])
        assert.equal(report.fetchRun, null)
    }
})

test('the CLI plans a dry run without gh and writes the report artifact', () => {
    const {spawnSync} = require('node:child_process')
    const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'handoff-cli-')), 'report.json')
    const run = spawnSync(process.execPath, [
        path.join(__dirname, 'shared-docs-translation-handoff.js'),
        '--repository', 'zilliztech/zdoc',
        '--groups', 'python,java',
        '--dry-run',
        '--out', out,
    ], {encoding: 'utf8'})
    assert.equal(run.status, 0, run.stderr)
    const report = JSON.parse(fs.readFileSync(out, 'utf8'))
    assert.equal(report.translationHandoff, 'pending')
    assert.deepEqual(report.groups, ['java', 'python'])
    assert.deepEqual(report.fetch.inputs, {group: 'java,python', publish: 'true', target_branch: 'dev'})
    assert.equal(report.fetchRun, null)
})
