import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.setConfig({ testTimeout: 60_000, hookTimeout: 60_000 })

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
  changedFiles: Record<string, string>,
): { workdir: string; baseSha: string; headSha: string; runnerTemp: string; githubOutput: string } {
  const root = makeTempDir('localized-detect-')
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
    writeFileSync(absPath, content, 'utf8')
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

describe('localized-docs detect-changes.cjs', () => {
  it('reports changed=false when only unrelated files change', () => {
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
    expect(readFileSync(githubOutput, 'utf8')).toContain('changed=false\nchanged_count=0\n')
    expect(readFileSync(join(runnerTemp, 'localized-docs-changed-paths'), 'utf8')).toBe('')
  })

  it('reports changed=true when config/guides/zh-CN/Variables.json changes', () => {
    const { workdir, baseSha, headSha, runnerTemp, githubOutput } = setupRepoWithCommit({
      'config/guides/zh-CN/Variables.json': '{"product_name":"Zilliz Cloud"}\n',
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
    expect(readFileSync(githubOutput, 'utf8')).toContain('changed=true\nchanged_count=1\n')
    expect(readFileSync(join(runnerTemp, 'localized-docs-changed-paths'), 'utf8')).toBe(
      'config/guides/zh-CN/Variables.json\n',
    )
  })

  it('reports changed=true when localized-docs/zh-CN/guides files change', () => {
    const { workdir, baseSha, headSha, runnerTemp, githubOutput } = setupRepoWithCommit({
      'localized-docs/zh-CN/guides/pages/delete-entities/source.md': '# Demo\n',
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
    expect(readFileSync(githubOutput, 'utf8')).toContain('changed=true\nchanged_count=1\n')
    expect(readFileSync(join(runnerTemp, 'localized-docs-changed-paths'), 'utf8')).toBe(
      'localized-docs/zh-CN/guides/pages/delete-entities/source.md\n',
    )
  })

  it('reports changed=true when zh-CN locale contract files change', () => {
    const { workdir, baseSha, headSha, runnerTemp, githubOutput } = setupRepoWithCommit({
      'config/translation/zh-CN-guides.json': '{"terms":[]}\n',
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
    expect(readFileSync(githubOutput, 'utf8')).toContain('changed=true\nchanged_count=1\n')
    expect(readFileSync(join(runnerTemp, 'localized-docs-changed-paths'), 'utf8')).toBe(
      'config/translation/zh-CN-guides.json\n',
    )
  })

  it('fails closed when checked-out HEAD does not equal SOURCE_SHA', () => {
    const { workdir, baseSha, runnerTemp, githubOutput } = setupRepoWithCommit({
      'localized-docs/zh-CN/guides/Variables.json': '{}\n',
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
