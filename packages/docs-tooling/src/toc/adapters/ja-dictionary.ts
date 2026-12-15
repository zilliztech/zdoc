import { lstat, readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { assertNoSymlinkedComponents } from './fs-reader.ts'

export const DEFAULT_JA_SIDEBAR_LABELS_PATH = 'config/translation/ja-JP-sidebar-labels.json'

export async function loadJaSidebarLabelsDictionary(
  filePath: string,
): Promise<Record<string, string>> {
  const resolved = resolve(filePath)
  const state = await assertNoSymlinkedComponents(resolved, 'ja-JP sidebar labels dictionary')
  if (state === 'absent') {
    throw new Error(`ja-JP sidebar labels dictionary not found: ${resolved}`)
  }
  const stat = await lstat(resolved)
  if (stat.isSymbolicLink()) {
    throw new Error(`ja-JP sidebar labels dictionary must not be a symbolic link: ${resolved}`)
  }
  if (!stat.isFile()) {
    throw new Error(`ja-JP sidebar labels dictionary must be a regular file: ${resolved}`)
  }

  const raw = await readFile(resolved, 'utf8')
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch (error) {
    throw new Error(
      `Malformed JSON in ja-JP sidebar labels dictionary (${resolved}): ${error instanceof Error ? error.message : String(error)}`,
    )
  }

  if (
    !parsed ||
    typeof parsed !== 'object' ||
    Array.isArray(parsed) ||
    !(parsed as { labels?: unknown }).labels ||
    typeof (parsed as { labels?: unknown }).labels !== 'object' ||
    Array.isArray((parsed as { labels?: unknown }).labels)
  ) {
    throw new Error(`ja-JP sidebar labels dictionary must define a "labels" object: ${resolved}`)
  }

  const rawLabels = (parsed as { labels: Record<string, unknown> }).labels
  const labels: Record<string, string> = {}
  for (const [key, value] of Object.entries(rawLabels)) {
    if (typeof value !== 'string') {
      throw new Error(`ja-JP sidebar label for key "${key}" must be a string`)
    }
    labels[key] = value
  }
  return labels
}
