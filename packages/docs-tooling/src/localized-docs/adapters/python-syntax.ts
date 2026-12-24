import { spawnSync } from 'node:child_process'
import type { PythonSyntaxCheck } from '../core/content-rules.ts'

// Parse fenced examples as data only. Never import, evaluate or execute them.
// One bounded, isolated interpreter per page, not one shell command per fence.
const parser = `
import ast, json, sys, textwrap
results = []
for text in json.load(sys.stdin):
    try:
        ast.parse(textwrap.dedent(text))
        results.append(None)
    except SyntaxError as exc:
        message = exc.msg or ""
        kind = "fragment"
        if "..." not in text and ">>>" not in text:
            if "invalid character" in message and exc.text and exc.offset:
                char = exc.text[exc.offset - 1:exc.offset]
                if char and char in "（），。：；“”‘’【】":
                    kind = "punctuation"
            elif "was never closed" in message or "unmatched" in message or "does not match" in message:
                kind = "brackets"
        issue = {"line": exc.lineno or 1, "kind": kind}
        if kind == "punctuation":
            issue["char"] = char
        results.append(issue)
print(json.dumps(results))
`

export const checkPythonSyntax: PythonSyntaxCheck = sources => {
  if (!sources.length) return []
  const input = JSON.stringify(sources)
  if (sources.length > 100 || Buffer.byteLength(input) > 512 * 1024) return
  const result = spawnSync('python3', ['-I', '-S', '-B', '-X', 'utf8', '-c', parser], {
    input, encoding: 'utf8', timeout: 3000, maxBuffer: 64 * 1024,
    env: { PATH: process.env.PATH },
  })
  if (result.status !== 0) return
  try {
    const values = JSON.parse(result.stdout)
    if (Array.isArray(values) && values.length === sources.length && values.every(value =>
      value === null || (Number.isSafeInteger(value?.line) && value.line > 0 &&
        ['punctuation', 'brackets', 'fragment'].includes(value.kind)))) return values
  } catch {
    // An unavailable parser yields a visible advisory, never a positive result.
  }
}
