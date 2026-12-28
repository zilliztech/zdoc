import { closeSync, constants, fstatSync, openSync, readSync } from 'node:fs'
import * as z from 'zod'
import { FEATURE_ID } from '../features/schema.ts'
import { decode, pinned } from './git-reader.ts'
import { isReservedCommand } from './ownership.ts'

const candidate = z.strictObject({
  id: z.string().max(250).regex(FEATURE_ID).refine(id => !isReservedCommand(id)),
  file: z.string(),
  number: z.int().positive(),
  draft: z.boolean(),
  head: z.string().regex(pinned),
}).refine(({ id, file }) => file === `releases/features/${id}.yaml` || file === `config/promotion/groups/${id}.yaml`)
const scan = z.strictObject({ complete: z.boolean(), candidates: z.array(candidate) })

// The workflow creates a private regular file for one 20-minute job.
function snapshot(path: string) {
  const fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK)
  try {
    const stat = fstatSync(fd)
    const age = Date.now() - stat.mtimeMs
    if (!stat.isFile() || stat.size > 1024 * 1024 || age < -1000 || age > 20 * 60_000) return
    const data = Buffer.alloc(stat.size + 1)
    if (readSync(fd, data) !== stat.size) return
    const value = JSON.parse(decode(data.subarray(0, stat.size)))
    // Reject oversized lists before the schema constructs per-item diagnostics.
    if (!Array.isArray(value?.candidates) || value.candidates.length > 1000) return
    return scan.parse(value)
  } finally {
    closeSync(fd)
  }
}

export function readOpenDefinitions(path?: string): z.infer<typeof scan> {
  const unavailable = { complete: false, candidates: [] }
  if (typeof path !== 'string' || !path) return unavailable
  try {
    const result = snapshot(path)
    if (!result) return unavailable
    const pulls = new Map<number, z.infer<typeof candidate>>()
    const unique = new Map<string, z.infer<typeof candidate>>()
    for (const item of result.candidates) {
      const prior = pulls.get(item.number)
      if (prior && (prior.head !== item.head || prior.draft !== item.draft)) return unavailable
      pulls.set(item.number, item)
      unique.set(`${item.number}:${item.file}`, item)
    }
    return { complete: result.complete, candidates: [...unique.values()].sort((a, b) =>
      a.id.localeCompare(b.id, 'en') || a.number - b.number || a.file.localeCompare(b.file, 'en')) }
  } catch {
    return unavailable
  }
}
