'use strict'

// Deterministic Terraform fragment reconciliation for a pin bump.
//
// Surviving pages keep reviewed titles, order, summaries, lifecycle, examples,
// import snippets, nextChannel and curated attribute descriptions. Mechanical
// attribute flags follow the new schema projection. New pages are seeded from
// the schema and, when the tagged provider source is available, from that
// tag's docs and examples. Missing zh overlay keys are reported; this module
// never invents translations.

const fs = require('node:fs')
const path = require('node:path')
const {isDeepStrictEqual} = require('node:util')
const {pathToFileURL} = require('node:url')

const {
    assertInventoryMatches,
    assertTranslationsComplete,
    buildInventory,
    loadPages,
    loadTranslations,
    readTerraformLandingGate,
    walkAttributes,
} = require('../terraformFragments')
const {generateReference} = require('../terraformGen')
const {resolveTranslationMode} = require('../../common/upstream/lane-translation')
const {
    TERRAFORM_TRANSLATION_LOCALES,
    provenancePathFor,
    readProvenanceFile,
    runTerraformTranslation,
} = require('./terraformTranslation')
const {runTerraformProsePatchStage} = require('./terraformProsePatchAgent')

const PRIMARY_TRANSLATION_LOCALE = 'zh-CN'

const PROJECTION = path.join(__dirname, '..', 'scripts', 'schema-projection.mjs')
const VERIFY = path.join(__dirname, '..', '..', '..', '..', '..', '..', 'scripts', 'verify-terraform-schema-parity.mjs')

const EXAMPLE_OVERRIDES = Object.freeze({
    'resources:zillizcloud_byoc_i_project': 'zillizcloud_byoc_op_project',
    'resources:zillizcloud_byoc_i_project_agent': 'zillizcloud_byoc_op_project_agent',
    'resources:zillizcloud_byoc_i_project_settings': 'zillizcloud_byoc_op_project_settings',
    'data-sources:zillizcloud_project': 'zillizcloud_projects',
    'data-sources:zillizcloud_byoc_i_project_settings': 'zillizcloud_byoc_op_project_settings',
})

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

function writeTextAtomicIfChanged(filePath, text) {
    fs.mkdirSync(path.dirname(filePath), {recursive: true})
    if (fs.existsSync(filePath) && fs.readFileSync(filePath, 'utf8') === text) return false
    const temp = path.join(path.dirname(filePath), `.${path.basename(filePath)}.${process.pid}.${Date.now()}.tmp`)
    fs.writeFileSync(temp, text)
    fs.renameSync(temp, filePath)
    return true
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

function pageTitle(kind, name) {
    if (kind === 'provider') return 'zillizcloud Provider'
    return kind === 'resource' ? `${name} (Resource)` : `${name} (Data Source)`
}

function pageSlug(kind, name) {
    if (kind === 'provider') return '/terraform'
    return `/terraform/${kind === 'resource' ? 'resources' : 'data-sources'}/${name}`
}

function pageFile(kind, name) {
    if (kind === 'provider') return 'index.md'
    return `${kind === 'resource' ? 'resources' : 'data-sources'}/${name}.md`
}

function fragmentFile(kind, name) {
    if (kind === 'provider') return 'provider.json'
    return `${kind === 'resource' ? 'resources' : 'data-sources'}/${name}.json`
}

function exampleKindDir(kind) {
    return kind === 'resource' ? 'resources' : 'data-sources'
}

function committedPage(page) {
    const next = {...page}
    delete next.exampleCode
    return next
}

function mergeAttributes(projected = [], previous = []) {
    const before = new Map(previous.map(attribute => [attribute.name, attribute]))
    return projected.map(attribute => {
        const prior = before.get(attribute.name)
        const merged = {...attribute}
        if (prior && typeof prior.description === 'string') merged.description = prior.description
        if (attribute.attributes) merged.attributes = mergeAttributes(attribute.attributes, prior?.attributes)
        if (attribute.blocks) merged.blocks = mergeAttributes(attribute.blocks, prior?.blocks)
        if (!merged.attributes) delete merged.attributes
        if (!merged.blocks) delete merged.blocks
        return prior && isDeepStrictEqual(merged, prior) ? prior : merged
    })
}

function applyProjection(page, entry, previous) {
    const next = committedPage(page)
    next.attributes = mergeAttributes(entry.attributes, previous?.attributes)
    if (entry.blocks) next.blocks = mergeAttributes(entry.blocks, previous?.blocks)
    else delete next.blocks
    return next
}

function readFrontMatterDescription(file) {
    if (!fs.existsSync(file)) return null
    const text = fs.readFileSync(file, 'utf8')
    const match = text.match(/^---\n([\s\S]*?)\n---\n/)
    if (!match) return null
    const lines = match[1].split('\n')
    const start = lines.findIndex(line => line.startsWith('description:'))
    if (start === -1) return null
    const inline = lines[start].slice('description:'.length).trim()
    if (inline && inline !== '|-' && inline !== '|') {
        return inline.replace(/^"(.*)"$/, '$1').trim() || null
    }
    const block = []
    for (const line of lines.slice(start + 1)) {
        if (line && !line.startsWith('  ')) break
        block.push(line.replace(/^ {2}/, ''))
    }
    return block.join('\n').trim() || null
}

function readImportSection(file) {
    if (!fs.existsSync(file)) return null
    const text = fs.readFileSync(file, 'utf8')
    const index = text.indexOf('\n## Import\n')
    if (index === -1) return null
    const section = text.slice(index + '\n## Import\n'.length)
    const fence = section.match(/```(?:shell|hcl|terraform)\n([\s\S]*?)```/)
    return fence ? fence[1].replace(/\n$/, '') : null
}

function readProviderExample(providerRepo, kind, name) {
    const directory = EXAMPLE_OVERRIDES[`${exampleKindDir(kind)}:${name}`] ?? name
    const root = path.join(providerRepo, 'examples', exampleKindDir(kind), directory)
    const file = path.join(root, kind === 'resource' ? 'resource.tf' : 'data-source.tf')
    return fs.existsSync(file) ? fs.readFileSync(file, 'utf8').replace(/\s+$/, '') : null
}

function docsFileFor(providerRepo, kind, name) {
    return path.join(providerRepo, 'docs', exampleKindDir(kind), `${name.replace(/^zillizcloud_/, '')}.md`)
}

function copyExample(stageRoot, kind, name, code) {
    const relative = `examples/${exampleKindDir(kind)}/${name}.tf`
    const target = path.join(stageRoot, relative)
    fs.mkdirSync(path.dirname(target), {recursive: true})
    fs.writeFileSync(target, `${code.replace(/\s+$/, '')}\n`)
    return relative
}

function seedPage({kind, name, entry, order, nextChannel, providerRepo, stageRoot}) {
    const page = {
        schemaVersion: '1.0',
        kind,
        name,
        title: pageTitle(kind, name),
        slug: pageSlug(kind, name),
        file: pageFile(kind, name),
        order,
        summary: kind === 'resource'
            ? `${name} resource managed by the Zilliz Cloud provider.`
            : `${name} data source returned by the Zilliz Cloud provider.`,
        lifecycle: {beta: false, addedSince: false},
        attributes: entry.attributes,
        ...(entry.blocks ? {blocks: entry.blocks} : {}),
    }
    if (providerRepo) {
        const docsFile = docsFileFor(providerRepo, kind, name)
        const docsSummary = readFrontMatterDescription(docsFile)
        if (docsSummary) page.summary = docsSummary
        const example = readProviderExample(providerRepo, kind, name)
        if (example) {
            page.example = {language: 'terraform', file: copyExample(stageRoot, kind, name, example)}
        }
        if (kind === 'resource') {
            const importCode = readImportSection(docsFile)
            if (importCode) page.import = {language: 'shell', code: importCode}
        }
    }
    if (nextChannel) page.nextChannel = nextChannel
    return page
}

function missingTranslations(pages, translations) {
    const missing = []
    if (!translations) return ['zh-CN overlay missing']
    const summaries = translations.summaries ?? {}
    const descriptions = translations.descriptions ?? {}
    for (const page of pages) {
        if (typeof summaries[page.slug] !== 'string' || summaries[page.slug].trim() === '') {
            missing.push(`${page.slug} summary`)
        }
        walkAttributes([...(page.attributes ?? []), ...(page.blocks ?? [])], attribute => {
            if (attribute.description && typeof descriptions[attribute.description] !== 'string') {
                missing.push(attribute.description)
            }
        })
    }
    return [...new Set(missing)].sort()
}

/** Resolve the per-refresh translation locales: `zh-CN` always, `ja-JP` when
 * the caller (the lane config gate) enables it. Unknown or duplicate locales
 * fail closed; a list without zh-CN fails closed (the primary gate is never
 * dropped). */
function resolveTranslationLocales(translationLocales) {
    if (translationLocales === null || translationLocales === undefined) return [PRIMARY_TRANSLATION_LOCALE]
    if (!Array.isArray(translationLocales) || translationLocales.length === 0) {
        fail('TERRAFORM_TRANSLATION_LOCALES_INVALID', 'translationLocales must be a non-empty array')
    }
    for (const locale of translationLocales) {
        if (!TERRAFORM_TRANSLATION_LOCALES.includes(locale)) {
            fail('TERRAFORM_TRANSLATION_LOCALES_INVALID', `${JSON.stringify(locale)} is not one of ${TERRAFORM_TRANSLATION_LOCALES.join(', ')}`)
        }
    }
    if (new Set(translationLocales).size !== translationLocales.length) {
        fail('TERRAFORM_TRANSLATION_LOCALES_INVALID', 'translationLocales must be unique')
    }
    if (!translationLocales.includes(PRIMARY_TRANSLATION_LOCALE)) {
        fail('TERRAFORM_TRANSLATION_LOCALES_INVALID', `translationLocales must include the primary locale ${PRIMARY_TRANSLATION_LOCALE}`)
    }
    return TERRAFORM_TRANSLATION_LOCALES.filter(locale => translationLocales.includes(locale))
}

function pruneRemovedExamples(stageRoot, pages) {
    const keep = new Set(pages.map(page => page.example?.file).filter(Boolean))
    const examplesRoot = path.join(stageRoot, 'examples')
    if (!fs.existsSync(examplesRoot)) return
    const visit = directory => {
        for (const entry of fs.readdirSync(directory, {withFileTypes: true})) {
            const full = path.join(directory, entry.name)
            if (entry.isDirectory()) {
                visit(full)
                if (fs.readdirSync(full).length === 0) fs.rmdirSync(full)
                continue
            }
            const relative = path.relative(stageRoot, full).split(path.sep).join('/')
            if (relative.startsWith('examples/') && !keep.has(relative) && relative !== 'examples/provider/provider.tf') {
                fs.rmSync(full)
            }
        }
    }
    visit(examplesRoot)
}

async function reconcileTerraformFragments({
    metaRoot,
    schema,
    skeleton,
    generatedAt,
    stageRoot,
    providerRepo = null,
    fetchProviderSource = null,
    translation = {},
    translationMode = undefined,
    // PR-11 (H14): `['zh-CN']` (the committed lane default) keeps every staged
    // byte and report field identical to the single-locale behavior; adding
    // `ja-JP` runs the same shared translation stage for ja in the same
    // refresh/PR (its own overlay, provenance, pending artifact and
    // fail-closed gate). zh-CN is always processed — it is the lane's primary
    // gate and publication must never regress to ja-only.
    translationLocales = null,
    changedKeys = [],
    agent = null,
    ...options
}) {
    if (!schema) fail('TERRAFORM_UPSTREAM_SCHEMA_REQUIRED', 'fragment reconciliation needs the extracted provider schema')
    const mode = resolveTranslationMode(
        {translationMode, translation, mode: options.mode},
        {defaultMode: 'report'},
    )
    const locales = resolveTranslationLocales(translationLocales)
    copyDir(metaRoot, stageRoot)
    const {projectSchema} = await import(pathToFileURL(PROJECTION).href)
    const projection = projectSchema(schema)
    const previous = loadPages(stageRoot)
    const landingGate = readTerraformLandingGate(stageRoot)
    const pending = {seededPages: [], removedPages: [], preservedPages: 0}

    const writePage = page => writeJsonIfChanged(path.join(stageRoot, fragmentFile(page.kind, page.name)), committedPage(page))

    const provider = previous.pages.find(page => page.kind === 'provider')
    writePage(applyProjection(provider, projection.provider, committedPage(provider)))
    pending.preservedPages += 1

    const newNames = []
    for (const kind of ['resource', 'data-source']) {
        const projected = kind === 'resource' ? projection.resources : projection.dataSources
        for (const name of Object.keys(projected)) {
            if (!previous.byName.has(`${kind}:${name}`)) newNames.push(`${kind}:${name}`)
        }
    }
    let sourceRoot = providerRepo
    if (newNames.length > 0 && !sourceRoot) {
        if (!fetchProviderSource) {
            fail('TERRAFORM_UPSTREAM_PROVIDER_SOURCE_REQUIRED', `new pages need the tagged provider docs/examples: ${newNames.join(', ')}`)
        }
        sourceRoot = await fetchProviderSource()
        if (!sourceRoot || !fs.existsSync(sourceRoot)) {
            fail('TERRAFORM_UPSTREAM_PROVIDER_SOURCE_REQUIRED', 'tagged provider source checkout is missing')
        }
    }

    const reconcileKind = (kind, projected) => {
        const existing = previous.pages.filter(page => page.kind === kind)
        const existingByName = new Map(existing.map(page => [page.name, page]))
        let nextOrder = Math.max(0, ...existing.map(page => page.order)) + 1
        for (const page of existing) {
            if (!projected[page.name]) {
                pending.removedPages.push(`${kind}:${page.name}`)
                fs.rmSync(path.join(stageRoot, fragmentFile(kind, page.name)), {force: true})
                continue
            }
            writePage(applyProjection(page, projected[page.name], committedPage(page)))
            pending.preservedPages += 1
        }
        for (const name of Object.keys(projected).sort()) {
            if (existingByName.has(name)) continue
            const seeded = seedPage({
                kind,
                name,
                entry: projected[name],
                order: nextOrder,
                nextChannel: landingGate === 'next' ? 'include' : undefined,
                providerRepo: sourceRoot,
                stageRoot,
            })
            nextOrder += 1
            writePage(seeded)
            pending.seededPages.push(`${kind}:${name}`)
        }
    }

    reconcileKind('resource', projection.resources)
    reconcileKind('data-source', projection.dataSources)

    let agentState = null
    const agentChangedKeys = []
    if (agent && (mode === 'stage' || mode === 'apply')) {
        const stagedBeforeAgent = loadPages(stageRoot)
        const agentResult = await runTerraformProsePatchStage({
            pages: stagedBeforeAgent.pages,
            previousPages: previous.pages,
            stageRoot,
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
            generatedAt,
            candidatePages: agent.candidatePages ?? null,
        })
        if (agentResult.mode !== 'off') {
            agentState = agentResult
            agentChangedKeys.push(...(agentResult.changedKeys ?? []))
        }
    }

    const staged = loadPages(stageRoot)
    pruneRemovedExamples(stageRoot, staged.pages)
    const inventory = buildInventory(staged.pages)
    writeJsonIfChanged(path.join(stageRoot, 'fragment-inventory.json'), inventory)
    writeJsonAtomic(path.join(stageRoot, 'upstream', 'terraform-upstream-skeleton.json'), skeleton)
    assertInventoryMatches(inventory, staged.pages)

    const translationOptions = {...translation}
    const mergedChangedKeys = [...new Set([...(changedKeys ?? translation.changedKeys ?? []), ...agentChangedKeys])].sort()
    // One shared-stage run per locale in the same refresh/PR (H14). Each
    // locale keeps its own overlay, provenance sidecar, pending artifact and
    // completeness gate; the aggregate completeness is the AND over all
    // enabled locales, so stage/apply/publish fail closed while any enabled
    // locale has missing or changed keys.
    const localeRuns = []
    for (const locale of locales) {
        const existingTranslations = loadTranslations(stageRoot, locale)
        const provenanceState = readProvenanceFile(provenancePathFor(stageRoot, locale), {locale})
        const run = await runTerraformTranslation({
            pages: staged.pages,
            translations: existingTranslations,
            provenanceState,
            mode,
            changedKeys: mergedChangedKeys,
            locale,
            ...translationOptions,
        })
        if (mode === 'stage' || mode === 'apply') {
            writeJsonIfChanged(path.join(stageRoot, 'i18n', `${locale}.json`), run.overlay)
            writeJsonIfChanged(provenancePathFor(stageRoot, locale), run.provenance)
        }
        if (run.translationsComplete) {
            const written = loadTranslations(stageRoot, locale)
            assertTranslationsComplete(staged.pages, written, locale)
        }
        localeRuns.push({locale, run})
    }
    const primaryRun = localeRuns.find(entry => entry.locale === PRIMARY_TRANSLATION_LOCALE)?.run ?? localeRuns[0].run
    const translationsComplete = localeRuns.every(entry => entry.run.translationsComplete === true)

    const {verify} = await import(pathToFileURL(VERIFY).href)
    const parity = verify({
        meta: stageRoot,
        skeletonPath: path.join(stageRoot, 'upstream', 'terraform-upstream-skeleton.json'),
    })
    const complete = translationsComplete === true
    const bilingual = complete && (mode === 'stage' || mode === 'apply' || mode === 'publish')
    // The staging smoke mirrors the publication locales: English always, and
    // each complete translated locale (zh-CN from the content tree, ja-JP from
    // the Docusaurus i18n root). An incomplete locale stays ungenerated —
    // `translationsComplete` is what fails the lane gate closed.
    const generatedLocales = bilingual ? ['en', ...localeRuns.map(entry => entry.locale)] : ['en']
    const generated = generateReference({
        outputRoot: path.join(path.dirname(stageRoot), 'generated'),
        fragmentRoot: stageRoot,
        categoriesPath: path.join(stageRoot, 'categories.json'),
        locales: generatedLocales,
        localeRoots: {
            en: 'content/en/reference/terraform',
            'zh-CN': 'content/zh-CN/reference/terraform',
            ...(localeRuns.some(entry => entry.locale === 'ja-JP')
                ? {'ja-JP': 'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/terraform'}
                : {}),
        },
        sidebarLocales: bilingual ? ['en', ...localeRuns.map(entry => entry.locale)] : ['en'],
        toolingSha: '0'.repeat(40),
        generatedAt,
        writeManifests: false,
    })
    return {
        preservedPages: pending.preservedPages,
        seededPages: pending.seededPages.sort(),
        removedPages: pending.removedPages.sort(),
        // zh-CN stays the primary report surface exactly as before PR-11;
        // `localeRuns` carries the per-locale detail (pending labels,
        // completeness, counts) the ja slice adds.
        pendingTranslations: primaryRun.pendingTranslations,
        translationsComplete,
        translationPending: primaryRun.result.pending,
        translation: {
            mode,
            status: primaryRun.result.status,
            complete: primaryRun.translationsComplete,
            counts: primaryRun.result.pending?.counts ?? null,
            provenance: primaryRun.result.pending?.provenance ?? null,
        },
        removedTranslations: primaryRun.removedKeys,
        translationLocales: localeRuns.map(entry => entry.locale),
        localeRuns: Object.fromEntries(localeRuns.map(entry => [entry.locale, {
            pendingTranslations: entry.run.pendingTranslations,
            complete: entry.run.translationsComplete,
            counts: entry.run.result.pending?.counts ?? null,
            removedKeys: entry.run.removedKeys,
        }])),
        // Per-locale pending artifacts: the primary zh artifact stays in
        // `translationPending` (the canonical `translation-pending.json`),
        // secondary locales get `translation-pending.<locale>.json`.
        translationPendingByLocale: Object.fromEntries(localeRuns
            .filter(entry => entry.locale !== PRIMARY_TRANSLATION_LOCALE)
            .map(entry => [entry.locale, entry.run.result.pending])),
        ...(agentState?.report && agentState.report.status !== 'off' ? {agent: agentState.report} : {}),
        ...(agentState?.decisionStore ? {agentDecisionStore: agentState.decisionStore} : {}),
        parity,
        generation: {pages: generated.pages.length},
    }
}

function installTerraformMetaTree({from, to, lockPath, lock}) {
    writeJsonIfChanged(path.join(to, 'provider.json'), JSON.parse(fs.readFileSync(path.join(from, 'provider.json'), 'utf8')))
    for (const directory of ['resources', 'data-sources']) {
        const staged = path.join(from, directory)
        const target = path.join(to, directory)
        fs.mkdirSync(target, {recursive: true})
        const stagedFiles = fs.existsSync(staged) ? fs.readdirSync(staged).filter(name => name.endsWith('.json')).sort() : []
        for (const file of stagedFiles) {
            writeJsonIfChanged(path.join(target, file), JSON.parse(fs.readFileSync(path.join(staged, file), 'utf8')))
        }
        if (fs.existsSync(target)) {
            for (const file of fs.readdirSync(target).filter(name => name.endsWith('.json'))) {
                if (!stagedFiles.includes(file)) fs.rmSync(path.join(target, file))
            }
        }
    }
    if (fs.existsSync(path.join(from, 'examples'))) {
        fs.rmSync(path.join(to, 'examples'), {recursive: true, force: true})
        copyDir(path.join(from, 'examples'), path.join(to, 'examples'))
    }
    const stagedI18n = path.join(from, 'i18n')
    if (fs.existsSync(stagedI18n)) {
        const targetI18n = path.join(to, 'i18n')
        fs.mkdirSync(targetI18n, {recursive: true})
        const stagedFiles = fs.readdirSync(stagedI18n).filter(name => name.endsWith('.json')).sort()
        for (const file of stagedFiles) {
            writeJsonIfChanged(path.join(targetI18n, file), JSON.parse(fs.readFileSync(path.join(stagedI18n, file), 'utf8')))
        }
        for (const file of fs.readdirSync(targetI18n).filter(name => name.endsWith('.json'))) {
            if (!stagedFiles.includes(file)) fs.rmSync(path.join(targetI18n, file))
        }
    }
    writeJsonIfChanged(path.join(to, 'fragment-inventory.json'), JSON.parse(fs.readFileSync(path.join(from, 'fragment-inventory.json'), 'utf8')))
    writeJsonAtomic(path.join(to, 'upstream', 'terraform-upstream-skeleton.json'), JSON.parse(fs.readFileSync(path.join(from, 'upstream', 'terraform-upstream-skeleton.json'), 'utf8')))
    const stagedDecisions = path.join(from, 'upstream', 'decisions.jsonl')
    if (fs.existsSync(stagedDecisions)) {
        writeTextAtomicIfChanged(path.join(to, 'upstream', 'decisions.jsonl'), fs.readFileSync(stagedDecisions, 'utf8'))
    }
    writeJsonAtomic(lockPath, lock)
}

module.exports = {
    installTerraformMetaTree,
    reconcileTerraformFragments,
}
