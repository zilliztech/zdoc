import {
  uploadImageFiles,
  type OssLikeClient,
  type S3LikeClient,
} from '../adapters/image-uploader.ts'

export interface ImageUploadCliOptions {
  files: string[]
  site: 'en' | 'zh-CN'
  dryRun?: boolean
  json?: boolean
  baseUrl?: string
  bucket?: string
  group?: string
  s3Client?: S3LikeClient
  ossClient?: OssLikeClient
}

export function parseImageUploadArgs(argv: readonly string[]): ImageUploadCliOptions {
  const files: string[] = []
  let site: string | undefined
  let dryRun = false
  let json = false
  let baseUrl: string | undefined
  let bucket: string | undefined
  let group: string | undefined

  const readValue = (index: number, flag: string): string => {
    const value = argv[index + 1]
    if (!value || value.startsWith('--')) {
      throw new Error(`Missing value for ${flag}`)
    }
    return value
  }

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    if (arg === '--site') {
      site = readValue(i, '--site')
      i += 1
    } else if (arg === '--dry-run') {
      dryRun = true
    } else if (arg === '--json') {
      json = true
    } else if (arg === '--base-url') {
      baseUrl = readValue(i, '--base-url')
      i += 1
    } else if (arg === '--bucket') {
      bucket = readValue(i, '--bucket')
      i += 1
    } else if (arg === '--group') {
      group = readValue(i, '--group')
      i += 1
    } else if (arg.startsWith('--')) {
      throw new Error(`Unknown option for image upload: ${arg}`)
    } else {
      files.push(arg)
    }
  }

  if (files.length === 0) {
    throw new Error('image upload requires at least one <file> argument')
  }
  if (site !== 'en' && site !== 'zh-CN') {
    throw new Error('image upload requires --site <en|zh-CN>')
  }

  return {
    files,
    site,
    ...(dryRun ? { dryRun } : {}),
    ...(json ? { json } : {}),
    ...(baseUrl !== undefined ? { baseUrl } : {}),
    ...(bucket !== undefined ? { bucket } : {}),
    ...(group !== undefined ? { group } : {}),
  }
}

export async function runImageUpload(
  options: ImageUploadCliOptions,
  write: (text: string) => void = text => process.stdout.write(text),
  writeError: (text: string) => void = text => process.stderr.write(text),
): Promise<number> {
  try {
    const results = await uploadImageFiles({
      files: options.files,
      site: options.site,
      dryRun: options.dryRun,
      baseUrl: options.baseUrl,
      bucket: options.bucket,
      group: options.group,
      s3Client: options.s3Client,
      ossClient: options.ossClient,
    })

    if (options.json) {
      write(`${JSON.stringify(results, null, 2)}\n`)
      return 0
    }

    for (const record of results) {
      write(`${record.file} -> ${record.url} (sha256=${record.sha256}, uploaded=${record.uploaded})\n`)
    }
    return 0
  } catch (error) {
    const code = (error as { code?: string })?.code ?? 'PUBLISH_IMAGE_UPLOAD_FAILED'
    const message = error instanceof Error ? error.message : String(error)
    if (options.json) {
      write(
        `${JSON.stringify(
          {
            ok: false,
            site: options.site,
            dryRun: Boolean(options.dryRun),
            files: [],
            error: { code, message },
          },
          null,
          2,
        )}\n`,
      )
    } else {
      writeError(`Error [${code}]: ${message}\n`)
    }
    return 1
  }
}
