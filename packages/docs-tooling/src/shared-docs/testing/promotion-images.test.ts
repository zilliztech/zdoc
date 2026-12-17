// @vitest-environment node
import { afterEach, expect, it, vi } from 'vitest'
import { createPromotionImageLoader } from '../adapters/promotion-images'
import { imageDigest } from '../core/links'

const bytes = new Uint8Array([1, 2, 3, 4])
const sha256 = imageDigest(bytes)
const object = `shared/${sha256}.png`
const source = 'https://upstream.example.invalid/diagram.png'
const base = 'https://zdoc-images.s3.us-west-2.amazonaws.com'
const inputs = {
  images: [{ source, sha256, object }],
  fetch: { image_base_url: base, navigation: 'unused' },
}

afterEach(() => { vi.unstubAllGlobals() })

it('restricts the network target to the reviewed origin and the exact content-addressed key', async () => {
  const request = vi.fn()
  vi.stubGlobal('fetch', request)
  const load = createPromotionImageLoader()
  await expect(load({ ...inputs, fetch: { ...inputs.fetch, image_base_url: 'https://other.example.invalid' } }))
    .rejects.toThrow(/Untrusted/)
  for (const key of [source, `${object}?tag=123`, `shared/${'a'.repeat(64)}.png`, `shared/${sha256}.jpg`]) {
    await expect(load({ ...inputs, images: [{ source, sha256, object: key }] })).rejects.toThrow(/Untrusted/)
  }
  await expect(load({ ...inputs, images: [{ source: './local.png', sha256, object }] })).resolves.toEqual(new Map())
  expect(request).not.toHaveBeenCalled()
})

it('does not reuse stale responses, redirects, unbounded bodies, or mismatched digests', async () => {
  const request = vi.fn()
  vi.stubGlobal('fetch', request)
  const load = createPromotionImageLoader()
  for (const response of [
    new Response(null, { status: 302, headers: { location: source } }),
    new Response(bytes, { headers: { 'Content-Length': String(32 * 1024 * 1024 + 1) } }),
    new Response(bytes, { headers: { 'Content-Length': '5' } }),
    new Response(bytes, { headers: { 'Content-Encoding': 'gzip' } }),
    new Response('bad image'),
  ]) {
    request.mockResolvedValueOnce(response)
    await expect(load(inputs)).rejects.toThrow(/published image/i)
  }
  const chunk = new Uint8Array(1024 * 1024)
  const cancel = vi.fn()
  request.mockResolvedValueOnce(new Response(new ReadableStream({
    pull(controller) { controller.enqueue(chunk) },
    cancel,
  })))
  await expect(load(inputs)).rejects.toThrow(/byte limit/)
  expect(cancel).toHaveBeenCalledOnce()
  request.mockResolvedValueOnce(new Response(bytes))
  expect((await load(inputs)).get(source)).toEqual(Buffer.from(bytes))
  expect(request).toHaveBeenLastCalledWith(`${base}/${object}`, expect.objectContaining({
    signal: expect.any(AbortSignal), credentials: 'omit', redirect: 'error',
  }))
})
