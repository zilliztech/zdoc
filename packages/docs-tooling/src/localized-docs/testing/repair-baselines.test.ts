// @vitest-environment node
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, expect, it } from 'vitest'
import { cloudPublicationPath } from '../../cloud-docs/core/handoff/receipt.ts'
import { cloudReceiptPath } from '../../cloud-docs/core/receipt.ts'
import { parseRepairArgs, repairBaselines } from '../commands/repair-baselines.ts'
import { computeChannelDigests } from '../core/sections.ts'
import { sha256Hex } from '../core/types.ts'

const dirs: string[] = []
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true })
})

function fixture() {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'repair-baselines-')))
  dirs.push(dir)
  const root = join(dir, 'zh')
  const dev = join(dir, 'dev')
  const file = join(root, 'pages/example/.baseline.json')
  const write = (path: string, text: string) => {
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, text)
  }
  mkdirSync(dev)
  const git = (...args: string[]) => execFileSync('git', ['-C', dev, ...args], { encoding: 'utf8' }).trim()
  git('init', '-q')
  git('config', 'user.name', 'Test')
  git('config', 'user.email', 'test@example.com')
  const commit = (message: string) => {
    git('add', '.')
    git('commit', '-qm', message, '--allow-empty')
    return git('rev-parse', 'HEAD')
  }
  const input = commit('input')
  const body = '# Example\n\nCurrent\n\n<NextChannel action="include">\n\nNext\n\n</NextChannel>\n'
  const mdx = '---\nsidebar_position: 4\n---\n\n' + body
  const channels = computeChannelDigests(body)
  const record = cloudReceiptPath('example')
  const output = { manual: 'guides', path: 'content/en/guides/tutorials/example.md', sha256: sha256Hex(mdx) }
  const baseline = {
    schema_version: 1, page_id: 'example',
    en_baseline: {
      manual: output.manual, cloud_page: 'example', dev_commit: input,
      en_path: output.path, manifest_path: record, file_sha256: output.sha256,
      channels: { current_sha256: channels.currentSha256, next_sha256: channels.nextSha256 },
    },
    zh_reviewed: { source_sha256: sha256Hex('# 示例\n'), reviewed_pr: 42, updated_at: '2026-11-26T08:00:00Z' },
    last_notified_en_sha: null, sections: [],
  }
  write(join(root, 'Variables.json'), '{}')
  write(join(dirname(file), 'page.yaml'), 'schema_version: 1\nmode: incremental\nen_source:\n  manual: guides\n  cloud_page: example\n')
  write(join(dirname(file), 'source.md'), '# 示例\n')
  write(file, JSON.stringify(baseline))
  const publish = (version: string, source = input, outputs = [output]) => {
    const master = version.repeat(40)
    write(join(dev, output.path), mdx)
    write(join(dev, record), JSON.stringify({
      schema_version: 1, page_id: 'example', master_sha: master, dev_commit: source, channel: null,
      source_sha256: sha256Hex('source'), shared_config_sha256: sha256Hex('config'),
      outputs: [{ ...output, channels: { current_sha256: sha256Hex('current'), next_sha256: sha256Hex('next') } }],
    }))
    write(join(dev, cloudPublicationPath()), JSON.stringify({
      schema_version: 1, locale: 'en', group: 'guides', master_commit: master, dev_baseline_commit: input,
      cache_eligible: true, pages: [{ page_url: 'tutorials/example', page: 'example', record, status: 'published', outputs }],
    }))
    return commit('publish ' + version)
  }
  const run = (...args: string[]) => repairBaselines(parseRepairArgs([
    '--root', root, '--dev-git-dir', dev, '--dev-commit', git('rev-parse', 'HEAD'), ...args,
  ]))
  return { input, file, run, publish, commit, baseline, output, read: () => readFileSync(file, 'utf8') }
}

it('plans by default, ignores inherited copies and changes only the locator once', async () => {
  const f = fixture()
  const original = f.read()
  const publication = f.publish('a')
  f.commit('unrelated dev change')
  const plan = await f.run()
  expect(plan.apply).toBe(false)
  expect(plan.repairs).toEqual([{ page: 'example', from: f.input, to: publication }])
  expect(f.read()).toBe(original)
  expect((await f.run('--apply')).repairs).toEqual(plan.repairs)
  expect(f.read()).toBe(original.replace(f.input, publication))
  expect(await f.run('--apply')).toMatchObject({ repairs: [], unresolved: [] })
})

it('leaves missing, different-input and multiply published snapshots unresolved', async () => {
  const f = fixture()
  const original = f.read()
  expect((await f.run('--apply')).unresolved[0].matches).toEqual([])
  f.publish('a', 'd'.repeat(40))
  expect((await f.run('--apply')).unresolved[0].matches).toEqual([])
  const first = f.publish('b')
  const second = f.publish('c')
  expect((await f.run('--apply')).unresolved[0].matches).toEqual([second, first])
  expect(f.read()).toBe(original)
})

it('rejects a publication with conflicting paths for the same manual', async () => {
  const f = fixture()
  f.publish('a', f.input, [f.output, { ...f.output, path: 'content/en/guides/tutorials/other.md' }])
  expect((await f.run('--apply')).unresolved[0].matches).toEqual([])
})

it.each(['current_sha256', 'next_sha256'] as const)('requires the original %s of the stripped body', async key => {
  const f = fixture()
  f.publish('a')
  f.baseline.en_baseline.channels[key] = sha256Hex('different')
  const original = JSON.stringify(f.baseline)
  writeFileSync(f.file, original)
  expect((await f.run('--apply')).unresolved[0].matches).toEqual([])
  expect(f.read()).toBe(original)
})
