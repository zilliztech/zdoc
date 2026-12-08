import type {GeneratedDocument, PublicationAdapter} from '../types.ts';
import {extractFencedCodeBlocks} from './codeReplacements.ts';

export const ZH_CN_CODE_LOCALE_GUARD_ID = 'zh-CN.code-locale-guard';

const DEFAULT_MANUALS = new Set(['guides', 'byoc', 'agents']);

const REGION_ASSIGNMENT = /(?:regionId|region_id)["']?\s*[:=][^\n]*/giu;
const GLOBAL_REGION = /(?:aws|gcp|az|azure)-(?:(?:us|eu|ap|ca|sa|me|af)-(?:east|west|central|north|south|northeast|southeast|northwest|southwest)-?\d+|eastus\d*|westus\d*|centralus|northcentralus|southcentralus|northeurope|westeurope|eastasia|southeastasia|japaneast|japanwest|centralindia|australiaeast|uksouth|koreacentral)/u;
const GLOBAL_ENDPOINT_REGION = /\.(?:(?:aws|gcp|az|azure)-)?(?:us|eu|ap|ca|sa|me|af)-(?:east|west|central|north|south|northeast|southeast|northwest|southwest)-?\d+\.(?:vectordb|api|cloud)[\w.-]*zilliz(?:cloud)?\.com/u;
// Matches bare or scheme-qualified Global Zilliz hosts inside code fences.
// The Chinese families are `*.zilliz.com.cn` (and `cloud.zilliz.com.cn`), so a
// `zillizcloud.com` host or a Global console host is always a leftover.
const GLOBAL_ENDPOINT_HOST = /(?:^|[^\w.-])(?:[\w{}-]+\.)*(?:zillizcloud\.com|cloud\.zilliz\.com)(?!\.cn)/u;

export interface ZhCnCodeLocaleViolation {
  line: number;
  kind: 'region-assignment' | 'endpoint-region' | 'global-endpoint';
  snippet: string;
}

export function findZhCnCodeLocaleViolations(contents: string): ZhCnCodeLocaleViolation[] {
  const violations: ZhCnCodeLocaleViolation[] = [];
  for (const block of extractFencedCodeBlocks(contents)) {
    const lines = block.body.split('\n');
    for (let offset = 0; offset < lines.length; offset += 1) {
      const line = lines[offset];
      const lineNumber = block.startLine + 2 + offset;
      const regionAssignment = [...line.matchAll(REGION_ASSIGNMENT)].find(match => GLOBAL_REGION.test(match[0]));
      if (regionAssignment) {
        violations.push({line: lineNumber, kind: 'region-assignment', snippet: line.trim()});
        continue;
      }
      if (GLOBAL_ENDPOINT_REGION.test(line)) {
        violations.push({line: lineNumber, kind: 'endpoint-region', snippet: line.trim()});
        continue;
      }
      if (GLOBAL_ENDPOINT_HOST.test(line)) {
        violations.push({line: lineNumber, kind: 'global-endpoint', snippet: line.trim()});
      }
    }
  }
  return violations;
}

function formatViolations(path: string, violations: readonly ZhCnCodeLocaleViolation[]): string {
  const details = violations
    .slice(0, 10)
    .map(item => `  ${path}:${item.line} [${item.kind}] ${item.snippet}`)
    .join('\n');
  const more = violations.length > 10 ? `\n  … ${violations.length - 10} more` : '';
  return [
    `Chinese code examples still use Global cloud regions or endpoints (${violations.length}):`,
    `${details}${more}`,
    'Run `pnpm docs-tooling localized-docs backfill-code-rules --root content/zh-CN --apply`',
    'or add the missing deterministic rule before publishing.',
  ].join('\n');
}

export const zhCnCodeLocaleGuard: PublicationAdapter = Object.freeze({
  id: ZH_CN_CODE_LOCALE_GUARD_ID,
  transformDocument(document, context): GeneratedDocument {
    if (context.site !== 'zh-CN' || !DEFAULT_MANUALS.has(context.manual)) return document;
    const violations = findZhCnCodeLocaleViolations(document.contents);
    if (violations.length > 0) throw new Error(formatViolations(document.path, violations));
    return document;
  },
  async validatePublication() {},
});
