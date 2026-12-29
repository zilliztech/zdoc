import { maskCodeAndComments } from './ui-tags.ts'
import { normalizeCodeFenceLang, type ParsedDocStructure, type SectionNode } from './sections.ts'
import type { ContentCheck } from './review-policy.ts'

export const upgradeButton = /(?:单击|点击)\s*(\*\*[^*\n]{1,70}\*\*|“[^”\n]{1,70}”)\s*(?:即可|以|来)?升级集群/

export interface CandidateIssue {
  rule: ContentCheck['rule']
  text: string
  line?: number
  reason: string
  suggestion?: string
  // For bilingual rules a matching fact in the corresponding EN section
  // is mandatory. A local pattern on its own is never enough.
  requiresEn?: RegExp
  reference?: string
}

// Mask once in the original MDX context. A Grid can begin outside the
// section and its indented paragraphs must not be mistaken for code.
export function sectionProse(doc: ParsedDocStructure) {
  const lines = maskCodeAndComments(doc.bodyText).split('\n').map(line =>
    line.replace(/!\[[^\]]*\]\([^)]*\)|\]\([^)]*\)/g, '').replace(/\*\*/g, '').trim(),
  )
  return (section: SectionNode) => lines.slice(section.blocks[0].startLine - 1, section.blocks.at(-1)!.endLine)
}

// Check a single explicitly quantified decrease. Use the two local amounts,
// not the source site's price or the first percentage elsewhere on the line.
function discount(line: string): CandidateIssue | undefined {
  const match = /从(?:每[^，。；\d￥¥$]{1,16})?\s*([¥￥$]?)\s*(\d+(?:\.\d+)?)\s*(元?)\s*(?:降至|降为|降到|下降至)\s*([¥￥$]?)\s*(\d+(?:\.\d+)?)\s*(元?)\s*[，,]\s*(?:下降幅度|降幅|降低|下降)(?:达到|约为|为|约|了)?\s*(\d+(?:\.\d+)?)\s*%/.exec(line)
  if (!match || !(match[1] || match[3]) || match[1] !== match[4] || match[3] !== match[6]) return
  const [before, after, shown] = [match[2], match[5], match[7]].map(Number)
  if (![before, after, shown].every(Number.isFinite) || before <= after) return
  const percent = (before - after) / before * 100
  const decimals = match[7].split('.')[1]?.length ?? 0
  if (Math.abs(percent - shown) <= 0.5 * 10 ** -decimals + 1e-9) return
  const correct = Number(percent.toFixed(Math.min(6, Math.max(1, decimals))))
  return {
    rule: 'discount', text: match[0],
    reason: `按中文示例的单价从 ${match[2]} 降至 ${match[5]} 计算，降幅约为 ${correct}%，文中写成了 ${match[7]}%。`,
    suggestion: `保留本地单价，将该处降幅改为约 ${correct}%。`,
  }
}

export type PythonSyntaxCheck = (sources: string[]) =>
  ({ line: number; char?: string; kind: 'punctuation' | 'brackets' | 'fragment' } | null)[] | undefined

const asciiPunctuation: Record<string, string> = {
  '（': '(', '）': ')', '，': ',', '。': '.', '：': ':', '；': ';',
  '“': '"', '”': '"', '‘': "'", '’': "'", '【': '[', '】': ']',
}

export function pythonIssues(doc: ParsedDocStructure, check?: PythonSyntaxCheck) {
  const result = new Map<string, CandidateIssue>()
  if (!check) return result
  const snippets = doc.sections.flatMap(section => section.blocks
    .filter(b => b.code && normalizeCodeFenceLang(b.code.lang) === 'python')
    .map(block => ({ section, block, code: block.code!.body })))
  if (!snippets.length) return result
  const issues = check(snippets.map(s => s.code))
  for (const [i, { section, block, code }] of snippets.entries()) {
    const issue = issues?.[i]
    if (issue === null || result.get(section.anchor)?.rule === 'python-syntax') continue
    const line = issue?.line ?? 1
    const text = code.split('\n')[line - 1]?.trim() || 'Python'
    const char = issue?.char
    const replacement = char && asciiPunctuation[char]
    const certain = issue && issue.kind !== 'fragment'
    result.set(section.anchor, {
      rule: certain ? 'python-syntax' : 'python-fragment', text, line: block.startLine + line,
      reason: !issue ? 'Python 语法检查不可用，请人工检查示例。'
        : issue.kind === 'fragment' ? 'Python 无法单独解析此代码块，请确认它是否是有意截取的片段。'
        : issue.kind === 'brackets' ? 'Python 示例的括号不匹配，直接运行会报语法错误。'
        : `Python 解析器发现代码中有全角标点${char ? '「' + char + '」' : ''}，直接运行会报语法错误。`,
      suggestion: issue?.kind === 'punctuation' && replacement ? `将全角「${char}」改为半角「${replacement}」，保留字符串和注释中的中文。`
        : certain ? '检查括号的配对和位置，修正后重新验证示例。' : undefined,
    })
  }
  return result
}

// A prose/code mismatch is actionable only for a single literal call and
// its matching example, operation and group. Ignore variables and comments.
function privilegeExample(section: SectionNode): CandidateIssue | undefined {
  const paragraphs = section.blocks.filter(b => b.kind === 'paragraph' && /示例.*权限组/.test(b.raw))
  const python = section.blocks.filter(b => b.code && normalizeCodeFenceLang(b.code.lang) === 'python')
  if (paragraphs.length !== 1 || python.length !== 1) return
  const text = paragraphs[0].raw.trim().split('。')[0]
  const group = /权限组\s*`(\w+)`/.exec(text)?.[1]
  const op = text.includes('移除') ? 'remove' : text.includes('添加') ? 'add' : ''
  if (!group || !op || /不要|不能|不应|<!--/.test(text)) return
  const calls = [...python[0].code!.body.matchAll(/^\s*\w+\.(add_privileges_to_group|remove_privileges_from_group)\(\s*group_name\s*=\s*['"](\w+)['"],\s*privileges\s*=\s*(\[[\s'",\w]+\]|['"]\w+['"])\s*\)\s*$/gm)]
  if (calls.length !== 1 || calls[0][2] !== group || !calls[0][1].startsWith(op)) return
  const claimed = [...text.matchAll(/`([A-Za-z]\w*)`/g)].map(m => m[1]).filter(id => id !== group)
  const actual = [...calls[0][3].matchAll(/['"](\w+)['"]/g)].map(m => m[1])
  if (!claimed.length || !actual.length || claimed.every(id => actual.includes(id)) && actual.every(id => claimed.includes(id))) return
  return {
    rule: 'privilege-example', text, line: paragraphs[0].startLine,
    reason: `说明写的是 ${claimed.join('、')}，Python 示例实际${op === 'add' ? '添加' : '移除'}的是 ${actual.join('、')}。`,
    suggestion: `核实 ${group} 的示例用途，统一权限名称和代码中的 privileges 参数。`,
  }
}

export function candidateIssues(section: SectionNode, lines: string[]): CandidateIssue[] {
  const issues: CandidateIssue[] = []
  const permission = privilegeExample(section)
  if (permission) issues.push(permission)
  const residue = /(?:\$|&#(?:0*36|x0*24);)1(?:\$|&#(?:0*36|x0*24);)2(?!\d)/gi
  const polluted = lines.filter(line => !/正则|替换组|捕获组|反向引用/.test(line) && line.match(residue))
  if (polluted.length) {
    const count = polluted.reduce((n, line) => n + line.match(residue)!.length, 0)
    issues.push({
      rule: 'placeholder', text: polluted[0],
      reason: `中文正文有 ${count} 处 $1$2 替换残留，读者会看到插在句子里的占位符。`,
      suggestion: '清除该小节里的替换残留，对照英文补全断开的词句。',
    })
  }
  for (const line of lines) {
    if (/\bCluster Admin\b/i.test(line) &&
        /(?:能够以|可以以|拥有|具有|具备|获得)项目管理员的?(?:所有|全部|完整)权限/.test(line) &&
        !/并非|不会|无需|不必|不(?:能|可|具有|具备|拥有)|没有|无权|不能够/.test(line)) {
      issues.push({
        rule: 'role-scope', text: line,
        requiresEn: /\bCluster Admin\b.{0,180}\bspecific clusters\b.{0,80}\bwithout full project(?:-level)? admin privileges\b/i,
        reason: '英文只授予指定集群的运维权限，中文却声称 Cluster Admin 拥有完整的项目管理员权限，可能误导授权决策。',
        suggestion: '您可以授予团队成员指定集群的运维权限，无需授予完整的项目管理员权限。',
      })
    }
    if (/^[-*]\s*集群类型为\s*(?:性能型|容量型)\s*(?:或|、|和)\s*(?:性能型|容量型)(?:[。，,]|$)/.test(line)
        && /性能型/.test(line) && /容量型/.test(line) && !/分层存储|Tiered.storage|中国站/i.test(line)) {
      issues.push({
        rule: 'cluster-options', text: line,
        requiresEn: /\bclusters? (?:are|is) (?=[^.\n]*Performance-optimized)(?=[^.\n]*Capacity-optimized)(?=[^.\n]*Tiered-storage)[^.\n]*\btypes?\b/i,
        reason: '英文列出三种可用的集群类型，中文漏掉分层存储型。读者可能误以为自己的集群无法使用此功能。',
        suggestion: '集群类型为性能型、容量型或分层存储型。',
      })
    }
    if (/(?:此|该)设置仅(?:对|适用于)(?:本次发布后创建|新创建|新建)的集群(?:有效|生效|。|$)/.test(line)) {
      issues.push({
        rule: 'backup-scope', text: line, requiresEn: /\bThis setting only applies to newly created backups\b/i,
        reason: '英文限制的是备份的创建时间，中文却限制了集群的创建时间，可能导致用户误判能否恢复。',
        suggestion: '此设置仅适用于新创建的备份。',
      })
    }
    const version = /\bMilvus\s+v?(\d+\.\d+(?:\.\d+)?)\s*(?:能力|功能)?仅支持\s*On-demand Clusters\b/i.exec(line)?.[1]
    if (version && !/Lake-Search|湖检索型/i.test(line)) {
      issues.push({
        rule: 'product-scope', text: line,
        requiresEn: new RegExp('Milvus\\s+v?' + version.replaceAll('.', '\\.') + ' (?:capabilities|features) are supported on Lake-Search only\\b', 'i'),
        reason: `英文限定 Milvus ${version} 功能仅在 Lake-Search 上可用。中文写成了 On-demand Clusters，可能误导用户选择集群。`,
        suggestion: `本次发布中，只有湖检索型（Lake-Search）支持 Milvus ${version} 的功能。`,
      })
    }
    if (/删除(?:该|原|现有的?)?索引并[^。；]{0,30}创建(?:另一个|新的?)\s*(?:集合|Collection)(?:[。，,]|$)/i.test(line) && !/不要|不能|无需|禁止/.test(line)) {
      issues.push({
        rule: 'index-target', text: line,
        requiresEn: /drop the index and (?:re)?create (?:another|a new index)(?! collection)\b/i,
        reason: '英文要求重建索引，中文却让用户创建另一个 Collection。照做会操作错误的资源。',
        suggestion: '如需调整设置，请删除原索引，再使用所需设置重新创建索引。',
      })
    }
    const savings = discount(line)
    if (savings) issues.push(savings)
  }
  return issues
}

// Compare only Build Level tables with an unambiguous option number and
// vector dimension. Benchmark examples can legitimately vary by market.
export function compareCapacity(en: string[], zh: string[]): CandidateIssue | undefined {
  const table = (lines: string[]) => lines.filter(l => /^\|/.test(l)).map(l => l.split('|').map(c => c.trim()))
  const [english, chinese] = [table(en), table(zh)]
  if (!/^Build Level/i.test(english[0]?.[1] ?? '') || !/^Capacity \(Per CU\)/i.test(english[0][2]) ||
      !chinese[0]?.[1].includes('构建级别') || !chinese[0][2]?.includes('容量')) return
  const options = [] as { key: string; expected: number; actual: number; reference: string; text: string }[]
  for (const row of english) {
    const level = /\((\d+)\)/.exec(row[1])?.[1]
    const expected = /^(\d+(?:\.\d+)?) million (\d+)-dim vectors\b/i.exec(row[2])
    if (!level || !expected) continue
    const matches = chinese.filter(r => /[（(](\d+)[）)]/.exec(r[1])?.[1] === level)
    if (matches.length !== 1) continue
    const actual = /^(\d+(?:\.\d+)?)\s*万/.exec(matches[0][2])
    const dimension = /(\d+)\s*维/.exec(matches[0][2] + ' ' + chinese[0][2])?.[1]
    if (!actual || dimension !== expected[2]) continue
    const tenThousands = Number(expected[1]) * 100
    if (Math.abs(tenThousands - Number(actual[1])) > 1e-6) {
      options.push({ key: level, expected: tenThousands, actual: Number(actual[1]),
        reference: row.slice(1, -1).join(' | '), text: matches[0].slice(1, -1).join(' | ') })
    }
  }
  if (!options.length) return
  const first = options[0]
  return {
    rule: 'capacity', text: first.text, reference: first.reference,
    reason: `有 ${options.length} 行容量与英文基准测试不同。构建级别 ${first.key} 的英文为每 CU ${first.expected} 万个向量，中文为 ${first.actual} 万。`,
    suggestion: '请核实两张表的测试配置，逐行检查容量、QPS 和召回率。',
  }
}

// Reuse the same Chinese-side predicates on the edited file. A different
// section hash alone does not prove the reported defect disappeared.
export function stillFails(check: ContentCheck, section: SectionNode, lines: string[]): boolean {
  if (check.rule === 'search-parameters') {
    const python = section.blocks.filter(b => b.code && normalizeCodeFenceLang(b.code.lang) === 'python')
    return python.length !== 1 || python[0].sha256 === check.python_sha256
  }
  if (check.rule === 'button-effect') return upgradeButton.test(section.raw)
  return candidateIssues(section, lines).some(issue => issue.rule === check.rule)
}
