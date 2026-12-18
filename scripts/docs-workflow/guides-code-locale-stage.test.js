'use strict'

const assert = require('node:assert/strict')
const { spawnSync } = require('node:child_process')
const fsSync = require('node:fs')
const fs = require('node:fs/promises')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')
const yaml = require('js-yaml')

const repoRoot = path.resolve(__dirname, '..', '..')
const workflowPath = path.join(repoRoot, '.github', 'workflows', '_assemble-guides.yml')
const stepName = 'Normalize Chinese Guides code locale'
const guidesPage = 'tmp/docs-tooling/zh-CN/guides/content/zh-CN/guides/tutorials/page.md'
const byocPage = 'tmp/docs-tooling/zh-CN/guides-byoc/content/zh-CN/byoc/tutorials/page.md'
const globalGuides = '# page\n\n```json\n{"regionId":"aws-us-west-2"}\n```\n\n```bash\ncurl https://api.cloud.zilliz.com/v2/clusters\n```\n'
const globalByoc = '# page\n\n```bash\ncurl https://in01.gcp-asia-southeast1.vectordb.zillizcloud.com\n```\n'

function stepScript() {
  const workflow = yaml.load(fsSync.readFileSync(workflowPath, 'utf8'))
  const step = workflow.jobs.assemble.steps.find(candidate => candidate.name === stepName)
  assert.ok(step, `workflow must define the ${stepName} step`)
  assert.equal(step.if, undefined)
  return step.run
}

async function makeRoot({ guides = true, byoc = true } = {}) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'guides-code-locale-stage-'))
  const toolingScript = `node ${JSON.stringify(path.join(repoRoot, 'scripts', 'docs-tooling.js'))}`
  await fs.writeFile(
    path.join(root, 'package.json'),
    `${JSON.stringify({ name: 'stage', version: '1.0.0', private: true, scripts: { 'docs-tooling': toolingScript } }, null, 2)}\n`,
  )
  if (guides) await writePage(root, guidesPage, globalGuides)
  if (byoc) await writePage(root, byocPage, globalByoc)
  return root
}

async function writePage(root, relativePath, contents) {
  const target = path.join(root, relativePath)
  await fs.mkdir(path.dirname(target), { recursive: true })
  await fs.writeFile(target, contents)
}

function runStep(script, root, env) {
  return spawnSync('bash', ['-e', '-c', script], {
    cwd: root,
    encoding: 'utf8',
    env: { ...process.env, ...env },
  })
}

test('normalizes both Chinese stage trees before assembled publication', async t => {
  const root = await makeRoot()
  t.after(() => fs.rm(root, { recursive: true, force: true }))

  const result = runStep(stepScript(), root, { ZDOC_SITE: 'zh-CN', REQUESTED_MODE: 'false' })
  assert.equal(result.status, 0, result.stderr)

  const guides = await fs.readFile(path.join(root, guidesPage), 'utf8')
  const byoc = await fs.readFile(path.join(root, byocPage), 'utf8')
  assert.match(guides, /"regionId":"ali-cn-hangzhou"/)
  assert.match(guides, /https:\/\/api\.cloud\.zilliz\.com\.cn\/v2\/clusters/)
  assert.match(byoc, /in01\.ali-cn-hangzhou\.vectordb\.zilliz\.com\.cn/)
  assert.doesNotMatch(guides, /zillizcloud\.com|cloud\.zilliz\.com\/v2/)
  assert.doesNotMatch(byoc, /zillizcloud\.com|gcp-asia-southeast1/)
})

test('leaves the English assembly untouched', async t => {
  const root = await makeRoot()
  t.after(() => fs.rm(root, { recursive: true, force: true }))

  const result = runStep(stepScript(), root, { ZDOC_SITE: 'en', REQUESTED_MODE: 'false' })
  assert.equal(result.status, 0, result.stderr)
  assert.equal(await fs.readFile(path.join(root, guidesPage), 'utf8'), globalGuides)
  assert.equal(await fs.readFile(path.join(root, byocPage), 'utf8'), globalByoc)
})

test('skips a requested fetch so its checkpoint scope cannot change', async t => {
  const root = await makeRoot()
  t.after(() => fs.rm(root, { recursive: true, force: true }))

  const result = runStep(stepScript(), root, { ZDOC_SITE: 'zh-CN', REQUESTED_MODE: 'true' })
  assert.equal(result.status, 0, result.stderr)
  assert.match(result.stdout, /Skipping stage-wide code locale normalization for a requested fetch/)
  assert.equal(await fs.readFile(path.join(root, guidesPage), 'utf8'), globalGuides)
  assert.equal(await fs.readFile(path.join(root, byocPage), 'utf8'), globalByoc)
})

test('fails closed when a Chinese stage manual is missing', async t => {
  const root = await makeRoot({ byoc: false })
  t.after(() => fs.rm(root, { recursive: true, force: true }))

  const result = runStep(stepScript(), root, { ZDOC_SITE: 'zh-CN', REQUESTED_MODE: 'false' })
  assert.notEqual(result.status, 0)
  assert.match(result.stderr, /Chinese Guides stage manual is missing: tmp\/docs-tooling\/zh-CN\/guides-byoc\/content\/zh-CN\/byoc/)
  assert.equal(await fs.readFile(path.join(root, guidesPage), 'utf8'), globalGuides)
})
