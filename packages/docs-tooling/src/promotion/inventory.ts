import { parseArgs } from 'node:util'
import { pinned, readGit } from '../features/adapters/pilot.ts'
import { readGuideOutputs } from './outputs.ts'
import { buildInventory, renderMarkdown } from './report.ts'
import { scanGuides } from './sources.ts'

function options([action, ...args]: string[]) {
  const usage = new Error('Usage: promotion inventory --master <commit> --dev <commit> [--format json|markdown]')
  if (action !== 'inventory') throw usage
  try {
    const { values, tokens } = parseArgs({
      args, tokens: true,
      options: { master: { type: 'string' }, dev: { type: 'string' }, format: { type: 'string' } },
    })
    const flags = tokens.filter(token => token.kind === 'option')
    if (new Set(flags.map(flag => flag.name)).size !== tokens.length) throw usage
    const { master, dev, format = 'json' } = values
    if (!master || !dev || !pinned.test(master) || !pinned.test(dev)) throw usage
    if (format !== 'json' && format !== 'markdown') throw usage
    return { master, dev, format }
  } catch {
    throw usage
  }
}

export function inventoryCommand(root: string, argv: string[]) {
  const { master, dev, format } = options(argv)
  for (const [name, sha] of Object.entries({ master, dev })) {
    try {
      if (readGit(root, ['cat-file', '-t', sha]).toString().trim() === 'commit') continue
    } catch {
      // A missing object must fail the scan without exposing the local Git command or paths.
    }
    throw new Error('Expected an available ' + name + ' commit')
  }
  const scan = scanGuides(root, master)
  const report = buildInventory(master, dev, scan, source => readGuideOutputs(root, dev, source))
  return format === 'markdown' ? renderMarkdown(report) : JSON.stringify(report, null, 2) + '\n'
}
