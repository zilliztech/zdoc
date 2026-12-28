'use strict'

const branch = 'channel-promotion-reports'
const MAX_BYTES = 900 * 1024
// Bound the number of blob writes as well as the size of each request.
const MAX_PARTS = 64
const positive = n => Number.isSafeInteger(n) && n > 0
const oid = value => typeof value === 'string' && /^(?!0{40}$)[0-9a-f]{40}$/.test(value)

function reportParts(parts) {
  if (!Array.isArray(parts) || !parts.length || parts.length > MAX_PARTS) throw new Error('Invalid report part count')
  // Snapshot all the screened strings before the first await. A caller cannot
  // supply paths, file modes, object IDs or replacement content during upload.
  const copy = []
  for (let i = 0; i < parts.length; i++) {
    const text = Object.getOwnPropertyDescriptor(parts, i)?.value
    if (typeof text !== 'string' || Buffer.byteLength(text) > MAX_BYTES || !text.trim() ||
        !text.isWellFormed() || /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(text)) {
      throw new Error('Invalid report part')
    }
    copy.push(text)
  }
  return copy
}

function refSha(ref, name) {
  if (ref?.ref !== 'refs/heads/' + name || ref.object?.type !== 'commit' || !oid(ref.object.sha)) {
    throw new Error('Invalid Git ref for ' + name)
  }
  return ref.object.sha
}

async function readHead(request, name) {
  try {
    return refSha(await request('GET', '/git/ref/heads/' + name), name)
  } catch (error) {
    if (name === branch && error?.status === 404) return null
    throw error
  }
}

async function checkInputs(request, master, dev) {
  const [m, d] = await Promise.all([readHead(request, 'master'), readHead(request, 'dev')])
  if (m !== master || d !== dev) throw new Error('Stale report inputs')
}

function reportDirectories(result, tree) {
  if (result?.sha !== tree || result.truncated !== false || !Array.isArray(result.tree)) {
    throw new Error('Incomplete report tree')
  }
  const paths = new Set(result.tree.map(entry => entry?.path))
  if (paths.size !== result.tree.length || !paths.has('overview')) throw new Error('Invalid report paths')
  const directories = new Set()
  for (const entry of result.tree) {
    const { path, mode, type, sha, size } = entry
    if (typeof path !== 'string' || !oid(sha)) throw new Error('Invalid report tree entry')
    if (type === 'tree' && mode === '040000') {
      if (path === 'overview') continue
      if (!/^overview\/[1-9]\d*-[1-9]\d*$/.test(path) || !paths.has(path + '/part-1.md')) {
        throw new Error('Unexpected report directory')
      }
      directories.add(path)
    } else {
      const match = /^(overview\/[1-9]\d*-[1-9]\d*)\/part-([1-9]\d*)\.md$/.exec(path)
      if (!match || type !== 'blob' || mode !== '100644' || !positive(size) || size > MAX_BYTES ||
          Number(match[2]) > MAX_PARTS || !paths.has(match[1])) throw new Error('Unsafe report file')
      const part = Number(match[2])
      if (part > 1 && !paths.has(match[1] + '/part-' + (part - 1) + '.md')) throw new Error('Missing report part')
    }
  }
  if (!directories.size) throw new Error('Incomplete report tree')
  return directories
}

async function readReportCommit(request, sha) {
  const commit = await request('GET', '/git/commits/' + sha)
  const match = typeof commit?.message === 'string' &&
    /^channel-promotion-reports (overview\/[1-9]\d*-[1-9]\d*)\n\nmaster ([0-9a-f]{40})\ndev ([0-9a-f]{40})\n?$/.exec(commit.message)
  if (commit?.sha !== sha || !oid(commit.tree?.sha) || !match || !oid(match[2]) || !oid(match[3]) ||
      !Array.isArray(commit.parents) || commit.parents.length > 1 ||
      (commit.parents.length && !oid(commit.parents[0]?.sha))) {
    throw new Error('Unrelated report history')
  }
  return { directory: match[1], tree: commit.tree.sha, parent: commit.parents[0]?.sha }
}

async function reportBase(request, head, directory) {
  const tip = await readReportCommit(request, head)
  const tree = await request('GET', '/git/trees/' + tip.tree + '?recursive=1')
  const directories = reportDirectories(tree, tip.tree)
  if (directories.has(directory)) throw new Error('Report already exists for this run and attempt')

  // Each commit must account for one distinct directory. Stop at the
  // parentless root and never walk more commits than the tree declares.
  let commit = tip
  while (directories.delete(commit.directory)) {
    if (!commit.parent && !directories.size) return tip.tree
    if (!commit.parent || !directories.size) break
    commit = await readReportCommit(request, commit.parent)
  }
  throw new Error('Unrelated report history')
}

/**
 * The controller screens Markdown for visibility and serializes writers.
 * Build fixed links from the acknowledged commit and repository-relative paths.
 * @returns {Promise<{sha: string, paths: string[]}>}
 */
async function publishOverviewReports({ request: send, master, dev, runId, attempt, parts }) {
  if (typeof send !== 'function' || !oid(master) || !oid(dev) || !positive(runId) || !positive(attempt)) {
    throw new Error('Invalid report inputs')
  }
  // Transport errors may include the submitted Markdown or response body.
  async function request(...args) {
    try {
      return await send(...args)
    } catch (error) {
      const failure = new Error('Report Git request failed')
      if (Number.isInteger(error?.status)) failure.status = error.status
      throw failure
    }
  }
  const contents = reportParts(parts)
  const directory = 'overview/' + runId + '-' + attempt
  const paths = contents.map((_, i) => directory + '/part-' + (i + 1) + '.md')
  await checkInputs(request, master, dev)
  const head = await readHead(request, branch)
  if (head === master || head === dev) throw new Error('Unrelated report branch')
  const base = head && await reportBase(request, head, directory)

  const entries = []
  for (const [i, content] of contents.entries()) {
    const blob = await request('POST', '/git/blobs', { content, encoding: 'utf-8' })
    if (!oid(blob?.sha)) throw new Error('Invalid report blob SHA')
    entries.push({ path: paths[i], type: 'blob', mode: '100644', sha: blob.sha })
  }
  const tree = await request('POST', '/git/trees', base ? { base_tree: base, tree: entries } : { tree: entries })
  if (!oid(tree?.sha) || tree.sha === base) throw new Error('Invalid new report tree')
  const message = 'channel-promotion-reports ' + directory + '\n\nmaster ' + master + '\ndev ' + dev
  const commit = await request('POST', '/git/commits', { message, tree: tree.sha, parents: head ? [head] : [] })
  if (!oid(commit?.sha) || [head, master, dev].includes(commit.sha) || commit.tree?.sha !== tree.sha ||
      (commit.message !== message && commit.message !== message + '\n') ||
      !Array.isArray(commit.parents) || commit.parents.length !== (head ? 1 : 0) ||
      (head && commit.parents[0]?.sha !== head)) throw new Error('Invalid new report commit')

  // Never switch create/update modes or retry a rejected or ambiguous write.
  if (await readHead(request, branch) !== head) throw new Error('Report branch moved')
  await checkInputs(request, master, dev)
  const sha = commit.sha
  const result = head
    ? await request('PATCH', '/git/refs/heads/' + branch, { sha, force: false })
    : await request('POST', '/git/refs', { ref: 'refs/heads/' + branch, sha })
  if (refSha(result, branch) !== sha) throw new Error('Unexpected report ref update')
  return { sha, paths }
}

module.exports = { publishOverviewReports }
