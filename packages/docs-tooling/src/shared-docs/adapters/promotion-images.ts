import type { SharedReceipt } from '../core/handoff/source-state'
import { imageAddress, imageDigest } from '../core/links'

// Only the public, content-addressed English image store can supply replay bytes.
// Neither upstream Markdown nor receipt URLs select a network destination.
const origin = 'https://zdoc-images.s3.us-west-2.amazonaws.com'
const maxObjectBytes = 32 * 1024 * 1024
const maxCacheBytes = 256 * 1024 * 1024

async function readObject(key: string, digest: string, limit: number): Promise<Uint8Array> {
  const response = await fetch(`${origin}/${key}`, {
    redirect: 'error', credentials: 'omit', signal: AbortSignal.timeout(60_000),
    headers: { 'Accept-Encoding': 'identity' },
  })
  const body = response.body
  const size = response.headers.get('content-length')
  if (response.status !== 200 || !body || response.redirected
    || (response.headers.get('content-encoding') ?? 'identity') !== 'identity'
    || (size !== null && (!/^\d+$/.test(size) || Number(size) > limit))) {
    await body?.cancel()
    throw new Error(`Invalid response for published image ${key} (HTTP ${response.status})`)
  }
  const reader = body.getReader()
  const chunks: Uint8Array[] = []
  let length = 0
  try {
    for (;;) {
      const part = await reader.read()
      if (part.done) break
      length += part.value.byteLength
      if (length > limit) throw new Error(`Published image exceeds replay byte limit: ${key}`)
      chunks.push(part.value)
    }
  } finally {
    await reader.cancel().catch(() => undefined)
    reader.releaseLock()
  }
  const bytes = Buffer.concat(chunks, length)
  if (!length || (size !== null && Number(size) !== length) || imageDigest(bytes) !== digest) {
    throw new Error(`Published image digest or length mismatch: ${key}`)
  }
  return bytes
}

/** Scope the cache to one authenticated UAT observation. Prepare verifies the store independently. */
export function createPromotionImageLoader() {
  const cache = new Map<string, Uint8Array>()
  let remaining = maxCacheBytes
  return async (inputs: Pick<SharedReceipt['inputs'], 'images' | 'fetch'>): Promise<ReadonlyMap<string, Uint8Array>> => {
    const accepted = new Map<string, Uint8Array>()
    for (const { source, sha256, object } of inputs.images) {
      if (!/^https?:\/\//i.test(source)) continue // Relative images are read at the pinned Git commit.
      if (inputs.fetch.image_base_url !== origin || !/^shared\/[a-f0-9]{64}\.[a-z0-9]+$/.test(object)
        || object !== imageAddress(source, sha256)) throw new Error('Untrusted published image address')
      let bytes = cache.get(object)
      if (!bytes) {
        bytes = await readObject(object, sha256, Math.min(maxObjectBytes, remaining))
        remaining -= bytes.byteLength
        cache.set(object, bytes)
      }
      accepted.set(source, bytes)
    }
    return accepted
  }
}
