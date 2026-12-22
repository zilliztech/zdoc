#!/usr/bin/env node
'use strict'

// CLI entrypoint for the Terraform upstream refresh lane (design/13 §6 P2).
//
//   # report whether a newer stable release needs a pin bump (read-only)
//   node scripts/terraform-upstream/refresh.js --out tmp/terraform-upstream-refresh
//
//   # reconcile fragments and write inventory + skeleton, lock last
//   node scripts/terraform-upstream/refresh.js --apply --out tmp/terraform-upstream-refresh
//
//   # pin an exact stable release (e.g. replaying a dispatch input)
//   node scripts/terraform-upstream/refresh.js --release 0.6.48 --apply
//
// Exit codes: 0 current or applied; 1 a refresh is available but was not
// applied; 2 resolution/extraction/contract failure.

const path = require('node:path')

const DEFAULT_ROOT = path.join(__dirname, '..', '..', 'packages', 'docs-tooling', 'src', 'reference', 'terraform')
const DEFAULT_LOCK = path.join(DEFAULT_ROOT, 'meta', 'upstream', 'terraform-upstream-lock.json')
const DEFAULT_SKELETON = path.join(DEFAULT_ROOT, 'meta', 'upstream', 'terraform-upstream-skeleton.json')
const DEFAULT_META = path.join(DEFAULT_ROOT, 'meta')

const {
    renderRefreshReportMarkdown,
    runRefresh,
} = require(path.join(DEFAULT_ROOT, 'upstream', 'terraformUpstreamRefresh'))
const {TERRAFORM_TRANSLATION_LOCALES} = require(path.join(DEFAULT_ROOT, 'upstream', 'terraformTranslation'))
const {createGatewayClient} = require(path.join(DEFAULT_ROOT, '..', 'common', 'upstream', 'gateway-client'))
const {laneConfigPath, loadLaneConfig} = require(path.join(DEFAULT_ROOT, '..', 'common', 'upstream', 'lane-config'))

const DEFAULT_TRANSLATION_LOCALES = Object.freeze(['zh-CN'])

// PR-11 (H14): the lane config's `translation.locales` decides which locales
// the refresh translates in the same run (committed default: zh-CN only;
// adding `ja-JP` there activates the ja same-batch slice). An explicit
// `--translation-locales` value overrides for one run. Values outside the
// adapter's supported set fail closed; zh-CN must stay in the set because it
// is the lane's primary gate.
function resolveTranslationLocales({flag, laneConfig} = {}) {
    const source = flag !== undefined && flag !== null && String(flag).trim() !== ''
        ? String(flag).split(',').map(value => value.trim()).filter(Boolean)
        : (Array.isArray(laneConfig?.translation?.locales) ? laneConfig.translation.locales : null)
    if (!source) return [...DEFAULT_TRANSLATION_LOCALES]
    for (const locale of source) {
        if (!TERRAFORM_TRANSLATION_LOCALES.includes(locale)) {
            throw new Error(`TERRAFORM_TRANSLATION_LOCALES_INVALID: ${JSON.stringify(locale)} is not one of ${TERRAFORM_TRANSLATION_LOCALES.join(', ')}`)
        }
    }
    if (!source.includes('zh-CN')) {
        throw new Error('TERRAFORM_TRANSLATION_LOCALES_INVALID: zh-CN is the primary locale and cannot be dropped')
    }
    return [...new Set(source)]
}

function parseArgs(argv) {
    const args = {
        lock: DEFAULT_LOCK,
        skeleton: DEFAULT_SKELETON,
        meta: DEFAULT_META,
        out: null,
        release: null,
        platform: undefined,
        terraformBin: 'terraform',
        tokenEnv: 'TERRAFORM_UPSTREAM_GITHUB_TOKEN',
        mode: null,
        apply: false,
        agentMode: null,
        agentMaxItems: null,
        agentDeadlineMs: null,
        agentDecisions: null,
        translationLocales: null,
        help: false,
    }
    for (let index = 0; index < argv.length; index += 1) {
        const arg = argv[index]
        const next = () => {
            index += 1
            if (index >= argv.length) throw new Error(`missing value for ${arg}`)
            return argv[index]
        }
        switch (arg) {
            case '--lock': args.lock = next(); break
            case '--skeleton': args.skeleton = next(); break
            case '--meta': args.meta = next(); break
            case '--out': args.out = next(); break
            case '--release': args.release = next(); break
            case '--mode': args.mode = next(); break
            case '--platform': args.platform = next(); break
            case '--terraform-bin': args.terraformBin = next(); break
            case '--token-env': args.tokenEnv = next(); break
            case '--agent-mode': args.agentMode = next(); break
            case '--agent-max-items': args.agentMaxItems = next(); break
            case '--agent-deadline-ms': args.agentDeadlineMs = next(); break
            case '--agent-decisions': args.agentDecisions = next(); break
            case '--translation-locales': args.translationLocales = next(); break
            case '--apply': args.apply = true; break
            case '--help': args.help = true; break
            default: throw new Error(`unknown argument: ${arg}`)
        }
    }
    return args
}

function parsePositiveIntegerArg(value, flag) {
    if (value === null || value === undefined) return undefined
    if (!/^[0-9]+$/u.test(String(value))) {
        throw new Error(`TERRAFORM_UPSTREAM_AGENT_LIMITS_INVALID: ${flag} must be a positive integer; got ${JSON.stringify(String(value)).slice(0, 40)}`)
    }
    const parsed = Number(value)
    if (!Number.isInteger(parsed) || parsed <= 0) {
        throw new Error(`TERRAFORM_UPSTREAM_AGENT_LIMITS_INVALID: ${flag} must be a positive integer; got ${JSON.stringify(String(value)).slice(0, 40)}`)
    }
    return parsed
}

async function main(argv) {
    const args = parseArgs(argv)
    if (args.help) {
        process.stdout.write('Usage: refresh.js [--release X.Y.Z] [--mode report|stage|apply|publish] [--apply] [--out DIR] [--lock PATH] [--skeleton PATH] [--meta DIR] [--platform os_arch] [--terraform-bin BIN] [--token-env NAME] [--agent-mode off|proposals|apply] [--agent-max-items N] [--agent-deadline-ms MS] [--agent-decisions PATH] [--translation-locales zh-CN,ja-JP]\n')
        return 0
    }
    const token = process.env[args.tokenEnv] || process.env.GITHUB_TOKEN || null
    const mode = args.mode || (args.apply ? 'apply' : undefined)
    const maxItems = parsePositiveIntegerArg(args.agentMaxItems, '--agent-max-items')
    const deadlineMs = parsePositiveIntegerArg(args.agentDeadlineMs, '--agent-deadline-ms')
    const laneConfig = loadLaneConfig(laneConfigPath('terraform'), {expectedId: 'terraform'})
    const translationLocales = resolveTranslationLocales({flag: args.translationLocales, laneConfig})
    const report = await runRefresh({
        lockPath: args.lock,
        skeletonPath: args.skeleton,
        metaDir: args.meta,
        targetVersion: args.release,
        apply: args.apply,
        ...(mode ? {mode} : {}),
        translationLocales,
        translation: {
            env: process.env,
            createClient: wiring => createGatewayClient({...wiring, fetchImpl: globalThis.fetch}),
        },
        agent: {
            ...(args.agentMode ? {mode: args.agentMode} : {}),
            ...(maxItems !== undefined || deadlineMs !== undefined ? {
                limits: {
                    ...(maxItems !== undefined ? {maxItems} : {}),
                    ...(deadlineMs !== undefined ? {deadlineMs} : {}),
                },
            } : {}),
            ...(args.agentDecisions ? {replayDecisionsPath: args.agentDecisions} : {}),
            env: process.env,
            createClient: wiring => createGatewayClient({...wiring, fetchImpl: globalThis.fetch}),
        },
        outDir: args.out,
        platform: args.platform,
        terraformBin: args.terraformBin,
        token,
    })
    process.stdout.write(`${renderRefreshReportMarkdown(report)}\n`)
    if (report.status === 'refresh-available') return 1
    return 0
}

if (require.main === module) {
    main(process.argv.slice(2))
        .then(code => {
            process.exitCode = code
        })
        .catch(error => {
            process.stderr.write(`${error.message}\n`)
            if (error?.stderr) process.stderr.write(`${String(error.stderr).trimEnd()}\n`)
            process.exitCode = 2
        })
}

module.exports = {DEFAULT_LOCK, DEFAULT_META, DEFAULT_SKELETON, DEFAULT_TRANSLATION_LOCALES, main, parseArgs, resolveTranslationLocales}
