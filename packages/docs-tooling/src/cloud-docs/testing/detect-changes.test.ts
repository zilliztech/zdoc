// @vitest-environment node
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'

const __dirname = dirname(fileURLToPath(import.meta.url))
const DETECT_SCRIPT = resolve(__dirname, '../adapters/detect-changes.cjs')

const tempDirs: string[] = []

function makeTempDir(prefix: string): string {
  const dir = mkdtempSync(join(tmpdir(), prefix))
  tempDirs.push(dir)
  return dir
}

function git(cwd: string, args: string[]): string {
  return execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    env: {
      ...process.env,
      GIT_AUTHOR_NAME: 'Test Author',
      GIT_AUTHOR_EMAIL: 'test@example.com',
      GIT_COMMITTER_NAME: 'Test Committer',
      GIT_COMMITTER_EMAIL: 'test@example.com',
    },
  }).trim()
}

function setupRepoWithCommit(
  changedFiles: Record<string, string | Uint8Array>,
): { workdir: string; baseSha: string; headSha: string; runnerTemp: string; githubOutput: string } {
  const root = makeTempDir('cloud-detect-')
  const bare = join(root, 'origin.git')
  const workdir = join(root, 'work')
  const runnerTemp = join(root, 'runner-temp')
  const githubOutput = join(root, 'github-output')
  mkdirSync(bare, { recursive: true })
  mkdirSync(workdir, { recursive: true })
  mkdirSync(runnerTemp, { recursive: true })
  writeFileSync(githubOutput, '', 'utf8')

  git(bare, ['init', '--bare', '--initial-branch=master'])
  git(workdir, ['init', '--initial-branch=master'])
  git(workdir, ['remote', 'add', 'origin', bare])

  writeFileSync(join(workdir, 'README.md'), 'initial\n', 'utf8')
  git(workdir, ['add', 'README.md'])
  git(workdir, ['commit', '-m', 'base'])
  git(workdir, ['push', 'origin', 'master'])
  const baseSha = git(workdir, ['rev-parse', 'HEAD'])

  git(workdir, ['checkout', '-b', 'pr-branch'])
  for (const [relPath, content] of Object.entries(changedFiles)) {
    const absPath = join(workdir, relPath)
    mkdirSync(dirname(absPath), { recursive: true })
    writeFileSync(absPath, content)
  }
  git(workdir, ['add', '.'])
  git(workdir, ['commit', '-m', 'pr change'])
  const headSha = git(workdir, ['rev-parse', 'HEAD'])

  return { workdir, baseSha, headSha, runnerTemp, githubOutput }
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()
    if (dir) rmSync(dir, { recursive: true, force: true })
  }
})

describe('cloud-docs detect-changes.cjs', () => {
  it('reports changed=false and has_local_images=false when only unrelated files change', () => {
    const { workdir, baseSha, headSha, runnerTemp, githubOutput } = setupRepoWithCommit({
      'README.md': 'updated readme\n',
    })
    const res = spawnSync(process.execPath, [DETECT_SCRIPT], {
      cwd: workdir,
      encoding: 'utf8',
      env: {
        ...process.env,
        SOURCE_SHA: headSha,
        BASE_SHA: baseSha,
        RUNNER_TEMP: runnerTemp,
        GITHUB_OUTPUT: githubOutput,
      },
    })
    expect(res.status).toBe(0)
    expect(readFileSync(githubOutput, 'utf8')).toBe('changed=false\nchanged_count=0\nhas_local_images=false\n')
    expect(readFileSync(join(runnerTemp, 'cloud-docs-changed-paths'), 'utf8')).toBe('')
  })

  it('reports changed=true and has_local_images=false for text-only cloud-docs edits', () => {
    const { workdir, baseSha, headSha, runnerTemp, githubOutput } = setupRepoWithCommit({
      'cloud-docs/guides/pages/sample/source.md':
        '# Sample\n\nText only, with ![Remote](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/abc.png) and `![Ignored](assets/a.png)`.\n',
    })
    const res = spawnSync(process.execPath, [DETECT_SCRIPT], {
      cwd: workdir,
      encoding: 'utf8',
      env: {
        ...process.env,
        SOURCE_SHA: headSha,
        BASE_SHA: baseSha,
        RUNNER_TEMP: runnerTemp,
        GITHUB_OUTPUT: githubOutput,
      },
    })
    expect(res.status).toBe(0)
    expect(readFileSync(githubOutput, 'utf8')).toBe('changed=true\nchanged_count=1\nhas_local_images=false\n')
  })

  it('reports changed=true and has_local_images=true when a local image file or local image ref is added', () => {
    const { workdir, baseSha, headSha, runnerTemp, githubOutput } = setupRepoWithCommit({
      'cloud-docs/guides/pages/sample/source.md': '# Sample\n\n![Shot](assets/shot.png)\n',
      'cloud-docs/guides/pages/sample/assets/shot.png': Uint8Array.from([0x89, 0x50, 0x4e, 0x47]),
    })
    const res = spawnSync(process.execPath, [DETECT_SCRIPT], {
      cwd: workdir,
      encoding: 'utf8',
      env: {
        ...process.env,
        SOURCE_SHA: headSha,
        BASE_SHA: baseSha,
        RUNNER_TEMP: runnerTemp,
        GITHUB_OUTPUT: githubOutput,
      },
    })
    expect(res.status).toBe(0)
    expect(readFileSync(githubOutput, 'utf8')).toBe('changed=true\nchanged_count=2\nhas_local_images=true\n')
  })

  it('reports changed=true and has_local_images=false when config/guides/en/Variables.json changes', () => {
    const { workdir, baseSha, headSha, runnerTemp, githubOutput } = setupRepoWithCommit({
      'config/guides/en/Variables.json': '{"product_name":"Zilliz Cloud"}\n',
    })
    const res = spawnSync(process.execPath, [DETECT_SCRIPT], {
      cwd: workdir,
      encoding: 'utf8',
      env: {
        ...process.env,
        SOURCE_SHA: headSha,
        BASE_SHA: baseSha,
        RUNNER_TEMP: runnerTemp,
        GITHUB_OUTPUT: githubOutput,
      },
    })
    expect(res.status).toBe(0)
    expect(readFileSync(githubOutput, 'utf8')).toBe('changed=true\nchanged_count=1\nhas_local_images=false\n')
    expect(readFileSync(join(runnerTemp, 'cloud-docs-changed-paths'), 'utf8')).toBe(
      'config/guides/en/Variables.json\n',
    )
  })

  it('fails closed when checked-out HEAD does not equal SOURCE_SHA', () => {
    const { workdir, baseSha, runnerTemp, githubOutput } = setupRepoWithCommit({
      'cloud-docs/guides/pages/sample/source.md': '# Sample\n',
    })
    const res = spawnSync(process.execPath, [DETECT_SCRIPT], {
      cwd: workdir,
      encoding: 'utf8',
      env: {
        ...process.env,
        SOURCE_SHA: baseSha,
        BASE_SHA: baseSha,
        RUNNER_TEMP: runnerTemp,
        GITHUB_OUTPUT: githubOutput,
      },
    })
    expect(res.status).toBe(1)
    expect(res.stderr).toContain('Checked-out HEAD must equal the immutable source SHA')
  })
})
