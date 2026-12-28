import type { buildInventory } from './report.ts'

type Inventory = ReturnType<typeof buildInventory>
type Target = Inventory['targets'][number] | Inventory['sources'][number]['candidates'][number]
type View = Target['views'][number]
type Context = { repository: string; runId: number; attempt: number }
const oid = /^(?!0{40}$)[a-f0-9]{40}$/
const positive = (n: number) => Number.isSafeInteger(n) && n > 0
const limit = 900 * 1024
const size = (text: string) => Buffer.byteLength(text)
const name = (s: string) => /^[\p{L}\p{N}][\p{L}\p{N} ._+-]{0,125}$/u.test(s) ? s : '待核对'
const literal = (s: string) => '\x60' + name(s) + '\x60'
function identifier(id: string) {
  return /^[\p{L}\p{N}_.+/-][\p{L}\p{N}_.+ /-]{0,255}$/u.test(id) ? '\x60' + id + '\x60' : literal(id)
}

function state(row: Target) {
  const downloads = 'downloads' in row ? row.downloads ?? [] : []
  if (!row.views.length || row.views.some(v => v.status === 'unverified') ||
      downloads.some(d => d.status === 'unverified')) return '待核实'
  if (row.views.some(v => v.status === 'waiting-sync') || downloads.some(d => d.status === 'waiting-sync')) return '待同步'
  return row.views.some(v => v.status === 'changed') ? '有变化' : '无可见变化'
}

function status(view: View) {
  if (view.status === 'unchanged') return '无可见变化'
  if (view.status !== 'changed') return view.status === 'waiting-sync' ? '待同步' : '待核实'
  const change = view.change === 'added' ? '新增' : view.change === 'removed' ? '删除' : '修改'
  return change + ' +' + view.diff.addedLines + ' / -' + view.diff.removedLines
}

// This projection is also used for long reports. Never forward local Markdown,
// free-form labels, parameters, evidence, reasons, excerpts or diff contents.
export function overview(report: Inventory, { repository, runId, attempt }: Context) {
  const { master, dev, targets, features, unassigned, coverage, issues, sources } = report
  if (!/^[\w-]+\/[\w-][\w.-]*$/.test(repository) || !positive(runId) || !positive(attempt) ||
      !oid.test(master) || !oid.test(dev)) throw new Error('Invalid overview context')
  const base = 'https://github.com/' + repository
  const run = base + '/actions/runs/' + runId + '/attempts/' + attempt
  function link(title: string, sha: string, file?: string) {
    if (!file) return title
    const segments = file.split('/')
    if (!oid.test(sha) || segments.some(s => !s || s === '.' || s === '..' || /[\x00-\x1f\\]/.test(s))) {
      throw new Error('Invalid inventory path')
    }
    const path = segments.map(s => encodeURIComponent(s).replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16))).join('/')
    return '[' + title + '](' + base + '/blob/' + sha + '/' + path + ')'
  }
  function entry(row: Target) {
    const file = row.file.split('/').at(-1)!
    const title = 'page' in row ? row.page : row.rest ? file : row.id
    const labels = 'rest' in row && row.rest ? row.rest.uses.map(use => {
      const endpoint = use.method.toUpperCase() + ' ' + use.path
      const field = use.parameter
        ? [use.parameter.in, use.parameter.name, ...use.location.slice(2)]
        : use.location
      return /^[A-Z]+ \/[a-zA-Z0-9_./{}-]+$/u.test(endpoint)
        ? '\x60' + endpoint + '\x60' + (field.length ? ' · ' + field.map(identifier).join(' → ') : '') : literal(file)
    }) : []
    const language = 'page' in row ? 'en' : ''
    const views = row.views.map(view => {
      const label = name(view.product) + ' ' + name(view.language || language)
      return link(label, dev, view.path) + ' ' + status(view)
    })
    return '- ' + link(labels.join('、') || identifier(title), row.revision ?? master, row.file) + ' · ' + state(row) +
      (views.length ? ' · ' + views.join('、') : '') + '\n'
  }
  const all = [
    { source: '英文指南', scanned: coverage.englishCloudGuides.pagesScanned, candidates: targets, issues },
    ...sources,
  ]
  const rows: Target[] = all.flatMap<Target>(s => s.candidates)
  const pending = rows.filter(t => state(t) === '待同步')
  const unknown = rows.filter(t => state(t) === '待核实')
  const gaps = all.reduce((n, s) => n + s.issues.length, 0)
  const complete = !gaps && !unknown.length && !coverage.unsupported.length && all.every(s => s.scanned > 0)
  const header = [
    '## Cloud 文档待提升清单', '',
    (complete ? '' : '**扫描不完整，保留上次总览。** ') +
      '共 ' + rows.length + ' 项，' + features.length + ' 个特性，待同步 ' + pending.length + ' 项，待核实 ' + unknown.length + ' 项。',
    '', '[查看本次核对结果](' + run + ') · 仅列变化范围和增删行数。预览正文请在本地核对。', '',
    'master [' + master.slice(0, 10) + '](' + base + '/commit/' + master + ') · dev [' + dev.slice(0, 10) +
      '](' + base + '/commit/' + dev + ')', '',
    '| 来源 | 扫描 | 候选 | 有变化 | 无可见变化 | 待同步 | 待核实 | 扫描问题 |',
    '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
  ]
  for (const source of all) {
    const counts = ['有变化', '无可见变化', '待同步', '待核实'].map(s => source.candidates.filter(t => state(t) === s).length)
    header.push('| ' + [name(source.source), source.scanned, source.candidates.length, ...counts, source.issues.length].join(' | ') + ' |')
  }
  if (coverage.unsupported.length) header.push('', '尚未覆盖 · ' + coverage.unsupported.map(name).join('、'))
  const groups: { title: string; items: Target[] }[] = []
  const byId = new Map(rows.map(t => [t.id, t]))
  const resolve = (ids: string[]) => ids.map(id => {
    const row = byId.get(id)
    if (!row) throw new Error('Unknown overview target')
    return row
  })
  const grouped = new Map<string, { title: string; ids: Set<string> }>()
  const assigned = new Set<string>()
  const units = [...report.releaseUnits].sort((a, b) => {
    if (a.plannedVersion === b.plannedVersion) return 0
    if (!a.plannedVersion) return 1
    if (!b.plannedVersion) return -1
    return a.plannedVersion < b.plannedVersion ? -1 : 1
  })
  for (const unit of units) {
    const key = JSON.stringify([unit.plannedVersion, unit.feature])
    const version = unit.plannedVersion ? identifier(unit.plannedVersion) : '未排期'
    const title = version + ' · ' + identifier(unit.feature)
    const ids = grouped.get(key)?.ids ?? new Set<string>()
    for (const id of unit.targets) {
      assigned.add(id)
      ids.add(id)
    }
    grouped.set(key, { title, ids })
  }
  for (const { title, ids } of grouped.values()) groups.push({ title, items: resolve([...ids]) })
  if (!features.length) header.push('', '未排期 · 暂无已登记特性。')
  if (unassigned.length) groups.push({ title: '未归组 · 英文指南', items: resolve(unassigned) })
  for (const s of sources) {
    const items = s.candidates.filter(row => !assigned.has(row.id))
    if (items.length) groups.push({ title: '未归组 · ' + name(s.source), items })
  }
  let body = header.join('\n') + '\n'
  const sections: string[][] = []
  for (const { title, items } of groups) {
    const heading = title + '（' + items.length + ' 项）'
    // Keep all actionable entries ahead of identical output, once per group.
    const priority = { 待核实: 0, 待同步: 1, 有变化: 2, 无可见变化: 3 }
    const details = [...items].sort((a, b) => priority[state(a)] - priority[state(b)]).map(entry)
    sections.push(['\n### ' + heading + '\n\n', ...details])
    const short = '\n<details><summary>' + heading + '</summary>\n\n' +
      details.slice(0, 8).join('') + (items.length > 8 ? '\n其余项目见核对结果。\n' : '') + '\n</details>\n'
    if (size(body + short) < 52_000) body += short
    else if (size(body + heading) < 53_000) body += '\n- ' + heading + '\n'
    else if (!body.endsWith('其余分组见核对结果。\n')) body += '\n其余分组见核对结果。\n'
  }
  const summary = header.join('\n') + '\n' + sections.map(s => s.join('')).join('')
  const parts: string[] = []
  const pages: string[] = []
  if (size(summary) <= 1024 * 1024 - 1024) return { body, complete, summary, parts, pages }
  // Use separate browser-visible job summaries when only the aggregate is
  // too large. Persist a report only for a group that exceeds one summary.
  for (const [heading, ...details] of sections) {
    const section = heading + details.join('')
    if (size(section) <= 1024 * 1024 - 1024) {
      pages.push(section)
      continue
    }
    let chunk = heading
    let bytes = size(heading)
    for (const line of details) {
      if (bytes + size(line) > limit) {
        parts.push(chunk)
        chunk = heading
        bytes = size(chunk)
      }
      chunk += line
      bytes += size(line)
      if (bytes > limit) throw new Error('Overview entry exceeds report capacity')
    }
    parts.push(chunk)
  }
  if (parts.length + pages.length > 64) throw new Error('Overview report capacity exceeded')
  const notice = complete ? '各组明细见本次运行的分组摘要或总览中的固定链接。'
    : '明细过长且扫描不完整，未上传分片。请按以上提交在本地重新核对。'
  return { complete, parts, pages, body, summary: body + '\n' + notice + '\n' }
}
