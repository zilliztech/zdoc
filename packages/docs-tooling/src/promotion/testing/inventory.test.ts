// @vitest-environment node
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { expect, it } from 'vitest'
import { alpha, pending, repository, samplePage, samplePath } from '../../features/testing/release-fixture.ts'
import { inventoryCommand } from '../inventory.ts'

function sha(text: string) {
  return createHash('sha256').update(text).digest('hex')
}

it('accepts two exact local commit IDs and rejects ambiguous or write-capable options', () => {
  const { root, commit, git } = repository()
  const master = commit()
  const dev = commit()
  const args = ['inventory', '--master', master, '--dev', dev]
  for (const invalid of [
    [], ['publish'], ['inventory'], [...args, '--master', dev], [...args, '--format', 'html'],
    [...args, '--write'], [...args, 'extra'], [...args.slice(0, -1), 'HEAD'],
    ['inventory', '--master', 'HEAD', '--dev', dev],
    [...args.slice(0, -1), git(['rev-parse', 'HEAD^{tree}'])],
    [...args.slice(0, -1), 'f'.repeat(40)],
  ]) {
    expect(() => inventoryCommand(root, invalid)).toThrow(/promotion inventory|commit/i)
  }
})

it('runs the public command against pinned objects, keeping the checkout, refs and local edits intact', () => {
  const { root, commit, git } = repository()
  const source = samplePath + 'source.md'
  const master = commit({
    ...samplePage, [alpha]: pending,
    'toc/en/guides/index.yaml': 'sections: [{group: Access, file: access.yaml}]',
    'toc/en/guides/access.yaml': 'pages: [sample]',
  })
  const output = 'content/en/guides/tutorials/sample.md'
  const body = '---\ntitle: Sample\nslug: /sample\n---\n\n# Sample\n\n<NextChannel action="include">Preview</NextChannel>\n'
  const receipt = {
    schema_version: 1, page_id: 'sample', master_sha: master, dev_commit: master, channel: null,
    source_sha256: sha(samplePage[source]), shared_config_sha256: 'f'.repeat(64),
    active_features: { current: [], next: ['alpha'] },
    outputs: [{
      manual: 'guides', path: output, sha256: sha(body),
      channels: { current_sha256: sha('# Sample'), next_sha256: sha('# Sample\n\nPreview') },
    }],
  }
  const dev = commit({
    [output]: body,
    'generated/en/manifests/cloud-pages/guides/sample.json': JSON.stringify(receipt),
  })
  writeFileSync(join(root, source), 'uncommitted change')
  writeFileSync(join(root, output), 'uncommitted output')
  const state = () => [git(['show-ref']), git(['status', '--porcelain']), git(['diff'])]
  const before = state()
  const args = ['inventory', '--master', master, '--dev', dev]
  const cli = spawnSync(process.execPath, [resolve('scripts/docs-tooling.js'), 'promotion', ...args], {
    cwd: root, encoding: 'utf8', timeout: 30_000,
  })
  expect(cli.status, cli.stderr).toBe(0)
  const report = JSON.parse(cli.stdout)
  expect(report).toMatchObject({
    master, dev, issues: [], features: [{ id: 'alpha' }], unassigned: [],
    targets: [{ page: 'sample', views: [{ status: 'changed', diff: { unifiedDiff: expect.stringContaining('+Preview') } }] }],
  })
  expect(cli.stdout).toEqual(inventoryCommand(root, args))
  expect(cli.stdout).not.toContain(root)
  const markdown = inventoryCommand(root, [...args, '--format', 'markdown'])
  expect(markdown).toContain('+Preview')
  expect(markdown).not.toContain('uncommitted')
  expect(state()).toEqual(before)
}, 40_000)
