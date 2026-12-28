import { createHash } from 'node:crypto'
import { isDeepStrictEqual } from 'node:util'
import { parseRestDerivationManifest } from '../reference/rest/restDerivationManifest.js'
import { parseStrictJson } from '../shared-docs/core/updates/canonical.ts'
import { readFiles } from './git.ts'

export const folder = 'packages/docs-tooling/src/reference/rest/meta/openapi/'
export const fragments = (root: string, sha: string) => readFiles(root, sha, [folder],
  path => /^[^/]+\.json$/.test(path.slice(folder.length)))

function hashes(files: Map<string, string>) {
  return Object.fromEntries([...files].map(([path, text]) =>
    [path.slice(folder.length), createHash('sha256').update(text).digest('hex')]))
}

type Derivation = { file: string } & (
  | { status: 'verified'; toolingSha: string }
  | { status: 'unverified' | 'waiting-sync'; reason: string }
)

// Unrelated master commits can advance after generation. Check the actual set
// of fragment hashes, including deletions, rather than comparing branch tips.
export function derivations(root: string, dev: string, files: Map<string, string>) {
  const expected = hashes(files)
  const producer = new Map([[dev, expected]])
  const checked = new Map<string, Derivation>()
  function verify(locale: string): Derivation {
    const file = 'generated/' + locale + '/manifests/rest-derivation.json'
    try {
      const bytes = Buffer.from(readFiles(root, dev, [file]).get(file) ?? '')
      const manifest = parseRestDerivationManifest(parseStrictJson(bytes), locale)
      const { toolingSha, fragmentHashes } = manifest
      if (!isDeepStrictEqual(fragmentHashes, expected)) {
        return { file, status: 'waiting-sync', reason: '生成记录与 dev 的 OpenAPI 片段不一致' }
      }
      if (!producer.has(toolingSha)) producer.set(toolingSha, hashes(fragments(root, toolingSha)))
      if (!isDeepStrictEqual(producer.get(toolingSha), expected)) {
        return { file, status: 'unverified', reason: '生成记录与其声明的工具提交不一致' }
      }
      return { file, status: 'verified', toolingSha }
    } catch {
      return { file, status: 'unverified', reason: '无法核实该语言的生成记录或工具提交' }
    }
  }
  return (language: string) => {
    const locale = language === 'en-US' ? 'en' : language
    if (!checked.has(locale)) checked.set(locale, verify(locale))
    return checked.get(locale)!
  }
}
