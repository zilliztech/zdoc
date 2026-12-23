'use strict'

const fs = require('node:fs')
const path = require('node:path')
const { parseArgs } = require('node:util')
const z = require('zod')
const { loadTypeScript } = require('../../lib/load-typescript')
const { parseStrictJson } = loadTypeScript(path.resolve(__dirname,
  '../../../packages/docs-tooling/src/shared-docs/core/updates/canonical.ts'))

const id = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
const sha = z.string().regex(/^(?!0{40}$)[a-f0-9]{40}$/)
const stage = z.enum(['next', 'current'])
const digest = z.string().regex(/^sha256:[a-f0-9]{64}$/)
const positive = z.number().int().positive().max(Number.MAX_SAFE_INTEGER)
const target = z.strictObject({ page: id, manual: z.enum(['guides', 'guides-byoc']),
  applies: z.boolean(), sha256: z.string().regex(/^[a-f0-9]{64}$/) })
const candidate = z.strictObject({
  id, stage, site: z.literal('en'), master: sha, enCommit: sha, sourceSha: sha,
  run: positive, artifact: positive, digest, targets: z.array(target).min(1).max(200),
}).refine(({ targets }) => {
  const visible = new Set(targets.filter(row => row.applies).map(row => row.page))
  return targets.every(row => visible.has(row.page)) &&
    new Set(targets.map(row => row.manual + '/' + row.page)).size === targets.length
})

function flags(argv, required, optional = []) {
  const names = [...required, ...optional]
  const options = Object.fromEntries(names.map(name => [name, { type: 'string' }]))
  const { values, tokens } = parseArgs({ args: argv, options, tokens: true, allowPositionals: false })
  if (tokens.length !== Object.keys(values).length || required.some(name => !values[name]) ||
      Object.values(values).some(value => !value)) throw new Error('Expected each option once')
  return values
}

// Keep file access local to the unprivileged observer. The release CLI runs
// in its own trust boundary, and both use the same strict JSON parser.
function readJson(filename) {
  const fd = fs.openSync(filename, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW | fs.constants.O_NONBLOCK)
  try {
    const stat = fs.fstatSync(fd)
    if (!stat.isFile() || stat.size > 256 * 1024) throw new Error('Expected a small regular JSON file')
    const bytes = Buffer.alloc(stat.size + 1)
    if (fs.readSync(fd, bytes) !== stat.size) throw new Error('Input changed')
    return parseStrictJson(bytes.subarray(0, stat.size))
  } finally {
    fs.closeSync(fd)
  }
}

module.exports = { id, stage, digest, candidate, flags, readJson }
