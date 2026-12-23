'use strict'

// Run from trusted tooling. Only the ledger is writable. No Jenkins client,
// pipeline parameters or callback are accepted by this command.
const fs = require('node:fs')
const path = require('node:path')
const { spawnSync } = require('node:child_process')
const { isDeepStrictEqual } = require('node:util')
const z = require('zod')
const { candidate, id, stage, flags } = require('./inputs')

const tooling = path.resolve(__dirname, '../../..')
const selection = z.strictObject({ feature: id, stage, run: z.string().regex(/^[1-9]\d*$/) })
const event = z.strictObject({
  candidate, key: z.string(), reasons: z.array(z.enum(['duplicate', 'master-moved', 'dev-moved'])),
  decision: z.enum(['hold', 'would-request-english-uat']),
})

function checkLedger(directory) {
  const resolved = fs.realpathSync(directory)
  const info = fs.lstatSync(resolved)
  if (directory !== resolved || !info.isDirectory() || info.uid !== process.getuid() ||
      (info.mode & 0o7777) !== 0o700 || [tooling, process.cwd()].some(root =>
        resolved === root || resolved.startsWith(root + path.sep))) {
    throw new Error('Use an existing, private absolute ledger directory outside both checkouts')
  }
}

// Exclusive creation is the claim. Even a zero-byte file after a crash
// reserves the key. Never retry or remove it on the caller's behalf.
function reserve(directory, record) {
  checkLedger(directory)
  const filename = path.join(directory, record.key + '.json')
  let fd
  try {
    fd = fs.openSync(filename, 'wx', 0o600)
  } catch (error) {
    if (error.code === 'EEXIST') return false
    throw error
  }
  try {
    fs.writeFileSync(fd, JSON.stringify(record) + '\n')
    fs.fsyncSync(fd)
  } finally {
    fs.closeSync(fd)
  }
  const parent = fs.openSync(directory, fs.constants.O_RDONLY | fs.constants.O_DIRECTORY | fs.constants.O_NOFOLLOW)
  try {
    fs.fsyncSync(parent)
  } finally {
    fs.closeSync(parent)
  }
  return true
}

function claim(directory, request, inspect) {
  const selected = selection.parse(request)
  const before = event.parse(inspect())
  const { key, candidate: { id, stage, run, artifact, digest, sourceSha } } = before
  if (key !== 'en:' + sourceSha || id !== selected.feature || stage !== selected.stage ||
      String(run) !== selected.run || (before.decision === 'hold') !== Boolean(before.reasons.length)) {
    throw new Error('Unexpected publication or request')
  }
  if (before.decision === 'hold') return { decision: 'hold', key, reasons: before.reasons }
  if (!reserve(directory, { key, id, stage, run, artifact, digest })) {
    return { decision: 'hold', key, reasons: ['already-reserved'] }
  }
  if (!isDeepStrictEqual(before, event.parse(inspect()))) throw new Error('Publication changed after reservation')
  return { decision: 'claimed', key, site: 'en', environment: 'uat', sourceSha }
}

function inspect(request, claims) {
  const child = spawnSync(process.execPath, [path.join(tooling, 'scripts/docs-tooling.js'),
    'feature-release', 'event', '--run', request.run, '--feature', request.feature,
    '--stage', request.stage, '--claims', claims],
  { stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 512 * 1024, timeout: 180_000 })
  if (child.error || ![0, 2].includes(child.status)) throw new Error('Cannot authenticate publication')
  const result = JSON.parse(child.stdout)
  if ((child.status === 2) !== (result.decision === 'hold')) throw new Error('Inconsistent decision')
  return result
}

if (require.main === module) {
  try {
    const { ledger, claims, ...request } = flags(process.argv.slice(2), ['run', 'feature', 'stage', 'claims', 'ledger'])
    const result = claim(ledger, request, () => inspect(request, claims))
    process.exitCode = result.decision === 'claimed' ? 0 : 2
    process.stdout.write(JSON.stringify(result) + '\n')
  } catch {
    console.error('English UAT claim failed. Reconcile the ledger and deployment state before retrying.')
    process.exitCode = 1
  }
}

module.exports = { claim }
