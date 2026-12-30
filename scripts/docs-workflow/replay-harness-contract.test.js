'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')

const repositoryRoot = path.resolve(__dirname, '../..')

function read(relative) {
  return fs.readFileSync(path.join(repositoryRoot, relative), 'utf8')
}

test('package scripts expose stable focused and aggregate replay harness entrypoints', () => {
  const scripts = JSON.parse(read('package.json')).scripts
  const expected = {
    'test:replay:contract': 'node --test scripts/docs-workflow/replay-harness-contract.test.js',
    'test:replay:fetch': 'node --test scripts/docs-workflow/replay-fetch-publication-fifo.test.js',
    'test:replay:recovery': 'node --test scripts/docs-workflow/replay-recovery-plan.test.js',
    'test:replay:translation': 'node --test scripts/docs-workflow/replay-translation-publication-fifo.test.js scripts/docs-workflow/replay-translation-monitor-artifacts.test.js',
    'test:replay:shared-pages': 'node --test --test-concurrency=4 scripts/docs-workflow/guides-shared-regeneration.test.js scripts/docs-workflow/replay-shared-pages.test.js scripts/docs-workflow/replay-shared-pages-fallback.test.js scripts/docs-workflow/replay-shared-pages-channels.test.js',
    'test:replay:cloud-pages': 'node --test scripts/docs-workflow/replay-cloud-pages.test.js',
    'test:replay:shared-docs-cloud-pages': 'node --test scripts/docs-workflow/replay-shared-docs-cloud-pages.test.js',
    'test:replay:git-toc': 'node --test scripts/docs-workflow/replay-git-toc.test.js',
    'test:replay:pure-git-publish': 'node --test scripts/docs-workflow/replay-pure-git-publish.test.js',
    'test:replay:feature-uat': 'node --test scripts/docs-workflow/replay-feature-uat.test.js',
    'test:replay:release-sync': 'node --test scripts/docs-workflow/replay-release-sync.test.js',
    'test:replay:feature-guides': 'node --test scripts/docs-workflow/replay-feature-guides.test.js',
    'test:replay:localized-pages': 'node --test scripts/docs-workflow/replay-localized-pages.test.js',
    'test:replay:requested': 'node --test scripts/docs-workflow/replay-requested-guides.test.js',
    'test:workflow-matrix': 'node --test scripts/docs-workflow/select-tests-for-changes.test.js',
    'test:for-change': 'node scripts/docs-workflow/select-tests-for-changes.js',
    'test:replay': 'node --test --test-concurrency=4 scripts/docs-workflow/replay-harness-contract.test.js scripts/docs-workflow/select-tests-for-changes.test.js scripts/docs-workflow/replay-fetch-publication-fifo.test.js scripts/docs-workflow/replay-recovery-plan.test.js scripts/docs-workflow/replay-requested-guides.test.js scripts/docs-workflow/guides-shared-regeneration.test.js scripts/docs-workflow/replay-shared-pages.test.js scripts/docs-workflow/replay-shared-pages-fallback.test.js scripts/docs-workflow/replay-shared-pages-channels.test.js scripts/docs-workflow/replay-localized-pages.test.js scripts/docs-workflow/replay-cloud-pages.test.js scripts/docs-workflow/replay-shared-docs-cloud-pages.test.js scripts/docs-workflow/replay-git-toc.test.js scripts/docs-workflow/replay-pure-git-publish.test.js scripts/docs-workflow/replay-feature-guides.test.js scripts/docs-workflow/replay-feature-uat.test.js scripts/docs-workflow/replay-release-sync.test.js',
    'test:replay:all': 'pnpm run test:replay && pnpm run test:replay:translation',
  }
  for (const [name, command] of Object.entries(expected)) assert.equal(scripts[name], command, name)
  for (const command of Object.values(expected)) {
    for (const match of command.matchAll(/scripts\/docs-workflow\/[A-Za-z0-9._-]+\.test\.js/gu)) {
      assert.equal(fs.existsSync(path.join(repositoryRoot, match[0])), true, match[0])
    }
  }
})

test('PR and scheduled CI use the stable replay harness entrypoints', () => {
  const pullRequestWorkflow = read('.github/workflows/site-validation.yml')
  const scheduledWorkflow = read('.github/workflows/replay-tests.yml')
  assert.match(pullRequestWorkflow, /- run: pnpm test:replay(?:\r?\n|$)/u)
  assert.match(scheduledWorkflow, /run: pnpm test:replay:translation(?:\r?\n|$)/u)
})

test('the real Feature replay is optional, compares one pinned input and has no writer', () => {
  const source = read('.github/workflows/replay-tests.yml')
  const { jobs, on } = require('js-yaml').load(source)
  assert.equal(on.workflow_dispatch.inputs.feature_dev_sha.required, false)
  for (const name of ['translation_replay', 'dev_real_asset_replay']) {
    assert.equal(jobs[name].if, '${{ !inputs.feature_dev_sha }}')
  }
  assert.match(jobs.feature_baseline.if, /github.event_name == 'workflow_dispatch'/)
  assert.match(jobs.feature_baseline.steps[0].run, /refs\/heads\/dev/)
  assert.match(jobs.feature_baseline.steps[0].run, /test "\$tip" = "\$EXPECTED_DEV"/)
  assert.equal(jobs.feature_replay.needs, 'feature_baseline')
  assert.equal(jobs.feature_replay['runs-on'], 'ubuntu-24.04')
  assert.deepEqual(jobs.feature_replay.strategy.matrix.lane, ['full', 'incremental'])
  assert.ok(jobs.feature_replay.steps.some(step =>
    step.run === 'pnpm exec vitest run packages/docs-tooling/src/runtime-contract.test.ts'))
  const fetch = jobs.feature_replay.steps.find(step => step.run?.includes('git init --bare')).run
  assert.match(fetch, /fetch --no-tags --no-recurse-submodules https:\/\/github\.com\/zilliztech\/zdoc\.git "\$DEV_SHA"/)
  assert.doesNotMatch(fetch, /--(?:depth|shallow|filter)/)
  assert.match(fetch, /rev-parse FETCH_HEAD\)" = "\$DEV_SHA"/)
  assert.deepEqual(jobs.feature_comparison.needs, ['feature_baseline', 'feature_replay'])
  for (const job of [jobs.feature_replay, jobs.feature_comparison]) {
    assert.deepEqual(job.permissions, { contents: 'read' })
    assert.equal(job.steps[0].with['persist-credentials'], false)
    assert.equal(job.steps[0].with.ref, '${{ github.sha }}')
    assert.doesNotMatch(JSON.stringify(job), /secrets\.|continue-on-error|git push|docs-production-dev/)
  }
  assert.equal(jobs.feature_replay.steps.at(-1).with.path, '${{ runner.temp }}/${{ matrix.lane }}.json')
  assert.match(jobs.feature_comparison.steps.at(-1).run, /replay-feature-guides\.js compare/)
  assert.match(read('README.md'), /pnpm test:replay:feature-guides/)
  assert.match(read('runbook/release-channel-gating.md'), /feature_dev_sha/)
})

test('PR CI blocks merges on any dev-compat failure and attributes it in the message', () => {
  const pullRequestWorkflow = read('.github/workflows/site-validation.yml')
  const snapshot = /^  snapshot: '(.+)',$/mu.exec(read('scripts/docs-workflow/replay-cloud-pages.js'))?.[1]
  assert.ok(snapshot, 'REAL_ASSET_PATHS.snapshot must stay defined')
  const job = /  dev_compat:\r?\n(?:.*\r?\n)*?  site_validation:\r?\n/u.exec(pullRequestWorkflow)?.[0]
  assert.ok(job, 'the dev_compat job must exist')
  assert.match(job, /Overlay the dev tip snapshot onto the PR tree/u)
  assert.ok(job.includes(`FETCH_HEAD:${snapshot}`), 'the candidate overlay must carry exactly the REAL_ASSET_PATHS snapshot')
  assert.match(job, /Route the dev snapshot with this PR's harness/u)
  // Blocking by design: every merge must leave master's harness compatible
  // with the dev tip's data. The baseline run only attributes the failure in
  // the message (PR-caused vs dev drift); both exit nonzero, so a drift
  // blocks merges until a harness fix lands on master and syncs to dev.
  assert.match(job, /::error::PR-attributable dev-compat break/u)
  assert.match(job, /::error::Dev real-asset drift/u)
  assert.match(job, /the check is blocking by design/u)
  assert.match(job, /          exit 1\n/u)
  // The gate folds the job so a dev-compat failure blocks the merge.
  assert.match(pullRequestWorkflow, /DEV_COMPAT_RESULT: \$\{\{ needs\.dev_compat\.result \}\}/u)
  assert.match(pullRequestWorkflow, /test "\$DEV_COMPAT_RESULT" = success/u)
})

test('scheduled CI replays the hermetic suites against the dev tip', () => {
  const scheduledWorkflow = read('.github/workflows/replay-tests.yml')
  const devJob = /  dev_real_asset_replay:\r?\n(?:.*\r?\n)*?      - name: Run hermetic replay suites against dev-owned real assets\r?\n        run: pnpm test:replay(?:\r?\n|$)/u.exec(scheduledWorkflow)?.[0]
  assert.ok(devJob, 'replay-tests.yml must replay the hermetic suites against the dev tip')
  assert.match(devJob, /ref: dev/u)
  // The dev-tip job must run the same aggregate entrypoint PR CI overlays, so
  // a real-asset shape drift that evades the per-PR snapshot overlay still
  // surfaces on the daily schedule.
  assert.match(devJob, /run: pnpm test:replay(?:\r?\n|$)/u)
})

test('the guides fetch lane routes promoted snapshot bytes through the canary before publishing', () => {
  // Gate T2 of the dev-compatibility chain: the PR check (T1) and the sync
  // candidate validation (T3) both test harness x dev data, but only the
  // guides fetch publication mints new snapshot bytes. This step is the
  // write-side induction link - incompatible data fails the assemble job
  // closed before the checkpoint artifact exists, so "PR CI green implies sync
  // green" holds even when no PR touched the harness.
  const workflow = read('.github/workflows/_assemble-guides.yml')
  const snapshot = /^  snapshot: '(.+)',$/mu.exec(read('scripts/docs-workflow/replay-cloud-pages.js'))?.[1]
  assert.ok(snapshot, 'REAL_ASSET_PATHS.snapshot must stay defined')
  const step = /      - name: Pre-write real-asset replay canary\r?\n(?:.*\r?\n)*?      - name: Create combined guides checkpoint/u.exec(workflow)?.[0]
  assert.ok(step, 'the pre-write canary step must run before the checkpoint artifact is created')
  // The en promoted snapshot is exactly REAL_ASSET_PATHS.snapshot; zh-CN
  // promotes a separate file, so the step must stay en-scoped.
  assert.match(step, /if: \$\{\{ inputs\.site == 'en' \}\}/u)
  assert.ok(step.includes(snapshot), 'the canary must pin the REAL_ASSET_PATHS snapshot path')
  assert.match(step, /Guides snapshot path drifted from the canary contract/u)
  assert.match(step, /node --test scripts\/docs-workflow\/replay-cloud-pages\.test\.js/u)
  // Fail-closed: a canary failure must skip the checkpoint, so the step may
  // never swallow its own failure.
  assert.doesNotMatch(step, /continue-on-error/u)
})

test('operator and agent prose name the replay harness selection contract', () => {
  const readme = read('README.md')
  const agents = read('AGENTS.md')
  assert.match(readme, /^### Replay harnesses$/mu)
  assert.match(readme, /pnpm test:replay:recovery/u)
  assert.match(readme, /replay-recovery-plan\.js/u)
  assert.match(readme, /pnpm test:for-change/u)
  assert.match(readme, /pnpm test:replay:release-sync/u)
  assert.match(readme, /pnpm test:replay:shared-pages/u)
  assert.match(readme, /pnpm test:replay:cloud-pages/u)
  assert.match(readme, /pnpm test:replay:git-toc/u)
  assert.match(readme, /pnpm test:replay:pure-git-publish/u)
  assert.match(readme, /pnpm test:replay:localized-pages/u)
  assert.match(readme, /--legacy-baseline/u)
  assert.match(readme, /--comparison-baseline-sha/u)
  assert.match(readme, /--site/u)
  assert.match(readme, /^### Branch ownership$/mu)
  assert.match(readme, /master-tooling-sync\.json/u)
  assert.match(agents, /^### Replay harness selection$/mu)
  assert.match(agents, /^### Master\/dev branch ownership$/mu)
  for (const command of ['pnpm test:replay:fetch', 'pnpm test:replay:recovery', 'pnpm test:replay:translation', 'pnpm test:replay:cloud-pages', 'pnpm test:replay:shared-docs-cloud-pages', 'pnpm test:replay:git-toc', 'pnpm test:replay:pure-git-publish', 'pnpm test:replay:all']) {
    assert.equal(agents.includes(command), true, command)
  }
  assert.equal(agents.includes('pnpm test:for-change'), true)
  assert.equal(fs.existsSync(path.join(repositoryRoot, '.claude/specs/2026-08-31-docs-workflow-code-test-matrix.md')), true)
})


test('translation publication cannot move the replay real-asset inputs', () => {
  // The dev-tip replay surfaces only read REAL_ASSET_PATHS from dev-owned
  // files, and the guides fetch lane owns all of them. The translation
  // publication lane's mutable roots must therefore stay disjoint from
  // REAL_ASSET_PATHS: if it ever starts moving one of those files, that lane
  // needs its own pre-write canary instead of silently invalidating the
  // canary's inputs.
  const batchSet = read('scripts/docs-workflow/translation-batch-set.js')
  const replayModule = read('scripts/docs-workflow/replay-cloud-pages.js')
  const realAssets = [...replayModule.matchAll(/^  [a-zA-Z]+: '(.+)',$/gmu)].map(match => match[1])
  assert.ok(realAssets.length >= 5, 'REAL_ASSET_PATHS entries must stay extractable')
  const mutableRootsBlock = /const MUTABLE_ROOTS = Object\.freeze\(\[([\s\S]*?)\]\)/u.exec(batchSet)?.[1]
  assert.ok(mutableRootsBlock, 'translation MUTABLE_ROOTS must stay defined')
  const mutablePaths = [...mutableRootsBlock.matchAll(/'([^']+)'/gu)].map(match => match[1])
  for (const asset of realAssets) {
    assert.equal(
      mutablePaths.some(root => asset === root || asset.startsWith(`${root}/`)),
      false,
      `translation publication writes ${asset}: it moves a replay real-asset input and needs a pre-write canary`,
    )
  }
})

test('the existing shared-pages PR harness executes independent regeneration cases', () => {
  const scripts = JSON.parse(read('package.json')).scripts
  assert.match(scripts['test:replay:shared-pages'], /\bscripts\/docs-workflow\/guides-shared-regeneration\.test\.js\b/u)
  assert.match(scripts['test:replay'], /\bscripts\/docs-workflow\/guides-shared-regeneration\.test\.js\b/u)
})
