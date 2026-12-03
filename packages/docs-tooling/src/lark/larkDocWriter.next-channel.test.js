const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const LarkDocWriter = require('./larkDocWriter')

async function withTempDir(callback) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lark-doc-writer-next-channel-'))
    try {
        await callback(dir)
    } finally {
        fs.rmSync(dir, { recursive: true, force: true })
    }
}

async function withWriter(callback) {
    await withTempDir(async dir => {
        const writer = new LarkDocWriter(
            'root',
            'base:*',
            'default',
            dir,
            path.join(dir, 'images'),
            'zilliz.saas',
            true,
            false,
        )
        try {
            await callback(writer)
        } finally {
            writer.destroy()
        }
    })
}

async function testFilterContentPassesNextChannelTagsThrough() {
    await withWriter(async writer => {
        const markdown = [
            '# Title',
            '',
            '<NextChannel action="include">staged for next</NextChannel>',
            '',
            '<NextChannel action="exclude">replaced once next ships</NextChannel>',
            '',
            '<include target="paas">byoc-only prose</include>',
            '',
            'always visible',
        ].join('\n')

        const filtered = writer.__filter_content(markdown, 'zilliz.saas')

        // Channel tags must survive scraping untouched: the runtime gate
        // resolves them after the shared build, so stripping here would drop
        // the staged blocks from every deployment.
        assert.ok(filtered.includes('<NextChannel action="include">staged for next</NextChannel>'))
        assert.ok(filtered.includes('<NextChannel action="exclude">replaced once next ships</NextChannel>'))
        // The product axis keeps its scrape-time behavior for this target.
        assert.ok(!filtered.includes('byoc-only prose'))
        assert.ok(filtered.includes('always visible'))
    })
}

async function testFilterContentRejectsReservedChannelTargets() {
    await withWriter(async writer => {
        assert.throws(
            () => writer.__filter_content('<include target="next">staged</include>', 'zilliz.saas'),
            /Reserved release-channel target "next" on <include>.*<NextChannel/,
        )
        assert.throws(
            () => writer.__filter_content('<exclude target="CURRENT">old</exclude>', 'zilliz.saas'),
            /Reserved release-channel target "CURRENT" on <exclude>/,
        )
    })
}

async function testValidateNextChannelTagsAcceptsWellFormedTags() {
    await withWriter(async writer => {
        const markdown = [
            '# Title',
            '',
            '<NextChannel action="include">staged</NextChannel>',
            '',
            '<NextChannel action="exclude">replaced</NextChannel><NextChannel action="include">replacement</NextChannel>',
        ].join('\n')

        writer.__validate_next_channel_tags(markdown, 'current')
        writer.__validate_next_channel_tags('# Untagged\n\nbody only', 'current')
        writer.__validate_next_channel_tags('# Untagged\n\nbody only', 'next')
    })
}

async function testValidateNextChannelTagsRejectsStructuralErrors() {
    await withWriter(async writer => {
        assert.throws(
            () => writer.__validate_next_channel_tags('<NextChannel action="include">staged', 'current'),
            /Unbalanced <NextChannel> tags: 1 opening vs 0 closing/,
        )
        assert.throws(
            () => writer.__validate_next_channel_tags('<NextChannel action="show">staged</NextChannel>', 'current'),
            /action attribute must be exactly "include" or "exclude"/,
        )
        assert.throws(
            () => writer.__validate_next_channel_tags('<NextChannel>staged</NextChannel>', 'current'),
            /action attribute must be exactly "include" or "exclude"/,
        )
        assert.throws(
            () => writer.__validate_next_channel_tags(
                '<NextChannel action="include">outer <NextChannel action="include">inner</NextChannel></NextChannel>',
                'current',
            ),
            /Nested <NextChannel> tags are not supported/,
        )
    })
}

async function testValidateNextChannelTagsRejectsNextChannelPages() {
    await withWriter(async writer => {
        assert.throws(
            () => writer.__validate_next_channel_tags('<NextChannel action="include">staged</NextChannel>', 'next'),
            /Block-level <NextChannel> tags on a NEXT-channel page never render/,
        )
    })
}

async function testValidateNextChannelTagsRejectsRetireInNextPages() {
    await withWriter(async writer => {
        assert.throws(
            () => writer.__validate_next_channel_tags('<NextChannel action="include">staged</NextChannel>', 'retire-in-next'),
            /Block-level <NextChannel> tags on a RETIRE-IN-NEXT page never render/,
        )
        assert.throws(
            () => writer.__validate_next_channel_tags('<NextChannel action="exclude">old wording</NextChannel>', 'retire-in-next'),
            /Block-level <NextChannel> tags on a RETIRE-IN-NEXT page never render/,
        )
    })
}

async function testFrontMattersEmitRetireInNextChannel() {
    await withWriter(async writer => {
        const frontMatter = writer.__front_matters(
            'Legacy Monolith',
            'Cloud',
            'legacy-monolith',
            null,
            null,
            'origin',
            'legacy-token',
            undefined,
            '',
            '',
            'default',
            '',
            'retire-in-next',
        )
        assert.match(frontMatter, /^channel: retire-in-next$/m)
        // The runtime sidebar bridge carries the same value so NEXT deployments
        // can hide the entry (the mirror of the NEXT filtering on CURRENT).
        assert.match(frontMatter, /^sidebar_custom_props:\n  channel: retire-in-next$/m)

        const currentFrontMatter = writer.__front_matters(
            'Legacy Monolith',
            'Cloud',
            'legacy-monolith',
            null,
            null,
            'origin',
            'legacy-token',
        )
        assert.doesNotMatch(currentFrontMatter, /^channel:/m)
        assert.doesNotMatch(currentFrontMatter, /^sidebar_custom_props:/m)
    })
}

async function testSidebarMarksRetireInNextDocsViaCustomProps() {
    await withTempDir(async dir => {
        fs.writeFileSync(path.join(dir, 'root.json'), JSON.stringify({
            title: 'Root',
            slug: 'root',
            node_token: 'root',
            has_child: true,
            children: [
                { title: 'Legacy Monolith', slug: 'legacy-monolith', node_token: 'legacy-token', has_child: false },
                { title: 'Split Part A', slug: 'split-part-a', node_token: 'split-token', has_child: false },
            ],
        }, null, 2))
        for (const [file, title, slug, token, channel] of [
            ['legacy', 'Legacy Monolith', 'legacy-monolith', 'legacy-token', 'RETIRE-IN-NEXT'],
            ['split', 'Split Part A', 'split-part-a', 'split-token', null],
        ]) {
            fs.writeFileSync(path.join(dir, `${file}.json`), JSON.stringify({
                title,
                name: title,
                slug,
                node_token: token,
                parent_node_token: 'root',
                base_record_id: `rec-${file}`,
                base_placement_type: 'canonical',
                base_targets: ['Zilliz.SaaS'],
                base_status: 'Draft',
                base_channel: channel,
                blocks: {
                    items: [
                        { block_type: 1, page: {}, children: ['text-block'] },
                        { block_id: 'text-block', block_type: 2, text: { elements: [{ text_run: { content: 'body' } }] } },
                    ],
                },
            }, null, 2))
        }

        const writer = new LarkDocWriter(
            'root', 'base:*', 'default', dir, path.join(dir, 'images'),
            'zilliz.saas', true, false,
        )

        try {
            assert.deepEqual(await writer.generate_sidebar('docs/tutorials', 'docs'), [
                {
                    type: 'doc',
                    id: 'tutorials/legacy-monolith',
                    label: 'Legacy Monolith',
                    key: 'doc:tutorials/legacy-monolith',
                    customProps: { channel: 'retire-in-next' },
                },
                {
                    type: 'doc',
                    id: 'tutorials/split-part-a',
                    label: 'Split Part A',
                    key: 'doc:tutorials/split-part-a',
                },
            ])
        } finally {
            writer.destroy()
        }
    })
}

function writeRefFixture(dir, { refChannel = null, targetChannel = null } = {}) {
    fs.writeFileSync(path.join(dir, 'root.json'), JSON.stringify({
        title: 'Root',
        slug: 'root',
        node_token: 'root',
        has_child: true,
        children: [
            { title: 'Cross Line Entry', slug: 'cross-line-entry', node_token: 'ref-token', has_child: false },
        ],
    }, null, 2))
    fs.writeFileSync(path.join(dir, 'ref.json'), JSON.stringify({
        title: 'Cross Line Entry',
        name: 'Cross Line Entry',
        slug: 'cross-line-entry',
        node_token: 'ref-token',
        parent_node_token: 'root',
        base_record_id: 'recRef',
        base_nav_ref: true,
        base_nav_ref_target_token: 'target-token',
        base_targets: ['Zilliz.SaaS'],
        base_status: 'Draft',
        base_channel: refChannel,
    }, null, 2))
    fs.writeFileSync(path.join(dir, 'target.json'), JSON.stringify({
        title: 'Target Page',
        name: 'Target Page',
        slug: 'target-page',
        node_token: 'target-token',
        parent_node_token: 'root',
        base_record_id: 'recTarget',
        base_targets: ['Zilliz.SaaS'],
        base_status: 'Draft',
        base_channel: targetChannel,
        blocks: {
            items: [
                { block_type: 1, page: {}, children: ['text-block'] },
                { block_id: 'text-block', block_type: 2, text: { elements: [{ text_run: { content: 'body' } }] } },
            ],
        },
    }, null, 2))
}

async function withRefWriter(dir, callback) {
    const writer = new LarkDocWriter(
        'root', 'base:*', 'default', dir, path.join(dir, 'images'),
        'zilliz.saas', true, false,
    )
    try {
        return await callback(writer)
    } finally {
        writer.destroy()
    }
}

function refSharedBundle(releaseChannel) {
    return {
        group: 'guides',
        bundle: {
            outcomes: [{ status: 'fallback', record_id: 'recTarget', baseline: { outputs: [{ path: 'content/en/guides/target-page.mdx' }] } }],
            effective_active: { pages: [] },
            preparation: { previous_snapshot: {
                navigation_records: [{ record_id: 'recTarget' }],
                records: [{ record_id: 'recTarget', release_channel: releaseChannel }],
            } },
        },
    }
}

async function testRefSidebarChannelFollowsTargetByDefault() {
    // Unmarked ref (the default) + NEXT target: the entry keeps the target's
    // channel — the historical "target wins" behavior must stay untouched.
    await withTempDir(async dir => {
        writeRefFixture(dir, { targetChannel: 'NEXT' })
        await withRefWriter(dir, async writer => {
            assert.deepEqual(await writer.generate_sidebar('docs/tutorials', 'docs'), [
                {
                    type: 'link',
                    href: '/docs/target-page',
                    label: 'Cross Line Entry',
                    key: 'ref:tutorials/cross-line-entry',
                    customProps: { channel: 'next' },
                },
            ])
        })
    })
}

async function testRefSidebarExplicitChannelOverridesTarget() {
    await withTempDir(async dir => {
        // A NEXT-marked ref pointing at a CURRENT-live target: the ref mark wins.
        writeRefFixture(dir, { refChannel: 'NEXT' })
        await withRefWriter(dir, async writer => {
            const [item] = await writer.generate_sidebar('docs/tutorials', 'docs')
            assert.equal(item.customProps.channel, 'next')
        })
        // RETIRE-IN-NEXT refs ride the same explicit-override path.
        writeRefFixture(dir, { refChannel: 'RETIRE-IN-NEXT' })
        await withRefWriter(dir, async writer => {
            const [item] = await writer.generate_sidebar('docs/tutorials', 'docs')
            assert.equal(item.customProps.channel, 'retire-in-next')
        })
        // An explicit CURRENT ref must NOT mask a NEXT target (fail-closed: the
        // override whitelist never widens into an unconditional "ref wins").
        writeRefFixture(dir, { refChannel: 'CURRENT', targetChannel: 'NEXT' })
        await withRefWriter(dir, async writer => {
            const [item] = await writer.generate_sidebar('docs/tutorials', 'docs')
            assert.equal(item.customProps.channel, 'next')
        })
    })
}

async function testRefSidebarSharedFallbackChannelIgnoresRefMark() {
    // When the target rides the shared fallback path, its channel comes from
    // the activation gate's previous snapshot — the ref row's own mark is
    // ignored there, even an explicit one. Asserted on __sidebar_items
    // directly: projectFallbackSidebar only decorates the synthetic fallback
    // rows it creates, never existing link entries, so it is out of scope.
    await withTempDir(async dir => {
        writeRefFixture(dir, { refChannel: 'RETIRE-IN-NEXT' })
        await withRefWriter(dir, async writer => {
            writer.sharedBundle = refSharedBundle('next')
            const [item] = await writer.__sidebar_items('docs/tutorials', 'docs', 'root')
            assert.equal(item.customProps.channel, 'next')
        })
        await withRefWriter(dir, async writer => {
            writer.sharedBundle = refSharedBundle('current')
            const [item] = await writer.__sidebar_items('docs/tutorials', 'docs', 'root')
            assert.equal(item.customProps, undefined)
        })
    })
}

async function testRefSidebarEntryIsNavigationOnlyLinkShape() {
    // The emitted entry must stay a plain link: no anchor fragment, no docId.
    // docs-ui exempts docId-less links from the client path gate precisely
    // because of this shape (releaseChannel.ts isNavigationOnlyLinkItem).
    await withTempDir(async dir => {
        writeRefFixture(dir, { refChannel: 'NEXT' })
        await withRefWriter(dir, async writer => {
            const [item] = await writer.generate_sidebar('docs/tutorials', 'docs')
            assert.deepEqual(item, {
                type: 'link',
                href: '/docs/target-page',
                label: 'Cross Line Entry',
                key: 'ref:tutorials/cross-line-entry',
                customProps: { channel: 'next' },
            })
            assert.equal('docId' in item, false)
        })
    })
}

async function testExtractDescriptionResolvesCurrentView() {
    await withWriter(async writer => {
        const inline = [
            '# Title',
            '',
            'Use clusters <NextChannel action="include">with serverless</NextChannel> to scale.',
        ].join('\n')
        assert.equal(writer.__extract_description(inline), 'Use clusters to scale.')

        const replaced = [
            '# Title',
            '',
            'Pricing is <NextChannel action="exclude">old</NextChannel><NextChannel action="include">new</NextChannel>.',
        ].join('\n')
        assert.equal(writer.__extract_description(replaced), 'Pricing is old.')

        // A paragraph that is entirely staged has no CURRENT-view description;
        // extraction falls through to the next paragraph.
        const stagedOnly = [
            '# Title',
            '',
            '<NextChannel action="include">staged only</NextChannel>',
            '',
            'Next paragraph.',
        ].join('\n')
        assert.equal(writer.__extract_description(stagedOnly), 'Next paragraph.')
    })
}

async function testValidateChannelCodeDirectivesAcceptsWellFormedFences() {
    await withWriter(async writer => {
        const valid = [
            '# Title',
            '',
            '```python',
            'client.setup()',
            '# current-channel-start',
            'client.legacy()',
            '# current-channel-end',
            '# next-channel-start',
            'client.serverless()',
            '# next-channel-end',
            '# next-channel-next-line',
            'client.flush()',
            '```',
            '',
            '```js',
            '// current-channel-next-line',
            'legacyCall()',
            '/* next-channel-start */',
            'modernCall()',
            '/* next-channel-end */',
            '```',
        ].join('\n')

        writer.__validate_channel_code_directives(valid)
        writer.__validate_channel_code_directives('# Untagged\n\n```python\nplain()\n```')
    })
}

async function testValidateChannelCodeDirectivesRejectsStructuralErrors() {
    await withWriter(async writer => {
        const fence = body => ['# Title', '', '```python', ...body, '```'].join('\n')
        assert.throws(
            () => writer.__validate_channel_code_directives(fence(['# next-channel-start', 'a()', '# next-channel-start', 'b()', '# next-channel-end'])),
            /Nested channel code regions are not supported/,
        )
        assert.throws(
            () => writer.__validate_channel_code_directives(fence(['# next-channel-end'])),
            /Channel code end directive without a matching start/,
        )
        assert.throws(
            () => writer.__validate_channel_code_directives(fence(['# next-channel-start', 'a()', '# current-channel-end'])),
            /Channel code end directive mismatched: region "next" closed by "current"/,
        )
        assert.throws(
            () => writer.__validate_channel_code_directives(fence(['# next-channel-start', 'a()'])),
            /Unclosed channel code region "next"/,
        )
        assert.throws(
            () => writer.__validate_channel_code_directives(fence(['# next-channel-next-line', '# current-channel-start'])),
            /next-line directive must be followed by a code line/,
        )
    })
}

async function testFilterContentLiftsNextChannelTagsFromInlineCode() {
    await withWriter(async writer => {
        const markdown = [
            '| `<NextChannel action="exclude">custom_api_key`</NextChannel> | `<NextChannel action="exclude">*`</NextChannel> | `<NextChannel action="exclude">-`<br/></NextChannel> |',
            '| `<NextChannel action="include">service_account`<br/></NextChannel> | <NextChannel action="include">`org_role</NextChannel>` |',
            'Balanced literal example: `<NextChannel action="include">staged</NextChannel>` stays intact.',
            '```markdown',
            '| `<NextChannel action="exclude">fenced_example`</NextChannel> |',
            '```',
        ].join('\n')

        const filtered = writer.__filter_content(markdown, 'zilliz.saas')

        assert.ok(filtered.includes('| <NextChannel action="exclude">`custom_api_key`</NextChannel> | <NextChannel action="exclude">`*`</NextChannel> | <NextChannel action="exclude">`-`<br/></NextChannel> |'))
        assert.ok(filtered.includes('| <NextChannel action="include">`service_account`<br/></NextChannel> | <NextChannel action="include">`org_role`</NextChannel> |'))
        assert.ok(filtered.includes('Balanced literal example: `<NextChannel action="include">staged</NextChannel>` stays intact.'))
        assert.ok(filtered.includes('| `<NextChannel action="exclude">fenced_example`</NextChannel> |'))
    })
}

async function testRetiredCanonicalReferencedByNextRefStaysLiveAndNavOnlyInSidebar() {
    await withTempDir(async rootDir => {
        const dir = path.join(rootDir, 'sources')
        const docsDir = path.join(rootDir, 'content/en/guides')
        fs.mkdirSync(dir, { recursive: true })
        fs.mkdirSync(path.join(docsDir, 'tutorials'), { recursive: true })
        const blocks = (title, body) => ({
            items: [
                { block_id: 'p1', block_type: 1, page: { elements: [{ text_run: { content: title, text_element_style: {} } }] }, children: ['t1'] },
                { block_id: 't1', block_type: 2, parent_id: 'p1', text: { elements: [{ text_run: { content: body, text_element_style: {} } }], style: {} } },
            ],
        })
        fs.writeFileSync(path.join(dir, 'root.json'), JSON.stringify({
            title: 'Root', slug: 'root', node_token: 'root', has_child: true,
            children: [
                { title: 'Development', slug: 'development', node_token: 'base:tbldev', has_child: true },
                { title: 'Vector Database', slug: 'vector-database', node_token: 'base:tblvdb', has_child: true },
            ],
        }, null, 2))
        fs.writeFileSync(path.join(dir, 'base_tbldev.json'), JSON.stringify({
            title: 'Development', name: 'Development', slug: 'development', node_token: 'base:tbldev',
            base_table_id: 'tbldev', base_nav_virtual: true, base_placement_type: 'section', has_child: true,
            children: [
                { title: 'Legacy Kept Via Ref', slug: 'kept-via-ref', node_token: 'tok-kept', has_child: false },
                { title: 'Truly Deleted', slug: 'truly-deleted', node_token: 'tok-deleted', has_child: false },
            ],
        }, null, 2))
        fs.writeFileSync(path.join(dir, 'base_tblvdb.json'), JSON.stringify({
            title: 'Vector Database', name: 'Vector Database', slug: 'vector-database', node_token: 'base:tblvdb',
            base_table_id: 'tblvdb', base_nav_virtual: true, base_placement_type: 'section', has_child: true,
            children: [
                { title: 'Legacy Kept Via Ref', slug: 'vdb-ref-kept', node_token: 'base:tblvdb:rec-ref', base_nav_ref: true, has_child: false },
            ],
        }, null, 2))
        fs.writeFileSync(path.join(dir, 'tok-kept.json'), JSON.stringify({
            title: 'Legacy Kept Via Ref', name: 'Legacy Kept Via Ref', slug: 'kept-via-ref', node_token: 'tok-kept',
            origin_node_token: 'tok-kept', base_record_id: 'rec-kept', base_placement_type: 'canonical',
            base_targets: ['Zilliz.SaaS'], base_status: 'Published', base_channel: 'RETIRE-IN-NEXT',
            blocks: blocks('Legacy Kept Via Ref', 'Body stays live on UAT.'),
        }, null, 2))
        fs.writeFileSync(path.join(dir, 'tok-deleted.json'), JSON.stringify({
            title: 'Truly Deleted', name: 'Truly Deleted', slug: 'truly-deleted', node_token: 'tok-deleted',
            origin_node_token: 'tok-deleted', base_record_id: 'rec-deleted', base_placement_type: 'canonical',
            base_targets: ['Zilliz.SaaS'], base_status: 'Published', base_channel: 'RETIRE-IN-NEXT',
            blocks: blocks('Truly Deleted', 'Body 404s on UAT.'),
        }, null, 2))
        fs.writeFileSync(path.join(dir, 'base_tblvdb_rec-ref.json'), JSON.stringify({
            title: 'Legacy Kept Via Ref', name: 'Legacy Kept Via Ref', slug: 'vdb-ref-kept', node_token: 'base:tblvdb:rec-ref',
            base_record_id: 'rec-ref', base_placement_type: 'ref', base_nav_ref: true, base_nav_ref_target_token: 'tok-kept',
            base_targets: ['Zilliz.SaaS'], base_channel: 'NEXT', base_chapter: 'Development',
        }, null, 2))

        await withRefWriter(dir, async writer => {
            const sidebar = await writer.generate_sidebar(path.join(docsDir, 'tutorials'), docsDir)
            await writer.write_docs(path.join(docsDir, 'tutorials'), 'root')

            const dev = sidebar.find(item => item.key === 'category:tutorials/development')
            const keptEntry = dev.items.find(item => item.id === 'tutorials/development/kept-via-ref')
            const deletedEntry = dev.items.find(item => item.id === 'tutorials/development/truly-deleted')
            assert.deepEqual(keptEntry.customProps, { channel: 'retire-in-next', navOnly: true })
            assert.deepEqual(deletedEntry.customProps, { channel: 'retire-in-next' })

            const keptMd = fs.readFileSync(path.join(docsDir, 'tutorials/development/kept-via-ref.md'), 'utf8')
            const deletedMd = fs.readFileSync(path.join(docsDir, 'tutorials/development/truly-deleted.md'), 'utf8')
            assert.equal(/^channel:/m.test(keptMd), false, 'ref-referenced RETIRE-IN-NEXT doc must not emit channel: retire-in-next')
            assert.match(deletedMd, /^channel: retire-in-next$/m, 'unreferenced RETIRE-IN-NEXT doc keeps channel: retire-in-next')
        })
    })
}

async function testSameSlugRetiredAndNextPairMergesIntoSingleNextChannelDoc() {
    await withTempDir(async rootDir => {
        const dir = path.join(rootDir, 'sources')
        const docsDir = path.join(rootDir, 'content/en/guides')
        fs.mkdirSync(dir, { recursive: true })
        fs.mkdirSync(path.join(docsDir, 'tutorials'), { recursive: true })
        const blocks = (title, body) => ({
            items: [
                { block_id: 'p1', block_type: 1, page: { elements: [{ text_run: { content: title, text_element_style: {} } }] }, children: ['t1'] },
                { block_id: 't1', block_type: 2, parent_id: 'p1', text: { elements: [{ text_run: { content: body, text_element_style: {} } }], style: {} } },
            ],
        })
        fs.writeFileSync(path.join(dir, 'root.json'), JSON.stringify({
            title: 'Root', slug: 'root', node_token: 'root', has_child: true,
            children: [
                { title: 'Management', slug: 'management', node_token: 'base:tblmgmt', has_child: true },
                { title: 'Vector Database', slug: 'vector-database', node_token: 'base:tblvdb', has_child: true },
            ],
        }, null, 2))
        fs.writeFileSync(path.join(dir, 'base_tblmgmt.json'), JSON.stringify({
            title: 'Management', name: 'Management', slug: 'management', node_token: 'base:tblmgmt',
            base_table_id: 'tblmgmt', base_nav_virtual: true, base_placement_type: 'section', has_child: true,
            children: [
                { title: 'Manage Clusters (Legacy)', slug: 'manage-clusters', node_token: 'tok-old', has_child: false },
            ],
        }, null, 2))
        fs.writeFileSync(path.join(dir, 'base_tblvdb.json'), JSON.stringify({
            title: 'Vector Database', name: 'Vector Database', slug: 'vector-database', node_token: 'base:tblvdb',
            base_table_id: 'tblvdb', base_nav_virtual: true, base_placement_type: 'section', has_child: true,
            children: [
                { title: 'Manage Clusters (Rewritten)', slug: 'manage-clusters', node_token: 'tok-new', has_child: false },
            ],
        }, null, 2))
        fs.writeFileSync(path.join(dir, 'tok-old.json'), JSON.stringify({
            title: 'Manage Clusters (Legacy)', name: 'Manage Clusters (Legacy)', slug: 'manage-clusters', node_token: 'tok-old',
            origin_node_token: 'tok-old', base_record_id: 'rec-old', base_placement_type: 'canonical',
            base_targets: ['Zilliz.SaaS'], base_status: 'Published', base_channel: 'RETIRE-IN-NEXT',
            blocks: blocks('Manage Clusters (Legacy)', 'Old production instructions.'),
        }, null, 2))
        fs.writeFileSync(path.join(dir, 'tok-new.json'), JSON.stringify({
            title: 'Manage Clusters (Rewritten)', name: 'Manage Clusters (Rewritten)', slug: 'manage-clusters', node_token: 'tok-new',
            origin_node_token: 'tok-new', base_record_id: 'rec-new', base_placement_type: 'canonical',
            base_targets: ['Zilliz.SaaS'], base_status: 'Published', base_channel: 'NEXT', base_chapter: 'Management',
            blocks: blocks('Manage Clusters (Rewritten)', 'Brand new UAT instructions.'),
        }, null, 2))

        await withRefWriter(dir, async writer => {
            const sidebar = await writer.generate_sidebar(path.join(docsDir, 'tutorials'), docsDir)
            await writer.write_docs(path.join(docsDir, 'tutorials'), 'root')

            // Single .md emitted under retired table; NO duplicate .md under Vector Database.
            const mergedPath = path.join(docsDir, 'tutorials/management/manage-clusters.md')
            const duplicatePath = path.join(docsDir, 'tutorials/vector-database/manage-clusters.md')
            assert.equal(fs.existsSync(mergedPath), true)
            assert.equal(fs.existsSync(duplicatePath), false)

            const md = fs.readFileSync(mergedPath, 'utf8')
            assert.equal(/^channel:/m.test(md), false)
            assert.match(md, /^token: tok-old$/m)
            assert.match(md, /^next_token: tok-new$/m)
            assert.match(md, /^hide_title: true$/m)
            assert.match(md, /<NextChannel action="exclude">[\s\S]*Old production instructions\.[\s\S]*<\/NextChannel>/)
            assert.match(md, /<NextChannel action="include">[\s\S]*Brand new UAT instructions\.[\s\S]*<\/NextChannel>/)

            // Legacy sidebar entry is navOnly retired; new table sidebar entry is a NEXT link to /docs/manage-clusters.
            const mgmt = sidebar.find(item => item.key === 'category:tutorials/management')
            const vdb = sidebar.find(item => item.key === 'category:tutorials/vector-database')
            assert.deepEqual(mgmt.items[0].customProps, { channel: 'retire-in-next', navOnly: true })
            assert.deepEqual(vdb.items[1], {
                type: 'link',
                href: '/docs/manage-clusters',
                label: 'Manage Clusters (Rewritten)',
                key: 'doc:tutorials/vector-database/manage-clusters',
                customProps: { channel: 'next' },
            })

            // Both coverage and source contract validators pass on the paired output.
            const { validateGuidesCoverage } = require('../../../../scripts/validate-guides-coverage')
            const { validateGuidesSourceContract } = require('../../../../scripts/validate-guides-source-contract')
            validateGuidesCoverage({ outputDir: path.join(docsDir, 'tutorials'), sidebar })
            const snapshot = {
                schema_version: 3,
                manual: 'guides',
                navigation_records: [
                    { record_id: 'rec-old', table_id: 'tblmgmt', table_name: 'Management', placement_type: 'canonical', parent_record_ids: [], order: 0, title: 'Manage Clusters (Legacy)', slug: 'manage-clusters', targets: ['zilliz.saas'], progress: 'Published', doc_token: 'tok-old' },
                    { record_id: 'rec-new', table_id: 'tblvdb', table_name: 'Vector Database', placement_type: 'canonical', parent_record_ids: [], order: 0, title: 'Manage Clusters (Rewritten)', slug: 'manage-clusters', targets: ['zilliz.saas'], progress: 'Published', doc_token: 'tok-new', chapter: 'Management' },
                ],
                records: [
                    { record_id: 'rec-old', doc_token: 'tok-old' },
                    { record_id: 'rec-new', doc_token: 'tok-new' },
                ],
            }
            validateGuidesSourceContract({ snapshot, site: 'en', target: 'zilliz.saas', outputDir: path.join(docsDir, 'tutorials'), sidebar })
        })
    })
}

async function run() {
    await testFilterContentPassesNextChannelTagsThrough()
    await testFilterContentLiftsNextChannelTagsFromInlineCode()
    await testFilterContentRejectsReservedChannelTargets()
    await testValidateNextChannelTagsAcceptsWellFormedTags()
    await testValidateNextChannelTagsRejectsStructuralErrors()
    await testValidateNextChannelTagsRejectsNextChannelPages()
    await testValidateNextChannelTagsRejectsRetireInNextPages()
    await testFrontMattersEmitRetireInNextChannel()
    await testSidebarMarksRetireInNextDocsViaCustomProps()
    await testRefSidebarChannelFollowsTargetByDefault()
    await testRefSidebarExplicitChannelOverridesTarget()
    await testRefSidebarSharedFallbackChannelIgnoresRefMark()
    await testRefSidebarEntryIsNavigationOnlyLinkShape()
    await testExtractDescriptionResolvesCurrentView()
    await testValidateChannelCodeDirectivesAcceptsWellFormedFences()
    await testValidateChannelCodeDirectivesRejectsStructuralErrors()
    await testRetiredCanonicalReferencedByNextRefStaysLiveAndNavOnlyInSidebar()
    await testSameSlugRetiredAndNextPairMergesIntoSingleNextChannelDoc()
    console.log('larkDocWriter next-channel tests passed')
}

run().catch(error => {
    console.error(error)
    process.exit(1)
})
