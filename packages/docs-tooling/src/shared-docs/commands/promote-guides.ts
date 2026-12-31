import { link, mkdir, mkdtemp, rm, unlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { isEnglishUatBuildIdentity } from '../../../../../deploy/contracts/verify-image.mjs'
import { readCurrentUat } from '../../../../../scripts/docs-workflow/shared-guides-promote/deployment.mjs'
import { isJenkinsBuildNumber, isReleaseSha, openJenkinsUatEvidence, type JenkinsEvidenceReader, type JenkinsPreviewEnvironment } from '../adapters/jenkins-promotion-evidence'
import { collectPromotionPreview, prepareJenkinsUatPromotion, preparePromotion, prepareUatEvidencePromotion, previewJenkinsUatEvidence, previewUatEvidence, promotionError, readUatGitDirectories, type UatEvidenceEnvironment } from '../adapters/promotion'
import { gitMetadataDirectories } from '../adapters/updates/git'
import { promotionPageId, type GuidesPromotionResult, type PromotionNotice, type PromotionPreview } from '../core/promotion'
import { checkOutput } from './update'

const serialize = (value: unknown) => JSON.stringify(value, null, 2) + '\n'
const noticeSuffix = (notices?: readonly PromotionNotice[]) =>
  notices?.length ? ` Notices: ${notices.map(notice => `${notice.code}${notice.page ? `(${notice.page})` : ''}`).join(', ')}.` : ''

const usage = [
  'shared-docs promote-guides --mode preview --github-uat current [--page ID] --repo UPSTREAM --dev ZDOC_DEV --out DIRECTORY',
  'shared-docs promote-guides --mode prepare --github-uat current --repo UPSTREAM --dev ZDOC_DEV --out DIRECTORY --preview FILE --pages ID,ID|all-eligible',
  'GitHub UAT requires GUIDES_UAT_BOT_ID from the trusted runner and the current successful shared-guides-uat-en deployment.',
  'shared-docs promote-guides --mode preview --jenkins-build NUMBER [--release-sha FULL_SHA] [--page ID] --repo UPSTREAM --dev ZDOC_DEV --out DIRECTORY',
  'shared-docs promote-guides --mode prepare --jenkins-build NUMBER [--release-sha FULL_SHA] --repo UPSTREAM --dev ZDOC_DEV --out DIRECTORY --preview FILE --pages ID,ID|all-eligible',
  'shared-docs promote-guides --mode preview --uat-build vdc-jenkins/english-uat/BUILD [--page ID] --repo UPSTREAM --dev ZDOC_DEV --out DIRECTORY',
  'shared-docs promote-guides --mode prepare --uat-build vdc-jenkins/english-uat/BUILD --repo UPSTREAM --dev ZDOC_DEV --out DIRECTORY --preview FILE --pages ID,ID|all-eligible',
  'shared-docs promote-guides --mode preview --uat-record FILE --repo UPSTREAM --dev ZDOC_DEV --out DIRECTORY',
  'shared-docs promote-guides --mode prepare --uat-record FILE --repo UPSTREAM --dev ZDOC_DEV --out DIRECTORY --preview FILE --pages ID,ID|all-eligible',
  'Run from the candidate zdoc checkout. Committed HEADs supply the candidate and dev baselines.',
  'The Jenkins build modes require VDC_JENKINS_PREVIEW_ORIGIN, VDC_JENKINS_PREVIEW_JOB, VDC_JENKINS_PREVIEW_USER and VDC_JENKINS_PREVIEW_API_TOKEN from the trusted runner.',
  'The UAT build modes validate a record from the trusted mount supplied by the release environment.',
  'Preview writes only promotion-preview.json. Prepare writes promotion-result.json and, when prepared, promotion.patch without editing any repository.',
  'Pass a version-1 replay envelope with observation "replay", a nested English UAT release record, and openUpdatePages (an explicit list).',
  'Pass a fresh output directory. Replay artifacts describe local evidence only.',
].join('\n') + '\n'

type Options = { upstream: string; dev: string; out: string } & (
  | { mode: 'preview'; record: string }
  | { mode: 'preview'; build: string; releaseSha?: string; page?: string; source: 'mount' | 'jenkins' | 'github' }
  | { mode: 'prepare'; record: string; preview: string; selection: 'all-eligible' | string[] }
  | { mode: 'prepare'; build: string; releaseSha?: string; source: 'mount' | 'jenkins' | 'github'; preview: string; selection: 'all-eligible' | string[] }
)

function parseSelection(input: string): 'all-eligible' | string[] {
  if (input === 'all-eligible') return input
  const selection = input === '' ? [] : input.split(',')
  if (selection.some(page => !promotionPageId(page)) || new Set(selection).size !== selection.length) {
    throw new Error('--pages must be a unique comma-separated list of Guides page IDs or all-eligible')
  }
  return selection
}

function argumentsFor(argv: string[], root: string): Options {
  const flags = new Set(['--mode', '--uat-record', '--uat-build', '--jenkins-build', '--release-sha', '--github-uat', '--page', '--repo', '--dev', '--out', '--preview', '--pages'])
  const values = new Map<string, string>()
  for (let index = 0; index < argv.length; index += 2) {
    const [flag, value] = argv.slice(index, index + 2)
    if (!flags.has(flag) || values.has(flag)) throw new Error(`Unknown or repeated option: ${flag}`)
    if (value === undefined || value.startsWith('--') || /[\0\r\n]/.test(value) || (!value && flag !== '--pages')) {
      throw new Error(`${flag} requires a value`)
    }
    values.set(flag, value)
  }
  function required(flag: string) {
    if (!values.has(flag)) throw new Error(`${flag} is required`)
    return values.get(flag)!
  }
  const mode = required('--mode')
  if (mode !== 'preview' && mode !== 'prepare') throw new Error('--mode must be preview or prepare')
  const path = (flag: string) => resolve(root, required(flag))
  const requestPaths = () => ({ upstream: path('--repo'), dev: path('--dev'), out: path('--out') })
  if (values.has('--uat-build') && values.has('--jenkins-build')) throw new Error('--uat-build and --jenkins-build are mutually exclusive')
  if (values.has('--github-uat') && (values.has('--uat-build') || values.has('--jenkins-build'))) {
    throw new Error('--github-uat and explicit builds are mutually exclusive')
  }
  const releaseSha = values.get('--release-sha')
  if (releaseSha !== undefined && (!values.has('--jenkins-build') || !isReleaseSha(releaseSha))) {
    throw new Error('--release-sha requires --jenkins-build and the full approved release SHA')
  }
  const buildFlag = values.has('--github-uat') ? '--github-uat' : values.has('--jenkins-build') ? '--jenkins-build' : '--uat-build'
  if (values.has(buildFlag)) {
    if (values.has('--uat-record')) throw new Error(`${buildFlag} and --uat-record are mutually exclusive`)
    const build = required(buildFlag)
    const source = buildFlag === '--github-uat' ? 'github' : buildFlag === '--jenkins-build' ? 'jenkins' : 'mount'
    if (source === 'github' && build !== 'current') throw new Error('--github-uat requires current')
    if (source === 'jenkins' && !isJenkinsBuildNumber(build)) throw new Error('--jenkins-build requires an exact positive build number')
    if (source === 'mount' && !isEnglishUatBuildIdentity(build)) throw new Error('--uat-build requires an exact English UAT build identity')
    if (mode === 'preview') {
      if (values.has('--preview') || values.has('--pages')) throw new Error('--preview and --pages are prepare options')
      const page = values.get('--page')
      if (page !== undefined && !promotionPageId(page)) throw new Error('--page requires one Guides page ID')
      return { mode, ...requestPaths(), build, releaseSha, ...(page !== undefined ? { page } : {}), source }
    }
    if (values.has('--page')) throw new Error('--page is preview only')
    return { mode, ...requestPaths(), build, releaseSha, source, preview: path('--preview'), selection: parseSelection(required('--pages')) }
  }
  if (values.has('--page')) throw new Error('--page requires --uat-build or --jenkins-build')
  const common = { record: path('--uat-record'), ...requestPaths() }
  if (mode === 'preview') {
    if (values.has('--preview') || values.has('--pages')) throw new Error('--preview and --pages are prepare options')
    return { mode, ...common }
  }
  return { mode, ...common, preview: path('--preview'), selection: parseSelection(required('--pages')) }
}

async function reserveOutput(options: Options, master: string, uatEvidenceEnvironment: UatEvidenceEnvironment) {
  const { out, upstream, dev } = options
  const repositories = [...new Set([master, upstream, dev])]
  // Git accepts subdirectories as -C, so protect the discovered worktree
  // as well as each requested path and its metadata directories.
  const protectedDirectories = 'build' in options
    ? (await Promise.all(repositories.map(readUatGitDirectories))).flatMap(root =>
      root.worktree ? [...root.metadata, root.worktree] : root.metadata)
    : (await Promise.all(repositories.map(gitMetadataDirectories))).flat()
  const requestDirectories = [...repositories, ...protectedDirectories]
  const evidenceRoot = 'source' in options && options.source === 'mount' ? uatEvidenceEnvironment.VDC_JENKINS_EVIDENCE_ROOT : undefined
  const inputs = [...requestDirectories, ...('record' in options ? [options.record] : []),
    ...(options.mode === 'prepare' ? [options.preview] : []), ...(evidenceRoot ? [evidenceRoot] : [])]
  await checkOutput(out, inputs)
  await mkdir(dirname(out), { recursive: true })
  await checkOutput(out, inputs)
  // No reuse of a prior attempt, including an existing empty directory.
  await mkdir(out, { mode: 0o700 })
  return [...requestDirectories, out]
}

/** Publish the verified report last. A patch by itself carries no preparation outcome. */
async function publishPrepared(out: string, report: GuidesPromotionResult, patch: string) {
  const staging = await mkdtemp(join(out, '.promotion-'))
  const patchPath = join(out, 'promotion.patch')
  let patchPublished = false
  let reportPublished = false
  try {
    await writeFile(join(staging, 'promotion.patch'), patch, { flag: 'wx' })
    await writeFile(join(staging, 'promotion-result.json'), serialize(report), { flag: 'wx' })
    await link(join(staging, 'promotion.patch'), patchPath)
    patchPublished = true
    await link(join(staging, 'promotion-result.json'), join(out, 'promotion-result.json'))
    reportPublished = true
  } catch (error) {
    if (patchPublished) await unlink(patchPath)
    throw error
  } finally {
    try { await rm(staging, { recursive: true, force: true }) }
    catch (error) {
      // Cleanup cannot invalidate a report that has already committed.
      if (!reportPublished) throw error
    }
  }
}

export async function runGuidesPromotion(
  argv: string[],
  master: string,
  write = (message: string) => process.stdout.write(message),
  jenkinsEnvironment?: JenkinsPreviewEnvironment,
  uatEvidenceEnvironment: UatEvidenceEnvironment = {},
): Promise<number> {
  delete process.env.VDC_JENKINS_PREVIEW_API_TOKEN
  if (argv.length === 1 && argv[0] === '--help') {
    write(usage)
    return 0
  }
  let options: Options
  let readJenkins: JenkinsEvidenceReader | undefined
  let requestDirectories: string[]
  try {
    options = argumentsFor(argv, master)
    if ('source' in options && options.source === 'github') {
      const githubUat = await readCurrentUat(uatEvidenceEnvironment.GUIDES_UAT_BOT_ID)
      options.build = githubUat.record.jenkinsBuildIdentity
      uatEvidenceEnvironment = { ...uatEvidenceEnvironment, githubUat }
    }
    if ('source' in options && options.source === 'jenkins') readJenkins = openJenkinsUatEvidence(options.build, jenkinsEnvironment, options.releaseSha)
    requestDirectories = await reserveOutput(options, master, uatEvidenceEnvironment)
  } catch (error) {
    write(`Guides promotion arguments: ${promotionError(error)}\n`)
    return 2
  }

  const scratch = await mkdtemp(join(tmpdir(), 'shared-guides-promotion-'))
  try {
    if ('build' in options && options.mode === 'preview') {
      const report = readJenkins
        ? await previewJenkinsUatEvidence({ ...options, master }, readJenkins, scratch)
        : await previewUatEvidence({ ...options, master, requestDirectories, uatEvidenceEnvironment }, scratch)
      await writeFile(join(options.out, 'promotion-preview.json'), serialize(report), { flag: 'wx' })
      const reason = 'reason' in report.deployment ? report.deployment.reason
        : 'pages' in report ? report.reason
        : report.comparison.status === 'blocked' ? report.comparison.reason : undefined
      const source = report.observation === 'jenkins-direct' ? 'Jenkins UAT' : 'UAT'
      if (reason) {
        write(`Guides ${source} preview paused: ${reason}${noticeSuffix(report.notices)}\n`)
      } else if ('pages' in report) {
        const count = (status: string) => report.pages.filter(page => page.status === status).length
        write(`Guides ${source} evidence preview written. ${count('eligible')} eligible, ${count('unnecessary')} unnecessary, ${count('blocked')} blocked. Image label verification and operator acceptance are pending. Open update PRs were not checked.${noticeSuffix(report.notices)}\n`)
      } else {
        write(`Guides ${source} evidence preview written. Image label verification and operator acceptance are pending. Open update PRs were not checked.${noticeSuffix(report.notices)}\n`)
      }
      return report.status === 'paused' ? 1 : 0
    }
    if (options.mode === 'preview') {
      let report: PromotionPreview
      try {
        report = (await collectPromotionPreview({ ...options, master }, scratch)).preview
      } catch (error) {
        report = { schema_version: 1, observation: 'replay', status: 'paused', reason: promotionError(error), pages: [], notices: [] }
      }
      await writeFile(join(options.out, 'promotion-preview.json'), serialize(report), { flag: 'wx' })
      const count = (status: string) => report.pages.filter(page => page.status === status).length
      write(report.reason ? `Guides promotion paused: ${report.reason}\n`
        : `Guides promotion replay preview written. ${count('eligible')} eligible, ${count('unnecessary')} unnecessary, ${count('blocked')} blocked.${noticeSuffix(report.notices)}\n`)
      return report.status === 'paused' ? 1 : 0
    }
    let report: GuidesPromotionResult
    let patch: string | undefined
    if ('build' in options) {
      try {
        const prepared = readJenkins
          ? await prepareJenkinsUatPromotion({ ...options, master, previewPath: options.preview }, readJenkins, scratch)
          : await prepareUatEvidencePromotion({ ...options, master, previewPath: options.preview, requestDirectories, uatEvidenceEnvironment }, scratch)
        report = prepared.result
        patch = prepared.patch
      } catch (error) {
        const reason = promotionError(error)
        report = {
          schema_version: 1,
          observation: options.source === 'jenkins' ? 'jenkins-direct' : options.source === 'github' ? 'github-deployment' : 'uat-evidence',
          status: 'paused',
          build: options.build,
          deployment: { status: 'unavailable', reason },
          selected: [],
          pages: [],
          reasons: [reason],
          imageLabels: { status: 'pending' },
          operatorAcceptance: { status: 'pending' },
          openUpdatePrs: { status: 'unobserved' },
        }
      }
    } else {
      try {
        const prepared = await preparePromotion({ ...options, master, previewPath: options.preview }, scratch)
        report = prepared.result
        patch = prepared.patch
      } catch (error) {
        report = { schema_version: 1, observation: 'replay', status: 'paused', selected: [], pages: [], reasons: [promotionError(error)] }
      }
    }
    const resultPath = join(options.out, 'promotion-result.json')
    if (patch === undefined) {
      await writeFile(resultPath, serialize(report), { flag: 'wx' })
    } else {
      try {
        await publishPrepared(options.out, report, patch)
      } catch (error) {
        const { patchSha256: _patchSha256, ...attempt } = report
        report = { ...attempt, status: 'paused', reasons: [`Could not publish prepared artifacts: ${promotionError(error)}`] }
        await writeFile(resultPath, serialize(report), { flag: 'wx' })
      }
    }
    if (report.observation === 'replay') {
      if (report.status === 'paused') {
        const reasons = [...report.reasons, ...report.pages.filter(page => page.reason).map(page => `${page.page}: ${page.reason}`)]
        write(`Guides promotion paused: ${reasons.join('\n')}${noticeSuffix(report.notices)}\n`)
        return 1
      }
      write(report.status === 'empty'
        ? `Guides promotion replay selected no pages.${noticeSuffix(report.notices)}\n`
        : `Guides promotion replay patch and report written.${noticeSuffix(report.notices)}\n`)
      return 0
    }
    const source = report.observation === 'jenkins-direct' ? 'Jenkins UAT' : 'UAT'
    if (report.status === 'paused') {
      const reasons = [...report.reasons, ...report.pages.filter(page => page.reason).map(page => `${page.page}: ${page.reason}`)]
      write(`Guides ${source} promotion paused: ${reasons.join('\n')}${noticeSuffix(report.notices)}\n`)
      return 1
    }
    write(report.status === 'empty'
      ? `Guides ${source} promotion selected no pages. Image label verification and operator acceptance are pending. Open update PRs were not checked.${noticeSuffix(report.notices)}\n`
      : `Guides ${source} promotion patch and report written. Image label verification and operator acceptance are pending. Open update PRs were not checked.${noticeSuffix(report.notices)}\n`)
    return 0
  } finally {
    await rm(scratch, { recursive: true, force: true })
  }
}
