const larkTokenFetcher = require('./larkTokenFetcher.js')

// The writer's targets identify one generator channel; resolve it to the shared
// manual that publishes it within the shared group. Guides keeps its two-channel
// mapping; node and future groups resolve from the manuals registry.
function manualForTargets(targets, group = 'guides') {
    const {sharedGroupConfig} = require('./sharedGroups')
    const config = sharedGroupConfig(group)
    const manual = config.manuals.find(manual => String(targets).includes(config.byManual.get(manual).generatorTarget))
    if (!manual) throw new Error(`No shared manual in group ${group} publishes targets ${JSON.stringify(targets)}`)
    return manual
}

const {
    applyMdxPatches,
    getFencedCodeRanges,
    createFencedCodeBlock,
} = require('../mdx/validate.cjs')
const { repairAccidentalMathSpans } = require('../markdown/accidentalMathSpans')
const { filterCodeVariants } = require('./codeVariantFilter')
const { matchFilterTags, resolveIncludeSpans } = require('../reference/rest/includeSpans')
const Downloader = require('./larkImageDownloader.js')
const { trimBoardPreview } = require('./boardPreview.js')
const slugify = require('slugify')
const fs = require('node:fs')
const { URL } = require('node:url')
const node_path = require('node:path')
const cheerio = require('cheerio')
const { renderMarkdownHtml } = require('../markdown/renderMarkdownHtml')
const _ = require('lodash')
const yaml = require('js-yaml')
const { fetchFeishuJsonWithRetry, fetchTextWithRetry } = require('./feishuFetch.js')
const { canonicalizeInternalDocLink } = require('./internalDocLink')
// MDX compilation will be loaded dynamically as it's an ES module

const IMAGE_BED_URL = process.env.IMAGE_BED_URL || 'https://zdoc-images.s3.us-west-2.amazonaws.com'
const {
    guidesPlacementType,
    guidesRecordPublishTargets,
    guidesRecordChannel,
    guidesCanonicalIsPublishable,
    guidesRecordChapter,
} = require('./guidesBaseRecordSemantics')
const { guidesTableSlug } = require('./guidesTableSlugs')

// Sidebar entries and front matter carry the Base Release Channel verbatim
// whenever it deviates from CURRENT; NEXT hides the entry on CURRENT
// deployments and RETIRE-IN-NEXT hides it on NEXT deployments (the mirror).
// Passing `navOnly: true` hides only the sidebar placement while leaving the
// page route 200 OK (used when a RETIRE-IN-NEXT canonical doc stays live on
// NEXT via a NEXT ref or a same-slug NEXT rewrite).
function channel_sidebar_props (channel, { navOnly = false } = {}) {
    if (!['next', 'retire-in-next'].includes(channel)) return {}
    return { customProps: navOnly ? { channel, navOnly: true } : { channel } }
}

// Leading emoji cluster (pictographic plus skin tones, VS16, and ZWJ joins) that
// authors type into admonition titles like "📘 Notes". The theme renders its own
// heading icon, so a title-embedded emoji would show up next to it.
const LEADING_EMOJI_CLUSTER = /^[\p{Extended_Pictographic}\p{Emoji_Modifier}\u200D\uFE0F]+\s*/u

class larkDocWriter {
    constructor(
        root_token,
        base_token,
        displayedSidebar,
        docSourceDir='packages/docs-tooling/src/lark/meta/sources',
        imageDir='static/img',
        targets='zilliz.saas',
        skip_image_download=false,
        upload_to_s3=false,
        linkReplacementShimPath=null,
        mediaResolver=null,
        sourceIndex=null
    ) {
        this.root_token = root_token
        const baseParts = base_token.split(':')
        this.base_app_token = baseParts[0]
        this.base_table_id = baseParts.length > 1 ? baseParts[1] : null
        this.use_all_base_tables = this.base_table_id === '*'
        this.base_tables = null
        this.displayedSidebar = displayedSidebar
        this.docSourceDir = docSourceDir
        this.page_blocks = []
        this.blocks = []
        this.targets = targets
        this.skip_image_download = skip_image_download
        this.imageDir = imageDir
        this.iframes = []
        this.block_types = this.__block_types()
        this.code_langs = this.__code_langs()
        this.tokenFetcher = new larkTokenFetcher()
        this.downloader = new Downloader({}, imageDir)
        this.upload_to_s3 = upload_to_s3
        this.linkReplacementShimPath = linkReplacementShimPath
        this.linkReplacementShim = this.__load_link_replacement_shim(linkReplacementShimPath)
        this.mediaResolver = mediaResolver
        this.sourceIndex = sourceIndex
    }

    destroy() {
        this.downloader.destroy()
    }

    categorize_node(source) {
        const RICH_TYPES = new Set([9, 11, 17, 22, 23, 27])
        const allBlocks = (source.blocks?.items ?? []).filter(b => b.block_type !== 1)
        if (allBlocks.length === 0) return 'meaningless'

        // Apply include/exclude filtering at block level, mirroring __filter_content logic
        const targetParts = (this.targets || '').split('.')
        const contentBlocks = []
        let skipDepth = 0
        for (const block of allBlocks) {
            const blockText = (block.text?.elements ?? []).map(e => e.text_run?.content ?? '').join('').trim()
            const includeMatch = blockText.match(/^<include target="(.+?)">$/)
            const excludeMatch = blockText.match(/^<exclude target="(.+?)">$/)
            const closeMatch = blockText.match(/^<\/(include|exclude)>$/)
            if (includeMatch) {
                if (!targetParts.includes(includeMatch[1].trim())) skipDepth++
                continue
            }
            if (excludeMatch) {
                if (targetParts.includes(excludeMatch[1].trim())) skipDepth++
                continue
            }
            if (closeMatch) {
                if (skipDepth > 0) skipDepth--
                continue
            }
            if (skipDepth === 0) contentBlocks.push(block)
        }

        if (contentBlocks.length === 0) return 'meaningless'
        if (contentBlocks.some(b => RICH_TYPES.has(b.block_type))) return 'meaningful'
        const wordCount = contentBlocks
            .flatMap(b => b.text?.elements ?? [])
            .map(e => e.text_run?.content ?? '')
            .join(' ')
            .split(/\s+/)
            .filter(Boolean).length
        const nonEmptyBlocks = contentBlocks.filter(b =>
            b.text?.elements?.some(e => e.text_run?.content?.trim())
        )
        return (nonEmptyBlocks.length >= 2 || wordCount >= 60) ? 'meaningful' : 'meaningless'
    }

    __category_has_landing_page(source) {
        if (source?.base_placement_type === 'section') return !source.base_nav_virtual && this.__has_renderable_page(source)
        if (source?.base_placement_type === 'canonical') return true
        return this.categorize_node(source) === 'meaningful'
    }

    __faq_sidebar_items(currentPath, contentRoot) {
        if (!fs.existsSync(currentPath)) return []
        return fs.readdirSync(currentPath, { withFileTypes: true })
            .filter(entry => entry.isFile() && /\.mdx?$/.test(entry.name) && !/^faqs\.mdx?$/.test(entry.name))
            .map(entry => {
                const contents = fs.readFileSync(node_path.join(currentPath, entry.name), 'utf8')
                const match = contents.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)
                const frontmatter = match ? yaml.load(match[1]) || {} : {}
                const slug = entry.name.replace(/\.mdx?$/, '')
                const id = node_path.join(currentPath, slug)
                    .replace(/\\/g, '/')
                    .replace(new RegExp(`^${contentRoot}/`), '')
                return {
                    position: Number(frontmatter.sidebar_position) || Number.MAX_SAFE_INTEGER,
                    item: {
                        type: 'doc',
                        id,
                        label: frontmatter.sidebar_label || frontmatter.title || slug,
                        key: this.__sidebar_key('doc', currentPath, contentRoot, slug, frontmatter.sidebar_label || frontmatter.title || slug),
                        ...channel_sidebar_props(frontmatter.channel),
                    },
                }
            })
            .sort((left, right) => left.position - right.position || left.item.id.localeCompare(right.item.id))
            .map(entry => entry.item)
    }

    // A canonical FAQ record is a publication container: its H2 groups are the
    // canonical pages, while the record itself behaves as a section with no page.
    __is_expanded_faq_container(source, child) {
        return source?.base_placement_type === 'canonical' && child?.slug === 'faqs'
    }

    async generate_sidebar(outputDir, contentRoot) {
        this.sidebarOutputDir = outputDir
        this.sidebarContentRoot = contentRoot
        const items = await this.__sidebar_items(outputDir, contentRoot, this.root_token)
        // Resolve the shared manual only on real shared lanes; plain writers keep the
        // historical no-op pass-through (a null handoff returns the items unchanged),
        // because their targets ('zilliz') name no shared generator channel.
        const manual = this.sharedBundle ? manualForTargets(this.targets, this.sharedBundle.group) : null
        return require('./sharedPagePublication').projectFallbackSidebar(items, this.sharedBundle, manual, this.sharedWorkspace || null)
    }

    __sidebar_key(type, currentPath, contentRoot, slug, fallback='') {
        const rawSlug = slug || fallback || 'item'
        const safeSlug = slugify(String(rawSlug), { lower: true, strict: true }) || 'item'
        const keyPath = node_path.join(currentPath, safeSlug)
            .replace(/\\/g, '/')
            .replace(new RegExp(`^${contentRoot}/`), '')
            .replace(/^\/+/, '')
        return `${type}:${keyPath}`
    }

    __cloud_doc_id(source) {
        if (!source || source.source_kind !== 'cloud-page') return null
        const target = String(this.targets || '').toLowerCase()
        const manual = target === 'zilliz.paas' ? 'guides-byoc' : 'guides'
        const prefix = manual === 'guides-byoc' ? 'content/en/byoc/' : 'content/en/guides/'
        if (this.cloudBundle) {
            const outcome = require('./cloudPageBundle').outcomeForSource(this.cloudBundle, source)
            const outputs = outcome?.status === 'fallback' ? (outcome.baseline?.outputs || []) : (outcome?.outputs || [])
            const match = outputs.find(out => out.manual === manual || String(out.path || '').startsWith(prefix))
            if (match?.path) {
                return match.path.replace(new RegExp(`^${prefix}`), '').replace(/\.mdx?$/i, '')
            }
        }
        const publishEntry = (source.cloud_page?.publish || []).find(entry => entry.manual === manual)
        return publishEntry?.path || null
    }

    __localized_doc_id(source) {
        if (!source || source.source_kind !== 'localized-page') return null
        const target = String(this.targets || '').toLowerCase()
        const manual = target === 'zilliz.paas' ? 'guides-byoc' : 'guides'
        const prefix = manual === 'guides-byoc' ? 'content/zh-CN/byoc/' : 'content/zh-CN/guides/'
        if (this.localizedBundle) {
            const outcome = require('./localizedPageBundle').outcomeForSource(this.localizedBundle, source)
            const outputs = outcome?.status === 'fallback' ? (outcome.baseline?.outputs || []) : (outcome?.outputs || [])
            if (outputs.length > 0) {
                const match = outputs.find(out => out.manual === manual || String(out.path || '').startsWith(prefix))
                if (match?.path) {
                    return match.path.replace(new RegExp(`^${prefix}`), '').replace(/\.mdx?$/i, '')
                }
            }
        }
        const publishEntry = (source.localized_page?.publish || []).find(entry => entry.manual === manual)
        return publishEntry?.path || null
    }

    __has_renderable_page(source) {
        const shared = this.sharedBundle?.bundle.outcomes.find(outcome => outcome.record_id === source?.base_record_id)
        if (shared) return ['success', 'reused', 'inherited'].includes(shared.status)
        const localizedOutcome = this.localizedBundle
            ? require('./localizedPageBundle').outcomeForSource(this.localizedBundle, source)
            : null
        if (localizedOutcome) {
            return ['success', 'reused'].includes(localizedOutcome.status)
                || (localizedOutcome.status === 'fallback' && Boolean(localizedOutcome.baseline?.outputs?.length || localizedOutcome.baseline?.output))
        }
        const cloudOutcome = this.cloudBundle
            ? require('./cloudPageBundle').outcomeForSource(this.cloudBundle, source)
            : null
        if (cloudOutcome) {
            return ['success', 'reused'].includes(cloudOutcome.status)
                || (cloudOutcome.status === 'fallback' && Boolean(cloudOutcome.baseline?.outputs?.length))
        }
        const page = source?.blocks?.items?.find(block => block.block_type === 1)
        return !!(page?.children && page.children.length > 0)
    }

    async __sidebar_items(currentPath, contentRoot, token) {
        let node
        try { node = this.__fetch_doc_source('node_token', token) } catch (e) {
            if (this.sourceIndex) throw e
            return []
        }
        if (!node.has_child) return []

        const children = (node.children || []).filter(c => c.obj_type !== 'bitable' && c != null)
        const isTableNode = /^base:tbl[^:]+$/.test(token || '')
        const items = []
        const tableEntries = []
        const pushItem = (item, chapterSource = null) => {
            items.push(item)
            if (isTableNode) {
                tableEntries.push({ item, chapter: guidesRecordChapter(chapterSource) })
            }
        }
        const seenChildTokens = new Map()

        for (let i = 0; i < children.length; i++) {
            let child = children[i]
            const childToken = child.node_token || child.token
            if (childToken && seenChildTokens.has(childToken)) {
                console.warn(`[sidebar] Skipping duplicate child token ${childToken} under ${token}: "${child.title || child.name}" duplicates "${seenChildTokens.get(childToken)}"`)
                continue
            }
            if (childToken) seenChildTokens.set(childToken, child.title || child.name || child.slug || childToken)
            let childSource = null
            try { childSource = this.__fetch_doc_source('node_token', child.node_token, child.slug) } catch (e) {
                if (this.sourceIndex) throw e
            }
            const tableToken = child.node_token || childSource?.node_token
            if (/^base:tbl[^:]+$/.test(tableToken || '')) {
                const site = node_path.basename(this.docSourceDir) === 'guides-zh-CN' ? 'zh-CN' : 'en'
                child = { ...child, slug: guidesTableSlug(site, childSource?.title || child.title) }
            }

            if (childSource?.base_placement_type === 'section') {
                if (!this.__base_source_is_publishable(childSource)) continue
                const label = this.__plain_value(childSource.base_labels) || childSource.title || child.title
                const slug = child.slug || slugify(label, { lower: true, strict: true })
                const childItems = child.has_child
                    ? await this.__sidebar_items(`${currentPath}/${slug}`, contentRoot, child.node_token)
                    : []
                const item = {
                    type: 'category',
                    label,
                    key: this.__sidebar_key('category', currentPath, contentRoot, slug, label),
                    items: childItems,
                }
                if (this.__category_has_landing_page(childSource)) {
                    item.link = {
                        type: 'doc',
                        id: node_path.join(currentPath, slug, slug)
                            .replace(/\\/g, '/')
                            .replace(new RegExp(`^${contentRoot}/`), ''),
                    }
                }
                pushItem(item, childSource)
                continue
            }

            if (this.__is_expanded_faq_container(childSource, child)) {
                const meta = await this.__is_to_publish(child.title, child.slug, child.node_token)
                if (!meta.publish) continue
                const faqPath = node_path.join(currentPath, child.slug)
                pushItem({
                    type: 'category',
                    label: meta.labels || child.title,
                    key: this.__sidebar_key('category', currentPath, contentRoot, child.slug, child.title),
                    items: this.__faq_sidebar_items(faqPath, contentRoot),
                }, childSource || child)
                continue
            }

            if (childSource?.base_nav_link) {
                const meta = await this.__is_to_publish(child.title, child.slug, child.node_token)
                if (!meta.publish) continue
                const href = this.__canonicalize_internal_link(childSource.base_nav_link_href)
                if (!href) {
                    console.warn(`[sidebar] Cannot resolve link target for "${child.title}" (${childSource.node_token})`)
                    continue
                }
                pushItem({
                    type: 'link',
                    href,
                    label: meta.labels || child.title,
                    key: this.__sidebar_key('link', currentPath, contentRoot, child.slug, child.title),
                }, childSource)
                continue
            }

            if (childSource?.base_nav_ref) {
                const meta = await this.__is_to_publish(child.title, child.slug, child.node_token)
                if (!meta.publish) continue
                const targetSource = this.__fetch_doc_source_by_any_token(childSource.base_nav_ref_target_token)
                if (!targetSource) {
                    console.warn(`[sidebar] Cannot resolve ref target for "${child.title}" (${childSource.node_token})`)
                    continue
                }
                const fallback = this.sharedBundle?.bundle.outcomes.find(outcome => outcome.status === 'fallback' && outcome.record_id === targetSource.base_record_id)
                const targetMeta = fallback ? {publish: fallback.baseline.outputs.some(output => output.path.startsWith(`${require('./sharedGroups').sharedGroupConfig(this.sharedBundle?.group).byManual.get(manualForTargets(this.targets, this.sharedBundle?.group)).contentRoot}/`)), channel: require('./sharedPagePublication').fallbackChannel(this.sharedBundle, targetSource.base_record_id)} : await this.__is_to_publish(
                    targetSource.title || targetSource.name,
                    targetSource.slug,
                    targetSource.node_token || targetSource.origin_node_token || targetSource.token,
                )
                if (!targetMeta.publish) continue
                const baselineHref = fallback && childSource.base_nav_ref_target_anchor
                    ? require('./sharedPagePublication').baselineRefHref(this.sharedBundle, childSource, targetSource.slug, manualForTargets(this.targets, this.sharedBundle?.group), this.sharedWorkspace || process.cwd()) : null
                const href = baselineHref || await this.__ref_target_href(targetSource, childSource.base_nav_ref_target_anchor, childSource)
                if (!href) {
                    console.warn(`[sidebar] Cannot resolve ref target for "${child.title}" (${childSource.node_token})`)
                    continue
                }
                pushItem({
                    type: 'link',
                    href,
                    label: meta.labels || child.title,
                    key: this.__sidebar_key('ref', currentPath, contentRoot, child.slug, child.title),
                    // Explicit override: a ref row that itself carries NEXT or
                    // RETIRE-IN-NEXT marks the navigation entry, not the target
                    // route — an unmarked ref (the default) keeps following its
                    // target. The shared fallback path is excluded: its channel
                    // is owned by the activation gate, not the Base field.
                    ...channel_sidebar_props(!fallback && ['next', 'retire-in-next'].includes(meta.channel)
                        ? meta.channel
                        : targetMeta.channel),
                }, childSource)
                continue
            }

            const meta = await this.__is_to_publish(child.title, child.slug, child.node_token)
            // A fallback shared parent contributes no doc entry of its own, but
            // its Base-record children still navigate (projectFallbackSidebar
            // merges the baseline landing link onto the emitted category shell).
            if (!meta.publish && !(child.has_child && meta.traverseChildren)) continue

            const slug = child.slug
            const label = meta.labels || child.title

            if (child.has_child) {
                const categoryHasLandingPage = meta.publish && (childSource ? this.__category_has_landing_page(childSource) : true)
                const childItems = await this.__sidebar_items(`${currentPath}/${slug}`, contentRoot, child.node_token)

                if (categoryHasLandingPage) {
                    const pairing = this.__channel_pairing_index()
                    const pairedNext = pairing.byNextToken.get(child.node_token)
                    const isNavOnlyRetired = meta.channel === 'retire-in-next' && (
                        pairing.nextRefTargetTokens.has(child.node_token) ||
                        pairing.byRetiredToken.has(child.node_token)
                    )
                    if (pairedNext) {
                        const retiredDocId = this.__doc_id_for_token(pairedNext.retiredToken, contentRoot)
                        const linkTarget = retiredDocId ? { link: { type: 'doc', id: retiredDocId } } : {}
                        pushItem({
                            type: 'category',
                            label,
                            key: this.__sidebar_key('category', currentPath, contentRoot, slug, label),
                            ...linkTarget,
                            items: childItems,
                            ...channel_sidebar_props('next', { navOnly: true }),
                        }, childSource || child)
                    } else {
                        const docId = this.__cloud_doc_id(childSource)
                            || this.__localized_doc_id(childSource)
                            || node_path.join(currentPath, slug, slug)
                                .replace(/\\/g, '/')
                                .replace(new RegExp(`^${contentRoot}/`), '')
                        pushItem({
                            type: 'category',
                            label,
                            key: this.__sidebar_key('category', currentPath, contentRoot, slug, label),
                            link: { type: 'doc', id: docId },
                            items: childItems,
                            ...channel_sidebar_props(meta.channel, { navOnly: isNavOnlyRetired }),
                        }, childSource || child)
                    }
                } else if (childItems.length > 0) {
                    pushItem({
                        type: 'category',
                        label,
                        key: this.__sidebar_key('category', currentPath, contentRoot, slug, label),
                        items: childItems,
                    }, childSource || child)
                }
            } else if (child.slug !== 'faqs' && meta.publish) {
                let leafSource = null
                try { leafSource = this.__fetch_doc_source('node_token', child.node_token, child.slug) } catch (e) {
                    if (this.sourceIndex) throw e
                }
                if (leafSource && !this.__has_renderable_page(leafSource)) continue
                const pairing = this.__channel_pairing_index()
                const pairedNext = pairing.byNextToken.get(child.node_token)
                if (pairedNext) {
                    const routeBase = this.targets.toLowerCase() === 'zilliz.paas' ? '/docs/byoc' : '/docs'
                    const href = `${routeBase}/${String(slug).replace(/^\/+/, '')}`
                    pushItem({
                        type: 'link',
                        href,
                        label,
                        key: this.__sidebar_key('doc', currentPath, contentRoot, slug, label),
                        ...channel_sidebar_props('next'),
                    }, leafSource || childSource || child)
                } else {
                    const isNavOnlyRetired = meta.channel === 'retire-in-next' && (
                        pairing.nextRefTargetTokens.has(child.node_token) ||
                        pairing.byRetiredToken.has(child.node_token)
                    )
                    const docId = this.__cloud_doc_id(leafSource || childSource)
                        || this.__localized_doc_id(leafSource || childSource)
                        || node_path.join(currentPath, slug)
                            .replace(/\\/g, '/')
                            .replace(new RegExp(`^${contentRoot}/`), '')
                    pushItem({
                        type: 'doc',
                        id: docId,
                        label,
                        key: this.__sidebar_key('doc', currentPath, contentRoot, slug, label),
                        ...channel_sidebar_props(meta.channel, { navOnly: isNavOnlyRetired }),
                    }, leafSource || childSource || child)
                }
            }
        }

        // Inside a Base table's secondary sidebar, root rows carrying a Bitable
        // Chapter value are grouped under plain HTML chapter headings in
        // first-appearance order while doc ids keep their table-slug paths.
        // Because flat HTML hats have no closing delimiter, unchaptered root
        // rows precede the first hat so they never visually fall under a
        // chapter. Tables whose rows have no Chapter value stay flat with zero hats.
        if (isTableNode && tableEntries.some(entry => entry.chapter)) {
            const unchaptered = []
            const chapterOrder = []
            const byChapter = new Map()
            for (const { item, chapter } of tableEntries) {
                if (!chapter) {
                    unchaptered.push(item)
                    continue
                }
                if (!byChapter.has(chapter)) {
                    chapterOrder.push(chapter)
                    byChapter.set(chapter, [])
                }
                byChapter.get(chapter).push(item)
            }
            const grouped = [...unchaptered]
            for (const chapter of chapterOrder) {
                grouped.push({
                    type: 'html',
                    value: `<span class="sidebar-chapter-hat">${this.__escapeJsxAttribute(chapter)}</span>`,
                    defaultStyle: false,
                    className: 'sidebar-chapter-hat',
                })
                grouped.push(...byChapter.get(chapter))
            }
            return grouped
        }

        return items
    }

    __channel_pairing_index() {
        if (this.sourceIndex && this._channelPairingIndex?.targets === this.targets) {
            return this._channelPairingIndex.value
        }
        const nextRefTargetTokens = new Set()
        const byRetiredToken = new Map()
        const byNextToken = new Map()
        const result = { nextRefTargetTokens, byRetiredToken, byNextToken }

        let allSources = []
        if (this.sourceIndex) {
            // An immutable source index is the writer's only source when one is
            // supplied: the sidebar contract requires find/findAnyToken/
            // findBaseSourceMeta, so an index without the allSources() enumeration
            // surface simply has no pairing data. Re-reading docSourceDir here
            // would bypass the index (and its frozen snapshot) entirely.
            if (typeof this.sourceIndex.allSources === 'function') {
                allSources = this.sourceIndex.allSources()
            }
        } else if (this.docSourceDir && fs.existsSync(this.docSourceDir)) {
            for (const file of fs.readdirSync(this.docSourceDir)) {
                if (!file.endsWith('.json')) continue
                try {
                    allSources.push(JSON.parse(fs.readFileSync(node_path.join(this.docSourceDir, file), 'utf8')))
                } catch (_) {
                    // ignore non-source JSON files
                }
            }
        }

        const canonicalBySlug = new Map()
        const addAliases = (targetMapOrSet, source, value) => {
            const tokens = [source?.node_token, source?.origin_node_token, source?.token, source?.obj_token].filter(Boolean)
            for (const tok of tokens) {
                if (targetMapOrSet instanceof Set) targetMapOrSet.add(tok)
                else targetMapOrSet.set(tok, value)
            }
        }

        for (const source of allSources) {
            if (!source || typeof source !== 'object') continue
            if (source.base_nav_ref && source.base_nav_ref_target_token) {
                if (!this.__base_source_is_publishable(source)) continue
                if (guidesRecordChannel(source) !== 'next') continue
                nextRefTargetTokens.add(source.base_nav_ref_target_token)
                const targetSource = this.__fetch_doc_source_by_any_token(source.base_nav_ref_target_token)
                if (targetSource) addAliases(nextRefTargetTokens, targetSource)
                continue
            }
            if (source.base_placement_type !== 'canonical' || source.base_nav_virtual) continue
            if (!this.__base_source_is_publishable(source)) continue
            if (!this.__has_renderable_page(source)) continue
            const slug = String(source.slug || '').trim().replace(/^\/+/, '')
            if (!slug) continue
            if (!canonicalBySlug.has(slug)) canonicalBySlug.set(slug, [])
            canonicalBySlug.get(slug).push(source)
        }

        for (const [slug, group] of canonicalBySlug.entries()) {
            if (group.length !== 2) continue
            const retired = group.filter(source => guidesRecordChannel(source) === 'retire-in-next')
            const next = group.filter(source => guidesRecordChannel(source) === 'next')
            if (retired.length !== 1 || next.length !== 1) continue
            const retiredSource = retired[0]
            const nextSource = next[0]
            const retiredToken = retiredSource.node_token || retiredSource.origin_node_token || retiredSource.token
            const nextToken = nextSource.node_token || nextSource.origin_node_token || nextSource.token
            if (!retiredToken || !nextToken || retiredToken === nextToken) continue
            const pair = { slug, retiredToken, retiredSource, nextToken, nextSource }
            addAliases(byRetiredToken, retiredSource, pair)
            addAliases(byNextToken, nextSource, pair)
        }

        if (this.sourceIndex) {
            this._channelPairingIndex = { targets: this.targets, value: result }
        }
        return result
    }

    __base_source_is_publishable(source) {
        const placement = guidesPlacementType(source)
        if (placement) {
            const targets = guidesRecordPublishTargets(source)
            const targetMatches = targets.length === 0 || targets.includes(this.targets.toLowerCase())
            if (placement !== 'canonical') return targetMatches
            return targetMatches && guidesCanonicalIsPublishable(source)
        }
        const targetsField = source.base_targets
        const status = this.__plain_value(source.base_status)
        const isPublishable = ['Draft', 'Approved', 'Published', 'Publish', 'Reviewed'].includes(status)
        if (!targetsField) return isPublishable

        const targets = (targetsField instanceof Array ? targetsField : [targetsField])
            .map(item => this.__plain_value(item)?.trim().toLowerCase())
            .filter(Boolean)

        return isPublishable && targets.includes(this.targets.toLowerCase())
    }

    __clone_indexed_source(source) {
        if (!source || !Object.isFrozen(source)) return source
        if (typeof structuredClone === 'function') return structuredClone(source)
        return JSON.parse(JSON.stringify(source))
    }

    __base_source_has_publish_constraints(source) {
        const status = this.__plain_value(source.base_status)
        const targetsField = source.base_targets
        const targets = (targetsField instanceof Array ? targetsField : [targetsField])
            .map(item => this.__plain_value(item)?.trim())
            .filter(Boolean)

        return !!status || targets.length > 0
    }

    __base_nav_source_is_publishable(source) {
        if (!this.__base_source_has_publish_constraints(source)) return true
        return this.__base_source_is_publishable(source)
    }

    __fetch_base_source_meta(title, slug, token=null) {
        if (this.sourceIndex) return this.sourceIndex.findBaseSourceMeta({ title, slug, token })
        if ((!slug && !token) || !fs.existsSync(this.docSourceDir)) return null
        const files = fs.readdirSync(this.docSourceDir).filter(file => file.endsWith('.json'))
        const sources = files.map(file => JSON.parse(fs.readFileSync(`${this.docSourceDir}/${file}`, 'utf8')))
        if (token) {
            const tokenMatch = sources.find(source =>
                (source.base_record_id || source.base_nav_virtual) &&
                (source.node_token === token || source.origin_node_token === token || source.token === token)
            )
            if (tokenMatch) return tokenMatch
        }
        for (const source of sources) {
            if (
                (source.base_record_id || source.base_nav_virtual) &&
                source.slug === slug &&
                (source.title === title || source.name === title)
            ) {
                return source
            }
        }
        return null
    }

    __fetch_doc_source_by_any_token(token) {
        const fallback = this.sharedBundle?.bundle.outcomes.find(outcome => outcome.status === 'fallback' && (require('./sharedPageAliases').matches(outcome.baseline.active, token) ||
            this.sharedBundle.bundle.preparation.previous_snapshot?.records?.some(record => record.record_id === outcome.record_id && [record.doc_token, record.node_token, record.origin_node_token, record.obj_token].includes(token))))
        if (fallback) {
            const previous = this.sharedBundle.bundle.preparation.previous_snapshot
            const nav = previous.navigation_records.find(row => row.record_id === fallback.record_id)
            if (!nav) throw new Error(`Missing previous navigation record for Base record ${fallback.record_id}`)
            return {title: nav.title, slug: nav.slug, node_token: token, base_record_id: nav.record_id, shared_baseline_fallback: true,
                base_placement_type: 'canonical', base_targets: nav.targets, base_status: nav.progress, base_labels: nav.labels}
        }
        const active = this.sharedBundle?.bundle.effective_active.pages.find(entry => require('./sharedPageAliases').matches(entry, token))
        if (active && this.sourceIndex) {
            // The legacy docx source of an activated record stays cached beside
            // its shared source; resolve the record to its shared projection.
            const shared = this.sourceIndex.find('base_record_id', active.record, {where: source => source.source_kind === 'shared-page'})
            return this.__clone_indexed_source(shared || this.sourceIndex.find('base_record_id', active.record))
        }
        const localizedActive = this.localizedBundle
            ? require('./localizedPageBundle').activeAliasMatch(this.localizedBundle, token)
            : null
        if (localizedActive && this.sourceIndex && typeof this.sourceIndex.allSources === 'function') {
            const localized = this.sourceIndex.allSources().find(source =>
                source.source_kind === 'localized-page'
                && (source.localized_page?.page_url === localizedActive.page_url || source.localized_page?.page === localizedActive.page)
            )
            if (localized) return this.__clone_indexed_source(localized)
        }
        const cloudActive = this.cloudBundle
            ? require('./cloudPageBundle').activeAliasMatch(this.cloudBundle, token)
            : null
        if (cloudActive && this.sourceIndex && typeof this.sourceIndex.allSources === 'function') {
            const cloud = this.sourceIndex.allSources().find(source =>
                source.source_kind === 'cloud-page'
                && (source.cloud_page?.page_url === cloudActive.page_url || source.cloud_page?.page === cloudActive.page)
            )
            if (cloud) return this.__clone_indexed_source(cloud)
        }
        if (this.sourceIndex) return this.__clone_indexed_source(this.sourceIndex.findAnyToken(token))
        const tokenKeys = ['node_token', 'origin_node_token', 'obj_token', 'token']
        const files = fs.readdirSync(this.docSourceDir).filter(file => file.endsWith('.json'))
        for (const file of files) {
            const source = JSON.parse(fs.readFileSync(`${this.docSourceDir}/${file}`, {encoding: 'utf-8', flag: 'r'}))
            if (cloudActive && source.source_kind === 'cloud-page'
                && (source.cloud_page?.page_url === cloudActive.page_url || source.cloud_page?.page === cloudActive.page)) {
                return source
            }
            if (tokenKeys.some(key => source[key] === token)) {
                return source
            }
        }
        return null
    }

    __has_base_publish_meta(source) {
        return source && (
            Object.prototype.hasOwnProperty.call(source, 'base_placement_type') ||
            Object.prototype.hasOwnProperty.call(source, 'base_status') ||
            Object.prototype.hasOwnProperty.call(source, 'base_targets')
        )
    }

    __doc_id_for_token(token, contentRoot) {
        if (!token) return null
        const source = this.__fetch_doc_source_by_any_token(token)
        if (!source) return null
        if (source.base_nav_ref && source.base_nav_ref_target_token) {
            return this.__doc_id_for_token(source.base_nav_ref_target_token, contentRoot)
        }
        const cloudDocId = this.__cloud_doc_id(source) || this.__localized_doc_id(source)
        if (cloudDocId) return cloudDocId
        if (!source.slug) return null

        const segments = []
        let current = source
        const seen = new Set()
        while (current && current.slug && !seen.has(current.node_token || current.origin_node_token || current.token)) {
            seen.add(current.node_token || current.origin_node_token || current.token)
            segments.unshift(current.slug)
            const parentToken = current.parent_node_token
            if (!parentToken || parentToken === this.root_token) break
            try {
                current = this.__fetch_doc_source('node_token', parentToken)
            } catch (error) {
                if (this.sourceIndex) throw error
                break
            }
        }

        if (source.has_child && this.__category_has_landing_page(source)) {
            segments.push(source.slug)
        }

        return node_path.join(this.sidebarOutputDir || contentRoot, ...segments)
            .replace(/\\/g, '/')
            .replace(new RegExp(`^${contentRoot}/`), '')
    }

    async __ref_target_href(source, anchor=null, reference=null) {
        if (!source?.slug) return null
        const routeBase = this.targets.toLowerCase() === 'zilliz.paas' ? '/docs/byoc' : '/docs'
        const routeSlug = String(source.slug).replace(/^\/+/, '')
        const href = `${routeBase}/${routeSlug}`
        if (!anchor) return href
        const active = this.sharedBundle?.bundle.effective_active.pages.find(entry => entry.record === source.base_record_id)
            || (source.source_kind === 'localized-page'
                ? this.localizedBundle?.bundle.effective_active.pages.find(entry =>
                    entry.page_url === source.localized_page?.page_url || entry.page === source.localized_page?.page)
                : null)
            || (source.source_kind === 'cloud-page'
                ? this.cloudBundle?.bundle.effective_active.pages.find(entry =>
                    entry.page_url === source.cloud_page?.page_url || entry.page === source.cloud_page?.page)
                : null)
        if (active) {
            if (Object.hasOwn(active.anchors, anchor)) return `${href}#${active.anchors[anchor]}`
            const navigation = this.sharedBundle?.bundle.navigation?.navigationRecords?.find(row => row.record_id === reference?.base_record_id)
            const notice = {code: 'SHARED_ANCHOR_UNKNOWN', page: reference?.slug || source.slug,
                url: navigation?.ref_target || `${active.feishu_token || source.node_token}#${anchor}`, target: href}
            this.sharedLinkNotices ||= []
            this.sharedLinkNotices.push(notice)
            console.warn(`[shared-link] ${JSON.stringify(notice)}`)
            return href
        }
        const headerBlock = source.blocks?.items?.find(block => block.block_id === anchor)
        const identity = source.node_token || source.origin_node_token || source.token
        if (!headerBlock) throw new Error(`[sidebar] Ref anchor ${anchor} does not exist in canonical target ${identity}`)
        const blockType = this.block_types[headerBlock.block_type - 1]
        if (!blockType || !/^heading\d+$/.test(blockType)) {
            throw new Error(`[sidebar] Ref anchor ${anchor} is not a heading in canonical target ${identity}`)
        }
        let content = await this.__text_elements(headerBlock[blockType].elements)
        content = this.__clean_headings(this.__filter_content(content, this.targets))
        const headingSlug = this.__heading_slug(content)
        if (!headingSlug) throw new Error(`[sidebar] Ref anchor ${anchor} has no stable Docusaurus heading id`)
        return `${href}#${headingSlug}`
    }

    __fetch_doc_source (type, value, slug="") {
        if (this.sourceIndex) {
            const source = this.sourceIndex.find(type, value, { slug })
            if (!source) throw new Error(`Cannot find ${value} in ${this.docSourceDir}`)
            return this.__clone_indexed_source(source)
        }
        const file = fs.readdirSync(this.docSourceDir).filter(file => {
            const page = JSON.parse(fs.readFileSync(`${this.docSourceDir}/${file}`, {encoding: 'utf-8', flag: 'r'}))
            
            try {
                type = type instanceof Array ? type.filter(t => Object.keys(page).includes(t))[0] : type
            } catch (error) {
                throw new Error(`1. Cannot find ${type} in ${this.docSourceDir}/${file}`)
            }
            
            return page[type] === value
        })

        if (file.length > 0) {
            if (slug) {
                return file.map(file => {
                    return JSON.parse(fs.readFileSync(`${this.docSourceDir}/${file}`, {encoding: 'utf-8', flag: 'r'}))
                }).filter(page => page.slug === slug)[0]
            } else {
                return JSON.parse(fs.readFileSync(`${this.docSourceDir}/${file[0]}`, {encoding: 'utf-8', flag: 'r'}))
            }
        } else {
            throw new Error(`2. Cannot find ${value} in ${this.docSourceDir}`)
        }
    }

    __safe_url(value) {
        try {
            return new URL(value)
        } catch (_) {
            return null
        }
    }

    __link_token(value) {
        if (!value) return null
        const url = this.__safe_url(value)
        if (url) return url.pathname.split('/').filter(Boolean).pop()
        return String(value).split('#')[0].trim() || null
    }

    __normalize_link_replacement_url(replacement) {
        const replacementUrl = replacement.replacement_url || replacement.target_url || replacement.url || replacement.doc_link
        if (replacementUrl) return replacementUrl
        const token = replacement.replacement_token || replacement.target_token || replacement.doc_token
        return token ? `https://zilliverse.feishu.cn/wiki/${token}` : null
    }

    __shim_replacement_is_approved(replacement) {
        return replacement.approved === true ||
            replacement.enabled === true ||
            String(replacement.status || '').toLowerCase() === 'approved'
    }

    __load_link_replacement_shim(shimPath) {
        const shim = { byToken: new Map(), byUrl: new Map() }
        if (!shimPath) return shim
        if (!fs.existsSync(shimPath)) {
            console.warn(`[link-shim] Shim file not found: ${shimPath}`)
            return shim
        }

        const data = JSON.parse(fs.readFileSync(shimPath, 'utf8'))
        const replacements = Array.isArray(data)
            ? data
            : Array.isArray(data.replacements)
                ? data.replacements
                : Object.entries(data).map(([source, target]) => ({
                    approved: true,
                    source_token: this.__link_token(source),
                    source_url: source.startsWith('http') ? source : null,
                    replacement_url: target,
                }))

        let active = 0
        for (const replacement of replacements) {
            if (!this.__shim_replacement_is_approved(replacement)) continue
            const replacementUrl = this.__normalize_link_replacement_url(replacement)
            if (!replacementUrl) continue

            if (replacement.anchor_map !== undefined && (!replacement.anchor_map || typeof replacement.anchor_map !== 'object' || Array.isArray(replacement.anchor_map)
                || Object.entries(replacement.anchor_map).some(([block, anchor]) => !/^[A-Za-z0-9_-]+$/.test(block) || typeof anchor !== 'string' || !anchor || /[\s/#?\\]/.test(anchor)))) throw new Error('Invalid typed link-shim anchor map')
            const normalized = {
                ...replacement,
                replacement_url: replacementUrl,
            }
            const sourceToken = replacement.source_token ||
                replacement.old_token ||
                replacement.token ||
                this.__link_token(replacement.source_url || replacement.source)
            if (sourceToken) {
                shim.byToken.set(sourceToken, normalized)
                active++
            }
            if (replacement.source_url) {
                shim.byUrl.set(String(replacement.source_url).split('#')[0], normalized)
            }
        }

        console.log(`[link-shim] Loaded ${active} approved replacement(s) from ${shimPath}`)
        return shim
    }

    __apply_link_replacement_shim(rawUrl) {
        if ((!this.linkReplacementShim && !this.sharedBundle && !this.localizedBundle && !this.cloudBundle) || !rawUrl) return rawUrl
        const original = this.__safe_url(rawUrl)
        if (!original) return rawUrl

        const token = this.__link_token(rawUrl)
        const cloudActive = this.cloudBundle ? require('./cloudPageBundle').activeAliasMatch(this.cloudBundle, token) : null
        const active = this.sharedBundle?.bundle.effective_active.pages.find(entry => require('./sharedPageAliases').matches(entry, token))
            || (this.localizedBundle ? require('./localizedPageBundle').activeAliasMatch(this.localizedBundle, token) : null)
            || cloudActive
        const cloudRouteBase = String(this.targets || '').toLowerCase() === 'zilliz.paas' ? '/docs/byoc' : '/docs'
        const replacement = cloudActive
            ? {replacement_url: `${cloudRouteBase}/${cloudActive.page}`, anchor_map: cloudActive.anchors}
            : (active ? {replacement_url: `./${active.page}`, anchor_map: active.anchors} :
                this.linkReplacementShim?.byToken.get(token) || this.linkReplacementShim?.byUrl.get(`${original.origin}${original.pathname}`))
        if (!replacement) return rawUrl
        if (replacement.anchor_map) {
            const block = original.hash.slice(1), anchor = Object.hasOwn(replacement.anchor_map, block) ? replacement.anchor_map[block] : null
            if (block && !anchor) {
                const notice = {code: 'SHARED_ANCHOR_UNKNOWN', page: this.currentPageSlug || this.currentPageToken || null, url: rawUrl, target: replacement.replacement_url}
                this.sharedLinkNotices ||= []
                this.sharedLinkNotices.push(notice)
                console.warn(`[shared-link] ${JSON.stringify(notice)}`)
            }
            return `${replacement.replacement_url}${anchor ? `#${anchor}` : ''}`
        }

        const replacementUrl = this.__safe_url(replacement.replacement_url)
        if (!replacementUrl) return replacement.replacement_url
        if (replacement.preserve_anchor === true && original.hash && !replacementUrl.hash) {
            replacementUrl.hash = original.hash
        }
        return replacementUrl.toString()
    }

    async write_docs(path, token) {
        if (!this.outputRoot) this.outputRoot = path
        const forEachAsync = async (array, callback) => {
            for (let index = 0; index < array.length; index++) {
                await callback(array[index], index, array);
            }
        }

        var current_path = path
        const node = this.__fetch_doc_source('node_token', token)

        if (node.has_child) {
            const children = node.children.filter(child => child.obj_type != 'bitable' && child != undefined)
            await forEachAsync(children, async (child, index) => {
                if (child.has_child) {
                    const meta = await this.__is_to_publish(child.title, child.slug, child.node_token)
                    if (meta['publish'] || meta['traverseChildren']) {
                        const token = child.node_token
                        const type = child.node_type
                        const slug = child.slug
                        const beta = meta['beta']
                        const notebook = meta['notebook']
                        const addedSince = meta['addSince']
                        const lastModified = meta['lastModified']
                        const deprecateSince = meta['deprecateSince']
                        const labels = meta['labels']
                        const keywords = meta['keywords']

                        if (!fs.existsSync(`${current_path}/${slug}`)) {
                            fs.mkdirSync(`${current_path}/${slug}`)
                        }

                        if (meta['publish']) {
                            let childSource
                            try { childSource = this.__fetch_doc_source('node_token', child.node_token) } catch (e) { childSource = null }
                            const categoryHasLandingPage = childSource ? this.__category_has_landing_page(childSource) : true

                            if (categoryHasLandingPage) {
                                console.log(`${current_path}/${slug}/${slug}.md`)
                                await this.write_doc({
                                    path: `${current_path}/${slug}`,
                                    page_title: child.title,
                                    page_slug: slug,
                                    page_beta: beta,
                                    page_channel: meta['channel'],
                                    notebook: notebook,
                                    addedSince: addedSince,
                                    lastModified: lastModified,
                                    deprecateSince: deprecateSince,
                                    page_type: type,
                                    page_token: child.node_token,
                                    sidebar_position: index+1,
                                    sidebar_label: labels,
                                    keywords: keywords,
                                    doc_card_list: true,
                                })
                            } else {
                                console.log(`${current_path}/${slug}/ [meaningless category — no index page generated]`)
                            }
                        } else {
                            console.log(`${current_path}/${slug}/ [fallback shared category — landing restored from baseline]`)
                        }

                        await this.write_docs(`${current_path}/${slug}`, token)
                    }
                } else {
                    if (child.base_nav_ref || child.base_nav_link) {
                        return
                    }
                    const meta = await this.__is_to_publish(child.title, child.slug, child.node_token)
                    switch (child.slug) {
                        case 'faqs':
                            if (meta['publish']) {
                                if (!fs.existsSync(`${current_path}/faqs`)) {
                                    fs.mkdirSync(`${current_path}/faqs`)
                                }
                                // this.__category_meta(`${current_path}/faqs`, 'FAQs', index+1)
                                await this.write_faqs(`${current_path}/faqs`)
                            }
                            break;                           
                        default:
                            if (meta['publish']) {
                                const token = child.node_token
                                const type = child.node_type
                                const slug = child.slug
                                const beta = meta['beta']
                                const notebook = meta['notebook']
                                const addedSince = meta['addSince']
                                const lastModified = meta['lastModified']
                                const deprecateSince = meta['deprecateSince']
                                const labels = meta['labels']
                                const keywords = meta['keywords']
                                console.log(`${current_path}/${slug}.md`)
                                await this.write_doc({
                                    path: current_path,
                                    page_title: child.title,
                                    page_slug: child.slug,
                                    page_beta: beta,
                                    page_channel: meta['channel'],
                                    notebook: notebook,
                                    addedSince: addedSince,
                                    lastModified: lastModified,
                                    deprecateSince: deprecateSince,
                                    page_type: type,
                                    page_token: token,
                                    sidebar_position: index+1,
                                    sidebar_label: labels,
                                    keywords: keywords,
                                    doc_card_list: false,
                                })
                            }
                            break;
                    }
                }
            })
        }
    }

    /**
     * Write a subtree starting from a specific node token.
     * Computes the correct nested output path by walking up parent_node_token
     * chains, then delegates to write_docs().
     */
    async write_subtree(outputDir, token) {
        if (!this.outputRoot) this.outputRoot = outputDir
        const node = this.__fetch_doc_source('node_token', token)

        if (token === this.root_token) {
            await this.write_docs(outputDir, token)
            return
        }

        let relPath = ''
        let current = node

        while (current && current.parent_node_token && current.parent_node_token !== this.root_token) {
            try {
                const parent = this.__fetch_doc_source('node_token', current.parent_node_token)
                relPath = parent.slug + '/' + relPath
                current = parent
            } catch {
                // Parent not in cache — stop walking and write to the nearest known path
                break
            }
        }

        const parentPath = `${outputDir}/${relPath}`.replace(/\/+/g, '/')
        if (!fs.existsSync(parentPath)) {
            fs.mkdirSync(parentPath, { recursive: true })
        }

        const meta = await this.__is_to_publish(node.title, node.slug, node.node_token)
        if (!meta.publish && !meta.traverseChildren) return

        const writeCurrentPage = async (pagePath, docCardList) => {
            console.log(`${pagePath}/${node.slug}.md`.replace(/\/+/g, '/'))
            await this.write_doc({
                path: pagePath,
                page_title: node.title,
                page_slug: node.slug,
                page_beta: meta.beta,
                page_channel: meta.channel,
                notebook: meta.notebook,
                addedSince: meta.addSince,
                lastModified: meta.lastModified,
                deprecateSince: meta.deprecateSince,
                page_type: node.node_type,
                page_token: node.node_token,
                sidebar_position: 1,
                sidebar_label: meta.labels,
                keywords: meta.keywords,
                doc_card_list: docCardList,
            })
        }

        if (node.has_child) {
            const nodePath = `${parentPath}/${node.slug}`.replace(/\/+/g, '/')
            if (!fs.existsSync(nodePath)) {
                fs.mkdirSync(nodePath, { recursive: true })
            }
            if (meta.publish) {
                if (this.__category_has_landing_page(node)) {
                    await writeCurrentPage(nodePath, true)
                } else {
                    console.log(`${nodePath}/ [meaningless category — no index page generated]`)
                }
            } else {
                console.log(`${nodePath}/ [fallback shared category — landing restored from baseline]`)
            }
            await this.write_docs(nodePath, token)
        } else if (meta.publish) {
            await writeCurrentPage(parentPath, false)
        }
    }

    __remove_stale_token_files(token, nextFilePath) {
        if (!token) return
        const scanRoot = this.outputRoot || (nextFilePath ? node_path.dirname(nextFilePath) : null)
        if (!scanRoot || !fs.existsSync(scanRoot)) return

        const resolvedNext = nextFilePath ? node_path.resolve(nextFilePath) : null
        const stack = [scanRoot]

        while (stack.length) {
            const dir = stack.pop()
            if (!fs.existsSync(dir)) continue

            for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
                const entryPath = node_path.join(dir, entry.name)
                if (entry.isDirectory()) {
                    stack.push(entryPath)
                    continue
                }
                if (!entry.isFile() || !entry.name.endsWith('.md')) continue
                if (node_path.resolve(entryPath) === resolvedNext) continue

                const content = fs.readFileSync(entryPath, 'utf8')
                const match = content.match(/^token:\s*['"]?([^'"\r\n]+)['"]?\s*$/m)
                if (match?.[1] !== token) continue

                const activeShared = this.__active_shared_state(entryPath)
                const activeCloud = this.__active_cloud_state(entryPath)
                if (activeShared?.pages?.length || activeCloud?.pages?.length) {
                    const sharedRouting = require('./sharedPageRouting')
                    sharedRouting.assertFeishuWriteAllowed({
                        active: activeShared,
                        cloudActive: activeCloud,
                        claimedCloudOutputPaths: this.__active_cloud_output_paths(activeCloud),
                        token,
                        outputPath: sharedRouting.canonicalSharedOutputPath(entryPath, this.sharedWorkspace || this.cloudWorkspace || process.cwd()),
                        outputPaths: [sharedRouting.canonicalSharedOutputPath(entryPath, this.sharedWorkspace || this.cloudWorkspace || process.cwd())].filter(Boolean),
                        existingFrontMatterToken: match?.[1],
                        knownOutputPaths: this.__active_shared_output_paths(activeShared),
                        target: this.targets || null,
                    })
                }

                fs.rmSync(entryPath, { force: true })
                console.log(`[write_doc] Removed stale generated doc for token ${token}: ${entryPath}`)
            }
        }
    }

    __is_english_shared_scope(candidatePath = null) {
        if (this.localizedBundle) return false
        const samplePath = String(candidatePath || this.outputRoot || this.sidebarOutputDir || '').replace(/\\/g, '/')
        if (/(?:^|\/)content\/zh-CN(?:\/|$)/.test(samplePath)) return false
        if (this.activeSharedState || this.sharedBundle || this.sharedWorkspace || this.activeCloudState || this.cloudBundle || this.cloudWorkspace) return true
        return /(?:^|\/)(?:content\/en\/(?:guides|byoc)|i18n\/ja-JP\/docusaurus-plugin-content-docs(?:-byoc)?)(?:\/|$)/.test(samplePath)
    }

    __active_cloud_state(candidatePath = null) {
        if (!this.__is_english_shared_scope(candidatePath)) return null
        if (this.activeCloudState) return this.activeCloudState
        const fromBundle = this.cloudBundle?.bundle?.effective_active || this.cloudBundle?.bundle?.baseline_active || null
        if (fromBundle) return fromBundle
        const workspace = this.cloudWorkspace || this.sharedWorkspace || process.cwd()
        if (!this._cachedActiveCloudState || this._cachedActiveCloudState.workspace !== workspace) {
            let state = null
            try { state = require('./cloudPageBundle').readCloudActiveState(workspace) } catch { state = null }
            this._cachedActiveCloudState = { workspace, state }
        }
        return this._cachedActiveCloudState.state
    }

    __active_cloud_output_paths(cloudActive = null) {
        const workspace = this.cloudWorkspace || this.sharedWorkspace || process.cwd()
        let claimed = new Map()
        try {
            claimed = require('./cloudPageBundle').readAllClaimedCloudOutputPaths(workspace, cloudActive)
        } catch {
            claimed = new Map()
        }
        for (const outcome of this.cloudBundle?.bundle?.outcomes || []) {
            for (const output of outcome.outputs || outcome.baseline?.outputs || []) {
                if (output?.path && !claimed.has(output.path)) {
                    claimed.set(output.path, { page: outcome.page, page_url: outcome.page_url || outcome.page })
                }
            }
        }
        return claimed
    }

    __active_shared_state(candidatePath = null) {
        if (!this.__is_english_shared_scope(candidatePath)) return null
        if (this.activeSharedState) return this.activeSharedState
        const fromBundle = this.sharedBundle?.bundle?.effective_active || this.sharedBundle?.bundle?.baseline_active || null
        if (fromBundle) return fromBundle
        const workspace = this.sharedWorkspace || process.cwd()
        if (!this._cachedActiveSharedState || this._cachedActiveSharedState.workspace !== workspace) {
            let state = null
            try { state = require('./sharedPageRouting').readActiveState(workspace) } catch { state = null }
            this._cachedActiveSharedState = { workspace, state }
        }
        return this._cachedActiveSharedState.state
    }

    __active_shared_output_paths(active = null) {
        const paths = new Set(Array.isArray(this.activeSharedOutputPaths) ? this.activeSharedOutputPaths : [])
        for (const outcome of this.sharedBundle?.bundle?.outcomes || []) {
            for (const output of outcome.outputs || outcome.baseline?.outputs || []) {
                if (output?.path) paths.add(output.path)
            }
        }
        if (active?.pages?.length) {
            const workspace = this.sharedWorkspace || process.cwd()
            for (const p of require('./sharedPageRouting').readActiveOutputPaths(workspace, active)) {
                paths.add(p)
            }
        }
        return [...paths]
    }

    __assert_feishu_write_not_shared({ path: dirPath, slug, token, recordId = null, baseMeta = null }) {
        const sharedRouting = require('./sharedPageRouting')
        const cleanDir = dirPath ? String(dirPath).replace(/\\/g, '/').replace(/\/+$/, '') : null
        const rawCandidate = cleanDir && slug ? `${cleanDir}/${slug}.md` : null
        const active = this.__active_shared_state(rawCandidate || cleanDir)
        const cloudActive = this.__active_cloud_state(rawCandidate || cleanDir)
        const knownOutputPaths = this.__active_shared_output_paths(active)
        const claimedCloudOutputPaths = this.__active_cloud_output_paths(cloudActive)
        const candidateRelPath = rawCandidate
            ? sharedRouting.canonicalSharedOutputPath(rawCandidate, this.cloudWorkspace || this.sharedWorkspace || process.cwd())
            : null
        const existingToken = cleanDir && slug
            ? (sharedRouting.extractFrontMatterToken(`${cleanDir}/${slug}.mdx`) || sharedRouting.extractFrontMatterToken(`${cleanDir}/${slug}.md`))
            : null
        const pageUrl = baseMeta?.cloud_page?.page_url || baseMeta?.page_url || null
        if (active?.pages?.length || cloudActive?.pages?.length || claimedCloudOutputPaths.size > 0 || existingToken?.startsWith('cloud-')) {
            sharedRouting.assertFeishuWriteAllowed({
                active,
                cloudActive,
                claimedCloudOutputPaths,
                pageUrl,
                token,
                slug,
                recordId,
                outputPath: candidateRelPath,
                outputPaths: candidateRelPath ? [candidateRelPath] : [],
                existingFrontMatterToken: existingToken,
                knownOutputPaths,
                target: this.targets || null,
            })
        }
        if (this.sharedBundle && candidateRelPath) {
            const stem = candidateRelPath.replace(/\.mdx?$/i, '')
            for (const outcome of this.sharedBundle.bundle.outcomes || []) {
                if (outcome.status === 'retired') continue
                const outputs = outcome.outputs || outcome.baseline?.outputs || []
                for (const output of outputs) {
                    const outputStem = String(output.path || '').replace(/\.mdx?$/i, '')
                    if (outputStem && (stem === outputStem || stem.endsWith(`/${outputStem}`))) {
                        throw Object.assign(
                            new Error(`OWNERSHIP_DUPLICATE_PATH: Feishu page "${slug}" collides with shared Git output "${output.path}"`),
                            { code: 'OWNERSHIP_DUPLICATE_PATH', path: output.path, record_id: outcome.record_id, slug },
                        )
                    }
                }
            }
        }
        if (this.cloudBundle && candidateRelPath) {
            const stem = candidateRelPath.replace(/\.mdx?$/i, '')
            for (const outcome of this.cloudBundle.bundle.outcomes || []) {
                const outputs = outcome.outputs || outcome.baseline?.outputs || []
                for (const output of outputs) {
                    const outputStem = String(output.path || '').replace(/\.mdx?$/i, '')
                    if (outputStem && (stem === outputStem || stem.endsWith(`/${outputStem}`))) {
                        throw Object.assign(
                            new Error(`OWNERSHIP_WRITE_DENIED: Feishu page "${slug}" collides with cloud Git output "${output.path}"`),
                            { code: 'OWNERSHIP_WRITE_DENIED', path: output.path, page: outcome.page, page_url: outcome.page_url, slug },
                        )
                    }
                }
            }
        }
    }

    async write_doc ({
        path,
        page_title,
        page_slug,
        page_beta,
        page_channel,
        notebook,
        addedSince,
        lastModified,
        deprecateSince,
        page_type,
        page_token,
        sidebar_position,
        sidebar_label,
        keywords,
        doc_card_list
    }) {
        this.currentPageSlug = page_slug
        this.currentPageToken = page_token
        const pairing = page_token ? this.__channel_pairing_index() : null
        const pairedNext = pairing?.byNextToken.get(page_token)
        if (pairedNext) {
            // A same-slug NEXT rewrite merges into its paired RETIRE-IN-NEXT
            // page as a <NextChannel action="include"> block so both channels
            // share the exact public URL without a Docusaurus duplicate route.
            this.__remove_stale_token_files(page_token, null)
            console.log(`[write_doc] Merged NEXT rewrite ${page_slug} (${page_token}) into paired RETIRE-IN-NEXT page (${pairedNext.retiredToken})`)
            return
        }
        const pairedRetired = pairing?.byRetiredToken.get(page_token) || null
        const effectiveChannel = page_channel === 'retire-in-next' && (
            pairedRetired || pairing?.nextRefTargetTokens.has(page_token)
        ) ? null : page_channel

        if (this.sharedBundle && require('./sharedPageBundle').emitPrebuilt(this, {path, page_title, page_slug, page_token, sidebar_position, sidebar_label, page_channel: effectiveChannel})) return
        if (this.localizedBundle && require('./localizedPageBundle').emitPrebuilt(this, {path, page_title, page_slug, page_token, sidebar_position, sidebar_label, page_channel: effectiveChannel})) return
        if (this.cloudBundle && require('./cloudPageBundle').emitPrebuilt(this, {path, page_title, page_slug, page_token, sidebar_position, sidebar_label, page_channel: effectiveChannel})) return
        const baseMetaForGuard = this.__fetch_base_source_meta(page_title, page_slug, page_token)
        this.__assert_feishu_write_not_shared({ path, slug: page_slug, token: page_token, recordId: baseMetaForGuard?.base_record_id || null, baseMeta: baseMetaForGuard })
        let obj;
        let blocks;
        if (page_token) {
            obj = this.__fetch_doc_source('node_token', page_token, page_slug)
            if (obj) {
                blocks = obj.blocks?.items
            }
        } else if (page_title) {
            obj = this.__fetch_doc_source('title', page_title, page_slug)
            if (obj) {
                blocks = obj.blocks?.items
            }
        }

        if (!blocks) {
            console.warn(`[write_doc] Skipping ${page_slug || page_title}: source has no blocks`)
            return
        }

        if (blocks) {
            this.page_blocks = blocks
        }

        let page = this.page_blocks.filter(block => block.block_type == 1)[0]

        if (page && page.children) {
            this.blocks = page.children.map(child => {
                return this.__retrieve_block_by_id(child)
            })
            await this.__write_page({
                title: page_title,
                suffix: this.__title_suffix(path),
                slug: page_slug,
                beta: page_beta,
                channel: effectiveChannel,
                pairedNext: pairedRetired,
                notebook: notebook,
                addedSince: addedSince,
                lastModified: lastModified,
                deprecateSince: deprecateSince,
                path: path, 
                type: page_type,
                token: page_token,
                sidebar_position: sidebar_position,
                sidebar_label: sidebar_label,
                keywords: keywords,
                doc_card_list: doc_card_list,
            })
        }
    }

    __title_suffix(path) {
        var suffix = 'Cloud'
        
        if (path.includes('byoc')) {
            suffix = 'BYOC'
        } else if (path.includes('go/v1')) {
            suffix = 'Go | v1'
        } else if (path.includes('go/v2')) {
            suffix = 'Go | v2'
        } else if (path.includes('go')) {
            suffix = 'Go'
        } else if (path.includes('python/MilvusClient')) {
            suffix = 'Python | MilvusClient'
        } else if (path.includes('python/ORM')) {
            suffix = 'Python | ORM'
        } else if (path.includes('python')) {
            suffix = 'Python'
        } else if (path.includes('java/v1')) {
            suffix = 'Java | v1'
        } else if (path.includes('java/v2')) {
            suffix = 'Java | v2'
        } else if (path.includes('java')) {
            suffix = 'Java'
        } else if (path.includes('nodejs')) {
            suffix = 'Node.js'
        } else if (path.includes('restful/control-plane/v1')) {
            suffix = 'RESTful | Control Plane | v1'
        } else if (path.includes('restful/control-plane/v2')) {
            suffix = 'RESTful | Control Plane | v2'
        } else if (path.includes('restful/control-plane')) {
            suffix = 'RESTful | Control Plane'
        } else if (path.includes('restful/data-plane/v1')) {
            suffix = 'RESTful | Data Plane | v1'
        } else if (path.includes('restful/data-plane/v2')) {
            suffix = 'RESTful | Data Plane | v2'
        } else if (path.includes('restful/data-plane')) {
            suffix = 'RESTful | Data Plane'
        } else if (path.includes('restful')) {
            suffix = 'RESTful'
        }

        return suffix
    }

    async write_faqs (path) {
        const source = this.__fetch_doc_source('slug', 'faqs')
        const title = source.title
        const blocks = source.blocks.items
        const suffix = path.includes('byoc') ? 'BYOC' : 'CLOUD'

        for (const extension of ['md', 'mdx']) {
            const landingPage = `${path}/faqs.${extension}`
            if (fs.existsSync(landingPage)) fs.rmSync(landingPage)
        }

        if (blocks) {
            this.page_blocks = blocks
        }

        let page = this.page_blocks.filter(block => block.block_type == 1)[0]

        if (page && page.children) {
            this.blocks = page.children.map(child => {
                return this.__retrieve_block_by_id(child)
            })

            this.code_tab_doc = { title, token: 'faqs' }
            let a = await this.__markdown()
            this.code_tab_doc = null
            a = this.__filter_content(a, this.targets).split('\n')
            let header_pos = a.map((line, index) => {
                if (line.startsWith('##')) {
                    return index
                }
            }).filter(x => x !== undefined)

            let sub_pages = []

            for (let i = 0; i < header_pos.length; i++) {
                let start = header_pos[i]
                let end = header_pos[i+1]
                let sub_page = a.slice(start, end)
                sub_pages.push(sub_page)
            }

            for (let index = 0; index < sub_pages.length; index++) {
                let sub_page = sub_pages[index]
                let title = sub_page[0].indexOf('{/') > 0 ? sub_page[0].split('{/')[0].split('## ')[1] : sub_page[0].replace(/^## /g, '').replace(/{#[\w-]+}/g, '').trim()
                let short_description = sub_page.filter(line => line.length > 0)[1]
                let slug = sub_page[0].indexOf('{/') > 0 ? /{\/([\w-]+)}/.exec(sub_page[0])[1] : slugify(title, {lower: true, strict: true})
                let front_matter = this.__front_matters(title, suffix, slug, null, null, source.node_type, source.node_token, index+1, "", "", this.displayedSidebar, short_description, guidesRecordChannel(source))
                let links = []

                sub_page = sub_page.map(line => {
                    if (line.startsWith('**')) {
                        let qtext = line.indexOf('{#') > 0 ? line.split('{#')[0].split('**')[1] : line.replace(/\*/g, '').trim()
                        let qslug = line.indexOf('{#') > 0 ? line.split('{#')[1]?.split('}')[0] : slugify(qtext, {lower: true, strict: true})
                        // An empty id ("{#}" left when a translation drops the id,
                        // or slugify stripping a CJK-only question) would mint an
                        // anchorless marker and a dead "#-only" Contents link.
                        // Emit a bare heading and an unlinked entry instead.
                        if (qslug) {
                            line = `### ${qtext}{#${qslug}}`
                            links.push(`- [${qtext}](#${qslug})`)
                        } else {
                            line = `### ${qtext}`
                            links.push(`- ${qtext}`)
                        }
                    }

                    if (line == short_description) {
                        line = ''
                    }

                    return line
                })

                let markdown = `${front_matter}\n\n# ${title}\n\n${short_description}\n\n## Contents\n\n${links.join('\n')}\n\n## FAQs\n\n${sub_page.slice(1).join('\n')}`
                markdown = await this.__mdx_patches(markdown)
                markdown = await this.__repair_accidental_math_spans(markdown, slug)
                fs.writeFileSync(`${path}/${slug}.md`, markdown)
            }
        }
    }

    __plain_value(value) {
        if (value === null || value === undefined) return null
        if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return String(value)
        if (value instanceof Array) {
            return value.map(item => this.__plain_value(item)).filter(Boolean).join(', ')
        }
        if (typeof value === 'object') {
            if (value.text) return value.text
            if (value.name) return value.name
            if (value.link) return value.link
            if (value.id) return value.id
            const typedKey = value.type && value[value.type] ? value.type : null
            if (typedKey) return this.__plain_value(value[typedKey])
        }
        return null
    }

    __doc_field(fields) {
        return fields.Doc || fields.Docs
    }

    __doc_link(docField) {
        if (!docField) return null
        if (typeof docField === 'string') {
            const markdownMatch = docField.match(/\[[^\]]+\]\(([^)]+)\)/)
            return markdownMatch ? markdownMatch[1] : docField
        }
        if (docField.link) return docField.link
        if (docField.url) return docField.url
        if (docField instanceof Array) return this.__doc_link(docField[0])
        return null
    }

    __doc_title(docField) {
        if (!docField) return null
        if (typeof docField === 'string') {
            const markdownMatch = docField.match(/\[([^\]]+)\]\([^)]+\)/)
            return markdownMatch ? markdownMatch[1] : docField
        }
        return docField.text || docField.name || this.__plain_value(docField)
    }

    async __base_tables(token) {
        if (this.base_tables) return this.base_tables
        if (this.base_table_id && !this.use_all_base_tables) {
            this.base_tables = [{ table_id: this.base_table_id, name: this.base_table_id, index: 0 }]
            return this.base_tables
        }

        const tables = []
        let pageToken = null
        do {
            const pageTokenExpr = pageToken ? `&page_token=${pageToken}` : ''
            const url = `${process.env.FEISHU_HOST}/open-apis/bitable/v1/apps/${this.base_app_token}/tables?page_size=100${pageTokenExpr}`
            const jres = await fetchFeishuJsonWithRetry(url, {
                method: "get",
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            }, `writer list bitable tables ${this.base_app_token}`)
            if (jres.code !== 0) {
                throw new Error(`[base] Failed to list tables for ${this.base_app_token}: ${JSON.stringify(jres)}`)
            }
            const items = jres.data?.items || []
            if (!Array.isArray(items)) {
                throw new Error(`[base] Unexpected tables payload for ${this.base_app_token}: ${JSON.stringify(jres)}`)
            }
            tables.push(...items)
            pageToken = jres.data?.has_more ? jres.data.page_token : null
        } while (pageToken)

        const selectedTables = this.use_all_base_tables ? tables : tables.slice(0, 1)
        this.base_tables = selectedTables.map((table, index) => ({
            ...table,
            table_id: table.table_id || table.id,
            name: table.name || table.table_name || table.table_id || table.id,
            index,
        }))
        return this.base_tables
    }

    async __base_records(token, table) {
        const records = []
        let pageToken = null
        do {
            const pageTokenExpr = pageToken ? `&page_token=${pageToken}` : ''
            const url = `${process.env.FEISHU_HOST}/open-apis/bitable/v1/apps/${this.base_app_token}/tables/${table.table_id}/records?page_size=500${pageTokenExpr}`
            const jres = await fetchFeishuJsonWithRetry(url, {
                method: "get",
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            }, `writer list bitable records ${table.name || table.table_id}`)
            if (jres.code !== 0) {
                throw new Error(`[base] Failed to list records for ${table.name || table.table_id}: ${JSON.stringify(jres)}`)
            }
            const items = jres.data?.items || []
            if (!Array.isArray(items)) {
                throw new Error(`[base] Unexpected records payload for ${table.name || table.table_id}: ${JSON.stringify(jres)}`)
            }
            records.push(...items)
            pageToken = jres.data?.has_more ? jres.data.page_token : null
        } while (pageToken)
        return records
    }

    async __listed_docs() {
        const token = await this.tokenFetcher.token()
        const tables = await this.__base_tables(token)
        const records = []
        for (const table of tables) {
            records.push(...await this.__base_records(token, table))
        }
        this.records = records
    }

    async __is_to_publish (title, slug, token=null) {
        if ((slug || token) && fs.existsSync(this.docSourceDir)) {
            const baseSource = this.__fetch_base_source_meta(title, slug, token)
            if (baseSource) {
                if (baseSource.base_placement_type === 'section') {
                    return {
                        publish: this.__base_source_is_publishable(baseSource),
                        title: baseSource.title || title,
                        slug,
                        beta: null,
                        labels: baseSource.title || title,
                    }
                }
                if (baseSource.base_nav_ref) {
                    return {
                        publish: this.__base_nav_source_is_publishable(baseSource),
                        title: baseSource.title || title,
                        slug,
                        beta: this.__plain_value(baseSource.base_beta) || null,
                        channel: guidesRecordChannel(baseSource),
                        labels: this.__plain_value(baseSource.base_labels) || baseSource.title || title,
                    }
                }
                if (baseSource.base_nav_link) {
                    return {
                        publish: this.__base_nav_source_is_publishable(baseSource),
                        title: baseSource.title || title,
                        slug,
                        beta: this.__plain_value(baseSource.base_beta) || null,
                        channel: guidesRecordChannel(baseSource),
                        labels: this.__plain_value(baseSource.base_labels) || baseSource.title || title,
                    }
                }
                const shared = this.sharedBundle?.bundle.outcomes.find(outcome => outcome.record_id === baseSource.base_record_id)
                if (shared) {
                    const basePublishable = this.__base_source_is_publishable(baseSource)
                    return {publish: ['success', 'reused', 'inherited'].includes(shared.status) && basePublishable,
                        // A fallback shared parent still owns its Base-record
                        // subtree: traversal continues so Feishu-native children
                        // render and navigate, while the parent's own landing
                        // waits for the baseline restore.
                        traverseChildren: shared.status === 'fallback' && basePublishable,
                        title: baseSource.title || title, slug, beta: null, channel: guidesRecordChannel(baseSource),
                        labels: this.__plain_value(baseSource.base_labels) || baseSource.title || title}
                }
                const localizedOutcome = this.localizedBundle
                    ? require('./localizedPageBundle').outcomeForSource(this.localizedBundle, baseSource)
                    : null
                if (localizedOutcome) {
                    const basePublishable = this.__base_source_is_publishable(baseSource)
                    const currentTarget = String(this.targets || '').toLowerCase()
                    const currentManual = currentTarget === 'zilliz.paas' ? 'guides-byoc' : 'guides'
                    const outputs = localizedOutcome.status === 'fallback'
                        ? (localizedOutcome.baseline?.outputs || [])
                        : (localizedOutcome.outputs || [])
                    const publishesToManual = outputs.length > 0 ? outputs.some(out => out.manual === currentManual) : true
                    const publishableStatus = (['success', 'reused'].includes(localizedOutcome.status)
                        || (localizedOutcome.status === 'fallback' && Boolean(outputs.length > 0 ? outputs.length : localizedOutcome.baseline?.output)))
                        && publishesToManual
                    return {
                        publish: publishableStatus && basePublishable,
                        traverseChildren: localizedOutcome.status === 'fallback' && basePublishable && publishesToManual,
                        title: baseSource.title || title,
                        slug,
                        beta: this.__plain_value(baseSource.base_beta) || null,
                        channel: guidesRecordChannel(baseSource),
                        labels: this.__plain_value(baseSource.base_labels) || baseSource.title || title,
                    }
                }
                const cloudOutcome = this.cloudBundle
                    ? require('./cloudPageBundle').outcomeForSource(this.cloudBundle, baseSource)
                    : null
                if (cloudOutcome) {
                    const basePublishable = this.__base_source_is_publishable(baseSource)
                    const currentTarget = String(this.targets || '').toLowerCase()
                    const currentManual = currentTarget === 'zilliz.paas' ? 'guides-byoc' : 'guides'
                    const outputs = cloudOutcome.status === 'fallback'
                        ? (cloudOutcome.baseline?.outputs || [])
                        : (cloudOutcome.outputs || [])
                    const publishesToManual = outputs.some(out => out.manual === currentManual)
                    const publishableStatus = (['success', 'reused'].includes(cloudOutcome.status)
                        || (cloudOutcome.status === 'fallback' && Boolean(cloudOutcome.baseline?.outputs?.length)))
                        && publishesToManual
                    return {
                        publish: publishableStatus && basePublishable,
                        traverseChildren: cloudOutcome.status === 'fallback' && basePublishable && publishesToManual,
                        title: baseSource.title || title,
                        slug,
                        beta: this.__plain_value(baseSource.base_beta) || null,
                        channel: guidesRecordChannel(baseSource),
                        labels: this.__plain_value(baseSource.base_labels) || baseSource.title || title,
                    }
                }
                if (baseSource.base_nav_virtual) {
                    return {
                        publish: baseSource.base_placement_type
                            ? (this.__base_nav_source_is_publishable(baseSource) && !!baseSource.has_child)
                            : !!baseSource.has_child,
                        title: baseSource.title || title,
                        slug,
                        beta: this.__plain_value(baseSource.base_beta) || null,
                        channel: guidesRecordChannel(baseSource),
                        labels: this.__plain_value(baseSource.base_labels) || baseSource.title || title,
                    }
                }
                if (this.__has_base_publish_meta(baseSource)) {
                    return {
                        publish: this.__base_source_is_publishable(baseSource),
                        title: baseSource.title || title,
                        slug,
                        beta: this.__plain_value(baseSource.base_beta) || null,
                        channel: guidesRecordChannel(baseSource),
                        labels: this.__plain_value(baseSource.base_labels) || baseSource.title || title,
                    }
                }
            }
        }

        if (this.mediaResolver) {
            const error = new Error(`Offline render metadata is missing for ${token || slug || title}`)
            error.code = 'OFFLINE_METADATA_MISS'
            throw error
        }

        if (!this.records) {
            await this.__listed_docs()
        }

        const result = this.records.filter(record => {
            const docField = this.__doc_field(record.fields)
            if (!docField) return false

            const record_slug = this.__plain_value(record["fields"]["Slug"])
            const targetField = record.fields['Publish Targets'] || record.fields.Targets

            // Check publish eligibility via Status (new) or Progress (old)
            const status = this.__plain_value(record.fields.Status || record.fields.Progress)
            const isPublishable = ['Draft', 'Approved', 'Published', 'Publish', 'Reviewed'].includes(status)

            const docLink = this.__doc_link(docField) || ''
            const docTitle = this.__doc_title(docField)
            if (((docTitle === title && record_slug == slug) || (token && docLink.endsWith(token))) && targetField && isPublishable) {
                const targets = (targetField instanceof Array ? targetField : [targetField]).map(item => this.__plain_value(item)?.trim().toLowerCase())
                if (targets.includes(this.targets.toLowerCase())) {
                    return record
                }
            }
        })

        if (result.length > 0) {
            const fields = result[0].fields
            const docField = this.__doc_field(fields)
            return {
                publish: true,
                title: this.__doc_title(docField),
                slug: fields.Slug,
                beta: fields.Beta || null,
                channel: guidesRecordChannel({ fields }),
                notebook: fields.Notebook || null,
                labels: fields.Labels || null,
                keywords: fields.Keywords || null,
                description: fields.Description || null,
                tag: fields.Tag || null,
                addSince: fields['Added Since'] || null,
                lastModified: fields['Last Modified At'] || null,
                deprecateSince: fields['Deprecated Since'] || fields['Deprecate Since'] || null,
            }
        } else {
            return {
                publish: false,
            }
        }

    }

    // Include/exclude span resolution delegates to the shared build-side
    // resolver (reference/rest/includeSpans.js) — the third hand-kept copy of
    // this algorithm retired here. The reserved-channel guard and the
    // presentation cleanups below stay writer-local. One intentional behavior
    // change rides the shared module: an unclosed span now throws
    // REST_INCLUDE_SPAN_UNCLOSED instead of warn-and-garbling the tail.
    __filter_content (markdown, targets) {
        const text = typeof markdown === 'string' ? markdown : ''
        this.__reject_reserved_channel_targets(matchFilterTags(text))

        const resolved = resolveIncludeSpans(text, targets)
        return this.__lift_next_channel_tags_from_inline_code(
            resolved.replace(/(\s*\n){3,}/g, '\n\n')
                .replace(/<br>/g, '<br/>')
                .replace(/(<br\/>){2,}/, "<br/>")
                .replace("<br\/></p>", "</p>")
                .replace(/\n\s*<tr>\n(\s*<td.*><p><\/p><\/td>\n)*\s*<\/tr>/g, ''),
        );
    }

    // In Feishu's rich-text editor, typing `<NextChannel action="include|exclude">`
    // immediately before an inline-code token (or `</NextChannel>` immediately after
    // it) inherits the inline-code style on the tag, emitting shapes like
    // `` `<NextChannel action="exclude">custom_api_key`</NextChannel> ``. MDX parses
    // backticks before JSX and rejects the unmatched closing tag. Lift an unbalanced
    // leading open tag or trailing close tag outside the inline-code delimiters while
    // leaving balanced literal examples (both tags inside the same span) and fenced
    // code blocks untouched.
    __lift_next_channel_tags_from_inline_code (markdown) {
        if (typeof markdown !== 'string' || !markdown.includes('NextChannel')) return markdown
        const lines = markdown.split('\n')
        let fenceChar = null
        let fenceLen = 0
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i]
            const fenceMatch = line.match(/^\s*(`{3,}|~{3,})/)
            if (fenceMatch) {
                const marker = fenceMatch[1]
                if (!fenceChar) {
                    fenceChar = marker[0]
                    fenceLen = marker.length
                } else if (marker[0] === fenceChar && marker.length >= fenceLen && /^\s*(`{3,}|~{3,})\s*$/.test(line)) {
                    fenceChar = null
                    fenceLen = 0
                }
                continue
            }
            if (fenceChar || !line.includes('NextChannel') || !line.includes('`')) continue
            lines[i] = line.replace(/(`+)([^`\n]+?)\1/g, (full, ticks, inner) => {
                const hasOpen = /<NextChannel\b[^>]*>/.test(inner)
                const hasClose = inner.includes('</NextChannel>')
                if (hasOpen && hasClose) return full
                if (hasOpen) {
                    const openMatch = inner.match(/^(<NextChannel\s+action="(?:include|exclude)">)([\s\S]+)$/)
                    if (openMatch) return `${openMatch[1]}${ticks}${openMatch[2]}${ticks}`
                }
                if (hasClose) {
                    const closeMatch = inner.match(/^([\s\S]+)(<\/NextChannel>)$/)
                    if (closeMatch) return `${ticks}${closeMatch[1]}${ticks}${closeMatch[2]}`
                }
                return full
            })
        }
        return lines.join('\n')
    }

    // The include/exclude tags filter on the product/edition axis only. A
    // release-channel value there would silently vanish from every tree
    // (no product target is ever "current"/"next"); channel-gated blocks use
    // the dedicated <NextChannel action="include|exclude"> authoring tag,
    // which must survive scraping untouched for the runtime gate.
    __reject_reserved_channel_targets (matches) {
        for (const match of matches) {
            const target = match.target.trim().toLowerCase()
            if (target === 'next' || target === 'current') {
                throw new Error(`Reserved release-channel target "${match.target}" on <${match.tag}>: gate channel content with <NextChannel action="include|exclude"> instead`)
            }
        }
    }

    // Block-level channel tags pass through scraping as JSX and resolve to the
    // globally registered NextChannel component at MDX compile time. Structural
    // author errors must fail the fetch here rather than the site build, and
    // the tags are meaningless on a page whose front matter already deviates
    // from CURRENT: a NEXT page never renders on CURRENT deployments and a
    // RETIRE-IN-NEXT page never renders on NEXT deployments.
    __validate_next_channel_tags (markdown, channel) {
        const openMatches = [...markdown.matchAll(/<NextChannel\b([^>]*)>/g)]
        const closeMatches = [...markdown.matchAll(/<\/NextChannel>/g)]
        if (openMatches.length === 0 && closeMatches.length === 0) return

        if (channel === 'next') {
            throw new Error('Block-level <NextChannel> tags on a NEXT-channel page never render: gate the whole record via the Base Release Channel field, or set the record to CURRENT and tag only the staged blocks')
        }
        if (channel === 'retire-in-next') {
            throw new Error('Block-level <NextChannel> tags on a RETIRE-IN-NEXT page never render: the page ships its final CURRENT wording and is removed wholesale, so untag the blocks or keep the record CURRENT until the content is final')
        }
        if (openMatches.length !== closeMatches.length) {
            throw new Error(`Unbalanced <NextChannel> tags: ${openMatches.length} opening vs ${closeMatches.length} closing`)
        }
        for (const match of openMatches) {
            if (!/^\s+action="(include|exclude)"\s*$/.test(match[1])) {
                throw new Error(`Invalid ${match[0]}: the action attribute must be exactly "include" or "exclude"`)
            }
        }
        let depth = 0
        for (const event of markdown.matchAll(/<NextChannel\b[^>]*>|<\/NextChannel>/g)) {
            depth += event[0].startsWith('</') ? -1 : 1
            if (depth > 1) throw new Error('Nested <NextChannel> tags are not supported')
        }
    }

    // remark-math pairs `$` delimiters across JSX tags, so two inline-code
    // chips whose text starts with `$` swallow the tags between them into one
    // math node and render as broken pseudo-math on the site. The Feishu
    // source is innocent: this shape is emitted by the writer (markdown-it
    // turns backtick chips into raw <code> tags). The repair is exact and
    // lossless — escaping the paired dollars renders the original text again —
    // so never fail the run for this; warn with attribution so the emitting
    // path gets fixed instead.
    async __repair_accidental_math_spans (markdown, slug) {
        const {markdown: repaired, repaired: spans, remaining} = await repairAccidentalMathSpans(markdown)
        if (spans.length > 0) {
            console.warn(`[__write_page] "${slug}": repaired ${spans.length} accidental math span(s): ${spans.map(span => JSON.stringify(String(span.value).slice(0, 80))).join('; ')}; escape dollars in the emitting writer path (see renderMarkdownHtml's code_inline rule)`)
        }
        if (remaining.length > 0) {
            console.warn(`[__write_page] "${slug}": accidental math span(s) survived the repair: ${remaining.map(span => JSON.stringify(String(span.value).slice(0, 80))).join('; ')}`)
        }
        return repaired
    }

    __parse_channel_code_directive (line) {
        const body = '(next|current)-channel-(next-line|start|end)'
        const sources = [
            `^(\\s*)#\\s*${body}\\s*$`,
            `^(\\s*)//\\s*${body}\\s*$`,
            `^(\\s*)/\\*\\s*${body}\\s*\\*/\\s*$`,
            `^(\\s*)<!--\\s*${body}\\s*-->\\s*$`,
            `^(\\s*)\\{/\\*\\s*${body}\\s*\\*/\\}\\s*$`,
        ]
        for (const source of sources) {
            const match = line.match(new RegExp(source))
            if (match) return { channel: match[2], operation: match[3] }
        }
        return null
    }

    // Channel code directives ride the generated fences to the runtime
    // renderer and the static AI surfaces; structural author errors must fail
    // the Fetch here instead of silently hiding or revealing the wrong lines.
    __validate_channel_code_directives (markdown) {
        const fences = markdown.match(/```[\s\S]*?```|~~~[\s\S]*?~~~/g) || []
        for (const fence of fences) {
            if (!/(next|current)-channel-(next-line|start|end)/.test(fence)) continue
            let active = null
            let pending = null
            for (const line of fence.split('\n')) {
                const directive = this.__parse_channel_code_directive(line)
                if (!directive) {
                    pending = null
                    continue
                }
                if (pending) throw new Error('A channel code next-line directive must be followed by a code line')
                if (directive.operation === 'next-line') {
                    pending = directive.channel
                    continue
                }
                if (directive.operation === 'start') {
                    if (active) throw new Error('Nested channel code regions are not supported')
                    active = directive.channel
                    continue
                }
                if (!active) throw new Error('Channel code end directive without a matching start')
                if (active !== directive.channel) throw new Error(`Channel code end directive mismatched: region "${active}" closed by "${directive.channel}"`)
                active = null
            }
            if (active) throw new Error(`Unclosed channel code region "${active}" at the end of a code block`)
        }
    }

    __extract_description(markdown) {
        const content = markdown.split('\n')
        const titleIndex = content.findIndex(line => line.startsWith('# '))
        if (titleIndex === -1) return "(placeholder)"

        let jsxDepth = 0
        for (let i = titleIndex + 1; i < content.length; i++) {
            const line = content[i].trim()
            if (!line) continue
            if (/^import\s/.test(line)) continue
            if (/^<([A-Z][A-Za-z0-9]*)\b[^>]*\/>$/.test(line)) continue

            const open = line.match(/^<([A-Z][A-Za-z0-9]*)\b[^>]*>$/)
            if (open) {
                if (!line.includes(`</${open[1]}>`)) jsxDepth++
                continue
            }
            if (jsxDepth > 0) {
                if (/^<\/[A-Z][A-Za-z0-9]*>$/.test(line)) jsxDepth--
                continue
            }
            if (/^<\/?[A-Z][A-Za-z0-9]*\b/.test(line)) continue
            if (/^#+\s/.test(line)) break

            // Description front matter feeds SEO, llms.txt, and structured
            // data — all static CURRENT-view surfaces — so inline channel
            // gates resolve here: staged spans drop, replaced wording unwraps.
            const description = line
                .replace(/<NextChannel action="include">[\s\S]*?<\/NextChannel>/g, '')
                .replace(/<NextChannel action="exclude">([\s\S]*?)<\/NextChannel>/g, '$1')
                .replace(/\s{2,}/g, ' ')
                .trim()
            if (description) return description
        }

        return "(placeholder)"
    }

    async __render_page_markdown(title, token, slug, validationChannel) {
        this.code_tab_doc = { title, token }
        let markdown = await this.__markdown()
        this.code_tab_doc = null
        markdown = this.__filter_content(markdown, this.targets)
        this.__validate_next_channel_tags(markdown, validationChannel)
        this.__validate_channel_code_directives(markdown)
        markdown = markdown.replace(/(\s*\n){3,}/g, '\n\n').replace(/(<br\/>){2,}/, "<br/>").replace(/<br>/g, '<br/>');
        markdown = markdown.replace(/^[\||\s][\s|\||<br\/>]*\|\n/gm, '')
        markdown = markdown.replace(/\s*<tr>\n(\s*<td>(<br\/>)*<\/td>\n)*\s*<\/tr>/g, '')
        markdown = this.__example_http_urls(markdown)
        markdown = await this.__mdx_patches(markdown)
        markdown = await this.__repair_accidental_math_spans(markdown, slug)
        return markdown
    }

    async __write_page({title, suffix, slug, beta, channel, pairedNext=null, notebook, addedSince, lastModified, deprecateSince, path, type, token, sidebar_position, sidebar_label, keywords, doc_card_list}) {
        let markdown = await this.__render_page_markdown(title, token, slug, pairedNext ? 'retire-in-next' : channel)
        const description = this.__extract_description(markdown)
        const combinedBlocks = [...(this.blocks || [])]

        if (pairedNext?.nextSource?.blocks?.items) {
            const savedPageBlocks = this.page_blocks
            const savedBlocks = this.blocks
            const savedPageToken = this.currentPageToken
            try {
                this.page_blocks = pairedNext.nextSource.blocks.items
                this.currentPageToken = pairedNext.nextToken
                const nextPage = this.page_blocks.find(block => block.block_type == 1)
                if (nextPage?.children) {
                    this.blocks = nextPage.children.map(child => this.__retrieve_block_by_id(child))
                    combinedBlocks.push(...this.blocks)
                    const nextTitle = pairedNext.nextSource.title || pairedNext.nextSource.name || title
                    const nextMarkdown = await this.__render_page_markdown(nextTitle, pairedNext.nextToken, slug, 'next')
                    markdown = `<NextChannel action="exclude">\n\n${markdown.trim()}\n\n</NextChannel>\n\n<NextChannel action="include">\n\n${nextMarkdown.trim()}\n\n</NextChannel>`
                }
            } finally {
                this.page_blocks = savedPageBlocks
                this.blocks = savedBlocks
                this.currentPageToken = savedPageToken
            }
        }

        // Auto-detect release notes and assign them to the releases sidebar
        const isReleaseNote = String(path || '').includes('release-notes') || String(slug || '').includes('release-notes')
        const displayedSidebar = isReleaseNote ? 'releasesSidebar' : this.displayedSidebar

        let front_matter = this.__front_matters(
            title,
            suffix,
            slug,
            beta,
            notebook,
            type,
            token,
            sidebar_position,
            sidebar_label,
            keywords,
            displayedSidebar,
            description,
            channel,
            {
                hideTitle: Boolean(pairedNext),
                nextToken: pairedNext?.nextToken || null,
            },
        )

        let tabs = markdown.split('\n').filter(line => {
            return line.trim().startsWith("<Tab")
        }).length

        const savedBlocksForImports = this.blocks
        this.blocks = combinedBlocks.filter(Boolean)
        let imports = this.__imports(tabs > 0)
        this.blocks = savedBlocksForImports

        if (doc_card_list) {
            markdown += "\n\nimport DocCardList from '@theme/DocCardList';\n\n<DocCardList />"
        }

        var file_path = `${path}/${slug}.md`

        if (this.targets.split('.').includes('zilliz')) {
            markdown = markdown.replace(/http:\/\/localhost:19530/g, 'YOUR_CLUSTER_ENDPOINT')
            markdown = markdown.replace(/127.0.0.1:19530/g, 'YOUR_CLUSTER_ENDPOINT')
            markdown = markdown.replace(/localhost:19530/g, 'YOUR_CLUSTER_ENDPOINT')
            markdown = markdown.replace(/root:Milvus/g, 'YOUR_CLUSTER_TOKEN')
        }

        if (this.targets.split('.').includes('milvus')) {
            markdown = markdown.replace(/YOUR_CLUSTER_ENDPOINT/g, 'http://localhost:19530')
            markdown = markdown.replace(/YOUR_CLUSTER_TOKEN/g, 'root:Milvus')
        }

        if (slug === 'home') {
            let description = this.__extract_description(markdown)

            // remove title
            markdown = markdown.split('\n').filter(line => line !== `# ${title}`).join('\n');

            // remove description
            markdown = markdown.split('\n').filter(line => line !== description).join('\n');

            // add imports
            imports = [...imports.split('\n'), ...[
                "\n\nimport Hero from '@site/src/components/Hero';",
                "\n\nimport Bars from '@site/src/components/Bars';",
                "\n\nimport Blocks from '@site/src/components/Blocks';",
                "\n\nimport Cards from '@site/src/components/Cards';",
                "\n\nimport Stories from '@site/src/components/Stories';",
                "\n\nimport Banner from '@site/src/components/Banner';"
            ]].join('\n');
        }

        if (markdown.match(/\<Supademo/g)) {
            imports = imports + "\n\nimport Supademo from '@site/src/components/Supademo';"
        }

        if (markdown.match(/\<Grid/g)) {
            imports = imports + "\n\nimport Grid from '@site/src/components/Grid';"
        }

        if (markdown.match(/\<FeatureCardGrid/g)) {
            imports = imports + "\n\nimport FeatureCardGrid, { FeatureCard } from '@site/src/components/FeatureCardGrid';"
        }

        if (markdown.match(/\<Procedures/g)) {
            imports = imports + "\n\nimport Procedures from '@site/src/components/Procedures';"
        }

        if (path) {
            this.__assert_feishu_write_not_shared({ path, slug, token })
            front_matter = front_matter.split('\n')
            front_matter.splice(5, 0, `added_since: ${addedSince ? addedSince : 'FALSE'}`)
            front_matter.splice(6, 0, `last_modified: ${lastModified ? lastModified : 'FALSE'}`)
            front_matter.splice(7, 0, `deprecate_since: ${deprecateSince ? deprecateSince : 'FALSE'}`)
            front_matter = front_matter.join('\n')

            this.__remove_stale_token_files(token, file_path)
            fs.writeFileSync(file_path, front_matter + '\n\n' + imports + '\n\n' + markdown)
        } else {
            return {
                front_matter,
                imports,
                markdown
            }
        }
    }

    __front_matters (title, suffix, slug, beta, notebook, type, token, sidebar_position=undefined, sidebar_label="", keywords="", displayed_sidebar=this.displayedSidebar, description="", channel=null, { hideTitle = false, nextToken = null } = {}) {
        let hide_title = hideTitle ? "hide_title: true" : '';
        let hide_toc = '';

        if (keywords) {
            // keywords = keywords + ',' + this.keyword_picker().join(',')
            keywords = "keywords: \n  - " + keywords.split(',').map(item => item.trim()).join('\n  - ') + '\n'
        } else {
            keywords = ''
        }

        if (displayed_sidebar === 'default') {
            displayed_sidebar = `displayed_sidebar: ${displayed_sidebar}\n`
        } else if (displayed_sidebar === 'releasesSidebar') {
            // Release notes use a dedicated sidebar but keep their original slug
            displayed_sidebar = `displayed_sidebar: ${displayed_sidebar}\n`
        } else {
            slug = `${displayed_sidebar.replace('Sidebar', '').trim()}/${slug}`
            displayed_sidebar = `displayed_sidebar: ${displayed_sidebar}\n`
        }

        if (description) {
            description = description.trim().replace('\n', '|').replace(/\[(.*)\]\(.*\)/g, '$1').replace(':', '').replace(/\*+|_+/g, '')
            description = description.replace(/<\/?[^>]+>/g, '').trim()
            if (description.length === 0) {
                description = title
            }
        }

        if (slug === 'home') {
            hide_title = "hide_title: true";
            hide_toc = "hide_table_of_contents: true";
        }

        let front_matter = '---\n' +
        `title: ${this.__yaml_string(`${title} | ${suffix}`)}` + '\n' +
        `slug: /${slug}` + '\n' +
        `sidebar_label: ${this.__yaml_string(sidebar_label ? sidebar_label : title)}` + '\n' +
        `beta: ${beta ? beta : 'FALSE'}` + '\n' +
        `notebook: ${notebook ? notebook : 'FALSE'}` + '\n' +
        `${['next', 'retire-in-next'].includes(channel) ? `channel: ${channel}\nsidebar_custom_props:\n  channel: ${channel}\n` : ''}` +
        `description: ${this.__yaml_string(`${description} | ${suffix}`)}` + '\n' +
        `type: ${type}` + '\n' +
        `token: ${token}` + '\n' +
        `${nextToken ? `next_token: ${nextToken}\n` : ''}` +
        `sidebar_position: ${sidebar_position}` + '\n' +
        keywords +
        displayed_sidebar + '\n' +
        `${hide_title ? hide_title  + '\n' : ''}` +
        `${hide_toc ? hide_toc  + '\n' : ''}` +
        '---'

        return front_matter
    }

    __yaml_string(value) {
        return JSON.stringify(String(value ?? '').replace(/\r?\n/g, '|'))
    }

    __imports (cond=null) {
        let block_types = this.blocks.map(block => {
            return this.block_types[block.block_type - 1]
        }).join('')

        if (block_types.match(/(code){2,}/g) || cond) {
            return ["import Admonition from '@theme/Admonition';", "import Tabs from '@theme/Tabs';",
            "import TabItem from '@theme/TabItem';"].join('\n')
        }

        return "import Admonition from '@theme/Admonition';" + "\n"
    }

    async __markdown(blocks=null, indent=0) {
        const markdown = [];
        const idt = " ".repeat(indent);
        let nextGridFeatureCardConfig = null;
        if (blocks === null) {
            blocks = this.blocks;
            markdown.push(await this.__page(this.page_blocks[0]['page']));
        }

        blocks = blocks.flatMap((block, index) => {
            const blockType = block ? this.block_types[block['block_type'] - 1] : null
            const nextBlock = blocks[index + 1]
            const nextType = nextBlock ? this.block_types[nextBlock['block_type'] - 1] : null
            if (blockType !== 'source_synced' || nextType !== 'code') return [block]

            const children = (block.children || []).map(child => this.__retrieve_block_by_id(child)).filter(Boolean)
            const lastChild = children.at(-1)
            const lastChildType = lastChild ? this.block_types[lastChild['block_type'] - 1] : null
            return lastChildType === 'code' ? children : [block]
        })
    
        for (let idx = 0; idx < blocks.length; idx++) {
            const block = blocks[idx];
            if (!block) {
                continue;
            }
            console.log(block['block_id'], this.block_types[block['block_type']-1], block['block_type']);
            const blockType = this.block_types[block['block_type'] - 1];

            if (blockType === undefined) {
                nextGridFeatureCardConfig = null;
                markdown.push('[Unsupported block type]');
            } else if (blockType === 'text') {
                let content = await this.__text(block['text']);
                if (content.trim().indexOf('\n') > 0) {
                    content = content.split('\n').map(line => idt + line).join('\n');
                } else {
                    content = idt + content;
                }

                const featureCardGridMarker = this.__parse_feature_card_grid_marker(content);
                if (featureCardGridMarker) {
                    nextGridFeatureCardConfig = featureCardGridMarker;
                    continue;
                }

                if (content.trim() !== '') {
                    nextGridFeatureCardConfig = null;
                }

                markdown.push(content);
            } else if (blockType.includes('heading')) {
                nextGridFeatureCardConfig = null;
                const level = parseInt(blockType.slice(-1));
                markdown.push(idt + await this.__heading(block[`heading${level}`], level));
            } else if (blockType === 'bullet') {
                nextGridFeatureCardConfig = null;
                markdown.push(await this.__bullet(block, indent));
            } else if (blockType === 'ordered') {
                nextGridFeatureCardConfig = null;
                markdown.push(await this.__ordered(block, indent));
            } else if (blockType === 'code') {
                nextGridFeatureCardConfig = null;
                markdown.push(await this.__code(block['code'], indent, blocks, idx));
            } else if (blockType === 'quote_container') {
                nextGridFeatureCardConfig = null;
                markdown.push(await this.__quote(block, indent));
            } else if (blockType === 'image') {
                nextGridFeatureCardConfig = null;
                markdown.push(idt + (await this.__image(block['image'])));
            } else if (blockType === 'iframe') {
                nextGridFeatureCardConfig = null;
                markdown.push(idt + (await this.__iframe(block)));
            } else if (blockType === 'table') {
                nextGridFeatureCardConfig = null;
                markdown.push(await this.__table(block['table'], indent));
            } else if (blockType === 'sheet') {
                nextGridFeatureCardConfig = null;
                markdown.push(await this.__sheet(block['sheet'], indent));
            } else if (blockType === 'callout') {
                nextGridFeatureCardConfig = null;
                markdown.push(await this.__callout(block, indent));
            } else if (blockType === 'board') {
                nextGridFeatureCardConfig = null;
                markdown.push(await this.__board(block['board'], indent));
            } else if (blockType === 'grid') {
                markdown.push(await this.__grid(block, indent, nextGridFeatureCardConfig));
                nextGridFeatureCardConfig = null;
            } else if (blockType === 'add_ons') {
                nextGridFeatureCardConfig = null;
                // supademo add-ons
                if (block['add_ons']['component_type_id'] === 'blk_682093ba9580c002363b9dc3') {
                    markdown.push(await this.__supademo(block['add_ons'], indent));
                }
            } else if (blockType === 'source_synced') {
                nextGridFeatureCardConfig = null;
                markdown.push(await this.__source_synced(block, indent));
            } else if (block['block_type'] === 999 && block['children']) {
                nextGridFeatureCardConfig = null;
                const children = block['children'].map(child => {
                    return this.__retrieve_block_by_id(child)
                })
                markdown.push(await this.__markdown(children, indent));
            } else {
                nextGridFeatureCardConfig = null;
                console.log(`Unprocessed: ${block['block_id']}`);
            }
        }
    
        return markdown.join('\n\n')
            .replace(/(\s*\n){3,}/g, '\n\n')
            .replace(/<br>/g, '<br/>')
            .replace(/(<br\/>){2,}/g, '<br>')
            .replace("<br\/></p>", "</p>")
            .replace(/\n\s*<tr>\n(\s*<td.*><p><\/p><\/td>\n)*\s*<\/tr>/g, '');
    }

    __example_http_urls(content) {
        const codeBlocks = getFencedCodeRanges(content);

        // Helper to check if a position is inside any code block
        function isInCodeBlock(pos) {
            return codeBlocks.some(block => pos >= block.start && pos < block.end);
        }

        const codeSpanRegex = /`[^`\n]+`/g;
        let match;
        while ((match = codeSpanRegex.exec(content)) !== null) {
            if (!isInCodeBlock(match.index)) {
                codeBlocks.push({ start: match.index, end: match.index + match[0].length });
            }
        }

        // Match URLs, including those containing <, >, [, ], {, }
        const urlRegex = /https?:\/\/[^\s'")]+/g;
        let result = '';
        let lastIndex = 0;

        // Find all URLs and process those outside code blocks
        while ((match = urlRegex.exec(content)) !== null) {
            const urlStart = match.index;
            const urlEnd = urlStart + match[0].length;

            // Append content before the URL
            result += content.slice(lastIndex, urlStart);

            if (!isInCodeBlock(urlStart)) {
                // Keep example URLs intact and let MDX patching handle escaping/safety.
                result += match[0];
            } else {
                // Inside code block, leave as is
                result += match[0];
            }

            lastIndex = urlEnd;
        }

        // Append remaining content
        result += content.slice(lastIndex);

        return result;
    }

    async __mdx_patches(content) {
        // Delegate to the single canonical MDX patching pipeline in validate.cjs.
        // repairEndTagMismatch: true preserves the fetch-path behavior of repairing
        // mismatched closing tags; the translation path passes this option off and
        // instead reverts the file for retranslation.
        return applyMdxPatches(content, { repairEndTagMismatch: true });
    }

    async __page(page) {
        return '# ' + await this.__text_elements(page['elements']);
    }

    async __text(text) {
        return await this.__text_elements(text['elements']);
    }

    async __heading(heading, level) {
        // Repair a translation-mangled heading anchor before rendering. Feishu
        // stores the "{#slug}" anchor as a standalone trailing text_run, and the
        // translation service occasionally drops the leading '#', leaving a bare
        // "{slug}". Unrepaired, that compiles as a JS subtraction expression and
        // crashes SSG with "ReferenceError" (see the zh-CN
        // "connect-to-serving-cluster" regression). Only a standalone trailing
        // brace group matching the ASCII anchor-slug pattern is restored; literal
        // placeholders (e.g. "{参数}" or "{age}") are left for the brace-escaping
        // pass in the MDX patcher to handle as plain text.
        const elements = heading['elements'] || [];
        const last = elements[elements.length - 1];
        if (last && last.text_run && /^\{[a-z0-9][a-z0-9-]*\}$/.test(last.text_run.content)) {
            last.text_run.content = '{#' + last.text_run.content.slice(1);
        }

        let content = await this.__text_elements(elements)
        content = this.__clean_headings(content)
        content = this.__stripHeadingEmphasis(content)

        // An empty anchor marker ("{#}") either survived a translation that
        // dropped the id, or was minted by the append below when slugify strips
        // a CJK-only heading (observed on zh-CN membership-match: slugify
        // ('概述') === ''). No parser consumes an empty id, so published markdown
        // renders it as literal "{#}". Drop a trailing empty marker, then only
        // append when the slug is non-empty; bare CJK headings fall back to the
        // SSG slugger instead.
        content = content.replace(/\s*\{#\s*}$/, '')

        if (content.length > 0) {

            if (content.indexOf('{#') < 0) {
                let slug = this.__heading_slug(content)
                if (slug) {
                    return '#'.repeat(level) + ' ' + content + '{#'+slug+'}';
                }
                return '#'.repeat(level) + ' ' + content;
            } else {
                return '#'.repeat(level) + ' ' + content;
            }
        } else {
            return '';
        }
    }

    __clean_headings(content) {
        // filter content 
        content = this.__filter_content(content, this.targets)
        // Remove HTML tags without interpreting literal operators in inline code
        // (for example `<` or `<=`) as tag markup. Inline-code content is already
        // MDX-safe and must remain intact so custom `{#...}` anchors stay attached
        // to the complete heading text.
        const inlineCode = []
        content = content.replace(/(`+[^`\n]+`+)/g, match => {
            const index = inlineCode.push(match) - 1
            return `\uE000${index}\uE001`
        })
        content = content.replace(/<\/?[^>]+(>|$)/g, "")
        content = content.replace(/\uE000(\d+)\uE001/g, (_, index) => inlineCode[Number(index)])
        // remove trailing and leading spaces
        content = content.trim()

        return content
    }

    __clean_heading_title_for_slug(content) {
        // Kept in step with CLOUD_HEADING_VISIBILITY_SUFFIX in
        // docs-tooling/src/shared-docs/core/links/anchors.ts: the two slug
        // implementations are asserted equal, so the alternation must match.
        // A heading may carry a visibility tag ("| PUBLIC") or a version scope
        // ("| Milvus 3.0.7"); leaving either in puts "or" into the slug where
        // the "|" separator was.
        return String(content || '')
            .replace(/\\?\{#[^}]+}/g, '')
            .replace(/\s*\|\s*(?:(?:PUBLIC|PRIVATE|ONDEMAND|ON REQUEST|BYOC|CLOUD)|Milvus\s+\d+(?:\.\d+)*[^|]*?)\s*$/i, '')
            .trim()
    }

    __heading_slug(content) {
        const customId = String(content || '').match(/\{#([^}]+)}/)
        if (customId) return customId[1]
        return slugify(this.__clean_heading_title_for_slug(content), { lower: true, strict: true })
    }

    async __bullet(block, indent) {
        let children = ''
        if (block.children) {
            children = block.children.map(child => {
                return this.__retrieve_block_by_id(child)
            })
            children = await this.__markdown(children, indent+4)
        }

        let content = await this.__text_elements(block['bullet']['elements'])
        content = this.__list_item_content(content, indent)

        return ' '.repeat(indent) + '- ' + content + '\n\n' + children;
    }

    __list_item_content(content, indent) {
        return content.replace(/\r?\n/g, `<br/>\n${' '.repeat(indent + 2)}`)
    }

    async __ordered(block, indent) {
        let children = ''
        if (block.children) {
            children = block.children.map(child => {
                return this.__retrieve_block_by_id(child)
            })
            children = await this.__markdown(children, indent+4)
        }

        let content = await this.__text_elements(block['ordered']['elements'])

        return ' '.repeat(indent) + '1. ' + content + '\n\n' + children;
    }

    /**
     * Convert showdown HTML to MDX-safe content for use inside JSX components.
     * - Replaces <pre><code> blocks with markdown fenced code blocks
     * - Escapes { and } outside <code> inline spans
     */
    __showdownToMdxSafe(html) {
        // Escape { and } outside <code>...</code> and <pre>...</pre> spans first
        // (before converting <pre><code> to fences, so code content is still protected)
        const parts = html.split(/(<(?:code|pre)(?:\s[^>]*)?>[\s\S]*?<\/(?:code|pre)>)/g);
        html = parts.map((part, i) => {
            if (i % 2 === 0) {
                return part.replace(/\{/g, '\\{').replace(/\}/g, '\\}');
            }
            return part;
        }).join('');

        // Convert <pre><code class="lang language-lang">...</code></pre> to fenced code blocks
        html = html.replace(/<pre><code(?:\s+class="([^"]*)")?>([\s\S]*?)<\/code><\/pre>/g, (match, classAttr, code) => {
            let lang = '';
            if (classAttr) {
                const langMatch = classAttr.match(/(?:^|\s)language-(\S+)/);
                lang = langMatch ? langMatch[1] : (classAttr.split(/\s+/)[0] || '');
            }
            const decoded = code.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"');
            return '\n' + createFencedCodeBlock(decoded, lang, 0);
        });

        return html;
    }

    __escapeJsxAttribute(value) {
        return String(value ?? '')
            .replace(/&/g, '&amp;')
            .replace(/"/g, '&quot;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
    }

    // Admonition titles render as plain headings (already font-weight: 600 via
    // theme styles), so emphasis markers must be stripped instead of preserved.
    // Stripping at normalization time also lets type detection match styled
    // Chinese keywords (e.g. **警告**) instead of falling through to info.
    __stripMarkdownStyles(text) {
        return String(text ?? '')
            .replace(/\*\*([^*]+)\*\*/g, '$1')
            .replace(/\*([^*\s][^*]*)\*/g, '$1')
            .replace(/~~([^~]+)~~/g, '$1')
            .replace(/`([^`]+)`/g, '$1')
            .trim()
    }

    // Headings already carry strong typography via site CSS, so emphasis
    // markers only produce nested <strong>/<em> inside an already-bold heading.
    // Inline code is preserved: headings like "Update `data.tf`" legitimately
    // render and keep their semantic code style.
    __stripHeadingEmphasis(text) {
        return String(text ?? '')
            .replace(/\*\*([^*]+)\*\*/g, '$1')
            .replace(/\*([^*\s][^*]*)\*/g, '$1')
            .replace(/~~([^~]+)~~/g, '$1')
    }

    __normalizeAdmonitionBody(lines) {
        let body = Array.isArray(lines) ? lines.join('\n') : String(lines ?? '')
        let bodyLines = body.split('\n')

        while (bodyLines.length && bodyLines[0].trim() === '') bodyLines.shift()
        while (bodyLines.length && bodyLines[bodyLines.length - 1].trim() === '') bodyLines.pop()

        const indents = bodyLines
            .filter(line => line.trim() !== '')
            .map(line => line.match(/^ */)[0].length)
        const commonIndent = indents.length ? Math.min(...indents) : 0

        if (commonIndent > 0) {
            bodyLines = bodyLines.map(line => line.startsWith(' '.repeat(commonIndent)) ? line.slice(commonIndent) : line)
        }

        return bodyLines.join('\n')
    }

    __admonitionMarkdown({ type, title, bodyLines, indent }) {
        const pad = ' '.repeat(indent)
        const body = this.__normalizeAdmonitionBody(bodyLines)
        const bodyWithIndent = body ? body.split('\n').map(line => pad + line).join('\n') : ''
        const titleAttr = this.__escapeJsxAttribute(title || 'Notes')

        return [
            `${pad}<Admonition type="${type}" title="${titleAttr}">`,
            '',
            bodyWithIndent,
            '',
            `${pad}</Admonition>`,
        ].join('\n').replace(/(\s*\n){3,}/g, `\n${pad}\n`)
    }

    __stripLeadingEmoji(text) {
        return String(text ?? '').replace(LEADING_EMOJI_CLUSTER, '')
    }

    __normalize_admonition_title(rawTitle, bodyLines) {
        const title = this.__stripLeadingEmoji(this.__stripMarkdownStyles(rawTitle));
        const body = Array.isArray(bodyLines) ? [...bodyLines] : [];
        const titleLooksLikeSentence = title.length > 72 || /[.!?]$/.test(title) || /\[[^\]]+\]\([^)]+\)/.test(title) || /`/.test(title);

        if (titleLooksLikeSentence) {
            return {
                title: '',
                body: [title, ...body].filter(line => line !== undefined && line !== null),
            };
        }

        return { title, body };
    }

    __is_destructive_admonition(text) {
        return /cannot be undone|removed immediately|drop .*database|delete .*volume/i.test(String(text || ''));
    }

    __admonition_meta({ emoji, rawTitle, bodyLines }) {
        const normalized = this.__normalize_admonition_title(rawTitle, bodyLines);
        const titleText = normalized.title;
        const combinedText = [titleText, ...normalized.body].join(' ');
        const lowerTitle = titleText.toLowerCase();

        if (this.__is_destructive_admonition(combinedText)) {
            return {
                type: 'danger',
                title: titleText && !['warning', 'warn', 'caution'].includes(lowerTitle) ? titleText : 'Danger',
                body: normalized.body,
            };
        }

        if (emoji === 'construction' || ['warning', 'warn', 'caution', '警告'].includes(lowerTitle)) {
            return {
                type: 'warning',
                title: titleText && !['warn'].includes(lowerTitle) ? titleText : 'Warning',
                body: normalized.body,
            };
        }

        return {
            type: 'info',
            title: titleText || 'Note',
            body: normalized.body,
        };
    }

    async __callout(block, indent) {
        let children = []
        if (block.children) {
            children = block.children.map(child => {
                return this.__retrieve_block_by_id(child)
            })

            children = await this.__markdown(children, indent)
            children = this.__filter_content(children, this.targets)
            children = children.split('\n')
        }

        let emoji = block['callout']['emoji_id']

        const meta = this.__admonition_meta({
            emoji,
            rawTitle: children[0],
            bodyLines: children.slice(1),
        });

        return this.__admonitionMarkdown({
            indent,
            type: meta.type,
            title: meta.title,
            bodyLines: meta.body,
        })
    }

    __infer_code_language(elements) {
        const text = String(elements || '').trim();
        if (!text) return null;

        if (/^(?:from\s+pymilvus\s+import|import\s+pymilvus\b|collections\s*=|print\()/m.test(text)) {
            return 'Python';
        }
        if (/^(?:import\s+io\.milvus\.|import\s+java\.|String\s+[A-Z_]+\s*=|[A-Za-z0-9_<>]+\s+\w+\s*=\s*\w+\.builder\(\))/m.test(text)) {
            return 'Java';
        }
        if (/^(?:import\s+"github\.com\/milvus-io\/milvus|client,\s*err\s*:=|.*:=\s*milvusclient\.New\()/m.test(text)) {
            return 'Go';
        }
        if (/^(?:const\s+\{\s*MilvusClient\s*\}\s*=\s*require\(|import\s+\{?\s*MilvusClient\b|const\s+\w+\s*=)/m.test(text)) {
            return 'JavaScript';
        }
        if (/^(?:curl\s+|zilliz\s+|export\s+[A-Z_]+=)/m.test(text)) {
            return 'Bash';
        }

        return null;
    }

    __code_plain_text(code) {
        return (code?.elements || [])
            .map(element => element.text_run?.content || '')
            .join('')
            .replaceAll('&#36;', '$')
    }

    __code_language(code, renderedElements=null) {
        const explicit = code?.style?.language ? this.code_langs[code.style.language] : null
        return explicit || this.__infer_code_language(renderedElements ?? this.__code_plain_text(code))
    }

    async __code(code, indent, blocks, idx = -1) {
        let elements = (await Promise.all(code['elements'].map( async x => {
            let content = await this.__text_run(x, code['elements'], true)
            content = content.replaceAll('&#36;', '$')
            return content
        }))).join('')
        let lang = this.__code_language(code, elements) || 'plaintext'
        elements = filterCodeVariants(elements, this.targets)

        const group = this.__code_tab_group(blocks, idx)
        if (!group) {
            return this.__code_block_split(elements, indent, lang);
        }
        const position = idx === group.start ? 'first' : (idx === group.end ? 'last' : 'middle')
        return this.__code_block_split(elements, indent, lang, position, position === 'first' ? this.__code_tab_values(group) : null);
    }

    __is_code_block(block) {
        return block != null && this.block_types[block['block_type'] - 1] === 'code'
    }

    // A tab group is a maximal span of adjacent code blocks that all join the
    // tabs. A block joins when its language is detected and unique within its
    // consecutive code run — no language allowlist, so a newly added SDK
    // language joins automatically. Plaintext/undetected blocks and blocks
    // whose language repeats in the run stay outside as bare fences, closing
    // the tabs before them and reopening a new group afterwards; repeated
    // languages would otherwise produce duplicate tab values, which Docusaurus
    // rejects at SSG time. __warn_code_tab_exclusion reports both cases.
    __code_tab_group(blocks, idx) {
        if (!Array.isArray(blocks) || idx < 0 || !this.__is_code_block(blocks[idx])) {
            return null
        }

        let runStart = idx
        while (runStart > 0 && this.__is_code_block(blocks[runStart - 1])) runStart -= 1
        let runEnd = idx
        while (runEnd < blocks.length - 1 && this.__is_code_block(blocks[runEnd + 1])) runEnd += 1

        const runLangs = []
        for (let i = runStart; i <= runEnd; i++) {
            runLangs.push(this.__code_language(blocks[i].code))
        }

        const joins = (position) => {
            const runLang = runLangs[position]
            if (!runLang || runLang.toLowerCase() === 'plaintext') return false
            return runLangs.filter(l => l === runLang).length === 1
        }

        if (!joins(idx - runStart)) {
            this.__warn_code_tab_exclusion(blocks[idx], idx - runStart, runLangs, joins)
            return null
        }

        let start = idx
        while (start > runStart && joins(start - 1 - runStart)) start -= 1
        let end = idx
        while (end < runEnd && joins(end + 1 - runStart)) end += 1

        if (end <= start) return null
        return { start, end, langs: runLangs.slice(start - runStart, end - runStart + 1) }
    }

    __warn_code_tab_exclusion(block, position, runLangs, joins) {
        const lang = runLangs[position]
        const duplicates = lang ? runLangs.filter(l => l === lang).length : 0
        const doc = this.code_tab_doc
            ? `"${this.code_tab_doc.title}" (${this.code_tab_doc.token})`
            : 'unknown page'

        if (duplicates > 1) {
            console.warn(`[code-tabs] ${doc} block ${block.block_id}: language "${lang}" appears ${duplicates} times in one consecutive code run, so every occurrence stays outside the tabs as a bare fence. Deduplicate the source blocks.`)
            return
        }

        const hasJoinerBefore = runLangs.some((l, i) => i < position && joins(i))
        const hasJoinerAfter = runLangs.some((l, i) => i > position && joins(i))
        if (!hasJoinerBefore || !hasJoinerAfter) return

        console.warn(`[code-tabs] ${doc} block ${block.block_id}: code block without a usable language sits between tab-joined code blocks and renders as a bare fence that splits the tabs. Set a language on the block or move it out of the run.`)
    }

    __code_tab_values(group) {
        return group.langs.map(lang => ({ label: this.__code_tab_label(lang), value: lang.toLowerCase() }))
    }

    __code_tab_label(lang) {
        switch (lang) {
            case 'JavaScript':
                return 'NodeJS'
            case 'Bash':
                return 'cURL'
            case 'Shell':
                return 'Zilliz CLI'
            default:
                return lang
        }
    }

    __code_block_split(elements, indent, lang, position, values=null) {
        elements = elements.split('\n');
        var divider = elements.indexOf(elements.filter(x => x.match(/^[#\/]\/* ==*/))[0]);
        var tab_item_start = `${' '.repeat(indent)}<TabItem value='${lang.toLowerCase()}'>\n`;
        var tab_item_end = `${' '.repeat(indent)}</TabItem>`
        var tabs_end = `${' '.repeat(indent)}</Tabs>`
        if (divider === -1) {
            elements = createFencedCodeBlock(elements.join('\n'), lang.toLowerCase(), indent)
            switch (position) {
                case 'first':
                    values = values && values.length > 0 ? values : [{ label: lang, value: lang.toLowerCase() }]
                    var tabs_start = `${' '.repeat(indent)}<Tabs groupId="code" defaultValue='${values[0].value}' values={${JSON.stringify(values)}}>`;
                    return [tabs_start, tab_item_start, elements, tab_item_end].join('\n');
                case 'last':
                    return [tab_item_start, elements, tab_item_end, tabs_end].join('\n');
                case 'middle':
                    return [tab_item_start, elements, tab_item_end].join('\n');
                default:
                    return elements;
            }
        } else {
            var comment_mark = lang === 'Python' || lang === 'Bash' ? '# ' : '// '
            var half_1 = elements.slice(0, divider)
            var half_1_label = half_1[0].replace(comment_mark, '') 
            var half_2 = elements.slice(divider)
            var half_2_label = half_2[1].replace(comment_mark, '')

            lang = lang.toLowerCase()

            var inner_values = []
            inner_values.push({label: half_1_label, value: lang})
            inner_values.push({label: half_2_label, value: `${lang}_1`})

            var inner_tabs_start = `${' '.repeat(indent)}<Tabs groupId="${lang}" defaultValue='${inner_values[0].value}' values={${JSON.stringify(inner_values)}}>`;
            var inner_tab_item_start_1 = `${' '.repeat(indent)}<TabItem value='${inner_values[0].value}'>\n`;
            var inner_tab_item_start_2 = `${' '.repeat(indent)}<TabItem value='${inner_values[1].value}'>\n`;
            var inner_tab_item_end = `${' '.repeat(indent)}</TabItem>`
            var inner_tabs_end = `${' '.repeat(indent)}</Tabs>`
            
            half_1 = createFencedCodeBlock(half_1.slice(1).join('\n'), lang.toLowerCase(), indent)
            half_2 = createFencedCodeBlock(half_2.slice(3).join('\n'), lang.toLowerCase(), indent)

            switch (position) {
                case 'first':
                    var tabs_start = `${' '.repeat(indent)}<Tabs groupId="code" defaultValue='${values[0].value}' values={${JSON.stringify(values)}}>`;
                    return [tabs_start, tab_item_start, inner_tabs_start, inner_tab_item_start_1, half_1, inner_tab_item_end, inner_tab_item_start_2, half_2, inner_tab_item_end, inner_tabs_end, tab_item_end ].join('\n');
                case 'last':
                    return [tab_item_start, inner_tabs_start, inner_tab_item_start_1, half_1, inner_tab_item_end, inner_tab_item_start_2, half_2, inner_tab_item_end, inner_tabs_end, tab_item_end, tabs_end].join('\n');
                case 'middle':
                    return [tab_item_start, inner_tabs_start, inner_tab_item_start_1, half_1, inner_tab_item_end, inner_tab_item_start_2, half_2, inner_tab_item_end, inner_tabs_end, tab_item_end].join('\n');
                default:
                    return [inner_tabs_start, inner_tab_item_start_1, half_1, inner_tab_item_end, inner_tab_item_start_2, half_2, inner_tab_item_end, inner_tabs_end].join('\n');
            }
        }
    }

    async __quote(block, indent) {
        let quotes = block['children'].map( (child) => {
            return this.__retrieve_block_by_id(child)
        });
        let res = (await this.__markdown(quotes, indent)).split('\n');

        const meta = this.__admonition_meta({
            emoji: '',
            rawTitle: res[0],
            bodyLines: res.slice(1),
        });

        return this.__admonitionMarkdown({
            indent,
            type: meta.type,
            title: meta.title,
            bodyLines: meta.body,
        })
    }

    async __image(image) {
        const root = this.upload_to_s3 ? IMAGE_BED_URL : `/${this.imageDir.replace(/^static\//g, '')}`
        const caption = image.caption?.content ? image.caption.content.trim() : image.token;
        const slug = slugify(caption, {lower: true, strict: true})
        if (this.mediaResolver) {
            const resolved = this.mediaResolver.resolveFeishuImage(image.token)
            return `![${caption}](${this.__markdown_image_url(resolved.url)} "${caption}")`;
        }
        const imageUrl = this.__markdown_image_url(`${root}/${slug}.png`);

        if (this.skip_image_download) {
            return `![${caption}](${imageUrl} "${caption}")`;
        }

        try {
            console.log(`[image] downloading ${image.token} → ${slug}.png`)
            const buffer = await this.downloader.__downloadImage(image.token)
            console.log(`[image] buffer ready (${buffer.length} bytes) for ${image.token}`)
            if (this.upload_to_s3) {
                console.log(`[image] uploading ${slug}.png to S3`)
                await this.downloader.__uploadToS3(buffer, `${slug}.png`);
                console.log(`[image] S3 upload done for ${slug}.png`)
            } else {
                fs.writeFileSync(`${this.downloader.target_path}/${slug}.png`, buffer);
                console.log(`[image] written to disk: ${slug}.png`)
            }
        } catch (error) {
            if (error.code === 'MEDIA_PREFETCH_MISS') throw error
            console.error(`[image] ERROR for token ${image.token}:`, error.message ?? error)
            console.log("-------------- A retry is needed -----------------");
            console.log("Sleeping for 5 seconds")
            await new Promise(resolve => setTimeout(resolve, 5000));
            return await this.__image(image)
        }

        return `![${caption}](${imageUrl} "${caption}")`;
    }

    __markdown_image_url(url) {
        const encodePath = path => path.split('/').map(part => {
            if (part === '') {
                return part;
            }
            try {
                return encodeURIComponent(decodeURIComponent(part));
            } catch (_error) {
                return encodeURIComponent(part);
            }
        }).join('/');

        try {
            const parsed = new URL(url);
            parsed.pathname = encodePath(parsed.pathname);
            return parsed.toString();
        } catch (_error) {
            return encodePath(url);
        }
    }

    __is_empty_table_cell(cell_text) {
        return this.__filter_content(cell_text || '', this.targets)
            .replace(/<br\/?>/g, '')
            .replace(/&nbsp;/g, '')
            .replace(/<[^>]*>/g, '')
            .trim() === '';
    }

    async __board(board, indent) {
        const root = this.upload_to_s3 ? IMAGE_BED_URL : `/${ this.imageDir.replace(/^static\//g, '')}`
        if (this.mediaResolver) {
            const resolved = this.mediaResolver.resolveBoard(board.token)
            return ' '.repeat(indent) + `![${board.token}](${this.__markdown_image_url(resolved.url)})`;
        }
        const boardUrl = this.__markdown_image_url(`${root}/${board.token}.png`);

        if (this.skip_image_download) {
            return ' '.repeat(indent) + `![${board.token}](${boardUrl})`;
        }

        console.log(`[board] downloading preview for ${board.token}`)
        const buffer = await this.downloader.__downloadBoardPreview(board.token)
        console.log(`[board] buffer ready (${buffer.length} bytes) for ${board.token}`)
        const trimmedBuffer = await this.__trim_white_borders(buffer, {
            boardToken: board.token,
            getBoardNodeCount: typeof this.downloader?.__getBoardNodeCount === 'function'
                ? token => this.downloader.__getBoardNodeCount(token)
                : null,
        });
        if (this.upload_to_s3) {
            console.log(`[board] uploading ${board.token}.png to S3`)
            await this.downloader.__uploadToS3(trimmedBuffer, `${board["token"]}.png`);
            console.log(`[board] S3 upload done for ${board.token}.png`)
        } else {
            fs.writeFileSync(`${this.downloader.target_path}/${board["token"]}.png`, trimmedBuffer);
            console.log(`[board] written to disk: ${board.token}.png`)
        }

        return ' '.repeat(indent) + `![${board.token}](${boardUrl})`;
    }

    async __trim_white_borders(image, options = {}) {
        try {
            return await trimBoardPreview(image, options);
        } catch (error) {
            if (error?.code === 'FEISHU_BOARD_BLANK_PREVIEW') {
                throw error;
            }
            throw new Error(`Failed to trim image borders: ${error.message}`);
        }
    }

    async __iframe(block) {
        const root = this.upload_to_s3 ? IMAGE_BED_URL : `/${ this.imageDir.replace(/^static\//g, '')}`
        const block_id = block['block_id'];
        const iframe = block['iframe'];
        const existing_iframe = this.iframes.find(x => x.block_id === block_id)
        if (existing_iframe) {
            const existingUrl = existing_iframe.url || `${root}/${existing_iframe.caption}.png`
            return `![${existing_iframe.caption}](${this.__markdown_image_url(existingUrl)} "${existing_iframe.caption}")`;
        }

        if (iframe['component']['iframe_type'] !== 8) {
            return '';
        }

        const url = new URL(decodeURIComponent(iframe.component.url))
        const key = url.pathname.split('/')[2]
        const node = url.searchParams.get('node-id').split('-').join(":")
        if (this.mediaResolver) {
            const resolved = this.mediaResolver.resolveFigma(key, node)
            this.iframes.push({ block_id, caption: resolved.caption, url: resolved.url })
            return `![${resolved.caption}](${this.__markdown_image_url(resolved.url)} "${resolved.caption}")`;
        }

        if (this.skip_image_download) {
            const caption = (await this.downloader.__fetchCaption(key, node)).nodes[node].document.name;
            this.iframes.push({
                block_id,
                caption
            })
            return `![${caption}](${this.__markdown_image_url(`${root}/${caption}.png`)} "${caption}")`;
        } else {
            try {
                const caption = (await this.downloader.__fetchCaption(key, node)).nodes[node].document.name;
                const buffer = await this.downloader.__downloadIframe(key, node);
                if (this.upload_to_s3) {
                    await this.downloader.__uploadToS3(buffer, `${caption}.png`);
                } else if (!fs.existsSync(`${this.downloader.target_path}/${caption}.png`)) {
                    fs.writeFileSync(`${this.downloader.target_path}/${caption}.png`, buffer);

                    this.iframes.push({
                        block_id,
                        caption
                    })
                }

                return `![${caption}](${this.__markdown_image_url(`${root}/${caption}.png`)} "${caption}")`;
            } catch (error) {
                if (error.code === 'MEDIA_PREFETCH_MISS') throw error
                console.log(error)
                console.log("-------------- A retry is needed -----------------");
                console.log("Sleeping for a minute")
                await new Promise(resolve => setTimeout(resolve, 60000));
                this.__iframe(block)
            }
        }
    }

    __tableMergeInfoHasMerges(mergeInfo) {
        return Array.isArray(mergeInfo) && mergeInfo.some(merge => {
            return !merge || merge.col_span > 1 || merge.row_span > 1
        })
    }

    __sheetHasMerges(merges) {
        return Array.isArray(merges) && merges.length > 0
    }

    __isMarkdownTableSafeCell(cell) {
        const content = String(cell ?? '').trim()

        if (!content) return true

        return ![
            /^```/m,
            /^\s*[-*+]\s+/m,
            /^\s*\d+\.\s+/m,
            /<\/?(Admonition|Tabs|TabItem|table|tr|td|th|ul|ol|li|pre|div)\b/,
        ].some(pattern => pattern.test(content))
    }

    __markdownTableCell(cell) {
        return String(cell ?? '')
            .trim()
            .split(/\r?\n+/)
            .map(line => line.trim())
            .join('<br/>')
            .replace(/^\n/, '')
            .replace(/(?<!~)~(?!~)/g, '&#126;')
            .replace(/\|/g, '\\|')
    }

    __markdownTable(rows, indent) {
        if (!rows.length) return ''

        const columnSize = Math.max(...rows.map(row => row.length))
        const pad = ' '.repeat(indent)
        const normalizedRows = rows.map(row => {
            return Array.from({ length: columnSize }, (_, idx) => this.__markdownTableCell(row[idx]))
        })
        const header = normalizedRows[0]
        const body = normalizedRows.slice(1)
        const separator = Array.from({ length: columnSize }, () => '---')
        const renderRow = row => `${pad}| ${row.join(' | ')} |`

        return [
            renderRow(header),
            renderRow(separator),
            ...body.map(renderRow),
        ].join('\n') + '\n'
    }

    __htmlTableCellMarkdown(cell) {
        return String(cell ?? '')
            .trim()
            .replace(/^\n/, '')
            .replace(/<br\/>/g, '\n\n')
            .replace(/(?<!~)~(?!~)/g, '&#126;')
    }

    __htmlTableCellContent(cell) {
        let cellText = this.__htmlTableCellMarkdown(cell)

        // Protect Admonition JSX from Markdown paragraph wrapping
        var admonitions = [];
        cellText = cellText.replace(
            /<Admonition[^>]*>[\s\S]*?<\/Admonition>/g,
            (match) => {
                admonitions.push(match);
                return `%%ADMONITION_${admonitions.length - 1}%%`;
            }
        );

        admonitions = admonitions.map(admonition => admonition.replace(/\n/g, ''));

        cellText = renderMarkdownHtml(cellText)
            .replace(/\n/g, '')
            .replace(/&amp;/g, '&')
            .replace(/\*/g, '&ast;');

        // Restore Admonition components (strip the renderer's <p> wrapper)
        cellText = cellText.replace(
            /<p>%%ADMONITION_(\d+)%%<\/p>/g,
            (_, idx) => admonitions[parseInt(idx)]
        );

        // escape { and } for MDX
        return cellText.replace(/\{/g, '\\{').replace(/\}/g, '\\}');
    }

    async __table(table, indent) {
        const cells = table['cells'];
        const cell_blocks = cells.map(cell => {
            return this.__retrieve_block_by_id(cell).children
        });
        const cell_texts = await Promise.all(cell_blocks.map(async (cell) => {
            let blocks = cell.map(block => this.__retrieve_block_by_id(block));
            return this.__filter_content(await this.__markdown(blocks, 1), this.targets).trim();
        }));

        const row_size = table['property']['row_size'];
        const column_size = table['property']['column_size'];
        var merge_info = Array.isArray(table['property']['merge_info'])
            ? table['property']['merge_info']
            : Array.from({ length: row_size * column_size }, () => ({ col_span: 1, row_span: 1 }));
        const hasMerges = this.__tableMergeInfoHasMerges(merge_info);
        const empty_columns = new Set();

        for (var col = 0; col < column_size; col++) {
            var is_empty_column = true;
            for (var row = 0; row < row_size; row++) {
                const cell_idx = row * column_size + col;
                const merge = merge_info[cell_idx];
                if (!merge || merge.col_span !== 1 || merge.row_span !== 1 || !this.__is_empty_table_cell(cell_texts[cell_idx])) {
                    is_empty_column = false;
                    break;
                }
            }
            if (is_empty_column) {
                empty_columns.add(col);
            }
        }

        if (!hasMerges && cell_texts.every(cell => this.__isMarkdownTableSafeCell(cell))) {
            const rows = [];
            for (var rowIdx = 0; rowIdx < row_size; rowIdx++) {
                const row = [];
                for (var colIdx = 0; colIdx < column_size; colIdx++) {
                    if (!empty_columns.has(colIdx)) {
                        row.push(cell_texts[rowIdx * column_size + colIdx]);
                    }
                }
                rows.push(row);
            }

            return this.__markdownTable(rows, indent);
        }

        cell_texts.forEach((cell, idx) => {
            cell_texts[idx] = cell.replace(/\n/g, '<br/>');
        })
        
        merge_info = merge_info.map((merge, idx) => {
            if (merge) {
                for (var i = 1; i < merge.col_span; i++) {
                    merge_info[idx+i] = null;
                }
    
                for (var j = 1; j < merge.row_span; j++) {
                    merge_info[idx+j*column_size] = null;
                }
            }
            return merge
        })      

        var html = ' '.repeat(indent) + '<table>\n';
        for (var i = 0; i < row_size; i++) {
            html += ' '.repeat(indent) +'   <tr>\n';
            for (var j = 0; j < column_size; j++) {
                if (empty_columns.has(j)) {
                    continue;
                }
                const cell_idx = i * column_size + j;
                const merge = merge_info[cell_idx];

                if (merge) {
                    const colspan = merge.col_span > 1 ? ` colspan="${merge.col_span}"` : "";
                    const rowspan = merge.row_span > 1 ? ` rowspan="${merge.row_span}"` : "";
                    let cell_text = this.__htmlTableCellContent(cell_texts[cell_idx]);

                    if (i === 0) {
                        html += ` ${' '.repeat(indent)}    <th${colspan}${rowspan}>${cell_text}</th>\n`;
                    } else {
                        html += ` ${' '.repeat(indent)}    <td${colspan}${rowspan}>${cell_text}</td>\n`;
                    }
                }
            }
            html += ' '.repeat(indent) +'   </tr>\n';
        }
        html += ' '.repeat(indent) + '</table>\n';

        return html;
    }

    async __sheet(sheet, indent) {
        const merges = sheet.meta?.data.sheet.merges;
        const values = sheet.values.data.valueRange.values;
        const markdownRows = await Promise.all(values.map(async row => {
            return Promise.all(row.map(async cell => {
                if (cell && typeof cell === 'object') {
                    return this.__sheet_cell(cell, { markdown: true })
                }

                return String(cell ?? '')
            }))
        }))

        if (!this.__sheetHasMerges(merges) && markdownRows.every(row => row.every(cell => this.__isMarkdownTableSafeCell(cell)))) {
            return this.__markdownTable(markdownRows, indent);
        }

        var result = ' '.repeat(indent) + "<table>" + "\n";

        for (const [ridx, row] of values.entries()) {
            result += ' '.repeat(indent) + '    ' + "<tr>" + "\n";
            for (const [cidx, rawCell] of row.entries()) {
                let cell = rawCell
                var colspan = "";
                var rowspan = "";
                if (merges) {
                    const match = merges.filter(merge => merge.start_row_index === ridx && merge.start_column_index === cidx);
                    if (match.length > 0) {
                        colspan = `colspan="${match[0].end_column_index -match[0].start_column_index + 1}"`;
                        rowspan = `rowspan="${match[0].end_row_index -match[0].start_row_index + 1}"`;
                    }
                }
                
                if (typeof cell ==='string') {
                    cell = cell.replace(/\n/g, '<br/>')
                }

                if (cell && typeof cell === 'object') {
                    cell = await this.__sheet_cell(cell)
                } 

                if (typeof cell === 'number') {
                    cell = cell.toString()
                }

                cell = cell.trim().replace(/<br>/g, '\n\n');

                if (ridx === 0) {
                    result += `${' '.repeat(indent) + '    '.repeat(2)}<th${colspan ? " " + colspan : ""}${rowspan ? " " + rowspan : ""}>${renderMarkdownHtml(cell).replace(/\n/g, '')}</th>\n`
                } else {
                    result += `${' '.repeat(indent) + '    '.repeat(2)}<td${colspan ? " " + colspan : ""}${rowspan ? " " + rowspan : ""}>${renderMarkdownHtml(cell).replace(/\n/g, '')}</td>\n`
                }
            }
            result += ' '.repeat(indent) + '    ' + "</tr>" + "\n"
        }

        result += ' '.repeat(indent) + "</table>" + "\n";

        return result.replace('"{', '"\\{');
    }    

    async __sheet_cell(cell, options={}) {
        if (cell instanceof Array) {
            const blocks = await Promise.all(cell.map(async block => {
                if (block['type'] === 'text') {
                    return block['text']
                }
    
                if (block['type'] === 'url') {
                    const link = await this.__convert_link(block['link'])
                    const href = link || block['link']
                    if (options.markdown) {
                        return `[${String(block['text']).replace(/\]/g, '\\]')}](${href})`
                    }

                    return `<a href="${href}">${block['text']}</a>`
                }
            }))
            return blocks.join('')
        } else {
            console.log(cell)
            return ''
        }

    }

    async __supademo(addons, indent) {
        const record = JSON.parse(addons['record']);
        // Ids copied from shared Supademo links can carry tracking query strings
        // (e.g. ?utm_source=link) or arrive as whole share URLs; the embed
        // component expects the bare id.
        const id = String(record['id']).split(/[?&]/)[0].split('/').pop().trim();

        return ' '.repeat(indent) + `<Supademo id="${id}" title="" ${record['isShowcase'] ? 'isShowcase' : ''} />`;
    }

    __feature_card_icon_names() {
        return new Set(['AlertTriangle', 'Archive', 'BadgeCheck', 'Scale', 'Sparkles', 'Workflow'])
    }

    __parse_feature_card_grid_marker(markdown) {
        const text = String(markdown || '').trim()
        const markerMatch = text.match(/^<!--\s*zdoc:feature-card-grid(?:\s+(.*?))?\s*-->$/)
        if (!markerMatch) return null

        const match = String(markerMatch[1] || '').match(/^icons=(.*?)$/)
        if (!match) return { valid: false, pairs: [] }

        if (!match[1].trim()) return { valid: false, pairs: [] }

        const pairs = match[1].split(',').map(pair => {
            const trimmed = pair.trim()
            const separator = trimmed.lastIndexOf(':')
            if (separator <= 0 || separator === trimmed.length - 1) return null
            return {
                title: trimmed.slice(0, separator).trim(),
                icon: trimmed.slice(separator + 1).trim(),
            }
        })

        if (pairs.length === 0 || pairs.some(pair => !pair)) return { valid: false, pairs: [] }
        return { valid: true, pairs }
    }

    __is_heading_block(block) {
        const type = this.block_types[block?.block_type - 1]
        return typeof type === 'string' && type.startsWith('heading')
    }

    async __feature_card_title(titleBlock) {
        const level = Number(this.block_types[titleBlock.block_type - 1].replace('heading', ''))
        const rawTitle = await this.__heading(titleBlock[`heading${level}`], level)
        return rawTitle.replace(/\\?\{#[^}]+\}/g, '').replace(/^#+\s*/, '').trim()
    }

    async __feature_card_grid_cards(columns, markerConfig) {
        if (!Array.isArray(columns) || columns.length < 2 || columns.length > 4) return false
        if (!markerConfig?.valid || !Array.isArray(markerConfig.pairs) || markerConfig.pairs.length !== columns.length) return false

        const allowedIcons = this.__feature_card_icon_names()
        const cards = []

        for (let idx = 0; idx < columns.length; idx++) {
            const column = columns[idx]
            const children = (column.children || []).map(child => this.__retrieve_block_by_id(child)).filter(Boolean)
            if (children.length < 2 || !this.__is_heading_block(children[0])) return false

            const title = await this.__feature_card_title(children[0])
            const pair = markerConfig.pairs[idx]
            if (pair.title !== title || !allowedIcons.has(pair.icon)) return false

            cards.push({
                title,
                icon: pair.icon,
                bodyBlocks: children.slice(1),
            })
        }

        return cards
    }

    async __feature_card_grid(cardsConfig, columnSize, indent) {
        const pad = ' '.repeat(indent)
        const cards = await Promise.all(cardsConfig.map(async card => {
            let body = await this.__markdown(card.bodyBlocks, indent + 4)
            body = body.replace(/({#[0-9a-z-]+})/g, "\\$1").trim()

            return [
                `${pad}  <FeatureCard icon="${card.icon}" title="${this.__escapeJsxAttribute(card.title)}">`,
                '',
                body ? body.split('\n').map(line => `${pad}    ${line}`).join('\n') : '',
                '',
                `${pad}  </FeatureCard>`,
            ].join('\n')
        }))

        return [
            `${pad}<FeatureCardGrid columns={${columnSize}}>`,
            cards.join('\n\n'),
            `${pad}</FeatureCardGrid>`,
        ].join('\n')
    }

    async __grid(block, indent, featureCardGridConfig=null) {
        const grid_columns = block.children.map(child => this.__retrieve_block_by_id(child));
        const column_size = block.grid.column_size;
        const width_ratios = grid_columns.map(column => column.grid_column.width_ratio);

        if (featureCardGridConfig) {
            const cardsConfig = await this.__feature_card_grid_cards(grid_columns, featureCardGridConfig)
            if (cardsConfig) {
                return this.__feature_card_grid(cardsConfig, column_size, indent)
            }

            console.warn('[feature-card-grid] Marker found before grid, but grid columns, titles, or icons do not match the feature-card contract. Falling back to generic Grid.')
        }

        // Await all columns' children markdown
        const columnsContent = await Promise.all(
            grid_columns.map(async column => {
                const children = column.children.map(child => this.__retrieve_block_by_id(child));
                // Join all children's markdown for this column
                let childMarkdowns = await this.__markdown(children, indent + 8);
                childMarkdowns = childMarkdowns.replace(/({#[0-9a-z-]+})/g, "\\$1")
                return `${' '.repeat(indent + 4)}<div>\n\n${' '.repeat(indent + 8)}${childMarkdowns.trim()}\n\n${' '.repeat(indent + 4)}</div>`;
            })
        );

        return (
            `${' '.repeat(indent)}<Grid columnSize="${column_size}" widthRatios="${width_ratios.join(',')}">\n\n` +
                columnsContent.join('\n\n') +
            `\n\n${' '.repeat(indent)}</Grid>\n`
        );
    }

    async __source_synced(block, indent) {
        let children = block.children.map(child => this.__retrieve_block_by_id(child));
        let content = await this.__markdown(children, indent);
        return content;
    }

    __retrieve_block_by_id(block_id) {
        if (!this.page_blocks) {
            throw new Error('Page blocks not found');
        }
        // console.log(this.page_blocks)
        return this.page_blocks.find(x => x['block_id'] === block_id);
    }

    async __equation(element, elements, asis=false) {
        let content = element['equation']['content'];
        let style = element['equation']['text_element_style'];

        let prev = elements[elements.indexOf(element) - 1] || null;
        let prev_element_type = prev? prev['equation'] ? 'equation' : 'text_run' : null;
        let next = elements[elements.indexOf(element) + 1] || null;
        let next_element_type = next? next['equation'] ? 'equation' : 'text_run' : null;
        let rip_off_line_breaks = false;

        // separate single equation
        if (!prev && !next) {
            return `$$\n${content.trim()}\n$$\n`;
        }

        // inline single equation 
        if ((!prev || prev_element_type === 'text_run') && (!next ||next_element_type === 'text_run')) {
            return `$${content.trim()}$`;
        }

        return content;     
    }

    async __text_run(element, elements, asis=false) {
        let content = element['text_run']['content'];
        let style = element['text_run']['text_element_style'];

        if (content.match(/^\s+$/) && !asis) {
            if (style['inline_code']) {
                content = this.__style_markdown(element, elements, 'inline_code', '`', content);
            }
            if (style['bold']) {
                content = this.__style_markdown(element, elements, 'bold', '**', content);
            }
            if (style['italic']) {
                content = this.__style_markdown(element, elements, 'italic', '*', content);
            }
            if (style['strikethrough']) {
                content = this.__style_markdown(element, elements, 'strikethrough', '~~', content);
            }
            return content;
        }

        if (!content.match(/^\s+$/) && !asis) {
            // A text_run is prose, not a Feishu equation. Escape Markdown
            // delimiters in the value we return so remark-math cannot pair
            // currency/identifier dollars across Chinese prose. Keep the source
            // block unchanged: style-boundary detection below still needs the
            // original neighbouring runs, and callers may reuse the source.
            const markdownContent = content.replace(/\$/g, '&#36;')
                                           .replace(/\*/g, '&ast;')

            if (style['inline_code']) {
                content = this.__style_markdown(element, elements, 'inline_code', '`', content);
            } else {
                content = markdownContent;
            }
                         
            if (style['bold']) {
                content = this.__style_markdown(element, elements, 'bold', '**', content);
            }

            if (style['italic']) {
                content = this.__style_markdown(element, elements, 'italic', '*', content);
            }

            if (style['strikethrough']) {
                content = this.__style_markdown(element, elements, 'strikethrough', '~~', content);
            }

            if ('link' in style) {
                var prefix = [...content.matchAll(/(^\*\*|^\*|^~~)/g)]
                var suffix = [...content.matchAll(/(\*\*$|\*$|~~$)/g)]

                if (prefix.length > 0) {
                    prefix = prefix[0][0]
                } else {
                    prefix = ''
                }

                if (suffix.length > 0) {
                    suffix = suffix[0][0]
                } else {
                    suffix = ''
                }

                const linkText = content.replace(prefix, '').replace(suffix, '')
                const url = await this.__convert_link(decodeURIComponent(style['link']['url']), linkText)

                if (url) {
                    content = `${prefix}[${linkText}](${url})${suffix}`;
                }
            }
        }

        return content;
    }

    __style_markdown(element, elements, style_name, decorator, input_content) {
        let element_type = element['equation'] ? 'equation' : 'text_run';
        let content = input_content ?? element[element_type]['content'];
        let style = element[element_type]['text_element_style'];

        let prev = elements[elements.indexOf(element) - 1] || null;
        let prev_element_type = prev? prev['equation'] ? 'equation' : 'text_run' : null;
        let next = elements[elements.indexOf(element) + 1] || null;
        let next_element_type = next? next['equation'] ? 'equation' : 'text_run' : null;

        if (content.match(/^\s+$/) && style[style_name]) {
            const previousHasStyle = prev && prev_element_type === 'text_run' && prev[prev_element_type]['text_element_style'][style_name];
            const nextHasStyle = next && next_element_type === 'text_run' && next[next_element_type]['text_element_style'][style_name];

            // Feishu may give trailing whitespace its own styled run. Keep that
            // whitespace outside the Markdown span while preserving a styled run
            // that continues on both sides.
            if (!previousHasStyle && nextHasStyle) {
                return `${content}${decorator}`;
            }
            if (previousHasStyle && !nextHasStyle) {
                return `${decorator}${content}`;
            }
        }

        if (!content.match(/^\s+$/)) {
            // single element
            if ((!prev || prev_element_type === 'equation' || (prev && !prev[prev_element_type]['text_element_style'][style_name])) && style[style_name] && (!next || next_element_type === 'equation' || (next && !next[next_element_type]['text_element_style'][style_name]))) {
                let prefix_spaces = content.match(/^\s*/)[0];
                let suffix_spaces = content.match(/\s*$/)[0];
                content = `${prefix_spaces}${this.__wrapStyledContent(content.trim(), decorator, next)}${suffix_spaces}`;
            }

            // first element
            if ((!prev || prev_element_type === 'equation' || (prev && !prev[prev_element_type]['text_element_style'][style_name])) && style[style_name] && next && next_element_type === 'text_run' && next[next_element_type]['text_element_style'][style_name]) {
                let prefix_spaces = content.match(/^\s*/)[0];
                content = `${prefix_spaces}${decorator}${content.trimStart()}`;
            }

            // last element
            if (prev && prev_element_type === 'text_run' && prev[prev_element_type]['text_element_style'][style_name] && style[style_name] && (!next || next_element_type === 'equation' || (next && !next[next_element_type]['text_element_style'][style_name]))) {
                let suffix_spaces = content.match(/\s*$/)[0];
                content = `${content.trimEnd()}${decorator}${suffix_spaces}`;
            }

            // middle element
            if (prev && prev_element_type === 'text_run' && prev[prev_element_type]['text_element_style'][style_name] && style[style_name] && next && next_element_type === 'text_run' && next[next_element_type]['text_element_style'][style_name]) {
                content = `${content}`;
            }
        }

        return content;
    }

    // CommonMark right-flanking rule: a closing ** after CJK/Unicode punctuation
    // (e.g. "结构化字段：") followed immediately by non-whitespace text is not a
    // valid closer and renders literally. Use an HTML tag pair in that case.
    __wrapStyledContent(trimmedContent, decorator, next) {
        const closesBeforeText = next && next.text_run && typeof next.text_run.content === 'string'
            && /[^\s\p{P}\p{S}]/u.test(next.text_run.content.charAt(0));
        const endsWithPunctuation = /\p{P}\p{S}*$/u.test(trimmedContent);
        const htmlPairs = {'**': ['<strong>', '</strong>'], '*': ['<em>', '</em>'], '~~': ['<del>', '</del>']};
        if (decorator === '`' || !closesBeforeText || !endsWithPunctuation) {
            return `${decorator}${trimmedContent}${decorator}`;
        }
        const pair = htmlPairs[decorator];
        return pair ? `${pair[0]}${trimmedContent}${pair[1]}` : `${decorator}${trimmedContent}${decorator}`;
    }

    async __mention_doc(element) {
        let title = element['mention_doc']['title'];
        let url = await this.__convert_link(decodeURIComponent(element['mention_doc']['url']), title);
        if (url) {
            return `[${title}](${url})`;
        } else {
            console.log(`Cannot find ${title}`)
            return title;
        }
        
    }

    async __convert_link(url) {
        url = this.__apply_link_replacement_shim(url)
        if (url.includes('zilliverse')) {
            url = new URL(url);
            const token = url.pathname.split('/').pop();
            const header = url.hash.slice(1);
            const isWikiUrl = url.pathname.split('/')[1] === 'wiki';
            var page;

            if (isWikiUrl) {
                try {
                    page = this.__fetch_doc_source('node_token', token);
                } catch (error) {
                    page = null;
                }

                if (!page) {
                    try {
                        page = this.__fetch_doc_source('origin_node_token', token);
                    } catch (error) {
                        page = null;
                    }
                }
            } else {
                try {
                    page = typeof this.__fetch_link_doc_source === 'function'
                        ? this.__fetch_link_doc_source(token)
                        : this.__fetch_doc_source(['token', 'obj_token'], token);
                } catch (error) {
                    page = null;
                }
            }

            if (page) {
                const title = page['title'];
                // const meta = await this.__is_to_publish(title);
                const slug = page['slug'];

                // let newUrl = this.target === 'saas' ? `./${slug}` : `./byoc/${slug}`;
                let newUrl = `./${slug}`;

                if (header) {
                    const headerBlock = page['blocks']?.['items']?.filter(x => x['block_id'] === header)[0];

                    if (headerBlock) {
                        const blockType = this.block_types[headerBlock['block_type'] - 1];
                        if (parseInt(blockType.slice(-1)) <= 9) {
                            var content = await this.__text_elements(headerBlock[blockType]['elements']);
                            content = this.__filter_content(content, this.targets)
                            content = this.__clean_headings(content)
                            const headingSlug = this.__heading_slug(content);
                            if (headingSlug) newUrl += `#${headingSlug}`;
                        }
                    }
                }

                console.log(newUrl)

                url = newUrl.replace(/\/\//g, "/");
            } else {
                const prior = this.sharedBundle?.bundle.preparation.previous_snapshot?.records?.find(record => [record.doc_token, record.node_token, record.origin_node_token, record.obj_token].includes(token))
                const fallback = prior && this.sharedBundle.bundle.outcomes.find(row => row.record_id === prior.record_id && row.status === 'fallback')
                url = fallback ? (header ? url.toString() : `./${prior.slug}`) : null;
            }
        }


        if (url?.startsWith('https://docs.zilliz.com/')) {
            url = url.replace('https://docs.zilliz.com/', '/');
        }

        if (url?.startsWith('https://docs.zilliz.com.cn/')) {
            url = url.replace('https://docs.zilliz.com.cn/', '/');
        }

        return this.__canonicalize_internal_link(url);
    }

    __canonicalize_internal_link(url) {
        return canonicalizeInternalDocLink(url)
    }

    async __text_elements(elements) {
        let paragraph = "";
        for (let element of elements) {
            if ('text_run' in element) {
                paragraph += await this.__text_run(element, elements);
            }
            if ('mention_doc' in element) {
                paragraph += await this.__mention_doc(element);
            }
            if ('equation' in element) {
                paragraph += await this.__equation(element, elements);
            }
        }

        if (this.docs) {
            paragraph = await this.__auto_link(paragraph, this.docs)
        }

        return paragraph;
    }

    async __auto_link(paragraph, docs) {
        console.log(docs)
        for (let doc of docs) {
            paragraph = paragraph.replace(doc, `[${doc.title}](${doc.slug})`)
        }

        return paragraph
    }

    async __fetch_sdk_versions (url) {
        const sdks = {
            python: 'https://github.com/milvus-io/pymilvus/releases',
            node: 'https://github.com/milvus-io/milvus-sdk-node/releases',
            java: 'https://github.com/milvus-io/milvus-sdk-java/releases',
            go: 'https://github.com/milvus-io/milvus-sdk-go/releases',
        }

        for (let key in sdks) {
            if (sdks[key]) {
                const html = await fetchTextWithRetry(sdks[key], {}, `fetch SDK releases ${key}`)
                const $ = cheerio.load(html)
                const version = $('section > h2').first().text().match(/\d+\.\d+\.\d+/)[0]
                const released = $('section').first().find('relative-time').attr('datetime')
                sdks[key] = {
                    version: version,
                    released: released
                }
            }
        }

        return sdks
    }

    __block_types() {
        return [
            "page",
            "text",
            "heading1",
            "heading2",
            "heading3",
            "heading4",
            "heading5",
            "heading6",
            "heading7",
            "heading8",
            "heading9",
            "bullet",
            "ordered",
            "code",
            "quote",
            null,
            "todo",
            "bitable",
            "callout",
            "chat_card",
            "diagram",
            "divider",
            "file",
            "grid",
            "grid_column",
            "iframe",
            "image",
            "isv",
            "mindnote",
            "sheet",
            "table",
            "table_cell",
            "view",
            "quote_container",
            "task",
            "okr",
            "okr_objective",
            "okr_key_result",
            "okr_progress",
            "add_ons",
            "jira_issue",
            "wiki_catelog",
            "board",
            "agenda",
            "agenda_item",
            "agenda_item_title",
            "agenda_item_content",
            "link_preview",
            "source_synced",
            "reference_synced",
            "sub_page_list",
            "ai_template"
        ]
    }

    __code_langs() {
        return [
            null,
            "PlainText",
            "ABAP",
            "Ada",
            "Apache",
            "Apex",
            "Assembly",
            "Bash",
            "CSharp",
            "C++",
            "C",
            "COBOL",
            "CSS",
            "CoffeeScript",
            "D",
            "Dart",
            "Delphi",
            "Django",
            "Dockerfile",
            "Erlang",
            "Fortran",
            "FoxPro",
            "Go",
            "Groovy",
            "HTML",
            "HTMLBars",
            "HTTP",
            "Haskell",
            "JSON",
            "Java",
            "JavaScript",
            "Julia",
            "Kotlin",
            "LateX",
            "Lisp",
            "Logo",
            "Lua",
            "MATLAB",
            "Makefile",
            "Markdown",
            "Nginx",
            "Objective",
            "OpenEdgeABL",
            "PHP",
            "Perl",
            "PostScript",
            "Power",
            "Prolog",
            "ProtoBuf",
            "Python",
            "R",
            "RPG",
            "Ruby",
            "Rust",
            "SAS",
            "SCSS",
            "SQL",
            "Scala",
            "Scheme",
            "Scratch",
            "Shell",
            "Swift",
            "Thrift",
            "TypeScript",
            "VBScript",
            "Visual",
            "XML",
            "YAML",
            "CMake",
            "Diff",
            "Gherkin",
            "GraphQL",
            "OpenGL Shading Language",
            "Properties",
            "Solidity",
            "TOML",        
        ]
    }

    keyword_picker(seedInput=null) {
        const keywords = fs.readFileSync(node_path.join('packages', 'docs-tooling', 'src', 'lark', 'meta', 'keywords.txt'), 'utf8').trim().split('\n')
        let seed = Math.floor(Math.random() * keywords.length)
        if (seedInput != null) {
            seed = String(seedInput).split('').reduce((hash, char) => {
                return (hash * 31 + char.charCodeAt(0)) >>> 0
            }, 0) % keywords.length
        }
        return [keywords[seed], keywords[(seed+1)%keywords.length], keywords[(seed+2)%keywords.length], keywords[(seed+3)%keywords.length]]
    }
}

module.exports = larkDocWriter
