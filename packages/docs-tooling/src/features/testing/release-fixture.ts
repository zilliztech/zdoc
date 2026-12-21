import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { onTestFinished } from 'vitest'

export const alpha = 'releases/features/alpha.yaml'
export const beta = 'releases/features/beta.yaml'
export const pending = 'id: alpha\nsummary: Sample\nstage: next # wait\nsites: [en]\n'
export const released = pending.replace('stage: next', 'stage: current')

export function repository() {
  const root = mkdtempSync(join(tmpdir(), 'feature-gate-'))
  onTestFinished(() => rmSync(root, { recursive: true, force: true }))
  function git(args: string[], input?: string) {
    return execFileSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', ...args],
      { cwd: root, input, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }).trim()
  }
  git(['init', '-q', '-b', 'master'])
  function commit(files: Record<string, string | null> = {}) {
    for (const [file, value] of Object.entries(files)) {
      const path = join(root, file)
      if (value === null) rmSync(path)
      else {
        mkdirSync(dirname(path), { recursive: true })
        writeFileSync(path, value)
      }
    }
    git(['add', '.'])
    git(['commit', '--allow-empty', '-qm', 'fixture'])
    return git(['rev-parse', 'HEAD'])
  }
  return { git, commit, root }
}
