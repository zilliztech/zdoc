'use strict'

// Strict `major.minor.patch` versions for the upstream lanes (design/13
// §2.5). A pre-release (`2.0.5-rc1`) is not a version here: the CLI lane pins
// final releases only, and a lane that must tell stable from pre-release
// (Terraform, design/13 D10) adds that where it needs it. REST compares
// minor release tracks instead and keeps its own rest/releaseTrack.js.

// The numeric triple of a version, or an error under the calling lane's own
// code. Every lane reports failures under a code of its own, so the prefix is
// required rather than defaulted.
function parseVersion(version, {errorPrefix} = {}) {
  if (typeof errorPrefix !== 'string' || errorPrefix.length === 0) {
    throw new TypeError('parseVersion requires the calling lane\'s errorPrefix')
  }
  const parts = String(version).split('.').map(Number)
  if (parts.length !== 3 || parts.some(part => !Number.isInteger(part) || part < 0)) {
    throw new Error(`${errorPrefix}: not a semantic version: ${version}`)
  }
  return parts
}

// Negative, zero or positive as `left` sorts before, equal to or after
// `right`. Both are triples from parseVersion.
function compareVersions(left, right) {
  for (let index = 0; index < 3; index += 1) {
    if (left[index] !== right[index]) return left[index] - right[index]
  }
  return 0
}

module.exports = {compareVersions, parseVersion}
