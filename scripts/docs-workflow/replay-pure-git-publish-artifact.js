'use strict'

// Local transport for the isolated publisher. A trusted controller provides
// the parent directory and the signature. The download supplies no paths.
const fs = require('node:fs')
const path = require('node:path')

function retainArtifact(parent, bytes, signature) {
  const dir = fs.mkdtempSync(path.join(parent, 'feature-artifact-'))
  const options = { flag: 'wx', mode: 0o600 }
  fs.writeFileSync(path.join(dir, 'payload.json'), bytes, options)
  fs.writeFileSync(path.join(dir, 'signature'), signature, options)
  return dir
}

function boundedRead(file, limit) {
  const fd = fs.openSync(file, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW | fs.constants.O_NONBLOCK)
  try {
    const stat = fs.fstatSync(fd)
    if (!stat.isFile() || !stat.size || stat.size > limit) throw new Error('Invalid feature artifact file')
    const bytes = Buffer.alloc(stat.size)
    for (let offset = 0; offset < bytes.length;) {
      const count = fs.readSync(fd, bytes, offset, bytes.length - offset, offset)
      if (count === 0) throw new Error('Incomplete feature artifact')
      offset += count
    }
    if (fs.fstatSync(fd).size !== bytes.length) throw new Error('Feature artifact changed during read')
    return bytes
  } finally {
    fs.closeSync(fd)
  }
}

function readArtifact(dir, limit) {
  if (!fs.lstatSync(dir).isDirectory()) throw new Error('Invalid feature artifact directory')
  return {
    signature: boundedRead(path.join(dir, 'signature'), 64),
    bytes: boundedRead(path.join(dir, 'payload.json'), limit),
  }
}

module.exports = { retainArtifact, readArtifact }
