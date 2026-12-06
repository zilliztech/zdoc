'use strict'

// Shared reader/writer for the cloud-content adjudication file (CA-WP7).
//
// One file per lane mode, committed next to the group and carried by the candidate PR:
//
//   shared-docs/<group>/cloud-proposals-adjudication.json   (shared-page lane)
//   shared-docs/<group>/cloud-pages-adjudication.json       (cloud-pages lane)
//
// Global review gap 5: the two lanes can hold a PR for the same group at the same time, so the
// file name *is* the mode namespace — one shared file would conflict at merge. The file carries
// both the current proposal snapshot and the append-only decision ledger; a lane re-run replaces
// the snapshot fields and preserves `decisions`, so a rejection survives every later run.
//
// Everything schema-related lives in the TypeScript core
// (`packages/docs-tooling/src/shared-docs/core/cloud-adjudication.ts`); this module is only the
// file I/O the scripts share. A corrupt or unrecognised file is a wiring error: silently
// ignoring it would resurrect rejected proposals and forget pending deferrals.

const fs = require('node:fs')
const path = require('node:path')
const { execFileSync } = require('node:child_process')

const REPOSITORY_ROOT = path.resolve(__dirname, '..', '..')
const { loadTypeScript } = require(path.join(REPOSITORY_ROOT, 'scripts', 'lib', 'load-typescript'))
const adjudication = loadTypeScript(path.join(REPOSITORY_ROOT, 'packages', 'docs-tooling', 'src', 'shared-docs', 'core', 'cloud-adjudication.ts'))

class CloudAdjudicationError extends Error {
    constructor(code, message) {
        super(`${code}: ${message}`)
        this.name = 'CloudAdjudicationError'
        this.code = code
    }
}

function adjudicationPath(groupDir, mode) {
    return path.join(groupDir, adjudication.adjudicationFileName(mode))
}

function emptyState(group, mode) {
    return { group, mode, decisions: [] }
}

/**
 * Read the adjudication file for one group and mode.
 *
 * Returns `{ path, exists, snapshot, state }`. A missing file is a clean first run
 * (`exists: false`, empty ledger). An unreadable, unparseable, or schema-invalid file fails
 * closed: its decisions are the only record of what a human rejected or deferred.
 */
function readAdjudication({ groupDir, group, mode }) {
    const file = adjudicationPath(groupDir, mode)
    let text
    try {
        text = fs.readFileSync(file, 'utf8')
    } catch (error) {
        if (error.code === 'ENOENT') {
            return { path: file, exists: false, snapshot: undefined, state: emptyState(group, mode) }
        }
        throw new CloudAdjudicationError('ADJUDICATION_UNREADABLE', `cannot read ${file}: ${error.message}`)
    }
    let parsed
    try {
        parsed = JSON.parse(text)
    } catch (error) {
        throw new CloudAdjudicationError('ADJUDICATION_INVALID', `${file} is not valid JSON: ${error.message}`)
    }
    const result = adjudication.parseAdjudicationSnapshot(parsed, { group, mode })
    if ('errors' in result) {
        throw new CloudAdjudicationError('ADJUDICATION_INVALID', `${file} does not match the adjudication schema: ${result.errors.join('; ')}`)
    }
    return { path: file, exists: true, snapshot: result.snapshot, state: adjudication.adjudicationStateOf(result.snapshot) }
}

/**
 * Write one snapshot atomically, preserving the existing decision ledger.
 *
 * `build` is called with the current decisions (from disk) so the caller can add its own entries
 * before the file is replaced. Returns `{ path, written, snapshot }`; `written` is false when the
 * file already has these bytes (a re-run must not create an empty commit).
 */
function writeAdjudicationSnapshot({ groupDir, group, mode, build }) {
    const current = readAdjudication({ groupDir, group, mode })
    if (typeof group !== 'string' || group === '') {
        throw new CloudAdjudicationError('ADJUDICATION_BUILD_FAILED', 'the adjudication snapshot needs a group')
    }
    const result = build(current.state.decisions, current.snapshot)
    if ('errors' in result) {
        throw new CloudAdjudicationError('ADJUDICATION_BUILD_FAILED', result.errors.join('; '))
    }
    const snapshot = result.snapshot
    const file = adjudicationPath(groupDir, mode)
    const text = adjudication.serializeAdjudicationSnapshot(snapshot)
    let existing
    try {
        existing = fs.readFileSync(file, 'utf8')
    } catch (error) {
        if (error.code !== 'ENOENT') throw error
        existing = undefined
    }
    if (existing === text) return { path: file, written: false, snapshot }
    const temp = `${file}.tmp-${process.pid}`
    fs.writeFileSync(temp, text)
    fs.renameSync(temp, file)
    return { path: file, written: true, snapshot }
}

/** The commit a snapshot is written on top of. The executor requires `pr_head` to be the
 * current PR head's parent, so this must be the HEAD of the checkout the candidate is built in,
 * read before the candidate commit exists. */
function resolvePrHead(cwd) {
    try {
        const head = execFileSync('git', ['-C', cwd, 'rev-parse', 'HEAD'], { encoding: 'utf8', timeout: 30_000 }).trim()
        if (!/^[a-f0-9]{40}$/.test(head)) throw new Error(`git returned ${JSON.stringify(head)}`)
        return head
    } catch (error) {
        throw new CloudAdjudicationError('ADJUDICATION_PR_HEAD_UNKNOWN',
            `cannot resolve the commit the adjudication snapshot is written on top of in ${cwd}: ${error.message}`)
    }
}

module.exports = {
    CloudAdjudicationError,
    adjudication,
    adjudicationPath,
    emptyState,
    readAdjudication,
    resolvePrHead,
    writeAdjudicationSnapshot,
}