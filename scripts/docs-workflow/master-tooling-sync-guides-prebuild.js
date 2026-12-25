'use strict'

// A speculative render carries no publication authority. The writer still builds
// the real plan, outputs, receipts and commit against the merged dev baseline.
const assert = require('node:assert/strict')
const {execFileSync} = require('node:child_process')
const crypto = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')
const {hashSnapshot} = require('../../packages/docs-tooling/src/lark/sourceCompleteness')

const state = 'generated/guides-publish-state.json'
const localized = 'generated/zh-CN/manifests/localized-pages/guides/'
const authority = localized + '_publication.json'
const snapshot = 'packages/docs-tooling/src/lark/meta/snapshots/guides-zh-CN-uat-last-success.json'

function git(cwd, ...args) {
  return execFileSync('git', ['--no-replace-objects', ...args], {
    cwd, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'],
    env: {...process.env, GIT_NO_LAZY_FETCH: '1', GIT_ALLOW_PROTOCOL: 'file', GIT_TERMINAL_PROMPT: '0'},
  }).trim()
}

function assertEquivalent(cwd, {master, original, candidate, merged, early, final}) {
  for (const sha of [master, original, candidate, merged, early, final]) assert.match(sha, /^[0-9a-f]{40}$/)
  const revision = ref => git(cwd, 'rev-parse', ref)
  const parents = sha => git(cwd, 'show', '-s', '--format=%P', sha)
  assert.equal(parents(merged), original + ' ' + candidate)
  assert.equal(parents(early), candidate)
  assert.equal(parents(final), merged)
  git(cwd, 'merge-base', '--is-ancestor', master, candidate)
  git(cwd, 'merge-base', '--is-ancestor', original, candidate)
  assert.equal(revision(candidate + '^{tree}'), revision(merged + '^{tree}'))

  // Compare *every* tracked path and mode. Only the receipt's baseline,
  // timestamps and the corresponding recomputed snapshot digest can differ.
  const read = (sha, file) => JSON.parse(git(cwd, 'show', sha + ':' + file))
  const paths = git(cwd, 'diff', '--raw', '--no-renames', '--no-abbrev', '-z', early, final, '--').split('\0')
  const changed = new Set()
  assert.equal(paths.pop(), '')
  for (let i = 0; i < paths.length; i += 2) {
    assert.match(paths[i], /^:100644 100644 [0-9a-f]{40} [0-9a-f]{40} M$/)
    changed.add(paths[i + 1])
  }
  // A new receipt copied verbatim from the speculative tip would be invisible
  // in that diff. Authenticate every newly written receipt on both sides too.
  for (const [base, tip] of [[candidate, early], [merged, final]]) {
    const receipts = git(cwd, 'diff', '--no-renames', '--name-only', '-z', base, tip, '--', localized)
    for (const file of receipts.split('\0').filter(Boolean)) changed.add(file)
  }
  const normalized = (sha, base) => {
    const publication = read(sha, state)
    const site = publication.sites['zh-CN']
    assert.equal(publication.schema_version, 1)
    assert.equal(publication.last_published_master_sha, master)
    assert.equal(publication.dev_baseline_sha, base)
    assert.equal(publication.sites.en.affected, false)
    assert.ok(site.affected && site.published && !site.rebuild_all && !site.toc_changed)
    assert.ok(Array.isArray(site.localized_pages) && site.localized_pages.length)
    const source = read(sha, snapshot)
    const manifest = read(sha, authority)
    assert.equal(source.schema_version, 3)
    assert.equal(manifest.schema_version, 1)
    assert.equal(manifest.effective_sha256, hashSnapshot(source))
    for (const time of [source.generated_at, publication.updated_at]) assert.equal(new Date(time).toISOString(), time)
    delete publication.dev_baseline_sha
    delete publication.updated_at
    delete manifest.effective_sha256
    delete source.generated_at
    const receipts = []
    for (const file of changed) {
      if (file === state || file === snapshot || file === authority) continue
      assert.ok(file.startsWith(localized) && file.endsWith('.json'))
      const receipt = read(sha, file)
      assert.equal(receipt.schema_version, 1)
      assert.match(receipt.page, /^[a-zA-Z0-9][a-zA-Z0-9_-]*$/)
      assert.ok(site.localized_pages.includes(receipt.page))
      assert.equal(file, localized + receipt.page + '.json')
      assert.equal(receipt.inputs.master_commit, master)
      assert.equal(receipt.inputs.dev_commit, base)
      delete receipt.inputs.dev_commit
      receipts.push(receipt)
    }
    return {publication, source, manifest, receipts}
  }
  assert.deepEqual(normalized(early, candidate), normalized(final, merged))
}

const digest = bytes => crypto.createHash('sha256').update(bytes).digest('hex')

function binding(env) {
  const run = require('./master-tooling-sync-guides').identity(env)
  assert.equal(run.mode, 'git')
  assert.match(env.CANDIDATE_SHA, /^[a-f0-9]{40}$/)
  assert.match(env.DEV_SHA, /^[a-f0-9]{40}$/)
  assert.match(env.VALIDATION_RUN_ID, /^[1-9]\d*$/)
  const settings = ['IMAGE_BED_URL', 'ZH_CN_IMAGE_BED_URL', 'INKEEP_API_KEY',
    'INKEEP_ORGANIZATION_ID', 'INKEEP_INTEGRATION_ID', 'TZ', 'LANG']
  return {
    run, original: env.DEV_SHA, candidate: env.CANDIDATE_SHA, validation: env.VALIDATION_RUN_ID,
    node: process.version, settings: digest(JSON.stringify(settings.map(name => env[name] || ''))),
  }
}

// Borrow only Git objects. The prebuild has a private worktree registry, refs
// and index; it has no origin, credentials, or writable remote.
function makeSandbox(root, cache, candidate) {
  const bare = path.join(cache, 'baseline.git')
  const repo = path.join(cache, 'repo')
  const objects = git(root, 'rev-parse', '--path-format=absolute', '--git-path', 'objects')
  assert.ok(path.isAbsolute(objects) && !/[\n\r]/.test(objects))
  git(cache, 'init', '--bare', bare)
  git(cache, 'init', repo)
  for (const dir of [bare, path.join(repo, '.git')]) {
    fs.writeFileSync(path.join(dir, 'objects/info/alternates'), objects + '\n', {flag: 'wx'})
  }
  git(bare, 'update-ref', 'refs/heads/dev', candidate)
  git(repo, 'remote', 'add', 'offline', bare)
  git(repo, 'remote', 'set-url', '--push', 'offline', 'disabled://prebuild')
  return repo
}

function read(file) {
  const stat = fs.lstatSync(file)
  assert.ok(stat.isFile() && stat.nlink === 1)
  return fs.readFileSync(file)
}

function renderHash(cache) {
  const hash = crypto.createHash('sha256')
  function visit(subpath) {
    const dir = path.join(cache, subpath)
    assert.ok(fs.lstatSync(dir).isDirectory())
    for (const entry of fs.readdirSync(dir, {withFileTypes: true}).sort((a, b) => a.name < b.name ? -1 : 1)) {
      const file = path.join(subpath, entry.name)
      if (entry.isDirectory()) visit(file)
      else hash.update(JSON.stringify([file, digest(read(path.join(cache, file)))]))
    }
  }
  visit('render')
  return hash.digest('hex')
}

function seal(cache, env, early) {
  const file = path.join(cache, 'render/build-provenance.json')
  const provenance = JSON.parse(read(file))
  assert.equal(provenance.commit, early)
  assert.equal(provenance.workingTree, 'clean')
  assert.equal(provenance.site, 'zh-CN')
  // Never reuse provenance. The normal build writes it at the real commit.
  fs.renameSync(file, path.join(cache, 'early-provenance.json'))
  const raw = JSON.stringify({
    binding: binding(env), early, render: renderHash(cache), log: digest(read(path.join(cache, 'render.log'))),
  })
  fs.writeFileSync(path.join(cache, 'proof.json'), raw, {flag: 'wx'})
  return digest(raw)
}

function noteRender(env, outcome) {
  if (!env.GITHUB_STEP_SUMMARY) return
  try {
    fs.appendFileSync(env.GITHUB_STEP_SUMMARY, 'Chinese Guides rendering — ' + outcome + '\n\n')
  } catch {
    // Telemetry cannot change whether the build proceeds.
    console.warn('[guides-prebuild] unable to append the render summary')
  }
}

function restore({root, env, cache = path.join(env.RUNNER_TEMP, 'guides-prebuild'), log = text => process.stdout.write(text)}) {
  let report
  try {
    const expected = binding(env)
    assert.match(env.GUIDES_RENDER_DIGEST, /^[0-9a-f]{64}$/)
    assert.equal(fs.realpathSync(cache), path.resolve(cache))
    const raw = read(path.join(cache, 'proof.json'))
    assert.equal(digest(raw), env.GUIDES_RENDER_DIGEST)
    const proof = JSON.parse(raw)
    assert.deepEqual(proof.binding, expected)
    const merged = git(root, 'rev-parse', 'refs/remotes/origin/dev')
    const final = git(root, 'rev-parse', 'HEAD')
    assert.equal(git(root, 'status', '--porcelain', '--untracked-files=no'), '')
    for (const file of git(root, 'ls-files', '--others', '--exclude-standard', '-z').split('\0').filter(Boolean)) {
      assert.match(file, /^\.atomic-publication-[0-9a-f]{24}\.reader-\d+-[0-9a-f-]{36}\.lock$/)
    }
    for (const file of ['.env', 'apps/docs/.env']) assert.ok(!fs.existsSync(path.join(root, file)))
    assertEquivalent(path.join(cache, 'repo'), {
      master: expected.run.master_sha, original: expected.original, candidate: expected.candidate,
      early: proof.early, merged, final,
    })
    report = read(path.join(cache, 'render.log'))
    assert.equal(digest(report), proof.log)
    assert.equal(renderHash(cache), proof.render)
    const dest = path.join(root, 'build')
    fs.mkdirSync(dest, {recursive: true})
    assert.equal(fs.realpathSync(dest), path.resolve(dest))
    assert.equal(fs.lstatSync(path.join(dest, 'zh-CN'), {throwIfNoEntry: false}), undefined)
    fs.renameSync(path.join(cache, 'render'), path.join(dest, 'zh-CN'))
  } catch {
    // Missing, stale, dirty or incompatible input is a cache miss, never a pass.
    noteRender(env, 'evidence mismatch, starting a fresh build')
    return false
  }
  noteRender(env, 'reused verified pages from the same run')
  log('[guides-prebuild] verified same-run render for the merged Chinese site\n')
  log(report.toString('utf8'))
  return true
}

async function prebuild(env, root, publish) {
  const expected = binding(env)
  const {candidate, original} = expected
  const master = expected.run.master_sha
  assert.equal(git(root, 'rev-parse', 'HEAD'), candidate)
  assert.equal(git(root, 'rev-parse', 'refs/remotes/origin/dev'), original)
  for (const sha of [original, master]) git(root, 'merge-base', '--is-ancestor', sha, candidate)
  git(root, 'merge-base', '--is-ancestor', expected.run.head_sha, master)
  const base = JSON.parse(git(root, 'show', candidate + ':' + state)).last_published_master_sha
  assert.match(base, /^[a-f0-9]{40}$/)
  if (!git(root, 'diff', '--name-only', '-z', '--no-renames', base, master, '--', 'localized-docs/zh-CN/guides/pages/')) {
    return false
  }

  const runnerTemp = fs.realpathSync(env.RUNNER_TEMP)
  const cache = path.join(runnerTemp, 'guides-prebuild')
  fs.mkdirSync(cache, {mode: 0o700})
  const repo = makeSandbox(root, cache, candidate)
  const {validation} = require('./master-tooling-sync-guides')
  const {validateImageBaseUrl} = require('../../packages/docs-tooling/src/lark/sharedImageUploader')
  // The speculative checkout links workspace dependencies. Never seed a
  // persistent bundler cache for the fallback build through those links.
  const environment = {...env, RUNNER_TEMP: cache, DOCUSAURUS_NO_PERSISTENT_CACHE: '1'}
  delete environment.GITHUB_OUTPUT
  delete environment.GITHUB_STEP_SUMMARY
  // Docusaurus hashes paths relative to the linked workspace dependencies.
  // Give mkdtemp the writer's parent directory to avoid changing CSS class
  // names. Git state and command outputs stay private under the cache.
  const result = await publish({
    repositoryRoot: repo, dependencyRoot: root, runnerTemp, environment,
    remote: 'offline', targetBranch: 'dev', production: true, dryRun: true, maxAttempts: 1,
    masterSha: master, expectedDevSha: candidate, runId: expected.run.run_id,
    zhImageBaseUrl: validateImageBaseUrl(env.ZH_CN_IMAGE_BED_URL),
    // Production preflight rejects a plan affecting any site without commands.
    // Capture the disposable build only after all normal checks have passed.
    siteValidationCommands: {'zh-CN': [...validation('zh-CN', environment),
      'mv build/zh-CN "$RUNNER_TEMP/render" && mv tmp/guides-validation/zh-CN.log "$RUNNER_TEMP/render.log"',
    ]},
    onTiming: event => console.info('[guides-prebuild]', JSON.stringify(event)),
  })
  if (result.status !== 'dry_run' || result.failure || !result.zhCommitSha ||
      result.resultSha !== result.zhCommitSha || result.enCommitSha || result.baseSha !== candidate ||
      result.masterSha !== master || result.plan.zh.rebuildAll || result.plan.zh.tocChanged) return false
  seal(cache, env, result.zhCommitSha)
  return true
}

if (require.main === module) {
  prebuild(process.env, process.cwd(), options => require('./pure-git-guides-publish').publishPureGitGuides(options))
    .then(ready => console.info('[guides-prebuild]', ready ? 'ready' : 'no eligible result'))
    .catch(() => {
      console.info('[guides-prebuild] unavailable, keeping normal post-merge validation')
      process.exitCode = 1
    })
}

module.exports = {assertEquivalent, makeSandbox, seal, restore, prebuild}
