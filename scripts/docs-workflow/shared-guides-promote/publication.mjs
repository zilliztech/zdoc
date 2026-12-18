// The read-only publication job never receives Jenkins credentials, a writer
// token or the candidate patch. Its output pins the decision to the exact result.
import { createHash } from 'node:crypto'
import { appendFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { isDeepStrictEqual } from 'node:util'
import { readCurrentUat } from './deployment.mjs'

const { loadTypeScript } = createRequire(import.meta.url)('../../lib/load-typescript.js')
const shared = file => loadTypeScript(fileURLToPath(new URL('../../../packages/docs-tooling/src/shared-docs/' + file, import.meta.url)))
const { GitLinkInputReader } = shared('adapters/links-input.ts')
const { sharedReceiptPath, validateSharedReceipt } = shared('core/handoff/source-state.ts')
const { parseStrictJson } = shared('core/updates/canonical.ts')
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex')

export async function verifyPromotionPublication(request, { workspace, masterSha, authenticate, readUat = readCurrentUat }) {
  if (!request || request.master !== masterSha || !/^[a-f0-9]{64}$/.test(request.resultSha256) ||
      !Array.isArray(request.pages) || !request.pages.length ||
      new Set(request.pages.map(row => row.page)).size !== request.pages.length) throw Error('Unbound promotion result')

  const publication = await authenticate(workspace, request.dev)
  const reader = new GitLinkInputReader(workspace)
  if (!await reader.isAncestor(publication.masterSha, masterSha)) throw Error('Publication is outside the pinned master history')
  if (!await reader.isAncestor(publication.enCommitSha, request.deployed) || !await reader.isAncestor(request.deployed, request.dev)) {
    throw Error('English UAT must contain the latest authenticated English publication and belong to pinned dev')
  }

  // A repeated next pin alone says nothing about new images or rebuilt outputs.
  for (const { page, receipt } of request.pages) {
    const bytes = await reader.readBytes(publication.enCommitSha, sharedReceiptPath('guides', page))
    if (sha256(bytes) !== receipt) throw Error(`${page}: published receipt differs from English UAT`)
    const { inputs, outputs } = validateSharedReceipt(parseStrictJson(bytes), { group: 'guides', page })
    if (!await reader.isAncestor(inputs.zdoc.commit, publication.masterSha) ||
        !await reader.isAncestor(inputs.dev.commit, publication.enCommitSha)) {
      throw Error(`${page}: receipt inputs are outside the authenticated publication history`)
    }
    for (const manual of ['guides', 'guides-byoc']) {
      const output = outputs.find(item => item.manual === manual)
      if (!output || output.sha256 !== sha256(await reader.readBytes(publication.enCommitSha, output.path))) {
        throw Error(`${page}: ${manual} publication differs from English UAT`)
      }
    }
  }
  if (request.uat && !isDeepStrictEqual(await readUat(String(request.uat.github.botId)), request.uat)) {
    throw Error('English UAT deployment changed during publication verification')
  }
  return { ...publication, resultSha256: request.resultSha256 }
}

async function main(env) {
  const { GitHubReads } = shared('adapters/updates/github.ts')
  const { authenticateGuidesPublication } = shared('adapters/updates/selected-lifecycle.ts')
  const request = parseStrictJson(Buffer.from(env.PROMOTION_VERIFICATION))
  const proof = await verifyPromotionPublication(request, {
    workspace: env.GITHUB_WORKSPACE, masterSha: env.GITHUB_SHA,
    async authenticate(repo, dev) {
      try { return await authenticateGuidesPublication(new GitHubReads(), repo, dev) }
      finally { delete env.GH_TOKEN }
    },
  })
  appendFileSync(env.GITHUB_STEP_SUMMARY,
    `English publication verified from [${proof.kind} run ${proof.runId}](https://github.com/zilliztech/zdoc/actions/runs/${proof.runId}) at \`${proof.enCommitSha}\`.\n`)
  appendFileSync(env.GITHUB_OUTPUT, 'publication=' + JSON.stringify(proof) + '\n')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main(process.env)
}
