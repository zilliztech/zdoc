// @vitest-environment node
import { createHash } from 'node:crypto'
import { expect, it, vi } from 'vitest'
import * as evidence from '../../shared-docs/adapters/jenkins-promotion-evidence.ts'
import { featureOutputs, readPublication } from '../adapters/github.ts'
import { checkRelease, inspectEvent, inspectUat, planUat } from '../adapters/uat.ts'
import { alpha, beta, pending, repository } from './release-fixture.ts'

const sha = (char: string) => char.repeat(40)
const image = 'sha256:' + 'a'.repeat(64)
const targets = ['limits', 'create'].flatMap(page =>
  (['guides', 'guides-byoc'] as const).map(manual => ({ page, manual, sha256: '1'.repeat(64),
    applies: manual !== 'guides-byoc' || page !== 'limits' })))
function publication() {
  const candidate = {
    id: 'alpha', stage: 'next' as const, site: 'en' as const, master: sha('1'), sourceSha: sha('3'),
    enCommit: sha('2'), run: 42, artifact: 44, digest: 'sha256:' + '7'.repeat(64), targets,
  }
  return { candidate, tips: { master: candidate.master, dev: candidate.sourceSha }, recheck: vi.fn(async () => {}) }
}
function deployment() {
  return {
    github: { deploymentId: 5, statusId: 6, botId: 7 },
    record: { site: 'en', sourceRepository: 'zdoc', mode: 'rebuild', environment: 'uat', status: 'succeeded',
      jenkinsBuildIdentity: 'vdc-jenkins/english-uat/33', sourceSha: sha('3'), finalDeployedDigest: image },
  }
}
function observations() {
  return {
    feature: 'alpha', stage: 'next', sourceSha: sha('3'), buildNumber: '33', builtDigest: image, deployedDigest: image,
    checks: targets.flatMap(({ page, manual }) => ['current', 'next'].map(view => {
      // One product intentionally excludes the preview paragraph.
      const count = view === 'current' || (manual === 'guides-byoc' && page === 'limits') ? 0 : 1
      return { page, manual, view, expected: count, observed: count }
    })),
  }
}

it('keys once per deployed site and final SHA, including a split English/Chinese publication', () => {
  const event = publication()
  const first = planUat(event, new Set())
  expect(first).toEqual({ key: 'en:' + sha('3'), decision: 'would-request-english-uat', reasons: [] })
  const duplicate = publication()
  duplicate.candidate.run++
  duplicate.candidate.id = 'sibling'
  expect(planUat(duplicate, new Set([first.key]))).toMatchObject({ decision: 'hold', reasons: ['duplicate'] })
  expect(planUat(event, new Set(['zh-CN:' + sha('3')])).reasons).toEqual([])
})

it('replays persisted event claims without granting deployment or modifying the ledger', async () => {
  const ledger: string[] = []
  const first = await inspectEvent(publication(), ledger)
  expect(first.decision).toBe('would-request-english-uat')
  expect(ledger).toEqual([])
  const snapshot = JSON.stringify([first.key])
  const restart = publication()
  restart.candidate.run++
  expect((await inspectEvent(restart, JSON.parse(snapshot))).reasons).toEqual(['duplicate'])
  expect(restart.recheck).toHaveBeenCalledOnce()
  for (const bad of [false, ['en:short'], ['en:' + sha('0')], [first.key, first.key]]) {
    await expect(inspectEvent(publication(), bad)).rejects.toThrow()
  }
  const moved = publication()
  moved.recheck.mockRejectedValueOnce(new Error('publication changed'))
  await expect(inspectEvent(moved, [])).rejects.toThrow(/publication changed/)
})

it('stops on stale publications, unknown deployment evidence and changes during the read', async () => {
  const stale = publication()
  stale.tips.master = sha('4')
  stale.tips.dev = sha('5')
  const read = vi.fn(async () => deployment())
  expect((await inspectUat(stale, read)).reasons).toEqual(['master-moved', 'dev-moved'])
  expect(read).not.toHaveBeenCalled()
  expect(stale.recheck).toHaveBeenCalledOnce()
  await expect(inspectUat(publication(), undefined, observations())).resolves.toMatchObject({
    decision: 'hold', reasons: ['no-trusted-uat-evidence'],
  })
  const moved = publication()
  moved.recheck.mockRejectedValueOnce(new Error('publication changed'))
  await expect(inspectUat(moved, read, observations())).rejects.toThrow(/publication changed/)
  const changed = deployment()
  changed.github.statusId++
  read.mockResolvedValueOnce(deployment()).mockResolvedValueOnce(changed)
  await expect(inspectUat(publication(), read, observations())).resolves.toMatchObject({
    decision: 'hold', reasons: ['deployment-changed'],
  })
})

it('requires all four page/manual pairs in both views and never releases to production', async () => {
  const observe = (views?: unknown) => inspectUat(publication(), async () => deployment(), views)
  await expect(observe(observations())).resolves.toMatchObject({
    decision: 'manual-confirmation-required', reasons: [], deployment: { finalDeployedDigest: image },
  })
  expect((await observe()).reasons).toContain('page-checks-required')
  const data = observations()
  expect((await observe({ ...data, checks: data.checks.slice(1) })).reasons).toContain('missing-page-check')
  expect((await observe({ ...data, checks: [...data.checks, data.checks[0]] })).reasons).toContain('unexpected-page-check')
  for (const count of [0, 1]) {
    const checks = data.checks.map(row => ({ ...row, expected: count, observed: count }))
    expect((await observe({ ...data, checks })).reasons).toContain('unexpected-visibility')
  }
  const duplicates = data.checks.map(row => row.expected ? { ...row, expected: 2, observed: 2 } : row)
  expect((await observe({ ...data, checks: duplicates })).reasons).toContain('unexpected-visibility')
  data.checks[0].observed++
  expect((await observe(data)).reasons).toContain('page-check-failed')
  for (const change of [{ feature: 'different' }, { stage: 'current' }, { sourceSha: sha('9') }, { buildNumber: '34' },
    { builtDigest: 'sha256:' + '8'.repeat(64) }, { deployedDigest: 'sha256:' + '9'.repeat(64) }]) {
    expect((await observe({ ...observations(), ...change })).reasons).toContain('observation-mismatch')
  }
})

it('never carries a preview image across promotion or accepts an unconfirmed older build', async () => {
  const next = publication()
  const current = { ...next, candidate: { ...next.candidate, sourceSha: sha('4'), stage: 'current' as const },
    tips: { ...next.tips, dev: sha('4') } }
  const old = deployment()
  expect((await inspectUat(current, async () => old, observations())).reasons).toContain('uat-version-mismatch')
  const fresh = deployment()
  fresh.record.sourceSha = current.candidate.sourceSha
  fresh.record.jenkinsBuildIdentity = 'vdc-jenkins/english-uat/34'
  fresh.record.finalDeployedDigest = 'sha256:' + 'f'.repeat(64)
  const checks = observations().checks.map(row => {
    const count = row.manual === 'guides-byoc' && row.page === 'limits' ? 0 : 1
    return { ...row, expected: count, observed: count }
  })
  const views = { stage: 'current', feature: 'alpha', checks, sourceSha: fresh.record.sourceSha,
    builtDigest: fresh.record.finalDeployedDigest, deployedDigest: fresh.record.finalDeployedDigest, buildNumber: '34' }
  expect((await inspectUat(current, async () => fresh, views)).decision).toBe('manual-confirmation-required')
  expect((await inspectUat(next, async () => ({ record: old.record }), observations())).reasons)
    .toContain('confirm-current-build-in-jenkins')
  const jenkins = {
    number: '33', job: 'docs', buildId: 'jenkins-docs-33', sourceSha: sha('3'), finalDeployedDigest: image,
    stage: { name: 'uat-en' as const, status: 'SUCCESS' as const, id: '2' }, archivePath: 'output.json' as const,
    archiveSha256: '1'.repeat(64), buildMetadataSha256: '2'.repeat(64), stagesSha256: '3'.repeat(64),
  }
  expect((await inspectUat(next, async () => ({ jenkins }), observations())).reasons)
    .toEqual(['confirm-current-build-in-jenkins'])
  const release = { runId: 321, imageTag: 'release-uat' }
  const read = async () => ({ jenkins: { ...jenkins, release } })
  const measured = { ...observations(), release: { ...release, archiveSha256: jenkins.archiveSha256 } }
  const credentials = { origin: 'https://jenkins.example.invalid', job: 'docs', user: 'test', token: 'fixture' }
  const reader = vi.fn(async () => (await read()).jenkins)
  const open = vi.spyOn(evidence, 'openJenkinsUatEvidence').mockReturnValue(reader)
  try {
    const result = await checkRelease('.', next, {
      jenkins: credentials, jenkinsBuild: '33', releaseSha: next.candidate.sourceSha, views: measured,
    })
    expect(open).toHaveBeenCalledWith('33', credentials, next.candidate.sourceSha)
    expect(reader).toHaveBeenCalledTimes(2)
    expect(result.deployment?.release).toEqual(measured.release)
    expect(result.reasons).toEqual(['confirm-current-build-in-jenkins'])
  } finally {
    open.mockRestore()
  }
  expect((await inspectUat(next, read, observations())).reasons).toContain('observation-mismatch')
  expect((await inspectUat(next, async () => ({ jenkins }), measured)).reasons).toContain('observation-mismatch')
  measured.release.archiveSha256 = 'f'.repeat(64)
  expect((await inspectUat(next, read, measured)).reasons).toContain('observation-mismatch')
  for (const change of [{ finalDeployedDigest: '' }, { status: 'failed' }, { site: 'zh-CN' }, { environment: 'prod' }]) {
    await expect(inspectUat(next, async () => ({ ...old, record: { ...old.record, ...change } }), observations()))
      .rejects.toThrow()
  }
})

it('requires the exact approved publication and a numbered Jenkins build before reading release evidence', async () => {
  const next = publication()
  const jenkins = { origin: undefined, job: undefined, user: undefined, token: undefined }
  for (const options of [
    { jenkinsBuild: '33', releaseSha: sha('4') },
    { botId: '7', releaseSha: next.candidate.sourceSha },
    { build: 'vdc-jenkins/english-uat/33', releaseSha: next.candidate.sourceSha },
  ]) {
    await expect(checkRelease('.', next, { jenkins, ...options })).rejects.toThrow(/exact publication candidate/)
  }
  next.tips.dev = sha('4')
  const result = await checkRelease('.', next, { jenkins, jenkinsBuild: '33', releaseSha: next.candidate.sourceSha })
  expect(result.reasons).toEqual(['dev-moved'])
})

it('rejects untrusted workflow and archive metadata without downloading the archive', async () => {
  const id = 660446555
  const run = { id: 42, repository: { id }, head_sha: sha('1'), head_branch: 'master', run_attempt: 1,
    workflow_id: 325883305, path: '.github/workflows/untrusted.yml', status: 'completed', conclusion: 'success' }
  const artifact = { id: 501, name: 'guides-git-publication-42-1', size_in_bytes: 999, expired: false, digest: image,
    workflow_run: { id: run.id, repository_id: id, head_repository_id: id, head_sha: run.head_sha, head_branch: 'master' } }
  const zip = vi.fn(async () => new Uint8Array())
  const get = async (path: string) => {
    if (path.endsWith('/branches/master')) return { name: 'master', protected: true, commit: { sha: run.head_sha } }
    if (path.endsWith('/branches/dev')) return { name: 'dev', commit: { sha: sha('3') } }
    if (path.endsWith('/actions/runs/42')) return run
    if (path.includes('/jobs?')) return { total_count: 0, jobs: [] }
    if (path.includes('/artifacts?')) return { total_count: 1, artifacts: [artifact] }
    return { id }
  }
  const verify = () => readPublication('.', run.id, 'alpha', 'next', { get, zip })
  await expect(verify()).rejects.toThrow('GUIDES_SYNC_UNPROVEN')
  artifact.expired = true
  await expect(verify()).rejects.toThrow(/expiry/)
  artifact.expired = false
  artifact.digest = ''
  await expect(verify()).rejects.toThrow(/digest/)
  artifact.digest = image
  artifact.workflow_run.head_sha = sha('2')
  await expect(verify()).rejects.toThrow(/identity/)
  expect(zip).not.toHaveBeenCalled()
})

it('matches actual source references, publication rows, page receipts and exact output bytes', async () => {
  const { root, commit } = repository()
  const source = '# Sample\n\n<Feature id="alpha">\n\n<include target="saas">\nPreview\n</include>\n\n</Feature>\n\n' +
    '<Feature id="beta">Unrelated pending change for both manuals</Feature>\n'
  const config = 'schema_version: 1\npublish:\n  - {manual: guides, path: tutorials/sample}\n' +
    '  - {manual: guides-byoc, path: tutorials/sample}\n'
  const prefix = 'cloud-docs/guides/pages/sample/'
  const master = commit({ [alpha]: pending, [beta]: pending.replace('alpha', 'beta'),
    [prefix + 'source.md']: source, [prefix + 'page.yaml']: config })
  const doc = { master_sha: master, dev_baseline_sha: sha('1'), en_commit_sha: sha('2'), result_sha: sha('3') }
  const hash = (value: string) => createHash('sha256').update(value).digest('hex')
  const output = { manual: 'guides', path: 'content/en/guides/tutorials/sample.md', sha256: hash('body') }
  const byoc = { manual: 'guides-byoc', path: 'content/en/byoc/tutorials/sample.md', sha256: hash('filtered') }
  const folder = 'generated/en/manifests/cloud-pages/guides/'
  const page = { page: 'sample', status: 'published', record: folder + 'sample.json', outputs: [output, byoc] }
  const authority = { schema_version: 1, locale: 'en', group: 'guides', cache_eligible: true,
    master_commit: master, dev_baseline_commit: doc.dev_baseline_sha, pages: [page] }
  const receipt = { schema_version: 1, page_id: 'sample', master_sha: master, dev_commit: doc.dev_baseline_sha,
    source_sha256: hash(source), shared_config_sha256: hash('config'), channel: null,
    active_features: { current: [], next: ['alpha', 'beta'] },
    outputs: [
      { ...output, channels: { current_sha256: hash('before'), next_sha256: hash('preview') } },
      { ...byoc, channels: { current_sha256: hash('filtered'), next_sha256: hash('other feature') } },
    ] }
  const data = new Map([
    [sha('2') + ':' + byoc.path, 'filtered'], [sha('3') + ':' + byoc.path, 'filtered'],
    [sha('3') + ':' + alpha, pending], [sha('2') + ':' + folder + '_publication.json', JSON.stringify(authority)],
    [sha('2') + ':' + page.record, JSON.stringify(receipt)], [sha('2') + ':' + output.path, 'body'],
    [sha('3') + ':' + output.path, 'body'],
  ])
  const check = () => featureOutputs(root, 'alpha', 'next', doc, async (commit, file) => Buffer.from(data.get(commit + ':' + file)!))
  await expect(check()).resolves.toEqual([
    { page: 'sample', manual: 'guides', sha256: output.sha256, applies: true },
    { page: 'sample', manual: 'guides-byoc', sha256: byoc.sha256, applies: false },
  ])
  for (const [key, replacement] of [
    [sha('3') + ':' + byoc.path, 'leaked'], [sha('3') + ':' + alpha, 'unrelated'], [sha('3') + ':' + output.path, 'other'],
    [sha('2') + ':' + output.path, 'other'],
    [sha('2') + ':' + folder + '_publication.json', JSON.stringify({ ...authority, pages: [] })],
    [sha('2') + ':' + folder + '_publication.json', JSON.stringify({ ...authority, pages: [page, page] })],
    [sha('2') + ':' + page.record, JSON.stringify({ ...receipt, master_sha: sha('8') })],
    [sha('2') + ':' + page.record, JSON.stringify({ ...receipt, active_features: { current: ['alpha'], next: ['alpha'] } })],
  ]) {
    const original = data.get(key)!
    data.set(key, replacement)
    await expect(check()).rejects.toThrow()
    data.set(key, original)
  }
})
