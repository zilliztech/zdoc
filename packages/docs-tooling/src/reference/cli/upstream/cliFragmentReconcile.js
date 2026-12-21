'use strict'

// Deterministic CLI fragment reconciliation for a pin bump.
//
// Surviving commands keep reviewed prose, titles, order, examples and x-i18n.
// Mechanical option rows follow the new skeleton. New documentable commands
// are seeded from Click help and listed for curation. Hidden commands stay
// ledger-gated. A new command whose group has no existing mapping fails closed.
//
// zh-CN translation (US-08C / PR-8b, D1): missing or changed zh-CN x-i18n keys
// are collected from the staged fragments and completed by the shared
// translation stage in the same refresh/PR; `report` lists the exact pending
// keys, `stage`/`apply`/`publish` fail closed while any key remains pending.
// Mechanical English seed text is never written as zh-CN. ja-JP keeps its own
// independent legacy-pending strategy: its mechanical fallback seed carries
// provenance=seed and never counts as a reviewed translation.

const fs = require('node:fs')
const path = require('node:path')
const {isDeepStrictEqual} = require('node:util')

const {assertInventoryMatches, buildInventory, loadFragmentGroups} = require('../cliFragments')
const {generateReference} = require('../cliGen')
const {DEFAULT_POLICY} = require('./cliUpstreamDiff')
const {
    I18N_PROVENANCE_SIDECAR,
    collectCliTranslationState,
    planCliTranslationRun,
    runCliTranslation,
} = require('./cliTranslation')
const {runCliProsePatchStage} = require('./cliProsePatchAgent')
const {resolveTranslationMode} = require('../../common/upstream/lane-translation')
const {evaluateTranslationGate, planPendingTranslations} = require('../../common/upstream/translation-stage')

const OPTION_TYPES = new Set(['string', 'boolean', 'integer', 'array', 'json', 'path', 'object'])
const GLOBAL_OPTIONS = new Set(DEFAULT_POLICY.globalOptions)
const SYSTEMATIC_OPTIONS = new Set(DEFAULT_POLICY.systematicOptions)

function fail(code, message) {
    throw new Error(`${code}: ${message}`)
}

function writeJsonAtomic(filePath, value) {
    const directory = path.dirname(filePath)
    fs.mkdirSync(directory, {recursive: true})
    const temp = path.join(directory, `.${path.basename(filePath)}.${process.pid}.${Date.now()}.tmp`)
    fs.writeFileSync(temp, `${JSON.stringify(value, null, 2)}\n`)
    fs.renameSync(temp, filePath)
}

function writeJsonIfChanged(filePath, value) {
    const next = `${JSON.stringify(value, null, 2)}\n`
    if (fs.existsSync(filePath) && fs.readFileSync(filePath, 'utf8') === next) return false
    writeJsonAtomic(filePath, value)
    return true
}

function copyDir(from, to) {
    fs.mkdirSync(to, {recursive: true})
    for (const entry of fs.readdirSync(from, {withFileTypes: true})) {
        const source = path.join(from, entry.name)
        const target = path.join(to, entry.name)
        if (entry.isDirectory()) copyDir(source, target)
        else if (entry.isFile()) fs.copyFileSync(source, target)
    }
}

function commandKey(node) {
    return node.path.join(' ')
}

function longFlag(flags) {
    const longs = flags.filter(flag => flag.startsWith('--'))
    return longs.length > 0 ? longs[0] : flags[0]
}

function optionType(type) {
    return OPTION_TYPES.has(type) ? type : 'string'
}

function requiredUnlessFlag(value) {
    if (value === null || value === undefined || value === '') return null
    const bare = String(value).replace(/^-+/, '')
    return `--${bare}`
}

function seedDescription(help) {
    const text = typeof help === 'string' && help.trim() ? help.trim() : 'Documented from the upstream Click help.'
    return text.startsWith('    ') ? text : `    ${text}`
}

function mechanicalLocale(command) {
    const locale = {summary: command.summary}
    if (command.description) locale.description = command.description
    if ((command.options || []).length > 0) {
        locale.options = Object.fromEntries(command.options.map(option => [option.flag, option.description]))
    }
    if (command.shellCompletion) locale.shellCompletion = command.shellCompletion
    return locale
}

/** Legacy-pending mechanical seed for brand-new commands, ja-JP only. The
 * English text is never a reviewed translation in any locale: zh-CN missing
 * keys stay missing for the shared translation stage, and the ja-JP seed
 * carries provenance=seed so the shared stage re-translates it in the same
 * refresh/PR (PR-9: ja is not a seed-only legacy path). */
function seedI18n(command, _pending = null) {
    if (_pending && Array.isArray(_pending.translations)) {
        // Keep ja-only seed accounting visible to callers that still inspect
        // the legacy pending shape; both locales are tracked by the dual-locale
        // translation stage.
        _pending.translations.push(`${command.command} ja-JP summary`)
    }
    return {
        'ja-JP': {...JSON.parse(JSON.stringify(mechanicalLocale(command))), provenance: 'seed'},
    }
}

function releaseTrack(version) {
    const [major, minor] = String(version).split('.')
    return `v${major}.${minor}.x`
}

function mechanicalOption(param, previous) {
    if (param.kind === 'argument') {
        return {
            kind: 'argument',
            flag: param.name.toUpperCase(),
            aliases: [],
            type: previous?.type && OPTION_TYPES.has(previous.type) ? previous.type : optionType(param.type),
            required: Boolean(param.required),
            requiredUnless: requiredUnlessFlag(param.requiredUnless),
            description: previous?.description || seedDescription(param.help || param.name),
        }
    }
    const opts = param.opts || []
    const flag = longFlag(opts)
    const aliases = opts.filter(item => /^-[a-zA-Z]$/.test(item) && item !== flag)
    return {
        kind: 'option',
        flag,
        aliases,
        type: previous?.type && OPTION_TYPES.has(previous.type) ? previous.type : optionType(param.type),
        required: Boolean(param.required),
        requiredUnless: requiredUnlessFlag(param.requiredUnless),
        description: previous?.description || seedDescription(param.help || flag),
    }
}

function documentedParams(node) {
    return (node.params || []).filter(param => {
        if (param.kind === 'argument') return true
        if (param.hidden) return false
        return true
    })
}

function inheritedFlag(param) {
    if (param.kind === 'argument') return false
    const flag = longFlag(param.opts || [])
    return GLOBAL_OPTIONS.has(flag) || SYSTEMATIC_OPTIONS.has(flag)
}

function optionKey(option) {
    return option.kind === 'argument' ? `ARG:${option.flag.toUpperCase()}` : longFlag([option.flag, ...(option.aliases || [])])
}

function paramKey(param) {
    return param.kind === 'argument' ? `ARG:${param.name.toUpperCase()}` : longFlag(param.opts || [])
}

function reconcileOptions(command, node, pending) {
    const previous = new Map()
    for (const option of command.options || []) previous.set(optionKey(option), option)
    const skeletonByKey = new Map()
    for (const param of documentedParams(node)) skeletonByKey.set(paramKey(param), param)

    const next = []
    const seen = new Set()
    // Surviving commands keep reviewed option order. Inherited globals and
    // factory-synthesized flags are not auto-documented: the gap report
    // already excludes them, and fragments document them only where review
    // already chose to.
    for (const option of command.options || []) {
        const key = optionKey(option)
        const param = skeletonByKey.get(key)
        if (!param) {
            const canonical = optionKey(option)
            if (GLOBAL_OPTIONS.has(option.flag) || SYSTEMATIC_OPTIONS.has(canonical) || GLOBAL_OPTIONS.has(canonical)) {
                next.push(option)
                seen.add(key)
            }
            continue
        }
        const updated = mechanicalOption(param, option)
        if (isDeepStrictEqual(
            {kind: option.kind, flag: option.flag, aliases: option.aliases, type: option.type, required: option.required, requiredUnless: option.requiredUnless, description: option.description},
            updated,
        )) {
            next.push(option)
        } else {
            next.push(updated)
        }
        seen.add(key)
    }
    for (const param of documentedParams(node)) {
        const key = paramKey(param)
        if (seen.has(key) || inheritedFlag(param)) continue
        const option = mechanicalOption(param, null)
        next.push(option)
        pending.options.push(`${command.command} ${option.flag}`)
        seen.add(key)
    }
    return next
}

function syncI18nOptions(command, pending, previousCommand = command) {
    const flags = new Set((command.options || []).map(option => option.flag))
    command['x-i18n'] = command['x-i18n'] || {}
    // zh-CN: only prune option rows that no longer exist in English. Missing
    // zh-CN keys stay missing and are completed by the shared translation
    // stage — never by copying English text into zh-CN.
    const zh = command['x-i18n']['zh-CN']
    if (zh && typeof zh === 'object') {
        if (zh.options && typeof zh.options === 'object') {
            const localized = {}
            for (const flag of Object.keys(zh.options)) {
                if (flags.has(flag)) localized[flag] = zh.options[flag]
            }
            if (flags.size === 0) delete zh.options
            else zh.options = localized
        }
        if (!command.description) delete zh.description
        if (!command.shellCompletion) delete zh.shellCompletion
    }
    // ja-JP keeps the independent legacy-pending behavior: missing sections
    // fall back to mechanical English marked provenance=seed (never reviewed).
    const ja = command['x-i18n']['ja-JP'] || {}
    const previousJa = previousCommand['x-i18n']?.['ja-JP'] || {}
    let seeded = false
    const previousOptions = previousJa.options || ja.options || {}
    const localizedJa = {}
    for (const flag of Object.keys(previousOptions)) {
        if (flags.has(flag)) localizedJa[flag] = previousOptions[flag] ?? ja.options?.[flag]
    }
    for (const option of command.options || []) {
        if (typeof localizedJa[option.flag] !== 'string' || localizedJa[option.flag].trim() === '') {
            localizedJa[option.flag] = option.description
            seeded = true
            pending.seedTranslations?.push(`${command.command} ja-JP ${option.flag}`)
        }
    }
    const hadOptions = Object.prototype.hasOwnProperty.call(previousJa, 'options') || Object.prototype.hasOwnProperty.call(ja, 'options')
    if (flags.size === 0 && !hadOptions) delete ja.options
    else ja.options = localizedJa
    if (command.description) {
        if (typeof ja.description !== 'string' || ja.description.trim() === '') {
            ja.description = command.description
            seeded = true
            pending.seedTranslations?.push(`${command.command} ja-JP description`)
        }
    } else {
        delete ja.description
    }
    if (command.shellCompletion) {
        if (typeof ja.shellCompletion !== 'string' || ja.shellCompletion.trim() === '') {
            ja.shellCompletion = command.shellCompletion
            seeded = true
            pending.seedTranslations?.push(`${command.command} ja-JP shellCompletion`)
        }
    } else {
        delete ja.shellCompletion
    }
    if (ja.provenance === 'seed' || seeded) ja.provenance = 'seed'
    command['x-i18n']['ja-JP'] = ja
}

function synopsisFor(command, options) {
    const lines = [command]
    for (const option of options) {
        if (option.kind === 'argument') {
            lines.push(option.required ? `${option.flag}` : `[${option.flag}]`)
        } else if (option.required) {
            lines.push(`${option.flag} <value>`)
        } else {
            lines.push(`[${option.flag}]`)
        }
    }
    return lines.join('\n')
}

function groupIndex(groups) {
    const byCommand = new Map()
    const byPrefix = new Map()
    for (const group of groups) {
        for (const command of group.commands) {
            byCommand.set(command.command, group)
            const tokens = command.command.split(' ')
            for (let length = 2; length <= tokens.length; length += 1) {
                const prefix = tokens.slice(0, length).join(' ')
                const current = byPrefix.get(prefix)
                if (!current) byPrefix.set(prefix, group)
                else if (current.file !== group.file) byPrefix.set(prefix, null)
            }
        }
    }
    return {byCommand, byPrefix}
}

function resolveGroup(command, index) {
    const tokens = command.split(' ')
    for (let length = tokens.length - 1; length >= 2; length -= 1) {
        const match = index.byPrefix.get(tokens.slice(0, length).join(' '))
        if (match) return match
        if (match === null) fail('CLI_UPSTREAM_GROUP_UNMAPPED', `${command} matches more than one fragment group`)
    }
    fail('CLI_UPSTREAM_GROUP_UNMAPPED', `${command} has no existing category/group mapping`)
}

function identityFor(commandPath, group, used) {
    const tokens = commandPath.split(' ').slice(1)
    const leaf = tokens.map((token, index) => (index === 0 ? token[0].toUpperCase() + token.slice(1) : token)).join('-')
    let baseName = leaf.replace(/[^A-Za-z0-9-]/g, '-')
    if (!/^[A-Za-z]/.test(baseName)) baseName = `Cmd-${baseName}`
    let candidate = baseName
    let suffix = 2
    while (used.has(candidate.toLowerCase())) {
        candidate = `${baseName}-${suffix}`
        suffix += 1
    }
    used.add(candidate.toLowerCase())
    return {
        h1: tokens[tokens.length - 1],
        dir: `${group.category}/${group.category}-${group.group}`,
        baseName: candidate,
        slug: `/cli/cli/${candidate}`,
        sidebarLabel: tokens[tokens.length - 1],
        title: `${tokens[tokens.length - 1]} | Cloud`,
    }
}

function seedCommand({node, group, order, version, used, pending}) {
    const commandPath = commandKey(node)
    const identity = identityFor(commandPath, group, used)
    const options = documentedParams(node)
        .filter(param => {
            if (param.kind === 'argument') return true
            const flag = longFlag(param.opts || [])
            return !GLOBAL_OPTIONS.has(flag) && !SYSTEMATIC_OPTIONS.has(flag)
        })
        .map(param => mechanicalOption(param, null))
    const summary = (typeof node.help === 'string' && node.help.trim()) || `${commandPath} command.`
    const command = {
        command: commandPath,
        ...identity,
        order,
        lifecycle: {addedSince: releaseTrack(version), lastModified: false, deprecatedSince: false, beta: false},
        summary,
        synopsis: synopsisFor(commandPath, options),
        examples: `# ${commandPath}`,
        'x-i18n': {},
        ...(options.length > 0 ? {options} : {}),
    }
    command['x-i18n'] = seedI18n(command, pending)
    return command
}

function ledgerMap(ledger) {
    const entries = Array.isArray(ledger) ? ledger : Array.isArray(ledger?.entries) ? ledger.entries : []
    const map = new Map()
    for (const entry of entries) {
        if (entry && typeof entry.command === 'string' && typeof entry.decision === 'string') map.set(entry.command, entry)
    }
    return map
}

function collectLeaves(root) {
    const collected = []
    const visit = (node, hiddenByAncestor) => {
        if ((node.subcommands || []).length === 0) {
            collected.push({...node, hiddenByAncestor})
            return
        }
        for (const child of node.subcommands) visit(child, Boolean(node.hidden) || hiddenByAncestor)
    }
    visit(root, false)
    return collected
}

function documentable(node, documented, decisions) {
    const key = commandKey(node)
    if (documented.has(key)) return true
    const decision = decisions.get(key)
    if (decision && (decision.decision === 'rejected' || decision.decision === 'external')) return false
    if (decision?.decision === 'adopted') return true
    return !(node.hidden || node.hiddenByAncestor)
}

function translationReportFields(translationRun, mode) {
    if (!translationRun) return {}
    const result = translationRun.result
    const perLocale = {}
    for (const [locale, entry] of Object.entries(translationRun.results ?? {})) {
        perLocale[locale] = {
            pendingTranslations: entry.pendingTranslations,
            translationsComplete: entry.translationsComplete,
            pending: entry.result.pending,
            counts: entry.result.pending?.counts ?? null,
            provenance: entry.result.pending?.provenance ?? null,
        }
    }
    const localesStatus = Object.fromEntries(Object.entries(perLocale).map(([locale, entry]) => [locale, {
        complete: entry.translationsComplete,
        counts: entry.counts,
    }]))
    return {
        pendingTranslations: translationRun.pendingTranslations,
        translationsComplete: translationRun.translationsComplete,
        translationPending: result.pending,
        translations: perLocale,
        translation: {
            mode,
            status: result.status,
            complete: result.complete,
            counts: result.pending?.counts ?? null,
            provenance: result.pending?.provenance ?? null,
            statusReason: result.stage?.reason ?? null,
            locales: localesStatus,
        },
        legacySeedTranslations: translationRun.state?.seedEntries ?? [],
    }
}

function prepareCliReconciliation({
    metaRoot,
    skeleton,
    ledger = null,
    version,
}) {
    const commandsRoot = path.join(metaRoot, 'commands')
    if (!fs.existsSync(commandsRoot)) fail('CLI_FRAGMENT_ROOT_MISSING', commandsRoot)
    const loaded = loadFragmentGroups(commandsRoot, {allowIncompleteI18n: true})
    const decisions = ledgerMap(ledger)
    const leaves = collectLeaves(skeleton.cli.commands[0])
    const leafByPath = new Map(leaves.map(node => [commandKey(node), node]))
    const documented = new Set(loaded.groups.flatMap(group => group.commands.map(command => command.command)))
    const pending = {commands: [], options: [], translations: [], seedTranslations: [], removed: [], skippedHidden: []}
    const usedBaseNames = new Set(loaded.groups.flatMap(group => group.commands.map(command => command.baseName.toLowerCase())))
    const groups = loaded.groups.map(group => ({
        schemaVersion: '1.0',
        category: group.category,
        group: group.group,
        file: group.file,
        commands: [],
        previous: group.commands,
    }))
    const groupByFile = new Map(groups.map(group => [group.file, group]))
    const index = groupIndex(loaded.groups)

    for (const group of loaded.groups) {
        const staged = groupByFile.get(group.file)
        for (const command of group.commands) {
            const node = leafByPath.get(command.command)
            if (!node) {
                pending.removed.push(command.command)
                continue
            }
            const next = JSON.parse(JSON.stringify(command))
            const hadOptions = Object.prototype.hasOwnProperty.call(next, 'options')
            next.options = reconcileOptions(next, node, pending)
            if (next.options.length === 0 && !hadOptions) delete next.options
            syncI18nOptions(next, pending, command)
            staged.commands.push(next)
        }
    }

    for (const node of leaves) {
        const key = commandKey(node)
        if (documented.has(key)) continue
        if (!documentable(node, documented, decisions)) {
            pending.skippedHidden.push(key)
            continue
        }
        const group = resolveGroup(key, index)
        const staged = groupByFile.get(group.file)
        const order = Math.max(0, ...staged.commands.map(command => command.order)) + 1
        const seeded = seedCommand({node, group, order, version, used: usedBaseNames, pending})
        staged.commands.push(seeded)
        pending.commands.push(key)
        index.byCommand.set(key, group)
        index.byPrefix.set(key, group)
    }
    return {loaded, documented, pending, groups}
}

function syncTranslationRun(groups, mode, changedKeys, {sidecar = null} = {}) {
    const plan = planCliTranslationRun({groups, mode, changedKeys, sidecar})
    if (mode === 'publish' && plan.publishError) {
        throw plan.publishError
    }
    return plan
}

function finalizeCliReconciliation({
    prepared,
    skeleton,
    version,
    generatedAt,
    stageRoot,
    translationRun,
    mode,
    agentState = null,
}) {
    const {documented, groups, pending} = prepared
    const stagedCommands = path.join(stageRoot, 'commands')
    for (const group of groups) {
        const file = path.join(stagedCommands, group.file)
        if (group.commands.length === 0) {
            if (fs.existsSync(file)) fs.rmSync(file)
            continue
        }
        const payload = {
            schemaVersion: '1.0',
            category: group.category,
            group: group.group,
            commands: group.commands,
        }
        if (isDeepStrictEqual(group.previous, group.commands) && fs.existsSync(file)) continue
        writeJsonIfChanged(file, payload)
    }
    // Per-key provenance sidecar (PR-9): written with the staged fragments in
    // stage/apply modes so the installed meta tree carries the sourceHash
    // binding that flips changed English prose back to pending. report/publish
    // never write.
    if ((mode === 'stage' || mode === 'apply') && translationRun?.sidecar) {
        writeJsonIfChanged(path.join(stageRoot, I18N_PROVENANCE_SIDECAR), translationRun.sidecar)
    }

    const complete = translationRun.translationsComplete === true
    const bilingual = complete && (mode === 'stage' || mode === 'apply' || mode === 'publish')
    const reloaded = loadFragmentGroups(stagedCommands, complete || bilingual ? {} : {allowIncompleteI18n: true})
    const inventory = buildInventory(reloaded.groups)
    writeJsonIfChanged(path.join(stageRoot, 'fragment-inventory.json'), inventory)
    writeJsonAtomic(path.join(stageRoot, 'upstream', 'cli-upstream-skeleton.json'), skeleton)
    assertInventoryMatches(inventory, reloaded.groups)

    const generated = generateReference({
        outputRoot: path.join(path.dirname(stageRoot), 'generated'),
        fragmentRoot: stagedCommands,
        categoriesPath: path.join(stageRoot, 'categories.json'),
        locales: bilingual ? ['en', 'zh-CN'] : ['en'],
        sidebarLocales: bilingual ? ['en', 'zh-CN'] : ['en'],
        toolingSha: '0'.repeat(40),
        generatedAt,
        writeManifests: false,
        allowIncompleteI18n: !complete,
    })

    return {
        preservedCommands: documented.size - pending.removed.length,
        seededCommands: pending.commands.sort(),
        removedCommands: pending.removed.sort(),
        seededOptions: pending.options.sort(),
        skippedHiddenCommands: pending.skippedHidden.sort(),
        ...translationReportFields(translationRun, mode),
        ...(agentState?.report && agentState.report.status !== 'off' ? {agent: agentState.report} : {}),
        ...(agentState?.decisionStore ? {agentDecisionStore: agentState.decisionStore} : {}),
        generation: {pages: generated.files.length},
    }
}

function prepareStageRoot(metaRoot, stageRoot) {
    copyDir(metaRoot, stageRoot)
    return path.join(stageRoot, 'commands')
}

function loadI18nProvenanceSidecar(metaRoot) {
    const sidecarPath = path.join(metaRoot, I18N_PROVENANCE_SIDECAR)
    if (!fs.existsSync(sidecarPath)) return null
    try {
        return JSON.parse(fs.readFileSync(sidecarPath, 'utf8'))
    } catch (error) {
        fail('CLI_I18N_PROVENANCE_SIDECAR_INVALID', `${sidecarPath}: ${error.message}`)
    }
}

function writeTextAtomicIfChanged(filePath, text) {
    const directory = path.dirname(filePath)
    fs.mkdirSync(directory, {recursive: true})
    if (fs.existsSync(filePath) && fs.readFileSync(filePath, 'utf8') === text) return false
    const temp = path.join(directory, `.${path.basename(filePath)}.${process.pid}.${Date.now()}.tmp`)
    fs.writeFileSync(temp, text)
    fs.renameSync(temp, filePath)
    return true
}

function resolveCliProseAgentStage({prepared, agent, metaRoot, stageRoot, mode, generatedAt, baseChangedKeys}) {
    if (!agent || (mode !== 'stage' && mode !== 'apply')) {
        return Promise.resolve({agentState: null, changedKeys: baseChangedKeys})
    }
    const ledgerPath = path.join(metaRoot, 'upstream', 'ledger.json')
    return runCliProsePatchStage({
        groups: prepared.groups,
        pending: prepared.pending,
        mode: agent.mode,
        limits: agent.limits,
        env: agent.env ?? process.env,
        client: agent.client,
        createClient: agent.createClient,
        provider: agent.provider,
        providerOptions: agent.providerOptions,
        account: agent.account,
        accountId: agent.accountId,
        pricing: agent.pricing,
        totalBudgetUsd: agent.totalBudgetUsd,
        scopeBudgetsUsd: agent.scopeBudgetsUsd,
        replayContent: agent.replayContent ?? null,
        replayDecisionsPath: agent.replayDecisionsPath ?? null,
        now: agent.now,
        sleep: agent.sleep,
        hooks: agent.hooks,
        estimateCostUsd: agent.estimateCostUsd,
        secretValues: agent.secretValues,
        artifactDir: agent.artifactDir ?? null,
        storePath: agent.storePath ?? path.join(stageRoot, 'upstream', 'decisions.jsonl'),
        legacyLedgerPath: agent.legacyLedgerPath ?? ledgerPath,
        generatedAt,
        candidateCommands: agent.candidateCommands ?? null,
    }).then(result => ({
        agentState: result.mode === 'off' ? null : {...result, decisionStore: result.decisionStore ?? null},
        changedKeys: [...new Set([...baseChangedKeys, ...(result.changedKeys ?? [])])].sort(),
    }))
}

function reconcileCliFragments({
    metaRoot,
    skeleton,
    ledger = null,
    version,
    generatedAt,
    stageRoot,
    translation: translationOptions = {},
    translationMode = undefined,
    changedKeys = [],
    agent = null,
    ...options
}) {
    const mode = resolveTranslationMode(
        {translationMode, translation: translationOptions, mode: options.mode},
        {defaultMode: 'report'},
    )
    const normalizedChangedKeys = changedKeys ?? translationOptions.changedKeys ?? []
    // Report/publish are pure planning modes: build the pending list without
    // awaiting a provider so callers can inspect pending synchronously.
    if (mode === 'report' || mode === 'publish') {
        try {
            const prepared = prepareCliReconciliation({metaRoot, skeleton, ledger, version})
            const translationRun = syncTranslationRun(prepared.groups, mode, normalizedChangedKeys, {sidecar: loadI18nProvenanceSidecar(metaRoot)})
            prepareStageRoot(metaRoot, stageRoot)
            return finalizeCliReconciliation({prepared, skeleton, version, generatedAt, stageRoot, translationRun, mode})
        } catch (error) {
            if (mode === 'publish') return Promise.reject(error)
            throw error
        }
    }
    return (async () => {
        const prepared = prepareCliReconciliation({metaRoot, skeleton, ledger, version})
        prepareStageRoot(metaRoot, stageRoot)
        const agentRun = await resolveCliProseAgentStage({
            prepared,
            agent,
            metaRoot,
            stageRoot,
            mode,
            generatedAt,
            baseChangedKeys: normalizedChangedKeys,
        })
        const translationRun = await runCliTranslation({
            groups: prepared.groups,
            mode,
            changedKeys: agentRun.changedKeys,
            sidecar: loadI18nProvenanceSidecar(metaRoot),
            ...translationOptions,
        })
        return finalizeCliReconciliation({
            prepared,
            skeleton,
            version,
            generatedAt,
            stageRoot,
            translationRun,
            mode,
            agentState: agentRun.agentState,
        })
    })()
}

function installCliMetaTree({from, to, lockPath, lock}) {
    const stagedCommands = path.join(from, 'commands')
    const targetCommands = path.join(to, 'commands')
    fs.mkdirSync(targetCommands, {recursive: true})
    const stagedFiles = fs.readdirSync(stagedCommands).filter(name => name.endsWith('.json')).sort()
    for (const file of stagedFiles) {
        writeJsonIfChanged(path.join(targetCommands, file), JSON.parse(fs.readFileSync(path.join(stagedCommands, file), 'utf8')))
    }
    for (const file of fs.readdirSync(targetCommands).filter(name => name.endsWith('.json'))) {
        if (!stagedFiles.includes(file)) fs.rmSync(path.join(targetCommands, file))
    }
    writeJsonIfChanged(path.join(to, 'fragment-inventory.json'), JSON.parse(fs.readFileSync(path.join(from, 'fragment-inventory.json'), 'utf8')))
    writeJsonAtomic(path.join(to, 'upstream', 'cli-upstream-skeleton.json'), JSON.parse(fs.readFileSync(path.join(from, 'upstream', 'cli-upstream-skeleton.json'), 'utf8')))
    const stagedProvenance = path.join(from, I18N_PROVENANCE_SIDECAR)
    if (fs.existsSync(stagedProvenance)) {
        writeJsonIfChanged(path.join(to, I18N_PROVENANCE_SIDECAR), JSON.parse(fs.readFileSync(stagedProvenance, 'utf8')))
    }
    const stagedDecisions = path.join(from, 'upstream', 'decisions.jsonl')
    if (fs.existsSync(stagedDecisions)) {
        writeTextAtomicIfChanged(path.join(to, 'upstream', 'decisions.jsonl'), fs.readFileSync(stagedDecisions, 'utf8'))
    }
    writeJsonAtomic(lockPath, lock)
}

module.exports = {
    installCliMetaTree,
    reconcileCliFragments,
    seedI18n,
    syncI18nOptions,
    collectCliTranslationState,
}
