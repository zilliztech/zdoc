'use strict'

const assert = require('node:assert/strict')
const { spawnSync } = require('node:child_process')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')
const yaml = require('js-yaml')
const {buildTranslationPublicationSelection} = require('./docs-workflow/translation-publication-selection')
const { validateWorkflowPolicies } = require('./validate-workflow-policy')

test('GitHub Actions workflows satisfy documentation production safety policy', () => {
  assert.deepEqual(validateWorkflowPolicies(), [])
})

test('workflow policy keeps spec-generated references out of canonical Translation selection', () => {
  // Keep the copy under scripts/ so selection.js's relative require('../lib/load-typescript')
  // (it now derives GROUPS from the registry) still resolves to the real helper.
  const directory = fs.mkdtempSync(path.join(__dirname, '.translation-selection-policy-'))
  const selection = path.join(directory, 'selection.js')
  try {
    const source = fs.readFileSync('scripts/translation/selection.js', 'utf8')
    fs.writeFileSync(selection, source.replaceAll("['rest', 'cli', 'terraform', 'cloud-sdk']", "['__rest__', '__cli__', '__terraform__', '__cloud_sdk__']"))
    const errors = validateWorkflowPolicies(undefined, {translationSelectionPath: selection})
    for (const group of ['rest', 'cli', 'terraform', 'cloud-sdk']) {
      assert.ok(errors.includes(`translation selection: canonical spec-generated selection must reject all/${group}`))
      assert.ok(errors.includes(`translation selection: canonical spec-generated selection must reject zh-CN/${group}`))
    }
    // ja-JP: only manuals that actually carry ja lanes flip when the
    // spec-generated exclusion is neutralized. Terraform ja stays rejected by
    // localizedSites (D8 deferral) whether or not the exclusion is present.
    for (const group of ['rest', 'cli']) {
      assert.ok(errors.includes(`translation selection: canonical spec-generated selection must reject ja-JP/${group}`))
    }
  } finally {
    fs.rmSync(directory, {recursive: true, force: true})
  }
})

test('publish-capable top-level workflows share the durable dev queue', () => {
  const fetch = yaml.load(fs.readFileSync('.github/workflows/fetch-docs.yml', 'utf8'))
  const recovery = yaml.load(fs.readFileSync('.github/workflows/recover-translation.yml', 'utf8'))
  const translation = yaml.load(fs.readFileSync('.github/workflows/translate-codex.yml', 'utf8'))
  const tooling = yaml.load(fs.readFileSync('.github/workflows/sync-master-tooling-to-dev.yml', 'utf8'))
  assert.deepEqual(fetch.concurrency, {group: 'docs-production-dev', queue: 'max'})
  assert.deepEqual(tooling.concurrency, {group: 'docs-production-dev', queue: 'max'})
  assert.deepEqual(recovery.concurrency, {
    group: "${{ format('translation-recovery-readonly-{0}', github.run_id) }}",
    queue: 'max',
  })
  assert.equal(translation.concurrency.queue, 'max')
  assert.equal(
    translation.concurrency.group,
    "${{ format('translation-readonly-{0}', github.run_id) }}",
  )
  const publisher = yaml.load(fs.readFileSync('.github/workflows/publish-translation.yml', 'utf8'))
  assert.deepEqual(publisher.concurrency, {group: 'docs-production-dev', queue: 'max'})
})

test('Japanese publisher pending validation stays bound to publish-enabled Translation durable queue ownership', () => {
  const sha = 'a'.repeat(40)
  const selection = buildTranslationPublicationSelection({
    repository: 'zilliztech/zdoc',
    runId: 1,
    runAttempt: 1,
    publish: true,
    runTranslations: true,
    handoff: {
      schemaVersion: 3,
      locale: 'ja-JP',
      group: 'python',
      toolingSha: sha,
      targetBranch: 'dev',
      targetBaselineSha: sha,
      units: [{
        target: 'ja-JP',
        group: 'python',
        sourceGroup: 'python',
        sourceBaselineSha: sha,
        sourceCheckpointSha: sha,
        targetBaselineSha: sha,
        publicationOrder: 0,
        reconciliationPlanArtifact: 'translation-reconciliation-plan-ja-JP-python',
        reconciliationPlanSha256: `sha256:${'b'.repeat(64)}`,
        reconciliationPolicyId: 'translation-reconciliation-v1',
        reconciliationOperationCount: 0,
      }],
    },
  })
  assert.deepEqual(selection.units[0].validationCommands, [
    'node scripts/translation/validate-group.js --target ja-JP --group python --allow-pending',
  ])

  const workflow = yaml.load(fs.readFileSync('.github/workflows/translate-codex.yml', 'utf8'))
  assert.deepEqual(workflow.concurrency, {
    group: "${{ format('translation-readonly-{0}', github.run_id) }}",
    queue: 'max',
  })
  const selectionStep = workflow.jobs.prepare.steps.find(step => step.id === 'publication_selection')
  const writer = workflow.jobs.publish_ready
  const writerPublish = writer.steps.find(step => step.id === 'publish')
  const writerCheckout = writer.steps.find(step => step.uses === 'actions/checkout@v5')
  assert.equal(selectionStep.env.PUBLISH_ENABLED, '${{ inputs.publish }}')
  assert.match(selectionStep.run, /--publish "\$PUBLISH_ENABLED"/)
  assert.equal(writerCheckout.with['persist-credentials'], '${{ inputs.publish }}')
  assert.equal(writerPublish.env.PUBLISH, '${{ inputs.publish }}')
})

test('operator recovery grants the reusable Translation writer permission ceiling', () => {
  const sourceDirectory = path.join(process.cwd(), '.github/workflows')
  const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'translation-recovery-permissions-policy-'))
  try {
    fs.cpSync(sourceDirectory, directory, {recursive: true})
    const file = path.join(directory, 'recover-translation.yml')
    const source = fs.readFileSync(file, 'utf8')
    const mutated = source.replace('  contents: write', '  contents: read')
    assert.notEqual(mutated, source)
    fs.writeFileSync(file, mutated)
    assert.ok(validateWorkflowPolicies(directory).includes('recover-translation.yml: caller must grant contents: write so publish_ready can publish'))
  } finally {
    fs.rmSync(directory, {recursive: true, force: true})
  }
})

test('operator recovery keeps preparation read-only while granting only the reusable call its writer ceiling', () => {
  const workflow = yaml.load(fs.readFileSync('.github/workflows/recover-translation.yml', 'utf8'))
  assert.deepEqual(workflow.jobs.prepare_recovery.permissions, {actions: 'read', contents: 'read'})
  // actions:write is required statically by the callee: translate-codex's
  // dispatch_publication job declares it for the standalone short-lock
  // publisher, and GitHub validates callee job permissions against the
  // caller's grant before any `if:` is evaluated. The job still skips at
  // runtime under production_queue_owned=true.
  assert.deepEqual(workflow.jobs.run_translation.permissions, {actions: 'write', contents: 'write'})
})

test('reusable workflows never reacquire the production dev queue', () => {
  for (const file of fs.readdirSync('.github/workflows').filter(name => name.startsWith('_') && /\.ya?ml$/.test(name))) {
    const workflow = yaml.load(fs.readFileSync(path.join('.github/workflows', file), 'utf8'))
    assert.notEqual(workflow?.concurrency?.group, 'docs-production-dev', file)
  }
})

test('the marker delivery workflow stays dispatch-only, PAT-isolated and fail-closed', () => {
  const sourceDirectory = path.join(process.cwd(), '.github/workflows')
  const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'marker-delivery-policy-'))
  const mutations = [
    {
      mutate: source => source.replace(/\n  workflow_dispatch:\n(?:    .+\n)+/, '\n  schedule:\n    - cron: "0 6 * * *"\n'),
      expected: 'shared-docs-deliver-marker-pr.yml: marker delivery must be dispatch-only: no schedule, push, pull_request or issue trigger may deliver upstream',
    },
    {
      mutate: source => source.replace('            echo \'::error::UPSTREAM_MARKER_PAT is not configured; the approved marker cannot be delivered (fail closed, nothing was pushed)\'\n            exit 1\n', '            echo \'::error::UPSTREAM_MARKER_PAT is not configured; the approved marker cannot be delivered (fail closed, nothing was pushed)\'\n            exit 0\n'),
      expected: 'shared-docs-deliver-marker-pr.yml: marker delivery delivery must fail closed with no PAT before any branch, push or PR',
    },
    {
      mutate: source => source.replace('          GH_TOKEN: ${{ secrets.UPSTREAM_MARKER_PAT }}\n          UPSTREAM_MARKER_PAT: ${{ secrets.UPSTREAM_MARKER_PAT }}', '          GH_TOKEN: ${{ github.token }}\n          UPSTREAM_MARKER_PAT: ${{ secrets.UPSTREAM_MARKER_PAT }}'),
      expected: 'shared-docs-deliver-marker-pr.yml: marker delivery only the deliver step may receive UPSTREAM_MARKER_PAT (as GH_TOKEN for the upstream gh call)',
    },
    {
      mutate: source => source.replace('  group: shared-docs-marker-delivery-${{ inputs.group }}', '  group: docs-production-dev'),
      expected: 'shared-docs-deliver-marker-pr.yml: only production dev queue owners may use docs-production-dev',
    },
  ]
  try {
    for (const {mutate, expected} of mutations) {
      fs.cpSync(sourceDirectory, directory, {recursive: true})
      const file = path.join(directory, 'shared-docs-deliver-marker-pr.yml')
      const source = fs.readFileSync(file, 'utf8')
      const mutated = mutate(source)
      assert.notEqual(mutated, source, `mutation must change the workflow: ${expected}`)
      fs.writeFileSync(file, mutated)
      assert.ok(validateWorkflowPolicies(directory).includes(expected))
      fs.rmSync(directory, {recursive: true, force: true})
      fs.mkdirSync(directory, {recursive: true})
    }
  } finally {
    fs.rmSync(directory, {recursive: true, force: true})
  }
})

test('the adjudication apply job dispatches the marker delivery workflow with repository-token-only inputs', () => {
  const sourceDirectory = path.join(process.cwd(), '.github/workflows')
  const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'marker-dispatch-policy-'))
  try {
    // The caller must grant the reusable apply job its actions: write ceiling.
    const caller = yaml.load(fs.readFileSync('.github/workflows/shared-docs-proposals-adjudicate.yml', 'utf8'))
    assert.equal(caller.jobs.adjudicate.permissions.actions, 'write')
    // A mutated dispatch that smuggles an extra input (e.g. a branch or PR number) fails policy.
    fs.cpSync(sourceDirectory, directory, {recursive: true})
    const file = path.join(directory, '_shared-docs-adjudicate-apply.yml')
    const source = fs.readFileSync(file, 'utf8')
    const mutated = source.replace('            -f request_id="marker-$COMMENT_ID"', '            -f request_id="marker-$COMMENT_ID" \\\n            -f decision_id="forged"')
    assert.notEqual(mutated, source)
    fs.writeFileSync(file, mutated)
    assert.ok(validateWorkflowPolicies(directory).includes('_shared-docs-adjudicate-apply.yml: marker dispatch must dispatch the delivery workflow for the exact branch with only group/flag/request inputs'))
  } finally {
    fs.rmSync(directory, {recursive: true, force: true})
  }
})

test('workflow policy rejects durable production dev queue regressions', () => {
  const sourceDirectory = path.join(process.cwd(), '.github/workflows')
  const fixtures = [
    {
      file: 'fetch-docs.yml',
      mutate: source => source.replace('  queue: max', '  cancel-in-progress: false'),
      expected: 'fetch-docs.yml: production dev queue owner must use group docs-production-dev with queue: max',
    },
    {
      file: '_verify-docs.yml',
      mutate: source => `concurrency:\n  group: docs-production-dev\n  queue: max\n\n${source}`,
      expected: '_verify-docs.yml: reusable workflow must not reacquire docs-production-dev',
    },
    {
      file: '_verify-docs.yml',
      mutate: source => `concurrency: docs-production-dev\n\n${source}`,
      expected: '_verify-docs.yml: reusable workflow must not reacquire docs-production-dev',
    },
    {
      file: '_verify-docs.yml',
      mutate: source => `concurrency:\n  group: DOCS-PRODUCTION-DEV\n  queue: max\n\n${source}`,
      expected: '_verify-docs.yml: reusable workflow must not reacquire docs-production-dev',
    },
    {
      file: '_verify-docs.yml',
      mutate: source => `concurrency: DOCS-PRODUCTION-DEV\n\n${source}`,
      expected: '_verify-docs.yml: reusable workflow must not reacquire docs-production-dev',
    },
    {
      file: '_verify-docs.yml',
      mutate: source => `concurrency: external-link-watchdog-docs-production-dev-metrics\n\n${source}`,
      allowed: true,
      unexpected: '_verify-docs.yml: reusable workflow must not reacquire docs-production-dev',
    },
    {
      file: '_verify-docs.yml',
      mutate: source => source.replace(
        '  verify:\n    runs-on: ubuntu-latest',
        '  verify:\n    concurrency:\n      group: docs-production-dev\n      queue: max\n    runs-on: ubuntu-latest',
      ),
      expected: '_verify-docs.yml: reusable workflow must not reacquire docs-production-dev',
    },
    {
      file: '_verify-docs.yml',
      mutate: source => source.replace(
        '  verify:\n    runs-on: ubuntu-latest',
        '  verify:\n    concurrency:\n      group: DOCS-PRODUCTION-DEV\n      queue: max\n    runs-on: ubuntu-latest',
      ),
      expected: '_verify-docs.yml: reusable workflow must not reacquire docs-production-dev',
    },
    {
      file: '_verify-docs.yml',
      mutate: source => source.replace(
        '  verify:\n    runs-on: ubuntu-latest',
        "  verify:\n    concurrency:\n      group: ${{ inputs.target_branch == 'dev' && 'docs-production-dev' || 'verify-readonly' }}\n      queue: max\n    runs-on: ubuntu-latest",
      ),
      expected: '_verify-docs.yml: reusable workflow must not reacquire docs-production-dev',
    },
    {
      file: '_verify-docs.yml',
      mutate: source => source.replace(
        '  verify:\n    runs-on: ubuntu-latest',
        '  verify:\n    concurrency: DOCS-PRODUCTION-DEV\n    runs-on: ubuntu-latest',
      ),
      expected: '_verify-docs.yml: reusable workflow must not reacquire docs-production-dev',
    },
    {
      file: '_verify-docs.yml',
      mutate: source => source.replace(
        '  verify:\n    runs-on: ubuntu-latest',
        "  verify:\n    concurrency: ${{ inputs.target_branch == 'dev' && 'DOCS-PRODUCTION-DEV' || 'verify-readonly' }}\n    runs-on: ubuntu-latest",
      ),
      expected: '_verify-docs.yml: reusable workflow must not reacquire docs-production-dev',
    },
    {
      file: '_verify-docs.yml',
      mutate: source => source.replace(
        '  verify:\n    runs-on: ubuntu-latest',
        '  verify:\n    concurrency: ${{ inputs.target_branch == "dev" && "DOCS-PRODUCTION-DEV" || "verify-readonly" }}\n    runs-on: ubuntu-latest',
      ),
      expected: '_verify-docs.yml: reusable workflow must not reacquire docs-production-dev',
    },
    {
      file: '_verify-docs.yml',
      mutate: source => source.replace(
        '  verify:\n    runs-on: ubuntu-latest',
        '  verify:\n    concurrency: docs-production-dev\n    runs-on: ubuntu-latest',
      ),
      expected: '_verify-docs.yml: reusable workflow must not reacquire docs-production-dev',
    },
    {
      file: '_verify-docs.yml',
      mutate: source => source.replace(
        '  verify:\n    runs-on: ubuntu-latest',
        "  verify:\n    concurrency: ${{ inputs.target_branch == 'dev' && 'docs-production-dev' || 'verify-readonly' }}\n    runs-on: ubuntu-latest",
      ),
      expected: '_verify-docs.yml: reusable workflow must not reacquire docs-production-dev',
    },
    {
      file: 'fetch-docs.yml',
      mutate: source => source.replace(
        'concurrency:\n  group: docs-production-dev\n  queue: max',
        'concurrency: docs-production-dev',
      ),
      expected: 'fetch-docs.yml: production dev queue owner must use group docs-production-dev with queue: max',
    },
    {
      file: 'fetch-docs.yml',
      mutate: source => source.replace(
        '  prepare:\n    runs-on: ubuntu-latest',
        '  prepare:\n    concurrency:\n      group: docs-production-dev\n      queue: max\n    runs-on: ubuntu-latest',
      ),
      expected: 'fetch-docs.yml: job-level concurrency must not reacquire docs-production-dev',
    },
    {
      file: 'fetch-docs.yml',
      mutate: source => source.replace(
        '  prepare:\n    runs-on: ubuntu-latest',
        '  prepare:\n    concurrency: DOCS-PRODUCTION-DEV\n    runs-on: ubuntu-latest',
      ),
      expected: 'fetch-docs.yml: job-level concurrency must not reacquire docs-production-dev',
    },
    {
      file: 'fetch-docs.yml',
      mutate: source => source.replace(
        '  prepare:\n    runs-on: ubuntu-latest',
        '  prepare:\n    concurrency: docs-production-dev\n    runs-on: ubuntu-latest',
      ),
      expected: 'fetch-docs.yml: job-level concurrency must not reacquire docs-production-dev',
    },
    {
      file: 'translate-codex.yml',
      mutate: source => source.replace(
        "  group: ${{ format('translation-readonly-{0}', github.run_id) }}",
        '  group: docs-production-dev',
      ),
      expected: 'translate-codex.yml: producer must always run in a unique translation-readonly concurrency group outside the production queue',
    },
    {
      file: 'publish-translation.yml',
      mutate: source => source.replace('  queue: max', '  cancel-in-progress: false'),
      expected: 'publish-translation.yml: production dev queue owner must use group docs-production-dev with queue: max',
    },
    {
      file: '_queue-bypass.yaml',
      sourceFile: '_verify-docs.yml',
      mutate: source => `concurrency: docs-production-dev\n\n${source}`,
      expected: '_queue-bypass.yaml: reusable workflow must not reacquire docs-production-dev',
    },
  ]

  for (const fixture of fixtures) {
    const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'production-dev-queue-policy-'))
    try {
      fs.cpSync(sourceDirectory, directory, {recursive: true})
      const file = path.join(directory, fixture.file)
      const source = fs.readFileSync(path.join(directory, fixture.sourceFile || fixture.file), 'utf8')
      const mutated = fixture.mutate(source)
      assert.notEqual(mutated, source, `${fixture.file} mutation must change source`)
      fs.writeFileSync(file, mutated)
      const errors = validateWorkflowPolicies(directory)
      if (fixture.allowed) assert.ok(!errors.includes(fixture.unexpected), fixture.unexpected)
      else assert.ok(errors.includes(fixture.expected), fixture.expected)
    } finally {
      fs.rmSync(directory, {recursive: true, force: true})
    }
  }
})

test('workflow policy rejects action majors that still target the deprecated Node 20 runtime', () => {
  const sourceDirectory = path.join(process.cwd(), '.github/workflows')
  const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'node-action-runtime-policy-'))
  const upgrades = [
    ['actions/checkout@v4', 'actions/checkout@v5'],
    ['actions/setup-node@v4', 'actions/setup-node@v5'],
    ['pnpm/action-setup@v4', 'pnpm/action-setup@v5'],
    ['actions/upload-artifact@v4', 'actions/upload-artifact@v6'],
    ['actions/download-artifact@v4', 'actions/download-artifact@v7'],
    ['actions/cache/restore@v4', 'actions/cache/restore@v5'],
    ['actions/cache/save@v4', 'actions/cache/save@v5'],
  ]
  try {
    fs.cpSync(sourceDirectory, directory, {recursive: true})
    for (const file of fs.readdirSync(directory).filter(name => name.endsWith('.yml'))) {
      const filePath = path.join(directory, file)
      let source = fs.readFileSync(filePath, 'utf8')
      for (const [oldReference, newReference] of upgrades) {
        source = source.replaceAll(oldReference, newReference)
      }
      fs.writeFileSync(filePath, source)
    }
    const file = path.join(directory, 'fetch-docs.yml')
    const source = fs.readFileSync(file, 'utf8')
    assert.ok(source.includes('actions/checkout@v5'))
    fs.writeFileSync(file, source.replace('actions/checkout@v5', 'actions/checkout@v4'))
    assert.ok(validateWorkflowPolicies(directory).includes(
      'fetch-docs.yml: actions/checkout@v4 uses the deprecated Node 20 action runtime; require @v5 or newer',
    ))
  } finally {
    fs.rmSync(directory, {recursive: true, force: true})
  }
})

test('English production defaults to no translation or site build work', () => {
  const source = fs.readFileSync('.github/workflows/fetch-docs.yml', 'utf8')
  const workflow = yaml.load(source)
  assert.equal(workflow.on.workflow_dispatch.inputs.run_translations, undefined)
  assert.equal(workflow.jobs.prepare.outputs.run_translations, undefined)
  const paidJobs = Object.entries(workflow.jobs).filter(([, job]) => job?.secrets?.TRANSLATION_AGENT_API_KEY)
  assert.deepEqual(paidJobs.map(([name]) => name), [])
  assert.doesNotMatch(source, /needs\.prepare\.outputs\.run_translations != 'true'[\s\S]{0,200}(?:build:en|build:zh-CN)/)
})

test('docs ingestion watchdog is read-only and preserves evaluator failures after alerting', () => {
  const file = '.github/workflows/docs-ingestion-watchdog.yml'
  const source = fs.readFileSync(file, 'utf8')
  const workflow = yaml.load(source)
  assert.deepEqual(workflow.permissions, { actions: 'read', contents: 'read' })
  assert.match(source, /node scripts\/docs-workflow\/docs-ingestion-watchdog\.js[\s\S]*--repository "\$GITHUB_REPOSITORY"[\s\S]*--output tmp\/docs-ingestion-watchdog\.json/)
  assert.match(source, /continue-on-error: true[\s\S]*docs-ingestion-watchdog\.js/)
  assert.match(source, /if-no-files-found: error/)
  assert.match(source, /report-card create[\s\S]*report-card note --file[\s\S]*report-card finish/)
  assert.match(source, /report-card finish[\s\S]*--message-id "\$CARD_ID"/)
  assert.match(source, /if \[ "\$WATCHDOG_OUTCOME" != "success" \][\s\S]*exit 1/)
  assert.doesNotMatch(source, /git push|workflow_dispatches|gh workflow run|fetch-lark-docs|deploy|contents: write|actions: write/)
})

test('workflow policy rejects writable or non-failing docs ingestion watchdog mutations', () => {
  const sourceDirectory = path.join(process.cwd(), '.github/workflows')
  const original = fs.readFileSync(path.join(sourceDirectory, 'docs-ingestion-watchdog.yml'), 'utf8')
  const cases = [
    original.replace('contents: read', 'contents: write'),
    original.replace('exit 1', 'echo ignored'),
    `${original}\n# forbidden mutation\n# git push origin HEAD:dev\n`,
  ]
  for (const source of cases) {
    const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'watchdog-policy-'))
    try {
      fs.cpSync(sourceDirectory, directory, { recursive: true })
      fs.writeFileSync(path.join(directory, 'docs-ingestion-watchdog.yml'), source)
      assert.ok(validateWorkflowPolicies(directory).some(error => error.startsWith('docs-ingestion-watchdog.yml:')))
    } finally {
      fs.rmSync(directory, { recursive: true, force: true })
    }
  }
})

test('workflow policy rejects external link watchdog boundary regressions', () => {
  const sourceDirectory = path.join(process.cwd(), '.github/workflows')
  const original = fs.readFileSync(path.join(sourceDirectory, 'external-link-watchdog.yml'), 'utf8')
  const retiredExternalScanner = ['check', '404'].join('-')
  const cases = [
    {
      label: 'pull request trigger',
      mutate: source => source.replace('  workflow_dispatch:\n', '  workflow_dispatch:\n  pull_request:\n'),
      expected: 'external-link-watchdog.yml: watchdog triggers must be the daily schedule and manual dispatch only',
    },
    {
      label: 'retired scanner command',
      mutate: source => source.replace(
        'pnpm docs-tooling check-links --site en --output tmp/external-link-watchdog/en.md',
        `node scripts/${retiredExternalScanner}.js`,
      ),
      expected: 'external-link-watchdog.yml: watchdog must use the canonical rendered-site checker and no retired scanner',
    },
    {
      label: 'stateful cache',
      mutate: source => source.replace(
        '      - uses: pnpm/action-setup@v5',
        '      - uses: actions/cache@v5\n        with:\n          path: tmp/cache\n          key: external-links\n\n      - uses: pnpm/action-setup@v5',
      ),
      expected: 'external-link-watchdog.yml: watchdog must not cache or suppress external-link observations',
    },
    {
      label: 'cancel in progress',
      mutate: source => source.replace('  cancel-in-progress: false', '  cancel-in-progress: true'),
      expected: 'external-link-watchdog.yml: watchdog concurrency must serialize scans without cancellation',
    },
    {
      label: 'expiry-only report card',
      mutate: source => source.replace(
        '      - name: Create documentation site report card',
        "      - name: Create documentation site report card\n        if: ${{ steps.scan.outputs.expired_count != '0' }}",
      ),
      expected: 'external-link-watchdog.yml: report card must run after every successful scan',
    },
    {
      label: 'old report title',
      mutate: source => source.replace('Documentation Site Change & Link Health Report', 'External Link Watchdog'),
      expected: 'external-link-watchdog.yml: report card must use the approved title',
    },
    {
      label: 'constant failure presentation',
      mutate: source => source.replace('--status "$CARD_STATUS"', '--status fail'),
      expected: 'external-link-watchdog.yml: report card presentation must derive from confirmed expiry',
    },
    {
      label: 'report before artifact',
      mutate: source => {
        const uploadStart = source.indexOf('      - name: Upload external link report')
        const noteStart = source.indexOf('      - name: Build documentation site change and link health note')
        const uploadBlock = source.slice(uploadStart, noteStart)
        const withoutUpload = source.slice(0, uploadStart) + source.slice(noteStart)
        const createStart = withoutUpload.indexOf('      - name: Create documentation site report card')
        return withoutUpload.slice(0, createStart) + uploadBlock + withoutUpload.slice(createStart)
      },
      expected: 'external-link-watchdog.yml: complete report upload must precede Feishu reporting',
    },
    {
      label: 'non-failing scan',
      mutate: source => source.replace(
        '        id: scan\n        env:',
        '        id: scan\n        continue-on-error: true\n        env:',
      ),
      expected: 'external-link-watchdog.yml: rendered-site scan must fail closed on checker errors',
    },
  ]

  for (const fixture of cases) {
    const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'external-link-watchdog-policy-'))
    try {
      fs.cpSync(sourceDirectory, directory, {recursive: true})
      const mutated = fixture.mutate(original)
      assert.notEqual(mutated, original, `${fixture.label} mutation must change source`)
      fs.writeFileSync(path.join(directory, 'external-link-watchdog.yml'), mutated)
      assert.ok(validateWorkflowPolicies(directory).includes(fixture.expected), fixture.expected)
    } finally {
      fs.rmSync(directory, {recursive: true, force: true})
    }
  }
})

test('translation workflows declare immutable target identity and exact target validation', () => {
  for (const file of ['_prepare-translation-batches.yml', '_translate-content-group.yml']) {
    const workflow = yaml.load(fs.readFileSync(path.join('.github/workflows', file), 'utf8'))
    const inputs = workflow.on.workflow_call.inputs
    for (const input of ['target', 'tooling_sha', 'source_baseline_sha', 'source_checkpoint_sha']) {
      assert.equal(inputs[input]?.required, true, `${file} must require ${input}`)
    }
  }
  const compatibility = yaml.load(fs.readFileSync('.github/workflows/translate-codex.yml', 'utf8'))
  assert.equal(compatibility.on.workflow_dispatch.inputs.handoff_json?.required, true)
  for (const input of ['locale', 'group', 'tooling_sha', 'source_shas_json', 'target_branch']) assert.equal(compatibility.on.workflow_dispatch.inputs[input], undefined)
  assert.equal(compatibility.on.workflow_dispatch.inputs.publish.default, false)
  assert.deepEqual(compatibility.concurrency, {
    group: "${{ format('translation-readonly-{0}', github.run_id) }}",
    queue: 'max',
  })
  const compatibilitySource = fs.readFileSync('.github/workflows/translate-codex.yml', 'utf8')
  assert.match(compatibilitySource, /strategy:[\s\S]*matrix: \$\{\{ fromJSON\(needs\.prepare\.outputs\.sdk_producer_matrix\) \}\}/)
  assert.match(compatibilitySource, /publish_ready:[\s\S]*publication-coordinator\.js[\s\S]*aggregate:/)
  assert.doesNotMatch(compatibilitySource, /^  publish_(?:ja|zh)_|^  reconcile_(?:localization_inventory|reference_state|published_state):/m)
  assert.doesNotMatch(compatibilitySource, /zh-CN-tools|tools-translations\.json/)
  const source = fs.readFileSync('.github/workflows/_translate-content-group.yml', 'utf8')
  assert.match(source, /validate-group\.js --target "\$TRANSLATION_TARGET" --group "\$GROUP"/)
  assert.doesNotMatch(source, /validate-reference --site zh-CN|pnpm run build:(?:en|zh-CN)/)
  assert.match(source, /prepare-reconciliation-plan\.js[\s\S]*--target "\$TRANSLATION_TARGET"[\s\S]*apply-reconciliation-plan\.js/)
  // Target-side translation state must stay on the target baseline: restoring
  // it to the source checkpoint rewinds other groups' published translations
  // that the baseline manifest records, and the Reference rebuild rejects it.
  assert.match(source, /restore-generated-state\.sh --exact --ref "\$SOURCE_CHECKPOINT_SHA" --except "\$restore_except"/)
  assert.match(source, /diff -r "\$GITHUB_WORKSPACE\/\$parity_root" "\$BASELINE_DIR\/\$parity_root"/)
  const batches = fs.readFileSync('.github/workflows/_prepare-translation-batches.yml', 'utf8')
  assert.match(batches, /restore-generated-state\.sh --exact --ref "\$SOURCE_CHECKPOINT_SHA" --except "\$restore_except"/)
  assert.match(batches, /diff -r "\$GITHUB_WORKSPACE\/\$parity_root" "\$target_baseline_dir\/\$parity_root"/)
  for (const name of [
    'ZDOC_PROVENANCE_CANDIDATE_TARGET',
    'ZDOC_PROVENANCE_CANDIDATE_TOOLING_SHA',
    'ZDOC_PROVENANCE_CANDIDATE_SOURCE_SHA',
  ]) {
    assert.equal(
      yaml.load(source).jobs.translate.steps.find(step => step.name === 'Validate unbatched translated group').env[name],
      name.endsWith('TARGET') ? '${{ inputs.target }}' : name.endsWith('TOOLING_SHA') ? '${{ inputs.tooling_sha }}' : '${{ inputs.source_checkpoint_sha }}',
    )
  }

})

test('candidate provenance authorization is absent from Docker and general site validation builds', () => {
  for (const file of ['deploy/en/Dockerfile', 'deploy/zh-CN/Dockerfile', '.github/workflows/site-validation.yml']) {
    const source = fs.readFileSync(file, 'utf8')
    assert.doesNotMatch(source, /ZDOC_PROVENANCE_CANDIDATE_/u, `${file} must retain strict tracked-input provenance`)
  }
})

test('Fetch English builds authorize generated Japanese localization inputs against immutable identities', () => {
  const source = fs.readFileSync('.github/workflows/_fetch-content-group.yml', 'utf8')
  const workflow = yaml.load(source)
  const build = workflow.jobs.produce.steps.find(step => step.name === 'Validate and build generated docs')

  assert.equal(build.env.ZDOC_PROVENANCE_CANDIDATE_TARGET, "${{ inputs.site == 'en' && 'ja-JP' || '' }}")
  assert.equal(build.env.ZDOC_PROVENANCE_CANDIDATE_TOOLING_SHA, "${{ inputs.site == 'en' && inputs.master_sha || '' }}")
  assert.equal(build.env.ZDOC_PROVENANCE_CANDIDATE_SOURCE_SHA, "${{ inputs.site == 'en' && inputs.dev_baseline_sha || '' }}")
  assert.match(build.run, /pnpm run build:\$SITE/u)
})

test('site classifier checks out only the shallow contract tree and fetches a missing comparison base by exact SHA', () => {
  const workflow = yaml.load(fs.readFileSync('.github/workflows/site-validation.yml', 'utf8'))
  const steps = workflow.jobs.classify.steps
  const checkout = steps.find(step => step.name === 'Check out candidate')
  const comparison = steps.find(step => step.name === 'Fetch comparison base')

  assert.equal(checkout.uses, 'actions/checkout@v5')
  assert.equal(checkout.with['fetch-depth'], 2)
  assert.equal(checkout.with['sparse-checkout'], 'deploy/contracts')
  assert.equal(comparison.if, "${{ github.event_name != 'workflow_dispatch' || inputs.site == 'auto' || (inputs.site == 'all' && inputs.base_sha != '') }}")
  assert.equal(comparison.env.BASE_SHA, '${{ inputs.base_sha || github.event.pull_request.base.sha || github.event.before || github.sha }}')
  assert.equal(comparison.env.PR_HEAD_SHA, '${{ github.event.pull_request.head.sha }}')
  assert.match(comparison.run, /git cat-file -e "\$base_sha\^\{commit\}"/)
  assert.match(comparison.run, /git fetch --no-tags --filter=blob:none --depth=1 origin -- "\$base_sha"/)
})

test('site classifier disables package-manager caching when pnpm is not installed', () => {
  const workflow = yaml.load(fs.readFileSync('.github/workflows/site-validation.yml', 'utf8'))
  const setupNode = workflow.jobs.classify.steps.find(step => step.name === 'Set up Node.js')

  assert.equal(setupNode.uses, 'actions/setup-node@v5')
  assert.equal(setupNode.with['package-manager-cache'], false)
})

test('workflow policy rejects classifier checkout regressions that restore whole-repository fetches', () => {
  const sourceDirectory = path.join(process.cwd(), '.github/workflows')
  const cases = [
    ['fetch-depth: 2', 'fetch-depth: 0'],
    ['sparse-checkout: deploy/contracts', 'sparse-checkout: .'],
    ['git fetch --no-tags --filter=blob:none --depth=1 origin -- "$base_sha"', 'git fetch origin "$base_sha"'],
  ]
  for (const [from, to] of cases) {
    const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'site-classifier-fetch-policy-'))
    try {
      fs.cpSync(sourceDirectory, directory, {recursive: true})
      const file = path.join(directory, 'site-validation.yml')
      const source = fs.readFileSync(file, 'utf8')
      assert.ok(source.includes(from), `site-validation.yml must contain ${from}`)
      fs.writeFileSync(file, source.replace(from, to))
      assert.ok(validateWorkflowPolicies(directory).includes('site-validation.yml: classifier must use a shallow sparse checkout and exact comparison-base fetch'))
    } finally {
      fs.rmSync(directory, {recursive: true, force: true})
    }
  }
})

test('master tooling sync keeps the full commit graph without downloading historical blobs', () => {
  const workflow = yaml.load(fs.readFileSync('.github/workflows/sync-master-tooling-to-dev.yml', 'utf8'))
  const checkout = workflow.jobs.sync.steps.find(step => step.name === 'Check out workflow tooling')

  assert.equal(checkout.uses, 'actions/checkout@v5')
  assert.equal(checkout.with.ref, '${{ github.sha }}')
  assert.equal(checkout.with['fetch-depth'], 0)
  assert.equal(checkout.with.filter, 'blob:none')
})

test('Chinese Reference validation retains full history on build_zh_cn and reuses it in focused coverage', () => {
  const workflow = yaml.load(fs.readFileSync('.github/workflows/site-validation.yml', 'utf8'))
  const buildSteps = workflow.jobs.build_zh_cn.steps
  const checkout = buildSteps.find(step => step.uses === 'actions/checkout@v5')
  const sourceFetch = buildSteps.find(step => step.name === 'Fetch immutable Reference source commit')

  assert.equal(checkout.with.ref, '${{ needs.classify.outputs.source_sha }}')
  assert.equal(checkout.with['fetch-depth'], 0)
  assert.equal(sourceFetch, undefined)
  assert.deepEqual(workflow.jobs.reference_coverage.needs, ['classify', 'build_zh_cn'])
  assert.equal(workflow.jobs.reference_coverage.env.ZH_CN_RESULT, '${{ needs.build_zh_cn.result }}')
})

test('English site build retains full history and validates Reference before building', () => {
  const workflow = yaml.load(fs.readFileSync('.github/workflows/site-validation.yml', 'utf8'))
  const steps = workflow.jobs.build_en.steps
  const checkout = steps.find(step => step.uses === 'actions/checkout@v5')
  const sourceFetch = steps.find(step => step.name === 'Fetch immutable Reference source commit')
  const runs = steps.map(step => String(step.run || '')).filter(Boolean)

  assert.equal(checkout.with.ref, '${{ needs.classify.outputs.source_sha }}')
  assert.equal(checkout.with['fetch-depth'], 0)
  assert.equal(sourceFetch, undefined)
  assert.ok(runs.indexOf('pnpm docs-tooling validate-reference --site en') < runs.indexOf('pnpm build:en'))
})

test('workflow policy rejects dropping English Reference validation before the build', () => {
  const sourceDirectory = path.join(process.cwd(), '.github/workflows')
  const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'reference-en-validation-policy-'))
  try {
    fs.cpSync(sourceDirectory, directory, {recursive: true})
    const file = path.join(directory, 'site-validation.yml')
    const source = fs.readFileSync(file, 'utf8')
    const jobStart = source.indexOf('\n  build_en:') + 1
    const jobEnd = source.indexOf('\n  build_zh_cn:', jobStart)
    assert.ok(jobStart >= 0 && jobEnd > jobStart)
    const job = source.slice(jobStart, jobEnd)
    assert.match(job, /pnpm docs-tooling validate-reference --site en/)
    fs.writeFileSync(file, `${source.slice(0, jobStart)}${job.replace('validate-reference --site en', 'validate-reference --site zh-CN')}${source.slice(jobEnd)}`)
    assert.ok(validateWorkflowPolicies(directory).includes(
      'site-validation.yml: English Reference validation must run before the English build',
    ))
  } finally {
    fs.rmSync(directory, {recursive: true, force: true})
  }
})

test('workflow policy rejects shallow Chinese Reference validation history', () => {
  const sourceDirectory = path.join(process.cwd(), '.github/workflows')
  const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'reference-history-policy-'))
  try {
    fs.cpSync(sourceDirectory, directory, {recursive: true})
    const file = path.join(directory, 'site-validation.yml')
    const source = fs.readFileSync(file, 'utf8')
    const jobStart = source.indexOf('\n  build_zh_cn:') + 1
    const jobEnd = source.indexOf('\n  reference_coverage:', jobStart)
    assert.ok(jobStart >= 0 && jobEnd > jobStart)
    const job = source.slice(jobStart, jobEnd)
    assert.match(job, /fetch-depth: 0/)
    fs.writeFileSync(file, `${source.slice(0, jobStart)}${job.replace('fetch-depth: 0', 'fetch-depth: 1')}${source.slice(jobEnd)}`)
    assert.ok(validateWorkflowPolicies(directory).includes(
      'site-validation.yml: build_zh_cn must retain full history for per-record Reference source checkpoints',
    ))
  } finally {
    fs.rmSync(directory, {recursive: true, force: true})
  }
})

test('source publication workflows require site-owned publish-group contracts', () => {
  for (const file of ['_fetch-content-group.yml', '_fetch-guides-sources.yml', '_assemble-guides.yml']) {
    const source = fs.readFileSync(path.join('.github/workflows', file), 'utf8')
    const workflow = yaml.load(source)
    assert.equal(workflow.on.workflow_call.inputs.site.required, true, `${file} must require site`)
    assert.match(source, /pnpm docs-tooling publish-group --site/, `${file} must use publish-group`)
    assert.doesNotMatch(source, /run-content-group\.js|config\/generated|(?:^|[\s"'])docs\/tutorials|(?:^|[\s"'])docs-byoc(?:\/|[\s"'])|(?:^|[\s"'])reference\/api/, `${file} must not use legacy publication roots`)
  }
})

test('workflow policy rejects Chinese source publication collisions with protected Tools ownership', () => {
  const sourceDirectory = path.join(process.cwd(), '.github/workflows')
  const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'tools-source-collision-'))
  try {
    fs.cpSync(sourceDirectory, directory, {recursive: true})
    const file = path.join(directory, '_fetch-content-group.yml')
    fs.appendFileSync(file, '\n# content/zh-CN/guides/tutorials/tools/forbidden.md\n')
    assert.ok(validateWorkflowPolicies(directory).includes('_fetch-content-group.yml: source publication workflow must not claim Chinese Tools protected paths'))
  } finally {
    fs.rmSync(directory, {recursive: true, force: true})
  }
})

test('workflow policy rejects Chinese Tools gates that bypass provenance or require unavailable source state', () => {
  const sourceDirectory = path.join(process.cwd(), '.github/workflows')
  const cases = [
    {
      from: 'toolsSidebarReachable',
      to: 'toolsSidebarUnchecked',
    },
    {
      // The success gate line exists in BOTH the reference_coverage and
      // tools_coverage jobs (the reference job's gate landed with #1673);
      // a first-occurrence String.replace would patch the wrong job, so
      // these two fixtures mutate only the tools_coverage section.
      from: 'run: test "$ZH_CN_RESULT" = success',
      to: 'run: true',
      section: '\n  tools_coverage:',
    },
    {
      from: 'run: test "$ZH_CN_RESULT" = success',
      to: 'run: |\n          test "$ZH_CN_RESULT" = success\n          node scripts/validate-guides-source-contract.js --site zh-CN',
      section: '\n  tools_coverage:',
    },
  ]
  for (const fixture of cases) {
    const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'site-tools-policy-'))
    try {
      fs.cpSync(sourceDirectory, directory, {recursive: true})
      const file = path.join(directory, 'site-validation.yml')
      const source = fs.readFileSync(file, 'utf8')
      assert.ok(source.includes(fixture.from), `site-validation.yml must contain ${fixture.from}`)
      const patched = fixture.section
        ? (() => {
            const start = source.indexOf(fixture.section)
            assert.ok(start !== -1, `site-validation.yml must contain ${fixture.section}`)
            return source.slice(0, start) + source.slice(start).replace(fixture.from, fixture.to)
          })()
        : source.replace(fixture.from, fixture.to)
      fs.writeFileSync(file, patched)
      assert.ok(validateWorkflowPolicies(directory).includes('site-validation.yml: Chinese Tools validation must rely on the provenance-enforced Chinese build without unavailable source-state checks'))
    } finally {
      fs.rmSync(directory, {recursive: true, force: true})
    }
  }
})

test('workflow policy rejects generated sidebar validation without an explicit site', () => {
  const sourceDirectory = path.join(process.cwd(), '.github/workflows')
  const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'sidebar-site-policy-'))
  try {
    fs.cpSync(sourceDirectory, directory, { recursive: true })
    const file = path.join(directory, '_fetch-content-group.yml')
    const source = fs.readFileSync(file, 'utf8')
    assert.ok(source.includes('node scripts/validate-generated-sidebars.js --site "$SITE"'))
    fs.writeFileSync(file, source.replace('node scripts/validate-generated-sidebars.js --site "$SITE"', 'node scripts/validate-generated-sidebars.js'))
    assert.ok(validateWorkflowPolicies(directory).includes('_fetch-content-group.yml: generated sidebar validation must declare an explicit site'))
  } finally {
    fs.rmSync(directory, { recursive: true, force: true })
  }
})

test('workflow policy requires the tooling_checks job to run every tooling-consistency check', () => {
  const sourceDirectory = path.join(process.cwd(), '.github/workflows')
  const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'tooling-checks-policy-'))
  try {
    fs.cpSync(sourceDirectory, directory, {recursive: true})
    const file = path.join(directory, 'site-validation.yml')
    const source = fs.readFileSync(file, 'utf8')
    const withoutInventoryCheck = source.replace(
      '      - run: pnpm check:localization-input-inventory\n',
      '',
    )
    assert.notEqual(withoutInventoryCheck, source)
    fs.writeFileSync(file, withoutInventoryCheck)
    assert.ok(validateWorkflowPolicies(directory).includes('site-validation.yml: tooling_checks must run every tooling-consistency check'))
  } finally {
    fs.rmSync(directory, {recursive: true, force: true})
  }
})

test('workflow policy rejects skipped, partial or non-blocking Guides checks on pull requests', t => {
  const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'guides-pr-policy-'))
  t.after(() => fs.rmSync(directory, {recursive: true, force: true}))
  fs.cpSync(path.join(process.cwd(), '.github/workflows'), directory, {recursive: true})
  const file = path.join(directory, 'site-validation.yml')
  const text = fs.readFileSync(file, 'utf8')
  for (const [scope, change] of [
    ['job', {if: "github.event_name == 'push'"}],
    ['job', {'continue-on-error': true}],
    ['step', {if: "github.event_name == 'push'"}],
    ['step', {'continue-on-error': true}],
    ['step', {run: 'node --test scripts/docs-workflow/master-tooling-sync-guides.test.js'}],
  ]) {
    const source = yaml.load(text)
    const job = source.jobs.tooling_checks
    const check = job.steps.find(step => step.run?.includes('master-tooling-sync-guides.test.js'))
    assert.ok(check)
    Object.assign(scope === 'job' ? job : check, change)
    fs.writeFileSync(file, yaml.dump(source))
    assert.ok(validateWorkflowPolicies(directory).includes(
      'site-validation.yml: tooling_checks must enforce the Guides sync and Fetch tests on pull requests',
    ), JSON.stringify({scope, change}))
  }
})

test('workflow policy requires Chinese Reference validation before the build and in focused coverage', () => {
  const sourceDirectory = path.join(process.cwd(), '.github/workflows')
  const validSource = fs.readFileSync(path.join(sourceDirectory, 'site-validation.yml'), 'utf8')
  assert.match(validSource, /pnpm docs-tooling validate-reference --site zh-CN[\s\S]*pnpm build:zh-CN/)
  const cases = [
    validSource.replace(
      '      - run: pnpm docs-tooling validate-reference --site zh-CN\n      - run: pnpm build:zh-CN',
      '      - run: pnpm build:zh-CN',
    ),
    validSource.replace(
      '      - name: Require the Reference-validated Chinese build\n        run: test "$ZH_CN_RESULT" = success',
      '      - name: Require the Reference-validated Chinese build\n        run: echo missing focused Reference validation',
    ),
  ]
  for (const mutated of cases) {
    const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'site-reference-policy-'))
    try {
      fs.cpSync(sourceDirectory, directory, {recursive: true})
      fs.writeFileSync(path.join(directory, 'site-validation.yml'), mutated)
      assert.ok(validateWorkflowPolicies(directory).includes('site-validation.yml: Chinese Reference validation must run before the Chinese build and in focused coverage'))
    } finally {
      fs.rmSync(directory, {recursive: true, force: true})
    }
  }
})





test('workflow policy rejects unsafe Guides recovery shortcuts', () => {
  const shell = fs.readFileSync('scripts/docs-workflow/recover-translation-batches.sh', 'utf8')
  const helper = fs.readFileSync('scripts/docs-workflow/recover-guides-translation.js', 'utf8')
  const cases = [
    { shell: shell.replace('recover-guides-translation.js', 'publish-checkpoint.sh'), helper, expected: 'recover-translation-batches.sh: recovery must be a strict delta-safe helper entrypoint' },
    { shell, helper: helper.replaceAll('promoteStaging', 'unsafePromotion'), expected: 'recover-guides-translation.js: must use normal fast-forward staging promotion' },
    { shell, helper: `${helper}\nexecFileSync('git', ['push', '--force', 'origin', 'HEAD:dev'])\n`, expected: 'recover-guides-translation.js: recovery must not replay batches, merge, rebase, eval, or force-push' },
  ]
  for (const fixture of cases) {
    const directory = fs.realpathSync(fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'recovery-policy-')))
    const shellPath = path.join(directory, 'recover.sh'), helperPath = path.join(directory, 'recover.js')
    fs.writeFileSync(shellPath, fixture.shell); fs.writeFileSync(helperPath, fixture.helper)
    try { assert.ok(validateWorkflowPolicies(undefined, { recoveryShellPath: shellPath, recoveryHelperPath: helperPath }).includes(fixture.expected)) }
    finally { fs.rmSync(directory, { recursive: true, force: true }) }
  }
})

test('workflow policy excludes staging namespace from push deployment triggers', () => {
  const sourceDirectory = path.join(process.cwd(), '.github/workflows')
  for (const mutate of [
    source => source.replace('  push:\n    branches:\n      - dev\n      - master', '  push:\n    branches:\n      - "**"\n      - master'),
    source => source.replace(/  push:\n    branches:\n      - dev\n      - master\n/, '  push:\n'),
    source => source.replace(/  push:\n    branches:\n      - dev\n      - master/, '  push: {}'),
  ]) {
    const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'staging-trigger-policy-'))
    try {
      fs.cpSync(sourceDirectory, directory, { recursive: true })
      const file = path.join(directory, 'site-validation.yml')
      fs.writeFileSync(file, mutate(fs.readFileSync(file, 'utf8')))
      assert.ok(validateWorkflowPolicies(directory).includes('site-validation.yml: push deployment triggers must exclude docs-translation-staging/**'))
    } finally { fs.rmSync(directory, { recursive: true, force: true }) }
  }
})

test('docs production runs only on schedules or explicit manual dispatch', () => {
  const workflowPath = path.join(process.cwd(), '.github/workflows/fetch-docs.yml')
  const triggerBlock = fs.readFileSync(workflowPath, 'utf8').split('\npermissions:')[0]
  assert.match(triggerBlock, /workflow_dispatch:/)
  assert.match(triggerBlock, /schedule:/)
  assert.doesNotMatch(triggerBlock, /\n\s+push:/)
})

test('Fetch producers stay parallel while publication and derived-state writers stay serialized', () => {
  const workflowPath = path.join(process.cwd(), '.github/workflows/fetch-docs.yml')
  const source = fs.readFileSync(workflowPath, 'utf8')
  const workflow = yaml.load(source)
  assert.deepEqual(workflow.permissions, {contents: 'read', actions: 'read'})
  assert.equal(workflow.jobs.prepare.outputs.publication_selection_artifact_name, '${{ steps.publication_selection.outputs.artifact_name }}')
  assert.equal(workflow.jobs.prepare.outputs.publication_selection_sha256, '${{ steps.publication_selection.outputs.selection_sha256 }}')
  assert.equal(workflow.jobs.prepare.outputs.initial_target_sha, '${{ steps.refs.outputs.initial_target_sha }}')
  assert.equal(workflow.jobs.prepare.outputs.selected_sdk_count, '${{ steps.sdk_groups.outputs.count }}')
  assert.match(source, /fetch-publication-selection\.js selection/)
  assert.match(source, /name: publication-selection-fetch-\$\{\{ github\.run_id \}\}-\$\{\{ github\.run_attempt \}\}/)

  for (const [jobName, unitKey] of Object.entries({produce_guides: 'source/guides-en', produce_zh_guides: 'source/guides-zh-CN'})) {
    const job = workflow.jobs[jobName]
    assert.equal(job.with.publication_selection_artifact_name, '${{ needs.prepare.outputs.publication_selection_artifact_name }}')
    assert.equal(job.with.publication_selection_sha256, '${{ needs.prepare.outputs.publication_selection_sha256 }}')
    assert.equal(job.with.publication_unit_key, unitKey)
  }
  const sdkMatrix = workflow.jobs.produce_sdk_reference
  assert.equal(sdkMatrix.name, 'produce_${{ matrix.group }}')
  assert.match(sdkMatrix.if, /needs\.prepare\.outputs\.selected_sdk_count != '0'/)
  assert.equal(sdkMatrix.strategy.matrix.group, '${{ fromJSON(needs.prepare.outputs.selected_sdk_groups) }}')
  assert.equal(sdkMatrix.with.group, '${{ matrix.group }}')
  assert.equal(sdkMatrix.with.publication_unit_key, 'source/${{ matrix.group }}')
  assert.equal(sdkMatrix.with.site, 'en')
  const restZhCN = workflow.jobs['publish_rest_zh-CN']
  assert.equal(restZhCN.name, 'publish_rest_zh-CN')
  assert.equal(restZhCN.strategy, undefined)
  assert.equal(restZhCN.with.site, 'zh-CN')
  assert.equal(restZhCN.with.group, 'rest')
  assert.equal(restZhCN.with.publication_unit_key, 'source/rest-zh-CN')
  for (const legacy of ['produce_python', 'produce_java', 'produce_node', 'produce_go', 'produce_cli', 'produce_rest']) {
    assert.equal(workflow.jobs[legacy], undefined)
  }

  const coordinator = workflow.jobs.publish_ready
  assert.deepEqual(coordinator.needs, ['prepare'])
  assert.deepEqual(coordinator.permissions, {actions: 'read', contents: 'write'})
  const coordinatorPublish = coordinator.steps.find(step => step.id === 'publish')
  assert.equal(coordinatorPublish.uses, 'actions/github-script@v8')
  assert.equal(coordinatorPublish.run, undefined)
  assert.match(coordinatorPublish.with.script, /process\.env\.PUBLISH === 'true' \? 'publish' : 'artifact_only'/)
  assert.match(coordinatorPublish.with.script, /exec\.exec\('node', \[[\s\S]*publication-coordinator\.js[\s\S]*'--mode', mode/)
  assert.doesNotMatch(JSON.stringify(coordinator), /APP_ID|APP_SECRET|FEISHU_HOST/)
  for (const legacy of ['publish_java', 'publish_node', 'publish_go', 'publish_cli', 'publish_rest', 'publish_python', 'publish_guides', 'publish_zh_guides', 'resolve_final']) {
    assert.equal(workflow.jobs[legacy], undefined)
  }
  assert.equal(workflow.jobs.source_publication_barrier, undefined)
  assert.equal(workflow.jobs.prepare_translation_handoff, undefined)
  assert.equal(workflow.jobs.dispatch_translations, undefined)
  assert.deepEqual(workflow.jobs.verify.needs, ['prepare', 'publish_ready', 'reconcile_reference_state'])
  assert.deepEqual(workflow.jobs.aggregate.needs, ['prepare', 'publish_ready', 'reconcile_reference_state', 'verify'])
  assert.equal(workflow.jobs.monitor_docs_progress.with.publication_run_attempt, '${{ fromJSON(github.run_attempt) }}')
  assert.equal(workflow.jobs.monitor_docs_progress.with.publication_selection_sha256, '${{ needs.prepare.outputs.publication_selection_sha256 }}')
  assert.equal(workflow.jobs.monitor_docs_progress.with.run_translations, undefined)
})

test('Fetch independently reconciles Reference derived state before final verification', () => {
  const workflowPath = path.join(process.cwd(), '.github/workflows/fetch-docs.yml')
  const workflow = yaml.load(fs.readFileSync(workflowPath, 'utf8'))
  const reconciliation = workflow.jobs.reconcile_reference_state
  assert.deepEqual(reconciliation.needs, ['prepare', 'publish_ready'])
  assert.deepEqual(reconciliation.permissions, {actions: 'read', contents: 'write'})
  assert.doesNotMatch(String(reconciliation.if), /run_translations/)
  const step = reconciliation.steps.find(candidate => candidate.name === 'Reconcile and publish Fetch Reference derived state')
  assert.match(step.run, /fetch-reference-reconciliation\.js reconcile/)
  assert.match(step.run, /--selection "\$RUNNER_TEMP\/publication-selection\/publication-selection\.json"/)
  assert.match(step.run, /--results "\$RUNNER_TEMP\/publication-results\/publication-results\.json"/)
  assert.match(step.run, /--repository-root "\$GITHUB_WORKSPACE"/)
  assert.match(step.run, /--runner-temp "\$RUNNER_TEMP"/)
  assert.match(step.run, /--remote origin/)
  assert.doesNotMatch(step.run, /git\s+(?:-C\s+\S+\s+)?push|reference-manifest|restore-generated-state|validate-reference|publicationPaths|mapfile -t paths/)
  assert.deepEqual(workflow.jobs.verify.needs, ['prepare', 'publish_ready', 'reconcile_reference_state'])
  assert.deepEqual(workflow.jobs.aggregate.needs, ['prepare', 'publish_ready', 'reconcile_reference_state', 'verify'])
})

test('Fetch partial Reference reconciliation stays independent from all-success gates', () => {
  const workflow = yaml.load(fs.readFileSync('.github/workflows/fetch-docs.yml', 'utf8'))
  const reconciliation = workflow.jobs.reconcile_reference_state

  assert.match(String(reconciliation.if), /always\(\)/)
  assert.match(String(reconciliation.if), /needs\.publish_ready\.outputs\.results_artifact_name != ''/)
  assert.doesNotMatch(String(reconciliation.if), /overall_status|needs\.publish_ready\.result == 'success'/)
})

test('workflow policy rejects Fetch without independent Reference reconciliation', () => {
  const sourceDirectory = path.join(process.cwd(), '.github/workflows')
  const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'fetch-reference-reconciliation-policy-'))
  try {
    fs.cpSync(sourceDirectory, directory, {recursive: true})
    const file = path.join(directory, 'fetch-docs.yml')
    const source = fs.readFileSync(file, 'utf8')
    const mutated = source.replace('  reconcile_reference_state:\n', '  disabled_reference_state_reconciliation:\n')
    assert.notEqual(mutated, source)
    fs.writeFileSync(file, mutated)
    assert.ok(validateWorkflowPolicies(directory).includes(
      'fetch-docs.yml: Fetch must independently reconcile Reference derived state after source publication',
    ))
  } finally {
    fs.rmSync(directory, {recursive: true, force: true})
  }
})

test('workflow policy rejects bypassing the Fetch reconciliation transaction CLI', () => {
  const sourceDirectory = path.join(process.cwd(), '.github/workflows')
  for (const mutation of [
    source => source.replace('fetch-reference-reconciliation.js reconcile', 'fetch-reference-reconciliation.js plan'),
    source => source.replace('            --runner-temp "$RUNNER_TEMP" \\\n            --remote origin\n', '            --runner-temp "$RUNNER_TEMP" \\\n            --remote origin\n          git push origin HEAD:dev\n'),
    source => source.replace('            --results "$RUNNER_TEMP/publication-results/publication-results.json" \\\n            --repository-root "$GITHUB_WORKSPACE" \\\n', '            --results "$RUNNER_TEMP/publication-results/publication-results.json" \\\n'),
  ]) {
    const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'fetch-reference-transaction-policy-'))
    try {
      fs.cpSync(sourceDirectory, directory, {recursive: true})
      const file = path.join(directory, 'fetch-docs.yml')
      const source = fs.readFileSync(file, 'utf8')
      const mutated = mutation(source)
      assert.notEqual(mutated, source)
      fs.writeFileSync(file, mutated)
      assert.ok(validateWorkflowPolicies(directory).includes(
        'fetch-docs.yml: Fetch must independently reconcile Reference derived state after source publication',
      ))
    } finally {
      fs.rmSync(directory, {recursive: true, force: true})
    }
  }
})

test('workflow policy rejects weakening Fetch reconciliation transaction, exact validation, non-force push, or remote probe', () => {
  const sourceDirectory = path.join(process.cwd(), '.github/workflows')
  const transaction = fs.readFileSync('scripts/docs-workflow/fetch-reference-reconciliation.js', 'utf8')
  for (const mutation of [
    source => source.replace('  return runPublicationStrategyTransaction({', '  return runUnsafePublication({'),
    source => source.replaceAll("'docs-tooling', 'validate-reference', '--site', 'zh-CN'", "'docs-tooling', 'validate-reference', '--site', 'en'"),
    source => source.replace("'--exact', '--ref', candidate.candidateSha", "'--exact', '--ref', latestDevSha"),
    source => source.replace("'--exact', '--ref', targetSha", "'--exact', '--ref', latestDevSha"),
    source => source.replace("['push', remote, `HEAD:refs/heads/${selection.targetBranch}`]", "['push', '--force-with-lease', remote, `HEAD:refs/heads/${selection.targetBranch}`]"),
    source => source.replace('    async probeRemoteCandidate(context) {', '    async skipRemoteProbe(context) {'),
  ]) {
    const scriptsRoot = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'fetch-reference-transaction-scripts-'))
    try {
      const mutated = mutation(transaction)
      assert.notEqual(mutated, transaction)
      fs.writeFileSync(path.join(scriptsRoot, 'fetch-reference-reconciliation.js'), mutated)
      assert.ok(validateWorkflowPolicies(sourceDirectory, {scriptsRoot}).includes(
        'fetch-reference-reconciliation.js: Fetch reconciliation must use the common transaction with exact validation, non-force promotion, and remote probing',
      ))
    } finally {
      fs.rmSync(scriptsRoot, {recursive: true, force: true})
    }
  }
})

test('job-level env must not reference the runner context', () => {
  const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'workflow-policy-'))
  try {
    fs.writeFileSync(path.join(directory, 'fixture.yml'), `name: fixture
on: push
permissions:
  contents: read
jobs:
  fixture:
    timeout-minutes: 5
    runs-on: ubuntu-latest
    env:
      INVALID_PATH: \${{ runner.temp }}/job
    steps:
      - uses: actions/upload-artifact@v6
        with:
          path: \${{ runner.temp }}/step
`)
    assert.ok(
      validateWorkflowPolicies(directory).includes('fixture.yml: job-level env must not reference runner.temp'),
    )
  } finally {
    fs.rmSync(directory, { recursive: true, force: true })
  }
})


test('workflow validator enforces the separate Build and Translation card contract', () => {
  const sourceDirectory = path.join(process.cwd(), '.github/workflows')
  const cases = [
    {
      file: 'fetch-docs.yml',
      mutate: source => source.replace('CARD_TITLE: Zilliz Cloud Docs Build', 'CARD_TITLE: Legacy Docs Build'),
      expected: /Build card must use the approved title/,
    },
    {
      file: 'fetch-docs.yml',
      mutate: source => source.replace("      publish_enabled: ${{ needs.prepare.outputs.publish == 'true' }}\n      publication_run_attempt:", "      publish_enabled: ${{ needs.prepare.outputs.publish == 'true' }}\n      run_translations: false\n      publication_run_attempt:"),
      expected: /Build monitor must not receive translation intent/,
    },
    {
      file: 'fetch-docs.yml',
      mutate: source => source.replace('card_parts+=("Publish" "Verify")', 'card_parts+=("Publish" "Verify" "Handoff")'),
      expected: /without a translation handoff stage/,
    },
    {
      file: 'fetch-docs.yml',
      mutate: source => source.replace('resolve-card-artifact-links.js', 'missing-artifact-resolver.js'),
      expected: /resolve exact Guides report artifact links/,
    },
    {
      file: 'translate-codex.yml',
      mutate: source => source.replace('Zilliz Cloud Docs Translation', 'Legacy Translation'),
      expected: /Translation card must use the approved title/,
    },
    {
      file: 'translate-codex.yml',
      mutate: source => source.replace('    needs: [prepare, publish_ready]\n', '    needs: [prepare, publish_ready, monitor_translation_progress]\n'),
      expected: /Translation monitor must be independent/,
    },
  ]

  for (const fixture of cases) {
    const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'report-card-policy-'))
    try {
      fs.cpSync(sourceDirectory, directory, {recursive: true})
      const file = path.join(directory, fixture.file)
      const source = fs.readFileSync(file, 'utf8')
      const mutated = fixture.mutate(source)
      assert.notEqual(mutated, source, `${fixture.file} mutation must change source`)
      fs.writeFileSync(file, mutated)
      assert.match(validateWorkflowPolicies(directory).join('\n'), fixture.expected)
    } finally {
      fs.rmSync(directory, {recursive: true, force: true})
    }
  }
})

test('workflow validator rejects distributed card ownership and broken monitor topology', () => {
  const sourceDirectory = path.join(process.cwd(), '.github/workflows')
  const cases = [
    {
      mutate(directory) {
        fs.appendFileSync(path.join(directory, '_verify-docs.yml'), '\n# report-live-card.sh\n')
      },
      expected: /distributed card update/,
    },
    {
      mutate(directory) {
        const file = path.join(directory, 'fetch-docs.yml')
        fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace('monitor_docs_progress:\n    needs: [prepare]', 'monitor_docs_progress:\n    needs: [prepare, produce_python]'))
      },
      expected: /monitor must start after prepare only/,
    },
    {
      mutate(directory) {
        const file = path.join(directory, 'fetch-docs.yml')
        fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace('name: docs-card-report-${{ github.run_id }}', 'name: missing-final-report'))
      },
      expected: /final card report artifact/,
    },
  ]

  for (const fixture of cases) {
    const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'central-card-policy-'))
    try {
      fs.cpSync(sourceDirectory, directory, { recursive: true })
      fixture.mutate(directory)
      assert.match(validateWorkflowPolicies(directory).join('\n'), fixture.expected)
    } finally {
      fs.rmSync(directory, { recursive: true, force: true })
    }
  }
})

test('workflow validator rejects unsafe Guides cache migration shapes', () => {
  const sourceDirectory = path.join(process.cwd(), '.github/workflows')
  const cases = [
    {
      mutate(source) {
        return source.replace('        name: Validate and promote Guides v4 cache candidate', '        name: Validate Guides v4 candidate')
      },
      expected: /restore and validate in v5 then v4 order/,
    },
    {
      mutate(source) {
        return source.replace('steps.source_cache_check.outputs.source_valid }}" != true', 'steps.source_cache_check.outputs.media_valid }}" != true')
      },
      expected: /full fetch must depend only on source validity/,
    },
    {
      mutate(source) {
        return source.replace("if: ${{ steps.source_cache_v5_check.outputs.source_valid != 'true' && steps.source_cache_keys.outputs.v4_restore_enabled == 'true' }}", "if: ${{ steps.source_cache_v5.outputs.cache-hit != 'true' }}")
      },
      expected: /preceding source validity|never trust cache-hit/,
    },
    {
      mutate(source) {
        return source.replace('          restore-keys: ${{ steps.source_cache_keys.outputs.v4_prefix }}', '          restore-keys: guides-source-v4-')
      },
      expected: /self-contained restore and v4 snapshot-scoped fallback/,
    },
    {
      mutate(source) {
        return source.replace('--workspace "$GITHUB_WORKSPACE" --scope all', '--workspace "$GITHUB_WORKSPACE" --scope media')
      },
      expected: /residue must be removed/,
    },
    {
      mutate(source) {
        return source.replace('node scripts/docs-workflow/guides-source-cache-source-promotion.js cleanup \\\n              --site "$ZDOC_SITE" --workspace "$GITHUB_WORKSPACE" --scope all', 'rm -rf packages/docs-tooling/src/lark/meta/source-cache packages/docs-tooling/src/lark/meta/media-cache')
      },
      expected: /exact cache leaves/,
    },
    {
      mutate(source) {
        return source.replace('guides-source-cache-source-promotion.js promote', 'guides-source-cache-source-promotion.js unsafe')
      },
      expected: /source and media validity must remain independent/,
    },
    {
      mutate(source) {
        return source.replace('[[ -e "$payload" || -L "$payload" ]] && candidate_present=true', 'candidate_present=false')
      },
      expected: /malformed v5 cache payload must be rejected/,
    },
    {
      mutate(source) {
        return `${source}\n# source_cache_v3 must not return\n`
      },
      expected: /retain only v5 and temporary v4/,
    },
    {
      mutate(source) {
        source += '\n# Guides v2 cache must not return\n'
        if (source.includes('[[ -e "$source_dir" || -L "$source_dir"')) {
          return source.replace('[[ -e "$source_dir" || -L "$source_dir"', '[[ -d "$source_dir"')
        }
        return source.replace(
          '[[ -e packages/docs-tooling/src/lark/meta/sources/guides || -L packages/docs-tooling/src/lark/meta/sources/guides || \\\n               -e "$manifest" || -L "$manifest" || -e "$media" || -L "$media" ]]',
          '[[ -d packages/docs-tooling/src/lark/meta/sources/guides || -f "$manifest" || -f "$media" ]]',
        )
      },
      expected: /retain only v5 and temporary v4/,
    },
    {
      mutate(source) {
        return source.replace('Media cache unavailable; rebuilding complete canonical media coverage', 'Media cache unavailable')
      },
      expected: /full canonical media recovery/,
    },
  ]

  for (const fixture of cases) {
    const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'guides-cache-policy-'))
    try {
      fs.cpSync(sourceDirectory, directory, { recursive: true })
      const file = path.join(directory, '_fetch-guides-sources.yml')
      fs.writeFileSync(file, fixture.mutate(fs.readFileSync(file, 'utf8')))
      assert.match(validateWorkflowPolicies(directory).join('\n'), fixture.expected)
    } finally {
      fs.rmSync(directory, { recursive: true, force: true })
    }
  }

  const assemblyCases = [
    {
      mutate(source) { return source.replace("if: ${{ inputs.cache_save_required == 'true' && steps.guides_v5_generation.outcome == 'success' }}", 'if: ${{ always() }}') },
      expected: /v5 cache save must be conditional, nonfatal/,
    },
    {
      mutate(source) { return source.replace('continue-on-error: true\n        uses: actions/cache/save@v5', 'continue-on-error: false\n        uses: actions/cache/save@v5') },
      expected: /v5 cache save must be conditional, nonfatal/,
    },
    {
      mutate(source) { return source.replace('guides-cache-generation-lifecycle.js select', 'guides-cache-generation-lifecycle.js unsafe') },
      expected: /preserve the baseline snapshot/,
    },
    {
      mutate(source) { return source.replace('name: Record Guides cache generation persistence\n        if: ${{ always() && inputs.requested_mode != true }}', 'name: Record Guides cache generation persistence\n        if: ${{ success() }}') },
      expected: /report must run after save/,
    },
    {
      mutate(source) { return `${source}\n# guides-source-cache.js key --snapshot "$snapshot" --version 3\n` },
      expected: /legacy v3 cache persistence is forbidden/,
    },
    {
      mutate(source) {
        return source.replace(/      - name: Normalize Chinese Guides code locale[\s\S]*?(?=      - name: Publish assembled Guides through docs-tooling)/, '')
      },
      expected: /Chinese Guides code locale must be normalized on the assembled stage/,
    },
    {
      mutate(source) {
        return source.replace('--root "$guides_root" --include guides', '--root content/zh-CN --include guides')
      },
      expected: /Chinese Guides code locale must be normalized on the assembled stage/,
    },
    {
      mutate(source) {
        return source.replace('--root "$byoc_root" --include byoc', '--root content/zh-CN --include byoc')
      },
      expected: /Chinese Guides code locale must be normalized on the assembled stage/,
    },
    {
      mutate(source) {
        return source.replace('if [[ "$ZDOC_SITE" != "zh-CN" ]]; then', 'if false; then')
      },
      expected: /Chinese Guides code locale must be normalized on the assembled stage/,
    },
    {
      mutate(source) {
        return source
          .replace('guides_root=tmp/docs-tooling/zh-CN/guides/content/zh-CN', 'guides_root=tmp/docs-tooling/zh-CN/guides-byoc/content/zh-CN')
          .replace('byoc_root=tmp/docs-tooling/zh-CN/guides-byoc/content/zh-CN', 'byoc_root=tmp/docs-tooling/zh-CN/guides/content/zh-CN')
      },
      expected: /Chinese Guides code locale must be normalized on the assembled stage/,
    },
    {
      mutate(source) {
        const normalize = source.match(/(      - name: Normalize Chinese Guides code locale[\s\S]*?)(?=      - name: Publish assembled Guides through docs-tooling)/)?.[1] ?? ''
        const publish = source.match(/(      - name: Publish assembled Guides through docs-tooling[\s\S]*?)(?=      - name: Finalize shared Guides publication)/)?.[1] ?? ''
        return normalize && publish ? source.replace(`${normalize}${publish}`, `${publish}${normalize}`) : source
      },
      expected: /Chinese Guides code locale must be normalized on the assembled stage/,
    },
    {
      mutate(source) {
        return source.replace(
          '        env:\n          REQUESTED_MODE: ${{ inputs.requested_mode }}',
          "        if: ${{ inputs.site == 'zh-CN' }}\n        env:\n          REQUESTED_MODE: ${{ inputs.requested_mode }}",
        )
      },
      expected: /Chinese Guides code locale must be normalized on the assembled stage/,
    },
  ]
  for (const fixture of assemblyCases) {
    const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'guides-cache-save-policy-'))
    try {
      fs.cpSync(sourceDirectory, directory, { recursive: true })
      const file = path.join(directory, '_assemble-guides.yml')
      fs.writeFileSync(file, fixture.mutate(fs.readFileSync(file, 'utf8')))
      assert.match(validateWorkflowPolicies(directory).join('\n'), fixture.expected)
    } finally {
      fs.rmSync(directory, { recursive: true, force: true })
    }
  }

  const callerDirectory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'guides-cache-caller-policy-'))
  try {
    fs.cpSync(sourceDirectory, callerDirectory, { recursive: true })
    const file = path.join(callerDirectory, 'fetch-docs.yml')
    fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace('      cache_save_required: ${{ needs.produce_guides_sources.outputs.cache_save_required }}\n', ''))
    assert.match(validateWorkflowPolicies(callerDirectory).join('\n'), /pass Guides cache version and save requirement into assembly/)
  } finally {
    fs.rmSync(callerDirectory, { recursive: true, force: true })
  }
})

test('workflow validator rejects incomplete aggregate report ingestion', () => {
  const sourceDirectory = path.join(process.cwd(), '.github/workflows')
  const cases = [
    {
      mutate(source) {
        return source.replace(/      - name: Download current English Guides reports[\s\S]*?          path: tmp\/card-guides-reports\/zh-CN\n/, '')
      },
      expected: /aggregate must download current Guides locale reports/,
    },
    {
      mutate(source) {
        return source
          .replace('      - name: Download current English Guides reports', '      - name: Download current English Guides reports late')
          .replace('      - name: Download current Chinese Guides reports', '      - name: Download current Chinese Guides reports late')
          .replace('      - id: reports\n        name: Collect card report summaries', '      - id: reports\n        name: Download current English Guides reports')
      },
      expected: /downloaded before card collection/,
    },
    {
      mutate(source) {
        return source.replace('path: tmp/card-guides-reports/en', 'path: tmp/guides-reports')
      },
      expected: /isolated collector directories/,
    },
    {
      mutate(source) {
        return source.replace(/      - id: report_artifact_links[\s\S]*?      - id: reports\n/, '      - id: reports\n')
      },
      expected: /exact Guides report artifact links/,
    },
    {
      mutate(source) {
        return source.replace('CARD_REPORT_STARTED_AT: ${{ needs.prepare.outputs.reports_started_at }}', 'APP_ID: ${{ secrets.APP_ID }}\n          CARD_REPORT_STARTED_AT: ${{ needs.prepare.outputs.reports_started_at }}')
      },
      expected: /report ingestion must not receive Feishu credentials/,
    },
  ]

  for (const fixture of cases) {
    const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'aggregate-report-policy-'))
    try {
      fs.cpSync(sourceDirectory, directory, { recursive: true })
      const file = path.join(directory, 'fetch-docs.yml')
      fs.writeFileSync(file, fixture.mutate(fs.readFileSync(file, 'utf8')))
      assert.match(validateWorkflowPolicies(directory).join('\n'), fixture.expected)
    } finally {
      fs.rmSync(directory, { recursive: true, force: true })
    }
  }
})

test('reusable final verification uses immutable master tooling for complete final consistency', () => {
  const workflowPath = path.join(process.cwd(), '.github/workflows/_verify-docs.yml')
  assert.equal(fs.existsSync(workflowPath), true, 'final verification workflow must exist')
  const workflow = fs.readFileSync(workflowPath, 'utf8')
  for (const input of ['final_dev_sha', 'master_sha', 'target_branch']) assert.match(workflow, new RegExp(`^      ${input}:$`, 'm'))
  assert.match(workflow, /^  contents: read$/m)
  assert.match(workflow, /timeout-minutes: 180/)
  assert.match(workflow, /name: Check out immutable master tooling[\s\S]*actions\/checkout@v5[\s\S]*ref: \$\{\{ inputs\.master_sha \}\}[\s\S]*fetch-depth: 0/)
  assert.match(workflow, /git fetch --no-tags origin "\$FINAL_DEV_SHA"/)
  assert.match(workflow, /git merge-base --is-ancestor "\$PUBLISHED_FINAL_SHA" "\$FINAL_DEV_SHA"/)
  assert.match(workflow, /restore-generated-state\.sh --exact --ref "\$FINAL_DEV_SHA"/)
  assert.doesNotMatch(workflow, /git worktree add --detach "\$RUNNER_TEMP\/final-dev"/)
  assert.doesNotMatch(workflow, /actions\/checkout@v5[\s\S]*ref: \$\{\{ inputs\.final_dev_sha \}\}/)
  assert.match(workflow, /name: Verify final Reference derived state[\s\S]*validate-reference --site en[\s\S]*validate-reference --site zh-CN/)
  assert.match(workflow, /actions\/upload-artifact@v6[\s\S]*if: \$\{\{ always\(\) \}\}/)
  assert.match(workflow, /value: \$\{\{ jobs\.verify\.outputs\.status \}\}/)
  assert.match(workflow, /status=passed[\s\S]*status=failed/)
  assert.doesNotMatch(workflow, /contents: write|git push/)
  assert.doesNotMatch(workflow, /secrets\./)
})

test('workflow policy rejects final verification waterline mutations', () => {
  const sourceDirectory = path.join(process.cwd(), '.github/workflows')
  const cases = [
    ['      revision_status:\n        description: passed or failed\n        value: ${{ jobs.verify.outputs.revision_status }}\n', '', '_verify-docs.yml: must expose revision status separately from overall status'],
    ['pnpm check:localization-input-inventory', 'echo skipped revision inventory', '_verify-docs.yml: revision waterline must validate localization and revision inventories'],
    [
      '      - name: Verify revision waterline\n        id: revision\n        continue-on-error: true\n        run: |\n          set -euo pipefail\n',
      '      - name: Verify revision waterline\n        id: revision\n        continue-on-error: true\n        run: |\n          set -euo pipefail\n          exit 0\n',
      '_verify-docs.yml: revision waterline must not terminate before validation completes',
    ],
    [
      '      - name: Emit verification result\n        id: result\n        if: ${{ always() }}\n        run: |\n          if [[ "${{ steps.revision.outcome }}" == success && "${{ steps.reference.outcome }}" == success ]]; then\n            echo "status=passed" >> "$GITHUB_OUTPUT"\n          else\n            echo "status=failed" >> "$GITHUB_OUTPUT"\n          fi',
      '      - name: Emit verification result\n        id: result\n        if: ${{ always() }}\n        run: |\n          if true; then\n            echo "status=passed" >> "$GITHUB_OUTPUT"\n          else\n            echo "status=failed" >> "$GITHUB_OUTPUT"\n          fi',
      '_verify-docs.yml: overall status must require revision and Reference verification success',
    ],
    ['pnpm docs-tooling validate-reference --site zh-CN', 'echo skipped Chinese Reference validation', '_verify-docs.yml: final verification must validate both English and Chinese Reference derived state'],
    ['fetch-depth: 0', 'fetch-depth: 1', '_verify-docs.yml: must check out immutable master tooling'],
    ['git fetch --no-tags origin "$FINAL_DEV_SHA"', 'git fetch --no-tags origin dev', '_verify-docs.yml: must materialize the exact final dev SHA'],
    ['restore-generated-state.sh --exact --ref "$FINAL_DEV_SHA"', 'restore-generated-state.sh --ref "$FINAL_DEV_SHA"', '_verify-docs.yml: must restore generated content from the exact final dev SHA'],
  ]
  for (const [from, to, expected] of cases) {
    const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'final-verification-policy-'))
    try {
      fs.cpSync(sourceDirectory, directory, { recursive: true })
      const file = path.join(directory, '_verify-docs.yml')
      const source = fs.readFileSync(file, 'utf8')
      const mutated = source.replace(from, to)
      assert.notEqual(mutated, source, `mutation must replace ${from}`)
      fs.writeFileSync(file, mutated)
      assert.ok(validateWorkflowPolicies(directory).includes(expected), expected)
    } finally {
      fs.rmSync(directory, { recursive: true, force: true })
    }
  }
})

test('Chinese site-only build stays scoped to the Guides source lane', () => {
  const sourceDirectory = path.join(process.cwd(), '.github/workflows')
  const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'zh-site-build-policy-'))
  try {
    fs.cpSync(sourceDirectory, directory, { recursive: true })
    const file = path.join(directory, 'site-validation.yml')
    fs.appendFileSync(file, '\n# pnpm run build:zh-CN:site\n')
    assert.ok(validateWorkflowPolicies(directory).includes(
      'site-validation.yml: Chinese site-only build is reserved for the Chinese Guides source lane',
    ))
  } finally {
    fs.rmSync(directory, { recursive: true, force: true })
  }
})

test('workflow policy binds final verification reports and deterministic revision evidence to exact steps', () => {
  const sourceDirectory = path.join(process.cwd(), '.github/workflows')
  const cases = [
    [
      '      - name: Upload final verification reports\n        if: ${{ always() }}',
      '      - name: Upload final verification reports',
      '_verify-docs.yml: final verification report upload must always run',
    ],
    [
      '      - name: Emit revision reconciliation result\n        id: revision_result',
      '      - name: Emit revision reconciliation result\n        id: skipped_revision_result',
      '_verify-docs.yml: revision reconciliation result must deterministically emit passed or failed',
    ],
    [
      '      - name: Emit revision reconciliation result\n        id: revision_result\n        if: ${{ always() }}\n        run: |\n          if [[ "${{ steps.revision.outcome }}" == success ]]; then\n            echo "status=passed" >> "$GITHUB_OUTPUT"\n          else\n            echo "status=failed" >> "$GITHUB_OUTPUT"\n          fi\n',
      '',
      '_verify-docs.yml: revision reconciliation result must deterministically emit passed or failed',
    ],
    [
      'pnpm check:localization-input-inventory 2>&1 | tee tmp/final-verification-reports/localization-input-inventory.log',
      'pnpm check:localization-input-inventory',
      '_verify-docs.yml: revision waterline commands must preserve exact report logs',
    ],
    [
      'pnpm docs-tooling validate-revision-inventory --site en 2>&1 | tee tmp/final-verification-reports/revision-inventory.log',
      'pnpm docs-tooling validate-revision-inventory --site en 2>&1 | tee tmp/final-verification-reports/revisions.log',
      '_verify-docs.yml: revision waterline commands must preserve exact report logs',
    ],
  ]
  for (const [from, to, expected] of cases) {
    const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'final-evidence-policy-'))
    try {
      fs.cpSync(sourceDirectory, directory, { recursive: true })
      const file = path.join(directory, '_verify-docs.yml')
      const source = fs.readFileSync(file, 'utf8')
      const mutated = source.replace(from, to)
      assert.notEqual(mutated, source, `mutation must replace ${from}`)
      fs.writeFileSync(file, mutated)
      assert.ok(validateWorkflowPolicies(directory).includes(expected), expected)
    } finally {
      fs.rmSync(directory, { recursive: true, force: true })
    }
  }
})

test('reusable content producer is immutable, read-only, and publishes a validated checkpoint artifact', () => {
  const workflowPath = path.join(process.cwd(), '.github/workflows/_fetch-content-group.yml')
  assert.equal(fs.existsSync(workflowPath), true, 'reusable content producer workflow must exist')
  const workflow = fs.readFileSync(workflowPath, 'utf8')

  assert.match(workflow, /^name: fetch docs content group$/m)
  assert.match(workflow, /^  workflow_call:$/m)
  for (const input of ['site', 'group', 'master_sha', 'dev_baseline_sha', 'artifact_retention_days']) {
    assert.match(workflow, new RegExp(`^      ${input}:$`, 'm'))
  }
  for (const secret of ['APP_ID', 'APP_SECRET', 'SPACE_ID', 'FIGMA_API_KEY', 'MODEL_API_KEY']) {
    assert.match(workflow, new RegExp(`^      ${secret}:$`, 'm'))
  }
  assert.doesNotMatch(workflow, /AWS_ACCESS_KEY_ID|AWS_SECRET_ACCESS_KEY/)
  assert.match(workflow, /aws-actions\/configure-aws-credentials@789683517d297d8e6dae7a179e3ab5483a61a739/)
  assert.match(workflow, /role-to-assume: \$\{\{ vars\.AWS_IMAGE_BED_ROLE_ARN \}\}/)
  assert.doesNotMatch(workflow, /TRANSLATION|ACTION_TOKEN/)
  assert.match(workflow, /^  contents: read$/m)
  assert.doesNotMatch(workflow, /^concurrency:/m)
  assert.doesNotMatch(workflow, /git-auto-commit|git push(?:\s+--force|[^\n]*\s--force)/)
  assert.match(workflow, /actions\/checkout@v5[\s\S]*ref: \$\{\{ inputs\.master_sha \}\}/)
  assert.match(workflow, /restore-generated-state\.sh --exact --ref "\$DEV_BASELINE_SHA"/)
  assert.match(workflow, /name: Restore generated state from dev baseline[\s\S]*name: Prepare selected content group workspace[\s\S]*name: Fetch content group/)
  assert.match(workflow, /prepare-content-group-workspace\.js "\$SITE" "\$GROUP"/)
  const snapshotStart = workflow.indexOf('name: Update content snapshots')
  const snapshotEnd = workflow.indexOf('\n      - name:', snapshotStart + 1)
  const snapshotStep = workflow.slice(snapshotStart, snapshotEnd)
  assert.match(snapshotStep, /\[\[ "\$GROUP_HAS_LARK_SOURCES" != true \]\]/)
  assert.doesNotMatch(snapshotStep, /"\$GROUP" != rest/)
  assert.match(snapshotStep, /update-lark-doc-snapshot\.js --manual guides/)
  assert.match(snapshotStep, /update-sdk-reference-snapshots\.sh "\$GROUP"/)
  const factsStart = workflow.indexOf('name: Compute content group facts')
  const factsEnd = workflow.indexOf('\n      - name:', factsStart + 1)
  const factsStep = workflow.slice(factsStart, factsEnd)
  assert.ok(factsStart > workflow.indexOf('name: Validate content group'))
  assert.ok(factsStart < workflow.indexOf('name: Prepare shared-docs upstream checkout'))
  assert.match(factsStep, /hasLarkSources: group\.hasLarkSources, hasSharedSources: group\.hasSharedSources/)
  assert.match(factsStep, /GROUP_HAS_LARK_SOURCES=\$has_lark_sources/)
  assert.match(factsStep, /GROUP_HAS_SHARED_SOURCES=\$has_shared_sources/)
  const upstreamStart = workflow.indexOf('name: Prepare shared-docs upstream checkout')
  const upstreamEnd = workflow.indexOf('\n      - name:', upstreamStart + 1)
  const upstreamStep = workflow.slice(upstreamStart, upstreamEnd)
  assert.ok(upstreamStart > workflow.indexOf('name: Prepare selected content group workspace'))
  assert.ok(upstreamStart < workflow.indexOf('name: Fetch content group'))
  assert.match(upstreamStep, /\[\[ "\$GROUP_HAS_SHARED_SOURCES" != true \]\]/)
  assert.match(upstreamStep, /prepare-shared-upstream\.js --group "\$GROUP" --output "\$RUNNER_TEMP\/shared-upstream\/web-content"/)
  assert.match(upstreamStep, /DOCS_TOOLING_SHARED_UPSTREAM=\$RUNNER_TEMP\/shared-upstream\/web-content/)
  assert.match(upstreamStep, /DOCS_TOOLING_SHARED_SCRATCH=\$RUNNER_TEMP\/shared-image-scratch/)
  const imagesStart = workflow.indexOf('name: Upload shared manual images')
  const imagesEnd = workflow.indexOf('\n      - name:', imagesStart + 1)
  const imagesStep = workflow.slice(imagesStart, imagesEnd)
  assert.ok(imagesStart > workflow.indexOf('name: Fetch content group'))
  assert.match(imagesStep, /\[\[ "\$GROUP_HAS_SHARED_SOURCES" != true \]\]/)
  assert.match(imagesStep, /upload-images --group "\$GROUP"/)
  assert.match(imagesStep, /--record "generated\/en\/manifests\/shared-manuals\/\$GROUP\.json"/)
  assert.match(imagesStep, /--scratch "\$RUNNER_TEMP\/shared-image-scratch"/)
  assert.match(imagesStep, /IMAGE_BED_URL: \$\{\{ inputs\.site == 'zh-CN' && vars\.ZH_CN_IMAGE_BED_URL \|\| vars\.IMAGE_BED_URL \}\}/)
  const inventoryStart = workflow.indexOf('name: Generate revision inventory')
  assert.ok(inventoryStart > workflow.indexOf('name: Update content snapshots'))
  assert.ok(inventoryStart < workflow.indexOf('name: Create source checkpoint artifact'))
  const inventoryEnd = workflow.indexOf('\n      - name:', inventoryStart + 1)
  const inventoryStep = workflow.slice(inventoryStart, inventoryEnd)
  assert.match(inventoryStep, /if: \$\{\{ inputs\.site == 'en' \}\}/)
  assert.match(inventoryStep, /tmp\/docs-tooling\/revision-baseline\/\$GROUP\.json/)
  assert.match(inventoryStep, /getContentGroup\(process\.env\.GROUP, process\.env\.SITE\)/)
  assert.match(inventoryStep, /sourceSnapshots: group\.sourceSnapshots, hasLarkSources: group\.hasLarkSources/)
  assert.match(inventoryStep, /JSON\.parse\(process\.argv\[1\]\)\.sourceSnapshots\.join\(","\)/)
  assert.match(inventoryStep, /hasLarkSources\)\)' \"\$group_facts\"\)\" == \"true\" && -z \"\$SNAPSHOTS\"/)
  assert.match(inventoryStep, /inventory_args=\([\s\S]*revision-inventory build/)
  assert.match(inventoryStep, /pnpm docs-tooling "\$\{inventory_args\[@\]\}"/)
  assert.match(inventoryStep, /--snapshot "\$SNAPSHOTS"/)
  assert.match(inventoryStep, /--baseline "tmp\/docs-tooling\/revision-baseline\/\$GROUP\.json"/)
  assert.match(inventoryStep, /--output "generated\/en\/manifests\/lark-revisions\/\$GROUP\.json"/)
  assert.match(inventoryStep, /--report-dir "tmp\/docs-tooling\/revision-diff"/)
  assert.match(inventoryStep, /--source-run-id "\$GITHUB_RUN_ID"/)
  assert.match(inventoryStep, /--generated-at "\$GENERATED_AT"/)
  assert.doesNotMatch(inventoryStep, /APP_ID|APP_SECRET|fetch-lark|publish-group|update-lark-doc-snapshot|update-sdk-reference-snapshots/)
  assert.match(workflow, /create-checkpoint-artifact\.js[\s\S]*--baseline-dir "\$BASELINE_DIR"[\s\S]*--workspace "\$GITHUB_WORKSPACE"/)
  assert.match(workflow, /validate-checkpoint-artifact\.js/)
  assert.match(workflow, /actions\/upload-artifact@v6[\s\S]*docs-checkpoint-\$\{\{ steps\.paths\.outputs\.checkpoint_group \}\}-\$\{\{ github\.run_id \}\}/)
  assert.match(workflow, /artifact_name: \$\{\{ format\('docs-checkpoint-\{0\}-\{1\}', steps\.paths\.outputs\.checkpoint_group, github\.run_id\) \}\}/)
  assert.match(workflow, /checkpoint_group="\$\{unit_key#source\/\}"/)
  assert.match(workflow, /id: checkpoint_upload[\s\S]*uses: actions\/upload-artifact@v6/)
  assert.match(workflow, /name: Upload revision inventory report[\s\S]*if: \$\{\{ inputs\.site == 'en' \}\}[\s\S]*generated\/en\/manifests\/lark-revisions\/\$\{\{ inputs\.group \}\}\.json[\s\S]*tmp\/docs-tooling\/revision-diff\/\$\{\{ inputs\.group \}\}\.json[\s\S]*tmp\/docs-tooling\/revision-diff\/\$\{\{ inputs\.group \}\}\.md[\s\S]*if-no-files-found: error/)
  assert.match(workflow, /name: Upload Guides content reports[\s\S]*inputs\.group == 'guides'/)
  assert.match(workflow, /name: Emit producer result\n        id: result\n        if: \$\{\{ always\(\) \}\}[\s\S]*steps\.checkpoint_upload\.outcome[\s\S]*artifact_ready[\s\S]*failed/)
  const jobEnv = workflow.match(/^    env:\n([\s\S]*?)^    steps:$/m)?.[1] || ''
  assert.doesNotMatch(jobEnv, /secrets\./, 'producer secrets must be scoped to individual steps')
  const sourceUpload = workflow.slice(workflow.indexOf('name: Upload source checkpoint artifact'), workflow.indexOf('name: Upload content group reports'))
  assert.doesNotMatch(sourceUpload, /^        env:/m, 'artifact upload must not receive credentials')
  assert.match(workflow, /name: Install dependencies\n        id: install\n        run: pnpm install --frozen-lockfile/)
  assert.doesNotMatch(workflow, /report-live-card|card_id|card_started_at|card_stages|card_mode/)
})

test('Fetch producers upload bound publication ready descriptors after their checkpoints', () => {
  const cases = [
    {
      file: '_fetch-content-group.yml',
      job: 'produce',
      checkpointStepId: 'checkpoint_upload',
      readyCondition: "${{ steps.checkpoint_upload.outcome == 'success' }}",
      resultPattern: /steps\.checkpoint_upload\.outcome[\s\S]*steps\.ready_upload\.outcome[\s\S]*artifact_ready/,
    },
    {
      file: '_assemble-guides.yml',
      job: 'assemble',
      checkpointStepId: 'upload',
      readyCondition: "${{ steps.upload.outcome == 'success' && steps.reports.outcome == 'success' }}",
      resultPattern: /steps\.upload\.outcome[\s\S]*steps\.ready_upload\.outcome[\s\S]*artifact_ready/,
    },
  ]

  for (const fixture of cases) {
    const source = fs.readFileSync(path.join(process.cwd(), '.github/workflows', fixture.file), 'utf8')
    const workflow = yaml.load(source)
    for (const input of ['publication_selection_artifact_name', 'publication_selection_sha256', 'publication_unit_key']) {
      assert.equal(workflow.on.workflow_call.inputs[input]?.required, true, `${fixture.file} must require ${input}`)
    }
    assert.equal(workflow.permissions.contents, 'read')
    const steps = workflow.jobs[fixture.job].steps
    const checkpointIndex = steps.findIndex(step => step.id === fixture.checkpointStepId)
    const downloadIndex = steps.findIndex(step => step.name === 'Download publication selection')
    const validateIndex = steps.findIndex(step => step.name === 'Validate publication selection identity')
    const readyIndex = steps.findIndex(step => step.name === 'Create publication ready descriptor')
    const uploadIndex = steps.findIndex(step => step.id === 'ready_upload')
    assert.ok(downloadIndex >= 0 && validateIndex > downloadIndex)
    assert.ok(readyIndex > checkpointIndex && uploadIndex > readyIndex)
    assert.equal(steps[downloadIndex].uses, 'actions/download-artifact@v7')
    assert.equal(steps[downloadIndex].with.name, '${{ inputs.publication_selection_artifact_name }}')
    assert.match(steps[validateIndex].run, /publication-contracts\.js validate-selection/)
    assert.match(steps[validateIndex].run, /inputs\.publication_selection_sha256/)
    assert.match(steps[validateIndex].run, /inputs\.publication_unit_key/)
    assert.equal(steps[readyIndex].if, fixture.readyCondition)
    assert.match(steps[readyIndex].run, /fetch-publication-selection\.js ready/)
    assert.match(steps[readyIndex].run, /--selection "\$PUBLICATION_SELECTION"/)
    assert.match(steps[readyIndex].run, /--unit-key "\$PUBLICATION_UNIT_KEY"/)
    assert.match(steps[readyIndex].run, /--archive "\$CHECKPOINT_TAR"/)
    assert.match(steps[readyIndex].run, /--manifest "\$CHECKPOINT_MANIFEST"/)
    assert.match(steps[readyIndex].run, /publication-ready-fetch-\$unit_token-\$GITHUB_RUN_ID-\$GITHUB_RUN_ATTEMPT/)
    assert.equal(steps[uploadIndex].uses, 'actions/upload-artifact@v6')
    assert.equal(steps[uploadIndex].with.name, '${{ steps.publication_ready.outputs.artifact_name }}')
    assert.equal(steps[uploadIndex].with['if-no-files-found'], 'error')
    assert.match(source, fixture.resultPattern)
    assert.doesNotMatch(source, /git push|contents: write|report-live-card|card_id|ACTION_TOKEN|GH_TOKEN|PUBLICATION_GITHUB_TOKEN/)
  }
})

test('workflow policy rejects unbound or writable Fetch publication producers', () => {
  const sourceDirectory = path.join(process.cwd(), '.github/workflows')
  const cases = [
    {
      file: '_fetch-content-group.yml',
      mutate: source => source.replace(/      publication_selection_sha256:\n        required: true\n        type: string\n/, ''),
      expected: '_fetch-content-group.yml: producer must require and authenticate the publication selection identity',
    },
    {
      file: '_fetch-content-group.yml',
      mutate: source => source.replace('name: ${{ inputs.publication_selection_artifact_name }}', 'name: publication-selection-unbound'),
      expected: '_fetch-content-group.yml: producer must create and upload the exact bound publication ready descriptor',
    },
    {
      file: '_assemble-guides.yml',
      mutate: source => source.replace("if: ${{ steps.upload.outcome == 'success' && steps.reports.outcome == 'success' }}", "if: ${{ steps.upload.outcome == 'success' }}"),
      expected: '_assemble-guides.yml: producer must create and upload the exact bound publication ready descriptor',
    },
    {
      file: '_assemble-guides.yml',
      mutate: source => source.replace('  contents: read', '  contents: write'),
      expected: '_assemble-guides.yml: producer must remain read-only and coordinator-free',
    },
  ]

  for (const fixture of cases) {
    const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'publication-ready-producer-policy-'))
    try {
      fs.cpSync(sourceDirectory, directory, {recursive: true})
      const file = path.join(directory, fixture.file)
      const source = fs.readFileSync(file, 'utf8')
      const mutated = fixture.mutate(source)
      assert.notEqual(mutated, source, 'mutation must change workflow source')
      fs.writeFileSync(file, mutated)
      assert.ok(validateWorkflowPolicies(directory).includes(fixture.expected), fixture.expected)
    } finally {
      fs.rmSync(directory, {recursive: true, force: true})
    }
  }
})

test('workflow policy rejects shared-docs producer wiring mutations', () => {
  const sourceDirectory = path.join(process.cwd(), '.github/workflows')
  const fixtures = [
    { mutate: source => source.replace('name: Compute content group facts', 'name: Compute group hints'),
      expected: '_fetch-content-group.yml: the producer must derive its lane gates from the content group facts' },
    { mutate: source => source.replace('hasLarkSources: group.hasLarkSources, hasSharedSources: group.hasSharedSources', 'hasLarkSources: group.hasLarkSources'),
      expected: '_fetch-content-group.yml: the producer must derive its lane gates from the content group facts' },
    { mutate: source => source.replace('DOCS_TOOLING_SHARED_UPSTREAM=$RUNNER_TEMP/shared-upstream/web-content', 'DOCS_TOOLING_SHARED_UPSTREAM=unused'),
      expected: '_fetch-content-group.yml: shared-docs producers must prepare a verified upstream checkout and image scratch' },
    { mutate: source => source.replace('prepare-shared-upstream.js --group "$GROUP" --output "$RUNNER_TEMP/shared-upstream/web-content"', 'git clone --depth 1 https://github.com/milvus-io/web-content "$RUNNER_TEMP/shared-upstream/web-content"'),
      expected: '_fetch-content-group.yml: shared-docs producers must prepare a verified upstream checkout and image scratch' },
    { mutate: source => source.replace('--record "generated/en/manifests/shared-manuals/$GROUP.json"', '--record "$RUNNER_TEMP/record.json"'),
      expected: '_fetch-content-group.yml: shared-docs producers must upload their attested image scratch before publication' },
    { mutate: source => source.replace('--scratch "$RUNNER_TEMP/shared-image-scratch"', '--scratch "$RUNNER_TEMP/unrelated-scratch"'),
      expected: '_fetch-content-group.yml: shared-docs producers must upload their attested image scratch before publication' },
    { mutate: source => source.replace('elif [[ "$GROUP_HAS_LARK_SOURCES" != true ]]; then', 'elif [[ "$GROUP" != rest ]]; then'),
      expected: '_fetch-content-group.yml: snapshot promotion must skip spec-generated and shared-docs groups through the group facts' },
    { mutate: source => source.replace('update-sdk-reference-snapshots.sh "$GROUP"', 'echo skipped'),
      expected: '_fetch-content-group.yml: snapshot promotion must skip spec-generated and shared-docs groups through the group facts' },
  ]
  for (const fixture of fixtures) {
    const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'shared-producer-policy-'))
    try {
      fs.cpSync(sourceDirectory, directory, { recursive: true })
      const file = path.join(directory, '_fetch-content-group.yml')
      const source = fs.readFileSync(file, 'utf8')
      const mutated = fixture.mutate(source)
      assert.notEqual(mutated, source, 'mutation must change workflow source')
      fs.writeFileSync(file, mutated)
      assert.ok(validateWorkflowPolicies(directory).includes(fixture.expected), `${fixture.expected} (mutation: ${fixture.mutate})`)
    } finally {
      fs.rmSync(directory, { recursive: true, force: true })
    }
  }
})

test('workflow policy rejects revision inventory producer mutations', () => {
  const sourceDirectory = path.join(process.cwd(), '.github/workflows')
  const fixtures = [
    { mutate: source => source.replace('name: Generate revision inventory', 'name: Generate missing inventory'), expected: '_fetch-content-group.yml: English producer must generate the selected revision inventory' },
    { mutate: source => source.replace('name: Update content snapshots', 'name: __TEMP_STEP__').replace('name: Generate revision inventory', 'name: Update content snapshots').replace('name: __TEMP_STEP__', 'name: Generate revision inventory'), expected: '_fetch-content-group.yml: English producer must generate the selected revision inventory' },
    { mutate: source => source.replace("if: ${{ inputs.site == 'en' }}", "if: ${{ inputs.site != 'en' }}"), expected: '_fetch-content-group.yml: revision inventory generation and report upload must be English-only' },
    { mutate: source => source.replace('tmp/docs-tooling/revision-baseline/$GROUP.json', 'generated/en/manifests/lark-revisions/$GROUP.json'), expected: '_fetch-content-group.yml: revision inventory baseline must use the exact safe repository-relative path' },
    { mutate: source => source.replace('name: Generate revision inventory', 'name: Generate revision inventory\n        env:\n          APP_ID: ${{ secrets.APP_ID }}'), expected: '_fetch-content-group.yml: revision inventory step must derive snapshots from the group contract and must not receive Feishu credentials' },
    { mutate: source => source.replace('          pnpm docs-tooling "${inventory_args[@]}"', '          pnpm docs-tooling publish-group --site "$SITE" --group "$GROUP" --stage fetch\n          pnpm docs-tooling "${inventory_args[@]}"'), expected: '_fetch-content-group.yml: revision inventory step must derive snapshots from the group contract and must not receive Feishu credentials' },
    { mutate: source => source.replace('== "true" && -z "$SNAPSHOTS"', '!= "true" && -z "$SNAPSHOTS"'), expected: '_fetch-content-group.yml: revision inventory step must derive snapshots from the group contract and must not receive Feishu credentials' },
    { mutate: source => source.replace('name: Upload revision inventory report', 'name: Upload missing revision report'), expected: '_fetch-content-group.yml: English producer must upload revision JSON and Markdown reports' },
  ]
  for (const fixture of fixtures) {
    const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'revision-producer-policy-'))
    try {
      fs.cpSync(sourceDirectory, directory, { recursive: true })
      const file = path.join(directory, '_fetch-content-group.yml')
      const source = fs.readFileSync(file, 'utf8')
      const mutated = fixture.mutate(source)
      assert.notEqual(mutated, source, 'mutation must change workflow source')
      fs.writeFileSync(file, mutated)
      assert.ok(validateWorkflowPolicies(directory).includes(fixture.expected), fixture.expected)
    } finally {
      fs.rmSync(directory, { recursive: true, force: true })
    }
  }
})

test('guides source and table render expose jobs for the central monitor without patching cards', () => {
  const source = fs.readFileSync(path.join(process.cwd(), '.github/workflows/_fetch-guides-sources.yml'), 'utf8')
  const render = fs.readFileSync(path.join(process.cwd(), '.github/workflows/_render-guides-table.yml'), 'utf8')
  assert.doesNotMatch(source, /report-live-card|card_id|card_mode|card_started_at/)
  assert.doesNotMatch(render, /report-live-card|secrets\./)
  assert.equal(yaml.load(source).on.workflow_call.inputs.site.required, true)
  assert.equal(yaml.load(render).on.workflow_call.inputs.site.required, true)
  const caller = yaml.load(fs.readFileSync(path.join(process.cwd(), '.github/workflows/fetch-docs.yml'), 'utf8'))
  assert.equal(caller.jobs.produce_guides_sources.with.site, 'en')
  assert.equal(caller.jobs.render_guides_tables.with.site, 'en')
  assert.equal(caller.jobs.produce_guides.with.site, 'en')
  assert.match(source, /name: Create Guides progress metadata[\s\S]*continue-on-error: true/)
  assert.match(source, /name: Upload Guides progress metadata[\s\S]*continue-on-error: true[\s\S]*name: docs-progress-metadata-\$\{\{ inputs\.site \}\}-\$\{\{ github\.run_id \}\}/)
  const metadataSteps = source.slice(source.indexOf('name: Create Guides progress metadata'), source.indexOf('name: Create shared source artifact'))
  assert.doesNotMatch(metadataSteps, /APP_ID|APP_SECRET|SPACE_ID|FIGMA_API_KEY|AWS_ACCESS_KEY_ID|AWS_SECRET_ACCESS_KEY/)
})

test('Guides table matrix generation is site-qualified and policy rejects site-blind generation', () => {
  const sourceDirectory = path.join(process.cwd(), '.github/workflows')
  const sourcePath = path.join(sourceDirectory, '_fetch-guides-sources.yml')
  const source = fs.readFileSync(sourcePath, 'utf8')
  assert.match(source, /guides-tables\.js matrix \\\n\s+--site "\$\{\{ inputs\.site \}\}"/)

  const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'guides-matrix-site-policy-'))
  try {
    fs.cpSync(sourceDirectory, directory, { recursive: true })
    const fixture = path.join(directory, '_fetch-guides-sources.yml')
    const fixtureSource = fs.readFileSync(fixture, 'utf8')
    const siteQualifiedMatrix = /(matrix=\$\(node scripts\/docs-workflow\/guides-tables\.js matrix \\\n)\s+--site "\$\{\{ inputs\.site \}\}" \\\n/g
    assert.equal([...fixtureSource.matchAll(siteQualifiedMatrix)].length >= 2, true)
    fs.writeFileSync(fixture, fixtureSource.replace(siteQualifiedMatrix, '$1'))
    assert.ok(validateWorkflowPolicies(directory).includes('_fetch-guides-sources.yml: Guides table matrix generation must pass the required site'))
  } finally {
    fs.rmSync(directory, { recursive: true, force: true })
  }
})

test('Tools table is the only Agents producer while Releases keeps its sidebar', () => {
  const config = fs.readFileSync('config/lark-docs.config.ts', 'utf8')
  const profile = fs.readFileSync('packages/site-config/src/sites/en.ts', 'utf8')
  const sidebars = fs.readFileSync('generated/en/sidebars/guides.sidebar.js', 'utf8')
  const items = fs.readFileSync('generated/en/sidebars/guides.items.js', 'utf8')
  const workflows = fs.readdirSync('.github/workflows').map(file => fs.readFileSync(path.join('.github/workflows', file), 'utf8')).join('\n')
  assert.doesNotMatch(config, /const agents: Manual|agents,/)
  assert.match(profile, /sidebarPath: 'packages\/site-config\/src\/sidebars\/en\/guides\.legacy\.ts'/)
  assert.doesNotMatch(sidebars, /agentsSidebar|agents\.sidebar/)
  assert.match(sidebars, /"label": "Release notes"[\s\S]*tutorials\/get-started\/release-notes/)
  assert.match(items, /"label": "Tools"/)
  assert.doesNotMatch(workflows, /produce_guides_agents|guides-agents|merge-agents-sidebar/)
})

test('guides workflows bootstrap full sources and persist only verified caches', () => {
  const caller = fs.readFileSync('.github/workflows/fetch-docs.yml', 'utf8')
  const source = fs.readFileSync('.github/workflows/_fetch-guides-sources.yml', 'utf8')
  const sourceWorkflow = yaml.load(source)
  const sourceSteps = sourceWorkflow.jobs.fetch.steps
  const sourceConfigIndex = sourceSteps.findIndex(step => step.name === 'Resolve site-owned Guides source')
  const requiredCacheSteps = [
    'Compute Guides cache generation keys',
    'Restore Guides v5 cache candidate',
    'Validate and promote Guides v5 cache candidate',
    'Restore Guides v4 cache candidate',
    'Validate and promote Guides v4 cache candidate',
  ]
  const assemble = fs.readFileSync('.github/workflows/_assemble-guides.yml', 'utf8')
  const assembleSteps = yaml.load(assemble).jobs.assemble.steps
  const baselineIndex = assembleSteps.findIndex(step => step.name === 'Prepare immutable baseline')
  const workspaceIndex = assembleSteps.findIndex(step => step.name === 'Prepare selected Guides workspace')
  const sourceRestoreIndex = assembleSteps.findIndex(step => step.name === 'Restore validated Guides source')
  assert.equal(sourceSteps[sourceConfigIndex].run, 'pnpm docs-tooling guides-source-config --site "${{ inputs.site }}" --github-output "$GITHUB_ENV"')
  assert.ok(sourceConfigIndex < sourceSteps.findIndex(step => step.name === 'Compute Guides cache generation keys'))
  const basePreflightIndex = sourceSteps.findIndex(step => step.name === 'Preflight Guides Base before source fetch')
  const publicationPreflightIndex = sourceSteps.findIndex(step => step.name === 'Preflight Chinese publication validator')
  const sourceFetchIndex = sourceSteps.findIndex(step => step.name === 'Fetch shared guides sources')
  const renderReadinessIndex = sourceSteps.findIndex(step => step.name === 'Validate Guides render readiness')
  const tableMatrixIndex = sourceSteps.findIndex(step => step.name === 'Build Guides table render matrix')
  assert.ok(basePreflightIndex > sourceConfigIndex && basePreflightIndex < sourceFetchIndex)
  assert.ok(publicationPreflightIndex > sourceConfigIndex && publicationPreflightIndex < basePreflightIndex)
  assert.equal(sourceSteps[publicationPreflightIndex].if, "${{ inputs.site == 'zh-CN' }}")
  assert.equal(sourceSteps[publicationPreflightIndex].run, 'pnpm docs-tooling validate-publication-provider --site zh-CN')
  assert.equal(sourceSteps[publicationPreflightIndex].env.DOCS_TOOLING_ALIYUN_VALIDATOR_PROVIDER, 'packages/docs-tooling/providers/aliyun-oss-validator.mjs')
  assert.equal(sourceSteps[publicationPreflightIndex].env.IMAGE_BED_URL, '${{ vars.ZH_CN_IMAGE_BED_URL }}')
  assert.equal(sourceSteps[publicationPreflightIndex].env.OSS_ACCESS_KEY_ID, undefined)
  assert.equal(sourceSteps[publicationPreflightIndex].env.OSS_ACCESS_KEY_SECRET, undefined)
  assert.match(sourceSteps[basePreflightIndex].run, /--manual guides --guidesBasePreflight/)
  assert.ok(renderReadinessIndex > sourceFetchIndex && renderReadinessIndex < tableMatrixIndex)
  assert.match(sourceSteps[renderReadinessIndex].run, /guides-render-readiness\.js[\s\S]*--site "\$\{\{ inputs\.site \}\}"/)
  const auditIndex = sourceSteps.findIndex(step => step.name === 'Audit canonical links in fetched Guides sources')
  assert.ok(auditIndex > sourceFetchIndex && auditIndex < renderReadinessIndex)
  assert.match(sourceSteps[auditIndex].run, /--manual guides --auditCanonicalLinks[\s\S]*guides-\$\{\{ inputs\.site \}\}-canonical-link-audit/)
  assert.match(source, /artifact_name: guides-sources-\$\{\{ inputs\.site \}\}-\$\{\{ github\.run_id \}\}/)
  assert.match(source, /name: guides-sources-\$\{\{ inputs\.site \}\}-\$\{\{ github\.run_id \}\}/)
  assert.match(assemble, /artifact_name: docs-checkpoint-guides-\$\{\{ inputs\.site \}\}-\$\{\{ github\.run_id \}\}/)
  assert.match(assemble, /name: docs-checkpoint-guides-\$\{\{ inputs\.site \}\}-\$\{\{ github\.run_id \}\}/)
  assert.ok(baselineIndex >= 0 && workspaceIndex > baselineIndex && sourceRestoreIndex > workspaceIndex)
  assert.equal(assembleSteps[workspaceIndex].run, 'node scripts/docs-workflow/prepare-content-group-workspace.js "${{ inputs.site }}" guides')
  const publicationStep = assembleSteps.find(step => step.name === 'Publish assembled Guides through docs-tooling')
  assert.equal(publicationStep.env.DOCS_TOOLING_ALIYUN_VALIDATOR_PROVIDER, "${{ inputs.site == 'zh-CN' && 'packages/docs-tooling/providers/aliyun-oss-validator.mjs' || '' }}")
  assert.equal(publicationStep.env.IMAGE_BED_URL, "${{ inputs.site == 'zh-CN' && vars.ZH_CN_IMAGE_BED_URL || '' }}")
  const mediaStep = sourceSteps.find(step => step.name === 'Prefetch shared guides media')
  assert.equal(mediaStep.env.IMAGE_BED_URL, "${{ inputs.site == 'zh-CN' && vars.ZH_CN_IMAGE_BED_URL || vars.IMAGE_BED_URL }}")
  assert.equal(mediaStep.env.AWS_ACCESS_KEY_ID, undefined)
  assert.equal(mediaStep.env.OSS_ACCESS_KEY_ID, undefined)
  assert.equal(sourceSteps.find(step => step.name === 'Configure AWS image-bed credentials').uses, 'aws-actions/configure-aws-credentials@789683517d297d8e6dae7a179e3ab5483a61a739')
  assert.equal(sourceSteps.find(step => step.name === 'Configure Aliyun OSS image-bed credentials').uses, 'aliyun/configure-aliyun-credentials-action@1e5248c8d5d93a8781ac344a68e19a43341e79e6')
  const renderWorkflow = yaml.load(fs.readFileSync('.github/workflows/_render-guides-table.yml', 'utf8'))
  const renderStep = renderWorkflow.jobs.render.steps.find(step => step.name === 'Render Guides table offline')
  assert.equal(renderStep.env.IMAGE_BED_URL, "${{ inputs.site == 'zh-CN' && vars.ZH_CN_IMAGE_BED_URL || vars.IMAGE_BED_URL }}")
  assert.deepEqual(yaml.load(caller).permissions, {contents: 'read', actions: 'read'})
  let previousIndex = -1
  for (const name of requiredCacheSteps) {
    const index = sourceSteps.findIndex(step => step.name === name)
    assert.ok(index > previousIndex, `${name} must appear in the required order`)
    previousIndex = index
  }
  assert.equal((source.match(/^\s+restore-keys:/gm) || []).length, 2)

  const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'guides-render-readiness-policy-'))
  try {
    fs.cpSync('.github/workflows', directory, { recursive: true })
    const fixture = path.join(directory, '_fetch-guides-sources.yml')
    const parsed = yaml.load(fs.readFileSync(fixture, 'utf8'))
    parsed.jobs.fetch.steps = parsed.jobs.fetch.steps.filter(step => step.name !== 'Validate Guides render readiness')
    fs.writeFileSync(fixture, yaml.dump(parsed, { lineWidth: -1 }))
    assert.ok(validateWorkflowPolicies(directory).includes('_fetch-guides-sources.yml: Guides render readiness must be validated before table matrix fan-out'))
  } finally {
    fs.rmSync(directory, { recursive: true, force: true })
  }
  assert.match(source, /name: Restore Guides v5 cache candidate[\s\S]*path: tmp\/guides-source-cache-v5[\s\S]*restore-keys: guides-source-\$\{\{ inputs\.site \}\}-v5-/)
  assert.match(source, /name: Restore Guides v4 cache candidate[\s\S]*if: \$\{\{ steps\.source_cache_v5_check\.outputs\.source_valid != 'true' && steps\.source_cache_keys\.outputs\.v4_restore_enabled == 'true' \}\}[\s\S]*path: tmp\/guides-source-cache-v4[\s\S]*key: \$\{\{ steps\.source_cache_keys\.outputs\.v4_lookup \}\}[\s\S]*restore-keys: \$\{\{ steps\.source_cache_keys\.outputs\.v4_prefix \}\}/)
  assert.match(source, /guides-source-cache\.js key[^\n]*--version 4[\s\S]*v4_prefix/)
  assert.match(source, /\[\[ -e "\$payload" \|\| -L "\$payload" \]\] && candidate_present=true[\s\S]*\[\[ -d "\$payload" && ! -L "\$payload" && -f "\$snapshot" \]\]/)
  assert.match(source, /name: Validate and promote Guides v4 cache candidate[\s\S]*guides-source-cache-source-promotion\.js validate[\s\S]*--payload "\$staged"[\s\S]*guides-source-cache\.js validate-media[\s\S]*"\$staged\/media-manifest\.json"[\s\S]*else[\s\S]*guides-source-cache-source-promotion\.js promote[\s\S]*--payload "\$staged"[\s\S]*source_valid=true/)
  assert.doesNotMatch(source, /cp -a "\$staged\/sources" packages\/docs-tooling\/src\/lark\/meta\/sources/)
  assert.doesNotMatch(source, /source_cache_v[123]|Guides v[123] cache|--version [123]\b/)
  assert.doesNotMatch(source, /cache-hit/)
  assert.match(source, /name: Validate and promote Guides v4 cache candidate[\s\S]*rm -rf tmp\/guides-source-cache-v4[\s\S]*guides-source-cache-source-promotion\.js cleanup[\s\S]*--scope all[\s\S]*name: Select validated Guides cache candidate/)
  assert.doesNotMatch(source, /rm -rf[^\n]*packages\/docs-tooling\/src\/lark\/meta\/(?:source-cache|media-cache)\/?(?:\s|$)/)
  assert.match(source, /guides-source-cache\.js validate-media/)
  assert.match(source, /source_cache_v5_check\.outputs\.source_valid[\s\S]*cache_version=v5[\s\S]*cache_state=valid[\s\S]*source_cache_v4_check\.outputs\.source_valid[\s\S]*cache_version=v4[\s\S]*cache_state=legacy/)
  assert.match(source, /guides-source-cache-generation\.js promote/)
  assert.match(source, /--previous-manifest "\$media_manifest_path"/)
  assert.match(source, /--media-manifest "\$media_manifest_path"/)
  assert.match(source, /export DOCS_TOOLING_FORCE_FULL_FETCH=1/)
  assert.match(source, /id: source_cache_result[\s\S]*source_valid[\s\S]*media_valid[\s\S]*cache_version[\s\S]*cache_save_required/)
  assert.match(source, /guides-cache-save-decision\.js decide[\s\S]*--cache-version "\$cache_version"[\s\S]*--prefetch-mode[\s\S]*--candidate "\$candidate"[\s\S]*--baseline "\$baseline"/)
  assert.doesNotMatch(source, /candidate_key|baseline_key/)
  assert.match(source, /cache_state=invalid/)
  assert.match(source, /steps\.source_cache_check\.outputs\.source_valid[\s\S]*export DOCS_TOOLING_FORCE_FULL_FETCH=1/)
  assert.doesNotMatch(source, /media_valid[^\n]*[\s\S]{0,180}DOCS_TOOLING_FORCE_FULL_FETCH/)
  assert.match(caller, /force_full_fetch:\n\s+description: "Force a full Guides source fetch[^\n]*\n\s+type: boolean\n\s+default: false/)
  assert.match(caller, /force_full_fetch: \$\{\{ steps\.refs\.outputs\.force_full_fetch \}\}/)
  assert.equal((caller.match(/force_full_fetch: \$\{\{ needs\.prepare\.outputs\.force_full_fetch == 'true' \}\}/g) || []).length, 2)
  assert.match(source, /force_full_fetch: \{ required: false, type: boolean, default: false \}/)
  assert.match(source, /inputs\.force_full_fetch[\s\S]*export DOCS_TOOLING_FORCE_FULL_FETCH=1[\s\S]*steps\.source_cache_check\.outputs\.source_valid[\s\S]*export DOCS_TOOLING_FORCE_FULL_FETCH=1/)
  assert.match(caller, /produce_guides:[\s\S]*cache_version: \$\{\{ needs\.produce_guides_sources\.outputs\.cache_version \}\}[\s\S]*cache_save_required: \$\{\{ needs\.produce_guides_sources\.outputs\.cache_save_required \}\}/)
  assert.match(assemble, /cache_version: \{ required: true, type: string \}/)
  assert.match(assemble, /cache_save_required: \{ required: true, type: string \}/)
  assert.match(assemble, /name: Select promoted Guides source snapshot[\s\S]*guides-cache-generation-lifecycle\.js select[\s\S]*--cache-version "\$\{\{ inputs\.cache_version \}\}"[\s\S]*--save-required "\$\{\{ inputs\.cache_save_required \}\}"/)
  assert.match(assemble, /name: Prepare promoted Guides source manifest[\s\S]*guides-source-cache\.js create/)
  assert.match(assemble, /id: guides_v5_generation\n\s+name: Create Guides v5 generation payload\n\s+if: \$\{\{ inputs\.cache_save_required == 'true' \}\}[\s\S]*guides-source-cache-generation\.js keys[\s\S]*--snapshot "\$snapshot"[\s\S]*guides-source-cache-generation\.js create[\s\S]*guides-source-cache-generation\.js validate/)
  assert.match(assemble, /--media-manifest "\$media_manifest_path"/)
  assert.match(assemble, /id: save_guides_v5_generation\n\s+name: Save Guides v5 generation\n\s+if: \$\{\{ inputs\.cache_save_required == 'true' && steps\.guides_v5_generation\.outcome == 'success' \}\}\n\s+continue-on-error: true\n\s+uses: actions\/cache\/save@v5[\s\S]*path: tmp\/guides-source-cache-v5[\s\S]*key: \$\{\{ steps\.guides_v5_generation\.outputs\.key \}\}/)
  assert.match(assemble, /name: Record Guides cache generation persistence\n\s+if: \$\{\{ always\(\)( && inputs\.requested_mode != true)? \}\}[\s\S]*guides-cache-generation-lifecycle\.js report[\s\S]*steps\.promoted_snapshot\.outcome[\s\S]*steps\.promoted_source_manifest\.outcome[\s\S]*guides-cache-generation\.json/)
  assert.match(assemble, /^  actions: write$/m)
  assert.ok(assemble.indexOf('Validate combined guides output') < assemble.indexOf('Select promoted Guides source snapshot'))
  assert.ok(assemble.indexOf('Select promoted Guides source snapshot') < assemble.indexOf('Create Guides v5 generation payload'))
  assert.ok(assemble.indexOf('Create Guides v5 generation payload') < assemble.indexOf('Save Guides v5 generation'))
  assert.doesNotMatch(assemble, /guides-source-cache\.js key[^\n]*--version 3/)
})

test('guides media is prefetched once for the incremental render scope and shared by parallel renders', () => {
  const caller = yaml.load(fs.readFileSync('.github/workflows/fetch-docs.yml', 'utf8'))
  const source = fs.readFileSync('.github/workflows/_fetch-guides-sources.yml', 'utf8')
  const render = fs.readFileSync('.github/workflows/_render-guides-table.yml', 'utf8')
  const runner = fs.readFileSync('scripts/docs-workflow/render-guides-table.js', 'utf8')

  assert.match(source, /guides-media-prefetch\.js/)
  assert.match(source, /--snapshot packages\/docs-tooling\/src\/lark\/meta\/reports\/guides-source-snapshot-candidate\.json/)
  assert.match(source, /--report packages\/docs-tooling\/src\/lark\/meta\/reports\/guides-media-prefetch\.json/)
  assert.match(source, /if \[\[ "\$\{\{ steps\.source_cache_check\.outputs\.media_valid \}\}" == true \]\]; then[\s\S]*--mode incremental[\s\S]*--cache-state valid[\s\S]*--plan packages\/docs-tooling\/src\/lark\/meta\/reports\/guides-\$\{\{ inputs\.site \}\}-incremental-fetch-plan\.json[\s\S]*--previous-manifest "\$media_manifest_path"/)
  assert.match(source, /--previous-manifest "\$media_manifest_path"/)
  assert.match(source, /--bootstrap-docs "content\/\$\{\{ inputs\.site \}\}\/guides,content\/\$\{\{ inputs\.site \}\}\/byoc"/)
  assert.match(source, /media cache unavailable; rebuilding complete canonical media coverage/i)
  assert.match(source, /else[\s\S]*cache_state="\$\{\{ steps\.source_cache_check\.outputs\.cache_state \}\}"[\s\S]*--mode recovery[\s\S]*--cache-state "\$cache_state"[\s\S]*node scripts\/docs-workflow\/guides-media-prefetch\.js "\$\{args\[@\]\}"/)
  const recoveryBranch = source.slice(source.indexOf('else\n            echo "[source-cache] Media cache unavailable'), source.indexOf('node scripts/docs-workflow/guides-media-prefetch.js'))
  assert.doesNotMatch(recoveryBranch, /--plan|--previous-manifest/)
  assert.match(source, /--concurrency 4/)
  assert.match(source, /GUIDES_FIGMA_MAX_CONCURRENT: '1'/)
  assert.match(source, /GUIDES_FIGMA_MIN_TIME_MS: '1000'/)
  assert.doesNotMatch(source, /secrets\.AWS_ACCESS_KEY_ID|secrets\.AWS_SECRET_ACCESS_KEY|secrets\.OSS_ACCESS_KEY_ID|secrets\.OSS_ACCESS_KEY_SECRET/)
  assert.match(source, /role-to-assume: \$\{\{ vars\.AWS_IMAGE_BED_ROLE_ARN \}\}/)
  assert.match(source, /role-to-assume: \$\{\{ vars\.ALIYUN_OSS_IMAGE_BED_ROLE_ARN \}\}/)
  assert.match(source, /IMAGE_BED_URL: \$\{\{ inputs\.site == 'zh-CN' && vars\.ZH_CN_IMAGE_BED_URL \|\| vars\.IMAGE_BED_URL \}\}/)

  assert.match(runner, /resolveGuidesSourceConfig\(site\)[\s\S]*--offline[\s\S]*--mediaManifest[\s\S]*sourceConfig\.mediaManifestPath/)
  assert.doesNotMatch(render, /GUIDES_MEDIA_MANIFEST|GUIDES_MEDIA_PREFETCH_REQUIRED/)
  assert.doesNotMatch(render, /APP_ID|APP_SECRET|SPACE_ID|MODEL_API_KEY|FIGMA_API_KEY|AWS_ACCESS_KEY_ID|AWS_SECRET_ACCESS_KEY/)
  assert.match(render, /NO_UPDATE_NOTIFIER: '1'/)

  assert.deepEqual(caller.jobs.render_guides_tables.needs, ['prepare', 'produce_guides_sources'])
  assert.equal(caller.jobs.render_guides_tables.strategy['max-parallel'], 4)
  assert.equal(caller.jobs.render_guides_tables.strategy['fail-fast'], false)
  assert.equal(caller.jobs.render_guides_tables.strategy.matrix, '${{ fromJSON(needs.produce_guides_sources.outputs.table_matrix) }}')
  assert.equal(caller.jobs.render_guides_tables.secrets, undefined)
})

test('artifact-only Guides validation has a fail-closed no-write media mode', () => {
  const caller = yaml.load(fs.readFileSync('.github/workflows/fetch-docs.yml', 'utf8'))
  const input = caller.on.workflow_dispatch.inputs.media_upload_mode
  assert.equal(input.default, 'write')
  assert.deepEqual(input.options, ['write', 'skip'])
  assert.ok(caller.jobs.prepare.outputs.media_upload_mode)

  const refs = caller.jobs.prepare.steps.find(step => step.id === 'refs')
  assert.equal(refs.env.MEDIA_UPLOAD_MODE, "${{ github.event_name == 'workflow_dispatch' && github.event.inputs.media_upload_mode || 'write' }}")
  assert.match(refs.run, /MEDIA_UPLOAD_MODE.*skip[\s\S]*PUBLISH.*false[\s\S]*SELECTED_GROUP.*guides/)
  assert.equal(caller.jobs.produce_guides_sources.with.media_upload_mode, '${{ needs.prepare.outputs.media_upload_mode }}')
  assert.equal(caller.jobs.produce_zh_guides_sources.with.media_upload_mode, '${{ needs.prepare.outputs.media_upload_mode }}')

  const source = yaml.load(fs.readFileSync('.github/workflows/_fetch-guides-sources.yml', 'utf8'))
  assert.equal(source.on.workflow_call.inputs.media_upload_mode.default, 'write')
  const steps = source.jobs.fetch.steps
  const nativeSharp = steps.find(step => step.name === 'Verify Sharp native runtime for no-write validation')
  assert.equal(nativeSharp.if, "${{ inputs.media_upload_mode == 'skip' }}")
  assert.match(nativeSharp.run, /sharp\.versions/)
  assert.match(nativeSharp.run, /real Sharp processing trims a board and adds the publication border/)
  const prefetch = steps.find(step => step.name === 'Prefetch shared guides media')
  assert.match(prefetch.run, /--upload-mode "\$\{\{ inputs\.media_upload_mode \}\}"/)
  const cacheResult = steps.find(step => step.name === 'Finalize Guides cache generation state')
  assert.equal(cacheResult.env.MEDIA_UPLOAD_MODE, '${{ inputs.media_upload_mode }}')
  assert.match(cacheResult.run, /MEDIA_UPLOAD_MODE.*skip[\s\S]*cache_save_required=false/)
})

test('Guides table matrix permits empty renders and exact assembly', () => {
  const caller = yaml.load(fs.readFileSync('.github/workflows/fetch-docs.yml', 'utf8'))
  const assemble = fs.readFileSync('.github/workflows/_assemble-guides.yml', 'utf8')
  assert.match(caller.jobs.render_guides_tables.if, /table_count != '0'/)
  assert.match(caller.jobs.produce_guides.if, /render_guides_tables\.result == 'success'.*render_guides_tables\.result == 'skipped'/)
  assert.deepEqual(caller.jobs.produce_guides.needs, ['prepare', 'produce_guides_sources', 'render_guides_tables'])
  assert.match(assemble, /if: \$\{\{ inputs\.table_count != '0' \}\}[\s\S]*pattern: guides-table-/)
  assert.match(assemble, /restore-guides-table-artifacts\.js/)
  assert.doesNotMatch(assemble, /saas_artifact_name|byoc_artifact_name|guides-render\.tar/)
})

test('Guides assembly reuse remains observe-only with immutable decision and separate result', () => {
  const source = fs.readFileSync('.github/workflows/_fetch-guides-sources.yml', 'utf8')
  const assemble = fs.readFileSync('.github/workflows/_assemble-guides.yml', 'utf8')
  const tableIndex = source.indexOf('name: Build Guides table render matrix')
  const decisionIndex = source.indexOf('name: Evaluate Guides assembly reuse')
  const artifactIndex = source.indexOf('name: Create shared source artifact')
  assert.ok(tableIndex >= 0 && tableIndex < decisionIndex && decisionIndex < artifactIndex)
  const sourceDecision = source.slice(decisionIndex, artifactIndex)
  assert.match(sourceDecision, /guides-assembly-identity\.js decide/)
  assert.match(sourceDecision, /--repository-root "\$GITHUB_WORKSPACE"/)
  assert.match(sourceDecision, /--baseline-root "\$RUNNER_TEMP\/baseline"/)
  assert.match(sourceDecision, /--candidate-snapshot packages\/docs-tooling\/src\/lark\/meta\/reports\/guides-source-snapshot-candidate\.json/)
  assert.match(sourceDecision, /--incremental-plan packages\/docs-tooling\/src\/lark\/meta\/reports\/guides-\$\{\{ inputs\.site \}\}-incremental-fetch-plan\.json/)
  assert.match(sourceDecision, /--table-count "\$\{\{ steps\.table_matrix\.outputs\.count \}\}"/)
  assert.match(sourceDecision, /decision-sha[\s\S]*assembly_decision_sha256/)

  const names = [
    'Validate Guides assembly decision',
    'Generate combined Guides sidebars offline',
    'Validate combined guides output',
    'Finalize Guides assembly identity',
  ]
  const indices = names.map(name => assemble.indexOf(`name: ${name}`))
  assert.equal(indices.every(index => index >= 0), true)
  assert.deepEqual([...indices].sort((a, b) => a - b), indices)
  const generation = assemble.slice(indices[1], indices[2])
  assert.match(generation, /node scripts\/docs-workflow\/generate-guides-sidebars\.js --media-manifest "\$media_manifest_path"/)
  assert.doesNotMatch(generation, /\n\s+if:/)
  assert.doesNotMatch(assemble, /npx docusaurus fetch-lark-docs[\s\S]*-sidebar/)
  const validation = assemble.slice(indices[0], indices[1])
  assert.match(validation, /decision-sha/)
  assert.match(validation, /guides-assembly-decision\.json/)
  assert.match(validation, /generated\/\$\{\{ inputs\.site \}\}\/sidebars\/guides\.sidebar\.js/)
  const finalValidation = assemble.slice(indices[2], indices[3])
  assert.match(finalValidation, /validate-guides-source-contract\.js --site "\$ZDOC_SITE"[\s\S]*validate-guides-coverage\.js --site "\$ZDOC_SITE"[\s\S]*validate-generated-sidebars\.js --site "\$ZDOC_SITE"/)
  assert.match(assemble, /ZDOC_BUILD_COMMAND: \$\{\{ inputs\.site == 'en' && 'pnpm run build:en' \|\| inputs\.site == 'zh-CN' && 'pnpm run build:zh-CN:site' \|\| '' \}\}/)
  assert.match(finalValidation, /run-doc-build-stage\.js --build "\$ZDOC_BUILD_COMMAND"/)
  const finalize = assemble.slice(indices[3], assemble.indexOf('name: Select promoted Guides source snapshot'))
  assert.match(finalize, /saas=generated\/\$\{\{ inputs\.site \}\}\/sidebars\/guides\.sidebar\.js[\s\S]*cmp -s[^\n]*\$saas/)
  assert.match(finalize, /byoc=generated\/\$\{\{ inputs\.site \}\}\/sidebars\/guides-byoc\.sidebar\.js[\s\S]*cmp -s[^\n]*\$byoc/)
  assert.match(finalize, /write-descriptor[\s\S]*--expected-decision-sha256/)
  assert.match(finalize, /verify-descriptor/)
  assert.match(finalize, /write-result[\s\S]*guides-assembly-result\.json/)
  assert.doesNotMatch(finalize, />\s*packages\/docs-tooling\/src\/lark\/meta\/reports\/guides-assembly-decision\.json|--output packages\/docs-tooling\/src\/lark\/meta\/reports\/guides-assembly-decision\.json/)
  assert.doesNotMatch(assemble, /if:.*reuse[\s\S]{0,200}(?:cp|copyFile).*config\/generated\/guides(?:-byoc)?\.sidebar\.js/)
  assert.doesNotMatch(assemble, /cp[^\n]*baseline[^\n]*config\/generated\/guides(?:-byoc)?\.sidebar\.js/)
  assert.match(sourceDecision, /git -C "\$RUNNER_TEMP\/baseline" rev-parse HEAD/)
  assert.match(source, /assembly_decision_sha256:/)
  assert.match(assemble, /^      assembly_decision_sha256: \{ required: true, type: string \}$/m)
  const caller = fs.readFileSync('.github/workflows/fetch-docs.yml', 'utf8')
  assert.match(caller, /produce_guides:[\s\S]*assembly_decision_sha256: \$\{\{ needs\.produce_guides_sources\.outputs\.assembly_decision_sha256 \}\}/)
})

test('Guides source recovery expands an empty cache delta before final assembly decision', () => {
  const source = fs.readFileSync('.github/workflows/_fetch-guides-sources.yml', 'utf8')
  const recoveryIndex = source.indexOf('name: Evaluate Guides baseline recovery')
  const matrixIndex = source.indexOf('name: Build Guides table render matrix')
  const decisionIndex = source.indexOf('name: Evaluate Guides assembly reuse')
  assert.ok(recoveryIndex >= 0 && recoveryIndex < matrixIndex && matrixIndex < decisionIndex)
  const recovery = source.slice(recoveryIndex, matrixIndex)
  assert.match(recovery, /guides-assembly-identity\.js decide[\s\S]*--table-count 0/)
  const matrix = source.slice(matrixIndex, decisionIndex)
  assert.match(matrix, /--force-full "\$\{\{ steps\.baseline_recovery\.outputs\.required \}\}"/)
})

test('Guides assembly uses one explicit site-owned build mapping and policy rejects an unconditional English build', () => {
  const workflowDirectory = path.join(process.cwd(), '.github/workflows')
  const workflowPath = path.join(workflowDirectory, '_assemble-guides.yml')
  const source = fs.readFileSync(workflowPath, 'utf8')
  const workflow = yaml.load(source)
  const expectedMapping = "${{ inputs.site == 'en' && 'pnpm run build:en' || inputs.site == 'zh-CN' && 'pnpm run build:zh-CN:site' || '' }}"
  assert.equal(workflow.jobs.assemble.env.ZDOC_BUILD_COMMAND, expectedMapping)
  const validation = workflow.jobs.assemble.steps.find(step => step.name === 'Validate combined guides output')?.run || ''
  const checkpoint = workflow.jobs.assemble.steps.find(step => step.name === 'Create combined guides checkpoint')?.run || ''
  assert.match(validation, /\[\[ -n "\$ZDOC_BUILD_COMMAND" \]\]/)
  assert.match(validation, /run-doc-build-stage\.js --build "\$ZDOC_BUILD_COMMAND" --skipLinkChecks --skipCardReporting/)
  assert.match(checkpoint, /printf -v build_validation 'node scripts\/run-doc-build-stage\.js --build "%s" --skipLinkChecks --skipCardReporting' "\$ZDOC_BUILD_COMMAND"/)
  assert.match(checkpoint, /--validation-command "\$build_validation"/)
  assert.doesNotMatch(source, /run-doc-build-stage\.js --build "pnpm run build:en"/)

  const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'guides-build-site-policy-'))
  try {
    fs.cpSync(workflowDirectory, directory, { recursive: true })
    const fixture = path.join(directory, '_assemble-guides.yml')
    const fixtureSource = fs.readFileSync(fixture, 'utf8')
    assert.ok(fixtureSource.includes(expectedMapping))
    fs.writeFileSync(fixture, fixtureSource.replace(expectedMapping, 'pnpm run build:en'))
    assert.ok(validateWorkflowPolicies(directory).includes('_assemble-guides.yml: Guides assembly build validation must use the explicit site-owned build mapping'))

    const variableBuild = '--build "$ZDOC_BUILD_COMMAND"'
    assert.ok(fixtureSource.includes(variableBuild))
    fs.writeFileSync(fixture, fixtureSource.replace(variableBuild, '--build "pnpm run build:en"'))
    assert.ok(validateWorkflowPolicies(directory).includes('_assemble-guides.yml: Guides assembly build validation must use the explicit site-owned build mapping'))
  } finally {
    fs.rmSync(directory, { recursive: true, force: true })
  }
})


test('Fetch workflow binds Chinese Guides to the site-qualified publication unit', () => {
  const workflow = yaml.load(fs.readFileSync('.github/workflows/fetch-docs.yml', 'utf8'))
  assert.equal(workflow.jobs.produce_zh_guides.with.site, 'zh-CN')
  assert.equal(workflow.jobs.produce_zh_guides.with.publication_unit_key, 'source/guides-zh-CN')
  assert.equal(workflow.jobs.publish_zh_guides, undefined)
})


test('workflow policy rejects content group validation before producer dependencies are installed', () => {
  const sourceDirectory = path.join(process.cwd(), '.github/workflows')
  const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'producer-install-order-policy-'))
  try {
    fs.cpSync(sourceDirectory, directory, { recursive: true })
    const file = path.join(directory, '_fetch-content-group.yml')
    const workflow = yaml.load(fs.readFileSync(file, 'utf8'))
    const steps = workflow.jobs.produce.steps
    const validationIndex = steps.findIndex(step => step.name === 'Validate content group')
    const installIndex = steps.findIndex(step => step.name === 'Install dependencies')
    assert.ok(validationIndex > installIndex)
    const [validation] = steps.splice(validationIndex, 1)
    steps.splice(installIndex, 0, validation)
    fs.writeFileSync(file, yaml.dump(workflow, { lineWidth: -1, noRefs: true }))
    assert.ok(validateWorkflowPolicies(directory).includes('_fetch-content-group.yml: must install dependencies before validating the content group'))
  } finally {
    fs.rmSync(directory, { recursive: true, force: true })
  }
})




test('workflow policy rejects repaired Guides helper boundary mutations', () => {
  const sourceDirectory = path.join(process.cwd(), '.github/workflows')
  const cases = [
    {
      option: 'translationStagingPath',
      source: fs.readFileSync(path.join(process.cwd(), 'scripts/docs-workflow/translation-staging.js'), 'utf8').replaceAll("'--no-renames', ", ''),
      expected: 'translation-staging.js: staged batch comparisons must disable rename detection',
    },
    {
      option: 'groupsPath',
      source: fs.readFileSync(path.join(process.cwd(), 'packages/docs-tooling/src/workflows/groups.ts'), 'utf8').replace("site === 'en' && groupName === 'guides' ? GUIDES_CHECKPOINT_PATHS : []", "groupName === 'guides' ? GUIDES_CHECKPOINT_PATHS : []"),
      expected: 'groups.ts: shared Guides diagnostics must remain English-owned',
    },
    {
      option: 'guidesValidationPath',
      source: fs.readFileSync(path.join(process.cwd(), 'scripts/docs-workflow/validate-guides-translation-staging.js'), 'utf8').replaceAll('content/en/guides', 'docs'),
      expected: 'validate-guides-translation-staging.js: combined validation must require canonical tracked roots only',
    },
    {
      option: 'guidesValidationPath',
      source: fs.readFileSync(path.join(process.cwd(), 'scripts/docs-workflow/validate-guides-translation-staging.js'), 'utf8').replace('verifyRestoredPaths(repository, expectedTargetSha, outside', 'verifyRestoredPaths(repository, stagedSha, outside'),
      expected: 'validate-guides-translation-staging.js: outside restored paths must exactly match the trusted expected target baseline',
    },
    {
      option: 'guidesValidationPath',
      source: fs.readFileSync(path.join(process.cwd(), 'scripts/docs-workflow/validate-guides-translation-staging.js'), 'utf8').replace("  try { git(repository, ['merge-base', '--is-ancestor', expectedTargetSha, stagedSha], environment) } catch { throw new Error('expected target SHA must be an ancestor of staged SHA') }\n", ''),
      expected: 'validate-guides-translation-staging.js: expected target must be an ancestor of staged translation',
    },
    {
      option: 'publicationReportPath',
      source: fs.readFileSync(path.join(process.cwd(), 'scripts/docs-workflow/translation-publication-report.js'), 'utf8').replace('content/en/byoc', 'docs-byoc'),
      expected: 'translation-publication-report.js: validation receipts must use canonical tracked commands',
    },
  ]

  for (const fixture of cases) {
    const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'guides-helper-policy-'))
    try {
      const file = path.join(directory, 'mutated.js')
      fs.writeFileSync(file, fixture.source)
      assert.ok(validateWorkflowPolicies(sourceDirectory, { [fixture.option]: file }).includes(fixture.expected), fixture.expected)
    } finally {
      fs.rmSync(directory, { recursive: true, force: true })
    }
  }
})

test('workflow policy rejects paid translation or matrices before immutable validation', () => {
  const sourceDirectory = path.join(process.cwd(), '.github/workflows')
  const cases = [
    {
      file: '_translate-content-group.yml',
      mutate(workflow) {
        const steps = workflow.jobs.translate.steps
        const agentsIndex = steps.findIndex(step => step.name === 'Run translation agents')
        const [agents] = steps.splice(agentsIndex, 1)
        steps.splice(steps.findIndex(step => step.name === 'Build group translation manifest'), 0, agents)
      },
      expected: '_translate-content-group.yml: paid translation must follow immutable identity, source delta, mode, and manifest validation',
    },
    {
      file: '_translate-content-group.yml',
      mutate(workflow) {
        const preflight = workflow.jobs.translate.steps.find(step => step.name === 'Resolve current recovery compatibility')
        preflight.if = "${{ inputs.should_translate && inputs.recovery_bundle_artifact_name != '' && steps.manifest.outputs.count != '0' }}"
      },
      expected: '_translate-content-group.yml: every requested recovery path must pass the full-retranslation admission gate before agents',
    },
    {
      file: '_translate-content-group.yml',
      mutate(workflow) {
        const steps = workflow.jobs.translate.steps
        const materializeIndex = steps.findIndex(step => step.name === 'Materialize target baseline translation state')
        const [materialize] = steps.splice(materializeIndex, 1)
        steps.splice(steps.findIndex(step => step.name === 'Resolve effective translation mode') + 1, 0, materialize)
      },
      expected: '_translate-content-group.yml: paid translation must follow immutable identity, source delta, mode, and manifest validation',
    },
    {
      file: 'translate-codex.yml',
      mutate(workflow) { workflow.jobs.translate_sdk.needs = [] },
      expected: 'translate-codex.yml: translation matrices must wait for complete handoff repository validation',
    },
  ]

  for (const fixture of cases) {
    const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'translation-order-policy-'))
    try {
      fs.cpSync(sourceDirectory, directory, { recursive: true })
      const file = path.join(directory, fixture.file)
      const workflow = yaml.load(fs.readFileSync(file, 'utf8'))
      fixture.mutate(workflow)
      fs.writeFileSync(file, yaml.dump(workflow, { lineWidth: -1, noRefs: true }))
      assert.ok(validateWorkflowPolicies(directory).includes(fixture.expected), fixture.expected)
    } finally {
      fs.rmSync(directory, { recursive: true, force: true })
    }
  }
})


test('reusable translation producer creates group-scoped checkpoint artifacts without publishing', () => {
  const source = fs.readFileSync(path.join(process.cwd(), '.github/workflows/_translate-content-group.yml'), 'utf8')
  const workflow = yaml.load(source)
  const steps = workflow.jobs.translate.steps
  const numbered = steps.find(step => step.name === 'Validate translated batch outputs')
  const unbatched = steps.find(step => step.name === 'Validate unbatched translated group')
  const checkpoint = steps.find(step => step.name === 'Create validated translation checkpoints')
  const checkpointIndex = steps.findIndex(step => step.name === 'Create validated translation checkpoints')
  const checkpointUploadIndex = steps.findIndex(step => step.name === 'Upload translation checkpoint')
  const readyIndex = steps.findIndex(step => step.name === 'Create immutable Translation ready descriptor')
  const readyUploadIndex = steps.findIndex(step => step.name === 'Upload immutable Translation ready descriptor')
  const result = steps.find(step => step.name === 'Emit translation result')
  const failureGate = steps.find(step => step.name === 'Fail unsuccessful translation')

  for (const input of ['target', 'group', 'tooling_sha', 'source_baseline_sha', 'source_checkpoint_sha', 'should_translate']) assert.match(source, new RegExp(`^      ${input}:`, 'm'))
  for (const output of ['status', 'artifact_name', 'baseline_artifact_name', 'translated_count']) assert.match(source, new RegExp(`^      ${output}:`, 'm'))
  assert.match(source, /^  contents: read$/m)
  assert.match(source, /actions\/checkout@v5[\s\S]*ref: \$\{\{ inputs\.tooling_sha \}\}/)
  assert.match(source, /restore-generated-state\.sh --exact --ref "\$SOURCE_CHECKPOINT_SHA"/)
  assert.match(source, /sourceChanges\.js --repository "\$GITHUB_WORKSPACE" --source-baseline-sha "\$SOURCE_BASELINE_SHA" --source-checkpoint-sha "\$SOURCE_CHECKPOINT_SHA" --target "\$TRANSLATION_TARGET" --group "\$GROUP" --output tmp\/source-changes\.json/)
  assert.doesNotMatch(source, /git diff[^\n]*(?:TOOLING_SHA|MASTER_SHA|tooling_sha)/)
  assert.match(source, /prepare-reconciliation-plan\.js[\s\S]*--target "\$TRANSLATION_TARGET"[\s\S]*apply-reconciliation-plan\.js/)
  assert.match(source, /manifest\.js[\s\S]*--group "\$GROUP"[\s\S]*--source-checkpoint-sha "\$SOURCE_CHECKPOINT_SHA"[\s\S]*--source-changes tmp\/source-changes\.json/)
  assert.match(source, /steps\.reconciliation\.outputs\.has_mutation == 'true'/)
  assert.match(source, /\(steps\.agents\.outputs\.failed_count \|\| '0'\) != '0'/)
  assert.match(source, /agentRunner\.js[\s\S]*TRANSLATION_ALLOW_PARTIAL: "true"/)
  for (const artifactPrefix of ['translation-checkpoint', 'translation-baseline', 'translation-report', 'translation-recovery']) {
    assert.match(
      source,
      new RegExp(`${artifactPrefix}-\\$\\{\\{ inputs\\.target \\}\\}-\\$\\{\\{ inputs\\.group \\}\\}`),
      `${artifactPrefix} artifacts must include target and group`,
    )
  }
  assert.match(source, /artifact_name="translation-checkpoint-\$TRANSLATION_TARGET-\$GROUP-/)
  assert.match(source, /baseline_artifact_name="translation-baseline-\$TRANSLATION_TARGET-\$GROUP-/)

  assert.ok(numbered, 'numbered Guides batches need a dedicated local-output validation step')
  assert.match(numbered.if, /inputs\.should_translate/)
  assert.match(numbered.if, /inputs\.group == 'guides'/)
  assert.match(numbered.if, /inputs\.batch_number > 0/)
  assert.match(numbered.if, /steps\.agents\.outputs\.translated_count \|\| '0'/)
  assert.match(numbered.if, /steps\.agents\.outputs\.failed_count \|\| '0'/)
  assert.match(numbered.if, /steps\.reconciliation\.outputs\.has_mutation == 'true'/)
  assert.doesNotMatch(numbered.run, /mdx-parse|validate-mdx|validate-translated-coverage|pnpm run build:en/)
  assert.match(numbered.run, /translation-batch-input\.js validate --input "\$RUNNER_TEMP\/translation-batch-input\.json"/)
  assert.match(numbered.run, /validate-translation-batch-outputs\.js[\s\S]*--manifest tmp\/translation-manifest\.json[\s\S]*--report tmp\/translation-report\.json[\s\S]*--batch-input "\$RUNNER_TEMP\/translation-batch-input\.json"[\s\S]*--workspace "\$GITHUB_WORKSPACE"[\s\S]*--baseline "\$BASELINE_DIR"[\s\S]*--reconciliation-plan tmp\/reconciliation-plan\.json[\s\S]*--agents-outcome "\$AGENTS_OUTCOME"[\s\S]*--translated-count "\$TRANSLATED_COUNT"[\s\S]*--failed-count "\$FAILED_COUNT"[\s\S]*--remaining-count "\$REMAINING_COUNT"/)
  assert.match(numbered.run, /--baseline "\$BASELINE_DIR"/)

  assert.ok(unbatched, 'unbatched translations need group-local validation')
  assert.match(unbatched.if, /inputs\.batch_number == 0/)
  assert.match(unbatched.if, /steps\.agents\.outputs\.failed_count \|\| '0'/)
  assert.match(unbatched.run, /validate-unbatched-translation-outputs\.js[\s\S]*--manifest tmp\/translation-manifest\.json[\s\S]*--report tmp\/translation-report\.json[\s\S]*--workspace "\$GITHUB_WORKSPACE"[\s\S]*--baseline "\$BASELINE_DIR"[\s\S]*--agents-outcome "\$AGENTS_OUTCOME"[\s\S]*--translated-count "\$TRANSLATED_COUNT"[\s\S]*--failed-count "\$FAILED_COUNT"[\s\S]*--remaining-count "\$REMAINING_COUNT"/)
  assert.match(unbatched.run, /validate-unbatched-translation-outputs\.js[\s\S]*if \[\[ "\$TRANSLATION_TARGET" == ja-JP && "\$FAILED_COUNT" != 0 \]\]; then[\s\S]*validate-group\.js --target "\$TRANSLATION_TARGET" --group "\$GROUP" --allow-pending[\s\S]*else[\s\S]*validate-group\.js --target "\$TRANSLATION_TARGET" --group "\$GROUP"[\s\S]*fi/)
  assert.doesNotMatch(unbatched.run, /validate-reference|reference-manifest|build:(?:en|zh-CN)/)
  for (const validationIndex of [steps.indexOf(numbered), steps.indexOf(unbatched)]) {
    assert.ok(validationIndex < checkpointIndex)
    assert.ok(validationIndex < checkpointUploadIndex)
    assert.ok(validationIndex < readyIndex)
    assert.ok(validationIndex < readyUploadIndex)
  }

  assert.match(checkpoint.run, /--include-translation-cache/)
  assert.match(checkpoint.if, /inputs\.batch_number == 0/)
  assert.match(checkpoint.if, /steps\.agents\.outcome == 'skipped'/)
  assert.match(checkpoint.run, /--translation-target "\$TRANSLATION_TARGET"[\s\S]*--source-checkpoint-sha "\$SOURCE_CHECKPOINT_SHA"[\s\S]*--tooling-sha "\$TOOLING_SHA"/)
  assert.match(checkpoint.run, /validate-checkpoint-artifact\.js --artifact "\$BASELINE_CHECKPOINT_DIR"/)
  assert.match(checkpoint.run, /validate-checkpoint-artifact\.js --artifact "\$CHECKPOINT_DIR"/)
  assert.match(checkpoint.run, /if \(\( \$\{\{ inputs\.batch_number \}\} > 0 \)\) && \[\[ "\$GROUP" == guides \]\]; then[\s\S]*validate-translation-batch\.js[\s\S]*--artifact "\$CHECKPOINT_DIR"[\s\S]*--baseline "\$BASELINE_CHECKPOINT_DIR"[\s\S]*--batch-number "\$\{\{ inputs\.batch_number \}\}"[\s\S]*--batch-count "\$\{\{ inputs\.batch_count \}\}"[\s\S]*\n\s*fi/)

  assert.match(source, /translation-checkpoint-\$\{\{ inputs\.target \}\}-\$\{\{ inputs\.group \}\}-\$\{\{ github\.run_id \}\}/)
  assert.match(source, /translation-baseline-\$\{\{ inputs\.target \}\}-\$\{\{ inputs\.group \}\}-\$\{\{ github\.run_id \}\}/)
  assert.match(source, /id: result[\s\S]*if: \$\{\{ always\(\) \}\}/)
  assert.match(result.run, /steps\.agents\.outputs\.remaining_count \|\| '0'[\s\S]*== 0/)
  assert.match(result.run, /candidate_count="\$\{\{ steps\.manifest\.outputs\.count \|\| '0' \}\}"/)
  assert.match(result.run, /translated_count \+ failed_count == candidate_count/)
  assert.doesNotMatch(result.run, /\bfailed_count\s*==\s*0/)
  assert.match(result.run, /steps\.agents\.outcome[\s\S]*== success/)
  assert.match(result.run, /steps\.agents\.outcome[\s\S]*== skipped/)
  assert.equal(failureGate.if, "${{ always() && steps.result.outputs.status == 'failed' }}")
  for (const status of ['translation_ready', 'no_changes', 'failed']) assert.match(source, new RegExp(`status=${status}`))
  assert.doesNotMatch(source, /git push|git-auto-commit|contents: write/)
})

test('unbatched validation composes authenticated terminal coverage before the explicit Japanese pending exception', () => {
  const workflow = yaml.load(fs.readFileSync('.github/workflows/_translate-content-group.yml', 'utf8'))
  const run = workflow.jobs.translate.steps.find(step => step.name === 'Validate unbatched translated group').run
  const execute = ({target, failedCount, preflightExit = 0}) => {
    const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'unbatched-composed-validation-'))
    const trace = path.join(directory, 'trace.txt')
    const script = [
      'node() {',
      '  printf \'%s\\n\' "$*" >> "$TRACE_FILE"',
      '  if [[ "$1" == scripts/docs-workflow/validate-unbatched-translation-outputs.js ]]; then return "$PREFLIGHT_EXIT"; fi',
      '  return 0',
      '}',
      run,
    ].join('\n')
    try {
      const result = spawnSync('bash', ['-c', script], {
        encoding: 'utf8',
        env: {
          ...process.env,
          TRACE_FILE: trace,
          PREFLIGHT_EXIT: String(preflightExit),
          TRANSLATION_TARGET: target,
          GROUP: 'guides',
          GITHUB_WORKSPACE: process.cwd(),
          BASELINE_DIR: directory,
          AGENTS_OUTCOME: 'success',
          TRANSLATED_COUNT: failedCount === 0 ? '2' : '1',
          FAILED_COUNT: String(failedCount),
          REMAINING_COUNT: '0',
        },
      })
      const calls = fs.existsSync(trace) ? fs.readFileSync(trace, 'utf8').trim().split('\n').filter(Boolean) : []
      return {result, calls}
    } finally {
      fs.rmSync(directory, {recursive: true, force: true})
    }
  }

  let execution = execute({target: 'ja-JP', failedCount: 1})
  assert.equal(execution.result.status, 0, execution.result.stderr)
  assert.equal(execution.calls.length, 2)
  assert.match(execution.calls[1], /validate-group\.js --target ja-JP --group guides --allow-pending$/)

  execution = execute({target: 'ja-JP', failedCount: 0})
  assert.equal(execution.result.status, 0, execution.result.stderr)
  assert.equal(execution.calls.length, 2)
  assert.match(execution.calls[1], /validate-group\.js --target ja-JP --group guides$/)
  assert.doesNotMatch(execution.calls[1], /allow-pending/)

  execution = execute({target: 'zh-CN-reference', failedCount: 1})
  assert.equal(execution.result.status, 0, execution.result.stderr)
  assert.equal(execution.calls.length, 2)
  assert.doesNotMatch(execution.calls[1], /allow-pending/)

  for (const rejectedContract of ['remaining work', 'incomplete coverage', 'unknown failure']) {
    execution = execute({target: 'ja-JP', failedCount: 1, preflightExit: 1})
    assert.notEqual(execution.result.status, 0, rejectedContract)
    assert.equal(execution.calls.length, 1, rejectedContract)
    assert.match(execution.calls[0], /validate-unbatched-translation-outputs\.js/, rejectedContract)
  }
})

test('workflow policy rejects numbered translation batch validation regressions', () => {
  const sourceDirectory = path.join(process.cwd(), '.github/workflows')
  const workflowName = '_translate-content-group.yml'
  const cases = [
    {
      mutate(steps) { steps.find(step => step.name === 'Validate translated batch outputs').run += '\nnode scripts/validate-translated-coverage.js --group "$GROUP"' },
      expected: `${workflowName}: numbered Guides batches must not run full-tree translated coverage`,
    },
    {
      mutate(steps) { steps.find(step => step.name === 'Validate translated batch outputs').if = "${{ inputs.should_translate && inputs.group == 'guides' && (inputs.batch_number > 0 || inputs.batch_number == 0) && (steps.agents.outputs.translated_count != '0' || steps.reconciliation.outputs.has_mutation == 'true') }}" },
      expected: `${workflowName}: numbered Guides batches must use the dedicated mutation-aware local validation step`,
    },
    {
      mutate(steps) { steps.find(step => step.name === 'Validate unbatched translated group').if = '${{ inputs.should_translate }}' },
      expected: `${workflowName}: full translated validation must be restricted to unbatched runs`,
    },
    {
      mutate(steps) { steps.find(step => step.name === 'Validate unbatched translated group').if = '${{ inputs.should_translate && (inputs.batch_number == 0 || inputs.batch_number > 0) }}' },
      expected: `${workflowName}: full translated validation must be restricted to unbatched runs`,
    },
    {
      mutate(steps) { steps.find(step => step.name === 'Mark completed translation bootstrap').if = steps.find(step => step.name === 'Mark completed translation bootstrap').if.replace("inputs.batch_number == 0 &&", '') },
      expected: `${workflowName}: bootstrap markers must require batch zero, full or safe repair mode, zero remaining work, successful validation, and non-Japanese target`,
    },
    {
      mutate(steps) { steps.find(step => step.name === 'Mark completed translation bootstrap').if = steps.find(step => step.name === 'Mark completed translation bootstrap').if.replace("(steps.mode.outputs.effective_mode == 'full' || steps.mode.outputs.bootstrap_status == 'safe_repair') &&", '') },
      expected: `${workflowName}: bootstrap markers must require batch zero, full or safe repair mode, zero remaining work, successful validation, and non-Japanese target`,
    },
    {
      mutate(steps) { steps.find(step => step.name === 'Mark completed translation bootstrap').if = steps.find(step => step.name === 'Mark completed translation bootstrap').if.replace("(steps.agents.outputs.remaining_count || '0') == '0' &&", '') },
      expected: `${workflowName}: bootstrap markers must require batch zero, full or safe repair mode, zero remaining work, successful validation, and non-Japanese target`,
    },
    {
      mutate(steps) { steps.find(step => step.name === 'Mark completed translation bootstrap').if = steps.find(step => step.name === 'Mark completed translation bootstrap').if.replace("steps.unbatched_validation.outcome == 'success' &&", '') },
      expected: `${workflowName}: bootstrap markers must require batch zero, full or safe repair mode, zero remaining work, successful validation, and non-Japanese target`,
    },
    {
      mutate(steps) { steps.find(step => step.name === 'Mark completed translation bootstrap').if = steps.find(step => step.name === 'Mark completed translation bootstrap').if.replace("inputs.target != 'ja-JP'", '') },
      expected: `${workflowName}: bootstrap markers must require batch zero, full or safe repair mode, zero remaining work, successful validation, and non-Japanese target`,
    },
    {
      mutate(steps) { steps.find(step => step.name === 'Validate translated batch outputs').run = 'node scripts/docs-workflow/translation-batch-input.js validate --input tmp/translation-batch-input.json' },
      expected: `${workflowName}: numbered Guides batches must validate agent report evidence and exact candidate output files`,
    },
    {
      // The canonical batch input must stay in RUNNER_TEMP: a repository
      // tmp/ copy is writable by translation agents and took down run
      // 37898506986 when an agent deleted it mid-batch.
      mutate(steps) {
        const step = steps.find(step => step.name === 'Validate translated batch outputs')
        step.run = step.run.replaceAll('"$RUNNER_TEMP/translation-batch-input.json"', 'tmp/translation-batch-input.json')
      },
      expected: `${workflowName}: numbered Guides batches must validate the canonical batch input`,
    },
    {
      mutate(steps) { steps.find(step => step.name === 'Validate unbatched translated group').run = 'node scripts/translation/validate-group.js --target "$TRANSLATION_TARGET" --group "$GROUP"' },
      expected: `${workflowName}: unbatched translations must authenticate terminal agent reports and target-owned outputs`,
    },
    {
      mutate(steps) {
        steps.find(step => step.name === 'Validate unbatched translated group').run = steps.find(step => step.name === 'Validate unbatched translated group').run
          .replace(/if \[\[ "\$TRANSLATION_TARGET" == ja-JP[\s\S]*?fi/, 'node scripts/translation/validate-group.js --target "$TRANSLATION_TARGET" --group "$GROUP" --allow-pending')
      },
      expected: `${workflowName}: only authenticated unbatched Japanese failures may bypass strict translation freshness`,
    },
    ...['Validate translated batch outputs', 'Validate unbatched translated group'].map(validationName => ({
      mutate(steps) {
        const validationIndex = steps.findIndex(step => step.name === validationName)
        const [validation] = steps.splice(validationIndex, 1)
        const readyUploadIndex = steps.findIndex(step => step.name === 'Upload immutable Translation ready descriptor')
        steps.splice(readyUploadIndex + 1, 0, validation)
      },
      expected: `${workflowName}: Translation validators must precede checkpoint and ready-descriptor materialization`,
    })),
    {
      mutate(steps) { steps.find(step => step.name === 'Create validated translation checkpoints').run = steps.find(step => step.name === 'Create validated translation checkpoints').run.replace(/\n\s*node scripts\/docs-workflow\/validate-translation-batch\.js[\s\S]*?--batch-count "\$\{\{ inputs\.batch_count \}\}"/, '') },
      expected: `${workflowName}: numbered Guides checkpoints must validate baseline/result pair identity`,
    },
    {
      mutate(steps) { steps.find(step => step.name === 'Create validated translation checkpoints').run += '\npnpm run build:en' },
      expected: `${workflowName}: translation producer must not run whole-site build commands`,
    },
    {
      mutate(steps) { steps.find(step => step.name === 'Validate translated batch outputs').run += '\nnpx docusaurus build' },
      expected: `${workflowName}: translation producer must not run whole-site build commands`,
    },
    {
      mutate(steps) { steps.find(step => step.name === 'Create validated translation checkpoints').run += '\nnpm run build' },
      expected: `${workflowName}: translation producer must not run whole-site build commands`,
    },
    {
      mutate(steps) { steps.find(step => step.name === 'Run translation agents').run += '\nyarn build' },
      expected: `${workflowName}: translation producer must not run whole-site build commands`,
    },
    {
      mutate(steps) { steps.find(step => step.name === 'Validate translated batch outputs').run += '\npnpm exec docusaurus build' },
      expected: `${workflowName}: translation producer must not run whole-site build commands`,
    },
    {
      mutate(steps) { steps.find(step => step.name === 'Validate translated batch outputs').run += '\ndocusaurus build' },
      expected: `${workflowName}: translation producer must not run whole-site build commands`,
    },
    ...[
      'npm --prefix . run build',
      'pnpm --dir . run build',
      'yarn --cwd . build',
      'npx -p @docusaurus/core docusaurus build',
    ].map(command => ({
      mutate(steps) { steps.find(step => step.name === 'Validate translated batch outputs').run += `\n${command}` },
      expected: `${workflowName}: translation producer must not run whole-site build commands`,
    })),
  ]

  for (const fixture of cases) {
    const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'numbered-translation-policy-'))
    try {
      fs.cpSync(sourceDirectory, directory, { recursive: true })
      const file = path.join(directory, workflowName)
      const workflow = yaml.load(fs.readFileSync(file, 'utf8'))
      fixture.mutate(workflow.jobs.translate.steps)
      fs.writeFileSync(file, yaml.dump(workflow, { lineWidth: -1, noRefs: true }))
      assert.ok(validateWorkflowPolicies(directory).includes(fixture.expected), fixture.expected)
    } finally {
      fs.rmSync(directory, { recursive: true, force: true })
    }
  }
})

test('durable translation batch preparation uses the same source delta as batch execution', () => {
  const workflow = fs.readFileSync(path.join(process.cwd(), '.github/workflows/_prepare-translation-batches.yml'), 'utf8')
  const parsed = yaml.load(workflow)
  const steps = parsed.jobs.prepare.steps
  const pnpmSetupIndex = steps.findIndex(step => step.uses === 'pnpm/action-setup@v5')
  const nodeSetupIndex = steps.findIndex(step => step.uses === 'actions/setup-node@v5')
  const installIndex = steps.findIndex(step => step.name === 'Install dependencies')
  const materializeIndex = steps.findIndex(step => step.name === 'Materialize immutable translation source')
  assert.ok(pnpmSetupIndex < nodeSetupIndex && nodeSetupIndex < installIndex && installIndex < materializeIndex)
  assert.deepEqual(parsed.on.workflow_call.inputs.target_baseline_sha, {required: false, type: 'string', default: ''})
  assert.equal(parsed.jobs.prepare.env.TARGET_BASELINE_SHA, '${{ inputs.target_baseline_sha || inputs.source_checkpoint_sha }}')
  assert.match(steps[materializeIndex].run, /git worktree add --detach "\$target_baseline_dir" "\$TARGET_BASELINE_SHA"/)
  assert.match(steps[materializeIndex].run, /materialize-translation-baseline\.js[\s\S]*--baseline "\$target_baseline_dir"/)
  assert.match(workflow, /sourceChanges\.js --repository "\$GITHUB_WORKSPACE" --source-baseline-sha "\$SOURCE_BASELINE_SHA" --source-checkpoint-sha "\$SOURCE_CHECKPOINT_SHA" --target "\$TRANSLATION_TARGET" --group "\$GROUP" --output tmp\/source-changes\.json/)
  assert.doesNotMatch(workflow, /git diff[^\n]*(?:TOOLING_SHA|MASTER_SHA|tooling_sha)/)
  assert.match(workflow, /manifest\.js[\s\S]*--source-changes tmp\/source-changes\.json/)
})

test('fetch preparation proves publication readiness before paid work starts', () => {
  const workflow = yaml.load(fs.readFileSync(path.join(process.cwd(), '.github/workflows/fetch-docs.yml'), 'utf8'))
  const steps = workflow.jobs.prepare.steps
  const checkout = steps[0]
  assert.equal(checkout.uses, 'actions/checkout@v5')
  assert.equal(checkout.with.ref, '${{ github.sha }}')
  assert.equal(checkout.with['fetch-depth'], 1)
  const installIndex = steps.findIndex(step => step.run === 'pnpm install --frozen-lockfile')
  const readinessIndex = steps.findIndex(step => step.name === 'Verify publication readiness')
  const inventoryIndex = steps.findIndex(step => step.name === 'Verify immutable target localization inventory')
  const cardIndex = steps.findIndex(step => step.name === 'Create progress card')
  assert.ok(installIndex >= 0 && readinessIndex > installIndex && inventoryIndex > readinessIndex && inventoryIndex < cardIndex)
  const command = steps[readinessIndex].run
  assert.equal(command, 'node --test scripts/build/write-provenance.test.mjs scripts/doc-publish-bot/manualConfig.test.js scripts/docs-workflow/content-groups.test.js scripts/docs-workflow/fetch-reference-reconciliation.test.js scripts/docs-workflow/guides-cache-generation-lifecycle.test.js scripts/docs-workflow/guides-render-readiness.test.js scripts/docs-workflow/prepare-content-group-workspace.test.js scripts/restore-generated-state.test.js scripts/validate-workflow-policy.test.js')
  const inventory = steps[inventoryIndex]
  assert.equal(inventory.if, "${{ steps.refs.outputs.publish == 'true' }}")
  assert.equal(inventory.env.INITIAL_TARGET_SHA, '${{ steps.refs.outputs.initial_target_sha }}')
  assert.equal(inventory.env.TOOLING_SHA, '${{ steps.refs.outputs.tooling_sha }}')
  assert.equal(inventory.env.TARGET_BRANCH, '${{ steps.refs.outputs.target_branch }}')
  assert.match(inventory.run, /git fetch --no-tags origin "\$INITIAL_TARGET_SHA"/)
  assert.match(inventory.run, /restore-generated-state\.sh --exact --ref "\$INITIAL_TARGET_SHA"/)
  assert.match(inventory.run, /pnpm check:localization-input-inventory/)
  assert.match(inventory.run, /if \[\[ "\$\(git rev-parse --is-shallow-repository\)" == true \]\]; then[\s\S]*git fetch --no-tags --unshallow origin "\+refs\/heads\/\$TARGET_BRANCH:refs\/remotes\/origin\/\$TARGET_BRANCH"/)
  assert.match(inventory.run, /repair-fetch-dev\.js repair[\s\S]*--target-branch "\$TARGET_BRANCH"[\s\S]*--remote origin/)
  assert.match(inventory.run, /repaired_target_sha=\$\(git rev-parse "refs\/remotes\/origin\/\$TARGET_BRANCH\^\{commit\}"\)/)
  assert.match(inventory.run, /restore-generated-state\.sh --exact --ref "\$repaired_target_sha"/)
  assert.equal(workflow.jobs.prepare.permissions.contents, 'write')
})

test('record_pending_reconciliation runs for published runs when the selected groups yield translation units', () => {
  const workflow = yaml.load(fs.readFileSync(path.join(process.cwd(), '.github/workflows/fetch-docs.yml'), 'utf8'))
  assert.equal(
    workflow.jobs.prepare.outputs.has_translation_units,
    '${{ steps.translation_units.outputs.has_translation_units }}',
  )
  const condition = String(workflow.jobs.record_pending_reconciliation.if)
  assert.match(condition, /always\(\)/)
  assert.match(condition, /needs\.prepare\.outputs\.publish == 'true'/)
  assert.match(condition, /needs\.prepare\.outputs\.has_translation_units == 'true'/)
  assert.match(condition, /needs\.publish_ready\.result == 'success'/)
  assert.match(condition, /needs\.reconcile_reference_state\.result == 'success'/)
})

test('print-workflow-groups detects whether selected groups yield translation units', () => {
  const run = (group) => spawnSync(
    process.execPath,
    ['scripts/docs-workflow/print-workflow-groups.js', '--has-translation-units', group],
    {encoding: 'utf8'},
  )
  assert.equal(run('rest').stdout, 'false')
  assert.equal(run('python').stdout, 'true')
  assert.equal(run('all').stdout, 'true')
  assert.equal(run('guides').stdout, 'true')
  assert.equal(run('rest,python').stdout, 'true')
})

test('workflow policy rejects pending reconciliation evidence for groups without translation units', () => {
  const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'pending-reconciliation-policy-'))
  try {
    fs.cpSync('.github/workflows', directory, {recursive: true})
    const file = path.join(directory, 'fetch-docs.yml')
    const original = fs.readFileSync(file, 'utf8')
    const mutated = original.replace("needs.prepare.outputs.has_translation_units == 'true' && ", '')
    assert.notEqual(mutated, original)
    fs.writeFileSync(file, mutated)
    assert.ok(validateWorkflowPolicies(directory).includes(
      'fetch-docs.yml: pending reconciliation evidence must be recorded only for published groups that actually yield translation units',
    ))
  } finally {
    fs.rmSync(directory, {recursive: true, force: true})
  }
})

test('workflow policy rejects fetch preparation without immutable inventory preflight', () => {
  const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'fetch-inventory-preflight-policy-'))
  try {
    fs.cpSync('.github/workflows', directory, {recursive: true})
    const file = path.join(directory, 'fetch-docs.yml')
    const original = fs.readFileSync(file, 'utf8')
    const mutated = original.replace('          pnpm check:localization-input-inventory\n', '          echo skipped localization inventory preflight\n')
    assert.notEqual(mutated, original)
    fs.writeFileSync(file, mutated)
    assert.ok(validateWorkflowPolicies(directory).includes(
      'fetch-docs.yml: prepare must validate the immutable target localization inventory before paid work starts',
    ))
  } finally {
    fs.rmSync(directory, {recursive: true, force: true})
  }
})

test('workflow policy rejects fetch preparation without inventory self-heal', () => {
  const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'fetch-inventory-selfheal-policy-'))
  try {
    fs.cpSync('.github/workflows', directory, {recursive: true})
    const file = path.join(directory, 'fetch-docs.yml')
    const original = fs.readFileSync(file, 'utf8')
    const mutated = original.replace(
      '            --target-branch "$TARGET_BRANCH" \\\n            --remote origin',
      '            --target-branch "$TARGET_BRANCH"',
    )
    assert.notEqual(mutated, original)
    fs.writeFileSync(file, mutated)
    assert.ok(validateWorkflowPolicies(directory).includes(
      'fetch-docs.yml: prepare must self-heal a stale inventory via repair-fetch-dev and re-validate the repaired target tip',
    ))
  } finally {
    fs.rmSync(directory, {recursive: true, force: true})
  }
})

test('workflow policy rejects fetch preparation self-heal that invokes repair-fetch-dev on a shallow clone without unshallowing', () => {
  const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'fetch-inventory-unshallow-policy-'))
  try {
    fs.cpSync('.github/workflows', directory, {recursive: true})
    const file = path.join(directory, 'fetch-docs.yml')
    const original = fs.readFileSync(file, 'utf8')
    const mutated = original.replace(
      '          if [[ "$(git rev-parse --is-shallow-repository)" == true ]]; then\n' +
      '            git fetch --no-tags --unshallow origin "+refs/heads/$TARGET_BRANCH:refs/remotes/origin/$TARGET_BRANCH"\n' +
      '          fi\n',
      '',
    )
    assert.notEqual(mutated, original)
    fs.writeFileSync(file, mutated)
    assert.ok(validateWorkflowPolicies(directory).includes(
      'fetch-docs.yml: prepare must self-heal a stale inventory via repair-fetch-dev and re-validate the repaired target tip',
    ))
  } finally {
    fs.rmSync(directory, {recursive: true, force: true})
  }
})

test('workflow policy rejects reintroduced retired translation handoff jobs or the run_translations input', () => {
  const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'retired-handoff-policy-'))
  try {
    fs.cpSync('.github/workflows', directory, {recursive: true})
    const file = path.join(directory, 'fetch-docs.yml')
    const original = fs.readFileSync(file, 'utf8')
    fs.writeFileSync(file, original.replace('  verify:', '  reconciliation_preflight:\n    runs-on: ubuntu-latest\n    steps:\n      - run: echo stale\n\n  verify:'))
    assert.ok(validateWorkflowPolicies(directory).some(error => error.includes('retired translation handoff job must not return: reconciliation_preflight')))
    const withInput = original.replace('      artifact_retention_days:', '      run_translations:\n        description: retired\n        type: boolean\n        default: false\n      artifact_retention_days:')
    fs.writeFileSync(file, withInput)
    assert.ok(validateWorkflowPolicies(directory).some(error => error.includes('run_translations input is retired')))
  } finally {
    fs.rmSync(directory, {recursive: true, force: true})
  }
})

test('fetch workflow owns only source production and never dispatches translation', () => {
  const file = path.join(process.cwd(), '.github/workflows/fetch-docs.yml')
  const source = fs.readFileSync(file, 'utf8')
  const workflow = yaml.load(source)
  for (const forbidden of [
    '_translate-content-group.yml', '_prepare-translation-batches.yml', '_publish-translation-batches.yml',
    'translate-content.yml', 'TRANSLATION_AGENT_API_KEY', 'REVIEW_AGENT_API_KEY',
  ]) assert.doesNotMatch(source, new RegExp(forbidden.replaceAll('.', '\\.'), 'u'))
  assert.equal((source.match(/gh workflow run translate-codex\.yml/g) || []).length, 0)
  assert.equal(workflow.jobs.prepare_translation_handoff, undefined)
  assert.equal(workflow.jobs.dispatch_translations, undefined)
  assert.equal(workflow.jobs.source_publication_barrier, undefined)
  assert.doesNotMatch(source, /translation-handoff\.js|handoff_json|docs-translation-handoff/)
  assert.doesNotMatch(source, /Translate manuals|Publish translations|Publish [a-z]+ translation/)
  assert.doesNotMatch(source, /"Handoff"/)
  assert.match(source, /Zilliz Cloud Docs Build/)
  assert.doesNotMatch(source, /Translate manuals|Publish translations|Dispatch downstream translation/)
})

test('PR-ready Fetch workflow contains no canary-only configuration', () => {
  const source = fs.readFileSync('.github/workflows/fetch-docs.yml', 'utf8')
  const workflow = yaml.load(source)
  const refs = workflow.jobs.prepare.steps.find(step => step.id === 'refs')
  const aggregate = workflow.jobs.aggregate.steps.find(step => step.id === 'aggregate')

  assert.equal(workflow.on.workflow_dispatch.inputs.canary_suppress_translation_dispatch, undefined)
  assert.equal(refs.env.TARGET_BRANCH, "${{ github.event_name == 'workflow_dispatch' && github.event.inputs.target_branch || 'dev' }}")
  assert.equal(refs.env.CANARY_SUPPRESS_TRANSLATION_DISPATCH, undefined)
  assert.equal(workflow.jobs.prepare.outputs.canary_suppress_translation_dispatch, undefined)
  assert.equal(aggregate.env.TRANSLATION_HANDOFF_REQUESTED, undefined)
  assert.doesNotMatch(source, /canary_suppress_translation_dispatch|fetch-publication-fifo-p0-canary-dev|production\s+shadow|publish_ready_shadow/iu)
})

test('workflow policy rejects reintroduced canary-only configuration', () => {
  const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'fetch-canary-policy-'))
  try {
    fs.cpSync('.github/workflows', directory, {recursive: true})
    const file = path.join(directory, 'fetch-docs.yml')
    const original = fs.readFileSync(file, 'utf8')
    fs.writeFileSync(file, original.replace('name: fetch lark docs', 'name: fetch lark docs\n# publish_ready_shadow'))
    assert.ok(validateWorkflowPolicies(directory).some(error => error.includes('must not contain temporary canary, shadow, or handoff configuration')))
  } finally {
    fs.rmSync(directory, {recursive: true, force: true})
  }
})

test('workflow policy rejects embedded translation and an unvalidated downstream dispatch', () => {
  const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'translation-handoff-policy-'))
  try {
    fs.cpSync('.github/workflows', directory, {recursive: true})
    const file = path.join(directory, 'fetch-docs.yml')
    const original = fs.readFileSync(file, 'utf8')
    fs.writeFileSync(file, original.replace('  verify:', '  embedded_translation:\n    uses: ./.github/workflows/_translate-content-group.yml\n\n  verify:'))
    assert.ok(validateWorkflowPolicies(directory).some(error => error.includes('must not embed translation implementation')))
    fs.writeFileSync(file, original.replace('  verify:', '  rogue_dispatch:\n    run: gh workflow run translate-codex.yml --repo "$GITHUB_REPOSITORY"\n\n  verify:'))
    assert.ok(validateWorkflowPolicies(directory).some(error => error.includes('must not dispatch translate-codex.yml')))
  } finally {
    fs.rmSync(directory, {recursive: true, force: true})
  }
})

test('Chinese Guides remains a direct site-qualified source lane', () => {
  const workflow = yaml.load(fs.readFileSync('.github/workflows/fetch-docs.yml', 'utf8'))
  assert.equal(workflow.jobs.produce_zh_guides_sources.with.site, 'zh-CN')
  assert.equal(workflow.jobs.render_zh_guides_tables.with.site, 'zh-CN')
  assert.equal(workflow.jobs.produce_zh_guides.with.site, 'zh-CN')
  assert.equal(workflow.jobs.produce_zh_guides.with.publication_unit_key, 'source/guides-zh-CN')
  assert.equal(workflow.jobs.publish_zh_guides, undefined)
})

test('Fetch grants both reusable Guides assembly jobs their exact cache permission contract', () => {
  const workflow = yaml.load(fs.readFileSync('.github/workflows/fetch-docs.yml', 'utf8'))
  for (const job of ['produce_guides', 'produce_zh_guides']) {
    assert.deepEqual(workflow.jobs[job].permissions, {actions: 'write', contents: 'read'}, job)
  }
})

test('workflow policy rejects a Guides assembly caller that cannot satisfy reusable permissions', () => {
  const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'guides-permissions-policy-'))
  try {
    fs.cpSync('.github/workflows', directory, {recursive: true})
    const file = path.join(directory, 'fetch-docs.yml')
    const original = fs.readFileSync(file, 'utf8')
    fs.writeFileSync(file, original.replace(
      '  produce_guides:\n    permissions:\n      actions: write\n      contents: read\n',
      '  produce_guides:\n    permissions:\n      actions: read\n      contents: read\n',
    ))
    assert.ok(validateWorkflowPolicies(directory).some(error => error.includes('Guides assembly callers must grant actions: write and contents: read')))
  } finally {
    fs.rmSync(directory, {recursive: true, force: true})
  }
})

test('source aggregate downloads Guides reports before card collection', () => {
  const workflow = yaml.load(fs.readFileSync('.github/workflows/fetch-docs.yml', 'utf8'))
  const steps = workflow.jobs.aggregate.steps
  const aggregate = steps.find(step => step.id === 'aggregate')
  const englishReports = steps.find(step => step.name === 'Download current English Guides reports')
  const chineseReports = steps.find(step => step.name === 'Download current Chinese Guides reports')
  const collector = steps.find(step => step.name === 'Collect card report summaries')
  assert.equal(aggregate.env.TRANSLATION_HANDOFF_RESULT, undefined)
  assert.equal(aggregate.env.TRANSLATION_HANDOFF_RUN_URL, undefined)
  assert.equal(englishReports.with.name, 'docs-checkpoint-guides-en-${{ github.run_id }}-reports')
  assert.equal(englishReports.with.path, 'tmp/card-guides-reports/en')
  assert.equal(chineseReports.with.name, 'docs-checkpoint-guides-zh-CN-${{ github.run_id }}-reports')
  assert.equal(chineseReports.with.path, 'tmp/card-guides-reports/zh-CN')
  assert.ok(steps.indexOf(englishReports) < steps.indexOf(collector))
  assert.ok(steps.indexOf(chineseReports) < steps.indexOf(collector))
  assert.equal(collector.env.CARD_GUIDES_REPORTS_ROOT, 'tmp/card-guides-reports')
  assert.equal(collector.env.CARD_GUIDES_TOC_SOURCE, '${{ needs.prepare.outputs.guides_toc_source }}')
  assert.equal(collector.env.CARD_REPORT_STARTED_AT, '${{ needs.prepare.outputs.reports_started_at }}')
  assert.equal(workflow.jobs.prepare.outputs.reports_started_at, '${{ steps.refs.outputs.reports_started_at }}')
  const refs = workflow.jobs.prepare.steps.find(step => step.id === 'refs')
  assert.match(refs.run, /reports_started_at=.*date -u.*GITHUB_OUTPUT/)
  assert.equal(collector.env.CARD_EXPECT_EN_GUIDES_REPORTS, "${{ needs.prepare.outputs.selected_group == 'all' || contains(needs.prepare.outputs.selected_group, 'guides') }}")
  assert.equal(collector.env.CARD_EXPECT_ZH_GUIDES_REPORTS, "${{ needs.prepare.outputs.selected_group == 'all' || contains(needs.prepare.outputs.selected_group, 'guides') }}")
  assert.equal(aggregate.env.REVISION_RECONCILIATION, "${{ needs.verify.outputs.revision_status || 'skipped' }}")
  assert.match(aggregate.run, /--publication-selection[\s\S]*--publication-results/)
  assert.equal(collector.env.CARD_REPORT_REF, '${{ needs.publish_ready.outputs.final_target_sha }}')
})

test('workflow policy rejects aggregate wiring that ignores publication results', () => {
  const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'zh-guides-aggregate-policy-'))
  try {
    fs.cpSync('.github/workflows', directory, {recursive: true})
    const file = path.join(directory, 'fetch-docs.yml')
    const original = fs.readFileSync(file, 'utf8')
    fs.writeFileSync(file, original.replace(/\s+--publication-results "\$RUNNER_TEMP\/publication-results\/publication-results\.json"/, ''))
    assert.ok(validateWorkflowPolicies(directory).some(error => error.includes('aggregate must consume publication selection and results')))
  } finally {
    fs.rmSync(directory, {recursive: true, force: true})
  }
})

test('manual translation workflow keeps producers parallel and delegates publication to the ready FIFO', () => {
  const source = fs.readFileSync('.github/workflows/translate-codex.yml', 'utf8')
  const workflow = yaml.load(source)
  assert.doesNotMatch(source, /workflow_run|git-auto-commit|git push/)
  assert.match(source, /uses: \.\/.github\/workflows\/_translate-content-group\.yml/)
  assert.match(source, /matrix: \$\{\{ fromJSON\(needs\.prepare\.outputs\.sdk_producer_matrix\) \}\}/)
  assert.deepEqual(workflow.jobs.publish_ready.needs, ['prepare', 'translate_sdk', 'prepare_guides_publication_ready'])
  assert.deepEqual(workflow.jobs.aggregate.needs, ['prepare', 'publish_ready'])
})
test('Translation cuts over to one ready FIFO Git writer and artifact-bound aggregate', () => {
  const source = fs.readFileSync('.github/workflows/translate-codex.yml', 'utf8')
  const workflow = yaml.load(source)
  const legacy = [
    'observe_publication_ready',
    'publish_ja_guides', 'publish_ja_python', 'publish_zh_python', 'publish_ja_java', 'publish_zh_java',
    'publish_ja_node', 'publish_zh_node', 'publish_ja_go', 'publish_zh_go', 'publish_ja_cli', 'publish_zh_cli',
    'publish_ja_rest', 'publish_zh_rest', 'publish_zh_reference_landings',
    'reconcile_localization_inventory', 'reconcile_reference_state', 'reconcile_published_state',
  ]
  for (const job of legacy) assert.equal(workflow.jobs[job], undefined, job)

  assert.deepEqual(workflow.permissions, {actions: 'read', contents: 'read'})
  const writable = Object.entries(workflow.jobs).filter(([, job]) => job?.permissions?.contents === 'write').map(([name]) => name)
  assert.deepEqual(writable, ['publish_ready'])
  const writer = workflow.jobs.publish_ready
  assert.deepEqual(writer.needs, ['prepare', 'translate_sdk', 'prepare_guides_publication_ready'])
  assert.deepEqual(writer.permissions, {actions: 'read', contents: 'write'})
  assert.doesNotMatch(JSON.stringify(writer), /APP_ID|APP_SECRET|FEISHU/)
  const publish = writer.steps.find(step => step.id === 'publish')
  assert.equal(publish.uses, 'actions/github-script@v8')
  assert.match(publish.with.script, /process\.env\.PUBLISH === 'true' \? 'publish' : 'artifact_only'/)
  assert.match(publish.with.script, /'--poll-milliseconds', '10000'/)
  assert.match(publish.with.script, /'--candidate-polls', '6'/)
  assert.match(publish.with.script, /'--max-publish-attempts', '10'/)

  assert.deepEqual(workflow.jobs.aggregate.needs, ['prepare', 'publish_ready'])
  assert.deepEqual(workflow.jobs.aggregate.permissions, {actions: 'read', contents: 'read'})
  const aggregate = JSON.stringify(workflow.jobs.aggregate)
  assert.match(aggregate, /artifactNames/)
  assert.match(aggregate, /publication-selection\.json/)
  assert.match(aggregate, /publication-results\.json/)
  assert.match(aggregate, /verifyTranslationPublicationRepository/)
  assert.match(source, /refs\/heads\/\$TARGET_BRANCH:refs\/remotes\/origin\/\$TARGET_BRANCH/)
  assert.match(source, /target_sha.*FINAL_TARGET_SHA/)
  assert.doesNotMatch(aggregate, /publish_ja_|publish_zh_|reconcile_/)
})

test('workflow policy rejects Translation ready FIFO writer regressions', () => {
  const sourceDirectory = path.join(process.cwd(), '.github/workflows')
  const original = fs.readFileSync(path.join(sourceDirectory, 'translate-codex.yml'), 'utf8')
  const fixtures = [
    {
      mutate: source => source.replace('    needs: [prepare, translate_sdk, prepare_guides_publication_ready]\n    # Inline publication only serves artifact-only runs', '    needs: [prepare, translate_sdk]\n    # Inline publication only serves artifact-only runs'),
      expected: 'translate-codex.yml: publish_ready must be the single mode-aware Translation Git writer from prepare',
    },
    {
      mutate: source => source.replace("const mode = process.env.PUBLISH === 'true' ? 'publish' : 'artifact_only'", "const mode = 'artifact_only'"),
      expected: 'translate-codex.yml: publish_ready must be the single mode-aware Translation Git writer from prepare',
    },
    {
      mutate: source => source.replace("'--candidate-polls', '6'", "'--candidate-polls', '60'"),
      expected: 'translate-codex.yml: publish_ready must be the single mode-aware Translation Git writer from prepare',
    },
    {
      mutate: source => source.replace('\n  aggregate:\n', '\n  publish_ja_python:\n    runs-on: ubuntu-latest\n\n  aggregate:\n'),
      expected: 'translate-codex.yml: legacy Translation writer must be absent: publish_ja_python',
    },
    {
      mutate: source => source.replace('  aggregate:\n    needs: [prepare, publish_ready]\n    if: ${{ always() && needs.prepare.result == \'success\' && (!inputs.publish || inputs.production_queue_owned || false) }}\n    runs-on: ubuntu-latest\n    timeout-minutes: 10\n    permissions:\n      actions: read\n      contents: read', '  aggregate:\n    needs: [prepare, publish_ready]\n    if: ${{ always() && needs.prepare.result == \'success\' && (!inputs.publish || inputs.production_queue_owned || false) }}\n    runs-on: ubuntu-latest\n    timeout-minutes: 10\n    permissions:\n      actions: read\n      contents: write'),
      expected: 'translate-codex.yml: Git writer inventory must be exactly publish_ready',
    },
    {
      mutate: source => source.replace('      - run: pnpm install --frozen-lockfile\n      - id: artifacts', '      - run: pnpm install --frozen-lockfile\n      - run: git push origin HEAD:refs/heads/dev\n      - id: artifacts'),
      expected: 'translate-codex.yml: git push is forbidden outside the declared Git writer inventory: aggregate',
    },
  ]
  for (const fixture of fixtures) {
    const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'translation-ready-writer-policy-'))
    try {
      fs.cpSync(sourceDirectory, directory, {recursive: true})
      const changed = fixture.mutate(original)
      assert.notEqual(changed, original)
      fs.writeFileSync(path.join(directory, 'translate-codex.yml'), changed)
      assert.ok(validateWorkflowPolicies(directory).includes(fixture.expected), fixture.expected)
    } finally {
      fs.rmSync(directory, {recursive: true, force: true})
    }
  }
})
test('Translation prepare installs exact tooling checkout dependencies before resolving the handoff', () => {
  const workflow = yaml.load(fs.readFileSync('.github/workflows/translate-codex.yml', 'utf8'))
  const steps = workflow.jobs.prepare.steps
  const checkout = steps.findIndex(step => step.uses === 'actions/checkout@v5')
  const pnpmSetup = steps.findIndex(step => step.uses === 'pnpm/action-setup@v5')
  const nodeSetup = steps.findIndex(step => step.uses === 'actions/setup-node@v5')
  const install = steps.findIndex(step => step.run === 'pnpm install --frozen-lockfile')
  const handoff = steps.findIndex(step => step.name === 'Resolve and validate the complete translation handoff')

  assert.ok(checkout >= 0)
  assert.ok(pnpmSetup > checkout)
  assert.ok(nodeSetup > pnpmSetup)
  assert.deepEqual(steps[nodeSetup].with, {'node-version': '22', cache: 'pnpm'})
  assert.ok(install > nodeSetup)
  assert.ok(handoff > install)
})

test('Translation producers bind one immutable selection and emit ready descriptors after checkpoint artifacts', () => {
  const reusable = yaml.load(fs.readFileSync('.github/workflows/_translate-content-group.yml', 'utf8'))
  const reusableSteps = reusable.jobs.translate.steps
  for (const input of ['publication_selection_artifact_name', 'publication_selection_sha256', 'publication_unit_key']) {
    assert.deepEqual(reusable.on.workflow_call.inputs[input], {required: false, type: 'string', default: ''}, input)
  }
  const download = reusableSteps.find(step => step.name === 'Download translation publication selection')
  const validate = reusableSteps.find(step => step.name === 'Validate translation publication selection identity')
  const checkpoint = reusableSteps.findIndex(step => step.name === 'Upload translation checkpoint')
  const baseline = reusableSteps.findIndex(step => step.name === 'Upload translation baseline')
  const ready = reusableSteps.findIndex(step => step.name === 'Create immutable Translation ready descriptor')
  const upload = reusableSteps.findIndex(step => step.name === 'Upload immutable Translation ready descriptor')
  assert.equal(download.uses, 'actions/download-artifact@v7')
  assert.equal(download.with.name, '${{ inputs.publication_selection_artifact_name }}')
  assert.match(validate.run, /publication-contracts\.js validate-selection/)
  assert.equal(validate.env.PUBLICATION_SELECTION_SHA256, '${{ inputs.publication_selection_sha256 }}')
  assert.equal(reusable.jobs.translate.env.PUBLICATION_UNIT_KEY, '${{ inputs.publication_unit_key }}')
  assert.ok(checkpoint >= 0 && baseline > checkpoint && ready > baseline && upload > ready)
  assert.match(reusableSteps[ready].run, /translation-publication-selection\.js ready/)
  assert.equal(reusableSteps[ready].id, 'publication_ready')
  assert.match(reusableSteps[ready].run, /unit_token=\$\{PUBLICATION_UNIT_KEY\/\/\\\/\/-\}/)
  assert.match(reusableSteps[ready].run, /artifact_name=publication-ready-translation-\$unit_token-\$GITHUB_RUN_ID-\$GITHUB_RUN_ATTEMPT/)
  assert.equal(reusableSteps[upload].uses, 'actions/upload-artifact@v6')
  assert.equal(reusableSteps[upload].with.name, '${{ steps.publication_ready.outputs.artifact_name }}')
  assert.match(validate.run, /selected\.target !== process\.env\.TRANSLATION_TARGET/)
  assert.match(validate.run, /selected\.group !== process\.env\.GROUP/)
  assert.match(validate.run, /selected\.toolingSha !== process\.env\.TOOLING_SHA/)
  assert.match(validate.run, /selected\.sourceBaselineSha !== process\.env\.SOURCE_BASELINE_SHA/)
  assert.match(validate.run, /selected\.sourceCheckpointSha !== process\.env\.SOURCE_CHECKPOINT_SHA/)
  assert.match(validate.run, /selected\.artifacts\.checkpoint/)
  assert.match(validate.run, /selected\.artifacts\.baseline/)
  assert.equal(reusable.permissions.contents, 'read')
  assert.doesNotMatch(JSON.stringify(reusable), /git push/)

  const workflow = yaml.load(fs.readFileSync('.github/workflows/translate-codex.yml', 'utf8'))
  assert.equal(workflow.jobs.prepare.outputs.publication_selection_artifact_name, '${{ steps.publication_selection.outputs.artifact_name }}')
  assert.equal(workflow.jobs.prepare.outputs.publication_selection_sha256, '${{ steps.publication_selection.outputs.selection_sha256 }}')
  const prepareSource = fs.readFileSync('.github/workflows/translate-codex.yml', 'utf8')
  assert.match(prepareSource, /translation-publication-selection\.js selection/)
  assert.match(prepareSource, /name: publication-selection-translation-\$\{\{ github\.run_id \}\}-\$\{\{ github\.run_attempt \}\}/)
  for (const jobName of ['translate_sdk', 'translate_guides_batches']) {
    const job = workflow.jobs[jobName]
    assert.equal(job.with.publication_selection_artifact_name, '${{ needs.prepare.outputs.publication_selection_artifact_name }}')
    assert.equal(job.with.publication_selection_sha256, '${{ needs.prepare.outputs.publication_selection_sha256 }}')
    assert.equal(job.with.target_baseline_sha, '${{ needs.prepare.outputs.target_branch_sha }}')
  }
  assert.equal(workflow.jobs.prepare_guides_batches.with.target_baseline_sha, '${{ needs.prepare.outputs.target_branch_sha }}')
  assert.equal(workflow.jobs.translate_sdk.with.publication_unit_key, '${{ matrix.publicationUnitKey }}')
  assert.equal(workflow.jobs.translate_sdk.name, 'translate:${{ matrix.target }}/${{ matrix.group }}')
  assert.equal(workflow.jobs.translate_guides_batches.if, "${{ needs.prepare_guides_batches.outputs.batch_count != '0' }}")
  const fanIn = workflow.jobs.prepare_guides_publication_ready
  assert.deepEqual(fanIn.needs, ['prepare', 'prepare_guides_batches', 'translate_guides_batches'])
  assert.deepEqual(fanIn.permissions, {actions: 'read', contents: 'read'})
  const fanInSource = JSON.stringify(fanIn)
  const fanInRun = fanIn.steps.find(step => step.name === 'Validate and package complete Guides translation batch set').run
  assert.match(fanInSource, /translation-artifact-pairs\.js/)
  assert.match(fanInRun, /--checkpoints-root "\$RUNNER_TEMP\/translation-checkpoints"/)
  assert.match(fanInRun, /--baselines-root "\$RUNNER_TEMP\/translation-baselines"/)
  assert.match(fanInRun, /--target ja-JP --group guides --run-id "\$GITHUB_RUN_ID" --batch-count "\$BATCH_COUNT"/)
  assert.match(fanInRun, /--output "\$RUNNER_TEMP\/guides-artifact-pairs\.json"/)
  assert.match(fanInSource, /translation-batch-set\.js plan/)
  assert.match(fanIn.if, /needs\.translate_guides_batches\.result == 'skipped'/)
  assert.doesNotMatch(fanIn.if, /batch_count != '0'/)
  assert.match(fanInSource, /batchCount: 0/)
  assert.match(fanInSource, /runAttempt: Number\(process\.env\.GITHUB_RUN_ATTEMPT\)/)
  assert.match(fanInSource, /pendingSetSha256/)
  assert.match(fanInSource, /checkpoint-manifest\.json/)
  assert.match(fanInSource, /baseline-manifest\.json/)
  assert.match(fanInSource, /checkpoint-manifest\.json[\s\S]*checkpoint-group\/manifest\.json/)
  assert.match(fanInSource, /tar -cf .*checkpoint-group\.tar[\s\S]*checkpoint-group/)
  assert.equal(fanIn.steps.find(step => step.name === 'Upload Guides translation checkpoint').with.path, '${{ runner.temp }}/guides-ready/checkpoint/checkpoint-group.tar')
  assert.equal(fanIn.steps.find(step => step.name === 'Upload Guides translation baseline').with.path, '${{ runner.temp }}/guides-ready/baseline/checkpoint-group.tar')
  assert.equal(fanIn.steps.find(step => step.name === 'Upload immutable Translation ready descriptor').with.name,
    'publication-ready-translation-translation-ja-JP-guides-${{ github.run_id }}-${{ github.run_attempt }}')
  assert.doesNotMatch(fanInSource, /git push|staging/)
})

test('workflow policy rejects unnormalized workflow_call-only Translation inputs on direct dispatch paths', () => {
  const sourceDirectory = path.join(process.cwd(), '.github/workflows')
  const fixtures = [
    {
      mutate: source => source.replace("${{ inputs.recovery_bundle_artifact_name || '' }}", '${{ inputs.recovery_bundle_artifact_name }}'),
      expected: 'translate-codex.yml: workflow_call-only input recovery_bundle_artifact_name must use its explicit direct-dispatch default',
    },
    {
      mutate: source => source.replace("${{ inputs.recovery_plan_sha256 || '' }}", '${{ inputs.recovery_plan_sha256 }}'),
      expected: 'translate-codex.yml: workflow_call-only input recovery_plan_sha256 must use its explicit direct-dispatch default',
    },
    {
      mutate: source => source.replace("${{ inputs.recovery_provenance_json || '' }}", '${{ inputs.recovery_provenance_json }}'),
      expected: 'translate-codex.yml: workflow_call-only input recovery_provenance_json must use its explicit direct-dispatch default',
    },
    {
      mutate: source => source.replace('(inputs.production_queue_owned || false)', 'inputs.production_queue_owned'),
      expected: 'translate-codex.yml: workflow_call-only input production_queue_owned must use its explicit direct-dispatch default',
    },
    {
      mutate: source => source.replace('${{ inputs.allow_full_retranslate || false }}', '${{ inputs.allow_full_retranslate }}'),
      expected: 'translate-codex.yml: workflow_call-only input allow_full_retranslate must use its explicit direct-dispatch default',
    },
    {
      mutate: source => source.replace('${{ inputs.allow_full_retranslate || false }}', '${{ !(inputs.allow_full_retranslate || false) }}'),
      expected: 'translate-codex.yml: workflow_call-only input allow_full_retranslate must use its explicit direct-dispatch default',
    },
    {
      mutate: source => source.replace('${{ inputs.allow_full_retranslate || false }}', '${{ inputs.allow_full_retranslate || false || true }}'),
      expected: 'translate-codex.yml: workflow_call-only input allow_full_retranslate must use its explicit direct-dispatch default',
    },
    {
      mutate: source => source.replace("${{ inputs.recovery_bundle_artifact_name || '' }}", "${{ inputs.recovery_bundle_artifact_name || '' || 'unexpected-artifact' }}"),
      expected: 'translate-codex.yml: workflow_call-only input recovery_bundle_artifact_name must use its explicit direct-dispatch default',
    },
    {
      mutate: source => source.replace("${{ inputs.recovery_plan_sha256 || '' }}", "${{ (inputs.recovery_plan_sha256 || '') != '' }}"),
      expected: 'translate-codex.yml: workflow_call-only input recovery_plan_sha256 must use its explicit direct-dispatch default',
    },
    {
      mutate: source => source.replace(
        "if: ${{ needs.prepare.outputs.sdk_count != '0' }}",
        "if: ${{ needs.prepare.outputs.sdk_count != '0' && !inputs['allow_full_retranslate'] }}",
      ),
      expected: 'translate-codex.yml: workflow_call-only input allow_full_retranslate must use its explicit direct-dispatch default',
    },
    {
      mutate: source => source.replace(
        "if: ${{ needs.prepare.outputs.sdk_count != '0' }}",
        'if: ${{ needs.prepare.outputs.sdk_count != \'0\' && !inputs["allow_full_retranslate"] }}',
      ),
      expected: 'translate-codex.yml: workflow_call-only input allow_full_retranslate must use its explicit direct-dispatch default',
    },
    {
      mutate: source => source.replace(
        "if: ${{ needs.prepare.outputs.sdk_count != '0' }}",
        "if: ${{ needs.prepare.outputs.sdk_count != '0' && !inputs   ['allow_full_retranslate'] }}",
      ),
      expected: 'translate-codex.yml: workflow_call-only input allow_full_retranslate must use its explicit direct-dispatch default',
    },
    {
      mutate: source => source.replace(
        "if: ${{ needs.prepare.outputs.sdk_count != '0' }}",
        "if: ${{ needs.prepare.outputs.sdk_count != '0' && !inputs\t['allow_full_retranslate'] }}",
      ),
      expected: 'translate-codex.yml: workflow_call-only input allow_full_retranslate must use its explicit direct-dispatch default',
    },
    {
      mutate: source => source.replace(
        "if: ${{ needs.prepare.outputs.sdk_count != '0' }}",
        "if: ${{ needs.prepare.outputs.sdk_count != '0' && !inputs   .allow_full_retranslate }}",
      ),
      expected: 'translate-codex.yml: workflow_call-only input allow_full_retranslate must use its explicit direct-dispatch default',
    },
    {
      mutate: source => source.replace(
        "if: ${{ needs.prepare.outputs.sdk_count != '0' }}",
        "if: ${{ needs.prepare.outputs.sdk_count != '0' && !inputs.\tallow_full_retranslate }}",
      ),
      expected: 'translate-codex.yml: workflow_call-only input allow_full_retranslate must use its explicit direct-dispatch default',
    },
    {
      mutate: source => source.replace(
        "if: ${{ needs.prepare.outputs.sdk_count != '0' }}",
        "if: ${{ needs.prepare.outputs.sdk_count != '0' && !inputs\t.   allow_full_retranslate }}",
      ),
      expected: 'translate-codex.yml: workflow_call-only input allow_full_retranslate must use its explicit direct-dispatch default',
    },
    {
      mutate: source => source.replace(
        "if: ${{ needs.prepare.outputs.sdk_count != '0' }}",
        "if: ${{ needs.prepare.outputs.sdk_count != '0' && !INPUTS . ALLOW_FULL_RETRANSLATE }}",
      ),
      expected: 'translate-codex.yml: workflow_call-only input allow_full_retranslate must use its explicit direct-dispatch default',
    },
    {
      mutate: source => source.replace(
        '          RECOVERY_PLAN_SHA256: ${{ inputs.recovery_plan_sha256 || \'\' }}',
        '          RECOVERY_PLAN_SHA256: ${{ inputs.recovery_plan_sha256 || \'\' }}\n          "${{ inputs[\'allow_full_retranslate\'] }}": ignored',
      ),
      expected: 'translate-codex.yml: workflow_call-only input allow_full_retranslate must use its explicit direct-dispatch default',
    },
  ]

  for (const fixture of fixtures) {
    const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'translation-direct-dispatch-policy-'))
    try {
      fs.cpSync(sourceDirectory, directory, {recursive: true})
      const file = path.join(directory, 'translate-codex.yml')
      const source = fs.readFileSync(file, 'utf8')
      const changed = fixture.mutate(source)
      assert.notEqual(changed, source)
      fs.writeFileSync(file, changed)
      assert.ok(validateWorkflowPolicies(directory).includes(fixture.expected), fixture.expected)
    } finally {
      fs.rmSync(directory, {recursive: true, force: true})
    }
  }
})

test('workflow_call-only Translation input reference counting does not match similar prefixes', () => {
  const sourceDirectory = path.join(process.cwd(), '.github/workflows')
  const mutations = [
    source => source.replace(
      "if: ${{ needs.prepare.outputs.sdk_count != '0' }}",
      "if: ${{ needs.prepare.outputs.sdk_count != '0' && !inputs['allow_full_retranslate_extra'] }}",
    ),
    source => source.replace(
      "if: ${{ needs.prepare.outputs.sdk_count != '0' }}",
      "if: ${{ needs.prepare.outputs.sdk_count != '0' && !otherinputs.allow_full_retranslate }}",
    ),
  ]
  for (const mutate of mutations) {
    const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'translation-direct-dispatch-prefix-policy-'))
    try {
      fs.cpSync(sourceDirectory, directory, {recursive: true})
      const file = path.join(directory, 'translate-codex.yml')
      const source = fs.readFileSync(file, 'utf8')
      const changed = mutate(source)
      assert.notEqual(changed, source)
      fs.writeFileSync(file, changed)
      assert.ok(!validateWorkflowPolicies(directory).includes(
        'translate-codex.yml: workflow_call-only input allow_full_retranslate must use its explicit direct-dispatch default',
      ))
    } finally {
      fs.rmSync(directory, {recursive: true, force: true})
    }
  }
})



test('workflow policy rejects Translation selection and ready-descriptor wiring regressions', () => {
  const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'translation-ready-policy-'))
  try {
    fs.cpSync('.github/workflows', directory, {recursive: true})
    const producer = path.join(directory, '_translate-content-group.yml')
    const workflow = path.join(directory, 'translate-codex.yml')
    const producerSource = fs.readFileSync(producer, 'utf8')
    fs.writeFileSync(producer, producerSource.replace("      publication_unit_key: { required: false, type: string, default: '' }\n", ''))
    assert.ok(validateWorkflowPolicies(directory).includes(
      '_translate-content-group.yml: Translation producer must require and authenticate the immutable publication selection identity',
    ))

    fs.writeFileSync(producer, producerSource)
    const workflowSource = fs.readFileSync(workflow, 'utf8')
    fs.writeFileSync(workflow, workflowSource.replace('      publication_unit_key: ${{ matrix.publicationUnitKey }}\n', ''))
    assert.ok(validateWorkflowPolicies(directory).includes(
      'translate-codex.yml: SDK Translation matrix units must receive their exact publication unit key',
    ))

    fs.writeFileSync(workflow, workflowSource.replace(
      '      publication_selection_artifact_name: ${{ needs.prepare.outputs.publication_selection_artifact_name }}\n',
      '      legacy_without_publication_selection: true\n      publication_selection_artifact_name: ${{ needs.prepare.outputs.publication_selection_artifact_name }}\n',
    ))
    assert.ok(validateWorkflowPolicies(directory).includes(
      'translate-codex.yml: translate_guides_batches must receive the immutable Translation publication selection identity',
    ))

    fs.writeFileSync(workflow, workflowSource.replace("    name: translate:${{ matrix.target }}/${{ matrix.group }}\n", ''))
    assert.ok(validateWorkflowPolicies(directory).includes(
      'translate-codex.yml: SDK Translation matrix caller job must use its selected producer identity',
    ))

    fs.writeFileSync(workflow, workflowSource.replace("needs.prepare_guides_batches.outputs.batch_count != '0'", "needs.prepare_guides_batches.outputs.pending_count != '0'"))
    assert.ok(validateWorkflowPolicies(directory).includes(
      'translate-codex.yml: Guides translation batch matrix must run whenever its batch count is nonzero',
    ))

    fs.writeFileSync(workflow, workflowSource.replace('      target_baseline_sha: ${{ needs.prepare.outputs.target_branch_sha }}\n', ''))
    assert.ok(validateWorkflowPolicies(directory).includes(
      'translate-codex.yml: Translation producers must receive the same queue-owned target baseline',
    ))

    fs.writeFileSync(workflow, workflowSource.replace(
      '      source_checkpoint_sha: ${{ matrix.sourceCheckpointSha }}\n      target_baseline_sha: ${{ needs.prepare.outputs.target_branch_sha }}\n',
      '      source_checkpoint_sha: ${{ matrix.sourceCheckpointSha }}\n',
    ))
    assert.ok(validateWorkflowPolicies(directory).includes(
      'translate-codex.yml: Translation producers must receive the same queue-owned target baseline',
    ))

    fs.writeFileSync(workflow, workflowSource.replace(
      '      source_checkpoint_sha: ${{ matrix.sourceCheckpointSha }}\n      target_baseline_sha: ${{ needs.prepare.outputs.target_branch_sha }}\n',
      '      source_checkpoint_sha: ${{ matrix.sourceCheckpointSha }}\n      target_baseline_sha: ${{ matrix.sourceCheckpointSha }}\n',
    ))
    assert.ok(validateWorkflowPolicies(directory).includes(
      'translate-codex.yml: Translation producers must receive the same queue-owned target baseline',
    ))

    fs.writeFileSync(workflow, workflowSource)
    const batchPreparation = path.join(directory, '_prepare-translation-batches.yml')
    const batchSource = fs.readFileSync(batchPreparation, 'utf8')
    fs.writeFileSync(batchPreparation, batchSource.replace('          git worktree add --detach "$target_baseline_dir" "$TARGET_BASELINE_SHA"\n', ''))
    assert.ok(validateWorkflowPolicies(directory).includes(
      '_prepare-translation-batches.yml: must materialize target baseline translation state before deterministic batching',
    ))
    fs.writeFileSync(batchPreparation, batchSource)

    fs.writeFileSync(workflow, workflowSource.replaceAll('pendingSetSha256: process.env.PENDING_SET_SHA256', 'pendingSetSha256: undefined'))
    assert.ok(validateWorkflowPolicies(directory).includes(
      'translate-codex.yml: Guides ready fan-in must bind run attempt, batch count, pending checksum, and recoverable manifests',
    ))

    fs.writeFileSync(workflow, workflowSource.replace('cp "$RUNNER_TEMP/guides-ready/checkpoint-manifest.json" "$RUNNER_TEMP/guides-ready/checkpoint/checkpoint-group/manifest.json"', ''))
    assert.ok(validateWorkflowPolicies(directory).includes(
      'translate-codex.yml: Guides ready fan-in must bind run attempt, batch count, pending checksum, and recoverable manifests',
    ))

    fs.writeFileSync(workflow, workflowSource.replace('--target ja-JP --group guides --run-id "$GITHUB_RUN_ID" --batch-count "$BATCH_COUNT"', ''))
    assert.ok(validateWorkflowPolicies(directory).includes(
      'translate-codex.yml: Guides ready fan-in must bind run attempt, batch count, pending checksum, and recoverable manifests',
    ))

    fs.writeFileSync(workflow, workflowSource.replace('Restore per-artifact batch download layout', 'Restore per-artifact download layout'))
    assert.ok(validateWorkflowPolicies(directory).includes(
      'translate-codex.yml: Guides batch downloads must be restored to per-artifact layout before pairing',
    ))

    fs.writeFileSync(workflow, workflowSource.replace('--kind checkpoint', ''))
    assert.ok(validateWorkflowPolicies(directory).includes(
      'translate-codex.yml: Guides batch downloads must be restored to per-artifact layout before pairing',
    ))

    fs.writeFileSync(workflow, workflowSource.replace('path: ${{ runner.temp }}/guides-ready/baseline/checkpoint-group.tar', 'path: ${{ runner.temp }}/guides-ready/checkpoint/checkpoint-group.tar'))
    assert.ok(validateWorkflowPolicies(directory).includes(
      'translate-codex.yml: Guides ready fan-in must bind run attempt, batch count, pending checksum, and recoverable manifests',
    ))

    fs.writeFileSync(producer, producerSource.replace('artifact_name=publication-ready-translation-$unit_token-$GITHUB_RUN_ID-$GITHUB_RUN_ATTEMPT', 'artifact_name=publication-ready-translation-$unit_token-$GITHUB_RUN_ID'))
    assert.ok(validateWorkflowPolicies(directory).includes(
      '_translate-content-group.yml: Translation producer ready artifact name must use the normalized unit token and run attempt',
    ))

    fs.writeFileSync(producer, producerSource.replace('selected.target !== process.env.TRANSLATION_TARGET || ', ''))
    assert.ok(validateWorkflowPolicies(directory).includes(
      '_translate-content-group.yml: Translation producer must authenticate the exact selected unit identity',
    ))
  } finally {
    fs.rmSync(directory, {recursive: true, force: true})
  }
})

test('Translation coordinator reconciliation is terminal before artifact-bound aggregate success', () => {
  const workflow = yaml.load(fs.readFileSync('.github/workflows/translate-codex.yml', 'utf8'))
  const adapter = fs.readFileSync('scripts/docs-workflow/translation-publication-adapter.js', 'utf8')
  assert.match(adapter, /reconcileTranslationPublication/)
  assert.match(adapter, /overallStatus: 'orchestrator_failed'/)
  assert.deepEqual(workflow.jobs.aggregate.needs, ['prepare', 'publish_ready'])
  const aggregate = JSON.stringify(workflow.jobs.aggregate)
  assert.match(aggregate, /publication-results\.json/)
  assert.match(aggregate, /results\.overallStatus !== 'success'/)
  assert.match(aggregate, /verifyTranslationPublicationRepository/)
})

test('workflow policy rejects Translation aggregate that bypasses terminal publication artifacts', () => {
  const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'translation-terminal-results-policy-'))
  try {
    fs.cpSync('.github/workflows', directory, {recursive: true})
    const file = path.join(directory, 'translate-codex.yml')
    const original = fs.readFileSync(file, 'utf8')
    const changed = original.replace('          verifyTranslationPublicationRepository({selection, results, repository: process.env.GITHUB_WORKSPACE})', '          console.log(results.finalTargetSha)')
    assert.notEqual(changed, original)
    fs.writeFileSync(file, changed)
    assert.ok(validateWorkflowPolicies(directory).includes(
      'translate-codex.yml: aggregate must consume and authenticate exact terminal Translation selection and results artifacts',
    ))
  } finally {
    fs.rmSync(directory, {recursive: true, force: true})
  }
})

test('workflow policy rejects Translation aggregate that does not bind the final SHA to the published target tip', () => {
  const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'translation-final-tip-policy-'))
  try {
    fs.cpSync('.github/workflows', directory, {recursive: true})
    const file = path.join(directory, 'translate-codex.yml')
    const original = fs.readFileSync(file, 'utf8')
    const changed = original.replace('          [[ "$target_sha" == "$FINAL_TARGET_SHA" ]] || { echo "Translation target moved after publication: expected $FINAL_TARGET_SHA, got $target_sha" >&2; exit 1; }\n', '')
    assert.notEqual(changed, original)
    fs.writeFileSync(file, changed)
    assert.ok(validateWorkflowPolicies(directory).includes(
      'translate-codex.yml: aggregate must consume and authenticate exact terminal Translation selection and results artifacts',
    ))
  } finally {
    fs.rmSync(directory, {recursive: true, force: true})
  }
})
test('Guides translation batches take row identity from the matrix and shared metadata from preparation outputs', () => {
  const workflow = yaml.load(fs.readFileSync(path.join(process.cwd(), '.github/workflows/translate-codex.yml'), 'utf8'))
  const inputs = workflow.jobs.translate_guides_batches.with
  assert.equal(inputs.batch_index, '${{ matrix.batchIndex }}')
  assert.equal(inputs.batch_number, '${{ matrix.batchNumber }}')
  assert.equal(inputs.batch_count, '${{ fromJSON(needs.prepare_guides_batches.outputs.batch_count) }}')
  assert.equal(inputs.batch_size, '${{ fromJSON(needs.prepare_guides_batches.outputs.batch_size) }}')
  assert.equal(inputs.pending_count, '${{ fromJSON(needs.prepare_guides_batches.outputs.pending_count) }}')
  assert.equal(inputs.pending_set_sha256, '${{ needs.prepare_guides_batches.outputs.pending_set_sha256 }}')
})

test('GitHub expressions use single-quoted string literals for property keys', () => {
  const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'github-expression-policy-'))
  try {
    fs.cpSync('.github/workflows', directory, {recursive: true})
    const file = path.join(directory, 'translate-codex.yml')
    const source = fs.readFileSync(file, 'utf8')
    const mutated = source.replace(
      'fromJSON(needs.prepare.outputs.guides_unit_json).sourceBaselineSha',
      'fromJSON(needs.prepare.outputs.guides_unit_json)["sourceBaselineSha"]',
    )
    assert.notEqual(mutated, source)
    fs.writeFileSync(file, mutated)
    assert.ok(validateWorkflowPolicies(directory).includes(
      'translate-codex.yml: GitHub expressions must use single-quoted string literals',
    ))
  } finally {
    fs.rmSync(directory, {recursive: true, force: true})
  }
})


test('translation workers restore and always upload per-file recovery artifacts', () => {
  const source = fs.readFileSync(path.join(process.cwd(), '.github/workflows/_translate-content-group.yml'), 'utf8')
  const workflow = yaml.load(source)
  assert.equal(workflow.on.workflow_call.inputs.recovery_run_id.default, '')
  const steps = workflow.jobs.translate.steps
  const downloadIndex = steps.findIndex(step => step.name === 'Download requested recovery artifacts')
  const preflightIndex = steps.findIndex(step => step.name === 'Resolve current recovery compatibility')
  const agentsIndex = steps.findIndex(step => step.name === 'Run translation agents')
  const createIndex = steps.findIndex(step => step.name === 'Create per-file recovery artifact')
  const uploadIndex = steps.findIndex(step => step.name === 'Upload per-file recovery artifact')
  const validateIndex = steps.findIndex(step => step.name === 'Validate unbatched translated group')
  assert.ok(downloadIndex >= 0 && downloadIndex < preflightIndex && preflightIndex < agentsIndex)
  assert.ok(agentsIndex < createIndex && createIndex < uploadIndex && uploadIndex < validateIndex)
  assert.match(steps[preflightIndex].if, /inputs\.recovery_run_id != ''/)
  assert.match(steps[preflightIndex].if, /inputs\.recovery_bundle_artifact_name != ''/)
  assert.match(steps[preflightIndex].run, /recovery-preflight\.js/)
  assert.match(steps[preflightIndex].run, /--allow-full-retranslate "\$\{\{ inputs\.allow_full_retranslate \}\}"/)
  assert.match(steps[agentsIndex].run, /--recovery-analysis "\$RECOVERY_ANALYSIS"/)
  assert.equal(steps[createIndex].if, '${{ always() && inputs.should_translate && steps.manifest.outputs.count != \'0\' }}')
  assert.equal(steps[uploadIndex].if, '${{ always() && inputs.should_translate && steps.manifest.outputs.count != \'0\' }}')
  assert.equal(steps[uploadIndex].with['retention-days'], 30)
  assert.match(steps[uploadIndex].with.name, /translation-recovery-/)
})

test('translation workers upload a standalone review state for Feishu review actions', () => {
  const source = fs.readFileSync(path.join(process.cwd(), '.github/workflows/_translate-content-group.yml'), 'utf8')
  const workflow = yaml.load(source)
  const steps = workflow.jobs.translate.steps
  const buildIndex = steps.findIndex(step => step.name === 'Build reconciliation review state')
  const uploadIndex = steps.findIndex(step => step.name === 'Upload reconciliation review state')
  const resolveIndex = steps.findIndex(step => step.name === 'Resolve effective translation mode')

  assert.ok(buildIndex >= 0 && buildIndex < uploadIndex && uploadIndex < resolveIndex)
  assert.equal(steps[buildIndex].if, '${{ failure() && inputs.should_translate && steps.reconciliation.outcome == \'failure\' }}')
  assert.equal(steps[uploadIndex].if, '${{ failure() && inputs.should_translate && steps.reconciliation.outcome == \'failure\' }}')
  assert.match(steps[buildIndex].run, /reconciliation-review-state\.js/)
  assert.match(steps[buildIndex].run, /--batch-number "\$\{\{ inputs\.batch_number \}\}"/)
  assert.equal(steps[uploadIndex].uses, 'actions/upload-artifact@v6')
  assert.match(steps[uploadIndex].with.name, /^translation-reconciliation-review-state-\$\{\{ inputs\.target \}\}-\$\{\{ inputs\.group \}\}-\$\{\{ github\.run_id \}\}-\$\{\{ inputs\.batch_number \}\}$/)
  assert.match(steps[uploadIndex].with.path, /tmp\/translation-reconciliation-review-state\.json/)
  assert.equal(steps[uploadIndex].with['retention-days'], 30)
})

test('translation workers resolve bootstrap mode and validate only their selected group', () => {
  const source = fs.readFileSync(path.join(process.cwd(), '.github/workflows/_translate-content-group.yml'), 'utf8')
  const workflow = yaml.load(source)
  assert.equal(workflow.on.workflow_call.inputs.mode.default, 'auto')
  const steps = workflow.jobs.translate.steps
  const resolveIndex = steps.findIndex(step => step.name === 'Resolve effective translation mode')
  const materializeIndex = steps.findIndex(step => step.name === 'Materialize target baseline translation state')
  const manifestIndex = steps.findIndex(step => step.name === 'Build group translation manifest')
  const validationIndex = steps.findIndex(step => step.name === 'Validate unbatched translated group')
  const markerIndex = steps.findIndex(step => step.name === 'Mark completed translation bootstrap')
  const sourceIdentityIndex = steps.findIndex(step => step.name === 'Validate immutable inputs')
  const regenerateIndex = steps.findIndex(step => step.name === 'Regenerate selected Chinese Reference sidebar')
  const checkpointIndex = steps.findIndex(step => step.name === 'Create validated translation checkpoints')
  assert.ok(materializeIndex >= 0 && materializeIndex < resolveIndex && resolveIndex < manifestIndex)
  assert.ok(sourceIdentityIndex >= 0 && sourceIdentityIndex < manifestIndex)
  assert.match(steps[sourceIdentityIndex].run, /source_baseline_sha/)
  assert.match(steps[sourceIdentityIndex].run, /source_checkpoint_sha/)
  assert.match(steps[sourceIdentityIndex].run, /target_baseline_sha/)
  assert.match(steps[materializeIndex].run, /materialize-translation-baseline\.js/)
  assert.match(steps[resolveIndex].run, /bootstrap-state\.js resolve[\s\S]*--summary-file tmp\/bootstrap-decision\.json/)
  assert.match(steps[resolveIndex].run, /Requested mode:[\s\S]*Effective mode:[\s\S]*Decision:[\s\S]*Pending records:/)
  assert.match(steps[resolveIndex].run, /bootstrap_status=.*bootstrap-decision\.json/)
  assert.match(steps[manifestIndex].run, /--mode "\$EFFECTIVE_TRANSLATION_MODE"/)
  assert.match(steps[validationIndex].run, /validate-group\.js --target "\$TRANSLATION_TARGET" --group "\$GROUP"/)
  assert.doesNotMatch(steps[validationIndex].run, /validate-reference|build:en|build:zh-CN|reference-manifest/)
  assert.ok(validationIndex < markerIndex && markerIndex < checkpointIndex)
  assert.ok(markerIndex < regenerateIndex && regenerateIndex < checkpointIndex)
  assert.match(steps[regenerateIndex].run, /reference-sidebar[\s\S]*--group "\$GROUP"[\s\S]*--write/)
  assert.doesNotMatch(steps[regenerateIndex].run, /reference-manifest|validate-reference/)
  assert.doesNotMatch(steps[markerIndex].if, /steps\.agents\.outputs\.failed_count.*== '0'/)
  assert.match(steps[markerIndex].if, /steps\.agents\.outputs\.remaining_count.*== '0'/)
  assert.match(steps[markerIndex].if, /steps\.mode\.outputs\.bootstrap_status == 'safe_repair'/)
})

test('translation workers authenticate exact source checkpoint inputs without binding to stale Reference manifest provenance', () => {
  const source = fs.readFileSync(path.join(process.cwd(), '.github/workflows/_translate-content-group.yml'), 'utf8')
  const workflow = yaml.load(source)
  const job = workflow.jobs.translate
  assert.equal(job.env.SOURCE_BASELINE_SHA, '${{ inputs.source_baseline_sha }}')
  assert.equal(job.env.SOURCE_CHECKPOINT_SHA, '${{ inputs.source_checkpoint_sha }}')
  assert.equal(job.env.TARGET_BASELINE_SHA, '${{ inputs.target_baseline_sha || inputs.source_checkpoint_sha }}')
  assert.equal(job.env.TOOLING_SHA, '${{ inputs.tooling_sha }}')
  const validation = job.steps.find(step => step.name === 'Validate immutable inputs')
  assert.match(validation.run, /source_baseline_sha/)
  assert.match(validation.run, /source_checkpoint_sha/)
  assert.match(validation.run, /target_baseline_sha/)
  assert.doesNotMatch(source, /git diff[^\n]*(?:TOOLING_SHA|MASTER_SHA|tooling_sha)/)
  assert.doesNotMatch(source, /generated\/en\/manifests\/reference\.json[\s\S]*sourceCommit/)
})

test('shared-docs workflow policy rejects trigger, permission, input, writer and exact-validation boundary mutations', () => {
  const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'shared-docs-policy-'))
  const validateFile = 'shared-docs-validate.yml', lockFile = 'shared-docs-lock.yml'
  const validation = fs.readFileSync(path.join('.github/workflows', validateFile), 'utf8')
  const locking = fs.readFileSync(path.join('.github/workflows', lockFile), 'utf8')
  const objectMutation = mutate => source => { const workflow = yaml.load(source); mutate(workflow); return yaml.dump(workflow, {lineWidth: -1, noRefs: true}) }
  const step = (workflow, job, name) => workflow.jobs[job].steps.find(item => item.name === name)
  const fixtures = [
    [validateFile, objectMutation(w => { delete w.on.pull_request.branches }), 'PR triggers must target master and the stacking bases, never dev'],
    [validateFile, objectMutation(w => { w.on.pull_request.branches = ['dev'] }), 'PR triggers must target master and the stacking bases, never dev'],
    [validateFile, objectMutation(w => { w.on.pull_request.branches = ['master', 'dev'] }), 'PR triggers must target master and the stacking bases, never dev'],
    [validateFile, objectMutation(w => { w.on.pull_request.branches = ['master'] }), 'PR triggers must target master and the stacking bases, never dev'],
    [lockFile, objectMutation(w => { w.on.pull_request.branches = ['master', 'feat/**'] }), 'PR triggers must target only master'],
    [lockFile, objectMutation(w => { w.on.pull_request.branches = ['master', 'dev'] }), 'PR triggers must target only master'],
    [validateFile, objectMutation(w => { w.permissions.contents = 'write' }), 'validation must be read-only'],
    [validateFile, objectMutation(w => { w.jobs.validate.permissions = {contents: 'write'} }), 'validation must be read-only'],
    [validateFile, objectMutation(w => { w.jobs.validate.env = {TOKEN: '${{ secrets.APP_SECRET }}'} }), 'isolate credentials'],
    [validateFile, objectMutation(w => { w.on.pull_request.paths = ['shared-docs/**'] }), 'without a path filter'],
    [validateFile, objectMutation(w => { w.jobs.validate.if = "github.event_name == 'workflow_dispatch'" }), 'without a path filter'],
    [validateFile, objectMutation(w => { w.jobs.validate.name = 'dynamic validation name' }), 'stable required PR check'],
    [validateFile, objectMutation(w => { w.on.workflow_dispatch.inputs.source_sha.required = false }), 'dispatch must expose immutable identities'],
    [validateFile, objectMutation(w => { w['run-name'] = 'shared-docs-validate' }), 'discoverable request ID'],
    [validateFile, objectMutation(w => { w.concurrency['cancel-in-progress'] = false }), 'separate per-PR concurrency'],
    [validateFile, objectMutation(w => { w.concurrency.group = 'shared-docs-validate-${{ github.event.pull_request.number || inputs.pr_number }}' }), 'separate per-PR concurrency'],
    [validateFile, objectMutation(w => { w.jobs.validate['timeout-minutes'] = 45 }), 'validation timeout must remain 30 minutes'],
    [validateFile, objectMutation(w => { step(w, 'validate', 'Check out exact PR head').with.ref = '${{ github.head_ref }}' }), 'exact immutable PR head'],
    [validateFile, objectMutation(w => { step(w, 'validate', 'Check out exact PR head').with['persist-credentials'] = true }), 'disable credential persistence'],
    [validateFile, objectMutation(w => { step(w, 'validate', 'Validate immutable PR identities').env.SOURCE_SHA = '${{ github.sha }}' }), 'identity env must bind exact PR head/base'],
    [validateFile, s => s.replace('test "$GITHUB_SHA" = "$SOURCE_SHA"', 'true'), 'bind dispatch to github.sha'],
    ...[validateFile, lockFile].flatMap(file => [
      [file, s => s.replace('node packages/docs-tooling/src/shared-docs/adapters/detect-groups.cjs', 'node other-detector.cjs'), 'shared group detector'],
      [file, s => s.replace('node packages/docs-tooling/src/shared-docs/adapters/detect-groups.cjs', 'node packages/docs-tooling/src/shared-docs/adapters/detect-groups.cjs || true'), 'shared group detector'],
      [file, objectMutation(w => { step(w, file === lockFile ? 'lock' : 'validate', 'Detect shared input changes').env.SOURCE_SHA = '${{ github.sha }}' }), 'immutable identities'],
      [file, objectMutation(w => { step(w, file === lockFile ? 'lock' : 'validate', 'Detect shared input changes')['continue-on-error'] = true }), 'shared group detector'],
      [file, objectMutation(w => { step(w, file === lockFile ? 'lock' : 'validate', 'Detect shared input changes').if = 'false' }), 'shared group detector'],
      [file, s => s.replace('shared-docs/${group}/source.yaml', 'shared-docs/source.yaml'), 'grouped source configuration'],
      [file, s => s.replace('RUNNER_TEMP}/shared-docs-groups', 'RUNNER_TEMP}/shared-docs-list'), 'must parse a public GitHub source URL'],
      [file, objectMutation(w => { const job = file === lockFile ? 'lock' : 'validate'; const steps = w.jobs[job].steps; const index = steps.findIndex(item => item.name === 'Detect shared input changes'); steps.push(...steps.splice(index, 1)) }), 'before install or source reads'],
    ]),
    [validateFile, s => s.replace('--shared-docs "shared-docs/$group"', '--shared-docs shared-docs'), 'every affected whole group'],
    [validateFile, s => s.replace('shared-docs-output/$group', 'shared-docs-output'), 'separate output directories'],
    [validateFile, s => s.replace('done < "$RUNNER_TEMP/shared-docs-groups"', 'done < /dev/null'), 'every affected whole group'],
    [lockFile, s => s.replace('--shared-docs "shared-docs/$group" --repo "$RUNNER_TEMP/upstream/$group"', '--shared-docs shared-docs --repo'), 'distinguish content'],
    [lockFile, s => s.replace('fs.existsSync(`shared-docs/${group}/manual.yaml`)', 'false'), 'only new regular locks'],
    [lockFile, s => s.replace('lockPatterns.join(\'|\')', "'^shared-docs/'"), 'only new regular locks'],
    [lockFile, s => s.replace("'-z', '--', 'shared-docs/'", "'-z', '--', 'shared-docs/guides/pages/'"), 'only new regular locks'],
    [lockFile, objectMutation(w => { delete step(w, 'lock', 'Classify failure for isolated reporting').env.GROUP_FAILURE }), 'distinguish content'],
    [validateFile, objectMutation(w => { delete step(w, 'validate', 'Install tooling').if }), 'skip install'],
    [validateFile, objectMutation(w => { step(w, 'validate', 'Check out read-only upstream dev snapshot').with.ref = 'dev' }), 'exact resolved SHA'],
    [validateFile, objectMutation(w => { step(w, 'validate', 'Check out read-only upstream dev snapshot').with.repository = '${{ github.repository }}' }), 'exact resolved SHA'],
    [validateFile, objectMutation(w => { step(w, 'validate', 'Check out read-only upstream dev snapshot').with['sparse-checkout-cone-mode'] = true }), 'sparsely read upstream dev'],
    [validateFile, s => s.replace('/generated/en/manifests/shared-pages/guides/\n', ''), 'sparsely read upstream dev'],
    [validateFile, s => s.replace('shared-docs build --shared-docs', 'shared-docs build --page example --shared-docs'), 'complete shared-page candidate'],
    [validateFile, s => s.replace('exit "$status"', 'exit 0'), 'complete shared-page candidate'],
    [validateFile, s => s.replace("'clone', '--single-branch'", "'clone', '--depth 1', '--single-branch'"), 'complete single-branch tracking history'],
    [validateFile, s => s.replace('^https:\\/\\/github\\.com\\/', '^https?:\\/\\/.*\\/'), 'public GitHub source URL'],
    [lockFile, objectMutation(w => { delete w.on.pull_request.branches }), 'PR triggers must target only master'],
    [lockFile, objectMutation(w => { w.on.pull_request.branches = ['dev'] }), 'PR triggers must target only master'],
    [lockFile, objectMutation(w => { w.on.pull_request.branches = ['master', 'dev'] }), 'PR triggers must target only master'],
    [lockFile, objectMutation(w => { w.jobs.lock.if = 'true' }), 'same-repository lock job'],
    [lockFile, objectMutation(w => { delete w.jobs.infrastructure_report.permissions }), 'only the same-repository lock job'],
    [lockFile, objectMutation(w => { w.jobs.fork_notice.permissions.actions = 'write' }), 'only the same-repository lock job'],
    [lockFile, objectMutation(w => { w.on.workflow_dispatch = {} }), 'PR-only lock'],
    [lockFile, objectMutation(w => { w.on.pull_request.paths = ['shared-docs/*/pages/**'] }), 'trigger must be scoped'],
    [lockFile, objectMutation(w => { w.concurrency['cancel-in-progress'] = true }), 'cancellation rule'],
    [lockFile, objectMutation(w => { w.jobs.lock['timeout-minutes'] = 30 }), 'lock timeout must remain 45 minutes'],
    [lockFile, s => s.replace('Please submit this onboarding PR from a branch in this repository', 'Generate a lock locally'), 'exact successful warning'],
    [lockFile, objectMutation(w => { step(w, 'lock', 'Install tooling').env = {GH_TOKEN: '${{ github.token }}'} }), 'credentials must be scoped only'],
    [lockFile, objectMutation(w => { w.jobs.lock.env = {GH_TOKEN: '${{ github.token }}'} }), 'isolate credentials'],
    [lockFile, objectMutation(w => { step(w, 'lock', 'Create missing initial locks').env = {APP_SECRET: '${{ secrets.APP_SECRET }}'} }), 'only best-effort infrastructure card steps'],
    [lockFile, s => s.replace("status !== 'A'", "status !== 'M'"), 'only new regular locks'],
    [lockFile, s => s.replace("entry.startsWith('100644 ')", 'true'), 'only new regular locks'],
    [lockFile, s => s.replace('test "$remote_head" = "$SOURCE_SHA"', 'test -n "$remote_head"'), 'recheck the remote head'],
    [lockFile, s => s.replace('git push "https:', 'git push --force "https:'), 'without force'],
    [lockFile, s => s.replace('GIT_CONFIG_COUNT=1', 'GIT_CONFIG_COUNT=0'), 'ephemeral HTTP authorization'],
    [lockFile, objectMutation(w => { step(w, 'lock', 'Dispatch and wait for exact pushed validation').if = 'always()' }), 'dispatch only actual pushes'],
    [lockFile, objectMutation(w => { step(w, 'lock', 'Dispatch and wait for exact pushed validation').env.SOURCE_SHA = '${{ github.event.pull_request.head.sha }}' }), 'exact SHA, branch and unique request ID'],
    [lockFile, s => s.replace('request_id="lock-$GITHUB_RUN_ID-$GITHUB_RUN_ATTEMPT"', 'request_id="lock-static"'), 'unique request ID'],
    [lockFile, s => s.replace('gh workflow run shared-docs-validate.yml --repo "$GITHUB_REPOSITORY"', 'gh workflow run shared-docs-validate.yml'), 'explicitly select the current repository'],
    [lockFile, s => s.replace('run.headSha === process.env.SOURCE_SHA', 'true'), 'authenticate/wait for the exact SHA'],
    [lockFile, s => s.replace("run.event === 'workflow_dispatch'", 'true'), 'authenticate/wait for the exact SHA'],
    [lockFile, s => s.replace('run.headBranch === process.env.PR_HEAD_BRANCH', 'true'), 'authenticate/wait for the exact SHA'],
    [lockFile, s => s.replace('run.displayTitle === `shared-docs-validate ${process.env.VALIDATION_REQUEST_ID}`', 'true'), 'authenticate/wait for the exact SHA'],
    [lockFile, s => s.replace('--exit-status || status=$?', '--exit-status || true'), 'authenticate/wait for the exact SHA'],
    [lockFile, s => s.replace(" && result.conclusion !== 'cancelled'", ''), 'cancelled or unconfirmed child runs'],
    [lockFile, objectMutation(w => { const dispatch = step(w, 'lock', 'Dispatch and wait for exact pushed validation'); dispatch.run = dispatch.run.replace("echo 'failure_class=infrastructure'", "echo 'failure_class=validation'") }), 'cancelled or unconfirmed child runs'],
    [lockFile, s => s.replace("1) echo 'failure_class=content'", "1) echo 'failure_class=infrastructure'"), 'distinguish content'],
    [lockFile, objectMutation(w => { step(w, 'lock', 'Classify failure for isolated reporting').if = 'failure()' }), 'distinguish content'],
    [lockFile, objectMutation(w => { w.jobs.infrastructure_report.if = 'failure()' }), 'isolated, same-repository'],
    [lockFile, objectMutation(w => { step(w, 'infrastructure_report', 'Check out trusted reporting tooling').with.ref = '${{ github.event.pull_request.head.sha }}' }), 'trusted PR base'],
    [lockFile, s => s.replace('--file tmp/shared-docs-infrastructure-failure.md', '--file /tmp/shared-docs-failure.md'), 'repository-relative input'],
    [lockFile, s => s.replace('--status failure', '--status failed'), 'supported failure status'],
    [lockFile, s => s.replaceAll("${{ vars.FEISHU_NOTIFICATIONS_DISABLED || '' }}", ''), 'honor the kill switch'],
  ]
  try {
    for (const [file, mutate, expected] of fixtures) {
      const original = file === validateFile ? validation : locking
      const changed = mutate(original)
      assert.notEqual(changed, original, `${file}: ${expected} mutation must change the source`)
      const destination = path.join(directory, file)
      fs.writeFileSync(destination, changed)
      const errors = validateWorkflowPolicies(directory)
      assert.ok(errors.some(error => error.includes(`${file}: shared-docs`) && error.includes(expected)), `${file}: expected ${expected}; got ${errors.join('\n')}`)
      fs.unlinkSync(destination)
    }
  } finally { fs.rmSync(directory, {recursive: true, force: true}) }
})

test('shared-docs manual update lane policy rejects trigger, permission, discovery, matrix, gate and delivery mutations', () => {
  const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'shared-docs-lane-policy-'))
  const laneFile = 'shared-docs-manual-update.yml'
  const lane = fs.readFileSync(path.join('.github/workflows', laneFile), 'utf8')
  const objectMutation = mutate => source => { const workflow = yaml.load(source); mutate(workflow); return yaml.dump(workflow, {lineWidth: -1, noRefs: true}) }
  const step = (workflow, job, name) => workflow.jobs[job].steps.find(item => item.name === name)
  const fixtures = [
    [objectMutation(w => { delete w.on.schedule }), 'scheduled update and dispatch-only lane triggers'],
    [objectMutation(w => { w.on.workflow_dispatch.inputs.mode.default = 'promote' }), 'dispatch inputs'],
    [objectMutation(w => { w.on.workflow_dispatch.inputs.draft_pr.default = 'false' }), 'dispatch inputs'],
    [objectMutation(w => { w.concurrency['cancel-in-progress'] = true }), 'serialize schedule runs and per-group dispatches'],
    [objectMutation(w => { w.concurrency.queue = 'max' }), 'production queue'],
    [objectMutation(w => { w.concurrency.group = 'shared-docs-manual-update' }), 'serialize schedule runs and per-group dispatches'],
    [objectMutation(w => { w.concurrency.group = "shared-docs-manual-update-${{ github.event_name == 'workflow_dispatch' && inputs.group || 'schedule' }}" }), 'serialize schedule runs and per-group dispatches'],
    [objectMutation(w => { w.permissions.actions = 'read' }), 'lane must carry the built-in-token delivery ceiling'],
    [objectMutation(w => { w.jobs.lane.permissions.contents = 'read' }), 'lane must carry the built-in-token delivery ceiling'],
    [objectMutation(w => { w.jobs.lane.permissions['pull-requests'] = 'read' }), 'lane must carry the built-in-token delivery ceiling'],
    [objectMutation(w => { w.jobs.lane.permissions.actions = 'read' }), 'lane must carry the built-in-token delivery ceiling'],
    [objectMutation(w => { w.jobs.discover.permissions.contents = 'write' }), 'discover must stay read-only'],
    [objectMutation(w => { w.jobs.lane.needs = [] }), 'wired to discover outputs'],
    [objectMutation(w => { w.jobs.lane.strategy['fail-fast'] = true }), 'fail-fast: false'],
    [objectMutation(w => { w.jobs.lane.strategy.matrix.group = ['node'] }), 'discovered groups with fail-fast: false'],
    [objectMutation(w => { w.jobs.lane.concurrency.group = 'shared-docs-manual-lane-${{ matrix.group }}' }), 'unified shared-docs-group lock'],
    [objectMutation(w => { w.jobs.lane.concurrency.group = 'shared-docs-group-${{ github.run_id }}' }), 'unified shared-docs-group lock'],
    [objectMutation(w => { w.jobs.lane.concurrency['cancel-in-progress'] = true }), 'serialize per matrix group'],
    [objectMutation(w => { w.jobs.lane.concurrency.queue = 'max' }), 'serialize per matrix group'],
    [objectMutation(w => { step(w, 'discover', 'Check out pinned master for group discovery').with['persist-credentials'] = true }), 'credential persistence'],
    [source => source.replace('node scripts/docs-workflow/discover-manual-groups.js --group "$GROUP"', 'echo \'["node"]\''), 'discover-manual-groups.js'],
    [source => source.replace('$(node scripts/docs-workflow/discover-manual-groups.js)', '\'["node"]\''), 'discover-manual-groups.js'],
    [source => source.replace('jq -ce ', 'jq -e '), 'discover-manual-groups.js'],
    [objectMutation(w => { w.jobs.lane.env.GROUP = '${{ inputs.group }}' }), 'matrix.group'],
    [objectMutation(w => { w.jobs.lane.env.GH_TOKEN = '${{ github.token }}' }), 'keep GH_TOKEN out of job-level env'],
    [objectMutation(w => { step(w, 'lane', 'Gate the single-flight lane per group').env.GH_TOKEN = '${{ secrets.SHARED_DOCS_UPDATE_PAT }}' }), 'step-scoped github.token'],
    [objectMutation(w => { delete step(w, 'lane', 'Install tooling').if }), 'gated behind the per-group single-flight check'],
    [source => source.replaceAll('test -f "shared-docs/$GROUP/manual.yaml"', 'true'), 'manual-layout group'],
    [source => source.replaceAll('[[ "$BASE_REF" == master ]]', 'true'), 'master base'],
    [source => source.replaceAll('^[a-z0-9]+(-[a-z0-9]+)*$', '.*'), 'a slug group'],
    [source => source.replaceAll('"$MODE" == promote', '"$MODE" == "$MODE"'), 'a known mode'],
    [source => source.replace('--state open --limit 500', '--state merged --limit 500'), 'open candidate branches'],
    [source => source.replace('grep -E "^shared-docs-(update|promote)/${GROUP}-[0-9a-f]{7,40}$"', 'true'), 'open candidate branches'],
    [objectMutation(w => { step(w, 'lane', 'Check out the lane base').with.ref = '${{ github.head_ref }}' }), 'validated dispatch input'],
    [objectMutation(w => { step(w, 'lane', 'Check out read-only upstream dev snapshot').with.repository = '${{ github.repository }}' }), 'read-only and sparse'],
    [objectMutation(w => { step(w, 'lane', 'Check out read-only upstream dev snapshot').with['sparse-checkout'] = '/' }), 'read-only and sparse'],
    [source => source.replace('--dev .shared-docs-dev --out "$out"', '--out "$out"'), 'dual-layout update/promote command'],
    [source => source.replace('[ "$status" != 0 ] && [ "$status" != 3 ]', '[ "$status" != 0 ]'), 'pass the blocked exit code through to classify'],
    [objectMutation(w => { step(w, 'lane', 'Audit cloud-parameter coverage').if = 'true' }), 'coverage audit must stay gated behind the per-group single-flight check'],
    [objectMutation(w => { delete step(w, 'lane', 'Audit cloud-parameter coverage').if }), 'coverage audit must stay gated behind the per-group single-flight check'],
    [source => source.replace('node scripts/docs-workflow/shared-docs-cloud-param-audit.js', 'node scripts/docs-workflow/nope.js'), 'coverage audit must run prose-only against the audited clone and warn-and-continue on failure'],
    [source => source.replace('--group "$GROUP" --prose-only', '--group "$GROUP"'), 'coverage audit must run prose-only against the audited clone and warn-and-continue on failure'],
    [source => source.replace('--upstream-repo "$RUNNER_TEMP/upstream/$GROUP"', '--upstream-repo "$RUNNER_TEMP/other"'), 'coverage audit must run prose-only against the audited clone and warn-and-continue on failure'],
    [source => source.replace('--out "$out/cloud-param-audit"', '--out "$out/audit"'), 'coverage audit must run prose-only against the audited clone and warn-and-continue on failure'],
    [source => source.replace("::warning::the prose-only cloud-param audit failed", "exit 1 # audit failure is fatal now"), 'coverage audit must run prose-only against the audited clone and warn-and-continue on failure'],
    [objectMutation(w => { const steps = w.jobs.lane.steps; const index = steps.findIndex(item => item.name === 'Audit cloud-parameter coverage'); const moved = steps.splice(index, 1)[0]; steps.push(moved) }), 'single-flight gating must precede install'],
    [source => source.replace('grep -Eq "^next: [0-9a-f]{40}$"', 'true'), 'authenticate the lock identity'],
    [source => source.replace('grep -Eq "^current: [0-9a-f]{40}$"', 'true'), 'authenticate the lock identity'],
    [source => source.replace('git add -- ', 'git add -A # '), 'stage explicit paths'],
    [objectMutation(w => { step(w, 'lane', 'Deliver the candidate as a PR').env.GITHUB_TOKEN = '${{ secrets.SHARED_DOCS_UPDATE_PAT }}' }), 'step-scoped built-in GITHUB_TOKEN'],
    [objectMutation(w => { delete step(w, 'lane', 'Deliver the candidate as a PR').env.GH_TOKEN }), 'step-scoped built-in GITHUB_TOKEN'],
    [source => source.replace('git push "$push_url"', 'git push --force "$push_url"'), 'non-forcefully'],
    [source => source.replace('gh pr create \\', 'gh pr create'), 'open its PR as github-actions[bot] through the built-in token'],
    [source => source.replace('--repo "$GITHUB_REPOSITORY" --base "$BASE_REF" --head "$branch"', '--repo "$GITHUB_REPOSITORY" --head "$branch"'), 'open its PR as github-actions[bot] through the built-in token'],
    [source => source.replace('node scripts/docs-workflow/dispatch-pr-validation.js', 'node scripts/docs-workflow/noop.js'), 'dispatch the bot-PR validation chain'],
    [source => source.replace('gh workflow run localized-docs-validate.yml', 'gh workflow run noop.yml'), 'dispatch the bot-PR validation chain'],
    [objectMutation(w => { step(w, 'lane', 'Retain the lane evidence').if = 'failure()' }), 'retained per matrix group even when the lane fails'],
    [objectMutation(w => { step(w, 'lane', 'Retain the lane evidence').with.name = 'shared-docs-manual-lane-${{ github.run_id }}' }), 'retained per matrix group even when the lane fails'],
    [source => source.replace("jq -e '.blocked == true'", "jq -e '.never == true'"), 'classify blocked, up-to-date, no-op and candidate outcomes'],
    [source => source.replace("echo 'result=blocked'", "echo 'result=candidate'"), 'classify blocked, up-to-date, no-op and candidate outcomes'],
    [source => source.replace("jq -e '.noop == true'", "jq -e '.never == true'"), 'classify blocked, up-to-date, no-op and candidate outcomes'],
    [source => source.replace("echo 'result=no-op'", "echo 'result=candidate'"), 'classify blocked, up-to-date, no-op and candidate outcomes'],
    [objectMutation(w => { step(w, 'lane', 'Report the blocked surface').if = 'always()' }), 'fail the lane without staging anything'],
    [source => source.split("jq -r '.removedPublished[]'").join('true'), 'fail the lane without staging anything'],
    [objectMutation(w => { step(w, 'lane', 'Draft the advisory proposals').if = 'always()' }), 'run only for update-mode candidates'],
    [objectMutation(w => { step(w, 'lane', 'Draft the advisory proposals').if = "steps.single_flight.outputs.proceed == 'true' && steps.classify.outputs.result == 'candidate'" }), 'run only for update-mode candidates'],
    [objectMutation(w => { step(w, 'lane', 'Draft the advisory proposals').env.AGENTIC_PROVIDER_API_KEY = '${{ secrets.DEEPSEEK_API_KEY }}' }), 'same provisioned gateway chain as the REST refresh'],
    [objectMutation(w => { step(w, 'lane', 'Draft the advisory proposals').env.REST_UPSTREAM_AGENT_BASE_URL = '${{ vars.DEEPSEEK_BASE_URL }}' }), 'same provisioned gateway chain as the REST refresh'],
    [source => source.replace('shared-docs-manual-decide.js', 'decide-batches.js'), 'gated decide script'],
    [source => source.replace('--api-key-env AGENTIC_PROVIDER_API_KEY', '--api-key-env OTHER_KEY'), 'gated decide script'],
    [source => source.replace('--audit-dir "$out/cloud-param-audit"', '--audit-dir "$out/audit"'), 'the cloud-content stage must pass the prose-only audit output directory through --audit-dir'],
    [source => source.replace('shared-docs-manual-merge-proposals.js', 'merge.js'), 'deterministic and absent'],
    [source => source.replace('[ -f "$out/proposals.jsonl" ]', 'true'), 'deterministic and absent'],
    [source => source.replace('if [ -f "$out/manual.yaml" ]', 'if false'), 'exclusion pairing and the decision ledger atomically'],
    [source => source.replace('if [ -f "$out/ledger.json" ]', 'if false'), 'exclusion pairing and the decision ledger atomically'],
    [source => source.replace('git add -- "${staged_paths[@]}"', 'git add -- "shared-docs/$GROUP/lock.yaml"'), 'exclusion pairing and the decision ledger atomically'],
    [source => source.replace('Zero-auto-adoption pairing', 'pairing'), 'pairing and any advisory degradation'],
    [source => source.replace('Advisory stage degraded', 'degraded'), 'pairing and any advisory degradation'],
    [source => source.replace('[ "$CLASSIFY_RESULT" = blocked ]', 'false'), 'report the blocked outcome'],
    [source => source.replace('[ "$CLASSIFY_RESULT" = no-op ]', 'false'), 'report the blocked outcome'],
    // PR-12: the deferred-addition revival pass and its delivery mirror.
    [objectMutation(w => { step(w, 'lane', 'Draft advisory proposals for revived additions').if = 'always()' }), 'the revival advisory must use the provisioned D6 gateway fallback chain'],
    [objectMutation(w => { step(w, 'lane', 'Draft advisory proposals for revived additions').env.AGENTIC_PROVIDER_API_KEY = '${{ secrets.DEEPSEEK_API_KEY }}' }), 'the revival advisory must use the provisioned D6 gateway fallback chain'],
    [objectMutation(w => { step(w, 'lane', 'Draft advisory proposals for revived additions').env.REST_UPSTREAM_AGENT_MODEL = '${{ vars.AGENTIC_TRANSLATION_MODEL }}' }), 'the revival advisory must use the provisioned D6 gateway fallback chain'],
    [objectMutation(w => { step(w, 'lane', 'Draft advisory proposals for revived additions').env.REST_UPSTREAM_AGENT_BASE_URL = '${{ vars.DEEPSEEK_BASE_URL }}' }), 'the revival advisory must use the provisioned D6 gateway fallback chain'],
    [source => source.replace('shared-docs-manual-revival-decide.js', 'noop.js'), 'the revival advisory must use the provisioned D6 gateway fallback chain'],
    [source => source.replace('--ledger "$out/revival-ledger.json"', '--ledger "$out/other.json"'), 'the revival advisory must use the provisioned D6 gateway fallback chain'],
    [objectMutation(w => { step(w, 'lane', 'Revive deferred pending additions').if = 'always()' }), 'snapshot-only staging gate'],
    [objectMutation(w => { step(w, 'lane', 'Revive deferred pending additions').if = "steps.single_flight.outputs.proceed == 'true' && steps.classify.outputs.result == 'candidate'" }), 'snapshot-only staging gate'],
    [objectMutation(w => { const s = step(w, 'lane', 'Revive deferred pending additions'); s.run = `${String(s.run)}\n          args+=(--stage)` }), 'snapshot-only staging gate'],
    [source => source.replace('[ -f "$ledger" ] || ledger="shared-docs/$GROUP/ledger.json"', '[ -f "$ledger" ] || ledger="shared-docs/other/ledger.json"'), 'snapshot-only staging gate'],
    [objectMutation(w => { const s = step(w, 'lane', 'Revive deferred pending additions'); s.run = String(s.run).replace('--lane-report "$out/report.json"', '--lane-report "$out/other.json"') }), 'snapshot-only staging gate'],
    [source => source.replace("--pr-head \"$(git rev-parse HEAD)\" \\\n            --candidate", "--pr-head \"$(git rev-parse HEAD)\""), 'snapshot-only staging gate'],
    [objectMutation(w => { const steps = w.jobs.lane.steps; steps.splice(steps.findIndex(item => item.name === 'Revive deferred pending additions'), 1) }), 'snapshot-only staging gate'],
    [objectMutation(w => { step(w, 'lane', 'Deliver the deferred-addition revival as a PR').if = 'always()' }), 'mirror the candidate delivery'],
    [objectMutation(w => { step(w, 'lane', 'Deliver the deferred-addition revival as a PR').env.GITHUB_TOKEN = '${{ secrets.SHARED_DOCS_UPDATE_PAT }}' }), 'mirror the candidate delivery'],
    [objectMutation(w => { const s = step(w, 'lane', 'Deliver the deferred-addition revival as a PR'); s.run = String(s.run).replace('git push "$push_url"', 'git push --force "$push_url"') }), 'non-forceful on their deterministic branch'],
    [objectMutation(w => { const s = step(w, 'lane', 'Deliver the deferred-addition revival as a PR'); s.run = String(s.run).replace('node packages/docs-tooling/src/reference/common/upstream/delivery.js rearm', 'node scripts/docs-workflow/noop.js') }), 'mirror the candidate delivery'],
    [objectMutation(w => { const s = step(w, 'lane', 'Deliver the deferred-addition revival as a PR'); s.run = String(s.run).replace("--repo \"$GITHUB_REPOSITORY\" --base \"$BASE_REF\" --head \"$branch\"", "--repo \"$GITHUB_REPOSITORY\" --head \"$branch\"") }), 'mirror the candidate delivery'],
    [objectMutation(w => { const s = step(w, 'lane', 'Deliver the deferred-addition revival as a PR'); s.run = String(s.run).replace('gh pr create \\', 'gh pr create') }), 'mirror the candidate delivery'],
    [objectMutation(w => { const s = step(w, 'lane', 'Deliver the deferred-addition revival as a PR'); s.run = String(s.run).replace('dispatch-pr-validation.js', 'noop.js') }), 'explicit bot-PR validation dispatch'],
    [objectMutation(w => { const s = step(w, 'lane', 'Deliver the deferred-addition revival as a PR'); s.run = String(s.run).replace('gh workflow run localized-docs-validate.yml', 'gh workflow run noop.yml') }), 'explicit bot-PR validation dispatch'],
    [objectMutation(w => { const steps = w.jobs.lane.steps; steps.splice(steps.findIndex(item => item.name === 'Deliver the deferred-addition revival as a PR'), 1) }), 'exactly the candidate and revival delivery pushers'],
    [objectMutation(w => { const s = step(w, 'lane', 'Summarize the lane outcome'); s.run = String(s.run).replace('DELIVERED_REVIVAL', 'NEVER_SET') }), 'say when a revival candidate was delivered'],
    [objectMutation(w => { const steps = w.jobs.lane.steps; const index = steps.findIndex(item => item.name === 'Revive deferred pending additions'); const moved = steps.splice(index, 1)[0]; steps.unshift(moved) }), 'the revival pass must sit between the candidate delivery and the lane summary'],
  ]
  try {
    for (const [mutate, expected] of fixtures) {
      const changed = mutate(lane)
      assert.notEqual(changed, lane, `${laneFile}: ${expected} mutation must change the source`)
      const destination = path.join(directory, laneFile)
      fs.writeFileSync(destination, changed)
      const errors = validateWorkflowPolicies(directory)
      assert.ok(errors.some(error => error.includes(`${laneFile}: shared-docs manual lane`) && error.includes(expected)),
        `${laneFile}: expected ${expected}; got ${errors.join('\n')}`)
      fs.unlinkSync(destination)
    }
  } finally { fs.rmSync(directory, {recursive: true, force: true}) }
})

test('built-in-token Git writer jobs must hold the contents write ceiling', () => {
  const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'builtin-token-writer-policy-'))
  try {
    fs.cpSync('.github/workflows', directory, {recursive: true})
    const refresh = fs.readFileSync('.github/workflows/shared-docs-cloud-pages-refresh.yml', 'utf8')
    // The refresh lane delivers with the built-in GITHUB_TOKEN; a job-level read-only pin
    // overrides the workflow ceiling and makes every delivery push fail with 403.
    const pinnedReadOnly = refresh.replace(
      '      contents: write\n      pull-requests: write\n      actions: write',
      '      contents: read\n      pull-requests: read',
    )
    assert.notStrictEqual(pinnedReadOnly, refresh, 'the lane permission pin must be present to mutate')
    fs.writeFileSync(path.join(directory, 'shared-docs-cloud-pages-refresh.yml'), pinnedReadOnly)
    assert.ok(
      validateWorkflowPolicies(directory).includes('shared-docs-cloud-pages-refresh.yml: Git writer job lane pushes with the built-in GITHUB_TOKEN but does not hold contents: write'),
      'a lane pinned contents: read must fail the built-in-token writer check',
    )
  } finally {
    fs.rmSync(directory, {recursive: true, force: true})
  }
})

test('the GA4 404 remediation Git writer inventory rejects renamed or extra pushing jobs', () => {
  const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'ga4-remediation-writer-policy-'))
  try {
    fs.cpSync('.github/workflows', directory, {recursive: true})
    const source = fs.readFileSync('.github/workflows/ga4-404-remediation.yml', 'utf8')
    // Renaming a pushing job drops it from the declared inventory.
    const renamed = source.replace('  remediation:\n', '  classify_only:\n')
    fs.writeFileSync(path.join(directory, 'ga4-404-remediation.yml'), renamed)
    assert.ok(
      validateWorkflowPolicies(directory).includes('ga4-404-remediation.yml: git push is forbidden outside the declared Git writer inventory: classify_only'),
      'a renamed pushing job must fall outside the declared Git writer inventory',
    )
    // A new job carrying git push without an inventory entry is rejected.
    const extra = source.replace('\n  apply_reply:\n', '\n  rogue_publisher:\n    runs-on: ubuntu-latest\n    timeout-minutes: 10\n    steps:\n      - run: git push origin HEAD:refs/heads/ga4-404-remediation/rogue\n\n  apply_reply:\n')
    fs.writeFileSync(path.join(directory, 'ga4-404-remediation.yml'), extra)
    assert.ok(
      validateWorkflowPolicies(directory).includes('ga4-404-remediation.yml: git push is forbidden outside the declared Git writer inventory: rogue_publisher'),
      'an undeclared pushing job must be rejected',
    )
  } finally {
    fs.rmSync(directory, {recursive: true, force: true})
  }
})

test('releasing held PR workflows cannot cancel the same-head review checks (#2790 and #2788)', () => {
  for (const name of ['localized-docs-validate', 'write-review-approval']) {
    const workflow = yaml.load(fs.readFileSync(`.github/workflows/${name}.yml`, 'utf8'))
    const concurrency = workflow.concurrency ?? workflow.jobs.validate.concurrency
    // A held pull_request can enter concurrency after a newer pull_request_review.
    // The event must be unconditional, even when the translation head SHA is present.
    assert.ok(concurrency.group.includes('-${{ github.event_name }}-'), name)
    assert.equal(concurrency['cancel-in-progress'], true)
  }
})

test('translation approval runs both remaining required checks and the full read-only site workflow', () => {
  const workflow = name => yaml.load(fs.readFileSync(`.github/workflows/${name}.yml`, 'utf8'))
  for (const name of ['shared-docs-validate', 'cloud-docs-validate']) {
    const w = workflow(name)
    assert.deepEqual(w.on.pull_request_review, {types: ['submitted']})
    const job = w.jobs.validate
    // Only a job that actually runs can use the required check name.
    assert.equal(job.name, `\${{ (${job.if}) && '${name}' || 'unrelated-${name}-review' }}`)
    assert.match(job.if, /github.event.review.commit_id == github.event.pull_request.head.sha/)
    assert.match(job.if, /github.event.review.state == 'approved'/)
    assert.equal(job.steps.find(s => s.id === 'identity').env.SOURCE_SHA, '${{ github.event.pull_request.head.sha || inputs.source_sha }}')
    assert.deepEqual(w.permissions, {contents: 'read'})
  }
  const site = workflow('localized-docs-validate').jobs.review_site
  assert.equal(site.needs, 'validate')
  assert.equal(site.uses, './.github/workflows/site-validation.yml')
  assert.match(site.if, /needs.validate.outputs.approval == 'approved'/)
  assert.deepEqual(site.permissions, {contents: 'read'})
  assert.equal(site.secrets, undefined)
  assert.ok(Object.hasOwn(workflow('site-validation').on, 'workflow_call'))
})

test('translation preflight cannot publish or block the required review check (#2784 and #2786)', () => {
  const {jobs} = yaml.load(fs.readFileSync('.github/workflows/localized-docs-validate.yml', 'utf8'))
  const preview = "github.event_name != 'pull_request_review' && startsWith(github.event.pull_request.head.ref || github.ref_name, 'translate/zh-guides-')"
  const steps = jobs.validate.steps
  const metadata = steps.find(s => s.id === 'pr_body')
  assert.equal(metadata.env.PREVIEW, `\${{ ${preview} }}`)
  assert.equal(jobs.validate.name, `\${{ !(${jobs.validate.if}) && 'unrelated-review' || (${preview}) && 'localized-docs-preview' || 'localized-docs-validate' }}`)
  // Both event orders must leave content validation intact, including body edits.
  assert.equal(steps.find(s => s.name === 'Validate localized Chinese Guides candidate').if, "steps.changes.outputs.changed == 'true'")
  assert.equal(jobs.review_site.needs, 'validate')
})

test('translation PRs require one live approval of this head, independent of the body', t => {
  const workflow = yaml.load(fs.readFileSync('.github/workflows/localized-docs-validate.yml', 'utf8'))
  const steps = workflow.jobs.validate.steps
  const extract = steps.find(s => s.id === 'pr_body').run
  const gate = steps.find(s => s.name === 'Check translation approval')
  assert.ok(gate)
  const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'localized-review-'))
  t.after(() => fs.rmSync(dir, {recursive: true, force: true}))
  const head = 'a'.repeat(40)
  const author = {id: 1, type: 'User', login: 'author'}
  const user = {id: 2, type: 'User', login: 'writer'}
  const approve = {id: 234, user, state: 'APPROVED', commit_id: head}
  const pr = {number: 123, user: author, base: {ref: 'master'}, head: {ref: 'translate/zh-guides-demo', sha: head, repo: {full_name: 'org/docs'}},
    body: '- [x] Approved'}
  const mock = path.join(dir, 'mock.cjs')
  fs.writeFileSync(mock, `
    const {pull, reviews, permission} = JSON.parse(process.env.FIXTURE)
    global.fetch = async url => {
      const route = String(url).split('/repos/org/docs/')[1]
      const page = Number(new URL(url).searchParams.get('page'))
      const data = route === 'pulls/123' ? pull
        : route.startsWith('pulls/123/reviews?') && page > 0 ? reviews?.slice((page-1)*100, page*100)
        : ['collaborators/writer/permission', 'collaborators/editor/permission'].includes(route) ? {permission}
        : null
      return {ok: !!data, status: data ? 200 : 403, json: async () => data}
    }
  `)
  let receipt
  function run(reviews, {pull = pr, permission = 'write', preview = false} = {}) {
    receipt = undefined
    const output = path.join(dir, 'out')
    fs.writeFileSync(output, '')
    const env = {PATH: process.env.PATH, NODE_OPTIONS: '--require=' + mock, RUNNER_TEMP: dir, GITHUB_STEP_SUMMARY: path.join(dir, 'summary'),
      GITHUB_OUTPUT: output, GITHUB_REPOSITORY: 'org/docs', PR_NUMBER: '123', SOURCE_SHA: head, PREVIEW: String(preview),
      GH_API_URL: 'https://api.github.com', GH_PR_READ_TOKEN: 'test', FIXTURE: JSON.stringify({pull, reviews, permission})}
    const result = spawnSync('bash', ['-c', extract], {env, encoding: 'utf8'})
    if (result.status !== 0) return 'error'
    const metadata = fs.readFileSync(output, 'utf8')
    const approval = /^approval=(.+)$/m.exec(metadata)?.[1]
    const record = /^translation_review=(.+)$/m.exec(metadata)?.[1]
    if (record) receipt = JSON.parse(record)
    const checked = spawnSync('bash', ['-c', gate.run], {env: {...env, APPROVAL: approval}})
    if (checked.status !== 0) return 'blocked'
    return approval === 'preview' ? 'preview' : 'pass'
  }
  // A preview needs no review API, even when it finishes after an approval.
  assert.equal(run(null, {preview: true}), 'preview')
  assert.deepEqual(receipt, {state: 'preview', head, pr: 123})
  assert.equal(run([approve], {preview: true}), 'preview')
  assert.equal(run([], {preview: true, pull: {...pr, head: {...pr.head, sha: 'b'.repeat(40)}}}), 'error')
  assert.equal(run([]), 'blocked')
  assert.equal(run([approve], {pull: {...pr, body: null}}), 'pass')
  assert.deepEqual(receipt, {state: 'approved', head, pr: 123, reviewId: 234, reviewerId: 2})
  assert.equal(run([approve], {pull: {...pr, head: {...pr.head, repo: {full_name: 'other/fork'}}}}), 'pass')
  assert.equal(receipt, undefined)
  assert.equal(run([approve], {permission: 'read'}), 'blocked')
  assert.equal(run([{...approve, user: author}]), 'blocked')
  assert.equal(run([{...approve, user: {...user, type: 'Bot'}}]), 'blocked')
  assert.equal(run([{...approve, commit_id: 'b'.repeat(40)}]), 'blocked')
  assert.equal(run([{...approve, state: 'DISMISSED'}]), 'blocked')
  assert.equal(run([approve, {...approve, state: 'CHANGES_REQUESTED'}]), 'blocked')
  const editor = {id: 3, type: 'User', login: 'editor'}
  assert.equal(run([approve, {...approve, user: editor, state: 'CHANGES_REQUESTED'}]), 'blocked')
  assert.equal(receipt, undefined)
  assert.equal(run([{...approve, user: editor, state: 'CHANGES_REQUESTED'}, approve]), 'blocked')
  assert.equal(run([approve, {...approve, state: 'COMMENTED'}]), 'pass')
  assert.equal(run([{...approve, state: 'CHANGES_REQUESTED'}, approve]), 'pass')
  const comments = Array(99).fill({...approve, state: 'COMMENTED'})
  assert.equal(run([approve, ...comments, {...approve, state: 'DISMISSED'}]), 'blocked')
  assert.equal(run([...comments, ...comments, approve]), 'pass')
  assert.equal(run(null), 'error')
  assert.equal(run([approve], {pull: {...pr, head: {...pr.head, sha: 'c'.repeat(40)}}}), 'error')
  assert.equal(run([], {pull: {...pr, head: {...pr.head, ref: 'feat/ordinary'}}}), 'pass')
})

test('localized-docs PR validation workflow policy rejects permission, queue, trigger, SHA, PR body interpolation, and command mutations', () => {
  const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'localized-docs-policy-'))
  const file = 'localized-docs-validate.yml'
  const original = fs.readFileSync(path.join('.github/workflows', file), 'utf8')
  const objectMutation = mutate => source => {
    const workflow = yaml.load(source)
    mutate(workflow)
    return yaml.dump(workflow, { lineWidth: -1, noRefs: true })
  }
  const step = (workflow, job, name) => workflow.jobs[job].steps.find(item => item.name === name)
  const fixtures = [
    [objectMutation(w => { w.permissions.contents = 'write' }), 'must remain strictly read-only'],
    [objectMutation(w => { w.permissions['pull-requests'] = 'write' }), 'must remain strictly read-only'],
    [objectMutation(w => { w.jobs.validate.permissions = { contents: 'write' } }), 'must remain strictly read-only'],
    [objectMutation(w => { const s = w.jobs.validate.steps; const prIdx = s.findIndex(x => x.name === 'Extract PR body metadata'); const [prStep] = s.splice(prIdx, 1); const instIdx = s.findIndex(x => x.name === 'Install tooling'); s.splice(instIdx + 1, 0, prStep) }), 'fetch live PR body via read-only GitHub API before installing tooling'],
    [s => s.replace('pulls/${prNumber}', 'GITHUB_EVENT_PATH'), 'fetch live PR body via read-only GitHub API before installing tooling'],
    [s => s.replace('const repo = process.env.GITHUB_REPOSITORY;', "if (process.env.GITHUB_EVENT_NAME !== 'pull_request') return; const repo = process.env.GITHUB_REPOSITORY;"), 'fetch live PR body via read-only GitHub API before installing tooling'],
    [objectMutation(w => { const target = step(w, 'validate', 'Validate localized Chinese Guides candidate'); target.env = { ...(target.env || {}), MY_TOKEN: '${{ github.token }}' } }), 'must remain strictly read-only without secrets, tokens, or writers'],
    [objectMutation(w => { const target = step(w, 'validate', 'Validate localized Chinese Guides candidate'); target.env = { ...(target.env || {}), MY_TOKEN: "${{ github['token'] }}" } }), 'must remain strictly read-only without secrets, tokens, or writers'],
    [objectMutation(w => { const target = step(w, 'validate', 'Validate localized Chinese Guides candidate'); target.env = { ...(target.env || {}), ALL_SECRETS: '${{ toJSON(secrets) }}' } }), 'must remain strictly read-only without secrets, tokens, or writers'],
    [objectMutation(w => { const target = step(w, 'validate', 'Validate localized Chinese Guides candidate'); target.env = { ...(target.env || {}), MY_SECRET: "${{ secrets['DEPLOY_KEY'] }}" } }), 'must remain strictly read-only without secrets, tokens, or writers'],
    [objectMutation(w => { w.jobs.validate.concurrency.group = 'docs-production-dev' }), 'job-level concurrency must not acquire docs-production-dev'],
    [objectMutation(w => { w.jobs.validate.concurrency.queue = 'max' }), 'isolated per-PR and per-event concurrency'],
    [objectMutation(w => { w.jobs.validate.concurrency['cancel-in-progress'] = false }), 'isolated per-PR and per-event concurrency'],
    [objectMutation(w => { w.jobs.validate.name = 'localized-docs-validate' }), 'separate translation previews'],
    [objectMutation(w => { step(w, 'validate', 'Extract PR body metadata').env.PREVIEW = 'true' }), 'separate translation previews'],
    [objectMutation(w => { w.jobs.review_site.secrets = 'inherit' }), 'only after live translation approval'],
    [objectMutation(w => { w.jobs.review_site.if = 'always()' }), 'only after live translation approval'],
    [objectMutation(w => { w.jobs.validate.outputs.approval = 'approved' }), 'only after live translation approval'],
    [objectMutation(w => { w.on.pull_request.branches = ['master', 'dev'] }), 'must target master'],
    [objectMutation(w => { w.on.pull_request.types = ['opened', 'synchronize', 'reopened', 'ready_for_review'] }), 'edited in pull_request types'],
    [objectMutation(w => { w.on.pull_request_review.types = ['submitted'] }), 'submitted/dismissed reviews'],
    [objectMutation(w => { step(w, 'validate', 'Validate localized Chinese Guides candidate').env.ZDOC_TRANSLATION_REVIEW = 'approved' }), 'live approval for the current translation head'],
    [s => s.replace('pr.head.repo?.full_name === repo', 'true'), 'live approval for the current translation head'],
    [s => s.replace('review.commit_id !== pr.head.sha', 'false'), 'live approval for the current translation head'],
    [objectMutation(w => { step(w, 'validate', 'Check translation approval')['continue-on-error'] = true }), 'live approval for the current translation head'],
    [objectMutation(w => { step(w, 'validate', 'Check translation approval').env.APPROVAL = 'approved' }), 'live approval for the current translation head'],
    [objectMutation(w => { w.on.pull_request.paths = ['localized-docs/zh-CN/guides/**'] }), 'without top-level pull_request paths filters'],
    [objectMutation(w => { step(w, 'validate', 'Detect localized Chinese Guides changes').run = 'echo changed=true >> "$GITHUB_OUTPUT"' }), 'detect-changes.cjs'],
    [objectMutation(w => { w.on.workflow_dispatch.inputs.source_sha.required = false }), 'dispatch must expose immutable identities'],
    [objectMutation(w => { w.jobs.validate['timeout-minutes'] = 15 }), '30-minute timeout'],
    [objectMutation(w => { step(w, 'validate', 'Check out exact PR head').with.ref = '${{ github.head_ref }}' }), 'exact immutable PR head'],
    [objectMutation(w => { step(w, 'validate', 'Check out exact PR head').with['persist-credentials'] = true }), 'exact immutable PR head'],
    [objectMutation(w => { step(w, 'validate', 'Validate immutable PR identities').env.SOURCE_SHA = '${{ github.sha }}' }), 'immutable PR/SHA identities'],
    [s => s.replace('test "$GITHUB_SHA" = "$SOURCE_SHA"', 'true'), 'immutable PR/SHA identities'],
    [objectMutation(w => { const target = step(w, 'validate', 'Validate localized Chinese Guides candidate'); target.run = `${target.run}\necho '\${{ github.event.pull_request.body }}'` }), 'never interpolate PR body in shell scripts'],
    [s => s.replace('pnpm docs-tooling localized-docs pr-check', 'pnpm docs-tooling localized-docs check'), 'fail-closed invoke pnpm docs-tooling localized-docs pr-check'],
    [s => s.replace('--base "$BASE_SHA"', '--base ""'), 'Aliyun OSS/fork image checks'],
    [objectMutation(w => { delete step(w, 'validate', 'Validate localized Chinese Guides candidate').env.ZH_CN_IMAGE_BED_URL }), 'Aliyun OSS/fork image checks'],
    [s => s.replace('exit "$status"', 'exit 0'), 'fail-closed invoke pnpm docs-tooling localized-docs pr-check'],
    [objectMutation(w => { step(w, 'validate', 'Validate localized Chinese Guides candidate')['continue-on-error'] = true }), 'fail-closed invoke pnpm docs-tooling localized-docs pr-check'],
    [objectMutation(w => { step(w, 'validate', 'Upload dual-channel preview artifact').with['retention-days'] = 7 }), '14-day retention'],
  ]
  try {
    for (const [mutate, expected] of fixtures) {
      const changed = mutate(original)
      assert.notEqual(changed, original, `${file}: ${expected} mutation must change the source`)
      const destination = path.join(directory, file)
      fs.writeFileSync(destination, changed)
      const errors = validateWorkflowPolicies(directory)
      assert.ok(
        errors.some(error => error.includes(expected)),
        `${file}: expected "${expected}"; got:\n${errors.join('\n')}`,
      )
      fs.unlinkSync(destination)
    }
  } finally {
    fs.rmSync(directory, { recursive: true, force: true })
  }
})

test('weekday Guides scan reports an interrupted writer once and fails closed without a checkpoint', () => {
  const workflow = yaml.load(fs.readFileSync('.github/workflows/translate-zh-guides.yml', 'utf8'))
  const scan = workflow.jobs.schedule.steps.find(item => item.id === 'scan')
  const fail = workflow.jobs.daily_digest.steps.at(-1)
  assert.equal(fail.if, "${{ needs.schedule.outputs.incomplete == 'true' }}")
  assert.equal(spawnSync('bash', ['-c', fail.run]).status, 1)
  for (const mode of ['timeout', 'dry', 'missing']) {
    const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'zh-guides-timeout-'))
    try {
      const out = path.join(dir, 'zh-guides-schedule')
      const summary = {
        scanned_pages: 1, blocked: [], should_notify: true, manual_notified_updates: [{}],
        incomplete: { reason: 'interrupted', in_flight: 'pending', unstarted: ['next'] },
      }
      const stub = `
        timeout() {
          echo called >> "$RUNNER_TEMP/calls"
          mkdir -p "$out_dir"
          echo '{}' > "$manual_state_file"
          if [[ "$MODE" != missing ]]; then
            printf '%s' "$CHECKPOINT" > "$out_dir/scan-progress.json"
          fi
          return 124
        }
      `
      const result = spawnSync('bash', ['-c', stub + scan.run], {
        cwd: dir, encoding: 'utf8',
        env: {
          PATH: process.env.PATH, MODE: mode, RUNNER_TEMP: dir, GITHUB_OUTPUT: path.join(dir, 'outputs'),
          GITHUB_STEP_SUMMARY: path.join(dir, 'summary'), TARGET_PAGE: mode === 'missing' ? 'alpha' : '', DRY_RUN: String(mode === 'dry'),
          DEV_COMMIT: 'a'.repeat(40), GITHUB_REPOSITORY: 'owner/repo', DRAFT_PROVIDER: 'fake',
          CHECKPOINT: JSON.stringify({ summary, markdown: 'Check pending before retry' }),
        },
      })
      assert.equal(fs.readFileSync(path.join(dir, 'calls'), 'utf8'), 'called\n')
      if (mode === 'missing') {
        assert.equal(result.status, 1)
        assert.match(result.stderr, /without a recoverable checkpoint/)
        assert.match(fs.readFileSync(path.join(dir, 'summary'), 'utf8'), /workflow_dispatch[\s\S]*- alpha/)
        assert.ok(!fs.existsSync(path.join(dir, 'outputs')))
        continue
      }
      assert.equal(result.status, mode === 'dry' ? 1 : 0, result.stderr)
      assert.match(fs.readFileSync(path.join(dir, 'outputs'), 'utf8'), /incomplete=true\nshould_notify=true\ncard_status=fail\n.*\nhas_manual_state_update=false/)
      assert.match(fs.readFileSync(path.join(dir, 'summary'), 'utf8'), /pending[\s\S]*workflow_dispatch[\s\S]*- next/)
      assert.deepEqual(JSON.parse(fs.readFileSync(path.join(out, 'schedule-summary.json'), 'utf8')), summary)
      assert.equal(fs.readFileSync(path.join(out, 'digest-note.md'), 'utf8'), 'Check pending before retry')
      assert.ok(!fs.existsSync(path.join(out, 'manual-notify-state.json')))
    } finally {
      fs.rmSync(dir, { recursive: true, force: true })
    }
  }
})

test('translate-zh-guides workflow policy rejects queue, permission, kill-switch, secret-leak, push, interpolation, and dispatch mutations', () => {
  const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'translate-zh-guides-policy-'))
  const file = 'translate-zh-guides.yml'
  const original = fs.readFileSync(path.join('.github/workflows', file), 'utf8')
  const objectMutation = mutate => source => {
    const workflow = yaml.load(source)
    mutate(workflow)
    return yaml.dump(workflow, { lineWidth: -1, noRefs: true })
  }
  const step = (workflow, job, name) => workflow.jobs[job].steps.find(item => item.name === name)
  const fixtures = [
    [objectMutation(w => { w.jobs.schedule['timeout-minutes'] = 45 }), 'must keep bounded job timeouts'],
    [s => s.replace('--scan-budget-minutes 80', '--scan-budget-minutes 90'), 'must bound the scan'],
    [s => s.replace('90m pnpm', '95m pnpm'), 'must bound the scan'],
    [s => s.replace('scan-progress.json', 'missing.json'), 'must bound the scan'],
    [objectMutation(w => { delete w.jobs.schedule.outputs.incomplete }), 'must bound the scan'],
    [objectMutation(w => { w.jobs.daily_digest.steps.at(-1)['continue-on-error'] = true }), 'must bound the scan'],
    [objectMutation(w => { w.concurrency.group = 'docs-production-dev' }), 'only production dev queue owners may use docs-production-dev'],
    [objectMutation(w => { w.concurrency['cancel-in-progress'] = true }), 'independent concurrency group translate-zh-guides'],
    [objectMutation(w => { w.concurrency.queue = 'max' }), 'independent concurrency group translate-zh-guides'],
    [objectMutation(w => { w.jobs.schedule.concurrency = { group: 'docs-production-dev', queue: 'max' } }), 'job-level concurrency must not acquire docs-production-dev'],
    [objectMutation(w => { delete w.env.FEISHU_NOTIFICATIONS_DISABLED }), 'FEISHU_NOTIFICATIONS_DISABLED kill switch'],
    [objectMutation(w => { delete step(w, 'daily_digest', 'Create daily zh-CN Guides digest card').env.FEISHU_NOTIFICATIONS_DISABLED }), 'honor FEISHU_NOTIFICATIONS_DISABLED'],
    [objectMutation(w => { step(w, 'daily_digest', 'Finish daily zh-CN Guides digest card')['continue-on-error'] = false }), 'best-effort and honor FEISHU_NOTIFICATIONS_DISABLED'],
    [objectMutation(w => { const target = step(w, 'schedule', 'Scan localized zh-CN Guides and maintain rolling PRs'); target.env = { ...(target.env || {}), APP_SECRET: '${{ secrets.APP_SECRET }}' } }), 'isolate Feishu secrets and report-card calls out of the schedule job'],
    [objectMutation(w => { const target = step(w, 'daily_digest', 'Download daily digest artifact'); target.env = { APP_ID: '${{ secrets.APP_ID }}' } }), 'only best-effort report-card steps in daily_digest may receive Feishu secrets'],
    [objectMutation(w => { w.permissions = { contents: 'write' } }), 'minimal top-level contents: read'],
    [objectMutation(w => { delete w.jobs.schedule.permissions.actions }), 'minimal top-level contents: read and exact job permissions'],
    [objectMutation(w => { w.jobs.schedule.permissions.packages = 'write' }), 'minimal top-level contents: read and exact job permissions'],
    [objectMutation(w => { w.jobs.daily_digest.permissions.contents = 'write' }), 'minimal top-level contents: read and exact job permissions'],
    [objectMutation(w => { w.on.workflow_dispatch.inputs.dry_run.default = false }), 'dry_run (default true)'],
    [objectMutation(w => { w.on.schedule = [{ cron: '0 2 * * *' }] }), 'weekday 08:00 CST schedule (0 0 * * 1-5)'],
    [objectMutation(w => { w.on.push = { branches: ['master'] } }), 'weekday 08:00 CST schedule'],
    [objectMutation(w => { step(w, 'schedule', 'Check out pinned master').with['persist-credentials'] = true }), 'persist-credentials: false'],
    [objectMutation(w => { const target = step(w, 'schedule', 'Scan localized zh-CN Guides and maintain rolling PRs'); target.run = `${target.run}\necho '\${{ inputs.page }}'` }), 'pass GitHub expressions through step env'],
    [objectMutation(w => { const target = step(w, 'schedule', 'Scan localized zh-CN Guides and maintain rolling PRs'); target.run = `${target.run}\ngit push origin HEAD:refs/heads/master` }), 'must never push directly to master or dev'],
    [objectMutation(w => { const target = step(w, 'schedule', 'Scan localized zh-CN Guides and maintain rolling PRs'); target.run = `${target.run}\ngit push origin HEAD:refs/heads/dev` }), 'must never push directly to master or dev'],
    [s => s.replace('--validation-workflow localized-docs-validate.yml', '--no-dispatch-validate'), 'localized-docs-validate.yml dispatch enabled'],
    [objectMutation(w => { step(w, 'schedule', 'Scan localized zh-CN Guides and maintain rolling PRs').env.ZDOC_DRAFT_LLM_API_KEY = "${{ secrets.ZDOC_DRAFT_LLM_API_KEY || '' }}" }), 'credential fallbacks'],
    [objectMutation(w => { delete step(w, 'schedule', 'Scan localized zh-CN Guides and maintain rolling PRs').env.OSS_BUCKET }), 'Aliyun OSS mirroring env'],
    [objectMutation(w => { const target = step(w, 'daily_digest', 'Download daily digest artifact'); target.env = { TRANSLATION_AGENT_API_KEY: '${{ secrets.TRANSLATION_AGENT_API_KEY }}' } }), 'isolate draft LLM and Aliyun OSS secrets out of the daily_digest job'],
    [objectMutation(w => { const target = step(w, 'daily_digest', 'Download daily digest artifact'); target.env = { OSS_ACCESS_KEY_SECRET: '${{ secrets.OSS_ACCESS_KEY_SECRET }}' } }), 'isolate draft LLM and Aliyun OSS secrets out of the daily_digest job'],
    [objectMutation(w => { w.jobs.daily_digest.if = 'always()' }), 'daily_digest must run only after a successful non-dry-run schedule job'],
    [objectMutation(w => { w.jobs.daily_digest.if = "${{ needs.schedule.result == 'success' && needs.schedule.outputs.should_notify == 'true' }}" }), 'daily_digest must run only after a successful non-dry-run schedule job'],
    [s => s.replace('--manual-state-file "$manual_state_file"\n', ''), 'manual dedup state'],
    [s => s.replace('/generated/en/manifests/cloud-pages/guides/', ''), 'dev snapshot sparse-checkout must include /generated/en/manifests/cloud-pages/guides/'],
    [s => s.replace('/content/en/byoc/', ''), 'dev snapshot sparse-checkout must include /content/en/byoc/'],
    [s => s.replace('--file tmp/zh-guides-schedule/digest-note.md', '--file /tmp/digest-note.md'), 'repository-relative path tmp/zh-guides-schedule/digest-note.md'],
  ]
  try {
    for (const [mutate, expected] of fixtures) {
      const changed = mutate(original)
      assert.notEqual(changed, original, `${file}: ${expected} mutation must change the source`)
      const destination = path.join(directory, file)
      fs.writeFileSync(destination, changed)
      const errors = validateWorkflowPolicies(directory)
      assert.ok(
        errors.some(error => error.includes(expected)),
        `${file}: expected "${expected}"; got:\n${errors.join('\n')}`,
      )
      fs.unlinkSync(destination)
    }
  } finally {
    fs.rmSync(directory, { recursive: true, force: true })
  }
})

test('localized Chinese Guides wiring in reusable Fetch workflows stays isolated to zh-CN and never reacquires docs-production-dev', () => {
  const sourceDirectory = path.join(process.cwd(), '.github/workflows')
  const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'localized-guides-fetch-policy-'))
  try {
    fs.cpSync(sourceDirectory, directory, { recursive: true })
    const fetchFile = path.join(directory, '_fetch-guides-sources.yml')
    const fetchOrig = fs.readFileSync(fetchFile, 'utf8')
    const assembleFile = path.join(directory, '_assemble-guides.yml')
    const assembleOrig = fs.readFileSync(assembleFile, 'utf8')

    // 1. Removing site == 'zh-CN' guard on source generation must fail
    fs.writeFileSync(
      fetchFile,
      fetchOrig.replace(
        "      - name: Generate selected localized Chinese Guides sources\n        if: ${{ inputs.site == 'zh-CN' }}",
        '      - name: Generate selected localized Chinese Guides sources',
      ),
    )
    assert.ok(
      validateWorkflowPolicies(directory).includes(
        '_fetch-guides-sources.yml: localized Chinese Guides source generation must stay isolated to site zh-CN',
      ),
    )
    fs.writeFileSync(fetchFile, fetchOrig)

    // 2. Removing the zh-CN guard on localized finalization must fail
    fs.writeFileSync(
      assembleFile,
      assembleOrig.replace(
        'if [[ "${{ inputs.site }}" == "zh-CN" && -d tmp/docs-tooling/zh-CN/localized-pages/guides ]]; then',
        'if [[ -d tmp/docs-tooling/zh-CN/localized-pages/guides ]]; then',
      ),
    )
    assert.ok(
      validateWorkflowPolicies(directory).includes(
        '_assemble-guides.yml: localized Chinese Guides finalization must run only on zh-CN and precede combined guides validation',
      ),
    )
    fs.writeFileSync(assembleFile, assembleOrig)

    // 3. Adding concurrency: docs-production-dev to either reusable workflow must fail
    fs.writeFileSync(fetchFile, `concurrency:\n  group: docs-production-dev\n  queue: max\n\n${fetchOrig}`)
    assert.ok(
      validateWorkflowPolicies(directory).includes(
        '_fetch-guides-sources.yml: reusable workflow must not reacquire docs-production-dev',
      ),
    )
    fs.writeFileSync(fetchFile, fetchOrig)

    fs.writeFileSync(assembleFile, `concurrency:\n  group: docs-production-dev\n  queue: max\n\n${assembleOrig}`)
    assert.ok(
      validateWorkflowPolicies(directory).includes(
        '_assemble-guides.yml: reusable workflow must not reacquire docs-production-dev',
      ),
    )
    fs.writeFileSync(assembleFile, assembleOrig)

    // 4. Removing site == 'en' guard on cloud English source generation or finalization must fail
    fs.writeFileSync(
      fetchFile,
      fetchOrig.replace(
        "      - name: Generate selected cloud Guides sources\n        if: ${{ inputs.site == 'en' }}",
        '      - name: Generate selected cloud Guides sources',
      ),
    )
    assert.ok(
      validateWorkflowPolicies(directory).includes(
        '_fetch-guides-sources.yml: cloud English Guides source generation must stay isolated to site en',
      ),
    )
    fs.writeFileSync(fetchFile, fetchOrig)

    fs.writeFileSync(
      assembleFile,
      assembleOrig.replace(
        'if [[ "${{ inputs.site }}" == "en" && -d tmp/docs-tooling/en/cloud-pages/guides ]]; then',
        'if [[ -d tmp/docs-tooling/en/cloud-pages/guides ]]; then',
      ),
    )
    assert.ok(
      validateWorkflowPolicies(directory).includes(
        '_assemble-guides.yml: cloud English Guides finalization must run only on en and precede combined guides validation',
      ),
    )
  } finally {
    fs.rmSync(directory, { recursive: true, force: true })
  }
})

test('fetch dispatch group allowlist stays aligned with the registry', () => {
  // The early shell guard runs before pnpm install, so it cannot invoke the
  // derived validator; this policy check is the guard's registry alignment.
  // The derived --validate-groups step later in prepare remains the strict
  // authority (it also rejects unknown tokens inside comma lists, which the
  // `*,*` shell pattern intentionally lets through).
  const { loadTypeScript } = require('./lib/load-typescript')
  const { sourcePublicationGroups } = loadTypeScript('../../packages/docs-tooling/src/manuals/derive/workflowUnits.ts')
  const expected = ['all', ...sourcePublicationGroups()]

  const source = fs.readFileSync('.github/workflows/fetch-docs.yml', 'utf8')

  const caseMatch = source.match(/case "\$SELECTED_GROUP" in ([^\s]+)\) ;; \*\) exit 2 ;; esac/)
  assert.ok(caseMatch, 'fetch-docs.yml must keep the SELECTED_GROUP early allowlist guard')
  const caseTokens = caseMatch[1].split('|').filter((token) => token !== '*,*')
  assert.deepEqual(
    [...caseTokens].sort(),
    [...expected].sort(),
    'fetch-docs.yml SELECTED_GROUP allowlist must equal the registry-derived publication groups plus all',
  )

  const description = source.match(/Valid groups: ([^"]+)"/)
  assert.ok(description, 'fetch-docs.yml must document the valid dispatch groups in the input description')
  assert.deepEqual(
    description[1].split(',').map((group) => group.trim()).sort(),
    [...expected].sort(),
    'fetch-docs.yml input description must list the registry-derived publication groups plus all',
  )
})

test('workflow policy enforces site-resolved assembly descriptor paths and safe Chinese bootstrap cleanup', () => {
  const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'guides-assembly-descriptor-policy-'))
  try {
    fs.cpSync('.github/workflows', directory, {recursive: true})
    assert.deepEqual(validateWorkflowPolicies(directory), [])

    for (const file of ['_fetch-guides-sources.yml', '_assemble-guides.yml']) {
      const target = path.join(directory, file)
      const original = fs.readFileSync(target, 'utf8')
      for (const hardcoded of [
        'packages/docs-tooling/src/lark/meta/assembly/guides.json',
        'packages/docs-tooling/src/lark/meta/assembly/guides-zh-CN.json',
      ]) {
        fs.writeFileSync(target, original.replace('"$assembly_descriptor_path"', hardcoded))
        assert.ok(
          validateWorkflowPolicies(directory).some(error => error.includes(`${file}: Guides assembly descriptor must use the site-resolved $assembly_descriptor_path`)),
          `${file} hardcoded ${hardcoded} should be rejected`,
        )
      }
      fs.writeFileSync(target, original)
    }

    const assemblePath = path.join(directory, '_assemble-guides.yml')
    const assembleOriginal = fs.readFileSync(assemblePath, 'utf8')
    for (const [label, mutated, expected] of [
      [
        'inline node descriptor argument dropped',
        assembleOriginal.replace('node - "$decision" "$RUNNER_TEMP/baseline" "$assembly_descriptor_path"', 'node - "$decision" "$RUNNER_TEMP/baseline"'),
        '_assemble-guides.yml: Guides assembly descriptor must use the site-resolved $assembly_descriptor_path',
      ],
      [
        'bootstrap runs in requested mode',
        assembleOriginal.replace("if: ${{ inputs.site == 'zh-CN' && inputs.requested_mode != true }}", "if: ${{ inputs.site == 'zh-CN' }}"),
        'Chinese Guides bootstrap cleanup must skip requested mode',
      ],
      [
        'bootstrap drops --baseline-root',
        assembleOriginal.replace('            --baseline-root "$RUNNER_TEMP/baseline" \\\n', ''),
        'Chinese Guides bootstrap cleanup must skip requested mode',
      ],
      [
        'bootstrap drops --baseline-snapshot',
        assembleOriginal.replace('            --baseline-snapshot "$snapshot_path" \\\n', ''),
        'Chinese Guides bootstrap cleanup must skip requested mode',
      ],
    ]) {
      fs.writeFileSync(assemblePath, mutated)
      assert.ok(
        validateWorkflowPolicies(directory).some(error => error.includes(expected)),
        label,
      )
      fs.writeFileSync(assemblePath, assembleOriginal)
    }
  } finally {
    fs.rmSync(directory, {recursive: true, force: true})
  }
})

test('a reusable workflow call may not request permissions the caller does not grant', () => {
  const directory = fs.mkdtempSync(path.join(__dirname, '.reusable-permission-policy-'))
  try {
    const caller = (extra) => [
      'name: caller',
      'on: workflow_dispatch',
      'permissions:',
      '  contents: read',
      'jobs:',
      '  call:',
      ...extra,
      '    uses: ./.github/workflows/callee.yml',
      '',
    ].join('\n')
    fs.writeFileSync(path.join(directory, 'callee.yml'), [
      'name: callee',
      'on:',
      '  workflow_call:',
      'permissions:',
      '  contents: read',
      'jobs:',
      '  run:',
      '    runs-on: ubuntu-latest',
      '    timeout-minutes: 1',
      '    permissions:',
      '      contents: read',
      '      pull-requests: read',
      '    steps:',
      '      - run: echo ok',
      '',
    ].join('\n'))
    fs.writeFileSync(path.join(directory, 'caller.yml'), caller([]))
    assert.ok(
      validateWorkflowPolicies(directory).some(error => error.includes('which requests pull-requests: read, but the caller job grants pull-requests: none')),
      'a caller that grants less than its callee must be rejected',
    )
    fs.writeFileSync(path.join(directory, 'caller.yml'), caller(['    permissions:', '      contents: read', '      pull-requests: read']))
    assert.deepEqual(validateWorkflowPolicies(directory), [], 'granting the same permission on the calling job is valid')
  } finally {
    fs.rmSync(directory, {recursive: true, force: true})
  }
})

test('setup-node jobs install pnpm before the package-manager cache probe', () => {
  const directory = fs.mkdtempSync(path.join(__dirname, '.setup-node-pnpm-policy-'))
  try {
    const workflow = (steps) => [
      'name: probe',
      'on: workflow_dispatch',
      'permissions:',
      '  contents: read',
      'jobs:',
      '  run:',
      '    runs-on: ubuntu-latest',
      '    timeout-minutes: 1',
      '    steps:',
      ...steps,
      '',
    ].join('\n')
    fs.writeFileSync(path.join(directory, 'probe.yml'), workflow([
      '      - uses: actions/setup-node@v5',
      '        with:',
      "          node-version: '22'",
    ]))
    assert.ok(
      validateWorkflowPolicies(directory).some(error => error.includes('fails with "Unable to locate executable file: pnpm"')),
      'setup-node with the default cache probe must require pnpm/action-setup',
    )
    fs.writeFileSync(path.join(directory, 'probe.yml'), workflow([
      '      - uses: pnpm/action-setup@v5',
      '      - uses: actions/setup-node@v5',
      '        with:',
      "          node-version: '22'",
      '          cache: pnpm',
    ]))
    assert.deepEqual(validateWorkflowPolicies(directory), [], 'pnpm before setup-node is valid')
    fs.writeFileSync(path.join(directory, 'probe.yml'), workflow([
      '      - uses: actions/setup-node@v5',
      '        with:',
      "          node-version: '22'",
      '          package-manager-cache: false',
    ]))
    assert.deepEqual(validateWorkflowPolicies(directory), [], 'opting out of the cache probe is valid')
  } finally {
    fs.rmSync(directory, {recursive: true, force: true})
  }
})

test('shared-docs-promote-guides policy rejects trigger, dry_run, privilege-split, pinning, and writer mutations', () => {
  const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'shared-guides-promote-policy-'))
  const file = 'shared-docs-promote-guides.yml'
  const original = fs.readFileSync(path.join('.github/workflows', file), 'utf8')
  const mutateObject = mutate => source => {
    const parsed = yaml.load(source)
    mutate(parsed)
    return yaml.dump(parsed, {lineWidth: -1, noRefs: true})
  }
  const cases = [
    [mutateObject(w => { w.on.schedule = [{cron: '0 0 * * *'}] }), 'exclusively by workflow_dispatch'],
    [mutateObject(w => { w.on.workflow_dispatch.inputs.dry_run.default = false }), 'dry_run defaulting to true'],
    [mutateObject(w => { w.permissions.contents = 'write' }), 'top-level permissions read-only'],
    [mutateObject(w => { w.concurrency.group = 'shared-docs-promote-guides' }), 'shared-docs-group-guides'],
    [mutateObject(w => { w.concurrency['cancel-in-progress'] = true }), 'serialize dispatches'],
    [mutateObject(w => { w.jobs.prepare_promotion.permissions.contents = 'write' }), 'prepare_promotion must hold contents: read only'],
    [mutateObject(w => { w.jobs.prepare_promotion.steps[0].env.GH_TOKEN = '${{ github.token }}' }), 'must not receive GitHub tokens'],
    [mutateObject(w => { w.jobs.authenticate_publication.permissions.actions = 'write' }), 'separate read-only job'],
    [mutateObject(w => { w.jobs.authenticate_publication.steps.at(-1).env.EXTRA = 'token' }), 'separate read-only job'],
    [mutateObject(w => { w.jobs.authenticate_publication.steps.at(-1)['continue-on-error'] = true }), 'separate read-only job'],
    [mutateObject(w => { w.jobs.authenticate_publication.if = w.jobs.authenticate_publication.if.replace('preview-only', 'noop') }), 'separate read-only job'],
    [mutateObject(w => { w.jobs.open_promotion_pr.needs.pop() }), 'successful publication authentication'],
    [mutateObject(w => { delete w.jobs.open_promotion_pr.steps.find(s => s.id === 'open_pr').env.PROMOTION_PUBLICATION }), 'authenticate the handoff artifact'],
    [mutateObject(w => { w.jobs.open_promotion_pr.if = w.jobs.open_promotion_pr.if.replace('!inputs.dry_run', 'true') }), 'dry_run is false'],
    [mutateObject(w => { w.jobs.open_promotion_pr.steps[0].uses = 'actions/checkout@v5' }), '40-character commit SHA'],
    [mutateObject(w => { w.jobs.open_promotion_pr.steps[0].with['persist-credentials'] = true }), 'persist-credentials: false'],
    [mutateObject(w => { w.jobs.open_promotion_pr.steps.push({name: 'Bad install', run: 'pnpm install'}) }), 'must not run pnpm install'],
    [mutateObject(w => { w.jobs.open_promotion_pr.steps.find(s => s.id === 'open_pr').env.HANDOFF_SHA256 = 'deadbeef' }), 'authenticate the handoff artifact'],
  ]
  try {
    fs.writeFileSync(path.join(directory, file), original)
    assert.deepEqual(validateWorkflowPolicies(directory), [], 'unmodified shared-docs-promote-guides.yml must pass policy')
    for (const [mutate, expected] of cases) {
      const changed = mutate(original)
      assert.notEqual(changed, original, `mutation for "${expected}" must modify workflow`)
      fs.writeFileSync(path.join(directory, file), changed)
      const errors = validateWorkflowPolicies(directory)
      assert.ok(errors.some(err => err.includes(file) && err.includes(expected)), `expected "${expected}"; got:\n${errors.join('\n')}`)
    }
  } finally {
    fs.rmSync(directory, {recursive: true, force: true})
  }
})

test('site-validation policy requires the cloud_docs_tests Vitest gate to stay wired into site_validation', () => {
  const sourceDirectory = path.join(process.cwd(), '.github/workflows')
  const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'cloud-docs-gate-policy-'))
  try {
    fs.cpSync(sourceDirectory, directory, {recursive: true})
    const file = path.join(directory, 'site-validation.yml')
    const source = fs.readFileSync(file, 'utf8')
    const mutated = source.replace(
      'pnpm exec vitest run packages/docs-tooling/src/cloud-docs --pool=forks --isolate --maxWorkers=1',
      'echo skipped cloud-docs tests',
    )
    assert.notEqual(mutated, source)
    fs.writeFileSync(file, mutated)
    assert.ok(
      validateWorkflowPolicies(directory).includes(
        'site-validation.yml: cloud_docs_tests must stay gated by classify.outputs.cloud_docs_tests and wired into site_validation',
      ),
    )
  } finally {
    fs.rmSync(directory, {recursive: true, force: true})
  }
})

test('site-validation policy requires the localized_docs_tests Vitest gate to stay wired into site_validation', () => {
  const sourceDirectory = path.join(process.cwd(), '.github/workflows')
  const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'localized-docs-gate-policy-'))
  try {
    fs.cpSync(sourceDirectory, directory, {recursive: true})
    const file = path.join(directory, 'site-validation.yml')
    const source = fs.readFileSync(file, 'utf8')
    const mutated = source.replace(
      'pnpm exec vitest run packages/docs-tooling/src/localized-docs --pool=forks --isolate --maxWorkers=1',
      'echo skipped localized-docs tests',
    )
    assert.notEqual(mutated, source)
    fs.writeFileSync(file, mutated)
    assert.ok(
      validateWorkflowPolicies(directory).includes(
        'site-validation.yml: localized_docs_tests must stay gated by classify.outputs.localized_docs_tests and wired into site_validation',
      ),
    )
  } finally {
    fs.rmSync(directory, {recursive: true, force: true})
  }
})

test('cloud-docs PR validation workflow policy rejects permission, queue, paths-filter, SHA, and command mutations', () => {
  const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'cloud-docs-validate-policy-'))
  const file = 'cloud-docs-validate.yml'
  const original = fs.readFileSync(path.join('.github/workflows', file), 'utf8')
  const objectMutation = mutate => source => {
    const workflow = yaml.load(source)
    mutate(workflow)
    return yaml.dump(workflow, { lineWidth: -1, noRefs: true })
  }
  const step = (workflow, job, name) => workflow.jobs[job].steps.find(item => item.name === name)
  const fixtures = [
    [objectMutation(w => { w.permissions.contents = 'write' }), 'must remain strictly read-only'],
    [objectMutation(w => { w.jobs.validate.permissions = { contents: 'write' } }), 'must remain strictly read-only'],
    [objectMutation(w => { const target = step(w, 'validate', 'Validate cloud-docs candidate'); target.env = { ...(target.env || {}), MY_TOKEN: '${{ github.token }}' } }), 'must remain strictly read-only without secrets, tokens, or writers'],
    [objectMutation(w => { const target = step(w, 'validate', 'Validate cloud-docs candidate'); target.env = { ...(target.env || {}), MY_SECRET: '${{ secrets.AWS_SECRET_ACCESS_KEY }}' } }), 'must remain strictly read-only without secrets, tokens, or writers'],
    [objectMutation(w => { w.concurrency.group = 'docs-production-dev' }), 'only production dev queue owners may use docs-production-dev'],
    [objectMutation(w => { w.concurrency.queue = 'max' }), 'isolated per-PR and per-event concurrency'],
    [objectMutation(w => { w.concurrency['cancel-in-progress'] = false }), 'isolated per-PR and per-event concurrency'],
    [objectMutation(w => { w.on.pull_request.branches = ['master', 'dev'] }), 'must target master'],
    [objectMutation(w => { w.on.pull_request.paths = ['cloud-docs/guides/**'] }), 'without top-level pull_request paths filters'],
    [objectMutation(w => { w.on.pull_request['paths-ignore'] = ['README.md'] }), 'without top-level pull_request paths filters'],
    [objectMutation(w => { w.jobs.validate.name = 'changed-name' }), 'single stable validate job'],
    [objectMutation(w => { step(w, 'validate', 'Detect cloud-docs input changes').run = 'echo changed=true >> "$GITHUB_OUTPUT"' }), 'detect-changes.cjs'],
    [objectMutation(w => { delete step(w, 'validate', 'Install tooling').if }), 'skip install and validation'],
    [objectMutation(w => { w.on.workflow_dispatch.inputs.source_sha.required = false }), 'dispatch must expose immutable identities'],
    [objectMutation(w => { step(w, 'validate', 'Check out exact PR head').with.ref = '${{ github.head_ref }}' }), 'exact immutable PR head'],
    [objectMutation(w => { step(w, 'validate', 'Check out exact PR head').with['persist-credentials'] = true }), 'exact immutable PR head'],
    [s => s.replace('test "$GITHUB_SHA" = "$SOURCE_SHA"', 'true'), 'immutable PR/SHA identities'],
    [s => s.replace('pnpm docs-tooling cloud-docs pr-check', 'pnpm docs-tooling cloud-docs check'), 'fail-closed invoke pnpm docs-tooling cloud-docs pr-check'],
    [s => s.replace('--dev-root "$dev_site_root"', ''), 'dev-root from origin/dev'],
    [s => s.replace('exit "$status"', 'exit 0'), 'fail-closed invoke pnpm docs-tooling cloud-docs pr-check'],
    [objectMutation(w => { step(w, 'validate', 'Validate cloud-docs candidate')['continue-on-error'] = true }), 'fail-closed invoke pnpm docs-tooling cloud-docs pr-check'],
    [objectMutation(w => { step(w, 'validate', 'Upload dual-channel preview artifact').with['retention-days'] = 7 }), '14-day retention'],
  ]
  try {
    fs.cpSync('.github/workflows', directory, { recursive: true })
    for (const [mutate, expected] of fixtures) {
      const changed = mutate(original)
      assert.notEqual(changed, original, `${file}: ${expected} mutation must change the source`)
      const destination = path.join(directory, file)
      fs.writeFileSync(destination, changed)
      const errors = validateWorkflowPolicies(directory)
      assert.ok(
        errors.some(error => error.includes(expected)),
        `${file}: expected "${expected}"; got:\n${errors.join('\n')}`,
      )
      fs.writeFileSync(destination, original)
    }
  } finally {
    fs.rmSync(directory, { recursive: true, force: true })
  }
})

test('cloud-docs image-offload two-stage workflows reject isolation, permission, queue, force-push, and token fallback regressions', () => {
  const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'cloud-docs-offload-policy-'))
  const prepareFile = 'cloud-docs-image-offload-prepare.yml'
  const offloadFile = 'cloud-docs-image-offload.yml'
  const prepareOriginal = fs.readFileSync(path.join('.github/workflows', prepareFile), 'utf8')
  const offloadOriginal = fs.readFileSync(path.join('.github/workflows', offloadFile), 'utf8')
  const objectMutation = mutate => source => {
    const workflow = yaml.load(source)
    mutate(workflow)
    return yaml.dump(workflow, { lineWidth: -1, noRefs: true })
  }
  const step = (workflow, job, name) => workflow.jobs[job].steps.find(item => item.name === name)

  const fixtures = [
    [prepareFile, objectMutation(w => { w.permissions.contents = 'write' }), 'strictly read-only'],
    [prepareFile, objectMutation(w => { w.concurrency.group = 'docs-production-dev' }), 'only production dev queue owners may use docs-production-dev'],
    [prepareFile, objectMutation(w => { step(w, 'prepare', 'Detect local images in PR scope').env.AWS_KEY = '${{ secrets.AWS_ACCESS_KEY_ID }}' }), 'never receive secrets, install dependencies, or execute PR-branch scripts'],
    [prepareFile, objectMutation(w => { w.jobs.prepare.steps.push({ name: 'Install', run: 'pnpm install --frozen-lockfile' }) }), 'never receive secrets, install dependencies, or execute PR-branch scripts'],
    [prepareFile, objectMutation(w => { delete step(w, 'prepare', 'Set up Node.js').with['package-manager-cache'] }), 'package-manager-cache: false'],
    [prepareFile, s => s.replace('CLOUD_FORK_IMAGE_OFFLOAD_UNSUPPORTED', 'FORK_UNSUPPORTED'), 'fail fast on fork PRs'],
    [prepareFile, objectMutation(w => { step(w, 'prepare', 'Upload data-only offload request artifact').with.path = '${{ runner.temp }}/run.sh' }), 'data-only JSON request artifact'],
    [offloadFile, objectMutation(w => { w.on.workflow_run.branches = ['master'] }), 'without head-branch workflow_run filters'],
    [offloadFile, objectMutation(w => { w.concurrency.group = 'docs-production-dev' }), 'only production dev queue owners may use docs-production-dev'],
    [offloadFile, objectMutation(w => { w.permissions.contents = 'write' }), 'keep GITHUB_TOKEN permissions read-only'],
    [offloadFile, objectMutation(w => { step(w, 'offload', 'Check out trusted master toolchain').with.ref = '${{ github.event.workflow_run.head_sha }}' }), 'trusted refs/heads/master'],
    [offloadFile, objectMutation(w => { step(w, 'offload', 'Check out trusted master toolchain').with['persist-credentials'] = true }), 'trusted refs/heads/master'],
    [offloadFile, s => s.replace('gh pr comment', 'gh workflow run site-validation.yml #'), 'never fall back to github.token + workflow_dispatch'],
    [offloadFile, s => s.replace('if [[ -z "$CLOUD_DOCS_IMAGE_BOT_TOKEN" ]]', 'if false'), 'fail fast on missing CLOUD_DOCS_IMAGE_BOT_TOKEN'],
    [offloadFile, s => s.replace("headRef === 'master' || headRef === 'dev'", "headRef === 'nonexistent'"), 'fail fast on missing CLOUD_DOCS_IMAGE_BOT_TOKEN'],
    [offloadFile, s => s.replace('"$PR_HEAD_BRANCH" == master || "$PR_HEAD_BRANCH" == dev', '"$PR_HEAD_BRANCH" == nonexistent'), 'enforce branch protection'],
    [offloadFile, s => s.replace('--force-with-lease="refs/heads/$PR_HEAD_BRANCH:$SOURCE_SHA"', '--force'), 'force-pushing generated documentation can discard concurrent updates'],
    [offloadFile, s => s.replace('--force-with-lease="refs/heads/$PR_HEAD_BRANCH:$SOURCE_SHA"', '--force-with-lease'), 'force-pushing generated documentation can discard concurrent updates'],
    [offloadFile, s => s.replace('git worktree add --detach "$pr_worktree" "$SOURCE_SHA"', 'git checkout "$SOURCE_SHA"'), 'isolated data-only worktree'],
    [offloadFile, s => s.replaceAll('allowedScope', 'anyScope'), 'staged-path allowlist'],
  ]

  try {
    fs.cpSync('.github/workflows', directory, { recursive: true })
    for (const [file, mutate, expected] of fixtures) {
      const original = file === prepareFile ? prepareOriginal : offloadOriginal
      const changed = mutate(original)
      assert.notEqual(changed, original, `${file}: ${expected} mutation must change the source`)
      const destination = path.join(directory, file)
      fs.writeFileSync(destination, changed)
      const errors = validateWorkflowPolicies(directory)
      assert.ok(
        errors.some(error => error.includes(expected)),
        `${file}: expected "${expected}"; got:\n${errors.join('\n')}`,
      )
      fs.writeFileSync(destination, original)
    }
  } finally {
    fs.rmSync(directory, { recursive: true, force: true })
  }
})

test('site-validation policy requires the toc_tests Vitest gate to stay wired into site_validation', () => {
  const sourceDirectory = path.join(process.cwd(), '.github/workflows')
  const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'toc-gate-policy-'))
  try {
    fs.cpSync(sourceDirectory, directory, {recursive: true})
    const file = path.join(directory, 'site-validation.yml')
    const source = fs.readFileSync(file, 'utf8')
    const mutated = source.replace(
      'pnpm exec vitest run packages/docs-tooling/src/toc --pool=forks --isolate --maxWorkers=1',
      'echo skipped toc tests',
    )
    assert.notEqual(mutated, source)
    fs.writeFileSync(file, mutated)
    assert.ok(
      validateWorkflowPolicies(directory).includes(
        'site-validation.yml: toc_tests must stay gated by classify.outputs.toc_tests and wired into site_validation',
      ),
    )
  } finally {
    fs.rmSync(directory, {recursive: true, force: true})
  }
})

test('toc PR validation workflow policy rejects permission, queue, paths-filter, SHA, and command mutations', () => {
  const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'toc-validate-policy-'))
  const file = 'toc-validate.yml'
  const original = fs.readFileSync(path.join('.github/workflows', file), 'utf8')
  const objectMutation = mutate => source => {
    const workflow = yaml.load(source)
    mutate(workflow)
    return yaml.dump(workflow, { lineWidth: -1, noRefs: true })
  }
  const step = (workflow, job, name) => workflow.jobs[job].steps.find(item => item.name === name)
  const fixtures = [
    [objectMutation(w => { w.permissions.contents = 'write' }), 'must remain strictly read-only'],
    [objectMutation(w => { w.jobs.validate.permissions = { contents: 'write' } }), 'must remain strictly read-only'],
    [objectMutation(w => { const target = step(w, 'validate', 'Validate TOC candidate'); target.env = { ...(target.env || {}), MY_SECRET: '${{ secrets.APP_SECRET }}' } }), 'must remain strictly read-only without secrets, tokens, or writers'],
    [objectMutation(w => { w.concurrency.group = 'docs-production-dev' }), 'only production dev queue owners may use docs-production-dev'],
    [objectMutation(w => { w.concurrency.queue = 'max' }), 'isolated per-PR and per-event concurrency'],
    [objectMutation(w => { w.on.pull_request.branches = ['master', 'dev'] }), 'must target master'],
    [objectMutation(w => { w.on.pull_request.paths = ['toc/**'] }), 'without top-level pull_request paths filters'],
    [objectMutation(w => { w.jobs.validate.name = 'renamed-toc-job' }), 'single stable validate job'],
    [objectMutation(w => { step(w, 'validate', 'Detect TOC input changes').run = 'echo changed=true >> "$GITHUB_OUTPUT"' }), 'detect-changes.cjs with inline fallback'],
    [objectMutation(w => { step(w, 'validate', 'Detect TOC input changes').run = 'node packages/docs-tooling/src/toc/adapters/detect-changes.cjs' }), 'detect-changes.cjs with inline fallback'],
    [objectMutation(w => { delete step(w, 'validate', 'Install tooling').if }), 'skip install and validation'],
    [objectMutation(w => { step(w, 'validate', 'Check out exact PR head').with['persist-credentials'] = true }), 'exact immutable PR head'],
    [s => s.replace('[[ -d toc/en/guides ]]', '[[ -f toc/en/guides/index.yaml ]]'), 'fail-closed invoke toc Vitest suite and pnpm docs-tooling toc validate'],
    [s => s.replace('content/en/guides', 'content/en/guides/tutorials'), 'full dev content roots'],
    [s => s.replaceAll('pnpm docs-tooling toc validate', 'echo skipped validate'), 'fail-closed invoke toc Vitest suite and pnpm docs-tooling toc validate'],
    [objectMutation(w => { delete step(w, 'validate', 'Validate TOC candidate').env.COMPARISON_BASE }), 'fail-closed invoke toc Vitest suite and pnpm docs-tooling toc validate'],
    [s => s.replace('pnpm docs-tooling toc pr-diff', 'echo skipped pr-diff'), 'fail-closed invoke toc Vitest suite and pnpm docs-tooling toc validate'],
    [s => s.replace('--base-ref "$COMPARISON_BASE"', '--base-ref origin/master'), 'fail-closed invoke toc Vitest suite and pnpm docs-tooling toc validate'],
    [s => s.replace('--emit-github-annotations', '--json'), 'fail-closed invoke toc Vitest suite and pnpm docs-tooling toc validate'],
    [s => s.replace('--summary-file "$GITHUB_STEP_SUMMARY" || pr_diff_status=$?', '--summary-file "$GITHUB_STEP_SUMMARY" || true'), 'fail-closed invoke toc Vitest suite and pnpm docs-tooling toc validate'],
    [s => s.replace('-z "$unexpected_toc_entries" && ', ''), 'fail-closed invoke toc Vitest suite and pnpm docs-tooling toc validate'],
    [s => s.replace('exit "$status"', 'exit 0'), 'fail-closed invoke toc Vitest suite and pnpm docs-tooling toc validate'],
  ]
  try {
    fs.cpSync('.github/workflows', directory, { recursive: true })
    for (const [mutate, expected] of fixtures) {
      const changed = mutate(original)
      assert.notEqual(changed, original, `${file}: ${expected} mutation must change the source`)
      const destination = path.join(directory, file)
      fs.writeFileSync(destination, changed)
      const errors = validateWorkflowPolicies(directory)
      assert.ok(
        errors.some(error => error.includes(expected)),
        `${file}: expected "${expected}"; got:\n${errors.join('\n')}`,
      )
      fs.writeFileSync(destination, original)
    }
  } finally {
    fs.rmSync(directory, { recursive: true, force: true })
  }
})

test('Guides assembly TOC shadow compare policy enforces read-only --report-only, $RUNNER_TEMP output, env isolation, and artifact upload', () => {
  const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'toc-shadow-policy-'))
  const file = '_assemble-guides.yml'
  const original = fs.readFileSync(path.join('.github/workflows', file), 'utf8')
  const objectMutation = mutate => source => {
    const workflow = yaml.load(source)
    mutate(workflow)
    return yaml.dump(workflow, { lineWidth: -1, noRefs: true })
  }
  const stepById = (workflow, id) => workflow.jobs.assemble.steps.find(item => item.id === id)
  const fixtures = [
    [objectMutation(w => { delete stepById(w, 'toc_shadow_compare')['continue-on-error'] }), 'TOC shadow compare must run non-blocking in --report-only mode'],
    [objectMutation(w => { delete stepById(w, 'toc_shadow_compare').env.GUIDES_TOC_SOURCE }), 'TOC shadow compare must run non-blocking in --report-only mode'],
    [s => s.replace('if [[ "$GUIDES_TOC_SOURCE" == "git" ]]; then', 'if [[ "$GUIDES_TOC_SOURCE" == "never" ]]; then'), 'TOC shadow compare must run non-blocking in --report-only mode'],
    [objectMutation(w => {
      const target = stepById(w, 'toc_shadow_compare')
      const guard = 'if [[ "$GUIDES_TOC_SOURCE" == "git" ]]; then\n  echo \'Skipping legacy Feishu TOC shadow comparison when GUIDES_TOC_SOURCE=git\'\n  exit 0\nfi\n'
      target.run = `${target.run.replace(guard, '')}\n${guard}`
    }), 'TOC shadow compare must run non-blocking in --report-only mode'],
    [s => s.replace('--report-only', '--fail-on-diff'), 'TOC shadow compare must run non-blocking in --report-only mode'],
    [s => s.replace('--candidate-snapshot "$candidate_snapshot"', '--snapshot "$candidate_snapshot"'), 'TOC shadow compare must run non-blocking in --report-only mode'],
    [s => s.replace('$RUNNER_TEMP/toc-shadow-diff-${TOC_SHADOW_SITE}.json', 'generated/${TOC_SHADOW_SITE}/toc-shadow-diff.json'), 'TOC shadow compare must run non-blocking in --report-only mode'],
    [s => s.replace('--site "$TOC_SHADOW_SITE"', '--site "${{ inputs.site }}"'), 'TOC shadow compare must run non-blocking in --report-only mode'],
    [objectMutation(w => { stepById(w, 'toc_shadow_upload').if = '${{ always() }}' }), 'TOC shadow diff report upload must run always'],
    [objectMutation(w => { stepById(w, 'toc_shadow_upload').with['if-no-files-found'] = 'error' }), 'TOC shadow diff report upload must run always'],
    [objectMutation(w => { stepById(w, 'toc_shadow_upload').with.name = 'wrong-artifact-${{ inputs.site }}' }), 'TOC shadow diff report upload must run always'],
    [objectMutation(w => { delete stepById(w, 'toc_shadow_upload').with.overwrite }), 'TOC shadow diff report upload must run always'],
  ]
  try {
    fs.cpSync('.github/workflows', directory, { recursive: true })
    assert.deepEqual(validateWorkflowPolicies(directory), [])
    for (const [mutate, expected] of fixtures) {
      const changed = mutate(original)
      assert.notEqual(changed, original, `${file}: ${expected} mutation must change the source`)
      const destination = path.join(directory, file)
      fs.writeFileSync(destination, changed)
      const errors = validateWorkflowPolicies(directory)
      assert.ok(
        errors.some(error => error.includes(expected)),
        `${file}: expected "${expected}"; got:\n${errors.join('\n')}`,
      )
      fs.writeFileSync(destination, original)
    }
  } finally {
    fs.rmSync(directory, { recursive: true, force: true })
  }
})

test('Guides guides_toc_source policy enforces feishu default, symmetric gating, env isolation, and shared staging', () => {
  const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'guides-toc-source-policy-'))
  const objectMutation = mutate => source => {
    const workflow = yaml.load(source)
    mutate(workflow)
    return yaml.dump(workflow, { lineWidth: -1, noRefs: true })
  }
  const cases = [
    [
      'fetch-docs.yml',
      objectMutation(w => { w.jobs.produce_guides_sources.secrets.APP_SECRET = '${{ secrets.APP_SECRET }}' }),
      'isolate Guides source credentials',
    ],
    [
      'fetch-docs.yml',
      objectMutation(w => { w.jobs.produce_zh_guides_sources.secrets = 'inherit' }),
      'isolate Guides source credentials',
    ],
    [
      'fetch-docs.yml',
      objectMutation(w => { w.jobs.produce_zh_guides_sources.secrets.OSS_ACCESS_KEY_SECRET = '${{ secrets.APP_SECRET }}' }),
      'isolate Guides source credentials',
    ],
    [
      '_fetch-guides-sources.yml',
      objectMutation(w => { w.on.workflow_call.secrets.SPACE_ID.required = true }),
      'Guides source credential preflight',
    ],
    [
      '_fetch-guides-sources.yml',
      objectMutation(w => { w.jobs.fetch.steps[0].if = 'false' }),
      'Guides source credential preflight',
    ],
    [
      '_fetch-guides-sources.yml',
      objectMutation(w => { w.jobs.fetch.steps.find(s => s.id === 'media_prefetch').env.APP_ID = '${{ secrets.APP_ID }}' }),
      'Git TOC steps must not expose',
    ],
    [
      'fetch-docs.yml',
      objectMutation(w => { w.on.workflow_dispatch.inputs.guides_toc_source.default = 'feishu' }),
      'guides_toc_source dispatch input must default to default',
    ],
    [
      'fetch-docs.yml',
      objectMutation(w => { w.on.workflow_dispatch.inputs.guides_toc_source.default = 'git' }),
      'guides_toc_source dispatch input must default to default',
    ],
    [
      'fetch-docs.yml',
      objectMutation(w => { delete w.jobs.produce_zh_guides.with.guides_toc_source }),
      'guides_toc_source dispatch input must default to default',
    ],
    [
      '_fetch-guides-sources.yml',
      objectMutation(w => { w.on.workflow_call.inputs.guides_toc_source.default = 'git' }),
      'guides_toc_source input must default to feishu',
    ],
    [
      '_fetch-guides-sources.yml',
      objectMutation(w => {
        const step = w.jobs.fetch.steps.find(item => item.name === 'Preflight Guides Base before source fetch')
        delete step.if
      }),
      'Feishu-only step "Preflight Guides Base before source fetch" must be symmetrically gated',
    ],
    [
      '_fetch-guides-sources.yml',
      objectMutation(w => {
        const step = w.jobs.fetch.steps.find(item => item.id === 'synthesize_git_toc')
        step.run = step.run.replace('--site "$TOC_SITE"', '--site "${{ inputs.site }}"')
      }),
      'Git TOC fetch synthesis must run pre-upstream and post-source-fetch',
    ],
    [
      '_fetch-guides-sources.yml',
      s => s.replace('&& "$GUIDES_TOC_SOURCE" != git', ''),
      'table_matrix baseline recovery expansion must skip when GUIDES_TOC_SOURCE == git',
    ],
    [
      '_assemble-guides.yml',
      objectMutation(w => { w.on.workflow_call.inputs.guides_toc_source.default = 'git' }),
      'guides_toc_source input must default to feishu',
    ],
    [
      '_assemble-guides.yml',
      objectMutation(w => {
        const step = w.jobs.assemble.steps.find(item => item.name === 'Generate combined Guides sidebars offline')
        delete step.env.GUIDES_TOC_SOURCE
      }),
      'Guides assembly must pass GUIDES_TOC_SOURCE plus baseline/staged roots via env',
    ],
    [
      '_assemble-guides.yml',
      objectMutation(w => {
        const step = w.jobs.assemble.steps.find(item => item.name === 'Generate combined Guides sidebars offline')
        delete step.env.DOCS_TOOLING_STAGED_ROOT
      }),
      'Guides assembly must pass GUIDES_TOC_SOURCE plus baseline/staged roots via env',
    ],
    [
      '_assemble-guides.yml',
      objectMutation(w => {
        const step = w.jobs.assemble.steps.find(item => item.id === 'stage_shared_guides')
        step.if = "${{ inputs.site == 'en' && inputs.guides_toc_source == 'git' }}"
      }),
      'Git TOC shared English staging must precede sidebar generation',
    ],
    [
      '_assemble-guides.yml',
      objectMutation(w => {
        const step = w.jobs.assemble.steps.find(item => item.id === 'track_git_toc_releases_sidebar')
        delete step.env.GUIDES_TOC_SOURCE
      }),
      'Git TOC English releases sidebar provenance tracking must precede validation',
    ],
    [
      '_assemble-guides.yml',
      s => s.replace('--releases-sidebar "$releases"', ''),
      'finalize must compare optional releases.sidebar.js on reuse',
    ],
  ]
  try {
    fs.cpSync('.github/workflows', directory, { recursive: true })
    assert.deepEqual(validateWorkflowPolicies(directory), [])
    for (const [file, mutate, expected] of cases) {
      const destination = path.join(directory, file)
      const original = fs.readFileSync(destination, 'utf8')
      const changed = mutate(original)
      assert.notEqual(changed, original, `${file}: ${expected} mutation must change the source`)
      fs.writeFileSync(destination, changed)
      const errors = validateWorkflowPolicies(directory)
      assert.ok(
        errors.some(error => error.includes(expected)),
        `${file}: expected "${expected}"; got:\n${errors.join('\n')}`,
      )
      fs.writeFileSync(destination, original)
    }
  } finally {
    fs.rmSync(directory, { recursive: true, force: true })
  }
})

test('the cloud-sdk refresh stages ride the provisioned gateway chain with a whitelisted agent mode', () => {
  const sourceDirectory = path.join(process.cwd(), '.github/workflows')
  const file = path.join(process.cwd(), '.github/workflows/cloud-sdk-upstream-refresh.yml')
  const mutations = [
    ['an unconditional lane-private secret', source => source.replace(
      "AGENTIC_PROVIDER_API_KEY: ${{ secrets.AGENTIC_PROVIDER_API_KEY || secrets.DEEPSEEK_API_KEY }}",
      'AGENTIC_PROVIDER_API_KEY: ${{ secrets.LANE_PRIVATE_KEY }}'),
      'cloud-sdk-upstream-refresh.yml: the gateway key rides the exact provisioned chain for the translation and agent stages'],
    ['a lane-private model variable', source => source.replace(
      'CLOUD_SDK_AGENT_MODEL: ${{ inputs.agent_model || vars.REST_UPSTREAM_AGENT_MODEL || vars.AGENTIC_TRANSLATION_MODEL }}',
      'CLOUD_SDK_AGENT_MODEL: ${{ vars.CLOUD_SDK_UPSTREAM_AGENT_MODEL }}'),
      'cloud-sdk-upstream-refresh.yml: the agent model must ride the exact provisioned chain with the dispatch override first'],
    ['a mode resolver without the whitelist glob', source => source.replace(
      "''|off|proposals|apply) ;;",
      '*) mode="x" ;;'),
      'cloud-sdk-upstream-refresh.yml: the agent mode value must be whitelisted by a whole-value case glob before anything echoes it'],
    ['the key name leaking as a value argument', source => source.replace(
      '--api-key-env AGENTIC_PROVIDER_API_KEY', '--api-key-env "$API_KEY_NAME"'),
      'cloud-sdk-upstream-refresh.yml: the CLI must read the gateway key by the AGENTIC_PROVIDER_API_KEY name; the value is never an argument'],
  ]
  for (const [name, mutate, expected] of mutations) {
    const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'cloud-sdk-agent-policy-'))
    try {
      fs.cpSync(sourceDirectory, directory, { recursive: true })
      const destination = path.join(directory, 'cloud-sdk-upstream-refresh.yml')
      const original = fs.readFileSync(file, 'utf8')
      const mutated = mutate(original)
      assert.notEqual(mutated, original, `${name} mutation must change source`)
      fs.writeFileSync(destination, mutated)
      const errors = validateWorkflowPolicies(directory)
      assert.ok(errors.includes(expected), `${name}: expected "${expected}"; got:\n${errors.join('\n')}`)
    } finally {
      fs.rmSync(directory, { recursive: true, force: true })
    }
  }
})

test('the CLI and Terraform prose agent refresh wiring rejects default-on, private-credential and derailed-mode mutations', () => {
  const sourceDirectory = path.join(process.cwd(), '.github/workflows')
  const cases = [
    {
      file: 'cli-upstream-refresh.yml',
      mutations: [
        ['a missing max_items input', source => source.replace(
          `      agent_max_items:\n        description: 'Optional prose-patch max-items override (positive integer; empty follows CLI_UPSTREAM_AGENT_MAX_ITEMS/limits)'\n        required: false\n        default: ''\n        type: string\n`,
          ''),
          'cli-upstream-refresh.yml: agent_max_items must be an optional string input defaulting to empty'],
        ['default-on agent mode input', source => source.replace(
          "      agent_mode:\n        description: 'Optional prose-patch agent mode (default follows CLI_UPSTREAM_AGENT_MODE; off when unset)'\n        required: false\n        default: 'default'",
          "      agent_mode:\n        description: 'Optional prose-patch agent mode (default follows CLI_UPSTREAM_AGENT_MODE; off when unset)'\n        required: false\n        default: 'apply'"),
          'cli-upstream-refresh.yml: agent_mode must be a choice input with options [default, off, proposals, apply] defaulting to default'],
        ['a lane-private provider key', source => source.replace(
          'AGENTIC_PROVIDER_API_KEY: ${{ secrets.AGENTIC_PROVIDER_API_KEY || secrets.DEEPSEEK_API_KEY }}',
          'AGENTIC_PROVIDER_API_KEY: ${{ secrets.CLI_PRIVATE_KEY }}'),
          'cli-upstream-refresh.yml: the gateway key rides the exact provisioned chain for the translation and prose-patch agent stages'],
        ['a direct input substitution for the agent mode', source => source.replace(
          'CLI_UPSTREAM_AGENT_MODE: ${{ steps.agent.outputs.mode }}',
          'CLI_UPSTREAM_AGENT_MODE: ${{ inputs.agent_mode }}'),
          'cli-upstream-refresh.yml: the lane agent mode must come from the resolved step output'],
        ['a mode resolver without the whitelist glob', source => source.replace(
          'off|proposals|apply) mode="$AGENT_MODE_INPUT" ;;',
          '*) mode="x" ;;'),
          'cli-upstream-refresh.yml: the agent mode value must be whitelisted by a whole-value case glob before anything echoes it'],
      ],
    },
    {
      file: 'terraform-upstream-refresh.yml',
      mutations: [
        ['a missing max_items var', source => source.replace(
          "AGENT_MAX_ITEMS_VAR: ${{ vars.TERRAFORM_UPSTREAM_AGENT_MAX_ITEMS || '' }}",
          "AGENT_MAX_ITEMS_VAR: ${{ vars.TERRAFORM_UPSTREAM_AGENT_MAX_ITEMS_LIMIT || '' }}"),
          'terraform-upstream-refresh.yml: the lane agent max-items repo variable must reach the resolver through env'],
        ['a lane-private model variable', source => source.replace(
          'REST_UPSTREAM_AGENT_MODEL: ${{ vars.REST_UPSTREAM_AGENT_MODEL || vars.AGENTIC_TRANSLATION_MODEL }}',
          'REST_UPSTREAM_AGENT_MODEL: ${{ vars.TERRAFORM_UPSTREAM_AGENT_MODEL }}'),
          'terraform-upstream-refresh.yml: the agent model must ride the exact provisioned chain'],
        ['a missing max-items CLI flag', source => source.replace(
          'args+=(--agent-max-items "$TERRAFORM_UPSTREAM_AGENT_MAX_ITEMS"); fi',
          ':; fi'),
          'terraform-upstream-refresh.yml: the CLI must receive the optional max-items override through the resolved env value'],
        ['a default-on mode resolver', source => source.replace(
          'mode="${AGENT_MODE_VAR:-off}"',
          'mode="${AGENT_MODE_VAR:-proposals}"'),
          'terraform-upstream-refresh.yml: the agent mode resolver must default to off when the dispatch input is default and the repo var is unset'],
      ],
    },
  ]
  for (const fixture of cases) {
    for (const [name, mutate, expected] of fixture.mutations) {
      const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'prose-agent-policy-'))
      try {
        fs.cpSync(sourceDirectory, directory, { recursive: true })
        const destination = path.join(directory, fixture.file)
        const original = fs.readFileSync(path.join(process.cwd(), '.github/workflows', fixture.file), 'utf8')
        const mutated = mutate(original)
        assert.notEqual(mutated, original, `${name} mutation must change source`)
        fs.writeFileSync(destination, mutated)
        const errors = validateWorkflowPolicies(directory)
        assert.ok(errors.some(error => error.includes(expected)), `${name}: expected "${expected}"; got:\n${errors.join('\n')}`)
      } finally {
        fs.rmSync(directory, { recursive: true, force: true })
      }
    }
  }
})

test('the exact-head write review approval workflow rejects gate-weakening mutations', () => {
  const sourceDirectory = path.join(process.cwd(), '.github', 'workflows')
  const file = 'write-review-approval.yml'
  const mutations = [
    ['a missing head binding', source => source.replace('            --head-sha "$SOURCE_SHA" \\\n', ''),
      'must grade the exact dispatched head through the tested script with github.token only and no continue-on-error'],
    ['a continue-on-error escape hatch', source => source.replace(
      '      - name: Check the exact-head write review approval\n',
      '      - name: Check the exact-head write review approval\n        continue-on-error: true\n'),
      'must grade the exact dispatched head through the tested script with github.token only and no continue-on-error'],
    ['elevated permissions', source => source.replace(
      'permissions:\n  contents: read\n  pull-requests: read\n',
      'permissions:\n  contents: write\n  pull-requests: write\n'),
      'must stay read-only with only contents and pull-requests read permissions'],
    ['a repository secret', source => source.replace('          GH_API_URL: ${{ github.api_url }}\n          GH_TOKEN: ${{ github.token }}\n', '          GH_API_URL: ${{ github.api_url }}\n          GH_TOKEN: ${{ secrets.ADMIN_TOKEN }}\n'),
      'must not receive repository secrets (the read-only github.token is the only credential)'],
    ['a serialized queue', source => source.replace(
      '  group: write-review-approval-${{ github.event.pull_request.number || inputs.pr_number }}-${{ github.event_name }}-${{ github.event.pull_request.head.sha || inputs.source_sha }}\n  cancel-in-progress: true\n',
      '  group: docs-production-dev\n  queue: max\n'),
      'must supersede in-flight verdicts per pull request, event and head without the production queue'],
    ['a persistent checkout', source => source.replace('          persist-credentials: false\n', ''),
      'must check out the pinned gate tooling without credential persistence'],
    ['a review-trigger removal', source => source.replace(
      '  pull_request_review:\n    types: [submitted, dismissed]\n',
      ''),
      'must rerun on master pull requests and on submitted/dismissed reviews with workflow_dispatch fallback'],
    ['a job timeout removal', source => source.replace('    timeout-minutes: 10\n', ''),
      'must ignore review events from non-master pull requests and carry a job timeout'],
  ]
  for (const [name, mutate, expected] of mutations) {
    const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'write-review-approval-policy-'))
    try {
      fs.cpSync(sourceDirectory, directory, {recursive: true})
      const destination = path.join(directory, file)
      const original = fs.readFileSync(path.join(process.cwd(), '.github', 'workflows', file), 'utf8')
      const mutated = mutate(original)
      assert.notEqual(mutated, original, `${name} mutation must change source`)
      fs.writeFileSync(destination, mutated)
      const errors = validateWorkflowPolicies(directory)
      assert.ok(errors.some(error => error.includes(expected)), `${name}: expected "${expected}"; got:\n${errors.join('\n')}`)
    } finally {
      fs.rmSync(directory, {recursive: true, force: true})
    }
  }
})

test('the terraform overlay translation workflow rejects default-paid, private-credential, kill-switch and delivery mutations', () => {
  const sourceDirectory = path.join(process.cwd(), '.github', 'workflows')
  const file = 'terraform-translate-overlay.yml'
  const mutations = [
    ['a default-paid mode input', source => source.replace(
      "        description: 'report lists the exact pending keys without model calls or repo writes; apply is the paid run that writes the ja overlay'\n        required: false\n        default: 'report'",
      "        description: 'report lists the exact pending keys without model calls or repo writes; apply is the paid run that writes the ja overlay'\n        required: false\n        default: 'apply'"),
      'terraform-translate-overlay.yml: mode must be a choice input with options [report, apply] defaulting to report'],
    ['a lane-private provider key', source => source.replace(
      'AGENTIC_PROVIDER_API_KEY: ${{ secrets.AGENTIC_PROVIDER_API_KEY || secrets.DEEPSEEK_API_KEY }}',
      'AGENTIC_PROVIDER_API_KEY: ${{ secrets.TERRAFORM_OVERLAY_KEY }}'),
      'terraform-translate-overlay.yml: the gateway key rides the exact provisioned chain (AGENTIC_PROVIDER_API_KEY || DEEPSEEK_API_KEY)'],
    ['a mode resolver without the kill switch', source => source.replace(
      "          if [ \"$OVERLAY_KILL_SWITCH\" = 'true' ]; then\n            echo '::notice::TERRAFORM_TRANSLATE_OVERLAY_DISABLED is true; the overlay translation run is disabled'\n            mode='off'\n          fi\n", ''),
      'terraform-translate-overlay.yml: the mode resolver must honor the TERRAFORM_TRANSLATE_OVERLAY_DISABLED kill switch'],
    ['a delivery that escapes the meta i18n path scope', source => source.replace(
      "grep -qv '^[ AMD?][ AMD?] packages/docs-tooling/src/reference/terraform/meta/i18n/'",
      "grep -qv '^[ AMD?][ AMD?] packages/docs-tooling/src/reference/terraform/meta/'"),
      'terraform-translate-overlay.yml: delivery must be path-scoped to the terraform meta i18n tree'],
    ['a delivery without the publication contract gate', source => source.replace(
      '          pnpm test:terraform-publication-contract\n',
      ''),
      'terraform-translate-overlay.yml: delivery must run the terraform upstream and publication contract gates'],
    ['a non-draft overlay PR', source => source.replace(
      "            --label 'terraform-translate-overlay' \\\n            --label 'awaiting-adjudication' \\\n            --draft\n",
      "            --label 'terraform-translate-overlay'\n"),
      'terraform-translate-overlay.yml: the overlay PR must be opened as a Draft PR'],
    ['an auto-merge overlay PR', source => source.replace(
      '            --draft\n',
      '            --draft\n          gh pr merge --auto\n'),
      'terraform-translate-overlay.yml: the overlay PR must never auto-merge'],
    ['a locale other than the authorized ja-JP scope', source => source.replace(
      '            --locale ja-JP \\',
      '            --locale fr-FR \\'),
      'terraform-translate-overlay.yml: the overlay stage must run the authorized ja-JP locale scope'],
  ]
  for (const [name, mutate, expected] of mutations) {
    const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'terraform-overlay-policy-'))
    try {
      fs.cpSync(sourceDirectory, directory, { recursive: true })
      const destination = path.join(directory, file)
      const original = fs.readFileSync(path.join(process.cwd(), '.github', 'workflows', file), 'utf8')
      const mutated = mutate(original)
      assert.notEqual(mutated, original, `${name} mutation must change source`)
      fs.writeFileSync(destination, mutated)
      const errors = validateWorkflowPolicies(directory)
      assert.ok(errors.some(error => error.includes(expected)), `${name}: expected "${expected}"; got:\n${errors.join('\n')}`)
    } finally {
      fs.rmSync(directory, { recursive: true, force: true })
    }
  }
})

test('the cloud-sdk English curation workflow rejects default-on, private-credential, delivery and Draft-PR mutations', () => {
  const sourceDirectory = path.join(process.cwd(), '.github', 'workflows')
  const file = 'cloud-sdk-english-curation.yml'
  const mutations = [
    ['a default-on mode input', source => source.replace(
      "      mode:\n        description: 'English polish stage mode: default follows vars.CLOUD_SDK_ENGLISH_POLISH_MODE (unset = off); off disables it; proposals reports only; apply writes the staged proposal channel'\n        required: false\n        default: 'default'",
      "      mode:\n        description: 'English polish stage mode: default follows vars.CLOUD_SDK_ENGLISH_POLISH_MODE (unset = off); off disables it; proposals reports only; apply writes the staged proposal channel'\n        required: false\n        default: 'apply'"),
      'cloud-sdk-english-curation.yml: mode must be a choice input with options [default, off, proposals, apply] defaulting to default'],
    ['a missing max_items input', source => source.replace(
      "      max_items:\n        description: 'English polish item cap override (positive integer; default follows vars.CLOUD_SDK_ENGLISH_POLISH_MAX_ITEMS; unset = lane default 60)'\n        required: false\n        default: 'default'\n        type: string\n",
      ''),
      'cloud-sdk-english-curation.yml: max_items must be an optional string input defaulting to default'],
    ['a lane-private provider key', source => source.replace(
      'AGENTIC_PROVIDER_API_KEY: ${{ secrets.AGENTIC_PROVIDER_API_KEY || secrets.DEEPSEEK_API_KEY }}',
      'AGENTIC_PROVIDER_API_KEY: ${{ secrets.CLOUD_SDK_POLISH_KEY }}'),
      'cloud-sdk-english-curation.yml: the gateway key rides the exact provisioned chain (AGENTIC_PROVIDER_API_KEY || DEEPSEEK_API_KEY)'],
    ['a mode resolver without the off fallback', source => source.replace(
      "''|default) mode='off' ;;",
      "''|default) mode='apply' ;;"),
      'cloud-sdk-english-curation.yml: the mode resolver must default to off when the input is default and the repo variable is unset'],
    ['a mode resolver without the whitelist glob', source => source.replace(
      'off|proposals|apply) ;;',
      "*) mode='off' ;;"),
      'cloud-sdk-english-curation.yml: the mode value must be whitelisted by a whole-value case glob before anything echoes it'],
    ['a delivery that would copy reviewed en.json', source => source.replace(
      'cp "$staged/i18n/en.proposals.json" "$META/i18n/en.proposals.json"',
      'cp "$staged/i18n/en.json" "$META/i18n/en.json"'),
      'cloud-sdk-english-curation.yml: delivery must copy only the non-reviewed proposal overlay from the staged tree'],
    ['a delivery without the publication contract gate', source => source.replace(
      '          pnpm test:cloud-sdk-publication-contract\n',
      ''),
      'cloud-sdk-english-curation.yml: delivery must run the cloud-sdk publication contract and upstream gates before committing'],
    ['a non-draft curation PR', source => source.replace(
      "            --label 'cloud-sdk-english-curation' \\\n            --label 'awaiting-adjudication' \\\n            --draft\n",
      "            --label 'cloud-sdk-english-curation'\n"),
      'cloud-sdk-english-curation.yml: the curation PR must be opened as a Draft PR'],
    ['an auto-merge curation PR', source => source.replace(
      '            --draft\n',
      '            --draft\n          gh pr merge --auto\n'),
      'cloud-sdk-english-curation.yml: the curation PR must never auto-merge'],
    ['an automatic promotion into reviewed en.json', source => source.replace(
      '          node scripts/cloud-sdk-upstream/english-polish.js "${args[@]}"\n',
      '          node scripts/cloud-sdk-upstream/english-polish.js "${args[@]}"\n          node scripts/cloud-sdk-upstream/english-polish.js --promote\n'),
      'cloud-sdk-english-curation.yml: the curation workflow must never promote proposals into reviewed en.json'],
  ]
  for (const [name, mutate, expected] of mutations) {
    const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'cloud-sdk-curation-policy-'))
    try {
      fs.cpSync(sourceDirectory, directory, { recursive: true })
      const destination = path.join(directory, file)
      const original = fs.readFileSync(path.join(process.cwd(), '.github', 'workflows', file), 'utf8')
      const mutated = mutate(original)
      assert.notEqual(mutated, original, `${name} mutation must change source`)
      fs.writeFileSync(destination, mutated)
      const errors = validateWorkflowPolicies(directory)
      assert.ok(errors.some(error => error.includes(expected)), `${name}: expected "${expected}"; got:\n${errors.join('\n')}`)
    } finally {
      fs.rmSync(directory, { recursive: true, force: true })
    }
  }
})

test('release observation cannot consume a source checkout, arbitrary ref, secret or write token', t => {
  const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'release-observation-policy-'))
  t.after(() => fs.rmSync(directory, {recursive: true, force: true}))
  fs.cpSync('.github/workflows', directory, {recursive: true})
  const file = path.join(directory, 'sync-dev-to-release.yml')
  const source = fs.readFileSync(file, 'utf8')
  for (const [from, to] of [
    ['contents: read', 'contents: write'],
    ['persist-credentials: false', 'persist-credentials: true'],
    ['github.sha', 'github.event.workflow_run.head_sha'],
    ['github.token', 'secrets.RELEASE_TOKEN'],
    ['run_ids:', 'target_sha:'],
    ['branches: [master]', 'branches: [dev]'],
    ['types: [completed]', 'types: [requested]'],
  ]) {
    assert.ok(source.includes(from))
    fs.writeFileSync(file, source.replace(from, to))
    assert.ok(validateWorkflowPolicies(directory).some(e => e.includes('release observation requires')), to)
  }
})

test('release write job cannot skip the observer, broaden the token scope or replace the verified target', t => {
  const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'release-write-policy-'))
  t.after(() => fs.rmSync(directory, {recursive: true, force: true}))
  fs.cpSync('.github/workflows', directory, {recursive: true})
  const file = path.join(directory, 'sync-dev-to-release.yml')
  const source = fs.readFileSync(file, 'utf8')
  for (const [from, to] of [
    ['needs: observe', 'needs: other'],
    ['environment: release-sync', 'environment: any'],
    ['statuses: write', 'statuses: read'],
    ['Verify live controls and advance release once', 'Advance'],
    ['contents: write', 'contents: write\n      actions-extra: write'],
    ['name: advance ${{ needs.observe.outputs.target }}', 'name: advance'],
    ['vars.RELEASE_SYNC_INITIAL_SHA', 'inputs.run_ids'],
    ['vars.RELEASE_CHECK_RULESET', 'secrets.RELEASE_TOKEN'],
    ['run: node scripts/docs-workflow/release-sync-push.js', 'continue-on-error: true\n        run: node scripts/docs-workflow/release-sync-push.js'],
    ['github.ref_protected', 'true'],
    ['RELEASE_PROPOSAL: ${{ needs.observe.outputs.proposal }}', 'RELEASE_PROPOSAL: ${{ inputs.run_ids }}'],
    ['release-sync-push.js', 'other.js'],
    ['release-write.json', 'other.json'],
  ]) {
    assert.ok(source.includes(from))
    fs.writeFileSync(file, source.replace(from, to))
    assert.ok(validateWorkflowPolicies(directory).some(e => e.includes('release writes require')), to)
  }
})
