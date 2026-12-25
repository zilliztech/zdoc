import {createHash} from 'node:crypto'
import {parseStrictJson} from '../../core/updates/canonical'

interface Input {path: string; oid: string; ref: {sha256: string}}
interface Dependency {kind: string; identity: string; state: string; sha256?: string | null}

/** A failed MDX parse has no rendered reads to rely on. Independently close
 * the literal preprocessing inputs. Unsupported expressions and resources
 * require the ordinary complete observation. */
export function closedMdxInputs(root: string, files: readonly Input[], dependencies: readonly Dependency[],
  text: (path: string) => string, variables: Uint8Array | undefined, local: readonly string[]) {
  if (!variables || !files.some(f => f.path === root)) return false
  const values = parseStrictJson(variables)
  if (!values || typeof values !== 'object' || Array.isArray(values)) return false
  const expected = new Map<string, string>(), seen = new Set<string>()
  const pending = [root]
  function unsafe(source: string) {
    let rust = false
    for (const line of source.split(/\r?\n/)) {
      if (/^```rust[ \t]*$/.test(line)) rust = true
      if (/^```[ \t]*$/.test(line)) rust = false
      const text = rust ? line.replace(/\bvec!\[(?![^\]\n]*\]\s*[(\[])/g, '') : line
      if (/!\[|<\s*(?:img|image|picture|source)\b/i.test(text)) return true
    }
    return false
  }
  if (local.some(s => unsafe(s) || /\{\{\s*(?:var\.|fragments)/i.test(s))) return false
  while (pending.length) {
    const path = pending.pop()!
    if (seen.has(path)) continue
    seen.add(path)
    const source = text(path)
    if (!source.trim() || source.includes('\uFFFD') || unsafe(source)) return false
    const token = /\{\{(fragments\/[a-zA-Z0-9_./-]+\.md|var\.[a-zA-Z0-9_]+)\}\}/g
    if (/\{\{\s*(?:var\.|fragments)/i.test(source.replace(token, ''))) return false
    for (const [, name] of source.matchAll(token)) {
      if (name.startsWith('fragments/')) {
        const file = files.find(f => f.path === 'site/en/' + name)
        if (!file || file.path === root) return false
        expected.set('fragment:' + file.path, file.ref.sha256)
        pending.push(file.path)
      } else {
        const key = name.slice(4).toLowerCase()
        const matches = Object.entries(values).filter(([k]) => k.toLowerCase() === key)
        const value = matches[0]?.[1]
        if (matches.length !== 1 || typeof value !== 'string' || !/^[a-zA-Z0-9_. -]{1,256}$/.test(value)) return false
        expected.set('variable:' + key, createHash('sha256').update(JSON.stringify(value)).digest('hex'))
      }
    }
  }
  return seen.size === files.length && dependencies.length === expected.size &&
    dependencies.every(d => d.state === 'resolved' && !!d.sha256 && expected.get(d.kind + ':' + d.identity) === d.sha256)
}

/** A missing boundary snapshot can precede onboarding. Every missing side
 * commit must trace back through missing parents to genuine lock ancestry.
 * Rejoining the main line must preserve its first-parent source. */
export function oldBranchAbsence(parents: ReadonlyMap<string, readonly string[]>, old: string,
  roots: ReadonlyMap<string, string | undefined>, absent: ReadonlySet<string>) {
  if (!absent.size || !roots.get(old)) return false
  const earlier = new Set<string>(), todo = [old]
  while (todo.length) {
    const at = todo.pop()!
    if (earlier.has(at)) continue
    earlier.add(at)
    const ps = parents.get(at)
    if (!ps) return false
    todo.push(...ps)
  }
  let joined = false
  for (const [commit, ps] of parents) {
    if (earlier.has(commit)) continue
    if (absent.has(commit)) {
      if (!ps.length || ps.some(p => !absent.has(p))) return false
    } else if (ps.some(p => absent.has(p))) {
      if (ps.length !== 2 || !absent.has(ps[1]) || !roots.get(commit) || roots.get(commit) !== roots.get(ps[0])) return false
      joined = true
    }
  }
  return joined
}
