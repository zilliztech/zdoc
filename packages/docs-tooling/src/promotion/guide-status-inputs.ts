import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import { cloudReceiptPath, devOutputPathForTarget } from '../cloud-docs/core/handoff/receipt.ts'
import { sha256Hex, type CloudManual, type CloudPageReceipt } from '../cloud-docs/core/types.ts'
import { resolvePinnedGuidesPathsFromTree } from '../shared-docs/core/guides-config.ts'
import { parseStrictJson } from '../shared-docs/core/updates/canonical.ts'
import { readFiles } from './git.ts'
import { pinned, pinnedCatalog } from './git-reader.ts'
import { productText, templates } from './guide-risk.ts'
import type { guideSnapshot } from './sources.ts'
import type { GuideOutput, GuideSource, ScanIssue } from './types.ts'

const tabs = 'shared-docs/guides/presentation/cloud-sdk-tabs.yaml'

// Match readPinnedCloudConfigTexts with the offline Git reader. A per-page
// receipt may be older than the publication that retained it.
function config(root: string, sha: string) {
  const files = readFiles(root, sha, ['config/guides/en/', tabs, 'shared-docs/guides/Variables.json',
    'shared-docs/guides/product-names.yaml', 'shared-docs/guides/fragments/'])
  const paths = resolvePinnedGuidesPathsFromTree('en', files.keys())
  const variables = files.get(paths.variablesPath)
  if (paths.mode !== 'canonical' || !variables) throw new Error('Missing canonical guide variables')
  const features = pinnedCatalog(root, sha)
  const optional = (file?: string) => file && files.has(file) ? sha256Hex(files.get(file)!) : null
  const fragments = [...files].filter(([path]) => path.startsWith(paths.fragmentsPrefix))
    .map(([path, text]) => [path.slice(paths.fragmentsPrefix.length), sha256Hex(text)])
    .sort(([a], [b]) => a.localeCompare(b))
  const values = {
    variablesPath: paths.variablesPath, variablesSha256: sha256Hex(variables),
    productNamesPath: paths.productNamesPath ?? null, productNamesSha256: optional(paths.productNamesPath),
    tabsRulesSha256: optional(tabs), fragments,
  }
  const digest = sha256Hex(JSON.stringify({ ...(features.size ? { features: [...features.values()] } : {}), ...values }))
  return { digest, ...values }
}

type Snapshot = ReturnType<typeof guideSnapshot>
function expand(root: string, sha: string, source: GuideSource, manual: CloudManual, snapshot: Snapshot) {
  const input = snapshot.projections.get(source.page)!
  const dir = mkdtempSync(join(tmpdir(), 'guide-status-'))
  try {
    const issues: ScanIssue[] = []
    const apply = templates(root, sha, dir, 'status', issues)
    const project = (text: string) => {
      const result = apply(productText(text, source.file, manual), source.file)
      if (issues.length || result.issue || result.markdown === undefined) throw new Error('Unverified expansion')
      return result.markdown
    }
    return JSON.stringify([project(input.currentMarkdown), project(input.nextMarkdown)])
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

// The publication may retain an older page receipt. Verify that receipt against
// its own authoring commit before interpreting differences from selected master.
export function checkCloudInputs(root: string, master: string, snapshotAt: (sha: string) => Snapshot | undefined) {
  const cache = new Map<string, ReturnType<typeof config>>()
  function at(sha: string) {
    if (!cache.has(sha)) cache.set(sha, config(root, sha))
    return cache.get(sha)!
  }
  return (commit: string, source: GuideSource, output: GuideOutput) => {
    if (output.status === 'unverified') return 'unverified'
    try {
      const snapshot = snapshotAt(master)
      const { manual } = output
      const path = cloudReceiptPath(source.page)
      const text = readFiles(root, commit, [path]).get(path)
      if (!text || !snapshot) return 'unverified'
      // readGuideOutputs already validated the receipt and this manual's output.
      const receipt = parseStrictJson(Buffer.from(text)) as CloudPageReceipt
      const pin = receipt.master_sha
      if (!pin || !pinned.test(pin) || at(pin).digest !== receipt.shared_config_sha256) return 'unverified'
      const historical = snapshotAt(pin)?.scan.sources.find(row => row.page === source.page)
      const target = historical?.publish.find(row => row.manual === manual)
      if (!historical || !target || devOutputPathForTarget(manual, target.path) !== output.path ||
          historical.sourceSha256 !== receipt.source_sha256 || historical.channel !== receipt.channel ||
          !isDeepStrictEqual(historical.activeFeatures, receipt.active_features ?? { current: [], next: [] })) {
        return 'unverified'
      }
      if (output.status === 'waiting-sync') return 'waiting-sync'
      const previous = at(pin), selected = at(master)
      if (previous.tabsRulesSha256 !== selected.tabsRulesSha256) return 'unverified'
      if (previous.variablesSha256 === selected.variablesSha256 &&
          JSON.stringify(previous.fragments) === JSON.stringify(selected.fragments)) return 'verified'
      return expand(root, pin, source, manual, snapshot) === expand(root, master, source, manual, snapshot)
        ? 'verified' : 'waiting-sync'
    } catch { return 'unverified' }
  }
}
