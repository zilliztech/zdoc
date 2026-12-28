import { parseArgs } from 'node:util'
import { pinned } from './git-reader.ts'
import { restRisk } from './rest-risk.ts'
import { locator, route } from './rest-risk-sources.ts'
import { readOpenDefinitions } from './open-definitions.ts'
import { scopeSummary, writingScope } from './writing-scope.ts'
import { guideRisk } from './guide-risk.ts'

function options(args: string[]) {
  const usage = new Error('Usage: promotion review --base <merge-base> --head <commit> [--target <commit>] [--open-prs <file>] [--format json|markdown]')
  try {
    const { tokens, values } = parseArgs({
      args, tokens: true, options: {
        base: { type: 'string' }, head: { type: 'string' }, format: { type: 'string' },
        target: { type: 'string' }, 'open-prs': { type: 'string' },
      },
    })
    const { base, head, target = base, 'open-prs': file, format = 'json' } = values
    const flags = tokens.filter(t => t.kind === 'option').map(t => t.name)
    if (new Set(flags).size !== tokens.length || !base || !head || !pinned.test(base) || !pinned.test(head) ||
        !target || !pinned.test(target) || file === '' || !['json', 'markdown'].includes(format)) throw usage
    return { base, head, format, file, target }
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

const resultText = { matched: '一致', unverified: '待核实', mismatch: '不一致', leak: '当前版含待发项' }

function identifier(label: string) {
  return /^[\w .,:/{}~*·+-]{1,320}$/u.test(label) ? '\x60' + label + '\x60' : '标识见本地 JSON'
}

function projection(row?: { definition: boolean; required: boolean; example: boolean }) {
  if (!row) return '未知'
  return [row.definition && '定义', row.required && '必填', row.example && '示例'].filter(Boolean).join('、') || '无'
}

function restSummary(rest: ReturnType<typeof restRisk>) {
  const lines = ['## REST 接口', '',
    '涉及 ' + rest.items.length + ' 项定义，' + rest.issues.length + ' 项来源问题待核实。', '']
  if (rest.issues.length) lines.push('来源核对不完整，请在本地查看 rest.issues。', '')
  if (rest.items.length) lines.push('页面按当前版、预览版列出。下载仅提供当前版。推导结果来自片段，提交内缺少产物时仍需核实。', '')
  for (const item of rest.items) {
    lines.push('- ' + identifier(item.label) + ' · ' + item.reason + '。' + item.fix, '',
      '  <details><summary>核对 ' + item.uses.length + ' 个引用位置的页面和下载</summary>', '')
    for (const use of item.uses) {
      const key = locator(use)
      const scope = use.current ? use.next ? '两版可见' : '仅当前版' : use.next ? '仅预览版' : '两版均隐藏'
      lines.push('  - ' + identifier(route(use)) + ' · ' + scope + (use.inherited ? '（继承上层限制）' : '') +
        (use.required ? ' · 必填' : ''))
      for (const view of item.views.filter(v => v.locator === key)) {
        lines.push('    - ' + view.language + ' 页面 · ' + resultText[view.status] + ' · 推导 ' +
          projection(view.local?.current) + ' / ' + projection(view.local?.next) + ' · 提交内 ' +
          projection(view.actual?.current) + ' / ' + projection(view.actual?.next))
      }
      for (const asset of item.downloads.filter(d => d.locator === key)) {
        lines.push('    - ' + identifier(asset.asset) + ' · ' + resultText[asset.status] + ' · 推导 ' +
          projection(asset.local) + ' · 提交内 ' + projection(asset.actual))
      }
    }
    lines.push('', '  </details>', '')
  }
  return lines
}

export function writingReview(root: string, args: string[]) {
  const { base, head, format, file, target } = options(args)
  const guides = guideRisk(root, base, head)
  const rest = restRisk(root, base, head)
  const scope = writingScope(root, base, head, target, readOpenDefinitions(file), guides.items, rest.items)
  const report = { schemaVersion: 1, base, head, guides, rest, scope }
  if (format === 'json') return JSON.stringify(report, null, 2) + '\n'
  const lines = [
    '# Cloud 写作范围核对', '',
    '仅提示 · 按本次分支的全部改动核对提前公开的风险。结果来自源码投影，尚未核实部署产物。', '',
    '比较起点 \x60' + base + '\x60 · 分支提交 \x60' + head + '\x60', '',
    '目标分支 \x60' + target + '\x60', '',
    ...scopeSummary(scope), '', ...guideSummary(guides, head), '', ...restSummary(rest),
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
