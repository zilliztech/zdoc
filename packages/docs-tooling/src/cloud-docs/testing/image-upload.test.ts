// @vitest-environment node
import { createHash } from 'node:crypto'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  AliyunOssSharedImageUploader,
  MAX_UPLOAD_IMAGE_BYTES,
  uploadImageFiles,
  type OssLikeClient,
  type S3LikeClient,
} from '../adapters/image-uploader.ts'
import { runImageUpload } from '../commands/image-upload.ts'

function sha256(bytes: Uint8Array): string {
  return createHash('sha256').update(bytes).digest('hex')
}

function createFakeS3Client(initial = new Map<string, Uint8Array>()) {
  const objects = new Map<string, Uint8Array>(initial)
  const puts: string[] = []

  const client: S3LikeClient = {
    async send(command: unknown) {
      const cmd = command as { constructor?: { name?: string }; input?: { Key?: string; Body?: Uint8Array; IfNoneMatch?: string } }
      const name = cmd.constructor?.name
      const key = cmd.input?.Key ?? ''

      if (name === 'GetObjectCommand') {
        const stored = objects.get(key)
        if (!stored) {
          throw Object.assign(new Error('NoSuchKey'), { name: 'NoSuchKey', $metadata: { httpStatusCode: 404 } })
        }
        return {
          Body: {
            async transformToByteArray() {
              return stored
            },
          },
        }
      }

      if (name === 'PutObjectCommand') {
        expect(cmd.input?.IfNoneMatch).toBe('*')
        if (objects.has(key)) {
          throw Object.assign(new Error('PreconditionFailed'), {
            name: 'PreconditionFailed',
            $metadata: { httpStatusCode: 412 },
          })
        }
        const body = cmd.input?.Body ?? new Uint8Array()
        objects.set(key, new Uint8Array(body))
        puts.push(key)
        return {}
      }

      throw new Error(`Unexpected S3 command: ${name}`)
    },
  }

  return { client, objects, puts }
}

function createFakeOssClient(initial = new Map<string, Uint8Array>()) {
  const objects = new Map<string, Uint8Array>(initial)
  const puts: Array<{ key: string; headers?: Record<string, string> }> = []

  const client: OssLikeClient = {
    async get(key: string) {
      const stored = objects.get(key)
      if (!stored) {
        throw Object.assign(new Error('NoSuchKey'), { status: 404, code: 'NoSuchKey' })
      }
      return { content: Buffer.from(stored) }
    },
    async put(key: string, file: Buffer | Uint8Array, options?: { headers?: Record<string, string> }) {
      expect(options?.headers?.['x-oss-forbid-overwrite']).toBe('true')
      if (objects.has(key)) {
        throw Object.assign(new Error('FileAlreadyExists'), { status: 409, code: 'FileAlreadyExists' })
      }
      objects.set(key, new Uint8Array(file))
      puts.push({ key, headers: options?.headers })
      return { res: { status: 200 } }
    },
  }

  return { client, objects, puts }
}

describe('unified image uploader for en (S3) and zh-CN (Aliyun OSS)', () => {
  it('uploads new images and skips identical SHA-256 content on S3 (--site en)', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'cloud-upload-en-'))
    try {
      const bytes = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 1, 2, 3, 4])
      const digest = sha256(bytes)
      const imgPath = join(dir, 'diagram.png')
      writeFileSync(imgPath, bytes)

      const fakeS3 = createFakeS3Client()

      const first = await uploadImageFiles({
        files: [imgPath],
        site: 'en',
        baseUrl: 'https://assets.zilliz.com',
        bucket: 'test-bucket',
        s3Client: fakeS3.client,
      })
      expect(first).toEqual([
        {
          file: imgPath,
          sha256: digest,
          key: `shared/${digest}.png`,
          url: `https://assets.zilliz.com/shared/${digest}.png`,
          site: 'en',
          uploaded: true,
        },
      ])
      expect(fakeS3.puts).toEqual([`shared/${digest}.png`])

      // Second upload with identical bytes skips PutObject
      const second = await uploadImageFiles({
        files: [imgPath],
        site: 'en',
        baseUrl: 'https://assets.zilliz.com',
        bucket: 'test-bucket',
        s3Client: fakeS3.client,
      })
      expect(second[0].uploaded).toBe(false)
      expect(fakeS3.puts).toHaveLength(1)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('uploads new images, skips existing SHA-256, verifies 409 conflict readback, and rejects digest mismatch on Aliyun OSS (--site zh-CN)', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'cloud-upload-zh-'))
    try {
      const bytes = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 9, 8, 7, 6])
      const digest = sha256(bytes)
      const key = `shared/${digest}.jpg`
      const imgPath = join(dir, 'photo.jpg')
      writeFileSync(imgPath, bytes)

      const fakeOss = createFakeOssClient()
      const first = await uploadImageFiles({
        files: [imgPath],
        site: 'zh-CN',
        baseUrl: 'https://assets.zilliz.com.cn',
        ossClient: fakeOss.client,
      })
      expect(first).toEqual([
        {
          file: imgPath,
          sha256: digest,
          key,
          url: `https://assets.zilliz.com.cn/${key}`,
          site: 'zh-CN',
          uploaded: true,
        },
      ])

      // Identical digest already stored -> uploaded: false without put
      const second = await uploadImageFiles({
        files: [imgPath],
        site: 'zh-CN',
        baseUrl: 'https://assets.zilliz.com.cn',
        ossClient: fakeOss.client,
      })
      expect(second[0].uploaded).toBe(false)
      expect(fakeOss.puts).toHaveLength(1)

      // Simulated race: initial get returns 404, put throws 409 FileAlreadyExists, readback verifies matching digest
      let getCount = 0
      const raceClient: OssLikeClient = {
        async get() {
          getCount += 1
          if (getCount === 1) {
            throw Object.assign(new Error('NoSuchKey'), { status: 404, code: 'NoSuchKey' })
          }
          return { content: Buffer.from(bytes) }
        },
        async put() {
          throw Object.assign(new Error('FileAlreadyExists'), { status: 409, code: 'FileAlreadyExists' })
        },
      }
      const raceUploader = new AliyunOssSharedImageUploader({
        client: raceClient,
        baseUrl: 'https://assets.zilliz.com.cn',
      })
      const raceResult = await raceUploader.uploadDetailed({ group: 'guides', key, sha256: digest, bytes })
      expect(raceResult).toEqual({
        url: `https://assets.zilliz.com.cn/${key}`,
        uploaded: false,
      })

      // Digest mismatch on readback fails with PUBLISH_IMAGE_UPLOAD_FAILED
      const corruptClient: OssLikeClient = {
        async get() {
          return { content: Buffer.from([1, 2, 3, 4]) }
        },
        async put() {
          return {}
        },
      }
      const corruptUploader = new AliyunOssSharedImageUploader({
        client: corruptClient,
        baseUrl: 'https://assets.zilliz.com.cn',
      })
      await expect(
        corruptUploader.uploadDetailed({ group: 'guides', key, sha256: digest, bytes }),
      ).rejects.toMatchObject({ code: 'PUBLISH_IMAGE_UPLOAD_FAILED' })
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('rejects S3 base URLs for zh-CN, rejects oversized files (> 32 MiB), and supports --dry-run without network calls', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'cloud-upload-dry-'))
    try {
      const small = Uint8Array.from([1, 2, 3, 4])
      const smallPath = join(dir, 'small.webp')
      writeFileSync(smallPath, small)

      expect(
        () =>
          new AliyunOssSharedImageUploader({
            baseUrl: 'https://my-bucket.s3.us-west-2.amazonaws.com',
          }),
      ).toThrow(/Amazon S3/)

      const dryZh = await uploadImageFiles({
        files: [smallPath],
        site: 'zh-CN',
        dryRun: true,
      })
      expect(dryZh[0]).toMatchObject({
        site: 'zh-CN',
        uploaded: false,
        url: `https://zdoc-images.zilliz.com.cn/shared/${sha256(small)}.webp`,
      })

      const bigPath = join(dir, 'huge.png')
      writeFileSync(bigPath, Buffer.alloc(MAX_UPLOAD_IMAGE_BYTES + 1))
      await expect(
        uploadImageFiles({
          files: [bigPath],
          site: 'en',
          dryRun: true,
        }),
      ).rejects.toMatchObject({ code: 'PUBLISH_IMAGE_UPLOAD_FAILED' })

      // Verify --json command output emits the array contract [{ file, sha256, key, url, site, uploaded }]
      const stdout: string[] = []
      const stderr: string[] = []
      const fakeOss = createFakeOssClient()
      const exitCode = await runImageUpload(
        {
          files: [smallPath],
          site: 'zh-CN',
          json: true,
          baseUrl: 'https://zdoc-images.zilliz.com.cn',
          ossClient: fakeOss.client,
        },
        text => stdout.push(text),
        text => stderr.push(text),
      )
      expect(exitCode).toBe(0)
      expect(stderr).toEqual([])
      const jsonOutput = JSON.parse(stdout.join(''))
      expect(Array.isArray(jsonOutput)).toBe(true)
      expect(jsonOutput).toEqual([
        {
          file: smallPath,
          sha256: sha256(small),
          key: `shared/${sha256(small)}.webp`,
          url: `https://zdoc-images.zilliz.com.cn/shared/${sha256(small)}.webp`,
          site: 'zh-CN',
          uploaded: true,
        },
      ])
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
})
