import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {readFile, readdir} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import yaml from 'js-yaml';

import {ISOLATED_SHARED_PHASE_NAMES, LIGHT_PHASE_NAMES} from '../../scripts/testing/run-vitest-groups.mjs';

const repositoryRoot = path.resolve(import.meta.dirname, '../..');

// Every parallel grouped-gate job with its hardcoded --phases selection and its
// evidence-directory/artifact suffix. The completeness contract below pins the
// union of these selections to the full supervisor partition.
const GROUPED_GATE_JOBS = [
  ['shared_docs_light_1', 'light-1'],
  ['shared_docs_light_2', 'light-2'],
  ['shared_docs_light_3', 'light-3'],
  ['shared_docs_isolated_a', 'transactions,local-runner-plan-prepare'],
  ['shared_docs_isolated_b', 'local-runner-recovery-history'],
  ['shared_docs_isolated_c', 'local-runner-guides,local-runner-remote-bridge,update-prepare'],
];

function jobBlock(workflow, jobName) {
  const headers = [...workflow.matchAll(/^  ([a-zA-Z0-9_-]+):$/gm)];
  const index = headers.findIndex(([, name]) => name === jobName);
  if (index < 0) return '';
  return workflow.slice(headers[index].index, headers[index + 1]?.index);
}

function assertRetirementContract(workflow) {
  const retirement = jobBlock(workflow, 'retirement');
  const aggregate = jobBlock(workflow, 'site_validation');
  assert.match(retirement, /run: pnpm test:retirement/);
  assert.match(aggregate, /^      - retirement$/m);
  assert.match(aggregate, /^          test "\$RETIREMENT_RESULT" = success$/m);
}

test('the repository pins one pnpm version for local, Docker, and GitHub Actions builds', async () => {
  const packageJson = JSON.parse(await readFile(path.join(repositoryRoot, 'package.json'), 'utf8'));
  assert.equal(packageJson.packageManager, 'pnpm@10.33.0');

  const workflowDirectory = path.join(repositoryRoot, '.github/workflows');
  const workflowSources = await Promise.all(
    (await readdir(workflowDirectory))
      .filter(file => file.endsWith('.yml'))
      .map(file => readFile(path.join(workflowDirectory, file), 'utf8')),
  );
  for (const source of workflowSources) {
    assert.doesNotMatch(
      source,
      /pnpm\/action-setup@v4\n\s+with:\s*(?:\{[^}]*\bversion:|\n\s+version:)/,
    );
  }

  for (const dockerfile of ['deploy/en/Dockerfile', 'deploy/zh-CN/Dockerfile']) {
    assert.match(await readFile(path.join(repositoryRoot, dockerfile), 'utf8'), /pnpm@10\.33\.0/);
  }
});

test('site validation selects checks from the versioned path-filter contract', async () => {
  const workflow = await readFile(path.join(repositoryRoot, '.github/workflows/site-validation.yml'), 'utf8');
  assert.match(workflow, /^name: site validation$/m);
  assert.match(workflow, /^  pull_request:$/m);
  assert.match(workflow, /^  push:$/m);
  assert.match(workflow, /^      - dev$/m);
  assert.match(workflow, /^      - master$/m);
  assert.match(workflow, /^  contents: read$/m);
  assert.match(workflow, /deploy\/contracts\/evaluate-path-filters\.mjs/);
  assert.match(workflow, /deploy\/contracts\/path-filters\.json/);
  assert.match(workflow, /build_en: \$\{\{ steps\.manual\.outputs\.build_en \|\| steps\.filters\.outputs\.build_en \}\}/);
  assert.match(workflow, /build_zh_cn: \$\{\{ steps\.manual\.outputs\.build_zh_cn \|\| steps\.filters\.outputs\.build_zh_cn \}\}/);
  assert.match(workflow, /reference_coverage: \$\{\{ steps\.manual\.outputs\.reference_coverage \|\| steps\.filters\.outputs\.reference_coverage \}\}/);
  assert.match(workflow, /tools_coverage: \$\{\{ steps\.manual\.outputs\.tools_coverage \|\| steps\.filters\.outputs\.tools_coverage \}\}/);
  assert.match(workflow, /shared_docs_tests: \$\{\{ steps\.manual\.outputs\.shared_docs_tests \|\| steps\.filters\.outputs\.shared_docs_tests \}\}/);
});

test('site validation never triggers pull_request runs for dev sync-bot PRs', async () => {
  const workflow = await readFile(path.join(repositoryRoot, '.github/workflows/site-validation.yml'), 'utf8');
  const parsed = yaml.load(workflow);
  // Every pull request against dev is created by the GITHUB_TOKEN sync bot.
  // GitHub holds such pull_request runs for manual approval, never schedules
  // them, and discards them as failed when the sync workflow merges, so a dev
  // pull_request trigger can only ever produce a red phantom run. The sync
  // workflow validates its exact candidate through workflow_dispatch instead.
  // Beyond master, the allowlist names the two stacking bases so a follow-up
  // PR (base = another feature or refresh branch) gets PR-attached CI; dev
  // and its prefixes must stay absent for the sync-bot reason above.
  assert.deepEqual(parsed.on.pull_request.branches, ['master', 'feat/**', 'rest-upstream-refresh/**']);
  assert.ok(parsed.on.pull_request.branches.every(branch => branch !== 'dev' && !branch.startsWith('dev/')));
  assert.deepEqual(parsed.on.push.branches, ['dev', 'master']);
});

test('site validation resolves HEAD^1 as comparison base for pull_request synthetic merges', async () => {
  const workflow = await readFile(path.join(repositoryRoot, '.github/workflows/site-validation.yml'), 'utf8');
  const parsed = yaml.load(workflow);
  const comparisonStep = parsed.jobs.classify.steps.find(step => step.id === 'comparison');
  assert.ok(comparisonStep, 'classify job must define comparison step');

  const tmpDir = mkdtempSync(path.join(os.tmpdir(), 'site-validation-comparison-'));
  try {
    const git = (...args) => execFileSync('git', args, {cwd: tmpDir, encoding: 'utf8'}).trim();
    git('init', '-q');
    git('config', 'user.email', 'test@example.invalid');
    git('config', 'user.name', 'Test');

    writeFileSync(path.join(tmpDir, 'README.md'), 'initial\n');
    git('add', 'README.md');
    git('commit', '-q', '-m', 'old master');
    const oldMasterSha = git('rev-parse', 'HEAD');

    // PR branch branched from oldMasterSha and only touches README.md.
    git('checkout', '-q', '-b', 'pr-branch');
    writeFileSync(path.join(tmpDir, 'README.md'), 'pr docs change\n');
    git('add', 'README.md');
    git('commit', '-q', '-m', 'pr docs change');
    const prHeadSha = git('rev-parse', 'HEAD');

    // Meanwhile master advanced with a shared-docs change.
    git('checkout', '-q', '-');
    mkdirSync(path.join(tmpDir, 'packages/docs-tooling/src/shared-docs'), {recursive: true});
    writeFileSync(path.join(tmpDir, 'packages/docs-tooling/src/shared-docs/marker.ts'), 'export const x = 1;\n');
    git('add', 'packages/docs-tooling/src/shared-docs/marker.ts');
    git('commit', '-q', '-m', 'master shared-docs change');
    const newMasterSha = git('rev-parse', 'HEAD');

    // Synthetic GitHub PR merge commit: HEAD^1 = newMasterSha, HEAD^2 = prHeadSha.
    git('merge', '--no-ff', '-q', '-m', 'Merge pr-branch into master', 'pr-branch');
    const mergeSha = git('rev-parse', 'HEAD');

    const runComparison = envOverrides => {
      const outputFile = path.join(tmpDir, 'github-output');
      writeFileSync(outputFile, '');
      execFileSync('bash', ['-e', '-c', comparisonStep.run], {
        cwd: tmpDir,
        env: {
          ...process.env,
          GITHUB_OUTPUT: outputFile,
          GITHUB_EVENT_NAME: '',
          BASE_SHA: '',
          PR_HEAD_SHA: '',
          ...envOverrides,
        },
      });
      return readFileSync(outputFile, 'utf8').trim();
    };

    // Synthetic merge commit resolves HEAD^1 (newMasterSha), not stale oldMasterSha.
    assert.equal(
      runComparison({
        GITHUB_EVENT_NAME: 'pull_request',
        BASE_SHA: oldMasterSha,
        PR_HEAD_SHA: prHeadSha,
      }),
      `base_sha=${newMasterSha}`,
    );

    assert.equal(
      runComparison({GITHUB_EVENT_NAME: 'pull_request_review', BASE_SHA: oldMasterSha, PR_HEAD_SHA: prHeadSha}),
      `base_sha=${newMasterSha}`,
    );

    // Diffing newMasterSha..mergeSha yields only README.md (not master's shared-docs change).
    const changed = git('diff', '--name-only', newMasterSha, mergeSha).split('\n').filter(Boolean);
    assert.deepEqual(changed, ['README.md']);

    // Fail-closed: if HEAD^2 does not match PR_HEAD_SHA, keep the declared BASE_SHA.
    assert.equal(
      runComparison({
        GITHUB_EVENT_NAME: 'pull_request',
        BASE_SHA: oldMasterSha,
        PR_HEAD_SHA: '1'.repeat(40),
      }),
      `base_sha=${oldMasterSha}`,
    );

    // Non-PR events keep the declared BASE_SHA unchanged.
    assert.equal(
      runComparison({
        GITHUB_EVENT_NAME: 'workflow_dispatch',
        BASE_SHA: oldMasterSha,
        PR_HEAD_SHA: '',
      }),
      `base_sha=${oldMasterSha}`,
    );
  } finally {
    rmSync(tmpDir, {recursive: true, force: true});
  }
});

test('site validation skips dev-owned site builds for master-rooted dispatched and stacked PRs', async () => {
  const workflow = await readFile(path.join(repositoryRoot, '.github/workflows/site-validation.yml'), 'utf8');
  const parsed = yaml.load(workflow);
  const steps = parsed.jobs.classify.steps;
  const fetchIndex = steps.findIndex(step => step.name === 'Fetch comparison base');
  const scopeIndex = steps.findIndex(step => step.id === 'scope');
  assert.ok(fetchIndex >= 0 && scopeIndex > fetchIndex, 'scope step must run after Fetch comparison base');
  const scopeStep = steps[scopeIndex];
  assert.equal(
    scopeStep.env.BASE_SHA,
    '${{ steps.comparison.outputs.base_sha || inputs.base_sha || github.event.pull_request.base.sha || github.event.before || github.sha }}',
  );
  assert.equal(scopeStep.env.INPUT_BASE_SHA, '${{ inputs.base_sha }}');
  assert.equal(scopeStep.env.DISPATCH_SITE, '${{ inputs.site }}');

  const tmpDir = mkdtempSync(path.join(os.tmpdir(), 'site-validation-scope-'));
  try {
    const git = (...args) => execFileSync('git', args, {cwd: tmpDir, encoding: 'utf8'}).trim();
    git('init', '-q');
    git('config', 'user.email', 'test@example.invalid');
    git('config', 'user.name', 'Test');

    writeFileSync(path.join(tmpDir, 'README.md'), 'master base\n');
    git('add', 'README.md');
    git('commit', '-q', '-m', 'master base');
    const masterBaseSha = git('rev-parse', 'HEAD');

    // A PR branch that illegally adds the dev-owned manifest must still resolve
    // skip_content=true from its master-rooted BASE_SHA so ownership_gate catches it.
    mkdirSync(path.join(tmpDir, 'generated/en/manifests'), {recursive: true});
    writeFileSync(path.join(tmpDir, 'generated/en/manifests/rest-derivation.json'), '{}\n');
    git('add', 'generated/en/manifests/rest-derivation.json');
    git('commit', '-q', '-m', 'dev-like commit with manifest');
    const devBaseSha = git('rev-parse', 'HEAD');

    const runScope = envOverrides => {
      const outputFile = path.join(tmpDir, 'github-output');
      writeFileSync(outputFile, '');
      execFileSync('bash', ['-e', '-c', scopeStep.run], {
        cwd: tmpDir,
        env: {
          ...process.env,
          GITHUB_OUTPUT: outputFile,
          GITHUB_EVENT_NAME: '',
          GITHUB_REF: '',
          GITHUB_BASE_REF: '',
          BASE_SHA: '',
          INPUT_BASE_SHA: '',
          DISPATCH_SITE: '',
          ...envOverrides,
        },
      });
      return readFileSync(outputFile, 'utf8').trim();
    };

    assert.equal(runScope({GITHUB_EVENT_NAME: 'push', GITHUB_REF: 'refs/heads/master'}), 'skip_content=true');
    assert.equal(runScope({GITHUB_EVENT_NAME: 'push', GITHUB_REF: 'refs/heads/dev'}), 'skip_content=false');
    // GITHUB_BASE_REF is unavailable on pull_request_review.
    assert.equal(scopeStep.env.PR_BASE_REF, '${{ github.event.pull_request.base.ref }}');
    assert.equal(runScope({GITHUB_EVENT_NAME: 'pull_request_review', PR_BASE_REF: 'master', BASE_SHA: devBaseSha}), 'skip_content=true');
    assert.equal(runScope({GITHUB_EVENT_NAME: 'pull_request', GITHUB_BASE_REF: 'master', BASE_SHA: masterBaseSha}), 'skip_content=true');
    assert.equal(
      runScope({GITHUB_EVENT_NAME: 'pull_request', GITHUB_BASE_REF: 'feat/parent', BASE_SHA: masterBaseSha}),
      'skip_content=true',
    );
    assert.equal(
      runScope({GITHUB_EVENT_NAME: 'pull_request', GITHUB_BASE_REF: 'feat/dev-stacked', BASE_SHA: devBaseSha}),
      'skip_content=false',
    );
    assert.equal(
      runScope({GITHUB_EVENT_NAME: 'workflow_dispatch', DISPATCH_SITE: 'auto', INPUT_BASE_SHA: masterBaseSha, BASE_SHA: masterBaseSha}),
      'skip_content=true',
    );
    assert.equal(
      runScope({GITHUB_EVENT_NAME: 'workflow_dispatch', DISPATCH_SITE: 'auto', INPUT_BASE_SHA: devBaseSha, BASE_SHA: devBaseSha}),
      'skip_content=false',
    );
    // Default UI workflow_dispatch on master targeting source_ref=dev leaves inputs.base_sha empty;
    // BASE_SHA falls back to master (github.sha), but HEAD is dev so site builds must run.
    assert.equal(
      runScope({GITHUB_EVENT_NAME: 'workflow_dispatch', DISPATCH_SITE: 'auto', INPUT_BASE_SHA: '', BASE_SHA: masterBaseSha}),
      'skip_content=false',
    );
    // Zero BASE_SHA falls back to HEAD (here devBaseSha).
    assert.equal(
      runScope({GITHUB_EVENT_NAME: 'workflow_dispatch', DISPATCH_SITE: 'auto', INPUT_BASE_SHA: '0'.repeat(40), BASE_SHA: '0'.repeat(40)}),
      'skip_content=false',
    );
    for (const explicitSite of ['en', 'zh-CN', 'all']) {
      assert.equal(
        runScope({GITHUB_EVENT_NAME: 'workflow_dispatch', DISPATCH_SITE: explicitSite, BASE_SHA: masterBaseSha}),
        'skip_content=false',
      );
    }
    // Fail-closed: an unreadable/nonexistent check_sha must exit non-zero rather than silently skipping content.
    assert.throws(
      () => runScope({GITHUB_EVENT_NAME: 'workflow_dispatch', DISPATCH_SITE: 'auto', INPUT_BASE_SHA: 'f'.repeat(40), BASE_SHA: 'f'.repeat(40)}),
    );
  } finally {
    rmSync(tmpDir, {recursive: true, force: true});
  }
});

test('pull requests exercise the read-only promotion inventory without live publication inputs', async () => {
  const workflow = path.join(repositoryRoot, '.github/workflows/site-validation.yml');
  const {tooling_checks} = yaml.load(await readFile(workflow, 'utf8')).jobs;
  const step = tooling_checks.steps.find(step => step.run === 'pnpm exec vitest run packages/docs-tooling/src/promotion/testing');
  assert.ok(step);
  assert.equal(step.if, "github.event_name == 'pull_request' || github.event_name == 'pull_request_review'");
  assert.equal(step['continue-on-error'], undefined);
});

test('pull requests run the post-sync Guides checks before merge', async () => {
  const workflows = path.join(repositoryRoot, '.github/workflows');
  const site = yaml.load(await readFile(path.join(workflows, 'site-validation.yml'), 'utf8')).jobs;
  const sync = yaml.load(await readFile(path.join(workflows, 'sync-master-tooling-to-dev.yml'), 'utf8')).jobs.sync;
  const pin = sync.steps.find(step => step.name === 'Pin post-sync Guides tooling and dev');
  const command = pin.run.split('\n').map(line => line.trim()).find(line => line.startsWith('node --test '));
  assert.ok(command?.includes('master-tooling-sync-guides.test.js'));
  assert.ok(command.includes('fetch-guides-publish-mode.test.js'));
  const step = site.tooling_checks.steps.find(step => step.run === command);
  assert.ok(step, 'Run the same Guides tests in PR validation and after the tooling sync');
  assert.equal(step.if, "github.event_name == 'pull_request' || github.event_name == 'pull_request_review'");
  assert.equal(step['continue-on-error'], undefined);
  assert.ok(site.site_validation.needs.includes('tooling_checks'));
  assert.equal(site.site_validation.env.TOOLING_RESULT, '${{ needs.tooling_checks.result }}');
  assert.ok(site.site_validation.steps.some(step => step.run?.split('\n')
    .some(line => line.trim() === 'test "$TOOLING_RESULT" = success')));
});

test('site builds keep exact history without hydrating old blobs for rename detection', async () => {
  const workflow = await readFile(path.join(repositoryRoot, '.github/workflows/site-validation.yml'), 'utf8');
  const {jobs} = yaml.load(workflow);
  for (const [job, site] of [['build_en', 'en'], ['build_zh_cn', 'zh-CN']]) {
    const {steps} = jobs[job];
    const checkout = steps.find(step => step.uses === 'actions/checkout@v5');
    assert.equal(checkout.with.ref, '${{ needs.classify.outputs.source_sha }}');
    assert.equal(checkout.with['fetch-depth'], 0);
    assert.equal(checkout.with.filter, 'blob:none');
    const build = steps.find(step => step.run === `pnpm build:${site}`);
    assert.equal(build.env.GIT_CONFIG_COUNT, '1');
    assert.equal(build.env.GIT_CONFIG_KEY_0, 'diff.renames');
    assert.equal(build.env.GIT_CONFIG_VALUE_0, 'false');
    assert.doesNotMatch(jobBlock(workflow, job), /Fetch immutable Reference source commit|git fetch --no-tags --depth=1/);
  }
});

test('only the one-shot English build opts out of persistent Rspack cache writes', async () => {
  const workflow = await readFile(path.join(repositoryRoot, '.github/workflows/site-validation.yml'), 'utf8');
  const {env, jobs} = yaml.load(workflow);
  const key = 'DOCUSAURUS_NO_PERSISTENT_CACHE';
  assert.equal(env?.[key], undefined);
  for (const job of [jobs.build_en, jobs.build_zh_cn]) {
    assert.equal(job.env?.[key], undefined);
    for (const step of job.steps) {
      assert.equal(step.env?.[key], step.run === 'pnpm build:en' ? '1' : undefined);
    }
  }
});

test('site validation runs isolated named builds and a stable aggregate gate', async () => {
  const workflow = await readFile(path.join(repositoryRoot, '.github/workflows/site-validation.yml'), 'utf8');
  assert.match(workflow, /^  build_en:$/m);
  assert.match(workflow, /if: needs\.classify\.outputs\.build_en == 'true' && needs\.classify\.outputs\.skip_content != 'true'/);
  assert.match(workflow, /run: pnpm build:en/);
  assert.match(jobBlock(workflow, 'build_en'), /pnpm docs-tooling validate-reference --site en[\s\S]*pnpm build:en/);
  assert.doesNotMatch(jobBlock(workflow, 'build_en'), /pnpm check:/);
  assert.match(workflow, /test -s build\/en\/ja-JP\/docs\/home\.html/);
  assert.match(workflow, /^  build_zh_cn:$/m);
  assert.match(workflow, /if: needs\.classify\.outputs\.build_zh_cn == 'true' && needs\.classify\.outputs\.skip_content != 'true'/);
  assert.match(workflow, /run: pnpm build:zh-CN/);
  assert.doesNotMatch(jobBlock(workflow, 'build_zh_cn'), /pnpm check:/);
  assert.match(jobBlock(workflow, 'build_zh_cn'), /pnpm docs-tooling validate-reference --site zh-CN[\s\S]*pnpm build:zh-CN/);
  assert.match(workflow, /build\/zh-CN\/build-provenance\.json/);
  assert.match(workflow, /toolsSidebarReachable/);
  assert.match(workflow, /docs-agents/);
  assert.match(workflow, /^  reference_coverage:$/m);
  assert.match(workflow, /if: \$\{\{ always\(\) && needs\.classify\.outputs\.reference_coverage == 'true' && needs\.classify\.outputs\.skip_content != 'true' \}\}/);
  assert.match(jobBlock(workflow, 'reference_coverage'), /ZH_CN_RESULT: \$\{\{ needs\.build_zh_cn\.result \}\}/);
  assert.match(jobBlock(workflow, 'reference_coverage'), /test "\$ZH_CN_RESULT" = success/);
  assert.doesNotMatch(jobBlock(workflow, 'reference_coverage'), /actions\/checkout|pnpm install|pnpm docs-tooling validate-reference/);
  const pathFilters = JSON.parse(await readFile(path.join(repositoryRoot, 'deploy/contracts/path-filters.json'), 'utf8'));
  for (const [ruleId, rule] of Object.entries(pathFilters.rules)) {
    if (rule.checks.includes('zh-reference-translation-coverage')) {
      assert.ok(rule.checks.includes('build:zh-CN'), `rule ${ruleId} selects reference coverage without build:zh-CN`);
    }
  }
  assert.match(workflow, /^  tools_coverage:$/m);
  assert.match(workflow, /if: \$\{\{ always\(\) && needs\.classify\.outputs\.tools_coverage == 'true' && needs\.classify\.outputs\.skip_content != 'true' \}\}/);
  assert.match(jobBlock(workflow, 'tools_coverage'), /ZH_CN_RESULT: \$\{\{ needs\.build_zh_cn\.result \}\}/);
  assert.match(jobBlock(workflow, 'tools_coverage'), /test "\$ZH_CN_RESULT" = success/);
  assert.doesNotMatch(jobBlock(workflow, 'tools_coverage'), /actions\/checkout|pnpm install|validate-guides-|validate-generated-sidebars|pnpm (?:run )?build:zh-CN/);
  assert.match(workflow, /^  tooling_checks:$/m);
  const tooling = yaml.load(workflow).jobs.tooling_checks;
  assert.equal(tooling.if, undefined);
  const writerCheck = tooling.steps.find(step => step.run === 'node --test scripts/docs-workflow/writer-skill.test.js');
  assert.ok(writerCheck, 'skill-only changes must run the writer contract');
  assert.equal(writerCheck.if, undefined);
  assert.ok(!writerCheck['continue-on-error']);
  for (const check of ['check:localization-input-inventory', 'check:lark-config', 'check:reference-presentation', 'check:reconciliation-policy']) {
    assert.match(jobBlock(workflow, 'tooling_checks'), new RegExp(`run: pnpm ${check}`));
  }
  // The grouped shared-docs gate moved to its own path-gated parallel jobs;
  // the tooling job must not silently re-absorb it.
  assert.doesNotMatch(jobBlock(workflow, 'tooling_checks'), /test:shared-docs|run-vitest-groups/);
  assert.match(workflow, /^  ownership_gate:$/m);
  assert.match(jobBlock(workflow, 'ownership_gate'), /if: needs\.classify\.outputs\.skip_content == 'true'/);
  assert.match(jobBlock(workflow, 'ownership_gate'), /BASE_SHA: \$\{\{ needs\.classify\.outputs\.comparison_base_sha \|\| inputs\.base_sha \|\| github\.event\.pull_request\.base\.sha \|\| github\.event\.before \|\| github\.sha \}\}/);
  assert.match(jobBlock(workflow, 'ownership_gate'), /scripts\/docs-workflow\/ownership-gate\.js/);
  assert.match(workflow, /^  preserved_files_consistency:$/m);
  assert.match(jobBlock(workflow, 'preserved_files_consistency'), /if: needs\.classify\.outputs\.skip_content == 'true'/);
  assert.match(jobBlock(workflow, 'preserved_files_consistency'), /scripts\/docs-workflow\/preserved-files-gate\.js/);
  assert.match(workflow, /^  retirement:$/m);
  assert.match(workflow, /^  site_validation:$/m);
  assertRetirementContract(workflow);
  assert.match(jobBlock(workflow, 'site_validation'), /^      - tools_coverage$/m);
  assert.match(jobBlock(workflow, 'site_validation'), /TOOLS_RESULT: \$\{\{ needs\.tools_coverage\.result \}\}/);
  assert.match(workflow, /if: \$\{\{ always\(\) \}\}/);
  assert.doesNotMatch(workflow, /secrets\.|contents: write|git push/);
});

test('the grouped shared-docs gate is path-gated and split into six parallel jobs', async () => {
  const workflow = await readFile(path.join(repositoryRoot, '.github/workflows/site-validation.yml'), 'utf8');
  const parsed = yaml.load(workflow);
  // Manual dispatch: single-site dispatches stay content-scoped; site=all
  // derives shared_docs_tests from the exact base_sha diff when supplied and
  // fails closed to true otherwise.
  const manual = jobBlock(workflow, 'classify');
  assert.match(manual, /en\) printf 'build_en=true\\nbuild_zh_cn=false\\nreference_coverage=false\\ntools_coverage=false\\nshared_docs_tests=false\\n'/);
  assert.match(manual, /zh-CN\) printf 'build_en=false\\nbuild_zh_cn=true\\nreference_coverage=true\\ntools_coverage=true\\nshared_docs_tests=false\\n'/);
  assert.match(manual, /shared_docs_tests="\$\{FILTER_SHARED_DOCS_TESTS:-true\}"/);

  const manualStep = parsed.jobs.classify.steps.find(step => step.id === 'manual');
  const tmpDir = mkdtempSync(path.join(os.tmpdir(), 'site-validation-manual-'));
  try {
    const git = (...args) => execFileSync('git', args, {cwd: tmpDir, encoding: 'utf8'}).trim();
    git('init', '-q');
    git('config', 'user.email', 'test@example.invalid');
    git('config', 'user.name', 'Test');
    writeFileSync(path.join(tmpDir, 'README.md'), 'base\n');
    git('add', 'README.md');
    git('commit', '-q', '-m', 'base');
    const baseSha = git('rev-parse', 'HEAD');

    const commitFile = (relPath, content) => {
      git('checkout', '-q', '--detach', baseSha);
      mkdirSync(path.join(tmpDir, path.dirname(relPath)), {recursive: true});
      writeFileSync(path.join(tmpDir, relPath), content);
      git('add', relPath);
      git('commit', '-q', '-m', `touch ${relPath}`);
      return git('rev-parse', 'HEAD');
    };

    const unrelatedHead = commitFile('apps/docs/src/noop.ts', 'export const ok = true;\n');
    const lockfileHead = commitFile('pnpm-lock.yaml', 'lockfileVersion: 9\n');
    const vitestConfigHead = commitFile('vitest.config.ts', 'export default {};\n');
    const sharedFetchHead = commitFile('packages/docs-tooling/src/lark/sharedPageRouting.test.js', '// test\n');
    const fetchSelectionHead = commitFile('scripts/docs-workflow/fetch-publication-selection.test.js', '// test\n');

    // Large diff (>64 KiB of paths) containing package.json to guard against SIGPIPE under pipefail.
    git('checkout', '-q', '--detach', baseSha);
    writeFileSync(path.join(tmpDir, 'package.json'), '{"name":"zdoc"}\n');
    const fillerDir = path.join(tmpDir, 'content/en/reference/api/restful/v2/very-long-generated-directory-name-for-sigpipe-guard');
    mkdirSync(fillerDir, {recursive: true});
    for (let i = 0; i < 1200; i += 1) {
      writeFileSync(path.join(fillerDir, `generated-operation-entry-${String(i).padStart(4, '0')}.mdx`), 'x\n');
    }
    git('add', 'package.json', 'content');
    git('commit', '-q', '-m', 'large diff with package.json');
    const largeDiffWithPkgHead = git('rev-parse', 'HEAD');

    const runManual = (site, filterSharedDocs, {base = '', head = unrelatedHead} = {}) => {
      const outputFile = path.join(tmpDir, 'github-output');
      writeFileSync(outputFile, '');
      execFileSync('bash', ['-e', '-c', manualStep.run], {
        cwd: tmpDir,
        env: {
          ...process.env,
          GITHUB_OUTPUT: outputFile,
          SITE: site,
          FILTER_SHARED_DOCS_TESTS: filterSharedDocs,
          BASE_SHA: base,
          HEAD_SHA: head,
        },
      });
      return Object.fromEntries(
        readFileSync(outputFile, 'utf8')
          .trim()
          .split('\n')
          .map(line => line.split('=')),
      );
    };

    // Missing base_sha / empty filter fails closed to true.
    assert.deepEqual(runManual('all', ''), {
      build_en: 'true',
      build_zh_cn: 'true',
      reference_coverage: 'true',
      tools_coverage: 'true',
      shared_docs_tests: 'true',
    });
    // Explicit false without valid base_sha still fails closed to true.
    assert.deepEqual(runManual('all', 'false', {base: '', head: unrelatedHead}), {
      build_en: 'true',
      build_zh_cn: 'true',
      reference_coverage: 'true',
      tools_coverage: 'true',
      shared_docs_tests: 'true',
    });
    // Explicit false with valid base_sha and unrelated diff skips shared-docs gate.
    assert.deepEqual(runManual('all', 'false', {base: baseSha, head: unrelatedHead}), {
      build_en: 'true',
      build_zh_cn: 'true',
      reference_coverage: 'true',
      tools_coverage: 'true',
      shared_docs_tests: 'false',
    });
    // Indirect dependency / test-runner / shared-Fetch changes (including >64 KiB diffs) force shared_docs_tests=true.
    for (const guardedHead of [lockfileHead, vitestConfigHead, sharedFetchHead, fetchSelectionHead, largeDiffWithPkgHead]) {
      assert.deepEqual(runManual('all', 'false', {base: baseSha, head: guardedHead}), {
        build_en: 'true',
        build_zh_cn: 'true',
        reference_coverage: 'true',
        tools_coverage: 'true',
        shared_docs_tests: 'true',
      });
    }
    // Empty diff (base === head) fails closed to shared_docs_tests=true.
    assert.deepEqual(runManual('all', 'false', {base: baseSha, head: baseSha}), {
      build_en: 'true',
      build_zh_cn: 'true',
      reference_coverage: 'true',
      tools_coverage: 'true',
      shared_docs_tests: 'true',
    });
    assert.deepEqual(runManual('all', 'true', {base: baseSha, head: unrelatedHead}), {
      build_en: 'true',
      build_zh_cn: 'true',
      reference_coverage: 'true',
      tools_coverage: 'true',
      shared_docs_tests: 'true',
    });
    // Missing/unknown base commit must fail closed with non-zero exit (not silently skip).
    assert.throws(() => runManual('all', 'false', {base: 'f'.repeat(40), head: unrelatedHead}));
    // Unexpected non-boolean FILTER_SHARED_DOCS_TESTS fails closed with non-zero exit.
    assert.throws(() => runManual('all', 'maybe', {base: baseSha, head: unrelatedHead}));
  } finally {
    rmSync(tmpDir, {recursive: true, force: true});
  }
  for (const [job, phases] of GROUPED_GATE_JOBS) {
    const block = jobBlock(workflow, job);
    assert.match(workflow, new RegExp(`^  ${job}:$`, 'm'));
    assert.match(block, /if: needs\.classify\.outputs\.shared_docs_tests == 'true'/);
    assert.match(block, /node scripts\/testing\/run-vitest-groups\.mjs --scope shared-docs --phases .+/);
    assert.match(block, new RegExp(`--phases ${phases.replace(/,/g, ',')}`));
    assert.match(block, /node-version: '22'/);
    // The policy validator forbids job-level runner.temp env; the evidence parent
    // must stay a step-level env and the failure artifact name must be per-job.
    const evidenceKey = job.replace('shared_docs_', '').replace(/_/g, '-');
    assert.match(block, new RegExp(`ZDOC_TEST_TMP_PARENT: \\$\\{\\{ runner\\.temp \\}\}/zdoc-vitest-${evidenceKey}`));
    assert.match(block, new RegExp(`name: shared-docs-gate-evidence-${evidenceKey}-`));
    assert.match(block, /if: failure\(\)/);
    assert.doesNotMatch(block, /pnpm test:shared-docs/);
  }
  // Every grouped-gate job feeds the aggregate gate, and skipped
  // (path-not-selected) is accepted.
  const aggregate = jobBlock(workflow, 'site_validation');
  for (const [job] of GROUPED_GATE_JOBS) {
    const resultEnv = `${job.toUpperCase()}_RESULT`;
    assert.match(aggregate, new RegExp(`^      - ${job}$`, 'm'));
    assert.match(aggregate, new RegExp(`${resultEnv}: \\$\\{\\{ needs\\.${job}\\.result \\}\\}`));
    assert.match(aggregate, new RegExp(`"\\$${resultEnv}"`));
    // Grouped-gate jobs stay in the success-or-skipped list, never the strict
    // success-only list.
    assert.doesNotMatch(aggregate, new RegExp(`test "\\$${resultEnv}" = success`));
  }
});

test('the split shared-docs jobs cover the complete supervisor partition', async () => {
  const workflow = await readFile(path.join(repositoryRoot, '.github/workflows/site-validation.yml'), 'utf8');
  // The CI coverage surface is the union of the jobs' hardcoded --phases
  // selections. When the supervisor gains a phase, that phase silently leaves
  // the jobs' union and no job would run it — verdicts stay valid because
  // unaccountedFiles is computed over the selection. This contract pins the
  // union to the complete shared-docs partition so adding a phase forces the
  // workflow (or an explicit contract update) in one change.
  const requested = [...workflow.matchAll(/--phases ([\w,-]+)/g)]
    .flatMap(match => match[1].split(','))
    .sort();
  const complete = [...LIGHT_PHASE_NAMES, ...ISOLATED_SHARED_PHASE_NAMES].sort();
  assert.deepEqual(requested, complete,
    'grouped-gate jobs must cover every shared-docs phase');
});

test('manual site publication selects locale builds and deploys only validated artifacts', async () => {
  const reusable = await readFile(path.join(repositoryRoot, '.github/workflows/_build-publish-site.yml'), 'utf8');
  const entry = await readFile(path.join(repositoryRoot, '.github/workflows/publish-sites.yml'), 'utf8');
  const validation = await readFile(path.join(repositoryRoot, '.github/workflows/site-validation.yml'), 'utf8');
  assert.match(entry, /options: \[auto, en, zh-CN, all\]/);
  assert.match(entry, /source_ref:[\s\S]*default: dev/);
  assert.match(entry, /publish:[\s\S]*default: false/);
  assert.match(reusable, /pnpm build:\$\{\{ inputs\.site \}\}/);
  assert.doesNotMatch(reusable, /fetch-docs|translate-content|agentRunner/);
  const deploy = jobBlock(reusable, 'deploy');
  assert.match(deploy, /actions\/download-artifact@v7/);
  assert.doesNotMatch(deploy, /pnpm (?:run )?build|docusaurus build/);
  assert.match(validation, /options: \[auto, en, zh-CN, all\]/);
  assert.match(validation, /source_ref:[\s\S]*default: dev/);
  assert.match(validation, /group: site-validation-\$\{\{ github\.event\.pull_request\.number \|\| format\('\{0\}-\{1\}', github\.ref, inputs\.site \|\| 'auto'\) \}\}/);
  assert.match(validation, /source_sha: \$\{\{ steps\.source\.outputs\.source_sha \}\}/);
  for (const job of ['build_en', 'build_zh_cn', 'retirement', ...GROUPED_GATE_JOBS.map(([job]) => job)]) {
    assert.match(jobBlock(validation, job), /ref: \$\{\{ needs\.classify\.outputs\.source_sha \}\}/);
  }
  for (const job of ['reference_coverage', 'tools_coverage']) {
    assert.doesNotMatch(jobBlock(validation, job), /actions\/checkout|ref: \$\{\{ needs\.classify\.outputs\.source_sha \}\}/);
  }
  assert.match(entry, /needs\.build_en\.result == 'success'[\s\S]*needs\.build_zh_cn\.result == 'success'/);
});

test('final verification uses immutable master tooling for complete final consistency', async () => {
  const workflow = await readFile(path.join(repositoryRoot, '.github/workflows/_verify-docs.yml'), 'utf8');
  assert.match(workflow, /^      revision_status:\n        description: passed or failed\n        value: \$\{\{ jobs\.verify\.outputs\.revision_status \}\}$/m);
  assert.match(workflow, /^      revision_status: \$\{\{ steps\.revision_result\.outputs\.status \}\}$/m);
  assert.match(workflow, /name: Check out immutable master tooling[\s\S]*ref: \$\{\{ inputs\.master_sha \}\}/);
  assert.match(workflow, /git fetch --no-tags origin "\$FINAL_DEV_SHA"[\s\S]*restore-generated-state\.sh --exact --ref "\$FINAL_DEV_SHA"/);
  assert.match(workflow, /name: Verify revision waterline[\s\S]*id: revision[\s\S]*continue-on-error: true/);
  assert.match(workflow, /pnpm check:localization-input-inventory[\s\S]*pnpm docs-tooling validate-revision-inventory --site en/);
  assert.match(workflow, /name: Verify final Reference derived state[\s\S]*id: reference[\s\S]*continue-on-error: true/);
  assert.match(workflow, /pnpm docs-tooling validate-reference --site en[\s\S]*pnpm docs-tooling validate-reference --site zh-CN/);
  assert.match(workflow, /name: Emit revision reconciliation result[\s\S]*id: revision_result[\s\S]*steps\.revision\.outcome[\s\S]*status=passed[\s\S]*status=failed/);
  assert.match(workflow, /name: Emit verification result[\s\S]*steps\.revision\.outcome[\s\S]*steps\.reference\.outcome[\s\S]*status=passed[\s\S]*status=failed/);
  assert.match(workflow, /name: Upload final verification reports\n\s+if: \$\{\{ always\(\) \}\}/);
  assert.doesNotMatch(workflow, /Verify final documentation state|Validate final cross-site consistency|pnpm run build:/);
  assert.doesNotMatch(workflow, /git worktree add --detach|ref: \$\{\{ inputs\.final_dev_sha \}\}/);
});

test('a delayed PR rebuilds the preview with pinned master and dev, keeping the event head', t => {
  const workflow = yaml.load(readFileSync(path.join(repositoryRoot, '.github/workflows/site-validation.yml'), 'utf8'));
  const step = workflow.jobs.sync_candidate_rehearsal.steps.find(s => s.id === 'preview');
  assert.ok(step, 'prepare a fresh rehearsal preview');
  const root = mkdtempSync(path.join(os.tmpdir(), 'zdoc-sync-preview-'));
  t.after(() => rmSync(root, {recursive: true, force: true}));
  const git = (...args) => execFileSync('git', args, {cwd: root, encoding: 'utf8'}).trim();
  git('init', '-q', '-b', 'master');
  git('config', 'user.email', 'test@example.invalid');
  git('config', 'user.name', 'Test');
  const commit = (file, text) => {
    writeFileSync(path.join(root, file), text);
    git('add', file);
    git('commit', '-qm', text);
    return git('rev-parse', 'HEAD');
  };
  commit('README.md', 'base');
  git('switch', '-qc', 'pr');
  const head = commit('translation.md', 'reviewed');
  git('switch', '-qc', 'preview', 'master');
  git('merge', '-q', '--no-ff', '-m', 'event preview', head);
  const event = git('rev-parse', 'HEAD');
  git('switch', '-q', 'master');
  const master = commit('README.md', 'already synced');
  git('switch', '-qc', 'dev');
  const dev = commit('generated.md', 'production');
  git('switch', '-q', 'pr');
  commit('translation.md', 'later push');
  git('remote', 'add', 'origin', root);
  const output = path.join(root, 'outputs');
  const run = (base, prHead = head) => {
    git('checkout', '-q', '--detach', event);
    writeFileSync(output, '');
    execFileSync('bash', ['-c', step.run], {
      cwd: root, stdio: 'pipe', env: {...process.env, GITHUB_OUTPUT: output, GITHUB_SHA: event,
        BASE_REF: base, PR_HEAD_SHA: prHead},
    });
    return Object.fromEntries(readFileSync(output, 'utf8').trim().split('\n').map(line => line.split('=')));
  };
  const pinned = run('master');
  const preview = git('rev-parse', 'HEAD');
  assert.deepEqual(pinned, {master_sha: master, dev_sha: dev, tooling_sha: preview});
  assert.equal(git('show', '-s', '--format=%P', preview), master + ' ' + head);
  assert.equal(git('show', 'HEAD:translation.md'), 'reviewed');
  assert.equal(git('diff', '--name-only', dev, preview), 'generated.md\ntranslation.md');
  assert.equal(git('rev-parse', 'master'), master);
  assert.equal(git('rev-parse', 'dev'), dev);
  assert.equal(run('feat/stack').tooling_sha, event);
  assert.throws(() => run('master', git('rev-parse', 'pr')), /head does not match/);
  git('switch', '-q', 'master');
  commit('translation.md', 'conflicting translation');
  assert.throws(() => run('master'), /Merge conflict/);
  assert.equal(readFileSync(output, 'utf8'), '');
});

test('the sync candidate rehearsal blocks merges on the exact composition the sync performs', async () => {
  const workflow = await readFile(path.join(repositoryRoot, '.github/workflows/site-validation.yml'), 'utf8');
  const job = jobBlock(workflow, 'sync_candidate_rehearsal');

  // Pull-request-only: master pushes are rehearsed by the sync itself and
  // dispatched candidate validation checks an already-composed tree.
  assert.match(job, /name: Sync candidate rehearsal \(blocking\)/);
  assert.equal(yaml.load(workflow).jobs.sync_candidate_rehearsal.if, "${{ github.event_name == 'pull_request' || github.event_name == 'pull_request_review' }}");
  assert.match(job, /timeout-minutes: 40/);
  // The event preview supplies the immutable head, including for forks.
  const rehearsalCheckout = job.match(/- uses: actions\/checkout@v5\n        with:\n(?:          .*\n)*?          fetch-depth: 0\n          filter: blob:none/);
  assert.ok(rehearsalCheckout, 'the rehearsal checkout must keep the full-depth blobless preview checkout');
  assert.doesNotMatch(rehearsalCheckout[0], /ref:/);
  assert.match(job, /PR_HEAD_SHA: \$\{\{ github\.event\.pull_request\.head\.sha \}\}/);
  assert.match(job, /BASE_REF: \$\{\{ github\.event\.pull_request\.base\.ref \}\}/);
  assert.match(job, /TOOLING_SHA: \$\{\{ steps\.preview\.outputs\.tooling_sha \}\}/);
  assert.match(job, /name: Rehearse the sync candidate with this pull request's merge preview/);

  // The rehearsal composes and verifies exactly what the sync workflow does.
  assert.match(job, /node scripts\/docs-workflow\/rehearse-sync-candidate\.js \\$/m);
  assert.equal(job.match(/^            --dev-sha "\$DEV_SHA" \\$/gm)?.length, 2);
  assert.match(job, /^            --tooling-sha "\$TOOLING_SHA"$/m);
  assert.equal(job.match(/DEV_SHA: \$\{\{ steps\.preview\.outputs\.dev_sha \}\}/g)?.length, 2);
  assert.equal(job.match(/git fetch /g)?.length, 1);
  assert.match(job, /MASTER_SHA: \$\{\{ steps\.preview\.outputs\.master_sha \}\}/);
  assert.match(job, /if: failure\(\) && steps\.candidate\.outcome == 'failure'/);
  // Both runs must validate against the same origin. Only forks can fall
  // back to the public image host when Actions withholds repository variables.
  const rehearsal = yaml.load(workflow).jobs.sync_candidate_rehearsal;
  assert.equal(rehearsal.env.DOCS_TOOLING_ALIYUN_VALIDATOR_PROVIDER, 'packages/docs-tooling/providers/aliyun-oss-validator.mjs');
  assert.equal(rehearsal.env.IMAGE_BED_URL, "${{ vars.ZH_CN_IMAGE_BED_URL || (github.event.pull_request.head.repo.fork == true && 'https://zdoc-images.oss-cn-hangzhou.aliyuncs.com') || '' }}");
  for (const step of rehearsal.steps) {
    assert.equal(step.env?.IMAGE_BED_URL, undefined);
    assert.equal(step.env?.DOCS_TOOLING_ALIYUN_VALIDATOR_PROVIDER, undefined);
  }

  assert.match(job, /git worktree add --detach "\$worktree" "\$MASTER_SHA"/);
  assert.match(job, /if node "\$worktree\/scripts\/docs-workflow\/rehearse-sync-candidate\.js"/);
  assert.match(job, /^            --cwd "\$worktree" \\$/m);
  assert.match(job, /^            --tooling-sha "\$MASTER_SHA"; then$/m);
  assert.match(job, /::error::PR preview failed/);
  assert.match(job, /::error::Both the PR preview and pinned master failed/);
  assert.match(job, /^          exit 1$/m);

  // The aggregate gate blocks on the rehearsal; pull-request-less events skip.
  const aggregate = jobBlock(workflow, 'site_validation');
  assert.match(aggregate, /^      - sync_candidate_rehearsal$/m);
  assert.match(aggregate, /SYNC_CANDIDATE_REHEARSAL_RESULT: \$\{\{ needs\.sync_candidate_rehearsal\.result \}\}/);
  assert.match(aggregate, /test "\$SYNC_CANDIDATE_REHEARSAL_RESULT" = success \|\| test "\$SYNC_CANDIDATE_REHEARSAL_RESULT" = skipped/);
});

test('a retirement command in a later job cannot satisfy the aggregate contract', () => {
  const workflow = [
    'jobs:',
    '  retirement:',
    '    steps:',
    '      - run: echo skipped',
    '  site_validation:',
    '    needs:',
    '      - retirement',
    '    steps:',
    '      - run: |',
    '          test "$RETIREMENT_RESULT" = success',
    '  unrelated:',
    '    steps:',
    '      - run: pnpm test:retirement',
  ].join('\n');
  assert.throws(() => assertRetirementContract(workflow));
});

test('a skipped retirement result cannot satisfy the aggregate contract', () => {
  const workflow = [
    'jobs:',
    '  retirement:',
    '    steps:',
    '      - run: pnpm test:retirement',
    '  site_validation:',
    '    needs:',
    '      - retirement',
    '    steps:',
    '      - run: |',
    '          test "$RETIREMENT_RESULT" = success || test "$RETIREMENT_RESULT" = skipped',
  ].join('\n');
  assert.throws(() => assertRetirementContract(workflow));
});

test('the aggregate retirement dependency cannot be supplied by a later workflow job', () => {
  const workflow = [
    'jobs:',
    '  site_validation:',
    '    needs:',
    '      - classify',
    '  unrelated:',
    '    needs:',
    '      - retirement',
  ].join('\n');
  assert.doesNotMatch(jobBlock(workflow, 'site_validation'), /^      - retirement$/m);
});

test('legacy content-production workflows name their English build explicitly', async () => {
  const workflowDirectory = path.join(repositoryRoot, '.github/workflows');
  const workflowFiles = (await readdir(workflowDirectory)).filter(file => file.endsWith('.yml'));
  for (const file of workflowFiles) {
    const source = await readFile(path.join(workflowDirectory, file), 'utf8');
    assert.doesNotMatch(source, /pnpm run build(?!:)/, file);
  }
  for (const file of ['_fetch-content-group.yml', '_assemble-guides.yml']) {
    assert.match(
      await readFile(path.join(workflowDirectory, file), 'utf8'),
      /pnpm run build:(?:en|\$SITE|\$\{SITE\})/,
      `${file} must retain an explicit named site build`,
    );
  }
  assert.doesNotMatch(
    await readFile(path.join(workflowDirectory, '_verify-docs.yml'), 'utf8'),
    /pnpm run build:/,
    '_verify-docs.yml must remain a lightweight final consistency check',
  );
});

test('current Jenkins handoff exposes environment-neutral target commands', async () => {
  const readme = await readFile(path.join(repositoryRoot, 'deploy/contracts/README.md'), 'utf8');
  assert.match(readme, /UAT and Prod.*same repository build interface/is);
  assert.match(readme, /`pnpm build:en`/);
  assert.match(readme, /`pnpm build:zh-CN`/);
  assert.match(readme, /English and Japanese/i);
  assert.match(readme, /independent/i);
  assert.doesNotMatch(readme, /`zilliz-docs-(?:cn-)?(?:dev|prod)`/);
  assert.match(readme, /GitHub Actions.*does not deploy|does not deploy.*GitHub Actions/i);
});

test('historical shadow reports retain their recorded Jenkins pipeline names', async () => {
  const english = JSON.parse(await readFile(path.join(repositoryRoot, 'migration/reports/shadow-en.json'), 'utf8'));
  const chinese = JSON.parse(await readFile(path.join(repositoryRoot, 'migration/reports/shadow-zh-CN.json'), 'utf8'));
  assert.equal(english.externalShadow.uatPipeline, 'zilliz-docs-dev');
  assert.equal(chinese.externalShadow.uatPipeline, 'zilliz-docs-cn-dev');
});
