import { parseArgs } from 'node:util'
import { pinned } from './git-reader.ts'
import { guideRisk } from './guide-risk.ts'

function options(args: string[]) {
  const usage = new Error('Usage: promotion review --base <merge-base> --head <commit> [--format json|markdown]')
  try {
    const { tokens, values } = parseArgs({
      args, tokens: true, options: { base: { type: 'string' }, head: { type: 'string' }, format: { type: 'string' } },
    })
    const { base, head, format = 'json' } = values
    const flags = tokens.filter(t => t.kind === 'option').map(t => t.name)
    if (new Set(flags).size !== tokens.length || !base || !head || !pinned.test(base) || !pinned.test(head) ||
        !['json', 'markdown'].includes(format)) throw usage
    return { base, head, format }
  } catch {
    throw usage
  }
}

// Reports can be viewed by everyone with repository access. Only include
// controlled status text, counts and identifiers. Raw diagnostics stay local.
function guideSummary(guides: ReturnType<typeof guideRisk>, head: string) {
  const lines = ['## 英文 Cloud 指南', '',
    '按产品列出 ' + guides.items.length + ' 项变更，' + guides.issues.length + ' 项来源问题待核实。', '',
    '页面按产品和目录挂载核对。正文改写只提示作者核对，普通纠错无需新建特性。', '']
  for (const item of guides.items) {
    const revision = item.kind === 'removed' ? undefined : head
    const page = '\x60' + item.page + '\x60'
    const label = revision ? '[' + page + '](https://github.com/zilliztech/zdoc/blob/' + revision + '/' + item.file + ')' : page
    lines.push('- ' + label + ' · ' + item.product + ' · ' + item.reason + '。' + item.fix)
  }
  if (guides.issues.length) lines.push('', '来源核对不完整，请用相同提交在本地查看 JSON 中的 guides.issues。')
  return lines
}

export function writingReview(root: string, args: string[]) {
  const { base, head, format } = options(args)
  const guides = guideRisk(root, base, head)
  const report = { schemaVersion: 1, base, head, guides }
  if (format === 'json') return JSON.stringify(report, null, 2) + '\n'
  const lines = [
    '# Cloud 写作范围核对', '',
    '仅提示 · 按本次分支的全部改动核对提前公开的风险。结果来自源码投影，尚未核实部署产物。', '',
    '比较起点 \x60' + base + '\x60 · 分支提交 \x60' + head + '\x60', '',
    ...guideSummary(guides, head),
  ]
  let bytes = 0
  const result: string[] = []
  for (const line of lines) {
    bytes += Buffer.byteLength(line) + 1
    if (bytes > 950 * 1024) {
      result.push('', '摘要已截断，请在本地使用相同提交查看完整 JSON。')
      break
    }
    result.push(line)
  }
  return result.join('\n') + '\n'
}
