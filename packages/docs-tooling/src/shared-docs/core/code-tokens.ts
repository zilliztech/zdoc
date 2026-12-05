/**
 * Code-token extraction for heuristic discovery (design 12 / CA-WP9, T1).
 *
 * T1 proposes identifiers that the lexicon does not know yet. An identifier has to come from
 * *code*: a comment or a string literal next to it is prose, and treating "The maximum number
 * of cluster units" as candidate identifiers filled the review queue with `The`, `This`,
 * `applies` and `IVF`. This module is the minimal, language-agnostic lexer that separates the
 * two, plus the shape rule that keeps plain English words out even when the stripper misses.
 *
 * Deliberate limitations, because there is no AST here and the design forbids one:
 *
 *   - `//` and `/* *\/` are stripped in every language; `#` is only stripped in extensions where
 *     it is reliably a comment (Python, Ruby, shell, YAML, TOML...), so a TypeScript private
 *     field (`#state`) is never mistaken for one;
 *   - string and template literals lose their *contents*; a multi-line template literal or a
 *     regex literal is handled per line, so its interior may leak as tokens on later lines;
 *   - the heuristics are conservative in the direction that matters: a missed comment can only
 *     add a candidate that the shape rule or a human rejects, while over-stripping could hide a
 *     real identifier — so the stripper never removes code that is not clearly a comment.
 */

/** Extensions in which `#` starts a comment. Anything else keeps `#` as code (private fields). */
const HASH_COMMENT_EXTENSIONS = [
  '.py', '.pyi', '.rb', '.sh', '.bash', '.zsh', '.pl', '.pm', '.r', '.jl',
  '.yaml', '.yml', '.toml', '.ini', '.cfg', '.conf', '.mk', '.cmake', '.txt',
]

const QUOTES = new Set(['"', "'", '`'])

export interface CodeLine {
  /** The line number, 1-based, so evidence can cite it. */
  line: number
  /** The line with comments and string contents removed; empty when nothing is left. */
  code: string
  /** The original line, kept for docstring/context scoring. */
  raw: string
}

/**
 * Split text into lines and return the code-only form of each.
 *
 * Line count is preserved (`codeOnlyLines(text).length === text.split('\n').length`), so a
 * caller can index evidence by line without a mapping table.
 */
export function codeOnlyLines(text: string, path = ''): CodeLine[] {
  const hashComments = HASH_COMMENT_EXTENSIONS.some(extension => path.toLowerCase().endsWith(extension))
  let inBlock = false
  const result: CodeLine[] = []
  const lines = String(text).split(/\r?\n/)
  for (const [index, raw] of lines.entries()) {
    let code = ''
    let quote: string | undefined
    let position = 0
    while (position < raw.length) {
      const character = raw[position]
      const next = raw[position + 1]
      if (inBlock) {
        if (character === '*' && next === '/') { inBlock = false; position += 2; continue }
        position++
        continue
      }
      if (quote !== undefined) {
        // Inside a string: skip its contents, honouring a backslash escape. A line break ends
        // the string because a line comment or an unterminated quote must not swallow the file.
        if (character === '\\') { position += 2; continue }
        if (character === quote) { quote = undefined; position++; continue }
        position++
        continue
      }
      if (QUOTES.has(character)) { quote = character; position++; continue }
      if (character === '/' && next === '/') break
      if (character === '/' && next === '*') { inBlock = true; position += 2; continue }
      if (hashComments && character === '#' && (position === 0 || /\s/.test(raw[position - 1]))) break
      code += character
      position++
    }
    result.push({ line: index + 1, code, raw })
  }
  return result
}

/**
 * Is this an identifier a reviewer would consider a code name rather than an English word?
 *
 * The rule is structural: a compound name (snake_case, kebab-case, camelCase, PascalCase with
 * two parts), a name carrying a digit, or a SCREAMING_SNAKE constant. A single capitalized or
 * lowercase word (`The`, `This`, `applies`, `IVF`, `Accept`) fails even if it slipped through
 * the comment stripper, which is exactly the set that made the first proposal queue unreadable.
 */
export function isCodeShapedIdentifier(identifier: string): boolean {
  if (typeof identifier !== 'string' || identifier.length < 3) return false
  if (identifier.includes('_') || identifier.includes('-')) return true
  if (/[0-9]/.test(identifier)) return true
  // Camel/Pascal with at least two parts: `clientId`, `lastPKId`, `AutoID`.
  const parts = identifier
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
  return parts.length >= 2
}