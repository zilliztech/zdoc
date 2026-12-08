import type { CloudDocsError } from '../core/types.ts'
import { cloudError } from '../core/types.ts'

export type FetchLike = (
  input: string | URL,
  init?: RequestInit,
) => Promise<{
  ok: boolean
  status: number
  headers: { get(name: string): string | null }
}>

export interface ReachabilityOptions {
  fetchImpl?: FetchLike
  concurrency?: number
  timeoutMs?: number
}

export interface ReachabilityResult {
  ok: boolean
  checked: string[]
  errors: CloudDocsError[]
}

const DEFAULT_CONCURRENCY = 8
const DEFAULT_TIMEOUT_MS = 15_000

async function forEachConcurrent<T>(
  items: readonly T[],
  concurrency: number,
  worker: (item: T) => Promise<void>,
): Promise<void> {
  if (!items.length) return
  let cursor = 0
  const limit = Math.max(1, Math.min(concurrency, items.length))
  await Promise.all(
    Array.from({ length: limit }, async () => {
      while (cursor < items.length) {
        const index = cursor
        cursor += 1
        await worker(items[index])
      }
    }),
  )
}

export async function verifyImageUrlsReachable(
  urls: readonly string[],
  fetchImplOrOptions: FetchLike | ReachabilityOptions = {},
): Promise<ReachabilityResult> {
  const options: ReachabilityOptions =
    typeof fetchImplOrOptions === 'function' ? { fetchImpl: fetchImplOrOptions } : fetchImplOrOptions
  const fetchImpl = options.fetchImpl ?? (globalThis.fetch as unknown as FetchLike)
  const concurrency = options.concurrency ?? DEFAULT_CONCURRENCY
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS

  const uniqueUrls = [...new Set(urls.map(u => u.trim()).filter(Boolean))].sort()
  const errors: CloudDocsError[] = []

  await forEachConcurrent(uniqueUrls, concurrency, async url => {
    try {
      const response = await fetchImpl(url, {
        method: 'HEAD',
        redirect: 'follow',
        signal: AbortSignal.timeout(timeoutMs),
      })
      if (response.status !== 200) {
        errors.push(
          cloudError(
            'CLOUD_IMAGE_UNREACHABLE',
            `Image URL HEAD check returned status ${response.status} (expected 200 OK): ${url}`,
            {},
            undefined,
            { url, status: response.status },
          ),
        )
        return
      }
      const contentType = (response.headers.get('content-type') ?? '').trim()
      if (!/^image\//i.test(contentType)) {
        errors.push(
          cloudError(
            'CLOUD_IMAGE_UNREACHABLE',
            `Image URL HEAD check returned non-image Content-Type "${contentType || '(missing)'}": ${url}`,
            {},
            undefined,
            { url, status: response.status, contentType },
          ),
        )
      }
    } catch (error) {
      errors.push(
        cloudError(
          'CLOUD_IMAGE_UNREACHABLE',
          `Image URL HEAD check failed for ${url}: ${error instanceof Error ? error.message : String(error)}`,
          {},
          undefined,
          { url },
        ),
      )
    }
  })

  errors.sort((a, b) => a.message.localeCompare(b.message))
  return { ok: errors.length === 0, checked: uniqueUrls, errors }
}
