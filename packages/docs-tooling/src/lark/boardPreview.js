'use strict'

const BOARD_TRIM_THRESHOLD = 10
const BOARD_BLANK_MAX_CHANNEL_SPREAD = BOARD_TRIM_THRESHOLD
const BOARD_BLANK_MAX_STDEV = 1

function isBlankBoardPreviewStats(stats, metadata = null) {
    const channels = Array.isArray(stats?.channels) ? stats.channels : []
    if (channels.length === 0) return true
    const scale = metadata?.depth === 'ushort' ? 257 : 1
    const maxSpread = BOARD_BLANK_MAX_CHANNEL_SPREAD * scale
    const maxStdev = BOARD_BLANK_MAX_STDEV * scale
    const hasAlpha = typeof metadata?.hasAlpha === 'boolean'
        ? metadata.hasAlpha
        : (channels.length === 2 || channels.length === 4)
    if (hasAlpha && channels.at(-1).max <= maxSpread) return true
    return channels.every(channel => {
        const spread = channel.max - channel.min
        if (spread === 0) return true
        return spread <= maxSpread && Number.isFinite(channel.stdev) && channel.stdev < maxStdev
    })
}

async function trimBoardPreview(buffer, { boardToken = null, getBoardNodeCount = null, onBlankDetected = null } = {}) {
    const sharp = require('sharp')
    const image = sharp(buffer)
    const [metadata, stats] = await Promise.all([image.metadata(), image.stats()])
    if (isBlankBoardPreviewStats(stats, metadata)) {
        if (typeof onBlankDetected === 'function') {
            onBlankDetected()
        }
        let nodeCount = null
        let nodeDetail = ''
        if (boardToken && typeof getBoardNodeCount === 'function') {
            try {
                const probed = await getBoardNodeCount(boardToken)
                if (Number.isInteger(probed)) {
                    nodeCount = probed
                    nodeDetail = ` (whiteboard has ${probed} node${probed === 1 ? '' : 's'})`
                }
            } catch (probeError) {
                nodeDetail = ` (node probe failed: ${probeError?.message || probeError})`
            }
        }
        const label = boardToken ? `board ${boardToken}` : 'board preview'
        const dims = metadata?.width && metadata?.height ? `${metadata.width}x${metadata.height}` : 'unknown dimensions'
        const remediation = nodeCount === 0
            ? 'The whiteboard has no nodes; add content to the whiteboard or remove the empty board block before re-running Fetch.'
            : 'Open the whiteboard in Feishu and save a minor edit so Feishu regenerates its thumbnail before re-running Fetch.'
        const error = new Error(
            `FEISHU_BOARD_BLANK_PREVIEW: Feishu download_as_image returned a uniform blank image (${dims}) for ${label}${nodeDetail}. ${remediation}`
        )
        error.code = 'FEISHU_BOARD_BLANK_PREVIEW'
        if (boardToken) error.boardToken = boardToken
        throw error
    }

    return sharp(buffer)
        .trim({
            background: { r: 255, g: 255, b: 255 },
            threshold: BOARD_TRIM_THRESHOLD,
        })
        .png()
        .extend({
            top: 20,
            bottom: 20,
            left: 20,
            right: 20,
            background: { r: 255, g: 255, b: 255 },
        })
        .toBuffer()
}

module.exports = {
    isBlankBoardPreviewStats,
    trimBoardPreview,
}
