// @vitest-environment node
import { afterEach, describe, expect, it } from 'vitest'
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { readSharedDocs } from '../commands/build'
import {
  SHARED_CONFIG_LEGACY_DRIFT,
  inspectFragmentsTree,
  resolveGuidesSharedConfigSafe,
} from '../adapters/guides-config'

const dirs: string[] = []
function tempRepo(): string {
  const dir = mkdtempSync(join(tmpdir(), 'guides-config-test-'))
  dirs.push(dir)
  return dir
}
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true })
})

function write(root: string, rel: string, content = '') {
  const full = join(root, rel)
  mkdirSync(join(full, '..'), { recursive: true })
  writeFileSync(full, content)
}

function seedGuidesLayout(repo: string) {
  write(repo, 'shared-docs/guides/source.yaml', 'schema_version: 1\nrepository: https://github.com/milvus-io/milvus-docs\ntrack: v3.0.x\n')
  write(repo, 'shared-docs/guides/links.yaml', '{}\n')
  write(repo, 'shared-docs/guides/presentation/cloud-sdk-tabs.yaml', 'schema_version: 1\ngroup_id: code\ndefault: python\nlanguages:\n  - value: python\n    label: Python\n')
  mkdirSync(join(repo, 'shared-docs/guides/pages'), { recursive: true })
  write(repo, 'config/guides/en/Variables.json', '{"product_name":"Zilliz Cloud"}\n')
  write(repo, 'config/guides/en/product-names.yaml', 'check: [Milvus]\nallow: []\n')
}

describe('guides shared config resolution and legacy drift firewall', () => {
  it('resolves EN shared config from config/guides/en/ and supports --shared-config override', async () => {
    const repo = tempRepo()
    seedGuidesLayout(repo)

    const result = await readSharedDocs(join(repo, 'shared-docs/guides'), repo, [])
    expect('errors' in result).toBe(false)
    if (!('errors' in result)) {
      expect(result.sharedConfigPath).toBe('config/guides/en')
      expect(result.variables).toEqual({ product_name: 'Zilliz Cloud' })
    }

    const overrideDir = join(repo, 'custom-config')
    write(overrideDir, 'Variables.json', '{"product_name":"Override Cloud"}\n')
    write(overrideDir, 'product-names.yaml', 'check: [Milvus]\nallow: []\n')
    const overridden = await readSharedDocs(join(repo, 'shared-docs/guides'), repo, [], overrideDir)
    expect('errors' in overridden).toBe(false)
    if (!('errors' in overridden)) {
      expect(overridden.sharedConfigPath).toBe('custom-config')
      expect(overridden.variables).toEqual({ product_name: 'Override Cloud' })
    }
  })

  it('fails closed with SHARED_CONFIG_LEGACY_DRIFT when both config/guides/en/ and legacy shared-docs/guides/ copies exist', async () => {
    const repo = tempRepo()
    seedGuidesLayout(repo)
    write(repo, 'shared-docs/guides/Variables.json', '{"product_name":"Legacy"}\n')

    const result = await readSharedDocs(join(repo, 'shared-docs/guides'), repo, [])
    expect('errors' in result).toBe(true)
    if ('errors' in result) {
      expect(result.errors[0].code).toBe(SHARED_CONFIG_LEGACY_DRIFT)
      expect(result.errors[0].message).toContain(SHARED_CONFIG_LEGACY_DRIFT)
    }

    const repo2 = tempRepo()
    seedGuidesLayout(repo2)
    write(repo2, 'shared-docs/guides/product-names.yaml', 'check: [Milvus]\nallow: []\n')
    const resolved2 = resolveGuidesSharedConfigSafe({
      site: 'en',
      groupRoot: join(repo2, 'shared-docs/guides'),
      repositoryRoot: repo2,
      channel: 'both',
    })
    expect('errors' in resolved2).toBe(true)
    if ('errors' in resolved2) {
      expect(resolved2.errors[0].code).toBe(SHARED_CONFIG_LEGACY_DRIFT)
    }
  })

  it('fails closed with SHARED_CONFIG_LEGACY_DRIFT when both config/guides/zh-CN/ and legacy localized-docs/zh-CN/guides/ copies exist', () => {
    const repo = tempRepo()
    write(repo, 'config/guides/zh-CN/Variables.json', '{"product_name":"Zilliz Cloud"}\n')
    write(repo, 'localized-docs/zh-CN/guides/Variables.json', '{"product_name":"Legacy"}\n')

    const resolved = resolveGuidesSharedConfigSafe({
      site: 'zh-CN',
      groupRoot: join(repo, 'localized-docs/zh-CN/guides'),
      repositoryRoot: repo,
    })
    expect('errors' in resolved).toBe(true)
    if ('errors' in resolved) {
      expect(resolved.errors[0].code).toBe(SHARED_CONFIG_LEGACY_DRIFT)
    }
  })

  it('handles optional fragments/ safely and rejects symlinks in fragments/', async () => {
    const repo = tempRepo()
    seedGuidesLayout(repo)
    expect(inspectFragmentsTree(join(repo, 'config/guides/en'))).toEqual({ exists: false })

    write(repo, 'config/guides/en/fragments/note.md', 'Safe fragment\n')
    const present = inspectFragmentsTree(join(repo, 'config/guides/en'))
    expect(present.exists).toBe(true)

    write(repo, 'outside.md', 'escape\n')
    symlinkSync(join(repo, 'outside.md'), join(repo, 'config/guides/en/fragments/link.md'))
    const result = await readSharedDocs(join(repo, 'shared-docs/guides'), repo, [])
    expect('errors' in result).toBe(true)
    if ('errors' in result) {
      expect(result.errors[0].code).toBe('SYMLINK_FORBIDDEN')
    }
  })
})
