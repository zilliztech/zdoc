// @vitest-environment node
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'
import { parseFeatureCatalog } from '../schema.ts'
import { createCloudCompileAdapters } from '../../cloud-docs/adapters/code-variant-filter.ts'
import { DEFAULT_CLOUD_BETA_VALUES, readCloudGroup } from '../../cloud-docs/adapters/fs-reader.ts'
import { createCloudPreprocessAdapter } from '../../cloud-docs/adapters/md2md.ts'
import { compileCloudPage } from '../../cloud-docs/core/compile.ts'
import { projectCurrentNext } from '../../cloud-docs/core/project-channel.ts'
import { validateCloudPageReceipt } from '../../cloud-docs/core/receipt.ts'
import { planGuidesIncrementalPublish } from '../../toc/core/incremental-plan.ts'

const path = 'releases/features/a.yaml'

it('a manifest-only edit reaches both sites including navigation', () => {
  const plan = planGuidesIncrementalPublish({ changedPaths: [path] })
  expect(plan.route).toBe('guides-only')
  for (const site of [plan.en, plan.zh]) {
    expect(site).toMatchObject({ affected: true, tocChanged: true, rebuildAll: true })
  }
  expect(plan.en.needsUpstreamMilvusRepo).toBe(true)
  expect(planGuidesIncrementalPublish({ changedPaths: ['packages/docs-tooling/src/features/project.ts'] }).route).toBe('mixed')
})

it('compiles SaaS and BYOC with A promoted, B pending and unrelated fixes visible on both channels', async () => {
  const root = fileURLToPath(new URL('../../cloud-docs/testing/fixtures', import.meta.url))
  const group = await readCloudGroup({ root })
  const page = group.pages.find(p => p.pageId === 'sample-guide')!
  const adapters = createCloudCompileAdapters(createCloudPreprocessAdapter(group))
  const sourceMdText = [
    '# Sample Cloud Guide', 'Common correction.',
    '<Feature id="a">', 'New account instructions.', '</Feature>',
    '<Feature id="b">', 'Unreleased retention.', '</Feature>',
  ].join('\n\n')
  const input = {
    pageId: page.pageId, pageYamlText: page.pageYamlText, sourceMdText,
    variablesJsonText: group.variablesJsonText, betaValues: DEFAULT_CLOUD_BETA_VALUES, adapters,
  }
  const missing = await compileCloudPage(input)
  expect(missing).toMatchObject({ errors: [{ code: 'FEATURE_UNKNOWN_ID' }] })
  for (const stage of ['next', 'current']) {
    const features = parseFeatureCatalog(new Map([
      [path, `id: a\nstage: ${stage}\nsummary: Account feature`],
      ['releases/features/b.yaml', 'id: b\nstage: next\nsummary: Retention'],
    ]))
    const result = await compileCloudPage({ ...input, features })
    if ('errors' in result) throw Error(JSON.stringify(result.errors))
    const receipt = validateCloudPageReceipt(result.receipt)
    expect(receipt.active_features).toEqual({ current: stage === 'current' ? ['a'] : [], next: ['a', 'b'] })
    expect(() => validateCloudPageReceipt({ ...receipt, active_features: { current: ['b'], next: [] } })).toThrow()
    expect(result.outputs).toHaveLength(2)
    for (const output of result.outputs) {
      expect(output.mdx).not.toContain('<Feature')
      const { currentMarkdown, nextMarkdown } = projectCurrentNext(output.mdx)
      expect(currentMarkdown).toContain('Common correction.')
      expect(currentMarkdown.includes('New account instructions.')).toBe(stage === 'current')
      expect(currentMarkdown).not.toContain('Unreleased retention.')
      expect(nextMarkdown).toContain('New account instructions.')
      expect(nextMarkdown).toContain('Unreleased retention.')
    }
  }
})
