// @vitest-environment node
import { createHash } from 'node:crypto'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import type { OssLikeClient } from '../../cloud-docs/adapters/image-uploader.ts'
import { validateMarkdownImages } from '../../cloud-docs/core/images.ts'
import { loadLocalizedContractSupport } from '../adapters/contract.ts'
import {
  createS3ToOssImageMirror,
  hasAliyunOssCredentials,
  resolveZhCnOssBaseUrl,
} from '../adapters/image-mirror.ts'
import { FakeDraftLlmProvider } from '../adapters/llm.ts'
import { executeDraftEngine, type VerifiedEnSnapshot } from '../core/draft.ts'
import { computeChannelDigests } from '../core/sections.ts'
import { stripEnShell } from '../core/strip-en.ts'
import { sha256Hex } from '../core/types.ts'

const repoRoot = path.resolve(import.meta.dirname, '../../../../..')

function createMemoryOssClient(): {
  client: OssLikeClient
  stored: Map<string, Buffer>
  putCalls: string[]
} {
  const stored = new Map<string, Buffer>()
  const putCalls: string[] = []
  const client: OssLikeClient = {
    async get(key: string) {
      const buf = stored.get(key)
      if (!buf) {
        const err = Object.assign(new Error(`NoSuchKey: ${key}`), { status: 404, code: 'NoSuchKey' })
        throw err
      }
      return { content: buf }
    },
    async put(key: string, file: Buffer | Uint8Array) {
      putCalls.push(key)
      stored.set(key, Buffer.from(file))
      return { name: key }
    },
  }
  return { client, stored, putCalls }
}

function makeEnSnapshot(rawMdx: string, sharedPage = 'ngram-index-type', devCommit = '1'.repeat(40)): VerifiedEnSnapshot {
  const stripped = stripEnShell(rawMdx)
  if ('errors' in stripped) throw new Error(`stripEnShell failed: ${stripped.errors[0].message}`)
  return {
    rawMdx,
    stripped,
    provenance: {
      manual: 'guides',
      sharedPage,
      devCommit,
      enPath: `content/en/guides/${sharedPage}/${sharedPage}.md`,
      manifestPath: `generated/en/manifests/shared-pages/guides/${sharedPage}.json`,
      fileSha256: sha256Hex(rawMdx),
      channels: computeChannelDigests(stripped.body),
      receiptChannel: null,
      provenanceMode: 'file-direct',
      verified: true,
      verificationErrors: [],
    },
  }
}

describe('localized-docs adapters/image-mirror', () => {
  it('resolves zh-CN OSS base URL with ZH_CN_IMAGE_BED_URL > OSS_BUCKET+OSS_ENDPOINT > OSS_BUCKET+OSS_REGION precedence', () => {
    expect(
      resolveZhCnOssBaseUrl({
        ZH_CN_IMAGE_BED_URL: 'https://zdoc-images.zilliz.com.cn/',
        OSS_BUCKET: 'zdoc-images',
        OSS_REGION: 'oss-cn-hangzhou',
        OSS_ENDPOINT: 'https://oss-cn-hangzhou.aliyuncs.com',
      }),
    ).toBe('https://zdoc-images.zilliz.com.cn')

    expect(
      resolveZhCnOssBaseUrl({
        OSS_BUCKET: 'zdoc-images',
        OSS_REGION: 'oss-cn-hangzhou',
        OSS_ENDPOINT: 'https://oss-cn-hangzhou.aliyuncs.com',
      }),
    ).toBe('https://zdoc-images.oss-cn-hangzhou.aliyuncs.com')

    expect(
      resolveZhCnOssBaseUrl({
        OSS_BUCKET: 'zdoc-images',
        OSS_REGION: 'oss-cn-hangzhou',
      }),
    ).toBe('https://zdoc-images.oss-cn-hangzhou.aliyuncs.com')

    expect(resolveZhCnOssBaseUrl({})).toBeUndefined()
    expect(
      hasAliyunOssCredentials({
        OSS_ACCESS_KEY_ID: 'id',
        OSS_ACCESS_KEY_SECRET: 'secret',
        OSS_REGION: 'oss-cn-hangzhou',
        OSS_BUCKET: 'zdoc-images',
        OSS_ENDPOINT: 'https://oss-cn-hangzhou.aliyuncs.com',
      }),
    ).toBe(true)
    expect(hasAliyunOssCredentials({ OSS_ACCESS_KEY_ID: 'id' })).toBe(false)
  })

  it('returns markdown untouched with zero network or OSS calls when no Amazon S3 image URLs are present', async () => {
    let fetchCount = 0
    const mirror = createS3ToOssImageMirror({
      env: {},
      fetchImpl: (async () => {
        fetchCount += 1
        throw new Error('should not fetch')
      }) as unknown as typeof fetch,
    })

    const md = '# 标题\n\n![现有图片](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/existing.png)\n'
    const res = await mirror.mirrorMarkdownImages(md)
    expect(res.markdown).toBe(md)
    expect(res.mirrored).toEqual([])
    expect(fetchCount).toBe(0)
  })

  it('mirrors S3 images to Aliyun OSS, rewrites Markdown/HTML/JSX refs, caches duplicates, and preserves code blocks', async () => {
    const pngBytes = Buffer.from('fake-png-bytes-for-ngram-diagram')
    const sha = createHash('sha256').update(pngBytes).digest('hex')
    const s3Url = `https://zdoc-images.s3.us-west-2.amazonaws.com/shared/${sha}.png`
    const oss = createMemoryOssClient()
    let fetchCalls = 0

    const mirror = createS3ToOssImageMirror({
      env: {
        OSS_BUCKET: 'zdoc-images',
        OSS_REGION: 'oss-cn-hangzhou',
        OSS_ENDPOINT: 'https://oss-cn-hangzhou.aliyuncs.com',
      },
      ossClient: oss.client,
      fetchImpl: (async (url: string | URL | Request) => {
        fetchCalls += 1
        expect(String(url)).toBe(s3Url)
        return new Response(pngBytes, {
          status: 200,
          headers: { 'content-type': 'image/png' },
        })
      }) as unknown as typeof fetch,
    })

    const md = [
      '# NGRAM 索引',
      '',
      `![NGRAM 原理图](${s3Url})`,
      '',
      `<img src="${s3Url}" alt="diagram" />`,
      '',
      `<img src={"${s3Url}"} />`,
      '',
      '```markdown',
      `![代码示例中的 S3 URL 不应被替换](${s3Url})`,
      '```',
      '',
    ].join('\n')

    const res = await mirror.mirrorMarkdownImages(md)
    const expectedOssUrl = `https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/shared/${sha}.png`

    expect(fetchCalls).toBe(1)
    expect(oss.putCalls).toEqual([`shared/${sha}.png`])
    expect(res.mirrored).toEqual([
      {
        sourceUrl: s3Url,
        targetUrl: expectedOssUrl,
        key: `shared/${sha}.png`,
        sha256: sha,
        uploaded: true,
      },
    ])
    expect(res.markdown).toContain(`![NGRAM 原理图](${expectedOssUrl})`)
    expect(res.markdown).toContain(`<img src="${expectedOssUrl}" alt="diagram" />`)
    expect(res.markdown).toContain(`<img src={"${expectedOssUrl}"} />`)
    expect(res.markdown).toContain(`![代码示例中的 S3 URL 不应被替换](${s3Url})`)

    const imgCheck = validateMarkdownImages(res.markdown, {
      site: 'zh-CN',
      allowedOrigins: ['https://zdoc-images.oss-cn-hangzhou.aliyuncs.com'],
    })
    expect(imgCheck.errors).toEqual([])
    expect(imgCheck.urls).toEqual([expectedOssUrl])
  })

  it('supports dry-run deterministic S3-to-OSS rewrite without network or OSS writes', async () => {
    const sha = 'a'.repeat(64)
    const s3Url = `https://zdoc-images.s3.us-west-2.amazonaws.com/shared/${sha}.png`
    let fetched = false

    const mirror = createS3ToOssImageMirror({
      dryRun: true,
      env: {
        OSS_BUCKET: 'zdoc-images',
        OSS_REGION: 'oss-cn-hangzhou',
      },
      fetchImpl: (async () => {
        fetched = true
        throw new Error('dry-run must not fetch')
      }) as unknown as typeof fetch,
    })

    const res = await mirror.mirrorMarkdownImages(`# 预览\n\n![图](${s3Url})\n`)
    expect(fetched).toBe(false)
    expect(res.mirrored[0]?.uploaded).toBe(false)
    expect(res.markdown).toContain(`https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/shared/${sha}.png`)
  })

  it('integrates with executeDraftEngine so mirrored OSS URLs are hashed into .baseline.json and failures fail closed', async () => {
    const contractSupport = loadLocalizedContractSupport({ repositoryRoot: repoRoot })
    const pngBytes = Buffer.from('rtree-diagram-bytes')
    const sha = createHash('sha256').update(pngBytes).digest('hex')
    const s3Url = `https://zdoc-images.s3.us-west-2.amazonaws.com/shared/${sha}.png`
    const enRaw = [
      '---',
      'title: "RTREE Index"',
      '---',
      '',
      '# RTREE Index',
      '',
      '## How it works{#how-it-works}',
      '',
      `The diagram illustrates RTREE indexing. ![RTREE diagram](${s3Url})`,
      '',
    ].join('\n')

    const newEn = makeEnSnapshot(enRaw, 'rtree-index-type', '2'.repeat(40))
    const oss = createMemoryOssClient()
    const mirror = createS3ToOssImageMirror({
      env: {
        OSS_BUCKET: 'zdoc-images',
        OSS_REGION: 'oss-cn-hangzhou',
        OSS_ENDPOINT: 'https://oss-cn-hangzhou.aliyuncs.com',
      },
      ossClient: oss.client,
      fetchImpl: (async () =>
        new Response(pngBytes, { status: 200, headers: { 'content-type': 'image/png' } })) as unknown as typeof fetch,
    })

    const drafted = await executeDraftEngine({
      pageId: 'rtree-index-type',
      pageConfig: {
        schema_version: 1,
        mode: 'incremental',
        en_source: { manual: 'guides', shared_page: 'rtree-index-type' },
        publish: [{ manual: 'guides', path: 'tutorials/rtree-index-type' }],
      },
      curZh: {
        hasSourceMd: false,
        hasBaselineJson: false,
        lifecycleState: 'pending-initial-translation',
      },
      newEn,
      baseEn: null,
      llmProvider: new FakeDraftLlmProvider({
        responder: unit =>
          unit.maskedEnText.replace('The diagram illustrates RTREE indexing.', '下图展示了 RTREE 索引原理。'),
      }),
      contractSupport,
      imageMirror: mirror,
    })

    expect(drafted.status).toBe('drafted')
    if (drafted.status !== 'drafted') return
    const expectedOssUrl = `https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/shared/${sha}.png`
    expect(drafted.candidateSourceMd).toContain(expectedOssUrl)
    expect(drafted.candidateSourceMd).not.toContain('amazonaws.com')
    expect(drafted.updatedBaseline.zh_reviewed.source_sha256).toBe(sha256Hex(drafted.candidateSourceMd))

    // Fail-closed when mirroring fails (e.g., missing OSS credentials in live mode)
    const failingMirror = createS3ToOssImageMirror({
      dryRun: false,
      env: {},
    })
    const blocked = await executeDraftEngine({
      pageId: 'rtree-index-type',
      pageConfig: {
        schema_version: 1,
        mode: 'incremental',
        en_source: { manual: 'guides', shared_page: 'rtree-index-type' },
        publish: [{ manual: 'guides', path: 'tutorials/rtree-index-type' }],
      },
      curZh: {
        hasSourceMd: false,
        hasBaselineJson: false,
        lifecycleState: 'pending-initial-translation',
      },
      newEn,
      baseEn: null,
      llmProvider: new FakeDraftLlmProvider({
        responder: unit =>
          unit.maskedEnText.replace('The diagram illustrates RTREE indexing.', '下图展示了 RTREE 索引原理。'),
      }),
      contractSupport,
      imageMirror: failingMirror,
    })
    expect(blocked.status).toBe('blocked')
    if (blocked.status === 'blocked') {
      expect(blocked.reason).toBe('image-mirror-failed')
      expect(blocked.diagnostics[0]?.code).toBe('ZH_CN_IMAGE_MIRROR_FAILED')
    }
  })
})
