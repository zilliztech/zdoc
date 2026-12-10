// @vitest-environment node
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {mkdtempSync, readFileSync, realpathSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {describe, expect, it} from 'vitest'
import {computePortableToolsetSections, computePortableToolsetSha256, extractValidatedShardTar} from '../../adapters/updates/batch-collection'
import {BatchShardManifestSchema} from '../../adapters/updates/batch-collection-contract'

const hash = (bytes: Buffer | string) => createHash('sha256').update(bytes).digest('hex')

function makeTemp(prefix: string) {
  return mkdtempSync(join(realpathSync(tmpdir()), prefix))
}

function makeTar(tarPath: string, pythonSnippet: string) {
  execFileSync('/usr/bin/python3', ['-B', '-c', pythonSnippet, tarPath], {
    env: {PATH: '/usr/bin:/bin', LC_ALL: 'C', PYTHONNOUSERSITE: '1'},
  })
}

describe('batch shard archive extraction and schema', () => {
  it('extracts a valid USTAR shard archive including 0-byte CAS blobs', () => {
    const dir = makeTemp('zdoc-shard-ok-')
    try {
      const payload = Buffer.from('{"ok":true}')
      const sha = hash(payload)
      const emptySha = hash(Buffer.alloc(0))
      const tarPath = join(dir, 'shard.tar')
      makeTar(tarPath, `
import io, sys, tarfile
with tarfile.open(sys.argv[1], 'w:', format=tarfile.USTAR_FORMAT) as tf:
    for name, data in [('shard-manifest.json', b'{"kind":"guides-batch-shard-v1"}'), ('blobs/${sha}', b'{"ok":true}'), ('blobs/${emptySha}', b'')]:
        info = tarfile.TarInfo(name)
        info.size = len(data)
        info.mode = 0o600
        tf.addfile(info, io.BytesIO(data))
`)
      const {extractDir, blobPaths} = extractValidatedShardTar(tarPath, dir)
      try {
        expect(blobPaths).toEqual([`blobs/${sha}`, `blobs/${emptySha}`].sort())
        expect(readFileSync(join(extractDir, 'shard-manifest.json'), 'utf8')).toBe('{"kind":"guides-batch-shard-v1"}')
        expect(readFileSync(join(extractDir, `blobs/${sha}`), 'utf8')).toBe('{"ok":true}')
        expect(readFileSync(join(extractDir, `blobs/${emptySha}`)).length).toBe(0)
      } finally {
        rmSync(extractDir, {recursive: true, force: true})
      }
    } finally {
      rmSync(dir, {recursive: true, force: true})
    }
  })

  it('rejects symlinks, traversal, trailing newline, extra members, duplicates, and missing manifest', () => {
    const dir = makeTemp('zdoc-shard-bad-')
    try {
      const sha = 'a'.repeat(64)
      const cases: [string, string][] = [
        ['trailing-newline', `
import io, sys, tarfile
with tarfile.open(sys.argv[1], 'w:') as tf:
    m = tarfile.TarInfo('shard-manifest.json'); m.size = 2; tf.addfile(m, io.BytesIO(b'{}'))
    b = tarfile.TarInfo('blobs/${sha}\\n'); b.size = 1; tf.addfile(b, io.BytesIO(b'x'))
`],
        ['symlink', `
import io, sys, tarfile
with tarfile.open(sys.argv[1], 'w:') as tf:
    m = tarfile.TarInfo('shard-manifest.json'); m.size = 2; tf.addfile(m, io.BytesIO(b'{}'))
    s = tarfile.TarInfo('blobs/${sha}'); s.type = tarfile.SYMTYPE; s.linkname = '/etc/passwd'; tf.addfile(s)
`],
        ['traversal', `
import io, sys, tarfile
with tarfile.open(sys.argv[1], 'w:') as tf:
    m = tarfile.TarInfo('shard-manifest.json'); m.size = 2; tf.addfile(m, io.BytesIO(b'{}'))
    e = tarfile.TarInfo('../escape'); e.size = 1; tf.addfile(e, io.BytesIO(b'x'))
`],
        ['extra-member', `
import io, sys, tarfile
with tarfile.open(sys.argv[1], 'w:') as tf:
    m = tarfile.TarInfo('shard-manifest.json'); m.size = 2; tf.addfile(m, io.BytesIO(b'{}'))
    e = tarfile.TarInfo('unexpected.json'); e.size = 2; tf.addfile(e, io.BytesIO(b'{}'))
`],
        ['duplicate', `
import io, sys, tarfile
with tarfile.open(sys.argv[1], 'w:') as tf:
    for _ in range(2):
        m = tarfile.TarInfo('shard-manifest.json'); m.size = 2; tf.addfile(m, io.BytesIO(b'{}'))
`],
        ['missing-manifest', `
import io, sys, tarfile
with tarfile.open(sys.argv[1], 'w:') as tf:
    b = tarfile.TarInfo('blobs/${sha}'); b.size = 1; tf.addfile(b, io.BytesIO(b'x'))
`],
      ]
      for (const [label, snippet] of cases) {
        const tarPath = join(dir, `${label}.tar`)
        makeTar(tarPath, snippet)
        expect(() => extractValidatedShardTar(tarPath, dir), label).toThrow(/BATCH_SHARD_ARCHIVE_INVALID/)
      }
    } finally {
      rmSync(dir, {recursive: true, force: true})
    }
  })

  it('validates BatchShardManifestSchema strictly', () => {
    const refSha = 'b'.repeat(64)
    const valid = {
      kind: 'guides-batch-shard-v1',
      shardIndex: 0,
      shardCount: 5,
      portableToolsetSha256: '7'.repeat(64),
      portableToolsetSections: {
        runtime: '1'.repeat(64),
        repo: '2'.repeat(64),
        deps: '3'.repeat(64),
        lookupScopes: '4'.repeat(64),
        resolutions: '5'.repeat(64),
      },
      base: {
        origin: {kind: 'observed', purpose: 'isolated-candidate'},
        session: 'c'.repeat(64),
        pins: {
          master: '1'.repeat(40),
          dev: '2'.repeat(40),
          source: '3'.repeat(40),
          trustedTools: '1'.repeat(40),
          toolsetSha256: 'd'.repeat(64),
        },
      },
      pages: [{
        pageId: 'manage-collections',
        requestSha256: 'e'.repeat(64),
        requestBytes: 100,
        responseSha256: 'f'.repeat(64),
        responseBytes: 2048,
        materialRef: {path: `blobs/${refSha}`, sha256: refSha, bytes: 512},
        materialDigest: '9'.repeat(64),
      }],
      measurements: [{
        pageId: 'manage-collections',
        elapsedMs: 1200,
        responseBytes: 2048,
        materialBytes: 512,
        authenticationMs: 250,
      }],
      blobs: [{path: `blobs/${refSha}`, sha256: refSha, bytes: 512}],
    }
    expect(BatchShardManifestSchema.parse(valid).shardCount).toBe(5)
    expect(() => BatchShardManifestSchema.parse({...valid, shardIndex: 5})).toThrow()
    expect(() => BatchShardManifestSchema.parse({...valid, extraField: true})).toThrow()
  })

  it('computes identical portableToolsetSha256 across host-image/pnpm-shim changes while catching real code, dependency, and Node runtime changes', () => {
    const depHash = 'a'.repeat(64)
    const baseCapture = {
      material: {
        kind: 'shared-update-toolset' as const,
        schemaVersion: 1 as const,
        runtime: {name: 'node' as const, version: 'v22.23.4', platform: 'darwin', architecture: 'arm64'},
        flags: [],
        environment: [{name: 'LANG', value: 'C'}],
        dependencies: [{name: 'zdoc', version: '0.0.0', integrity: 'sha256-abc', resolvedPath: 'repo'}],
        files: [{path: 'toolset/closure-v1.json', sha256: '1'.repeat(64), bytes: 100}],
      },
      closure: {
        kind: 'shared-update-executable-closure' as const,
        schemaVersion: 1 as const,
        hostTcb: {
          kind: 'host-os-tcb' as const,
          schemaVersion: 1 as const,
          policy: 'host-os-tcb-v1' as const,
          platform: 'darwin',
          release: '24.6.0',
          architecture: 'arm64',
          systemLibraries: 'trusted-host-unmeasured' as const,
        },
        entries: [
          {path: 'repo/index.ts', state: 'file' as const, mode: '100644' as const, sha256: 'a'.repeat(64), bytes: 10},
          {path: `deps/${depHash}/bin/esbuild`, state: 'file' as const, mode: '100755' as const, sha256: 'f'.repeat(64), bytes: 500},
          {path: `deps/${depHash}/node_modules`, state: 'directory' as const, mode: '040000' as const},
          {path: `deps/${depHash}/node_modules/.bin`, state: 'directory' as const, mode: '040000' as const},
          {path: `deps/${depHash}/node_modules/.bin/esbuild`, state: 'file' as const, mode: '100755' as const, sha256: '4'.repeat(64), bytes: 376},
          {path: 'runtime/identity-profile/Search.plist', state: 'file' as const, mode: '100644' as const, sha256: 'b'.repeat(64), bytes: 50},
          {path: 'runtime/lookup-scopes/repo/.modules.yaml', state: 'file' as const, mode: '100644' as const, sha256: 'c'.repeat(64), bytes: 50},
          {path: 'runtime/lookup-scopes/repo/.pnpm-workspace-state-v1.json', state: 'file' as const, mode: '100644' as const, sha256: 'd'.repeat(64), bytes: 50},
          {path: 'runtime/lookup-scopes/hoisted/.bin/esbuild', state: 'file' as const, mode: '100755' as const, sha256: '5'.repeat(64), bytes: 956},
          {path: `runtime/lookup-scopes/bundled/${depHash}/node_modules`, state: 'directory' as const, mode: '040000' as const},
          {path: 'runtime/gh', state: 'file' as const, mode: '100755' as const, sha256: '6'.repeat(64), bytes: 2000},
          {path: 'runtime/git', state: 'file' as const, mode: '100755' as const, sha256: '7'.repeat(64), bytes: 2000},
          {path: 'runtime/python-stdlib/os.py', state: 'file' as const, mode: '100644' as const, sha256: '8'.repeat(64), bytes: 300},
          {path: 'runtime/libraries/libhostonly.dylib', state: 'file' as const, mode: '100644' as const, sha256: '9'.repeat(64), bytes: 400},
          {path: 'runtime/libraries/libnode.dylib', state: 'file' as const, mode: '100644' as const, sha256: '0'.repeat(64), bytes: 400},
          {path: 'runtime/node', state: 'file' as const, mode: '100755' as const, sha256: 'e'.repeat(64), bytes: 1000},
        ],
        packageLocators: [],
        resolutions: [
          {from: 'runtime/node', specifier: 'native/libnode.dylib', kind: 'binary' as const, conditions: [], target: 'runtime/libraries/libnode.dylib'},
          {from: 'runtime/gh', specifier: 'native/libhostonly.dylib', kind: 'binary' as const, conditions: [], target: 'runtime/libraries/libhostonly.dylib'},
          {from: 'runtime/lookup-scopes/hoisted', specifier: '.bin/esbuild', kind: 'binary' as const, conditions: ['installed'], target: 'runtime/lookup-scopes/hoisted/.bin/esbuild'},
          {from: `runtime/lookup-scopes/bundled/${depHash}/node_modules`, specifier: '.bin/esbuild', kind: 'binary' as const, conditions: ['installed'], target: `deps/${depHash}/node_modules/.bin/esbuild`},
        ],
      },
    }
    // Simulate a different weekly macOS runner image (24H241, newer gh/git/python/host dylib)
    // and warm-vs-cold pnpm .bin shim differences.
    const runnerB = structuredClone(baseCapture)
    runnerB.closure.hostTcb.release = '24.6.1'
    runnerB.closure.entries = runnerB.closure.entries
      .filter(e => !e.path.includes('/node_modules') || e.path.startsWith('repo/'))
      .map(e => {
        if (e.state !== 'file') return e
        if (['runtime/identity-profile/Search.plist', 'runtime/lookup-scopes/repo/.modules.yaml',
          'runtime/lookup-scopes/repo/.pnpm-workspace-state-v1.json', 'runtime/lookup-scopes/hoisted/.bin/esbuild',
          'runtime/gh', 'runtime/git', 'runtime/python-stdlib/os.py', 'runtime/libraries/libhostonly.dylib'].includes(e.path)) {
          return {...e, sha256: '1'.repeat(64), bytes: e.bytes + 42}
        }
        return e
      })
    runnerB.closure.resolutions = runnerB.closure.resolutions.filter(r => !r.specifier.startsWith('.bin/'))
    expect(computePortableToolsetSha256(baseCapture)).toBe(computePortableToolsetSha256(runnerB))
    expect(computePortableToolsetSections(baseCapture)).toEqual(computePortableToolsetSections(runnerB))

    const alteredCode = structuredClone(baseCapture)
    ;(alteredCode.closure.entries[0] as {sha256: string}).sha256 = '9'.repeat(64)
    expect(computePortableToolsetSha256(baseCapture)).not.toBe(computePortableToolsetSha256(alteredCode))
    expect(computePortableToolsetSections(baseCapture).repo).not.toBe(computePortableToolsetSections(alteredCode).repo)

    const alteredDepBinary = structuredClone(baseCapture)
    ;(alteredDepBinary.closure.entries[1] as {sha256: string}).sha256 = '9'.repeat(64)
    expect(computePortableToolsetSha256(baseCapture)).not.toBe(computePortableToolsetSha256(alteredDepBinary))
    expect(computePortableToolsetSections(baseCapture).deps).not.toBe(computePortableToolsetSections(alteredDepBinary).deps)

    const alteredNodeLib = structuredClone(baseCapture)
    ;(alteredNodeLib.closure.entries[14] as {sha256: string}).sha256 = '9'.repeat(64)
    expect(computePortableToolsetSha256(baseCapture)).not.toBe(computePortableToolsetSha256(alteredNodeLib))
    expect(computePortableToolsetSections(baseCapture).runtime).not.toBe(computePortableToolsetSections(alteredNodeLib).runtime)

    const alteredRuntime = structuredClone(baseCapture)
    ;(alteredRuntime.closure.entries[15] as {sha256: string}).sha256 = '8'.repeat(64)
    expect(computePortableToolsetSha256(baseCapture)).not.toBe(computePortableToolsetSha256(alteredRuntime))
    expect(computePortableToolsetSections(baseCapture).runtime).not.toBe(computePortableToolsetSections(alteredRuntime).runtime)
  })
})
