'use strict'

// Anti-drift guard for the overlay translation workflow family (design:
// .claude/specs/2026-12-23-reference-translate-overlay-design.md). The
// per-lane dispatch workflows are intentional copies with lane constants
// swapped; every lane-invariant structural pin must stay identical across
// them, so a fix applied to one file that is missed in another fails here
// with the exact divergent key instead of drifting silently.

const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')
const yaml = require('js-yaml')

const WORKFLOW_DIR = path.join(__dirname, '..', '..', '.github', 'workflows')
const OVERLAY_WORKFLOWS = Object.freeze([
    {file: 'terraform-translate-overlay.yml', lane: 'terraform', locale: 'ja-JP', concurrency: 'terraform-translate-overlay', killSwitch: 'TERRAFORM_TRANSLATE_OVERLAY_DISABLED'},
    {file: 'cloud-sdk-translate-overlay.yml', lane: 'cloud-sdk', concurrency: 'cloud-sdk-translate-overlay', killSwitch: 'CLOUD_SDK_TRANSLATE_OVERLAY_DISABLED'},
])

const workflows = OVERLAY_WORKFLOWS.map(({file}) => ({
    file,
    source: fs.readFileSync(path.join(WORKFLOW_DIR, file), 'utf8'),
    doc: yaml.load(fs.readFileSync(path.join(WORKFLOW_DIR, file), 'utf8')),
}))

function stepNamed(job, name) {
    return job.steps.find(step => step.name === name)
}

// Structure the two files must agree on: every pin here is lane-invariant.
// Lane constants (names, paths, gates, groups, kill-switch var names,
// locale lists) are deliberately NOT compared — each lane's own contract
// test pins those.
const LANE_INVARIANT_PINS = Object.freeze([
    {name: 'dispatch-only trigger', get: doc => Object.keys(doc.on ?? doc[true] ?? {}), expect: ['workflow_dispatch']},
    {name: 'mode input default', get: doc => doc.on.workflow_dispatch.inputs.mode.default, expect: 'report'},
    {name: 'mode input options', get: doc => doc.on.workflow_dispatch.inputs.mode.options, expect: ['report', 'apply']},
    {name: 'budget input default', get: doc => doc.on.workflow_dispatch.inputs.budget_usd.default, expect: '5'},
    {name: 'cancel-in-progress', get: doc => doc.concurrency['cancel-in-progress'], expect: false},
    {name: 'kill-switch resolver id', get: doc => stepNamed(doc.jobs['translate-overlay'], 'Resolve the overlay run mode').id, expect: 'overlay_mode'},
    {name: 'caps resolver id', get: doc => stepNamed(doc.jobs['translate-overlay'], 'Resolve the overlay run caps').id, expect: 'overlay_caps'},
    {name: 'delivery guard id', get: doc => stepNamed(doc.jobs['translate-overlay'], 'Guard the overlay delivery scope').id, expect: 'delivery'},
    {name: 'delivery restricted to apply', get: doc => String(stepNamed(doc.jobs['translate-overlay'], 'Guard the overlay delivery scope').if || '').trim(), expect: "${{ steps.overlay_mode.outputs.mode == 'apply' }}"},
    {name: 'no auto-merge', get: doc => /--auto-merge|gh pr merge/.test(JSON.stringify(stepNamed(doc.jobs['translate-overlay'], 'Open the overlay translation Draft PR'))), expect: false},
    {name: 'draft PR', get: doc => /--draft/.test(stepNamed(doc.jobs['translate-overlay'], 'Open the overlay translation Draft PR').run || ''), expect: true},
    {name: 'builtin token delivery', get: doc => stepNamed(doc.jobs['translate-overlay'], 'Open the overlay translation Draft PR').env.GITHUB_TOKEN, expect: '${{ github.token }}'},
    {name: 'validation dispatch', get: doc => /dispatch-pr-validation\.js/.test(stepNamed(doc.jobs['translate-overlay'], 'Open the overlay translation Draft PR').run || ''), expect: true},
    {name: 'gateway key chain', get: doc => doc.jobs['translate-overlay'].steps.find(step => /--lane /.test(step.run || '')).env.AGENTIC_PROVIDER_API_KEY, expect: '${{ secrets.AGENTIC_PROVIDER_API_KEY || secrets.DEEPSEEK_API_KEY }}'},
    {name: 'no refresh PAT', get: doc => /REST_UPSTREAM_REFRESH_PAT/.test(doc.source), expect: false},
    {name: 'no github expressions in resolver scripts', get: doc => stepNamed(doc.jobs['translate-overlay'], 'Resolve the overlay run mode').run.includes('${{'), expect: false},
])

for (const {file} of OVERLAY_WORKFLOWS) {
    const doc = workflows.find(entry => entry.file === file).doc
    for (const pin of LANE_INVARIANT_PINS) {
        test(`${file}: ${pin.name}`, () => {
            assert.deepEqual(pin.get(doc), pin.expect)
        })
    }
}

test('the ja locale differs per lane by design and the terraform lane keeps its ja-JP pin', () => {
    const terraform = workflows.find(entry => entry.file === 'terraform-translate-overlay.yml')
    assert.match(terraform.doc.jobs['translate-overlay'].steps.find(step => step.name === 'Run the overlay translation stage').run || '', /--locale ja-JP/)
})

test('the cloud-sdk workflow runs both locales in one dispatch through two stages', () => {
    const cloudSdk = workflows.find(entry => entry.file === 'cloud-sdk-translate-overlay.yml')
    const runs = cloudSdk.doc.jobs['translate-overlay'].steps.filter(step => /--lane cloud-sdk/.test(step.run || ''))
    assert.deepEqual(runs.map(step => (step.run || '').match(/--locale (\S+)/)?.[1]), ['zh-CN', 'ja-JP'])
})
