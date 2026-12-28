// @vitest-environment node
import { expect, it, vi } from 'vitest'
import { readFiles } from '../git.ts'
import { scanReferenceManuals } from '../reference-manuals.ts'

vi.mock('../git.ts', () => ({ readFiles: vi.fn() }))

const master = 'a'.repeat(40)
const dev = 'b'.repeat(40)
const en = 'content/en/reference/cli/cli/'
const zh = 'content/zh-CN/reference/cli/cli/'
const intro = '---\ntitle: CLI\n---\n\n# CLI\n\n'
const marked = intro + '<NextChannel action="include">\nComing soon\n</NextChannel>\n'

function scan(input: string, devPages: Record<string, string>) {
  vi.mocked(readFiles).mockImplementation((_root, sha, paths, include = () => true) => {
    const data = sha === master ? { [en + 'Overview.md']: input } : devPages
    return new Map(Object.entries(data).filter(([file]) =>
      paths.some(p => p.endsWith('/') ? file.startsWith(p) : file === p) && include(file)))
  })
  return scanReferenceManuals('.', master, dev)[0]
}

it('keeps a removed command and all marked languages once, including a damaged translation', () => {
  const output = 'group/Deleted.md'
  const result = scan(intro, {
    [en + output]: marked, [zh + output]: marked.replace('</NextChannel>', ''),
    [en + 'Ordinary.md']: intro + 'plain text',
  })
  expect(result.candidates).toHaveLength(1)
  expect(result.candidates[0]).toMatchObject({
    id: 'cli/' + output, file: en + output, revision: dev,
    views: [{ language: 'en', status: 'waiting-sync' }, { language: 'zh-CN', status: 'unverified' }],
  })
})

it.each([marked.replace('</NextChannel>', ''), marked.replace('CLI\n---', 'CLI\n--')])(
  'keeps damaged outputs visible even after removal of the last source marker', broken => {
    for (const input of [marked, intro]) {
      const result = scan(input, { [en + 'Overview.md']: broken })
      expect(result.candidates).toHaveLength(1)
      expect(result.candidates[0].views[0].status).toBe('unverified')
    }
  })
