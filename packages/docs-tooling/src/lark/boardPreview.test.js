'use strict'

const assert = require('node:assert/strict')
const test = require('node:test')
const sharp = require('sharp')

const { isBlankBoardPreviewStats, trimBoardPreview } = require('./boardPreview')

test('boardPreview loads without env side effects even when GUIDES_MEDIA_FETCH_TIMEOUT_MS is malformed', async () => {
  const previous = process.env.GUIDES_MEDIA_FETCH_TIMEOUT_MS
  process.env.GUIDES_MEDIA_FETCH_TIMEOUT_MS = 'not-a-number'
  delete require.cache[require.resolve('./boardPreview')]
  try {
    const fresh = require('./boardPreview')
    const diagram = Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="30" height="30"><rect width="30" height="30" fill="white"/><rect x="10" y="10" width="10" height="10" fill="black"/></svg>'
    )
    const out = await fresh.trimBoardPreview(diagram)
    const meta = await sharp(out).metadata()
    assert.equal(meta.format, 'png')
    assert.equal(meta.width, 50)
    assert.equal(meta.height, 50)
  } finally {
    if (previous === undefined) delete process.env.GUIDES_MEDIA_FETCH_TIMEOUT_MS
    else process.env.GUIDES_MEDIA_FETCH_TIMEOUT_MS = previous
    delete require.cache[require.resolve('./boardPreview')]
  }
})

test('trimBoardPreview rejects a uniform blank 2560x2560 JPEG, notifies onBlankDetected before probing, and distinguishes 0 vs >0 nodes', async () => {
  const blankJpeg = await sharp({
    create: { width: 2560, height: 2560, channels: 3, background: { r: 255, g: 255, b: 255 } },
  }).jpeg().toBuffer()

  const order = []
  await assert.rejects(
    () => trimBoardPreview(blankJpeg, {
      boardToken: 'XIDpwFc1VhUCQFbOtszclkFZn1g',
      onBlankDetected: () => order.push('blank-detected'),
      getBoardNodeCount: async () => {
        order.push('probe-nodes')
        return 77
      },
    }),
    error => {
      assert.equal(error.code, 'FEISHU_BOARD_BLANK_PREVIEW')
      assert.equal(error.boardToken, 'XIDpwFc1VhUCQFbOtszclkFZn1g')
      assert.match(error.message, /2560x2560/)
      assert.match(error.message, /77 nodes/)
      assert.match(error.message, /save a minor edit/)
      return true
    },
  )
  assert.deepEqual(order, ['blank-detected', 'probe-nodes'])

  await assert.rejects(
    () => trimBoardPreview(blankJpeg, {
      boardToken: 'empty-board-token',
      getBoardNodeCount: async () => 0,
    }),
    error => {
      assert.equal(error.code, 'FEISHU_BOARD_BLANK_PREVIEW')
      assert.match(error.message, /0 nodes/)
      assert.match(error.message, /remove the empty board block/)
      return true
    },
  )

  await assert.rejects(
    () => trimBoardPreview(blankJpeg, {
      boardToken: 'XIDpwFc1VhUCQFbOtszclkFZn1g',
      getBoardNodeCount: async () => { throw new Error('Feishu nodes API failed (status=200 code=2890005 msg=forbidden)') },
    }),
    error => {
      assert.equal(error.code, 'FEISHU_BOARD_BLANK_PREVIEW')
      assert.match(error.message, /node probe failed:.*2890005/)
      return true
    },
  )
})

test('trimBoardPreview rejects 1x1 blank PNG and JPEG despite NaN sample stdev', async () => {
  const blankPng1x1 = await sharp({
    create: { width: 1, height: 1, channels: 3, background: { r: 255, g: 255, b: 255 } },
  }).png().toBuffer()
  const blankJpeg1x1 = await sharp({
    create: { width: 1, height: 1, channels: 3, background: { r: 255, g: 255, b: 255 } },
  }).jpeg().toBuffer()

  for (const buf of [blankPng1x1, blankJpeg1x1]) {
    await assert.rejects(
      () => trimBoardPreview(buf, { boardToken: 'tiny-blank' }),
      error => {
        assert.equal(error.code, 'FEISHU_BOARD_BLANK_PREVIEW')
        assert.match(error.message, /1x1/)
        return true
      },
    )
  }
})

test('trimBoardPreview accepts 4-channel CMYK diagrams with K=0 instead of mistaking K for alpha', async () => {
  const svg = Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40" fill="#ffffff"/><rect x="10" y="10" width="20" height="20" fill="#00ffff"/></svg>'
  )
  const cmykJpeg = await sharp(svg)
    .removeAlpha()
    .toColourspace('cmyk')
    .jpeg()
    .toBuffer()

  const metaIn = await sharp(cmykJpeg).metadata()
  const statsIn = await sharp(cmykJpeg).stats()
  assert.equal(metaIn.space, 'cmyk')
  assert.equal(metaIn.channels, 4)
  assert.equal(metaIn.hasAlpha, false)
  assert.equal(statsIn.channels[3].max, 0)

  const trimmed = await trimBoardPreview(cmykJpeg, { boardToken: 'cmyk-diagram' })
  const metaOut = await sharp(trimmed).metadata()
  assert.equal(metaOut.format, 'png')
  assert.ok(metaOut.width > 0 && metaOut.height > 0)
})

test('trimBoardPreview scales thresholds for 16-bit PNGs (ushort depth)', async () => {
  // 16-bit RGBA with varying RGB under faint alpha (257 <= 10*257) exercises the scaled alpha guard.
  const width = 32
  const height = 32
  const faint16 = new Uint16Array(width * height * 4)
  for (let i = 0; i < width * height; i += 1) {
    faint16[i * 4] = i % 2 === 0 ? 65535 : 0
    faint16[i * 4 + 1] = 0
    faint16[i * 4 + 2] = 0
    faint16[i * 4 + 3] = 257
  }
  const faintPng16 = await sharp(faint16, {
    raw: { width, height, channels: 4 },
  }).toColourspace('rgb16').png().toBuffer()
  assert.equal((await sharp(faintPng16).metadata()).depth, 'ushort')
  await assert.rejects(
    () => trimBoardPreview(faintPng16, { boardToken: 'faint-16bit' }),
    { code: 'FEISHU_BOARD_BLANK_PREVIEW' },
  )

  // Real 16-bit RGB diagram (white background with black square) must pass.
  const diagram16 = new Uint16Array(width * height * 3)
  diagram16.fill(65535)
  for (let y = 8; y < 24; y += 1) {
    for (let x = 8; x < 24; x += 1) {
      const idx = (y * width + x) * 3
      diagram16[idx] = 0
      diagram16[idx + 1] = 0
      diagram16[idx + 2] = 0
    }
  }
  const diagramPng16 = await sharp(diagram16, {
    raw: { width, height, channels: 3 },
  }).toColourspace('rgb16').png().toBuffer()
  assert.equal((await sharp(diagramPng16).metadata()).depth, 'ushort')
  const out = await trimBoardPreview(diagramPng16, { boardToken: 'valid-16bit' })
  assert.equal((await sharp(out).metadata()).format, 'png')
})

test('trimBoardPreview rejects fully transparent previews, accepts solid-ink transparent diagrams, and fails on non-image JSON error bodies', async () => {
  const transparentPng = await sharp({
    create: { width: 64, height: 64, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  }).png().toBuffer()

  await assert.rejects(
    () => trimBoardPreview(transparentPng, { boardToken: 'empty-alpha' }),
    { code: 'FEISHU_BOARD_BLANK_PREVIEW' },
  )

  const blackOnTransparent = Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect x="10" y="10" width="20" height="20" fill="#000000"/></svg>'
  )
  const trimmed = await trimBoardPreview(blackOnTransparent, { boardToken: 'alpha-ink' })
  const meta = await sharp(trimmed).metadata()
  assert.equal(meta.format, 'png')
  assert.ok(meta.width > 0 && meta.height > 0)

  const jsonErrorBody = Buffer.from(JSON.stringify({ code: 2890003, msg: 'record not found' }))
  await assert.rejects(
    () => trimBoardPreview(jsonErrorBody, { boardToken: 'json-body' }),
    /unsupported image format/i,
  )

  assert.equal(isBlankBoardPreviewStats({ channels: [] }), true)
})
