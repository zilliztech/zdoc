// The pilot uses the same Git verifier as the measured reader. This preliminary
// selection cannot authorize a write, and it never receives a writer token.
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
const {loadTypeScript} = createRequire(import.meta.url)('../../lib/load-typescript.js')
const shared = name => loadTypeScript(fileURLToPath(new URL(
  '../../../packages/docs-tooling/src/shared-docs/adapters/updates/' + name + '.ts', import.meta.url)))
const {GitHubReads} = shared('github')
const {englishHistory} = shared('git-skips')
const [repo, dev, id] = process.argv.slice(2)
if (!repo?.startsWith('/') || !/^[a-f0-9]{40}$/.test(dev) || !/^[1-9][0-9]*$/.test(id) ||
    !Number.isSafeInteger(Number(id))) throw Error('Invalid publication query')
const api = new GitHubReads()
const history = englishHistory(api, repo, dev)
const row = await api.get('repos/zilliztech/zdoc/actions/runs/' + id)
if (row.id !== Number(id)) throw Error('Run identity mismatch')
await history.inspect(row)
console.log(JSON.stringify({skip: history.skipped[0] ?? null}))
