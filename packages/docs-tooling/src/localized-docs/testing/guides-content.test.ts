// @vitest-environment node
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'
import { readLocalizedGroup } from '../adapters/fs-reader.ts'

it('uses the PyMilvus BulkWriter append_row API in Chinese StructArray guidance', async () => {
  const root = fileURLToPath(new URL('../../../../../localized-docs/zh-CN/guides', import.meta.url))
  const { pages, errors } = await readLocalizedGroup({ root })
  expect(errors).toEqual([])

  // Both shared and cloud English sources have used the nonexistent add_row spelling.
  const wrongCalls = pages.filter(({ sourceMdText: text }) =>
    text && text.includes('StructArray') && text.includes('BulkWriter') && /\badd_row\s*\(/.test(text),
  )
  expect(wrongCalls.map(page => page.pageId)).toEqual([])
})
