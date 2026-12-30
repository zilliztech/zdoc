'use strict'

const fs = require('node:fs')
const path = require('node:path')
const yaml = require('js-yaml')

const workflowDirectory = path.join(process.cwd(), '.github', 'workflows')
const PRODUCTION_DEV_QUEUE = 'docs-production-dev'
const PRODUCTION_QUEUE_OWNERS = Object.freeze(new Map([
  ['fetch-docs.yml', {conditional: false}],
  // Recovery never owns the production queue: its whole run stays on a unique
  // read-only group and publication is delegated to publish-translation.yml.
  ['recover-translation.yml', {conditional: true, expectedGroup: "${{ format('translation-recovery-readonly-{0}', github.run_id) }}"}],
  ['publish-translation.yml', {conditional: false}],
  ['sync-master-tooling-to-dev.yml', {conditional: false}],
  ['sync-dev-to-release.yml', {conditional: false}],
  ['repair-fetch-dev.yml', {conditional: false}],
]))
const TOP_LEVEL_WRITER_INVENTORY = Object.freeze(new Map([
  ['fetch-docs.yml', ['prepare', 'publish_ready', 'reconcile_reference_state']],
  ['translate-codex.yml', ['publish_ready']],
  ['publish-translation.yml', ['publish_ready']],
  ['sync-master-tooling-to-dev.yml', ['sync']],
  ['repair-fetch-dev.yml', ['repair']],
]))
const TOP_LEVEL_DIRECT_PUSH_JOBS = Object.freeze(new Map([
  ['fetch-docs.yml', new Set(['reconcile_reference_state'])],
  // The REST refresh pushes one new refresh branch per dispatch with the
  // built-in GITHUB_TOKEN and opens a draft PR; it never pushes master or dev.
  ['rest-upstream-refresh.yml', new Set(['refresh'])],
  // The CLI upstream refresh follows the same contract: one pin-bump branch per
  // published release, pushed with the built-in GITHUB_TOKEN (PR author
  // github-actions[bot], validation dispatched explicitly), opened as a master
  // PR, never master or dev directly.
  ['cli-upstream-refresh.yml', new Set(['refresh'])],
  // The Terraform provider upstream refresh follows the same contract: one
  // pin-bump branch per stable release, pushed with the built-in GITHUB_TOKEN
  // (PR author github-actions[bot], validation dispatched explicitly), opened
  // as a master PR, never master or dev directly.
  ['terraform-upstream-refresh.yml', new Set(['refresh'])],
  // The cloud-sdk (zilliz-sdk) upstream refresh follows the same contract: one
  // pin-bump branch per stable release, pushed with the built-in GITHUB_TOKEN
  // (PR author github-actions[bot], validation dispatched explicitly), opened
  // as a master PR, never master or dev directly.
  ['cloud-sdk-upstream-refresh.yml', new Set(['refresh'])],
  // The optional cloud-sdk English curation workflow pushes one run-scoped
  // proposal branch with the built-in GITHUB_TOKEN and opens a Draft PR with
  // the non-reviewed proposal channel + decisions store only; it never pushes
  // master or dev and never auto-merges.
  ['cloud-sdk-english-curation.yml', new Set(['curate'])],
  // The dispatch-only terraform overlay translation workflow pushes one
  // run-scoped branch with the built-in GITHUB_TOKEN and opens a Draft PR with
  // the translated lane overlay + provenance sidecar only (path-scoped to the
  // terraform meta i18n tree); it never pushes master or dev and never
  // auto-merges.
  ['terraform-translate-overlay.yml', new Set(['translate-overlay'])],
  // The dispatch-only cloud-sdk overlay translation workflow mirrors the
  // terraform one: one run-scoped branch with the built-in GITHUB_TOKEN, a
  // Draft PR carrying the zh/ja overlays + provenance sidecars only
  // (path-scoped to the cloud-sdk meta i18n tree); it never pushes master or
  // dev and never auto-merges.
  ['cloud-sdk-translate-overlay.yml', new Set(['translate-overlay'])],
  // The GA4 404 remediation pushes one remediation branch per classified
  // batch with the built-in GITHUB_TOKEN (remediation job) and applies triage
  // replies to that branch with the PAT so the synchronize event keeps re-running
  // the pull_request checks (apply_reply job); it never pushes master or dev.
  ['ga4-404-remediation.yml', new Set(['remediation', 'apply_reply'])],
  // The product-doc-links remediation is the second data source of the GA4
  // loop and follows the same push contract: one remediation branch per
  // classified batch with the built-in GITHUB_TOKEN (remediation job), triage
  // replies applied to that branch with the PAT (apply_reply job); it never
  // pushes master or dev.
  ['product-doc-links-remediation.yml', new Set(['remediation', 'apply_reply'])],
  ['shared-docs-lock.yml', new Set(['lock'])],
  // The manual update/promote lane pushes one candidate branch per dispatch with
  // the built-in GITHUB_TOKEN and opens a master PR; it never pushes master or dev.
  ['shared-docs-manual-update.yml', new Set(['lane'])],
  // The cloud-pages refresh lane pushes one refresh branch per candidate with the
  // built-in GITHUB_TOKEN and opens a master PR; it never pushes master or dev.
  ['shared-docs-cloud-pages-refresh.yml', new Set(['lane'])],
  // Discovery pushes one config-proposal branch per unconfigured group with the
  // built-in GITHUB_TOKEN and opens a draft master PR; it never pushes master or
  // dev, and only after a human merges does the group gain a cloud-source surface.
  ['shared-docs-cloud-discovery.yml', new Set(['discover'])],
  // The post-merge registration reconciliation pushes one registration branch per group with
  // the built-in GITHUB_TOKEN and opens a master PR; it never pushes master or dev.
  ['shared-docs-cloud-pages-register.yml', new Set(['register'])],
  // The proposal adjudication executor (CA-WP7) applies a human's PR-comment decision and
  // pushes it to that candidate branch only. The push lives in the internal reusable
  // workflow because the per-lane concurrency lock is computed from the PR branch, which
  // the issue_comment event exposes only after the gate resolves the pull request.
  ['_shared-docs-adjudicate-apply.yml', new Set(['apply'])],
  // Four-lane PR-comment adjudication applies a human /adjudicate command and
  // pushes it to that refresh candidate branch only.
  ['_cloud-only-adjudicate-apply.yml', new Set(['apply'])],
  // The trusted Stage B PR image offload bot rewrites only same-repo PR branches via
  // atomic --force-with-lease CAS push with CLOUD_DOCS_IMAGE_BOT_TOKEN; it rejects master/dev.
  ['cloud-docs-image-offload.yml', new Set(['offload'])],
  ['sync-master-tooling-to-dev.yml', new Set(['sync'])],
]))
const publishingWorkflows = new Set([
  'shared-docs-lock.yml',
  'fetch-docs.yml',
  'publish-translation.yml',
  'recover-translation.yml',
  'translate-codex.yml',
  'sync-master-tooling-to-dev.yml',
  'repair-fetch-dev.yml',
// The refresh pushes its own branch and opens a draft PR with the built-in
  // GITHUB_TOKEN, so it carries a real contents: write ceiling now.
  'rest-upstream-refresh.yml',
  // Discovery opens its own branch and draft PR with the built-in GITHUB_TOKEN (author
  // github-actions[bot]) and dispatches the validation workflows explicitly, so it carries a
  // real contents: write ceiling like the REST refresh lane.
  'shared-docs-cloud-discovery.yml',
  // The registration reconciliation pushes one branch per merged-but-unregistered group with
  // the built-in GITHUB_TOKEN and opens a master PR; it needs the write ceiling for its own
  // branch and PR.
  'shared-docs-cloud-pages-register.yml',
  // The Terraform provider upstream refresh pushes its pin-bump branch and opens a draft
  // master PR with the built-in GITHUB_TOKEN (PR author github-actions[bot]) and dispatches
  // the validation workflows explicitly, so it carries a real contents: write ceiling like
  // the REST refresh lane.
  'terraform-upstream-refresh.yml',
  // The CLI upstream refresh delivers the same way (2026-12-14 ruling): GITHUB_TOKEN
  // push + PR (author github-actions[bot]) with the validation workflows dispatched
  // explicitly, so it carries a real contents: write ceiling like the REST refresh lane.
  'cli-upstream-refresh.yml',
  // The cloud-sdk (zilliz-sdk) upstream refresh delivers the same way: GITHUB_TOKEN
  // push + PR (author github-actions[bot]) with the validation workflows dispatched
  // explicitly, so it carries a real contents: write ceiling like the REST refresh lane.
  'cloud-sdk-upstream-refresh.yml',
  // The optional cloud-sdk English curation workflow delivers a Draft PR with
  // the non-reviewed proposal channel + decisions store only, using the
  // built-in GITHUB_TOKEN and explicit validation dispatch.
  'cloud-sdk-english-curation.yml',
  // The dispatch-only terraform overlay translation workflow delivers a Draft
  // PR with the translated lane overlay + provenance sidecar only, using the
  // built-in GITHUB_TOKEN and explicit validation dispatch.
  'terraform-translate-overlay.yml',
  'cloud-sdk-translate-overlay.yml',
  // The following lanes deliver their PR with the built-in GITHUB_TOKEN (PR author
  // github-actions[bot]) and dispatch the validation workflows explicitly, so they carry a
  // real contents: write ceiling like the REST refresh lane. The remediation pair keeps the
  // PAT only for reply-apply pushes to the already-open PR branch, where the native
  // synchronize event must re-run the pull_request checks.
  'shared-docs-manual-update.yml',
  'shared-docs-cloud-pages-refresh.yml',
  'ga4-404-remediation.yml',
  'product-doc-links-remediation.yml',
])

const minimumNode24ActionMajors = new Map([
  ['actions/checkout', 5],
  ['actions/setup-node', 5],
  ['actions/upload-artifact', 6],
  ['actions/download-artifact', 7],
  ['actions/cache', 5],
  ['actions/cache/restore', 5],
  ['actions/cache/save', 5],
  ['pnpm/action-setup', 5],
])

function executableShellLineEntries(source) {
  const entries = []
  let heredocDelimiter = null
  for (const [index, raw] of String(source || '').split('\n').entries()) {
    const trimmed = raw.trim()
    if (heredocDelimiter !== null) {
      if (trimmed === heredocDelimiter) heredocDelimiter = null
      continue
    }
    if (!trimmed || trimmed.startsWith('#')) continue
    entries.push({ index, raw, trimmed })
    const heredoc = trimmed.match(/<<-?\s*(?:(['"])([A-Za-z_][A-Za-z0-9_]*)\1|([A-Za-z_][A-Za-z0-9_]*))/)
    if (heredoc) heredocDelimiter = heredoc[2] || heredoc[3]
  }
  return entries
}

function containsFullValidationCommand(source) {
  return executableShellLineEntries(source).some(({ trimmed }) => {
    if (/\b(?:mdx-parse|validate-mdx|validate-translated-coverage(?:\.js)?|run-doc-build-stage(?:\.js)?)\b/.test(trimmed)) return true
    const segments = trimmed.split(/\s*(?:&&|\|\||;|\|)\s*/)
    return segments.some(segment => {
      const command = segment.trim().replace(/^(?:[A-Za-z_][A-Za-z0-9_]*=[^\s]+\s+)*/, '')
      const match = command.match(/^(\S+)(?:\s+([\s\S]*))?$/)
      if (!match) return false
      const executable = path.posix.basename(match[1])
      const rest = match[2] || ''
      if (executable === 'npm') return /\b(?:run|run-script)\b[\s\S]*\bbuild\b/.test(rest)
      if (['pnpm', 'yarn', 'bun'].includes(executable)) return /\bbuild\b/.test(rest)
      if (executable === 'npx') return /\bdocusaurus\b[\s\S]*\bbuild\b/.test(rest)
      if (executable === 'docusaurus') return /\bbuild\b/.test(rest)
      return false
    })
  })
}

function containsForcePush(source, file = '') {
  if (/push_options:\s*(?:[^\n]*\s)?(?:-f\b|--force(?:-with-lease)?\b)/.test(source)) return true
  return executableShellLineEntries(source).some(({trimmed}) => {
    if (!/\bgit(?:\s+-C\s+\S+)?\s+push\b/.test(trimmed)) return false
    const forceFlags = [...trimmed.matchAll(/(?:^|\s)(-f|--force(?:-with-lease)?(?:=\S+)?)(?=\s|$)/g)].map(m => m[1])
    if (!forceFlags.length) return false
    if (file === 'cloud-docs-image-offload.yml') {
      return forceFlags.some(flag => flag !== '--force-with-lease="refs/heads/$PR_HEAD_BRANCH:$SOURCE_SHA"')
    }
    return true
  })
}

function hasDoubleQuotedGithubExpressionString(source) {
  return [...String(source || '').matchAll(/\$\{\{([\s\S]*?)\}\}/g)]
    .some(([, expression]) => /\[\s*"[^"\r\n]+"\s*\]/.test(expression))
}

function translationCaseBranches(run) {
  const results = { 'ja-JP': [], 'zh-CN-reference': [] }
  const lines = String(run || '').split('\n')
  for (let index = 0; index < lines.length; index += 1) {
    if (!/^\s*case "\$TRANSLATION_TARGET" in\s*$/.test(lines[index])) continue
    let target = null
    for (index += 1; index < lines.length && !/^\s*esac\s*$/.test(lines[index]); index += 1) {
      const branch = lines[index].match(/^\s*(ja-JP|zh-CN-reference)\)\s*(.*)$/)
      if (branch) { target = branch[1]; if (branch[2]) results[target].push(branch[2]); continue }
      if (target) results[target].push(lines[index])
      if (/;;\s*$/.test(lines[index])) target = null
    }
  }
  return Object.fromEntries(Object.entries(results).map(([target, body]) => [target, body.join('\n')]))
}

function validateTargetBranches(run, file, errors) {
  const branches = translationCaseBranches(run)
  const forbidden = {
    'ja-JP': /content\/zh-CN|generated\/zh-CN/,
    'zh-CN-reference': /i18n\/ja-JP|content\/zh-CN\/guides\/tutorials\/tools|generated\/zh-CN\/sidebars\/guides\.sidebar\.js/,
  }
  for (const [target, pattern] of Object.entries(forbidden)) if (pattern.test(branches[target])) errors.push(`${file}: ${target} branch must not claim cross-target translation paths`)
  if (/build:zh-CN/.test(branches['ja-JP']) || /build:en/.test(branches['zh-CN-reference'])) {
    errors.push(`${file}: translation target branch contains a wrong-site build`)
  }
}

function namedJobStep(workflow, jobName, stepName) {
  return (workflow?.jobs?.[jobName]?.steps || []).find(step => step?.name === stepName)
}

function concurrencyGroupOf(concurrency) {
  return typeof concurrency === 'string' ? concurrency : concurrency?.group
}

function isProductionDevQueueGroup(group) {
  if (typeof group !== 'string') return false
  const expressions = [...group.matchAll(/\$\{\{([\s\S]*?)\}\}/g)]
  if (expressions.length === 0) return group.toLowerCase() === PRODUCTION_DEV_QUEUE
  return expressions.some(([, expression]) =>
    [...expression.matchAll(/'((?:[^']|'')*)'|"((?:[^"\\]|\\.)*)"/g)]
      .some(match => String(match[1] ?? match[2]).toLowerCase() === PRODUCTION_DEV_QUEUE))
}

function executableCommandLines(run) {
  return executableShellLineEntries(run).map(({ trimmed }) =>
    trimmed.replace(/\s+2>&1\s*\|\s*tee\s+\S+\s*$/, ''))
}

function commandsAppearInOrder(actual, required) {
  let previous = -1
  return required.every(command => {
    const index = actual.indexOf(command, previous + 1)
    if (index < 0) return false
    previous = index
    return true
  })
}

function terminatesBeforeCommand(actual, finalCommand) {
  const finalIndex = actual.lastIndexOf(finalCommand)
  if (finalIndex < 0) return false
  return actual.slice(0, finalIndex).some(command => /^(?:exit|return|exec)(?:\s|$)/.test(command))
}

function validateFetchPublicationProducer({workflow, source, file, jobName, checkpointStepId, readyCondition, errors}) {
  const inputs = workflow.on?.workflow_call?.inputs || {}
  const requiredInputs = ['publication_selection_artifact_name', 'publication_selection_sha256', 'publication_unit_key']
  const steps = workflow.jobs?.[jobName]?.steps || []
  const download = steps.find(step => step?.name === 'Download publication selection')
  const validate = steps.find(step => step?.name === 'Validate publication selection identity')
  const validationRun = String(validate?.run || '')
  if (requiredInputs.some(input => inputs[input]?.required !== true) ||
      !/publication-contracts\.js validate-selection/.test(validationRun) ||
      !/inputs\.publication_selection_sha256/.test(validationRun) ||
      !/inputs\.publication_unit_key/.test(validationRun)) {
    errors.push(`${file}: producer must require and authenticate the publication selection identity`)
  }

  const checkpointIndex = steps.findIndex(step => step?.id === checkpointStepId)
  const downloadIndex = steps.indexOf(download)
  const validateIndex = steps.indexOf(validate)
  const readyIndex = steps.findIndex(step => step?.name === 'Create publication ready descriptor')
  const ready = steps[readyIndex]
  const readyRun = String(ready?.run || '')
  const uploadIndex = steps.findIndex(step => step?.id === 'ready_upload')
  const upload = steps[uploadIndex]
  const resultRun = String(steps.find(step => step?.id === 'result')?.run || '')
  const descriptorIsBound = download?.uses === 'actions/download-artifact@v7' &&
    download?.with?.name === '${{ inputs.publication_selection_artifact_name }}' &&
    downloadIndex >= 0 && validateIndex > downloadIndex && checkpointIndex > validateIndex &&
    readyIndex > checkpointIndex && uploadIndex > readyIndex && ready?.if === readyCondition &&
    /fetch-publication-selection\.js ready/.test(readyRun) &&
    /--selection "\$PUBLICATION_SELECTION"/.test(readyRun) &&
    /--unit-key "\$PUBLICATION_UNIT_KEY"/.test(readyRun) &&
    /--archive "\$CHECKPOINT_TAR"/.test(readyRun) &&
    /--manifest "\$CHECKPOINT_MANIFEST"/.test(readyRun) &&
    /publication-ready-fetch-\$unit_token-\$GITHUB_RUN_ID-\$GITHUB_RUN_ATTEMPT/.test(readyRun) &&
    upload?.uses === 'actions/upload-artifact@v6' &&
    upload?.with?.name === '${{ steps.publication_ready.outputs.artifact_name }}' &&
    upload?.with?.['if-no-files-found'] === 'error' &&
    new RegExp(`steps\\.${checkpointStepId}\\.outcome`).test(resultRun) &&
    /steps\.ready_upload\.outcome/.test(resultRun) && /artifact_ready/.test(resultRun)
  if (!descriptorIsBound) errors.push(`${file}: producer must create and upload the exact bound publication ready descriptor`)

  if (workflow.permissions?.contents !== 'read' ||
      /git push|contents: write|report-live-card|card_id|ACTION_TOKEN|GH_TOKEN|PUBLICATION_GITHUB_TOKEN/.test(source)) {
    errors.push(`${file}: producer must remain read-only and coordinator-free`)
  }
}

function validateTranslationReadyProducer({workflow, source, file, errors}) {
  const inputs = workflow.on?.workflow_call?.inputs || {}
  const selectionInputs = ['publication_selection_artifact_name', 'publication_selection_sha256', 'publication_unit_key']
  const steps = workflow.jobs?.translate?.steps || []
  const download = steps.find(step => step?.name === 'Download translation publication selection')
  const validate = steps.find(step => step?.name === 'Validate translation publication selection identity')
  const checkpoint = steps.findIndex(step => step?.name === 'Upload translation checkpoint')
  const baseline = steps.findIndex(step => step?.name === 'Upload translation baseline')
  const checkpointCreation = steps.findIndex(step => step?.name === 'Create validated translation checkpoints')
  const numberedValidation = steps.findIndex(step => step?.name === 'Validate translated batch outputs')
  const unbatchedValidation = steps.findIndex(step => step?.name === 'Validate unbatched translated group')
  const ready = steps.findIndex(step => step?.name === 'Create immutable Translation ready descriptor')
  const upload = steps.findIndex(step => step?.name === 'Upload immutable Translation ready descriptor')
  const readyRun = String(steps[ready]?.run || '')
  const validationRun = String(validate?.run || '')
  const validIdentity = selectionInputs.every(input => inputs[input]?.required === false && inputs[input]?.type === 'string' && inputs[input]?.default === '') &&
    download?.uses === 'actions/download-artifact@v7' &&
    download?.if === undefined &&
    download?.with?.name === '${{ inputs.publication_selection_artifact_name }}' &&
    validate?.if === undefined &&
    /publication-contracts\.js validate-selection/.test(validationRun) &&
    /inputs\.publication_selection_sha256/.test(String(validate?.env?.PUBLICATION_SELECTION_SHA256 || '')) &&
    /PUBLICATION_UNIT_KEY/.test(String(validate?.run || ''))
  if (!validIdentity) errors.push(`${file}: Translation producer must require and authenticate the immutable publication selection identity`)
  const exactUnitIdentity = [
    'selected.target !== process.env.TRANSLATION_TARGET',
    'selected.group !== process.env.GROUP',
    'selected.toolingSha !== process.env.TOOLING_SHA',
    'selected.sourceBaselineSha !== process.env.SOURCE_BASELINE_SHA',
    'selected.sourceCheckpointSha !== process.env.SOURCE_CHECKPOINT_SHA',
    'selected.artifacts.checkpoint',
    'selected.artifacts.baseline',
  ].every(fragment => validationRun.includes(fragment))
  if (!exactUnitIdentity) errors.push(`${file}: Translation producer must authenticate the exact selected unit identity`)
  const validDescriptor = checkpoint >= 0 && baseline > checkpoint && ready > baseline && upload > ready &&
    steps[ready]?.id === 'publication_ready' &&
    String(steps[ready]?.if || '').startsWith('${{ inputs.batch_number == 0 &&') &&
    /translation-publication-selection\.js ready/.test(readyRun) &&
    /--selection "\$RUNNER_TEMP\/publication-selection\/publication-selection\.json"/.test(readyRun) &&
    /--unit-key "\$PUBLICATION_UNIT_KEY"/.test(readyRun) &&
    /--checkpoint-archive "\$RUNNER_TEMP\/checkpoint\/checkpoint-group\.tar"/.test(readyRun) &&
    /--baseline-archive "\$RUNNER_TEMP\/baseline\/checkpoint-group\.tar"/.test(readyRun) &&
    readyRun.includes('unit_token=${PUBLICATION_UNIT_KEY//\\//-}') &&
    readyRun.includes('artifact_name=publication-ready-translation-$unit_token-$GITHUB_RUN_ID-$GITHUB_RUN_ATTEMPT') &&
    /artifact_name=publication-ready-translation-\$unit_token-\$GITHUB_RUN_ID-\$GITHUB_RUN_ATTEMPT" >> "\$GITHUB_OUTPUT"/.test(readyRun) &&
    steps[upload]?.uses === 'actions/upload-artifact@v6' &&
    String(steps[upload]?.if || '').startsWith('${{ inputs.batch_number == 0 &&') &&
    steps[upload]?.with?.name === '${{ steps.publication_ready.outputs.artifact_name }}'
  if (!validDescriptor) errors.push(`${file}: Translation producer must upload checkpoint and baseline artifacts before its bound ready descriptor`)
  const materializationSteps = [checkpointCreation, checkpoint, ready, upload]
  if ([numberedValidation, unbatchedValidation, ...materializationSteps].some(index => index < 0) ||
      [numberedValidation, unbatchedValidation].some(validationIndex => materializationSteps.some(index => validationIndex >= index))) {
    errors.push(`${file}: Translation validators must precede checkpoint and ready-descriptor materialization`)
  }
  if (!readyRun.includes('artifact_name=publication-ready-translation-$unit_token-$GITHUB_RUN_ID-$GITHUB_RUN_ATTEMPT') ||
      !/artifact_name=publication-ready-translation-\$unit_token-\$GITHUB_RUN_ID-\$GITHUB_RUN_ATTEMPT" >> "\$GITHUB_OUTPUT"/.test(readyRun) ||
      steps[upload]?.with?.name !== '${{ steps.publication_ready.outputs.artifact_name }}') {
    errors.push(`${file}: Translation producer ready artifact name must use the normalized unit token and run attempt`)
  }
  if (workflow.permissions?.contents !== 'read' || /git push|contents: write/.test(source)) {
    errors.push(`${file}: Translation producer must remain read-only and coordinator-free`)
  }
}

const TRANSLATION_APPROVAL = [
  "github.event.review.state == 'approved'",
  "github.event.review.user.type == 'User'",
  'github.event.review.commit_id == github.event.pull_request.head.sha',
  "github.event.pull_request.base.ref == 'master'",
  'github.event.pull_request.head.repo.full_name == github.repository',
  "github.event.pull_request.user.login == 'github-actions[bot]'",
  "startsWith(github.event.pull_request.head.ref, 'translate/zh-guides-')",
].join(' && ')

// A skipped job counts as passing on GitHub. Its display name must differ
// from the protected context whenever this event does not run the validator.
function reviewAwareValidator(workflow, name) {
  const guard = `github.event_name != 'pull_request_review' || ( ${TRANSLATION_APPROVAL})`
  const job = workflow.jobs?.validate
  return JSON.stringify(workflow.on?.pull_request_review) === JSON.stringify({types: ['submitted']}) &&
    job?.if === guard && job.name === `\${{ (${guard}) && '${name}' || 'unrelated-${name}-review' }}`
}

function validateSharedDocsWorkflow(workflow, source, file, errors) {
  const fail = message => errors.push(`${file}: shared-docs ${message}`)
  const lock = file === 'shared-docs-lock.yml'
  const jobs = workflow.jobs || {}
  const stepsOf = job => jobs[job]?.steps || []
  const step = (job, name) => stepsOf(job).find(item => item.name === name)
  const run = (job, name) => String(step(job, name)?.run || '')
  const sameRepo = 'github.event.pull_request.head.repo.full_name == github.repository'
  const allSteps = Object.values(jobs).flatMap(job => job.steps || [])
  const primary = lock ? 'lock' : 'validate'
  const requiredConcurrency = lock
    ? 'shared-docs-lock-${{ github.event.pull_request.number }}'
    : 'shared-docs-validate-${{ github.event.pull_request.number || inputs.pr_number }}-${{ github.event.review.id || github.event_name }}'
  if (workflow.concurrency?.group !== requiredConcurrency || workflow.concurrency?.['cancel-in-progress'] !== !lock ||
      workflow.concurrency?.queue !== undefined || Object.values(jobs).some(job => job.concurrency !== undefined)) {
    fail('must use its separate per-PR concurrency and cancellation rule, with validation isolated by event')
  }
  if (jobs[primary]?.['timeout-minutes'] !== (lock ? 45 : 30)) {
    fail(lock ? 'lock timeout must remain 45 minutes to cover child validation and setup' : 'validation timeout must remain 30 minutes')
  }
  if (Object.keys(workflow.on || {}).sort().join(',') !== (lock ? 'pull_request' : 'pull_request,pull_request_review,workflow_dispatch') ||
      JSON.stringify(workflow.on?.pull_request?.types) !== JSON.stringify(['opened', 'synchronize', 'reopened', 'ready_for_review'])) {
    fail('must keep the explicit PR-only lock / PR, review and dispatch validation triggers')
  }
  // Validation targets master plus the stacking bases (see site-validation.yml):
  // a follow-up PR whose base is another feature or refresh branch otherwise
  // never fires the triggers at all. The lock stays master-only. dev must stay
  // absent in both — the only dev PRs are the GITHUB_TOKEN sync-bot PRs whose
  // pull_request runs are phantom by design.
  const allowedPrBranches = lock ? ['master'] : ['master', 'feat/**', 'rest-upstream-refresh/**']
  const branchMessage = lock ? 'PR triggers must target only master' : 'PR triggers must target master and the stacking bases, never dev'
  if (JSON.stringify(workflow.on?.pull_request?.branches) !== JSON.stringify(allowedPrBranches) ||
      workflow.on?.pull_request?.branches?.some(branch => branch === 'dev' || String(branch).startsWith('dev/'))) {
    fail(branchMessage)
  }
  if (workflow.env?.GH_TOKEN !== undefined || /secrets\./.test(JSON.stringify(workflow.env || {})) ||
      Object.values(jobs).some(job => job.env?.GH_TOKEN !== undefined || /secrets\./.test(JSON.stringify(job.env || {}))) ||
      allSteps.some(item => /\$\{\{/.test(item.run || ''))) fail('must isolate credentials and pass expressions only through step inputs or env')
  const checkouts = allSteps.filter(item => String(item.uses || '').startsWith('actions/checkout@'))
  if (checkouts.some(item => item.uses !== 'actions/checkout@v5' || item.with?.['persist-credentials'] !== false)) {
    fail('every checkout must disable credential persistence')
  }
  const headCheckout = step(primary, 'Check out exact PR head')
  if (headCheckout?.with?.ref !== (lock ? '${{ github.event.pull_request.head.sha }}' : '${{ steps.identity.outputs.source_sha }}') ||
      headCheckout?.with?.['fetch-depth'] !== 0) fail('must check out the exact immutable PR head with full history')
  const identityStep = step(primary, 'Validate immutable PR identities')
  const identityEnv = identityStep?.env || {}
  const expectedIdentityEnv = lock
    ? {PR_NUMBER: '${{ github.event.pull_request.number }}', SOURCE_SHA: '${{ github.event.pull_request.head.sha }}', BASE_SHA: '${{ github.event.pull_request.base.sha }}', PR_HEAD_BRANCH: '${{ github.event.pull_request.head.ref }}'}
    : {PR_NUMBER: '${{ github.event.pull_request.number || inputs.pr_number }}', SOURCE_SHA: '${{ github.event.pull_request.head.sha || inputs.source_sha }}', BASE_SHA: '${{ github.event.pull_request.base.sha || inputs.base_sha }}'}
  if (Object.entries(expectedIdentityEnv).some(([key, value]) => identityEnv[key] !== value)) fail('identity env must bind exact PR head/base or dispatch inputs')
  const identity = run(primary, 'Validate immutable PR identities')
  if (!identity.includes('^[1-9][0-9]*$') || !identity.includes('^[0-9a-f]{40}$') ||
      !lock && !identity.includes('test "$GITHUB_SHA" = "$SOURCE_SHA"')) fail('must validate PR/SHA identities and bind dispatch to github.sha')
  const clone = run(primary, 'Clone complete tracking history')
  const sourceConfig = run(primary, 'Read public source configuration')
  if (!clone.includes("execFileSync('git', ['clone', '--single-branch', '--branch', track, '--no-tags', repository, target]") ||
      !clone.includes("'show-ref', '--verify', `refs/heads/${track}`") || !clone.includes("'rev-parse', '--is-shallow-repository'") ||
      !clone.includes('must have complete history') ||
      /--depth|--filter|blob:none|GH_TOKEN|secrets\./.test(clone) ||
      !sourceConfig.includes('parseSourceConfig') || !sourceConfig.includes('^https:\\/\\/github\\.com\\/') ||
      !sourceConfig.includes('credential-free GitHub HTTPS repository URL') ||
      !sourceConfig.includes('shared-docs/${group}/source.yaml') ||
      !sourceConfig.includes('RUNNER_TEMP}/shared-docs-groups')) fail('must parse a public GitHub source URL and clone complete single-branch tracking history per affected group')
  const changesStep = step(primary, 'Detect shared input changes')
  const groupStepIndex = stepsOf(primary).indexOf(changesStep)
  const expectedChangesEnv = lock
    ? {SOURCE_SHA: '${{ github.event.pull_request.head.sha }}', BASE_SHA: '${{ github.event.pull_request.base.sha }}'}
    : {SOURCE_SHA: '${{ steps.identity.outputs.source_sha }}', BASE_SHA: '${{ steps.identity.outputs.base_sha }}'}
  if (changesStep?.run?.trim() !== 'node packages/docs-tooling/src/shared-docs/adapters/detect-groups.cjs' ||
      changesStep.id !== 'changes' || changesStep.if !== undefined || changesStep['continue-on-error'] !== undefined ||
      Object.entries(expectedChangesEnv).some(([key, value]) => changesStep.env?.[key] !== value) ||
      groupStepIndex < 0 || ['Install pnpm', 'Set up Node.js', 'Install tooling', 'Read public source configuration', 'Clone complete tracking history'].some(name =>
        groupStepIndex >= stepsOf(primary).findIndex(item => item.name === name))) fail('must invoke the shared group detector with immutable identities before install or source reads')
  if (!sourceConfig.includes('fs.readFileSync(`shared-docs/${group}/source.yaml`, \'utf8\')')) fail('must read the supported grouped source configuration')
  if (!lock) {
    if (JSON.stringify(workflow.permissions) !== JSON.stringify({contents: 'read'}) || Object.keys(jobs).join(',') !== 'validate' ||
        jobs.validate?.permissions !== undefined || /secrets\.|GH_TOKEN|git push|report-card/.test(source)) fail('validation must be read-only without secrets or writers')
    if (workflow.on?.pull_request?.paths !== undefined || workflow.on?.pull_request?.['paths-ignore'] !== undefined ||
        !reviewAwareValidator(workflow, 'shared-docs-validate')) fail('validation must always create the stable required PR check without a path filter')
    const inputs = workflow.on?.workflow_dispatch?.inputs || {}
    if (['pr_number', 'source_sha', 'base_sha'].some(name => inputs[name]?.type !== 'string' || inputs[name]?.required !== true) ||
        inputs.request_id?.type !== 'string' || inputs.request_id?.required !== false ||
        workflow['run-name'] !== 'shared-docs-validate ${{ inputs.request_id || github.event.pull_request.number }}') fail('dispatch must expose immutable identities and a discoverable request ID')
    const guardedNames = ['Install pnpm', 'Set up Node.js', 'Install tooling', 'Read public source configuration', 'Clone complete tracking history',
      'Resolve exact upstream dev snapshot', 'Check out read-only upstream dev snapshot', 'Generate all shared pages']
    if (guardedNames.some(name => step('validate', name)?.if !== "steps.changes.outputs.changed == 'true'")) fail('must skip install, external reads and generation when unchanged')
    const dev = step('validate', 'Check out read-only upstream dev snapshot')
    if (dev?.with?.repository !== 'zilliztech/zdoc' || dev?.with?.ref !== '${{ steps.dev.outputs.sha }}' ||
        dev?.with?.['sparse-checkout-cone-mode'] !== false ||
        String(dev?.with?.['sparse-checkout'] || '').trim() !== '/content/en/guides/\n/content/en/byoc/\n/packages/docs-tooling/src/lark/meta/snapshots/guides-uat-last-success.json\n/generated/en/manifests/shared-pages/guides/\n/content/en/reference/' ||
        !run('validate', 'Resolve exact upstream dev snapshot').includes('git ls-remote --exit-code https://github.com/zilliztech/zdoc.git refs/heads/dev')) fail('must sparsely read upstream dev at an exact resolved SHA')
    const generation = run('validate', 'Generate all shared pages')
    if (!generation.includes('while IFS= read -r group; do') || !generation.includes('--shared-docs \"shared-docs/$group\"') ||
        !generation.includes('--out \"$RUNNER_TEMP/shared-docs-output/$group\"') || !generation.includes('done < \"$RUNNER_TEMP/shared-docs-groups\"')) fail('must generate every affected whole group into separate output directories')
    if (!run('validate', 'Generate all shared pages').includes('pnpm docs-tooling shared-docs build') ||
        /--page\b/.test(run('validate', 'Generate all shared pages')) || !run('validate', 'Generate all shared pages').includes('GITHUB_STEP_SUMMARY') || !run('validate', 'Generate all shared pages').includes('exit \"$status\"')) fail('must generate the complete shared-page candidate')
    return
  }
  if (JSON.stringify(workflow.permissions) !== JSON.stringify({contents: 'write', actions: 'write'}) ||
      Object.keys(jobs).join(',') !== 'fork_notice,lock,infrastructure_report' || jobs.lock?.permissions !== undefined || jobs.lock?.if !== sameRepo ||
      JSON.stringify(jobs.fork_notice?.permissions) !== JSON.stringify({contents: 'read'}) ||
      JSON.stringify(jobs.infrastructure_report?.permissions) !== JSON.stringify({contents: 'read'})) fail('only the same-repository lock job may inherit contents/actions write')
  if (JSON.stringify(workflow.on?.pull_request?.paths) !== JSON.stringify(['shared-docs/**'])) fail('lock trigger must be scoped to shared-docs/** (both layouts)')
  const notice = run('fork_notice', 'Explain fork onboarding boundary')
  if (jobs.fork_notice?.if !== 'github.event.pull_request.head.repo.full_name != github.repository' || stepsOf('fork_notice').length !== 1 ||
      !notice.includes('::warning title=LOCK_FORK_PR::Please submit this onboarding PR from a branch in this repository') ||
      !notice.includes('LOCK_FORK_PR: Please submit this onboarding PR from a branch in this repository\' >> "$GITHUB_STEP_SUMMARY"')) fail('forks must receive the exact successful warning and summary without checkout')
  const permittedTokenSteps = new Set(['Push only new regular lock files', 'Dispatch and wait for exact pushed validation'])
  if (allSteps.some(item => item.env?.GH_TOKEN !== undefined && (!permittedTokenSteps.has(item.name) || item.env.GH_TOKEN !== '${{ github.token }}'))) {
    fail('GitHub credentials must be scoped only to push and dispatch steps')
  }
  const push = run('lock', 'Push only new regular lock files')
  const pushRequirements = ['git diff --quiet', 'git diff --cached --quiet', "'--others', '--exclude-standard', '-z'", "status !== 'A'",
    'fs.lstatSync(file).isFile()', "entry.startsWith('100644 ')", 'git ls-remote --exit-code', 'test "$remote_head" = "$SOURCE_SHA"',
    'GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=http.https://github.com/.extraheader',
    'git push "https://github.com/$GITHUB_REPOSITORY.git" "HEAD:refs/heads/$PR_HEAD_BRANCH"', 'pushed_sha=%s']
  if (pushRequirements.some(text => !push.includes(text)) || !push.includes('manual.yaml') ||
      !push.includes("fs.existsSync(`shared-docs/${group}/manual.yaml`)") ||
      !push.includes("fs.existsSync(`shared-docs/${group}/pages`)") ||
      !push.includes('lockPatterns.join(\'|\')') || !push.includes('No shared-docs group layout found for the lock guard') ||
      !push.includes('A-Za-z0-9]+(?:-[A-Za-z0-9]+)*') || !push.includes("'-z', '--', 'shared-docs/'") ||
      /git add -A|git add \.|--force|credential.helper|remote set-url|git config.*extraheader/.test(push) ||
      stepsOf('lock').filter(item => /\bgit push\b/.test(item.run || '')).length !== 1) fail('push must allow only new regular locks per layout, recheck the remote head and use ephemeral HTTP authorization without force')
  const dispatchStep = step('lock', 'Dispatch and wait for exact pushed validation')
  const dispatch = dispatchStep?.run || ''
  const dispatchRequirements = ['request_id="lock-$GITHUB_RUN_ID-$GITHUB_RUN_ATTEMPT"',
    'gh workflow run shared-docs-validate.yml --repo "$GITHUB_REPOSITORY" --ref "$PR_HEAD_BRANCH"', '-f source_sha="$SOURCE_SHA" -f base_sha="$BASE_SHA" -f pr_number="$PR_NUMBER" -f request_id="$request_id"',
    '--event workflow_dispatch', 'run.headSha === process.env.SOURCE_SHA', 'run.headBranch === process.env.PR_HEAD_BRANCH',
    'run.event === \'workflow_dispatch\'', 'run.displayTitle === `shared-docs-validate ${process.env.VALIDATION_REQUEST_ID}`',
    '--repo "$GITHUB_REPOSITORY"', 'Validation run: %s/%s/actions/runs/%s', 'attempt<30', 'gh run watch "$validation_run_id" --repo "$GITHUB_REPOSITORY" --exit-status || status=$?', 'gh run view "$validation_run_id" --repo "$GITHUB_REPOSITORY" --json status,conclusion', 'failure_class=validation']
  if (dispatchStep?.if !== "steps.push.outputs.pushed == 'true'" || dispatchStep?.env?.SOURCE_SHA !== '${{ steps.push.outputs.pushed_sha }}' ||
      dispatchRequirements.some(text => !dispatch.includes(text)) || /\|\| true|continue-on-error/.test(dispatch) || dispatchStep?.['continue-on-error'] === true) fail('must dispatch only actual pushes and authenticate/wait for the exact SHA, branch and unique request ID')
  if (dispatch.split('\n').filter(line => /\bgh (?:workflow|run)\b/.test(line)).some(line => !line.includes('--repo \"$GITHUB_REPOSITORY\"'))) fail('every GitHub CLI operation must explicitly select the current repository')
  if (!dispatch.includes("echo 'failure_class=infrastructure' >> \"$GITHUB_OUTPUT\"") ||
      !dispatch.includes("result.status === 'completed' && result.conclusion && result.conclusion !== 'success' && result.conclusion !== 'cancelled'")) {
    fail('must keep cancelled or unconfirmed child runs classified as infrastructure')
  }
  const command = run('lock', 'Create missing initial locks')
  if (!command.includes('while IFS= read -r group; do') ||
      !command.includes('pnpm docs-tooling shared-docs lock --shared-docs "shared-docs/$group" --repo "$RUNNER_TEMP/upstream/$group"') ||
      !command.includes('done < "$RUNNER_TEMP/shared-docs-groups"') || !command.includes('1) echo \'failure_class=content\'') ||
      !command.includes('*) echo \'failure_class=infrastructure\'') || !command.includes('exit "$status"') ||
      step('lock', 'Classify failure for isolated reporting')?.if !== 'always()' ||
      step('lock', 'Classify failure for isolated reporting')?.env?.GROUP_FAILURE !== '${{ steps.changes.outputs.failure_class }}' ||
      !run('lock', 'Classify failure for isolated reporting').includes('${GROUP_FAILURE:-${SOURCE_FAILURE:-${COMMAND_FAILURE:-${VALIDATION_FAILURE:-infrastructure}}}}')) fail('must distinguish content, child validation and infrastructure failures')
  const report = jobs.infrastructure_report
  if (report?.needs !== 'lock' || report?.if !== `always() && ${sameRepo} && needs.lock.outputs.failure_class == 'infrastructure'` ||
      step('infrastructure_report', 'Check out trusted reporting tooling')?.with?.ref !== '${{ github.event.pull_request.base.sha }}') fail('infrastructure reporting must be isolated, same-repository and checked out from the trusted PR base')
  if (!run('infrastructure_report', 'Finish infrastructure failure card').includes('--status failure')) fail('infrastructure card must use the supported failure status')
  if (!run('infrastructure_report', 'Attach infrastructure failure note').includes('--file tmp/shared-docs-infrastructure-failure.md')) fail('card notes must use a repository-relative input accepted by report-card')
  const cardNames = ['Create infrastructure failure card', 'Attach infrastructure failure note', 'Finish infrastructure failure card']
  if (Object.entries(jobs).some(([jobName, job]) => (job.steps || []).some(item => /secrets\./.test(JSON.stringify(item)) && (jobName !== 'infrastructure_report' || !cardNames.includes(item.name)))) ||
      cardNames.some(name => {
        const item = step('infrastructure_report', name)
        return item?.['continue-on-error'] !== true || item?.env?.FEISHU_NOTIFICATIONS_DISABLED !== "${{ vars.FEISHU_NOTIFICATIONS_DISABLED || '' }}" ||
          !/pnpm docs-tooling report-card (?:create|note|finish)/.test(item?.run || '')
      })) fail('only best-effort infrastructure card steps may receive Feishu secrets and must honor the kill switch')
}

function validateLocalizedDocsWorkflow(workflow, source, file, errors) {
  const fail = message => errors.push(`${file}: localized-docs ${message}`)
  const jobs = workflow.jobs || {}
  const stepsOf = job => jobs[job]?.steps || []
  const step = (job, name) => stepsOf(job).find(item => item.name === name)
  const run = (job, name) => String(step(job, name)?.run || '')
  const allSteps = Object.values(jobs).flatMap(job => job.steps || [])

  if (jobs.validate?.concurrency?.group !== "localized-docs-validate-${{ github.event.pull_request.number || inputs.pr_number }}-${{ github.event_name }}-${{ startsWith(github.event.pull_request.head.ref || github.ref_name, 'translate/zh-guides-') && (github.event.pull_request.head.sha || inputs.source_sha) || 'current' }}" ||
      jobs.validate?.concurrency?.['cancel-in-progress'] !== true ||
      jobs.validate?.concurrency?.queue !== undefined ||
      workflow.concurrency !== undefined) {
    fail('must use isolated per-PR and per-event concurrency, pinning translation checks to their head')
  }

  const site = jobs.review_site
  if (jobs.validate?.outputs?.approval !== '${{ steps.pr_body.outputs.approval }}' ||
      site?.needs !== 'validate' || site.uses !== './.github/workflows/site-validation.yml' ||
      site.if !== `github.event_name == 'pull_request_review' && github.event.action == 'submitted' && needs.validate.outputs.approval == 'approved' && ${TRANSLATION_APPROVAL}` ||
      JSON.stringify(site.permissions) !== JSON.stringify({contents: 'read'}) ||
      Object.keys(site).sort().join(',') !== 'if,needs,permissions,uses') {
    fail('must call read-only site validation only after live translation approval on the reviewed head')
  }

  const nonPrBodySteps = allSteps.filter(item => item.name !== 'Extract PR body metadata')
  const tokenExprPattern = /\bgithub\s*(?:\.\s*token|\[\s*['"]token['"]\s*\])|\bGH_TOKEN\b|\bGITHUB_TOKEN\b/i
  if (JSON.stringify(workflow.permissions) !== JSON.stringify({ contents: 'read', 'pull-requests': 'read' }) ||
      Object.keys(jobs).join(',') !== 'validate,review_site' ||
      jobs.validate?.permissions !== undefined ||
      /\bsecrets\s*[.[\])]|\btoJSON\s*\(\s*secrets\b|\bGH_TOKEN\b|\bGITHUB_TOKEN\b|git push|report-card/i.test(source) ||
      tokenExprPattern.test(JSON.stringify(workflow.env || {})) ||
      tokenExprPattern.test(JSON.stringify(jobs.validate?.env || {})) ||
      nonPrBodySteps.some(item => tokenExprPattern.test(JSON.stringify(item)))) {
    fail('must remain strictly read-only without secrets, tokens, or writers')
  }

  const reviewScope = "github.event_name != 'pull_request_review' || (github.event.pull_request.base.ref == 'master' && startsWith(github.event.pull_request.head.ref, 'translate/zh-guides-'))"
  const preview = "github.event_name != 'pull_request_review' && startsWith(github.event.pull_request.head.ref || github.ref_name, 'translate/zh-guides-')"
  const checkName = `\${{ !(${reviewScope}) && 'unrelated-review' || (${preview}) && 'localized-docs-preview' || 'localized-docs-validate' }}`
  if (jobs.validate?.name !== checkName || jobs.validate?.if !== reviewScope ||
      step('validate', 'Extract PR body metadata')?.env?.PREVIEW !== `\${{ ${preview} }}`) {
    fail('must separate translation previews from the required review check')
  }
  if (jobs.validate?.['timeout-minutes'] !== 30) {
    fail('must define a single stable validate job with a 30-minute timeout')
  }

  const expectedTypes = ['opened', 'synchronize', 'reopened', 'ready_for_review', 'edited']
  if (Object.keys(workflow.on || {}).sort().join(',') !== 'pull_request,pull_request_review,workflow_dispatch' ||
      JSON.stringify(workflow.on?.pull_request_review) !== JSON.stringify({types: ['submitted', 'dismissed']}) ||
      JSON.stringify(workflow.on?.pull_request?.branches) !== JSON.stringify(['master']) ||
      workflow.on?.pull_request?.paths !== undefined ||
      workflow.on?.pull_request?.['paths-ignore'] !== undefined ||
      JSON.stringify(workflow.on?.pull_request?.types) !== JSON.stringify(expectedTypes)) {
    fail('must target master without top-level pull_request paths filters (using in-job change detection for required-check safety) with edited in pull_request types plus submitted/dismissed reviews and workflow_dispatch')
  }

  const inputs = workflow.on?.workflow_dispatch?.inputs || {}
  if (['pr_number', 'source_sha', 'base_sha'].some(name => inputs[name]?.type !== 'string' || inputs[name]?.required !== true) ||
      inputs.request_id?.type !== 'string' || inputs.request_id?.required !== false ||
      workflow['run-name'] !== 'localized-docs-validate ${{ inputs.request_id || github.event.pull_request.number || inputs.pr_number }}') {
    fail('dispatch must expose immutable identities and a discoverable request ID')
  }

  if (workflow.env?.GH_TOKEN !== undefined || /secrets\./.test(JSON.stringify(workflow.env || {})) ||
      Object.values(jobs).some(job => job.env?.GH_TOKEN !== undefined || /secrets\./.test(JSON.stringify(job.env || {}))) ||
      allSteps.some(item => /\$\{\{/.test(item.run || '')) ||
      source.includes('github.event.pull_request.body')) {
    fail('must isolate expressions in env and never interpolate PR body in shell scripts')
  }

  const identityStep = step('validate', 'Validate immutable PR identities')
  const expectedIdentityEnv = {
    PR_NUMBER: '${{ github.event.pull_request.number || inputs.pr_number }}',
    SOURCE_SHA: '${{ github.event.pull_request.head.sha || inputs.source_sha }}',
    BASE_SHA: '${{ github.event.pull_request.base.sha || inputs.base_sha }}',
  }
  const identityRun = run('validate', 'Validate immutable PR identities')
  if (identityStep?.id !== 'identity' ||
      Object.entries(expectedIdentityEnv).some(([key, value]) => identityStep.env?.[key] !== value) ||
      !identityRun.includes('^[1-9][0-9]*$') ||
      !identityRun.includes('^[0-9a-f]{40}$') ||
      !identityRun.includes('test "$GITHUB_SHA" = "$SOURCE_SHA"')) {
    fail('must validate immutable PR/SHA identities and bind dispatch to github.sha')
  }

  const checkouts = allSteps.filter(item => String(item.uses || '').startsWith('actions/checkout@'))
  const headCheckout = step('validate', 'Check out exact PR head')
  const steps = stepsOf('validate')
  if (checkouts.length !== 1 ||
      headCheckout?.uses !== 'actions/checkout@v5' ||
      headCheckout?.with?.ref !== '${{ steps.identity.outputs.source_sha }}' ||
      headCheckout?.with?.['persist-credentials'] !== false ||
      steps.indexOf(headCheckout) <= steps.indexOf(identityStep)) {
    fail('must check out exact immutable PR head after identity validation with persist-credentials disabled')
  }

  const detectStep = step('validate', 'Detect localized Chinese Guides changes')
  const detectRun = run('validate', 'Detect localized Chinese Guides changes')
  const unchangedStep = step('validate', 'Report unchanged localized Chinese Guides inputs')
  const prBodyStep = step('validate', 'Extract PR body metadata')
  const prBodyRun = run('validate', 'Extract PR body metadata')
  const checkStep = step('validate', 'Validate localized Chinese Guides candidate')
  const checkRun = run('validate', 'Validate localized Chinese Guides candidate')
  if (detectStep?.id !== 'changes' ||
      detectStep?.env?.SOURCE_SHA !== '${{ steps.identity.outputs.source_sha }}' ||
      detectStep?.env?.BASE_SHA !== '${{ steps.identity.outputs.base_sha }}' ||
      !detectRun.includes('node packages/docs-tooling/src/localized-docs/adapters/detect-changes.cjs') ||
      steps.indexOf(detectStep) <= steps.indexOf(headCheckout) ||
      steps.indexOf(detectStep) >= steps.indexOf(checkStep) ||
      unchangedStep?.if !== "steps.changes.outputs.changed != 'true'") {
    fail('must detect localized Chinese Guides input changes via detect-changes.cjs after checkout and short-circuit unchanged PRs cleanly')
  }

  const installStep = step('validate', 'Install tooling')
  const expectedPrBodyEnv = {
    PR_NUMBER: '${{ steps.identity.outputs.pr_number }}',
    SOURCE_SHA: '${{ steps.identity.outputs.source_sha }}',
    GH_API_URL: '${{ github.api_url }}',
    GH_PR_READ_TOKEN: '${{ github.token }}',
    PREVIEW: `\${{ ${preview} }}`,
  }
  if (prBodyStep?.id !== 'pr_body' ||
      prBodyStep?.if !== "steps.changes.outputs.changed == 'true'" ||
      JSON.stringify(prBodyStep?.env || {}) !== JSON.stringify(expectedPrBodyEnv) ||
      prBodyRun.includes('GITHUB_EVENT_PATH') ||
      prBodyRun.includes("GITHUB_EVENT_NAME !== 'pull_request'") ||
      !prBodyRun.includes('await get(`pulls/${prNumber}`)') ||
      !prBodyRun.includes('localized-docs-pr-body.md') ||
      steps.indexOf(prBodyStep) < 0 ||
      steps.indexOf(installStep) < 0 ||
      steps.indexOf(prBodyStep) >= steps.indexOf(installStep) ||
      steps.indexOf(prBodyStep) >= steps.indexOf(checkStep)) {
    fail('must fetch live PR body via read-only GitHub API before installing tooling and running pr-check')
  }

  const approval = step('validate', 'Check translation approval')
  if (!prBodyRun.includes("pr.head.ref.startsWith('translate/zh-guides-')") ||
      !prBodyRun.includes('pr.head?.sha !== process.env.SOURCE_SHA') ||
      !prBodyRun.includes('/reviews?per_page=100&page=') ||
      !prBodyRun.includes("if (process.env.PREVIEW === 'true')") ||
      !prBodyRun.includes('review.commit_id !== pr.head.sha') ||
      !prBodyRun.includes("if (review.state === 'APPROVED') {") ||
      !prBodyRun.includes("pr.head.repo?.full_name === repo && (approval === 'approved' || approval === 'preview')") ||
      !prBodyRun.includes('record.reviewId = approvingReview.id') ||
      !prBodyRun.includes('record.reviewerId = approvingReview.user.id') ||
      !prBodyRun.includes('state: approval, head: pr.head.sha, pr: pr.number') ||
      checkStep?.env?.ZDOC_TRANSLATION_REVIEW !== '${{ steps.pr_body.outputs.translation_review }}' ||
      approval?.env?.APPROVAL !== '${{ steps.pr_body.outputs.approval }}' ||
      approval?.if !== "steps.changes.outputs.changed == 'true'" ||
      approval?.['continue-on-error'] === true ||
      !approval?.run?.includes('approved|not-required) exit 0') ||
      !approval?.run?.trim().endsWith('exit 1')) {
    fail('must require a live approval for the current translation head')
  }

  if (checkStep?.['continue-on-error'] === true ||
      checkStep?.if !== "steps.changes.outputs.changed == 'true'" ||
      checkStep?.env?.HAS_PR_BODY_FILE !== '${{ steps.pr_body.outputs.has_file }}' ||
      checkStep?.env?.SOURCE_SHA !== '${{ steps.identity.outputs.source_sha }}' ||
      checkStep?.env?.BASE_SHA !== '${{ steps.identity.outputs.base_sha }}' ||
      checkStep?.env?.IS_FORK !== "${{ github.event_name != 'workflow_dispatch' && github.event.pull_request.head.repo.full_name != github.repository }}" ||
      checkStep?.env?.ZH_CN_IMAGE_BED_URL !== "${{ vars.ZH_CN_IMAGE_BED_URL || '' }}" ||
      !checkRun.includes('pnpm docs-tooling localized-docs pr-check') ||
      !checkRun.includes('--base "$BASE_SHA"') ||
      !checkRun.includes('--head "$SOURCE_SHA"') ||
      !checkRun.includes('--fork') ||
      !checkRun.includes('--root localized-docs/zh-CN/guides') ||
      !checkRun.includes('--preview-out "$RUNNER_TEMP/localized-docs-preview"') ||
      !checkRun.includes('--pr-body-file "$RUNNER_TEMP/localized-docs-pr-body.md"') ||
      !checkRun.includes('exit "$status"') ||
      !checkRun.includes('GITHUB_STEP_SUMMARY')) {
    fail('must fail-closed invoke pnpm docs-tooling localized-docs pr-check with safe PR body, Aliyun OSS/fork image checks, and preview paths')
  }

  const uploadStep = step('validate', 'Upload dual-channel preview artifact')
  if (uploadStep?.uses !== 'actions/upload-artifact@v6' ||
      uploadStep?.if !== "${{ always() && steps.changes.outputs.changed == 'true' }}" ||
      uploadStep?.with?.path !== '${{ runner.temp }}/localized-docs-preview' ||
      uploadStep?.with?.['retention-days'] !== 14) {
    fail('must upload read-only dual-channel preview artifact with 14-day retention')
  }
}

function validateTranslateZhGuidesWorkflow(workflow, source, file, errors) {
  const fail = message => errors.push(`${file}: translate-zh-guides ${message}`)
  const jobs = workflow.jobs || {}
  const stepsOf = job => jobs[job]?.steps || []
  const step = (job, name) => stepsOf(job).find(item => item.name === name)
  const run = (job, name) => String(step(job, name)?.run || '')
  const allSteps = Object.values(jobs).flatMap(job => job.steps || [])

  // 1. Triggers: weekday 08:00 CST schedule + safe workflow_dispatch (dry_run default true)
  const triggerKeys = Object.keys(workflow.on || {}).sort().join(',')
  const scheduleCrons = (workflow.on?.schedule || []).map(item => item?.cron)
  const dispatchInputs = workflow.on?.workflow_dispatch?.inputs || {}
  if (triggerKeys !== 'schedule,workflow_dispatch' ||
      JSON.stringify(scheduleCrons) !== JSON.stringify(['0 0 * * 1-5']) ||
      dispatchInputs.page?.type !== 'string' ||
      dispatchInputs.dry_run?.type !== 'boolean' ||
      dispatchInputs.dry_run?.default !== true ||
      dispatchInputs.provider?.type !== 'string') {
    fail('must keep weekday 08:00 CST schedule (0 0 * * 1-5) and workflow_dispatch with page, dry_run (default true), and provider')
  }

  // 2. Concurrency: independent translate-zh-guides group, never docs-production-dev
  if (workflow.concurrency?.group !== 'translate-zh-guides' ||
      workflow.concurrency?.['cancel-in-progress'] !== false ||
      workflow.concurrency?.queue !== undefined ||
      Object.values(jobs).some(job => job.concurrency !== undefined)) {
    fail('must use independent concurrency group translate-zh-guides with cancel-in-progress: false and never acquire docs-production-dev')
  }

  // 3. Minimal permissions & exact job inventory
  const expectedSchedulePerms = { contents: 'write', 'pull-requests': 'write', actions: 'write', 'id-token': 'write' }
  const expectedDigestPerms = { contents: 'read' }
  const permsEqual = (actual, expected) => {
    if (!actual || typeof actual !== 'object') return false
    const aKeys = Object.keys(actual).sort()
    const eKeys = Object.keys(expected).sort()
    return aKeys.length === eKeys.length && aKeys.every((k, i) => k === eKeys[i] && actual[k] === expected[k])
  }
  if (!permsEqual(workflow.permissions, { contents: 'read' }) ||
      Object.keys(jobs).join(',') !== 'schedule,daily_digest' ||
      !permsEqual(jobs.schedule?.permissions, expectedSchedulePerms) ||
      !permsEqual(jobs.daily_digest?.permissions, expectedDigestPerms)) {
    fail('must declare minimal top-level contents: read and exact job permissions for schedule and daily_digest')
  }

  // 4. Timeouts & checkout hygiene
  if (jobs.schedule?.['timeout-minutes'] !== 100 || jobs.daily_digest?.['timeout-minutes'] !== 10) {
    fail('must keep bounded job timeouts (schedule: 100, daily_digest: 10)')
  }
  const checkouts = allSteps.filter(item => String(item.uses || '').startsWith('actions/checkout@'))
  if (checkouts.length < 2 || checkouts.some(item => item.uses !== 'actions/checkout@v5' || item.with?.['persist-credentials'] !== false)) {
    fail('every checkout must use actions/checkout@v5 with persist-credentials: false')
  }
  const devCheckout = step('schedule', 'Check out read-only dev snapshot')
  const sparsePaths = String(devCheckout?.with?.['sparse-checkout'] || '')
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean)
  for (const requiredSparsePath of [
    '/content/en/guides/',
    '/content/en/byoc/',
    '/generated/en/manifests/shared-pages/guides/',
    '/generated/en/manifests/cloud-pages/guides/',
  ]) {
    if (!sparsePaths.includes(requiredSparsePath)) {
      fail(`dev snapshot sparse-checkout must include ${requiredSparsePath}`)
    }
  }

  // 5. No untrusted expression interpolation in shell run blocks & no direct git push to master/dev
  if (allSteps.some(item => /\$\{\{/.test(item.run || ''))) {
    fail('must pass GitHub expressions through step env rather than interpolating into shell run blocks')
  }
  if (/\bgit\s+(?:-C\s+\S+\s+)?push\b/.test(source) || /refs\/heads\/(?:master|dev)\b/.test(
    allSteps.map(item => String(item.run || '')).filter(text => /\bpush\b/.test(text)).join('\n'),
  )) {
    fail('must never push directly to master or dev from workflow shell scripts; branch delivery is mediated by localized-docs schedule')
  }

  // 6. Schedule step wiring: localized-docs schedule + localized-docs-validate.yml dispatch
  const validateInputsStep = step('schedule', 'Validate dispatch inputs')
  const validateInputsRun = run('schedule', 'Validate dispatch inputs')
  if (!validateInputsStep ||
      !validateInputsRun.includes('^[a-z0-9]+(-[a-z0-9]+)*$') ||
      !validateInputsRun.includes('"$INPUT_PROVIDER" == fake || "$INPUT_PROVIDER" == openai')) {
    fail('must validate page slug and provider inputs before execution')
  }

  const scanStep = step('schedule', 'Scan localized zh-CN Guides and maintain rolling PRs')
  const scanRun = run('schedule', 'Scan localized zh-CN Guides and maintain rolling PRs')
  if (!scanStep ||
      scanStep.id !== 'scan' ||
      scanStep['continue-on-error'] === true ||
      scanStep.env?.ZDOC_DRAFT_LLM_BASE_URL !== "${{ vars.ZDOC_DRAFT_LLM_BASE_URL || vars.TRANSLATION_AGENT_BASE_URL || '' }}" ||
      scanStep.env?.ZDOC_DRAFT_LLM_MODEL !== "${{ vars.ZDOC_DRAFT_LLM_MODEL || vars.TRANSLATION_AGENT_MODEL || '' }}" ||
      scanStep.env?.ZDOC_DRAFT_LLM_API_KEY !== "${{ secrets.ZDOC_DRAFT_LLM_API_KEY || secrets.TRANSLATION_AGENT_API_KEY || '' }}" ||
      scanStep.env?.OSS_ACCESS_KEY_ID !== undefined ||
      scanStep.env?.OSS_ACCESS_KEY_SECRET !== undefined ||
      scanStep.env?.OSS_SESSION_TOKEN !== undefined ||
      scanStep.env?.OSS_REGION !== "${{ vars.OSS_REGION || '' }}" ||
      scanStep.env?.OSS_BUCKET !== "${{ vars.OSS_BUCKET || '' }}" ||
      scanStep.env?.OSS_ENDPOINT !== "${{ vars.OSS_ENDPOINT || '' }}" ||
      scanStep.env?.ZH_CN_IMAGE_BED_URL !== "${{ vars.ZH_CN_IMAGE_BED_URL || '' }}" ||
      !scanRun.includes('localized-docs schedule') ||
      !scanRun.includes('--root localized-docs/zh-CN/guides') ||
      !scanRun.includes('--base-branch master') ||
      !scanRun.includes('--manual-state-file "$manual_state_file"') ||
      !scanRun.includes('--validation-workflow localized-docs-validate.yml') ||
      scanRun.includes('--no-dispatch-validate')) {
    fail('must invoke localized-docs schedule targeting master with credential fallbacks, Aliyun OSS mirroring env, manual dedup state, and localized-docs-validate.yml dispatch enabled')
  }

  const incompleteStep = step('daily_digest', 'Fail incomplete scan after reporting')
  if (!/^\s*--scan-budget-minutes 80\s*$/m.test(scanRun) ||
      !scanRun.includes('timeout --kill-after=30s 90m pnpm docs-tooling "${args[@]}" || scan_status=$?') ||
      !scanRun.includes('scan-progress.json') ||
      jobs.schedule?.outputs?.incomplete !== "${{ steps.scan.outputs.incomplete }}" ||
      incompleteStep?.['continue-on-error'] === true ||
      incompleteStep?.if !== "${{ needs.schedule.outputs.incomplete == 'true' }}" ||
      !run('daily_digest', 'Fail incomplete scan after reporting').includes('exit 1')) {
    fail('must bound the scan and report incomplete progress before failing')
  }

  const digestSerialized = JSON.stringify(jobs.daily_digest || {})
  if (/\bZDOC_DRAFT_LLM_API_KEY\b|\bTRANSLATION_AGENT_API_KEY\b|\bOSS_ACCESS_KEY_ID\b|\bOSS_ACCESS_KEY_SECRET\b/.test(digestSerialized)) {
    fail('must isolate draft LLM and Aliyun OSS secrets out of the daily_digest job')
  }

  // 7. Feishu kill switch & secret isolation (only best-effort report-card steps in daily_digest)
  const killSwitchExpr = "${{ vars.FEISHU_NOTIFICATIONS_DISABLED || '' }}"
  if (workflow.env?.FEISHU_NOTIFICATIONS_DISABLED !== killSwitchExpr) {
    fail('must honor FEISHU_NOTIFICATIONS_DISABLED kill switch at workflow env')
  }

  const digestCardSteps = [
    'Create daily zh-CN Guides digest card',
    'Attach daily zh-CN Guides digest note',
    'Finish daily zh-CN Guides digest card',
  ]
  const scheduleSerialized = JSON.stringify(jobs.schedule || {})
  if (/\bAPP_ID\b|\bAPP_SECRET\b|\bFEISHU_HOST\b|report-card/.test(scheduleSerialized)) {
    fail('must isolate Feishu secrets and report-card calls out of the schedule job')
  }
  const digestJob = jobs.daily_digest
  if (digestJob?.needs !== 'schedule' ||
      digestJob?.if !== "${{ needs.schedule.result == 'success' && needs.schedule.outputs.should_notify == 'true' && needs.schedule.outputs.dry_run != 'true' }}") {
    fail('daily_digest must run only after a successful non-dry-run schedule job with should_notify == true')
  }
  const digestNoteRun = run('daily_digest', 'Attach daily zh-CN Guides digest note')
  if (!digestNoteRun.includes('--file tmp/zh-guides-schedule/digest-note.md')) {
    fail('daily digest note must use repository-relative path tmp/zh-guides-schedule/digest-note.md')
  }
  for (const [jobName, job] of Object.entries(jobs)) {
    for (const item of job.steps || []) {
      const serialized = JSON.stringify(item)
      const touchesFeishuSecrets = /\bAPP_ID\b|\bAPP_SECRET\b/.test(serialized)
      if (touchesFeishuSecrets && (jobName !== 'daily_digest' || !digestCardSteps.includes(item.name))) {
        fail('only best-effort report-card steps in daily_digest may receive Feishu secrets')
      }
    }
  }
  for (const name of digestCardSteps) {
    const item = step('daily_digest', name)
    if (!item ||
        item['continue-on-error'] !== true ||
        item.env?.FEISHU_NOTIFICATIONS_DISABLED !== killSwitchExpr ||
        !/pnpm docs-tooling report-card (?:create|note|finish)/.test(item.run || '')) {
      fail('every daily digest report-card step must be best-effort and honor FEISHU_NOTIFICATIONS_DISABLED')
    }
  }
}

/** Manual-layout update/promote lane (design 10 WP12/WP13 + CA-WP0c): discovers
 *  every registered manual-layout group on schedule (or validates one explicit group
 *  on dispatch), fans out independently per group with fail-fast: false, enforces
 *  single-flight open-PR gating inside each per-group concurrency lock, and delivers
 *  at most one candidate PR per group through a PAT without touching master or dev.
 *  Publish-surface safety: a removal that would retire a live route blocks the lane
 *  before staging and files a per-group adjudication issue (updated in place while
 *  the block persists, closed once a later run classifies as anything else),
 *  additions ride behind exclude entries plus deferred ledger entries,
 *  and the model stage drafts advisory proposals only — humans decide. */
function validateSharedDocsManualUpdateWorkflow(workflow, source, file, errors) {
  const fail = message => errors.push(`${file}: shared-docs manual lane ${message}`)
  const jobs = workflow.jobs || {}
  const stepsOf = job => jobs[job]?.steps || []
  const step = (job, name) => stepsOf(job).find(item => item.name === name)
  const run = (job, name) => String(step(job, name)?.run || '')
  const modeFallback = "${{ inputs.mode || 'update' }}"
  const baseFallback = "${{ inputs.base_ref || 'master' }}"
  const proceedGuard = "steps.single_flight.outputs.proceed == 'true'"
  if (JSON.stringify(Object.keys(workflow.on || {}).sort()) !== JSON.stringify(['schedule', 'workflow_dispatch'])) {
    fail('must keep the scheduled update and dispatch-only lane triggers')
  }
  const dispatch = workflow.on?.workflow_dispatch?.inputs || {}
  if (JSON.stringify(Object.keys(dispatch).sort()) !== JSON.stringify(['base_ref', 'draft_pr', 'group', 'mode', 'stage_cloud_patches']) ||
      dispatch.mode?.default !== 'update' || dispatch.group?.default !== 'node' || dispatch.base_ref?.default !== 'master' ||
      dispatch.draft_pr?.default !== 'true' || dispatch.stage_cloud_patches?.default !== 'true') {
    fail('must keep the default update/node/master/draft dispatch inputs with cloud-patch staging on')
  }
  const expectedWorkflowConcurrency = "shared-docs-manual-update-${{ github.event_name == 'workflow_dispatch' && format('dispatch-{0}', inputs.group) || 'schedule' }}"
  if (workflow.concurrency?.group !== expectedWorkflowConcurrency ||
      workflow.concurrency?.['cancel-in-progress'] !== false || workflow.concurrency?.queue !== undefined) {
    fail('must serialize schedule runs and per-group dispatches without the production queue')
  }
  if (JSON.stringify(workflow.permissions) !== JSON.stringify({contents: 'write', 'pull-requests': 'write', actions: 'write'}) ||
      JSON.stringify(Object.keys(jobs)) !== JSON.stringify(['discover', 'lane']) ||
      JSON.stringify(jobs.discover?.permissions) !== JSON.stringify({contents: 'read'}) ||
      JSON.stringify(jobs.lane?.permissions) !== JSON.stringify({contents: 'write', 'pull-requests': 'write', issues: 'write', actions: 'write'}) ||
      jobs.discover?.outputs?.groups !== '${{ steps.groups.outputs.groups }}' ||
      jobs.lane?.needs !== 'discover') {
    fail('discover must stay read-only, lane must carry the built-in-token delivery ceiling, and lane must be wired to discover outputs')
  }
  if (jobs.lane?.strategy?.['fail-fast'] !== false ||
      jobs.lane?.strategy?.matrix?.group !== '${{ fromJSON(needs.discover.outputs.groups) }}') {
    fail('lane must fan out across discovered groups with fail-fast: false')
  }
  if (jobs.lane?.concurrency?.group !== 'shared-docs-group-${{ matrix.group }}' ||
      jobs.lane?.concurrency?.['cancel-in-progress'] !== false || jobs.lane?.concurrency?.queue !== undefined) {
    fail('lane must serialize per matrix group on the unified shared-docs-group lock without cancellation or the production queue')
  }
  const discoverEnv = jobs.discover?.env || {}
  if (discoverEnv.EVENT_NAME !== '${{ github.event_name }}' || discoverEnv.MODE !== modeFallback ||
      discoverEnv.GROUP !== "${{ inputs.group || '' }}" || discoverEnv.BASE_REF !== baseFallback) {
    fail('discover identity must bind event name, mode, optional dispatch group and master base')
  }
  const discoverCheckout = step('discover', 'Check out pinned master for group discovery')
  if (discoverCheckout?.with?.ref !== '${{ github.sha }}' || discoverCheckout?.with?.['persist-credentials'] !== false) {
    fail('discover must check out the pinned master without credential persistence')
  }
  const discoverGuard = run('discover', 'Validate the dispatch inputs before discovery')
  if (!discoverGuard.includes("test -f \"shared-docs/$GROUP/manual.yaml\"") || !discoverGuard.includes("== master") ||
      !discoverGuard.includes('^[a-z0-9]+(-[a-z0-9]+)*$') || !discoverGuard.includes('== update || "$MODE" == promote')) {
    fail('discover must require a manual-layout group on dispatch, a slug group, master base and a known mode')
  }
  const discoverGroupsStep = step('discover', 'Discover manual-layout groups')
  const discoverGroupsRun = run('discover', 'Discover manual-layout groups')
  if (discoverGroupsStep?.id !== 'groups' ||
      !discoverGroupsRun.includes('node scripts/docs-workflow/discover-manual-groups.js --group "$GROUP"') ||
      !/node scripts\/docs-workflow\/discover-manual-groups\.js(?:\s*\)|\s*$)/m.test(discoverGroupsRun) ||
      !discoverGroupsRun.includes('jq -ce ') ||
      !discoverGroupsRun.includes('groups=%s')) {
    fail('discover must invoke discover-manual-groups.js in passthrough mode on dispatch and full discovery mode on schedule')
  }
  const laneEnv = jobs.lane?.env || {}
  if (laneEnv.GH_TOKEN !== undefined || laneEnv.MODE !== modeFallback ||
      laneEnv.GROUP !== '${{ matrix.group }}' || laneEnv.BASE_REF !== baseFallback) {
    fail('lane identity must bind matrix.group with update/master defaults and keep GH_TOKEN out of job-level env')
  }
  const guard = run('lane', 'Validate the dispatch inputs before any upstream access')
  if (!guard.includes("test -f \"shared-docs/$GROUP/manual.yaml\"") || !guard.includes("== master") ||
      !guard.includes('^[a-z0-9]+(-[a-z0-9]+)*$') || !guard.includes('== update || "$MODE" == promote')) {
    fail('the lane gate must require a manual-layout group, a slug group, master base and a known mode')
  }
  const flightStep = step('lane', 'Gate the single-flight lane per group')
  const flight = run('lane', 'Gate the single-flight lane per group')
  if (flightStep?.id !== 'single_flight' || flightStep?.env?.GH_TOKEN !== '${{ github.token }}' ||
      !flight.includes('--state open --limit 500 --json headRefName') ||
      !flight.includes('grep -E "^shared-docs-(update|promote)/${GROUP}-[0-9a-f]{7,40}$"') ||
      !flight.includes("echo 'proceed=false' >> \"$GITHUB_OUTPUT\"")) {
    fail('the single-flight gate must run per group with step-scoped github.token and match open candidate branches across both modes')
  }
  const gatedSteps = [
    'Install pnpm',
    'Set up Node.js',
    'Install tooling',
    'Read public source configuration',
    'Clone complete tracking history',
    'Check out read-only upstream dev snapshot',
    'Prepare the lane candidate',
    'Audit cloud-parameter coverage',
    'Classify the lane result',
  ]
  if (gatedSteps.some(name => step('lane', name)?.if !== proceedGuard)) {
    fail('every lane work step must stay gated behind the per-group single-flight check')
  }
  const checkouts = Object.values(jobs).flatMap(job => job.steps || []).filter(item => String(item.uses || '').startsWith('actions/checkout@'))
  if (checkouts.some(item => item.uses !== 'actions/checkout@v5' || item.with?.['persist-credentials'] !== false)) {
    fail('every checkout must disable credential persistence')
  }
  if (step('lane', 'Check out the lane base')?.with?.ref !== baseFallback) {
    fail('the lane base must come from the validated dispatch input')
  }
  const devCheckout = step('lane', 'Check out read-only upstream dev snapshot')
  if (devCheckout?.with?.repository !== 'zilliztech/zdoc' || devCheckout?.with?.ref !== 'refs/heads/dev' ||
      !String(devCheckout?.with?.['sparse-checkout'] || '').includes('/content/en/reference/')) {
    fail('the dev snapshot must be read-only and sparse to the reference content root')
  }
  const candidate = run('lane', 'Prepare the lane candidate')
  if (!candidate.includes('pnpm docs-tooling shared-docs "$MODE" --shared-docs "shared-docs/$GROUP" --repo "$RUNNER_TEMP/upstream/$GROUP"') ||
      !candidate.includes('--dev .shared-docs-dev --out "$out"')) {
    fail('the lane must run the dual-layout update/promote command against the audited clone')
  }
  if (!candidate.includes('printf \'%s\\n\' "candidate_out=$out" >> "$GITHUB_OUTPUT"') ||
      !candidate.includes('[ "$status" != 0 ] && [ "$status" != 3 ]')) {
    fail('the candidate step must always emit the output directory and pass the blocked exit code through to classify')
  }
  const auditStep = step('lane', 'Audit cloud-parameter coverage')
  const auditRun = run('lane', 'Audit cloud-parameter coverage')
  if (auditStep?.if !== proceedGuard) {
    fail('the coverage audit must stay gated behind the per-group single-flight check')
  }
  if (!auditRun.includes('shared-docs-cloud-param-audit.js') || !auditRun.includes('--prose-only') ||
      !auditRun.includes('--upstream-repo "$RUNNER_TEMP/upstream/$GROUP"') ||
      !auditRun.includes('--out "$out/cloud-param-audit"') ||
      !auditRun.includes('::warning::the prose-only cloud-param audit failed')) {
    fail('the coverage audit must run prose-only against the audited clone and warn-and-continue on failure')
  }
  const classify = run('lane', 'Classify the lane result')
  if (!classify.includes("jq -e '.blocked == true'") || !classify.includes("echo 'result=blocked'") ||
      !classify.includes("echo 'result=up-to-date'") || !classify.includes("jq -e '.noop == true'") ||
      !classify.includes("echo 'result=no-op'") || !classify.includes("echo 'result=candidate'")) {
    fail('the lane must classify blocked, up-to-date, no-op and candidate outcomes from the authenticated report')
  }
  const blocked = run('lane', 'Report the blocked surface')
  if (step('lane', 'Report the blocked surface')?.if !== `${proceedGuard} && steps.classify.outputs.result == 'blocked'` ||
      !blocked.includes("jq -r '.removedPublished[]'") || !blocked.includes('exit 1')) {
    fail('a blocked surface must fail the lane without staging anything and list the retired-live-route removals')
  }
  const decideStep = step('lane', 'Draft the advisory proposals')
  const decide = run('lane', 'Draft the advisory proposals')
  if (decideStep?.if !== `${proceedGuard} && steps.classify.outputs.result == 'candidate' && env.MODE == 'update'`) {
    fail('the advisory stage must run only for update-mode candidates: the promote report carries no surface counts')
  }
  const decideEnv = decideStep?.env || {}
  if (decideEnv.AGENTIC_PROVIDER_API_KEY !== '${{ secrets.AGENTIC_PROVIDER_API_KEY || secrets.DEEPSEEK_API_KEY }}' ||
      decideEnv.REST_UPSTREAM_AGENT_MODEL !== '${{ vars.REST_UPSTREAM_AGENT_MODEL || vars.AGENTIC_TRANSLATION_MODEL }}' ||
      decideEnv.REST_UPSTREAM_AGENT_BASE_URL !== '${{ vars.REST_UPSTREAM_AGENT_BASE_URL || vars.AGENTIC_BASE_URL || vars.DEEPSEEK_BASE_URL }}') {
    fail('the advisory stage must use the same provisioned gateway chain as the REST refresh')
  }
  if (!decide.includes("jq -r '.counts.addedPending'") || !decide.includes('shared-docs-manual-decide.js') ||
      !decide.includes('--api-key-env AGENTIC_PROVIDER_API_KEY') ||
      !decide.includes('test -n "$REST_UPSTREAM_AGENT_MODEL"') || !decide.includes('test -n "$REST_UPSTREAM_AGENT_BASE_URL"')) {
    fail('the advisory stage must skip zero-pending runs, preflight the wiring vars and run the gated decide script')
  }
  const merge = run('lane', 'Merge the advisory proposals')
  if (step('lane', 'Merge the advisory proposals')?.if !== `${proceedGuard} && steps.classify.outputs.result == 'candidate'` ||
      !merge.includes('shared-docs-manual-merge-proposals.js') || !merge.includes('[ -f "$out/proposals.jsonl" ]')) {
    fail('proposal landing must be deterministic and absent when the advisory stage drafted nothing')
  }
  const cloudStep = step('lane', 'Draft cloud-content proposals')
  const cloud = run('lane', 'Draft cloud-content proposals')
  if (cloudStep?.if !== `${proceedGuard} && steps.classify.outputs.result == 'candidate' && env.MODE == 'update'`) {
    fail('the cloud-content stage must run only for update-mode candidates')
  }
  const cloudEnv = cloudStep?.env || {}
  if (cloudEnv.AGENTIC_PROVIDER_API_KEY !== decideEnv.AGENTIC_PROVIDER_API_KEY ||
      cloudEnv.REST_UPSTREAM_AGENT_MODEL !== decideEnv.REST_UPSTREAM_AGENT_MODEL ||
      cloudEnv.REST_UPSTREAM_AGENT_BASE_URL !== decideEnv.REST_UPSTREAM_AGENT_BASE_URL) {
    fail('the cloud-content stage must use the same provisioned gateway chain as the advisory stage')
  }
  if (!cloud.includes('shared-docs-manual-cloud-propose.js') || !cloud.includes('--lane-report "$out/report.json"') ||
      !cloud.includes('--report-out "$out/cloud-propose-report.json"') ||
      !cloud.includes('--api-key-env AGENTIC_PROVIDER_API_KEY') ||
      !cloud.includes('test -n "$REST_UPSTREAM_AGENT_MODEL"') || !cloud.includes('test -n "$REST_UPSTREAM_AGENT_BASE_URL"')) {
    fail('the cloud-content stage must preflight its wiring vars and run the degrade-safe propose script')
  }
  if (!cloud.includes('--audit-dir "$out/cloud-param-audit"')) {
    fail('the cloud-content stage must pass the prose-only audit output directory through --audit-dir')
  }
  if (cloud.includes('addedPending')) {
    fail('the cloud-content stage must not inherit the advisory pending-additions gate: it reviews changed pages')
  }
  const stageCloudStep = step('lane', 'Stage the validated cloud fragments')
  const stageCloud = run('lane', 'Stage the validated cloud fragments')
  if (stageCloudStep?.if !== `${proceedGuard} && steps.apply.outputs.result == 'staged' && env.MODE == 'update'`) {
    fail('the cloud fragment staging gate must run only after a staged update candidate')
  }
  if (!stageCloud.includes('shared-docs-manual-stage-cloud-patches.js') ||
      !stageCloud.includes('[ -f "$out/cloud-proposals.json" ]') ||
      !stageCloud.includes('--shared-docs "shared-docs/$GROUP"') ||
      !stageCloud.includes('--dev .shared-docs-dev') || !stageCloud.includes('args+=(--stage)') ||
      !stageCloud.includes('[ "$STAGE_CLOUD_PATCHES" = true ]')) {
    fail('the staging gate must stay off by default and treat an absent proposal artifact as a clean skip')
  }
  const laneStepNames = stepsOf('lane').map(item => item.name)
  const position = name => laneStepNames.indexOf(name)
  if (position('Gate the single-flight lane per group') > position('Install pnpm') ||
      position('Prepare the lane candidate') > position('Audit cloud-parameter coverage') ||
      position('Audit cloud-parameter coverage') > position('Classify the lane result') ||
      position('Draft the advisory proposals') > position('Draft cloud-content proposals') ||
      position('Draft cloud-content proposals') > position('Merge the advisory proposals') ||
      position('Merge the advisory proposals') > position('Apply the candidate to the group') ||
      position('Apply the candidate to the group') > position('Stage the validated cloud fragments') ||
      position('Stage the validated cloud fragments') > position('Deliver the candidate as a PR') ||
      position('Deliver the candidate as a PR') > position('Draft advisory proposals for revived additions') ||
      position('Draft advisory proposals for revived additions') > position('Merge the revived advisory proposals') ||
      position('Merge the revived advisory proposals') > position('Revive deferred pending additions') ||
      position('Revive deferred pending additions') > position('Deliver the deferred-addition revival as a PR')) {
    fail('single-flight gating must precede install, proposals must be drafted and merged before the candidate is applied, cloud fragments must stage before delivery, and the revival pass must sit between the candidate delivery and the lane summary')
  }
  const applyStep = step('lane', 'Apply the candidate to the group')
  const apply = run('lane', 'Apply the candidate to the group')
  if (applyStep?.if !== `${proceedGuard} && steps.classify.outputs.result == 'candidate'` ||
      !apply.includes('grep -Eq "^next: [0-9a-f]{40}$"') || !apply.includes('grep -Eq "^current: [0-9a-f]{40}$"') ||
      !apply.includes('git add -- ') || /git add -A|git add \./.test(apply)) {
    fail('candidate application must stay single-flight gated, authenticate the lock identity and stage explicit paths only')
  }
  if (!apply.includes('if [ -f "$out/manual.yaml" ]') || !apply.includes('if [ -f "$out/ledger.json" ]') ||
      !apply.includes('staged_paths=') || !apply.includes('git add -- "${staged_paths[@]}"')) {
    fail('the update candidate must land the exclusion pairing and the decision ledger atomically with the lock')
  }
  const deliverStep = step('lane', 'Deliver the candidate as a PR')
  const deliver = run('lane', 'Deliver the candidate as a PR')
  if (deliverStep?.if !== `${proceedGuard} && steps.apply.outputs.result == 'staged'` ||
      deliverStep?.env?.GITHUB_TOKEN !== '${{ github.token }}' ||
      deliverStep?.env?.GH_TOKEN !== '${{ github.token }}') {
    fail('delivery must stay single-flight gated and deliver through the step-scoped built-in GITHUB_TOKEN')
  }
  if (/secrets\./.test(deliver) ||
      !deliver.includes('git push "$push_url" "HEAD:refs/heads/$branch"') ||
      /--force|credential\.helper|remote set-url/.test(deliver) ||
      !deliver.includes('gh pr create \\') ||
      !deliver.includes("--repo \"$GITHUB_REPOSITORY\" --base \"$BASE_REF\" --head \"$branch\"") ||
      !deliver.includes('--body-file')) {
    fail('delivery must push its candidate branch non-forcefully and open its PR as github-actions[bot] through the built-in token')
  }
  // PR-12: the lane has exactly two pushers — the update candidate and the deferred-addition
  // revival — and both must keep the same non-forceful, built-in-token delivery contract.
  const pushers = stepsOf('lane').filter(item => /\bgit push\b/.test(item.run || ''))
  const deliverRevivalStep = step('lane', 'Deliver the deferred-addition revival as a PR')
  const deliverRevival = run('lane', 'Deliver the deferred-addition revival as a PR')
  if (pushers.length !== 2 ||
      pushers.some(item => /--force|credential\.helper|remote set-url/.test(String(item.run || ''))) ||
      pushers.some(item => !String(item.run || '').includes('git push "$push_url" "HEAD:refs/heads/$branch"'))) {
    fail('the lane must keep exactly the candidate and revival delivery pushers, both non-forceful on their deterministic branch')
  }
  if (!deliver.includes('dispatch-pr-validation.js') || !deliver.includes('--execute') ||
      !deliver.includes('gh workflow run localized-docs-validate.yml')) {
    fail('delivery must dispatch the bot-PR validation chain (site-validation, shared-docs-validate, localized-docs-validate)')
  }
  if (!deliver.includes('Zero-auto-adoption pairing') || !deliver.includes('Advisory stage degraded') ||
      !deliver.includes("jq -r '.summary.degraded'")) {
    fail('the candidate PR body must surface the pairing and any advisory degradation loudly')
  }
  if (!deliver.includes('pr_body_budget=60000') || !deliver.includes('append_pr_section "$CANDIDATE_OUT/cloud-proposals.md"') ||
      !deliver.includes('append_pr_section "$CANDIDATE_OUT/cloud-patch-staging.md"') || !deliver.includes('PR body truncated')) {
    fail('the candidate PR body must append the cloud-content sections under the PR-body budget with a truncation notice')
  }
  // PR-12: the deferred-addition revival pass. It runs only when the group produced no update
  // candidate (up-to-date or no-op), feeds the snapshot-only staging gate with the group's
  // current ledger and the up-to-date lane report, and never stages a fragment or a lock.
  const revivalGuard = `${proceedGuard} && env.MODE == 'update' && (steps.classify.outputs.result == 'up-to-date' || steps.classify.outputs.result == 'no-op')`
  const revivalDecideStep = step('lane', 'Draft advisory proposals for revived additions')
  const revivalMergeStep = step('lane', 'Merge the revived advisory proposals')
  const revivalDecide = run('lane', 'Draft advisory proposals for revived additions')
  const revivalMerge = run('lane', 'Merge the revived advisory proposals')
  if (revivalDecideStep?.if !== revivalGuard ||
      revivalDecideStep?.env?.AGENTIC_PROVIDER_API_KEY !== '${{ secrets.AGENTIC_PROVIDER_API_KEY || secrets.DEEPSEEK_API_KEY }}' ||
      revivalDecideStep?.env?.REST_UPSTREAM_AGENT_MODEL !== '${{ vars.REST_UPSTREAM_AGENT_MODEL || vars.AGENTIC_TRANSLATION_MODEL }}' ||
      revivalDecideStep?.env?.REST_UPSTREAM_AGENT_BASE_URL !== '${{ vars.REST_UPSTREAM_AGENT_BASE_URL || vars.AGENTIC_BASE_URL || vars.DEEPSEEK_BASE_URL }}' ||
      !revivalDecide.includes('shared-docs-manual-revival-decide.js') ||
      !revivalDecide.includes('--api-key-env AGENTIC_PROVIDER_API_KEY') ||
      !revivalDecide.includes('--lane-report "$out/report.json"') ||
      revivalMergeStep?.if !== revivalGuard ||
      !revivalMerge.includes('shared-docs-manual-merge-proposals.js') ||
      !revivalMerge.includes('--ledger "$out/revival-ledger.json"')) {
    fail('the revival advisory must use the provisioned D6 gateway fallback chain, draft from the group ledger and merge into a candidate-only ledger')
  }
  const reviveStep = step('lane', 'Revive deferred pending additions')
  const revive = run('lane', 'Revive deferred pending additions')
  if (reviveStep?.id !== 'revive' || reviveStep?.if !== revivalGuard ||
      !revive.includes('shared-docs-manual-stage-cloud-patches.js') ||
      !revive.includes('[ -f "$ledger" ] || ledger="shared-docs/$GROUP/ledger.json"') ||
      !revive.includes('--ledger "$ledger"') ||
      !revive.includes('--lane-report "$out/report.json"') ||
      !revive.includes('--pr-head "$(git rev-parse HEAD)"') ||
      !revive.includes('--candidate') ||
      revive.includes('--stage') ||
      !revive.includes(`echo 'deliver=false' >> "$GITHUB_OUTPUT"`) ||
      !revive.includes('.adjudication.manual_items // 0') ||
      !revive.includes(`jq -e '.schema_version == 1 and (.entries | type == "array")'`) ||
      /\bgit (?:push|commit|add)\b/.test(revive)) {
    fail('the deferred revival must run the snapshot-only staging gate against the group ledger on an up-to-date/no-op run and gate delivery on the surviving manual items')
  }
  const revivalDeliveryGuard = `${proceedGuard} && env.MODE == 'update' && steps.revive.outputs.deliver == 'true'`
  if (deliverRevivalStep?.id !== 'deliver_revival' || deliverRevivalStep?.if !== revivalDeliveryGuard ||
      deliverRevivalStep?.env?.GITHUB_TOKEN !== '${{ github.token }}' ||
      deliverRevivalStep?.env?.GH_TOKEN !== '${{ github.token }}' ||
      /secrets\./.test(deliverRevival) ||
      !deliverRevival.includes('gh pr create \\') ||
      !deliverRevival.includes('--body-file') ||
      !deliverRevival.includes('delivery.js rearm') ||
      deliverRevival.indexOf('delivery.js rearm') > deliverRevival.indexOf('git push') ||
      !deliverRevival.includes("--repo \"$GITHUB_REPOSITORY\" --base \"$BASE_REF\" --head \"$branch\"") ||
      !deliverRevival.includes('--label \'awaiting-adjudication\'') ||
      !deliverRevival.includes('dispatch-pr-validation.js') || !deliverRevival.includes('--execute') ||
      !deliverRevival.includes('gh workflow run localized-docs-validate.yml') ||
      !deliverRevival.includes('cloud-proposals-adjudication.json')) {
    fail('the revival delivery must mirror the candidate delivery: built-in token, shared rearm before its push, the bot-authored PR and the explicit bot-PR validation dispatch')
  }
  const summary = run('lane', 'Summarize the lane outcome')
  if (!summary.includes('[ "$CLASSIFY_RESULT" = blocked ]') || !summary.includes('[ "$CLASSIFY_RESULT" = no-op ]') ||
      !summary.includes('$DELIVERED_REVIVAL')) {
    fail('the lane summary must report the blocked outcome and point at the adjudication recipe, explain the zero-diff no-op outcome, and say when a revival candidate was delivered')
  }
  const retainStep = step('lane', 'Retain the lane evidence')
  if (retainStep?.if !== `always() && ${proceedGuard}` ||
      !String(retainStep?.with?.name || '').includes('${{ matrix.group }}')) {
    fail('lane evidence must be retained per matrix group even when the lane fails')
  }
}

const PERMISSION_LEVELS = Object.freeze({ none: 0, read: 1, write: 2 })

/**
 * A called workflow's `GITHUB_TOKEN` can only be reduced by its caller, never elevated. When a
 * called job asks for a permission the caller job does not grant, GitHub rejects the whole run
 * at startup before a single job starts ("requesting 'pull-requests: read', but is only allowed
 * 'pull-requests: none'"), which is invisible in normal CI because such workflows are usually
 * dispatch-only. Check every local `uses:` call against the permissions its callee requests,
 * treating the calling job's `permissions` (falling back to the workflow's) as the ceiling.
 */
function reusableCallPermissionErrors(directory, files) {
  const errors = []
  const load = file => {
    try {
      return yaml.load(fs.readFileSync(path.join(directory, file), 'utf8'))
    } catch {
      return undefined
    }
  }
  for (const file of files) {
    const workflow = load(file)
    for (const [jobName, job] of Object.entries(workflow?.jobs ?? {})) {
      if (typeof job?.uses !== 'string') continue
      const local = /^\.\/\.github\/workflows\/(.+?)(?:@.*)?$/.exec(job.uses)
      if (!local) continue
      const calledFile = local[1]
      const called = load(calledFile)
      if (called === undefined) {
        errors.push(`${file}: job ${jobName} calls ${calledFile}, which is not a readable local reusable workflow`)
        continue
      }
      const requested = new Map()
      for (const calledJob of Object.values(called.jobs ?? {})) {
        for (const [permission, level] of Object.entries(calledJob?.permissions ?? called.permissions ?? {})) {
          requested.set(permission, Math.max(requested.get(permission) ?? 0, PERMISSION_LEVELS[level] ?? 0))
        }
      }
      const granted = job.permissions ?? workflow.permissions ?? {}
      for (const [permission, level] of requested) {
        if ((PERMISSION_LEVELS[granted[permission]] ?? 0) >= level) continue
        const wanted = level >= PERMISSION_LEVELS.write ? 'write' : 'read'
        errors.push(`${file}: job ${jobName} calls ${calledFile}, which requests ${permission}: ${wanted}, but the caller job grants ${permission}: ${granted[permission] ?? 'none'}; a reusable workflow can only reduce its caller's token permissions`)
      }
    }
  }
  return errors
}

/**
 * `actions/setup-node@v5` enables package-manager caching by default and probes the package
 * manager before any step runs. This repository declares pnpm in `package.json`, so a job that
 * sets up Node without `pnpm/action-setup` before it dies with "Unable to locate executable
 * file: pnpm" (CA-WP7 live-fire, 2026-12-05). A job either installs pnpm first or opts out of
 * the cache explicitly.
 */
function setupNodePackageManagerErrors(directory, files) {
  const errors = []
  for (const file of files) {
    let workflow
    try {
      workflow = yaml.load(fs.readFileSync(path.join(directory, file), 'utf8'))
    } catch {
      continue
    }
    for (const [jobName, job] of Object.entries(workflow?.jobs ?? {})) {
      const steps = Array.isArray(job?.steps) ? job.steps : []
      const index = steps.findIndex(step => typeof step?.uses === 'string' && /^actions\/setup-node@/.test(step.uses))
      if (index < 0) continue
      const options = steps[index].with ?? {}
      if (options['package-manager-cache'] === false || options.cache === false || options.cache === '') continue
      const installed = steps.slice(0, index).some(step => typeof step?.uses === 'string' && /^pnpm\/action-setup@/.test(step.uses))
      if (!installed) {
        errors.push(`${file}: job ${jobName} runs actions/setup-node with package-manager caching but no pnpm/action-setup before it; setup-node v5 probes pnpm and fails with "Unable to locate executable file: pnpm"`)
      }
    }
  }
  return errors
}

function validateTocValidateWorkflow(workflow, source, file, errors) {
  const fail = message => errors.push(`${file}: toc ${message}`)
  const jobs = workflow.jobs || {}
  const stepsOf = job => jobs[job]?.steps || []
  const step = (job, name) => stepsOf(job).find(item => item.name === name)
  const run = (job, name) => String(step(job, name)?.run || '')
  const allSteps = Object.values(jobs).flatMap(job => job.steps || [])

  if (workflow.concurrency?.group !== 'toc-validate-${{ github.event.pull_request.number || inputs.pr_number }}-${{ github.event_name }}' ||
      workflow.concurrency?.['cancel-in-progress'] !== true ||
      workflow.concurrency?.queue !== undefined ||
      Object.values(jobs).some(job => job.concurrency !== undefined)) {
    fail('must use isolated per-PR and per-event concurrency without the production queue')
  }

  if (JSON.stringify(workflow.permissions) !== JSON.stringify({ contents: 'read' }) ||
      Object.keys(jobs).join(',') !== 'validate' ||
      jobs.validate?.permissions !== undefined ||
      /\bsecrets\s*[.[\])]|\btoJSON\s*\(\s*secrets\b|\bgithub\s*(?:\.\s*token|\[\s*['"]token['"]\s*\])|\bGH_TOKEN\b|\bGITHUB_TOKEN\b|git push|report-card/i.test(source)) {
    fail('must remain strictly read-only without secrets, tokens, or writers')
  }

  if (jobs.validate?.name !== 'toc-validate' ||
      jobs.validate?.if !== undefined ||
      jobs.validate?.['timeout-minutes'] !== 15) {
    fail('must define a single stable validate job with a 15-minute timeout')
  }

  const expectedTypes = ['opened', 'synchronize', 'reopened', 'ready_for_review']
  if (Object.keys(workflow.on || {}).sort().join(',') !== 'pull_request,workflow_dispatch' ||
      JSON.stringify(workflow.on?.pull_request?.branches) !== JSON.stringify(['master']) ||
      workflow.on?.pull_request?.paths !== undefined ||
      workflow.on?.pull_request?.['paths-ignore'] !== undefined ||
      JSON.stringify(workflow.on?.pull_request?.types) !== JSON.stringify(expectedTypes)) {
    fail('must target master without top-level pull_request paths filters (using in-job change detection for required-check safety) with workflow_dispatch')
  }

  const inputs = workflow.on?.workflow_dispatch?.inputs || {}
  if (['pr_number', 'source_sha', 'base_sha'].some(name => inputs[name]?.type !== 'string' || inputs[name]?.required !== true) ||
      inputs.request_id?.type !== 'string' || inputs.request_id?.required !== false ||
      workflow['run-name'] !== 'toc-validate ${{ inputs.request_id || github.event.pull_request.number || inputs.pr_number }}') {
    fail('dispatch must expose immutable identities and a discoverable request ID')
  }

  if (workflow.env?.GH_TOKEN !== undefined || /secrets\./.test(JSON.stringify(workflow.env || {})) ||
      Object.values(jobs).some(job => job.env?.GH_TOKEN !== undefined || /secrets\./.test(JSON.stringify(job.env || {}))) ||
      allSteps.some(item => /\$\{\{/.test(item.run || ''))) {
    fail('must isolate expressions in env rather than interpolating into shell run blocks')
  }

  const identityStep = step('validate', 'Validate immutable PR identities')
  const expectedIdentityEnv = {
    PR_NUMBER: '${{ github.event.pull_request.number || inputs.pr_number }}',
    SOURCE_SHA: '${{ github.event.pull_request.head.sha || inputs.source_sha }}',
    BASE_SHA: '${{ github.event.pull_request.base.sha || inputs.base_sha }}',
  }
  const identityRun = run('validate', 'Validate immutable PR identities')
  if (identityStep?.id !== 'identity' ||
      Object.entries(expectedIdentityEnv).some(([key, value]) => identityStep.env?.[key] !== value) ||
      !identityRun.includes('^[1-9][0-9]*$') ||
      !identityRun.includes('^[0-9a-f]{40}$') ||
      !identityRun.includes('test "$GITHUB_SHA" = "$SOURCE_SHA"')) {
    fail('must validate immutable PR/SHA identities and bind dispatch to github.sha')
  }

  const checkouts = allSteps.filter(item => String(item.uses || '').startsWith('actions/checkout@'))
  const headCheckout = step('validate', 'Check out exact PR head')
  const steps = stepsOf('validate')
  if (checkouts.length !== 1 ||
      headCheckout?.uses !== 'actions/checkout@v5' ||
      headCheckout?.with?.ref !== '${{ steps.identity.outputs.source_sha }}' ||
      headCheckout?.with?.['persist-credentials'] !== false ||
      steps.indexOf(headCheckout) <= steps.indexOf(identityStep)) {
    fail('must check out exact immutable PR head after identity validation with persist-credentials disabled')
  }

  const detectStep = step('validate', 'Detect TOC input changes')
  const detectRun = run('validate', 'Detect TOC input changes')
  const unchangedStep = step('validate', 'Report unchanged TOC inputs')
  const checkStep = step('validate', 'Validate TOC candidate')
  const checkRun = run('validate', 'Validate TOC candidate')
  if (detectStep?.id !== 'changes' ||
      detectStep?.env?.SOURCE_SHA !== '${{ steps.identity.outputs.source_sha }}' ||
      detectStep?.env?.BASE_SHA !== '${{ steps.identity.outputs.base_sha }}' ||
      !detectRun.includes('if [[ -f packages/docs-tooling/src/toc/adapters/detect-changes.cjs ]]; then') ||
      !detectRun.includes('node packages/docs-tooling/src/toc/adapters/detect-changes.cjs') ||
      !detectRun.includes("'merge-base', BASE_SHA, SOURCE_SHA") ||
      !detectRun.includes("'toc/'") ||
      !detectRun.includes("'packages/docs-tooling/src/toc/'") ||
      !detectRun.includes("'config/translation/ja-JP-sidebar-labels.json'") ||
      !detectRun.includes('comparison_base=${comparisonBase}') ||
      steps.indexOf(detectStep) <= steps.indexOf(headCheckout) ||
      steps.indexOf(detectStep) >= steps.indexOf(checkStep) ||
      unchangedStep?.if !== "steps.changes.outputs.changed != 'true'") {
    fail('must detect TOC input changes via detect-changes.cjs with inline fallback after checkout and short-circuit unchanged PRs cleanly')
  }

  const guardedNames = ['Install pnpm', 'Set up Node.js', 'Install tooling', 'Validate TOC candidate']
  if (guardedNames.some(name => step('validate', name)?.if !== "steps.changes.outputs.changed == 'true'")) {
    fail('must skip install and validation when TOC inputs are unchanged')
  }

  if (checkStep?.['continue-on-error'] === true ||
      checkStep?.env?.COMPARISON_BASE !== '${{ steps.changes.outputs.comparison_base }}' ||
      !checkRun.includes('pnpm exec vitest run packages/docs-tooling/src/toc --pool=forks --isolate --maxWorkers=1') ||
      !checkRun.includes('[[ -d toc/en/guides ]]') ||
      !checkRun.includes('[[ -d toc/zh-CN/guides ]]') ||
      !checkRun.includes('toc/ directory exists but neither toc/en/guides nor toc/zh-CN/guides was found') ||
      !/\bcontent\/en\/guides(?:\s|\\|$)/.test(checkRun) ||
      !/\bcontent\/en\/byoc(?:\s|\\|$)/.test(checkRun) ||
      !/\bcontent\/zh-CN\/guides(?:\s|\\|$)/.test(checkRun) ||
      !/\bcontent\/zh-CN\/byoc(?:\s|\\|$)/.test(checkRun) ||
      !checkRun.includes('pnpm docs-tooling toc validate') ||
      !checkRun.includes('-z "$unexpected_toc_entries"') ||
      !checkRun.includes('pnpm docs-tooling toc pr-diff') ||
      !checkRun.includes('--base-ref "$COMPARISON_BASE"') ||
      !checkRun.includes('--emit-github-annotations') ||
      !checkRun.includes('--summary-file "$GITHUB_STEP_SUMMARY"') ||
      !/--summary-file "\$GITHUB_STEP_SUMMARY"\s*\|\|\s*pr_diff_status=\$\?/.test(checkRun) ||
      !checkRun.includes('::warning title=TOC Production Publish Check unavailable::') ||
      !checkRun.includes('exit "$status"') ||
      !checkRun.includes('GITHUB_STEP_SUMMARY')) {
    fail('must fail-closed invoke toc Vitest suite and pnpm docs-tooling toc validate over full dev content roots with summary reporting')
  }
}

function validateCloudDocsValidateWorkflow(workflow, source, file, errors) {
  const fail = message => errors.push(`${file}: cloud-docs ${message}`)
  const jobs = workflow.jobs || {}
  const stepsOf = job => jobs[job]?.steps || []
  const step = (job, name) => stepsOf(job).find(item => item.name === name)
  const run = (job, name) => String(step(job, name)?.run || '')
  const allSteps = Object.values(jobs).flatMap(job => job.steps || [])

  if (workflow.concurrency?.group !== 'cloud-docs-validate-${{ github.event.pull_request.number || inputs.pr_number }}-${{ github.event.review.id || github.event_name }}' ||
      workflow.concurrency?.['cancel-in-progress'] !== true ||
      workflow.concurrency?.queue !== undefined ||
      Object.values(jobs).some(job => job.concurrency !== undefined)) {
    fail('must use isolated per-PR and per-event concurrency without the production queue')
  }

  if (JSON.stringify(workflow.permissions) !== JSON.stringify({ contents: 'read' }) ||
      Object.keys(jobs).join(',') !== 'validate' ||
      jobs.validate?.permissions !== undefined ||
      /\bsecrets\s*[.[\])]|\btoJSON\s*\(\s*secrets\b|\bgithub\s*(?:\.\s*token|\[\s*['"]token['"]\s*\])|\bGH_TOKEN\b|\bGITHUB_TOKEN\b|git push|report-card/i.test(source)) {
    fail('must remain strictly read-only without secrets, tokens, or writers')
  }

  if (!reviewAwareValidator(workflow, 'cloud-docs-validate') ||
      jobs.validate?.['timeout-minutes'] !== 30) {
    fail('must define a single stable validate job with a 30-minute timeout')
  }

  const expectedTypes = ['opened', 'synchronize', 'reopened', 'ready_for_review']
  if (Object.keys(workflow.on || {}).sort().join(',') !== 'pull_request,pull_request_review,workflow_dispatch' ||
      JSON.stringify(workflow.on?.pull_request?.branches) !== JSON.stringify(['master']) ||
      workflow.on?.pull_request?.paths !== undefined ||
      workflow.on?.pull_request?.['paths-ignore'] !== undefined ||
      JSON.stringify(workflow.on?.pull_request?.types) !== JSON.stringify(expectedTypes)) {
    fail('must target master without top-level pull_request paths filters (using in-job change detection for required-check safety) with workflow_dispatch')
  }

  const inputs = workflow.on?.workflow_dispatch?.inputs || {}
  if (['pr_number', 'source_sha', 'base_sha'].some(name => inputs[name]?.type !== 'string' || inputs[name]?.required !== true) ||
      inputs.request_id?.type !== 'string' || inputs.request_id?.required !== false ||
      workflow['run-name'] !== 'cloud-docs-validate ${{ inputs.request_id || github.event.pull_request.number || inputs.pr_number }}') {
    fail('dispatch must expose immutable identities and a discoverable request ID')
  }

  if (workflow.env?.GH_TOKEN !== undefined || /secrets\./.test(JSON.stringify(workflow.env || {})) ||
      Object.values(jobs).some(job => job.env?.GH_TOKEN !== undefined || /secrets\./.test(JSON.stringify(job.env || {}))) ||
      allSteps.some(item => /\$\{\{/.test(item.run || ''))) {
    fail('must isolate expressions in env rather than interpolating into shell run blocks')
  }

  const identityStep = step('validate', 'Validate immutable PR identities')
  const expectedIdentityEnv = {
    PR_NUMBER: '${{ github.event.pull_request.number || inputs.pr_number }}',
    SOURCE_SHA: '${{ github.event.pull_request.head.sha || inputs.source_sha }}',
    BASE_SHA: '${{ github.event.pull_request.base.sha || inputs.base_sha }}',
  }
  const identityRun = run('validate', 'Validate immutable PR identities')
  if (identityStep?.id !== 'identity' ||
      Object.entries(expectedIdentityEnv).some(([key, value]) => identityStep.env?.[key] !== value) ||
      !identityRun.includes('^[1-9][0-9]*$') ||
      !identityRun.includes('^[0-9a-f]{40}$') ||
      !identityRun.includes('test "$GITHUB_SHA" = "$SOURCE_SHA"')) {
    fail('must validate immutable PR/SHA identities and bind dispatch to github.sha')
  }

  const checkouts = allSteps.filter(item => String(item.uses || '').startsWith('actions/checkout@'))
  const headCheckout = step('validate', 'Check out exact PR head')
  const steps = stepsOf('validate')
  if (checkouts.length !== 1 ||
      headCheckout?.uses !== 'actions/checkout@v5' ||
      headCheckout?.with?.ref !== '${{ steps.identity.outputs.source_sha }}' ||
      headCheckout?.with?.['persist-credentials'] !== false ||
      steps.indexOf(headCheckout) <= steps.indexOf(identityStep)) {
    fail('must check out exact immutable PR head after identity validation with persist-credentials disabled')
  }

  const detectStep = step('validate', 'Detect cloud-docs input changes')
  const detectRun = run('validate', 'Detect cloud-docs input changes')
  const unchangedStep = step('validate', 'Report unchanged cloud-docs inputs')
  const checkStep = step('validate', 'Validate cloud-docs candidate')
  const checkRun = run('validate', 'Validate cloud-docs candidate')
  if (detectStep?.id !== 'changes' ||
      detectStep?.env?.SOURCE_SHA !== '${{ steps.identity.outputs.source_sha }}' ||
      detectStep?.env?.BASE_SHA !== '${{ steps.identity.outputs.base_sha }}' ||
      !detectRun.includes('node packages/docs-tooling/src/cloud-docs/adapters/detect-changes.cjs') ||
      steps.indexOf(detectStep) <= steps.indexOf(headCheckout) ||
      steps.indexOf(detectStep) >= steps.indexOf(checkStep) ||
      unchangedStep?.if !== "steps.changes.outputs.changed != 'true'") {
    fail('must detect cloud-docs input changes via detect-changes.cjs after checkout and short-circuit unchanged PRs cleanly')
  }

  const guardedNames = ['Install pnpm', 'Set up Node.js', 'Install tooling', 'Validate cloud-docs candidate']
  if (guardedNames.some(name => step('validate', name)?.if !== "steps.changes.outputs.changed == 'true'")) {
    fail('must skip install and validation when cloud-docs inputs are unchanged')
  }

  if (checkStep?.['continue-on-error'] === true ||
      !checkRun.includes('pnpm docs-tooling cloud-docs pr-check') ||
      !checkRun.includes('--base "$BASE_SHA"') ||
      !checkRun.includes('--head "$SOURCE_SHA"') ||
      !checkRun.includes('--root cloud-docs/guides') ||
      !checkRun.includes('--dev-root "$dev_site_root"') ||
      !checkRun.includes('git archive refs/remotes/origin/dev content/en/guides content/en/byoc content/en/reference') ||
      !checkRun.includes('--preview-out "$RUNNER_TEMP/cloud-docs-preview"') ||
      !checkRun.includes('exit "$status"') ||
      !checkRun.includes('GITHUB_STEP_SUMMARY')) {
    fail('must fail-closed invoke pnpm docs-tooling cloud-docs pr-check with base, head, root, dev-root from origin/dev, preview-out, and summary')
  }

  const uploadStep = step('validate', 'Upload dual-channel preview artifact')
  if (uploadStep?.uses !== 'actions/upload-artifact@v6' ||
      uploadStep?.if !== "${{ always() && steps.changes.outputs.changed == 'true' }}" ||
      uploadStep?.with?.path !== '${{ runner.temp }}/cloud-docs-preview' ||
      uploadStep?.with?.['retention-days'] !== 14) {
    fail('must upload read-only dual-channel preview artifact with 14-day retention')
  }
}

function validateCloudDocsImageOffloadPrepareWorkflow(workflow, source, file, errors) {
  const fail = message => errors.push(`${file}: cloud-docs image-offload prepare ${message}`)
  const jobs = workflow.jobs || {}
  const steps = jobs.prepare?.steps || []
  const step = name => steps.find(item => item.name === name)
  const run = name => String(step(name)?.run || '')

  if (Object.keys(workflow.on || {}).join(',') !== 'pull_request' ||
      JSON.stringify(workflow.on?.pull_request?.branches) !== JSON.stringify(['master']) ||
      JSON.stringify(workflow.on?.pull_request?.types) !== JSON.stringify(['opened', 'synchronize', 'reopened'])) {
    fail('must trigger only on pull_request targeting master (opened, synchronize, reopened)')
  }

  if (JSON.stringify(workflow.permissions) !== JSON.stringify({ contents: 'read' }) ||
      Object.keys(jobs).join(',') !== 'prepare' ||
      jobs.prepare?.permissions !== undefined) {
    fail('must remain strictly read-only with a single prepare job')
  }

  if (workflow.concurrency?.group !== 'cloud-docs-image-offload-prepare-${{ github.event.pull_request.number }}' ||
      workflow.concurrency?.['cancel-in-progress'] !== true ||
      workflow.concurrency?.queue !== undefined ||
      jobs.prepare?.concurrency !== undefined) {
    fail('must use isolated per-PR concurrency without the production queue')
  }

  if (/\bsecrets\s*[.[\])]|\btoJSON\s*\(\s*secrets\b|pnpm\s+install|pnpm\/action-setup|docs-tooling|detect-changes\.cjs|\bgit\s+push\b/i.test(source)) {
    fail('must never receive secrets, install dependencies, or execute PR-branch scripts')
  }

  if (steps.some(item => /\$\{\{/.test(item.run || ''))) {
    fail('must pass GitHub expressions through step env rather than interpolating into shell run blocks')
  }

  const headCheckout = step('Check out exact PR head')
  if (headCheckout?.uses !== 'actions/checkout@v5' ||
      headCheckout?.with?.ref !== '${{ steps.identity.outputs.source_sha }}' ||
      headCheckout?.with?.['persist-credentials'] !== false) {
    fail('must check out exact immutable PR head with persist-credentials disabled')
  }

  const setupNode = step('Set up Node.js')
  if (setupNode?.uses !== 'actions/setup-node@v5' || setupNode?.with?.['package-manager-cache'] !== false) {
    fail('must configure setup-node with package-manager-cache: false since pnpm is not installed')
  }

  const detectRun = run('Detect local images in PR scope')
  if (!detectRun.includes('CLOUD_FORK_IMAGE_OFFLOAD_UNSUPPORTED') ||
      !detectRun.includes('cloud-docs-image-offload-request.json')) {
    fail('must fail fast on fork PRs carrying local images and emit a data-only JSON request')
  }

  const upload = step('Upload data-only offload request artifact')
  if (upload?.uses !== 'actions/upload-artifact@v6' ||
      upload?.if !== "steps.detect.outputs.has_local_images == 'true'" ||
      upload?.with?.path !== '${{ runner.temp }}/cloud-docs-image-offload-request.json' ||
      upload?.with?.['if-no-files-found'] !== 'error') {
    fail('must upload only the data-only JSON request artifact when local images are present')
  }
}

function validateCloudDocsImageOffloadWorkflow(workflow, source, file, errors) {
  const fail = message => errors.push(`${file}: cloud-docs image-offload ${message}`)
  const jobs = workflow.jobs || {}
  const steps = jobs.offload?.steps || []
  const step = name => steps.find(item => item.name === name)
  const run = name => String(step(name)?.run || '')

  if (Object.keys(workflow.on || {}).join(',') !== 'workflow_run' ||
      JSON.stringify(workflow.on?.workflow_run?.workflows) !== JSON.stringify(['cloud-docs-image-offload-prepare']) ||
      JSON.stringify(workflow.on?.workflow_run?.types) !== JSON.stringify(['completed']) ||
      workflow.on?.workflow_run?.branches !== undefined ||
      workflow.on?.workflow_run?.['branches-ignore'] !== undefined) {
    fail('must trigger only on completed workflow_run from cloud-docs-image-offload-prepare without head-branch workflow_run filters')
  }

  if (workflow.concurrency?.group !== 'cloud-docs-image-offload-${{ github.event.workflow_run.id }}' ||
      workflow.concurrency?.['cancel-in-progress'] !== false ||
      workflow.concurrency?.queue !== undefined ||
      jobs.offload?.concurrency !== undefined) {
    fail('must use isolated per-run concurrency without acquiring docs-production-dev')
  }

  if (JSON.stringify(workflow.permissions) !== JSON.stringify({ contents: 'read', actions: 'read', 'pull-requests': 'read', 'id-token': 'write' }) ||
      Object.keys(jobs).join(',') !== 'offload' ||
      jobs.offload?.permissions !== undefined) {
    fail('must keep GITHUB_TOKEN permissions read-only and isolate writeback to CLOUD_DOCS_IMAGE_BOT_TOKEN')
  }

  if (steps.some(item => /\$\{\{/.test(item.run || ''))) {
    fail('must pass GitHub expressions through step env rather than interpolating into shell run blocks')
  }

  if (/workflow_dispatch|gh workflow run/.test(source)) {
    fail('must never fall back to github.token + workflow_dispatch')
  }

  const checkouts = steps.filter(item => String(item.uses || '').startsWith('actions/checkout@'))
  const masterCheckout = step('Check out trusted master toolchain')
  if (checkouts.length !== 1 ||
      masterCheckout?.uses !== 'actions/checkout@v5' ||
      masterCheckout?.with?.ref !== 'refs/heads/master' ||
      masterCheckout?.with?.['persist-credentials'] !== false) {
    fail('must check out trusted refs/heads/master without credential persistence')
  }

  const downloadStep = step('Download data-only offload request artifact')
  if (downloadStep?.uses !== 'actions/download-artifact@v7' ||
      downloadStep?.with?.['run-id'] !== '${{ github.event.workflow_run.id }}') {
    fail('must download Stage A artifact by exact workflow_run.id')
  }

  const authStep = step('Authenticate PR state, branch, remote SHA, and bot token')
  const authRun = run('Authenticate PR state, branch, remote SHA, and bot token')
  if (authStep?.env?.CLOUD_DOCS_IMAGE_BOT_TOKEN !== '${{ secrets.CLOUD_DOCS_IMAGE_BOT_TOKEN }}' ||
      !authRun.includes('if [[ -z "$CLOUD_DOCS_IMAGE_BOT_TOKEN" ]]') ||
      !authRun.includes("pr.state !== 'open'") ||
      !authRun.includes("pr.base?.ref !== 'master'") ||
      !authRun.includes('pr.head?.repo?.full_name !== process.env.GITHUB_REPOSITORY') ||
      !authRun.includes("headRef === 'master' || headRef === 'dev'") ||
      !authRun.includes('ls-remote')) {
    fail('must fail fast on missing CLOUD_DOCS_IMAGE_BOT_TOKEN and verify open same-repo non-protected PR and remote SHA')
  }

  const worktreeRun = run('Check out PR content as data-only worktree')
  if (!worktreeRun.includes('git worktree add --detach "$pr_worktree" "$SOURCE_SHA"')) {
    fail('must check out PR content into an isolated data-only worktree')
  }

  const offloadStep = step('Offload local images using trusted master tooling')
  const offloadRun = run('Offload local images using trusted master tooling')
  if (!offloadRun.includes('pnpm docs-tooling cloud-docs offload-images') ||
      !offloadRun.includes('--repository-root "$PR_WORKTREE"') ||
      !offloadRun.includes('--site-map auto') ||
      steps.indexOf(offloadStep) <= steps.indexOf(step('Install trusted master tooling'))) {
    fail('must execute trusted master offload-images against the isolated PR data worktree')
  }

  const pushStep = step('Verify staged paths, squash to single commit, and CAS push')
  const pushRun = run('Verify staged paths, squash to single commit, and CAS push')
  if (pushStep?.env?.CLOUD_DOCS_IMAGE_BOT_TOKEN !== '${{ secrets.CLOUD_DOCS_IMAGE_BOT_TOKEN }}' ||
      !pushRun.includes('"$PR_HEAD_BRANCH" == master || "$PR_HEAD_BRANCH" == dev') ||
      !pushRun.includes('const allowedScope = /^(?:cloud-docs\\/guides|localized-docs\\/zh-CN\\/guides|config\\/guides\\/(?:en|zh-CN)\\/fragments)\\//;') ||
      !pushRun.includes('100644 ') ||
      !pushRun.includes('merge-base "$BASE_SHA" "$SOURCE_SHA"') ||
      !pushRun.includes('git -C "$PR_WORKTREE" reset --soft "$comparison_base"') ||
      !pushRun.includes('--force-with-lease="refs/heads/$PR_HEAD_BRANCH:$SOURCE_SHA"') ||
      /(?:^|\s)(?:-f|--force)(?=\s|$)/m.test(pushRun) ||
      /git\s+(?:-C\s+\S+\s+)?add\s+(?:-A|\.)/.test(pushRun)) {
    fail('must enforce branch protection, staged-path allowlist, single-commit squash, and atomic CAS push without bare --force')
  }

  const commentStep = step('Post PR comment with offloaded image summary')
  const commentRun = run('Post PR comment with offloaded image summary')
  if (commentStep?.env?.GH_TOKEN !== '${{ secrets.CLOUD_DOCS_IMAGE_BOT_TOKEN }}' ||
      !commentRun.includes('gh pr comment "$PR_NUMBER" --repo "$GITHUB_REPOSITORY" --body-file "$RUNNER_TEMP/offload-summary.md"')) {
    fail('must post PR summary comment using CLOUD_DOCS_IMAGE_BOT_TOKEN')
  }
}

function validateSharedDocsPromoteGuidesWorkflow(workflow, source, file, errors) {
  const fail = message => errors.push(`${file}: shared-docs promote-guides ${message}`)
  const jobs = workflow.jobs || {}
  if (Object.keys(workflow.on || {}).join(',') !== 'workflow_dispatch') {
    fail('must be triggered exclusively by workflow_dispatch')
  }
  const inputs = workflow.on?.workflow_dispatch?.inputs || {}
  if (inputs.dry_run?.type !== 'boolean' || inputs.dry_run?.default !== true ||
      inputs.pages?.type !== 'string' || inputs.pages?.default !== 'all-eligible' ||
      inputs.jenkins_build?.type !== 'string' || inputs.uat_build?.type !== 'string') {
    fail('must declare explicit dispatch inputs with dry_run defaulting to true and pages defaulting to all-eligible')
  }
  if (JSON.stringify(workflow.permissions) !== JSON.stringify({contents: 'read'})) {
    fail('must keep top-level permissions read-only')
  }
  if (workflow.concurrency?.group !== 'shared-docs-group-guides' ||
      workflow.concurrency?.['cancel-in-progress'] !== false ||
      workflow.concurrency?.queue !== undefined) {
    fail('must serialize dispatches on shared-docs-group-guides without acquiring the production queue')
  }
  if (JSON.stringify(Object.keys(jobs)) !== JSON.stringify(['prepare_promotion', 'authenticate_publication', 'open_promotion_pr'])) {
    fail('must separate preparation, read-only publication authentication and the promotion writer')
  }
  const prepare = jobs.prepare_promotion || {}
  const verification = jobs.authenticate_publication || {}
  const writer = jobs.open_promotion_pr || {}
  const allSteps = [...(prepare.steps || []), ...(verification.steps || []), ...(writer.steps || [])]
  if (JSON.stringify(prepare.permissions) !== JSON.stringify({contents: 'read'})) {
    fail('prepare_promotion must hold contents: read only')
  }
  if ((prepare.steps || []).some(step => step?.env?.GH_TOKEN || step?.env?.GITHUB_TOKEN)) {
    fail('prepare_promotion must not receive GitHub tokens')
  }
  const verifyStep = (verification.steps || []).find(step => step.id === 'verify')
  const verificationIf = String(verification.if || '')
  if (JSON.stringify(verification.permissions) !== JSON.stringify({actions: 'read', contents: 'read'}) ||
      JSON.stringify(verification.needs) !== JSON.stringify(['prepare_promotion']) ||
      !verificationIf.includes("needs.prepare_promotion.outputs.status == 'preview-only' || needs.prepare_promotion.outputs.status == 'prepared'") ||
      prepare.outputs?.verification !== '${{ steps.prepare.outputs.verification }}' ||
      verification.outputs?.publication !== '${{ steps.verify.outputs.publication }}' ||
      verification['continue-on-error'] || verification.env || verification.secrets ||
      (verification.steps || []).some(step => step !== verifyStep && step.env) ||
      verifyStep?.run !== 'node scripts/docs-workflow/shared-guides-promote/publication.mjs' ||
      verifyStep.if || verifyStep['continue-on-error'] ||
      verifyStep.env?.GH_TOKEN !== '${{ github.token }}' ||
      verifyStep.env.PROMOTION_VERIFICATION !== '${{ needs.prepare_promotion.outputs.verification }}' ||
      Object.keys(verifyStep.env).length !== 2) {
    fail('must authenticate the English publication for preview and prepare in a separate read-only job')
  }
  if (JSON.stringify(writer.permissions) !== JSON.stringify({actions: 'read', contents: 'write', 'pull-requests': 'write'})) {
    fail('open_promotion_pr must hold minimal actions: read, contents: write, and pull-requests: write')
  }
  const prepareIf = String(prepare.if || '')
  const writerIf = String(writer.if || '')
  for (const [label, expr] of [['prepare_promotion', prepareIf], ['authenticate_publication', verificationIf], ['open_promotion_pr', writerIf]]) {
    if (!expr.includes("github.event_name == 'workflow_dispatch'") ||
        !expr.includes("github.repository_id == '660446555'") ||
        !expr.includes("github.ref == 'refs/heads/master'") ||
        !expr.includes('github.ref_protected') ||
        !expr.includes('github.run_attempt == 1')) {
      fail(`${label} must be restricted to first-attempt workflow_dispatch on protected master`)
    }
  }
  if (!writerIf.includes("needs.prepare_promotion.outputs.status == 'prepared'") ||
      !writerIf.includes('!inputs.dry_run')) {
    fail('open_promotion_pr must run only when dry_run is false and prepare_promotion succeeded with status prepared')
  }
  if (JSON.stringify(writer.needs) !== JSON.stringify(['prepare_promotion', 'authenticate_publication']) ||
      !writerIf.includes("needs.authenticate_publication.result == 'success'")) {
    fail('open_promotion_pr must depend on preparation and successful publication authentication')
  }
  if (allSteps.some(step => /\$\{\{/.test(step?.run || ''))) {
    fail('must pass GitHub expressions through step env rather than inline run interpolation')
  }
  const usesSteps = allSteps.filter(step => step?.uses)
  if (usesSteps.some(step => !/@[0-9a-f]{40}$/.test(String(step.uses)))) {
    fail('every action reference must be pinned to a full 40-character commit SHA')
  }
  const checkouts = allSteps.filter(step => String(step?.uses || '').startsWith('actions/checkout@'))
  if (checkouts.length < 2 || checkouts.some(step => step.with?.['persist-credentials'] !== false || step.with?.ref !== '${{ github.sha }}')) {
    fail('every checkout must pin github.sha with persist-credentials: false')
  }
  if ((writer.steps || []).some(step => /pnpm\s+install/.test(String(step?.run || '')) || String(step?.uses || '').startsWith('actions/download-artifact@'))) {
    fail('open_promotion_pr must not run pnpm install or actions/download-artifact')
  }
  const prepareStep = (prepare.steps || []).find(step => step?.id === 'prepare')
  const openPrStep = (writer.steps || []).find(step => step?.id === 'open_pr')
  if (prepareStep?.run?.trim() !== 'node scripts/docs-workflow/shared-guides-promote/prepare.mjs') {
    fail('prepare_promotion must invoke scripts/docs-workflow/shared-guides-promote/prepare.mjs')
  }
  if (openPrStep?.run?.trim() !== 'node scripts/docs-workflow/shared-guides-promote/open-pr.mjs' ||
      openPrStep?.env?.GH_TOKEN !== '${{ github.token }}' ||
      openPrStep?.env?.PROMOTION_PUBLICATION !== '${{ needs.authenticate_publication.outputs.publication }}' ||
      openPrStep?.env?.HANDOFF_ARTIFACT_ID !== '${{ needs.prepare_promotion.outputs.artifact_id }}' ||
      openPrStep?.env?.HANDOFF_ARTIFACT_DIGEST !== '${{ needs.prepare_promotion.outputs.artifact_digest }}' ||
      openPrStep?.env?.HANDOFF_SHA256 !== '${{ needs.prepare_promotion.outputs.handoff_digest }}') {
    fail('open_promotion_pr must authenticate the handoff artifact via open-pr.mjs using github.token')
  }
  if (allSteps.some(step => /git(?:\s+-C\s+\S+)?\s+push\b/.test(String(step?.run || '')))) {
    fail('must not run git push directly')
  }
}

function validateSharedDocsMarkerDeliveryWorkflow(workflow, source, file, errors) {
  const fail = message => errors.push(`${file}: marker delivery ${message}`)
  const inputs = workflow.on?.workflow_dispatch?.inputs || {}
  const jobs = workflow.jobs || {}
  const stepsOf = job => jobs[job]?.steps || []
  const step = (job, name) => stepsOf(job).find(item => item.name === name)
  const run = (job, name) => String(step(job, name)?.run || '')
  const allSteps = Object.values(jobs).flatMap(job => job.steps || [])

  if (Object.keys(workflow.on || {}).sort().join(',') !== 'workflow_dispatch') {
    fail('must be dispatch-only: no schedule, push, pull_request or issue trigger may deliver upstream')
  }
  if (inputs.group?.type !== 'string' || inputs.group?.required !== true) fail('must require the group input')
  if (inputs.deliver_all_approved?.type !== 'boolean' || inputs.deliver_all_approved?.required !== false) {
    fail('must expose the optional deliver_all_approved batch switch')
  }
  if (inputs.decision_id?.type !== 'string' || inputs.decision_id?.required !== false || inputs.decision_id?.default !== '') {
    fail('must expose the optional decision_id input with an empty default')
  }
  if (workflow.concurrency?.group !== 'shared-docs-marker-delivery-${{ inputs.group }}' ||
      workflow.concurrency?.['cancel-in-progress'] !== false || workflow.concurrency?.queue !== undefined ||
      Object.values(jobs).some(job => job.concurrency !== undefined)) {
    fail('must use the per-group single-flight marker delivery lock without cancellation')
  }
  if (JSON.stringify(workflow.permissions) !== JSON.stringify({contents: 'read', issues: 'write'})) {
    fail('workflow permissions must be exactly contents: read + issues: write (the upstream write is the secret PAT, not the token)')
  }
  if (Object.keys(jobs).join(',') !== 'deliver') fail('must keep the single deliver job')
  if (jobs.deliver?.['timeout-minutes'] !== 20) fail('deliver job must keep its 20-minute timeout')
  const checkouts = allSteps.filter(item => String(item.uses || '').startsWith('actions/checkout@'))
  if (checkouts.length !== 1 || checkouts[0].uses !== 'actions/checkout@v5' ||
      checkouts[0].with?.ref !== '${{ github.sha }}' || checkouts[0].with?.['persist-credentials'] !== false) {
    fail('must check out the pinned dispatch SHA once, without credential persistence')
  }
  const sourceConfig = run('deliver', 'Read the group source configuration')
  if (!sourceConfig.includes('parseSourceConfig') || !sourceConfig.includes('credential-free GitHub HTTPS repository') ||
      !sourceConfig.includes('shared-docs/${group}/source.yaml')) {
    fail('must resolve the upstream repository from the credential-free group source.yaml')
  }
  const planIndex = stepsOf('deliver').findIndex(item => item.name === 'Plan the approved marker deliveries')
  const deliverIndex = stepsOf('deliver').findIndex(item => item.name === 'Deliver the marker-only upstream Draft PR')
  const notifyIndex = stepsOf('deliver').findIndex(item => item.name === 'Notify closed-unmerged marker requests')
  const restoreIndex = stepsOf('deliver').findIndex(item => item.name === 'Restore the previous marker delivery state')
  if (restoreIndex < 0 || planIndex < 0 || deliverIndex < 0 || notifyIndex < 0 ||
      !(restoreIndex < planIndex && planIndex < deliverIndex && deliverIndex < notifyIndex)) {
    fail('must restore state, then plan, then deliver, then notify, in that order')
  }
  const plan = run('deliver', 'Plan the approved marker deliveries')
  if (!plan.includes('shared-docs-deliver-marker-pr.js') || !plan.includes('--refresh-open-state') ||
      !plan.includes('--report-out') || /UPSTREAM_MARKER_PAT/.test(plan)) {
    fail('planning must run without the upstream PAT and retain a machine-readable report')
  }
  const validateInputs = run('deliver', 'Validate dispatch inputs')
  if (!/group must be a lowercase slug/.test(validateInputs) ||
      !/not a shared-docs group/.test(validateInputs) ||
      !/never delivers without an explicit mode/.test(validateInputs)) {
    fail('must validate the group slug, the group layout and the explicit delivery mode before any read or write')
  }
  const deliver = run('deliver', 'Deliver the marker-only upstream Draft PR')
  const deliverStep = step('deliver', 'Deliver the marker-only upstream Draft PR')
  if (deliverStep?.if !== "steps.plan.outputs.has_deliverable == 'true'") fail('delivery must be gated on a planned deliverable')
  if (deliverStep?.env?.UPSTREAM_MARKER_PAT !== '${{ secrets.UPSTREAM_MARKER_PAT }}' ||
      deliverStep?.env?.GH_TOKEN !== '${{ secrets.UPSTREAM_MARKER_PAT }}') {
    fail('only the deliver step may receive UPSTREAM_MARKER_PAT (as GH_TOKEN for the upstream gh call)')
  }
  if (!/if \[ -z "\$UPSTREAM_MARKER_PAT" \]; then/.test(deliver) ||
      !/UPSTREAM_MARKER_PAT is not configured/.test(deliver) || !/exit 1/.test(deliver)) {
    fail('delivery must fail closed with no PAT before any branch, push or PR')
  }
  if (!deliver.includes('--execute --token-env UPSTREAM_MARKER_PAT') || !deliver.includes('--state-restore') && !deliver.includes('--state "$RUNNER_TEMP/marker-state/upstream-markers.json"')) {
    fail('delivery must execute through the CLI with the durable state file')
  }
  const notify = run('deliver', 'Notify closed-unmerged marker requests')
  const notifyStep = step('deliver', 'Notify closed-unmerged marker requests')
  if (notifyStep?.if !== 'always()' || notifyStep?.env?.GH_TOKEN !== '${{ github.token }}') {
    fail('notification must always run and use the repository token, never the upstream PAT')
  }
  if (!notify.includes('--notify-rejected') || !notify.includes('--state "$RUNNER_TEMP/marker-state/upstream-markers.json"')) {
    fail('notification must reconcile rejected markers through the durable state')
  }
  const upload = allSteps.find(item => item.uses === 'actions/upload-artifact@v6')
  if (upload === undefined || upload.with?.name !== 'shared-docs-marker-state-${{ inputs.group }}' ||
      upload.with?.['retention-days'] !== 90) {
    fail('must retain the per-group marker state artifact for 90 days')
  }
  allSteps.forEach(item => {
    if (item.uses === undefined && /git push|gh pr merge|gh pr edit|gh pr reopen|auto-merge/.test(String(item.run || ''))) {
      fail('must never push, merge, edit or reopen from the workflow shell — delivery goes through the CLI only')
    }
  })
}

// H.9 wiring: the adjudication executor only records the canonical decision; the apply job
// queues the dispatch-only delivery workflow for the exact candidate branch with the
// repository token. The dispatch carries no marker payload: the delivery workflow replans
// from the canonical store.
function validateSharedDocsMarkerDispatchWiring(workflow, source, file, errors) {
  const fail = message => errors.push(`${file}: marker dispatch ${message}`)
  const stepsOf = job => workflow.jobs?.[job]?.steps || []
  const step = (job, name) => stepsOf(job).find(item => item.name === name)
  const applyStep = step('apply', 'Apply the adjudication command')
  const dispatchStep = step('apply', 'Dispatch approved upstream marker deliveries')
  if (!applyStep || !dispatchStep) fail('must keep the apply step and the marker dispatch step')
  if (dispatchStep?.if !== "steps.apply.outputs.marker_dispatch == 'true'") {
    fail('must dispatch only when an upstream marker decision was approved')
  }
  const dispatchRun = String(dispatchStep?.run || '')
  if (dispatchStep?.env?.GH_TOKEN !== '${{ github.token }}' || /write_pat|secrets\./.test(dispatchRun)) {
    fail('the dispatch step must use the repository token and never the write PAT')
  }
  if (!dispatchRun.includes('gh workflow run shared-docs-deliver-marker-pr.yml') ||
      !dispatchRun.includes('--ref "$BRANCH"') ||
      !dispatchRun.includes('-f deliver_all_approved=true') ||
      /-f (?!group=|deliver_all_approved=|request_id=)/.test(dispatchRun)) {
    fail('must dispatch the delivery workflow for the exact branch with only group/flag/request inputs')
  }
  const appliedRun = String(applyStep?.run || '')
  if (!appliedRun.includes('marker_dispatch') ||
      !/kind == "propose_upstream_marker" and \.action == "accept"/.test(appliedRun)) {
    fail('must derive marker_dispatch from accepted propose_upstream_marker outcomes only')
  }
  if (workflow.jobs?.apply?.permissions?.actions !== 'write') fail('the apply job needs actions: write to queue the delivery workflow')
}

const guidesSourceSecrets = ['APP_ID', 'APP_SECRET', 'SPACE_ID', 'FIGMA_API_KEY', 'MODEL_API_KEY']
const guidesSourceWorkflow = './.github/workflows/_fetch-guides-sources.yml'

function validateGuidesSourceCalls(file, workflow, errors) {
  for (const [id, job] of Object.entries(workflow?.jobs || {})) {
    const expected = file === 'fetch-docs.yml' && ['produce_guides_sources', 'produce_zh_guides_sources'].includes(id)
    if (!expected && !job?.uses?.includes('/_fetch-guides-sources.yml')) continue
    const bindings = job?.secrets
    if (job?.uses !== guidesSourceWorkflow ||
        job?.with?.guides_toc_source !== '${{ needs.prepare.outputs.guides_toc_source }}' ||
        job?.permissions?.['id-token'] !== 'write' ||
        Object.keys(bindings || {}).length !== guidesSourceSecrets.length ||
        ['AWS_ACCESS_KEY_ID', 'AWS_SECRET_ACCESS_KEY', 'OSS_ACCESS_KEY_ID', 'OSS_ACCESS_KEY_SECRET'].some(key => bindings?.[key] !== undefined) ||
        guidesSourceSecrets.some(key =>
          bindings?.[key] !== `\${{ needs.prepare.outputs.guides_toc_source == 'feishu' && secrets.${key} || '' }}`)) {
      errors.push(`${file}: ${id} must isolate Guides source credentials by resolved TOC source and site`)
    }
  }
}

const AWS_IMAGE_BED_OIDC = 'aws-actions/configure-aws-credentials@789683517d297d8e6dae7a179e3ab5483a61a739'
const ALIYUN_IMAGE_BED_OIDC = 'aliyun/configure-aliyun-credentials-action@1e5248c8d5d93a8781ac344a68e19a43341e79e6'
const LONG_LIVED_IMAGE_BED_SECRETS = /secrets\.(AWS_ACCESS_KEY_ID|AWS_SECRET_ACCESS_KEY|OSS_ACCESS_KEY_ID|OSS_ACCESS_KEY_SECRET)\b/

function validateImageBedOidc(file, workflow, source, errors) {
  if (LONG_LIVED_IMAGE_BED_SECRETS.test(source)) {
    errors.push(`${file}: image-bed workflows must assume OIDC roles instead of long-lived AWS or OSS secrets`)
  }
  const steps = Object.values(workflow?.jobs || {}).flatMap(job => Array.isArray(job?.steps) ? job.steps : [])
  const aws = steps.filter(step => step.uses === AWS_IMAGE_BED_OIDC)
  const aliyun = steps.filter(step => step.uses === ALIYUN_IMAGE_BED_OIDC)
  if (file === '_fetch-guides-sources.yml' || file === 'cloud-docs-image-offload.yml') {
    if (aws.length !== 1 || aliyun.length !== 1 ||
        aws[0]?.with?.['role-to-assume'] !== '${{ vars.AWS_IMAGE_BED_ROLE_ARN }}' ||
        aliyun[0]?.with?.['oidc-provider-arn'] !== '${{ vars.ALIYUN_OIDC_PROVIDER_ARN }}' ||
        aliyun[0]?.with?.['role-to-assume'] !== '${{ vars.ALIYUN_OSS_IMAGE_BED_ROLE_ARN }}') {
      errors.push(`${file}: must assume the AWS and Aliyun image-bed roles through OIDC repository variables`)
    }
  }
  if (file === '_fetch-content-group.yml' || file === 'sync-master-tooling-to-dev.yml') {
    if (aws.length !== 1 || aliyun.length !== 0 ||
        aws[0]?.with?.['role-to-assume'] !== '${{ vars.AWS_IMAGE_BED_ROLE_ARN }}') {
      errors.push(`${file}: must assume the AWS image-bed role through OIDC repository variables`)
    }
  }
  if (file === 'translate-zh-guides.yml') {
    if (aliyun.length !== 1 || aws.length !== 0 ||
        aliyun[0]?.with?.['oidc-provider-arn'] !== '${{ vars.ALIYUN_OIDC_PROVIDER_ARN }}' ||
        aliyun[0]?.with?.['role-to-assume'] !== '${{ vars.ALIYUN_OSS_IMAGE_BED_ROLE_ARN }}') {
      errors.push(`${file}: must assume the Aliyun OSS image-bed role through OIDC repository variables`)
    }
  }
}

function validateGuidesSourceSecrets(workflow, steps, feishuOnly, errors) {
  const guard = steps[0]
  if (guard?.id !== 'source_credentials' || guard.if !== undefined || guard['continue-on-error'] !== undefined ||
      !guard.run?.includes('case "$GUIDES_TOC_SOURCE" in') ||
      guidesSourceSecrets.some(key => workflow.on?.workflow_call?.secrets?.[key]?.required !== false ||
        guard.env?.['HAS_' + key] !== `\${{ secrets.${key} != '' }}`)) {
    errors.push('_fetch-guides-sources.yml: require unconditional Guides source credential preflight before checkout')
  }
  const checks = [
    {env: workflow.env}, {env: workflow.jobs?.fetch?.env},
    ...steps.filter(step => !feishuOnly.includes(step.name)),
  ]
  for (const step of checks) {
    for (const [name, value] of Object.entries(step.env || {})) {
      if (step === guard && guidesSourceSecrets.some(key => name === 'HAS_' + key)) continue
      if (!guidesSourceSecrets.includes(name) && name !== 'FEISHU_HOST' &&
          !/secrets\.(APP_ID|APP_SECRET|SPACE_ID|FIGMA_API_KEY|MODEL_API_KEY)\b/.test(value)) continue
      const source = name === 'FEISHU_HOST' ? 'vars' : 'secrets'
      if (value !== `\${{ inputs.guides_toc_source == 'feishu' && ${source}.${name} || '' }}`) {
        errors.push(`_fetch-guides-sources.yml: Git TOC steps must not expose source credentials via ${name}`)
      }
    }
  }
}

function validateWorkflowPolicies(directory = workflowDirectory, options = {}) {
  const errors = []
  const files = fs.readdirSync(directory).filter(file => /\.ya?ml$/.test(file)).sort()
  const sourcePublicationWorkflows = new Set(['_fetch-content-group.yml', '_fetch-guides-sources.yml', '_assemble-guides.yml'])
  const scriptsRoot = options.scriptsRoot || path.join(process.cwd(), 'scripts', 'docs-workflow')

  errors.push(...reusableCallPermissionErrors(directory, files))
  errors.push(...setupNodePackageManagerErrors(directory, files))

  if (files.includes('fetch-docs.yml')) {
    const transactionSource = fs.readFileSync(path.join(scriptsRoot, 'fetch-reference-reconciliation.js'), 'utf8')
    const transactionRequirements = [
      'return runPublicationStrategyTransaction({',
      'restore-generated-state.sh',
      "'--exact', '--ref', candidate.candidateSha",
      'async validateNoChanges({targetSha}) {',
      "'--exact', '--ref', targetSha",
      "'docs-tooling', 'validate-reference', '--site', 'zh-CN'",
      "['push', remote, `HEAD:refs/heads/${selection.targetBranch}`]",
      'async probeRemoteCandidate(context) {',
      'merge-base',
      'is-ancestor',
    ]
    const referenceValidationCount = transactionSource.split("'docs-tooling', 'validate-reference', '--site', 'zh-CN'").length - 1
    if (transactionRequirements.some(fragment => !transactionSource.includes(fragment)) || referenceValidationCount < 2 ||
        /\['push',[^\]]*(?:force-with-lease|--force\b)/.test(transactionSource)) {
      errors.push('fetch-reference-reconciliation.js: Fetch reconciliation must use the common transaction with exact validation, non-force promotion, and remote probing')
    }
  }

  for (const file of files) {
    const source = fs.readFileSync(path.join(directory, file), 'utf8')
    if (hasDoubleQuotedGithubExpressionString(source)) {
      errors.push(`${file}: GitHub expressions must use single-quoted string literals`)
    }
    const bareSidebarValidation = source.split('\n').some(line => {
      const commandIndex = line.indexOf('validate-generated-sidebars.js')
      return commandIndex >= 0 && !line.slice(commandIndex).includes('--site')
    })
    if (bareSidebarValidation) errors.push(`${file}: generated sidebar validation must declare an explicit site`)
    let workflow
    try {
      workflow = yaml.load(source)
    } catch (error) {
      errors.push(`${file}: invalid YAML: ${error.message}`)
      continue
    }
    validateGuidesSourceCalls(file, workflow, errors)
    if (file === 'recover-translation.yml') {
      if (workflow.permissions?.contents !== 'write') errors.push('recover-translation.yml: caller must grant contents: write so publish_ready can publish')
      if (workflow.jobs?.prepare_recovery?.permissions?.contents !== 'read' || workflow.jobs?.run_translation?.permissions?.contents !== 'write') {
        errors.push('recover-translation.yml: only the reusable Translation call may receive the contents write ceiling')
      }
    }
    const productionQueueOwner = PRODUCTION_QUEUE_OWNERS.get(file)
    const concurrencyGroup = concurrencyGroupOf(workflow?.concurrency)
    if (productionQueueOwner?.conditional) {
      const expectedGroup = productionQueueOwner.expectedGroup
      if (concurrencyGroup !== expectedGroup) {
        errors.push(`${file}: read-only Translation must use a unique concurrency group`)
      }
      if (workflow?.concurrency?.queue !== 'max') {
        errors.push(`${file}: production dev queue owner must use group docs-production-dev with queue: max`)
      }
    } else if (productionQueueOwner) {
      if (concurrencyGroup !== PRODUCTION_DEV_QUEUE || workflow?.concurrency?.queue !== 'max') {
        errors.push(`${file}: production dev queue owner must use group docs-production-dev with queue: max`)
      }
    } else if (isProductionDevQueueGroup(concurrencyGroup)) {
      errors.push(file.startsWith('_')
        ? `${file}: reusable workflow must not reacquire docs-production-dev`
        : `${file}: only production dev queue owners may use docs-production-dev`)
    }
    const jobAcquiresProductionQueue = Object.values(workflow.jobs || {})
      .some(job => isProductionDevQueueGroup(concurrencyGroupOf(job?.concurrency)))
    if (jobAcquiresProductionQueue) {
      errors.push(file.startsWith('_')
        ? `${file}: reusable workflow must not reacquire docs-production-dev`
        : productionQueueOwner
          ? `${file}: job-level concurrency must not reacquire docs-production-dev`
          : `${file}: job-level concurrency must not acquire docs-production-dev`)
    }
    const deprecatedActionRuntimeErrors = new Set()
    for (const job of Object.values(workflow.jobs || {})) {
      for (const step of Array.isArray(job?.steps) ? job.steps : []) {
        const reference = String(step?.uses || '')
        const match = reference.match(/^([^@\s]+)@v(\d+)$/)
        if (!match) continue
        const [, action, majorText] = match
        const minimumMajor = minimumNode24ActionMajors.get(action)
        const major = Number(majorText)
        if (minimumMajor && major < minimumMajor) {
          deprecatedActionRuntimeErrors.add(
            `${file}: ${action}@v${major} uses the deprecated Node 20 action runtime; require @v${minimumMajor} or newer`,
          )
        }
      }
    }
    errors.push(...deprecatedActionRuntimeErrors)
    for (const job of Object.values(workflow.jobs || {})) {
      if (Object.values(job?.env || {}).some(value => String(value).includes('${{ runner.temp }}'))) {
        errors.push(`${file}: job-level env must not reference runner.temp`)
      }
    }
    if (sourcePublicationWorkflows.has(file)) {
      if (workflow.on?.workflow_call?.inputs?.site?.required !== true) {
        errors.push(`${file}: source publication workflow must require site input`)
      }
      if (!/pnpm docs-tooling publish-group --site/.test(source)) {
        errors.push(`${file}: source publication workflow must use docs-tooling publish-group`)
      }
      if (/run-content-group\.js|config\/generated|(?:^|[\s"'])docs\/tutorials|(?:^|[\s"'])docs-byoc(?:\/|[\s"'])|(?:^|[\s"'])reference\/api/m.test(source)) {
        errors.push(`${file}: source publication workflow must not use legacy publication roots`)
      }
      if (/content\/zh-CN\/guides\/tutorials\/tools|generated\/zh-CN\/sidebars\/tools\.sidebar\.js/.test(source)) {
        errors.push(`${file}: source publication workflow must not claim Chinese Tools protected paths`)
      }
    }
    if (!/^permissions:\n(?:  .+\n)+/m.test(source)) {
      errors.push(`${file}: declare explicit top-level permissions`)
    }
    validateImageBedOidc(file, workflow, source, errors)
    if (file === 'shared-docs-lock.yml' || file === 'shared-docs-validate.yml') validateSharedDocsWorkflow(workflow, source, file, errors)
    if (file === 'localized-docs-validate.yml') validateLocalizedDocsWorkflow(workflow, source, file, errors)
    if (file === 'cloud-docs-validate.yml') validateCloudDocsValidateWorkflow(workflow, source, file, errors)
    if (file === 'toc-validate.yml') validateTocValidateWorkflow(workflow, source, file, errors)
    if (file === 'cloud-docs-image-offload-prepare.yml') validateCloudDocsImageOffloadPrepareWorkflow(workflow, source, file, errors)
    if (file === 'cloud-docs-image-offload.yml') validateCloudDocsImageOffloadWorkflow(workflow, source, file, errors)
    if (file === 'translate-zh-guides.yml') validateTranslateZhGuidesWorkflow(workflow, source, file, errors)
    if (file === 'shared-docs-manual-update.yml') validateSharedDocsManualUpdateWorkflow(workflow, source, file, errors)
    if (file === 'shared-docs-deliver-marker-pr.yml') validateSharedDocsMarkerDeliveryWorkflow(workflow, source, file, errors)
    if (file === '_shared-docs-adjudicate-apply.yml') validateSharedDocsMarkerDispatchWiring(workflow, source, file, errors)
    if (file === 'cloud-sdk-upstream-refresh.yml') validateCloudSdkUpstreamRefreshWorkflow(workflow, source, file, errors)
    if (file === 'cloud-sdk-english-curation.yml') validateCloudSdkEnglishCurationWorkflow(workflow, source, file, errors)
    if (file === 'terraform-translate-overlay.yml') validateTerraformTranslateOverlayWorkflow(workflow, source, file, errors)
    if (file === 'cloud-sdk-translate-overlay.yml') validateCloudSdkTranslateOverlayWorkflow(workflow, source, file, errors)
    if (file === 'cli-upstream-refresh.yml') validateProseAgentRefreshWorkflow(workflow, source, file, errors, {laneVarPrefix: 'CLI_UPSTREAM_AGENT'})
    if (file === 'terraform-upstream-refresh.yml') validateProseAgentRefreshWorkflow(workflow, source, file, errors, {laneVarPrefix: 'TERRAFORM_UPSTREAM_AGENT'})
    if (file === 'shared-docs-promote-guides.yml') validateSharedDocsPromoteGuidesWorkflow(workflow, source, file, errors)
    if (file === 'write-review-approval.yml') validateWriteReviewApprovalWorkflow(workflow, source, file, errors)
    const primaryJobs = Object.values(workflow.jobs || {}).filter(job => job?.['runs-on'])
    if (primaryJobs.some(job => !Number.isFinite(job?.['timeout-minutes']))) {
      errors.push(`${file}: every primary job must have a timeout`)
    }
    if (/node-version:\s*(?:lts\/\*|latest)/.test(source)) {
      errors.push(`${file}: use a stable Node major instead of a moving alias`)
    }
    if (/::set-output\b/.test(source)) {
      errors.push(`${file}: write step outputs through GITHUB_OUTPUT`)
    }
    if (containsForcePush(source, file)) {
      errors.push(`${file}: force-pushing generated documentation can discard concurrent updates`)
    }
    if (file === '_fetch-content-group.yml') {
      validateFetchPublicationProducer({
        workflow, source, file, jobName: 'produce', checkpointStepId: 'checkpoint_upload',
        readyCondition: "${{ steps.checkpoint_upload.outcome == 'success' }}", errors,
      })
    }
    if (file === '_assemble-guides.yml') {
      validateFetchPublicationProducer({
        workflow, source, file, jobName: 'assemble', checkpointStepId: 'upload',
        readyCondition: "${{ steps.upload.outcome == 'success' && steps.reports.outcome == 'success' }}", errors,
      })
    }
    if (/build:zh-CN:site/.test(source) && !['_assemble-guides.yml', 'fetch-docs.yml'].includes(file)) {
      errors.push(`${file}: Chinese site-only build is reserved for the Chinese Guides source lane`)
    }

    const immutableTranslationToolingFiles = new Set([
      '_prepare-translation-batches.yml', '_translate-content-group.yml',
    ])
    if (immutableTranslationToolingFiles.has(file)) {
      const checkoutSteps = Object.values(workflow.jobs || {}).flatMap(job => Array.isArray(job?.steps) ? job.steps : [])
        .filter(step => String(step?.uses || '').startsWith('actions/checkout@'))
      if (checkoutSteps.length === 0 || checkoutSteps.some(step => step.with?.ref !== '${{ inputs.tooling_sha }}')) {
        errors.push(`${file}: translation tooling checkout must use exact inputs.tooling_sha`)
      }
    }

    if (publishingWorkflows.has(file)) {
      if (file === 'fetch-docs.yml' || file === 'translate-codex.yml' || file === 'publish-translation.yml') {
        const writableJobs = Object.entries(workflow.jobs || {}).filter(([, job]) => job?.permissions?.contents === 'write')
        const expected = TOP_LEVEL_WRITER_INVENTORY.get(file)
        if (workflow.permissions?.contents !== 'read' || workflow.permissions?.actions !== 'read' ||
            JSON.stringify(writableJobs.map(([name]) => name)) !== JSON.stringify(expected)) {
          errors.push(`${file}: Git writer inventory must be exactly ${expected.join(',')}`)
        }
      } else if (!/^  contents: write$/m.test(source)) {
        errors.push(`${file}: publishing workflow requires explicit contents: write`)
      }
    } else if (!/^  contents: read$/m.test(source)) {
      errors.push(`${file}: validation workflow must be read-only`)
    }

    // Reusable (`_`-prefixed) workflows are checked too: a writer must never be able to hide
    // behind the filename. Every reusable workflow that pushes declares its writer job in the
    // same inventory as the public ones.
    {
      const allowed = TOP_LEVEL_DIRECT_PUSH_JOBS.get(file) || new Set()
      const directPushJobs = []
      for (const [jobName, job] of Object.entries(workflow.jobs || {})) {
        if (/git(?:\s+-C\s+\S+)?\s+push\b/.test(JSON.stringify(job))) {
          directPushJobs.push(jobName)
          if (!allowed.has(jobName)) errors.push(`${file}: git push is forbidden outside the declared Git writer inventory: ${jobName}`)
          // A declared writer that authenticates its push with the built-in GITHUB_TOKEN must
          // effectively hold the contents write ceiling: the job's own pin overrides the
          // workflow ceiling, and a read-only pin makes every delivery push fail with 403.
          // Writers that push through a PAT or a GitHub App token carry their own scope and
          // are exempt.
          if (/x-access-token:\$\{GITHUB_TOKEN\}/.test(JSON.stringify(job))) {
            const effectiveContents = job?.permissions?.contents ?? workflow.permissions?.contents
            if (effectiveContents !== 'write') {
              errors.push(`${file}: Git writer job ${jobName} pushes with the built-in GITHUB_TOKEN but does not hold contents: write`)
            }
          }
        }
      }
      if (file === 'sync-master-tooling-to-dev.yml' && JSON.stringify(directPushJobs) !== JSON.stringify(['sync'])) {
        errors.push(`${file}: Git writer inventory must be exactly sync`)
      }
    }

    if (file === 'playwright.yml') {
      if (!workflow.on?.push || !workflow.on?.pull_request) {
        errors.push(`${file}: push and pull_request must both be declared under on`)
      }
      if (workflow.concurrency?.pull_request) {
        errors.push(`${file}: pull_request must not be nested under concurrency`)
      }
    }

    if (file === 'site-validation.yml') {
      if (workflow.on?.workflow_call !== null ||
          workflow.jobs?.sync_candidate_rehearsal?.if !== "${{ github.event_name == 'pull_request' || github.event_name == 'pull_request_review' }}" ||
          !workflow.concurrency?.group?.includes("github.event_name == 'pull_request_review' && format('-review-{0}', github.event.pull_request.head.sha)")) {
        errors.push(`${file}: approved translation reviews must isolate the site run and rehearse the merge preview`)
      }
      const classifierCheckout = namedJobStep(workflow, 'classify', 'Check out candidate')
      const comparisonFetch = namedJobStep(workflow, 'classify', 'Fetch comparison base')
      const comparisonRun = String(comparisonFetch?.run || '')
      if (classifierCheckout?.uses !== 'actions/checkout@v5' ||
          classifierCheckout?.with?.['fetch-depth'] !== 2 ||
          classifierCheckout?.with?.['sparse-checkout'] !== 'deploy/contracts' ||
          String(comparisonFetch?.if || '').trim() !== "${{ github.event_name != 'workflow_dispatch' || inputs.site == 'auto' || (inputs.site == 'all' && inputs.base_sha != '') }}" ||
          comparisonFetch?.env?.BASE_SHA !== '${{ inputs.base_sha || github.event.pull_request.base.sha || github.event.before || github.sha }}' ||
          comparisonFetch?.env?.PR_HEAD_SHA !== '${{ github.event.pull_request.head.sha }}' ||
          !/\[\[ "\$base_sha" =~ \^\[0-9a-f\]\{40\}\$ \]\]/.test(comparisonRun) ||
          !/\[\[ ! "\$base_sha" =~ \^0\{40\}\$ \]\][\s\S]*git cat-file -e "\$base_sha\^\{commit\}"/.test(comparisonRun) ||
          !/git fetch --no-tags --filter=blob:none --depth=1 origin -- "\$base_sha"/.test(comparisonRun)) {
        errors.push(`${file}: classifier must use a shallow sparse checkout and exact comparison-base fetch`)
      }
      for (const jobName of ['build_en', 'build_zh_cn']) {
        const steps = workflow.jobs?.[jobName]?.steps || []
        const checkout = steps.find(step => step?.uses === 'actions/checkout@v5')
        const sourceFetch = steps.find(step => step?.name === 'Fetch immutable Reference source commit')
        if (checkout?.with?.ref !== '${{ needs.classify.outputs.source_sha }}' ||
            checkout?.with?.['fetch-depth'] !== 0 ||
            sourceFetch) {
          errors.push(`${file}: ${jobName} must retain full history for per-record Reference source checkpoints`)
        }
      }
      const chineseBuildRuns = (workflow.jobs?.build_zh_cn?.steps || []).map(step => String(step?.run || '')).join('\n')
      const toolsCoverageRuns = (workflow.jobs?.tools_coverage?.steps || []).map(step => String(step?.run || '')).join('\n')
      if (!/build\/zh-CN\/build-provenance\.json[\s\S]*toolsSidebarReachable[\s\S]*docs-agents/.test(chineseBuildRuns) ||
          !/test "\$ZH_CN_RESULT" = success/.test(toolsCoverageRuns) ||
          /validate-guides-source-contract|validate-guides-coverage|validate-generated-sidebars|pnpm (?:run )?build:zh-CN/.test(toolsCoverageRuns)) {
        errors.push(`${file}: Chinese Tools validation must rely on the provenance-enforced Chinese build without unavailable source-state checks`)
      }
      const toolingChecks = [
        'pnpm check:localization-input-inventory',
        'pnpm check:lark-config',
        'pnpm check:reference-presentation',
        'pnpm check:reconciliation-policy',
      ]
      const toolingCheckRuns = (workflow.jobs?.tooling_checks?.steps || []).map(step => String(step?.run || '').trim())
      if (toolingChecks.some((command) => !toolingCheckRuns.includes(command))) {
        errors.push(`${file}: tooling_checks must run every tooling-consistency check`)
      }
      const toolingJob = workflow.jobs?.tooling_checks
      const guidesTests = 'node --test scripts/docs-workflow/master-tooling-sync-guides.test.js scripts/docs-workflow/fetch-guides-publish-mode.test.js'
      if (toolingJob?.if !== undefined || toolingJob?.['continue-on-error'] !== undefined ||
          !toolingJob?.steps?.some(step => step.run === guidesTests &&
            step.if === "github.event_name == 'pull_request' || github.event_name == 'pull_request_review'" && step['continue-on-error'] === undefined)) {
        errors.push(`${file}: tooling_checks must enforce the Guides sync and Fetch tests on pull requests`)
      }
      const referenceCommand = 'pnpm docs-tooling validate-reference --site zh-CN'
      const zhBuildRuns = (workflow.jobs?.build_zh_cn?.steps || []).map(step => String(step?.run || '').trim())
      const referenceJob = workflow.jobs?.reference_coverage
      const referenceNeeds = Array.isArray(referenceJob?.needs) ? referenceJob.needs : []
      const referenceRuns = (referenceJob?.steps || []).map(step => String(step?.run || '').trim()).join('\n')
      const referenceIndex = zhBuildRuns.indexOf(referenceCommand)
      const zhBuildIndex = zhBuildRuns.indexOf('pnpm build:zh-CN')
      if (referenceIndex < 0 || zhBuildIndex < 0 || referenceIndex > zhBuildIndex ||
          !referenceNeeds.includes('build_zh_cn') ||
          !/always\(\)/.test(String(referenceJob?.if || '')) ||
          referenceJob?.env?.ZH_CN_RESULT !== '${{ needs.build_zh_cn.result }}' ||
          !/test "\$ZH_CN_RESULT" = success/.test(referenceRuns)) {
        errors.push(`${file}: Chinese Reference validation must run before the Chinese build and in focused coverage`)
      }
      const englishReferenceCommand = 'pnpm docs-tooling validate-reference --site en'
      const enBuildRuns = (workflow.jobs?.build_en?.steps || []).map(step => String(step?.run || '').trim())
      const enReferenceIndex = enBuildRuns.indexOf(englishReferenceCommand)
      const enBuildIndex = enBuildRuns.indexOf('pnpm build:en')
      if (enReferenceIndex < 0 || enBuildIndex < 0 || enReferenceIndex > enBuildIndex) {
        errors.push(`${file}: English Reference validation must run before the English build`)
      }
      const cloudDocsJob = workflow.jobs?.cloud_docs_tests
      const cloudDocsRuns = (cloudDocsJob?.steps || []).map(step => String(step?.run || '').trim()).join('\n')
      const siteValidationJob = workflow.jobs?.site_validation
      const siteValidationNeeds = Array.isArray(siteValidationJob?.needs) ? siteValidationJob.needs : []
      const siteValidationRuns = (siteValidationJob?.steps || []).map(step => String(step?.run || '').trim()).join('\n')
      if (workflow.jobs?.classify?.outputs?.cloud_docs_tests !== '${{ steps.cloud_docs.outputs.cloud_docs_tests }}' ||
          cloudDocsJob?.if !== "needs.classify.outputs.cloud_docs_tests == 'true'" ||
          !/pnpm exec vitest run packages\/docs-tooling\/src\/cloud-docs --pool=forks --isolate --maxWorkers=1/.test(cloudDocsRuns) ||
          !siteValidationNeeds.includes('cloud_docs_tests') ||
          siteValidationJob?.env?.CLOUD_DOCS_TESTS_RESULT !== '${{ needs.cloud_docs_tests.result }}' ||
          !siteValidationRuns.includes('"$CLOUD_DOCS_TESTS_RESULT"')) {
        errors.push(`${file}: cloud_docs_tests must stay gated by classify.outputs.cloud_docs_tests and wired into site_validation`)
      }
      const localizedDocsJob = workflow.jobs?.localized_docs_tests
      const localizedDocsRuns = (localizedDocsJob?.steps || []).map(step => String(step?.run || '').trim()).join('\n')
      if (workflow.jobs?.classify?.outputs?.localized_docs_tests !== '${{ steps.localized_docs.outputs.localized_docs_tests }}' ||
          localizedDocsJob?.if !== "needs.classify.outputs.localized_docs_tests == 'true'" ||
          !/pnpm exec vitest run packages\/docs-tooling\/src\/localized-docs --pool=forks --isolate --maxWorkers=1/.test(localizedDocsRuns) ||
          !siteValidationNeeds.includes('localized_docs_tests') ||
          siteValidationJob?.env?.LOCALIZED_DOCS_TESTS_RESULT !== '${{ needs.localized_docs_tests.result }}' ||
          !siteValidationRuns.includes('"$LOCALIZED_DOCS_TESTS_RESULT"')) {
        errors.push(`${file}: localized_docs_tests must stay gated by classify.outputs.localized_docs_tests and wired into site_validation`)
      }
      const tocJob = workflow.jobs?.toc_tests
      const tocRuns = (tocJob?.steps || []).map(step => String(step?.run || '').trim()).join('\n')
      if (workflow.jobs?.classify?.outputs?.toc_tests !== '${{ steps.toc.outputs.toc_tests }}' ||
          tocJob?.if !== "needs.classify.outputs.toc_tests == 'true'" ||
          !/pnpm exec vitest run packages\/docs-tooling\/src\/toc --pool=forks --isolate --maxWorkers=1/.test(tocRuns) ||
          !siteValidationNeeds.includes('toc_tests') ||
          siteValidationJob?.env?.TOC_TESTS_RESULT !== '${{ needs.toc_tests.result }}' ||
          !siteValidationRuns.includes('"$TOC_TESTS_RESULT"')) {
        errors.push(`${file}: toc_tests must stay gated by classify.outputs.toc_tests and wired into site_validation`)
      }
    }

    if (file === 'sync-dev-to-release.yml') {
      const observer = workflow.jobs?.observe
      const checkout = observer?.steps?.[0]
      const expected = ['sync master tooling to dev', 'fetch lark docs', 'publish translation']
      if (JSON.stringify(workflow.on?.workflow_run?.workflows) !== JSON.stringify(expected) ||
          JSON.stringify(workflow.on?.workflow_run?.branches) !== '["master"]' ||
          JSON.stringify(workflow.on?.workflow_run?.types) !== '["completed"]' ||
          Object.keys(workflow.on || {}).sort().join(',') !== 'workflow_dispatch,workflow_run' ||
          Object.keys(workflow.on?.workflow_dispatch?.inputs || {}).sort().join() !== 'operation,run_ids' ||
          workflow.on?.workflow_dispatch?.inputs?.operation?.default !== 'observe' ||
          Object.keys(workflow.jobs || {}).sort().join() !== 'advance,observe' || observer?.permissions ||
          workflow.env || observer?.environment || observer?.outputs?.proposal !== '${{ steps.verify.outputs.proposal }}' ||
          observer?.outputs?.target !== '${{ steps.verify.outputs.target }}' ||
          Object.keys(workflow.permissions || {}).sort().join(',') !== 'actions,contents,pull-requests,statuses' ||
          Object.values(workflow.permissions || {}).some(value => value !== 'read') ||
          checkout?.uses !== 'actions/checkout@v5' || checkout?.with?.ref !== '${{ github.sha }}' ||
          checkout?.with?.['persist-credentials'] !== false || checkout?.with?.['fetch-depth'] !== 0 ||
          !observer?.if?.includes("github.ref == 'refs/heads/master'") ||
          !observer?.steps?.some(step => step.id === 'verify' && step.run === 'node scripts/docs-workflow/release-sync-actions.js') ||
          /secrets\s*[.\[]|github\.event\.workflow_run\.head_sha/i.test(JSON.stringify(observer))) {
        errors.push(`${file}: release observation requires trusted master tooling and read-only source evidence`)
      }
      const writer = workflow.jobs?.advance
      const [fresh, push, retain] = writer?.steps || []
      const condition = [
        "needs.observe.result == 'success'", "needs.observe.outputs.proposal != ''",
        "github.ref == 'refs/heads/master'", 'github.ref_protected', "github.run_attempt == '1'",
        "(vars.RELEASE_SYNC_MODE == 'write' || vars.RELEASE_SYNC_MODE == 'initialize')",
      ].join(' && ')
      const controls = ['RELEASE_SYNC_MODE', 'RELEASE_SYNC_INITIAL_SHA', 'RELEASE_CHECK_RULESET', 'RELEASE_GUARD_RULESET']
      if (writer?.name !== 'advance ${{ needs.observe.outputs.target }}' ||
          writer?.needs !== 'observe' || writer?.environment !== 'release-sync' ||
          writer?.if !== condition || writer?.['runs-on'] !== 'ubuntu-latest' ||
          writer?.env || writer?.container || writer?.services || writer?.defaults ||
          JSON.stringify(writer?.permissions) !== '{"actions":"read","contents":"write","statuses":"write"}' ||
          writer?.steps?.length !== 3 || JSON.stringify(fresh) !== JSON.stringify(checkout) ||
          push?.name !== 'Verify live controls and advance release once' ||
          push?.run !== 'node scripts/docs-workflow/release-sync-push.js' || push?.shell || push?.if ||
          push?.['working-directory'] || push?.['continue-on-error'] || writer?.['continue-on-error'] ||
          push?.env?.GH_TOKEN !== '${{ github.token }}' ||
          push?.env?.RELEASE_PROPOSAL !== '${{ needs.observe.outputs.proposal }}' ||
          controls.some(key => push?.env?.[key] !== '${{ vars.' + key + ' }}') ||
          Object.keys(push?.env || {}).length !== controls.length + 2 ||
          retain?.uses !== 'actions/upload-artifact@v6' || retain?.if !== 'always()' ||
          retain?.with?.path !== '${{ runner.temp }}/release-write.json' ||
          /secrets\s*[.\[]/i.test(source)) {
        errors.push(`${file}: release writes require an isolated Actions token job, protected master and a verified proposal`)
      }
    }

    if (file === 'sync-master-tooling-to-dev.yml') {
      const checkout = namedJobStep(workflow, 'sync', 'Check out workflow tooling')
      if (checkout?.uses !== 'actions/checkout@v5' ||
          checkout?.with?.ref !== '${{ github.sha }}' ||
          checkout?.with?.['fetch-depth'] !== 0 ||
          checkout?.with?.filter !== 'blob:none') {
        errors.push(`${file}: tooling sync must retain the full commit graph without downloading historical blobs`)
      }
    }

    if (file === '_fetch-content-group.yml') {
      const requiredPatterns = [
        [/^  workflow_call:$/m, 'must be a workflow_call reusable workflow'],
        [/actions\/checkout@v5[\s\S]*ref: \$\{\{ inputs\.master_sha \}\}/, 'must check out the immutable master_sha input'],
        [/restore-generated-state\.sh --exact --ref "\$DEV_BASELINE_SHA"/, 'must exactly restore generated state from the immutable baseline SHA'],
        [/name: Restore generated state from dev baseline[\s\S]*name: Prepare selected content group workspace[\s\S]*prepare-content-group-workspace\.js "\$SITE" "\$GROUP"[\s\S]*name: Fetch content group/, 'must prepare the selected site group after baseline restore and before generation'],
        [/create-checkpoint-artifact\.js/, 'must create a checkpoint artifact'],
        [/validate-checkpoint-artifact\.js/, 'must validate the checkpoint artifact'],
        [/actions\/upload-artifact@v6/, 'must upload the checkpoint artifact'],
      ]
      for (const [pattern, message] of requiredPatterns) if (!pattern.test(source)) errors.push(`${file}: ${message}`)
      const steps = workflow.jobs?.produce?.steps || []
      const snapshotIndex = steps.findIndex(step => step.name === 'Update content snapshots')
      const inventoryIndex = steps.findIndex(step => step.name === 'Generate revision inventory')
      const checkpointIndex = steps.findIndex(step => step.name === 'Create source checkpoint artifact')
      const inventory = steps[inventoryIndex]
      const inventoryRun = String(inventory?.run || '')
      const report = steps.find(step => step.name === 'Upload revision inventory report')
      const reportPaths = String(report?.with?.path || '')
      const englishCondition = "${{ inputs.site == 'en' }}"
      if (!(snapshotIndex >= 0 && snapshotIndex < inventoryIndex && inventoryIndex < checkpointIndex) ||
        !/pnpm docs-tooling "\$\{inventory_args\[@\]\}"/.test(inventoryRun) ||
        !/revision-inventory build/.test(inventoryRun) ||
        !/--output "generated\/en\/manifests\/lark-revisions\/\$GROUP\.json"/.test(inventoryRun) ||
        !/--report-dir "tmp\/docs-tooling\/revision-diff"/.test(inventoryRun) ||
        !/--source-run-id "\$GITHUB_RUN_ID"/.test(inventoryRun) ||
        !/--generated-at "\$GENERATED_AT"/.test(inventoryRun)) {
        errors.push(`${file}: English producer must generate the selected revision inventory`)
      }
      if (String(inventory?.if || '').trim() !== englishCondition || String(report?.if || '').trim() !== englishCondition) {
        errors.push(`${file}: revision inventory generation and report upload must be English-only`)
      }
      if (!/baseline_path="tmp\/docs-tooling\/revision-baseline\/\$GROUP\.json"/.test(inventoryRun) ||
        !/baseline_source="\$BASELINE_DIR\/generated\/en\/manifests\/lark-revisions\/\$GROUP\.json"/.test(inventoryRun) ||
        !/if \[\[ -f "\$baseline_source" \]\]; then[\s\S]*cp -- "\$baseline_source" "\$baseline_path"/.test(inventoryRun) ||
        !/--baseline "tmp\/docs-tooling\/revision-baseline\/\$GROUP\.json"/.test(inventoryRun)) {
        errors.push(`${file}: revision inventory baseline must use the exact safe repository-relative path`)
      }
      if (!/getContentGroup\(process\.env\.GROUP, process\.env\.SITE\)/.test(inventoryRun) ||
        !/sourceSnapshots: group\.sourceSnapshots, hasLarkSources: group\.hasLarkSources/.test(inventoryRun) ||
        !/JSON\.parse\(process\.argv\[1\]\)\.sourceSnapshots\.join\(","\)/.test(inventoryRun) ||
        !/hasLarkSources\)\)' \"\$group_facts\"\)\" == \"true\" && -z \"\$SNAPSHOTS\"/.test(inventoryRun) ||
        !/inventory_args\+\=\(--snapshot "\$SNAPSHOTS"\)/.test(inventoryRun) ||
        /APP_ID|APP_SECRET|fetch-lark|publish-group|update-lark-doc-snapshot|update-sdk-reference-snapshots/.test(inventoryRun) ||
        Object.keys(inventory?.env || {}).some(name => /APP_ID|APP_SECRET|FEISHU/i.test(name))) {
        errors.push(`${file}: revision inventory step must derive snapshots from the group contract and must not receive Feishu credentials`)
      }
      if (!report || report.uses !== 'actions/upload-artifact@v6' || report.with?.['if-no-files-found'] !== 'error' ||
        !reportPaths.includes('generated/en/manifests/lark-revisions/${{ inputs.group }}.json') ||
        !reportPaths.includes('tmp/docs-tooling/revision-diff/${{ inputs.group }}.json') ||
        !reportPaths.includes('tmp/docs-tooling/revision-diff/${{ inputs.group }}.md')) {
        errors.push(`${file}: English producer must upload revision JSON and Markdown reports`)
      }
      // Shared-docs whole-manual producers (design 10 R2-b): one facts step feeds the
      // fail-closed lane gates — upstream checkout + scratch preparation, the image
      // upload, and the Lark snapshot skip. Removing any gate must fail the policy.
      const validateIndex = steps.findIndex(step => step.name === 'Validate content group')
      const factsIndex = steps.findIndex(step => step.name === 'Compute content group facts')
      const factsRun = String(steps[factsIndex]?.run || '')
      const prepareUpstreamIndex = steps.findIndex(step => step.name === 'Prepare shared-docs upstream checkout')
      const prepareUpstreamRun = String(steps[prepareUpstreamIndex]?.run || '')
      const uploadImagesIndex = steps.findIndex(step => step.name === 'Upload shared manual images')
      const uploadImages = steps[uploadImagesIndex]
      const uploadImagesRun = String(uploadImages?.run || '')
      const snapshotRun = String(steps[snapshotIndex]?.run || '')
      if (!(validateIndex >= 0 && validateIndex < factsIndex && factsIndex < prepareUpstreamIndex && prepareUpstreamIndex < snapshotIndex) ||
        !/getContentGroup\(process\.env\.GROUP, process\.env\.SITE\)/.test(factsRun) ||
        !/hasLarkSources: group\.hasLarkSources, hasSharedSources: group\.hasSharedSources/.test(factsRun) ||
        !/GROUP_HAS_LARK_SOURCES=/.test(factsRun) ||
        !/GROUP_HAS_SHARED_SOURCES=/.test(factsRun)) {
        errors.push(`${file}: the producer must derive its lane gates from the content group facts`)
      }
      if (prepareUpstreamIndex < 0 ||
        !/\[\[ "\$GROUP_HAS_SHARED_SOURCES" != true \]\]/.test(prepareUpstreamRun) ||
        !/prepare-shared-upstream\.js --group "\$GROUP" --output "\$RUNNER_TEMP\/shared-upstream\/web-content"/.test(prepareUpstreamRun) ||
        !/DOCS_TOOLING_SHARED_UPSTREAM=\$RUNNER_TEMP\/shared-upstream\/web-content/.test(prepareUpstreamRun) ||
        !/DOCS_TOOLING_SHARED_SCRATCH=\$RUNNER_TEMP\/shared-image-scratch/.test(prepareUpstreamRun)) {
        errors.push(`${file}: shared-docs producers must prepare a verified upstream checkout and image scratch`)
      }
      if (uploadImagesIndex < 0 ||
        !/\[\[ "\$GROUP_HAS_SHARED_SOURCES" != true \]\]/.test(uploadImagesRun) ||
        !/upload-images --group "\$GROUP"/.test(uploadImagesRun) ||
        !/--record "generated\/en\/manifests\/shared-manuals\/\$GROUP\.json"/.test(uploadImagesRun) ||
        !/--scratch "\$RUNNER_TEMP\/shared-image-scratch"/.test(uploadImagesRun) ||
        !/IMAGE_BED_URL/.test(Object.keys(uploadImages?.env || {}).join(' '))) {
        errors.push(`${file}: shared-docs producers must upload their attested image scratch before publication`)
      }
      if (!/\[\[ "\$GROUP_HAS_LARK_SOURCES" != true \]\]/.test(snapshotRun) ||
        /"\$GROUP" != rest/.test(snapshotRun) ||
        !/update-lark-doc-snapshot\.js --manual guides/.test(snapshotRun) ||
        !/update-sdk-reference-snapshots\.sh "\$GROUP"/.test(snapshotRun)) {
        errors.push(`${file}: snapshot promotion must skip spec-generated and shared-docs groups through the group facts`)
      }
      if (/git-auto-commit|git push(?:\s+--force|[^\n]*\s--force)|git push\b/.test(source)) {
        errors.push(`${file}: producer must not publish or push content`)
      }
    }

    if (file === '_prepare-translation-batches.yml') {
      const requiredPatterns = [
        [/^      candidate_counts: \{ value: '\$\{\{ jobs\.prepare\.outputs\.candidate_counts \}\}' \}$/m, 'must expose translation candidate counts'],
        [/^      candidate_counts: \$\{\{ steps\.summary\.outputs\.candidate_counts \}\}$/m, 'must map prepare candidate counts from the summary step'],
        [/^            candidate_counts: JSON\.stringify\(summary\.candidateCounts\),$/m, 'must emit classified translation candidate counts'],
        [/SOURCE_BASELINE_SHA: \$\{\{ inputs\.source_baseline_sha \}\}[\s\S]*SOURCE_CHECKPOINT_SHA: \$\{\{ inputs\.source_checkpoint_sha \}\}[\s\S]*TARGET_BASELINE_SHA: \$\{\{ inputs\.target_baseline_sha \|\| inputs\.source_checkpoint_sha \}\}[\s\S]*TOOLING_SHA: \$\{\{ inputs\.tooling_sha \}\}/, 'must bind separate source baseline, source checkpoint, target baseline, and tooling identities'],
        [/git worktree add --detach "\$target_baseline_dir" "\$TARGET_BASELINE_SHA"[\s\S]*materialize-translation-baseline\.js[\s\S]*--baseline "\$target_baseline_dir"[\s\S]*--target "\$TRANSLATION_TARGET"[\s\S]*--group "\$GROUP"[\s\S]*manifest\.js/, 'must materialize target baseline translation state before deterministic batching'],
        [/restore-generated-state\.sh --exact --ref "\$SOURCE_CHECKPOINT_SHA" --except "\$restore_except"/, 'must keep target-side translation state on the target baseline while restoring the source checkpoint'],
        [/diff -r "\$GITHUB_WORKSPACE\/\$parity_root" "\$target_baseline_dir\/\$parity_root"/, 'must verify target-side baseline parity before deterministic batching'],
        [/sourceChanges\.js --repository "\$GITHUB_WORKSPACE" --source-baseline-sha "\$SOURCE_BASELINE_SHA" --source-checkpoint-sha "\$SOURCE_CHECKPOINT_SHA" --target "\$TRANSLATION_TARGET" --group "\$GROUP" --output tmp\/source-changes\.json/, 'must derive durable batches from the group-scoped dev source checkpoint diff'],
        [/manifest\.js[\s\S]*--source-changes tmp\/source-changes\.json/, 'must build the durable pending set from current source changes'],
      ]
      for (const [pattern, message] of requiredPatterns) if (!pattern.test(source)) errors.push(`${file}: ${message}`)
      if (/git diff[^\n]*(?:TOOLING_SHA|MASTER_SHA|tooling_sha)/.test(source)) {
        errors.push(`${file}: tooling identity must never be a source-delta endpoint`)
      }
    }

    if (file === '_translate-content-group.yml') {
      validateTranslationReadyProducer({workflow, source, file, errors})
      const requiredPatterns = [
        [/SOURCE_BASELINE_SHA: \$\{\{ inputs\.source_baseline_sha \}\}[\s\S]*SOURCE_CHECKPOINT_SHA: \$\{\{ inputs\.source_checkpoint_sha \}\}[\s\S]*TARGET_BASELINE_SHA: \$\{\{ inputs\.target_baseline_sha \|\| inputs\.source_checkpoint_sha \}\}[\s\S]*TOOLING_SHA: \$\{\{ inputs\.tooling_sha \}\}/, 'must bind separate source baseline, source checkpoint, target baseline, and tooling identities'],
        [/materialize-translation-baseline\.js[\s\S]*--baseline "\$BASELINE_DIR"[\s\S]*--target "\$TRANSLATION_TARGET"[\s\S]*--group "\$GROUP"/, 'must materialize selected target translation state before bootstrap resolution'],
        [/restore-generated-state\.sh --exact --ref "\$SOURCE_CHECKPOINT_SHA" --except "\$restore_except"/, 'must keep target-side translation state on the target baseline while restoring the source checkpoint'],
        [/diff -r "\$GITHUB_WORKSPACE\/\$parity_root" "\$BASELINE_DIR\/\$parity_root"/, 'must verify target-side baseline parity before reconciliation'],
        [/sourceChanges\.js --repository "\$GITHUB_WORKSPACE" --source-baseline-sha "\$SOURCE_BASELINE_SHA" --source-checkpoint-sha "\$SOURCE_CHECKPOINT_SHA" --target "\$TRANSLATION_TARGET" --group "\$GROUP" --output tmp\/source-changes\.json/, 'must derive translation candidates from the group-scoped dev source checkpoint diff'],
        [/prepare-reconciliation-plan\.js[\s\S]*--target "\$TRANSLATION_TARGET"[\s\S]*apply-reconciliation-plan\.js[\s\S]*--source-checkpoint-sha "\$SOURCE_CHECKPOINT_SHA"[\s\S]*--target-baseline-sha "\$TARGET_BASELINE_SHA"/, 'reconciliation application must receive the exact translation target and immutable identities'],
        [/manifest\.js[\s\S]*--source-changes tmp\/source-changes\.json/, 'must prioritize current source changes and preserve reconciliation metadata'],
        [/manifest\.js[\s\S]*--mode "\$EFFECTIVE_TRANSLATION_MODE"/, 'must build candidates with the resolved bootstrap mode'],
        [/bootstrap-state\.js resolve[\s\S]*--summary-file tmp\/bootstrap-decision\.json[\s\S]*Requested mode:[\s\S]*Effective mode:[\s\S]*Decision:/, 'must fail closed and summarize bootstrap repair before paid translation'],
        [/steps\.reconciliation\.outputs\.has_mutation == 'true'/, 'must create checkpoints for deletion-only translation mutations'],
        [/\(steps\.agents\.outputs\.failed_count \|\| '0'\) != '0'/, 'must create checkpoints for batches that only record failed translations'],
        [/translation-checkpoint-\$\{\{ inputs\.target \}\}-\$\{\{ inputs\.group \}\}/, 'checkpoint artifacts must include target and group'],
        [/translation-baseline-\$\{\{ inputs\.target \}\}-\$\{\{ inputs\.group \}\}/, 'baseline artifacts must include target and group'],
        [/translation-report-\$\{\{ inputs\.target \}\}-\$\{\{ inputs\.group \}\}/, 'report artifacts must include target and group'],
        [/translation-recovery-\$\{\{ inputs\.target \}\}-\$\{\{ inputs\.group \}\}/, 'recovery artifacts must include target and group'],
      ]
      for (const [pattern, message] of requiredPatterns) if (!pattern.test(source)) errors.push(`${file}: ${message}`)
      if (/git diff[^\n]*(?:TOOLING_SHA|MASTER_SHA|tooling_sha)/.test(source)) {
        errors.push(`${file}: tooling identity must never be a source-delta endpoint`)
      }

      const steps = workflow.jobs?.translate?.steps || []
      const paidWorkOrder = [
        'Validate immutable inputs',
        'Materialize source checkpoint and baseline',
        'Materialize target baseline translation state',
        'Prepare and apply translation reconciliation',
        'Resolve effective translation mode',
        'Build group translation manifest',
        'Resolve current recovery compatibility',
        'Run translation agents',
      ].map(name => steps.findIndex(step => step.name === name))
      if (paidWorkOrder.some(index => index < 0) || paidWorkOrder.some((index, position) => position > 0 && index <= paidWorkOrder[position - 1])) {
        errors.push(`${file}: paid translation must follow immutable identity, source delta, mode, and manifest validation`)
      }
      const recoveryPreflight = steps.find(step => step.name === 'Resolve current recovery compatibility')
      const recoveryCondition = String(recoveryPreflight?.if || '')
      const recoveryRun = String(recoveryPreflight?.run || '')
      if (!/inputs\.recovery_run_id != ''/.test(recoveryCondition) || !/inputs\.recovery_bundle_artifact_name != ''/.test(recoveryCondition) ||
          !/recovery-preflight\.js/.test(recoveryRun) || !/--allow-full-retranslate "\$\{\{ inputs\.allow_full_retranslate \}\}"/.test(recoveryRun)) {
        errors.push(`${file}: every requested recovery path must pass the full-retranslation admission gate before agents`)
      }
      const numbered = steps.find(step => step.name === 'Validate translated batch outputs')
      const unbatched = steps.find(step => step.name === 'Validate unbatched translated group')
      const checkpoint = steps.find(step => step.name === 'Create validated translation checkpoints')
      const numberedCondition = String(numbered?.if || '')
      const numberedRun = String(numbered?.run || '')
      const unbatchedCondition = String(unbatched?.if || '')
      const unbatchedRun = String(unbatched?.run || '')
      const checkpointRun = String(checkpoint?.run || '')
      const candidateIdentity = {
        ZDOC_PROVENANCE_CANDIDATE_TARGET: '${{ inputs.target }}',
        ZDOC_PROVENANCE_CANDIDATE_TOOLING_SHA: '${{ inputs.tooling_sha }}',
        ZDOC_PROVENANCE_CANDIDATE_SOURCE_SHA: '${{ inputs.source_checkpoint_sha }}',
      }
      validateTargetBranches(steps.map(step => String(step?.run || '')).join('\n'), file, errors)
      const normalizeCondition = value => String(value || '').trim().replace(/\s+/g, ' ')
      const expectedNumberedCondition = "${{ inputs.should_translate && inputs.group == 'guides' && inputs.batch_number > 0 && ((steps.agents.outputs.translated_count || '0') != '0' || (steps.agents.outputs.failed_count || '0') != '0' || steps.reconciliation.outputs.has_mutation == 'true') }}"
      const expectedUnbatchedCondition = "${{ inputs.should_translate && inputs.batch_number == 0 && ((steps.agents.outputs.translated_count || '0') != '0' || (steps.agents.outputs.failed_count || '0') != '0' || steps.reconciliation.outputs.has_mutation == 'true' || steps.mode.outputs.bootstrap_status == 'safe_repair') }}"

      if (!numbered || normalizeCondition(numberedCondition) !== normalizeCondition(expectedNumberedCondition)) {
        errors.push(`${file}: numbered Guides batches must use the dedicated mutation-aware local validation step`)
      }
      if (/mdx-parse|validate-mdx/.test(numberedRun)) errors.push(`${file}: numbered Guides batches must not run full-tree MDX parsing`)
      if (/validate-translated-coverage/.test(numberedRun)) errors.push(`${file}: numbered Guides batches must not run full-tree translated coverage`)
      if (/pnpm\s+run\s+build/.test(numberedRun)) errors.push(`${file}: numbered Guides batches must not run a full documentation build`)
      // The canonical batch input must live in RUNNER_TEMP, outside the
      // repository tree the translation agents operate against; a workspace
      // tmp/ copy is agent-reachable pipeline state and must be rejected.
      if (!/translation-batch-input\.js validate --input "\$RUNNER_TEMP\/translation-batch-input\.json"/.test(numberedRun)) {
        errors.push(`${file}: numbered Guides batches must validate the canonical batch input`)
      }
      if (!/validate-translation-batch-outputs\.js[\s\S]*--manifest tmp\/translation-manifest\.json[\s\S]*--report tmp\/translation-report\.json[\s\S]*--batch-input "\$RUNNER_TEMP\/translation-batch-input\.json"[\s\S]*--workspace "\$GITHUB_WORKSPACE"[\s\S]*--baseline "\$BASELINE_DIR"[\s\S]*--reconciliation-plan tmp\/reconciliation-plan\.json[\s\S]*--agents-outcome "\$AGENTS_OUTCOME"[\s\S]*--translated-count "\$TRANSLATED_COUNT"[\s\S]*--failed-count "\$FAILED_COUNT"[\s\S]*--remaining-count "\$REMAINING_COUNT"/.test(numberedRun)) {
        errors.push(`${file}: numbered Guides batches must validate agent report evidence and exact candidate output files`)
      }

      if (!unbatched || normalizeCondition(unbatchedCondition) !== normalizeCondition(expectedUnbatchedCondition)) {
        errors.push(`${file}: full translated validation must be restricted to unbatched runs`)
      }
      const bootstrapMarker = steps.find(step => step.name === 'Mark completed translation bootstrap')
      const expectedBootstrapMarkerCondition = "${{ inputs.should_translate && inputs.batch_number == 0 && (steps.mode.outputs.effective_mode == 'full' || steps.mode.outputs.bootstrap_status == 'safe_repair') && (steps.agents.outputs.remaining_count || '0') == '0' && steps.unbatched_validation.outcome == 'success' && inputs.target != 'ja-JP' }}"
      if (unbatched?.id !== 'unbatched_validation' || normalizeCondition(bootstrapMarker?.if) !== normalizeCondition(expectedBootstrapMarkerCondition)) {
        errors.push(`${file}: bootstrap markers must require batch zero, full or safe repair mode, zero remaining work, successful validation, and non-Japanese target`)
      }
      const candidateNames = Object.keys(candidateIdentity)
      const candidateIdentityIsExact = candidateNames.every(name => unbatched?.env?.[name] === candidateIdentity[name])
      const leaksCandidateIdentity = steps.some(step => step !== unbatched && candidateNames.some(name =>
        Object.hasOwn(step?.env || {}, name) || String(step?.run || '').includes(name)))
      if (!candidateIdentityIsExact || leaksCandidateIdentity) {
        errors.push(`${file}: candidate provenance must receive exact target, tooling, and source identities only in unbatched validation`)
      }
      if (!/validate-unbatched-translation-outputs\.js[\s\S]*--manifest tmp\/translation-manifest\.json[\s\S]*--report tmp\/translation-report\.json[\s\S]*--workspace "\$GITHUB_WORKSPACE"[\s\S]*--baseline "\$BASELINE_DIR"[\s\S]*--agents-outcome "\$AGENTS_OUTCOME"[\s\S]*--translated-count "\$TRANSLATED_COUNT"[\s\S]*--failed-count "\$FAILED_COUNT"[\s\S]*--remaining-count "\$REMAINING_COUNT"/.test(unbatchedRun)) {
        errors.push(`${file}: unbatched translations must authenticate terminal agent reports and target-owned outputs`)
      }
      if (!/validate-unbatched-translation-outputs\.js[\s\S]*if \[\[ "\$TRANSLATION_TARGET" == ja-JP && "\$FAILED_COUNT" != 0 \]\]; then[\s\S]*validate-group\.js --target "\$TRANSLATION_TARGET" --group "\$GROUP" --allow-pending[\s\S]*else[\s\S]*validate-group\.js --target "\$TRANSLATION_TARGET" --group "\$GROUP"[\s\S]*fi/.test(unbatchedRun)) {
        errors.push(`${file}: only authenticated unbatched Japanese failures may bypass strict translation freshness`)
      }
      if (!/node scripts\/translation\/validate-group\.js --target "\$TRANSLATION_TARGET" --group "\$GROUP"/.test(unbatchedRun)) {
        errors.push(`${file}: unbatched translations must use group-local target validation`)
      }
      if (/validate-reference|reference-manifest|build:(?:en|zh-CN)/.test(unbatchedRun)) {
        errors.push(`${file}: group-local translation validation must not run whole-locale validation or site builds`)
      }
      for (const step of steps) {
        if (containsFullValidationCommand(step?.run)) errors.push(`${file}: translation producer must not run whole-site build commands`)
      }
      if (/--validation-command/.test(checkpointRun)) errors.push(`${file}: translation checkpoints must not attest a whole-site build`)
      if (!/validate-checkpoint-artifact\.js --artifact "\$BASELINE_CHECKPOINT_DIR"/.test(checkpointRun) || !/validate-checkpoint-artifact\.js --artifact "\$CHECKPOINT_DIR"/.test(checkpointRun)) {
        errors.push(`${file}: translation checkpoints must validate baseline and result artifact integrity`)
      }
      if (!/if \(\( \$\{\{ inputs\.batch_number \}\} > 0 \)\) && \[\[ "\$GROUP" == guides \]\]; then[\s\S]*validate-translation-batch\.js[\s\S]*--artifact "\$CHECKPOINT_DIR"[\s\S]*--baseline "\$BASELINE_CHECKPOINT_DIR"[\s\S]*--batch-number "\$\{\{ inputs\.batch_number \}\}"[\s\S]*--batch-count "\$\{\{ inputs\.batch_count \}\}"[\s\S]*\n\s*fi/.test(checkpointRun)) {
        errors.push(`${file}: numbered Guides checkpoints must validate baseline/result pair identity`)
      }
    }

    if (file === '_publish-translation-batches.yml') {
      const steps = workflow.jobs?.publish?.steps || []
      for (const input of ['source_commit_sha', 'expected_target_sha']) {
        if (workflow.on?.workflow_call?.inputs?.[input]?.required !== true) errors.push(`${file}: publisher must require authenticated source and target identities`)
      }
      const requiredNames = [
        'Validate Guides translation batch identities',
        'Apply Guides translation batches to staging',
        'Push Guides translation staging ref',
        'Validate combined Guides translation',
        'Promote validated Guides translation',
        'Clean up Guides translation staging ref',
        'Write Guides translation publication report',
        'Upload Guides translation publication report',
        'Emit Guides translation publication result',
      ]
      const present = steps.filter(step => requiredNames.includes(step.name)).map(step => step.name)
      if (present.length !== requiredNames.length || present.some((name, index) => name !== requiredNames[index])) errors.push(`${file}: required staging publisher steps are missing or out of order`)
      const byName = new Map(steps.map(step => [step.name, step]))
      const initialize = String(byName.get('Initialize Guides translation publisher')?.run || '')
      if (!/! -L "\$trusted_root"/.test(initialize) || !/realpath -e -- "\$trusted_root"/.test(initialize) || !/stat -c '%u' -- "\$trusted_root"/.test(initialize) || !/id -u/.test(initialize)) errors.push(`${file}: publisher trusted root must be real, private, and owned by the runner user`)
      const capture = byName.get('Capture Guides translation publication identities')
      const captureIndex = steps.indexOf(capture)
      const installIndex = steps.findIndex(step => step.name === 'Install immutable master tooling')
      const downloadIndex = steps.findIndex(step => step.name === 'Download Guides translation checkpoints')
      if (!capture || captureIndex < 0 || installIndex < 0 || downloadIndex < 0 || installIndex >= captureIndex || captureIndex >= downloadIndex || !/createInitialPublisherState/.test(capture.run || '') || !/SOURCE_COMMIT_SHA/.test(capture.run || '') || !/EXPECTED_TARGET_SHA/.test(capture.run || '') || !/refs\/remotes\/origin\/\$TARGET_BRANCH\^\{commit\}/.test(capture.run || '')) errors.push(`${file}: publisher must install tooling, then authenticate and persist source and target identities before artifact download`)
      const resolveArtifacts = byName.get('Resolve Guides translation artifact pairs')
      const resolveIndex = steps.indexOf(resolveArtifacts)
      const baselineDownloadIndex = steps.findIndex(step => step.name === 'Download Guides translation baselines')
      const identitiesIndex = steps.indexOf(byName.get(requiredNames[0]))
      const resolution = String(resolveArtifacts?.run || '')
      if (!(downloadIndex < resolveIndex && baselineDownloadIndex < resolveIndex && resolveIndex < identitiesIndex) ||
          !/translation-artifact-pairs\.js/.test(resolution) ||
          !/--target "\$TRANSLATION_TARGET"/.test(resolution) ||
          !/--group "\$GROUP"/.test(resolution) ||
          !/--run-id "\$GITHUB_RUN_ID"/.test(resolution) ||
          !/--output "\$ARTIFACT_PAIRS_MANIFEST"/.test(resolution)) {
        errors.push(`${file}: publisher must resolve locale-qualified artifact pairs before extraction`)
      }
      for (const name of requiredNames.slice(5)) if (String(byName.get(name)?.if || '') !== '${{ always() }}') errors.push(`${file}: cleanup, report, upload, and result steps must always run`)

      const identities = String(byName.get(requiredNames[0])?.run || '')
      const apply = String(byName.get(requiredNames[1])?.run || '')
      const push = String(byName.get(requiredNames[2])?.run || '')
      const validation = String(byName.get(requiredNames[3])?.run || '')
      const promotion = String(byName.get(requiredNames[4])?.run || '')
      const cleanup = String(byName.get(requiredNames[5])?.run || '')
      const report = String(byName.get(requiredNames[6])?.run || '')
      const result = String(byName.get(requiredNames[8])?.run || '')
      const publisherHelperPath = path.join(process.cwd(), 'scripts', 'docs-workflow', 'translation-staging-publisher.js')
      const publisherHelper = fs.existsSync(publisherHelperPath) ? fs.readFileSync(publisherHelperPath, 'utf8') : ''
      if (!/translation-batch-set\.js plan/.test(identities) || !/PAIRS_MANIFEST/.test(identities) || !/ARTIFACT_PAIRS_MANIFEST/.test(identities) || !/--expected-target-sha/.test(identities) || !/--source-checkpoint-sha/.test(identities) || !/preflight-checkpoint-archive\.js/.test(identities) || !/bindPublisherBatchIdentity/.test(identities) || /translation-(?:checkpoint|baseline)-\$GROUP-\$\{GITHUB_RUN_ID\}/.test(identities) || /git fetch/.test(identities)) errors.push(`${file}: publisher must preflight and extract every resolved locale-qualified pair before staging`)
      if (!/translation-staging-publisher/.test(apply) || !/applyPhase/.test(apply) || !/prepareStagingWorktree/.test(publisherHelper) || !/applyTranslationBatch/.test(publisherHelper) || !/commitAppliedBatch/.test(publisherHelper)) errors.push(`${file}: publisher must use one detached worktree and apply and commit batches in order`)
      if (!/translation-staging-publisher/.test(push) || !/pushPhase/.test(push) || !/deterministicStagingRef/.test(publisherHelper) || !/pushStagingRef/.test(publisherHelper) || !/probeRemoteStaging/.test(publisherHelper)) errors.push(`${file}: publisher must push and reconcile the exact deterministic Guides staging ref`)
      if (!/restore-generated-state\.sh --exact --ref "\$staged_sha"/.test(validation) || !/validate-guides-translation-staging\.js/.test(validation) || !/--expected-target-sha "\$EXPECTED_TARGET_SHA"/.test(validation) || !/--trusted-root/.test(validation) || !/recordValidationInfrastructureFailure/.test(validation)) errors.push(`${file}: publisher must restore and validate the exact combined staged SHA through the fixed wrapper with retained failure evidence`)
      if (containsFullValidationCommand(validation)) errors.push(`${file}: combined staging validation must run only through the fixed validation wrapper`)
      if (!/status === 'no_changes'[\s\S]*promotePhase/.test(promotion) || !/promoteStaging/.test(publisherHelper) || !/probeRemoteTarget/.test(publisherHelper)) errors.push(`${file}: publisher must skip no-change promotion and otherwise use the normal fast-forward staging helper`)
      if (!/cleanupPhase/.test(cleanup) || !/deleteStagingWithLease/.test(publisherHelper)) errors.push(`${file}: staging cleanup must use the exact SHA lease helper`)
      if (!/createTerminalReport/.test(report) || !/writePublicationReport/.test(report) || !/trustedRoot/.test(report) || !/readPublicationReport/.test(result)) errors.push(`${file}: publisher must write and consume strict trusted publication evidence`)

      const outputs = ['status', 'commit_sha', 'staging_ref', 'staging_sha', 'report_artifact_name']
      for (const output of outputs) {
        if (workflow.on?.workflow_call?.outputs?.[output]?.value !== `\${{ jobs.publish.outputs.${output} }}` || workflow.jobs?.publish?.outputs?.[output] !== `\${{ steps.result.outputs.${output} }}`) errors.push(`${file}: publisher output ${output} must come from the validated terminal result`)
      }
      const upload = byName.get(requiredNames[7])
      if (upload?.with?.name !== 'docs-translation-publication-guides-${{ github.run_id }}-${{ github.run_attempt }}' || upload?.with?.path !== '${{ runner.temp }}/guides-translation-publication/publication-report.json') errors.push(`${file}: publisher must upload the exact run-attempt-scoped publication report`)
      if (!/mkdir -m 700/.test(source) || !/stat -c '%a' -- "\$trusted_root"/.test(source) || !/TRUSTED_ROOT/.test(source) || !/STATE_FILE/.test(source) || !/status: 'no_changes'[\s\S]*resultSha: state\.expectedTargetSha/.test(publisherHelper)) errors.push(`${file}: publisher must keep strict private JSON state and preserve the exact no-change SHA`)
      if (/publish-checkpoint\.sh|--max-attempts|for \(\(number=1; number<=BATCH_COUNT; number\+\+\)\)[\s\S]*publish-checkpoint/.test(source)) errors.push(`${file}: staging publisher must not use legacy or per-batch publication`)
      if (/git push[^\n]*(?:--force(?:\s|$)|-f(?:\s|$))/.test(source)) errors.push(`${file}: staging publisher must not force-update the target`)
      if (/APP_ID|APP_SECRET|FEISHU|report-live-card/.test(source)) errors.push(`${file}: staging publisher must not receive Feishu credentials`)
      if (/sed -n ['"]s\/\^status=|tee [^\n]*(?:publication|state)|tail -1/.test(source)) errors.push(`${file}: staging publisher must not derive state from logs`)
    }

    if (file === '_fetch-content-group.yml') {
      const steps = workflow.jobs?.produce?.steps || []
      const pnpmSetupIndex = steps.findIndex(step => step?.uses === 'pnpm/action-setup@v5')
      const nodeSetupIndex = steps.findIndex(step => step?.uses === 'actions/setup-node@v5')
      const installIndex = steps.findIndex(step => step?.name === 'Install dependencies')
      const validationIndex = steps.findIndex(step => step?.name === 'Validate content group')
      if (!(pnpmSetupIndex < nodeSetupIndex && nodeSetupIndex < installIndex && installIndex < validationIndex)) {
        errors.push(`${file}: must install dependencies before validating the content group`)
      }
    }

    if (file === '_publish-content-group.yml') {
      const publisher = (workflow.jobs?.publish?.steps || []).find(step => step.name === 'Publish checkpoint')
      const expected = {
        ZDOC_PROVENANCE_CANDIDATE_TARGET: '${{ inputs.target }}',
        ZDOC_PROVENANCE_CANDIDATE_TOOLING_SHA: '${{ inputs.tooling_sha }}',
        ZDOC_PROVENANCE_CANDIDATE_SOURCE_SHA: '${{ inputs.source_sha }}',
      }
      if (!publisher || Object.entries(expected).some(([name, value]) => publisher.env?.[name] !== value)) {
        errors.push(`${file}: checkpoint validation must receive exact candidate provenance identities`)
      }
    }

    if (file === '_render-guides-table.yml') {
      const requiredPatterns = [
        [/render-guides-table\.js/, 'must invoke the table-scoped renderer'],
        [/guides-table-artifact\.js --operation create/, 'must create a validated table artifact'],
        [/NO_UPDATE_NOTIFIER: '1'/, 'must disable update notifier network checks'],
      ]
      for (const [pattern, message] of requiredPatterns) if (!pattern.test(source)) errors.push(`${file}: ${message}`)
      if (/secrets:|APP_ID|APP_SECRET|SPACE_ID|FIGMA_API_KEY|AWS_ACCESS_KEY_ID|AWS_SECRET_ACCESS_KEY|MODEL_API_KEY/.test(source)) {
        errors.push(`${file}: offline table render must not receive third-party credentials`)
      }
    }

    if (file === '_assemble-guides.yml') {
      const requiredPatterns = [
        [/inputs\.table_count != '0'[\s\S]*pattern: guides-table-/, 'must skip table artifact download for an empty matrix'],
        [/restore-guides-table-artifacts\.js/, 'must restore validated table artifacts'],
        [/generate-guides-sidebars\.js --media-manifest "\$media_manifest_path"/, 'must generate both combined sidebars through the offline wrapper'],
        [/publish-group --site[\s\S]*DOCS_TOOLING_GUIDES_STAGE: baseline/, 'must seed canonical Guides stages through docs-tooling'],
        [/publish-group --site[\s\S]*DOCS_TOOLING_GUIDES_STAGE: assembled/, 'must validate assembled canonical stages through docs-tooling'],
      ]
      for (const [pattern, message] of requiredPatterns) if (!pattern.test(source)) errors.push(`${file}: ${message}`)
      const steps = workflow.jobs?.assemble?.steps || []
      const stepById = new Map(steps.filter(step => step.id).map(step => [step.id, step]))
      const stepIndex = name => steps.findIndex(step => step.name === name)
      if (!workflow.on?.workflow_call?.inputs?.cache_version?.required || !workflow.on?.workflow_call?.inputs?.cache_save_required?.required) {
        errors.push(`${file}: must receive Guides cache version and save requirement from source validation`)
      }
      if (!workflow.on?.workflow_call?.inputs?.assembly_decision_sha256?.required) errors.push(`${file}: must receive the canonical Guides assembly decision hash`)
      const decisionIndex = stepIndex('Validate Guides assembly decision')
      const generateIndex = stepIndex('Generate combined Guides sidebars offline')
      const validateIndex = stepIndex('Validate combined guides output')
      const finalizeIndex = stepIndex('Finalize Guides assembly identity')
      const selectIndex = stepIndex('Select promoted Guides source snapshot')
      const createIndex = stepIndex('Create Guides v5 generation payload')
      const saveIndex = stepIndex('Save Guides v5 generation')
      const reportIndex = stepIndex('Record Guides cache generation persistence')
      const publicationIndex = stepIndex('Publish assembled Guides through docs-tooling')
      const publicationStep = steps[publicationIndex]
      if (publicationStep?.env?.DOCS_TOOLING_ALIYUN_VALIDATOR_PROVIDER !== "${{ inputs.site == 'zh-CN' && 'packages/docs-tooling/providers/aliyun-oss-validator.mjs' || '' }}" ||
          publicationStep?.env?.IMAGE_BED_URL !== "${{ inputs.site == 'zh-CN' && vars.ZH_CN_IMAGE_BED_URL || '' }}") {
        errors.push(`${file}: Chinese Guides publication must inject the repository-local Aliyun OSS validator without changing English validation`)
      }
      const localizedStageIndex = stepIndex('Stage localized Chinese Guides fallbacks for publication')
      const normalizeIndex = stepIndex('Normalize Chinese Guides code locale')
      const normalizeStep = steps[normalizeIndex]
      const normalizeCommands = executableCommandLines(normalizeStep?.run || '')
      const normalizeOrdered = commandsAppearInOrder(normalizeCommands, [
        'set -euo pipefail',
        'if [[ "$ZDOC_SITE" != "zh-CN" ]]; then',
        "echo 'Chinese code locale normalization applies to zh-CN only'",
        'exit 0',
        'if [[ "$REQUESTED_MODE" == "true" ]]; then',
        "echo 'Skipping stage-wide code locale normalization for a requested fetch'",
        'exit 0',
        'guides_root=tmp/docs-tooling/zh-CN/guides/content/zh-CN',
        'byoc_root=tmp/docs-tooling/zh-CN/guides-byoc/content/zh-CN',
        'for manual_root in "$guides_root/guides" "$byoc_root/byoc"; do',
        'pnpm docs-tooling localized-docs backfill-code-rules --root "$guides_root" --include guides --apply',
        'pnpm docs-tooling localized-docs backfill-code-rules --root "$byoc_root" --include byoc --apply',
      ])
      if (normalizeIndex < 0 ||
          normalizeStep?.if ||
          normalizeStep?.env?.REQUESTED_MODE !== '${{ inputs.requested_mode }}' ||
          !normalizeOrdered ||
          !normalizeCommands.some(line => line.startsWith('[[ -d "$manual_root" ]]')) ||
          !(localizedStageIndex >= 0 && localizedStageIndex < normalizeIndex && normalizeIndex < publicationIndex)) {
        errors.push(`${file}: Chinese Guides code locale must be normalized on the assembled stage after every overlay and before publication`)
      }
      if (!(validateIndex >= 0 && validateIndex < selectIndex && selectIndex < createIndex && createIndex < saveIndex && saveIndex < reportIndex)) {
        errors.push(`${file}: Guides v5 generation must follow combined validation and promoted snapshot selection before save and reporting`)
      }
      const finalizeCloudIndex = stepIndex('Finalize cloud English Guides publication')
      const finalizeCloudStep = steps[finalizeCloudIndex]
      if (finalizeCloudIndex < 0 ||
          finalizeCloudIndex >= validateIndex ||
          finalizeCloudStep?.if ||
          !/\[\[ "\$\{\{ inputs\.site \}\}" == "en" && -d tmp\/docs-tooling\/en\/cloud-pages\/guides \]\]/.test(finalizeCloudStep?.run || '') ||
          !/guides-cloud-sources\.js --operation finalize/.test(finalizeCloudStep?.run || '')) {
        errors.push(`${file}: cloud English Guides finalization must run only on en and precede combined guides validation`)
      }
      const finalizeLocalizedIndex = stepIndex('Finalize localized Chinese Guides publication')
      const finalizeLocalizedStep = steps[finalizeLocalizedIndex]
      if (finalizeLocalizedIndex < 0 ||
          finalizeLocalizedIndex >= validateIndex ||
          finalizeLocalizedStep?.if ||
          !/\[\[ "\$\{\{ inputs\.site \}\}" == "zh-CN" && -d tmp\/docs-tooling\/zh-CN\/localized-pages\/guides \]\]/.test(finalizeLocalizedStep?.run || '') ||
          !/guides-localized-sources\.js --operation finalize/.test(finalizeLocalizedStep?.run || '')) {
        errors.push(`${file}: localized Chinese Guides finalization must run only on zh-CN and precede combined guides validation`)
      }
      if (!(decisionIndex >= 0 && decisionIndex < generateIndex && generateIndex < validateIndex && validateIndex < finalizeIndex && finalizeIndex < selectIndex)) {
        errors.push(`${file}: observe-only assembly must validate decision, generate, validate the selected site, then finalize identity`)
      }
      const decisionStep = steps[decisionIndex]
      if (!/validate-decision[\s\S]*decision-sha[\s\S]*inputs\.assembly_decision_sha256/.test(decisionStep?.run || '')) errors.push(`${file}: assembly must validate the restored decision against the plumbed canonical hash`)
      const generatorStep = steps[generateIndex]
      if (generatorStep?.if || generatorStep?.run !== 'node scripts/docs-workflow/generate-guides-sidebars.js --media-manifest "$media_manifest_path"') errors.push(`${file}: observe-only assembly generator must always run the fixed two-target wrapper once`)
      const validationStep = steps[validateIndex]
      if (!/validate-guides-source-contract\.js --site "\$ZDOC_SITE" --snapshot[\s\S]*validate-guides-coverage\.js --site "\$ZDOC_SITE"[\s\S]*validate-generated-sidebars\.js --site "\$ZDOC_SITE"/.test(validationStep?.run || '')) {
        errors.push(`${file}: Guides assembly must fail early on source completeness, media, coverage, and generated navigation for the selected site`)
      }
      const checkpointStep = steps.find(step => step.name === 'Create combined guides checkpoint')
      if (!/guides-cloud-sources\.js --operation validate/.test(checkpointStep?.run || '')) {
        errors.push(`${file}: Guides checkpoint creation must wire cloud English Guides validation when cloud outputs exist`)
      }
      if (!/guides-localized-sources\.js --operation validate/.test(checkpointStep?.run || '')) {
        errors.push(`${file}: Guides checkpoint creation must wire localized Chinese Guides validation when localized outputs exist`)
      }
      const expectedBuildMapping = "${{ inputs.site == 'en' && 'pnpm run build:en' || inputs.site == 'zh-CN' && 'pnpm run build:zh-CN:site' || '' }}"
      if (workflow.jobs?.assemble?.env?.ZDOC_BUILD_COMMAND !== expectedBuildMapping ||
          !/\[\[ -n "\$ZDOC_BUILD_COMMAND" \]\][\s\S]*validate-generated-sidebars\.js --site "\$ZDOC_SITE"[\s\S]*run-doc-build-stage\.js --build "\$ZDOC_BUILD_COMMAND" --skipLinkChecks --skipCardReporting/.test(validationStep?.run || '') ||
          !/printf -v build_validation[\s\S]*"\$ZDOC_BUILD_COMMAND"[\s\S]*--validation-command "\$build_validation"/.test(checkpointStep?.run || '') ||
          /run-doc-build-stage\.js --build "pnpm run build:en"/.test(source)) {
        errors.push(`${file}: Guides assembly build validation must use the explicit site-owned build mapping`)
      }
      const finalizeStep = steps[finalizeIndex]
      if (!/saas=generated\/\$\{\{ inputs\.site \}\}\/sidebars\/guides\.sidebar\.js[\s\S]*byoc=generated\/\$\{\{ inputs\.site \}\}\/sidebars\/guides-byoc\.sidebar\.js[\s\S]*cmp -s[^\n]*\$saas[\s\S]*cmp -s[^\n]*\$byoc[\s\S]*write-descriptor[\s\S]*--expected-decision-sha256 "\$\{\{ inputs\.assembly_decision_sha256 \}\}"[\s\S]*verify-descriptor[\s\S]*write-result[\s\S]*guides-assembly-result\.json/.test(finalizeStep?.run || '')) errors.push(`${file}: finalize must compare reuse bytes and write verified descriptor plus a separate result`)
      const sourceConfigStepIndex = steps.findIndex(step => step.name === 'Resolve site-owned Guides source')
      if (sourceConfigStepIndex < 0 || sourceConfigStepIndex >= decisionIndex ||
          steps[sourceConfigStepIndex]?.run !== 'pnpm docs-tooling guides-source-config --site "${{ inputs.site }}" --github-output "$GITHUB_ENV"') {
        errors.push(`${file}: site-owned Guides source config must be resolved before assembly decision verification`)
      }
      if (/packages\/docs-tooling\/src\/lark\/meta\/assembly\/guides(?:-zh-CN)?\.json/.test(source) ||
          !/--descriptor "\$assembly_descriptor_path"/.test(decisionStep?.run || '') ||
          !/node - "\$decision" "\$RUNNER_TEMP\/baseline" "\$assembly_descriptor_path"/.test(decisionStep?.run || '') ||
          !/descriptor="\$assembly_descriptor_path"/.test(finalizeStep?.run || '')) {
        errors.push(`${file}: Guides assembly descriptor must use the site-resolved $assembly_descriptor_path instead of hardcoding guides.json`)
      }
      const bootstrapStep = steps.find(step => step.name === 'Prepare Chinese Guides first bootstrap output')
      if (!bootstrapStep || bootstrapStep.if !== "${{ inputs.site == 'zh-CN' && inputs.requested_mode != true }}" ||
          !/--baseline-root "\$RUNNER_TEMP\/baseline"/.test(bootstrapStep.run || '') ||
          !/--baseline-snapshot "\$snapshot_path"/.test(bootstrapStep.run || '')) {
        errors.push(`${file}: Chinese Guides bootstrap cleanup must skip requested mode and guard against wiping an already-bootstrapped baseline snapshot`)
      }
      if (/npx docusaurus fetch-lark-docs[\s\S]*-sidebar/.test(source) || /cp[^\n]*baseline[^\n]*config\/generated\/guides(?:-byoc)?\.sidebar\.js/.test(source)) errors.push(`${file}: observe-only assembly must not restore sidebars or use the legacy split generators`)
      if (/--output packages\/docs-tooling\/src\/lark\/meta\/reports\/guides-assembly-decision\.json/.test(finalizeStep?.run || '')) errors.push(`${file}: finalize must never mutate the immutable assembly decision`)
      const selection = stepById.get('promoted_snapshot')
      if (!/guides-cache-generation-lifecycle\.js select[\s\S]*--cache-version "\$\{\{ inputs\.cache_version \}\}"[\s\S]*--save-required "\$\{\{ inputs\.cache_save_required \}\}"[\s\S]*if \[\[ "\$selected" == candidate \]\]; then[\s\S]*promote-lark-doc-snapshot\.js/.test(selection?.run || '')) {
        errors.push(`${file}: unchanged valid-v5 assembly must preserve the baseline snapshot while save-required runs promote the candidate`)
      }
      const generation = stepById.get('guides_v5_generation')
      if (generation?.if !== "${{ inputs.cache_save_required == 'true' }}" ||
          !/guides-source-cache-generation\.js keys[\s\S]*--snapshot "\$snapshot"[\s\S]*guides-source-cache-generation\.js create[\s\S]*guides-source-cache-generation\.js validate[\s\S]*key=\$key/.test(generation?.run || '')) {
        errors.push(`${file}: v5 generation payload must be created, keyed, and revalidated from the exact promoted snapshot only when save is required`)
      }
      const save = stepById.get('save_guides_v5_generation')
      if (save?.if !== "${{ inputs.cache_save_required == 'true' && steps.guides_v5_generation.outcome == 'success' }}" || save?.['continue-on-error'] !== true || save?.uses !== 'actions/cache/save@v5' || save?.with?.path !== 'tmp/guides-source-cache-v5' || save?.with?.key !== '${{ steps.guides_v5_generation.outputs.key }}') {
        errors.push(`${file}: Guides v5 cache save must be conditional, nonfatal, and use the promoted snapshot generation key`)
      }
      const report = steps.find(step => step.name === 'Record Guides cache generation persistence')
      const reportConditions = ['${{ always() }}', '${{ always() && inputs.requested_mode != true }}']
      if (!reportConditions.includes(report?.if) || !/guides-cache-generation-lifecycle\.js report[\s\S]*steps\.promoted_snapshot\.outcome[\s\S]*steps\.promoted_source_manifest\.outcome[\s\S]*steps\.guides_v5_generation\.outcome[\s\S]*steps\.save_guides_v5_generation\.outcome[\s\S]*guides-cache-generation\.json/.test(report?.run || '')) {
        errors.push(`${file}: Guides cache generation report must run after save and record the actual preparation and save outcomes`)
      }
      if (/guides-source-cache\.js key[^\n]*--version 3/.test(source)) errors.push(`${file}: legacy v3 cache persistence is forbidden`)
      const shadowCompareIndex = stepIndex('Compare Git TOC against assembled Guides (shadow mode)')
      const shadowCompareStep = steps[shadowCompareIndex]
      const shadowCompareRun = String(shadowCompareStep?.run || '')
      if (shadowCompareIndex < 0 ||
          shadowCompareIndex <= finalizeLocalizedIndex ||
          shadowCompareIndex >= validateIndex ||
          shadowCompareStep?.id !== 'toc_shadow_compare' ||
          shadowCompareStep?.['continue-on-error'] !== true ||
          shadowCompareStep?.if !== undefined ||
          shadowCompareStep?.env?.GUIDES_TOC_SOURCE !== '${{ inputs.guides_toc_source }}' ||
          shadowCompareStep?.env?.TOC_SHADOW_SITE !== '${{ inputs.site }}' ||
          shadowCompareStep?.env?.TOC_SHADOW_MASTER_SHA !== '${{ inputs.master_sha }}' ||
          shadowCompareStep?.env?.TOC_SHADOW_DEV_SHA !== '${{ inputs.dev_baseline_sha }}' ||
          /\$\{\{/.test(shadowCompareRun) ||
          !/if \[\[ "\$GUIDES_TOC_SOURCE" == "git" \]\]; then[\s\S]*exit 0[\s\S]*fi[\s\S]*node scripts\/docs-workflow\/guides-toc-shadow-compare\.js/.test(shadowCompareRun) ||
          !/--candidate-snapshot "\$candidate_snapshot"/.test(shadowCompareRun) ||
          !/--report-only\b/.test(shadowCompareRun) ||
          /--fail-on-diff\b/.test(shadowCompareRun) ||
          !/\$RUNNER_TEMP\/toc-shadow-diff-\$\{TOC_SHADOW_SITE\}\.json/.test(shadowCompareRun) ||
          !/\$GITHUB_STEP_SUMMARY/.test(shadowCompareRun)) {
        errors.push(`${file}: TOC shadow compare must run non-blocking in --report-only mode only when guides_toc_source != git after Guides publication, pass --candidate-snapshot, write strictly to $RUNNER_TEMP, isolate inputs in env, and append to $GITHUB_STEP_SUMMARY`)
      }
      const shadowUploadStep = stepById.get('toc_shadow_upload')
      if (!shadowUploadStep ||
          shadowUploadStep.name !== 'Upload TOC shadow diff report' ||
          shadowUploadStep.if !== "${{ always() && inputs.guides_toc_source != 'git' }}" ||
          shadowUploadStep['continue-on-error'] !== true ||
          shadowUploadStep.uses !== 'actions/upload-artifact@v6' ||
          shadowUploadStep.with?.name !== 'toc-shadow-diff-${{ inputs.site }}' ||
          shadowUploadStep.with?.path !== '${{ runner.temp }}/toc-shadow-diff-${{ inputs.site }}.json' ||
          shadowUploadStep.with?.['retention-days'] !== '${{ inputs.artifact_retention_days }}' ||
          shadowUploadStep.with?.['if-no-files-found'] !== 'ignore' ||
          shadowUploadStep.with?.overwrite !== true) {
        errors.push(`${file}: TOC shadow diff report upload must run always when guides_toc_source != git, non-blocking, via actions/upload-artifact@v6 with overwrite: true and if-no-files-found: ignore`)
      }
      const guidesTocInput = workflow.on?.workflow_call?.inputs?.guides_toc_source
      if (!guidesTocInput || guidesTocInput.default !== 'feishu') {
        errors.push(`${file}: guides_toc_source input must default to feishu`)
      }
      if (generatorStep?.env?.GUIDES_TOC_SOURCE !== '${{ inputs.guides_toc_source }}' ||
          generatorStep?.env?.DOCS_TOOLING_BASELINE_ROOT !== '${{ runner.temp }}/baseline' ||
          generatorStep?.env?.DOCS_TOOLING_STAGED_ROOT !== 'tmp/docs-tooling' ||
          validationStep?.env?.GUIDES_TOC_SOURCE !== '${{ inputs.guides_toc_source }}' ||
          finalizeStep?.env?.GUIDES_TOC_SOURCE !== '${{ inputs.guides_toc_source }}') {
        errors.push(`${file}: Guides assembly must pass GUIDES_TOC_SOURCE plus baseline/staged roots via env to sidebar generation, and GUIDES_TOC_SOURCE to validation and identity finalization`)
      }
      const stageSharedIndex = stepIndex('Stage shared English Guides outputs for publication')
      const cloudStageIndex = stepIndex('Stage cloud English Guides outputs for publication')
      const stageSharedStep = steps[stageSharedIndex]
      const stageSharedRun = String(stageSharedStep?.run || '')
      if (stageSharedIndex < 0 ||
          stageSharedIndex <= decisionIndex ||
          stageSharedIndex >= cloudStageIndex ||
          cloudStageIndex >= localizedStageIndex ||
          localizedStageIndex >= generateIndex ||
          stageSharedStep?.if !== undefined ||
          stageSharedStep?.env?.GUIDES_TOC_SOURCE !== '${{ inputs.guides_toc_source }}' ||
          stageSharedStep?.env?.TOC_MASTER_SHA !== '${{ inputs.master_sha }}' ||
          stageSharedStep?.env?.TOC_DEV_BASELINE_SHA !== '${{ inputs.dev_baseline_sha }}' ||
          /\$\{\{/.test(stageSharedRun) ||
          !/\$ZDOC_SITE" == "en" && "\$GUIDES_TOC_SOURCE" == "git"/.test(stageSharedRun) ||
          !/guides-shared-publication\.js[\s\S]*--operation stage/.test(stageSharedRun)) {
        errors.push(`${file}: Git TOC shared English staging must precede sidebar generation in the observe-only interval, isolate inputs in env, guard on en+git, and invoke guides-shared-publication --operation stage`)
      }
      if (!/releases=generated\/\$\{\{ inputs\.site \}\}\/sidebars\/releases\.sidebar\.js[\s\S]*--releases-sidebar "\$releases"[\s\S]*cmp -s[^\n]*\$releases[\s\S]*write-descriptor[\s\S]*releases_args[\s\S]*verify-descriptor[\s\S]*releases_args/.test(finalizeStep?.run || '')) {
        errors.push(`${file}: finalize must compare optional releases.sidebar.js on reuse and pass --releases-sidebar when present`)
      }
      const trackReleasesIndex = stepIndex('Track newly emitted English releases sidebar for build provenance')
      const trackReleasesStep = steps[trackReleasesIndex]
      const trackReleasesRun = String(trackReleasesStep?.run || '')
      if (trackReleasesIndex < 0 ||
          trackReleasesIndex >= validateIndex ||
          trackReleasesStep?.if !== undefined ||
          trackReleasesStep?.env?.GUIDES_TOC_SOURCE !== '${{ inputs.guides_toc_source }}' ||
          /\$\{\{/.test(trackReleasesRun) ||
          !/\$ZDOC_SITE" == "en" && "\$GUIDES_TOC_SOURCE" == "git"/.test(trackReleasesRun) ||
          !/write-localization-input-inventory\.mjs/.test(trackReleasesRun)) {
        errors.push(`${file}: Git TOC English releases sidebar provenance tracking must precede validation, stay unconditional, isolate GUIDES_TOC_SOURCE in env, and refresh localization-inputs.inventory.json only for en+git`)
      }
    }

    if (file === 'fetch-docs.yml') {
      const forbidden = [
        '_translate-content-group.yml', '_prepare-translation-batches.yml',
        'TRANSLATION_AGENT_API_KEY', 'REVIEW_AGENT_API_KEY',
      ]
      for (const value of forbidden) if (source.includes(value)) errors.push(`${file}: source workflow must not embed translation implementation: ${value}`)
      for (const retired of ['reconciliation_preflight', 'source_publication_barrier', 'prepare_translation_handoff', 'dispatch_translations']) {
        if (workflow.jobs?.[retired] !== undefined) errors.push(`${file}: retired translation handoff job must not return: ${retired}`)
      }
      if (workflow.on?.workflow_dispatch?.inputs?.run_translations !== undefined) errors.push(`${file}: run_translations input is retired; the translation dispatcher owns producer dispatches`)
      const dispatches = source.match(/gh workflow run translate-codex\.yml/g) || []
      if (dispatches.length !== 0) errors.push(`${file}: source workflow must not dispatch translate-codex.yml; the translation dispatcher owns producer dispatches`)
      const aggregate = (workflow.jobs?.aggregate?.steps || []).find(step => step?.id === 'aggregate')
      const temporaryCanaryMarkers = [
        'canary_suppress_translation_dispatch',
        'fetch-publication-fifo-p0-canary-dev',
        'publish_ready_shadow',
      ]
      if (temporaryCanaryMarkers.some(marker => source.includes(marker)) ||
          /production\s+shadow/iu.test(source) ||
          aggregate?.env?.TRANSLATION_HANDOFF_REQUESTED !== undefined) {
        errors.push(`${file}: PR-ready source workflow must not contain temporary canary, shadow, or handoff configuration`)
      }
      const requiredSourcePatterns = [
        [/render_guides_tables:[\s\S]*max-parallel: 4[\s\S]*fromJSON\(needs\.produce_guides_sources\.outputs\.table_matrix\)/, 'must render Guides target/table matrix with max-parallel 4'],
        [/produce_guides:[\s\S]*render_guides_tables\.result == 'skipped'/, 'must assemble an empty Guides render matrix'],
        [/produce_guides:[\s\S]*cache_version: \$\{\{ needs\.produce_guides_sources\.outputs\.cache_version \}\}[\s\S]*cache_save_required: \$\{\{ needs\.produce_guides_sources\.outputs\.cache_save_required \}\}/, 'must pass Guides cache version and save requirement into assembly'],
      ]
      for (const [pattern, message] of requiredSourcePatterns) if (!pattern.test(source)) errors.push(`${file}: ${message}`)
      const dispatchTocInput = workflow.on?.workflow_dispatch?.inputs?.guides_toc_source
      const prepareRefsStep = (workflow.jobs?.prepare?.steps || []).find(step => step?.id === 'refs')
      const guidesPlumbingJobs = ['produce_guides_sources', 'produce_zh_guides_sources', 'produce_guides', 'produce_zh_guides']
      const missingGuidesTocPlumbing = guidesPlumbingJobs.some(
        jobName => workflow.jobs?.[jobName]?.with?.guides_toc_source !== '${{ needs.prepare.outputs.guides_toc_source }}',
      )
      if (!dispatchTocInput ||
          dispatchTocInput.type !== 'choice' ||
          dispatchTocInput.default !== 'default' ||
          JSON.stringify(dispatchTocInput.options) !== JSON.stringify(['default', 'feishu', 'git']) ||
          workflow.jobs?.prepare?.outputs?.guides_toc_source !== '${{ steps.refs.outputs.guides_toc_source }}' ||
          prepareRefsStep?.env?.GUIDES_TOC_SOURCE_INPUT !== "${{ github.event_name == 'workflow_dispatch' && github.event.inputs.guides_toc_source || '' }}" ||
          prepareRefsStep?.env?.GUIDES_TOC_SOURCE_VAR !== "${{ vars.GUIDES_TOC_SOURCE || '' }}" ||
          !/if \[\[ "\$GUIDES_TOC_SOURCE_INPUT" == "default" \]\]; then[\s\S]*GUIDES_TOC_SOURCE_INPUT=""/.test(prepareRefsStep?.run || '') ||
          !/guides_toc_source="\$\{GUIDES_TOC_SOURCE_INPUT:-\$\{GUIDES_TOC_SOURCE_VAR:-feishu\}\}"/.test(prepareRefsStep?.run || '') ||
          !/case "\$guides_toc_source" in feishu\|git\)/.test(prepareRefsStep?.run || '') ||
          missingGuidesTocPlumbing) {
        errors.push(`${file}: guides_toc_source dispatch input must default to default (deferring to vars.GUIDES_TOC_SOURCE or feishu), validate feishu|git in prepare, and plumb symmetrically into en/zh-CN Guides source and assembly jobs`)
      }
    }

    if (file === '_publish-content-group.yml') {
      const steps = workflow.jobs?.publish?.steps || []
      const pnpmSetupIndex = steps.findIndex(step => step?.uses === 'pnpm/action-setup@v5')
      const nodeSetupIndex = steps.findIndex(step => step?.uses === 'actions/setup-node@v5')
      const installIndex = steps.findIndex(step => step?.name === 'Install dependencies')
      const contractIndex = steps.findIndex(step => step?.name === 'Validate content group contract')
      if (!(pnpmSetupIndex < nodeSetupIndex && nodeSetupIndex < installIndex && installIndex < contractIndex)) {
        errors.push(`${file}: must install dependencies before validating the content group contract`)
      }
      if (/require\(['"][^'"]+\.ts['"]\)/.test(source)) {
        errors.push(`${file}: must load TypeScript modules through the shared loader`)
      }
      const requiredPatterns = [
        [/^  workflow_call:$/m, 'must be a workflow_call reusable workflow'],
        [/name: Check out immutable translation tooling[\s\S]*ref: \$\{\{ inputs\.tooling_sha \}\}[\s\S]*name: Check out immutable source tooling[\s\S]*ref: \$\{\{ inputs\.master_sha \}\}/, 'must check out exact translation tooling and separate source tooling'],
        [/actions\/download-artifact@v7/, 'must download the exact checkpoint artifact'],
        [/inputs\.baseline_artifact_name != ''[\s\S]*name: \$\{\{ inputs\.baseline_artifact_name \}\}/, 'must conditionally download the exact baseline artifact'],
        [/--translation-target[\s\S]*--source-checkpoint-sha[\s\S]*--tooling-sha[\s\S]*--source-site[\s\S]*--target-site[\s\S]*preflight-checkpoint-archive\.js[\s\S]*--manifest-output[\s\S]*tar -xf/, 'must verify the unique checkpoint manifest identity before full extraction'],
        [/extract_checkpoint_archive[\s\S]*extract_checkpoint_archive[\s\S]*manifest\.resolvedDir[\s\S]*payload[\s\S]*--baseline-dir/, 'must reuse safe extraction and pass the validated baseline payload directory'],
        [/validate-checkpoint-artifact\.js/, 'must validate checkpoint identity'],
        [/publish-checkpoint\.sh/, 'must invoke the checkpoint publisher'],
        [/status=failed[\s\S]*status=skipped[\s\S]*published[\s\S]*no_changes/, 'must emit deterministic terminal outputs'],
      ]
      for (const [pattern, message] of requiredPatterns) if (!pattern.test(source)) errors.push(`${file}: ${message}`)
      if (/^concurrency:/m.test(source)) errors.push(`${file}: reusable publisher must let the orchestrator serialize publication`)
      if (/git-auto-commit|git push[^\n]*--force/.test(source)) errors.push(`${file}: publisher must not auto-commit or force-push`)
    }

    if (file === '_assemble-guides.yml') {
      const steps = workflow.jobs?.assemble?.steps || []
      const baselineIndex = steps.findIndex(step => step?.name === 'Prepare immutable baseline')
      const workspaceIndex = steps.findIndex(step => step?.name === 'Prepare selected Guides workspace')
      const sourceRestoreIndex = steps.findIndex(step => step?.name === 'Restore validated Guides source')
      if (baselineIndex < 0 || workspaceIndex <= baselineIndex || sourceRestoreIndex <= workspaceIndex ||
          steps[workspaceIndex]?.run !== 'node scripts/docs-workflow/prepare-content-group-workspace.js "${{ inputs.site }}" guides') {
        errors.push(`${file}: Guides assembly must restore and track site-wide build manifests before source assembly`)
      }
    }

    if (file === '_translate-publish-batch.yml' && !/preflight-checkpoint-archive\.js[\s\S]*--translation-target "\$TRANSLATION_TARGET"[\s\S]*--source-checkpoint-sha "\$SOURCE_COMMIT_SHA"[\s\S]*--tooling-sha "\$MASTER_SHA"[\s\S]*--source-site en[\s\S]*--target-site en[\s\S]*tar -xf/.test(source)) {
      errors.push(`${file}: durable publisher must verify checkpoint manifests before full extraction`)
    }

    if (file === '_verify-docs.yml') {
      const requiredPatterns = [
        [/^  workflow_call:$/m, 'must be a workflow_call reusable workflow'],
        [/name: Check out immutable master tooling[\s\S]*actions\/checkout@v5[\s\S]*ref: \$\{\{ inputs\.master_sha \}\}[\s\S]*fetch-depth: 0/, 'must check out immutable master tooling'],
        [/git fetch --no-tags origin "\$FINAL_DEV_SHA"[\s\S]*restore-generated-state\.sh --exact --ref "\$FINAL_DEV_SHA"/, 'must materialize the exact final dev SHA'],
        [/git merge-base --is-ancestor "\$PUBLISHED_FINAL_SHA" "\$FINAL_DEV_SHA"/, 'must prove the reconciled final SHA descends from the published source SHA'],
        [/restore-generated-state\.sh --exact --ref "\$FINAL_DEV_SHA"/, 'must restore generated content from the exact final dev SHA'],
        [/actions\/upload-artifact@v6[\s\S]*if-no-files-found: ignore/, 'must always preserve verification reports'],
        [/status=passed[\s\S]*status=failed/, 'must emit a deterministic terminal status'],
      ]
      for (const [pattern, message] of requiredPatterns) if (!pattern.test(source)) errors.push(`${file}: ${message}`)
      const outputs = workflow.on?.workflow_call?.outputs || {}
      const jobOutputs = workflow.jobs?.verify?.outputs || {}
      if (outputs.revision_status?.value !== '${{ jobs.verify.outputs.revision_status }}' ||
        jobOutputs.revision_status !== '${{ steps.revision_result.outputs.status }}') {
        errors.push(`${file}: must expose revision status separately from overall status`)
      }
      const steps = workflow.jobs?.verify?.steps || []
      const revision = namedJobStep(workflow, 'verify', 'Verify revision waterline')
      const revisionRun = String(revision?.run || '')
      const revisionCommands = executableCommandLines(revisionRun)
      if (revision?.id !== 'revision' || revision?.['continue-on-error'] !== true ||
        !commandsAppearInOrder(revisionCommands, [
          'set -euo pipefail',
          'pnpm check:localization-input-inventory',
          'pnpm docs-tooling validate-revision-inventory --site en',
        ]) ||
        !/tmp\/final-verification-reports/.test(revisionRun)) {
        errors.push(`${file}: revision waterline must validate localization and revision inventories`)
      }
      if (terminatesBeforeCommand(revisionCommands, 'pnpm docs-tooling validate-revision-inventory --site en')) {
        errors.push(`${file}: revision waterline must not terminate before validation completes`)
      }
      const exactRevisionLogs = [
        'pnpm check:localization-input-inventory 2>&1 | tee tmp/final-verification-reports/localization-input-inventory.log',
        'pnpm docs-tooling validate-revision-inventory --site en 2>&1 | tee tmp/final-verification-reports/revision-inventory.log',
      ]
      if (exactRevisionLogs.some(command => !revisionRun.split('\n').map(line => line.trim()).includes(command))) {
        errors.push(`${file}: revision waterline commands must preserve exact report logs`)
      }
      const revisionResult = namedJobStep(workflow, 'verify', 'Emit revision reconciliation result')
      const revisionResultCommands = executableCommandLines(revisionResult?.run)
      const expectedRevisionResult = [
        'if [[ "${{ steps.revision.outcome }}" == success ]]; then',
        'echo "status=passed" >> "$GITHUB_OUTPUT"',
        'else',
        'echo "status=failed" >> "$GITHUB_OUTPUT"',
        'fi',
      ]
      if (revisionResult?.id !== 'revision_result' || String(revisionResult?.if || '').trim() !== '${{ always() }}' ||
        JSON.stringify(revisionResultCommands) !== JSON.stringify(expectedRevisionResult)) {
        errors.push(`${file}: revision reconciliation result must deterministically emit passed or failed`)
      }
      const materializeIndex = steps.findIndex(step => step?.name === 'Materialize exact final dev state')
      const revisionIndex = steps.indexOf(revision)
      if (!(materializeIndex >= 0 && materializeIndex < revisionIndex)) {
        errors.push(`${file}: final verification must materialize the exact state before revision reconciliation`)
      }
      const reference = namedJobStep(workflow, 'verify', 'Verify final Reference derived state')
      const referenceRun = String(reference?.run || '')
      const referenceCommands = executableCommandLines(referenceRun)
      if (reference?.id !== 'reference' || reference?.['continue-on-error'] !== true ||
          !commandsAppearInOrder(referenceCommands, [
            'set -euo pipefail',
            'pnpm docs-tooling validate-reference --site en',
            'pnpm docs-tooling validate-reference --site zh-CN',
          ]) || !/reference-en\.log/.test(referenceRun) || !/reference-zh-CN\.log/.test(referenceRun)) {
        errors.push(`${file}: final verification must validate both English and Chinese Reference derived state`)
      }
      const uploadReports = namedJobStep(workflow, 'verify', 'Upload final verification reports')
      if (String(uploadReports?.if || '').trim() !== '${{ always() }}') {
        errors.push(`${file}: final verification report upload must always run`)
      }
      const resultCommands = executableCommandLines(namedJobStep(workflow, 'verify', 'Emit verification result')?.run)
      const expectedResult = [
        'if [[ "${{ steps.revision.outcome }}" == success && "${{ steps.reference.outcome }}" == success ]]; then',
        'echo "status=passed" >> "$GITHUB_OUTPUT"',
        'else',
        'echo "status=failed" >> "$GITHUB_OUTPUT"',
        'fi',
      ]
      if (JSON.stringify(resultCommands) !== JSON.stringify(expectedResult)) {
        errors.push(`${file}: overall status must require revision and Reference verification success`)
      }
      if (/actions\/checkout@v5[\s\S]*ref: \$\{\{ inputs\.final_dev_sha \}\}/.test(source)) errors.push(`${file}: final verification tooling must not come from the dev content commit`)
      if (/contents: write|git push/.test(source)) errors.push(`${file}: final verification must remain read-only and must not publish`)
    }

    if (file === 'translate-codex.yml') {
      const dispatchInputs = workflow.on?.workflow_dispatch?.inputs || {}
      const callInputs = workflow.on?.workflow_call?.inputs || {}
      const prepare = workflow.jobs?.prepare
      const prepareSteps = prepare?.steps || []
      const cardTarget = workflow.jobs?.initialize_translation_card?.steps?.find(step => step?.id === 'target')
      const recoveryDownload = prepareSteps.find(step => step?.name === 'Download authenticated recovery plan')
      const handoffStep = prepareSteps.find(step => step?.name === 'Resolve and validate the complete translation handoff')
      const selectionStep = prepareSteps.find(step => step?.id === 'publication_selection')
      const monitor = workflow.jobs?.monitor_translation_progress
      const guidesProducer = workflow.jobs?.translate_guides_batches
      const sdkProducer = workflow.jobs?.translate_sdk
      const publishReady = workflow.jobs?.publish_ready
      const aggregate = workflow.jobs?.aggregate
      const authenticatePublicationReady = workflow.jobs?.authenticate_publication_ready
      const dispatchPublication = workflow.jobs?.dispatch_publication
      const stringDefault = input => `\${{ inputs.${input} || '' }}`
      const booleanDefault = input => `\${{ inputs.${input} || false }}`
      const internalDispatchDefaults = {
        recovery_bundle_artifact_name: {
          type: 'string', default: '', bindings: [
            [recoveryDownload?.if, "${{ (inputs.recovery_bundle_artifact_name || '') != '' }}"],
            [recoveryDownload?.with?.name, stringDefault('recovery_bundle_artifact_name')],
            [cardTarget?.env?.RECOVERY_BUNDLE_ARTIFACT_NAME, stringDefault('recovery_bundle_artifact_name')],
            [handoffStep?.env?.RECOVERY_BUNDLE_ARTIFACT_NAME, stringDefault('recovery_bundle_artifact_name')],
            [selectionStep?.env?.RECOVERY_BUNDLE_ARTIFACT_NAME, stringDefault('recovery_bundle_artifact_name')],
            [monitor?.with?.operator_recovery, "${{ (inputs.recovery_bundle_artifact_name || '') != '' }}"],
            [guidesProducer?.with?.recovery_bundle_artifact_name, stringDefault('recovery_bundle_artifact_name')],
            [sdkProducer?.with?.recovery_bundle_artifact_name, stringDefault('recovery_bundle_artifact_name')],
          ],
        },
        recovery_plan_sha256: {
          type: 'string', default: '', bindings: [
            [handoffStep?.env?.RECOVERY_PLAN_SHA256, stringDefault('recovery_plan_sha256')],
            [selectionStep?.env?.RECOVERY_PLAN_SHA256, stringDefault('recovery_plan_sha256')],
            [guidesProducer?.with?.recovery_plan_sha256, stringDefault('recovery_plan_sha256')],
            [sdkProducer?.with?.recovery_plan_sha256, stringDefault('recovery_plan_sha256')],
          ],
        },
        recovery_provenance_json: {
          type: 'string', default: '', bindings: [
            [handoffStep?.env?.RECOVERY_PROVENANCE_JSON, stringDefault('recovery_provenance_json')],
            [selectionStep?.env?.RECOVERY_PROVENANCE_JSON, stringDefault('recovery_provenance_json')],
          ],
        },
        production_queue_owned: {
          type: 'boolean', default: false, bindings: [
            [publishReady?.if, "${{ always() && needs.prepare.result == 'success' && (!inputs.publish || inputs.production_queue_owned || false) }}"],
            [aggregate?.if, "${{ always() && needs.prepare.result == 'success' && (!inputs.publish || inputs.production_queue_owned || false) }}"],
            [monitor?.with?.split_publication, "${{ inputs.publish && !(inputs.production_queue_owned || false) }}"],
            [authenticatePublicationReady?.if, "${{ always() && inputs.publish && !(inputs.production_queue_owned || false) }}"],
            [dispatchPublication?.if, "${{ always() && inputs.publish && !(inputs.production_queue_owned || false) && needs.prepare.result == 'success' && needs.authenticate_publication_ready.result == 'success' && needs.authenticate_publication_ready.outputs.ready_count != '0' && needs.authenticate_publication_ready.outputs.ready_count != '' }}"],
          ],
        },
        allow_full_retranslate: {
          type: 'boolean', default: false, bindings: [
            [guidesProducer?.with?.allow_full_retranslate, booleanDefault('allow_full_retranslate')],
            [sdkProducer?.with?.allow_full_retranslate, booleanDefault('allow_full_retranslate')],
          ],
        },
      }
      const countInputReferences = (value, input) => {
        if (typeof value === 'string') {
          const propertyReference = new RegExp(`\\binputs\\b(?:\\s*\\.\\s*${input}\\b|\\s*\\[\\s*(['"])${input}\\1\\s*\\])`, 'gi')
          return (value.match(propertyReference) || []).length
        }
        if (Array.isArray(value)) return value.reduce((total, entry) => total + countInputReferences(entry, input), 0)
        if (value && typeof value === 'object') {
          return Object.entries(value).reduce((total, [key, entry]) =>
            total + countInputReferences(key, input) + countInputReferences(entry, input), 0)
        }
        return 0
      }
      for (const [input, expected] of Object.entries(internalDispatchDefaults)) {
        const declaration = callInputs[input]
        const bindingsAreExact = expected.bindings.every(([actual, required]) => actual === required)
        const referenceCount = countInputReferences(workflow, input)
        if (dispatchInputs[input] !== undefined || declaration?.type !== expected.type || declaration?.default !== expected.default ||
            !bindingsAreExact || referenceCount !== expected.bindings.length) {
          errors.push(`${file}: workflow_call-only input ${input} must use its explicit direct-dispatch default`)
        }
      }

      if (workflow.concurrency?.group !== "${{ format('translation-readonly-{0}', github.run_id) }}" || workflow.concurrency?.queue !== 'max') {
        errors.push(`${file}: producer must always run in a unique translation-readonly concurrency group outside the production queue`)
      }
      const dispatchSource = JSON.stringify(dispatchPublication || {})
      const dispatchRun = String(dispatchPublication?.steps?.find(step => step?.id === 'dispatch')?.run || '')
      if (JSON.stringify(dispatchPublication?.needs) !== JSON.stringify(['prepare', 'translate_sdk', 'prepare_guides_publication_ready', 'authenticate_publication_ready']) ||
          dispatchPublication?.permissions?.actions !== 'write' || dispatchPublication?.permissions?.contents !== 'read' ||
          !/gh workflow run publish-translation\.yml/.test(dispatchSource) ||
          !/-f producer_run_id="\$PRODUCER_RUN_ID"/.test(dispatchRun) ||
          !/-f producer_run_attempt="\$PRODUCER_RUN_ATTEMPT"/.test(dispatchRun) ||
          !/-f selection_sha256="\$SELECTION_SHA256"/.test(dispatchRun) ||
          !/docs-translation-publication-handoff-\$\{\{ github\.run_id \}\}/.test(dispatchSource) ||
          !/publisherRunUrl/.test(dispatchSource) ||
          !/run_attempt/.test(dispatchSource) ||
          /git push/.test(dispatchSource)) {
        errors.push(`${file}: dispatch_publication must hand the immutable selection to publish-translation.yml without direct pushes`)
      }

      const requiredPatterns = [
        [/strategy:[\s\S]*matrix: \$\{\{ fromJSON\(needs\.prepare\.outputs\.sdk_producer_matrix\) \}\}[\s\S]*uses: \.\/\.github\/workflows\/_translate-content-group\.yml/, 'must run selected SDK translation producers through one matrix'],
        [/TRANSLATION_AGENT_API_KEY: \$\{\{ secrets\.TRANSLATION_AGENT_API_KEY \}\}[\s\S]*REVIEW_AGENT_API_KEY: \$\{\{ secrets\.REVIEW_AGENT_API_KEY \}\}/, 'must map only the translation agent secrets'],
        [/translation-handoff\.js --handoff-json "\$HANDOFF_JSON" "\$\{handoff_recovery_args\[@\]\}" --repository "\$GITHUB_WORKSPACE"/, 'must validate the exact translation handoff before paid work'],
        [/target_branch_sha[\s\S]*EXPECTED_TARGET_SHA[\s\S]*Target branch moved after handoff/, 'must fail closed when the target baseline moves'],
        [/translation-handoff-revalidate\.js --handoff-json-file "\$HANDOFF_PATH"/, 'must re-validate target movement against the unit target subtrees'],
        [/recovery runs must stay on the authenticated baseline[\s\S]*"rebaseline" !== verdict\.action/, 'must never rebaseline recovery runs and only rebaseline irrelevant movement'],
        [/handoff_json: \$\{\{ needs\.prepare\.outputs\.handoff_json \}\}/, 'downstream jobs must consume the resolved (possibly rebaselined) handoff output'],
        [/HANDOFF_JSON: \$\{\{ steps\.handoff\.outputs\.handoff_json \}\}/, 'the publication selection must be computed from the resolved handoff'],
      ]
      for (const [pattern, message] of requiredPatterns) if (!pattern.test(source)) errors.push(`${file}: ${message}`)

      const selectionUpload = prepareSteps.find(step => step?.name === 'Upload immutable Translation publication selection')
      if (prepare?.outputs?.publication_selection_artifact_name !== '${{ steps.publication_selection.outputs.artifact_name }}' ||
          prepare?.outputs?.publication_selection_sha256 !== '${{ steps.publication_selection.outputs.selection_sha256 }}' ||
          !/translation-publication-selection\.js selection/.test(String(selectionStep?.run || '')) ||
          !/--publish "\$PUBLISH_ENABLED"/.test(String(selectionStep?.run || '')) ||
          selectionStep?.env?.PUBLISH_ENABLED !== '${{ inputs.publish }}' ||
          selectionUpload?.uses !== 'actions/upload-artifact@v6' ||
          selectionUpload?.with?.name !== 'publication-selection-translation-${{ github.run_id }}-${{ github.run_attempt }}') {
        errors.push(`${file}: prepare must create one mode-bound immutable Translation publication selection`)
      }

      const legacyJobs = [
        'observe_publication_ready',
        'publish_ja_guides', 'publish_ja_python', 'publish_zh_python', 'publish_ja_java', 'publish_zh_java',
        'publish_ja_node', 'publish_zh_node', 'publish_ja_go', 'publish_zh_go', 'publish_ja_cli', 'publish_zh_cli',
        'publish_ja_rest', 'publish_zh_rest', 'publish_zh_reference_landings',
        'reconcile_localization_inventory', 'reconcile_reference_state', 'reconcile_published_state',
      ]
      for (const jobName of legacyJobs) if (workflow.jobs?.[jobName]) {
        errors.push(`${file}: legacy Translation writer must be absent: ${jobName}`)
      }

      const writer = workflow.jobs?.publish_ready
      const writerSteps = writer?.steps || []
      const writerCheckout = writerSteps.find(step => step?.uses === 'actions/checkout@v5')
      const writerSelection = writerSteps.find(step => step?.name === 'Download immutable Translation publication selection')
      const writerValidation = writerSteps.find(step => step?.name === 'Validate immutable Translation publication selection')
      const writerPublish = writerSteps.find(step => step?.id === 'publish')
      const writerScript = String(writerPublish?.with?.script || '')
      const writerSource = JSON.stringify(writer || {})
      const expectedWriterScript = [
        "const mode = process.env.PUBLISH === 'true' ? 'publish' : 'artifact_only'",
        "await exec.exec('node', [",
        "  'scripts/docs-workflow/publication-coordinator.js',",
        "  '--selection', `${process.env.RUNNER_TEMP}/publication-selection/publication-selection.json`,",
        "  '--mode', mode,",
        "  '--poll-milliseconds', '10000',",
        "  '--candidate-polls', '6',",
        "  '--max-publish-attempts', '10',",
        "  '--deadline', String(Date.now() + 350 * 60 * 1000),",
        '])',
      ].join('\n')
      if (writer?.name !== 'publish_ready' || JSON.stringify(writer?.needs) !== JSON.stringify(['prepare', 'translate_sdk', 'prepare_guides_publication_ready']) ||
          writer?.if !== "${{ always() && needs.prepare.result == 'success' && (!inputs.publish || inputs.production_queue_owned || false) }}" ||
          writer?.permissions?.actions !== 'read' || writer?.permissions?.contents !== 'write' ||
          writer?.['continue-on-error'] !== undefined ||
          writerCheckout?.with?.ref !== '${{ needs.prepare.outputs.tooling_sha }}' ||
          writerCheckout?.with?.['fetch-depth'] !== 0 ||
          writerCheckout?.with?.['persist-credentials'] !== '${{ inputs.publish }}' ||
          writerSelection?.uses !== 'actions/download-artifact@v7' ||
          writerSelection?.with?.name !== '${{ needs.prepare.outputs.publication_selection_artifact_name }}' ||
          !/publication selection checksum mismatch/.test(String(writerValidation?.run || '')) ||
          !/publication selection run attempt mismatch/.test(String(writerValidation?.run || '')) ||
          writerPublish?.uses !== 'actions/github-script@v8' || writerPublish?.run !== undefined ||
          writerPublish?.env?.GITHUB_TOKEN !== '${{ github.token }}' ||
          writerPublish?.env?.PUBLISH !== '${{ inputs.publish }}' ||
          writerScript.trim() !== expectedWriterScript ||
          /APP_ID|APP_SECRET|FEISHU/.test(writerSource)) {
        errors.push(`${file}: publish_ready must be the single mode-aware Translation Git writer from prepare`)
      }

      for (const jobName of ['translate_sdk', 'translate_guides_batches']) {
        const job = workflow.jobs?.[jobName]
        if (job?.with?.publication_selection_artifact_name !== '${{ needs.prepare.outputs.publication_selection_artifact_name }}' ||
            job?.with?.publication_selection_sha256 !== '${{ needs.prepare.outputs.publication_selection_sha256 }}' ||
            job?.with?.legacy_without_publication_selection !== undefined) {
          errors.push(`${file}: ${jobName} must receive the immutable Translation publication selection identity`)
        }
      }
      if (workflow.jobs?.translate_sdk?.with?.publication_unit_key !== '${{ matrix.publicationUnitKey }}') {
        errors.push(`${file}: SDK Translation matrix units must receive their exact publication unit key`)
      }
      if (workflow.jobs?.translate_sdk?.name !== 'translate:${{ matrix.target }}/${{ matrix.group }}') {
        errors.push(`${file}: SDK Translation matrix caller job must use its selected producer identity`)
      }
      if (workflow.jobs?.translate_guides_batches?.if !== "${{ needs.prepare_guides_batches.outputs.batch_count != '0' }}") {
        errors.push(`${file}: Guides translation batch matrix must run whenever its batch count is nonzero`)
      }
      if (['prepare_guides_batches', 'translate_guides_batches', 'translate_sdk'].some(jobName =>
        workflow.jobs?.[jobName]?.with?.target_baseline_sha !== '${{ needs.prepare.outputs.target_branch_sha }}')) {
        errors.push(`${file}: Translation producers must receive the same queue-owned target baseline`)
      }

      const guidesReady = workflow.jobs?.prepare_guides_publication_ready
      const guidesReadySource = JSON.stringify(guidesReady || {})
      if (JSON.stringify(guidesReady?.needs) !== JSON.stringify(['prepare', 'prepare_guides_batches', 'translate_guides_batches']) ||
          guidesReady?.permissions?.contents !== 'read' || guidesReady?.permissions?.actions !== 'read' ||
          !/translation-artifact-pairs\.js/.test(guidesReadySource) || !/translation-batch-set\.js plan/.test(guidesReadySource) ||
          /git push|staging/.test(guidesReadySource)) {
        errors.push(`${file}: Guides ready fan-in must validate complete batches read-only before emitting its descriptor`)
      }
      const guidesReadyRun = String(guidesReady?.steps?.find(step => step?.name === 'Validate and package complete Guides translation batch set')?.run || '')
      const guidesReadyDescriptor = guidesReady?.steps?.find(step => step?.name === 'Upload immutable Translation ready descriptor')
      const guidesCheckpointUpload = guidesReady?.steps?.find(step => step?.name === 'Upload Guides translation checkpoint')
      const guidesBaselineUpload = guidesReady?.steps?.find(step => step?.name === 'Upload Guides translation baseline')
      const guidesReadyBindings = String(guidesReady?.if || '').includes("needs.translate_guides_batches.result == 'skipped'") &&
        !String(guidesReady?.if || '').includes("batch_count != '0'") &&
        ['if [[ "$BATCH_COUNT" == 0 ]]', 'batchCount: 0', 'runAttempt: Number(process.env.GITHUB_RUN_ATTEMPT)',
          'pendingSetSha256: process.env.PENDING_SET_SHA256', 'checkpoint-manifest.json', 'baseline-manifest.json',
          'node scripts/docs-workflow/translation-artifact-pairs.js',
          '--checkpoints-root "$RUNNER_TEMP/translation-checkpoints"',
          '--baselines-root "$RUNNER_TEMP/translation-baselines"',
          '--target ja-JP --group guides --run-id "$GITHUB_RUN_ID" --batch-count "$BATCH_COUNT"',
          '--output "$RUNNER_TEMP/guides-artifact-pairs.json"',
          'checkpoint/checkpoint-group/manifest.json', 'baseline/checkpoint-group/manifest.json',
          'checkpoint/checkpoint-group.tar', 'baseline/checkpoint-group.tar',
          'tar -cf "$RUNNER_TEMP/guides-ready/checkpoint/checkpoint-group.tar" -C "$RUNNER_TEMP/guides-ready/checkpoint" checkpoint-group',
          'tar -cf "$RUNNER_TEMP/guides-ready/baseline/checkpoint-group.tar" -C "$RUNNER_TEMP/guides-ready/baseline" checkpoint-group']
          .every(fragment => guidesReadyRun.includes(fragment)) &&
        guidesCheckpointUpload?.with?.path === '${{ runner.temp }}/guides-ready/checkpoint/checkpoint-group.tar' &&
        guidesBaselineUpload?.with?.path === '${{ runner.temp }}/guides-ready/baseline/checkpoint-group.tar' &&
        guidesReadyDescriptor?.with?.name === 'publication-ready-translation-translation-ja-JP-guides-${{ github.run_id }}-${{ github.run_attempt }}'
      if (!guidesReadyBindings) {
        errors.push(`${file}: Guides ready fan-in must bind run attempt, batch count, pending checksum, and recoverable manifests`)
      }

      const guidesReadySteps = guidesReady?.steps || []
      const layoutStepName = 'Restore per-artifact batch download layout'
      const layoutStep = guidesReadySteps.find(step => step?.name === layoutStepName)
      const layoutStepRun = String(layoutStep?.run || '')
      const layoutStepPosition = guidesReadySteps.indexOf(layoutStep)
      const downloadStepPositions = ['Download complete Guides translation checkpoints', 'Download complete Guides translation baselines']
        .map(name => guidesReadySteps.findIndex(step => step?.name === name))
      const pairingStepPosition = guidesReadySteps.findIndex(step => step?.name === 'Validate and package complete Guides translation batch set')
      const guidesLayoutNormalized = Boolean(layoutStep) &&
        layoutStep?.if === "${{ needs.prepare_guides_batches.outputs.batch_count != '0' }}" &&
        downloadStepPositions.every(position => position !== -1 && position < layoutStepPosition) &&
        layoutStepPosition < pairingStepPosition && pairingStepPosition !== -1 &&
        /translation-batch-download-normalize\.js/.test(layoutStepRun) &&
        ['--target ja-JP --group guides', '--run-id "$GITHUB_RUN_ID"', '--kind checkpoint', '--kind baseline', '--batch-count "$BATCH_COUNT"'].every(fragment => layoutStepRun.includes(fragment))
      if (!guidesLayoutNormalized) {
        errors.push(`${file}: Guides batch downloads must be restored to per-artifact layout before pairing`)
      }

      const aggregateSource = JSON.stringify(aggregate || {})
      const aggregateSteps = aggregate?.steps || []
      const artifactNamesStep = aggregateSteps.find(step => step?.id === 'artifacts')
      const selectionDownload = aggregateSteps.find(step => step?.name === 'Download exact immutable Translation publication selection')
      const resultsDownload = aggregateSteps.find(step => step?.name === 'Download exact terminal Translation publication results')
      const documents = aggregateSteps.find(step => step?.id === 'documents')
      const verification = aggregateSteps.find(step => step?.name === 'Verify every successful publication result reaches the final target')
      if (JSON.stringify(aggregate?.needs) !== JSON.stringify(['prepare', 'publish_ready']) ||
          aggregate?.if !== "${{ always() && needs.prepare.result == 'success' && (!inputs.publish || inputs.production_queue_owned || false) }}" ||
          aggregate?.permissions?.actions !== 'read' || aggregate?.permissions?.contents !== 'read' ||
          !/artifactNames/.test(String(artifactNamesStep?.run || '')) ||
          selectionDownload?.with?.name !== '${{ steps.artifacts.outputs.selection }}' ||
          resultsDownload?.with?.name !== '${{ steps.artifacts.outputs.results }}' ||
          !/readPublicationDocument/.test(String(documents?.run || '')) ||
          !/validateTranslationPublicationDocuments/.test(String(documents?.run || '')) ||
          !/selection\.repository !== process\.env\.GITHUB_REPOSITORY/.test(String(documents?.run || '')) ||
          !/selection\.runAttempt !== Number\(process\.env\.GITHUB_RUN_ATTEMPT\)/.test(String(documents?.run || '')) ||
          !/selection\.selectionSha256 !== process\.env\.EXPECTED_SELECTION_SHA256/.test(String(documents?.run || '')) ||
          !/results\.overallStatus !== 'success'/.test(String(documents?.run || '')) ||
          verification?.env?.TARGET_BRANCH !== '${{ needs.prepare.outputs.target_branch }}' ||
          verification?.env?.PUBLISH_ENABLED !== '${{ inputs.publish }}' ||
          !/refs\/heads\/\$TARGET_BRANCH:refs\/remotes\/origin\/\$TARGET_BRANCH/.test(String(verification?.run || '')) ||
          !/target_sha.*FINAL_TARGET_SHA/.test(String(verification?.run || '')) ||
          !/verifyTranslationPublicationRepository\(\{selection, results, repository: process\.env\.GITHUB_WORKSPACE\}\)/.test(String(verification?.run || '')) ||
          /publish_ja_|publish_zh_|reconcile_/.test(aggregateSource)) {
        errors.push(`${file}: aggregate must consume and authenticate exact terminal Translation selection and results artifacts`)
      }

      if (/secrets: inherit/.test(source)) errors.push(`${file}: reusable translation must receive an explicit secret allowlist`)
      const inputs = workflow.on?.workflow_dispatch?.inputs || {}
      if (inputs.handoff_json?.required !== true || ['locale', 'group', 'tooling_sha', 'source_shas_json', 'target_branch'].some(input => inputs[input] !== undefined)) {
        errors.push(`${file}: must require one complete immutable handoff without duplicate identity inputs`)
      }
      const needsPrepare = job => {
        const needs = workflow.jobs?.[job]?.needs
        return (Array.isArray(needs) ? needs : [needs]).includes('prepare')
      }
      if (!needsPrepare('prepare_guides_batches') || !needsPrepare('translate_sdk') || !needsPrepare('translate_guides_batches')) {
        errors.push(`${file}: translation matrices must wait for complete handoff repository validation`)
      }
    }
    if (file === 'publish-translation.yml') {
      const dispatchInputs = workflow.on?.workflow_dispatch?.inputs || {}
      const publishJob = workflow.jobs?.publish_ready
      const aggregateJob = workflow.jobs?.aggregate
      const publishSteps = publishJob?.steps || []
      const selectionDownload = publishSteps.find(step => step?.id === 'selection')
      const authenticateStep = publishSteps.find(step => step?.name === 'Authenticate the producer publication selection')
      const publishStep = publishSteps.find(step => step?.id === 'publish')
      const publishCheckout = publishSteps.find(step => step?.uses === 'actions/checkout@v5')
      const aggregateSteps = aggregateJob?.steps || []
      const aggregateDownload = aggregateSteps.find(step => step?.id === 'selection')
      const aggregateDocuments = aggregateSteps.find(step => step?.id === 'documents')
      const aggregateVerify = aggregateSteps.find(step => step?.name === 'Verify every successful publication result reaches the final target')
      const aggregateResultsDownload = aggregateSteps.find(step => step?.name === 'Download exact terminal Translation publication results')
      const expectedPublishScript = [
        "await exec.exec('node', [",
        "  'scripts/docs-workflow/publication-coordinator.js',",
        "  '--selection', `${process.env.RUNNER_TEMP}/publication-selection/publication-selection.json`,",
        "  '--mode', 'publish',",
        "  '--poll-milliseconds', '10000',",
        "  '--candidate-polls', '6',",
        "  '--max-publish-attempts', '10',",
        "  '--deadline', String(Date.now() + 350 * 60 * 1000),",
        "  '--publisher-run-id', process.env.GITHUB_RUN_ID,",
        "  '--publisher-run-attempt', process.env.GITHUB_RUN_ATTEMPT,",
        '])',
      ].join('\n')
      const publisherSource = JSON.stringify(workflow)
      if (dispatchInputs.producer_run_id?.required !== true || dispatchInputs.producer_run_id?.type !== 'number' ||
          dispatchInputs.producer_run_attempt?.required !== true || dispatchInputs.producer_run_attempt?.type !== 'number' ||
          dispatchInputs.selection_sha256?.required !== true || dispatchInputs.selection_sha256?.type !== 'string' ||
          ['handoff_json', 'publish', 'production_queue_owned'].some(input => dispatchInputs[input] !== undefined) ||
          workflow.on?.workflow_call !== undefined) {
        errors.push(`${file}: publisher must require exact producer identity inputs without re-declaring translation inputs`)
      }
      if (publishJob?.name !== 'publish_ready' || publishJob?.needs !== undefined || publishJob?.if !== undefined ||
          publishJob?.permissions?.actions !== 'read' || publishJob?.permissions?.contents !== 'write' ||
          publishCheckout?.with?.ref !== '${{ steps.selection.outputs.tooling_sha }}' ||
          publishCheckout?.with?.['fetch-depth'] !== 0 || publishCheckout?.with?.['persist-credentials'] !== true ||
          !/gh run download "\$PRODUCER_RUN_ID" --repo "\$GITHUB_REPOSITORY" --name "\$selection_artifact"/.test(String(selectionDownload?.run || '')) ||
          !/publication-selection-translation-\$PRODUCER_RUN_ID-\$PRODUCER_RUN_ATTEMPT/.test(String(selectionDownload?.run || '')) ||
          !/\.runId' "\$selection"\)" == "\$PRODUCER_RUN_ID"/.test(String(selectionDownload?.run || '')) ||
          !/\.selectionSha256' "\$selection"\)" == "\$SELECTION_SHA256"/.test(String(selectionDownload?.run || '')) ||
          !/publication selection producer run mismatch/.test(String(authenticateStep?.run || '')) ||
          !/publication selection checksum mismatch/.test(String(authenticateStep?.run || '')) ||
          !/publication selection must be a publish selection/.test(String(authenticateStep?.run || '')) ||
          !/publication-contracts\.js validate-selection/.test(String(authenticateStep?.run || '')) ||
          publishStep?.uses !== 'actions/github-script@v8' || publishStep?.run !== undefined ||
          publishStep?.env?.GITHUB_TOKEN !== '${{ github.token }}' ||
          String(publishStep?.with?.script || '').trim() !== expectedPublishScript) {
        errors.push(`${file}: publish_ready must authenticate the producer selection and run the coordinator under publisher identity`)
      }
      if (JSON.stringify(aggregateJob?.needs) !== JSON.stringify(['publish_ready']) ||
          aggregateJob?.permissions?.actions !== 'read' || aggregateJob?.permissions?.contents !== 'read' ||
          !/gh run download "\$PRODUCER_RUN_ID"/.test(String(aggregateDownload?.run || '')) ||
          aggregateResultsDownload?.uses !== 'actions/download-artifact@v7' ||
          aggregateResultsDownload?.with?.name !== 'publication-results-translation-${{ inputs.producer_run_id }}-${{ inputs.producer_run_attempt }}' ||
          !/publication results publisher run mismatch/.test(String(aggregateDocuments?.run || '')) ||
          !/results\.overallStatus !== 'success'/.test(String(aggregateDocuments?.run || '')) ||
          !/validateTranslationPublicationDocuments/.test(String(aggregateDocuments?.run || '')) ||
          aggregateVerify?.env?.TARGET_BRANCH !== '${{ steps.selection.outputs.target_branch }}' ||
          !/refs\/heads\/\$TARGET_BRANCH:refs\/remotes\/origin\/\$TARGET_BRANCH/.test(String(aggregateVerify?.run || '')) ||
          !/target_sha.*FINAL_TARGET_SHA/.test(String(aggregateVerify?.run || '')) ||
          !/verifyTranslationPublicationRepository\(\{selection, results, repository: process\.env\.GITHUB_WORKSPACE\}\)/.test(String(aggregateVerify?.run || ''))) {
        errors.push(`${file}: aggregate must authenticate producer selection, publisher-bound results, and the final target`)
      }
      if (/TRANSLATION_AGENT_API_KEY|REVIEW_AGENT_API_KEY|APP_ID|APP_SECRET|FEISHU_HOST|handoff_json/.test(publisherSource)) {
        errors.push(`${file}: publisher must not receive paid Translation credentials or handoff content`)
      }
    }
    if (file === 'translate-content.yml' && /^concurrency:/m.test(source)) {
      errors.push(`${file}: reusable target-aware workflow must not share its caller's publication concurrency group`)
    }
    if (file === 'translate-content.yml') {
      const dispatchInputs = workflow.on?.workflow_dispatch?.inputs || {}
      const callInputs = workflow.on?.workflow_call?.inputs || {}
      if (
        dispatchInputs.tooling_sha?.required !== true
        || dispatchInputs.source_ref?.default !== 'dev'
        || callInputs.tooling_sha?.required !== true
        || callInputs.source_sha?.required !== true
      ) errors.push(`${file}: manual translation must resolve source_ref while reusable callers pass exact immutable SHAs`)
      const steps = workflow.jobs?.prepare?.steps || []
      const validationIndex = steps.findIndex(step => step?.name === 'Validate immutable tooling identity')
      const checkoutIndex = steps.findIndex(step => String(step?.uses || '').startsWith('actions/checkout@'))
      if (validationIndex < 0 || checkoutIndex < 0 || validationIndex >= checkoutIndex || steps[checkoutIndex]?.with?.ref !== '${{ inputs.tooling_sha }}' || /refs\/remotes\/origin\/(?:master|\$TARGET_BRANCH)|REQUESTED_(?:TOOLING|SOURCE)_SHA|git rev-parse[^\n]*TARGET_BRANCH/.test(source)) {
        errors.push(`${file}: validate exact immutable SHAs before checkout without branch-tip fallback`)
      }
      const groupValidation = 'node scripts/translation/validate-group.js --target "$TRANSLATION_TARGET" --group "$GROUP"'
      if (workflow.jobs?.publish_exact?.with?.validate_command !== groupValidation) errors.push(`${file}: target publication must use group-local validation without a site build`)
    }
  }

  const readWorkflow = (file) => fs.existsSync(path.join(directory, file))
    ? fs.readFileSync(path.join(directory, file), 'utf8')
    : ''
  const callerSource = readWorkflow('fetch-docs.yml')
  if (callerSource) {
    let caller
    try { caller = yaml.load(callerSource) } catch (_) { caller = null }
    const monitor = caller?.jobs?.monitor_docs_progress
    const prepareSteps = caller?.jobs?.prepare?.steps || []
    const installIndex = prepareSteps.findIndex(step => step?.run === 'pnpm install --frozen-lockfile')
    const readinessIndex = prepareSteps.findIndex(step => step?.name === 'Verify publication readiness')
    const inventoryIndex = prepareSteps.findIndex(step => step?.name === 'Verify immutable target localization inventory')
    const cardIndex = prepareSteps.findIndex(step => step?.name === 'Create progress card')
    const cardStep = cardIndex >= 0 ? prepareSteps[cardIndex] : null
    const readinessCommand = readinessIndex >= 0 ? String(prepareSteps[readinessIndex]?.run || '') : ''
    if (installIndex < 0 || readinessIndex <= installIndex || cardIndex <= readinessIndex ||
        readinessCommand !== 'node --test scripts/build/write-provenance.test.mjs scripts/doc-publish-bot/manualConfig.test.js scripts/docs-workflow/content-groups.test.js scripts/docs-workflow/fetch-reference-reconciliation.test.js scripts/docs-workflow/guides-cache-generation-lifecycle.test.js scripts/docs-workflow/guides-render-readiness.test.js scripts/docs-workflow/prepare-content-group-workspace.test.js scripts/restore-generated-state.test.js scripts/validate-workflow-policy.test.js') {
      errors.push('fetch-docs.yml: prepare must prove publication readiness before paid work starts')
    }
    const inventoryStep = inventoryIndex >= 0 ? prepareSteps[inventoryIndex] : null
    const inventoryCommands = executableCommandLines(inventoryStep?.run)
    if (inventoryIndex <= readinessIndex || cardIndex <= inventoryIndex ||
        String(inventoryStep?.if || '').trim() !== "${{ steps.refs.outputs.publish == 'true' }}" ||
        inventoryStep?.env?.INITIAL_TARGET_SHA !== '${{ steps.refs.outputs.initial_target_sha }}' ||
        !commandsAppearInOrder(inventoryCommands, [
          'set -euo pipefail',
          'git fetch --no-tags origin "$INITIAL_TARGET_SHA"',
          'bash scripts/restore-generated-state.sh --exact --ref "$INITIAL_TARGET_SHA"',
          'pnpm check:localization-input-inventory',
        ]) || /generate:localization-input-inventory/.test(String(inventoryStep?.run || ''))) {
      errors.push('fetch-docs.yml: prepare must validate the immutable target localization inventory before paid work starts')
    }
    const repairIndex = inventoryCommands.findIndex(command => /^node\s+scripts\/docs-workflow\/repair-fetch-dev\.js\s+repair(?:\s|$)/.test(command))
    const unshallowIndex = inventoryCommands.findIndex(command => /^git\s+fetch\s+--no-tags\s+--unshallow\s+origin\s+"\+refs\/heads\/\$TARGET_BRANCH:refs\/remotes\/origin\/\$TARGET_BRANCH"$/.test(command))
    const inventoryRun = String(inventoryStep?.run || '')
    if (repairIndex < 0 ||
        unshallowIndex < 0 ||
        unshallowIndex >= repairIndex ||
        !/if \[\[ "\$\(git rev-parse --is-shallow-repository\)" == true \]\]; then[\s\S]*git fetch --no-tags --unshallow origin "\+refs\/heads\/\$TARGET_BRANCH:refs\/remotes\/origin\/\$TARGET_BRANCH"/.test(inventoryRun) ||
        inventoryStep?.env?.TOOLING_SHA !== '${{ steps.refs.outputs.tooling_sha }}' ||
        inventoryStep?.env?.TARGET_BRANCH !== '${{ steps.refs.outputs.target_branch }}' ||
        !/repair-fetch-dev\.js repair[\s\S]*--target-branch "\$TARGET_BRANCH"[\s\S]*--remote origin/.test(inventoryRun) ||
        !/repaired_target_sha=\$\(git rev-parse "refs\/remotes\/origin\/\$TARGET_BRANCH\^\{commit\}"\)/.test(inventoryRun) ||
        !/bash scripts\/restore-generated-state\.sh --exact --ref "\$repaired_target_sha"/.test(inventoryRun) ||
        inventoryCommands.lastIndexOf('pnpm check:localization-input-inventory') <= repairIndex) {
      errors.push('fetch-docs.yml: prepare must self-heal a stale inventory via repair-fetch-dev and re-validate the repaired target tip')
    }
    if (cardStep?.['continue-on-error'] !== true || cardStep?.env?.CARD_TITLE !== 'Zilliz Cloud Docs Build' ||
        !/card_parts=\("Produce"\)[\s\S]*"Publish" "Verify"/.test(callerSource) ||
        /"Handoff"/.test(callerSource)) {
      errors.push('fetch-docs.yml: Build card must use the approved title, stages, and best-effort creation without a translation handoff stage')
    }
    if (/Translate manuals|Publish translations|Dispatch downstream translation/.test(callerSource)) {
      errors.push('fetch-docs.yml: Build card must not include downstream translation phases')
    }
    const coordinator = caller?.jobs?.publish_ready
    const coordinatorNeeds = Array.isArray(coordinator?.needs) ? coordinator.needs : []
    const coordinatorSteps = coordinator?.steps || []
    const coordinatorPublish = coordinatorSteps.find(step => step?.id === 'publish')
    const coordinatorScript = String(coordinatorPublish?.with?.script || '')
    if (coordinatorNeeds.join(',') !== 'prepare' || coordinator?.permissions?.contents !== 'write' || coordinator?.permissions?.actions !== 'read' ||
        coordinatorPublish?.uses !== 'actions/github-script@v8' || coordinatorPublish?.run !== undefined ||
        !/process\.env\.PUBLISH === 'true' \? 'publish' : 'artifact_only'[\s\S]*exec\.exec\('node', \[[\s\S]*publication-coordinator\.js[\s\S]*'--selection'[\s\S]*'--mode', mode/.test(coordinatorScript)) {
      errors.push('fetch-docs.yml: publish_ready must be the single Git writer and poll ready units from prepare only')
    }
    for (const legacy of ['publish_java', 'publish_node', 'publish_go', 'publish_cli', 'publish_rest', 'publish_python', 'publish_guides', 'publish_zh_guides', 'resolve_final']) {
      if (caller?.jobs?.[legacy]) errors.push(`fetch-docs.yml: legacy fixed publication job must be absent: ${legacy}`)
    }
    const referenceReconcile = caller?.jobs?.reconcile_reference_state
    const referenceNeeds = Array.isArray(referenceReconcile?.needs) ? referenceReconcile.needs : []
    const referenceStep = (referenceReconcile?.steps || []).find(step => step?.name === 'Reconcile and publish Fetch Reference derived state')
    const referenceRun = String(referenceStep?.run || '')
    const requiredReferenceCommands = [
      'fetch-reference-reconciliation.js reconcile',
      '--selection "$RUNNER_TEMP/publication-selection/publication-selection.json"',
      '--results "$RUNNER_TEMP/publication-results/publication-results.json"',
      '--repository-root "$GITHUB_WORKSPACE"',
      '--runner-temp "$RUNNER_TEMP"',
      '--remote origin',
    ]
    if (referenceNeeds.join(',') !== 'prepare,publish_ready' ||
        referenceReconcile?.permissions?.actions !== 'read' || referenceReconcile?.permissions?.contents !== 'write' ||
        String(referenceReconcile?.if || '').includes('run_translations') ||
        !String(referenceReconcile?.if || '').includes('always()') ||
        !String(referenceReconcile?.if || '').includes("needs.publish_ready.outputs.results_artifact_name != ''") ||
        /overall_status|needs\.publish_ready\.result\s*==\s*['\"]success['\"]/.test(String(referenceReconcile?.if || '')) ||
        referenceReconcile?.outputs?.final_target_sha !== '${{ steps.reconcile.outputs.final_target_sha }}' ||
        requiredReferenceCommands.some(command => !referenceRun.includes(command)) ||
        /git\s+(?:-C\s+[^\s]+\s+)?push|reference-manifest|restore-generated-state|validate-reference|publicationPaths|mapfile -t paths/.test(referenceRun)) {
      errors.push('fetch-docs.yml: Fetch must independently reconcile Reference derived state after source publication')
    }
    const recordPending = caller?.jobs?.record_pending_reconciliation
    const recordPendingCondition = String(recordPending?.if || '')
    if (!recordPendingCondition.includes('always()') ||
        !recordPendingCondition.includes("needs.prepare.outputs.publish == 'true'") ||
        !recordPendingCondition.includes("needs.prepare.outputs.has_translation_units == 'true'") ||
        !recordPendingCondition.includes("needs.publish_ready.result == 'success'") ||
        !recordPendingCondition.includes("needs.reconcile_reference_state.result == 'success'")) {
      errors.push('fetch-docs.yml: pending reconciliation evidence must be recorded only for published groups that actually yield translation units')
    }
    const zhSource = caller?.jobs?.produce_zh_guides_sources
    const zhRender = caller?.jobs?.render_zh_guides_tables
    const zhAssemble = caller?.jobs?.produce_zh_guides
    if (zhSource?.with?.site !== 'zh-CN' || zhRender?.with?.site !== 'zh-CN' || zhAssemble?.with?.site !== 'zh-CN' ||
        JSON.stringify(zhRender?.needs) !== JSON.stringify(['prepare', 'produce_zh_guides_sources']) ||
        JSON.stringify(zhAssemble?.needs) !== JSON.stringify(['prepare', 'produce_zh_guides_sources', 'render_zh_guides_tables']) ||
        zhAssemble?.with?.publication_unit_key !== 'source/guides-zh-CN') {
      errors.push('fetch-docs.yml: Chinese Guides must use a complete site-qualified producer lane bound to source/guides-zh-CN')
    }
    const guidesAssemblyPermissions = ['produce_guides', 'produce_zh_guides']
      .map(jobName => caller?.jobs?.[jobName]?.permissions)
    if (guidesAssemblyPermissions.some(permissions => permissions?.actions !== 'write' || permissions?.contents !== 'read' || Object.keys(permissions || {}).length !== 2)) {
      errors.push('fetch-docs.yml: Guides assembly callers must grant actions: write and contents: read')
    }
    const monitorNeeds = Array.isArray(monitor?.needs) ? monitor.needs : monitor?.needs ? [monitor.needs] : []
    if (monitorNeeds.length !== 1 || monitorNeeds[0] !== 'prepare') errors.push('fetch-docs.yml: central monitor must start after prepare only')
    if (monitor?.uses !== './.github/workflows/_monitor-docs-progress.yml') errors.push('fetch-docs.yml: central monitor must use _monitor-docs-progress.yml')
    if (monitor?.with?.run_translations !== undefined || !String(monitor?.if || '').includes("card_id != ''")) {
      errors.push('fetch-docs.yml: Build monitor must not receive translation intent and must require a created card')
    }
    const aggregateNeeds = Array.isArray(caller?.jobs?.aggregate?.needs) ? caller.jobs.aggregate.needs : []
    if (aggregateNeeds.includes('monitor_docs_progress')) errors.push('fetch-docs.yml: aggregate must not depend on the central monitor')
    const aggregateStep = (caller?.jobs?.aggregate?.steps || []).find(step => step?.id === 'aggregate')
    const aggregateRun = String(aggregateStep?.run || '')
    if (!/build-aggregate-input\.js[\s\S]*--publication-selection[\s\S]*--publication-results/.test(aggregateRun)) {
      errors.push('fetch-docs.yml: aggregate must consume publication selection and results')
    }
    const fallback = caller?.jobs?.finalize_card_fallback
    const fallbackNeeds = Array.isArray(fallback?.needs) ? fallback.needs : []
    if (fallbackNeeds.join(',') !== 'prepare,aggregate,monitor_docs_progress') errors.push('fetch-docs.yml: fallback must depend on prepare, aggregate, and monitor')
    if (String(fallback?.if || '').trim() !== "${{ always() && needs.prepare.outputs.card_id != '' }}") errors.push('fetch-docs.yml: terminal card finalizer must always run after aggregate and monitor when a card exists')
    const aggregateSource = callerSource.slice(callerSource.indexOf('  aggregate:'), callerSource.indexOf('  finalize_card_fallback:'))
    if (!/name: docs-card-report-\$\{\{ github\.run_id \}\}/.test(aggregateSource) || !/name: Upload final card report artifact[\s\S]*if: \$\{\{ always\(\) \}\}[\s\S]*continue-on-error: true/.test(aggregateSource)) {
      errors.push('fetch-docs.yml: aggregate must always attempt the final card report artifact')
    }
    const downloadEnglishGuidesReports = aggregateSource.indexOf('name: Download current English Guides reports')
    const downloadChineseGuidesReports = aggregateSource.indexOf('name: Download current Chinese Guides reports')
    const collectReports = aggregateSource.indexOf('name: Collect card report summaries')
    if (downloadEnglishGuidesReports < 0 || downloadChineseGuidesReports < 0) errors.push('fetch-docs.yml: aggregate must download current Guides locale reports')
    if (!(downloadEnglishGuidesReports >= 0 && downloadChineseGuidesReports >= 0 && collectReports > downloadEnglishGuidesReports && collectReports > downloadChineseGuidesReports)) {
      errors.push('fetch-docs.yml: current Guides locale reports must be downloaded before card collection')
    }
    if (!/name: Download current English Guides reports[\s\S]*name: docs-checkpoint-guides-en-\$\{\{ github\.run_id \}\}-reports[\s\S]*path: tmp\/card-guides-reports\/en/.test(aggregateSource) ||
        !/name: Download current Chinese Guides reports[\s\S]*name: docs-checkpoint-guides-zh-CN-\$\{\{ github\.run_id \}\}-reports[\s\S]*path: tmp\/card-guides-reports\/zh-CN/.test(aggregateSource)) {
      errors.push('fetch-docs.yml: Guides locale reports must restore into isolated collector directories')
    }
    if (!/CARD_GUIDES_REPORTS_ROOT: tmp\/card-guides-reports/.test(aggregateSource) ||
        !/CARD_EXPECT_EN_GUIDES_REPORTS:/.test(aggregateSource) ||
        !/CARD_EXPECT_ZH_GUIDES_REPORTS:/.test(aggregateSource)) {
      errors.push('fetch-docs.yml: card collection must declare both expected Guides locale report sets')
    }
    const aggregateSteps = caller?.jobs?.aggregate?.steps || []
    const artifactLinkIndex = aggregateSteps.findIndex(step => step?.id === 'report_artifact_links')
    const reportsIndex = aggregateSteps.findIndex(step => step?.id === 'reports')
    const artifactLinkStep = artifactLinkIndex >= 0 ? aggregateSteps[artifactLinkIndex] : null
    const reportsStep = reportsIndex >= 0 ? aggregateSteps[reportsIndex] : null
    if (artifactLinkIndex < 0 || reportsIndex <= artifactLinkIndex || artifactLinkStep?.['continue-on-error'] !== true ||
        !/gh api --paginate[^\n]*\| jq -s '\[\.\[\]\.artifacts\[\]\]'[\s\S]*resolve-card-artifact-links\.js/.test(artifactLinkStep?.run || '') ||
        reportsStep?.env?.CARD_REPORT_ARTIFACT_URL_EN !== '${{ steps.report_artifact_links.outputs.en_url }}' ||
        reportsStep?.env?.CARD_REPORT_ARTIFACT_URL_ZH_CN !== '${{ steps.report_artifact_links.outputs.zh_cn_url }}' ||
        Object.hasOwn(reportsStep?.env || {}, 'CARD_REPORT_ARTIFACT_URL')) {
      errors.push('fetch-docs.yml: aggregate must resolve exact Guides report artifact links before collection')
    }
    if (/#artifacts|CARD_GUIDES_PUBLICATION|Guides translation publication/.test(aggregateSource)) {
      errors.push('fetch-docs.yml: Build report collection must not use run-wide or inline translation reports')
    }
    if (!/produce_guides:[\s\S]*assembly_decision_sha256: \$\{\{ needs\.produce_guides_sources\.outputs\.assembly_decision_sha256 \}\}/.test(callerSource)) {
      errors.push('fetch-docs.yml: must pass the canonical Guides assembly decision hash into assembly')
    }
    const createReport = aggregateSource.indexOf('name: Create final card report artifact')
    const firstReportDownload = Math.min(...[downloadEnglishGuidesReports, downloadChineseGuidesReports].filter(index => index >= 0))
    const reportIngestion = aggregateSource.slice(Number.isFinite(firstReportDownload) ? firstReportDownload : 0, createReport >= 0 ? createReport : aggregateSource.length)
    if (/APP_ID|APP_SECRET|SPACE_ID|FIGMA_API_KEY|MODEL_API_KEY/.test(reportIngestion)) {
      errors.push('fetch-docs.yml: aggregate report ingestion must not receive Feishu credentials')
    }
    if (/name: Finish progress card|report-live-card\.sh/.test(callerSource)) errors.push('fetch-docs.yml: aggregate must not directly patch the card')
  }

  const distributedFiles = [
    '_fetch-content-group.yml', '_fetch-guides-sources.yml', '_assemble-guides.yml',
    '_translate-content-group.yml', '_verify-docs.yml',
  ]
  const distributedPattern = /report-live-card\.sh|report-to-lark --card-(?:phase|finish|state-file|advance)|docs-tooling report-card (?:advance|finish|note)/
  for (const file of distributedFiles) {
    const source = readWorkflow(file)
    if (distributedPattern.test(source)) errors.push(`${file}: distributed card update is forbidden`)
    if (/^      card_(?:id|started_at|stages|mode):/m.test(source)) errors.push(`${file}: reporting-only card inputs are forbidden`)
  }

  const guidesSource = readWorkflow('_fetch-guides-sources.yml')
  if (guidesSource) {
    if (!/name: Create Guides progress metadata[\s\S]*continue-on-error: true/.test(guidesSource) ||
        !/schemaVersion:2[\s\S]*locale:process\.env\.ZDOC_SITE[\s\S]*tableTotal:/.test(guidesSource) ||
        !/name: Upload Guides progress metadata[\s\S]*continue-on-error: true[\s\S]*name: docs-progress-metadata-\$\{\{ inputs\.site \}\}-\$\{\{ github\.run_id \}\}/.test(guidesSource)) {
      errors.push('_fetch-guides-sources.yml: Guides progress metadata must be best-effort, locale-qualified, and run-scoped')
    }
    let guidesWorkflow = {}
    try { guidesWorkflow = yaml.load(guidesSource) } catch {}
    const guidesSteps = guidesWorkflow.jobs?.fetch?.steps || []
    const stepById = new Map(guidesSteps.filter(step => step.id).map(step => [step.id, step]))
    const sourceConfigIndex = guidesSteps.findIndex(step => step.name === 'Resolve site-owned Guides source')
    const firstCacheIndex = guidesSteps.findIndex(step => step.name === 'Compute Guides cache generation keys')
    if (sourceConfigIndex < 0 || sourceConfigIndex >= firstCacheIndex ||
        guidesSteps[sourceConfigIndex]?.run !== 'pnpm docs-tooling guides-source-config --site "${{ inputs.site }}" --github-output "$GITHUB_ENV"') {
      errors.push('_fetch-guides-sources.yml: site-owned Guides source config must be resolved before cache operations')
    }
    if (!/artifact_name: guides-sources-\$\{\{ inputs\.site \}\}-\$\{\{ github\.run_id \}\}/.test(guidesSource) ||
        !/name: guides-sources-\$\{\{ inputs\.site \}\}-\$\{\{ github\.run_id \}\}/.test(guidesSource)) {
      errors.push('_fetch-guides-sources.yml: Guides source artifact identity must include the site')
    }
    const tableMatrix = stepById.get('table_matrix')
    if (!/guides-tables\.js matrix[\s\S]*--site "\$\{\{ inputs\.site \}\}"/.test(tableMatrix?.run || '')) {
      errors.push('_fetch-guides-sources.yml: Guides table matrix generation must pass the required site')
    }
    const sourceFetchIndex = guidesSteps.findIndex(step => step.name === 'Fetch shared guides sources')
    const renderReadinessIndex = guidesSteps.findIndex(step => step.name === 'Validate Guides render readiness')
    const tableMatrixIndex = guidesSteps.findIndex(step => step.id === 'table_matrix')
    if (!(renderReadinessIndex > sourceFetchIndex && renderReadinessIndex < tableMatrixIndex) ||
        !/guides-render-readiness\.js[\s\S]*--site "\$\{\{ inputs\.site \}\}"/.test(guidesSteps[renderReadinessIndex]?.run || '')) {
      errors.push('_fetch-guides-sources.yml: Guides render readiness must be validated before table matrix fan-out')
    }
    const requiredCacheSteps = [
      'Compute Guides cache generation keys',
      'Restore Guides v5 cache candidate',
      'Validate and promote Guides v5 cache candidate',
      'Restore Guides v4 cache candidate',
      'Validate and promote Guides v4 cache candidate',
    ]
    let lastCacheStep = -1
    for (const name of requiredCacheSteps) {
      const index = guidesSteps.findIndex(step => step.name === name)
      if (index <= lastCacheStep) {
        errors.push('_fetch-guides-sources.yml: Guides cache candidates must restore and validate in v5 then v4 order')
        break
      }
      lastCacheStep = index
    }
    const restoreKeyLines = guidesSource.match(/^\s+restore-keys:/gm) || []
    const v5Restore = stepById.get('source_cache_v5')
    const v4Restore = stepById.get('source_cache_v4')
    const keyStep = stepById.get('source_cache_keys')
    if (restoreKeyLines.length !== 2 || v5Restore?.with?.['restore-keys'] !== 'guides-source-${{ inputs.site }}-v5-' || v5Restore?.with?.path !== 'tmp/guides-source-cache-v5' ||
        v4Restore?.if !== "${{ steps.source_cache_v5_check.outputs.source_valid != 'true' && steps.source_cache_keys.outputs.v4_restore_enabled == 'true' }}" || v4Restore?.with?.['restore-keys'] !== '${{ steps.source_cache_keys.outputs.v4_prefix }}' || v4Restore?.with?.path !== 'tmp/guides-source-cache-v4' || v4Restore?.with?.key !== '${{ steps.source_cache_keys.outputs.v4_lookup }}' ||
        !/guides-source-cache\.js key[^\n]*--version 4[\s\S]*v4_prefix[\s\S]*v4_restore_enabled/.test(keyStep?.run || '')) {
      errors.push('_fetch-guides-sources.yml: Guides v5 self-contained restore and v4 snapshot-scoped fallback require isolated payload paths')
    }
    const v4Validation = stepById.get('source_cache_v4_check')?.run || ''
    const v5Validation = stepById.get('source_cache_v5_check')?.run || ''
    if (!/\[\[ -e "\$payload" \|\| -L "\$payload" \]\] && candidate_present=true[\s\S]*\[\[ -d "\$payload" && ! -L "\$payload" \]\][\s\S]*guides-source-cache-generation\.js validate[\s\S]*guides-source-cache-generation\.js promote[\s\S]*source_valid=true[\s\S]*media_valid=true/.test(v5Validation)) {
      errors.push('_fetch-guides-sources.yml: malformed v5 cache payload must be rejected before self-contained snapshot promotion')
    }
    if (!/guides-source-cache-source-promotion\.js validate[\s\S]*--payload "\$staged"[\s\S]*guides-source-cache\.js validate-media[\s\S]*"\$staged\/media-manifest\.json"/.test(v4Validation) ||
        !/else[\s\S]*guides-source-cache-source-promotion\.js promote[\s\S]*--payload "\$staged"[\s\S]*source_valid=true/.test(v4Validation)) {
      errors.push('_fetch-guides-sources.yml: v4 Guides source and media validity must remain independent before promotion')
    }
    if (!/\[\[ -e "\$payload" \|\| -L "\$payload" \]\] && candidate_present=true[\s\S]*\[\[ -d "\$payload" && ! -L "\$payload" && -f "\$snapshot" \]\]/.test(v4Validation)) {
      errors.push('_fetch-guides-sources.yml: malformed v4 cache payload must be reported as an invalid candidate')
    }
    if (/source_cache_v[123]|Guides v[123] cache|--version [123]\b/.test(guidesSource)) {
      errors.push('_fetch-guides-sources.yml: Guides cache compatibility must retain only v5 and temporary v4')
    }
    if (/cache-hit/.test(guidesSource)) errors.push('_fetch-guides-sources.yml: Guides fallback must never trust cache-hit before validation')
    if (/rm -rf[^\n]*packages\/docs-tooling\/src\/lark\/meta\/(?:source-cache|media-cache)\/?(?:\s|$)/.test(guidesSource)) {
      errors.push('_fetch-guides-sources.yml: Guides cleanup must remove exact cache leaves and preserve unrelated cache state')
    }
    for (const [validationName, nextRestoreName, requiredCleanup] of [
      ['Validate and promote Guides v5 cache candidate', 'Restore Guides v4 cache candidate', /rm -rf "\$staged" "\$payload"[\s\S]*guides-source-cache-source-promotion\.js cleanup[\s\S]*--scope all/],
      ['Validate and promote Guides v4 cache candidate', 'Select validated Guides cache candidate', /rm -rf "\$staged" tmp\/guides-source-cache-v4[\s\S]*guides-source-cache-source-promotion\.js cleanup[\s\S]*--scope all/],
    ]) {
      const block = guidesSource.slice(guidesSource.indexOf(`name: ${validationName}`), guidesSource.indexOf(`name: ${nextRestoreName}`))
      if (!requiredCleanup.test(block)) {
        errors.push('_fetch-guides-sources.yml: rejected Guides cache residue must be removed before fallback restore')
        break
      }
    }
    const cacheSelection = stepById.get('source_cache_check')?.run || ''
    if (!/source_cache_v5_check\.outputs\.source_valid[\s\S]*cache_version=v5[\s\S]*cache_state=valid[\s\S]*source_cache_v4_check\.outputs\.source_valid[\s\S]*cache_version=v4[\s\S]*cache_state=legacy/.test(cacheSelection)) {
      errors.push('_fetch-guides-sources.yml: Guides cache selection must prefer valid v5 and classify v4 as legacy')
    }
    const sourceFetchBlock = guidesSource.slice(
      guidesSource.indexOf('name: Fetch shared guides sources'),
      guidesSource.indexOf('name: Prefetch shared guides media'),
    )
    if (!/steps\.source_cache_check\.outputs\.source_valid/.test(sourceFetchBlock) || /steps\.source_cache_check\.outputs\.media_valid/.test(sourceFetchBlock)) {
      errors.push('_fetch-guides-sources.yml: full fetch must depend only on source validity')
    }
    const mediaPrefetchBlock = guidesSource.slice(
      guidesSource.indexOf('name: Prefetch shared guides media'),
      guidesSource.indexOf('id: source_cache_result'),
    )
    if (!/steps\.source_cache_check\.outputs\.media_valid/.test(mediaPrefetchBlock) ||
        !/Media cache unavailable; rebuilding complete canonical media coverage/.test(mediaPrefetchBlock) ||
        !/--snapshot packages\/docs-tooling\/src\/lark\/meta\/reports\/guides-source-snapshot-candidate\.json/.test(mediaPrefetchBlock) ||
        !/--report packages\/docs-tooling\/src\/lark\/meta\/reports\/guides-media-prefetch\.json/.test(mediaPrefetchBlock) ||
        !/if \[\[ "\$\{\{ steps\.source_cache_check\.outputs\.media_valid \}\}" == true \]\]; then[\s\S]*--mode incremental[\s\S]*--cache-state valid[\s\S]*--plan packages\/docs-tooling\/src\/lark\/meta\/reports\/guides-\$\{\{ inputs\.site \}\}-incremental-fetch-plan\.json[\s\S]*--previous-manifest "\$media_manifest_path"/.test(mediaPrefetchBlock) ||
        !/else[\s\S]*--mode recovery[\s\S]*--cache-state "\$cache_state"/.test(mediaPrefetchBlock)) {
      errors.push('_fetch-guides-sources.yml: invalid media cache must trigger full canonical media recovery')
    }
    const recoveryBranch = mediaPrefetchBlock.slice(mediaPrefetchBlock.indexOf('else'), mediaPrefetchBlock.indexOf('node scripts/docs-workflow/guides-media-prefetch.js'))
    if (/--plan|--doc-token|--previous-manifest/.test(recoveryBranch)) errors.push('_fetch-guides-sources.yml: recovery media prefetch must use complete candidate snapshot coverage')
    const resultStep = stepById.get('source_cache_result')
    if (!resultStep || !/source_valid=true[\s\S]*media_valid=true[\s\S]*cache_version[\s\S]*cache_save_required/.test(resultStep.run || '') ||
        !/guides-cache-save-decision\.js decide[\s\S]*--cache-version "\$cache_version"[\s\S]*--prefetch-mode[\s\S]*--candidate "\$candidate"[\s\S]*--baseline "\$baseline"/.test(resultStep.run || '') || /candidate_key|baseline_key/.test(resultStep.run || '')) {
      errors.push('_fetch-guides-sources.yml: Guides cache result must emit validity, version, and save requirement from legacy, recovery, or snapshot change')
    }
    const tableIndex = guidesSteps.findIndex(step => step.name === 'Build Guides table render matrix')
    const decisionIndex = guidesSteps.findIndex(step => step.name === 'Evaluate Guides assembly reuse')
    const artifactIndex = guidesSteps.findIndex(step => step.name === 'Create shared source artifact')
    const decisionStep = stepById.get('assembly_decision')
    if (!(tableIndex >= 0 && tableIndex < decisionIndex && decisionIndex < artifactIndex) ||
        !/git -C "\$RUNNER_TEMP\/baseline" rev-parse HEAD[\s\S]*guides-assembly-identity\.js decide[\s\S]*--table-count "\$\{\{ steps\.table_matrix\.outputs\.count \}\}"[\s\S]*validate-decision[\s\S]*decision-sha[\s\S]*assembly_decision_sha256/.test(decisionStep?.run || '')) {
      errors.push('_fetch-guides-sources.yml: assembly reuse decision must follow final table planning and precede source artifact creation')
    }
    const cloudStep = guidesSteps.find(step => step.name === 'Generate selected cloud Guides sources')
    if (!cloudStep || cloudStep.if !== "${{ inputs.site == 'en' }}" ||
        !/guides-cloud-sources\.js/.test(cloudStep.run || '')) {
      errors.push('_fetch-guides-sources.yml: cloud English Guides source generation must stay isolated to site en')
    }
    const localizedStep = guidesSteps.find(step => step.name === 'Generate selected localized Chinese Guides sources')
    if (!localizedStep || localizedStep.if !== "${{ inputs.site == 'zh-CN' }}" ||
        !/guides-localized-sources\.js/.test(localizedStep.run || '')) {
      errors.push('_fetch-guides-sources.yml: localized Chinese Guides source generation must stay isolated to site zh-CN')
    }
    const baselineStep = guidesSteps.find(step => step.name === 'Prepare immutable baseline')
    if (!/generated\/en\/manifests\/cloud-pages\/guides/.test(baselineStep?.run || '')) {
      errors.push('_fetch-guides-sources.yml: immutable baseline preparation must seed cloud English Guides manifests for en')
    }
    if (!/generated\/zh-CN\/manifests\/localized-pages\/guides/.test(baselineStep?.run || '')) {
      errors.push('_fetch-guides-sources.yml: immutable baseline preparation must seed localized Chinese Guides manifests for zh-CN')
    }
    if (!/^      assembly_decision_sha256: \{ value: '\$\{\{ jobs\.fetch\.outputs\.assembly_decision_sha256 \}\}' \}$/m.test(guidesSource) || !/^      assembly_decision_sha256: \$\{\{ steps\.assembly_decision\.outputs\.assembly_decision_sha256 \}\}$/m.test(guidesSource)) {
      errors.push('_fetch-guides-sources.yml: must expose the canonical assembly decision hash')
    }
    if (/packages\/docs-tooling\/src\/lark\/meta\/assembly\/guides(?:-zh-CN)?\.json/.test(guidesSource) ||
        !/--baseline-descriptor "\$assembly_descriptor_path"/.test(stepById.get('baseline_recovery')?.run || '') ||
        !/--baseline-descriptor "\$assembly_descriptor_path"/.test(decisionStep?.run || '')) {
      errors.push('_fetch-guides-sources.yml: Guides assembly descriptor must use the site-resolved $assembly_descriptor_path instead of hardcoding guides.json')
    }
    const fetchTocInput = guidesWorkflow.on?.workflow_call?.inputs?.guides_toc_source
    if (!fetchTocInput || fetchTocInput.default !== 'feishu' ||
        guidesWorkflow.jobs?.fetch?.env?.GUIDES_TOC_SOURCE !== '${{ inputs.guides_toc_source }}') {
      errors.push('_fetch-guides-sources.yml: guides_toc_source input must default to feishu and expose GUIDES_TOC_SOURCE in job env')
    }
    const preSynthesizeIndex = guidesSteps.findIndex(step => step.id === 'synthesize_git_toc_pre')
    const sharedSelectionIndex = guidesSteps.findIndex(step => step.id === 'shared_selection')
    const postSynthesizeIndex = guidesSteps.findIndex(step => step.id === 'synthesize_git_toc')
    const generateSharedIndex = guidesSteps.findIndex(step => step.name === 'Generate selected shared Guides sources')
    const preSynthesizeStep = guidesSteps[preSynthesizeIndex]
    const postSynthesizeStep = guidesSteps[postSynthesizeIndex]
    const validSynthesizeStep = step => Boolean(
      step &&
      step.if === "${{ inputs.guides_toc_source == 'git' }}" &&
      step.env?.TOC_SITE === '${{ inputs.site }}' &&
      step.env?.TOC_MASTER_SHA === '${{ inputs.master_sha }}' &&
      step.env?.TOC_DEV_BASELINE_SHA === '${{ inputs.dev_baseline_sha }}' &&
      !/\$\{\{/.test(String(step.run || '')) &&
      /guides-toc-control-plane\.js[\s\S]*--operation synthesize-fetch[\s\S]*--snapshot [\s\S]*--plan [\s\S]*--shared-preparation /.test(String(step.run || '')),
    )
    if (preSynthesizeIndex < 0 ||
        preSynthesizeIndex >= sharedSelectionIndex ||
        postSynthesizeIndex <= sourceFetchIndex ||
        postSynthesizeIndex >= generateSharedIndex ||
        !validSynthesizeStep(preSynthesizeStep) ||
        !validSynthesizeStep(postSynthesizeStep)) {
      errors.push('_fetch-guides-sources.yml: Git TOC fetch synthesis must run pre-upstream and post-source-fetch under guides_toc_source == git with env-isolated inputs')
    }
    const feishuOnlyStepNames = [
      'Preflight Guides Base before source fetch',
      'Fetch shared guides sources',
      'Audit canonical links in fetched Guides sources',
      'Report canonical links to table',
    ]
    validateGuidesSourceSecrets(guidesWorkflow, guidesSteps, feishuOnlyStepNames, errors)
    for (const stepName of feishuOnlyStepNames) {
      const step = guidesSteps.find(item => item.name === stepName)
      if (!step || step.if !== "${{ inputs.guides_toc_source != 'git' }}") {
        errors.push(`_fetch-guides-sources.yml: Feishu-only step "${stepName}" must be symmetrically gated on guides_toc_source != git`)
      }
    }
    if (!/&& "\$GUIDES_TOC_SOURCE" != git/.test(tableMatrix?.run || '')) {
      errors.push('_fetch-guides-sources.yml: table_matrix baseline recovery expansion must skip when GUIDES_TOC_SOURCE == git')
    }
  }
  for (const file of ['_assemble-guides.yml', '_translate-content-group.yml', '_verify-docs.yml']) {
    if (/APP_ID|APP_SECRET/.test(readWorkflow(file))) errors.push(`${file}: non-source job must not receive Feishu app credentials`)
  }

  const monitorSource = readWorkflow('_monitor-docs-progress.yml')
  if (monitorSource) {
    if (!/^permissions:\n  actions: read\n  contents: read$/m.test(monitorSource)) errors.push('_monitor-docs-progress.yml: monitor permissions must be actions: read and contents: read')
    if (/contents: write|actions: write|SPACE_ID|FIGMA_API_KEY|MODEL_API_KEY|AWS_ACCESS_KEY_ID|AWS_SECRET_ACCESS_KEY/.test(monitorSource)) errors.push('_monitor-docs-progress.yml: monitor must not receive write or source-production credentials')
  } else if (callerSource) {
    errors.push('_monitor-docs-progress.yml: central monitor workflow is required')
  }

  const translationSource = readWorkflow('translate-codex.yml')
  const translationMonitorSource = readWorkflow('_monitor-translation-progress.yml')
  if (translationSource) {
    let translation = {}
    try { translation = yaml.load(translationSource) } catch {}
    const initialize = translation.jobs?.initialize_translation_card
    const translationMonitor = translation.jobs?.monitor_translation_progress
    const translationAggregateNeeds = Array.isArray(translation.jobs?.aggregate?.needs) ? translation.jobs.aggregate.needs : []
    const translationCard = (initialize?.steps || []).find(step => step?.id === 'card')
    if (!String(initialize?.if || '').includes("inputs.request_id != ''") ||
        translationCard?.['continue-on-error'] !== true ||
        !/Zilliz Cloud Docs Translation/.test(translationCard?.run || '') ||
        !/Prepare,Translate,Publish,Aggregate/.test(translationCard?.run || '')) {
      errors.push('translate-codex.yml: Translation card must use the approved title, stages, and best-effort creation')
    }
    if (translationMonitor?.uses !== './.github/workflows/_monitor-translation-progress.yml' ||
        JSON.stringify(translationMonitor?.needs) !== JSON.stringify(['initialize_translation_card', 'prepare']) ||
        translationMonitor?.if !== "${{ always() && needs.initialize_translation_card.outputs.card_id != '' }}" ||
        translationMonitor?.with?.publication_run_attempt !== '${{ fromJSON(github.run_attempt) }}' ||
        translationMonitor?.with?.publication_selection_sha256 !== '${{ needs.prepare.outputs.publication_selection_sha256 }}' ||
        translationAggregateNeeds.includes('monitor_translation_progress')) {
      errors.push('translate-codex.yml: Translation monitor must be independent from the child aggregate')
    }
  }
  if (translationMonitorSource) {
    let translationMonitorWorkflow = {}
    try { translationMonitorWorkflow = yaml.load(translationMonitorSource) } catch {}
    const translationMonitorInputs = translationMonitorWorkflow.on?.workflow_call?.inputs || {}
    const translationMonitorScript = fs.readFileSync(path.join(process.cwd(), 'scripts/docs-workflow/monitor-translation-progress.js'), 'utf8')
    if (!/^permissions:\n  actions: read\n  contents: read$/m.test(translationMonitorSource) ||
        translationMonitorInputs.publication_run_attempt?.required !== true ||
        translationMonitorInputs.publication_selection_sha256?.required !== false ||
        translationMonitorInputs.publication_selection_sha256?.default !== '' ||
        !/HANDOFF_JSON: \$\{\{ inputs\.handoff_json \}\}[\s\S]*REQUEST_ID: \$\{\{ inputs\.request_id \}\}[\s\S]*PUBLISH_ENABLED: \$\{\{ inputs\.publish_enabled \}\}[\s\S]*PUBLICATION_RUN_ATTEMPT: \$\{\{ inputs\.publication_run_attempt \}\}[\s\S]*PUBLICATION_SELECTION_SHA256: \$\{\{ inputs\.publication_selection_sha256 \}\}/.test(translationMonitorSource) ||
        !/artifactNames/.test(translationMonitorScript) ||
        !/candidate\.revision > minimumRevision[\s\S]*sort\(\(left, right\) => right\.revision - left\.revision/.test(translationMonitorScript) ||
        !/downloadPublicationResults[\s\S]*publication-results\.json/.test(translationMonitorScript) ||
        !/prepare\?\.status === 'completed' && prepare\.conclusion === 'success' && !publicationSelectionSha256/.test(translationMonitorScript) ||
        !/if \(publicationSelectionSha256\) await loadPublicationArtifacts\(\)/.test(translationMonitorScript) ||
        !/aggregate\?\.status === 'completed' && !publicationResults/.test(translationMonitorScript) ||
        /contents: write|actions: write|SPACE_ID|FIGMA_API_KEY|MODEL_API_KEY/.test(translationMonitorSource)) {
      errors.push('_monitor-translation-progress.yml: Translation monitor must be read-only and consume exact progress and terminal result artifacts')
    }
  } else if (translationSource) {
    errors.push('_monitor-translation-progress.yml: Translation monitor workflow is required')
  }

  const watchdogSource = readWorkflow('docs-ingestion-watchdog.yml')
  if (watchdogSource) {
    const watchdog = yaml.load(watchdogSource)
    if (watchdog.permissions?.actions !== 'read' || watchdog.permissions?.contents !== 'read' || Object.keys(watchdog.permissions || {}).length !== 2) {
      errors.push('docs-ingestion-watchdog.yml: watchdog permissions must be actions: read and contents: read only')
    }
    if (!/node scripts\/docs-workflow\/docs-ingestion-watchdog\.js[\s\S]*--repository "\$GITHUB_REPOSITORY"[\s\S]*--output tmp\/docs-ingestion-watchdog\.json/.test(watchdogSource)) {
      errors.push('docs-ingestion-watchdog.yml: watchdog must call the repository evaluator')
    }
    if (/git push|workflow_dispatches|gh workflow run|fetch-lark-docs|\bdeploy\b|contents: write|actions: write/.test(watchdogSource)) {
      errors.push('docs-ingestion-watchdog.yml: watchdog must remain read-only and must not dispatch, publish, or deploy')
    }
    if (!/continue-on-error: true[\s\S]*docs-ingestion-watchdog\.js/.test(watchdogSource) ||
        !/if-no-files-found: error/.test(watchdogSource) ||
        !/report-card create[\s\S]*report-card note --file[\s\S]*report-card finish/.test(watchdogSource) ||
        !/if \[ "\$WATCHDOG_OUTCOME" != "success" \][\s\S]*exit 1/.test(watchdogSource)) {
      errors.push('docs-ingestion-watchdog.yml: watchdog must upload evidence, alert best-effort, and preserve evaluator failure')
    }
  }

  const externalLinkWatchdogSource = readWorkflow('external-link-watchdog.yml')
  if (externalLinkWatchdogSource) {
    const externalLinkWatchdog = yaml.load(externalLinkWatchdogSource)
    const retiredExternalScanner = ['check', '404'].join('-')
    const triggerNames = Object.keys(externalLinkWatchdog.on || {}).sort()
    if (triggerNames.length !== 2 || triggerNames[0] !== 'schedule' || triggerNames[1] !== 'workflow_dispatch' ||
        externalLinkWatchdog.on?.schedule?.length !== 1 || externalLinkWatchdog.on.schedule[0]?.cron !== '0 1 * * *') {
      errors.push('external-link-watchdog.yml: watchdog triggers must be the daily schedule and manual dispatch only')
    }
    if (externalLinkWatchdog.permissions?.actions !== 'read' || externalLinkWatchdog.permissions?.contents !== 'read' || Object.keys(externalLinkWatchdog.permissions || {}).length !== 2) {
      errors.push('external-link-watchdog.yml: watchdog permissions must be actions: read and contents: read only')
    }
    if (externalLinkWatchdog.concurrency?.group !== 'external-link-watchdog' || externalLinkWatchdog.concurrency?.['cancel-in-progress'] !== false) {
      errors.push('external-link-watchdog.yml: watchdog concurrency must serialize scans without cancellation')
    }
    if (!/pnpm docs-tooling check-links --site en --output tmp\/external-link-watchdog\/en\.md/.test(externalLinkWatchdogSource) ||
        !/pnpm docs-tooling check-links --site zh-CN --output tmp\/external-link-watchdog\/zh-CN\.md/.test(externalLinkWatchdogSource) ||
        !/pnpm build:zh-CN/.test(externalLinkWatchdogSource) || externalLinkWatchdogSource.includes(`scripts/${retiredExternalScanner}.js`)) {
      errors.push('external-link-watchdog.yml: watchdog must use the canonical rendered-site checker and no retired scanner')
    }
    if (/uses:\s*actions\/cache@|\bbaseline\b|\backnowledg(?:e|ement)\b|\bsuppress(?:ion|ed)?\b/i.test(externalLinkWatchdogSource)) {
      errors.push('external-link-watchdog.yml: watchdog must not cache or suppress external-link observations')
    }
    const externalLinkJobs = Object.values(externalLinkWatchdog.jobs || {})
    const externalLinkSteps = externalLinkJobs.length === 1 && Array.isArray(externalLinkJobs[0]?.steps) ? externalLinkJobs[0].steps : []
    const externalLinkScan = externalLinkSteps.find(step => step?.id === 'scan')
    if (!externalLinkScan || externalLinkScan['continue-on-error'] !== undefined) {
      errors.push('external-link-watchdog.yml: rendered-site scan must fail closed on checker errors')
    }
    const upload = externalLinkSteps.find(step => step?.name === 'Upload external link report')
    const reportNote = externalLinkSteps.find(step => step?.name === 'Build documentation site change and link health note')
    const reportCreate = externalLinkSteps.find(step => step?.name === 'Create documentation site report card')
    const reportAttach = externalLinkSteps.find(step => step?.name === 'Attach documentation site report note')
    const reportFinish = externalLinkSteps.find(step => step?.name === 'Finish documentation site report card')
    const reportSteps = [reportNote, reportCreate, reportAttach, reportFinish]
    if (reportSteps.some(step => !step) || reportNote?.if !== undefined || reportCreate?.if !== undefined ||
        String(reportAttach?.if || '') !== "${{ steps.report_card.outputs.card_id != '' && steps.report_note.outcome == 'success' }}" ||
        String(reportFinish?.if || '') !== "${{ steps.report_card.outputs.card_id != '' }}") {
      errors.push('external-link-watchdog.yml: report card must run after every successful scan')
    }
    if (reportSteps.some(step => step?.['continue-on-error'] !== true)) {
      errors.push('external-link-watchdog.yml: Feishu reporting must remain best effort')
    }
    if (!String(reportCreate?.run || '').includes('--title "Documentation Site Change & Link Health Report"')) {
      errors.push('external-link-watchdog.yml: report card must use the approved title')
    }
    if (!/cardStatus = expiredCount === 0 \? 'success' : 'fail'/.test(externalLinkScan?.run || '') ||
        !/card_status=\$\{cardStatus\}/.test(externalLinkScan?.run || '') ||
        reportFinish?.env?.CARD_STATUS !== '${{ steps.scan.outputs.card_status }}' ||
        !String(reportFinish?.run || '').includes('--status "$CARD_STATUS"')) {
      errors.push('external-link-watchdog.yml: report card presentation must derive from confirmed expiry')
    }
    if (!upload || !reportNote || externalLinkSteps.indexOf(upload) >= externalLinkSteps.indexOf(reportNote)) {
      errors.push('external-link-watchdog.yml: complete report upload must precede Feishu reporting')
    }
  }

  for (const file of fs.readdirSync(directory).filter(name => /\.ya?ml$/.test(name))) {
    const workflow = yaml.load(fs.readFileSync(path.join(directory, file), 'utf8'))
    if (!workflow?.on || !Object.hasOwn(workflow.on, 'push')) continue
    const branches = workflow.on.push?.branches
    if (!Array.isArray(branches) || branches.some(branch => typeof branch !== 'string' || branch.includes('*') || branch.startsWith('docs-translation-staging/'))) {
      errors.push(`${file}: push deployment triggers must exclude docs-translation-staging/**`)
    }
  }

  const translationStagingSource = fs.readFileSync(options.translationStagingPath || path.join(process.cwd(), 'scripts/docs-workflow/translation-staging.js'), 'utf8')
  if (!/\['diff', '--no-renames', '--name-only', '-z', 'HEAD', '--'\]/.test(translationStagingSource) ||
      !/\['diff', '--cached', '--no-renames', '--name-only', '-z'\]/.test(translationStagingSource)) {
    errors.push('translation-staging.js: staged batch comparisons must disable rename detection')
  }

  const groupsSource = fs.readFileSync(options.groupsPath || path.join(process.cwd(), 'packages/docs-tooling/src/workflows/groups.ts'), 'utf8')
  if (!/site === 'en' && groupName === 'guides' \? GUIDES_CHECKPOINT_PATHS : \[\]/.test(groupsSource)) {
    errors.push('groups.ts: shared Guides diagnostics must remain English-owned')
  }

  const guidesValidationSource = fs.readFileSync(options.guidesValidationPath || path.join(process.cwd(), 'scripts/docs-workflow/validate-guides-translation-staging.js'), 'utf8')
  const canonicalRequiredRoots = [
    'content/en/guides',
    'content/en/byoc',
    'i18n/ja-JP/docusaurus-plugin-content-docs/current',
    'i18n/ja-JP/docusaurus-plugin-content-docs-byoc/current',
    '.translation-cache/ja-JP.json',
    'generated/en/sidebars',
  ]
  if (canonicalRequiredRoots.some(root => !guidesValidationSource.includes(`'${root}'`)) ||
      !/for \(const root of REQUIRED_ROOTS\)/.test(guidesValidationSource) ||
      /\n\s*'(?:docs|docs-byoc|reference|config\/generated)',/.test(guidesValidationSource)) {
    errors.push('validate-guides-translation-staging.js: combined validation must require canonical tracked roots only')
  }
  if (!/exactCommit\(repository, expectedTargetSha, 'expectedTargetSha'/.test(guidesValidationSource) ||
      !/verifyRestoredPaths\(repository, expectedTargetSha, outside/.test(guidesValidationSource)) {
    errors.push('validate-guides-translation-staging.js: outside restored paths must exactly match the trusted expected target baseline')
  }
  if (!/git\(repository, \['merge-base', '--is-ancestor', expectedTargetSha, stagedSha\], environment\)/.test(guidesValidationSource)) {
    errors.push('validate-guides-translation-staging.js: expected target must be an ancestor of staged translation')
  }

  const publicationReportSource = fs.readFileSync(options.publicationReportPath || path.join(process.cwd(), 'scripts/docs-workflow/translation-publication-report.js'), 'utf8')
  if (!/validationSpec\('english-saas-mdx',[\s\S]*'content\/en\/guides'/.test(publicationReportSource) ||
      !/validationSpec\('english-byoc-mdx',[\s\S]*'content\/en\/byoc'/.test(publicationReportSource) ||
      !/validationSpec\('build-and-links',[\s\S]*'pnpm run build'/.test(publicationReportSource) ||
      /validate-mdx', '--path', 'docs(?:-byoc)?'/.test(publicationReportSource)) {
    errors.push('translation-publication-report.js: validation receipts must use canonical tracked commands')
  }

  const recoveryShell = fs.readFileSync(options.recoveryShellPath || path.join(process.cwd(), 'scripts/docs-workflow/recover-translation-batches.sh'), 'utf8')
  const recoveryHelper = fs.readFileSync(options.recoveryHelperPath || path.join(process.cwd(), 'scripts/docs-workflow/recover-guides-translation.js'), 'utf8')
  if (!/^set -euo pipefail$/m.test(recoveryShell) || !/recover-guides-translation\.js/.test(recoveryShell) || /publish-checkpoint|gh run download|for \(\(batch|eval|git push/.test(recoveryShell)) {
    errors.push('recover-translation-batches.sh: recovery must be a strict delta-safe helper entrypoint')
  }
  for (const [pattern, message] of [
    [/deterministicStagingRef/, 'must derive the exact run-attempt pending-set staging ref'],
    [/assertGuidesSourceAuthority/, 'must verify all Guides source-authority paths'],
    [/planTranslationBatchSet/, 'must replan complete validated pairs when the target moved'],
    [/applyPhase/, 'must recompose through the delta-safe staging worktree path'],
    [/validate-guides-translation-staging\.js/, 'must rerun the fixed seven-command validation gate'],
    [/--expected-target-sha['"], values\.expectedTargetSha/, 'must bind validation to the candidate expected target baseline'],
    [/promoteStaging/, 'must use normal fast-forward staging promotion'],
    [/deleteStagingWithLease/, 'must use exact leased staging cleanup'],
    [/complete validated recovery pairs are unavailable/, 'must fail closed when target movement lacks complete recovery pairs'],
  ]) if (!pattern.test(recoveryHelper)) errors.push(`recover-guides-translation.js: ${message}`)
  if (/publish-checkpoint|gh run download|\[['"](?:merge|rebase)['"]|git[^\n]*push[^\n]*(?:--force|-f)|eval\(/.test(recoveryHelper)) {
    errors.push('recover-guides-translation.js: recovery must not replay batches, merge, rebase, eval, or force-push')
  }

  const selectionPath = options.translationSelectionPath || path.join(process.cwd(), 'scripts/translation/selection.js')
  try {
    delete require.cache[require.resolve(selectionPath)]
    const {buildTranslationSelection} = require(selectionPath)
    for (const group of ['rest', 'cli', 'terraform', 'cloud-sdk']) {
      for (const locale of ['ja-JP', 'all', 'zh-CN']) {
        try {
          buildTranslationSelection({locale, group})
          errors.push(`translation selection: canonical spec-generated selection must reject ${locale}/${group}`)
        } catch {}
      }
    }
  } catch {
    errors.push('translation selection: canonical REST selection policy could not be evaluated')
  }

  return errors
}

// The cloud-sdk refresh's agent describe + triage stage (plan 2026-12-19 §7)
// and the US-08B zh-CN summary translation stage must ride the exact
// provisioned gateway chain the REST refresh and the shared-docs advisory lane
// already use, resolve the agent mode through the dedicated whitelisting step,
// and expose the gateway key only through that shared chain.
function validateCloudSdkUpstreamRefreshWorkflow(workflow, source, file, errors) {
  const fail = message => errors.push(`${file}: ${message}`)
  const inputs = workflow.on?.workflow_dispatch?.inputs ?? {}
  const agentMode = inputs.agent_mode
  if (!agentMode || agentMode.type !== 'choice' || agentMode.default !== 'default' ||
      JSON.stringify(agentMode.options) !== JSON.stringify(['default', 'off', 'proposals', 'apply'])) {
    fail('agent_mode must be a choice input with options [default, off, proposals, apply] defaulting to default')
  }
  if (!inputs.agent_model || inputs.agent_model.type !== 'string' || inputs.agent_model.default !== '') {
    fail('agent_model must be an optional string input defaulting to the empty (chain-resolved) override')
  }
  const refresh = workflow.jobs?.refresh
  if (refresh?.['timeout-minutes'] !== 45) {
    fail('the refresh job keeps the 45-minute ceiling so the agent stage deadline fits beside the deterministic steps')
  }
  const steps = refresh?.steps ?? []
  const byName = name => steps.find(step => step.name === name)
  const modeStep = byName('Resolve the agent stage mode')
  if (!modeStep || modeStep.id !== 'agent') {
    fail('the agent stage mode must be resolved by the dedicated "Resolve the agent stage mode" step with id agent')
  } else {
    if ((modeStep.env ?? {}).AGENT_MODE_INPUT !== "${{ inputs.agent_mode || 'default' }}") {
      fail('the agent_mode dispatch input must reach the resolver through env, never a direct substitution')
    }
    if ((modeStep.env ?? {}).AGENT_MODE_VAR !== "${{ vars.CLOUD_SDK_UPSTREAM_AGENT_MODE || '' }}") {
      fail('the repo mode var must reach the resolver through env')
    }
    const modeRun = modeStep.run || ''
    if (!modeRun.includes("''|off|proposals|apply)")) {
      fail('the agent mode value must be whitelisted by a whole-value case glob before anything echoes it')
    }
  }
  const resolve = byName('Resolve and apply the pin bump')
  if (!resolve) {
    fail('the refresh job keeps the "Resolve and apply the pin bump" step')
    return
  }
  const env = resolve.env ?? {}
  if (env.CLOUD_SDK_UPSTREAM_AGENT_MODE !== '${{ steps.agent.outputs.mode }}') {
    fail('the CLI agent mode must come from the resolved step output')
  }
  if (env.CLOUD_SDK_AGENT_MODEL !== "${{ inputs.agent_model || vars.REST_UPSTREAM_AGENT_MODEL || vars.AGENTIC_TRANSLATION_MODEL }}") {
    fail('the agent model must ride the exact provisioned chain with the dispatch override first')
  }
  if (env.CLOUD_SDK_AGENT_BASE_URL !== "${{ vars.REST_UPSTREAM_AGENT_BASE_URL || vars.AGENTIC_BASE_URL || vars.DEEPSEEK_BASE_URL }}") {
    fail('the agent base URL must ride the exact provisioned chain')
  }
  if (env.AGENTIC_PROVIDER_API_KEY !== "${{ secrets.AGENTIC_PROVIDER_API_KEY || secrets.DEEPSEEK_API_KEY }}") {
    fail('the gateway key rides the exact provisioned chain for the translation and agent stages')
  }
  const runSource = resolve.run || ''
  if (runSource.includes('${{')) fail('no GitHub expression is substituted inside the resolve script')
  if (!runSource.includes('--agent-mode "${CLOUD_SDK_UPSTREAM_AGENT_MODE:-off}"')) {
    fail('the CLI must receive the resolved agent mode with the off default')
  }
  if (!runSource.includes('--api-key-env AGENTIC_PROVIDER_API_KEY')) {
    fail('the CLI must read the gateway key by the AGENTIC_PROVIDER_API_KEY name; the value is never an argument')
  }
  if (!runSource.includes('--agent-model "$CLOUD_SDK_AGENT_MODEL"')) {
    fail('the CLI must pass the resolved model id through env')
  }
  if (!runSource.includes('--agent-base-url "$CLOUD_SDK_AGENT_BASE_URL"')) {
    fail('the CLI must pass the resolved base URL through env')
  }
  if (source.includes('REST_UPSTREAM_REFRESH_PAT')) fail('the refresh job never reads the dispatch PAT')
}

// The optional cloud-sdk English curation workflow (plan PR-2, H.10-H.12):
// dispatch-only, default off, whitelisted mode/max-items/candidate-set/paths
// resolution, the shared D6 provider chain, and a Draft-PR delivery limited to
// the non-reviewed proposal channel + canonical decisions store.
function validateWriteReviewApprovalWorkflow(workflow, source, file, errors) {
  const fail = message => errors.push(`${file}: write-review-approval ${message}`)
  const jobs = workflow.jobs || {}
  const job = jobs['write-review-approval']
  const stepsOf = job?.steps || []
  const step = name => stepsOf.find(item => item.name === name)
  const allSteps = stepsOf

  if (JSON.stringify(workflow.permissions) !== JSON.stringify({contents: 'read', 'pull-requests': 'read'}) ||
      Object.keys(jobs).join(',') !== 'write-review-approval' ||
      JSON.stringify(job?.permissions) !== JSON.stringify({contents: 'read', 'pull-requests': 'read'})) {
    fail('must stay read-only with only contents and pull-requests read permissions')
  }
  if (Object.keys(workflow.on || {}).sort().join(',') !== 'pull_request,pull_request_review,workflow_dispatch' ||
      JSON.stringify(workflow.on?.pull_request_review) !== JSON.stringify({types: ['submitted', 'dismissed']}) ||
      JSON.stringify(workflow.on?.pull_request?.branches) !== JSON.stringify(['master']) ||
      JSON.stringify(workflow.on?.pull_request?.types) !== JSON.stringify(['opened', 'synchronize', 'reopened', 'ready_for_review'])) {
    fail('must rerun on master pull requests and on submitted/dismissed reviews with workflow_dispatch fallback')
  }
  const inputs = workflow.on?.workflow_dispatch?.inputs || {}
  if (['pr_number', 'source_sha', 'base_sha'].some(name => inputs[name]?.type !== 'string' || inputs[name]?.required !== true)) {
    fail('dispatch must expose the immutable pr/head/base identities')
  }
  if (workflow.concurrency?.group !== 'write-review-approval-${{ github.event.pull_request.number || inputs.pr_number }}-${{ github.event_name }}-${{ github.event.pull_request.head.sha || inputs.source_sha }}' ||
      workflow.concurrency?.['cancel-in-progress'] !== true ||
      workflow.concurrency?.queue !== undefined ||
      Object.values(jobs).some(entry => entry.concurrency !== undefined)) {
    fail('must supersede in-flight verdicts per pull request, event and head without the production queue')
  }
  if (job?.if !== "github.event_name != 'pull_request_review' || github.event.pull_request.base.ref == 'master'" ||
      job?.['timeout-minutes'] !== 10) {
    fail('must ignore review events from non-master pull requests and carry a job timeout')
  }
  const identity = step('Validate immutable PR identities')
  const check = step('Check the exact-head write review approval')
  const checkRun = String(check?.run || '')
  if (identity?.env?.PR_NUMBER !== '${{ github.event.pull_request.number || inputs.pr_number }}' ||
      identity?.env?.SOURCE_SHA !== '${{ github.event.pull_request.head.sha || inputs.source_sha }}') {
    fail('must bind the run to the immutable PR number and head identity')
  }
  if (check === undefined || checkRun.includes("write-review-approval.js check") === false ||
      checkRun.includes('--head-sha "$SOURCE_SHA"') === false ||
      check.env?.GH_TOKEN !== '${{ github.token }}' ||
      check.env?.GH_API_URL !== '${{ github.api_url }}' ||
      check?.['continue-on-error'] === true) {
    fail('must grade the exact dispatched head through the tested script with github.token only and no continue-on-error')
  }
  const checkouts = allSteps.filter(item => String(item?.uses || '').startsWith('actions/checkout@'))
  if (checkouts.length !== 1 || checkouts[0].with?.ref !== '${{ github.sha }}' || checkouts[0].with?.['persist-credentials'] !== false) {
    fail('must check out the pinned gate tooling without credential persistence')
  }
  if (/git\s+push|gh\s+pr\s+(merge|close|edit)|gh\s+api\s+-X\s+(POST|PUT|PATCH|DELETE)/.test(source)) {
    fail('must stay a read-only verdict: no push, PR mutation, or write API call')
  }
  if (/secrets\./.test(JSON.stringify(workflow)) || /secrets\./.test(source)) {
    fail('must not receive repository secrets (the read-only github.token is the only credential)')
  }
}

function validateCloudSdkEnglishCurationWorkflow(workflow, source, file, errors) {
  const fail = message => errors.push(`${file}: ${message}`)
  const triggers = workflow.on ?? workflow[true] ?? {}
  if (JSON.stringify(Object.keys(triggers)) !== JSON.stringify(['workflow_dispatch'])) {
    fail('English curation must be dispatch-only (workflow_dispatch)')
  }
  const inputs = triggers.workflow_dispatch?.inputs ?? {}
  const mode = inputs.mode
  if (!mode || mode.type !== 'choice' || mode.default !== 'default' ||
      JSON.stringify(mode.options) !== JSON.stringify(['default', 'off', 'proposals', 'apply'])) {
    fail('mode must be a choice input with options [default, off, proposals, apply] defaulting to default')
  }
  if (!inputs.max_items || inputs.max_items.type !== 'string' || inputs.max_items.default !== 'default') {
    fail('max_items must be an optional string input defaulting to default')
  }
  const candidateSet = inputs.candidate_set
  if (!candidateSet || candidateSet.type !== 'choice' || candidateSet.default !== 'default' ||
      JSON.stringify(candidateSet.options) !== JSON.stringify(['default', 'new-or-changed', 'backfill'])) {
    fail('candidate_set must be a choice input with options [default, new-or-changed, backfill] defaulting to default')
  }
  if (!inputs.paths || inputs.paths.type !== 'string' || inputs.paths.default !== '') {
    fail('paths must be an optional string input defaulting to the empty value')
  }
  const job = workflow.jobs?.curate
  if (!job || !Number.isFinite(job['timeout-minutes'])) {
    fail('the curate job must declare a bounded timeout')
    return
  }
  const steps = job.steps ?? []
  const byName = name => steps.find(step => step.name === name)
  const modeStep = byName('Resolve the English curation mode')
  if (!modeStep || modeStep.id !== 'curation_mode') {
    fail('the curation mode must be resolved by the dedicated "Resolve the English curation mode" step with id curation_mode')
  } else {
    const env = modeStep.env ?? {}
    if (env.CURATION_MODE_INPUT !== "${{ inputs.mode || 'default' }}") fail('the mode dispatch input must reach the resolver through env')
    if (env.CURATION_MODE_VAR !== "${{ vars.CLOUD_SDK_ENGLISH_POLISH_MODE || '' }}") fail('the mode repo variable must reach the resolver through env')
    const run = modeStep.run || ''
    if (run.includes('${{')) fail('no GitHub expression is substituted inside the mode resolver script')
    if (!run.includes("''|default) mode='off' ;;")) fail('the mode resolver must default to off when the input is default and the repo variable is unset')
    if (!run.includes('off|proposals|apply)')) fail('the mode value must be whitelisted by a whole-value case glob before anything echoes it')
  }
  const maxStep = byName('Resolve the English curation item cap')
  if (!maxStep || maxStep.id !== 'curation_max_items') {
    fail('the item cap must be resolved by the dedicated "Resolve the English curation item cap" step with id curation_max_items')
  } else {
    const env = maxStep.env ?? {}
    if (env.CURATION_MAX_ITEMS_INPUT !== "${{ inputs.max_items || 'default' }}") fail('the max_items dispatch input must reach the resolver through env')
    if (env.CURATION_MAX_ITEMS_VAR !== "${{ vars.CLOUD_SDK_ENGLISH_POLISH_MAX_ITEMS || '' }}") fail('the max_items repo variable must reach the resolver through env')
    const run = maxStep.run || ''
    if (run.includes('${{')) fail('no GitHub expression is substituted inside the item cap resolver script')
    if (!run.includes('*[!0-9]*)')) fail('the item cap resolver must reject non-integer and multi-line values with a whole-value case glob')
  }
  const candidateStep = byName('Resolve the English curation candidate set')
  if (!candidateStep || candidateStep.id !== 'curation_candidate_set') {
    fail('the candidate set must be resolved by the dedicated "Resolve the English curation candidate set" step with id curation_candidate_set')
  } else {
    const env = candidateStep.env ?? {}
    if (env.CURATION_CANDIDATE_SET_INPUT !== "${{ inputs.candidate_set || 'default' }}") fail('the candidate_set dispatch input must reach the resolver through env')
    if (env.CURATION_CANDIDATE_SET_VAR !== "${{ vars.CLOUD_SDK_ENGLISH_POLISH_CANDIDATE_SET || '' }}") fail('the candidate_set repo variable must reach the resolver through env')
    const run = candidateStep.run || ''
    if (run.includes('${{')) fail('no GitHub expression is substituted inside the candidate set resolver script')
    if (!run.includes("''|default) raw='new-or-changed' ;;")) fail('the candidate set resolver must default to new-or-changed')
    if (!run.includes('new-or-changed|backfill)')) fail('the candidate set value must be whitelisted by a whole-value case glob')
  }
  const pathStep = byName('Resolve the English curation paths')
  if (!pathStep || pathStep.id !== 'curation_paths') {
    fail('paths must be resolved by the dedicated "Resolve the English curation paths" step with id curation_paths')
  } else {
    const env = pathStep.env ?? {}
    if (env.CURATION_PATHS_INPUT !== "${{ inputs.paths || '' }}") fail('the paths dispatch input must reach the resolver through env')
    if (env.CURATION_PATHS_VAR !== "${{ vars.CLOUD_SDK_ENGLISH_POLISH_PATHS || '' }}") fail('the paths repo variable must reach the resolver through env')
    const run = pathStep.run || ''
    if (run.includes('${{')) fail('no GitHub expression is substituted inside the paths resolver script')
    if (!run.includes('summary:*) body="${body#summary:}";;') ||
        !run.includes('docstring:*) body="${body#docstring:}";;') ||
        !run.includes('param:*) body="${body#param:}";;')) {
      fail('the paths resolver must whitelist the summary:/docstring:/param: candidate-id prefixes')
    }
    if (!run.includes("*..*|*[!A-Za-z0-9_./#-]*|''")) fail('the paths resolver must whitelist path filter characters and reject traversal')
    if (!run.includes('[ "$ok" = true ] || exit 1')) fail('the paths resolver must fail closed after per-token validation')
  }
  const runStep = byName('Run the English polish stage')
  if (!runStep || runStep.id !== 'curate_run') {
    fail('the stage must run in the dedicated "Run the English polish stage" step with id curate_run')
  } else {
    if (String(runStep.if || '').trim() !== "${{ steps.curation_mode.outputs.mode != 'off' }}") {
      fail('the stage run step must be skipped when the resolved mode is off')
    }
    const env = runStep.env ?? {}
    if (env.CURATION_MODE !== '${{ steps.curation_mode.outputs.mode }}') fail('the mode must come from the resolved step output')
    if (env.CURATION_MAX_ITEMS !== '${{ steps.curation_max_items.outputs.max_items }}') fail('the item cap must come from the resolved step output')
    if (env.CURATION_CANDIDATE_SET !== '${{ steps.curation_candidate_set.outputs.candidate_set }}') fail('the candidate set must come from the resolved step output')
    if (env.CURATION_PATHS !== '${{ steps.curation_paths.outputs.paths }}') fail('the paths must come from the resolved step output')
    if (env.CLOUD_SDK_AGENT_MODEL !== '${{ vars.REST_UPSTREAM_AGENT_MODEL || vars.AGENTIC_TRANSLATION_MODEL }}') {
      fail('the agent model must ride the provisioned shared chain')
    }
    if (env.CLOUD_SDK_AGENT_BASE_URL !== '${{ vars.REST_UPSTREAM_AGENT_BASE_URL || vars.AGENTIC_BASE_URL || vars.DEEPSEEK_BASE_URL }}') {
      fail('the agent base URL must ride the provisioned shared chain')
    }
    if (env.AGENTIC_PROVIDER_API_KEY !== '${{ secrets.AGENTIC_PROVIDER_API_KEY || secrets.DEEPSEEK_API_KEY }}') {
      fail('the gateway key rides the exact provisioned chain (AGENTIC_PROVIDER_API_KEY || DEEPSEEK_API_KEY)')
    }
    const run = runStep.run || ''
    if (run.includes('${{')) fail('no GitHub expression is substituted inside the curation run script')
    if (!run.includes('--mode "$CURATION_MODE"')) fail('the CLI must receive the resolved mode with the off default')
    if (!run.includes('--api-key-env AGENTIC_PROVIDER_API_KEY')) fail('the CLI must read the gateway key by the AGENTIC_PROVIDER_API_KEY name')
  }
  const deliveryStep = byName('Stage the English curation delivery and run gates')
  if (!deliveryStep || deliveryStep.id !== 'delivery') {
    fail('delivery must run in the dedicated "Stage the English curation delivery and run gates" step with id delivery')
  } else {
    if (String(deliveryStep.if || '').trim() !== "${{ steps.curation_mode.outputs.mode == 'apply' }}") {
      fail('delivery to the repository tree must be restricted to apply mode')
    }
    const env = deliveryStep.env ?? {}
    if (env.META !== 'packages/docs-tooling/src/reference/cloud-sdk/meta') fail('delivery must target the cloud-sdk meta tree only')
    const run = deliveryStep.run || ''
    if (!run.includes('cp "$staged/i18n/en.proposals.json" "$META/i18n/en.proposals.json"')) {
      fail('delivery must copy only the non-reviewed proposal overlay from the staged tree')
    }
    if (!run.includes('cp "$staged/upstream/decisions.jsonl" "$META/upstream/decisions.jsonl"')) {
      fail('delivery must copy the staged canonical decisions store')
    }
    if (!run.includes('pnpm test:cloud-sdk-publication-contract') || !run.includes('pnpm test:cloud-sdk-upstream')) {
      fail('delivery must run the cloud-sdk publication contract and upstream gates before committing')
    }
    if (!run.includes('git add "$META"')) fail('delivery must stage only the cloud-sdk meta tree')
  }
  const prStep = byName('Open the English curation Draft PR')
  if (!prStep) {
    fail('the curation workflow must open its Draft PR in a dedicated step')
  } else {
    const env = prStep.env ?? {}
    if (env.GITHUB_TOKEN !== '${{ github.token }}' || env.GH_TOKEN !== '${{ github.token }}') {
      fail('the Draft PR delivery must use the built-in GITHUB_TOKEN')
    }
    const run = prStep.run || ''
    if (!run.includes('--draft')) fail('the curation PR must be opened as a Draft PR')
    if (/--auto-merge|gh pr merge/.test(run)) fail('the curation PR must never auto-merge')
    if (!run.includes('dispatch-pr-validation.js')) fail('the curation PR must dispatch validation workflows explicitly')
  }
  if (/REST_UPSTREAM_REFRESH_PAT/.test(source)) fail('the curation workflow never reads the refresh dispatch PAT')
  if (/--promote\b/.test(source)) fail('the curation workflow must never promote proposals into reviewed en.json')
}

// The dispatch-only terraform overlay translation workflow (design:
// .claude/specs/2026-12-23-reference-translate-overlay-design.md): default
// report mode never calls a model, the paid apply run is fail-closed with
// budget/item caps, delivery is path-scoped to the terraform meta i18n tree
// and lands in a Draft PR that never auto-merges. The ja publication flip is
// a separate human-approved PR.
function validateTerraformTranslateOverlayWorkflow(workflow, source, file, errors) {
  const fail = message => errors.push(`${file}: ${message}`)
  const triggers = workflow.on ?? workflow[true] ?? {}
  if (JSON.stringify(Object.keys(triggers)) !== JSON.stringify(['workflow_dispatch'])) {
    fail('the overlay translation workflow must be dispatch-only (workflow_dispatch)')
  }
  const inputs = triggers.workflow_dispatch?.inputs ?? {}
  const mode = inputs.mode
  if (!mode || mode.type !== 'choice' || mode.default !== 'report' ||
      JSON.stringify(mode.options) !== JSON.stringify(['report', 'apply'])) {
    fail('mode must be a choice input with options [report, apply] defaulting to report')
  }
  if (!inputs.budget_usd || inputs.budget_usd.type !== 'string' || inputs.budget_usd.default !== '5') {
    fail('budget_usd must be an optional string input defaulting to 5')
  }
  if (!inputs.max_items || inputs.max_items.type !== 'string' || inputs.max_items.default !== '600') {
    fail('max_items must be an optional string input defaulting to 600')
  }
  const job = workflow.jobs?.['translate-overlay']
  if (!job || !Number.isFinite(job['timeout-minutes'])) {
    fail('the translate-overlay job must declare a bounded timeout')
    return
  }
  const steps = job.steps ?? []
  const byName = name => steps.find(step => step.name === name)
  const modeStep = byName('Resolve the overlay run mode')
  if (!modeStep || modeStep.id !== 'overlay_mode') {
    fail('the run mode must be resolved by the dedicated "Resolve the overlay run mode" step with id overlay_mode')
  } else {
    const env = modeStep.env ?? {}
    if (env.OVERLAY_MODE_INPUT !== "${{ inputs.mode || 'report' }}") fail('the mode dispatch input must reach the resolver through env')
    if (env.OVERLAY_KILL_SWITCH !== "${{ vars.TERRAFORM_TRANSLATE_OVERLAY_DISABLED || '' }}") fail('the kill switch repo variable must reach the resolver through env')
    const run = modeStep.run || ''
    if (run.includes('${{')) fail('no GitHub expression is substituted inside the mode resolver script')
    if (!run.includes('report|apply)')) fail('the mode value must be whitelisted by a whole-value case glob before anything echoes it')
    if (!run.includes('TERRAFORM_TRANSLATE_OVERLAY_DISABLED') || !run.includes("mode='off'")) {
      fail('the mode resolver must honor the TERRAFORM_TRANSLATE_OVERLAY_DISABLED kill switch')
    }
  }
  const capsStep = byName('Resolve the overlay run caps')
  if (!capsStep || capsStep.id !== 'overlay_caps') {
    fail('the run caps must be resolved by the dedicated "Resolve the overlay run caps" step with id overlay_caps')
  } else {
    const env = capsStep.env ?? {}
    if (env.BUDGET_USD_INPUT !== "${{ inputs.budget_usd || '5' }}") fail('the budget_usd dispatch input must reach the resolver through env')
    if (env.MAX_ITEMS_INPUT !== "${{ inputs.max_items || '600' }}") fail('the max_items dispatch input must reach the resolver through env')
    const run = capsStep.run || ''
    if (run.includes('${{')) fail('no GitHub expression is substituted inside the caps resolver script')
    if (!run.includes('*[!0-9]*|0)')) fail('the caps resolver must reject non-integer and non-positive values with a whole-value case glob')
  }
  const runStep = byName('Run the overlay translation stage')
  if (!runStep || runStep.id !== 'overlay_run') {
    fail('the stage must run in the dedicated "Run the overlay translation stage" step with id overlay_run')
  } else {
    if (String(runStep.if || '').trim() !== "${{ steps.overlay_mode.outputs.mode != 'off' }}") {
      fail('the stage run step must be skipped when the resolved mode is off')
    }
    const env = runStep.env ?? {}
    if (env.OVERLAY_MODE !== '${{ steps.overlay_mode.outputs.mode }}') fail('the mode must come from the resolved step output')
    if (env.OVERLAY_BUDGET_USD !== '${{ steps.overlay_caps.outputs.budget_usd }}') fail('the budget cap must come from the resolved step output')
    if (env.OVERLAY_MAX_ITEMS !== '${{ steps.overlay_caps.outputs.max_items }}') fail('the item cap must come from the resolved step output')
    if (env.AGENTIC_PROVIDER_API_KEY !== '${{ secrets.AGENTIC_PROVIDER_API_KEY || secrets.DEEPSEEK_API_KEY }}') {
      fail('the gateway key rides the exact provisioned chain (AGENTIC_PROVIDER_API_KEY || DEEPSEEK_API_KEY)')
    }
    if (env.REST_UPSTREAM_AGENT_MODEL !== '${{ vars.REST_UPSTREAM_AGENT_MODEL || vars.AGENTIC_TRANSLATION_MODEL }}') {
      fail('the agent model must ride the provisioned shared chain')
    }
    if (env.REST_UPSTREAM_AGENT_BASE_URL !== '${{ vars.REST_UPSTREAM_AGENT_BASE_URL || vars.AGENTIC_BASE_URL || vars.DEEPSEEK_BASE_URL }}') {
      fail('the agent base URL must ride the provisioned shared chain')
    }
    const run = runStep.run || ''
    if (run.includes('${{')) fail('no GitHub expression is substituted inside the overlay run script')
    if (!run.includes('--lane terraform')) fail('the runner must target the terraform lane')
    if (!run.includes('--locale ja-JP')) fail('the overlay stage must run the authorized ja-JP locale scope')
    if (!run.includes('--mode "$OVERLAY_MODE"')) fail('the runner must receive the resolved mode with the report default')
    if (!run.includes('--budget-usd "$OVERLAY_BUDGET_USD"') || !run.includes('--max-items "$OVERLAY_MAX_ITEMS"')) {
      fail('the runner must receive the resolved budget and item caps')
    }
    if (!run.includes('--out-dir tmp/terraform-translate-overlay')) fail('the runner must retain its evidence in tmp/terraform-translate-overlay')
  }
  const deliveryStep = byName('Guard the overlay delivery scope')
  if (!deliveryStep || deliveryStep.id !== 'delivery') {
    fail('delivery must run in the dedicated "Guard the overlay delivery scope" step with id delivery')
  } else {
    if (String(deliveryStep.if || '').trim() !== "${{ steps.overlay_mode.outputs.mode == 'apply' }}") {
      fail('delivery to the repository tree must be restricted to apply mode')
    }
    const env = deliveryStep.env ?? {}
    if (env.META !== 'packages/docs-tooling/src/reference/terraform/meta') fail('delivery must target the terraform meta tree only')
    const run = deliveryStep.run || ''
    if (!run.includes("grep -qv '^[ AMD?][ AMD?] packages/docs-tooling/src/reference/terraform/meta/i18n/'")) {
      fail('delivery must be path-scoped to the terraform meta i18n tree')
    }
    if (!run.includes('pnpm test:terraform-upstream') || !run.includes('pnpm test:terraform-publication-contract')) {
      fail('delivery must run the terraform upstream and publication contract gates')
    }
    if (!run.includes('git add "$META/i18n"')) fail('delivery must stage only the terraform meta i18n tree')
    if (!run.includes('git diff --cached --check')) fail('delivery must run git diff --check before committing')
  }
  const prStep = byName('Open the overlay translation Draft PR')
  if (!prStep) {
    fail('the overlay workflow must open its Draft PR in a dedicated step')
  } else {
    const env = prStep.env ?? {}
    if (env.GITHUB_TOKEN !== '${{ github.token }}' || env.GH_TOKEN !== '${{ github.token }}') {
      fail('the Draft PR delivery must use the built-in GITHUB_TOKEN')
    }
    const run = prStep.run || ''
    if (!run.includes('--draft')) fail('the overlay PR must be opened as a Draft PR')
    if (/--auto-merge|gh pr merge/.test(run)) fail('the overlay PR must never auto-merge')
    if (!run.includes('dispatch-pr-validation.js')) fail('the overlay PR must dispatch validation workflows explicitly')
  }
  if (/REST_UPSTREAM_REFRESH_PAT/.test(source)) fail('the overlay workflow never reads the refresh dispatch PAT')
}

// The dispatch-only cloud-sdk overlay translation workflow (design:
// .claude/specs/2026-12-23-reference-translate-overlay-design.md): the
// cloud-sdk mirror of the terraform overlay runner. Default report mode
// never calls a model, the paid apply run covers both locales (each
// fail-closed with budget/item caps), delivery is path-scoped to the
// cloud-sdk meta i18n tree and lands in a Draft PR that never auto-merges.
function validateCloudSdkTranslateOverlayWorkflow(workflow, source, file, errors) {
  const fail = message => errors.push(`${file}: ${message}`)
  const triggers = workflow.on ?? workflow[true] ?? {}
  if (JSON.stringify(Object.keys(triggers)) !== JSON.stringify(['workflow_dispatch'])) {
    fail('the overlay translation workflow must be dispatch-only (workflow_dispatch)')
  }
  const inputs = triggers.workflow_dispatch?.inputs ?? {}
  const mode = inputs.mode
  if (!mode || mode.type !== 'choice' || mode.default !== 'report' ||
      JSON.stringify(mode.options) !== JSON.stringify(['report', 'apply'])) {
    fail('mode must be a choice input with options [report, apply] defaulting to report')
  }
  if (!inputs.budget_usd || inputs.budget_usd.type !== 'string' || inputs.budget_usd.default !== '5') {
    fail('budget_usd must be an optional string input defaulting to 5')
  }
  if (!inputs.max_items || inputs.max_items.type !== 'string' || inputs.max_items.default !== '3200') {
    fail('max_items must be an optional string input defaulting to 3200')
  }
  const job = workflow.jobs?.['translate-overlay']
  if (!job || !Number.isFinite(job['timeout-minutes'])) {
    fail('the translate-overlay job must declare a bounded timeout')
    return
  }
  const steps = job.steps ?? []
  const byName = name => steps.find(step => step.name === name)
  const modeStep = byName('Resolve the overlay run mode')
  if (!modeStep || modeStep.id !== 'overlay_mode') {
    fail('the run mode must be resolved by the dedicated "Resolve the overlay run mode" step with id overlay_mode')
  } else {
    const env = modeStep.env ?? {}
    if (env.OVERLAY_MODE_INPUT !== "${{ inputs.mode || 'report' }}") fail('the mode dispatch input must reach the resolver through env')
    if (env.OVERLAY_KILL_SWITCH !== "${{ vars.CLOUD_SDK_TRANSLATE_OVERLAY_DISABLED || '' }}") fail('the kill switch repo variable must reach the resolver through env')
    const run = modeStep.run || ''
    if (run.includes('${{')) fail('no GitHub expression is substituted inside the mode resolver script')
    if (!run.includes('report|apply)')) fail('the mode value must be whitelisted by a whole-value case glob before anything echoes it')
    if (!run.includes('CLOUD_SDK_TRANSLATE_OVERLAY_DISABLED') || !run.includes("mode='off'")) {
      fail('the mode resolver must honor the CLOUD_SDK_TRANSLATE_OVERLAY_DISABLED kill switch')
    }
  }
  const capsStep = byName('Resolve the overlay run caps')
  if (!capsStep || capsStep.id !== 'overlay_caps') {
    fail('the run caps must be resolved by the dedicated "Resolve the overlay run caps" step with id overlay_caps')
  } else {
    const env = capsStep.env ?? {}
    if (env.BUDGET_USD_INPUT !== "${{ inputs.budget_usd || '5' }}") fail('the budget_usd dispatch input must reach the resolver through env')
    if (env.MAX_ITEMS_INPUT !== "${{ inputs.max_items || '3200' }}") fail('the max_items dispatch input must reach the resolver through env')
    const run = capsStep.run || ''
    if (run.includes('${{')) fail('no GitHub expression is substituted inside the caps resolver script')
    if (!run.includes('*[!0-9]*|0)')) fail('the caps resolver must reject non-integer and non-positive values with a whole-value case glob')
  }
  const stageSteps = steps.filter(step => /Run the (zh-CN|ja-JP) overlay translation stage/.test(step.name ?? ''))
  if (stageSteps.length !== 2) {
    fail('the paid stages must run in dedicated "Run the zh-CN/ja-JP overlay translation stage" steps')
  } else {
    for (const [label, step] of [['zh-CN', stageSteps[0]], ['ja-JP', stageSteps[1]]]) {
      const env = step.env ?? {}
      if (env.AGENTIC_PROVIDER_API_KEY !== '${{ secrets.AGENTIC_PROVIDER_API_KEY || secrets.DEEPSEEK_API_KEY }}') {
        fail(`the ${label} gateway key rides the exact provisioned chain (AGENTIC_PROVIDER_API_KEY || DEEPSEEK_API_KEY)`)
      }
      if (env.REST_UPSTREAM_AGENT_BASE_URL !== '${{ vars.REST_UPSTREAM_AGENT_BASE_URL || vars.AGENTIC_BASE_URL || vars.DEEPSEEK_BASE_URL }}') {
        fail(`the ${label} agent base URL must ride the provisioned shared chain`)
      }
      const run = step.run || ''
      if (run.includes('${{')) fail(`no GitHub expression is substituted inside the ${label} run script`)
      if (!run.includes('--lane cloud-sdk')) fail(`the ${label} runner must target the cloud-sdk lane`)
      if (!run.includes(`--locale ${label}`)) fail(`the ${label} runner must run the ${label} locale`)
      if (!run.includes('--mode "$OVERLAY_MODE"')) fail(`the ${label} runner must receive the resolved mode`)
      if (!run.includes('--cache-file tmp/cloud-sdk-translate-overlay/translation-cache.json')) fail(`the ${label} runner must share the cross-run cache`)
    }
  }
  const deliveryStep = byName('Guard the overlay delivery scope')
  if (!deliveryStep || deliveryStep.id !== 'delivery') {
    fail('delivery must run in the dedicated "Guard the overlay delivery scope" step with id delivery')
  } else {
    if (String(deliveryStep.if || '').trim() !== "${{ steps.overlay_mode.outputs.mode == 'apply' }}") {
      fail('delivery to the repository tree must be restricted to apply mode')
    }
    const env = deliveryStep.env ?? {}
    if (env.META !== 'packages/docs-tooling/src/reference/cloud-sdk/meta') fail('delivery must target the cloud-sdk meta tree only')
    const run = deliveryStep.run || ''
    if (!run.includes("grep -qv '^[ AMD?][ AMD?] packages/docs-tooling/src/reference/cloud-sdk/meta/i18n/'")) {
      fail('delivery must be path-scoped to the cloud-sdk meta i18n tree')
    }
    if (!run.includes('pnpm test:cloud-sdk-upstream') || !run.includes('pnpm test:cloud-sdk-publication-contract')) {
      fail('delivery must run the cloud-sdk upstream and publication contract gates')
    }
    if (!run.includes('git add "$META/i18n"')) fail('delivery must stage only the cloud-sdk meta i18n tree')
    if (!run.includes('git diff --cached --check')) fail('delivery must run git diff --check before committing')
  }
  const prStep = byName('Open the overlay translation Draft PR')
  if (!prStep) {
    fail('the overlay workflow must open its Draft PR in a dedicated step')
  } else {
    const env = prStep.env ?? {}
    if (env.GITHUB_TOKEN !== '${{ github.token }}' || env.GH_TOKEN !== '${{ github.token }}') {
      fail('the Draft PR delivery must use the built-in GITHUB_TOKEN')
    }
    const run = prStep.run || ''
    if (!run.includes('--draft')) fail('the overlay PR must be opened as a Draft PR')
    if (/--auto-merge|gh pr merge/.test(run)) fail('the overlay PR must never auto-merge')
    if (!run.includes('dispatch-pr-validation.js')) fail('the overlay PR must dispatch validation workflows explicitly')
  }
  if (/REST_UPSTREAM_REFRESH_PAT/.test(source)) fail('the overlay workflow never reads the refresh dispatch PAT')
}

// The CLI and Terraform refresh lanes' prose-patch agent stage (US-10, PR-10)
// must default off, resolve its mode through a whitelisted step fed by the
// dispatch input and lane repo variable, apply the optional max-items override,
// and share the exact D6 provider chain the translation stage already uses.
function validateProseAgentRefreshWorkflow(workflow, source, file, errors, {laneVarPrefix}) {
  const fail = message => errors.push(`${file}: ${message}`)
  const inputs = workflow.on?.workflow_dispatch?.inputs ?? {}
  const agentMode = inputs.agent_mode
  if (!agentMode || agentMode.type !== 'choice' || agentMode.default !== 'default' ||
      JSON.stringify(agentMode.options) !== JSON.stringify(['default', 'off', 'proposals', 'apply'])) {
    fail('agent_mode must be a choice input with options [default, off, proposals, apply] defaulting to default')
  }
  if (!inputs.agent_max_items || inputs.agent_max_items.type !== 'string' || inputs.agent_max_items.default !== '') {
    fail('agent_max_items must be an optional string input defaulting to empty')
  }
  const steps = workflow.jobs?.refresh?.steps ?? []
  const byName = name => steps.find(step => step.name === name)
  const modeStep = byName('Resolve the agent stage mode')
  if (!modeStep || modeStep.id !== 'agent') {
    fail('the agent stage mode must be resolved by the dedicated "Resolve the agent stage mode" step with id agent')
  } else {
    const env = modeStep.env ?? {}
    if (env.AGENT_MODE_INPUT !== "${{ inputs.agent_mode || 'default' }}") {
      fail('the agent_mode dispatch input must reach the resolver through env, never a direct substitution')
    }
    if (env.AGENT_MODE_VAR !== `\${{ vars.${laneVarPrefix}_MODE || '' }}`) {
      fail('the lane agent mode repo variable must reach the resolver through env')
    }
    if (env.AGENT_MAX_ITEMS_INPUT !== "${{ inputs.agent_max_items || '' }}") {
      fail('the agent_max_items dispatch input must reach the resolver through env')
    }
    if (env.AGENT_MAX_ITEMS_VAR !== `\${{ vars.${laneVarPrefix}_MAX_ITEMS || '' }}`) {
      fail('the lane agent max-items repo variable must reach the resolver through env')
    }
    const run = modeStep.run || ''
    if (run.includes('${{')) fail('no GitHub expression is substituted inside the agent mode resolver script')
    if (!run.includes("''|default)")) {
      fail('the agent mode default value must be handled by a whole-value case glob')
    }
    if (!run.includes("''|default) mode=\"${AGENT_MODE_VAR:-off}\" ;;")) {
      fail('the agent mode resolver must default to off when the dispatch input is default and the repo var is unset')
    }
    if (!run.includes('off|proposals|apply) mode="$AGENT_MODE_INPUT" ;;')) {
      fail('the agent mode value must be whitelisted by a whole-value case glob before anything echoes it')
    }
    if (!run.includes('AGENT_MAX_ITEMS_VAR')) {
      fail('the agent max-items resolver must read the lane repo variable through env')
    }
  }
  const resolve = byName('Resolve and apply the pin bump')
  if (!resolve) {
    fail('the refresh job keeps the "Resolve and apply the pin bump" step')
    return
  }
  const env = resolve.env ?? {}
  if (env[`${laneVarPrefix}_MODE`] !== '${{ steps.agent.outputs.mode }}') {
    fail('the lane agent mode must come from the resolved step output')
  }
  if (env[`${laneVarPrefix}_MAX_ITEMS`] !== '${{ steps.agent.outputs.max_items }}') {
    fail('the lane agent max-items override must come from the resolved step output')
  }
  if (env.AGENTIC_PROVIDER_API_KEY !== "${{ secrets.AGENTIC_PROVIDER_API_KEY || secrets.DEEPSEEK_API_KEY }}") {
    fail('the gateway key rides the exact provisioned chain for the translation and prose-patch agent stages')
  }
  if (env.REST_UPSTREAM_AGENT_MODEL !== '${{ vars.REST_UPSTREAM_AGENT_MODEL || vars.AGENTIC_TRANSLATION_MODEL }}') {
    fail('the agent model must ride the exact provisioned chain')
  }
  if (env.REST_UPSTREAM_AGENT_BASE_URL !== '${{ vars.REST_UPSTREAM_AGENT_BASE_URL || vars.AGENTIC_BASE_URL || vars.DEEPSEEK_BASE_URL }}') {
    fail('the agent base URL must ride the exact provisioned chain')
  }
  const run = resolve.run || ''
  if (run.includes('${{')) fail('no GitHub expression is substituted inside the refresh resolver script')
  if (!run.includes(`--agent-mode "\${${laneVarPrefix}_MODE:-off}"`)) {
    fail('the CLI must receive the resolved agent mode with the off default')
  }
  if (!run.includes(`--agent-max-items "\$${laneVarPrefix}_MAX_ITEMS"`)) {
    fail('the CLI must receive the optional max-items override through the resolved env value')
  }
}

function main() {
  const errors = validateWorkflowPolicies()
  if (errors.length) {
    console.error(`Workflow policy violations:\n- ${errors.join('\n- ')}`)
    process.exitCode = 1
    return
  }
  console.log('All GitHub Actions workflows satisfy documentation production policy.')
}

if (require.main === module) main()

module.exports = { validateWorkflowPolicies }
