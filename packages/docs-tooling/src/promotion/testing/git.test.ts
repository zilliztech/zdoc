// @vitest-environment node
import { symlinkSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { repository } from '../../features/testing/release-fixture.ts'
import { readFiles } from '../git.ts'

it('reads only literal entries, respecting the revision, filter and directory boundaries', () => {
  const { root, commit } = repository()
  const sha = commit({ 'x/page.md': 'first', 'x/data.yaml': 'extra', 'y/page.md': 'other' })
  commit({ 'x/page.md': 'second' })
  expect([...readFiles(root, sha, ['x/'], name => name.endsWith('.md'))]).toEqual([['x/page.md', 'first']])
  expect([...readFiles(root, sha, ['x/page.md', 'y/page.md', 'missing'])]).toHaveLength(2)
  expect(readFiles(root, sha, []).size).toBe(0)
  expect(readFiles(root, sha, ['*/page.md']).size).toBe(0)
  expect(() => readFiles(root, 'HEAD', ['x'])).toThrow()
  expect(() => readFiles(root, sha, ['../file'])).toThrow()
})

it('never reads through links or returns binary data as text', () => {
  const { root, commit } = repository()
  symlinkSync('/etc/passwd', join(root, 'link'))
  const sha = commit({ binary: 'x\0y', text: '你好' })
  expect(() => readFiles(root, sha, ['link'])).toThrow()
  expect(() => readFiles(root, sha, ['binary'])).toThrow()
  expect(readFiles(root, sha, ['text']).get('text')).toBe('你好')
})
