import {isDeepStrictEqual} from 'node:util'
import {GitLinkInputReader} from '../links-input'
import type {ReadonlyGitHub} from './github'
import type {SkippedPublication} from './batch-collection-contract'
import {readGitCandidate} from './git-publication-binding'
import {verifyNonEnglishPublication} from './git-publication'

/** Each skipped run needs a real ZIP and an independently verified dev commit.
 * Never infer English continuity from a pin, a missing upload or a null field. */
export function englishHistory(source: ReadonlyGitHub, repo: string, dev: string) {
  const skipped: SkippedPublication[] = []
  const baselines: string[] = []
  const seen = new Set<number>()
  async function inspect(row: Record<string, any>) {
    const {binding, doc} = await readGitCandidate(source, row)
    if (doc.en_commit_sha !== null) return false
    if (skipped.length >= 20 || skipped.some(item => item.runId === row.id)) throw Error('GUIDES_SKIP_AMBIGUOUS')
    await verifyNonEnglishPublication({...doc, en_commit_sha: null}, repo, dev)
    baselines.push(doc.dev_baseline_sha)
    skipped.push(binding)
    return true
  }
  const api: ReadonlyGitHub = {
    get: path => source.get(path), zip: (id, max) => source.zip(id, max),
    async nonEnglish(row) {
      const prior = skipped.find(item => item.runId === row.id)
      if (seen.has(row.id)) return false
      if (prior) {
        const {binding} = await readGitCandidate(source, row)
        if (!isDeepStrictEqual(prior, binding)) return false
      } else if (!await inspect(row)) return false
      seen.add(row.id)
      return true
    },
  }
  async function finish(en: string) {
    const reader = new GitLinkInputReader(repo)
    for (const base of baselines) {
      if (!await reader.isAncestor(en, base)) throw Error('GUIDES_SKIP_ANCESTRY_UNPROVEN')
    }
    if (seen.size !== skipped.length) throw Error('GUIDES_SKIP_AMBIGUOUS')
    return skipped.length ? {skipped} : {}
  }
  return {api, inspect, skipped, finish}
}
