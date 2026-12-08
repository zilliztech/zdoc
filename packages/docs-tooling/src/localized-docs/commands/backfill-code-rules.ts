import { existsSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { lstat, open, readFile, readdir, rename, stat, unlink } from 'node:fs/promises'
import { join, relative, resolve } from 'node:path'
import { applyZhCnCodeRules, transformFencedCodeBlocks } from '@zilliz/publication-adapters/zh-CN/codeReplacements'

export const BACKFILL_DEFAULT_INCLUDE = ['guides', 'byoc', 'agents'] as const

export interface BackfillCodeRulesOptions {
  root: string
  apply: boolean
  include: readonly string[]
  json: boolean
}

export interface BackfillFileResult {
  path: string
  changed: boolean
  appliedRuleIds: readonly string[]
}

export interface BackfillReport {
  root: string
  apply: boolean
  include: readonly string[]
  scanned: number
  changed: number
  files: BackfillFileResult[]
}

function csv(value: string | boolean | undefined): string[] {
  if (typeof value !== 'string' || value.trim() === '') return [...BACKFILL_DEFAULT_INCLUDE]
  return value.split(',').map(item => item.trim()).filter(Boolean)
}

export function parseBackfillCodeRulesArgs(argv: readonly string[]): BackfillCodeRulesOptions {
  const options: Record<string, string | boolean> = {}
  for (let index = 0; index < argv.length; index += 1) {
    const item = argv[index]
    if (!item.startsWith('--')) throw new Error(`Unexpected argument: ${item}`)
    const key = item.slice(2).replace(/-([a-z])/gu, (_match, letter: string) => letter.toUpperCase())
    if (!['root', 'apply', 'include', 'json'].includes(key)) throw new Error(`Unknown backfill-code-rules option: --${key}`)
    if (key === 'apply' || key === 'json') {
      options[key] = true
      continue
    }
    const next = argv[index + 1]
    if (!next || next.startsWith('--')) throw new Error(`--${key} requires a value`)
    options[key] = argv[++index]
  }
  const root = options.root
  if (typeof root !== 'string' || root === '') throw new Error('--root is required')
  const include = csv(options.include)
  if (include.length === 0) throw new Error('--include must list at least one manual')
  for (const item of include) {
    if (!/^[a-z0-9][a-z0-9-]*$/u.test(item)) throw new Error(`Invalid --include entry: ${item}`)
  }
  return {
    root,
    apply: options.apply === true,
    include,
    json: options.json === true,
  }
}

async function listMarkdownFiles(directory: string): Promise<string[]> {
  if (!existsSync(directory)) return []
  const entries = await readdir(directory, { withFileTypes: true })
  const files: string[] = []
  for (const entry of entries.sort((left, right) => left.name.localeCompare(right.name, 'en'))) {
    const target = join(directory, entry.name)
    if (entry.isDirectory()) files.push(...await listMarkdownFiles(target))
    else if (entry.isFile() && /\.mdx?$/u.test(entry.name)) files.push(target)
  }
  return files
}

export function backfillCodeRulesInMarkdown(markdown: string): {
  transformed: string
  appliedRuleIds: string[]
} {
  const applied = new Set<string>()
  const transformed = transformFencedCodeBlocks(markdown, body => {
    const result = applyZhCnCodeRules(body, { providers: false, endpointTokens: false })
    for (const id of result.appliedRuleIds) applied.add(id)
    return result.transformed
  })
  return { transformed, appliedRuleIds: [...applied].sort() }
}

async function writeAtomic(path: string, contents: string): Promise<void> {
  const temporary = `${path}.backfill-${process.pid}-${randomUUID()}.tmp`
  // The assembled publication copies the stage tree with the staged file mode,
  // so a rewritten page must keep the mode it had instead of the temp file's.
  const mode = await stat(path).then(info => info.mode & 0o777, () => 0o644)
  const handle = await open(temporary, 'wx', 0o600)
  try {
    await handle.writeFile(contents, 'utf8')
    await handle.chmod(mode)
    await handle.close()
    await rename(temporary, path)
  } catch (error) {
    await handle.close().catch(() => undefined)
    await unlink(temporary).catch(() => undefined)
    throw error
  }
}

export async function backfillCodeRules(
  root: string,
  include: readonly string[],
  apply: boolean,
): Promise<BackfillReport> {
  const absoluteRoot = resolve(root)
  if (!existsSync(absoluteRoot)) throw new Error(`Backfill root does not exist: ${root}`)
  if ((await lstat(absoluteRoot)).isSymbolicLink()) throw new Error(`Backfill root must not be a symlink: ${root}`)
  if (include.length === 0) throw new Error('backfillCodeRules requires at least one manual')
  for (const manual of include) {
    if (!/^[a-z0-9][a-z0-9-]*$/u.test(manual)) throw new Error(`Invalid manual: ${manual}`)
  }
  const files: BackfillFileResult[] = []
  let scanned = 0
  for (const manual of include) {
    const manualRoot = join(absoluteRoot, manual)
    if (existsSync(manualRoot) && (await lstat(manualRoot)).isSymbolicLink()) {
      throw new Error(`Backfill manual root must not be a symlink: ${manual}`)
    }
    for (const file of await listMarkdownFiles(manualRoot)) {
      scanned += 1
      const contents = await readFile(file, 'utf8')
      const result = backfillCodeRulesInMarkdown(contents)
      const changed = result.transformed !== contents
      if (changed && apply) await writeAtomic(file, result.transformed)
      files.push({
        path: relative(absoluteRoot, file).split('\\').join('/'),
        changed,
        appliedRuleIds: result.appliedRuleIds,
      })
    }
  }
  return {
    root: absoluteRoot,
    apply,
    include,
    scanned,
    changed: files.filter(item => item.changed).length,
    files,
  }
}

export function renderBackfillReport(report: BackfillReport): string {
  const changed = report.files.filter(item => item.changed)
  const lines = [
    `Scanned ${report.scanned} Markdown files under ${report.root} (${report.include.join(', ')})`,
    report.apply
      ? `Rewrote ${report.changed} file(s).`
      : `Dry run: ${report.changed} file(s) would change. Re-run with --apply to write.`,
  ]
  if (changed.length > 0) {
    const counts = new Map<string, number>()
    for (const file of changed) {
      for (const id of file.appliedRuleIds) counts.set(id, (counts.get(id) ?? 0) + 1)
    }
    lines.push(`Rules: ${[...counts.entries()].sort().map(([id, count]) => `${id}×${count}`).join(', ')}`)
    for (const file of changed.slice(0, 50)) lines.push(`  ${file.path}`)
    if (changed.length > 50) lines.push(`  … ${changed.length - 50} more`)
  }
  return `${lines.join('\n')}\n`
}
