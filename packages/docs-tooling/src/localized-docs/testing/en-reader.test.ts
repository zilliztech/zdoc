// @vitest-environment node
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { computeChannelDigests } from '../core/sections.ts'
import { stripEnShell } from '../core/strip-en.ts'
import { sha256Hex } from '../core/types.ts'
import { readVerifiedEnSnapshot } from '../adapters/en-reader.ts'

const tempDirs: string[] = []

function makeTempDir(prefix = 'localized-en-reader-'): string {
  const dir = realpathSync(mkdtempSync(path.join(tmpdir(), prefix)))
  tempDirs.push(dir)
  return dir
}

function writeRel(root: string, rel: string, content: string): void {
  const full = path.join(root, rel)
  mkdirSync(path.dirname(full), { recursive: true })
  writeFileSync(full, content, 'utf8')
}

afterEach(() => {
  while (tempDirs.length > 0) {
    rmSync(tempDirs.pop()!, { recursive: true, force: true })
  }
})

describe('readVerifiedEnSnapshot with cloud_page CloudPageReceipt', () => {
  it('verifies CloudPageReceipt digests and channel for guides and guides-byoc outputs', async () => {
    const devRoot = makeTempDir()
    const git = (...args: string[]) => execFileSync('git', ['-C', devRoot, ...args], { encoding: 'utf8' }).trim()
    git('init', '--quiet', '--initial-branch=dev')
    git('config', 'user.name', 'Test')
    git('config', 'user.email', 'test@example.com')
    git('commit', '--quiet', '--allow-empty', '-m', 'input')
    const inputCommit = git('rev-parse', 'HEAD')
    const masterSha = 'b'.repeat(64)
    const saasMdx = '---\ntitle: "Billing | Cloud"\nslug: /billing-overview\n---\n\n# Billing Overview\n\nSaaS billing.\n'
    const byocMdx = '---\ntitle: "Billing | BYOC"\nslug: /billing-overview\n---\n\n# Billing Overview\n\nBYOC billing.\n'
    const saasStripped = stripEnShell(saasMdx)
    const byocStripped = stripEnShell(byocMdx)
    if ('errors' in saasStripped || 'errors' in byocStripped) throw new Error('strip failed')

    const saasDigests = computeChannelDigests(saasStripped.body)
    const byocDigests = computeChannelDigests(byocStripped.body)
    const receiptPath = 'generated/en/manifests/cloud-pages/guides/billing-overview.json'
    const saasPath = 'content/en/guides/tutorials/billing-overview.md'
    const byocPath = 'content/en/byoc/tutorials/billing-overview.md'

    writeRel(devRoot, saasPath, saasMdx)
    writeRel(devRoot, byocPath, byocMdx)
    writeRel(
      devRoot,
      receiptPath,
      JSON.stringify({
        schema_version: 1,
        page_id: 'billing-overview',
        master_sha: 'c'.repeat(40),
        dev_commit: inputCommit,
        channel: 'next',
        source_sha256: masterSha,
        shared_config_sha256: 'd'.repeat(64),
        outputs: [
          {
            manual: 'guides',
            path: saasPath,
            sha256: sha256Hex(saasMdx),
            channels: { current_sha256: saasDigests.currentSha256, next_sha256: saasDigests.nextSha256 },
          },
          {
            manual: 'guides-byoc',
            path: byocPath,
            sha256: sha256Hex(byocMdx),
            channels: { current_sha256: byocDigests.currentSha256, next_sha256: byocDigests.nextSha256 },
          },
        ],
      }),
    )

    const options = { devRoot, manual: 'guides', cloudPage: 'billing-overview', requireReceipt: true } as const
    // The input commit lacks both files. Even a committed receipt is insufficient without its MDX.
    expect(await readVerifiedEnSnapshot(options)).toMatchObject({ errors: [{ code: 'EN_PROVENANCE_INVALID' }] })
    git('add', receiptPath)
    git('commit', '--quiet', '-m', 'receipt only')
    expect(await readVerifiedEnSnapshot(options)).toMatchObject({ errors: [{ code: 'EN_PROVENANCE_INVALID' }] })
    git('add', saasPath, byocPath)
    git('commit', '--quiet', '-m', 'published EN')
    const devCommit = git('rev-parse', 'HEAD')
    for (const devCommit of [inputCommit, 'c'.repeat(40)]) {
      expect(await readVerifiedEnSnapshot({ ...options, devCommit })).toMatchObject({
        errors: [{ code: 'EN_PROVENANCE_INVALID' }],
      })
    }
    const saasSnap = await readVerifiedEnSnapshot(options)
    expect('snapshot' in saasSnap).toBe(true)
    if ('snapshot' in saasSnap) {
      expect(saasSnap.snapshot.provenance.provenanceMode).toBe('cloud-receipt')
      expect(saasSnap.snapshot.provenance.cloudPage).toBe('billing-overview')
      expect(saasSnap.snapshot.provenance.manual).toBe('guides')
      expect(saasSnap.snapshot.provenance.devCommit).toBe(devCommit)
      expect(saasSnap.snapshot.provenance.receiptChannel).toBe('next')
      expect(saasSnap.snapshot.provenance.enPath).toBe(saasPath)
      expect(saasSnap.snapshot.provenance.manifestPath).toBe(
        'generated/en/manifests/cloud-pages/guides/billing-overview.json',
      )
    }

    const byocSnap = await readVerifiedEnSnapshot({
      devRoot,
      manual: 'guides-byoc',
      cloudPage: 'billing-overview',
      requireReceipt: true,
    })
    expect('snapshot' in byocSnap).toBe(true)
    if ('snapshot' in byocSnap) {
      expect(byocSnap.snapshot.provenance.provenanceMode).toBe('cloud-receipt')
      expect(byocSnap.snapshot.provenance.manual).toBe('guides-byoc')
      expect(byocSnap.snapshot.provenance.enPath).toBe(byocPath)
    }

    // A modified receipt still parses and matches the MDX but does not belong to HEAD.
    const receipt = git('show', `HEAD:${receiptPath}`)
    writeRel(devRoot, receiptPath, `${receipt}\n`)
    expect(await readVerifiedEnSnapshot(options)).toMatchObject({ errors: [{ code: 'EN_PROVENANCE_INVALID' }] })

    // Mutated EN file fails with EN_DIGEST_MISMATCH
    writeRel(devRoot, byocPath, `${byocMdx}\ntampered\n`)
    const tampered = await readVerifiedEnSnapshot({
      devRoot,
      manual: 'guides-byoc',
      cloudPage: 'billing-overview',
      requireReceipt: true,
    })
    expect('errors' in tampered && tampered.errors[0].code).toBe('EN_DIGEST_MISMATCH')
  })

  it('rejects both or neither sharedPage/cloudPage and symlinks in CloudPageReceipt paths', async () => {
    const devRoot = makeTempDir()
    const both = await readVerifiedEnSnapshot({
      devRoot,
      manual: 'guides',
      sharedPage: 'a',
      cloudPage: 'a',
    })
    expect('errors' in both && both.errors[0].code).toBe('EN_PROVENANCE_INVALID')

    const neither = await readVerifiedEnSnapshot({ devRoot, manual: 'guides' })
    expect('errors' in neither && neither.errors[0].code).toBe('EN_PROVENANCE_INVALID')

    const outside = path.join(makeTempDir(), 'leak.json')
    writeFileSync(outside, '{}', 'utf8')
    mkdirSync(path.join(devRoot, 'generated/en/manifests/cloud-pages/guides'), { recursive: true })
    symlinkSync(outside, path.join(devRoot, 'generated/en/manifests/cloud-pages/guides/symlink-page.json'))
    const symRes = await readVerifiedEnSnapshot({
      devRoot,
      manual: 'guides',
      cloudPage: 'symlink-page',
      requireReceipt: true,
    })
    expect('errors' in symRes && symRes.errors[0].code).toBe('EN_PROVENANCE_INVALID')
  })
})
