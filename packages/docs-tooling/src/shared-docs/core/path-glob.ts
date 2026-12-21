/**
 * Repository path glob matching shared by the cloud-source configuration, the parameter
 * lexicon's evidence globs and the read-only audit.
 *
 * Git pathspec semantics are richer than this, and the source diff keeps using Git itself. This
 * helper answers the narrower question the configuration needs in memory: does one declared
 * pattern select this repository-relative path? `**` spans directories, `*` and `?` stay inside
 * one segment, and a bare `**\/` prefix also matches the path without that prefix (the same
 * tolerance the repository's `.gitattributes` matcher uses).
 */
export function globMatches(pattern: string, path: string): boolean {
  const escaped = pattern
    .replace(/[.+^${}()|[\]\\]/g, '\\$&')
    .replaceAll('**/', '\0S\0')
    .replaceAll('**', '\0A\0')
    .replaceAll('*', '[^/]*')
    .replaceAll('?', '[^/]')
    .replaceAll('\0S\0', '(?:.*/)?')
    .replaceAll('\0A\0', '.*')
  return new RegExp(`^(?:${escaped}|.*/${escaped})$`).test(path)
}

/** True when at least one pattern selects the path. */
export function anyGlobMatches(patterns: readonly string[], path: string): boolean {
  return patterns.some(pattern => globMatches(pattern, path))
}

/** The literal directory part of a glob, used to prove that a narrowed watch stays inside the
 * source's declared scope without pretending to evaluate Git pathspecs in memory. */
export function literalGlobPrefix(pattern: string): string {
  const wildcard = pattern.search(/[*?]/)
  if (wildcard < 0) return pattern
  const slash = pattern.lastIndexOf('/', wildcard)
  return slash < 0 ? '' : pattern.slice(0, slash + 1)
}