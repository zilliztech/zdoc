'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const test = require('node:test')
const yaml = require('js-yaml')

const overlaySource = fs.readFileSync('.github/workflows/terraform-translate-overlay.yml', 'utf8')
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
    assert.equal(inputs.max_items.default, '600')
})

test('the overlay workflow is single-flight with a dedicated concurrency group', () => {
    assert.equal(overlay.concurrency.group, 'terraform-translate-overlay')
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
    assert.equal(resolver.env.OVERLAY_KILL_SWITCH, "${{ vars.TERRAFORM_TRANSLATE_OVERLAY_DISABLED || '' }}")
    const run = resolver.run || ''
    assert.doesNotMatch(run, /\$\{\{/)
    assert.match(run, /report\|apply\)/)
    assert.match(run, /TERRAFORM_TRANSLATE_OVERLAY_DISABLED/)
    assert.match(run, /mode='off'/)
})

test('the cap resolver rejects non-integer and non-positive values without expressions in the script', () => {
    const job = overlay.jobs['translate-overlay']
    const resolver = stepNamed(job, 'Resolve the overlay run caps')
    assert.equal(resolver.id, 'overlay_caps')
    assert.equal(resolver.env.BUDGET_USD_INPUT, "${{ inputs.budget_usd || '5' }}")
    assert.equal(resolver.env.MAX_ITEMS_INPUT, "${{ inputs.max_items || '600' }}")
    const run = resolver.run || ''
    assert.doesNotMatch(run, /\$\{\{/)
    assert.match(run, /\*\[!0-9\]\*\|0\)/)
})

test('the paid stage rides the provisioned shared account chain and passes the resolved caps', () => {
    const job = overlay.jobs['translate-overlay']
    const runStep = stepNamed(job, 'Run the overlay translation stage')
    assert.equal(runStep.id, 'overlay_run')
    assert.equal(String(runStep.if || '').trim(), "${{ steps.overlay_mode.outputs.mode != 'off' }}")
    const env = runStep.env ?? {}
    assert.equal(env.OVERLAY_MODE, '${{ steps.overlay_mode.outputs.mode }}')
    assert.equal(env.OVERLAY_BUDGET_USD, '${{ steps.overlay_caps.outputs.budget_usd }}')
    assert.equal(env.OVERLAY_MAX_ITEMS, '${{ steps.overlay_caps.outputs.max_items }}')
    assert.equal(env.AGENTIC_PROVIDER_API_KEY, '${{ secrets.AGENTIC_PROVIDER_API_KEY || secrets.DEEPSEEK_API_KEY }}')
    assert.equal(env.REST_UPSTREAM_AGENT_MODEL, '${{ vars.REST_UPSTREAM_AGENT_MODEL || vars.AGENTIC_TRANSLATION_MODEL }}')
    assert.equal(env.REST_UPSTREAM_AGENT_BASE_URL, '${{ vars.REST_UPSTREAM_AGENT_BASE_URL || vars.AGENTIC_BASE_URL || vars.DEEPSEEK_BASE_URL }}')
    const run = runStep.run || ''
    assert.doesNotMatch(run, /\$\{\{/)
    assert.match(run, /--lane terraform/)
    assert.match(run, /--locale ja-JP/)
    assert.match(run, /--mode "\$OVERLAY_MODE"/)
    assert.match(run, /--budget-usd "\$OVERLAY_BUDGET_USD"/)
    assert.match(run, /--max-items "\$OVERLAY_MAX_ITEMS"/)
    assert.match(run, /--out-dir tmp\/terraform-translate-overlay/)
})

test('delivery is restricted to apply mode and path-scoped to the terraform meta i18n tree', () => {
    const job = overlay.jobs['translate-overlay']
    const delivery = stepNamed(job, 'Guard the overlay delivery scope')
    assert.equal(delivery.id, 'delivery')
    assert.equal(String(delivery.if || '').trim(), "${{ steps.overlay_mode.outputs.mode == 'apply' }}")
    const env = delivery.env ?? {}
    assert.equal(env.META, 'packages/docs-tooling/src/reference/terraform/meta')
    const run = delivery.run || ''
    assert.match(run, /grep -qv '\^\[ AMD\?\]\[ AMD\?\] packages\/docs-tooling\/src\/reference\/terraform\/meta\/i18n\//)
    assert.match(run, /pnpm test:terraform-upstream/)
    assert.match(run, /pnpm test:terraform-publication-contract/)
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
    assert.match(run, /terraform-translate-overlay\/\$\{GITHUB_RUN_ID\}/)
})

test('evidence upload and the step summary run even when the paid run fails closed', () => {
    const job = overlay.jobs['translate-overlay']
    const upload = stepNamed(job, 'Upload the overlay run evidence')
    assert.match(String(upload.if || ''), /always\(\)/)
    assert.match(String(upload.if || ''), /hashFiles\('tmp\/terraform-translate-overlay\/\*\*'\)/)
    assert.equal(upload.with['retention-days'], 14)
    const summary = stepNamed(job, 'Append the overlay run report to the step summary')
    assert.match(String(summary.if || ''), /always\(\)/)
})

test('the overlay workflow restores and persists the cross-run translation cache', () => {
    const job = overlay.jobs['translate-overlay']
    const restore = job.steps.find(step => step.uses === 'actions/cache@v5')
    assert.ok(restore, 'the cache restore step must exist before the paid run')
    assert.equal(restore.with.path, 'tmp/terraform-translate-overlay/translation-cache.json')
    assert.match(restore.with.key, /terraform-translate-overlay-cache-\$\{\{ github\.run_id \}\}/)
    assert.match(restore.with['restore-keys'], /^terraform-translate-overlay-cache-/)
})

test('the overlay workflow never reads the refresh dispatch PAT', () => {
    assert.doesNotMatch(overlaySource, /REST_UPSTREAM_REFRESH_PAT/)
})
