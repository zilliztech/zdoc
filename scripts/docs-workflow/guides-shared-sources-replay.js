'use strict'

// Used by the local bare-remote comparison only. A hit supplies candidate
// bytes, never a finished receipt or permission to publish.
const {regularBytes} = require('../../packages/docs-tooling/src/lark/sharedPageFetch')
const {validateRegenerationEvidence} = require('./guides-shared-regeneration')

function createFirstRenderReplay(audit) {
  return ({page, inspectReuse, previousReceipt, targets, baselineRoot, engineSha256}) => {
    const miss = reason => {
      audit.push({page, reason})
      return null
    }
    try {
      const {reason, reuse} = inspectReuse()
      if (!reuse) return miss(reason)
      const {inputs, outputs, notes} = previousReceipt
      if (inputs.tools.engine_sha256 !== engineSha256) return miss('engine')
      // Always observe mutable image sources again. A retained object cannot
      // tell us whether a new image notice or merge note is due.
      if (inputs.images.length) return miss('images')
      if (inputs.variants?.length || notes.length) return miss('annotations')
      const bodies = outputs.map(row => ({...row, bytes: regularBytes(baselineRoot, row.path)}))
      validateRegenerationEvidence(reuse.proof, previousReceipt, bodies)
      const built = bodies.map(({manual, bytes}) => {
        const {path, extension} = targets.find(target => target.manual === manual)
        const mdx = bytes.toString('utf8')
        if (!Buffer.from(mdx).equals(bytes)) throw new Error('Invalid retained text')
        return {manual, path, extension, mdx, images: [], notices: [], notes: [], imageContents: []}
      })
      audit.push({page, reason: 'candidate', outputs: built.length})
      return built
    } catch {
      // Optional evidence only. Failures in activation and regeneration are
      // handled by the normal publisher, outside this fallback.
      return miss('unverified')
    }
  }
}

module.exports = {createFirstRenderReplay}
