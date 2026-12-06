import type { DiagnosticContext, SharedDocsError } from './types'
import { anyGlobMatches } from './path-glob'
import { ConfigValidation, diagnostic, parseYaml } from './yaml'

/**
 * Cloud-only parameter lexicon (design 12 / CA-WP9).
 *
 * This module owns the *mechanics*: loading and validating
 * `cloud-param-lexicon.yaml`, normalizing an identifier or a prose line into a token sequence,
 * matching a sequence against the semantic classes, and scoring how strongly an unknown
 * identifier looks like a cloud control-plane parameter. It deliberately contains no entries.
 *
 * The split exists so that extending the vocabulary is a data edit a reviewer can read on its
 * own, while the evidence an extension needs — a trigger sample, a negative sample, a source
 * SDK — travels with the entry instead of living in a commit message. It also makes the
 * fail-closed rules enforceable in one place: unknown fields, duplicate keys, invalid regexes,
 * alias collisions and stale negative samples are refused at load time, so a typo cannot turn
 * into a silently dead anchor.
 *
 * Two matching modes share one token model:
 *
 *   - identifiers (source code): `clusterId`, `cluster_id`, `CLUSTER_ID`, `cluster-id` and
 *     `clusterid` all normalize to `cluster` + `id`, and `id` is a modifier, so every spelling
 *     hits `semantic:cluster`;
 *   - prose (page bodies): a line is scanned for identifier-shaped runs and for adjacent
 *     word n-grams, so "an import job" and `listImportJobs` both hit `semantic:import_job`.
 *
 * A class may declare `negative_contexts` (a regex plus samples). A hit whose line matches one
 * of them is *suppressed*: the consistency-level `Session = 1` and `session_ts` never trigger
 * the Cloud session class. Every negative sample must match its own pattern, so a guard whose
 * sample drifted fails the loader instead of quietly guarding nothing.
 */

export const CLOUD_PARAM_LEXICON_SCHEMA_VERSION = 1
export const CLOUD_PARAM_LEXICON_FILE = 'cloud-param-lexicon.yaml'

/** A semantic key as it appears in a group configuration: `semantic:<key>`. */
export const SEMANTIC_ANCHOR_PREFIX = 'semantic:'

const SEMANTIC_KEY = /^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$/
const SEMANTIC_ANCHOR = /^semantic:[a-z][a-z0-9]*(?:_[a-z0-9]+)*$/

export interface CloudParamNegativeContext {
  /** Regex matched against the line (or docstring) around a candidate occurrence. */
  pattern: string
  compiled: RegExp
  /** Real samples that must match `pattern`; the loader refuses a stale guard. */
  negativeSamples: string[]
  note: string
}

export interface CloudParamClass {
  key: string
  /** `key` as a token sequence. */
  keyTokens: string[]
  /** Extra token sequences that are the same concept in another shape. */
  aliases: string[][]
  cloudOnly: boolean
  /** Cloud-only module globs that make a hit in this class stronger (T1). */
  evidence: string[]
  negativeContexts: CloudParamNegativeContext[]
  notes: string
}

export interface CloudParamDiscoverySignals {
  cloudFamilySuffixes: string[]
  cloudModuleGlobs: string[]
  docstringTerms: string[]
  generatedPathGlobs: string[]
  testPathGlobs: string[]
  threshold: number
}

export interface CloudParamLexicon {
  schemaVersion: typeof CLOUD_PARAM_LEXICON_SCHEMA_VERSION
  modifiers: string[]
  /** Generic parameter vocabulary that carries no cloud meaning; T1 never proposes it. */
  stopwords: Set<string>
  discovery: CloudParamDiscoverySignals
  /** File order; matching is first-match-wins so it stays deterministic. */
  classes: CloudParamClass[]
  classByKey: Map<string, CloudParamClass>
  /** Every token the concatenated-splitter may use, lowercased. */
  knownTokens: Set<string>
}

export type CloudParamLexiconResult = { lexicon: CloudParamLexicon } | { errors: SharedDocsError[] }

/** One normalized identifier: its tokens in order, and which of them only modify. */
export interface NormalizedIdentifier {
  /** The raw identifier as written. */
  identifier: string
  /** Lowercased tokens in source order, including modifiers. */
  tokens: string[]
  /** `tokens` minus the modifiers; the sequence a semantic key is matched against. */
  semanticTokens: string[]
  modifiers: string[]
}

export interface SemanticMatch {
  classKey: string
  /** The form that matched: the key itself or one of its aliases. */
  form: string[]
  /** `key`, or `alias:<tokens>`. */
  matchedForm: 'key' | `alias:${string}`
}

export interface SuppressedMatch {
  classKey: string
  identifier: string
  pattern: string
  note: string
}

/** Either a hit (`matched`) or a guard that fired (`suppressed`); `{}` means neither. */
export interface ClassifyResult {
  matched?: SemanticMatch
  suppressed?: SuppressedMatch
}

export interface CloudTendencySignal {
  signal: string
  delta: number
  detail?: string
}

export interface CloudTendencyScore {
  identifier: string
  score: number
  threshold: number
  /** True when `score >= threshold`, i.e. T1 may report it as a discovery candidate. */
  candidate: boolean
  signals: CloudTendencySignal[]
  /** A class negative context matched the surrounding line; the candidate is distrusted. */
  suppressedBy?: { classKey: string; pattern: string; note: string }
}

export interface CloudParamTextHit {
  line: number
  column: number
  identifier: string
  classKey: string
  matchedForm: string
  /** The line around the hit; carries the evidence a reviewer needs to judge it. */
  context: string
}

export interface CloudParamTextScan {
  hits: CloudParamTextHit[]
  /** Hits a negative context suppressed: reported so a guard is visible, never silently lost. */
  suppressed: (CloudParamTextHit & { pattern: string; note: string })[]
}

export type SemanticAnchor = `semantic:${string}`

/** `semantic:`-prefixed anchors are the only shape a page may declare. */
export function isSemanticAnchor(value: unknown): value is SemanticAnchor {
  return typeof value === 'string' && SEMANTIC_ANCHOR.test(value)
}

/** Strip the prefix; the caller has already validated the shape. */
export function semanticAnchorKey(anchor: string): string {
  return anchor.slice(SEMANTIC_ANCHOR_PREFIX.length)
}

const failure = (code: string, message: string, context: DiagnosticContext): SharedDocsError =>
  diagnostic(code, message, context)

// ---------------------------------------------------------------------------------------
// Loading and validation
// ---------------------------------------------------------------------------------------

function parseTokenSequence(value: unknown, path: (string | number)[], check: ConfigValidation, code: string): string[] | undefined {
  if (typeof value !== 'string' || !SEMANTIC_KEY.test(value)) {
    check.error(path, `${path.join('.')} must be a lowercase token sequence joined by underscores`, code)
    return undefined
  }
  return value.split('_')
}

function parseStringList(value: unknown, path: (string | number)[], check: ConfigValidation, code: string,
  { allowEmpty = false }: { allowEmpty?: boolean } = {}): string[] | undefined {
  if (!Array.isArray(value) || (!allowEmpty && value.length === 0)) {
    check.error(path, `${path.join('.')} must be a ${allowEmpty ? '' : 'nonempty '}list of strings`, code)
    return undefined
  }
  const items: string[] = []
  for (const [index, item] of value.entries()) {
    if (typeof item !== 'string' || !item.trim()) {
      check.error([...path, index], `${[...path, index].join('.')} must be a nonempty string`, code)
      continue
    }
    items.push(item)
  }
  return items
}

/**
 * Load and validate the lexicon. `text` is the YAML file's content: this function never reads
 * the filesystem, so the caller decides which lexicon a run uses and a test can inject a
 * fixture. Undefined text is a wiring error, not an empty lexicon.
 */
export function loadCloudParamLexicon(text: string | undefined, context: DiagnosticContext = {}): CloudParamLexiconResult {
  const location = { file: CLOUD_PARAM_LEXICON_FILE, channel: 'both' as const, ...context }
  if (text === undefined) return { errors: [failure('CLOUD_PARAM_LEXICON_MISSING', `Missing ${CLOUD_PARAM_LEXICON_FILE}`, location)] }
  const parsed = parseYaml(text, 'CLOUD_PARAM_LEXICON_SYNTAX', location)
  if ('errors' in parsed) return parsed
  const check = new ConfigValidation(parsed.document, location,
    'CLOUD_PARAM_LEXICON_FIELD_UNKNOWN', 'CLOUD_PARAM_LEXICON_FIELD_MISSING')
  const value = parsed.document.value
  if (!check.object(value, [], ['schema_version', 'modifiers', 'stopwords', 'discovery', 'classes'],
    ['schema_version', 'modifiers', 'discovery', 'classes'])) return { errors: check.errors }
  if ('schema_version' in value && value.schema_version !== CLOUD_PARAM_LEXICON_SCHEMA_VERSION) {
    check.error(['schema_version'], `Unsupported schema_version; expected ${CLOUD_PARAM_LEXICON_SCHEMA_VERSION}`,
      'CLOUD_PARAM_LEXICON_SCHEMA_VERSION')
  }
  if (check.errors.length) return { errors: check.errors }

  const modifiers = parseStringList(value.modifiers, ['modifiers'], check, 'CLOUD_PARAM_LEXICON_INVALID') ?? []
  for (const [index, modifier] of modifiers.entries()) {
    if (!SEMANTIC_KEY.test(modifier)) {
      check.error(['modifiers', index], `modifiers.${index} must be a lowercase token`, 'CLOUD_PARAM_LEXICON_INVALID')
    }
  }

  const discovery = parseDiscovery(value.discovery, check)
  const stopwordList = 'stopwords' in value
    ? parseStringList(value.stopwords, ['stopwords'], check, 'CLOUD_PARAM_LEXICON_INVALID', { allowEmpty: true }) ?? []
    : []
  for (const [index, stopword] of stopwordList.entries()) {
    if (!SEMANTIC_KEY.test(stopword)) {
      check.error(['stopwords', index], 'stopwords entries must be lowercase tokens', 'CLOUD_PARAM_LEXICON_INVALID')
    }
  }

  const classes: CloudParamClass[] = []
  const classByKey = new Map<string, CloudParamClass>()
  const formOwner = new Map<string, string>()   // joined token sequence → owning class key
  const knownTokens = new Set<string>([...modifiers])
  if (Array.isArray(value.classes) && value.classes.length > 0) {
    for (const [index, entry] of (value.classes as unknown[]).entries()) {
      const path = ['classes', index]
      if (!check.object(entry, path,
        ['key', 'match', 'cloud_only', 'evidence', 'negative_contexts', 'notes'],
        ['key', 'cloud_only'])) continue
      const key = parseTokenSequence(entry.key, [...path, 'key'], check, 'CLOUD_PARAM_LEXICON_INVALID')
      if (key === undefined) continue
      const keyText = key.join('_')
      if (classByKey.has(keyText)) {
        check.error([...path, 'key'], `Duplicate semantic key: ${keyText}`, 'CLOUD_PARAM_LEXICON_DUPLICATE')
        continue
      }
      const aliases: string[][] = []
      const aliasesRaw = entry.match ?? []
      if (!Array.isArray(aliasesRaw)) {
        check.error([...path, 'match'], 'match must be a list of token sequences', 'CLOUD_PARAM_LEXICON_INVALID')
      } else for (const [aliasIndex, alias] of aliasesRaw.entries()) {
        const tokens = parseTokenSequence(alias, [...path, 'match', aliasIndex], check, 'CLOUD_PARAM_LEXICON_ALIAS_CONFLICT')
        if (tokens === undefined) continue
        if (tokens.join('_') === keyText) {
          check.error([...path, 'match', aliasIndex], `An alias must differ from its own key: ${keyText}`,
            'CLOUD_PARAM_LEXICON_ALIAS_CONFLICT')
          continue
        }
        aliases.push(tokens)
      }
      if ('cloud_only' in entry && typeof entry.cloud_only !== 'boolean') {
        check.error([...path, 'cloud_only'], 'cloud_only must be a boolean', 'CLOUD_PARAM_LEXICON_INVALID')
      }
      let evidence: string[] = []
      if ('evidence' in entry) {
        evidence = parseStringList(entry.evidence, [...path, 'evidence'], check, 'CLOUD_PARAM_LEXICON_INVALID',
          { allowEmpty: true }) ?? []
        for (const [evidenceIndex, glob] of evidence.entries()) {
          if (/[\\:\x00-\x1f\x7f]/.test(glob) || glob.startsWith('/') || glob.startsWith('-')) {
            check.error([...path, 'evidence', evidenceIndex],
              'evidence entries must be repository-relative globs', 'CLOUD_PARAM_LEXICON_INVALID')
          }
        }
      }
      if ('notes' in entry && typeof entry.notes !== 'string') {
        check.error([...path, 'notes'], 'notes must be a string', 'CLOUD_PARAM_LEXICON_INVALID')
      }
      const negativeContexts = parseNegativeContexts(entry.negative_contexts, [...path, 'negative_contexts'], check)

      const cloudClass: CloudParamClass = {
        key: keyText,
        keyTokens: key,
        aliases,
        cloudOnly: entry.cloud_only !== false,
        evidence,
        negativeContexts,
        notes: typeof entry.notes === 'string' ? entry.notes.trim() : '',
      }
      classes.push(cloudClass)
      classByKey.set(keyText, cloudClass)
      for (const token of key) knownTokens.add(token)
      for (const alias of aliases) for (const token of alias) knownTokens.add(token)
    }
    if (classes.length === 0) {
      check.error(['classes'], 'classes must declare at least one semantic class', 'CLOUD_PARAM_LEXICON_INVALID')
    }
    // An alias that equals another class's key (or another class's alias) makes one spelling
    // ambiguous. Refusing at load time keeps attribution deterministic instead of
    // class-order-dependent.
    for (const cloudClass of classes) {
      for (const form of [cloudClass.keyTokens, ...cloudClass.aliases]) {
        const formText = form.join('_')
        const owner = formOwner.get(formText)
        if (owner !== undefined && owner !== cloudClass.key) {
          check.error(['classes'], `Semantic form ${formText} is declared by both ${owner} and ${cloudClass.key}`,
            'CLOUD_PARAM_LEXICON_ALIAS_CONFLICT')
          continue
        }
        formOwner.set(formText, cloudClass.key)
      }
    }
  } else {
    check.error(['classes'], 'classes must be a nonempty list', 'CLOUD_PARAM_LEXICON_INVALID')
  }
  for (const term of discovery?.docstringTerms ?? []) knownTokens.add(term)

  if (check.errors.length) return { errors: check.errors }
  if (!discovery) return { errors: check.errors }
  return {
    lexicon: {
      schemaVersion: CLOUD_PARAM_LEXICON_SCHEMA_VERSION,
      modifiers,
      stopwords: new Set(stopwordList),
      discovery,
      classes,
      classByKey,
      knownTokens,
    },
  }
}

function parseDiscovery(value: unknown, check: ConfigValidation): CloudParamDiscoverySignals | undefined {
  if (!check.object(value, ['discovery'],
    ['cloud_family_suffixes', 'cloud_module_globs', 'docstring_terms', 'generated_path_globs', 'test_path_globs', 'threshold'],
    ['cloud_family_suffixes', 'cloud_module_globs', 'docstring_terms', 'threshold'])) return undefined
  const record = value as Record<string, unknown>
  const cloudFamilySuffixes = parseStringList(record.cloud_family_suffixes, ['discovery', 'cloud_family_suffixes'],
    check, 'CLOUD_PARAM_LEXICON_INVALID') ?? []
  const cloudModuleGlobs = parseStringList(record.cloud_module_globs, ['discovery', 'cloud_module_globs'],
    check, 'CLOUD_PARAM_LEXICON_INVALID') ?? []
  const docstringTerms = parseStringList(record.docstring_terms, ['discovery', 'docstring_terms'],
    check, 'CLOUD_PARAM_LEXICON_INVALID') ?? []
  for (const [index, term] of docstringTerms.entries()) {
    if (!SEMANTIC_KEY.test(term)) {
      check.error(['discovery', 'docstring_terms', index], 'docstring_terms entries must be lowercase tokens',
        'CLOUD_PARAM_LEXICON_INVALID')
    }
  }
  const generatedPathGlobs = 'generated_path_globs' in record
    ? parseStringList(record.generated_path_globs, ['discovery', 'generated_path_globs'], check,
      'CLOUD_PARAM_LEXICON_INVALID', { allowEmpty: true }) ?? []
    : []
  const testPathGlobs = 'test_path_globs' in record
    ? parseStringList(record.test_path_globs, ['discovery', 'test_path_globs'], check,
      'CLOUD_PARAM_LEXICON_INVALID', { allowEmpty: true }) ?? []
    : []
  const threshold = record.threshold
  if (typeof threshold !== 'number' || !Number.isInteger(threshold) || threshold <= 0) {
    check.error(['discovery', 'threshold'], 'discovery.threshold must be a positive integer', 'CLOUD_PARAM_LEXICON_INVALID')
  }
  return {
    cloudFamilySuffixes,
    cloudModuleGlobs,
    docstringTerms,
    generatedPathGlobs,
    testPathGlobs,
    threshold: typeof threshold === 'number' && Number.isInteger(threshold) && threshold > 0 ? threshold : 0,
  }
}

function parseNegativeContexts(value: unknown, path: (string | number)[], check: ConfigValidation): CloudParamNegativeContext[] {
  if (value === undefined) return []
  if (!Array.isArray(value)) {
    check.error(path, 'negative_contexts must be a list', 'CLOUD_PARAM_LEXICON_INVALID')
    return []
  }
  const result: CloudParamNegativeContext[] = []
  for (const [index, entry] of value.entries()) {
    const entryPath = [...path, index]
    if (!check.object(entry, entryPath, ['pattern', 'negative_samples', 'note'], ['pattern', 'negative_samples'])) continue
    if (!check.string(entry.pattern, [...entryPath, 'pattern'])) continue
    let compiled: RegExp
    try {
      compiled = new RegExp(entry.pattern)
    } catch {
      check.error([...entryPath, 'pattern'], `Invalid regular expression: ${entry.pattern}`, 'CLOUD_PARAM_LEXICON_REGEX')
      continue
    }
    const samples = parseStringList(entry.negative_samples, [...entryPath, 'negative_samples'], check,
      'CLOUD_PARAM_LEXICON_SAMPLE') ?? []
    for (const [sampleIndex, sample] of samples.entries()) {
      if (!compiled.test(sample)) {
        check.error([...entryPath, 'negative_samples', sampleIndex],
          `negative sample does not match its own pattern ${JSON.stringify(entry.pattern)}: ${JSON.stringify(sample)}`,
          'CLOUD_PARAM_LEXICON_SAMPLE')
      }
    }
    if ('note' in entry && typeof entry.note !== 'string') {
      check.error([...entryPath, 'note'], 'note must be a string', 'CLOUD_PARAM_LEXICON_INVALID')
    }
    result.push({
      pattern: entry.pattern,
      compiled,
      negativeSamples: samples,
      note: typeof entry.note === 'string' ? entry.note.trim() : '',
    })
  }
  return result
}

// ---------------------------------------------------------------------------------------
// Normalization
// ---------------------------------------------------------------------------------------

/** Camel/Pascal boundaries: `XMLParser` → `XML` + `Parser`, `parseXML` → `parse` + `XML`. */
const CAMEL_BOUNDARY = /([a-z0-9])([A-Z])/g
const ACRONYM_BOUNDARY = /([A-Z]+)([A-Z][a-z])/g
const NON_TOKEN = /[^A-Za-z0-9]+/

/** The longest-prefix split of a concatenated lowercase token, e.g. `clusterid` → cluster+id. */
function splitConcatenated(token: string, known: ReadonlySet<string>): string[] {
  if (known.has(token)) return [token]
  const memo = new Map<string, string[] | undefined>()
  const walk = (rest: string): string[] | undefined => {
    if (rest === '') return []
    if (memo.has(rest)) return memo.get(rest)
    memo.set(rest, undefined)   // guards a pathological cycle; prefixes always shrink, though
    let best: string[] | undefined
    for (let end = rest.length; end >= 1; end--) {
      const prefix = rest.slice(0, end)
      if (!known.has(prefix)) continue
      const tail = walk(rest.slice(end))
      if (tail === undefined) continue
      const candidate = [prefix, ...tail]
      if (best === undefined || candidate.length < best.length) best = candidate
    }
    memo.set(rest, best)
    return best
  }
  return walk(token) ?? [token]
}

/**
 * Normalize one identifier into its token sequence.
 *
 * Only the raw spelling is normalized here; whether the sequence means anything is the
 * lexicon's decision. A token that is not recognized and cannot be split stays whole, so an
 * unknown identifier never accidentally decomposes into a semantic key.
 */
export function normalizeIdentifier(lexicon: CloudParamLexicon, identifier: string): NormalizedIdentifier {
  const spaced = String(identifier)
    .replace(ACRONYM_BOUNDARY, '$1 $2')
    .replace(CAMEL_BOUNDARY, '$1 $2')
  const tokens: string[] = []
  for (const raw of spaced.split(NON_TOKEN)) {
    if (!raw) continue
    const lowered = raw.toLowerCase()
    tokens.push(...splitConcatenated(lowered, lexicon.knownTokens))
  }
  const modifierSet = new Set(lexicon.modifiers)
  return {
    identifier: String(identifier),
    tokens,
    semanticTokens: tokens.filter(token => !modifierSet.has(token)),
    modifiers: tokens.filter(token => modifierSet.has(token)),
  }
}

/** True when `form` occurs contiguously inside `tokens`. */
function containsSequence(tokens: readonly string[], form: readonly string[]): boolean {
  if (form.length === 0 || form.length > tokens.length) return false
  outer: for (let start = 0; start <= tokens.length - form.length; start++) {
    for (let offset = 0; offset < form.length; offset++) {
      if (tokens[start + offset] !== form[offset]) continue outer
    }
    return true
  }
  return false
}

/**
 * Match a normalized sequence against the classes, first match in file order wins.
 *
 * `projectId` normalizes to `project` + `id` and hits `project`; `projection` is one token and
 * cannot hit. A bare `id` normalizes to no semantic token at all, so it maps to nothing.
 */
export function matchSemanticClass(lexicon: CloudParamLexicon, tokens: readonly string[]): SemanticMatch | undefined {
  for (const cloudClass of lexicon.classes) {
    if (containsSequence(tokens, cloudClass.keyTokens)) {
      return { classKey: cloudClass.key, form: cloudClass.keyTokens, matchedForm: 'key' }
    }
    for (const alias of cloudClass.aliases) {
      if (containsSequence(tokens, alias)) {
        return { classKey: cloudClass.key, form: alias, matchedForm: `alias:${alias.join('_')}` }
      }
    }
  }
  return undefined
}

/** The first negative context of `classKey` that matches `context`, if any. */
export function negativeContextFor(lexicon: CloudParamLexicon, classKey: string, context: string): CloudParamNegativeContext | undefined {
  const cloudClass = lexicon.classByKey.get(classKey)
  if (!cloudClass || !context) return undefined
  return cloudClass.negativeContexts.find(negative => negative.compiled.test(context))
}

/**
 * Classify one identifier in its surrounding line. A hit suppressed by a negative context is
 * returned as `suppressed` rather than dropped: the audit shows guards, and T0 must not
 * attribute a hunk through a suppressed class.
 */
export function classifyIdentifier(lexicon: CloudParamLexicon, identifier: string, context = ''): ClassifyResult {
  const normalized = normalizeIdentifier(lexicon, identifier)
  const match = matchSemanticClass(lexicon, normalized.semanticTokens)
  if (!match) return {}
  const negative = negativeContextFor(lexicon, match.classKey, context)
  if (negative) {
    return { suppressed: { classKey: match.classKey, identifier, pattern: negative.pattern, note: negative.note } }
  }
  return { matched: match }
}

// ---------------------------------------------------------------------------------------
// Heuristic scoring (T1)
// ---------------------------------------------------------------------------------------

export interface CloudTendencyInput {
  identifier: string
  /** The line the identifier occurs on (a hunk line, a declaration, a docstring). */
  context?: string
  /** Repository-relative path, when known. */
  filePath?: string
  /** Semantic classes already matched by other identifiers in the same hunk/file. */
  cooccurringCloudKeys?: readonly string[]
  /** Operation ids, schema names and parameter names from the group's REST OpenAPI refs. */
  openApiNames?: readonly string[]
}

/**
 * Score how strongly an identifier looks like a cloud control-plane parameter, with every
 * signal recorded so a reviewer can re-derive the verdict.
 *
 * The weights are deliberate rather than flat. `cloud-family-id` (2) is the only signal that
 * is about the identifier's own shape; every other positive signal is context (1 point each):
 * a declaration shape (`name?: string`), co-occurrence with a known anchor, a cloud-only
 * module, a name the OpenAPI fragments use, and cloud vocabulary in the docstring. With the
 * default threshold of 3, a cloud-family id plus one context signal qualifies, and a bare
 * context signal needs three of them. Flat weights would make *every* identifier in a cloud
 * module a candidate — `Error`, `string`, `non` — which is noise, not discovery.
 *
 * Negative signals: a class negative context, and a generated or test path (-4 each). T1 uses
 * the score only to *propose*: a candidate never becomes an anchor, a page binding or a
 * configuration edit by itself.
 */
function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function scoreCloudTendency(lexicon: CloudParamLexicon, input: CloudTendencyInput): CloudTendencyScore {
  const normalized = normalizeIdentifier(lexicon, input.identifier)
  const signals: CloudTendencySignal[] = []
  let score = 0
  let suppressedBy: CloudTendencyScore['suppressedBy']

  const lastToken = normalized.tokens[normalized.tokens.length - 1]
  if (lastToken !== undefined && lexicon.discovery.cloudFamilySuffixes.includes(lastToken) && normalized.tokens.length > 1) {
    score += 2
    signals.push({ signal: 'cloud-family-id', delta: 2, detail: `ends with ${lastToken}` })
  }
  // A declaration shape (`name?: string`, `name: string`, `(name: string)`) is what makes an
  // identifier a *parameter* rather than a word that merely appears in a cloud module.
  // Generic vocabulary never becomes a proposal: without this, every field of a cloud module
  // scores on module+co-occurrence+shape and the queue is useless (the real node audit put
  // ~200 such names in front of a reviewer).
  const stopword = normalized.semanticTokens.find(token => lexicon.stopwords.has(token))
  if (stopword !== undefined) {
    score -= 10
    signals.push({ signal: 'stopword', delta: -10, detail: stopword })
  }
  const declaredShape = new RegExp(`(?:^|[^A-Za-z0-9_])${escapeRegExp(input.identifier)}\\s*\\??\\s*:`).test(input.context ?? '')
  if (declaredShape) {
    score += 1
    signals.push({ signal: 'parameter-shape', delta: 1 })
  }
  const cooccurring = (input.cooccurringCloudKeys ?? []).filter(key => lexicon.classByKey.has(key))
  if (cooccurring.length > 0) {
    score += 1
    signals.push({ signal: 'cloud-anchor-cooccurrence', delta: 1, detail: [...new Set(cooccurring)].sort().join(',') })
  }
  if (input.filePath) {
    const moduleHit = [...lexicon.discovery.cloudModuleGlobs, ...lexicon.classes.flatMap(cls => cls.evidence)]
    const matching = moduleHit.filter(glob => anyGlobMatches([glob], input.filePath as string))
    if (matching.length > 0) {
      score += 1
      signals.push({ signal: 'cloud-only-module', delta: 1, detail: matching[0] })
    }
    if (anyGlobMatches(lexicon.discovery.generatedPathGlobs, input.filePath)) {
      score -= 4
      signals.push({ signal: 'generated-code', delta: -4, detail: input.filePath })
    } else if (anyGlobMatches(lexicon.discovery.testPathGlobs, input.filePath)) {
      score -= 4
      signals.push({ signal: 'test-code', delta: -4, detail: input.filePath })
    }
  }
  const normalizedName = normalized.tokens.join('_')
  const openApiHit = (input.openApiNames ?? []).find(name => normalizeIdentifier(lexicon, name).tokens.join('_') === normalizedName)
  if (openApiHit !== undefined && normalized.tokens.length > 0) {
    score += 1
    signals.push({ signal: 'openapi-name', delta: 1, detail: openApiHit })
  }
  const context = input.context ?? ''
  const docstringTerm = lexicon.discovery.docstringTerms.find(term => new RegExp(`\\b${term}\\b`, 'i').test(context))
  if (docstringTerm !== undefined) {
    score += 1
    signals.push({ signal: 'cloud-docstring', delta: 1, detail: docstringTerm })
  }
  for (const cloudClass of lexicon.classes) {
    const negative = cloudClass.negativeContexts.find(candidate => candidate.compiled.test(context))
    if (!negative) continue
    score -= 4
    signals.push({ signal: 'negative-context', delta: -4, detail: `${cloudClass.key}: ${negative.pattern}` })
    suppressedBy = { classKey: cloudClass.key, pattern: negative.pattern, note: negative.note }
    break
  }
  return {
    identifier: input.identifier,
    score,
    threshold: lexicon.discovery.threshold,
    candidate: score >= lexicon.discovery.threshold,
    signals,
    ...(suppressedBy ? { suppressedBy } : {}),
  }
}

// ---------------------------------------------------------------------------------------
// Prose scanning (page inventory)
// ---------------------------------------------------------------------------------------

/** Identifier-shaped runs, plus `Type.field` accessors kept as one run. */
const WORD_RUN = /[A-Za-z][A-Za-z0-9_]*/g

/**
 * Scan free text (a page body, a `manual.yaml` description) for cloud semantics.
 *
 * Each word is tried on its own first. Multi-word forms are tried only where neither word of
 * the n-gram matches by itself, which is exactly when a multi-token key needs the phrase form
 * ("import job", "storage integration"). Trying n-grams unconditionally would report
 * "The session" and "session is pinned" as three separate session hits on one line.
 *
 * The negative contexts are evaluated per line, so `session_ts: number;` is suppressed exactly
 * where it occurs and does not blind a neighbouring real `session` line.
 */
export function scanCloudParamText(lexicon: CloudParamLexicon, text: string): CloudParamTextScan {
  const hits: CloudParamTextHit[] = []
  const suppressed: (CloudParamTextHit & { pattern: string; note: string })[] = []
  const lines = String(text).split(/\r?\n/)
  for (const [index, line] of lines.entries()) {
    // Two different spellings on one line (`cluster` and `clusterid`) stay separately
    // traceable; the same span reached twice does not.
    const seen = new Set<string>()
    const words = [...line.matchAll(WORD_RUN)]
    const wordMatches = words.map(word => matchSemanticClass(lexicon,
      normalizeIdentifier(lexicon, word[0]).semanticTokens))
    const candidates: { identifier: string; column: number; end: number; match: SemanticMatch }[] = []
    for (const [wordIndex, word] of words.entries()) {
      const column = word.index ?? 0
      const own = wordMatches[wordIndex]
      if (own) {
        candidates.push({ identifier: word[0], column, end: column + word[0].length, match: own })
        continue
      }
      const next = words[wordIndex + 1]
      // A phrase is only evidence when neither word carries the class on its own.
      if (!next || wordMatches[wordIndex + 1]) continue
      const nextEnd = (next.index ?? 0) + next[0].length
      // Only join words that are separated by a single space: a comma or a bracket ends a
      // phrase, and joining across punctuation would invent concepts ("session, cluster").
      if (line.slice(column + word[0].length, next.index ?? 0) !== ' ') continue
      const pair = matchSemanticClass(lexicon,
        normalizeIdentifier(lexicon, `${word[0]} ${next[0]}`).semanticTokens)
      if (pair) {
        candidates.push({ identifier: `${word[0]} ${next[0]}`, column, end: nextEnd, match: pair })
        continue
      }
      const third = words[wordIndex + 2]
      if (!third || wordMatches[wordIndex + 2]) continue
      if (line.slice(nextEnd, third.index ?? 0) !== ' ') continue
      const triple = matchSemanticClass(lexicon,
        normalizeIdentifier(lexicon, `${word[0]} ${next[0]} ${third[0]}`).semanticTokens)
      if (triple) {
        candidates.push({ identifier: `${word[0]} ${next[0]} ${third[0]}`, column,
          end: (third.index ?? 0) + third[0].length, match: triple })
      }
    }
    for (const candidate of candidates) {
      const key = `${candidate.match.classKey}\u0000${index + 1}\u0000${candidate.end}`
      if (seen.has(key)) continue
      seen.add(key)
      const negative = negativeContextFor(lexicon, candidate.match.classKey, line)
      const hit: CloudParamTextHit = {
        line: index + 1,
        column: candidate.column,
        identifier: candidate.identifier,
        classKey: candidate.match.classKey,
        matchedForm: candidate.match.matchedForm,
        context: line.trim(),
      }
      if (negative) suppressed.push({ ...hit, pattern: negative.pattern, note: negative.note })
      else hits.push(hit)
    }
  }
  hits.sort((left, right) => left.line - right.line || left.column - right.column || (left.classKey < right.classKey ? -1 : 1))
  suppressed.sort((left, right) => left.line - right.line || left.column - right.column)
  return { hits, suppressed }
}

/** The classes a text mentions, in first-hit order. */
export function cloudClassesInText(lexicon: CloudParamLexicon, text: string): string[] {
  const classes: string[] = []
  for (const hit of scanCloudParamText(lexicon, text).hits) {
    if (!classes.includes(hit.classKey)) classes.push(hit.classKey)
  }
  return classes
}