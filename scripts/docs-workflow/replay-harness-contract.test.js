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
    'test:replay:git-toc': 'node --test scripts/docs-workflow/replay-git-toc.test.js',
    'test:replay:pure-git-publish': 'node --test scripts/docs-workflow/replay-pure-git-publish.test.js',
    'test:replay:localized-pages': 'node --test scripts/docs-workflow/replay-localized-pages.test.js',
    'test:replay:requested': 'node --test scripts/docs-workflow/replay-requested-guides.test.js',
    'test:workflow-matrix': 'node --test scripts/docs-workflow/select-tests-for-changes.test.js',
    'test:for-change': 'node scripts/docs-workflow/select-tests-for-changes.js',
    'test:replay': 'node --test --test-concurrency=4 scripts/docs-workflow/replay-harness-contract.test.js scripts/docs-workflow/select-tests-for-changes.test.js scripts/docs-workflow/replay-fetch-publication-fifo.test.js scripts/docs-workflow/replay-recovery-plan.test.js scripts/docs-workflow/replay-requested-guides.test.js scripts/docs-workflow/guides-shared-regeneration.test.js scripts/docs-workflow/replay-shared-pages.test.js scripts/docs-workflow/replay-shared-pages-fallback.test.js scripts/docs-workflow/replay-shared-pages-channels.test.js scripts/docs-workflow/replay-localized-pages.test.js scripts/docs-workflow/replay-cloud-pages.test.js scripts/docs-workflow/replay-git-toc.test.js scripts/docs-workflow/replay-pure-git-publish.test.js',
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

test('PR CI validates the replay suites against the dev-owned real snapshot', () => {
  const pullRequestWorkflow = read('.github/workflows/site-validation.yml')
  const snapshot = /^  snapshot: '(.+)',$/mu.exec(read('scripts/docs-workflow/replay-cloud-pages.js'))?.[1]
  assert.ok(snapshot, 'REAL_ASSET_PATHS.snapshot must stay defined')
  const overlayBlock =
    /- name: Overlay dev-owned replay snapshot from dev tip\r?\n(?:.*\r?\n)*?      - run: pnpm test:replay(?:\r?\n|$)/u.exec(pullRequestWorkflow)?.[0]
  assert.ok(overlayBlock, 'the dev snapshot overlay step must run immediately before pnpm test:replay')
  const overlaid = [...overlayBlock.matchAll(/FETCH_HEAD:([^\s"]+)/gu)].map(match => match[1])
  assert.deepEqual(overlaid, [snapshot])
  // Adjacency is part of the pin: the overlay must be the step immediately
  // preceding pnpm test:replay, so every later check runs on dev-fresh bytes.
  assert.ok(
    overlayBlock.replace(/\r/g, '').endsWith(`> ${snapshot}\n      - run: pnpm test:replay\n`),
    'the overlay step must be the step immediately preceding pnpm test:replay',
  )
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

test('operator and agent prose name the replay harness selection contract', () => {
  const readme = read('README.md')
  const agents = read('AGENTS.md')
  assert.match(readme, /^### Replay harnesses$/mu)
  assert.match(readme, /pnpm test:replay:recovery/u)
  assert.match(readme, /replay-recovery-plan\.js/u)
  assert.match(readme, /pnpm test:for-change/u)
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
  for (const command of ['pnpm test:replay:fetch', 'pnpm test:replay:recovery', 'pnpm test:replay:translation', 'pnpm test:replay:cloud-pages', 'pnpm test:replay:git-toc', 'pnpm test:replay:pure-git-publish', 'pnpm test:replay:all']) {
    assert.equal(agents.includes(command), true, command)
  }
  assert.equal(agents.includes('pnpm test:for-change'), true)
  assert.equal(fs.existsSync(path.join(repositoryRoot, '.claude/specs/2026-08-31-docs-workflow-code-test-matrix.md')), true)
})


test('the existing shared-pages PR harness executes independent regeneration cases', () => {
  const scripts = JSON.parse(read('package.json')).scripts
  assert.match(scripts['test:replay:shared-pages'], /\bscripts\/docs-workflow\/guides-shared-regeneration\.test\.js\b/u)
  assert.match(scripts['test:replay'], /\bscripts\/docs-workflow\/guides-shared-regeneration\.test\.js\b/u)
})
