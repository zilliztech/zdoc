import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import yaml from 'js-yaml';

const repositoryRoot = path.resolve(import.meta.dirname, '../..');

test('master tooling sync uses a reviewed bootstrap and the shared dev writer lock', async () => {
  const source = await readFile(path.join(repositoryRoot, '.github/workflows/sync-master-tooling-to-dev.yml'), 'utf8');
  const workflow = yaml.load(source);
  assert.deepEqual(workflow.on.push.branches, ['master']);
  assert.deepEqual(workflow.on.schedule, [{cron: '17 */6 * * *'}]);
  assert.equal(workflow.on.workflow_dispatch.inputs.tooling_sha.required, true);
  assert.deepEqual(workflow.permissions, {actions: 'write', contents: 'write', 'pull-requests': 'write', 'id-token': 'write'});
  assert.deepEqual(workflow.concurrency, {group: 'docs-production-dev', queue: 'max'});
  assert.match(source, /master-tooling-sync\.js bootstrap[\s\S]*steps\.bootstrap\.outputs\.bootstrapped == 'true'/);
  assert.match(source, /SYNC_BRANCH_PREFIX: \$\{\{ steps\.bootstrap\.outputs\.sync_branch_prefix \}\}/);
  assert.match(source, /VALIDATION_WORKFLOW: \$\{\{ steps\.bootstrap\.outputs\.validation_workflow \}\}/);
  assert.match(source, /git merge-base --is-ancestor "\$tooling_sha" origin\/master/);
  assert.doesNotMatch(source, /push --force|push -f|--force-with-lease/);
});

test('the production dev publication queue contract documents operational behavior', async () => {
  const readme = await readFile(path.join(repositoryRoot, 'deploy/contracts/README.md'), 'utf8');
  assert.match(readme, /docs-production-dev/);
  assert.match(readme, /100 pending/i);
  assert.match(readme, /no priority|does not prioritize/i);
  assert.match(readme, /tooling.*wait.*Fetch|tooling.*wait.*Translation/is);
  assert.match(readme, /manually cancel/i);
  assert.match(readme, /one exact `dev` commit/i);
});

test('scheduled tooling sync resolves the current master SHA without dispatch inputs', async () => {
  const source = await readFile(path.join(repositoryRoot, '.github/workflows/sync-master-tooling-to-dev.yml'), 'utf8');
  assert.match(source, /GITHUB_EVENT_NAME" == workflow_dispatch[\s\S]*tooling_sha="\$REQUESTED_TOOLING_SHA"/);
  assert.match(source, /GITHUB_EVENT_NAME" == push[\s\S]*tooling_sha="\$GITHUB_SHA"/);
  assert.match(source, /tooling_sha=\$\(git rev-parse origin\/master\)/);
});

test('merge candidate receives the reviewed sync branch prefix', async () => {
  const source = await readFile(path.join(repositoryRoot, '.github/workflows/sync-master-tooling-to-dev.yml'), 'utf8');
  const workflow = yaml.load(source);
  const compose = workflow.jobs.sync.steps.find(step => step.id === 'compose');
  assert.equal(compose.env.SYNC_BRANCH_PREFIX, '${{ steps.bootstrap.outputs.sync_branch_prefix }}');
});

test('queued Guides edits pin the selected master before generation through validation, merge and publication', async () => {
  const source = await readFile(path.join(repositoryRoot, '.github/workflows/sync-master-tooling-to-dev.yml'), 'utf8');
  const steps = yaml.load(source).jobs.sync.steps;
  const candidate = steps.find(step => step.id === 'candidate');
  assert.equal(candidate.env.TOOLING_SHA, '${{ steps.refs.outputs.tooling_sha }}');
  assert.match(candidate.run, /pnpm install --frozen-lockfile[\s\S]*GITHUB_EVENT_NAME" == push && "\$GUIDES_PUBLISH_MODE" == git[\s\S]*master-tooling-sync-batch\.js[\s\S]*compose_sync_candidate[\s\S]*cmp [^\n]+[\s\S]*regenerate-sync-candidate\.js[\s\S]*tooling_sha=%s/);
  const exact = '${{ steps.candidate.outputs.tooling_sha }}';
  for (const id of ['pr', 'validation']) assert.equal(steps.find(step => step.id === id).env.TOOLING_SHA, exact);
  assert.ok(steps.find(step => step.name.startsWith('Recheck dev')).run.includes('Tooling SHA: ' + exact));
  const pin = steps.find(step => step.name.startsWith('Pin post-sync'));
  const guides = steps.find(step => step.id === 'guides');
  for (const step of [pin, guides]) {
    assert.equal(step.env.TOOLING_SHA, '${{ steps.candidate.outputs.tooling_sha || steps.refs.outputs.tooling_sha }}');
  }
});

test('master tooling sync validates exact ownership, both sites, and dev identity before merge', async () => {
  const source = await readFile(path.join(repositoryRoot, '.github/workflows/sync-master-tooling-to-dev.yml'), 'utf8');
  const workflow = yaml.load(source);
  const steps = workflow.jobs.sync.steps;
  const indexOf = name => steps.findIndex(step => step.name === name);
  const compose = steps.find(step => step.name === 'Compose exact merge candidate');
  const derived = steps.find(step => step.name === 'Generate and verify candidate-derived files');
  const focused = steps.find(step => step.name === 'Run focused candidate validation');
  const push = steps.find(step => step.name === 'Push immutable candidate and create PR');
  const dispatch = steps.find(step => step.name === 'Dispatch exact-candidate site validation');
  const merge = steps.find(step => step.name === 'Recheck dev identity and merge the validated PR');
  const composer = await readFile(path.join(repositoryRoot, 'scripts/docs-workflow/master-tooling-sync-compose.sh'), 'utf8');
  for (const step of [compose, derived]) {
    assert.match(step.run, /source scripts\/docs-workflow\/master-tooling-sync-compose\.sh\s+compose_sync_candidate/);
    assert.equal(step.env.SYNC_BRANCH_PREFIX, '${{ steps.bootstrap.outputs.sync_branch_prefix }}');
  }
  assert.match(composer, /git switch --detach "\$DEV_SHA"[\s\S]*git switch -c "\$SYNC_BRANCH"[\s\S]*git merge --no-ff --no-commit "\$TOOLING_SHA"/);
  assert.match(composer, /masterAuthoritativePaths[\s\S]*git --literal-pathspecs checkout "\$TOOLING_SHA" --pathspec-from-file="\$paths_file" --pathspec-file-nul/);
  assert.match(composer, /Tooling-SHA: \$\{TOOLING_SHA\}[\s\S]*Dev-Baseline-SHA: \$\{DEV_SHA\}/);
  assert.doesNotMatch(composer, /git (?:push|reset|rebase|clean)/);
  assert.ok(indexOf('Compose exact merge candidate') < indexOf('Install candidate tooling'));
  assert.ok(indexOf('Set up Node.js') < indexOf('Generate and verify candidate-derived files'));
  assert.ok(indexOf('Generate and verify candidate-derived files') < indexOf('Run focused candidate validation'));
  assert.ok(indexOf('Run focused candidate validation') < indexOf('Push immutable candidate and create PR'));
  assert.doesNotMatch(compose.run, /master-tooling-sync\.js verify|candidate_sha=/);
  assert.match(derived.run, /pnpm install --frozen-lockfile[\s\S]*regenerate-sync-candidate\.js[\s\S]*--dev-sha "\$DEV_SHA"[\s\S]*--tooling-sha "\$TOOLING_SHA"[\s\S]*pnpm check:localization-input-inventory/);
  assert.doesNotMatch(derived.run, /git add|git commit/);
  assert.ok(derived.run.indexOf('regenerate-sync-candidate.js') < derived.run.indexOf('candidate_sha=$(git rev-parse HEAD)'));
  assert.match(derived.run, /candidate_sha=\$\(git rev-parse HEAD\)[\s\S]*master-tooling-sync\.js verify[\s\S]*--candidate-sha "\$candidate_sha"/);
  assert.equal(derived.env.DOCS_TOOLING_ALIYUN_VALIDATOR_PROVIDER, 'packages/docs-tooling/providers/aliyun-oss-validator.mjs');
  assert.equal(derived.env.IMAGE_BED_URL, '${{ vars.ZH_CN_IMAGE_BED_URL }}');
  assert.match(focused.run, /regenerate-sync-candidate\.test\.js/);
  assert.match(focused.run, /pnpm check:localization-input-inventory/);
  assert.match(source, /validate-revision-inventory --site en/);
  assert.equal(push.env.CANDIDATE_SHA, '${{ steps.candidate.outputs.candidate_sha }}');
  assert.match(push.run, /test "\$\(git rev-parse HEAD\)" = "\$CANDIDATE_SHA"[\s\S]*git push origin "HEAD:refs\/heads\/\$SYNC_BRANCH"/);
  assert.equal(dispatch.env.CANDIDATE_SHA, '${{ steps.candidate.outputs.candidate_sha }}');
  assert.equal(dispatch.env.DEV_SHA, '${{ steps.refs.outputs.dev_sha }}');
  assert.match(dispatch.run, /gh workflow run "\$VALIDATION_WORKFLOW"[\s\S]*-f site=all[\s\S]*-f source_ref="\$CANDIDATE_SHA"[\s\S]*-f base_sha="\$DEV_SHA"/);
  // A dispatched validation is polled to its terminal state. One transient
  // GitHub API 5xx must not fail a sync whose validation succeeded (observed as
  // `failed to get jobs: HTTP 502` from `gh run watch`), while a completed run
  // and the wait budget still decide the step. The comment lines are stripped
  // first: this step's own comments name the retired command, so an anchored
  // substring match would let the command come back unnoticed.
  const dispatchCode = dispatch.run.replace(/^\s*#.*/gm, '');
  assert.doesNotMatch(dispatchCode, /gh run watch/);
  assert.match(dispatch.run, /Retrying the dispatched run lookup after a transient GitHub API failure/);
  assert.match(dispatch.run, /Retrying the site validation status read after a transient GitHub API failure/);
  assert.match(dispatch.run, /while :; do[\s\S]*gh run view "\$validation_run_id" --json status,conclusion[\s\S]*sleep 15[\s\S]*done/);
  // Only a completed success may leave the loop; every other terminal
  // conclusion and the exhausted budget fail the step.
  assert.match(dispatch.run, /if \[\[ "\$validation_status" == completed \]\]; then[\s\S]*if \[\[ "\$validation_conclusion" == success \]\]; then break; fi/);
  assert.match(dispatch.run, /concluded \$\{validation_conclusion:-unknown\}[\s\S]*exit 1/);
  assert.match(dispatch.run, /did not finish inside the wait budget[\s\S]*exit 1/);
  assert.equal((source.match(/test "\$\(git rev-parse origin\/dev\)" = "\$DEV_SHA"/g) || []).length, 2);
  assert.equal(merge.env.CANDIDATE_SHA, '${{ steps.candidate.outputs.candidate_sha }}');
  assert.match(merge.run, /headRefOid[\s\S]*= "\$CANDIDATE_SHA"[\s\S]*gh pr merge "\$PR_URL" --merge --delete-branch --match-head-commit "\$CANDIDATE_SHA"/);
  assert.doesNotMatch(source, /git push origin [^\n]*refs\/heads\/dev/);
});

test('the ownership contract covers every generated publication root and keeps retirements and preserved landing pages master-authoritative', async () => {
  const contract = JSON.parse(await readFile(path.join(repositoryRoot, 'deploy/contracts/master-tooling-sync.json'), 'utf8'));
  for (const root of [
    '.translation-cache',
    'content',
    'generated',
    'i18n',
    'packages/docs-tooling/src/lark/meta/assembly',
    'packages/docs-tooling/src/lark/meta/reports',
    'packages/docs-tooling/src/lark/meta/snapshots',
    'sidebar-overrides/en',
  ]) assert.ok(contract.devOwnedPaths.includes(root), `missing dev-owned root: ${root}`);
  assert.deepEqual(contract.masterAuthoritativePaths, [
    'config/reference-retirements.json',
    'config/translation/reconciliation-policy.json',
    'config/translation/reconciliation-policy-exceptions.json',
    'content/en/guides/tutorials/home.md',
    'content/en/reference/api/cpp/cpp/cpp.md',
    'content/en/reference/api/go/go/go.md',
    'content/en/reference/api/java/java/java.md',
    'content/en/reference/api/nodejs/nodejs/nodejs.md',
    'content/en/reference/api/python/python/python.md',
    'content/en/reference/api/rust/rust/rust.md',
    'content/en/reference/api/restful/restful/restful.md',
    'content/en/reference/api/restful/restful/v1/error-codes.md',
    'content/en/reference/api/restful/restful/v2/error-codes-v2.md',
    'content/en/reference/api/restful/restful/versioning.md',
    'content/en/reference/cli/cli/Overview.md',
  ]);
  assert.deepEqual(contract.candidateDerivedPaths, [
    'content/en/reference/api/restful/restful',
    'content/en/reference/cli/cli',
  'content/en/reference/cloud-sdk',
    'content/en/reference/terraform',
    'content/zh-CN/reference/api/restful/restful',
    'content/zh-CN/reference/cli/cli',
    'content/zh-CN/reference/cloud-sdk',
    'content/zh-CN/reference/terraform',
    'deploy/contracts/localization-inputs.inventory.json',
    'generated/en/manifests/cli-derivation.json',
  'generated/en/manifests/cloud-sdk-derivation.json',
    'generated/en/manifests/reference.json',
    'generated/en/manifests/rest-derivation.json',
    'generated/en/manifests/terraform-derivation.json',
    'generated/en/sidebars/cli.sidebar.js',
    'generated/en/sidebars/cloud-sdk.sidebar.js',
    'generated/en/sidebars/restful.sidebar.js',
    'generated/en/sidebars/terraform.sidebar.js',
    'generated/ja-JP/manifests/cli-derivation.json',
    'generated/ja-JP/manifests/cloud-sdk-derivation.json',
    'generated/ja-JP/manifests/rest-derivation.json',
    'generated/ja-JP/manifests/terraform-derivation.json',
    // The terraform ja paths joined the contract through the ja activation
    // flip (#2670), together with the lane config's translation and
    // publication locales.
    'generated/zh-CN/manifests/cli-derivation.json',
    'generated/zh-CN/manifests/cloud-sdk-derivation.json',
    'generated/zh-CN/manifests/reference-translations.json',
    'generated/zh-CN/manifests/rest-derivation.json',
    'generated/zh-CN/manifests/terraform-derivation.json',
    'generated/zh-CN/sidebars/cli.sidebar.js',
    'generated/zh-CN/sidebars/cloud-sdk.sidebar.js',
    'generated/zh-CN/sidebars/restful.sidebar.js',
    'generated/zh-CN/sidebars/terraform.sidebar.js',
    'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/api/restful/restful',
    'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/cli/cli',
    'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/cloud-sdk',
    'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/terraform',
  ]);
  // Preserved REST landing pages sit inside a candidate-derived directory and
  // must stay master-authoritative so regeneration can never rewrite them.
  for (const preserved of contract.masterAuthoritativePaths.filter(entry => entry.startsWith('content/en/reference/api/restful/restful/'))) {
    assert.ok(contract.candidateDerivedPaths.includes('content/en/reference/api/restful/restful'), preserved);
  }
});

test('the synchronization specification defines candidate-derived ownership and final candidate identity', async () => {
  const specification = await readFile(path.join(repositoryRoot, '.claude/specs/2026-08-03-master-tooling-dev-sync.md'), 'utf8');
  assert.match(specification, /candidate-derived/i);
  assert.match(specification, /localization-inputs\.inventory\.json/);
  assert.match(specification, /rest-derivation\.json/);
  assert.match(specification, /regenerate-sync-candidate\.js/);
  assert.match(specification, /regenerat[ei][\s\S]*exact merge candidate/i);
  assert.match(specification, /amend[\s\S]*merge commit/i);
  assert.match(specification, /reference-manifest[\s\S]*--source-commit/i);
  assert.match(specification, /final candidate SHA/i);
});
