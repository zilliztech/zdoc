import { randomUUID } from 'node:crypto'
import { readFile, rename, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { checkPythonSyntax } from '../adapters/python-syntax.ts'
import { readLocalizedGroup } from '../adapters/fs-reader.ts'
import { parseBaselineJson, validateBaselineConsistency } from '../core/baseline.ts'
import { allowedActions, priorityLabel, reviewPriority } from '../core/review-policy.ts'
import { decisionSchema, enVersion, isOutstanding } from '../core/review-state.ts'
import { sha256Hex } from '../core/types.ts'

export async function resolveReview(args: string[], repositoryRoot: string): Promise<string> {
  const { values } = parseArgs({
    args, strict: true, allowPositionals: false,
    options: {
      root: { type: 'string', default: join(repositoryRoot, 'localized-docs/zh-CN/guides') },
      page: { type: 'string' }, id: { type: 'string' },
      action: { type: 'string' }, note: { type: 'string' },
    },
  })
  const decision = decisionSchema.safeParse({ action: values.action, note: values.note })
  if (!values.page || !values.id || !decision.success) {
    throw new Error('resolve-review --page PAGE --id ID --action fixed|verified|keep-local|defer --note "理由"')
  }
  const group = await readLocalizedGroup({ root: values.root, page: values.page, repositoryRoot })
  if (group.errors.length) throw new Error(group.errors.map(e => e.message).join('\n'))
  const page = group.pages.find(p => p.pageId === values.page)
  const baseline = page?.baseline
  const state = baseline?.review_state
  const item = state?.items.find(i => i.id === values.id)
  if (!page?.sourceMdText || !baseline || !state || !item || !isOutstanding(item)) {
    throw new Error('找不到对应的未决项，请确认当前分支、页面和审校编号。')
  }
  const allowed = allowedActions(item)
  if (!allowed.includes(decision.data.action)) {
    throw new Error(`${priorityLabel[reviewPriority(item)]} · ${item.id}。可用的处理方式为 ${allowed.join('、')}。${item.reason}`)
  }
  item.decision = decision.data
  const remaining = state.items.filter(isOutstanding).length
  if (!remaining) state.last_synced_en = enVersion(baseline.en_baseline)

  // Keep the earlier section fingerprints. A hand-edited section must still
  // be protected by the next three-way diff, even after a whole-file review.
  baseline.zh_reviewed.source_sha256 = sha256Hex(page.sourceMdText)
  const json = JSON.stringify(baseline, null, 2) + '\n'
  const parsed = parseBaselineJson(json)
  if ('errors' in parsed) throw new Error(parsed.errors[0].message)
  const errors = validateBaselineConsistency({
    baseline, dirPageId: page.pageId, pageConfig: page.config, sourceMdText: page.sourceMdText,
    checkPythonSyntax,
  })
  if (errors.length) throw new Error(errors[0].message)

  const path = join(page.pageDir, '.baseline.json')
  const temp = path + '.' + randomUUID()
  await writeFile(temp, json, { flag: 'wx' })
  try {
    if (await readFile(path, 'utf8') !== page.baselineJsonText ||
        await readFile(join(page.pageDir, 'source.md'), 'utf8') !== page.sourceMdText) {
      throw new Error('审校期间文件已改变，请核实最新内容。')
    }
    await rename(temp, path)
  } catch (error) {
    await unlink(temp).catch(() => {})
    throw error
  }
  return `${page.pageId} · ${item.id} · ${item.decision.action} · 剩余 ${remaining} 项。请将 .baseline.json 与正文改动一起提交。`
}
