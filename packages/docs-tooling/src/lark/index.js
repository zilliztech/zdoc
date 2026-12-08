const docScraper = require('./larkDocScraper.js')
const docWriter = require('./larkDocWriter.js')
const driveWriter = require('./larkDriveWriter.js')
const { runCanonicalLinkAudit, canonicalRecordsFrom } = require('./canonicalLinkAuditor')
const { runMdxStructureAudit } = require('./mdxStructureAudit')
const { canonicalAuditRequestForPlan } = require('./incrementalCanonicalAudit')
const { planIncrementalFetch, writeIncrementalFetchPlanReports, canonicalTokenSet } = require('./incrementalFetchPlanner')
const {
    RequestedFetchError,
    assertTrustedRequestedBaseline,
    compareRequestedPlans,
    expandRequestedClosure,
    mergeRequestedSnapshot,
    planRequestedGuidesFetch,
    resolveRequestedSelectors,
    throwRequestedResolutionErrors,
    validateRequestedPlanForArtifact,
    writeRequestedFetchErrorReports,
    writeRequestedFetchPlanReports,
} = require('./requestedGuidesFetchPlanner')
const { createSourceSnapshot, readSnapshot, validateCandidateSnapshot, writeSnapshot, sourceFilesByToken } = require('./sourceSnapshot')
const { validateSourceCompleteness, assertSourceCompleteness } = require('./sourceCompleteness')
const { sharedReceiptsForPlanning } = require('./incrementalSharedReceipts')
const { cleanupRemovedIncrementalRecords } = require('./incrementalReconciliation')
const { createOfflineMediaResolver } = require('./offlineMediaResolver')
const { validateGuidesBasePreflight } = require('./guidesBasePreflight')
const LarkSourceIndex = require('./larkSourceIndex')
const Utils = require('./larkUtils.js')
const fs = require('node:fs')
const path = require('node:path')
const crypto = require('node:crypto')
const inquirer = require('inquirer')
require('dotenv/config');

function resetSourceDirectory(sourceDir) {
    fs.rmSync(sourceDir, { recursive: true, force: true })
    fs.mkdirSync(sourceDir, { recursive: true })
}

function validateOfflineOptions(opts) {
    if (!opts.offline) return
    if (!opts.skipSourceDown) throw new Error('--offline requires --skipSourceDown')
    if (!opts.mediaManifest) throw new Error('--offline requires --mediaManifest')
}

function validateMdxStructureAuditOptions(opts) {
    const audit = opts.auditMdxStructure || opts.failOnMalformedMdxStructure
    if (!audit) {
        if (opts.mdxStructureRoot !== undefined || opts.mdxStructureReportPrefix !== undefined) {
            throw new Error('--mdxStructureRoot/--mdxStructureReportPrefix require --auditMdxStructure or --failOnMalformedMdxStructure')
        }
        return
    }
    const conflicts = ['sidebarOnly', 'sourceOnly', 'incrementalPlanOnly', 'validateLinks', 'guidesBasePreflight', 'requestedSelection', 'requestedPlan', 'auditCanonicalLinks', 'failOnBrokenCanonicalLinks']
        .filter(key => opts[key])
    if (opts.pubTarget !== undefined) conflicts.push('pubTarget')
    if (opts.docToken !== undefined) conflicts.push('docToken')
    if (opts.docTitle !== undefined) conflicts.push('docTitle')
    if (opts.requestedBaselineSha !== undefined) conflicts.push('requestedBaselineSha')
    if (conflicts.length > 0) {
        throw new Error(`MDX structure audit is a standalone post-render scan; run it separately from --${conflicts.join(', --')}`)
    }
}

function validateRequestedPlanOptions(opts, { manualName, sourceType, base } = {}) {
    if (!opts.requestedSelection && !opts.requestedPlan) return
    if (manualName !== 'guides' || sourceType !== 'wiki' || !base || !base.endsWith(':*')) {
        throw new Error('--requestedSelection/--requestedPlan require the Guides wiki Base manual')
    }
    if (!opts.incremental) throw new Error('requested planning requires --incremental')
    if (opts.requestedSelection && opts.requestedPlan) {
        throw new Error('--requestedSelection and --requestedPlan are mutually exclusive')
    }
    if (!opts.requestedPlanPrefix) throw new Error('requested fetch requires --requestedPlanPrefix')
    if (opts.guidesBasePreflight) throw new Error('requested fetch cannot be combined with --guidesBasePreflight')
    if (opts.sidebarTargets !== undefined) throw new Error('requested fetch cannot be combined with --sidebarTargets')
    if (opts.incrementalPlanOnly) throw new Error('requested fetch cannot be combined with --incrementalPlanOnly')
    if (opts.forceFullFetch) throw new Error('requested fetch cannot be combined with --forceFullFetch')
    if (opts.docToken !== undefined || opts.docTitle !== undefined) throw new Error('requested fetch cannot be combined with --docToken or --docTitle')
    if (opts.table) throw new Error('requested fetch cannot be combined with --table')
    if (opts.pubTarget !== undefined) throw new Error('requested fetch cannot be combined with --pubTarget')
    if (opts.offline || opts.skipSourceDown || opts.sidebarOnly) {
        throw new Error('requested fetch performs its own closure source refresh and cannot be combined with --offline, --skipSourceDown, or --sidebarOnly')
    }
    if (opts.requestedPlan && !opts.snapshotCandidatePath) {
        throw new Error('--requestedPlan requires --snapshotCandidatePath for the merged candidate snapshot')
    }
    if (opts.requestedSelection && opts.snapshotCandidatePath) {
        throw new Error('--snapshotCandidatePath is only written for --requestedPlan artifact production')
    }
}

function shouldReuseRecentIncrementalPlan({ skipSourceDown, incrementalRender, capability }) {
    return !!skipSourceDown && !!incrementalRender &&
        capability?.stageSeeded === true && capability?.stageValidated === true
}

function driveIncrementalRenderTokens(plan, docSourceDir, rootToken) {
    const materializedTokens = new Set()
    for (const file of fs.readdirSync(docSourceDir).filter(file => file.endsWith('.json')).sort()) {
        let source
        try {
            source = JSON.parse(fs.readFileSync(path.join(docSourceDir, file), 'utf8'))
        } catch (error) {
            throw new Error(`Cannot parse Drive source ${file}: ${error.message}`, { cause: error })
        }
        if (typeof source.token === 'string' && source.token) {
            const sourceType = source.type ?? (source.token === rootToken ? 'folder' : null)
            if (sourceType !== 'folder' && sourceType !== 'docx') {
                throw new Error(`Cannot classify Drive source ${file}: unsupported type ${source.type ?? '(missing)'}`)
            }
            if (sourceType === 'docx' && !Array.isArray(source.blocks?.items)) {
                throw new Error(`Cannot classify Drive source ${file}: docx source requires blocks.items`)
            }
            if (sourceType === 'folder' && !Array.isArray(source.children)) {
                throw new Error(`Cannot classify Drive source ${file}: folder source requires children`)
            }
            materializedTokens.add(source.token)
        }
    }

    const expandedTokens = plan.expanded_tokens || []
    const skippedTokens = [...new Set(expandedTokens.filter(token => !materializedTokens.has(token)))].sort()
    const changedTokens = new Set(plan.changed_tokens || [])
    const missingChangedTokens = skippedTokens.filter(token => changedTokens.has(token))
    if (missingChangedTokens.length > 0) {
        const label = missingChangedTokens.length === 1 ? 'token' : 'tokens'
        throw new Error(`Cannot render changed Drive ${label} ${missingChangedTokens.join(', ')} because ${missingChangedTokens.length === 1 ? 'it is' : 'they are'} absent from the completed source cache`)
    }
    const nonReferenceTokens = skippedTokens.filter(token => {
        const reasons = plan.reasons_by_token?.[token]
        return !Array.isArray(reasons) || reasons.length === 0 ||
            reasons.some(reason => typeof reason !== 'string' || !/^(incoming reference to|outgoing reference from) /.test(reason))
    })
    if (nonReferenceTokens.length > 0) {
        const label = nonReferenceTokens.length === 1 ? 'token' : 'tokens'
        throw new Error(`Cannot skip unmaterialized Drive ${label} ${nonReferenceTokens.join(', ')} because ${nonReferenceTokens.length === 1 ? 'it is' : 'they are'} not a reference-only expansion`)
    }
    for (const token of skippedTokens) {
        const reasons = Array.isArray(plan.reasons_by_token?.[token]) ? plan.reasons_by_token[token] : []
        const reasonText = reasons.length > 0 ? `: ${reasons.join('; ')}` : ''
        console.warn(`[incremental-fetch] Skipping unmaterialized Drive token ${token}${reasonText}`)
    }
    return expandedTokens.filter(token => materializedTokens.has(token))
}

const GUIDES_SIDEBAR_TARGETS = Object.freeze(['zilliz.saas', 'zilliz.paas'])

function resolveConfiguredTarget(targets, targetName) {
    return targetName.split('.').reduce((value, key) => value?.[key], targets)
}

function parseSidebarTargets(value) {
    if (typeof value !== 'string' || value.length === 0) throw new Error('--sidebarTargets requires targets')
    return value.split(',')
}

function validateSidebarTargetRequest({
    manualName, manual, targetNames, sidebarOnly, skipSourceDown, offline, mediaManifest,
    skipSidebar=false, pubTarget=null, incrementalPlanOnly=false,
}) {
    if (manualName !== 'guides' || manual?.sourceType !== 'wiki') {
        throw new Error('--sidebarTargets is only supported for the Guides wiki manual')
    }
    if (!sidebarOnly) throw new Error('--sidebarTargets requires --sidebarOnly')
    if (!skipSourceDown) throw new Error('--sidebarTargets requires --skipSourceDown')
    if (!offline) throw new Error('--sidebarTargets requires --offline')
    if (!mediaManifest) throw new Error('--sidebarTargets requires --mediaManifest')
    if (skipSidebar) throw new Error('--sidebarTargets cannot be combined with --skipSidebar')
    if (pubTarget) throw new Error('--sidebarTargets cannot be combined with --pubTarget')
    if (incrementalPlanOnly) throw new Error('--incrementalPlanOnly cannot be combined with --sidebarTargets')
    if (!Array.isArray(targetNames)) throw new Error('--sidebarTargets requires targets')
    if (new Set(targetNames).size !== targetNames.length) throw new Error('--sidebarTargets contains duplicate targets')
    const unknown = targetNames.filter(target => !GUIDES_SIDEBAR_TARGETS.includes(target))
    if (unknown.length > 0) throw new Error(`--sidebarTargets contains unknown targets: ${unknown.join(', ')}`)
    if (targetNames.length !== GUIDES_SIDEBAR_TARGETS.length ||
        GUIDES_SIDEBAR_TARGETS.some(target => !targetNames.includes(target))) {
        throw new Error(`--sidebarTargets requires exactly ${GUIDES_SIDEBAR_TARGETS.join(',')}`)
    }
    for (const targetName of GUIDES_SIDEBAR_TARGETS) {
        const targetConfig = resolveConfiguredTarget(manual.targets, targetName)
        if (!targetConfig?.outputDir) throw new Error(`Missing Guides target configuration: ${targetName}`)
        if (!(targetConfig.sidebarPath ?? manual.sidebarPath)) {
            throw new Error(`Missing Guides sidebar path for target: ${targetName}`)
        }
    }
    return [...GUIDES_SIDEBAR_TARGETS]
}

function sidebarModuleContents(sidebarItems) {
    return `module.exports = ${JSON.stringify(sidebarItems, null, 2)}\n`
}

const REFERENCE_NAVIGATION_CONFIG = 'config/reference-navigation.json'

// `reference-manifest --write` (the Reference reconciliation) prepends each
// sidebar's configured landing entry to the English template every time it
// regenerates Reference sidebars. The Lark fetch writer must emit the same
// entry when it first writes the sidebar — otherwise every SDK publication
// strips it and only the run-end reconciliation restores it, so any fetch
// that dies before that reconciliation (run 34957278349) leaves dev stripped
// and fails every downstream navigation validation. Label precedence mirrors
// readMetadata in src/reference/sidebarDerivation.ts: sidebar_label, then
// title, then the first H1.
function referenceLandingLabel(source) {
    const match = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/u.exec(source)
    const frontmatter = match ? match[1] : ''
    const body = match ? source.slice(match[0].length) : source
    for (const field of ['sidebar_label', 'title']) {
        const fieldMatch = new RegExp(`^${field}:[ \\t]*(.*)$`, 'm').exec(frontmatter)
        const value = fieldMatch ? fieldMatch[1].trim().replace(/^["']|["']$/gu, '') : ''
        if (value) return value
    }
    const heading = /^#\s+(.+?)\s*$/mu.exec(body)
    return heading ? heading[1].trim() : null
}

function withReferenceLandingEntry(sidebarPath, sidebarItems) {
    if (typeof sidebarPath !== 'string' || !Array.isArray(sidebarItems)) return sidebarItems
    const name = sidebarPath.split('/').pop().replace(/\.sidebar\.js$/u, '')
    if (!name) return sidebarItems
    let landingPage = null
    try {
        const config = JSON.parse(fs.readFileSync(REFERENCE_NAVIGATION_CONFIG, 'utf8'))
        const target = Array.isArray(config?.targets)
            ? config.targets.find(entry => entry && entry.sidebar === name)
            : null
        landingPage = typeof target?.landingPage === 'string' ? target.landingPage : null
    } catch (error) {
        if (error?.code === 'ENOENT') return sidebarItems
        throw error
    }
    if (!landingPage) return sidebarItems
    const landingId = landingPage.replace(/\.mdx?$/u, '')
    const alreadyListed = sidebarItems.some(item => item && typeof item === 'object' && !Array.isArray(item) &&
        (item.type === 'doc' || item.type === 'ref') && item.id === landingId)
    if (alreadyListed) return sidebarItems
    const landing = fs.readFileSync(path.join('content/en/reference', landingPage), 'utf8')
    const label = referenceLandingLabel(landing)
    if (!label) throw new Error(`Reference landing page has no sidebar_label, title, or first H1: ${landingPage}`)
    return [{type: 'doc', id: landingId, label}, ...sidebarItems]
}

function safeWorkspacePath(workspace, relativePath, fsImpl) {
    if (!relativePath || path.isAbsolute(relativePath) || relativePath.includes('\\')) {
        throw new Error(`Unsafe sidebar path: ${relativePath}`)
    }
    const normalized = path.normalize(relativePath)
    if (normalized === '.' || normalized === '..' || normalized.startsWith(`..${path.sep}`)) {
        throw new Error(`Unsafe sidebar path: ${relativePath}`)
    }
    const root = fsImpl.realpathSync(workspace)
    const target = path.resolve(root, normalized)
    if (!target.startsWith(`${root}${path.sep}`)) throw new Error(`Sidebar path escapes workspace: ${relativePath}`)
    return { root, target }
}

function ensureSafeDirectory(root, directory, fsImpl) {
    const relative = path.relative(root, directory)
    let current = root
    for (const segment of relative.split(path.sep).filter(Boolean)) {
        current = path.join(current, segment)
        let stat
        try {
            stat = fsImpl.lstatSync(current)
        } catch (error) {
            if (error.code !== 'ENOENT') throw error
            fsImpl.mkdirSync(current)
            stat = fsImpl.lstatSync(current)
        }
        if (stat.isSymbolicLink()) throw new Error(`Sidebar ancestor must not be a symlink: ${current}`)
        if (!stat.isDirectory()) throw new Error(`Sidebar ancestor must be a directory: ${current}`)
    }
}

function uniqueSiblingPath(finalPath, kind, fsImpl) {
    for (let attempt = 0; attempt < 100; attempt += 1) {
        const candidate = `${finalPath}.${kind}-${process.pid}-${Date.now()}-${attempt}`
        try {
            fsImpl.lstatSync(candidate)
        } catch (error) {
            if (error.code === 'ENOENT') return candidate
            throw error
        }
    }
    throw new Error(`Cannot allocate sidebar ${kind} path for ${finalPath}`)
}

function removePathIfPresent(target, fsImpl) {
    try {
        const stat = fsImpl.lstatSync(target)
        fsImpl.rmSync(target, { recursive: stat.isDirectory(), force: true })
    } catch (error) {
        if (error.code !== 'ENOENT') throw error
    }
}

function transactionOperationError(operation, target, error) {
    return new Error(`${operation} (${target}): ${error.message}`, { cause: error })
}

function aggregateTransactionError(label, primaryError, recoveryErrors) {
    if (recoveryErrors.length === 0) return primaryError
    const errors = [primaryError, ...recoveryErrors]
    return new AggregateError(errors, `${label}: ${errors.map(error => error.message).join('; ')}`, { cause: primaryError })
}

function recordDirectoryIdentity(root, directory, fsImpl) {
    const stat = fsImpl.lstatSync(directory)
    if (stat.isSymbolicLink() || !stat.isDirectory()) throw new Error(`Sidebar output parent must be a real directory: ${directory}`)
    const realDirectory = fsImpl.realpathSync(directory)
    if (realDirectory !== directory || (realDirectory !== root && !realDirectory.startsWith(`${root}${path.sep}`))) {
        throw new Error(`Sidebar output parent escapes workspace: ${directory}`)
    }
    return Object.freeze({ directory, realDirectory, device: stat.dev, inode: stat.ino })
}

function verifyDirectoryIdentity(identity, fsImpl) {
    let stat
    let realDirectory
    try {
        stat = fsImpl.lstatSync(identity.directory)
        realDirectory = fsImpl.realpathSync(identity.directory)
    } catch (error) {
        throw new Error(`Sidebar output directory identity unavailable for ${identity.directory}: ${error.message}`, { cause: error })
    }
    if (stat.isSymbolicLink() || !stat.isDirectory()
        || stat.dev !== identity.device || stat.ino !== identity.inode || realDirectory !== identity.realDirectory) {
        throw new Error(`Sidebar output directory identity changed: ${identity.directory}`)
    }
}

function attemptTransactionOperation(errors, operation, target, callback) {
    try {
        callback()
        return true
    } catch (error) {
        errors.push(transactionOperationError(operation, target, error))
        return false
    }
}

function removeEntryPathIfPresent(entry, target, fsImpl) {
    verifyDirectoryIdentity(entry.directoryIdentity, fsImpl)
    removePathIfPresent(target, fsImpl)
    verifyDirectoryIdentity(entry.directoryIdentity, fsImpl)
}

function writeStagedFile(entry, fsImpl) {
    const { tempPath: target, contents, directoryIdentity } = entry
    const noFollow = fsImpl.constants.O_NOFOLLOW
    if (typeof noFollow !== 'number') throw new Error('Secure sidebar staging requires O_NOFOLLOW support')
    const flags = fsImpl.constants.O_WRONLY | fsImpl.constants.O_CREAT | fsImpl.constants.O_EXCL | noFollow
    let descriptor
    let primaryError = null
    try {
        verifyDirectoryIdentity(directoryIdentity, fsImpl)
        descriptor = fsImpl.openSync(target, flags, 0o644)
        verifyDirectoryIdentity(directoryIdentity, fsImpl)
        fsImpl.writeFileSync(descriptor, contents, 'utf8')
        fsImpl.fsyncSync(descriptor)
        verifyDirectoryIdentity(directoryIdentity, fsImpl)
    } catch (error) {
        primaryError = error
    }
    if (descriptor !== undefined) {
        try {
            fsImpl.closeSync(descriptor)
        } catch (error) {
            if (!primaryError) primaryError = error
            else primaryError = aggregateTransactionError('Sidebar staged file close failed', primaryError, [
                transactionOperationError('close staged sidebar', target, error),
            ])
        }
    }
    if (primaryError) throw primaryError
}

function writeSidebarPairTransactional({ workspace=process.cwd(), outputs, fsImpl=fs }) {
    if (!Array.isArray(outputs) || outputs.length !== 2) throw new Error('Exactly two sidebar outputs are required')
    const entries = outputs.map(output => {
        const { root, target } = safeWorkspacePath(workspace, output.sidebarPath, fsImpl)
        const directory = path.dirname(target)
        ensureSafeDirectory(root, directory, fsImpl)
        const directoryIdentity = recordDirectoryIdentity(root, directory, fsImpl)
        let hadOriginal = false
        try {
            const stat = fsImpl.lstatSync(target)
            if (stat.isSymbolicLink()) throw new Error(`Sidebar target must not be a symlink: ${target}`)
            if (!stat.isFile()) throw new Error(`Sidebar target must be a regular file: ${target}`)
            hadOriginal = true
        } catch (error) {
            if (error.code !== 'ENOENT') throw error
        }
        return {
            finalPath: target,
            tempPath: uniqueSiblingPath(target, 'tmp', fsImpl),
            backupPath: hadOriginal ? uniqueSiblingPath(target, 'backup', fsImpl) : null,
            hadOriginal,
            backupMade: false,
            committed: false,
            directoryIdentity,
            contents: sidebarModuleContents(output.sidebarItems),
        }
    })
    if (new Set(entries.map(entry => entry.finalPath)).size !== entries.length) {
        throw new Error('Sidebar output paths must be distinct')
    }

    let transactionCommitted = false
    try {
        for (const entry of entries) writeStagedFile(entry, fsImpl)
        for (const entry of entries) {
            if (!entry.hadOriginal) continue
            verifyDirectoryIdentity(entry.directoryIdentity, fsImpl)
            const stat = fsImpl.lstatSync(entry.finalPath)
            if (stat.isSymbolicLink() || !stat.isFile()) throw new Error(`Unsafe sidebar target: ${entry.finalPath}`)
            fsImpl.renameSync(entry.finalPath, entry.backupPath)
            entry.backupMade = true
            verifyDirectoryIdentity(entry.directoryIdentity, fsImpl)
        }
        for (const entry of entries) {
            verifyDirectoryIdentity(entry.directoryIdentity, fsImpl)
            fsImpl.renameSync(entry.tempPath, entry.finalPath)
            entry.committed = true
            verifyDirectoryIdentity(entry.directoryIdentity, fsImpl)
        }
        transactionCommitted = true
    } catch (primaryError) {
        const recoveryErrors = []
        for (const entry of entries) {
            if (entry.backupMade) {
                const removed = attemptTransactionOperation(recoveryErrors, 'remove uncommitted sidebar', entry.finalPath, () => {
                    removeEntryPathIfPresent(entry, entry.finalPath, fsImpl)
                })
                if (removed) {
                    const restored = attemptTransactionOperation(recoveryErrors, 'restore sidebar backup', `${entry.backupPath} -> ${entry.finalPath}`, () => {
                        verifyDirectoryIdentity(entry.directoryIdentity, fsImpl)
                        fsImpl.renameSync(entry.backupPath, entry.finalPath)
                        entry.backupMade = false
                        verifyDirectoryIdentity(entry.directoryIdentity, fsImpl)
                    })
                    if (restored) entry.committed = false
                }
            } else if (entry.committed) {
                attemptTransactionOperation(recoveryErrors, 'remove new sidebar', entry.finalPath, () => {
                    removeEntryPathIfPresent(entry, entry.finalPath, fsImpl)
                    entry.committed = false
                })
            }
        }
        for (const entry of entries) {
            attemptTransactionOperation(recoveryErrors, 'remove staged sidebar residue', entry.tempPath, () => {
                removeEntryPathIfPresent(entry, entry.tempPath, fsImpl)
            })
        }
        throw aggregateTransactionError('Sidebar pair transaction and recovery failed', primaryError, recoveryErrors)
    }

    if (!transactionCommitted) throw new Error('Sidebar pair transaction did not reach commit')
    const cleanupErrors = []
    for (const entry of entries) {
        if (!entry.backupMade) continue
        const removed = attemptTransactionOperation(cleanupErrors, 'remove committed sidebar backup residue', entry.backupPath, () => {
            removeEntryPathIfPresent(entry, entry.backupPath, fsImpl)
        })
        if (removed) entry.backupMade = false
    }
    if (cleanupErrors.length > 0) {
        throw new AggregateError(cleanupErrors, `Sidebar pair committed but backup cleanup failed: ${cleanupErrors.map(error => error.message).join('; ')}`)
    }
    return outputs
}

async function generateSidebarTargets(options) {
    const targetNames = validateSidebarTargetRequest(options)
    const { manual, sourceIndex, writerFactory, writeSidebarPair, linkShim=null, mediaResolver=null } = options
    if (!sourceIndex || !Object.isFrozen(sourceIndex)) throw new Error('--sidebarTargets requires one immutable source index')
    for (const method of ['find', 'findAnyToken', 'findBaseSourceMeta']) {
        if (typeof sourceIndex[method] !== 'function') throw new Error(`Immutable source index requires ${method}`)
    }
    if (typeof writerFactory !== 'function') throw new Error('writerFactory is required')
    if (typeof writeSidebarPair !== 'function') throw new Error('writeSidebarPair is required')

    const writers = []
    const generated = []
    let primaryError = null
    try {
        for (const targetName of targetNames) {
            const targetConfig = resolveConfiguredTarget(manual.targets, targetName)
            const writer = writerFactory(
                manual.root,
                manual.base,
                manual.displayedSidebar,
                manual.docSourceDir,
                targetConfig.imageDir ?? null,
                targetName,
                true,
                false,
                linkShim,
                mediaResolver,
                sourceIndex,
            )
            if (!writer || writers.some(entry => entry.writer === writer)) {
                throw new Error('Each Guides sidebar target requires a distinct writer instance')
            }
            writers.push({ writer, targetName, targetConfig })
        }

        for (const { writer, targetName, targetConfig } of writers) {
            const sidebarItems = await writer.generate_sidebar(
                targetConfig.outputDir,
                targetConfig.contentRoot ?? manual.contentRoot ?? targetConfig.outputDir.split('/')[0],
            )
            generated.push({
                targetName,
                sidebarPath: targetConfig.sidebarPath ?? manual.sidebarPath,
                sidebarItems,
            })
        }
        await writeSidebarPair(generated)
        return generated
    } catch (error) {
        primaryError = error
        throw error
    } finally {
        let cleanupError = null
        for (const { writer } of writers) {
            try {
                writer.destroy()
            } catch (error) {
                cleanupError ||= error
            }
        }
        if (!primaryError && cleanupError) throw cleanupError
    }
}

function larkDocsPlugin(context, options) {
    return {
        name: "fetch-lark-docs",
        extendCli(cli) {
            cli
                .command('fetch-lark-docs')
                .option('-man, --manual <manual>', 'Name of the manual to fetch')
                .option('-doc, --docTitle <docTitle>', 'Title of a child Lark doc')
                .option('-token, --docToken <docToken>', 'Token of a child Lark doc')
                .option('-src-only, --sourceOnly', 'Only fetch doc sources')
                .option('--table <table>', 'Only fetch/update source files and navigation for one Base table by name or table_id')
                .option('-tar, --pubTarget <pubTarget>', 'Target of the doc')
                .option('-faq, --faq', 'Generate FAQ pages')
                .option('-skipS, --skipSourceDown', 'Skip fetching document sources')
                .option('-skipI, --skipImageDown', 'Skip fetching images')
                .option('-post, --postProcess', 'Post process file paths')
                .option('-s3, --uploadToS3', 'Upload images to S3 instead of local storage')
                .option('-sidebar, --sidebarOnly', 'Only regenerate sidebar file from existing sources')
                .option('--sidebarTargets <targets>', 'Generate the fixed combined Guides sidebar target set')
                .option('-skipSidebar, --skipSidebar', 'Skip sidebar generation (preserve manual edits)')
                .option('--validateLinks', 'Validate Feishu doc links in existing sources against canonical Base records')
                .option('--skipLinkValidation', 'Skip content link validation report generation')
                .option('--failOnBrokenContentLinks', 'Fail when content link validation finds missing canonical records')
                .option('--linkShim <path>', 'Apply approved Feishu doc link replacements from a shim JSON file during export')
                .option('--auditCanonicalLinks', 'Write file-centric canonical mention_doc and Feishu link audit reports')
                .option('--canonicalLinkReportPrefix <path>', 'Output prefix for canonical link audit reports')
                .option('--failOnBrokenCanonicalLinks', 'Fail when canonical link audit finds links or mention_docs outside the current Base')
                .option('--auditMdxStructure', 'Audit rendered MDX structure (Procedures ordered lists) in a content tree')
                .option('--mdxStructureRoot <paths...>', 'Content root(s) to audit; defaults to content/<site>')
                .option('--mdxStructureReportPrefix <path>', 'Output prefix for MDX structure audit reports')
                .option('--failOnMalformedMdxStructure', 'Fail when the MDX structure audit finds malformed Procedures blocks')
                .option('--incremental', 'Fetch only changed Base docs and cross-reference neighbors when a last-success snapshot exists')
                .option('--incrementalRender', 'Reuse a recent incremental plan for a validated, seeded publication stage')
                .option('--incrementalPlanOnly', 'Write the incremental fetch plan and exit without fetching')
                .option('--requestedSelection <path>', 'Requested selection input JSON from guides-requested-selection.js; plan a requested Guides fetch and exit')
                .option('--requestedPlan <path>', 'Immutable requested plan JSON; fetch its closure and produce the merged candidate snapshot and state-merge receipt')
                .option('--requestedPlanPrefix <path>', 'Output prefix for requested fetch plan reports')
                .option('--requestedBaselineSha <sha>', 'Immutable baseline commit SHA bound into the requested plan')
                .option('--requestedSourceCacheIdentity <identity>', 'Validated source cache identity bound into the requested plan')
                .option('--guidesBasePreflight', 'Validate Guides Base metadata before fetching document sources')
                .option('--incrementalMaxReferenceDepth <n>', 'Reference expansion depth for --incremental', '1')
                .option('--snapshotPath <path>', 'Override last-success snapshot path')
                .option('--snapshotCandidatePath <path>', 'Write a source snapshot candidate after an incremental source-only fetch')
                .option('--buildEnv <env>', 'Build environment for snapshot scoping: uat or production', process.env.DOCS_BUILD_ENV || 'local')
                .option('--forceFullFetch', 'Ignore incremental planning and force a full source fetch')
                .option('--offline', 'Render only from local source metadata and prefetched media')
                .option('--sharedBundle <path>', 'Authenticated English shared source bundle for offline emission')
                .option('--cloudBundle <path>', 'Authenticated English cloud-only source bundle for offline emission')
                .option('--localizedBundle <path>', 'Authenticated Chinese localized source bundle for offline emission')
                .option('--mediaManifest <path>', 'Prefetched media manifest used by --offline')
                .action(async (opts) => {
                    validateOfflineOptions(opts)
                    try {
                        process.env.REPO_BRANCH = fs.readFileSync('.git/HEAD', 'utf8').split(': ')[1].trim().split('/').slice(-1)[0]
                    } catch (e) {
                        process.env.REPO_BRANCH = 'main'
                    }
                    const manuals = Object.keys(options)
                    const utils = new Utils()
                    const resolveTarget = (targets, path) =>
                        path ? path.split('.').reduce((obj, key) => obj?.[key], targets) : undefined

                    // Determine the manual to fetch
                    var manual;
                    var manualName;

                    if (opts.manual === undefined) {
                        manual = options[manuals[0]]
                        manualName = manuals[0]
                        console.log(`Fetching ${manuals[0]} ...`)
                    } else if (manuals.includes(opts.manual)) {
                        manual = options[opts.manual]
                        manualName = opts.manual
                        console.log(`Fetching ${opts.manual} ...`)
                    } else {
                        throw new Error(`Please provide a valid manual tag... \nAvailable manual tags: \n- ${manuals.join('\n- ')}`)
                    }

                    const sidebarTargetNames = opts.sidebarTargets === undefined
                        ? null
                        : parseSidebarTargets(opts.sidebarTargets)
                    if (sidebarTargetNames) {
                        validateSidebarTargetRequest({
                            manualName,
                            manual,
                            targetNames: sidebarTargetNames,
                            sidebarOnly: !!opts.sidebarOnly,
                            skipSourceDown: !!opts.skipSourceDown,
                            offline: !!opts.offline,
                            mediaManifest: opts.mediaManifest,
                            skipSidebar: !!opts.skipSidebar,
                            pubTarget: opts.pubTarget,
                            incrementalPlanOnly: !!opts.incrementalPlanOnly,
                        })
                    }

                    const { root, base, sourceType, displayedSidebar, docSourceDir, fallbackSourceDir, targets, sidebarPath, overridePath, contentRoot } = manual

                    validateRequestedPlanOptions(opts, { manualName, sourceType, base })
                    validateMdxStructureAuditOptions(opts)

                    if (opts.auditMdxStructure || opts.failOnMalformedMdxStructure) {
                        // The audit is filesystem-only: scan the exact tree the render
                        // wrote so a malformed page fails here with its slug and file
                        // instead of two stages later during Docusaurus SSG.
                        const reportSite = process.env.ZDOC_SITE === 'zh-CN' || path.basename(docSourceDir) === 'guides-zh-CN' ? 'zh-CN' : 'en'
                        const roots = opts.mdxStructureRoot && opts.mdxStructureRoot.length > 0
                            ? opts.mdxStructureRoot
                            : [path.join('content', reportSite)]
                        const reportPrefix = opts.mdxStructureReportPrefix ||
                            `packages/docs-tooling/src/lark/meta/reports/${manualName}-${reportSite}-mdx-structure-audit`
                        await runMdxStructureAudit({
                            roots,
                            workspace: process.cwd(),
                            reportPrefix,
                            failOnMalformed: !!opts.failOnMalformedMdxStructure,
                        })
                        return
                    }

                    // Intialize scraper and writer
                    const scraper = new docScraper(root, base, sourceType, docSourceDir)
                    // One shared lane per shared-docs group. Guides keeps its English-source
                    // predicate; other shared groups (today: node) have no Chinese Lark lane.
                    const sharedLaneGroup = manualName === 'guides'
                        ? (path.basename(docSourceDir) === 'guides' ? 'guides' : null)
                        : (require('./sharedGroups').isSharedDocGroup(manualName) ? manualName : null)
                    const isLocalizedGuidesLane = manualName === 'guides' && path.basename(docSourceDir) === 'guides-zh-CN'
                    let requestedSharedBaseline = null
                    if (sharedLaneGroup && opts.requestedBaselineSha) {
                        const publication = require('./sharedPagePublication')
                        const baseline = readSnapshot(opts.snapshotPath || require('./sharedPageFetch').snapshotPath)
                        requestedSharedBaseline = publication.requestedBaseline(process.cwd(), opts.requestedBaselineSha, baseline)
                        if (requestedSharedBaseline) {
                            await scraper.__base({progressLabel: '[requested-shared] Base scan'})
                            scraper.routingContext = publication.continuationRouting(scraper.records, baseline, requestedSharedBaseline.evidence.active)
                        }
                    }
                    let sharedHandoff = null
                    let cloudHandoff = null
                    let localizedHandoff = null
                    const generatedSharedRoot = require('./sharedPageBundle').rootFor(sharedLaneGroup ?? 'guides')
                    const generatedCloudRoot = require('./cloudPageBundle').ROOT
                    const generatedLocalizedRoot = require('./localizedPageBundle').ROOT
                    const isStandaloneCanonicalAudit = (opts.auditCanonicalLinks || opts.failOnBrokenCanonicalLinks)
                        && !opts.sidebarOnly && opts.pubTarget === undefined && !opts.sourceOnly && opts.docToken === undefined
                        && !opts.guidesBasePreflight && !opts.requestedSelection && !opts.requestedPlan
                        && !opts.validateLinks && !opts.incrementalPlanOnly && !opts.requestedBaselineSha
                    if (opts.sharedBundle) {
                        if (!opts.offline || !opts.skipSourceDown || !sharedLaneGroup) throw new Error('Shared bundle requires English offline shared sources')
                        sharedHandoff = require('./sharedPageBundle').loadBundle(opts.sharedBundle, {masterSha: process.env.DOCS_TOOLING_SHARED_MASTER_SHA, devBaselineSha: process.env.DOCS_TOOLING_SHARED_DEV_SHA, group: sharedLaneGroup})
                        if (sharedHandoff.continuation) require('./sharedPagePublication').authenticateContinuation(process.cwd(), sharedHandoff,
                            readSnapshot(opts.snapshotCandidatePath || `packages/docs-tooling/src/lark/meta/reports/${sharedLaneGroup}-source-snapshot-candidate.json`))
                        scraper.routingContext = sharedHandoff.routing
                        scraper.records = structuredClone(sharedHandoff.bundle.preparation.records)
                    } else if (opts.localizedBundle) {
                        if (!opts.offline || !opts.skipSourceDown || !isLocalizedGuidesLane) throw new Error('Localized bundle requires Chinese offline localized sources')
                        localizedHandoff = require('./localizedPageBundle').loadBundle(opts.localizedBundle, {
                            masterSha: process.env.DOCS_TOOLING_SHARED_MASTER_SHA,
                            devBaselineSha: process.env.DOCS_TOOLING_SHARED_DEV_SHA,
                        })
                    } else if (isStandaloneCanonicalAudit && sharedLaneGroup
                        && process.env.DOCS_TOOLING_SHARED_MASTER_SHA && process.env.DOCS_TOOLING_SHARED_DEV_SHA
                        && fs.existsSync(`${generatedSharedRoot}/bundle.json`)) {
                        // Reuse the authenticated post-generation bundle instead of repeating a
                        // full Base scan and shared-source preparation only to discard its routing.
                        sharedHandoff = require('./sharedPageBundle').loadBundle(generatedSharedRoot, {
                            masterSha: process.env.DOCS_TOOLING_SHARED_MASTER_SHA,
                            devBaselineSha: process.env.DOCS_TOOLING_SHARED_DEV_SHA,
                            group: sharedLaneGroup,
                        })
                        scraper.routingContext = sharedHandoff.routing
                        scraper.records = structuredClone(sharedHandoff.bundle.preparation.records)
                    }
                    if (opts.cloudBundle) {
                        if (!opts.offline || !opts.skipSourceDown || sharedLaneGroup !== 'guides') throw new Error('Cloud bundle requires English offline Guides sources')
                        cloudHandoff = require('./cloudPageBundle').loadBundle(opts.cloudBundle, {
                            masterSha: process.env.DOCS_TOOLING_SHARED_MASTER_SHA,
                            devBaselineSha: process.env.DOCS_TOOLING_SHARED_DEV_SHA,
                        })
                    } else if (isStandaloneCanonicalAudit && sharedLaneGroup === 'guides'
                        && process.env.DOCS_TOOLING_SHARED_MASTER_SHA && process.env.DOCS_TOOLING_SHARED_DEV_SHA
                        && fs.existsSync(`${generatedCloudRoot}/bundle.json`)) {
                        cloudHandoff = require('./cloudPageBundle').loadBundle(generatedCloudRoot, {
                            masterSha: process.env.DOCS_TOOLING_SHARED_MASTER_SHA,
                            devBaselineSha: process.env.DOCS_TOOLING_SHARED_DEV_SHA,
                        })
                    }
                    // Source-job ownership is bound before metadata/body fetch or cache planning.
                    if (!sharedHandoff && sharedLaneGroup
                        && process.env.DOCS_TOOLING_SHARED_BASELINE && process.env.DOCS_TOOLING_SHARED_MASTER_SHA) {
                        await require('./sharedPageFetch').initializeSharedScraper(scraper, {
                            site: 'en', group: sharedLaneGroup, sourceDir: docSourceDir, repositoryRoot: process.cwd(), baselineRoot: process.env.DOCS_TOOLING_SHARED_BASELINE,
                            masterCommit: process.env.DOCS_TOOLING_SHARED_MASTER_SHA, devCommit: process.env.DOCS_TOOLING_SHARED_DEV_SHA,
                            requireCompleteScan: !opts.requestedBaselineSha && scraper.use_all_base_tables,
                            output: process.env.DOCS_TOOLING_SHARED_PREPARATION,
                        })
                    }
                    let activeSharedState = null
                    let activeSharedOutputPaths = []
                    if (sharedLaneGroup) {
                        const sharedRouting = require('./sharedPageRouting')
                        const activeRoot = process.env.DOCS_TOOLING_SHARED_BASELINE || process.cwd()
                        activeSharedState = sharedHandoff?.bundle?.effective_active
                            || sharedHandoff?.bundle?.baseline_active
                            || sharedRouting.readActiveState(activeRoot, sharedLaneGroup)
                            || null
                        if (activeSharedState?.pages?.length) {
                            scraper.activeSharedState = activeSharedState
                            const pathSet = new Set(sharedRouting.readActiveOutputPaths(activeRoot, activeSharedState, sharedLaneGroup))
                            for (const outcome of sharedHandoff?.bundle?.outcomes || []) {
                                for (const output of outcome.outputs || outcome.baseline?.outputs || []) {
                                    if (output?.path) pathSet.add(output.path)
                                }
                            }
                            activeSharedOutputPaths = [...pathSet].sort()
                        }
                    }
                    if (!localizedHandoff && isLocalizedGuidesLane
                        && process.env.DOCS_TOOLING_SHARED_BASELINE && process.env.DOCS_TOOLING_SHARED_MASTER_SHA) {
                        let postGenerateActive
                        if (isStandaloneCanonicalAudit && fs.existsSync(`${generatedLocalizedRoot}/bundle.json`)) {
                            localizedHandoff = require('./localizedPageBundle').loadBundle(generatedLocalizedRoot, {
                                masterSha: process.env.DOCS_TOOLING_SHARED_MASTER_SHA,
                                devBaselineSha: process.env.DOCS_TOOLING_SHARED_DEV_SHA,
                            })
                            postGenerateActive = localizedHandoff.bundle.effective_active
                        }
                        await require('./localizedPageRouting').initializeLocalizedScraper(scraper, {
                            site: 'zh-CN',
                            repositoryRoot: process.cwd(),
                            baselineRoot: process.env.DOCS_TOOLING_SHARED_BASELINE,
                            masterCommit: process.env.DOCS_TOOLING_SHARED_MASTER_SHA,
                            devCommit: process.env.DOCS_TOOLING_SHARED_DEV_SHA,
                            snapshotPath: opts.snapshotPath,
                            ...(postGenerateActive !== undefined ? { active: postGenerateActive } : {}),
                            requireCompleteScan: !opts.requestedBaselineSha && scraper.use_all_base_tables,
                        })
                    }

                    
                    if (!fs.existsSync(docSourceDir)) {
                        fs.mkdirSync(docSourceDir, { recursive: true })
                    }

                    // The separate post-generation audit must use the authenticated run outcomes,
                    // including aliases recovered after source-cache restoration.
                    if (!sharedHandoff && opts.auditCanonicalLinks && sharedLaneGroup
                        && process.env.DOCS_TOOLING_SHARED_MASTER_SHA && process.env.DOCS_TOOLING_SHARED_DEV_SHA
                        && fs.existsSync(`${generatedSharedRoot}/bundle.json`)) {
                        scraper.routingContext = require('./sharedPageBundle').loadBundle(generatedSharedRoot, {
                            masterSha: process.env.DOCS_TOOLING_SHARED_MASTER_SHA,
                            devBaselineSha: process.env.DOCS_TOOLING_SHARED_DEV_SHA,
                            group: sharedLaneGroup,
                        }).routing
                    }

                    // The report is per-site: en and zh fetch lanes share the manual name, so an
                    // unqualified path would let the lanes overwrite each other's evidence.
                    const contentLinkReportSite = path.basename(docSourceDir) === 'guides-zh-CN' ? 'zh-CN' : 'en'
                    const contentLinkReportPath = `./packages/docs-tooling/src/lark/meta/reports/${manualName}-${contentLinkReportSite}-broken-content-links.json`
                    const shouldAutoValidateContentLinks = () => sourceType === 'wiki' && base.endsWith(':*')
                    const validateContentLinks = async ({ force=false, fresh=false } = {}) => {
                        if (opts.skipLinkValidation) return null
                        if (!force && !shouldAutoValidateContentLinks()) return null
                        const validationScraper = fresh ? new docScraper(root, base, sourceType, docSourceDir) : scraper
                        validationScraper.routingContext = scraper.routingContext
                        return validationScraper.validate_content_links({
                            reportPath: contentLinkReportPath,
                            failOnBroken: !!opts.failOnBrokenContentLinks,
                        })
                    }

                    const auditCanonicalLinks = async ({ fresh=false, sourceTokens=null, failOnBroken=!!opts.failOnBrokenCanonicalLinks } = {}) => {
                        if (!opts.auditCanonicalLinks && !opts.failOnBrokenCanonicalLinks) return null
                        const auditScraper = fresh ? new docScraper(root, base, sourceType, docSourceDir) : scraper
                        if (!auditScraper.records) {
                            await auditScraper.__base()
                        }
                        const prefix = opts.canonicalLinkReportPrefix ||
                            `./packages/docs-tooling/src/lark/meta/reports/${manualName}-canonical-link-audit`
                        const { report, paths } = runCanonicalLinkAudit({
                            manualName,
                            docSourceDir,
                            records: auditScraper.records,
                            routingContext: scraper.routingContext,
                            target: opts.pubTarget || null,
                            outputPrefix: prefix,
                            failOnBroken,
                            sourceTokens,
                        })
                        console.log(`[canonical-links] Report written to ${paths.markdownPath}`)
                        return report
                    }

                    const fullSourceFetch = async () => {
                        resetSourceDirectory(docSourceDir)
                        await scraper.fetch(true)
                        if (fallbackSourceDir !== undefined) {
                            utils.fetch_fallback_sources(docSourceDir, fallbackSourceDir, sourceType, root)
                        }
                    }

                    let currentNodeMetadataByToken = new Map()

                    const planIncrementalSourceFetch = async ({ sourceCacheIsFresh = false } = {}) => {
                        if (!scraper.records) {
                            await scraper.__base({ progressLabel: '[incremental-fetch] Base scan' })
                        }
                        const snapshotEnv = opts.buildEnv || 'local'
                        const snapshotPath = opts.snapshotPath ||
                            path.join('.', 'packages', 'docs-tooling', 'src', 'lark', 'meta', 'snapshots', `${manualName}-${snapshotEnv}-last-success.json`)
                        currentNodeMetadataByToken = sourceType === 'wiki'
                            ? await scraper.fetch_wiki_node_metadata(scraper.records, {
                                progressLabel: '[incremental-fetch] Wiki metadata',
                            })
                            : new Map()
                        const previousSnapshot = readSnapshot(snapshotPath)
                        const receiptDiagnostics = []
                        const sharedReceiptsByRecordId = sharedReceiptsForPlanning({ sourceDirName: path.basename(docSourceDir), snapshot: previousSnapshot, diagnostics: receiptDiagnostics, group: sharedLaneGroup ?? undefined })
                        if (sharedReceiptsByRecordId.size === 0 && (previousSnapshot?.records || []).some(record => record.source_kind === 'shared-page')) {
                            console.warn(`[incremental-fetch] Shared publication receipts are unavailable in this workspace; shared records will count as missing sources (${receiptDiagnostics.join('; ')}).`)
                        }
                        const localizedReceiptDiagnostics = []
                        const localizedReceiptsByPageUrl = isLocalizedGuidesLane
                            ? require('./localizedPageRouting').localizedReceiptsForPlanning({
                                workspace: process.cwd(),
                                baselineRoot: process.env.DOCS_TOOLING_SHARED_BASELINE || null,
                                sourceDirName: path.basename(docSourceDir),
                                snapshot: previousSnapshot,
                                diagnostics: localizedReceiptDiagnostics,
                            })
                            : new Map()
                        if (localizedReceiptsByPageUrl.size === 0 && (previousSnapshot?.records || []).some(record => record.source_kind === 'localized-page')) {
                            console.warn(`[incremental-fetch] Localized publication receipts are unavailable in this workspace; localized records will count as missing sources (${localizedReceiptDiagnostics.join('; ')}).`)
                        }
                        const cloudReceiptDiagnostics = []
                        const cloudReceiptsByPageUrl = sharedLaneGroup === 'guides'
                            ? (() => {
                                const byUrl = new Map()
                                try {
                                    const { readCloudActiveState, readCloudReceipt } = loadTypeScript(path.resolve(__dirname, '../cloud-docs/adapters/handoff/routing.ts'))
                                    const activeCloud = readCloudActiveState(process.env.DOCS_TOOLING_SHARED_BASELINE || process.cwd())
                                    for (const entry of activeCloud?.pages || []) {
                                        byUrl.set(entry.page_url, readCloudReceipt(process.env.DOCS_TOOLING_SHARED_BASELINE || process.cwd(), entry.page))
                                    }
                                } catch (error) {
                                    cloudReceiptDiagnostics.push(error.message)
                                }
                                return byUrl
                            })()
                            : new Map()
                        if (cloudReceiptsByPageUrl.size === 0 && (previousSnapshot?.records || []).some(record => record.source_kind === 'cloud-page')) {
                            console.warn(`[incremental-fetch] Cloud publication receipts are unavailable in this workspace; cloud records will count as missing sources (${cloudReceiptDiagnostics.join('; ')}).`)
                        }
                        const sourceCompleteness = previousSnapshot && !sourceCacheIsFresh ? validateSourceCompleteness({
                            manual: manualName,
                            buildEnv: snapshotEnv,
                            rootToken: root,
                            sourceDir: docSourceDir,
                            snapshot: previousSnapshot,
                            sharedReceiptsByRecordId,
                            localizedReceiptsByPageUrl,
                            cloudReceiptsByPageUrl,
                        }) : null
                        if (sourceCompleteness && !sourceCompleteness.complete) {
                            console.warn(`[incremental-fetch] Source cache incomplete (${sourceCompleteness.validCanonicalSources}/${sourceCompleteness.expectedCanonicalSources}); selecting full fetch.`)
                        }
                        const plan = planIncrementalFetch({
                            manualName,
                            docSourceDir,
                            records: scraper.records,
                            routingContext: scraper.routingContext,
                            previousSnapshot,
                            buildEnv: snapshotEnv,
                            maxReferenceDepth: Number(opts.incrementalMaxReferenceDepth || 1),
                            forceFull: !!opts.forceFullFetch,
                            currentNodeMetadataByToken,
                            sourceCompleteness,
                        })
                        plan.source_scope = sourceCacheIsFresh || plan.mode === 'full' ? 'full' : 'partial'
                        const planReportSite = path.basename(docSourceDir) === 'guides-zh-CN' ? 'zh-CN' : 'en'
                        const prefix = path.join('.', 'packages', 'docs-tooling', 'src', 'lark', 'meta', 'reports', `${manualName}-${planReportSite}-incremental-fetch-plan`)
                        const paths = writeIncrementalFetchPlanReports(plan, prefix)
                        console.log(`[incremental-fetch] Plan written to ${paths.markdownPath}`)
                        return plan
                    }

                    const requestedPlanOutputPrefix = () => opts.requestedPlanPrefix ||
                        path.join('.', 'packages', 'docs-tooling', 'src', 'lark', 'meta', 'reports', `${manualName}-requested-fetch-plan`)

                    const planFreshRequestedState = async ({ requestedTokens, fetchedTokens, baselineCompleteness: validatedBaseline }) => {
                        if (!scraper.records) {
                            await scraper.__base({ progressLabel: '[requested-fetch] Base scan' })
                        }
                        const snapshotEnv = opts.buildEnv || 'local'
                        if (currentNodeMetadataByToken.size === 0) {
                            currentNodeMetadataByToken = await scraper.fetch_wiki_node_metadata(scraper.records, {
                                progressLabel: '[requested-fetch] Wiki metadata',
                            })
                        }
                        const previousSnapshot = readSnapshot(opts.snapshotPath ||
                            path.join('.', 'packages', 'docs-tooling', 'src', 'lark', 'meta', 'snapshots', `${manualName}-${snapshotEnv}-last-success.json`))
                        const baselineCompleteness = validatedBaseline || (previousSnapshot
                            ? validateSourceCompleteness({
                                manual: manualName,
                                buildEnv: snapshotEnv,
                                rootToken: root,
                                sourceDir: docSourceDir,
                                snapshot: previousSnapshot,
                                sharedReceiptsByRecordId: requestedSharedBaseline?.evidence.receipts,
                            })
                            : null)
                        if (!previousSnapshot) {
                            throw new RequestedFetchError('REQUESTED_BASELINE_UNTRUSTED', 'Requested planning requires a trusted baseline snapshot; none was found.')
                        }
                        if (!baselineCompleteness.complete) {
                            throw new RequestedFetchError(
                                'REQUESTED_BASELINE_UNTRUSTED',
                                `Baseline source cache is incomplete (${baselineCompleteness.validCanonicalSources}/${baselineCompleteness.expectedCanonicalSources} canonical sources valid); requested planning must not fall back to a full fetch.`,
                                {
                                    identity_errors: baselineCompleteness.identityErrors,
                                    missing_files: baselineCompleteness.missingFiles.slice(0, 10),
                                    hash_mismatches: baselineCompleteness.hashMismatches.slice(0, 10),
                                },
                            )
                        }
                        assertTrustedRequestedBaseline(previousSnapshot)
                        const sourceByToken = sourceFilesByToken(docSourceDir)
                        const canonicalRecords = canonicalRecordsFrom(scraper.records, { guidesPublishableOnly: true, routingContext: scraper.routingContext })
                        const canonicalTokens = canonicalTokenSet(canonicalRecords, sourceByToken)
                        const { linkedTokens } = expandRequestedClosure({
                            requestedTokens,
                            sourceByToken,
                            previousSnapshot,
                            canonicalTokens,
                            routingContext: scraper.routingContext,
                            refreshedTokens: new Set(fetchedTokens),
                            maxReferenceDepth: Number(opts.incrementalMaxReferenceDepth || 1),
                            reasonsByToken: {},
                        })
                        return planRequestedGuidesFetch({
                            site: path.basename(docSourceDir) === 'guides-zh-CN' ? 'zh-CN' : 'en',
                            buildEnv: snapshotEnv,
                            docSourceDir,
                            records: scraper.records,
                            routingContext: scraper.routingContext,
                            previousSnapshot,
                            currentNodeMetadataByToken,
                            requestedTokens,
                            selectionEntries: [],
                            selectionInputSha256: null,
                            refreshedTokens: [...new Set([...requestedTokens, ...linkedTokens])],
                            sourceByToken,
                            maxReferenceDepth: Number(opts.incrementalMaxReferenceDepth || 1),
                            snapshotCommitSha: opts.requestedBaselineSha || null,
                            sourceCacheIdentity: opts.requestedSourceCacheIdentity || null,
                        })
                    }

                    const produceRequestedArtifactFetch = async () => {
                        const site = path.basename(docSourceDir) === 'guides-zh-CN' ? 'zh-CN' : 'en'
                        const prefix = requestedPlanOutputPrefix()
                        try {
                            const consumedPlan = JSON.parse(fs.readFileSync(opts.requestedPlan, 'utf8'))
                            const snapshotEnv = opts.buildEnv || 'local'
                            const baselineSnapshot = readSnapshot(opts.snapshotPath ||
                                path.join('.', 'packages', 'docs-tooling', 'src', 'lark', 'meta', 'snapshots', `${manualName}-${snapshotEnv}-last-success.json`))
                            validateRequestedPlanForArtifact(consumedPlan, {
                                site,
                                baselineSnapshot,
                                expectedBaselineSha: opts.requestedBaselineSha || null,
                            })

                            const baselineCompleteness = validateSourceCompleteness({manual: manualName, buildEnv: snapshotEnv, rootToken: root,
                                sourceDir: docSourceDir, snapshot: baselineSnapshot, sharedReceiptsByRecordId: requestedSharedBaseline?.evidence.receipts})
                            if (!baselineCompleteness.complete) throw new RequestedFetchError('REQUESTED_BASELINE_UNTRUSTED', 'Requested baseline sources failed authentication before refresh.')
                            const fetchedTokens = new Set()
                            await scraper.fetch_source_tokens(consumedPlan.requested_tokens)
                            consumedPlan.requested_tokens.forEach(token => fetchedTokens.add(token))

                            const freshPlan = await planFreshRequestedState({
                                requestedTokens: consumedPlan.requested_tokens,
                                fetchedTokens,
                                baselineCompleteness,
                            })
                            compareRequestedPlans({ consumed: consumedPlan, fresh: freshPlan })
                            fs.writeFileSync(`${prefix}-revalidation.json`, `${JSON.stringify({
                                schema_version: 1,
                                generated_at: new Date().toISOString(),
                                site,
                                consumed_plan_sha256: consumedPlan.plan_sha256,
                                fresh_plan_sha256: freshPlan.plan_sha256,
                                affected_tables: freshPlan.affected_tables,
                            }, null, 2)}\n`)

                            const remaining = freshPlan.expanded_tokens.filter(token => !fetchedTokens.has(token))
                            if (remaining.length > 0) {
                                await scraper.fetch_source_tokens(remaining)
                                remaining.forEach(token => fetchedTokens.add(token))
                            }

                            const { candidate, receipt } = mergeRequestedSnapshot({
                                site,
                                buildEnv: snapshotEnv,
                                docSourceDir,
                                rootToken: root,
                                baseAppToken: scraper.base_app_token,
                                records: scraper.records,
                                routingContext: scraper.routingContext,
                                nodeMetadataByToken: currentNodeMetadataByToken,
                                previousSnapshot: baselineSnapshot,
                                plan: consumedPlan,
                                baselineCommitSha: opts.requestedBaselineSha || null,
                                sharedReceiptsByRecordId: requestedSharedBaseline?.evidence.receipts,
                            })
                            if (requestedSharedBaseline) require('./sharedPagePublication').writeContinuation({workspace: process.cwd(),
                                baseline: requestedSharedBaseline, records: scraper.records, candidate,
                                masterCommit: require('./sharedPageFetch').git(process.cwd(), ['rev-parse', 'HEAD']).toString().trim()})
                            writeSnapshot(opts.snapshotCandidatePath, candidate)
                            fs.mkdirSync(path.dirname(`${prefix}-state-merge.json`), { recursive: true })
                            fs.writeFileSync(`${prefix}-state-merge.json`, `${JSON.stringify(receipt, null, 2)}\n`)
                            console.log(`[requested-fetch] Merged candidate written to ${opts.snapshotCandidatePath} (inherited ${receipt.merge.inherited_records}, replaced ${receipt.merge.replaced_records}, added ${receipt.merge.added_records}, removed ${receipt.merge.removed_records})`)
                            console.log(`[requested-fetch] State-merge receipt written to ${prefix}-state-merge.json (${receipt.receipt_sha256})`)
                            return { candidate, receipt }
                        } catch (error) {
                            if (error instanceof RequestedFetchError) {
                                writeRequestedFetchErrorReports({ error, outputPrefix: prefix, site })
                            }
                            throw error
                        }
                    }

                    const planRequestedSourceFetch = async () => {
                        const site = path.basename(docSourceDir) === 'guides-zh-CN' ? 'zh-CN' : 'en'
                        const prefix = requestedPlanOutputPrefix()
                        try {
                            const selectionInput = JSON.parse(fs.readFileSync(opts.requestedSelection, 'utf8'))
                            const selectionInputSha256 = crypto.createHash('sha256').update(fs.readFileSync(opts.requestedSelection)).digest('hex')
                            if (Number(selectionInput.schema_version || 0) !== 1 || !Array.isArray(selectionInput.selectors) || selectionInput.selectors.length === 0) {
                                throw new RequestedFetchError('INVALID_REQUEST_SELECTOR', `Requested selection input must contain schema_version 1 and a non-empty selectors array: ${opts.requestedSelection}`)
                            }
                            if (selectionInput.site !== 'both' && selectionInput.site !== site) {
                                throw new RequestedFetchError('REQUEST_SITE_MISMATCH', `Requested selection input targets site ${selectionInput.site} but this run resolves ${site}.`, { selection_site: selectionInput.site, site })
                            }
                            const observation = { scan_started_at: new Date().toISOString() }
                            if (!scraper.records) {
                                await scraper.__base({ progressLabel: '[requested-fetch] Base scan' })
                            }
                            const snapshotEnv = opts.buildEnv || 'local'
                            const snapshotPath = opts.snapshotPath ||
                                path.join('.', 'packages', 'docs-tooling', 'src', 'lark', 'meta', 'snapshots', `${manualName}-${snapshotEnv}-last-success.json`)
                            currentNodeMetadataByToken = await scraper.fetch_wiki_node_metadata(scraper.records, {
                                progressLabel: '[requested-fetch] Wiki metadata',
                            })
                            observation.scan_completed_at = new Date().toISOString()
                            const previousSnapshot = readSnapshot(snapshotPath)
                            const baselineCompleteness = previousSnapshot
                                ? validateSourceCompleteness({
                                    manual: manualName,
                                    buildEnv: snapshotEnv,
                                    rootToken: root,
                                    sourceDir: docSourceDir,
                                    snapshot: previousSnapshot,
                                    sharedReceiptsByRecordId: requestedSharedBaseline?.evidence.receipts,
                                })
                                : null
                            if (!previousSnapshot) {
                                throw new RequestedFetchError('REQUESTED_BASELINE_UNTRUSTED', `Requested planning requires a trusted baseline snapshot; none was found at ${snapshotPath}.`)
                            }
                            if (!baselineCompleteness.complete) {
                                throw new RequestedFetchError(
                                    'REQUESTED_BASELINE_UNTRUSTED',
                                    `Baseline source cache is incomplete (${baselineCompleteness.validCanonicalSources}/${baselineCompleteness.expectedCanonicalSources} canonical sources valid); requested planning must not fall back to a full fetch.`,
                                    {
                                        identity_errors: baselineCompleteness.identityErrors,
                                        missing_files: baselineCompleteness.missingFiles.slice(0, 10),
                                        hash_mismatches: baselineCompleteness.hashMismatches.slice(0, 10),
                                    },
                                )
                            }
                            assertTrustedRequestedBaseline(previousSnapshot)

                            const resolution = resolveRequestedSelectors({
                                selectors: selectionInput.selectors,
                                records: scraper.records,
                                routingContext: scraper.routingContext,
                                previousSnapshot,
                                site,
                            })
                            throwRequestedResolutionErrors(resolution.errors)
                            const requestedTokens = resolution.requestedTokens

                            await scraper.fetch_source_tokens(requestedTokens)
                            let sourceByToken = sourceFilesByToken(docSourceDir)
                            const canonicalRecords = canonicalRecordsFrom(scraper.records, { guidesPublishableOnly: true, routingContext: scraper.routingContext })
                            const canonicalTokens = canonicalTokenSet(canonicalRecords, sourceByToken)
                            const { linkedTokens } = expandRequestedClosure({
                                requestedTokens,
                                sourceByToken,
                                previousSnapshot,
                                canonicalTokens,
                                routingContext: scraper.routingContext,
                                refreshedTokens: new Set(requestedTokens),
                                maxReferenceDepth: Number(opts.incrementalMaxReferenceDepth || 1),
                                reasonsByToken: {},
                            })
                            if (linkedTokens.length > 0) {
                                await scraper.fetch_source_tokens(linkedTokens)
                            }

                            const refreshedTokens = [...new Set([...requestedTokens, ...linkedTokens])]
                            sourceByToken = sourceFilesByToken(docSourceDir)
                            const plan = planRequestedGuidesFetch({
                                site,
                                buildEnv: snapshotEnv,
                                docSourceDir,
                                records: scraper.records,
                                routingContext: scraper.routingContext,
                                previousSnapshot,
                                currentNodeMetadataByToken,
                                requestedTokens,
                                selectionEntries: resolution.entries,
                                selectionInputSha256,
                                refreshedTokens,
                                sourceByToken,
                                maxReferenceDepth: Number(opts.incrementalMaxReferenceDepth || 1),
                                snapshotCommitSha: opts.requestedBaselineSha || null,
                                sourceCacheIdentity: opts.requestedSourceCacheIdentity || null,
                                observation,
                            })

                            const closureTokens = new Set(refreshedTokens)
                            const closureRecords = canonicalRecords
                                .filter(record => closureTokens.has(record.doc_token))
                                .map(record => ({ record_id: record.record_id, fields: { Docs: { link: record.doc_link }, Progress: 'published' } }))
                            if (closureRecords.length > 0) {
                                const revalidated = await scraper.fetch_wiki_node_metadata(closureRecords, {
                                    progressLabel: '[requested-fetch] Closure revalidation',
                                })
                                for (const [token, metadata] of revalidated) {
                                    const initial = currentNodeMetadataByToken.get(token)
                                    if (!initial || initial.fetch_error || metadata.fetch_error) continue
                                    if (initial.revision_id !== metadata.revision_id || initial.obj_edit_time !== metadata.obj_edit_time) {
                                        currentNodeMetadataByToken.set(token, metadata)
                                        plan.warnings.push(`Wiki identity for closure token ${token} changed during planning; the refreshed closure source is authoritative.`)
                                    }
                                }
                                plan.warnings.sort()
                            }

                            const paths = writeRequestedFetchPlanReports({
                                plan,
                                selectionReceipt: {
                                    selection_input_sha256: selectionInputSha256,
                                    selectors: resolution.entries,
                                    errors: [],
                                },
                                outputPrefix: prefix,
                            })
                            console.log(`[requested-fetch] Plan written to ${paths.markdownPath} (conclusion: ${plan.scope_conflicts.length > 0 ? 'blocked' : 'clean'})`)
                            return { plan, paths }
                        } catch (error) {
                            if (error instanceof RequestedFetchError) {
                                writeRequestedFetchErrorReports({ error, outputPrefix: prefix, site })
                            }
                            throw error
                        }
                    }

                    const readRecentIncrementalPlanForSkippedSources = () => {
                        if (!shouldReuseRecentIncrementalPlan({
                            skipSourceDown: opts.skipSourceDown,
                            incrementalRender: opts.incrementalRender,
                            capability: manual.incrementalRenderCapability,
                        })) return null
                        const reportSite = path.basename(docSourceDir) === 'guides-zh-CN' ? 'zh-CN' : 'en'
                        const reportPath = path.join('.', 'packages', 'docs-tooling', 'src', 'lark', 'meta', 'reports', `${manualName}-${reportSite}-incremental-fetch-plan.json`)
                        if (!fs.existsSync(reportPath)) return null
                        let plan
                        try {
                            plan = JSON.parse(fs.readFileSync(reportPath, 'utf8'))
                        } catch (e) {
                            console.warn(`[incremental-fetch] Cannot reuse incremental plan ${reportPath}: ${e.message}`)
                            return null
                        }
                        if (plan.manual !== manualName || plan.mode !== 'incremental') return null
                        const planSourceDir = path.resolve(plan.source_dir || '')
                        if (planSourceDir !== path.resolve(docSourceDir)) return null
                        const expectedBuildEnv = opts.buildEnv || process.env.DOCS_BUILD_ENV || 'local'
                        if ((plan.build_env || null) !== (expectedBuildEnv || null)) return null
                        const generatedAt = Date.parse(plan.generated_at || '')
                        const maxPlanAgeMs = 6 * 60 * 60 * 1000
                        if (!Number.isFinite(generatedAt) || Date.now() - generatedAt > maxPlanAgeMs) return null
                        console.log(`[incremental-fetch] Reusing recent incremental plan for skipped sources: ${reportPath}`)
                        return plan
                    }

                    const fetchSources = async () => {
                        if (opts.incremental || opts.incrementalPlanOnly) {
                            if (sourceType === 'wiki' && base.endsWith(':*')) {
                                const plan = await planIncrementalSourceFetch()
                                if (opts.incrementalPlanOnly) return plan
                                if (plan.mode === 'incremental') {
                                    await scraper.fetch_source_tokens(plan.expanded_tokens)
                                    if (fallbackSourceDir !== undefined) {
                                        utils.fetch_fallback_sources(docSourceDir, fallbackSourceDir, sourceType, root)
                                    }
                                    return plan
                                }
                            } else if (sourceType === 'drive') {
                                console.log('[incremental-fetch] Refreshing complete Drive source cache before planning the render delta.')
                                await fullSourceFetch()
                                return planIncrementalSourceFetch({ sourceCacheIsFresh: true })
                            } else {
                                console.warn('[incremental-fetch] Incremental planning is unsupported for this manual; selecting full fetch and render.')
                                if (opts.incrementalPlanOnly) return null
                            }
                        }
                        await fullSourceFetch()
                        return null
                    }

                    const hasFullSourceContent = (plan) => !plan || plan.mode !== 'incremental' || plan.source_scope === 'full'

                    const maybeValidateContentLinks = async ({ plan=null, force=false } = {}) => {
                        if (!hasFullSourceContent(plan)) {
                            console.log('[incremental-fetch] Skipping full content link validation because only incremental sources were fetched.')
                            return null
                        }
                        return validateContentLinks({ force })
                    }

                    const maybeAuditCanonicalLinks = async ({ plan=null } = {}) => {
                        if (!hasFullSourceContent(plan)) {
                            const request = canonicalAuditRequestForPlan(plan)
                            if (request.reason === 'zero-change-full-audit') {
                                console.log('[incremental-fetch] No sources changed; running a full canonical link audit in report-only mode.')
                            } else {
                                console.log(`[incremental-fetch] Running canonical link audit for ${request.sourceTokens.length} incremental source(s) in report-only mode.`)
                            }
                            return auditCanonicalLinks({ sourceTokens: request.sourceTokens, failOnBroken: false })
                        }
                        return auditCanonicalLinks()
                    }

                    const writeSourceSnapshotCandidate = () => {
                        if (!opts.snapshotCandidatePath) return
                        if (!opts.sourceOnly || !opts.incremental) {
                            throw new Error('--snapshotCandidatePath requires --sourceOnly and --incremental')
                        }
                        const candidate = createSourceSnapshot({
                            manualName,
                            targetsBuilt: [],
                            buildEnv: opts.buildEnv || 'local',
                            sourceBranch: null,
                            publishUrl: null,
                            linkCheckRemote: 'https://docs.zilliz.com',
                            docSourceDir,
                            baseAppToken: scraper.base_app_token,
                            records: scraper.routingContext && process.env.DOCS_TOOLING_GUIDES_STAGE === 'source'
                                ? scraper.records.filter(record => !scraper.routingContext.errors.some(error => error.record_id === record.record_id))
                                : scraper.records,
                            routingContext: scraper.routingContext,
                            nodeMetadataByToken: currentNodeMetadataByToken,
                        })
                        validateCandidateSnapshot(candidate, {
                            manual: manualName,
                            buildEnv: opts.buildEnv || 'local',
                            sourceDir: docSourceDir,
                            baseAppToken: scraper.base_app_token,
                        })
                        assertSourceCompleteness({
                            manual: manualName,
                            buildEnv: opts.buildEnv || 'local',
                            rootToken: root,
                            sourceDir: docSourceDir,
                            snapshot: scraper.routingContext && process.env.DOCS_TOOLING_GUIDES_STAGE === 'source'
                                ? (require('./localizedPageRouting').isLocalizedRoutingContext(scraper.routingContext)
                                    ? require('./localizedPageRouting').pendingLocalizedSourceSnapshot(candidate, scraper.routingContext)
                                    : require('./sharedPageFetch').pendingSourceSnapshot(candidate, scraper.routingContext))
                                : candidate,
                        })
                        writeSnapshot(opts.snapshotCandidatePath, candidate)
                        console.log(`[snapshot] Candidate written to ${opts.snapshotCandidatePath}`)
                    }

                    if (opts.guidesBasePreflight) {
                        if (manualName !== 'guides' || sourceType !== 'wiki' || !base.endsWith(':*')) throw new Error('--guidesBasePreflight requires the Guides Base manual')
                        await scraper.__base({ progressLabel: '[guides-preflight]' })
                        const result = validateGuidesBasePreflight({
                            site: path.basename(docSourceDir) === 'guides-zh-CN' ? 'zh-CN' : 'en',
                            tables: scraper.base_tables,
                            records: scraper.records,
                            routingContext: scraper.routingContext,
                        })
                        console.log(`[guides-preflight] Validated ${result.tables} table(s) and ${result.records} navigation record(s).`)
                        return
                    }

                    if (opts.requestedSelection) {
                        await planRequestedSourceFetch()
                        return
                    }

                    if (opts.requestedPlan) {
                        await produceRequestedArtifactFetch()
                        return
                    }

                    const injectedDocFilesToPreserve = (targetConfig) => {
                        const effectiveOverridePath = targetConfig.overridePath ?? overridePath
                        if (!effectiveOverridePath || !fs.existsSync(effectiveOverridePath)) return []
                        let overrides
                        try {
                            overrides = JSON.parse(fs.readFileSync(effectiveOverridePath, 'utf8'))
                        } catch (e) {
                            console.warn(`[fetch-lark-docs] Cannot read sidebar override file ${effectiveOverridePath}: ${e.message}`)
                            return []
                        }
                        const root = contentRoot || targetConfig.outputDir.split('/')[0]
                        return (overrides.inject || [])
                            .map(injection => injection.item)
                            .filter(item => item?.type === 'doc' && item.id)
                            .map(item => path.join(root, `${item.id}.md`))
                            .filter(file => file.startsWith(`${targetConfig.outputDir}/`) && fs.existsSync(file))
                    }

                    if (opts.validateLinks && !opts.sidebarOnly && opts.pubTarget === undefined && !opts.sourceOnly && opts.docToken === undefined) {
                        await validateContentLinks({ force: true })
                        return
                    }

                    if (opts.incrementalPlanOnly && !opts.sidebarOnly && opts.pubTarget === undefined && !opts.sourceOnly && opts.docToken === undefined) {
                        await planIncrementalSourceFetch()
                        return
                    }

                    if ((opts.auditCanonicalLinks || opts.failOnBrokenCanonicalLinks) && !opts.sidebarOnly && opts.pubTarget === undefined && !opts.sourceOnly && opts.docToken === undefined) {
                        await auditCanonicalLinks()
                        return
                    }

                    // Sidebar-only mode: regenerate sidebar from existing sources without re-fetching
                    if (opts.sidebarOnly) {
                        if (opts.sidebarTargets !== undefined) {
                            if (opts.validateLinks) {
                                await validateContentLinks({ force: true })
                            }
                            await auditCanonicalLinks()
                            const mediaResolver = createOfflineMediaResolver({
                                manifestPath: opts.mediaManifest,
                                imageBedUrl: process.env.IMAGE_BED_URL || 'https://zdoc-images.s3.us-west-2.amazonaws.com',
                            })
                            const sourceIndex = LarkSourceIndex.load(docSourceDir)
                            await generateSidebarTargets({
                                manualName,
                                manual,
                                targetNames: sidebarTargetNames,
                                sourceIndex,
                                sidebarOnly: true,
                                skipSourceDown: true,
                                offline: true,
                                mediaManifest: opts.mediaManifest,
                                skipSidebar: false,
                                pubTarget: null,
                                incrementalPlanOnly: false,
                                linkShim: opts.linkShim,
                                mediaResolver,
                                writerFactory: (...args) => {
                                    const writer = new docWriter(...args)
                                    if (sharedHandoff) writer.sharedBundle = sharedHandoff
                                    if (cloudHandoff) { writer.cloudBundle = cloudHandoff; writer.cloudWorkspace = process.cwd() }
                                    if (localizedHandoff) { writer.localizedBundle = localizedHandoff; writer.localizedWorkspace = process.cwd() }
                                    return writer
                                },
                                writeSidebarPair: async outputs => {
                                    writeSidebarPairTransactional({ outputs })
                                    for (const output of outputs) console.log(`Sidebar written to ${output.sidebarPath}`)
                                },
                            })
                            return
                        }
                        if (opts.validateLinks) {
                            await validateContentLinks({ force: true })
                        }
                        await auditCanonicalLinks()
                        const targetConfig = resolveTarget(targets, opts.pubTarget) ?? resolveTarget(targets, utils.list_valid_targets(targets)[0])
                        const { outputDir } = targetConfig
                        const effectiveSidebarPath = targetConfig.sidebarPath ?? sidebarPath
                        if (!effectiveSidebarPath) throw new Error('sidebarPath is not configured for this manual or target')
                        const mediaResolver = opts.offline
                            ? createOfflineMediaResolver({ manifestPath: opts.mediaManifest, imageBedUrl: process.env.IMAGE_BED_URL || 'https://zdoc-images.s3.us-west-2.amazonaws.com' })
                            : null
                        const writer = sourceType === 'wiki' || sourceType === 'onePager'
                            ? new docWriter(root, base, displayedSidebar, docSourceDir, null, opts.pubTarget ?? Object.keys(targets)[0], true, false, opts.linkShim, mediaResolver)
                            : new driveWriter(root, base, displayedSidebar, docSourceDir, null, opts.pubTarget ?? Object.keys(targets)[0], true, false, opts.manual)
                        if (sharedHandoff) { writer.sharedBundle = sharedHandoff; writer.sharedWorkspace = process.cwd() }
                        if (cloudHandoff) { writer.cloudBundle = cloudHandoff; writer.cloudWorkspace = process.cwd() }
                        if (sharedLaneGroup && !isLocalizedGuidesLane) {
                            writer.sharedWorkspace = writer.sharedWorkspace || process.cwd()
                            if (activeSharedState?.pages?.length) writer.activeSharedState = activeSharedState
                            if (activeSharedOutputPaths.length) writer.activeSharedOutputPaths = activeSharedOutputPaths
                        }
                        if (localizedHandoff) { writer.localizedBundle = localizedHandoff; writer.localizedWorkspace = process.cwd() }
                        console.log('Generating sidebar from existing sources...')
                        const sidebarItems = await writer.generate_sidebar(outputDir, contentRoot || outputDir.split('/')[0])
                        const sidebarDir = require('node:path').dirname(effectiveSidebarPath)
                        if (!fs.existsSync(sidebarDir)) fs.mkdirSync(sidebarDir, {recursive: true})
                        fs.writeFileSync(effectiveSidebarPath, sidebarModuleContents(withReferenceLandingEntry(effectiveSidebarPath, sidebarItems)))
                        console.log(`Sidebar written to ${effectiveSidebarPath}`)
                        return
                    }

                    if (opts.pubTarget === undefined) {
                        // Only pull source files from Feishu iteratively
                        if (opts.sourceOnly) {
                            if (opts.table) {
                                if (sourceType !== 'wiki' || !base.endsWith(':*')) {
                                    throw new Error('--table is only supported for wiki manuals backed by all Base tables')
                                }
                                await scraper.fetch_base_table_sources(opts.table)
                                await validateContentLinks({ force: !!opts.validateLinks, fresh: true })
                                await auditCanonicalLinks()
                            } else {
                                // const scraper = new docScraper(root, base, sourceType, docSourceDir)
                                const sourcePlan = await fetchSources()
                                if (opts.incrementalPlanOnly) return
                                await maybeValidateContentLinks({ plan: sourcePlan, force: !!opts.validateLinks })
                                await maybeAuditCanonicalLinks({ plan: sourcePlan })
                                writeSourceSnapshotCandidate()
                            }
                        // Pull specific source file from Feishu
                        } else if (opts.docToken !== undefined) {
                            // const scraper = new docScraper(root, base, sourceType, docSourceDir)
                            await scraper.fetch(false, opts.docToken)
                        } else {
                            throw new Error('Please provide a target')
                        }
                    } else {
                        try {
                            var targetConfig = resolveTarget(targets, opts.pubTarget)
                            var { outputDir, imageDir } = targetConfig
                        } catch (e) {
                            throw new Error(`Please provide a valid target... \n\nAvailable targets: \n- ${utils.list_valid_targets(targets).join('\n- ')}\n`)
                        }

                        if ((sharedLaneGroup || isLocalizedGuidesLane) && opts.skipSourceDown && !opts.postProcess) {
                            const candidateGroup = sharedLaneGroup || 'guides'
                            const candidatePath = opts.snapshotCandidatePath || path.join('.', 'packages', 'docs-tooling', 'src', 'lark', 'meta', 'reports', `${candidateGroup}-source-snapshot-candidate.json`)
                            if (!fs.existsSync(candidatePath)) throw new Error(`Complete ${candidateGroup} source candidate is required before rendering: ${candidatePath}`)
                            const rawCandidate = readSnapshot(candidatePath)
                            if (isLocalizedGuidesLane) {
                                const completeness = require('./localizedPageBundle').completenessInputsForSnapshot(localizedHandoff, rawCandidate)
                                assertSourceCompleteness({
                                    manual: manualName,
                                    buildEnv: opts.buildEnv || 'uat',
                                    rootToken: root,
                                    sourceDir: docSourceDir,
                                    snapshot: completeness.snapshot,
                                    localizedReceiptsByPageUrl: completeness.localizedReceiptsByPageUrl,
                                    authenticatedFallbackIds: completeness.authenticatedFallbackIds,
                                })
                            } else {
                                assertSourceCompleteness({
                                    manual: manualName,
                                    buildEnv: opts.buildEnv || 'uat',
                                    rootToken: root,
                                    sourceDir: docSourceDir,
                                    snapshot: sharedHandoff && !sharedHandoff.continuation ? require('./sharedPageFetch').pendingSourceSnapshot(rawCandidate, sharedHandoff.routing) : rawCandidate,
                                    sharedReceiptsByRecordId: sharedHandoff?.receipts,
                                })
                            }
                        }

                        if (!fs.existsSync(outputDir)) {
                            fs.mkdirSync(outputDir, { recursive: true })
                        }

                        if (!fs.existsSync(imageDir)) {
                            fs.mkdirSync(imageDir, { recursive: true })
                        }

                        const mediaResolver = opts.offline
                            ? createOfflineMediaResolver({ manifestPath: opts.mediaManifest, imageBedUrl: process.env.IMAGE_BED_URL || 'https://zdoc-images.s3.us-west-2.amazonaws.com' })
                            : null
                        const sourceIndex = opts.offline && opts.skipSourceDown && (sourceType === 'wiki' || sourceType === 'onePager')
                            ? LarkSourceIndex.load(docSourceDir)
                            : null
                        const writer = sourceType === 'wiki' || sourceType === 'onePager' ?
                            new docWriter(root, base, displayedSidebar, docSourceDir, imageDir, opts.pubTarget, opts.skipImageDown, opts.uploadToS3, opts.linkShim, mediaResolver, sourceIndex) :
                            new driveWriter(root, base, displayedSidebar, docSourceDir, imageDir, opts.pubTarget, opts.skipImageDown, opts.uploadToS3, opts.manual)

                        if (sharedHandoff) { writer.sharedBundle = sharedHandoff; writer.sharedWorkspace = process.cwd() }
                        if (cloudHandoff) { writer.cloudBundle = cloudHandoff; writer.cloudWorkspace = process.cwd() }
                        if (sharedLaneGroup && !isLocalizedGuidesLane) {
                            writer.sharedWorkspace = writer.sharedWorkspace || process.cwd()
                            if (activeSharedState?.pages?.length) writer.activeSharedState = activeSharedState
                            if (activeSharedOutputPaths.length) writer.activeSharedOutputPaths = activeSharedOutputPaths
                        }
                        if (localizedHandoff) { writer.localizedBundle = localizedHandoff; writer.localizedWorkspace = process.cwd() }

                        // Ensure S3 connections are always closed, even on error or Ctrl+C
                        const writerCleanup = () => { try { writer.destroy() } catch (_) {} }
                        process.once('SIGINT', writerCleanup)
                        process.once('SIGTERM', writerCleanup)

                        // Pull and write a specific subtree (node + descendants)
                        if (opts.docToken !== undefined) {
                            try {
                                console.log(`Pulling subtree starting from ${opts.docToken}...`)
                                if (!opts.skipSourceDown) {
                                    await scraper.fetch(true, opts.docToken)
                                }
                                await writer.write_subtree(outputDir, opts.docToken)
                                console.log('Subtree pull complete.')
                            } finally {
                                writerCleanup()
                            }
                            return
                        }

                        // Add necessary imports to category pages
                        if (opts.postProcess) {
                            console.log('Post processing file paths')
                            utils.post_process_file_paths(outputDir)
                        }

                        // Generate doc pages iteratively
                        if (opts.docTitle === undefined && !opts.faq && !opts.postProcess) {
                            try {
                                console.log('Fetching docs from Feishu...')
                                let sourcePlan = readRecentIncrementalPlanForSkippedSources()
                                if (!opts.skipSourceDown) {
                                    sourcePlan = await fetchSources()
                                    if (opts.incrementalPlanOnly) {
                                        writerCleanup()
                                        return
                                    }
                                }
                                const rebuildCompleteDriveFallback = sourcePlan?.mode === 'incremental' &&
                                    sourceType === 'drive' && fallbackSourceDir !== undefined

                                if (sourcePlan?.mode === 'incremental') {
                                    cleanupRemovedIncrementalRecords({
                                        plan: sourcePlan,
                                        currentRecords: scraper.records,
                                        docSourceDir,
                                        targetOutputDir: outputDir,
                                        preservePlacementAncestry: sourceType === 'drive',
                                        determineFilePath: (token, targetDir) => utils.determine_file_path(token, targetDir),
                                        activeSharedState: sharedLaneGroup ? activeSharedState : null,
                                        activeOutputPaths: sharedLaneGroup ? activeSharedOutputPaths : [],
                                    })
                                } else if (targetConfig.preserveOutput) {
                                    console.log(`Preserving existing output files in ${outputDir}`)
                                } else {
                                    utils.pre_process_file_paths(outputDir, injectedDocFilesToPreserve(targetConfig))
                                }

                                if (!opts.skipSourceDown || opts.validateLinks) {
                                    await maybeValidateContentLinks({ plan: sourcePlan, force: !!opts.validateLinks })
                                }

                                await maybeAuditCanonicalLinks({ plan: sourcePlan })

                                if (opts.sourceOnly) {
                                    writerCleanup()
                                    return
                                }

                                if (rebuildCompleteDriveFallback) {
                                    console.log('[incremental-fetch] Rebuilding complete Drive fallback output from the refreshed source chain.')
                                    utils.pre_process_file_paths(outputDir, injectedDocFilesToPreserve(targetConfig))
                                    await writer.write_docs(outputDir, root)
                                } else if (sourcePlan?.mode === 'incremental') {
                                    const tokensToWrite = sourceType === 'drive'
                                        ? driveIncrementalRenderTokens(sourcePlan, docSourceDir, root)
                                        : sourcePlan.expanded_tokens || []
                                    if (tokensToWrite.length === 0) {
                                        console.log('[incremental-fetch] No changed or expanded docs to write.')
                                    } else {
                                        for (const token of tokensToWrite) {
                                            await writer.write_subtree(outputDir, token)
                                        }
                                    }
                                } else {
                                    await writer.write_docs(outputDir, root)
                                }

                                const effectiveSidebarPath = targetConfig.sidebarPath ?? sidebarPath
                                const shouldUpdateSidebar = rebuildCompleteDriveFallback || !sourcePlan || sourcePlan.mode !== 'incremental' ||
                                    (sourcePlan.expanded_tokens || []).length > 0 ||
                                    (sourcePlan.removed_records || []).length > 0
                                if (effectiveSidebarPath && !opts.skipSidebar && shouldUpdateSidebar) {
                                    console.log('Generating sidebar...')
                                    const sidebarItems = await writer.generate_sidebar(outputDir, contentRoot || outputDir.split('/')[0])
                                    const sidebarDir = require('node:path').dirname(effectiveSidebarPath)
                                    if (!fs.existsSync(sidebarDir)) fs.mkdirSync(sidebarDir, {recursive: true})
                                    fs.writeFileSync(effectiveSidebarPath, sidebarModuleContents(withReferenceLandingEntry(effectiveSidebarPath, sidebarItems)))
                                    console.log(`Sidebar written to ${effectiveSidebarPath}`)
                                }

                                if (rebuildCompleteDriveFallback || !sourcePlan || sourcePlan.mode !== 'incremental' || (sourcePlan.expanded_tokens || []).length > 0) {
                                    utils.post_process_file_paths(outputDir)
                                }
                            } finally {
                                writerCleanup()
                            }
                        }

                        // Generate a specific doc page
                        if (opts.docTitle !== undefined) {
                            console.log(opts.docTitle)
                            var paths = fs.readdirSync(docSourceDir).filter(file => {
                                var source = JSON.parse(fs.readFileSync(docSourceDir + '/' + file, 'utf8'))
                                if (Object.keys(source).includes('title')) {
                                    return source.title === opts.docTitle
                                } else {
                                    return source.name === opts.docTitle
                                }
                            })
    
                            if (paths.length === 0) {
                                console.log('Please provide a valid doc token or title')
                                process.exit(1)
                            }

                            var token;
                            var source_type;

                            if (paths.length === 1) {
                                var source = JSON.parse(fs.readFileSync(docSourceDir + '/' + paths[0], 'utf8'))
                                token = source.node_token ? source.node_token : source.token
                                source_type = source.node_type ? source.node_type : source.type
                                await scraper.fetch(false, token) 
                            }

                            if (paths.length > 1) {
                                const sources = paths.map(path => {
                                    var source = JSON.parse(fs.readFileSync(docSourceDir + '/' + path, 'utf8'))
                                    return source
                                })

                                const type = sources.map(source => source.obj_type ? source.obj_type : source.type).filter((value, index, array) => {
                                    return array.indexOf(value) === index
                                }).length === 1 ? 'docx' : 'folder'

                                if (type === 'docx') {
                                    const slugs = paths.map(path => {
                                        var source = JSON.parse(fs.readFileSync(docSourceDir + '/' + path, 'utf8'))
                                        return `${source.slug} (${source.node_token ? source.node_token : source.token})`
                                    })

                                    const answers = await inquirer.prompt([
                                        {
                                            type: 'list',
                                            name: 'token',
                                            message: 'Multiple docs with the same title found. \nPlease select a doc slug:',
                                            choices: slugs
                                        }
                                    ])

                                    var source = JSON.parse(fs.readFileSync(docSourceDir + '/' + paths[slugs.indexOf(answers.token)], 'utf8'))
                                    token = source.node_token ? source.node_token : source.token
                                    source_type = source.node_type ? source.node_type : source.type
                                    console.log(token)
                                    
                                    // const scraper = new docScraper(root, base)
                                    await scraper.fetch(false, token)                                    
                                } else {
                                    for (source of sources) {
                                        await scraper.fetch(false, source.token)
                                    }

                                    var source = sources.filter(source => Object.keys(source).includes('children'))[0]
                                    source.blocks = sources.filter(source => Object.keys(source).includes('blocks'))[0].blocks
                                    token = source.token
                                    source_type = source.type
                                    console.log(token)
                                }
                            }
    
                            // const writer = new docWriter(root, docSourceDir, imageDir, opts.pubTarget, opts.skipImageDown)
                            const meta = await writer.__is_to_publish(opts.docTitle, source.slug)

                            var file_path = outputDir + '/' + utils.determine_file_path(token, outputDir)

                            const doc_card_list = Object.keys(source).includes('children') ? true : false
    
                            if (meta['publish']) {
                                const page_slug = source.slug
                                const page_beta = meta['beta']
                                const notebook = meta['notebook']
                                const description = meta['description']
                                const addedSince = meta['addSince']
                                const lastModified = meta['lastModified']
                                const deprecateSince = meta['deprecateSince']
                                const labels = meta['labels']
                                const keywords = meta['keywords']
                                const parent = Object.keys(source).includes('parent_node_token') ? source.parent_node_token : source.parent_token
                                var sidebarPos = 0
                                try {
                                    const parent_source = JSON.parse(fs.readFileSync(docSourceDir + '/' + parent + '.json', 'utf8'))
                                    parent_source.children.map((child, index) => {
                                        const child_token = child.node_token ? child.node_token : child.token
                                        if (child_token === token) {
                                            sidebarPos = index+1
                                        }
                                    }).filter(index => index !== undefined)[0]
                                } catch (e) {
                                    fs.readdirSync(docSourceDir).forEach(file => {
                                        var source = JSON.parse(fs.readFileSync(docSourceDir + '/' + file, 'utf8'))
                                        if (Object.keys(source).includes('children') && source.children.map(child => child.node_token ? child.node_token : child.token).includes(token)) {
                                            source.children.map((child, index) => {
                                                const child_token = child.node_token ? child.node_token : child.token
                                                if (child_token === token) {
                                                    sidebarPos = index+1
                                                }
                                            }).filter(index => index !== undefined)[0]
                                        }
                                    })
                                }

                                const req = {
                                    path: file_path.split('/').slice(0, -1).join('/'),
                                    page_title: opts.docTitle,
                                    page_slug: page_slug,
                                    page_beta: page_beta ? page_beta : false,
                                    notebook: notebook ? notebook : false,
                                    addedSince: addedSince ? addedSince : false,
                                    lastModified: lastModified ? lastModified : false,
                                    deprecateSince: deprecateSince ? deprecateSince : false,
                                    page_type: source_type,
                                    page_token: token,
                                    sidebar_position: sidebarPos,
                                    sidebar_label: labels,
                                    keywords: keywords,
                                    doc_card_list: doc_card_list,
                                    page_description: description ? description : false,
                                }
    
                                await writer.write_doc(req)
                            } else {
                                console.log('The doc is not ready to publish!')
                            }
                            writerCleanup()
                        }
                                    
                        if (opts.faq) {
                            // const scraper = new docScraper(root, base)
                            var source
    
                            var token = fs.readdirSync(docSourceDir).filter(file => {
                                source = JSON.parse(fs.readFileSync(docSourceDir + '/' + file, 'utf8'))
                                return source.slug === 'faqs'
                            }).map(file => {
                                source = JSON.parse(fs.readFileSync(docSourceDir + '/' + file, 'utf8'))
                                return source.node_token
                            })[0]
    
                            await scraper.fetch(false, token)
    
                            // const writer = new docWriter(root, docSourceDir, imageDir, opts.pubTarget, opts.skipImageDown)
    
                            const path = outputDir + '/faqs'
                            
                            if (!fs.existsSync(path)) {
                                fs.mkdirSync(path)
                            }
    
                            await writer.write_faqs(path)
                            writerCleanup()
                        }

                        if (opts.pubTarget === "milvus") {
                            utils.postprocess_for_milvus(outputDir, docSourceDir)
                        }
                    }
                })
        }
    }
}

module.exports = larkDocsPlugin
module.exports.resetSourceDirectory = resetSourceDirectory
module.exports.validateOfflineOptions = validateOfflineOptions
module.exports.generateSidebarTargets = generateSidebarTargets
module.exports.writeSidebarPairTransactional = writeSidebarPairTransactional
module.exports.sidebarModuleContents = sidebarModuleContents
module.exports.withReferenceLandingEntry = withReferenceLandingEntry
module.exports.referenceLandingLabel = referenceLandingLabel
module.exports.parseSidebarTargets = parseSidebarTargets
module.exports.validateSidebarTargetRequest = validateSidebarTargetRequest
module.exports.shouldReuseRecentIncrementalPlan = shouldReuseRecentIncrementalPlan
