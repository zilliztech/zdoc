import { createHash } from 'node:crypto'
import { Socket } from 'node:net'
import type { Readable, Writable } from 'node:stream'
import { parseStrictJson } from '../../core/updates/canonical'
import { retainedMetadata, type ReadonlyGitHub } from './github'
import { coordinatorBodyReader, LifecycleHttpError, metadataLimit } from './guides-lifecycle-transport'
import { gitCandidate, gitPublicationWindow } from './git-publication-binding'
import { isGitRun, latestGuidesRun, guidesScanWindow, successfulJob } from './guides-run-metadata'
import { BATCH_METADATA_READ_LIMIT } from './batch-collection-contract'

const requestBytes = 33
const replyHeaderBytes = 5

function requestFrame(sequence: number, path: string) {
  if (sequence > BATCH_METADATA_READ_LIMIT) throw new Error('Guides metadata request limit exceeded')
  return Buffer.concat([Buffer.from([sequence]), createHash('sha256').update(path).digest()])
}

/** Read one bounded frame across any number of pipe chunks. A peer cannot select an allocation size. */
function framedReader(input: Readable) {
  const chunks = input[Symbol.asyncIterator]()
  let rest = Buffer.alloc(0)
  return async (count: number) => {
    if (count < 1 || count > metadataLimit) throw new Error('Invalid Guides metadata frame size')
    const result = Buffer.allocUnsafe(count)
    let offset = 0
    while (offset < count) {
      if (!rest.length) {
        const chunk = await chunks.next()
        if (chunk.done) throw new Error('Guides metadata channel closed')
        rest = chunk.value
      }
      const length = Math.min(count - offset, rest.length)
      rest.copy(result, offset, 0, length)
      rest = rest.subarray(length)
      offset += length
    }
    return result
  }
}

function write(pipe: Writable, data: Uint8Array): Promise<void> {
  return new Promise((resolve, reject) => pipe.write(data, error => error ? reject(error) : resolve()))
}

/** Launched only by the measured worker entry, using inherited descriptors and no named rendezvous. */
export function openWorkerMetadataReader() {
  const requests = new Socket({fd: 4, readable: false, writable: true})
  const replies = new Socket({fd: 5, readable: true, writable: false})
  const read = framedReader(replies)
  requests.on('error', () => replies.destroy())
  replies.on('error', () => requests.destroy())
  let sequence = 0
  return {
    async get(path: string) {
      const id = ++sequence
      await write(requests, requestFrame(id, path))
      const header = await read(replyHeaderBytes)
      if (header[0] === (id | 0x80)) {
        const status = header.readUInt32BE(1)
        if (status >= 100 && status <= 599) throw new LifecycleHttpError(status)
        throw new Error('Guides metadata read failed')
      }
      if (header[0] !== id) throw new Error('Unexpected Guides metadata response sequence')
      return parseStrictJson(await read(header.readUInt32BE(1)))
    },
    close() { requests.destroy(); replies.destroy() },
  }
}

/** The parent derives every endpoint from the selected run and fresh responses. The child sends
 * only its sequence and expected path digest. It still authenticates all returned metadata itself. */
export async function serveGuidesMetadata(requests: Readable, replies: Writable, runId: number, token: string, signal: AbortSignal, expectedDev?: string) {
  return serveFixedMetadata(requests, replies, runId, coordinatorBodyReader(token, signal), signal, expectedDev)
}
async function serveFixedMetadata(requests: Readable, replies: Writable, runId: number, fetchBody: (path: string, maximum: number, milliseconds: number) => Promise<Uint8Array>, signal: AbortSignal, expectedDev?: string) {
  const read = framedReader(requests)
  let sequence = 0
  const api: ReadonlyGitHub = {
    async get(path) {
      const expected = requestFrame(++sequence, path)
      const received = await read(requestBytes)
      if (!received.equals(expected)) throw new Error('Unexpected Guides metadata operation')
      signal.throwIfAborted()
      const header = Buffer.alloc(replyHeaderBytes)
      let bytes: Uint8Array, value: unknown
      try {
        bytes = await fetchBody(path, metadataLimit, 30_000)
        value = parseStrictJson(bytes)
      } catch (error) {
        // Only a bounded status code is visible to the child, never a response body or headers.
        header[0] = sequence | 0x80
        header.writeUInt32BE(error instanceof LifecycleHttpError ? error.status : 0, 1)
        await write(replies, header)
        throw error
      }
      header[0] = sequence
      header.writeUInt32BE(bytes.length, 1)
      await write(replies, header)
      await write(replies, bytes)
      return value
    },
    async zip() { throw new Error('Guides metadata channel does not serve archives') },
  }
  // Only supply the fixed metadata sequence. A worker still needs the staged
  // ZIP and its own authenticated Git diff before it may skip this publication.
  api.nonEnglish = async row => { await gitCandidate(api, row); return true }
  const facts = await retainedMetadata(api, runId), {run, jobs} = facts
  const scan = isGitRun(run) ? gitPublicationWindow(facts).scan : guidesScanWindow(successfulJob(jobs, 'produce_guides_sources / fetch', run))
  if (scan && await latestGuidesRun(api, run, scan.start)) {
    const tip = await api.get('repos/zilliztech/zdoc/branches/dev') as Record<string, any> | null
    const tipSha = tip && typeof tip === 'object' && !Array.isArray(tip) && tip.name === 'dev' &&
      typeof tip.commit?.sha === 'string' && /^[0-9a-f]{40}$/.test(tip.commit.sha) ? tip.commit.sha : null
    if (expectedDev && tipSha && tipSha !== expectedDev) {
      try {
        await api.get(`repos/zilliztech/zdoc/compare/${expectedDev}...${tipSha}?per_page=100`)
      } catch (error) {
        if (error instanceof LifecycleHttpError && (error.status === 404 || error.status === 422)) return
        throw error
      }
    }
  }
}

export interface ReplayMetadataRow {path: string; bytes: number; sha256: string; base64: string}
/** Closed raw replay data, never observations or callbacks. The caller's fixed
 * algorithm still derives every endpoint and checks the parsed response. */
export function replayMetadataReader(input: readonly ReplayMetadataRow[], mode: 'single' | 'final' = 'single') {
  if (input.length > (mode === 'final' ? 2 : 1) * BATCH_METADATA_READ_LIMIT) throw Error('BATCH_REPLAY_METADATA_INVALID')
  const rows = structuredClone(input)
  let offset = 0
  return {
    async read(path: string, maximum = metadataLimit) {
      const row = rows[offset++]
      if (!row || Object.keys(row).sort().join(',') !== 'base64,bytes,path,sha256' || row.path !== path ||
        !Number.isSafeInteger(row.bytes) || row.bytes < 1 || row.bytes > Math.min(maximum, metadataLimit) ||
        !/^[a-f0-9]{64}$/.test(row.sha256) || row.base64.length !== 4 * Math.ceil(row.bytes / 3)) throw Error('BATCH_REPLAY_METADATA_INVALID')
      const bytes = Buffer.from(row.base64, 'base64')
      if (bytes.length !== row.bytes || bytes.toString('base64') !== row.base64 || createHash('sha256').update(bytes).digest('hex') !== row.sha256) throw Error('BATCH_REPLAY_METADATA_INVALID')
      return bytes
    },
    finish() {if (offset !== rows.length) throw Error('BATCH_REPLAY_METADATA_INVALID')},
  }
}
export async function serveReplayGuidesMetadata(requests: Readable, replies: Writable, runId: number, rows: readonly ReplayMetadataRow[], signal: AbortSignal, expectedDev?: string) {
  const reader = replayMetadataReader(rows)
  await serveFixedMetadata(requests, replies, runId, reader.read, signal, expectedDev)
  reader.finish()
}
