'use strict'

// Unit tests for the shared writing-unit lifecycle: declared materials only,
// one draft output, no truncation, bounded repair, and fail-closed collection.
// The lane suites cover the same contract end to end; these pin the helper so a
// regression names the helper instead of an entire lane.

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {createFlagsValidator} = require('../../packages/docs-tooling/src/reference/common/agentSandbox/flags')
const {defaultScratchRoot, prepareWritingUnit, sanitizePaths} = require('./agent-writing-unit')

const validateFlags = createFlagsValidator({allowedKinds: ['flag_cloud_incompatibility', 'update_metadata']})
const FLAGS = {items: [{kind: 'flag_cloud_incompatibility', summary: 'Cloud cannot do this.', evidence: [{source: 'sdk-source', ref: 'src/a.ts:Thing'}]}]}

const MATERIALS = [
    {name: 'current.md', role: 'fragment', text: '# Page\n\nCurrent body.\n', purpose: 'the page as it is today'},
    {name: 'diff.patch', role: 'diff', text: 'diff --git a/x b/x\n+apiKey\n', purpose: 'the source change'},
    {name: 'index.md', role: 'skeleton', text: 'Storage.md  (upstream page Storage.md)\n', purpose: 'pages you may link to'},
]

const promptBuilder = ({files}) => `Files:\n${files.map(file => `${file.promptPath} ${file.bytes} bytes ${file.purpose}`).join('\n')}\nWrite draft.md.`
const repairPromptBuilder = ({diagnostics}) => `Fix draft.md:\n${diagnostics.join('\n')}`

function scratch() {
    return defaultScratchRoot('agent-unit-test-')
}

/** A fake runner that writes whatever `draftFor` answers, recording every turn. */
function fakeRunner(scratchRoot, draftFor) {
    const turns = []
    const runThread = async({prompt, workingDirectory, unit}) => {
        turns.push({prompt, workingDirectory, unit})
        const text = draftFor({prompt, workingDirectory, unit, turn: turns.length})
        if (text !== undefined) fs.writeFileSync(path.join(workingDirectory, 'draft.md'), text)
        return {text: 'DONE', usage: {input_tokens: 1, output_tokens: 1}}
    }
    return {turns, runThread}
}

function unitFor(scratchRoot, overrides = {}) {
    return prepareWritingUnit({
        scratchRoot,
        unitId: 'page-unit-1',
        product: 'zilliz-docs',
        groupId: 'node',
        materials: MATERIALS,
        promptBuilder,
        repairPromptBuilder,
        runThread: async() => ({text: 'DONE'}),
        validateFlags,
        unit: {page: 'Volume/VolumeManager.md'},
        ...overrides,
    })
}

test('prepareWritingUnit stages exactly the declared materials and lists them in the prompt', () => {
    const root = scratch()
    const unit = unitFor(root)
    try {
        assert.equal(unit.overBudget, null)
        assert.deepEqual(unit.files.map(file => file.path), ['in/current.md', 'in/diff.patch', 'in/index.md'])
        // in/ holds exactly the declared materials, byte for byte, read-only.
        const staged = fs.readdirSync(path.join(unit.sandboxRoot, 'in')).sort()
        assert.deepEqual(staged, ['current.md', 'diff.patch', 'index.md'])
        assert.equal(fs.statSync(path.join(unit.sandboxRoot, 'in', 'current.md')).mode & 0o777, 0o444)
        assert.deepEqual(unit.manifest.outputs, {draft: 'out/draft.md', flags: 'out/flags.json'})
        assert.deepEqual(unit.manifest.allowedCommands, [])
        assert.deepEqual(unit.manifest.inputs.map(input => input.path).sort(), ['in/current.md', 'in/diff.patch', 'in/index.md'])
        // The prompt carries cwd-relative names, sizes and purposes — never
        // contents, and never the host-side `in/` spelling the thread cannot see.
        assert.ok(unit.prompt.includes('../in/current.md'))
        assert.ok(!unit.prompt.includes(' in/current.md'))
        assert.ok(unit.prompt.includes('Write draft.md.'))
        assert.ok(unit.prompt.includes(`${Buffer.byteLength(MATERIALS[0].text)} bytes`))
        assert.ok(!unit.prompt.includes('Current body.'))
        assert.ok(!unit.prompt.includes(unit.sandboxRoot))
        assert.ok(!unit.prompt.includes(root))
        // The unit is collectable and its layout is the manifest plus in/ plus out/.
        assert.deepEqual(fs.readdirSync(unit.sandboxRoot).sort(), ['agent-manifest.json', 'in', 'out'])
    } finally {
        unit.cleanup()
        fs.rmSync(root, {recursive: true, force: true})
    }
})

test('a unit over its byte budget is reported, never truncated and never staged', async() => {
    const root = scratch()
    let ran = 0
    const unit = unitFor(root, {
        budgetBytes: 80,
        runThread: async() => {
            ran += 1
            return {text: ''}
        },
    })
    try {
        assert.equal(unit.overBudget.reason, 'unit_too_large')
        assert.equal(unit.overBudget.budget_bytes, 80)
        assert.ok(unit.overBudget.bytes > 80)
        assert.equal(unit.overBudget.material_bytes, unit.files.reduce((total, file) => total + file.bytes, 0))
        assert.equal(fs.readdirSync(root).length, 0, 'an over-budget unit must not create a sandbox')
        await assert.rejects(unit.run(), /AGENT_UNIT_OVER_BUDGET/)
        assert.equal(ran, 0)
    } finally {
        unit.cleanup()
        fs.rmSync(root, {recursive: true, force: true})
    }
})

test('collect returns the draft text and treats a missing draft as a declined proposal', async() => {
    const root = scratch()
    const runner = fakeRunner(root, ({turn}) => (turn === 1 ? '# Draft\n\nBody.\n' : undefined))
    const unit = unitFor(root, {runThread: runner.runThread})
    try {
        await unit.run()
        assert.equal(runner.turns[0].workingDirectory, unit.outDir)
        assert.deepEqual(runner.turns[0].unit, {unitId: 'page-unit-1', page: 'Volume/VolumeManager.md'})
        assert.deepEqual(unit.collect(), {text: '# Draft\n\nBody.\n', files: ['out/draft.md']})
        unit.cleanup()
        // The same unit id, a model that writes nothing: absent, not an error.
        const second = unitFor(root, {runThread: fakeRunner(root, () => undefined).runThread})
        try {
            await second.run()
            assert.deepEqual(second.collect(), {absent: true})
        } finally {
            second.cleanup()
        }
    } finally {
        fs.rmSync(root, {recursive: true, force: true})
    }
})

test('collect fails closed on a stray output file and on a mutated input', async() => {
    const root = scratch()
    const stray = unitFor(root, {
        runThread: fakeRunner(root, ({workingDirectory}) => {
            fs.writeFileSync(path.join(workingDirectory, 'notes.json'), '{}')
            return '# Draft\n'
        }).runThread,
    })
    try {
        await stray.run()
        assert.throws(() => stray.collect(), /AGENT_SANDBOX_OUTPUT_INVENTORY/)
    } finally {
        stray.cleanup()
    }

    const mutant = unitFor(root, {
        runThread: fakeRunner(root, ({workingDirectory}) => {
            // The model rewrites an input it was told is read-only.
            const input = path.join(path.dirname(workingDirectory), 'in', 'current.md')
            fs.chmodSync(path.dirname(input), 0o755)
            fs.chmodSync(input, 0o644)
            fs.writeFileSync(input, '# Tampered\n')
            return '# Draft\n'
        }).runThread,
    })
    try {
        await mutant.run()
        assert.throws(() => mutant.collect(), /AGENT_SANDBOX_INPUT_MUTATED/)
    } finally {
        mutant.cleanup()
        fs.rmSync(root, {recursive: true, force: true})
    }
})

test('collect fails closed on a dangling symlink instead of calling it a declined proposal', async() => {
    const root = scratch()
    const unit = unitFor(root, {
        runThread: async({workingDirectory}) => {
            fs.symlinkSync(path.join(root, 'missing-target.md'), path.join(workingDirectory, 'draft.md'))
            return {text: 'DONE'}
        },
    })
    try {
        await unit.run()
        assert.throws(() => unit.collect(), /AGENT_SANDBOX_OUTPUT_ENTRY_INVALID/)
    } finally {
        unit.cleanup()
        fs.rmSync(root, {recursive: true, force: true})
    }
})

test('repair is bounded, sanitizes sandbox paths, and stops at the limit', async() => {
    const root = scratch()
    const runner = fakeRunner(root, ({turn}) => (turn === 1 ? '# Draft\n' : '# Repaired\n'))
    const unit = unitFor(root, {runThread: runner.runThread, maxRepairTurns: 1})
    try {
        await unit.run()
        assert.equal(unit.canRepair(), true)
        const repaired = await unit.repair({diagnostics: [`${unit.sandboxRoot}: error`, 'plain diagnostic']})
        assert.equal(repaired.text, '# Repaired\n')
        assert.equal(repaired.turn, 1)
        // The diagnostic that named the sandbox is fed back with a placeholder,
        // so the model never learns the runner's absolute layout.
        assert.ok(runner.turns[1].prompt.includes('<sandbox>: error'))
        assert.ok(!runner.turns[1].prompt.includes(unit.sandboxRoot))
        assert.equal(unit.canRepair(), false)
        const exhausted = await unit.repair({diagnostics: ['again']})
        assert.deepEqual(exhausted, {exhausted: true, turn: 1, text: undefined})
        assert.equal(runner.turns.length, 2, 'an exhausted budget must not pay for another turn')
    } finally {
        unit.cleanup()
        fs.rmSync(root, {recursive: true, force: true})
    }
})

test('repair retries its transport without spending repair turns, then throws', async() => {
    const root = scratch()
    let attempts = 0
    const unit = unitFor(root, {
        maxRepairTurns: 2,
        transportAttempts: 3,
        runThread: async({prompt}) => {
            if (prompt.startsWith('Fix draft.md')) {
                attempts += 1
                throw new Error('502 bad gateway')
            }
            return {text: 'DONE'}
        },
    })
    try {
        await unit.run()
        fs.writeFileSync(path.join(unit.outDir, 'draft.md'), '# Draft\n')
        await assert.rejects(unit.repair({diagnostics: ['PRODUCT_NAME_FOUND']}), /502 bad gateway/)
        assert.equal(attempts, 3, 'the repair transport is retried transportAttempts times')
        assert.equal(unit.repairTurns, 1, 'a failed transport consumes one repair turn, not three')
        assert.equal(unit.canRepair(), true, 'the remaining repair budget is still available')
    } finally {
        unit.cleanup()
        fs.rmSync(root, {recursive: true, force: true})
    }
})

test('a path-resolving runner reads ../in/ and writes draft.md at the cwd', async() => {
    const root = scratch()
    const reads = []
    const unit = unitFor(root, {
        runThread: async({workingDirectory}) => {
            // Exactly what an agent that honours the prompt does: materials are a
            // sibling, the output is in the current directory.
            for (const name of ['current.md', 'diff.patch', 'index.md']) {
                reads.push(fs.readFileSync(path.join(workingDirectory, '..', 'in', name), 'utf8'))
            }
            fs.writeFileSync(path.join(workingDirectory, 'draft.md'), '# Resolved\n')
            fs.writeFileSync(path.join(workingDirectory, 'flags.json'), JSON.stringify(FLAGS))
            return {text: 'DONE'}
        },
    })
    try {
        await unit.run()
        assert.deepEqual(reads, MATERIALS.map(material => material.text))
        assert.deepEqual(unit.collect(), {
            text: '# Resolved\n',
            flags: FLAGS,
            files: ['out/draft.md', 'out/flags.json'],
        })
    } finally {
        unit.cleanup()
        fs.rmSync(root, {recursive: true, force: true})
    }
})

test('a runner that writes the host-side out/ path inside the cwd fails collection', async() => {
    const root = scratch()
    const unit = unitFor(root, {
        runThread: async({workingDirectory}) => {
            // The old, wrong contract: cwd=out/ plus the host path `out/draft.md`.
            fs.mkdirSync(path.join(workingDirectory, 'out'), {recursive: true})
            fs.writeFileSync(path.join(workingDirectory, 'out', 'draft.md'), '# Wrong place\n')
            return {text: 'DONE'}
        },
    })
    try {
        await unit.run()
        assert.throws(() => unit.collect(), /AGENT_SANDBOX_OUTPUT_ENTRY_INVALID/)
    } finally {
        unit.cleanup()
        fs.rmSync(root, {recursive: true, force: true})
    }
})

test('the unit collects flags only, and returns a malformed document as a repair diagnostic', async() => {
    const root = scratch()
    const flagsOnly = unitFor(root, {
        runThread: async({workingDirectory}) => {
            fs.writeFileSync(path.join(workingDirectory, 'flags.json'), JSON.stringify(FLAGS))
            return {text: 'DONE'}
        },
    })
    try {
        await flagsOnly.run()
        const collectedFlags = flagsOnly.collect()
        assert.deepEqual(collectedFlags, {flags: FLAGS, files: ['out/flags.json']})
        assert.equal(collectedFlags.text, undefined)
    } finally {
        flagsOnly.cleanup()
    }

    const malformed = unitFor(root, {
        runThread: async({workingDirectory}) => {
            fs.writeFileSync(path.join(workingDirectory, 'flags.json'), JSON.stringify({items: [{kind: 'update_cloud_page', summary: 'x', evidence: [{source: 'a', ref: 'b'}]}]}))
            return {text: 'DONE'}
        },
    })
    try {
        await malformed.run()
        const collected = malformed.collect()
        assert.match(collected.invalid, /AGENT_SANDBOX_FLAGS_KIND/)
        // It is repairable: the next turn writes a valid document.
        await malformed.run('repair')
        fs.writeFileSync(path.join(malformed.outDir, 'flags.json'), JSON.stringify(FLAGS))
        assert.deepEqual(malformed.collect().flags, FLAGS)
    } finally {
        malformed.cleanup()
        fs.rmSync(root, {recursive: true, force: true})
    }
})

test('prepareWritingUnit requires the flags validator', () => {
    const root = scratch()
    try {
        assert.throws(() => prepareWritingUnit({
            scratchRoot: root,
            unitId: 'u-1',
            product: 'zilliz-docs',
            groupId: 'node',
            materials: MATERIALS,
            promptBuilder,
            repairPromptBuilder,
            runThread: async() => ({text: ''}),
        }), /AGENT_UNIT_FLAGS_VALIDATOR/)
    } finally {
        fs.rmSync(root, {recursive: true, force: true})
    }
})

test('cleanup removes the unit and nothing else', () => {
    const root = scratch()
    const unit = unitFor(root)
    unit.cleanup()
    assert.equal(fs.existsSync(unit.unitRoot), false)
    assert.equal(fs.existsSync(root), true, 'the caller-owned scratch root survives')
    fs.rmSync(root, {recursive: true, force: true})
})

test('prepareWritingUnit refuses an unsafe material name and an invalid wiring shape', () => {
    const root = scratch()
    try {
        const base = {
            scratchRoot: root,
            unitId: 'u-1',
            product: 'zilliz-docs',
            groupId: 'node',
            promptBuilder,
            repairPromptBuilder,
            runThread: async() => ({text: ''}),
            validateFlags,
        }
        for (const name of ['../escape.md', '/abs.md', 'sub/../../x.md', '']) {
            assert.throws(() => prepareWritingUnit({...base, materials: [{name, role: 'fragment', text: 'x', purpose: 'p'}]}),
                /AGENT_UNIT_MATERIAL_NAME/)
        }
        assert.throws(() => prepareWritingUnit({...base, materials: []}), /AGENT_UNIT_MATERIALS_EMPTY/)
        assert.throws(() => prepareWritingUnit({...base, materials: MATERIALS, unitId: '../u'}), /AGENT_UNIT_ID/)
        assert.throws(() => prepareWritingUnit({...base, materials: MATERIALS, budgetBytes: 0}), /AGENT_UNIT_BUDGET/)
        assert.throws(() => prepareWritingUnit({...base, materials: MATERIALS, maxRepairTurns: -1}), /AGENT_UNIT_REPAIR_TURNS/)
    } finally {
        fs.rmSync(root, {recursive: true, force: true})
    }
})

test('a turn option is forwarded without overriding prompt, workspace or unit (CA-WP10)', async() => {
    const root = scratch()
    const seen = []
    const unit = unitFor(root, {
        runThread: async input => {
            seen.push(input)
            fs.writeFileSync(path.join(input.workingDirectory, 'draft.md'), '# Page\n\nDraft.\n')
            return {text: 'DONE', usage: {input_tokens: 1, output_tokens: 1}}
        },
    })
    try {
        // `timeoutMs` is the budget knob; the rest is the caller trying to hijack the turn.
        await unit.run(undefined, {timeoutMs: 1234, prompt: 'hijack', workingDirectory: '/', unit: {unitId: 'other'}})
        await unit.repair({diagnostics: ['fix it'], timeoutMs: 4321})
        assert.deepEqual(seen.map(input => input.timeoutMs), [1234, 4321])
        assert.ok(seen[0].prompt.includes('Write draft.md'))
        assert.ok(seen[1].prompt.includes('Fix draft.md:'))
        for (const input of seen) {
            assert.equal(path.basename(input.workingDirectory), 'out')
            assert.equal(input.unit.unitId, 'page-unit-1')
        }
    } finally {
        unit.cleanup()
        fs.rmSync(root, {recursive: true, force: true})
    }
})

test('sanitizePaths replaces a root and its realpath', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-sanitize-'))
    try {
        assert.equal(sanitizePaths(`x ${root}/a y`, [[root, '<root>']]), 'x <root>/a y')
        assert.equal(sanitizePaths('clean', [[root, '<root>']]), 'clean')
    } finally {
        fs.rmSync(root, {recursive: true, force: true})
    }
})