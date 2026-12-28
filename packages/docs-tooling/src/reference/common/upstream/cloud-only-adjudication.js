'use strict'

// Shared `/adjudicate` surface for the four cloud-only reference lanes
// (REST, CLI, Terraform, cloud-sdk). The short-command grammar matches
// shared-docs PR-5: accept | reject | defer, quoted ids, `all`, and
// reject-requires-reason. Lane semantics differ:
//
//   REST  — new operations land as deferred ledger entries (report mode).
//           accept places the fragment when placement and translations are
//           unambiguous; reject/defer reclassify the ledger.
//   CLI   — new visible commands are seeded (staging mode). accept keeps
//           the seed; reject/defer remove it. Hidden commands stay
//           ledger-gated: reject records rejected, defer stays skipped,
//           accept fails closed until a follow-up commit can seed and
//           translate the command.
//   TF/SDK — new pages are required by skeleton coverage. accept records
//            the review; reject/defer fail closed because dropping the
//            page would fail the parity gate.
//
// Item ids are stable hashes because REST opKeys and CLI command paths
// contain spaces. The PR body lists `id · natural key`; a reviewer may
// also quote the natural key.

const crypto = require('node:crypto')

const ADJUDICATION_COMMAND_PREFIX = '/adjudicate'
const ADJUDICATION_ACTIONS = Object.freeze(['accept', 'reject', 'defer'])
const CONFIRMATION_PREFIX = 'Proposal adjudication applied'
const REJECTION_PREFIX = 'The proposal reply could not be applied'
const EXECUTOR_PREFIXES = Object.freeze([CONFIRMATION_PREFIX, REJECTION_PREFIX])
const LANES = Object.freeze(['rest', 'cli', 'terraform', 'cloud-sdk'])
const BRANCH_PATTERNS = Object.freeze({
  rest: /^rest-upstream-refresh\/([a-z0-9]+(?:-[a-z0-9]+)*)-([0-9a-f]{7,40})$/,
  cli: /^cli-upstream-refresh\/([a-z0-9]+(?:-[a-z0-9]+)*)-([0-9a-f]{7,40})$/,
  terraform: /^terraform-upstream-refresh\/([a-z0-9]+(?:-[a-z0-9]+)*)-([0-9a-f]{7,40})$/,
  'cloud-sdk': /^cloud-sdk-upstream-refresh\/([a-z0-9]+(?:-[a-z0-9]+)*)-([0-9a-f]{7,40})$/,
})
const COMMAND_OPTION_KEYS = Object.freeze({
  accept: new Set(['fragment']),
  reject: new Set(['reason']),
  defer: new Set([]),
})
const COMMAND_OPTION_PATTERN = /^[A-Za-z_][A-Za-z0-9_]*=/

function sha256(value) {
  return crypto.createHash('sha256').update(String(value), 'utf8').digest('hex')
}

function stableItemId(lane, naturalKey) {
  return `${lane}-${sha256(`${lane}\0${naturalKey}`).slice(0, 12)}`
}

function parseAllowlist(value) {
  if (typeof value !== 'string') return []
  return [...new Set(value.split(/[\s,]+/).map(entry => entry.trim().toLowerCase()).filter(Boolean))]
}

function resolveAllowlist({dedicated, fallback} = {}) {
  const primary = parseAllowlist(dedicated)
  if (primary.length > 0) return {allowlist: primary, source: 'CLOUD_ONLY_ADJUDICATION_ALLOWLIST'}
  const secondary = parseAllowlist(fallback)
  if (secondary.length > 0) return {allowlist: secondary, source: 'SHARED_DOCS_ADJUDICATION_ALLOWLIST'}
  return {allowlist: [], source: null}
}

function isBotIdentity({login, type} = {}) {
  if (typeof type === 'string' && type.toLowerCase() === 'bot') return true
  return typeof login === 'string' && login.toLowerCase().endsWith('[bot]')
}

function isExecutorOutput(body) {
  if (typeof body !== 'string') return false
  const first = body.trimStart()
  return EXECUTOR_PREFIXES.some(prefix => first.startsWith(prefix))
}

function describeBranch(branch) {
  if (typeof branch !== 'string' || branch === '') return {error: 'the pull request has no head branch'}
  for (const lane of LANES) {
    const match = BRANCH_PATTERNS[lane].exec(branch)
    if (!match) continue
    return {lane, source: match[1], pin: match[2], branch}
  }
  return {error: `branch ${branch} is not a cloud-only refresh candidate branch`}
}

function concurrencyGroupFor({lane, source}) {
  // Join the same lock the refresh writer of this source holds so an
  // adjudication cannot race a pin-bump rewrite of the same files.
  if (lane === 'rest') return `rest-upstream-refresh-${source}`
  if (lane === 'cli') return 'cli-upstream-refresh-zilliz-cli'
  if (lane === 'terraform') return 'terraform-upstream-refresh-zillizcloud-provider'
  if (lane === 'cloud-sdk') return 'cloud-sdk-upstream-refresh-zilliz-sdk'
  return `cloud-only-adjudicate-${lane}-${source}`
}

function hasAdjudicationCommand(text) {
  return typeof text === 'string' && text.split(/\r?\n/).some(line => line.trim().startsWith(ADJUDICATION_COMMAND_PREFIX))
}

function tokenizeCommand(line) {
  const tokens = []
  let current = ''
  let quoted = false
  let pendingQuoted = false
  for (const character of line) {
    if (character === '"') {
      quoted = !quoted
      pendingQuoted = true
      continue
    }
    if (!quoted && /\s/.test(character)) {
      if (current !== '' || pendingQuoted) tokens.push(current)
      current = ''
      pendingQuoted = false
      continue
    }
    current += character
  }
  if (quoted) return {error: 'unterminated double-quoted value'}
  if (current !== '' || pendingQuoted) tokens.push(current)
  return {tokens}
}

function extractAdjudicationCommands(text) {
  const commands = String(text ?? '').split(/\r?\n/)
    .map(line => line.trim())
    .filter(line => line.startsWith(ADJUDICATION_COMMAND_PREFIX))
  if (commands.length === 0) {
    return {errors: [`the comment carries no ${ADJUDICATION_COMMAND_PREFIX} command`]}
  }
  return {commands}
}

function itemIndex(snapshot) {
  const byId = new Map()
  const byKey = new Map()
  for (const item of snapshot.items) {
    byId.set(item.id, item)
    byKey.set(item.natural_key, item)
    byKey.set(item.natural_key.toLowerCase(), item)
  }
  return {byId, byKey}
}

function resolveItem(snapshot, token) {
  const {byId, byKey} = itemIndex(snapshot)
  return byId.get(token) ?? byKey.get(token) ?? byKey.get(token.toLowerCase()) ?? null
}

function parseAdjudicationCommandReply(text, {snapshot} = {}) {
  if (!snapshot || !Array.isArray(snapshot.items)) {
    return {errors: ['the adjudication snapshot is missing']}
  }
  const extracted = extractAdjudicationCommands(text)
  if ('errors' in extracted) return extracted
  const errors = []
  const decisions = []
  const seen = new Set()
  extracted.commands.forEach((line, commandIndex) => {
    const where = `command ${commandIndex + 1} (\`${line}\`)`
    const tokenized = tokenizeCommand(line)
    if ('error' in tokenized) {
      errors.push(`${where}: ${tokenized.error}`)
      return
    }
    const tokens = tokenized.tokens
    if (tokens.length < 3) {
      errors.push(`${where}: expected /adjudicate <accept|reject|defer> <id|all> [key=value ...]`)
      return
    }
    const action = tokens[1]
    if (!ADJUDICATION_ACTIONS.includes(action)) {
      errors.push(`${where}: action must be one of ${ADJUDICATION_ACTIONS.join(', ')}`)
      return
    }
    const optionStart = tokens.slice(2).findIndex(token => COMMAND_OPTION_PATTERN.test(token))
    const idTokens = optionStart < 0 ? tokens.slice(2) : tokens.slice(2, optionStart + 2)
    const optionTokens = optionStart < 0 ? [] : tokens.slice(optionStart + 2)
    const idList = idTokens.flatMap(token => token.split(',')).map(id => id.trim()).filter(Boolean)
    if (idList.length === 0) {
      errors.push(`${where}: name at least one item id, a quoted natural key, or the literal "all"`)
      return
    }
    const all = idList.includes('all')
    if (all && idList.length > 1) {
      errors.push(`${where}: "all" must be the only target`)
      return
    }
    const allowed = COMMAND_OPTION_KEYS[action]
    const options = {}
    for (const option of optionTokens) {
      const eq = option.indexOf('=')
      const key = option.slice(0, eq)
      const value = option.slice(eq + 1)
      if (!allowed.has(key)) {
        errors.push(`${where}: option ${JSON.stringify(key)} is not allowed on ${action}`)
        continue
      }
      if (value === '') {
        errors.push(`${where}: option ${key} needs a value`)
        continue
      }
      if (options[key] !== undefined) {
        errors.push(`${where}: option ${key} is set more than once`)
        continue
      }
      options[key] = value
    }
    if (action === 'reject' && (typeof options.reason !== 'string' || options.reason.trim() === '')) {
      errors.push(`${where}: reject requires reason="..."`)
    }
    const targets = all ? snapshot.items.map(item => item.id) : idList
    for (const token of targets) {
      const item = resolveItem(snapshot, token)
      if (!item) {
        errors.push(`${where}: unknown id ${JSON.stringify(token)}`)
        continue
      }
      if (seen.has(item.id)) {
        errors.push(`${where}: id ${JSON.stringify(item.id)} is decided more than once`)
        continue
      }
      seen.add(item.id)
      decisions.push({
        id: item.id,
        action,
        natural_key: item.natural_key,
        ...(options.reason !== undefined ? {reason: options.reason} : {}),
        ...(options.fragment !== undefined ? {fragment: options.fragment} : {}),
      })
    }
  })
  if (errors.length > 0) return {errors}
  if (decisions.length === 0) return {errors: ['the comment carries no resolvable adjudication decision']}
  return {decisions}
}

function computeProposalsSha256(items) {
  const tuples = [...items]
    .map(item => [item.id, item.kind, item.natural_key, item.mode])
    .sort((left, right) => (left[0] < right[0] ? -1 : left[0] > right[0] ? 1 : 0))
  return sha256(JSON.stringify(tuples))
}

function buildSnapshot({lane, source, items, headSha, baseSha}) {
  const normalized = [...items].sort((left, right) => (left.id < right.id ? -1 : left.id > right.id ? 1 : 0))
  return {
    schema_version: 1,
    lane,
    source,
    pr_head: headSha,
    base_sha: baseSha,
    proposals_sha256: computeProposalsSha256(normalized),
    items: normalized,
  }
}

function makeItem({lane, kind, naturalKey, mode, summary, extra = {}}) {
  return {
    id: stableItemId(lane, naturalKey),
    kind,
    natural_key: naturalKey,
    mode,
    summary,
    ...extra,
  }
}

function sanitizeInline(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim()
}

function defaultAdjudicateCommand(lane) {
  // REST new operations land as deferred (report mode): posting the default
  // unchanged publishes nothing. CLI / Terraform / cloud-sdk already seeded
  // the bytes (staging mode): posting the default records the review.
  return lane === 'rest' ? '/adjudicate defer all' : '/adjudicate accept all'
}

function statusLine(lane, items) {
  if (lane === 'rest') {
    return `${items.length} new operation${items.length === 1 ? '' : 's'}`
  }
  if (lane === 'cli') {
    const seeded = items.filter(item => item.kind === 'seeded-command').length
    const hidden = items.filter(item => item.kind === 'hidden-command').length
    return `${seeded} seeded command${seeded === 1 ? '' : 's'} · ${hidden} hidden command${hidden === 1 ? '' : 's'}`
  }
  return `${items.length} seeded page${items.length === 1 ? '' : 's'}`
}

function renderHowToAdjudicate(snapshot) {
  const items = snapshot?.items ?? []
  const lane = snapshot?.lane
  const lines = ['## How to adjudicate', '']

  if (items.length === 0) {
    // Lead with the notice: an empty candidate has no command target, so the
    // how-to must not teach adjudication commands the executor cannot act on.
    lines.push(
      `**Status:** ${statusLine(lane, items)}.`,
      '',
      '**No adjudicable items in this candidate.** `/adjudicate` commands have no target on this pull request. Decisions that need a human this round are summarized in the review sections above; they move through pull-request review or fragment pull requests, not adjudication comments.',
      '',
    )
    return `${lines.join('\n')}`
  }

  const defaultCommand = defaultAdjudicateCommand(lane)

  if (lane === 'rest') {
    lines.push(
      'New operations below landed as **`deferred`**. This run is **report only** for those operations: `accept` places one only when fragment placement and zh-CN/ja-JP translations are already complete; otherwise the command fails closed and a follow-up commit is still required. Description drift is never auto-adopted.',
      '',
      `**Status:** ${statusLine(lane, items)}.`,
      '',
      '**To land one item:** post a **comment** — `/adjudicate accept <id>` for one item, `accept all` for every item. REST `accept` may take `fragment=<file.json>` when more than one fragment could host the operation.',
      '**Drop or postpone one item:** `/adjudicate reject <id> reason="why"` (never proposed again) or `/adjudicate defer <id>` (stays deferred).',
      `**Publish nothing new:** post \`${defaultCommand}\` — it is pre-filled below, so posting it unchanged publishes nothing. Silence must never mean "publish".`,
    )
  } else if (lane === 'cli') {
    lines.push(
      'The seeded commands below are **already in this pull request\'s diff**. Review them like any other change. Hidden commands stay ledger-gated.',
      '',
      `**Status:** ${statusLine(lane, items)}.`,
      '',
      '**Nothing to drop?** Merge as usual after the review checklist — everything below stays.',
      '**To drop one seeded command:** post a **comment** — `/adjudicate reject <id> reason="why"` (removed and recorded rejected, so the next refresh does not re-seed) or `/adjudicate defer <id>` (removed; the next refresh may re-seed). Everything left as accept stays.',
      '**Hidden command:** `/adjudicate reject <id> reason="why"` or `/adjudicate defer <id>`. `accept` of a hidden command fails closed until a follow-up commit seeds and translates it.',
      `**All good?** Nothing to do — or post \`${defaultCommand}\` to record the review explicitly.`,
    )
  } else {
    lines.push(
      'The seeded pages below are **already in this pull request\'s diff** and required by the pinned skeleton. Review them like any other change.',
      '',
      `**Status:** ${statusLine(lane, items)}.`,
      '',
      '**Nothing to drop?** Merge as usual after the review checklist — every seeded page stays.',
      '**To drop one item:** `/adjudicate reject <id> reason="why"` or `/adjudicate defer <id>` fails closed, because dropping the page would fail coverage. Close the pull request if the pin bump itself should not land.',
      `**All good?** Nothing to do — or post \`${defaultCommand}\` to record the review explicitly.`,
    )
  }

  lines.push(
    '',
    '> Editing this pull request body does nothing: the executor reads comments only.',
    '> Any new commit on this pull request invalidates earlier replies (they bind to this exact proposal revision) — copy the current command again.',
    '',
    'Ids are stable. A quoted natural key also works, for example `/adjudicate defer "post /v2/example"`.',
    '',
    '```',
    defaultCommand,
    '```',
    '',
    '- `/adjudicate accept <id>`',
    '- `/adjudicate reject <id> reason="why"`',
    '- `/adjudicate defer <id>`',
    '- `/adjudicate accept all` / `/adjudicate reject all reason="why"` / `/adjudicate defer all`',
    '',
  )

  for (const item of items) {
    lines.push(`### \`${item.id}\` · \`${item.natural_key}\` · \`${item.mode}\``)
    lines.push(`- Summary: ${sanitizeInline(item.summary) || item.natural_key}`, '')
  }
  return `${lines.join('\n')}`
}

function renderItemsFromReport({lane, source, items}) {
  return renderHowToAdjudicate(buildSnapshot({
    lane,
    source: source ?? lane,
    items,
    headSha: '0'.repeat(40),
    baseSha: '0'.repeat(40),
  }))
}

function gateComment({
  branch,
  commentAuthor,
  commentType,
  headRepository,
  repository,
  allowlist,
  fallbackAllowlist,
  commentBody,
} = {}) {
  const resolved = resolveAllowlist({dedicated: allowlist, fallback: fallbackAllowlist})
  if (resolved.allowlist.length === 0) {
    return {proceed: false, reason: 'neither CLOUD_ONLY_ADJUDICATION_ALLOWLIST nor SHARED_DOCS_ADJUDICATION_ALLOWLIST is configured, so the executor is disabled'}
  }
  if (typeof repository !== 'string' || repository === '') return {proceed: false, reason: 'the repository identity is unavailable'}
  if (typeof headRepository !== 'string' || headRepository === '') {
    return {proceed: false, reason: 'the pull request head repository is unavailable; a fork cannot be adjudicated'}
  }
  if (headRepository.toLowerCase() !== repository.toLowerCase()) {
    return {proceed: false, reason: `the pull request comes from ${headRepository}, not ${repository}; only same-repository candidates can be adjudicated`}
  }
  if (isBotIdentity({login: commentAuthor, type: commentType})) {
    return {proceed: false, reason: `bot identity ${JSON.stringify(commentAuthor)} cannot adjudicate proposals`}
  }
  const login = typeof commentAuthor === 'string' ? commentAuthor.toLowerCase() : ''
  if (login === '' || !resolved.allowlist.includes(login)) {
    return {proceed: false, reason: `${JSON.stringify(commentAuthor)} is not on the adjudication allowlist`}
  }
  if (typeof commentBody === 'string') {
    if (isExecutorOutput(commentBody)) {
      return {proceed: false, reason: 'the comment is executor output and is not interpreted again'}
    }
    if (!hasAdjudicationCommand(commentBody)) {
      return {proceed: false, reason: 'the comment carries no /adjudicate command'}
    }
  }
  const described = describeBranch(branch)
  if ('error' in described) return {proceed: false, reason: described.error}
  return {
    proceed: true,
    lane: described.lane,
    source: described.source,
    pin: described.pin,
    concurrency_group: concurrencyGroupFor(described),
    allowlist_source: resolved.source,
    reason: 'allowed',
  }
}

function renderConfirmation({applied, commentId, snapshot, prHead, newHead, duplicate, outcomes, problems, notes}) {
  const lines = []
  if (!applied) {
    lines.push(`${REJECTION_PREFIX}. Nothing was changed.`, '')
    lines.push(`- Comment: \`${commentId}\``)
    if (snapshot?.proposals_sha256) lines.push(`- Proposals: \`${snapshot.proposals_sha256}\``)
    for (const problem of problems ?? []) lines.push(`- ${problem}`)
    lines.push('', 'Copy a current `/adjudicate` command from the pull request body and post it again as a new comment.', '')
    return `${lines.join('\n')}\n`
  }
  if (duplicate) {
    lines.push(`${CONFIRMATION_PREFIX} — this comment was already applied; nothing changed.`, '')
    lines.push(`- Comment: \`${commentId}\``)
    lines.push(`- Head: \`${prHead}\``)
    return `${lines.join('\n')}\n`
  }
  lines.push(`${CONFIRMATION_PREFIX} (comment \`${commentId}\`).`, '')
  if (snapshot?.proposals_sha256) lines.push(`- Proposals: \`${snapshot.proposals_sha256}\``)
  lines.push(`- Head: \`${prHead}\`${newHead && newHead !== prHead ? ` → \`${newHead}\`` : ' (unchanged)'}`)
  lines.push('')
  for (const outcome of outcomes ?? []) {
    lines.push(`- \`${outcome.id}\` · \`${outcome.natural_key}\` — **${outcome.action}**: ${outcome.detail}`)
  }
  if ((notes ?? []).length > 0) {
    lines.push('')
    for (const note of notes) lines.push(`- ${note}`)
  }
  lines.push('')
  return `${lines.join('\n')}\n`
}

module.exports = {
  ADJUDICATION_ACTIONS,
  ADJUDICATION_COMMAND_PREFIX,
  BRANCH_PATTERNS,
  CONFIRMATION_PREFIX,
  EXECUTOR_PREFIXES,
  LANES,
  REJECTION_PREFIX,
  buildSnapshot,
  computeProposalsSha256,
  concurrencyGroupFor,
  describeBranch,
  extractAdjudicationCommands,
  gateComment,
  hasAdjudicationCommand,
  isBotIdentity,
  isExecutorOutput,
  makeItem,
  parseAdjudicationCommandReply,
  parseAllowlist,
  renderConfirmation,
  renderHowToAdjudicate,
  renderItemsFromReport,
  resolveAllowlist,
  resolveItem,
  stableItemId,
  tokenizeCommand,
}
