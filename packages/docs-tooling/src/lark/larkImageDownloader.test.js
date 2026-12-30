'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const Module = require('node:module')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const LarkImageDownloader = require('./larkImageDownloader')

function withEnvironment(values, run) {
  const previous = Object.fromEntries(Object.keys(values).map(key => [key, process.env[key]]))
  for (const [key, value] of Object.entries(values)) {
    if (value === undefined) delete process.env[key]
    else process.env[key] = value
  }
  try {
    return run()
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
  }
}

test('selects Aliyun OSS when the Chinese storage environment is complete', () => {
  withEnvironment({
    OSS_ACCESS_KEY_ID: 'test-id',
    OSS_ACCESS_KEY_SECRET: 'test-secret',
    OSS_REGION: 'oss-cn-hangzhou',
    OSS_BUCKET: 'test-bucket',
    OSS_ENDPOINT: 'https://oss-cn-hangzhou.aliyuncs.com',
  }, () => {
    const downloader = new LarkImageDownloader({}, os.tmpdir(), {
      createOssClient: options => ({options}),
    })
    try {
      assert.equal(downloader.storageKind, 'oss')
      assert.equal(downloader.client.options.bucket, 'test-bucket')
      assert.equal(downloader.client.options.authorizationV4, true)
      assert.equal(downloader.client.options.stsToken, undefined)
    } finally {
      downloader.destroy()
    }
  })
})

test('passes Aliyun OSS STS token for temporary OIDC credentials', () => {
  withEnvironment({
    OSS_ACCESS_KEY_ID: 'test-id',
    OSS_ACCESS_KEY_SECRET: 'test-secret',
    OSS_SESSION_TOKEN: 'test-sts',
    OSS_REGION: 'oss-cn-hangzhou',
    OSS_BUCKET: 'test-bucket',
    OSS_ENDPOINT: 'https://oss-cn-hangzhou.aliyuncs.com',
  }, () => {
    const downloader = new LarkImageDownloader({}, os.tmpdir(), {
      createOssClient: options => ({options}),
    })
    try {
      assert.equal(downloader.storageKind, 'oss')
      assert.equal(downloader.client.options.stsToken, 'test-sts')
    } finally {
      downloader.destroy()
    }
  })
})

test('__uploadToS3 delegates to Aliyun OSS for compatibility', async () => {
  await withEnvironment({
    OSS_ACCESS_KEY_ID: 'test-id',
    OSS_ACCESS_KEY_SECRET: 'test-secret',
    OSS_REGION: 'oss-cn-hangzhou',
    OSS_BUCKET: 'test-bucket',
    OSS_ENDPOINT: 'https://oss-cn-hangzhou.aliyuncs.com',
  }, async () => {
    const calls = []
    const downloader = new LarkImageDownloader({}, os.tmpdir(), {
      createOssClient: () => ({
        async getObjectTagging() {
          const error = new Error('missing')
          error.code = 'NoSuchKey'
          throw error
        },
        async put(key, buffer, options) {
          calls.push({key, buffer, options})
        },
      }),
    })
    try {
      const buffer = Buffer.from('image')
      await downloader.__uploadToS3(buffer, 'image.png')
      assert.equal(calls.length, 1)
      assert.equal(calls[0].key, 'image.png')
      assert.equal(calls[0].buffer, buffer)
      assert.equal(calls[0].options.headers['x-oss-object-acl'], 'public-read')
    } finally {
      downloader.destroy()
    }
  })
})

test('does not read Guides media manifest environment variables', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'lark-media-manifest-'))
  const previousPath = process.env.GUIDES_MEDIA_MANIFEST
  const previousStrict = process.env.GUIDES_MEDIA_PREFETCH_REQUIRED
  process.env.GUIDES_MEDIA_MANIFEST = path.join(root, 'missing.json')
  process.env.GUIDES_MEDIA_PREFETCH_REQUIRED = 'true'
  const downloader = new LarkImageDownloader({}, root)
  try {
    assert.equal(typeof downloader.__prefetchedMedia, 'undefined')
  } finally {
    downloader.destroy()
    if (previousPath === undefined) delete process.env.GUIDES_MEDIA_MANIFEST
    else process.env.GUIDES_MEDIA_MANIFEST = previousPath
    if (previousStrict === undefined) delete process.env.GUIDES_MEDIA_PREFETCH_REQUIRED
    else process.env.GUIDES_MEDIA_PREFETCH_REQUIRED = previousStrict
  }
})

test('routes Figma API work through its dedicated limiter', async () => {
  assert.match(LarkImageDownloader.prototype.__fetchCaption.toString(), /__scheduleFigmaApi/)
  assert.match(LarkImageDownloader.prototype.__downloadIframe.toString(), /__scheduleFigmaApi/)
  const downloader = new LarkImageDownloader({}, os.tmpdir())
  let scheduled = 0
  downloader.figmaLimiter = {
    async schedule(task) {
      scheduled += 1
      return await task()
    },
  }
  try {
    const result = await downloader.__scheduleFigmaApi(async () => 'figma-response')
    assert.equal(result, 'figma-response')
    assert.equal(scheduled, 1)
  } finally {
    downloader.destroy()
  }
})

async function withMockedFetch(mockedFetch, run) {
  const originalLoad = Module._load
  const envKeys = [
    'FEISHU_RETRY_ATTEMPTS',
    'FEISHU_RETRY_DELAY_MS',
    'GUIDES_MEDIA_FETCH_TIMEOUT_MS',
    'FEISHU_HOST',
    'APP_ID',
    'APP_SECRET',
    'AWS_BUCKET',
    'AWS_REGION',
    'AWS_ACCESS_KEY_ID',
    'AWS_SECRET_ACCESS_KEY',
    'OSS_ACCESS_KEY_ID',
    'OSS_ACCESS_KEY_SECRET',
    'OSS_SESSION_TOKEN',
    'OSS_REGION',
    'OSS_BUCKET',
    'OSS_ENDPOINT',
  ]
  const previous = Object.fromEntries(envKeys.map(key => [key, process.env[key]]))
  process.env.FEISHU_RETRY_ATTEMPTS = '3'
  process.env.FEISHU_RETRY_DELAY_MS = '1'
  process.env.GUIDES_MEDIA_FETCH_TIMEOUT_MS = '25'
  process.env.FEISHU_HOST = 'https://open.feishu.cn'
  process.env.APP_ID = 'app'
  process.env.APP_SECRET = 'secret'
  process.env.AWS_BUCKET = 'bucket'
  process.env.AWS_REGION = 'us-west-2'
  process.env.AWS_ACCESS_KEY_ID = 'id'
  process.env.AWS_SECRET_ACCESS_KEY = 'secret'
  delete process.env.OSS_ACCESS_KEY_ID
  delete process.env.OSS_ACCESS_KEY_SECRET
  delete process.env.OSS_SESSION_TOKEN
  delete process.env.OSS_REGION
  delete process.env.OSS_BUCKET
  delete process.env.OSS_ENDPOINT
  Module._load = function patchedLoad(request, parent, isMain) {
    if (request === 'node-fetch') {
      return mockedFetch
    }
    return originalLoad.apply(this, arguments)
  }
  delete require.cache[require.resolve('./feishuFetch')]
  delete require.cache[require.resolve('./larkTokenFetcher')]
  delete require.cache[require.resolve('./larkImageDownloader')]
  let downloader = null
  try {
    const Downloader = require('./larkImageDownloader')
    downloader = new Downloader({}, os.tmpdir(), {
      maxConcurrent: 1,
      minTime: 0,
      figmaMaxConcurrent: 1,
      figmaMinTime: 0,
    })
    await run(downloader)
  } finally {
    downloader?.destroy()
    Module._load = originalLoad
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
    delete require.cache[require.resolve('./feishuFetch')]
    delete require.cache[require.resolve('./larkTokenFetcher')]
    delete require.cache[require.resolve('./larkImageDownloader')]
  }
}

test('caption requests arm the per-attempt timeout and retry with a fresh signal', async () => {
  const signals = []
  const optionKeys = []
  let attempts = 0
  const tokenResponse = {
    status: 200,
    headers: { get: () => null },
    text: async () => JSON.stringify({ code: 0, tenant_access_token: 'token', expire: 7200000 }),
  }

  await withMockedFetch(async (url, options) => {
    if (String(url).includes('/auth/v3/')) {
      return tokenResponse
    }
    attempts += 1
    signals.push(options.signal)
    optionKeys.push(Object.keys(options).sort())
    if (attempts === 1) {
      return await new Promise((resolve, reject) => {
        options.signal.addEventListener('abort', () => {
          const err = new Error('The user aborted a request.')
          err.name = 'AbortError'
          err.type = 'aborted'
          reject(err)
        })
      })
    }
    return {
      status: 200,
      headers: { get: () => null },
      text: async () => JSON.stringify({ nodes: { '1:2': { document: { name: 'Diagram' } } } }),
    }
  }, async (downloader) => {
    const caption = await downloader.__fetchCaption('key', '1:2')

    assert.equal(caption.nodes['1:2'].document.name, 'Diagram')
    assert.equal(attempts, 2)
    assert.equal(signals[0].aborted, true)
    assert.equal(signals[1].aborted, false)
    // timeoutMs must never leak into the node-fetch options.
    assert.deepEqual(optionKeys[0], ['compress', 'headers', 'method', 'signal'])
  })
})

test('a malformed GUIDES_MEDIA_FETCH_TIMEOUT_MS fails fast at load', () => {
  const previous = process.env.GUIDES_MEDIA_FETCH_TIMEOUT_MS
  process.env.GUIDES_MEDIA_FETCH_TIMEOUT_MS = 'not-a-number'
  delete require.cache[require.resolve('./feishuFetch')]
  delete require.cache[require.resolve('./larkImageDownloader')]
  try {
    assert.throws(() => require('./larkImageDownloader'), /GUIDES_MEDIA_FETCH_TIMEOUT_MS must be a positive integer/)
  } finally {
    if (previous === undefined) delete process.env.GUIDES_MEDIA_FETCH_TIMEOUT_MS
    else process.env.GUIDES_MEDIA_FETCH_TIMEOUT_MS = previous
    delete require.cache[require.resolve('./feishuFetch')]
    delete require.cache[require.resolve('./larkImageDownloader')]
  }
})

test('trimBoardPreview rejects a uniform blank 2560x2560 JPEG and reports whiteboard node count', async () => {
  const sharp = require('sharp')
  const blankJpeg = await sharp({
    create: { width: 2560, height: 2560, channels: 3, background: { r: 255, g: 255, b: 255 } },
  }).jpeg().toBuffer()

  await assert.rejects(
    () => LarkImageDownloader.trimBoardPreview(blankJpeg, {
      boardToken: 'XIDpwFc1VhUCQFbOtszclkFZn1g',
      getBoardNodeCount: async () => 77,
    }),
    error => {
      assert.equal(error.code, 'FEISHU_BOARD_BLANK_PREVIEW')
      assert.equal(error.boardToken, 'XIDpwFc1VhUCQFbOtszclkFZn1g')
      assert.match(error.message, /2560x2560/)
      assert.match(error.message, /77 nodes/)
      return true
    },
  )

  await assert.rejects(
    () => LarkImageDownloader.trimBoardPreview(blankJpeg, {
      boardToken: 'XIDpwFc1VhUCQFbOtszclkFZn1g',
      getBoardNodeCount: async () => { throw new Error('nodes 403') },
    }),
    error => {
      assert.equal(error.code, 'FEISHU_BOARD_BLANK_PREVIEW')
      assert.match(error.message, /node probe failed: nodes 403/)
      return true
    },
  )
})

test('trimBoardPreview rejects fully transparent previews and accepts solid-ink transparent diagrams', async () => {
  const sharp = require('sharp')
  const transparentPng = await sharp({
    create: { width: 64, height: 64, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  }).png().toBuffer()

  await assert.rejects(
    () => LarkImageDownloader.trimBoardPreview(transparentPng, { boardToken: 'empty-alpha' }),
    { code: 'FEISHU_BOARD_BLANK_PREVIEW' },
  )

  const blackOnTransparent = Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect x="10" y="10" width="20" height="20" fill="#000000"/></svg>'
  )
  const trimmed = await LarkImageDownloader.trimBoardPreview(blackOnTransparent, { boardToken: 'alpha-ink' })
  const meta = await sharp(trimmed).metadata()
  assert.equal(meta.format, 'png')
  assert.ok(meta.width > 0 && meta.height > 0)
})

test('__getBoardNodeCount runs a single bounded diagnostic probe and preserves Feishu error details', async () => {
  const urls = []
  let timeoutAttempts = 0
  const tokenResponse = {
    status: 200,
    headers: { get: () => null },
    text: async () => JSON.stringify({ code: 0, tenant_access_token: 'token', expire: 7200000 }),
  }

  await withMockedFetch(async (url, options) => {
    if (String(url).includes('/auth/v3/')) return tokenResponse
    urls.push(String(url))
    if (String(url).includes('/board-ok/nodes')) {
      return {
        status: 200,
        headers: { get: () => null },
        text: async () => JSON.stringify({ code: 0, data: { nodes: [{ id: '1' }, { id: '2' }] } }),
      }
    }
    if (String(url).includes('/board-timeout/nodes')) {
      timeoutAttempts += 1
      return await new Promise((resolve, reject) => {
        options.signal.addEventListener('abort', () => {
          const err = new Error('The user aborted a request.')
          err.name = 'AbortError'
          reject(err)
        })
      })
    }
    return {
      status: 200,
      headers: { get: () => null },
      text: async () => JSON.stringify({ code: 2890005, msg: 'forbidden' }),
    }
  }, async (downloader) => {
    assert.equal(await downloader.__getBoardNodeCount('board-ok'), 2)
    await assert.rejects(
      () => downloader.__getBoardNodeCount('board-denied'),
      /code=2890005.*msg=forbidden/,
    )
    await assert.rejects(
      () => downloader.__getBoardNodeCount('board-timeout'),
      /aborted/i,
    )
    assert.equal(timeoutAttempts, 1, 'diagnostic node probe must not run multi-attempt retries')
    assert.deepEqual(urls, [
      'https://open.feishu.cn/open-apis/board/v1/whiteboards/board-ok/nodes',
      'https://open.feishu.cn/open-apis/board/v1/whiteboards/board-denied/nodes',
      'https://open.feishu.cn/open-apis/board/v1/whiteboards/board-timeout/nodes',
    ])
  })
})
