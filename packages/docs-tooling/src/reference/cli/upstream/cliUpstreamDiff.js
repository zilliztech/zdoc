'use strict'

// Deterministic gap analysis between the pinned upstream skeleton and the
// in-repo CLI fragments (design/13 §3.3 step 2): which documented commands
// disappeared upstream, which upstream commands have no page yet, and where a
// documented command's parameter surface drifted.
//
// Noise policy — the diff exists to produce a *reviewable* gap list, so options
// that every command inherits or that the command factory synthesizes are not
// reported per command:
//
//  - globalOptions: options declared on the root command and inherited by every
//    subcommand (output / no-header / query / api-key).
//  - systematicOptions: options the model command factory appends to every
//    applicable command (wait / all / body / yes). They are counted once in
//    `systematic` so a missing documentation convention is visible without
//    repeating it on a hundred commands.
//
// Type differences are recorded as informational notes, not drift: Click's
// runtime type for JSON-valued flags is `string` while the fragment records the
// logical type (`array`, `object`), so a mismatch there is expected.
//
// Known blind spot: a command that declares one of the excluded names by hand
// (rather than inheriting or synthesizing it) is invisible to the per-command
// comparison. Today every occurrence of those eight flags is root-inherited or
// factory-synthesized, so revisiting this policy is a prerequisite for any
// hand-written command that reuses one of them.

const GAP_REPORT_SCHEMA_VERSION = '1.0'

const DEFAULT_POLICY = Object.freeze({
    globalOptions: Object.freeze(['--output', '--no-header', '--query', '--api-key']),
    systematicOptions: Object.freeze(['--wait', '--all', '--body', '--yes']),
})

function fail(code, message) {
    throw new Error(`${code}: ${message}`)
}

function normalizeRequiredUnless(value) {
    if (value === null || value === undefined || value === '') return null
    return String(value).replace(/^-+/, '')
}

function longFlag(flags) {
    const longs = flags.filter(flag => flag.startsWith('--'))
    return longs.length > 0 ? longs[0] : flags[0]
}

// Fragment option rows carry `flag` plus optional `aliases`; the skeleton
// carries the Click opts list. Both collapse onto one canonical long flag.
// Global and systematic options are dropped on both sides so the per-command
// comparison only sees command-specific parameters.
//
// Two silent-loss shapes are rejected instead of collapsing: two parameters
// resolving to the same canonical flag (`--body-file` and `-b/--body-file`)
// would otherwise make the last one win and mis-attribute required-ness.
function indexOption(index, key, entry, label) {
    if (index.has(key)) fail('CLI_UPSTREAM_GAP_INPUT_INVALID', `${label}: ${key} is declared twice`)
    index.set(key, entry)
}

function fragmentOptionIndex(command, policy) {
    const excluded = new Set([...policy.globalOptions, ...policy.systematicOptions])
    const index = new Map()
    for (const option of command.options || []) {
        if (option.kind === 'argument') {
            indexOption(index, `ARG:${option.flag.toUpperCase()}`, option, command.command)
            continue
        }
        const canonical = longFlag([option.flag, ...(option.aliases || [])])
        if (excluded.has(canonical) || excluded.has(option.flag)) continue
        indexOption(index, canonical, option, command.command)
    }
    return index
}

function skeletonOptionIndex(node, policy) {
    const global = new Set(policy.globalOptions)
    const systematic = new Set(policy.systematicOptions)
    const index = new Map()
    const label = node.path.join(' ')
    for (const param of node.params) {
        if (param.kind === 'argument') {
            indexOption(index, `ARG:${param.name.toUpperCase()}`, param, label)
            continue
        }
        // A hidden upstream parameter is intentionally undocumented surface
        // (the ledger's "do not document hidden" default), so it is not drift.
        if (param.hidden) continue
        const opts = param.opts || []
        if (opts.some(flag => global.has(flag))) continue
        if (opts.some(flag => systematic.has(flag))) continue
        indexOption(index, longFlag(opts), param, label)
    }
    return index
}

function skeletonSystematicIndex(node, policy) {
    const systematic = new Set(policy.systematicOptions)
    const index = new Map()
    for (const param of node.params) {
        if (param.kind !== 'option') continue
        const opts = param.opts || []
        const hit = opts.find(flag => systematic.has(flag))
        if (hit) index.set(longFlag(opts), param)
    }
    return index
}

function documentedSystematicIndex(command, policy) {
    const systematic = new Set(policy.systematicOptions)
    const index = new Map()
    for (const option of command.options || []) {
        if (option.kind !== 'option') continue
        const canonical = longFlag([option.flag, ...(option.aliases || [])])
        if (systematic.has(canonical)) index.set(canonical, option)
    }
    return index
}

function commandGroup(commandPath) {
    const tokens = commandPath.split(' ')
    if (tokens.length <= 2) return '(top-level)'
    return tokens[1]
}

function leafNodes(root) {
    const leaves = []
    const groups = []
    const visit = (node, hiddenByAncestor) => {
        if (node.subcommands.length === 0) {
            // A group can be hidden while its leaves are not (acl, completion,
            // stage today). Help and completion hide the whole subtree, so the
            // leaf must inherit that visibility; the raw leaf flag is kept for
            // the documented-but-hidden ledger signal.
            leaves.push({...node, hiddenByAncestor})
            return
        }
        groups.push(node)
        for (const child of node.subcommands) visit(child, Boolean(node.hidden) || hiddenByAncestor)
    }
    visit(root, false)
    return {leaves, groups}
}

function compareCommand(fragment, node, policy) {
    const documented = fragmentOptionIndex(fragment, policy)
    const upstream = skeletonOptionIndex(node, policy)
    const documentedSystematic = documentedSystematicIndex(fragment, policy)
    const upstreamSystematic = skeletonSystematicIndex(node, policy)

    const missingInDocs = []
    const missingInUpstream = []
    const requiredMismatches = []
    const requiredUnlessMismatches = []
    const typeNotes = []

    for (const [key, param] of upstream) {
        if (key.startsWith('ARG:')) {
            if (!documented.has(key)) missingInDocs.push({name: param.name, kind: 'argument'})
            continue
        }
        const doc = documented.get(key)
        if (!doc) {
            missingInDocs.push({flag: key, kind: 'option'})
            continue
        }
        if (Boolean(doc.required) !== Boolean(param.required)) {
            requiredMismatches.push({flag: key, documented: Boolean(doc.required), upstream: Boolean(param.required)})
        }
        // Both sides may render the conditional requirement differently
        // ("--body" in a fragment, "body" from the extractor); compare the bare
        // flag name so a required↔conditionally-required flip is visible.
        const documentedUnless = normalizeRequiredUnless(doc.requiredUnless)
        const upstreamUnless = normalizeRequiredUnless(param.requiredUnless)
        if (documentedUnless !== upstreamUnless) {
            requiredUnlessMismatches.push({flag: key, documented: documentedUnless, upstream: upstreamUnless})
        }
        if (doc.type && param.type && doc.type !== param.type) {
            typeNotes.push({flag: key, documented: doc.type, upstream: param.type})
        }
    }

    for (const [key, option] of documented) {
        if (key.startsWith('ARG:')) {
            if (!upstream.has(key)) missingInUpstream.push({name: option.flag, kind: 'argument'})
            continue
        }
        if (!upstream.has(key)) missingInUpstream.push({flag: key, kind: 'option'})
    }

    const systematic = []
    for (const key of new Set([...documentedSystematic.keys(), ...upstreamSystematic.keys()])) {
        systematic.push({flag: key, documented: documentedSystematic.has(key), upstream: upstreamSystematic.has(key)})
    }

    const drift = missingInDocs.length > 0 || missingInUpstream.length > 0 ||
        requiredMismatches.length > 0 || requiredUnlessMismatches.length > 0
    return {drift, missingInDocs, missingInUpstream, requiredMismatches, requiredUnlessMismatches, typeNotes, systematic}
}

function sortByCommand(entries) {
    return entries.sort((left, right) => left.command.localeCompare(right.command, 'en'))
}

// `fragments` may be the object returned by cliFragments.loadFragmentGroups()
// ({groups: [{category, group, commands: [...]}]}), a bare command array, or a
// {commands: [...]} wrapper. Only the flattened command list is needed here.
function fragmentCommands(fragments) {
    if (Array.isArray(fragments)) return fragments
    if (Array.isArray(fragments?.commands)) return fragments.commands
    if (Array.isArray(fragments?.groups)) return fragments.groups.flatMap(group => group.commands)
    fail('CLI_UPSTREAM_GAP_INPUT_INVALID', 'fragments must expose a command list (array, {commands}, or {groups})')
}

// The ledger is the inclusion boundary for hidden surface (D3). A rejected or
// externally documented command is not documentation drift: the decision was
// made and recorded, so it must not keep the gap list red. An adopted command
// is promoted to the visible backlog even when upstream hides its group.
function ledgerDecisions(ledger) {
    const entries = Array.isArray(ledger) ? ledger : Array.isArray(ledger?.entries) ? ledger.entries : []
    const decisions = new Map()
    for (const entry of entries) {
        if (!entry || typeof entry.command !== 'string' || typeof entry.decision !== 'string') continue
        decisions.set(entry.command, entry)
    }
    return decisions
}

function buildUpstreamGapReport({skeleton, fragments, ledger = null, policy = DEFAULT_POLICY}) {
    if (!skeleton || !skeleton.cli || !Array.isArray(skeleton.cli.commands) || skeleton.cli.commands.length !== 1) {
        fail('CLI_UPSTREAM_GAP_INPUT_INVALID', 'skeleton must expose exactly one root command')
    }
    const commands = fragmentCommands(fragments)
    const decisions = ledgerDecisions(ledger)

    const root = skeleton.cli.commands[0]
    const {leaves, groups} = leafNodes(root)
    const leafByPath = new Map(leaves.map(node => [node.path.join(' '), node]))
    const groupByPath = new Map(groups.map(node => [node.path.join(' '), node]))
    const fragmentByPath = new Map(commands.map(command => [command.command, command]))

    const newCommands = []
    const rejectedCommands = []
    for (const node of leaves) {
        const key = node.path.join(' ')
        if (fragmentByPath.has(key)) continue
        const group = commandGroup(key)
        const decision = decisions.get(key)
        if (decision && (decision.decision === 'rejected' || decision.decision === 'external')) {
            rejectedCommands.push({command: key, group, decision: decision.decision, reason: decision.reason || ''})
            continue
        }
        const hidden = Boolean(node.hidden) || Boolean(node.hiddenByAncestor)
        const entry = {command: key, group, hidden: decision?.decision === 'adopted' ? false : hidden}
        if (node.hiddenByAncestor && !node.hidden) entry.hiddenByGroup = true
        if (decision?.decision === 'adopted') entry.adopted = true
        newCommands.push(entry)
    }
    sortByCommand(newCommands)
    sortByCommand(rejectedCommands)

    const removedCommands = []
    const shapeChanges = []
    const drift = []
    const typeNotes = []
    const systematicUsage = new Map()
    const hiddenDocumented = []
    let matched = 0

    for (const command of commands) {
        const key = command.command
        const node = leafByPath.get(key)
        if (!node) {
            if (groupByPath.has(key)) {
                shapeChanges.push({command: key, shape: 'group', subcommands: groupByPath.get(key).subcommands.map(child => child.path.join(' '))})
            } else {
                removedCommands.push({command: key})
            }
            continue
        }
        matched += 1
        if (node.hidden) hiddenDocumented.push({command: key})
        const comparison = compareCommand(command, node, policy)
        for (const entry of comparison.systematic) {
            const current = systematicUsage.get(entry.flag) || {option: entry.flag, upstreamCommands: 0, documentedCommands: 0}
            if (entry.upstream) current.upstreamCommands += 1
            if (entry.documented) current.documentedCommands += 1
            systematicUsage.set(entry.flag, current)
        }
        for (const note of comparison.typeNotes) typeNotes.push({command: key, ...note})
        if (!comparison.drift) continue
        drift.push({
            command: key,
            group: commandGroup(key),
            missingInDocs: comparison.missingInDocs,
            missingInUpstream: comparison.missingInUpstream,
            requiredMismatches: comparison.requiredMismatches,
            requiredUnlessMismatches: comparison.requiredUnlessMismatches,
        })
    }

    sortByCommand(removedCommands)
    sortByCommand(shapeChanges)
    sortByCommand(drift)
    typeNotes.sort((left, right) => left.command.localeCompare(right.command, 'en') || left.flag.localeCompare(right.flag, 'en'))

    const systematic = [...systematicUsage.values()].sort((left, right) => left.option.localeCompare(right.option, 'en'))

    return {
        schemaVersion: GAP_REPORT_SCHEMA_VERSION,
        source: {
            repository: skeleton.source.repository,
            commit: skeleton.source.commit,
            release: skeleton.source.release,
            paths: [...skeleton.source.paths],
        },
        policy: {
            globalOptions: [...policy.globalOptions],
            systematicOptions: [...policy.systematicOptions],
        },
        summary: {
            documentedCommands: commands.length,
            upstreamLeafCommands: leaves.length,
            matchedCommands: matched,
            newVisibleCommands: newCommands.filter(entry => !entry.hidden).length,
            newHiddenCommands: newCommands.filter(entry => entry.hidden).length,
            rejectedCommands: rejectedCommands.length,
            removedCommands: removedCommands.length,
            shapeChanges: shapeChanges.length,
            driftedCommands: drift.length,
            hiddenDocumentedCommands: hiddenDocumented.length,
            typeNotes: typeNotes.length,
        },
        newCommands,
        rejectedCommands,
        removedCommands,
        shapeChanges,
        hiddenDocumented,
        drift,
        systematic,
        typeNotes,
    }
}

// `hiddenDocumentedCommands` is deliberately excluded: a documented command
// that upstream marks hidden is a ledger decision (D3), not drift the pin must
// resolve. It is still surfaced in the report body.
function hasDrift(report) {
    const {summary} = report
    return summary.newVisibleCommands > 0 || summary.removedCommands > 0 || summary.shapeChanges > 0 || summary.driftedCommands > 0
}

function formatFlagList(entries) {
    return entries.map(entry => (entry.kind === 'argument' ? entry.name : entry.flag)).join(', ')
}

function renderGapReportMarkdown(report) {
    const lines = []
    const {summary, source} = report
    lines.push(`## CLI upstream gap — zilliz-cli ${source.release} (${source.commit.slice(0, 7)})`)
    lines.push('')
    lines.push(`Pinned source: \`${source.repository}\` @ \`${source.commit}\` — paths ${source.paths.map(item => `\`${item}\``).join(', ')}.`)
    lines.push('')
    lines.push(`- documented commands: ${summary.documentedCommands}`)
    lines.push(`- upstream leaf commands: ${summary.upstreamLeafCommands} (matched: ${summary.matchedCommands})`)
    lines.push(`- new upstream commands: ${summary.newVisibleCommands} visible, ${summary.newHiddenCommands} hidden`)
    if (summary.rejectedCommands > 0) lines.push(`- rejected by the ledger: ${summary.rejectedCommands}`)
    lines.push(`- documented commands gone upstream: ${summary.removedCommands}`)
    lines.push(`- shape changes: ${summary.shapeChanges}`)
    lines.push(`- commands with parameter drift: ${summary.driftedCommands}`)
    lines.push(`- documented-but-hidden commands: ${summary.hiddenDocumentedCommands}`)
    if (summary.typeNotes > 0) lines.push(`- informational type notes: ${summary.typeNotes}`)
    lines.push('')

    if (report.newCommands.some(entry => !entry.hidden)) {
        lines.push('### New upstream commands (no page yet)')
        lines.push('')
        const byGroup = new Map()
        for (const entry of report.newCommands.filter(item => !item.hidden)) {
            const list = byGroup.get(entry.group) || []
            list.push(entry.command)
            byGroup.set(entry.group, list)
        }
        for (const group of [...byGroup.keys()].sort((left, right) => left.localeCompare(right, 'en'))) {
            lines.push(`- **${group}**: ${byGroup.get(group).map(command => `\`${command}\``).join(', ')}`)
        }
        lines.push('')
    }

    const hiddenNew = report.newCommands.filter(entry => entry.hidden)
    if (hiddenNew.length > 0) {
        lines.push('### New hidden commands (ledger decision needed, default: not documented)')
        lines.push('')
        for (const entry of hiddenNew) lines.push(`- \`${entry.command}\``)
        lines.push('')
    }

    if (report.rejectedCommands.length > 0) {
        lines.push('### Upstream commands rejected by the ledger')
        lines.push('')
        for (const entry of report.rejectedCommands) {
            lines.push(`- \`${entry.command}\` (${entry.decision})${entry.reason ? `: ${entry.reason}` : ''}`)
        }
        lines.push('')
    }

    if (report.removedCommands.length > 0) {
        lines.push('### Documented commands gone upstream')
        lines.push('')
        for (const entry of report.removedCommands) lines.push(`- \`${entry.command}\``)
        lines.push('')
    }

    if (report.shapeChanges.length > 0) {
        lines.push('### Commands that changed shape upstream')
        lines.push('')
        for (const entry of report.shapeChanges) {
            lines.push(`- \`${entry.command}\` is now a command group: ${entry.subcommands.map(command => `\`${command}\``).join(', ')}`)
        }
        lines.push('')
    }

    if (report.drift.length > 0) {
        lines.push('### Parameter drift on documented commands')
        lines.push('')
        for (const entry of report.drift) {
            const parts = []
            if (entry.missingInDocs.length > 0) parts.push(`upstream-only: ${formatFlagList(entry.missingInDocs)}`)
            if (entry.missingInUpstream.length > 0) parts.push(`doc-only: ${formatFlagList(entry.missingInUpstream)}`)
            if (entry.requiredMismatches.length > 0) {
                parts.push(`required: ${entry.requiredMismatches.map(item => `${item.flag} (doc ${item.documented ? 'yes' : 'no'} / upstream ${item.upstream ? 'yes' : 'no'})`).join(', ')}`)
            }
            if (entry.requiredUnlessMismatches.length > 0) {
                parts.push(`unless: ${entry.requiredUnlessMismatches.map(item => `${item.flag} (doc ${item.documented ?? 'none'} / upstream ${item.upstream ?? 'none'})`).join(', ')}`)
            }
            lines.push(`- \`${entry.command}\` — ${parts.join('; ')}`)
        }
        lines.push('')
    }

    if (report.systematic.length > 0) {
        lines.push('### Systematic factory options')
        lines.push('')
        lines.push('| option | upstream commands | documented |')
        lines.push('| --- | --- | --- |')
        for (const entry of report.systematic) {
            lines.push(`| \`${entry.option}\` | ${entry.upstreamCommands} | ${entry.documentedCommands} |`)
        }
        lines.push('')
    }

    if (report.hiddenDocumented.length > 0) {
        lines.push('### Documented commands that are hidden upstream')
        lines.push('')
        for (const entry of report.hiddenDocumented) lines.push(`- \`${entry.command}\``)
        lines.push('')
    }

    return lines.join('\n')
}

module.exports = {
    DEFAULT_POLICY,
    GAP_REPORT_SCHEMA_VERSION,
    buildUpstreamGapReport,
    hasDrift,
    renderGapReportMarkdown,
}