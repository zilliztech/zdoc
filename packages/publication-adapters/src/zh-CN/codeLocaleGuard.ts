import { existsSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import type {GeneratedDocument, PublicationAdapter} from '../types.ts';
import { applyZhCnCodeRules, extractFencedCodeBlocks, extractNonFencedLines} from './codeReplacements.ts';

export const ZH_CN_CODE_LOCALE_GUARD_ID = 'zh-CN.code-locale-guard';
export const ZH_CN_CODE_LOCALE_GUARD_ENV = 'ZH_CN_CODE_LOCALE_GUARD';

// Manual ids come from packages/docs-tooling/src/manuals/registry.ts. BYOC is
// registered as `guides-byoc`; there is no standalone `agents` manual.
const GUARDED_MANUALS = new Set(['guides', 'guides-byoc']);

export interface ZhCnCodeLocaleViolation {
  line: number;
  snippet: string;
  ruleIds: readonly string[];
}

export interface ZhCnCodeLocaleFileViolation extends ZhCnCodeLocaleViolation {
  path: string;
}

// The guard reuses the deterministic rules instead of re-implementing looser
// matchers: a block or line is a violation exactly when `applyZhCnCodeRules`
// would change it, so `localized-docs backfill-code-rules` always clears the
// finding and the guard cannot deadlock on shapes the rules cannot localize.
// The same options as `applyZhCnCodeLocale` keep both passes in sync, including
// bare Global region ids in prose and inline code.
const GUARD_RULE_OPTIONS = {providers: false, endpointTokens: false, bareRegions: true} as const;

export function findZhCnCodeLocaleViolations(contents: string): ZhCnCodeLocaleViolation[] {
  const violations: ZhCnCodeLocaleViolation[] = [];
  for (const block of extractFencedCodeBlocks(contents)) {
    const normalized = applyZhCnCodeRules(block.body, GUARD_RULE_OPTIONS);
    if (normalized.appliedRuleIds.length === 0 || normalized.transformed === block.body) continue;
    const before = block.body.split('\n');
    const after = normalized.transformed.split('\n');
    for (let offset = 0; offset < before.length; offset += 1) {
      if (before[offset] === after[offset]) continue;
      violations.push({
        line: block.startLine + 2 + offset,
        snippet: before[offset].trim(),
        ruleIds: normalized.appliedRuleIds,
      });
    }
  }
  // Everything outside fences is checked line by line: prose, inline code, and
  // table rows all publish as-is, and the backfill normalizer rewrites the same
  // lines.
  for (const line of extractNonFencedLines(contents)) {
    const normalized = applyZhCnCodeRules(line.text, GUARD_RULE_OPTIONS);
    if (normalized.appliedRuleIds.length === 0 || normalized.transformed === line.text) continue;
    violations.push({
      line: line.line,
      snippet: line.text.trim(),
      ruleIds: normalized.appliedRuleIds,
    });
  }
  return violations.sort((left, right) => left.line - right.line);
}

async function listMarkdownFiles(directory: string): Promise<string[]> {
  if (!existsSync(directory)) return [];
  const entries = await readdir(directory, {withFileTypes: true});
  const files: string[] = [];
  for (const entry of entries.sort((left, right) => left.name.localeCompare(right.name, 'en'))) {
    const target = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await listMarkdownFiles(target));
    else if (entry.isFile() && /\.mdx?$/u.test(entry.name)) files.push(target);
  }
  return files;
}

function formatViolations(root: string, violations: readonly ZhCnCodeLocaleFileViolation[]): string {
  const details = violations
    .slice(0, 10)
    .map(item => `  ${item.path}:${item.line} [${item.ruleIds.join(', ')}] ${item.snippet}`)
    .join('\n');
  const more = violations.length > 10 ? `\n  … ${violations.length - 10} more` : '';
  return [
    `Chinese code examples still use Global cloud regions or endpoints (${violations.length}):`,
    `${details}${more}`,
    `Root: ${root}`,
    'Run `pnpm docs-tooling localized-docs backfill-code-rules --root content/zh-CN --apply`',
    'for a content checkout, or normalize the Lark/localized-docs sources before publishing.',
  ].join('\n');
}

export const zhCnCodeLocaleGuard: PublicationAdapter = Object.freeze({
  id: ZH_CN_CODE_LOCALE_GUARD_ID,
  transformDocument(document, _context): GeneratedDocument {
    // Normalization happens in localized-docs code sync / the backfill command;
    // the final staged tree so it also sees files overlaid after the fetch stage.
    return document;
  },
  async validatePublication(root, context): Promise<void> {
    if (context.site !== 'zh-CN' || !GUARDED_MANUALS.has(context.manual)) return;
    const violations: ZhCnCodeLocaleFileViolation[] = [];
    for (const file of await listMarkdownFiles(join(root, context.outputDir))) {
      const contents = await readFile(file, 'utf8');
      for (const violation of findZhCnCodeLocaleViolations(contents)) {
        violations.push({
          ...violation,
          path: relative(root, file).split('\\').join('/'),
        });
      }
    }
    if (violations.length === 0) return;
    const message = formatViolations(root, violations);
    if ((process.env[ZH_CN_CODE_LOCALE_GUARD_ENV] ?? '').toLowerCase() === 'enforce') {
      throw new Error(message);
    }
    process.stderr.write(`${message}\n`);
  },
});