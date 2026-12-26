'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const test = require('node:test')
const yaml = require('js-yaml')

const overlaySource = fs.readFileSync('.github/workflows/cloud-sdk-translate-overlay.yml', 'utf8')
const overlay = yaml.load(overlaySource)

function stepNamed(job, name) {
    return job.steps.find(step => step.name === name)
}

test('the overlay workflow is dispatch-only with the report default and the paid apply choice', () => {
    const triggers = overlay.on ?? overlay[true] ?? {}
    assert.deepEqual(Object.keys(triggers), ['workflow_dispatch'])
    const inputs = triggers.workflow_dispatch.inputs
    assert.equal(inputs.mode.type, 'choice')
    assert.equal(inputs.mode.default, 'report')
    assert.deepEqual(inputs.mode.options, ['report', 'apply'])
    assert.equal(inputs.budget_usd.type, 'string')
    assert.equal(inputs.budget_usd.default, '5')
    assert.match(inputs.budget_usd.description, /per-item planning estimate/)
    assert.equal(inputs.max_items.type, 'string')
    assert.equal(inputs.max_items.default, '3200')
})

test('the overlay workflow is single-flight with a dedicated concurrency group', () => {
    assert.equal(overlay.concurrency.group, 'cloud-sdk-translate-overlay')
    assert.equal(overlay.concurrency['cancel-in-progress'], false)
    const job = overlay.jobs['translate-overlay']
    assert.ok(Number.isFinite(job['timeout-minutes']))
    for (const key of ['contents', 'pull-requests', 'issues', 'actions']) {
        assert.ok(overlay.permissions[key], `permissions.${key} must be declared explicitly`)
    }
})

test('the mode resolver defaults to report, honors the kill switch and whitelists the whole value', () => {
    const job = overlay.jobs['translate-overlay']
    const resolver = stepNamed(job, 'Resolve the overlay run mode')
    assert.equal(resolver.id, 'overlay_mode')
    assert.equal(resolver.env.OVERLAY_MODE_INPUT, "${{ inputs.mode || 'report' }}")
    assert.equal(resolver.env.OVERLAY_KILL_SWITCH, "${{ vars.CLOUD_SDK_TRANSLATE_OVERLAY_DISABLED || '' }}")
    const run = resolver.run || ''
    assert.doesNotMatch(run, /\$\{\{/)
    assert.match(run, /report\|apply\)/)
    assert.match(run, /CLOUD_SDK_TRANSLATE_OVERLAY_DISABLED/)
    assert.match(run, /mode='off'/)
})

test('the cap resolver rejects non-integer and non-positive values without expressions in the script', () => {
    const job = overlay.jobs['translate-overlay']
    const resolver = stepNamed(job, 'Resolve the overlay run caps')
    assert.equal(resolver.id, 'overlay_caps')
    assert.equal(resolver.env.BUDGET_USD_INPUT, "${{ inputs.budget_usd || '5' }}")
    assert.equal(resolver.env.MAX_ITEMS_INPUT, "${{ inputs.max_items || '3200' }}")
    const run = resolver.run || ''
    assert.doesNotMatch(run, /\$\{\{/)
    assert.match(run, /\*\[!0-9\]\*\|0\)/)
})

test('both locale stages ride the provisioned shared chain and pass the resolved caps', () => {
    const job = overlay.jobs['translate-overlay']
    for (const [stepName, id, locale] of [
        ['Run the zh-CN overlay translation stage', 'overlay_run_zh', 'zh-CN'],
        ['Run the ja-JP overlay translation stage', 'overlay_run_ja', 'ja-JP'],
    ]) {
        const runStep = stepNamed(job, stepName)
        assert.equal(runStep.id, id, stepName)
        assert.equal(String(runStep.if || '').includes("steps.overlay_mode.outputs.mode != 'off'"), true, stepName)
        const env = runStep.env ?? {}
        assert.equal(env.AGENTIC_PROVIDER_API_KEY, '${{ secrets.AGENTIC_PROVIDER_API_KEY || secrets.DEEPSEEK_API_KEY }}')
        assert.equal(env.REST_UPSTREAM_AGENT_MODEL, '${{ vars.REST_UPSTREAM_AGENT_MODEL || vars.AGENTIC_TRANSLATION_MODEL }}')
        assert.equal(env.REST_UPSTREAM_AGENT_BASE_URL, '${{ vars.REST_UPSTREAM_AGENT_BASE_URL || vars.AGENTIC_BASE_URL || vars.DEEPSEEK_BASE_URL }}')
        const run = runStep.run || ''
        assert.doesNotMatch(run, /\$\{\{/)
        assert.match(run, /--lane cloud-sdk/)
        assert.ok(run.includes(`--locale ${locale}`))
        assert.match(run, /--mode "\$OVERLAY_MODE"/)
        assert.match(run, /--budget-usd "\$OVERLAY_BUDGET_USD"/)
        assert.match(run, /--max-items "\$OVERLAY_MAX_ITEMS"/)
        assert.match(run, /--cache-file tmp\/cloud-sdk-translate-overlay\/translation-cache\.json/)
        assert.match(run, /--out-dir tmp\/cloud-sdk-translate-overlay\//)
    }
    // The ja stage must not run after a failed zh stage (fail-closed aggregate).
    const jaStep = stepNamed(job, 'Run the ja-JP overlay translation stage')
    assert.match(String(jaStep.if || ''), /steps\.overlay_run_zh\.conclusion == 'success'/)
})

test('delivery is restricted to apply mode and path-scoped to the cloud-sdk meta i18n tree', () => {
    const job = overlay.jobs['translate-overlay']
    const delivery = stepNamed(job, 'Guard the overlay delivery scope')
    assert.equal(delivery.id, 'delivery')
    assert.equal(String(delivery.if || '').trim(), "${{ steps.overlay_mode.outputs.mode == 'apply' }}")
    const env = delivery.env ?? {}
    assert.equal(env.META, 'packages/docs-tooling/src/reference/cloud-sdk/meta')
    const run = delivery.run || ''
    assert.match(run, /grep -qv '\^\[ AMD\?\]\[ AMD\?\] packages\/docs-tooling\/src\/reference\/cloud-sdk\/meta\/i18n\//)
    assert.match(run, /pnpm test:cloud-sdk-upstream/)
    assert.match(run, /pnpm test:cloud-sdk-publication-contract/)
    assert.match(run, /git add "\$META\/i18n"/)
    assert.match(run, /git diff --cached --check/)
})

test('the Draft PR delivery uses the built-in token, never merges and dispatches validations', () => {
    const job = overlay.jobs['translate-overlay']
    const prStep = stepNamed(job, 'Open the overlay translation Draft PR')
    assert.ok(prStep)
    const env = prStep.env ?? {}
    assert.equal(env.GITHUB_TOKEN, '${{ github.token }}')
    assert.equal(env.GH_TOKEN, '${{ github.token }}')
    const run = prStep.run || ''
    assert.match(run, /--draft/)
    assert.doesNotMatch(run, /--auto-merge|gh pr merge/)
    assert.match(run, /dispatch-pr-validation\.js/)
    assert.match(run, /localized-docs-validate\.yml/)
    assert.match(run, /cloud-sdk-translate-overlay\/\$\{GITHUB_RUN_ID\}/)
})

test('the cross-run cache is restored before the stages and keyed for prefix reuse', () => {
    const job = overlay.jobs['translate-overlay']
    const restore = job.steps.find(step => step.uses === 'actions/cache/restore@v5')
    assert.ok(restore, 'the cache restore step must exist')
    assert.equal(restore.with.path, 'tmp/cloud-sdk-translate-overlay/translation-cache.json')
    assert.match(restore.with.key, /cloud-sdk-translate-overlay-cache-\$\{\{ github\.run_id \}\}/)
    assert.match(restore.with['restore-keys'], /^cloud-sdk-translate-overlay-cache-/)
    const save = job.steps.find(step => step.uses === 'actions/cache/save@v5')
    assert.deepEqual(save.with.path, restore.with.path)
    assert.equal(save.with.key, restore.with.key)
    assert.match(save.if, /!cancelled.*overlay_run_zh.conclusion == 'failure'/)
    const retained = stepNamed(job, 'Restore a retained overlay cache')
    assert.match(restore.if, /!inputs.resume_run_id/)
    assert.match(retained.run, /cloud-sdk-translate-overlay.yml/)
    assert.match(retained.run, /head_branch == "master"/)
    assert.match(retained.run, /gh run download/)
    assert.ok(job.steps.indexOf(retained) < job.steps.findIndex(step => step.id === 'overlay_run_zh'))
    // Both locale stages must share the same cache file.
    for (const name of ['Run the zh-CN overlay translation stage', 'Run the ja-JP overlay translation stage']) {
        assert.match((stepNamed(job, name).run || ''), /--cache-file tmp\/cloud-sdk-translate-overlay\/translation-cache\.json/, name)
    }
})

test('evidence upload and the step summary run even when the paid run fails closed', () => {
    const job = overlay.jobs['translate-overlay']
    const upload = stepNamed(job, 'Upload the overlay run evidence')
    assert.match(String(upload.if || ''), /always\(\)/)
    assert.match(String(upload.if || ''), /hashFiles\('tmp\/cloud-sdk-translate-overlay\/\*\*'\)/)
    assert.equal(upload.with['retention-days'], 14)
    const summary = stepNamed(job, 'Append the overlay run reports to the step summary')
    assert.match(String(summary.if || ''), /always\(\)/)
})

test('the overlay workflow never reads the refresh dispatch PAT', () => {
    assert.doesNotMatch(overlaySource, /REST_UPSTREAM_REFRESH_PAT/)
})

test('the optional target_ref input defaults to the standalone master mode', () => {
    const inputs = (overlay.on ?? overlay[true] ?? {}).workflow_dispatch.inputs
    assert.equal(inputs.target_ref.type, 'string')
    assert.equal(inputs.target_ref.required, false)
    assert.equal(inputs.target_ref.default, '')
    assert.match(inputs.target_ref.description, /cloud-sdk-upstream-refresh\/<slug>-<hex>/)
})

test('the target resolver defaults to master and only accepts refresh-branch shapes', () => {
    const job = overlay.jobs['translate-overlay']
    const resolver = stepNamed(job, 'Resolve the overlay target ref')
    assert.equal(resolver.id, 'overlay_target')
    assert.equal(resolver.env.TARGET_REF_INPUT, "${{ inputs.target_ref || '' }}")
    const run = resolver.run || ''
    assert.doesNotMatch(run, /\$\{\{/)
    assert.match(run, /target_ref=master/)
    assert.match(run, /target_mode=master/)
    assert.match(run, /target_mode=branch/)
    assert.match(run, /cloud-sdk-upstream-refresh\/\*\)/)
    assert.match(run, /-\[0-9a-f\]|end in -<7-40 hex>/)
    assert.match(run, /-gt 40/)
    assert.match(run, /-lt 7/)
    // The resolver must reject bare master and foreign prefixes.
    assert.match(run, /must be empty or a cloud-sdk-upstream-refresh/)
})

test('the checkout rides the resolved target ref, not a hardcoded branch', () => {
    const job = overlay.jobs['translate-overlay']
    const checkout = job.steps.find(step => step.uses === 'actions/checkout@v5')
    assert.ok(checkout, 'the checkout step must exist')
    assert.equal(checkout.with.ref, '${{ steps.overlay_target.outputs.target_ref }}')
    assert.equal(checkout.with['fetch-depth'], 0)
})

test('the in-place guard fails closed unless the target branch has an open master PR', () => {
    const job = overlay.jobs['translate-overlay']
    const guard = stepNamed(job, 'Guard the overlay target branch')
    assert.equal(guard.id, 'target_guard')
    assert.equal(String(guard.if || '').trim(), "${{ steps.overlay_target.outputs.target_mode == 'branch' }}")
    const run = guard.run || ''
    assert.match(run, /--head "\$TARGET_REF"/)
    assert.match(run, /baseRefName == "master"/)
    assert.match(run, /has no open PR against master/)
    assert.match(run, /pr_number=/)
    // The guard must run before both locale stages.
    for (const name of ['Run the zh-CN overlay translation stage', 'Run the ja-JP overlay translation stage']) {
        assert.ok(job.steps.indexOf(guard) < job.steps.findIndex(step => step.name === name), name)
    }
})

test('the two deliveries are mutually exclusive and the in-place push never force-updates', () => {
    const job = overlay.jobs['translate-overlay']
    const prStep = stepNamed(job, 'Open the overlay translation Draft PR')
    assert.equal(
        String(prStep.if || '').trim(),
        "${{ steps.delivery.outputs.changed == 'true' && steps.overlay_target.outputs.target_mode == 'master' }}",
    )
    const push = stepNamed(job, 'Push the overlay translations to the refresh PR')
    assert.equal(
        String(push.if || '').trim(),
        "${{ steps.delivery.outputs.changed == 'true' && steps.overlay_target.outputs.target_mode == 'branch' }}",
    )
    assert.equal(push.env.GITHUB_TOKEN, '${{ github.token }}')
    assert.equal(push.env.TARGET_REF, '${{ steps.overlay_target.outputs.target_ref }}')
    assert.equal(push.env.PR_NUMBER, '${{ steps.target_guard.outputs.pr_number }}')
    const run = push.run || ''
    assert.match(run, /git commit -m "docs\(cloud-sdk\): stage zh\/ja overlay translations \(translated\)"/)
    assert.match(run, /HEAD:refs\/heads\/\$\{TARGET_REF\}/)
    assert.doesNotMatch(run, /--force|gh pr create|gh pr merge|--auto-merge/)
    assert.match(run, /dispatch-pr-validation\.js/)
    assert.match(run, /localized-docs-validate\.yml/)
})
