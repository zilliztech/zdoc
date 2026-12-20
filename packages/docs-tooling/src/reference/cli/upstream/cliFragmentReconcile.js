'use strict'

// Deterministic CLI fragment reconciliation for a pin bump.
//
// Surviving commands keep reviewed prose, titles, order, examples and x-i18n.
// Mechanical option rows follow the new skeleton. New documentable commands
// are seeded from Click help and listed for curation. Hidden commands stay
// ledger-gated. A new command whose group has no existing mapping fails closed.
//
// The fragment schema requires zh-CN / ja-JP x-i18n. Missing keys are listed
// in the refresh plan; this module never machine-translates and never starts
// paid translation. Schema-required strings on a new or expanded command are
// mechanical English seeds so the fragment remains loadable; they are not
// reviewed translations.

const fs = require('node:fs')
const path = require('node:path')
const {isDeepStrictEqual} = require('node:util')

const {assertInventoryMatches, buildInventory, loadFragmentGroups} = require('../cliFragments')
const {generateReference} = require('../cliGen')
const {DEFAULT_POLICY} = require('./cliUpstreamDiff')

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

function seedI18n(command, pending) {
    const locale = mechanicalLocale(command)
    pending.translations.push(`${command.command} zh-CN summary`, `${command.command} ja-JP summary`)
    if (locale.description) {
        pending.translations.push(`${command.command} zh-CN description`, `${command.command} ja-JP description`)
    }
    for (const flag of Object.keys(locale.options || {})) {
        pending.translations.push(`${command.command} zh-CN ${flag}`, `${command.command} ja-JP ${flag}`)
    }
    return {
        'zh-CN': JSON.parse(JSON.stringify(locale)),
        'ja-JP': JSON.parse(JSON.stringify(locale)),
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
    for (const locale of ['zh-CN', 'ja-JP']) {
        const i18n = command['x-i18n'][locale]
        const previous = i18n.options || {}
        const localized = {}
        for (const flag of Object.keys(previous)) {
            if (flags.has(flag)) localized[flag] = previous[flag]
        }
        for (const option of command.options || []) {
            if (typeof localized[option.flag] !== 'string' || localized[option.flag].trim() === '') {
                localized[option.flag] = option.description
                pending.translations.push(`${command.command} ${locale} ${option.flag}`)
            }
        }
        const hadOptions = Object.prototype.hasOwnProperty.call(previousCommand['x-i18n'][locale] || {}, 'options')
        if (flags.size === 0 && !hadOptions) delete i18n.options
        else i18n.options = localized
        if (command.description && (typeof i18n.description !== 'string' || i18n.description.trim() === '')) {
            i18n.description = command.description
            pending.translations.push(`${command.command} ${locale} description`)
        }
        if (!command.description) delete i18n.description
        if (command.shellCompletion && (typeof i18n.shellCompletion !== 'string' || i18n.shellCompletion.trim() === '')) {
            i18n.shellCompletion = command.shellCompletion
            pending.translations.push(`${command.command} ${locale} shellCompletion`)
        }
        if (!command.shellCompletion) delete i18n.shellCompletion
    }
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

function reconcileCliFragments({metaRoot, skeleton, ledger = null, version, generatedAt, stageRoot}) {
    const commandsRoot = path.join(metaRoot, 'commands')
    if (!fs.existsSync(commandsRoot)) fail('CLI_FRAGMENT_ROOT_MISSING', commandsRoot)
    copyDir(metaRoot, stageRoot)
    const stagedCommands = path.join(stageRoot, 'commands')
    const loaded = loadFragmentGroups(stagedCommands)
    const decisions = ledgerMap(ledger)
    const leaves = collectLeaves(skeleton.cli.commands[0])
    const leafByPath = new Map(leaves.map(node => [commandKey(node), node]))
    const documented = new Set(loaded.groups.flatMap(group => group.commands.map(command => command.command)))
    const pending = {commands: [], options: [], translations: [], removed: [], skippedHidden: []}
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

    const reloaded = loadFragmentGroups(stagedCommands)
    const inventory = buildInventory(reloaded.groups)
    writeJsonIfChanged(path.join(stageRoot, 'fragment-inventory.json'), inventory)
    writeJsonAtomic(path.join(stageRoot, 'upstream', 'cli-upstream-skeleton.json'), skeleton)
    assertInventoryMatches(inventory, reloaded.groups)

    const generated = generateReference({
        outputRoot: path.join(path.dirname(stageRoot), 'generated'),
        fragmentRoot: stagedCommands,
        categoriesPath: path.join(stageRoot, 'categories.json'),
        locales: ['en'],
        sidebarLocales: ['en'],
        toolingSha: '0'.repeat(40),
        generatedAt,
        writeManifests: false,
    })

    const pendingTranslations = [...new Set(pending.translations)].sort()
    return {
        preservedCommands: documented.size - pending.removed.length,
        seededCommands: pending.commands.sort(),
        removedCommands: pending.removed.sort(),
        seededOptions: pending.options.sort(),
        skippedHiddenCommands: pending.skippedHidden.sort(),
        pendingTranslations,
        translationsComplete: pendingTranslations.length === 0,
        generation: {pages: generated.files.length},
    }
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
    writeJsonAtomic(lockPath, lock)
}

module.exports = {
    installCliMetaTree,
    reconcileCliFragments,
}
