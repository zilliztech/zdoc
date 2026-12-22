// git cat-file --batch frames each object by its byte length. Validate the
// requested object and the entire response before callers use a decoded page.
export function decodeGitBlobs(batch: Buffer, objects: readonly { path: string; oid: string }[]) {
  let offset = 0
  const files = objects.map(({ path, oid }) => {
    const end = batch.indexOf(10, offset)
    const header = batch.toString('latin1', offset, end).match(/^([a-f0-9]{40}) blob ([0-9]+)$/u)
    const next = end + 1 + Number(header?.[2])
    if (end < 0 || header?.[1] !== oid || !Number.isSafeInteger(next) || batch[next] !== 10) {
      throw new Error('Invalid pinned Git page blob: ' + path)
    }
    offset = next + 1
    return { path, bytes: batch.subarray(end + 1, next) }
  })
  if (offset !== batch.length) throw new Error('Unexpected trailing Git page data')
  return files
}
