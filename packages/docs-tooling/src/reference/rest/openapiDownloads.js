'use strict';

const path = require('node:path');

// The Chinese and Japanese REST landing pages are candidate-derived, so their
// download sections are injected into the staged copies during REST publication
// instead of being hand-edited on master. The English landing page is
// master-authoritative and carries the section directly.
const MARKER = '{/* openapi-downloads */}';
const START = '{/* openapi-downloads:start */}';
const END = '{/* openapi-downloads:end */}';
const PRIMARY_SPEC_PATH = '/openapi/zilliz-v2.json';
const JA_SPEC_PATH = '/openapi/zilliz-v2-ja-JP.json';

const BLOCKS = {
  'en-US': [
    '## OpenAPI Specification',
    '',
    'Download the OpenAPI specification (V2) for the current release of Zilliz Cloud.',
    '',
    `- [Zilliz Cloud OpenAPI specification (V2)](${PRIMARY_SPEC_PATH})`,
  ].join('\n'),
  'zh-CN': [
    '## OpenAPI 规范',
    '',
    '下载 Zilliz Cloud 当前已发布版本的 OpenAPI 规范（V2）。',
    '',
    `- [Zilliz Cloud OpenAPI 规范（V2）](${PRIMARY_SPEC_PATH})`,
  ].join('\n'),
  'ja-JP': [
    '## OpenAPI 仕様',
    '',
    'Zilliz Cloud で現在公開中のバージョンの OpenAPI 仕様（V2）をダウンロードできます。',
    '',
    `- [Zilliz Cloud OpenAPI 仕様（V2）](${JA_SPEC_PATH})`,
  ].join('\n'),
};

function renderOpenApiDownloadsBlock(lang) {
  const body = BLOCKS[lang];
  if (!body) throw new Error(`REST_OPENAPI_DOWNLOADS_LANG_INVALID: ${lang}`);
  return `${START}\n${body}\n${END}`;
}

// Idempotent: a preserved source may carry the bare marker, while a repeated
// run over an already-injected staged copy replaces the sentinel block.
function injectOpenApiDownloads(content, lang) {
  const block = renderOpenApiDownloadsBlock(lang);
  if (content.includes(MARKER)) return content.replace(MARKER, block);
  const start = content.indexOf(START);
  const end = content.indexOf(END);
  if (start !== -1 && end > start) {
    return `${content.slice(0, start)}${block}${content.slice(end + END.length)}`;
  }
  return `${content.replace(/\s+$/, '')}\n\n${block}\n`;
}

// Resolves the staged landing pages that receive an injected download section.
// The zh-CN site publishes its own landing; the en site additionally emits the
// docusaurus-i18n ja-JP tree, whose landing is staged under the translation
// root. The en-US landing is master-authored and never injected.
function resolveOpenApiDownloadTargets({site, landingPage, publication, localizedTargets = []}) {
  const landingRelativePath = `${publication.contentRoot}/${landingPage}`;
  if (site === 'zh-CN') {
    return [{relativePath: landingRelativePath, lang: 'zh-CN'}];
  }
  if (site !== 'en') return [];
  const landingFile = path.posix.relative(publication.outputDir, landingRelativePath);
  return localizedTargets
    .filter(target => target.lang === 'ja-JP')
    .map(target => ({relativePath: `${target.outputDir}/${landingFile}`, lang: 'ja-JP'}));
}

module.exports = {injectOpenApiDownloads, renderOpenApiDownloadsBlock, resolveOpenApiDownloadTargets};
