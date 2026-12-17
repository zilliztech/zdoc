const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { spawnSync } = require('node:child_process')
const { test } = require('node:test')
const { createCardReport } = require('./docs-workflow/docs-card-report')
const {
  assemblyIdentityNote,
  brokenContentLinksNote,
  cacheGenerationNote,
  collectCardNotes,
  collectNotes,
  isFreshGeneratedAt,
  mediaPrefetchNote,
} = require('./collect-build-card-notes')

function assemblyDecision(overrides = {}) {
  return {
    schemaVersion: 1,
    generated_at: '2026-07-17T01:05:00.000Z',
    masterSha: 'a'.repeat(40),
    devBaselineSha: 'b'.repeat(40),
    baselineSourceSha: 'b'.repeat(40),
    mode: 'reuse',
    reasons: [],
    tableCount: 0,
    semanticSourceGraphSha256: '1'.repeat(64),
    navigationOwnershipSha256: '2'.repeat(64),
    generatorFingerprintSha256: '3'.repeat(64),
    baselineDescriptorPresent: true,
    baselineDescriptorValid: true,
    baselineDescriptorSha256: '4'.repeat(64),
    baselineSaasSidebarPresent: true,
    baselineSaasSidebarValid: true,
    baselineSaasSidebarSha256: '5'.repeat(64),
    baselineByocSidebarPresent: true,
    baselineByocSidebarValid: true,
    baselineByocSidebarSha256: '6'.repeat(64),
    ...overrides,
  }
}

test('collectCardNotes preserves workflow summary notes before report notes', () => {
  withTempCwd(() => {
    process.env.CARD_BASE_NOTES_JSON = '["# Workflow summary"]'
    fs.mkdirSync('packages/docs-tooling/src/links/meta/reports', { recursive: true })
    fs.writeFileSync('packages/docs-tooling/src/links/meta/reports/latest.md', '# Link checks\n\n- Broken links: 0')

    const notes = collectCardNotes()

    assert.equal(notes[0], '# Workflow summary')
    assert.match(notes[1], /# Link checks/)
  })
})

function withTempCwd(callback) {
  const originalCwd = process.cwd()
  const originalEnv = {
    CARD_REPORT_STARTED_AT: process.env.CARD_REPORT_STARTED_AT,
    GITHUB_REPOSITORY: process.env.GITHUB_REPOSITORY,
    GITHUB_SERVER_URL: process.env.GITHUB_SERVER_URL,
    GITHUB_SHA: process.env.GITHUB_SHA,
    CARD_REPORT_REF: process.env.CARD_REPORT_REF,
    CARD_REPORT_ARTIFACT_URL_EN: process.env.CARD_REPORT_ARTIFACT_URL_EN,
    CARD_REPORT_ARTIFACT_URL_ZH_CN: process.env.CARD_REPORT_ARTIFACT_URL_ZH_CN,
    CARD_EXPECT_GUIDES_REPORTS: process.env.CARD_EXPECT_GUIDES_REPORTS,
    CARD_GUIDES_REPORTS_ROOT: process.env.CARD_GUIDES_REPORTS_ROOT,
    CARD_EXPECT_EN_GUIDES_REPORTS: process.env.CARD_EXPECT_EN_GUIDES_REPORTS,
    CARD_EXPECT_ZH_GUIDES_REPORTS: process.env.CARD_EXPECT_ZH_GUIDES_REPORTS,
    CARD_BASE_NOTES_JSON: process.env.CARD_BASE_NOTES_JSON,
  }
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'card-notes-')))
  try {
    process.chdir(dir)
    return callback(dir)
  } finally {
    process.chdir(originalCwd)
    for (const [key, value] of Object.entries(originalEnv)) {
      if (value === undefined) {
        delete process.env[key]
      } else {
        process.env[key] = value
      }
    }
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, JSON.stringify(value, null, 2))
}

function writeFreshGuidesReports(generatedAt = '2026-07-17T01:05:00.000Z') {
  writeJson('packages/docs-tooling/src/lark/meta/reports/guides-incremental-fetch-plan.json', {
    generated_at: generatedAt,
    mode: 'incremental',
    build_env: 'uat',
    changed_tokens: ['doc-a'],
    expanded_tokens: ['doc-a'],
    removed_tokens: [],
    warnings: [],
  })
  writeJson('packages/docs-tooling/src/lark/meta/reports/guides-broken-content-links.json', {
    generated_at: generatedAt,
    source_dir: './packages/docs-tooling/src/lark/meta/sources/guides',
    summary: { canonical_tokens: 1, scanned_sources: 1, content_links: 1, broken_content_links: 0 },
    broken_content_links: [],
  })
  writeJson('packages/docs-tooling/src/lark/meta/reports/guides-canonical-link-audit.json', {
    generated_at: generatedAt,
    target: 'zilliz.saas',
    summary: { canonical_records: 1, scanned_sources: 1, internal_references: 1, valid_references: 1, broken_references: 0 },
  })
  writeMediaReports({ generatedAt })
  const decision = assemblyDecision({ generated_at: generatedAt })
  writeJson('packages/docs-tooling/src/lark/meta/reports/guides-assembly-decision.json', decision)
  writeJson('packages/docs-tooling/src/lark/meta/reports/guides-assembly-result.json', {
    schemaVersion: 1,
    generated_at: generatedAt,
    mode: 'reuse_observed',
    decisionSha256: require('./docs-workflow/guides-assembly-identity').assemblyDecisionSha256(decision),
    reasons: [],
    elapsedMilliseconds: 12,
    byteComparison: { required: true, saasEqual: true, byocEqual: true, descriptorVerified: true },
  })
}

function writeMediaReports({ generatedAt = '2026-07-17T01:05:00.000Z', persistence = 'saved', media = {}, generation = {} } = {}) {
  writeJson('packages/docs-tooling/src/lark/meta/reports/guides-media-prefetch.json', {
    schemaVersion: 1,
    generated_at: generatedAt,
    mode: 'incremental',
    cacheState: 'valid',
    metrics: {
      canonicalReferencesRequired: 472,
      selectedReferences: 22,
      validatedManifestReuse: 450,
      committedDocsReconstruction: 12,
      resolvedByNetwork: 10,
      staleEntriesDropped: 3,
      finalManifestEntries: 472,
    },
    ...media,
  })
  const skipped = persistence === 'skipped-valid-v4'
  writeJson('packages/docs-tooling/src/lark/meta/reports/guides-cache-generation.json', {
    schemaVersion: 1,
    generated_at: generatedAt,
    sourceCacheVersion: skipped ? 'v4' : 'v3',
    saveRequired: !skipped,
    persistence,
    saveKey: skipped ? null : `guides-source-v4-${'a'.repeat(64)}-100-1`,
    ...generation,
  })
}

function writeCurrentLocaleReports(site, { generatedAt = '2026-07-17T01:05:00.000Z' } = {}) {
  const root = path.join('tmp/card-guides-reports', site)
  const report = file => path.join(root, file)
  writeJson(report('guides-media-prefetch.json'), {
    schemaVersion: 1,
    generated_at: generatedAt,
    mode: 'incremental',
    cacheState: 'valid',
    metrics: {
      canonicalReferencesRequired: site === 'en' ? 477 : 334,
      selectedReferences: 0,
      validatedManifestReuse: site === 'en' ? 477 : 334,
      committedDocsReconstruction: 0,
      resolvedByNetwork: 0,
      staleEntriesDropped: 0,
      finalManifestEntries: site === 'en' ? 477 : 334,
    },
  })
  writeJson(report('guides-cache-generation.json'), {
    schemaVersion: 1,
    generated_at: generatedAt,
    sourceCacheVersion: 'v5',
    saveRequired: false,
    persistence: 'skipped-valid-v5',
    saveKey: null,
  })
  writeJson(report(`guides-${site}-canonical-link-audit.json`), {
    generated_at: generatedAt,
    manual: 'guides',
    target: null,
    source_dir: `./packages/docs-tooling/src/lark/meta/sources/guides${site === 'en' ? '' : '-zh-CN'}`,
    summary: {
      canonical_records: site === 'en' ? 376 : 313,
      scanned_sources: site === 'en' ? 376 : 313,
      skipped_noncanonical_sources: site === 'en' ? 93 : 125,
      internal_references: site === 'en' ? 2163 : 1581,
      valid_references: site === 'en' ? 2152 : 1409,
      broken_references: site === 'en' ? 11 : 172,
    },
    files: [],
  })
  writeJson(report(`guides-${site}-incremental-fetch-plan.json`), {
    generated_at: generatedAt,
    mode: 'incremental',
    build_env: 'uat',
    changed_tokens: [],
    expanded_tokens: [],
    removed_tokens: [],
    warnings: [],
  })
  writeJson(report(`guides-${site}-mdx-structure-audit.json`), {
    schema_version: 1,
    generated_at: generatedAt,
    roots: [`content/${site}`],
    rules: ['procedures-ordered-list'],
    summary: { scanned_files: site === 'en' ? 2210 : 2567, findings: 0 },
    findings: [],
  })
  const decision = assemblyDecision({ generated_at: generatedAt })
  writeJson(report('guides-assembly-decision.json'), decision)
  writeJson(report('guides-assembly-result.json'), {
    schemaVersion: 1,
    generated_at: generatedAt,
    mode: 'reuse_observed',
    decisionSha256: require('./docs-workflow/guides-assembly-identity').assemblyDecisionSha256(decision),
    reasons: [],
    elapsedMilliseconds: 12,
    byteComparison: { required: true, saasEqual: true, byocEqual: true, descriptorVerified: true },
  })
}

test('current v5 Guides cache persistence report is accepted', () => {
  withTempCwd(() => {
    process.env.CARD_REPORT_STARTED_AT = '2026-07-17T01:00:00.000Z'
    writeMediaReports({
      persistence: 'skipped-valid-v5',
      generation: { sourceCacheVersion: 'v5', saveRequired: false, saveKey: null },
    })

    assert.equal(cacheGenerationNote(), '- Cache persistence: skipped-valid-v5')
  })
})

function collectFetchReports(dir, source, startedAt = '2026-07-17T01:00:00Z') {
  const output = path.join(dir, 'github-output')
  const result = spawnSync(process.execPath, [path.join(__dirname, 'collect-build-card-notes.js')], {
    encoding: 'utf8',
    env: {
      ...process.env,
      GITHUB_OUTPUT: output,
      CARD_GUIDES_REPORTS_ROOT: 'tmp/card-guides-reports',
      CARD_GUIDES_TOC_SOURCE: source,
      CARD_REPORT_STARTED_AT: startedAt,
      CARD_EXPECT_EN_GUIDES_REPORTS: 'true',
      CARD_EXPECT_ZH_GUIDES_REPORTS: 'true',
      CARD_REPORT_ARTIFACT_URL_EN: 'https://github.com/zilliztech/zdoc/actions/runs/123/artifacts/100',
      CARD_REPORT_ARTIFACT_URL_ZH_CN: 'https://github.com/zilliztech/zdoc/actions/runs/123/artifacts/101',
    },
  })
  assert.equal(result.status, 0, result.stderr)
  return { markdown: JSON.parse(result.stdout).join('\n'), diagnostics: fs.readFileSync(output, 'utf8') }
}

test('Git Guides skip both canonical audits even with an English report in the artifact', () => {
  withTempCwd(dir => {
    writeCurrentLocaleReports('en')
    writeCurrentLocaleReports('zh-CN')
    fs.unlinkSync('tmp/card-guides-reports/zh-CN/guides-zh-CN-canonical-link-audit.json')
    const { markdown, diagnostics } = collectFetchReports(dir, 'git')
    assert.doesNotMatch(markdown, /canonical link audit|reports unavailable/i)
    assert.match(markdown, /English Guides media/)
    assert.match(markdown, /Chinese Guides assembly/)
    assert.doesNotMatch(diagnostics, /canonical-links/)
    assert.match(diagnostics, /^guides_reports_missing=$/m)
  })
})

test('Git Guides link each incremental plan to the fresh JSON, even with stale or absent Markdown', () => {
  withTempCwd(dir => {
    writeCurrentLocaleReports('en')
    writeCurrentLocaleReports('zh-CN')
    fs.writeFileSync('tmp/card-guides-reports/en/guides-en-incremental-fetch-plan.md', 'previous full plan')

    const { markdown } = collectFetchReports(dir, 'git')
    const artifacts = 'https://github.com/zilliztech/zdoc/actions/runs/123/artifacts/'
    assert.ok(markdown.includes('Current-run report: [guides-en-incremental-fetch-plan.json](' + artifacts + '100)'))
    assert.ok(markdown.includes('Current-run report: [guides-zh-CN-incremental-fetch-plan.json](' + artifacts + '101)'))
    assert.doesNotMatch(markdown, /incremental-fetch-plan\.md/)
  })
})

test('a site using a fresh generic plan links to the generic file in its own artifact', () => {
  withTempCwd(dir => {
    writeCurrentLocaleReports('en')
    writeCurrentLocaleReports('zh-CN')
    const root = 'tmp/card-guides-reports/en/'
    fs.renameSync(root + 'guides-en-incremental-fetch-plan.json', root + 'guides-incremental-fetch-plan.json')
    writeJson(root + 'guides-en-incremental-fetch-plan.json', { generated_at: '2026-07-16T01:05:00.000Z' })

    const { markdown } = collectFetchReports(dir, 'feishu')
    assert.match(markdown, /Current-run report: \[guides-incremental-fetch-plan\.json\]\(.*\/artifacts\/100\)/)
    assert.doesNotMatch(markdown, /guides-en-incremental-fetch-plan/)
  })
})

test('Git Guides still flag missing required reports and reject stale JSON and Markdown', () => {
  withTempCwd(dir => {
    writeCurrentLocaleReports('en')
    writeCurrentLocaleReports('zh-CN', { generatedAt: '2026-07-16T01:05:00.000Z' })
    fs.writeFileSync('tmp/card-guides-reports/zh-CN/guides-zh-CN-incremental-fetch-plan.md', 'previous plan')
    const { markdown, diagnostics } = collectFetchReports(dir, 'git')
    assert.match(markdown, /Chinese Guides reports unavailable/)
    assert.doesNotMatch(markdown, /previous plan|canonical link audit|English Guides reports unavailable/i)
    assert.match(diagnostics, /^guides_reports_missing=.*zh-CN:incremental-plan/m)
  })
})

test('a valid epoch boundary still disables Markdown fallbacks for site reports', () => {
  withTempCwd(dir => {
    const root = 'tmp/card-guides-reports/en/'
    fs.mkdirSync(root, { recursive: true })
    for (const name of ['incremental-fetch-plan', 'canonical-link-audit', 'mdx-structure-audit']) {
      fs.writeFileSync(root + 'guides-en-' + name + '.md', 'previous report')
    }

    const { markdown, diagnostics } = collectFetchReports(dir, 'feishu', '1970-01-01T00:00:00Z')
    assert.doesNotMatch(markdown, /previous report/)
    assert.match(diagnostics, /^guides_reports_found=$/m)
  })
})

test('Feishu Guides require fresh canonical audits for both sites', () => {
  withTempCwd(dir => {
    writeCurrentLocaleReports('en')
    writeCurrentLocaleReports('zh-CN')
    writeJson('tmp/card-guides-reports/en/guides-en-canonical-link-audit.json', {
      generated_at: '2026-07-16T01:05:00.000Z',
    })
    const { markdown, diagnostics } = collectFetchReports(dir, 'feishu')
    assert.match(markdown, /# Chinese Guides canonical link audit/)
    assert.match(markdown, /# English Guides reports unavailable/)
    assert.match(diagnostics, /^guides_reports_missing=en:canonical-links$/m)
  })
})

for (const boundary of ['', 'invalid', '0', '2026-02-31T00:00:00Z', '2026-07-17']) {
  test('site-qualified Fetch reports reject an absent or invalid time boundary (' + boundary + ')', () => {
    withTempCwd(dir => {
      writeCurrentLocaleReports('en')
      writeCurrentLocaleReports('zh-CN')
      fs.writeFileSync('tmp/card-guides-reports/en/guides-en-mdx-structure-audit.md', 'previous audit')
      const { markdown, diagnostics } = collectFetchReports(dir, 'feishu', boundary)
      assert.doesNotMatch(markdown, /previous audit|Current-run report|Generated:/)
      assert.match(diagnostics, /^guides_reports_found=$/m)
      assert.match(diagnostics, /^guides_reports_missing=.*en:canonical-links.*zh-CN:canonical-links/m)
    })
  })
}

test('collects complete site-qualified English and Chinese Guides report sets', () => {
  withTempCwd(() => {
    process.env.CARD_REPORT_STARTED_AT = '2026-07-17T01:00:00.000Z'
    process.env.CARD_REPORT_ARTIFACT_URL_EN = 'https://github.com/zilliztech/zdoc/actions/runs/123/artifacts/100'
    process.env.CARD_REPORT_ARTIFACT_URL_ZH_CN = 'https://github.com/zilliztech/zdoc/actions/runs/123/artifacts/101'
    process.env.CARD_GUIDES_REPORTS_ROOT = 'tmp/card-guides-reports'
    process.env.CARD_EXPECT_EN_GUIDES_REPORTS = 'true'
    process.env.CARD_EXPECT_ZH_GUIDES_REPORTS = 'true'
    writeCurrentLocaleReports('en')
    writeCurrentLocaleReports('zh-CN')

    const notes = collectNotes()
    const markdown = notes.join('\n')

    assert.equal(notes.length, 10)
    assert.match(markdown, /# English Guides media/)
    assert.match(markdown, /# Chinese Guides media/)
    assert.match(markdown, /# English Guides MDX structure audit/)
    assert.match(markdown, /# Chinese Guides MDX structure audit/)
    assert.match(markdown, /# English Guides canonical link audit/)
    assert.match(markdown, /# Chinese Guides canonical link audit/)
    assert.match(markdown, /Broken references: 11/)
    assert.match(markdown, /Broken references: 172/)
    assert.doesNotMatch(markdown, /Guides reports unavailable/)
    assert.doesNotMatch(markdown, /Canonical content links audit/)
  })
})

test('uses only exact locale artifact links and emits the eleven-note Build collection', () => {
  withTempCwd(() => {
    process.env.CARD_REPORT_STARTED_AT = '2026-07-17T01:00:00.000Z'
    process.env.CARD_GUIDES_REPORTS_ROOT = 'tmp/card-guides-reports'
    process.env.CARD_EXPECT_EN_GUIDES_REPORTS = 'true'
    process.env.CARD_EXPECT_ZH_GUIDES_REPORTS = 'true'
    process.env.CARD_REPORT_ARTIFACT_URL_EN = 'https://github.com/zilliztech/zdoc/actions/runs/123/artifacts/100'
    process.env.CARD_REPORT_ARTIFACT_URL_ZH_CN = 'https://github.com/zilliztech/zdoc/actions/runs/123/artifacts/101'
    process.env.CARD_BASE_NOTES_JSON = '["# Workflow summary"]'
    writeCurrentLocaleReports('en')
    writeCurrentLocaleReports('zh-CN')

    const notes = collectCardNotes()
    const english = notes.filter(note => /# English Guides/.test(note)).join('\n')
    const chinese = notes.filter(note => /# Chinese Guides/.test(note)).join('\n')
    const markdown = notes.join('\n')

    assert.equal(notes.length, 11)
    assert.match(english, /actions\/runs\/123\/artifacts\/100/)
    assert.doesNotMatch(english, /artifacts\/101/)
    assert.match(chinese, /actions\/runs\/123\/artifacts\/101/)
    assert.doesNotMatch(chinese, /artifacts\/100/)
    assert.doesNotMatch(markdown, /#artifacts|Guides translation publication|Unavailable/)
  })
})

test('combines strict media provenance and cache persistence into one Guides media note', () => {
  withTempCwd(() => {
    process.env.CARD_REPORT_STARTED_AT = '2026-07-17T01:00:00.000Z'
    process.env.CARD_EXPECT_GUIDES_REPORTS = 'true'
    writeMediaReports()

    const notes = collectNotes()

    assert.equal(notes.length, 2)
    assert.equal(notes[0], [
      '# Guides media',
      '',
      '- Required: 472',
      '- Reused from validated manifest: 450',
      '- Reconstructed from committed docs: 12',
      '- Freshly resolved over network: 10',
      '- Stale entries dropped: 3',
      '- Final manifest entries: 472',
      '- Cache persistence: saved',
    ].join('\n'))
    assert.doesNotMatch(notes[0], /# Guides media[\s\S]*# Guides media/)
    assert.match(notes[1], /Canonical content links audit/)
    assert.doesNotMatch(notes[1], /Guides media prefetch|Guides cache persistence/)
  })
})

test('assembly reporting uses observe-only reuse wording and never claims sidebar reuse', () => {
  withTempCwd(() => {
    process.env.CARD_REPORT_STARTED_AT = '2026-07-17T01:00:00.000Z'
    process.env.CARD_REPORT_REF = 'c'.repeat(40)
    const artifactUrl = 'https://github.com/zilliztech/zdoc/actions/runs/123/artifacts/100'
    const decision = assemblyDecision()
    const { assemblyDecisionSha256 } = require('./docs-workflow/guides-assembly-identity')
    writeJson('packages/docs-tooling/src/lark/meta/reports/guides-assembly-decision.json', decision)
    writeJson('packages/docs-tooling/src/lark/meta/reports/guides-assembly-result.json', {
      schemaVersion: 1,
      generated_at: '2026-07-17T01:06:00.000Z',
      mode: 'reuse_observed',
      decisionSha256: assemblyDecisionSha256(decision),
      reasons: [],
      elapsedMilliseconds: 12,
      byteComparison: { required: true, saasEqual: true, byocEqual: true, descriptorVerified: true },
    })
    const note = assemblyIdentityNote({artifactUrl})
    assert.match(note, /Reuse eligible \(observe-only\)/)
    assert.match(note, /Sidebar reuse eligible; regenerated bytes matched baseline/)
    assert.doesNotMatch(note, /Sidebar reused/)
    assert.match(note, /actions\/runs\/123\/artifacts\/100/)
    assert.doesNotMatch(note, /blob\//)
  })
})

test('assembly reporting distinguishes regeneration decisions from completed results', async (t) => {
  const prospective = /Regeneration required \(observe-only\): source-delta/
  const pastTense = /(?:^|\s)Regenerated: source-delta/
  const prepare = () => {
    const decision = assemblyDecision({ mode: 'regenerate', reasons: ['source-delta'], baselineSourceSha: 'b'.repeat(40) })
    writeJson('packages/docs-tooling/src/lark/meta/reports/guides-assembly-decision.json', decision)
    return decision
  }

  await t.test('decision only', () => withTempCwd(() => {
    prepare()
    const note = assemblyIdentityNote()
    assert.match(note, prospective)
    assert.doesNotMatch(note, pastTense)
  }))

  await t.test('missing result', () => withTempCwd(() => {
    prepare()
    fs.mkdirSync('packages/docs-tooling/src/lark/meta/reports', { recursive: true })
    assert.equal(fs.existsSync('packages/docs-tooling/src/lark/meta/reports/guides-assembly-result.json'), false)
    const note = assemblyIdentityNote()
    assert.match(note, prospective)
    assert.doesNotMatch(note, pastTense)
  }))

  await t.test('invalid result', () => withTempCwd(() => {
    prepare()
    writeJson('packages/docs-tooling/src/lark/meta/reports/guides-assembly-result.json', {
      schemaVersion: 1,
      generated_at: '2026-07-17T01:06:00.000Z',
      mode: 'reuse_observed',
      decisionSha256: 'f'.repeat(64),
      reasons: [],
      elapsedMilliseconds: 8,
      byteComparison: { required: true, saasEqual: false, byocEqual: true, descriptorVerified: true },
    })
    const note = assemblyIdentityNote()
    assert.match(note, prospective)
    assert.doesNotMatch(note, pastTense)
  }))

  await t.test('valid result', () => withTempCwd(() => {
    const decision = prepare()
    writeJson('packages/docs-tooling/src/lark/meta/reports/guides-assembly-result.json', {
      schemaVersion: 1,
      generated_at: '2026-07-17T01:06:00.000Z',
      mode: 'regenerated',
      decisionSha256: require('./docs-workflow/guides-assembly-identity').assemblyDecisionSha256(decision),
      reasons: ['source-delta'],
      elapsedMilliseconds: 8,
      byteComparison: { required: false, saasEqual: null, byocEqual: null, descriptorVerified: true },
    })
    const note = assemblyIdentityNote()
    assert.match(note, prospective)
    assert.match(note, pastTense)
  }))
})

test('save-failed remains a terminal Guides media fact', () => {
  withTempCwd(() => {
    process.env.CARD_REPORT_STARTED_AT = '2026-07-17T01:00:00.000Z'
    writeMediaReports({ persistence: 'save-failed' })
    assert.match(collectNotes()[0], /- Cache persistence: save-failed/)
  })
})

test('skipped-valid-v4 is accepted only with no save requirement and a null key', () => {
  withTempCwd(() => {
    process.env.CARD_REPORT_STARTED_AT = '2026-07-17T01:00:00.000Z'
    writeMediaReports({ persistence: 'skipped-valid-v4' })
    assert.match(collectNotes()[0], /- Cache persistence: skipped-valid-v4/)
  })
})

for (const [persistence, expectedAttention] of [
  ['saved', false],
  ['skipped-valid-v4', false],
  ['save-failed', true],
]) {
  test(`collected ${persistence} persistence produces the correct final card attention without changing success`, () => {
    withTempCwd(() => {
      process.env.CARD_REPORT_STARTED_AT = '2026-07-17T01:00:00.000Z'
      writeMediaReports({ persistence })
      const notes = collectNotes()
      const report = createCardReport({
        runId: 123,
        overallStatus: 'success',
        summary: 'Documentation workflow succeeded.',
        generatedAt: '2026-07-17T02:00:00.000Z',
        reports: notes,
      })
      const media = report.reports.find(item => item.title === 'Guides media')
      assert.equal(report.overallStatus, 'success')
      assert.equal(media.attention, expectedAttention)
    })
  })
}

test('cache failure wording outside the exact Guides persistence fact is not attention-worthy', () => {
  const report = createCardReport({
    runId: 123,
    overallStatus: 'success',
    summary: 'Documentation workflow succeeded.',
    generatedAt: '2026-07-17T02:00:00.000Z',
    reports: ['# Unrelated cache note\n\n- Cache persistence: save-failed'],
  })
  assert.equal(report.reports[0].attention, false)
})

test('malformed persistence remains best-effort through final card creation', () => {
  withTempCwd(() => {
    process.env.CARD_REPORT_STARTED_AT = '2026-07-17T01:00:00.000Z'
    process.env.CARD_EXPECT_GUIDES_REPORTS = 'true'
    writeMediaReports({ generation: { persistence: 'save-failed', saveKey: null } })
    const report = createCardReport({
      runId: 123,
      overallStatus: 'success',
      summary: 'Documentation workflow succeeded.',
      generatedAt: '2026-07-17T02:00:00.000Z',
      reports: collectNotes(),
    })
    assert.equal(report.overallStatus, 'success')
    assert.equal(report.reports.some(item => /Guides cache persistence report/.test(item.markdown)), true)
    assert.equal(report.reports.some(item => item.attention), false)
  })
})

for (const [label, generation] of [
  ['saved without a required save', { persistence: 'saved', saveRequired: false }],
  ['skipped legacy cache', { persistence: 'skipped-valid-v4', sourceCacheVersion: 'v3', saveRequired: false, saveKey: null }],
  ['skipped cache with a save key', { persistence: 'skipped-valid-v4', sourceCacheVersion: 'v4', saveRequired: false }],
  ['failed save without its attempted key', { persistence: 'save-failed', saveRequired: true, saveKey: null }],
]) {
  test(`cache persistence collector rejects ${label}`, () => {
    withTempCwd(() => {
      process.env.CARD_REPORT_STARTED_AT = '2026-07-17T01:00:00.000Z'
      writeMediaReports({ generation })
      assert.equal(cacheGenerationNote(), null)
    })
  })
}

test('invalid media reconciliation is best-effort and reported unavailable', () => {
  withTempCwd(() => {
    process.env.CARD_REPORT_STARTED_AT = '2026-07-17T01:00:00.000Z'
    process.env.CARD_EXPECT_GUIDES_REPORTS = 'true'
    writeMediaReports({ media: { metrics: {
      canonicalReferencesRequired: 472,
      selectedReferences: 22,
      validatedManifestReuse: 450,
      committedDocsReconstruction: 12,
      resolvedByNetwork: 9,
      staleEntriesDropped: 3,
      finalManifestEntries: 472,
    } } })

    assert.equal(mediaPrefetchNote(), null)
    const notes = collectNotes()
    assert.match(notes[0], /# Guides media\n\n- Cache persistence: saved/)
    assert.match(notes.at(-1), /Guides media prefetch report/)
  })
})

test('missing persistence report leaves media facts available and names only persistence as missing', () => {
  withTempCwd(() => {
    process.env.CARD_REPORT_STARTED_AT = '2026-07-17T01:00:00.000Z'
    process.env.CARD_EXPECT_GUIDES_REPORTS = 'true'
    writeMediaReports()
    fs.rmSync('packages/docs-tooling/src/lark/meta/reports/guides-cache-generation.json')

    assert.equal(cacheGenerationNote(), null)
    const notes = collectNotes()
    assert.match(notes[0], /# Guides media/)
    assert.doesNotMatch(notes[0], /Cache persistence/)
    assert.match(notes.at(-1), /Guides cache persistence report/)
    assert.doesNotMatch(notes.at(-1), /Guides media prefetch report/)
  })
})

test('stale media and persistence reports are omitted at the current-run boundary', () => {
  withTempCwd(() => {
    process.env.CARD_REPORT_STARTED_AT = '2026-07-17T01:00:00.000Z'
    process.env.CARD_EXPECT_GUIDES_REPORTS = 'true'
    writeMediaReports({ generatedAt: '2026-07-17T00:59:59.999Z' })
    assert.equal(mediaPrefetchNote(), null)
    assert.equal(cacheGenerationNote(), null)
    assert.match(collectNotes()[0], /Guides media prefetch report/)
    assert.match(collectNotes()[0], /Guides cache persistence report/)
  })
})

for (const [label, mutateMedia, mutateGeneration] of [
  ['extra keys', report => { report.extra = true }, report => { report.extra = true }],
  ['missing keys', report => { delete report.mode }, report => { delete report.saveKey }],
  ['malformed values', report => { report.metrics.selectedReferences = -1 }, report => { report.persistence = 'unknown' }],
]) {
  test(`strict Guides media collectors reject ${label}`, () => {
    withTempCwd(() => {
      process.env.CARD_REPORT_STARTED_AT = '2026-07-17T01:00:00.000Z'
      writeMediaReports()
      const mediaFile = 'packages/docs-tooling/src/lark/meta/reports/guides-media-prefetch.json'
      const generationFile = 'packages/docs-tooling/src/lark/meta/reports/guides-cache-generation.json'
      const media = JSON.parse(fs.readFileSync(mediaFile, 'utf8'))
      const generation = JSON.parse(fs.readFileSync(generationFile, 'utf8'))
      mutateMedia(media)
      mutateGeneration(generation)
      writeJson(mediaFile, media)
      writeJson(generationFile, generation)
      assert.equal(mediaPrefetchNote(), null)
      assert.equal(cacheGenerationNote(), null)
    })
  })
}

test('artifact-only Guides reports link to workflow artifacts rather than the tooling commit', () => {
  withTempCwd(() => {
    process.env.CARD_REPORT_STARTED_AT = '2026-07-17T01:00:00.000Z'
    process.env.CARD_REPORT_REF = ''
    process.env.GITHUB_SHA = 'a'.repeat(40)
    process.env.GITHUB_REPOSITORY = 'zilliztech/zdoc'
    process.env.CARD_REPORT_ARTIFACT_URL_EN = 'https://github.com/zilliztech/zdoc/actions/runs/123/artifacts/100'
    process.env.CARD_EXPECT_GUIDES_REPORTS = 'true'
    writeFreshGuidesReports()

    const notes = collectNotes()

    assert.equal(notes.length, 5)
    assert.match(notes.join('\n'), /actions\/runs\/123\/artifacts\/100/)
    assert.doesNotMatch(notes.join('\n'), /#artifacts/)
    assert.doesNotMatch(notes.join('\n'), new RegExp(`/blob/${'a'.repeat(40)}/`))
    assert.doesNotMatch(notes.join('\n'), /Guides reports unavailable/)
  })
})

test('published Guides reports use immutable links except runtime assembly reports', () => {
  withTempCwd(() => {
    const finalSha = 'b'.repeat(40)
    process.env.CARD_REPORT_STARTED_AT = '2026-07-17T01:00:00.000Z'
    process.env.CARD_REPORT_REF = finalSha
    process.env.GITHUB_REPOSITORY = 'zilliztech/zdoc'
    process.env.GITHUB_SERVER_URL = 'https://github.com'
    process.env.CARD_REPORT_ARTIFACT_URL_EN = 'https://github.com/zilliztech/zdoc/actions/runs/123/artifacts/100'
    process.env.CARD_EXPECT_GUIDES_REPORTS = 'true'
    writeFreshGuidesReports()

    const notes = collectNotes()

    assert.match(notes.join('\n'), new RegExp(`/blob/${finalSha}/packages/docs-tooling/src/lark/meta/reports/`))
    assert.match(notes.join('\n'), /Current-run report: \[packages\/docs-tooling\/src\/lark\/meta\/reports\/guides-assembly-decision\.json\]\(https:\/\/github\.com\/zilliztech\/zdoc\/actions\/runs\/123\/artifacts\/100\)/)
  })
})

test('expected Guides reports produce a bounded missing-report note', () => {
  withTempCwd(() => {
    process.env.CARD_REPORT_STARTED_AT = '2026-07-17T01:00:00.000Z'
    process.env.CARD_EXPECT_GUIDES_REPORTS = 'true'

    const notes = collectNotes()

    assert.equal(notes.length, 1)
    assert.match(notes[0], /# Guides reports unavailable/)
    assert.match(notes[0], /Canonical content links audit/)
    assert.match(notes[0], /Canonical link audit/)
    assert.match(notes[0], /Incremental fetch plan/)
  })
})

test('partial Guides reports preserve available notes and name only missing categories', () => {
  withTempCwd(() => {
    process.env.CARD_REPORT_STARTED_AT = '2026-07-17T01:00:00.000Z'
    process.env.CARD_EXPECT_GUIDES_REPORTS = 'true'
    writeJson('packages/docs-tooling/src/lark/meta/reports/guides-incremental-fetch-plan.json', {
      generated_at: '2026-07-17T01:05:00.000Z',
      mode: 'incremental',
      build_env: 'uat',
      changed_tokens: [],
      expanded_tokens: [],
      removed_tokens: [],
      warnings: [],
    })

    const notes = collectNotes()

    assert.equal(notes.length, 2)
    assert.match(notes[0], /# Incremental Fetch Plan/)
    assert.match(notes[1], /Canonical content links audit/)
    assert.match(notes[1], /Canonical link audit/)
    assert.doesNotMatch(notes[1], /- Incremental fetch plan/)
  })
})

for (const [label, generatedAt] of [['missing', undefined], ['malformed', 'not-a-timestamp']]) {
  test(`expected Guides reports reject a ${label} generated_at after the current run boundary`, () => {
    withTempCwd(() => {
      process.env.CARD_REPORT_STARTED_AT = '2026-07-17T01:00:00.000Z'
      process.env.CARD_EXPECT_GUIDES_REPORTS = 'true'
      writeJson('packages/docs-tooling/src/lark/meta/reports/guides-incremental-fetch-plan.json', {
        generated_at: generatedAt,
        mode: 'incremental',
        build_env: 'uat',
        changed_tokens: [],
        expanded_tokens: [],
        removed_tokens: [],
        warnings: [],
      })

      const notes = collectNotes()

      assert.equal(notes.length, 1)
      assert.doesNotMatch(notes[0], /# Incremental Fetch Plan/)
      assert.match(notes[0], /# Guides reports unavailable/)
      assert.match(notes[0], /- Incremental fetch plan/)
    })
  })
}

for (const [label, generatedAt] of [
  ['array', ['2026-07-17T01:05:00.000Z']],
  ['object', { timestamp: '2026-07-17T01:05:00.000Z' }],
  ['number', 20260717],
]) {
  test(`expected Guides reports reject a non-string ${label} generated_at`, () => {
    withTempCwd(() => {
      process.env.CARD_REPORT_STARTED_AT = '2026-07-17T01:00:00.000Z'
      process.env.CARD_EXPECT_GUIDES_REPORTS = 'true'
      writeJson('packages/docs-tooling/src/lark/meta/reports/guides-incremental-fetch-plan.json', {
        generated_at: generatedAt,
        mode: 'incremental',
        build_env: 'uat',
        changed_tokens: [],
        expanded_tokens: [],
        removed_tokens: [],
        warnings: [],
      })

      const notes = collectNotes()

      assert.equal(notes.length, 1)
      assert.doesNotMatch(notes[0], /# Incremental Fetch Plan/)
      assert.match(notes[0], /# Guides reports unavailable/)
      assert.match(notes[0], /- Incremental fetch plan/)
    })
  })
}

test('generated_at remains optional when no valid run boundary is supplied', () => {
  withTempCwd(() => {
    delete process.env.CARD_REPORT_STARTED_AT
    assert.equal(isFreshGeneratedAt(undefined), true)
    process.env.CARD_REPORT_STARTED_AT = 'not-a-timestamp'
    assert.equal(isFreshGeneratedAt('not-a-timestamp'), true)
  })
})

test('collectNotes omits generated reports older than the current card run', () => {
  withTempCwd(() => {
    process.env.CARD_REPORT_STARTED_AT = '2026-07-09T11:05:28.000Z'
    writeJson('packages/docs-tooling/src/lark/meta/reports/guides-broken-content-links.json', {
      generated_at: '2026-07-08T14:24:27.205Z',
      source_dir: './packages/docs-tooling/src/lark/meta/sources/guides',
      summary: { broken_content_links: 137 },
      broken_content_links: [],
    })
    writeJson('packages/docs-tooling/src/lark/meta/reports/guides-canonical-link-audit.json', {
      generated_at: '2026-07-08T14:24:28.441Z',
      target: 'zilliz.saas',
      summary: { broken_references: 137 },
    })
    writeJson('packages/docs-tooling/src/lark/meta/reports/guides-incremental-fetch-plan.json', {
      generated_at: '2026-07-09T11:14:01.219Z',
      mode: 'incremental',
      build_env: 'uat',
      changed_tokens: ['changed'],
      expanded_tokens: ['changed'],
      removed_tokens: [],
      warnings: [],
    })

    const notes = collectNotes()

    assert.equal(notes.length, 1)
    assert.match(notes[0], /# Incremental Fetch Plan/)
    assert.doesNotMatch(notes.join('\n'), /Canonical Content Links Audit/)
    assert.doesNotMatch(notes.join('\n'), /Canonical Link Audit/)
  })
})

test('broken content link report is attached as canonical content links note', () => {
  withTempCwd(() => {
    process.env.CARD_REPORT_STARTED_AT = '2026-07-09T11:05:28.000Z'
    process.env.GITHUB_REPOSITORY = 'zilliztech/zdoc'
    process.env.GITHUB_SERVER_URL = 'https://github.com'
    process.env.CARD_REPORT_REF = 'c'.repeat(40)
    writeJson('packages/docs-tooling/src/lark/meta/reports/guides-broken-content-links.json', {
      generated_at: '2026-07-09T11:14:01.219Z',
      source_dir: './packages/docs-tooling/src/lark/meta/sources/guides',
      summary: {
        canonical_tokens: 370,
        scanned_sources: 369,
        skipped_noncanonical_sources: 98,
        content_links: 2089,
        broken_content_links: 1,
      },
      broken_content_links: [{
        source_title: 'Managed Volumes',
        link_text: 'Storage Cost',
        url: 'https://zilliverse.feishu.cn/wiki/Uj3wwkysGiBhfqk8jsMckyiTnBb',
      }],
    })

    const note = brokenContentLinksNote()

    assert.match(note, /# Canonical Content Links Audit/)
    assert.match(note, /- Content links: 2089/)
    assert.match(note, /- Broken content links: 1/)
    assert.match(note, /Managed Volumes: "Storage Cost"/)
    assert.match(note, /guides-canonical-link-audit\.md/)
    assert.match(note, /guides-canonical-link-audit\.csv/)
    assert.match(note, /guides-broken-content-links\.json/)
    assert.match(note, new RegExp(`github\\.com/zilliztech/zdoc/blob/${'c'.repeat(40)}/packages/docs-tooling/src/lark/meta/reports/guides-canonical-link-audit\\.md`))
  })
})

test('CLI writes bounded notes to a JSON file and exposes its absolute path', () => {
  withTempCwd((dir) => {
    const githubOutput = path.join(dir, 'github-output')
    const notesFile = path.join(dir, 'out', 'card-notes.json')
    const cli = path.join(__dirname, 'collect-build-card-notes.js')
    const result = spawnSync(process.execPath, [cli], {
      encoding: 'utf8',
      env: {
        ...process.env,
        GITHUB_OUTPUT: githubOutput,
        CARD_NOTES_FILE: notesFile,
        CARD_BASE_NOTES_JSON: JSON.stringify(['# Workflow summary', 'x'.repeat(13000)]),
      },
    })

    assert.equal(result.status, 0, result.stderr)
    const notes = JSON.parse(fs.readFileSync(notesFile, 'utf8'))
    assert.equal(notes.length, 2)
    assert.equal(notes[1].length, 12000)
    const output = fs.readFileSync(githubOutput, 'utf8')
    assert.match(output, new RegExp(`card_notes_file=${notesFile.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`))
    assert.match(output, /card_notes_json<<CARD_NOTES_JSON/)
    assert.match(output, /^guides_reports_found=$/m)
    assert.match(output, /^guides_reports_missing=$/m)
  })
})

test('shared publication summary includes page-local failure and unknown-anchor source URL', () => {
  withTempCwd(() => {
    const directory = 'tmp/shared-report'; fs.mkdirSync(directory, {recursive: true});
    fs.writeFileSync(path.join(directory, 'guides-shared-publication.json'), JSON.stringify({schema_version: 1,
      generated_at: new Date().toISOString(), failures: [{record_id: 'rec', code: 'ACTIVATE_CHECK_FAILED', message: 'Old heading missing'}],
      notices: [{source_page: 'reader', url: 'https://example.feishu.cn/wiki/old#unknown', page: 'sample'}]}));
    const note = require('./collect-build-card-notes').sharedPublicationNote({directory});
    assert.match(note, /ACTIVATE_CHECK_FAILED: rec/);
    assert.match(note, /reader: https:\/\/example.feishu.cn\/wiki\/old#unknown/);
  });
});

test('shared publication summary renders typed image notices with both digests', () => {
  withTempCwd(() => {
    const directory = 'tmp/shared-report'; fs.mkdirSync(directory, {recursive: true});
    fs.writeFileSync(path.join(directory, 'guides-shared-publication.json'), JSON.stringify({schema_version: 1, failures: [],
      notices: [{code: 'IMAGE_SOURCE_CHANGED', page: 'sample', source_page: 'sample', url: 'https://origin.test/image.png', recorded: 'a'.repeat(64), observed: 'b'.repeat(64)}]}));
    const note = require('./collect-build-card-notes').sharedPublicationNote({directory});
    assert.match(note, /IMAGE_SOURCE_CHANGED: sample: https:\/\/origin.test\/image.png/);
    assert.ok(note.includes('recorded=' + 'a'.repeat(64))); assert.ok(note.includes('observed=' + 'b'.repeat(64)));
    assert.doesNotMatch(note, /SHARED_ANCHOR_UNKNOWN/);
  });
});

test('shared publication summary includes informational alias gaps in successful reports', () => {
  withTempCwd(() => {
    const directory = 'tmp/shared-report'; fs.mkdirSync(directory, {recursive: true});
    fs.writeFileSync(path.join(directory, 'guides-shared-publication.json'), JSON.stringify({schema_version: 1,
      generated_at: new Date().toISOString(), failures: [], notices: [],
      information: ['Historical aliases could not be recovered from the shallow Fetch checkout.']}));

    const note = require('./collect-build-card-notes').sharedPublicationNote({directory});

    assert.equal(note, [
      '# Guides shared pages',
      '',
      '- Information: Historical aliases could not be recovered from the shallow Fetch checkout.',
    ].join('\n'));
    assert.doesNotMatch(note, /failure|failed/i);
  });
});

test('shared publication summary retains failures and notices alongside information', () => {
  withTempCwd(() => {
    const directory = 'tmp/shared-report'; fs.mkdirSync(directory, {recursive: true});
    fs.writeFileSync(path.join(directory, 'guides-shared-publication.json'), JSON.stringify({schema_version: 1,
      generated_at: new Date().toISOString(),
      failures: [{record_id: 'rec', code: 'ACTIVATE_CHECK_FAILED', message: 'Old heading missing'}],
      notices: [{code: 'IMAGE_SOURCE_CHANGED', page: 'sample', source_page: 'sample', url: 'https://origin.test/image.png', recorded: 'a'.repeat(64), observed: 'b'.repeat(64)}],
      information: ['Historical aliases could not be recovered from the shallow Fetch checkout.']}));

    const note = require('./collect-build-card-notes').sharedPublicationNote({directory});

    assert.match(note, /ACTIVATE_CHECK_FAILED: rec: Old heading missing/);
    assert.match(note, /IMAGE_SOURCE_CHANGED: sample: https:\/\/origin\.test\/image\.png/);
    assert.match(note, /Information: Historical aliases could not be recovered from the shallow Fetch checkout\./);
  });
});

test('shared publication summary ranks upstream pin lag and hides fully caught-up pages', () => {
  withTempCwd(() => {
    const directory = 'tmp/shared-report'; fs.mkdirSync(directory, {recursive: true});
    fs.writeFileSync(path.join(directory, 'guides-shared-publication.json'), JSON.stringify({schema_version: 1, failures: [], notices: [],
      upstream_lag: {
        caught_up: {page: 'caught-up', current: 0, next: 0},
        ahead_next: {page: 'ahead-next', current: 0, next: 3},
        stale_both: {page: 'stale-both', current: 5, next: 2},
      }}));

    const note = require('./collect-build-card-notes').sharedPublicationNote({directory});

    assert.match(note, /Upstream pins lag/);
    assert.match(note, /Pages behind upstream: 2/);
    assert.match(note, /Max lag: current=5 next=3/);
    assert.match(note, /stale-both: current=5 next=2/);
    assert.doesNotMatch(note, /caught-up/);
  });
});

test('MDX structure audit note reports scanned pages and malformed findings', () => {
  withTempCwd(() => {
    process.env.CARD_REPORT_STARTED_AT = '2026-07-17T01:00:00.000Z';
    const directory = 'tmp/mdx-report';
    fs.mkdirSync(directory, {recursive: true});
    fs.writeFileSync(path.join(directory, 'guides-en-mdx-structure-audit.json'), JSON.stringify({
      schema_version: 1,
      generated_at: '2026-07-17T01:05:00.000Z',
      roots: ['content/en'],
      rules: ['procedures-ordered-list'],
      summary: {scanned_files: 352, findings: 1},
      findings: [{
        rule: 'procedures-ordered-list',
        file: 'content/en/byoc/create-pay-as-you-go-cluster.md',
        slug: 'byoc/create-pay-as-you-go-cluster',
        snippet: 'Create a project first.',
        reason: 'missing-leading-ordered-list',
      }],
    }));

    const note = require('./collect-build-card-notes').mdxStructureNote({directory, label: 'English Guides', site: 'en'});

    assert.match(note, /# English Guides MDX structure audit/);
    assert.match(note, /- Scanned files: 352/);
    assert.match(note, /- Findings: 1/);
    assert.match(note, /byoc\/create-pay-as-you-go-cluster: content\/en\/byoc\/create-pay-as-you-go-cluster\.md \[missing-leading-ordered-list\]/);
    assert.match(note, /guides-en-mdx-structure-audit\.md/);
  });
});

test('MDX structure audit note stays silent without a current report', () => {
  withTempCwd(() => {
    process.env.CARD_REPORT_STARTED_AT = '2026-07-17T01:00:00.000Z';
    assert.equal(require('./collect-build-card-notes').mdxStructureNote({directory: 'tmp/missing', site: 'en'}), null);
  });
});
