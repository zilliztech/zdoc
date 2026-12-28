// @vitest-environment node
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { expect, it } from 'vitest'
import { alpha, pending, released, repository, samplePage, samplePath } from '../../features/testing/release-fixture.ts'
import { inventoryCommand } from '../inventory.ts'

const record = 'generated/en/manifests/cloud-pages/guides/sample.json'
const publication = 'generated/en/manifests/cloud-pages/guides/_publication.json'
function authority(master: string, output: { manual: string; path: string; sha256: string }) {
  return JSON.stringify({
    schema_version: 1, locale: 'en', group: 'guides', master_commit: master, dev_baseline_commit: null,
    cache_eligible: true, pages: [{
      page_url: 'tutorials/sample', page: 'sample', status: 'published', record, outputs: [output],
    }],
  })
}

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
    [record]: JSON.stringify(receipt), [publication]: authority(master, receipt.outputs[0]),
  })
  const promoted = commit({ [alpha]: released })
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
  const waiting = JSON.parse(inventoryCommand(root, ['inventory', '--master', promoted, '--dev', dev]))
  expect(waiting.targets).toMatchObject([{ page: 'sample', views: [{ status: 'waiting-sync' }] }])
  expect(waiting.features).toMatchObject([{ id: 'alpha' }])
  expect(state()).toEqual(before)
}, 40_000)

it('retains a removed whole-page gate until publication catches up', () => {
  const { root, commit } = repository()
  const toc = 'toc/en/guides/access.yaml'
  const text = '# Sample\n\nText'
  const published = commit({
    ...samplePage, [samplePath + 'source.md']: text,
    'toc/en/guides/index.yaml': 'sections: [{group: Access, file: access.yaml}]',
    [toc]: 'pages: [{page: sample, channel: next}]',
  })
  const body = '---\nchannel: next\n---\n\n' + text
  const output = { path: 'content/en/guides/tutorials/sample.md', manual: 'guides', sha256: sha(body) }
  const dev = commit({
    [output.path]: body, [publication]: authority(published, output),
    [record]: JSON.stringify({
      schema_version: 1, page_id: 'sample', master_sha: published, dev_commit: null, channel: 'next',
      source_sha256: sha(text), shared_config_sha256: 'f'.repeat(64),
      outputs: [{ ...output, channels: { current_sha256: sha(text), next_sha256: sha(text) } }],
    }),
  })
  const master = commit({ [toc]: 'pages: [sample]' })
  const args = ['inventory', '--master', master, '--dev', dev]
  expect(JSON.parse(inventoryCommand(root, args)).targets).toMatchObject([
    { page: 'sample', views: [{ status: 'waiting-sync' }], bindings: [{ kind: 'channel', revision: published }] },
  ])
  expect(inventoryCommand(root, [...args, '--format', 'markdown'])).toContain(published + '/' + toc)
  const fallback = JSON.parse(authority(master, output))
  fallback.pages[0].status = 'fallback'
  const retained = commit({ [publication]: JSON.stringify(fallback) })
  expect(JSON.parse(inventoryCommand(root, [...args.slice(0, -1), retained])).targets).toMatchObject([
    { page: 'sample', views: [{ status: 'unverified' }], bindings: [{ kind: 'channel', revision: published }] },
  ])
  const updated = { ...output, sha256: sha(text) }
  const current = commit({
    [output.path]: text, [publication]: authority(master, updated),
    [record]: JSON.stringify({
      schema_version: 1, page_id: 'sample', master_sha: master, dev_commit: null, channel: null,
      source_sha256: sha(text), shared_config_sha256: 'f'.repeat(64),
      outputs: [{ ...updated, channels: { current_sha256: sha(text), next_sha256: sha(text) } }],
    }),
  })
  expect(JSON.parse(inventoryCommand(root, [...args.slice(0, -1), current])).targets).toEqual([])
}, 20_000)

it('checks newly gated routes against previously ungated product mounts', () => {
  const { root, commit } = repository()
  const toc = 'toc/en/guides/access.yaml'
  const text = '# Sample\n\nText'
  const published = commit({
    [samplePath + 'source.md']: text,
    [samplePath + 'page.yaml']: 'schema_version: 1\npublish:\n' +
      '  - {manual: guides, path: tutorials/sample}\n  - {manual: guides-byoc, path: other/sample}\n',
    'toc/en/guides/index.yaml': 'sections: [{group: Access, file: access.yaml}]',
    [toc]: 'pages: [sample]',
  })
  const body = '---\ntitle: Sample\n---\n\n' + text
  const outputs = [
    { manual: 'guides', path: 'content/en/guides/tutorials/sample.md', sha256: sha(body) },
    { manual: 'guides-byoc', path: 'content/en/byoc/other/sample.md', sha256: sha(body) },
  ]
  const manifest = JSON.parse(authority(published, outputs[0]))
  manifest.pages[0].outputs = outputs
  const dev = commit({
    [outputs[0].path]: body, [outputs[1].path]: body, [publication]: JSON.stringify(manifest),
    [record]: JSON.stringify({
      schema_version: 1, page_id: 'sample', master_sha: published, dev_commit: null, channel: null,
      source_sha256: sha(text), shared_config_sha256: 'f'.repeat(64),
      outputs: outputs.map(o => ({ ...o, channels: { current_sha256: sha(text), next_sha256: sha(text) } })),
    }),
  })
  const master = commit({
    [toc]: 'pages: [{page: sample, targets: [saas], channel: next}, {page: sample, targets: [paas]}]',
  })
  const report = JSON.parse(inventoryCommand(root, ['inventory', '--master', master, '--dev', dev]))
  expect(report.issues).toEqual([])
  expect(report.targets).toMatchObject([{ views: [
    { product: 'SaaS', status: 'waiting-sync' }, { product: 'BYOC', status: 'unchanged' },
  ] }])
})

it('retains dropped product routes and isolates fallback evidence by manual', () => {
  const { root, commit } = repository()
  const toc = 'toc/en/guides/access.yaml'
  const text = '# Sample\n\nText'
  const published = commit({
    [samplePath + 'source.md']: text,
    [samplePath + 'page.yaml']: 'schema_version: 1\npublish:\n' +
      '  - {manual: guides, path: tutorials/sample}\n  - {manual: guides-byoc, path: other/sample}\n',
    'toc/en/guides/index.yaml': 'sections: [{group: Access, file: access.yaml}]',
    [toc]: 'pages: [{page: sample, targets: [saas], channel: next}, {page: sample, targets: [paas]}]',
  })
  const body = '---\ntitle: Sample\n---\n\n' + text
  const outputs = [
    { manual: 'guides', path: 'content/en/guides/tutorials/sample.md', sha256: sha(body) },
    { manual: 'guides-byoc', path: 'content/en/byoc/other/sample.md', sha256: sha(body) },
  ]
  const manifest = JSON.parse(authority(published, outputs[0]))
  manifest.pages[0].outputs = outputs
  const receipt = {
    schema_version: 1, page_id: 'sample', master_sha: published, dev_commit: null, channel: null,
    source_sha256: sha(text), shared_config_sha256: 'f'.repeat(64),
    outputs: outputs.map(o => ({ ...o, channels: { current_sha256: sha(text), next_sha256: sha(text) } })),
  }
  const dev = commit({
    [outputs[0].path]: body, [outputs[1].path]: body, [publication]: JSON.stringify(manifest),
    [record]: JSON.stringify(receipt),
  })
  const master = commit({ [toc]: 'pages: [{page: sample, targets: [paas]}]' })
  const read = (sha: string) => JSON.parse(inventoryCommand(root, ['inventory', '--master', master, '--dev', sha]))
  expect(read(dev).targets).toMatchObject([{ views: [
    { product: 'SaaS', status: 'waiting-sync' }, { product: 'BYOC', status: 'unchanged' },
  ] }])
  manifest.pages[0].status = 'fallback'
  manifest.master_commit = master
  receipt.outputs[1].sha256 = 'invalid'
  const fallback = commit({ [publication]: JSON.stringify(manifest), [record]: JSON.stringify(receipt) })
  expect(read(fallback).targets).toMatchObject([{ bindings: [{ revision: published }], views: [
    { product: 'SaaS', status: 'unverified' }, { product: 'BYOC', status: 'unverified' },
  ] }])
}, 20_000)

it('keeps a retired feature grouped until the new TOC reaches dev', () => {
  const { root, commit } = repository()
  const text = '# Sample\n\nText'
  const published = commit({
    ...samplePage, [samplePath + 'source.md']: text, [alpha]: pending,
    'toc/en/guides/index.yaml': 'sections: [{group: Access, file: access.yaml}]',
    'toc/en/guides/access.yaml': 'pages: [{page: sample, retired_by: alpha}]',
  })
  const body = '---\nchannel: retire-in-next\n---\n\n' + text
  const output = { path: 'content/en/guides/tutorials/sample.md', manual: 'guides', sha256: sha(body) }
  const dev = commit({
    [output.path]: body, [publication]: authority(published, output),
    [record]: JSON.stringify({
      schema_version: 1, page_id: 'sample', master_sha: published, dev_commit: null, channel: 'retire-in-next',
      source_sha256: sha(text), shared_config_sha256: 'f'.repeat(64),
      outputs: [{ ...output, channels: { current_sha256: sha(text), next_sha256: sha(text) } }],
    }),
  })
  const master = commit({ [alpha]: released })
  const report = JSON.parse(inventoryCommand(root, ['inventory', '--master', master, '--dev', dev]))
  expect(report.features).toMatchObject([{ id: 'alpha', targets: ['en/cloud/sample'] }])
  expect(report.releaseUnits).toEqual([])
  expect(report.targets).toMatchObject([{ bindings: [{ revision: published }], views: [{ status: 'waiting-sync' }] }])
})
