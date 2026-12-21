import { isDeepStrictEqual } from 'node:util'
import { FEATURE_ID, parseFeatureCatalog } from '../schema.ts'
import { pilotPages, readGit, revision, type Stage } from './pilot.ts'

const declarationPath = (id: string) => 'releases/features/' + id + '.yaml'

function stageChange(source: string, from: Stage, to: Stage, path: string) {
  // Only a single, plain, top-level stage is safe to rewrite without a YAML
  // round trip. Keep every other byte, including CRLF and inline comments.
  const lines = source.split('\n')
  if (lines.pop() !== '') throw new Error('Expected a final newline in the declaration')
  const pattern = /^(stage:[ \t]+)(next|current)((?:[ \t]+#[^\r]*)?[ \t]*\r?)$/
  const indices = lines.flatMap((line, i) => pattern.test(line) ? [i] : [])
  const index = indices[0]
  if (indices.length !== 1 || lines[index].match(pattern)?.[2] !== from) {
    throw new Error('Expected one plain top-level stage')
  }
  const original = lines[index]
  lines[index] = original.replace(pattern, '$1' + to + '$3')
  const start = Math.max(0, index - 3)
  const end = Math.min(lines.length, index + 4)
  const range = [start + 1, end - start].join(',')
  const patch = [
    'diff --git a/' + path + ' b/' + path, '--- a/' + path, '+++ b/' + path,
    '@@ -' + range + ' +' + range + ' @@',
    ...lines.slice(start, index).map(line => ' ' + line),
    '-' + original, '+' + lines[index],
    ...lines.slice(index + 1, end).map(line => ' ' + line), '',
  ].join('\n')
  return { patch, text: lines.join('\n') + '\n' }
}

function prepare(root: string, base: string, before: ReturnType<typeof revision>, id: string, to: Stage) {
  const feature = before.catalog.get(id)
  if (!FEATURE_ID.test(id) || !feature || !['current', 'next'].includes(to) || feature.stage === to) {
    throw new Error('Expected a known feature and a different target stage')
  }
  const path = declarationPath(id)
  if (!readGit(root, ['ls-tree', base, '--', path]).toString().startsWith('100644 blob ')) {
    throw new Error('Expected a regular non-executable declaration')
  }
  const { patch, text } = stageChange(before.files.get(path)!, feature.stage, to, path)
  const candidate = parseFeatureCatalog(new Map(before.files).set(path, text))
  if (!isDeepStrictEqual(candidate.get(id), { ...feature, stage: to })) throw new Error('Ambiguous stage change')
  return { text, plan: { base, id, path, from: feature.stage, to, sites: feature.sites, patch } }
}

export function planRelease(root: string, base: string, id: string, to: Stage) {
  const before = revision(root, base)
  const { plan } = prepare(root, base, before, id, to)
  pilotPages(root, base, before.catalog, id)
  return plan
}

type Change = { id: string; kind: 'add-current' | 'add-preview' | 'promote' | 'withdraw' | 'edit' | 'delete' | 'rename'
  previousId?: string; from?: Stage; to?: Stage }

export function compareRelease(root: string, base: string, head: string) {
  const before = revision(root, base)
  const after = revision(root, head)
  readGit(root, ['merge-base', '--is-ancestor', base, head])
  const paths = readGit(root, ['diff', '--no-ext-diff', '--no-textconv', '--no-renames', '--name-only', '-z',
    base, head, '--']).toString().split('\0').filter(Boolean)
  const added = [...after.catalog.values()].filter(row => !before.catalog.has(row.id))
  const removed = [...before.catalog.values()].filter(row => !after.catalog.has(row.id))
  const changes: Change[] = []
  // Pair unambiguous ID-only renames. Other combinations stay visible as
  // additions and deletions and receive the same manual review requirement.
  const claimed = new Set<string>()
  for (const old of removed) {
    const matches = added.filter(row => isDeepStrictEqual(row, { ...old, id: row.id }))
    const renamed = matches.length === 1 && removed.filter(row =>
      isDeepStrictEqual(matches[0], { ...row, id: matches[0].id })).length === 1
    if (renamed) {
      const id = matches[0].id
      changes.push({ id, previousId: old.id, kind: 'rename', from: old.stage, to: matches[0].stage })
      claimed.add(id)
    } else changes.push({ id: old.id, kind: 'delete', from: old.stage })
  }
  for (const next of after.catalog.values()) {
    const id = next.id
    if (claimed.has(id) || !paths.includes(declarationPath(id))) continue
    const old = before.catalog.get(id)
    if (!old) changes.push({ id, kind: next.stage === 'current' ? 'add-current' : 'add-preview', to: next.stage })
    else changes.push({ id, from: old.stage, to: next.stage, kind: old.stage === next.stage
      ? 'edit' : next.stage === 'current' ? 'promote' : 'withdraw' })
  }
  const single = changes.length === 1 ? changes[0] : null
  let stageOnly = false
  if (single && (single.kind === 'promote' || single.kind === 'withdraw') && paths.length === 1) {
    const path = declarationPath(single.id)
    const expected = prepare(root, base, before, single.id, single.to!)
    stageOnly = paths[0] === path && expected.text === after.files.get(path) &&
      readGit(root, ['ls-tree', head, '--', path]).toString().startsWith('100644 blob ')
  }
  return { base, head, changes, changedFiles: paths.length, stageOnly,
    needsLead: changes.some(change => change.kind !== 'add-preview') }
}
