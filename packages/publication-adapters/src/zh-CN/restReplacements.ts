import type {GeneratedDocument, PublicationAdapter} from '../types.ts';
import {applyZhCnCodeRules} from './codeReplacements.ts';
import {normalizeDecoratedHttpSchemes} from './contentMatchers.ts';
import {transformMarkdownBody} from './markdownBody.ts';

export const ZH_CN_REST_REPLACEMENTS_ID = 'zh-CN.rest-replacements';

// REST examples are Global-site snippets that the Chinese reference renders
// against the Chinese site defaults: Chinese endpoint hosts, provider `ali`,
// `ali-cn-hangzhou` region, and OSS storage placeholders.
export function normalizeZhCnRestExamples(contents: string): string {
  return applyZhCnCodeRules(normalizeDecoratedHttpSchemes(contents), {
    providers: true,
    endpointTokens: true,
    bareHosts: false,
    // The pre-existing REST adapter never rewrote plain console links; keep
    // that behavior so reference publication stays byte-compatible.
    consoleDomain: false,
  }).transformed;
}

export const zhCnRestReplacements: PublicationAdapter = Object.freeze({
  id: ZH_CN_REST_REPLACEMENTS_ID,
  transformDocument(document, context): GeneratedDocument {
    if (context.site !== 'zh-CN' || context.manual !== 'rest') return document;
    return {...document, contents: transformMarkdownBody(document.contents, normalizeZhCnRestExamples)};
  },
  async validatePublication() {},
});
