import { createHash } from 'node:crypto'
import { lstat, readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { extname, resolve } from 'node:path'
import { S3Client } from '@aws-sdk/client-s3'
import { NodeHttpHandler } from '@smithy/node-http-handler'
import {
  DEFAULT_EN_IMAGE_BED_URL,
  DEFAULT_ZH_CN_IMAGE_BED_URL,
  FORBIDDEN_IMAGE_EXTENSIONS,
  isAmazonS3Hostname,
} from '../core/images.ts'

const require = createRequire(import.meta.url)

const { SharedImageUploader, validateImageBaseUrl, awsImageBedCredentials, aliyunOssClientOptions } = require('../../lark/sharedImageUploader.js') as {
  SharedImageUploader: new (options?: {
    client?: S3LikeClient
    bucket?: string
    baseUrl?: string
    mode?: 'upload' | 'skip'
  }) => {
    upload(input: { group: string; key: string; sha256: string; bytes: Uint8Array }): Promise<string>
    destroy(): void
  }
  validateImageBaseUrl: (baseUrl: string | undefined) => string
  awsImageBedCredentials: (env?: NodeJS.ProcessEnv) => {
    accessKeyId: string | undefined
    secretAccessKey: string | undefined
    sessionToken?: string
  }
  aliyunOssClientOptions: (env?: NodeJS.ProcessEnv) => {
    accessKeyId: string | undefined
    accessKeySecret: string | undefined
    region: string | undefined
    bucket: string | undefined
    authorizationV4: true
    endpoint: string | undefined
    stsToken?: string
  }
}

const OSS = require('ali-oss') as new (options: {
  accessKeyId: string
  accessKeySecret: string
  region: string
  bucket: string
  authorizationV4?: boolean
  endpoint: string
  stsToken?: string
}) => OssLikeClient

export const MAX_UPLOAD_IMAGE_BYTES = 32 * 1024 * 1024

export interface S3LikeClient {
  send(command: unknown): Promise<unknown>
  destroy?(): void
}

export interface OssLikeClient {
  get(key: string): Promise<{ content: Buffer | Uint8Array }>
  put(
    key: string,
    file: Buffer | Uint8Array,
    options?: { headers?: Record<string, string> },
  ): Promise<unknown>
}

export interface UploadedImageRecord {
  file: string
  sha256: string
  key: string
  url: string
  site: 'en' | 'zh-CN'
  uploaded: boolean
}

const CONTENT_TYPES: Readonly<Record<string, string>> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  svg: 'image/svg+xml',
  webp: 'image/webp',
  avif: 'image/avif',
  bmp: 'image/bmp',
  ico: 'image/x-icon',
}

function digestSha256(bytes: Uint8Array): string {
  return createHash('sha256').update(bytes).digest('hex')
}

function uploadError(cause: unknown): Error {
  const message = cause instanceof Error ? cause.message : String(cause)
  return Object.assign(new Error(`PUBLISH_IMAGE_UPLOAD_FAILED: ${message}`, { cause }), {
    code: 'PUBLISH_IMAGE_UPLOAD_FAILED',
  })
}

function isOssMissing(error: unknown): boolean {
  const err = error as { status?: number; code?: string; name?: string } | undefined
  return err?.status === 404 || err?.code === 'NoSuchKey' || err?.name === 'NoSuchKey'
}

function isOssConflict(error: unknown): boolean {
  const err = error as { status?: number; code?: string; name?: string } | undefined
  return (
    err?.status === 409 ||
    err?.status === 412 ||
    err?.code === 'FileAlreadyExists' ||
    err?.name === 'FileAlreadyExists'
  )
}

function validateOssBaseUrl(baseUrl: string | undefined): string {
  const validated = validateImageBaseUrl(baseUrl)
  const parsed = new URL(validated)
  if (isAmazonS3Hostname(parsed.hostname)) {
    throw new Error('ZH_CN_IMAGE_BED_URL must use Aliyun OSS, not Amazon S3')
  }
  return validated
}

export class AliyunOssSharedImageUploader {
  readonly baseUrl: string
  readonly mode: 'upload' | 'skip'
  private client?: OssLikeClient
  private readonly accessKeyId?: string
  private readonly accessKeySecret?: string
  private readonly sessionToken?: string
  private readonly region?: string
  private readonly bucket?: string
  private readonly endpoint?: string
  private readonly verified = new Map<string, Promise<{ url: string; uploaded: boolean }>>()

  constructor(options: {
    client?: OssLikeClient
    baseUrl?: string
    accessKeyId?: string
    accessKeySecret?: string
    sessionToken?: string
    region?: string
    bucket?: string
    endpoint?: string
    mode?: 'upload' | 'skip'
  } = {}) {
    const mode = options.mode ?? 'upload'
    if (mode !== 'upload' && mode !== 'skip') {
      throw new Error('Invalid shared image upload mode')
    }
    this.mode = mode
    this.baseUrl = validateOssBaseUrl(
      (options.baseUrl || undefined) ?? (process.env.ZH_CN_IMAGE_BED_URL || undefined),
    )
    this.client = options.client
    this.accessKeyId = options.accessKeyId ?? process.env.OSS_ACCESS_KEY_ID
    this.accessKeySecret = options.accessKeySecret ?? process.env.OSS_ACCESS_KEY_SECRET
    this.sessionToken = options.sessionToken ?? process.env.OSS_SESSION_TOKEN
    this.region = options.region ?? process.env.OSS_REGION
    this.bucket = options.bucket ?? process.env.OSS_BUCKET
    this.endpoint = options.endpoint ?? process.env.OSS_ENDPOINT
  }

  private store(): OssLikeClient {
    if (!this.client) {
      const missing: string[] = []
      if (!this.accessKeyId) missing.push('OSS_ACCESS_KEY_ID')
      if (!this.accessKeySecret) missing.push('OSS_ACCESS_KEY_SECRET')
      if (!this.region) missing.push('OSS_REGION')
      if (!this.bucket) missing.push('OSS_BUCKET')
      if (!this.endpoint) missing.push('OSS_ENDPOINT')
      if (missing.length) {
        throw new Error(`Missing Aliyun OSS storage configuration: ${missing.join(', ')}`)
      }
      this.client = new OSS(aliyunOssClientOptions({
        OSS_ACCESS_KEY_ID: this.accessKeyId,
        OSS_ACCESS_KEY_SECRET: this.accessKeySecret,
        OSS_SESSION_TOKEN: this.sessionToken,
        OSS_REGION: this.region,
        OSS_BUCKET: this.bucket,
        OSS_ENDPOINT: this.endpoint,
      }))
    }
    return this.client
  }

  async uploadDetailed(input: {
    group: string
    key: string
    sha256: string
    bytes: Uint8Array
  }): Promise<{ url: string; uploaded: boolean }> {
    try {
      if (
        !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(input.group) ||
        !/^shared\/[a-f0-9]{64}\.[a-z0-9]+$/.test(input.key) ||
        !input.key.startsWith(`shared/${input.sha256}.`) ||
        input.bytes.byteLength > MAX_UPLOAD_IMAGE_BYTES ||
        digestSha256(input.bytes) !== input.sha256
      ) {
        throw new Error('Invalid accepted image key or bytes')
      }

      const address = `${this.baseUrl}/${input.key}`
      if (this.mode === 'skip') {
        return { url: address, uploaded: false }
      }

      if (this.verified.has(input.key)) {
        return await this.verified.get(input.key)!
      }

      const operation = (async () => {
        const client = this.store()
        const readAndVerify = async () => {
          const response = await client.get(input.key)
          const body = response?.content
          if (!body || typeof body.byteLength !== 'number') {
            throw new Error('Stored OSS object returned empty body')
          }
          if (body.byteLength > MAX_UPLOAD_IMAGE_BYTES) {
            throw new Error('Stored image exceeds size limit')
          }
          if (digestSha256(body) !== input.sha256) {
            throw new Error('Stored image digest mismatch')
          }
        }

        try {
          await readAndVerify()
          return { url: address, uploaded: false }
        } catch (error) {
          if (!isOssMissing(error)) throw error
        }

        const ext = input.key.split('.').at(-1) ?? ''
        let didPut = false
        try {
          await client.put(input.key, Buffer.from(input.bytes), {
            headers: {
              'x-oss-storage-class': 'Standard',
              'x-oss-object-acl': 'public-read',
              'Content-Disposition': 'inline',
              'Content-Type': CONTENT_TYPES[ext] ?? 'application/octet-stream',
              'x-oss-forbid-overwrite': 'true',
            },
          })
          didPut = true
        } catch (error) {
          if (!isOssConflict(error)) throw error
        }

        await readAndVerify()
        return { url: address, uploaded: didPut }
      })()

      this.verified.set(input.key, operation)
      try {
        return await operation
      } catch (error) {
        this.verified.delete(input.key)
        throw error
      }
    } catch (cause) {
      throw uploadError(cause)
    }
  }

  async upload(input: { group: string; key: string; sha256: string; bytes: Uint8Array }): Promise<string> {
    const result = await this.uploadDetailed(input)
    return result.url
  }
}

export interface UploadImageFilesOptions {
  files: readonly string[]
  site: 'en' | 'zh-CN'
  group?: string
  dryRun?: boolean
  baseUrl?: string
  bucket?: string
  s3Client?: S3LikeClient
  ossClient?: OssLikeClient
}

export async function uploadImageFiles(options: UploadImageFilesOptions): Promise<UploadedImageRecord[]> {
  if (!options.files.length) {
    throw new Error('At least one image file path is required')
  }
  if (options.site !== 'en' && options.site !== 'zh-CN') {
    throw new Error(`Unsupported site "${String(options.site)}": expected en or zh-CN`)
  }
  const group = options.group ?? 'guides'
  const dryRun = options.dryRun === true

  const prepared: { file: string; sha256: string; key: string; bytes: Uint8Array }[] = []
  for (const file of options.files) {
    const resolved = resolve(file)
    const stat = await lstat(resolved)
    if (stat.isSymbolicLink()) {
      throw uploadError(new Error(`Symbolic link image file is forbidden: ${file}`))
    }
    if (!stat.isFile()) {
      throw uploadError(new Error(`Image path must be a regular file: ${file}`))
    }
    const extWithDot = extname(resolved).toLowerCase()
    if (!FORBIDDEN_IMAGE_EXTENSIONS.has(extWithDot)) {
      throw uploadError(new Error(`Unsupported image extension "${extWithDot || '(none)'}" for file: ${file}`))
    }
    const bytes = new Uint8Array(await readFile(resolved))
    if (bytes.byteLength > MAX_UPLOAD_IMAGE_BYTES) {
      throw uploadError(new Error(`Image file exceeds 32 MiB size limit: ${file}`))
    }
    const sha256 = digestSha256(bytes)
    const ext = extWithDot.slice(1)
    const key = `shared/${sha256}.${ext}`
    prepared.push({ file, sha256, key, bytes })
  }

  if (options.site === 'en') {
    const baseUrl =
      (options.baseUrl || undefined) ??
      (process.env.IMAGE_BED_URL || undefined) ??
      (dryRun ? DEFAULT_EN_IMAGE_BED_URL : undefined)

    if (dryRun) {
      const normalizedBase = validateImageBaseUrl(baseUrl)
      return prepared.map(item => ({
        file: item.file,
        sha256: item.sha256,
        key: item.key,
        url: `${normalizedBase}/${item.key}`,
        site: 'en',
        uploaded: false,
      }))
    }

    const bucket = (options.bucket || undefined) ?? (process.env.AWS_BUCKET || undefined)
    if (!bucket && !options.s3Client) {
      throw uploadError(new Error('AWS_BUCKET is required for English S3 image upload'))
    }

    let putSucceededForCurrentKey = false
    const rawS3Client: S3LikeClient =
      options.s3Client ??
      new S3Client({
        region: process.env.AWS_REGION,
        credentials: awsImageBedCredentials(),
        requestHandler: new NodeHttpHandler({ connectionTimeout: 15_000, socketTimeout: 60_000 }),
      })

    const trackedS3Client: S3LikeClient = {
      async send(command: unknown) {
        const result = await rawS3Client.send(command)
        const name = (command as { constructor?: { name?: string } })?.constructor?.name
        if (name === 'PutObjectCommand') {
          putSucceededForCurrentKey = true
        }
        return result
      },
      destroy() {
        rawS3Client.destroy?.()
      },
    }

    const uploader = new SharedImageUploader({
      client: trackedS3Client,
      bucket: bucket ?? 'test-bucket',
      baseUrl,
      mode: 'upload',
    })

    const results: UploadedImageRecord[] = []
    try {
      for (const item of prepared) {
        putSucceededForCurrentKey = false
        const url = await uploader.upload({
          group,
          key: item.key,
          sha256: item.sha256,
          bytes: item.bytes,
        })
        results.push({
          file: item.file,
          sha256: item.sha256,
          key: item.key,
          url,
          site: 'en',
          uploaded: putSucceededForCurrentKey,
        })
      }
    } finally {
      if (!options.s3Client) {
        uploader.destroy()
      }
    }
    return results
  }

  // site === 'zh-CN'
  const ossBaseUrl =
    (options.baseUrl || undefined) ??
    (process.env.ZH_CN_IMAGE_BED_URL || undefined) ??
    (dryRun ? DEFAULT_ZH_CN_IMAGE_BED_URL : undefined)

  if (dryRun) {
    const normalizedBase = validateOssBaseUrl(ossBaseUrl)
    return prepared.map(item => ({
      file: item.file,
      sha256: item.sha256,
      key: item.key,
      url: `${normalizedBase}/${item.key}`,
      site: 'zh-CN',
      uploaded: false,
    }))
  }

  const uploader = new AliyunOssSharedImageUploader({
    client: options.ossClient,
    baseUrl: ossBaseUrl,
    mode: 'upload',
  })

  const results: UploadedImageRecord[] = []
  for (const item of prepared) {
    const res = await uploader.uploadDetailed({
      group,
      key: item.key,
      sha256: item.sha256,
      bytes: item.bytes,
    })
    results.push({
      file: item.file,
      sha256: item.sha256,
      key: item.key,
      url: res.url,
      site: 'zh-CN',
      uploaded: res.uploaded,
    })
  }
  return results
}
