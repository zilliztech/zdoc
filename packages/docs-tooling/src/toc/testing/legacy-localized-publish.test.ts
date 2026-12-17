// @vitest-environment node
import { createHash } from 'node:crypto'
import { copyFileSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'
import { legacyDualSharedPages } from '../../localized-docs/core/legacy-publish.ts'
import { loadTocPageInventory } from '../adapters/page-inventory.ts'
import type { TocPageInventory } from '../core/types.ts'

// Reproduce from dev@2bc09df925f4, independently of the compatibility set:
// join localized-docs/zh-CN/guides/pages/*/page.yaml to
// generated/zh-CN/manifests/localized-pages/guides/*.json by page ID.
// Keep same-ID shared translations without publish whose receipt has both
// manuals. SHA-256 the compact JSON arrays of sorted IDs and of sorted
// [page, output.manual, path] rows from receipt.outputs, stripping the
// content/zh-CN/{guides,byoc}/ prefix and .md suffix from output.path.
const expectedIds = '0163830a1e99b8639818de1786e9d177334a3ece49db5d78e15678054692c61f'
const expectedOutputs = '87ef620886e717630ee617d7c814988585253197ba3d65e05f64711822e77486'
const repositoryRoot = fileURLToPath(new URL('../../../../../', import.meta.url))
const ids = [...legacyDualSharedPages].sort()

function digest(rows: readonly unknown[]): string {
  return createHash('sha256').update(JSON.stringify(rows)).digest('hex')
}

function publications(inventory: TocPageInventory): string[][] {
  return ids.flatMap(id => {
    const page = inventory.pages.get(id)
    expect(page?.owner, id).toBe('localized-docs')
    const outputs = page?.publish ?? []
    expect(outputs.map(output => output.manual).sort(), id).toEqual(['guides', 'guides-byoc'])
    return outputs.map(({ manual, path }) => [id, manual, path]).sort()
  })
}

it('preserves the exact set of 124 implicit dual publications', () => {
  expect(ids).toHaveLength(124)
  expect(digest(ids)).toBe(expectedIds)
})

it('matches all legacy receipt paths with or without a previous dev snapshot', async () => {
  const root = mkdtempSync(join(tmpdir(), 'toc-legacy-zh-'))
  try {
    // Exercise the real adapter with checked-in YAML only. Other pages and
    // Markdown assets can change independently of this migration baseline.
    for (const id of ids) {
      for (const pages of ['localized-docs/zh-CN/guides/pages', 'shared-docs/guides/pages']) {
        const dir = join(root, pages, id)
        mkdirSync(dir, { recursive: true })
        copyFileSync(join(repositoryRoot, pages, id, 'page.yaml'), join(dir, 'page.yaml'))
      }
    }
    const cold = await loadTocPageInventory({ site: 'zh-CN', repositoryRoot: root })
    const rows = publications(cold)
    expect(digest(rows)).toBe(expectedOutputs)

    // Stale paths must never override the Git config or the historical
    // multi-tenancy directory.
    const warm = await loadTocPageInventory({
      site: 'zh-CN',
      repositoryRoot: root,
      devRoot: join(root, 'dev'),
      snapshotRecords: ids.map(slug => ({
        slug,
        output_paths: [`content/zh-CN/guides/stale/${slug}.md`, `content/zh-CN/byoc/stale/${slug}.md`],
      })),
    })
    expect(publications(warm)).toEqual(rows)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
}, 15_000)
