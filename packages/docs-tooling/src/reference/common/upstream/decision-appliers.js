'use strict'

// Deterministic shared-docs decision appliers (US-06 / PR-6, D2/D4).
//
// Each accepted/replayed decision record from the unified decision store (or a legacy
// read-only adapter view) is applied by a pure deterministic function over a *staged*
// tree. No model call, network access or production-state write happens here:
//
//   * content writes (`adopt_new_page` with content, `update_transform_fragment`,
//     `update_cloud_page`) require an explicit caller-supplied validation proof
//     (`validation.buildPassed === true`) and refuse a non-staged tree;
//   * `manual.yaml` edits are surgical text edits, never a YAML round trip, so every
//     unrelated byte survives. When the declared layout is a YAML form that cannot be
//     preserved (inline flow maps/lists), the applier returns `status: 'advisory'`
//     with a reason and leaves the file untouched rather than corrupting it;
//   * `propose_upstream_marker` only records/validates a marker request: a Draft
//     upstream PR is a separate, human-approved delivery (marker-delivery.js);
//   * `flag_cloud_incompatibility` produces structured state instead of a prose bullet.

const fs = require('node:fs')
const path = require('node:path')

const { canonicalDecisionRecord, SHARED_DOCS_APPLIER_KINDS, SUPPORTED_SHARED_DOCS_DECISION_KINDS } = require('./decision-store')

const PAGE_METADATA_FIELDS = Object.freeze([
  'beta', 'deprecate_since', 'added_since', 'description', 'last_modified',
  'notebook', 'type', 'token', 'sidebar_position', 'keywords',
])
const SAFE_CONTENT_FILENAME = /^[A-Za-z0-9][A-Za-z0-9._-]*\.md$/
const REPOSITORY_PATH = /^[A-Za-z0-9._-]+(?:\/[A-Za-z0-9._-]+)*$/
const BLOCK_ID = /^[a-z0-9][a-z0-9-]*$/
const REPOSITORY_SLUG = /^[A-Za-z0-9][A-Za-z0-9-]*\/[A-Za-z0-9_.-]+$/
const APPROVABLE_OUTCOMES = new Set(['accepted', 'applied', 'needs_human'])

class DecisionApplierError extends Error {
  constructor(code, message) {
    super(`${code}: ${message}`)
    this.name = 'DecisionApplierError'
    this.code = code
  }
}

const fail = (code, message) => {
  throw new DecisionApplierError(code, message)
}

const isPlainObject = value => value !== null && typeof value === 'object' && !Array.isArray(value)

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function normalizeContentFile(value) {
  if (typeof value !== 'string' || !value.trim()) return null
  const clean = value.startsWith('content/') ? value.slice('content/'.length) : value
  if (clean.includes('/') || clean.includes('\\') || !SAFE_CONTENT_FILENAME.test(clean)) return null
  return clean
}

/** Locate a top-level YAML key block in a fresh split of the text. */
function topLevelBlock(text, key) {
  const lines = text.split('\n')
  const header = lines.findIndex(line => new RegExp(`^${escapeRegExp(key)}:\\s*(?:#.*)?$`).test(line))
  const inline = lines.findIndex(line => new RegExp(`^${escapeRegExp(key)}:\\s*\\S`).test(line) && !new RegExp(`^${escapeRegExp(key)}:\\s*#`).test(line))
  if (header < 0) return {found: false, inline: inline >= 0, lines, header: -1, end: -1}
  let end = lines.length
  for (let index = header + 1; index < lines.length; index += 1) {
    const line = lines[index] ?? ''
    if (line.trim() === '') continue
    if (!/^\s/.test(line)) { end = index; break }
  }
  // Exclude trailing blank lines from the block body so insertion sits before them.
  let insert = end
  while (insert > header + 1 && (lines[insert - 1] ?? '').trim() === '') insert -= 1
  return {found: true, inline: false, lines, header, end, insert}
}

function yamlScalar(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  if (typeof value === 'boolean') return value ? 'true' : 'false'
  if (value === null) return 'null'
  return JSON.stringify(String(value))
}

function renderYamlField(indent, field, value) {
  const prefix = ' '.repeat(indent)
  if (Array.isArray(value)) {
    const lines = [`${prefix}${field}:`]
    for (const entry of value) lines.push(`${prefix}  - ${yamlScalar(entry)}`)
    return lines
  }
  return [`${prefix}${field}: ${yamlScalar(value)}`]
}

function validateMetadataFields(fields) {
  if (!isPlainObject(fields) || Object.keys(fields).length === 0) {
    fail('APPLIER_METADATA_INVALID', 'metadata fields must be a nonempty object')
  }
  for (const [field, value] of Object.entries(fields)) {
    if (!PAGE_METADATA_FIELDS.includes(field)) {
      fail('APPLIER_METADATA_INVALID', `unknown page metadata field: ${field}`)
    }
    if (field === 'deprecate_since' || field === 'beta') {
      if (typeof value !== 'string' && value !== false) fail('APPLIER_METADATA_INVALID', `${field} must be a string or false`)
    } else if (field === 'description' || field === 'added_since' || field === 'last_modified' || field === 'type' || field === 'token') {
      if (typeof value !== 'string') fail('APPLIER_METADATA_INVALID', `${field} must be a string`)
      if (field === 'description' && (value.startsWith('"') || value.endsWith('"'))) {
        fail('APPLIER_METADATA_INVALID', 'description must be plain prose without wrapping quotes')
      }
    } else if (field === 'sidebar_position') {
      if (!Number.isInteger(value)) fail('APPLIER_METADATA_INVALID', 'sidebar_position must be an integer')
    } else if (field === 'notebook') {
      if (typeof value !== 'boolean') fail('APPLIER_METADATA_INVALID', 'notebook must be a boolean')
    } else if (field === 'keywords') {
      if (!Array.isArray(value) || value.length === 0 || value.some(item => typeof item !== 'string' || !item.trim())) {
        fail('APPLIER_METADATA_INVALID', 'keywords must be a nonempty array of nonempty strings')
      }
    }
  }
}

function appendExcludeEntries(manualText, files) {
  const lines = manualText.split('\n')
  const emptyInline = lines.findIndex(line => /^exclude:[ \t]+\[\][ \t]*(?:#.*)?$/.test(line))
  if (emptyInline >= 0) {
    lines.splice(emptyInline, 1, 'exclude:', ...files.map(file => `  - ${file}`))
    return {text: lines.join('\n')}
  }
  const inline = manualText.match(/^exclude:[ \t]+\S.*$/m)
  if (inline) return {error: 'exclude is an inline flow value; rewrite it as a block list before applying exclusions'}
  const keyAt = lines.findIndex(line => /^exclude:\s*(?:#.*)?$/.test(line))
  if (keyAt < 0) {
    const base = manualText.replace(/\n$/, '')
    return {text: `${base}\nexclude:\n${files.map(file => `  - ${file}`).join('\n')}\n`}
  }
  let end = keyAt + 1
  while (end < lines.length && (lines[end].trim() === '' || /^[ \t]+- /.test(lines[end]) || /^[ \t]+#/.test(lines[end]))) end += 1
  const existingItem = lines.slice(keyAt + 1, end).find(line => /^[ \t]+- /.test(line))
  const indent = existingItem?.match(/^([ \t]+)- /)?.[1] ?? '  '
  // A block with only blank/comment lines before the next key is empty/null; normalize it
  // to a block list before appending.
  const start = keyAt + 1
  const contentLines = lines.slice(start, end).filter(line => /^[ \t]+- /.test(line))
  const insertAt = start + contentLines.length === 0
    ? start
    : lines.indexOf(contentLines[contentLines.length - 1], start) + 1
  lines.splice(insertAt, 0, ...files.map(file => `${indent}- ${file}`))
  // Remove any trailing non-item lines that were before the next key only when empty block.
  if (contentLines.length === 0) {
    // Drop blank lines that used to represent an empty/null block so the list is contiguous.
    for (let index = insertAt + files.length; index < lines.length && (lines[index] ?? '').trim() === ''; index += 1) {
      lines.splice(index, 1)
      index -= 1
    }
  }
  return {text: lines.join('\n')}
}

function removeExcludeEntries(manualText, files) {
  const block = topLevelBlock(manualText, 'exclude')
  if (!block.found) {
    if (block.inline) return {error: 'exclude is an inline flow value; cannot remove entries surgically'}
    return {text: manualText, removed: []}
  }
  const wanted = new Set(files)
  const itemPattern = /^([ \t]+)- (.*?)\s*$/
  const removed = []
  const lines = [...block.lines]
  for (let index = block.end - 1; index > block.header; index -= 1) {
    const line = lines[index] ?? ''
    const match = itemPattern.exec(line)
    if (!match) continue
    const value = match[2].replace(/^['"]|['"]$/g, '')
    if (wanted.has(value)) {
      removed.push(value)
      lines.splice(index, 1)
    }
  }
  if (removed.length === 0) return {text: manualText, removed}
  // A YAML `exclude:` with no entries parses as null and invalidates the manual.
  const nextBlock = topLevelBlock(lines.join('\n'), 'exclude')
  const body = nextBlock.lines.slice(nextBlock.header + 1, nextBlock.end)
  const hasEntry = body.some(line => /^[ \t]+- /.test(line))
  if (!hasEntry) {
    nextBlock.lines[nextBlock.header] = 'exclude: []'
    for (let index = nextBlock.end - 1; index > nextBlock.header; index -= 1) {
      const line = nextBlock.lines[index] ?? ''
      if (/^[ \t]+- /.test(line) || line.trim() === '' || /^[ \t]+#/.test(line)) nextBlock.lines.splice(index, 1)
    }
  }
  return {text: nextBlock.lines.join('\n'), removed}
}

function locateCloudPagesBlock(text) {
  const lines = text.split('\n')
  const header = lines.findIndex(line => /^cloud_pages:\s*$/.test(line))
  if (header < 0) {
    const inline = lines.find(line => /^cloud_pages:\s*\S/.test(line))
    return {error: inline === undefined
      ? 'manual.yaml has no top-level `cloud_pages:` section'
      : 'manual.yaml declares `cloud_pages` inline; a surgical registration needs the block form'}
  }
  let end = lines.length
  for (let index = header + 1; index < lines.length; index += 1) {
    const line = lines[index] ?? ''
    if (line.trim() === '') continue
    if (!/^\s/.test(line)) { end = index; break }
  }
  let insert = end
  while (insert > header + 1 && (lines[insert - 1] ?? '').trim() === '') insert -= 1
  return {block: {header, end, insert, lines}}
}

function readCloudPageRegistration(text, logical) {
  const located = locateCloudPagesBlock(text)
  if ('error' in located) return null
  const {block} = located
  const entryPattern = new RegExp(`^  (?:${escapeRegExp(logical)}|"${escapeRegExp(logical)}"):\\s*(?:#.*)?$`)
  for (let index = block.header + 1; index < block.end; index += 1) {
    if (!entryPattern.test(block.lines[index] ?? '')) continue
    for (let cursor = index + 1; cursor < block.end; cursor += 1) {
      const line = block.lines[cursor] ?? ''
      if (/^  \S/.test(line)) break
      const match = /^\s{4}file:\s*(.+?)\s*(?:#.*)?$/.exec(line)
      if (match) return match[1].replace(/^['"]|['"]$/g, '')
    }
  }
  return null
}

function insertCloudPageRegistration(text, {logical, file, channel}) {
  if (!logical.endsWith('.md') || !REPOSITORY_PATH.test(logical)) {
    fail('APPLIER_PAGE_INVALID', `page must be a repository-relative .md path: ${JSON.stringify(logical)}`)
  }
  if (!SAFE_CONTENT_FILENAME.test(file)) {
    fail('APPLIER_CONTENT_FILE_INVALID', `content file must be a bare safe .md filename: ${JSON.stringify(file)}`)
  }
  if (!['current', 'next', 'retire-in-next'].includes(channel)) {
    fail('APPLIER_CHANNEL_INVALID', `channel must be current, next or retire-in-next: ${JSON.stringify(channel)}`)
  }
  const existing = readCloudPageRegistration(text, logical)
  if (existing !== null) {
    if (existing === file) return {text, changed: false}
    fail('APPLIER_CLOUD_PAGE_CONFLICT', `manual.yaml already registers ${logical} as ${existing}`)
  }
  const located = locateCloudPagesBlock(text)
  if ('error' in located) {
    if (!/no top-level/.test(located.error)) fail('APPLIER_MANUAL_FORMAT_UNSUPPORTED', located.error)
    const base = text === '' || text.endsWith('\n') ? text : `${text}\n`
    return {text: `${base}cloud_pages:\n  ${logical}:\n    file: ${file}\n    channel: ${channel}\n`, changed: true}
  }
  const {block} = located
  const insertion = [`  ${logical}:`, `    file: ${file}`, `    channel: ${channel}`]
  block.lines.splice(block.insert, 0, ...insertion)
  return {text: block.lines.join('\n'), changed: true}
}

function removeCloudPageRegistration(text, logical) {
  const located = locateCloudPagesBlock(text)
  if ('error' in located) return {text, removed: false}
  const {block} = located
  const entryPattern = new RegExp(`^  (?:${escapeRegExp(logical)}|"${escapeRegExp(logical)}"):\\s*(?:#.*)?$`)
  let start = -1
  for (let index = block.header + 1; index < block.end; index += 1) {
    if (entryPattern.test(block.lines[index] ?? '')) { start = index; break }
  }
  if (start < 0) return {text, removed: false}
  let end = start + 1
  while (end < block.end && /^\s{4,}\S/.test(block.lines[end] ?? '')) end += 1
  const lines = [...block.lines]
  lines.splice(start, end - start)
  let sectionEnd = block.header + 1
  while (sectionEnd < lines.length) {
    const line = lines[sectionEnd] ?? ''
    if (line.trim() !== '' && !/^\s/.test(line)) break
    sectionEnd += 1
  }
  const hasEntry = lines.slice(block.header + 1, sectionEnd).some(line => (line ?? '').trim() !== '')
  if (!hasEntry) lines.splice(block.header, 1)
  return {text: lines.join('\n'), removed: true}
}

function applyMetadataFields(manualText, page, fields) {
  validateMetadataFields(fields)
  const block = topLevelBlock(manualText, 'metadata')
  if (!block.found) {
    if (block.inline) return {error: 'metadata is an inline flow value; cannot edit it surgically'}
    const base = manualText.replace(/\n$/, '')
    const entry = [`metadata:`, `  ${page}:`, ...Object.entries(fields).sort(([a], [b]) => a.localeCompare(b)).flatMap(([field, value]) => renderYamlField(4, field, value))]
    return {text: `${base}\n${entry.join('\n')}\n`}
  }
  const pageKeyPattern = new RegExp(`^  (?:${escapeRegExp(page)}|"${escapeRegExp(page)}"):\\s*(.*)$`)
  const entryIndex = block.lines.slice(block.header + 1, block.end).findIndex(line => pageKeyPattern.test(line))
  if (entryIndex >= 0) {
    const start = block.header + 1 + entryIndex
    const headerMatch = pageKeyPattern.exec(block.lines[start])
    const inlineValue = (headerMatch?.[1] ?? '').replace(/#.*$/, '').trim()
    if (inlineValue) return {error: `metadata entry ${page} uses an inline flow mapping; cannot edit it surgically`}
    let end = block.end
    for (let index = start + 1; index < block.end; index += 1) {
      const line = block.lines[index] ?? ''
      if (line.trim() === '') continue
      if (!/^\s{4,}/.test(line)) { end = index; break }
    }
    const entryLines = [...block.lines.slice(start + 1, end)]
    for (const [field, value] of Object.entries(fields).sort(([a], [b]) => a.localeCompare(b))) {
      const fieldPattern = new RegExp(`^    ${escapeRegExp(field)}:\\s*(.*)$`)
      const index = entryLines.findIndex(line => fieldPattern.test(line))
      const rendered = renderYamlField(4, field, value)
      if (index >= 0) {
        let fieldEnd = index + 1
        while (fieldEnd < entryLines.length && /^\s{6,}/.test(entryLines[fieldEnd] ?? '')) fieldEnd += 1
        entryLines.splice(index, fieldEnd - index, ...rendered)
      } else {
        // Insert after the last nonblank field line in this entry.
        let insertAt = entryLines.length
        while (insertAt > 0 && (entryLines[insertAt - 1] ?? '').trim() === '') insertAt -= 1
        entryLines.splice(insertAt, 0, ...rendered)
      }
    }
    const lines = [...block.lines]
    lines.splice(start + 1, end - (start + 1), ...entryLines)
    return {text: lines.join('\n')}
  }
  const entryLines = [`  ${page}:`, ...Object.entries(fields).sort(([a], [b]) => a.localeCompare(b)).flatMap(([field, value]) => renderYamlField(4, field, value))]
  const lines = [...block.lines]
  lines.splice(block.insert, 0, ...entryLines)
  return {text: lines.join('\n')}
}

function applyMilvusValue(manualText, key, value) {
  if (typeof key !== 'string' || !key.trim() || /\s/.test(key)) {
    fail('APPLIER_MILVUS_VALUE_INVALID', 'milvus value key must be a nonempty scalar without whitespace')
  }
  if (typeof value !== 'string' || value.trim() === '') {
    fail('APPLIER_MILVUS_VALUE_INVALID', 'milvus value must be a nonempty string')
  }
  const block = topLevelBlock(manualText, 'milvus_values')
  if (!block.found) {
    if (block.inline) return {error: 'milvus_values is an inline flow value; cannot edit it surgically'}
    const base = manualText.replace(/\n$/, '')
    return {text: `${base}\nmilvus_values:\n  ${key}: ${yamlScalar(value)}\n`}
  }
  const keyPattern = new RegExp(`^  ${escapeRegExp(key)}:\\s*(.*)$`)
  const index = block.lines.slice(block.header + 1, block.end).findIndex(line => keyPattern.test(line))
  const lines = [...block.lines]
  if (index >= 0) {
    const at = block.header + 1 + index
    const inline = keyPattern.exec(lines[at])[1].replace(/#.*$/, '').trim()
    if (inline.startsWith('{') || inline.startsWith('[')) {
      return {error: `milvus_values entry ${key} uses an inline flow value; cannot edit it surgically`}
    }
    lines[at] = `  ${key}: ${yamlScalar(value)}`
  } else {
    lines.splice(block.insert, 0, `  ${key}: ${yamlScalar(value)}`)
  }
  return {text: lines.join('\n')}
}

function manualDeclaresTransformFile(manualText, page, file) {
  const lines = manualText.split('\n')
  const transformsAt = lines.findIndex(line => /^transforms:\s*(?:#.*)?$/.test(line))
  if (transformsAt < 0) return false
  let transformsEnd = lines.length
  for (let index = transformsAt + 1; index < lines.length; index += 1) {
    const line = lines[index] ?? ''
    if (line.trim() !== '' && !/^\s/.test(line)) { transformsEnd = index; break }
  }
  const pageKey = new RegExp(`^  (?:${escapeRegExp(page)}|"${escapeRegExp(page)}"):\\s*(?:#.*)?$`)
  const pageAt = lines.slice(transformsAt + 1, transformsEnd).findIndex(line => pageKey.test(line))
  if (pageAt < 0) return false
  const start = transformsAt + 1 + pageAt
  let end = transformsEnd
  for (let index = start + 1; index < transformsEnd; index += 1) {
    const line = lines[index] ?? ''
    if (line.trim() === '') continue
    if (!/^\s{4,}/.test(line)) { end = index; break }
  }
  const filePattern = new RegExp(`^\\s+file:\\s*(?:['"]?)(?:content/)?${escapeRegExp(file)}(?:['"]?)\\s*(?:#.*)?$`)
  return lines.slice(start + 1, end).some(line => filePattern.test(line))
}

function readVariables(groupDir) {
  const file = path.join(groupDir, 'Variables.json')
  let text = '{}\n'
  try { text = fs.readFileSync(file, 'utf8') } catch (error) { if (error.code !== 'ENOENT') throw error }
  let parsed
  try { parsed = JSON.parse(text) } catch (error) { fail('APPLIER_VARIABLES_INVALID', `Variables.json is not valid JSON: ${error.message}`) }
  if (!isPlainObject(parsed)) fail('APPLIER_VARIABLES_INVALID', 'Variables.json must be a JSON object')
  return {file, values: parsed}
}

function writeFileAtomic(filePath, text) {
  const temp = `${filePath}.applier-${process.pid}`
  fs.writeFileSync(temp, text)
  fs.renameSync(temp, filePath)
}

function assertRegularTarget(groupDir, filename) {
  const contentRoot = path.resolve(groupDir, 'content')
  const resolved = path.resolve(contentRoot, filename)
  if (path.dirname(resolved) !== contentRoot) {
    fail('APPLIER_PATH_ESCAPE', `content file escapes content/: ${filename}`)
  }
  try {
    if (fs.lstatSync(resolved).isSymbolicLink()) fail('APPLIER_SYMLINK', `content file is a symbolic link: ${filename}`)
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
  return resolved
}

function contentFromDetails(details) {
  const content = details.proposed_content ?? details.content
  if (typeof content !== 'string' || content.trim() === '') {
    fail('APPLIER_CONTENT_MISSING', 'content applier requires proposed_content/content')
  }
  return content
}

function requireBuildProof(decision, validation) {
  if (validation?.buildPassed !== true) {
    fail('APPLIER_BUILD_PROOF_REQUIRED', `${decision.details?.kind ?? decision.stage} writes content and requires validation.buildPassed === true`)
  }
}

function markerRequestFromDetails(details) {
  const request = details.upstream_marker_request ?? details.marker_request ?? details.request ?? details
  if (!isPlainObject(request)) fail('APPLIER_MARKER_REQUEST_INVALID', 'upstream marker request must be an object')
  const {repository, file, anchor_heading: anchorHeading, proposed_block_id: blockId, transform_draft: transformDraft} = request
  if (typeof repository !== 'string' || !REPOSITORY_SLUG.test(repository)) fail('APPLIER_MARKER_REQUEST_INVALID', 'marker request repository must be owner/repo')
  if (typeof file !== 'string' || !REPOSITORY_PATH.test(file) || !file.endsWith('.md')) fail('APPLIER_MARKER_REQUEST_INVALID', 'marker request file must be a repository-relative .md path')
  if (typeof anchorHeading !== 'string' || !anchorHeading.trim()) fail('APPLIER_MARKER_REQUEST_INVALID', 'marker request anchor_heading must be nonempty')
  if (typeof blockId !== 'string' || !BLOCK_ID.test(blockId)) fail('APPLIER_MARKER_REQUEST_INVALID', 'marker request proposed_block_id must be lowercase kebab-case')
  if (!isPlainObject(transformDraft) || !['add', 'replace', 'remove'].includes(transformDraft.operation)) {
    fail('APPLIER_MARKER_REQUEST_INVALID', 'marker request transform_draft.operation must be add, replace or remove')
  }
  if (transformDraft.operation === 'add' && !['before', 'after'].includes(transformDraft.position)) {
    fail('APPLIER_MARKER_REQUEST_INVALID', 'marker request add requires position before/after')
  }
  if (transformDraft.operation !== 'add' && transformDraft.position !== undefined) {
    fail('APPLIER_MARKER_REQUEST_INVALID', 'marker request position is only allowed for add')
  }
  return {
    repository,
    file,
    anchor_heading: anchorHeading,
    proposed_block_id: blockId,
    transform_draft: {
      operation: transformDraft.operation,
      ...(transformDraft.position !== undefined ? {position: transformDraft.position} : {}),
    },
  }
}

function applyDecision({decision, treeRoot, group, groupDir, staged = true, validation = {}} = {}) {
  if (staged !== true) fail('APPLIER_STAGED_TREE_REQUIRED', 'decisions may only be applied to an asserted staged tree')
  const record = canonicalDecisionRecord(decision)
  const resolvedGroupDir = groupDir ?? (treeRoot && group ? path.join(treeRoot, 'shared-docs', group) : undefined)
  if (!resolvedGroupDir) fail('APPLIER_GROUP_REQUIRED', 'applyDecision requires groupDir or treeRoot + group')
  const groupName = group ?? path.basename(resolvedGroupDir)
  const kind = record.details?.kind ?? record.stage
  if (!SUPPORTED_SHARED_DOCS_DECISION_KINDS.includes(kind)) {
    fail('APPLIER_KIND_UNSUPPORTED', `unsupported shared-docs decision kind: ${JSON.stringify(kind)}`)
  }
  if (record.outcome === 'rejected' || record.outcome === 'deferred') {
    return {id: record.id, kind, status: 'skipped', reason: `decision outcome is ${record.outcome}`, changedFiles: []}
  }
  if (!APPROVABLE_OUTCOMES.has(record.outcome)) {
    return {id: record.id, kind, status: 'skipped', reason: `decision outcome ${record.outcome} is not actionable`, changedFiles: []}
  }
  if (!fs.existsSync(resolvedGroupDir)) fail('APPLIER_GROUP_MISSING', `group directory does not exist: ${resolvedGroupDir}`)
  const manualPath = path.join(resolvedGroupDir, 'manual.yaml')
  if (!fs.existsSync(manualPath)) fail('APPLIER_MANUAL_MISSING', `manual.yaml missing in ${resolvedGroupDir}`)
  const manualBefore = fs.readFileSync(manualPath, 'utf8')
  const details = record.details ?? {}

  if (kind === 'defer_page') {
    return {id: record.id, kind, status: 'deferred', changedFiles: [], detail: {page: details.page ?? record.candidateId}}
  }

  if (kind === 'flag_cloud_incompatibility') {
    const page = details.page ?? (record.candidateId?.endsWith('.md') ? record.candidateId : undefined)
    if (typeof page !== 'string' || !page.endsWith('.md')) {
      fail('APPLIER_PAGE_INVALID', 'flag_cloud_incompatibility requires a .md page')
    }
    return {
      id: record.id,
      kind,
      status: 'recorded',
      changedFiles: [],
      state: {
        kind: 'cloud_incompatibility',
        page,
        category: typeof details.incompatibility === 'string' ? details.incompatibility : typeof details.category === 'string' ? details.category : 'cloud-incompatible',
        summary: typeof details.summary === 'string' && details.summary.trim() ? details.summary.trim() : record.reason ?? 'Cloud incompatibility flagged',
        ...(record.evidence !== undefined ? {evidence: record.evidence} : {}),
        decision_id: record.id,
      },
    }
  }

  if (kind === 'propose_upstream_marker') {
    const request = markerRequestFromDetails(details)
    return {
      id: record.id,
      kind,
      status: 'proposal',
      changedFiles: [],
      requires_human_approval: true,
      approved: record.actor?.type === 'human' && record.outcome === 'accepted',
      request,
      detail: {repository: request.repository, file: request.file, proposed_block_id: request.proposed_block_id},
    }
  }

  const changes = new Map()
  const commitManual = next => {
    if (next !== manualBefore) changes.set(manualPath, next)
  }

  if (kind === 'adopt_new_page') {
    const page = details.page ?? (record.candidateId?.endsWith('.md') ? record.candidateId : undefined)
    if (typeof page !== 'string' || !page.endsWith('.md')) fail('APPLIER_PAGE_INVALID', 'adopt_new_page requires a .md page')
    const contentFile = normalizeContentFile(details.file ?? details.content_file)
    const metadata = details.metadata ?? details.metadata_draft
    if (metadata !== undefined) {
      const metadataEdit = applyMetadataFields(manualBefore, page, metadata)
      if (metadataEdit.error) {
        return {id: record.id, kind, status: 'advisory', reason: metadataEdit.error, changedFiles: []}
      }
      commitManual(metadataEdit.text)
    }
    let nextManual = changes.get(manualPath) ?? manualBefore
    if (contentFile !== null) {
      if (details.content !== undefined || details.proposed_content !== undefined) {
        requireBuildProof(record, validation)
        const target = assertRegularTarget(resolvedGroupDir, contentFile)
        changes.set(target, contentFromDetails(details))
      }
      const registered = insertCloudPageRegistration(nextManual, {
        logical: page,
        file: contentFile,
        channel: details.channel ?? 'next',
      })
      commitManual(registered.text)
      nextManual = registered.text
    }
    const removal = removeExcludeEntries(nextManual, [page])
    if (removal.error) return {id: record.id, kind, status: 'advisory', reason: removal.error, changedFiles: []}
    commitManual(removal.text)
    const changedFiles = []
    for (const [file, text] of changes) {
      fs.mkdirSync(path.dirname(file), {recursive: true})
      writeFileAtomic(file, text)
      changedFiles.push(path.relative(resolvedGroupDir, file).split(path.sep).join('/'))
    }
    return {
      id: record.id,
      kind,
      status: changedFiles.length > 0 ? 'applied' : 'noop',
      changedFiles: changedFiles.sort(),
      detail: {page, ...(contentFile ? {file: contentFile} : {})},
    }
  }

  if (kind === 'exclude_page') {
    const page = details.page ?? (record.candidateId?.endsWith('.md') ? record.candidateId : undefined)
    if (typeof page !== 'string' || !page.endsWith('.md')) fail('APPLIER_PAGE_INVALID', 'exclude_page requires a .md page')
    if (readCloudPageRegistration(manualBefore, page) !== null) {
      fail('APPLIER_EXCLUDE_CLOUD_PAGE', `cannot exclude ${page}: it is a registered cloud_pages entry`)
    }
    const existing = topLevelBlock(manualBefore, 'exclude')
    if (existing.inline) {
      return {id: record.id, kind, status: 'advisory', reason: 'exclude is an inline flow value; cannot append surgically', changedFiles: []}
    }
    if (existing.found) {
      const already = existing.lines.slice(existing.header + 1, existing.end)
        .some(line => new RegExp(`^[ \\t]+- ['"]?${escapeRegExp(page)}['"]?\\s*$`).test(line))
      if (already) return {id: record.id, kind, status: 'noop', changedFiles: [], detail: {page}}
    }
    const edited = appendExcludeEntries(manualBefore, [page])
    if (edited.error) return {id: record.id, kind, status: 'advisory', reason: edited.error, changedFiles: []}
    writeFileAtomic(manualPath, edited.text)
    return {id: record.id, kind, status: 'applied', changedFiles: ['manual.yaml'], detail: {page}}
  }

  if (kind === 'update_metadata') {
    const page = details.page ?? (record.candidateId?.endsWith('.md') ? record.candidateId : undefined)
    if (typeof page !== 'string' || !page.endsWith('.md')) fail('APPLIER_PAGE_INVALID', 'update_metadata requires a .md page')
    const metadata = details.metadata ?? details.metadata_draft ?? details.fields
    const edited = applyMetadataFields(manualBefore, page, metadata)
    if (edited.error) return {id: record.id, kind, status: 'advisory', reason: edited.error, changedFiles: []}
    if (edited.text === manualBefore) return {id: record.id, kind, status: 'noop', changedFiles: [], detail: {page}}
    writeFileAtomic(manualPath, edited.text)
    return {id: record.id, kind, status: 'applied', changedFiles: ['manual.yaml'], detail: {page}}
  }

  if (kind === 'add_milvus_value') {
    const key = details.key ?? details.name
    const value = details.value ?? details.upstream_value
    const variables = readVariables(resolvedGroupDir)
    const variableValue = details.variable_value ?? variables.values[key]
    if (typeof variableValue !== 'string' || variableValue.trim() === '') {
      fail('APPLIER_MILVUS_VALUE_VARIABLE_MISSING', `Variables.json has no value for ${JSON.stringify(key)} and variable_value was not supplied`)
    }
    const edited = applyMilvusValue(manualBefore, key, value)
    if (edited.error) return {id: record.id, kind, status: 'advisory', reason: edited.error, changedFiles: []}
    variables.values[key] = variableValue
    const variablesText = `${JSON.stringify(variables.values, null, 2)}\n`
    const changedFiles = []
    if (edited.text !== manualBefore) {
      writeFileAtomic(manualPath, edited.text)
      changedFiles.push('manual.yaml')
    }
    let variableChanged = false
    try { variableChanged = fs.readFileSync(variables.file, 'utf8') !== variablesText } catch (error) { if (error.code !== 'ENOENT') throw error }
    if (variableChanged) {
      writeFileAtomic(variables.file, variablesText)
      changedFiles.push('Variables.json')
    }
    return {
      id: record.id,
      kind,
      status: changedFiles.length > 0 ? 'applied' : 'noop',
      changedFiles: changedFiles.sort(),
      detail: {key, value},
    }
  }

  if (kind === 'update_transform_fragment') {
    const page = details.page
    const file = normalizeContentFile(details.target_file ?? details.file)
    if (typeof page !== 'string' || !page.endsWith('.md')) fail('APPLIER_PAGE_INVALID', 'update_transform_fragment requires a .md page')
    if (!file) fail('APPLIER_CONTENT_FILE_INVALID', 'update_transform_fragment requires a bare target_file')
    if (!manualDeclaresTransformFile(manualBefore, page, file)) {
      fail('APPLIER_TARGET_NOT_DECLARED', `${page} does not declare transform content file ${file} in manual.yaml`)
    }
    requireBuildProof(record, validation)
    const revert = details.revert === true
    const target = assertRegularTarget(resolvedGroupDir, file)
    let existing
    try { existing = fs.readFileSync(target, 'utf8') } catch (error) { if (error.code !== 'ENOENT') throw error }
    if (details.delete === true) {
      if (existing === undefined) return {id: record.id, kind, status: 'noop', changedFiles: [], detail: {page, file}}
      fs.rmSync(target, {force: true})
      return {id: record.id, kind, status: 'applied', changedFiles: [`content/${file}`], detail: {page, file, ...(revert ? {reverted: true} : {}), deleted: true}}
    }
    const content = contentFromDetails(details)
    if (existing === content) return {id: record.id, kind, status: 'noop', changedFiles: [], detail: {page, file}}
    fs.mkdirSync(path.dirname(target), {recursive: true})
    writeFileAtomic(target, content)
    return {id: record.id, kind, status: 'applied', changedFiles: [`content/${file}`], detail: {page, file, ...(revert ? {reverted: true} : {})}}
  }

  if (kind === 'update_cloud_page') {
    const page = details.page
    const file = normalizeContentFile(details.target_file ?? details.file)
    if (typeof page !== 'string' || !page.endsWith('.md')) fail('APPLIER_PAGE_INVALID', 'update_cloud_page requires a .md page')
    if (!file) fail('APPLIER_CONTENT_FILE_INVALID', 'update_cloud_page requires a bare target_file')
    const revert = details.revert === true
    const unregister = details.unregister === true
    const registered = readCloudPageRegistration(manualBefore, page)
    if (!revert) {
      if (registered === null) fail('APPLIER_PAGE_NOT_REGISTERED', `${page} is not registered in manual.yaml cloud_pages`)
      if (registered !== file) fail('APPLIER_TARGET_MISMATCH', `${page} is registered to ${registered}, not ${file}`)
    } else if (registered !== null && registered !== file) {
      fail('APPLIER_TARGET_MISMATCH', `${page} is registered to ${registered}, not ${file}`)
    }
    requireBuildProof(record, validation)
    if (unregister) {
      const removed = removeCloudPageRegistration(manualBefore, page)
      if (removed.error !== undefined) fail('APPLIER_MANUAL_FORMAT_UNSUPPORTED', removed.error)
      if (removed.removed) commitManual(removed.text)
    }
    const target = assertRegularTarget(resolvedGroupDir, file)
    let existing
    try { existing = fs.readFileSync(target, 'utf8') } catch (error) { if (error.code !== 'ENOENT') throw error }
    if (details.delete === true) {
      if (existing !== undefined) changes.set(target, null)
    } else {
      const content = contentFromDetails(details)
      if (existing !== content) changes.set(target, content)
    }
    const changedFiles = []
    for (const [changedPath, text] of changes) {
      if (text === null) fs.rmSync(changedPath, {force: true})
      else {
        fs.mkdirSync(path.dirname(changedPath), {recursive: true})
        writeFileAtomic(changedPath, text)
      }
      changedFiles.push(path.relative(resolvedGroupDir, changedPath).split(path.sep).join('/'))
    }
    return {
      id: record.id,
      kind,
      status: changedFiles.length > 0 ? 'applied' : 'noop',
      changedFiles: changedFiles.sort(),
      detail: {page, file, ...(revert ? {reverted: true} : {}), ...(details.delete === true ? {deleted: existing !== undefined} : {})},
    }
  }

  fail('APPLIER_KIND_UNSUPPORTED', `no handler for ${kind} (group ${groupName})`)
}

function snapshotFiles(groupDir, originals) {
  const candidates = [path.join(groupDir, 'manual.yaml'), path.join(groupDir, 'Variables.json')]
  const contentDir = path.join(groupDir, 'content')
  const walk = directory => {
    let entries = []
    try { entries = fs.readdirSync(directory, {withFileTypes: true}) } catch (error) { if (error.code === 'ENOENT') return }
    for (const entry of entries) {
      const file = path.join(directory, entry.name)
      if (entry.isDirectory()) walk(file)
      else if (entry.isFile()) candidates.push(file)
    }
  }
  walk(contentDir)
  for (const file of candidates) {
    if (!originals.has(file)) originals.set(file, fs.existsSync(file) ? fs.readFileSync(file) : null)
  }
}

/** Apply a batch in order; any thrown error restores every file this batch may have changed. */
function applyDecisions({decisions, treeRoot, group, groupDir, staged = true, validation = {}} = {}) {
  if (!Array.isArray(decisions)) fail('APPLIER_DECISIONS_INVALID', 'decisions must be an array')
  const resolvedGroupDir = groupDir ?? (treeRoot && group ? path.join(treeRoot, 'shared-docs', group) : undefined)
  if (!resolvedGroupDir) fail('APPLIER_GROUP_REQUIRED', 'applyDecisions requires groupDir or treeRoot + group')
  const originals = new Map()
  const results = []
  snapshotFiles(resolvedGroupDir, originals)
  try {
    for (const decision of decisions) {
      const result = applyDecision({decision, groupDir: resolvedGroupDir, staged, validation})
      results.push(result)
    }
  } catch (error) {
    // A file created by an earlier decision in this batch did not exist in the pre-batch
    // snapshot; record it as absent so the rollback removes it too.
    for (const result of results) {
      for (const changedFile of result.changedFiles ?? []) {
        const absolute = path.join(resolvedGroupDir, changedFile)
        if (!originals.has(absolute)) originals.set(absolute, null)
      }
    }
    for (const [absolute, original] of originals) {
      try {
        if (original === null) fs.rmSync(absolute, {force: true})
        else fs.writeFileSync(absolute, original)
      } catch { /* preserve the original error */ }
    }
    throw error
  }
  return {group: group ?? path.basename(resolvedGroupDir), results}
}

module.exports = {
  DecisionApplierError,
  PAGE_METADATA_FIELDS,
  SHARED_DOCS_APPLIER_KINDS,
  applyDecision,
  applyDecisions,
  applyMetadataFields,
  applyMilvusValue,
  appendExcludeEntries,
  insertCloudPageRegistration,
  manualDeclaresTransformFile,
  markerRequestFromDetails,
  removeCloudPageRegistration,
  removeExcludeEntries,
}
