import {
  JAVASCRIPT_IDENTIFIER_CONTINUE,
  replaceStandaloneEndpointToken,
} from './contentMatchers.ts';

export interface ZhCnCodeRule {
  id: string;
  description: string;
  apply(text: string): {transformed: string; matched: boolean};
}

export const CLUSTER_ENDPOINT = 'https://{cluster-id}.{region}.vectordb.zilliz.com.cn:19530';
export const PROJECT_ENDPOINT = 'https://{project-id}.{region}.api.cloud.zilliz.com.cn';
export const GLOBAL_ENDPOINT = 'https://glo-xxxx.global-cluster.vectordb.zilliz.com.cn';
export const PRIVATE_ENDPOINT = 'https://{cluster-id}-privatelink.{region}.vectordb.zilliz.com.cn';

// `<` opens the HTML tag that visually closes the host (`…zilliz.com</code>` in
// rendered endpoint prompts); a hostname can never contain it, so it is a safe
// terminal just like the closing brackets. `\` covers the `\"` escape that
// closes a host embedded in a JSON/JS string literal (x-base-urls shell
// commands carry no port, so nothing else terminates them).
const HOST_CLOSING_CONTEXT = String.raw`[\s)\]}>"'<|\\\x60。，；！？]|\\[)\]|]`;
const HOST_EMPHASIS_CONTEXT = `(?:\\*{1,2}|_)(?=$|${HOST_CLOSING_CONTEXT}|[.,;])`;
const HOST_TERMINAL = `(?=$|[:/?#]|${HOST_CLOSING_CONTEXT}|${HOST_EMPHASIS_CONTEXT}|[.,;](?=$|${HOST_CLOSING_CONTEXT}))`;

function legacyEndpointHostMatcher(hostPattern: string): RegExp {
  return new RegExp(`https?://${hostPattern}${HOST_TERMINAL}`, 'giu');
}

// Code examples often carry bare hosts (`Host: in01.aws-us-west-2.vectordb
// .zillizcloud.com`, `address: …`). The lookbehind keeps URLs to other hosts
// from being re-processed; the scheme hosts were already rewritten above.
function bareEndpointHostMatcher(hostPattern: string): RegExp {
  return new RegExp(`(?<![\\w./:@-])${hostPattern}(?![\\w.-])${HOST_TERMINAL}`, 'giu');
}

// Cluster and project ids are sometimes masked in documentation examples
// (`in03-************`, `in01-&ast;...`; `&ast;` is the HTML entity form that
// translated pages use for `*`). A pure wildcard segment (`*` in
// `*.api.example.com`) is a domain pattern, not an id, so require the segment
// to contain at least one normal id character as well.
const CLUSTER_ID_SEGMENT = String.raw`(?=(?:[\w{}-]|&ast;|\*)*[\w{}-])(?:[\w{}-]|&ast;|\*)+`;

const CONTROL_PLANE_ENDPOINT_HOST = legacyEndpointHostMatcher(String.raw`api\.cloud\.zilliz\.com(?:\.cn)?`);
const LEGACY_PROJECT_ENDPOINT_HOST = legacyEndpointHostMatcher(String.raw`(${CLUSTER_ID_SEGMENT})\.([\w{}-]+)\.api\.zillizcloud\.com(?:\.cn)?`);
const PROJECT_ENDPOINT_HOST = legacyEndpointHostMatcher(String.raw`(${CLUSTER_ID_SEGMENT})\.([\w{}-]+)\.api\.zilliz\.com\.cn`);
const CURRENT_PROJECT_ENDPOINT_HOST = legacyEndpointHostMatcher(String.raw`(${CLUSTER_ID_SEGMENT})\.([\w{}-]+)\.api\.cloud\.zilliz\.com(?!\.cn)`);
const LEGACY_SERVERLESS_ENDPOINT_HOST = legacyEndpointHostMatcher(String.raw`(${CLUSTER_ID_SEGMENT})\.serverless\.([\w{}-]+)\.vectordb\.zillizcloud\.com(?:\.cn)?`);
const SERVERLESS_ENDPOINT_HOST = legacyEndpointHostMatcher(String.raw`(${CLUSTER_ID_SEGMENT})\.serverless\.([\w{}-]+)\.vectordb\.zilliz\.com\.cn(?:\.cn)?`);
const CURRENT_SERVERLESS_ENDPOINT_HOST = legacyEndpointHostMatcher(String.raw`(${CLUSTER_ID_SEGMENT})\.serverless\.([\w{}-]+)\.cloud\.zilliz\.com(?!\.cn)`);
const LEGACY_CLUSTER_API_ENDPOINT_HOST = legacyEndpointHostMatcher(String.raw`(${CLUSTER_ID_SEGMENT})\.api\.([\w{}-]+)\.zillizcloud\.com(?:\.cn)?`);
const LEGACY_CLUSTER_ENDPOINT_HOST = legacyEndpointHostMatcher(String.raw`(${CLUSTER_ID_SEGMENT})\.([\w{}-]+)\.vectordb\.zillizcloud\.com(?:\.cn)?`);
const TARGET_ENDPOINT_HOST_WITH_CN = new RegExp(
  `((?:api\\.cloud|(?:${CLUSTER_ID_SEGMENT})\\.[\\w{}-]+\\.api\\.cloud|(?:${CLUSTER_ID_SEGMENT})\\.serverless\\.[\\w{}-]+\\.cloud|(?:${CLUSTER_ID_SEGMENT})\\.[\\w{}-]+\\.vectordb(?:-[a-z0-9]+)?)\\.zilliz\\.com)(?:\\.cn)+${HOST_TERMINAL}`,
  'giu',
);

// Global provider regions that the Chinese site localizes. `aws-cn-*`,
// `ali-cn-*`, `tc-*`, and other China region ids intentionally do not match.
const GLOBAL_AREA = String.raw`(?:us|eu|ap|ca|sa|me|af|asia|europe|australia|northamerica|southamerica)`;
const GLOBAL_AREA_NAME = String.raw`(?:east|west|central|north|south|northeast|southeast|northwest|southwest)`;
const GLOBAL_REGION_VALUE = String.raw`(?:aws|gcp|az|azure)-${GLOBAL_AREA}-${GLOBAL_AREA_NAME}-?\d+`;
const AZURE_REGION_VALUE = String.raw`(?:az|azure)-(?:eastus\d*|westus\d*|centralus|northcentralus|southcentralus|northeurope|westeurope|eastasia|southeastasia|japaneast|japanwest|centralindia|australiaeast|australiasoutheast|uksouth|koreacentral|germanywestcentral|norwayeast|swedencentral|switzerlandnorth|francecentral|canadacentral)`;
const GLOBAL_PROVIDER_REGION = `(?:${GLOBAL_REGION_VALUE}|${AZURE_REGION_VALUE})`;

// Region-shaped label used by bare `host.<region>.zillizcloud.com` examples,
// including China regions such as ali-cn-hangzhou.
const REGION_LABEL = String.raw`(?:(?:aws|gcp|az|azure|ali|tc)-(?:${GLOBAL_AREA}|cn)-[a-z0-9-]+|${AZURE_REGION_VALUE})`;

// A global region segment that sits in the region slot of a Zilliz endpoint
// host, e.g. `demo.us-west-2.vectordb.zillizcloud.com`,
// `in01.gcp-us-west1.vectordb.zilliz.com.cn`, or
// `project.aws-us-west-2.api.cloud.zilliz.com.cn`.
const ENDPOINT_REGION = new RegExp(
  `(?<=\\.)(?:(?:(?:aws|gcp|az|azure)-)?${GLOBAL_AREA}-${GLOBAL_AREA_NAME}-?\\d+|${AZURE_REGION_VALUE})(?=\\.(?:vectordb(?:-[a-z0-9]+)?|api\\.cloud|api|cloud)\\.zilliz(?:cloud)?\\.com(?:\\.cn)?${HOST_TERMINAL})`,
  'giu',
);

const PROVIDER_ASSIGNMENT = new RegExp(
  `(?<![${JAVASCRIPT_IDENTIFIER_CONTINUE}])(["']?)(cloudId|cloud_id)\\1(\\s*[:=]\\s*)(["']?)(aws|gcp|azure)(?![${JAVASCRIPT_IDENTIFIER_CONTINUE}-])\\4`,
  'giu',
);
const REGION_ASSIGNMENT = new RegExp(
  `(?<![${JAVASCRIPT_IDENTIFIER_CONTINUE}])(["']?)(regionId|region_id)\\1(\\s*[:=]\\s*)(["']?)(?:${GLOBAL_PROVIDER_REGION})(?![${JAVASCRIPT_IDENTIFIER_CONTINUE}-])\\4`,
  'giu',
);

const PROVIDER_TABLE_ROW = /(^|[\n|]\s*(?:cloudId|cloud_id)\s*(?::|=|\|)\s*["']?)(?:aws|gcp|azure)(?=["']?\s*(?:\||,|$))/gimu;
const REGION_TABLE_ROW = new RegExp(
  `(^|[\\n|]\\s*(?:regionId|region_id)\\s*(?::|=|\\|)\\s*["']?)(?:${GLOBAL_PROVIDER_REGION})(?=["']?\\s*(?:\\||,|$))`,
  'gimu',
);

const STORAGE_PATH = /(STORAGE_PATH\s*=\s*["'])s3:\/\/your\/data\/path\/in\/external\/storage(?:\/)?(["'])/giu;
const OBJECT_URL_TABLE = /(^|\n\|\s*object_url\s*\|\s*)(?::\/\/|s3:\/\/)?your\/data\/path\/in\/external\/storage\.json(\s*\|)/gimu;
const OBJECT_URL_ASSIGNMENT = /((?:object_url|objectUrl)["']?\s*(?::|=)\s*["'])(?::\/\/|s3:\/\/)?your\/data\/path\/in\/external\/storage\.json(["'])/giu;

function rule(
  id: string,
  description: string,
  replacements: readonly (readonly [RegExp, string])[],
): ZhCnCodeRule {
  return {
    id,
    description,
    apply(text: string) {
      let transformed = text;
      for (const [pattern, replacement] of replacements) transformed = transformed.replace(pattern, replacement);
      return {transformed, matched: transformed !== text};
    },
  };
}

function endpointTokenRule(): ZhCnCodeRule {
  return {
    id: 'zh-cn-endpoint-tokens',
    description: 'Map Global endpoint placeholder tokens to the Chinese endpoint templates',
    apply(text: string) {
      let transformed = text;
      for (const [token, replacement] of [
        ['YOUR_CLUSTER_ENDPOINT', CLUSTER_ENDPOINT],
        ['YOUR_CLUSTER_PUBLIC_ENDPOINT', CLUSTER_ENDPOINT],
        ['YOUR_ZILLIZ_CLOUD_ENDPOINT', PROJECT_ENDPOINT],
        ['YOUR_PROJECT_ENDPOINT', PROJECT_ENDPOINT],
        ['YOUR_GLOBAL_ENDPOINT', GLOBAL_ENDPOINT],
        ['YOUR_PRIVATE_ENDPOINT', PRIVATE_ENDPOINT],
      ] as const) transformed = replaceStandaloneEndpointToken(transformed, token, replacement);
      return {transformed, matched: transformed !== text};
    },
  };
}

export const ZH_CN_CONSOLE_DOMAIN_RULE = rule(
  'zh-cn-console-domain',
  'Map the Global Zilliz Cloud console domain cloud.zilliz.com to cloud.zilliz.com.cn',
  [[new RegExp(`(?<![\\w.@-])cloud\\.zilliz\\.com(?!\\.cn)${HOST_TERMINAL}`, 'giu'), 'cloud.zilliz.com.cn']],
);

export const ZH_CN_ENDPOINT_HOST_RULE = rule(
  'zh-cn-endpoint-hosts',
  'Map Global Zilliz Cloud endpoint hosts to the Chinese zilliz.com.cn families',
  [
    [CONTROL_PLANE_ENDPOINT_HOST, 'https://api.cloud.zilliz.com.cn'],
    [LEGACY_PROJECT_ENDPOINT_HOST, 'https://$1.$2.api.cloud.zilliz.com.cn'],
    [PROJECT_ENDPOINT_HOST, 'https://$1.$2.api.cloud.zilliz.com.cn'],
    [CURRENT_PROJECT_ENDPOINT_HOST, 'https://$1.$2.api.cloud.zilliz.com.cn'],
    [LEGACY_SERVERLESS_ENDPOINT_HOST, 'https://$1.serverless.$2.cloud.zilliz.com.cn'],
    [SERVERLESS_ENDPOINT_HOST, 'https://$1.serverless.$2.cloud.zilliz.com.cn'],
    [CURRENT_SERVERLESS_ENDPOINT_HOST, 'https://$1.serverless.$2.cloud.zilliz.com.cn'],
    [legacyEndpointHostMatcher(String.raw`(${CLUSTER_ID_SEGMENT})\.([\w{}-]+)\.(vectordb-[a-z0-9]+)\.zillizcloud\.com(?:\.cn)?`), 'https://$1.$2.$3.zilliz.com.cn'],
    [legacyEndpointHostMatcher(String.raw`(${CLUSTER_ID_SEGMENT})\.(${REGION_LABEL})\.zillizcloud\.com(?:\.cn)?`), 'https://$1.$2.vectordb.zilliz.com.cn'],
    // The Python SDK documents project endpoints with the api segment before
    // the region slot (`{id}.api.{region}.cloud.zilliz.com`), e.g. the
    // get_connection_addr sample output. The region-first family above does
    // not cover it, so the host would keep the Global domain.
    [legacyEndpointHostMatcher(String.raw`(${CLUSTER_ID_SEGMENT})\.api\.(${REGION_LABEL})\.cloud\.zilliz\.com(?!\.cn)`), 'https://$1.api.$2.cloud.zilliz.com.cn'],
    [LEGACY_CLUSTER_API_ENDPOINT_HOST, 'https://$1.$2.vectordb.zilliz.com.cn'],
    [LEGACY_CLUSTER_ENDPOINT_HOST, 'https://$1.$2.vectordb.zilliz.com.cn'],
    [TARGET_ENDPOINT_HOST_WITH_CN, '$1.cn'],
  ],
);

export const ZH_CN_BARE_ENDPOINT_HOST_RULE = rule(
  'zh-cn-bare-endpoint-hosts',
  'Map bare Global Zilliz Cloud endpoint hosts in code examples to the Chinese zilliz.com.cn families',
  [
    [bareEndpointHostMatcher(String.raw`api\.cloud\.zilliz\.com(?:\.cn)?`), 'api.cloud.zilliz.com.cn'],
    [bareEndpointHostMatcher(String.raw`(${CLUSTER_ID_SEGMENT})\.([\w{}-]+)\.api\.zillizcloud\.com(?:\.cn)?`), '$1.$2.api.cloud.zilliz.com.cn'],
    [bareEndpointHostMatcher(String.raw`(${CLUSTER_ID_SEGMENT})\.([\w{}-]+)\.api\.cloud\.zilliz\.com(?!\.cn)`), '$1.$2.api.cloud.zilliz.com.cn'],
    [bareEndpointHostMatcher(String.raw`(${CLUSTER_ID_SEGMENT})\.serverless\.([\w{}-]+)\.vectordb\.zillizcloud\.com(?:\.cn)?`), '$1.serverless.$2.cloud.zilliz.com.cn'],
    [bareEndpointHostMatcher(String.raw`(${CLUSTER_ID_SEGMENT})\.serverless\.([\w{}-]+)\.cloud\.zilliz\.com(?!\.cn)`), '$1.serverless.$2.cloud.zilliz.com.cn'],
    [bareEndpointHostMatcher(String.raw`(${CLUSTER_ID_SEGMENT})\.([\w{}-]+)\.(vectordb-[a-z0-9]+)\.zillizcloud\.com(?:\.cn)?`), '$1.$2.$3.zilliz.com.cn'],
    [bareEndpointHostMatcher(String.raw`(${CLUSTER_ID_SEGMENT})\.(${REGION_LABEL})\.zillizcloud\.com(?:\.cn)?`), '$1.$2.vectordb.zilliz.com.cn'],
    // Bare form of the api-before-region project endpoint family above.
    [bareEndpointHostMatcher(String.raw`(${CLUSTER_ID_SEGMENT})\.api\.(${REGION_LABEL})\.cloud\.zilliz\.com(?!\.cn)`), '$1.api.$2.cloud.zilliz.com.cn'],
    [bareEndpointHostMatcher(String.raw`(${CLUSTER_ID_SEGMENT})\.api\.([\w{}-]+)\.zillizcloud\.com(?:\.cn)?`), '$1.$2.vectordb.zilliz.com.cn'],
    [bareEndpointHostMatcher(String.raw`(${CLUSTER_ID_SEGMENT})\.([\w{}-]+)\.vectordb\.zillizcloud\.com(?:\.cn)?`), '$1.$2.vectordb.zilliz.com.cn'],
  ],
);

export const ZH_CN_ENDPOINT_REGION_RULE = rule(
  'zh-cn-endpoint-region',
  'Replace Global region segments inside Zilliz Cloud endpoint hosts with ali-cn-hangzhou',
  [[ENDPOINT_REGION, 'ali-cn-hangzhou']],
);

export const ZH_CN_PROVIDER_ASSIGNMENT_RULE = rule(
  'zh-cn-provider-assignment',
  'Replace Global cloud provider assignments and table cells with ali',
  [
    [PROVIDER_ASSIGNMENT, '$1$2$1$3$4ali$4'],
    [PROVIDER_TABLE_ROW, '$1ali'],
  ],
);

export const ZH_CN_REGION_ASSIGNMENT_RULE = rule(
  'zh-cn-region-assignment',
  'Replace Global region assignments and table cells with ali-cn-hangzhou',
  [
    [REGION_ASSIGNMENT, '$1$2$1$3$4ali-cn-hangzhou$4'],
    [REGION_TABLE_ROW, '$1ali-cn-hangzhou'],
  ],
);

export const ZH_CN_BARE_REGION_RULE = rule(
  'zh-cn-bare-region',
  'Replace standalone Global cloud region ids with ali-cn-hangzhou',
  [[new RegExp(`(?<![A-Za-z0-9_-])${GLOBAL_PROVIDER_REGION}(?![A-Za-z0-9_-])`, 'giu'), 'ali-cn-hangzhou']],
);

export const ZH_CN_REGION_ARRAY_RULE_ID = 'zh-cn-region-array';

// Valid Chinese regions come from the Chinese "Cloud Providers and Regions"
// page (`cloud-providers-and-regions.md`), whose mainland Alibaba rows render
// packages/docs-ui/src/shared/cloud-data/snapshots/zh-CN.json. Keep this list in
// the same order as that page; the page's overseas Alibaba rows are excluded.
export const ZH_CN_VALID_REGION_IDS = Object.freeze([
  'ali-cn-hangzhou',
  'ali-cn-shanghai',
  'ali-cn-beijing',
  'ali-cn-shenzhen',
]);

const REGION_ARRAY_SPAN = /\[([^[\]]{0,20000})\]/gsu;
const VALID_CN_REGION_TOKEN = new RegExp(
  `(?<![A-Za-z0-9_-])(?:${ZH_CN_VALID_REGION_IDS.join('|')})(?![A-Za-z0-9_-])`,
  'gu',
);

// A multi-region example such as `"regions": ["aws-us-west-2", "gcp-us-west1"]`
// must keep several regions, not collapse into one repeated value. Map the
// Global entries of a bracketed list to successive valid Chinese regions,
// starting after any Chinese region the list already contains. Lists longer than
// the four valid ids wrap and repeat them; the corpus has at most two per list.
export function localizeZhCnRegionArrays(markdown: string): string {
  return markdown.replace(REGION_ARRAY_SPAN, (match, body: string) => {
    const globalRegion = new RegExp(`(?<![A-Za-z0-9_-])${GLOBAL_PROVIDER_REGION}(?![A-Za-z0-9_-])`, 'giu');
    if (!globalRegion.test(body)) return match;
    let index = (body.match(VALID_CN_REGION_TOKEN) ?? []).length;
    globalRegion.lastIndex = 0;
    const replaced = body.replace(globalRegion, () => {
      const value = ZH_CN_VALID_REGION_IDS[index % ZH_CN_VALID_REGION_IDS.length];
      index += 1;
      return value;
    });
    return `[${replaced}]`;
  });
}

export const ZH_CN_STORAGE_PLACEHOLDER_RULE = rule(
  'zh-cn-storage-placeholders',
  'Map Global S3 storage placeholders to Alibaba Cloud OSS placeholders',
  [
    [STORAGE_PATH, '$1oss://{bucket_name}/your/data/in/storage/$2'],
    [OBJECT_URL_TABLE, '$1oss://{bucket_name}/you/data/in/storage.json$2'],
    [OBJECT_URL_ASSIGNMENT, '$1oss://{bucket_name}/you/data/in/storage.json$2'],
  ],
);

export const ZH_CN_ENDPOINT_TOKEN_RULE = endpointTokenRule();

// Rules shared by the Chinese publication adapters and the localized-docs
// code sync. Ordering matters: host families are canonicalized before the
// region slot is localized.
export const ZH_CN_CODE_RULES: readonly ZhCnCodeRule[] = Object.freeze([
  ZH_CN_ENDPOINT_HOST_RULE,
  ZH_CN_BARE_ENDPOINT_HOST_RULE,
  ZH_CN_CONSOLE_DOMAIN_RULE,
  ZH_CN_ENDPOINT_REGION_RULE,
  ZH_CN_REGION_ASSIGNMENT_RULE,
  ZH_CN_STORAGE_PLACEHOLDER_RULE,
]);

// REST reference pages also localize provider fields and endpoint placeholder
// tokens. Guides keep provider fields untouched: a BYOC AWS guide may
// legitimately configure `aws-cn-*` resources, so `providers` and
// `endpointTokens` default to off and only `zh-CN.rest-replacements` enables
// them.
export interface ZhCnCodeNormalizationOptions {
  providers?: boolean;
  endpointTokens?: boolean;
  storage?: boolean;
  endpointRegion?: boolean;
  bareHosts?: boolean;
  bareRegions?: boolean;
  consoleDomain?: boolean;
}

export function applyZhCnCodeRules(
  text: string,
  options: ZhCnCodeNormalizationOptions = {},
): {transformed: string; appliedRuleIds: string[]} {
  const enabled = new Set(ZH_CN_CODE_RULES.map(item => item.id));
  if (options.storage === false) enabled.delete(ZH_CN_STORAGE_PLACEHOLDER_RULE.id);
  if (options.endpointRegion === false) enabled.delete(ZH_CN_ENDPOINT_REGION_RULE.id);
  if (options.bareHosts === false) enabled.delete(ZH_CN_BARE_ENDPOINT_HOST_RULE.id);
  if (options.consoleDomain === false) enabled.delete(ZH_CN_CONSOLE_DOMAIN_RULE.id);
  if (options.providers) enabled.add(ZH_CN_PROVIDER_ASSIGNMENT_RULE.id);
  if (options.endpointTokens) enabled.add(ZH_CN_ENDPOINT_TOKEN_RULE.id);
  if (options.bareRegions) enabled.add(ZH_CN_BARE_REGION_RULE.id);

  const ordered = [
    ZH_CN_ENDPOINT_TOKEN_RULE,
    ZH_CN_ENDPOINT_HOST_RULE,
    ZH_CN_BARE_ENDPOINT_HOST_RULE,
    ZH_CN_CONSOLE_DOMAIN_RULE,
    ZH_CN_ENDPOINT_REGION_RULE,
    ZH_CN_BARE_REGION_RULE,
    ZH_CN_PROVIDER_ASSIGNMENT_RULE,
    ZH_CN_REGION_ASSIGNMENT_RULE,
    ZH_CN_STORAGE_PLACEHOLDER_RULE,
  ].filter(item => enabled.has(item.id));

  let current = text;
  const appliedRuleIds: string[] = [];
  for (const item of ordered) {
    const result = item.apply(current);
    if (result.matched && result.transformed !== current) {
      current = result.transformed;
      appliedRuleIds.push(item.id);
    }
  }
  return {transformed: current, appliedRuleIds};
}

export interface FencedCodeBlock {
  startLine: number;
  // Line index of the closing fence, or the last line when the fence is unclosed.
  endLine: number;
  // Exclusive end of the body; equals `endLine` for closed fences and
  // `lines.length` for unclosed ones.
  bodyEndLine: number;
  body: string;
}

// Extracts fenced code blocks (indented fences included) so callers can apply
// code-only rules without touching prose, front matter, or inline code.
// Backtick fences follow CommonMark: their info string cannot contain a
// backtick, otherwise an inline ```span``` would look like a fence.
export function extractFencedCodeBlocks(markdown: string): FencedCodeBlock[] {
  const lines = markdown.split('\n');
  const matchLines = lines.map((line, index) => (index === 0 && line.startsWith('\uFEFF') ? line.slice(1) : line));
  const blocks: FencedCodeBlock[] = [];
  let index = 0;
  while (index < matchLines.length) {
    const opening = matchLines[index].match(/^([ \t]*)(`{3,}|~{3,})(.*?)\r?$/u);
    if (!opening) {
      index += 1;
      continue;
    }
    const indent = opening[1];
    const fence = opening[2];
    if (fence[0] === '`' && opening[3].includes('`')) {
      index += 1;
      continue;
    }
    let closing = index + 1;
    while (closing < matchLines.length) {
      const candidate = matchLines[closing].match(/^([ \t]*)(`{3,}|~{3,})[ \t]*\r?$/u);
      const compatibleIndent = candidate
        && ((indent.length <= 3 && candidate[1].length <= 3) || candidate[1] === indent);
      if (compatibleIndent && candidate[2][0] === fence[0] && candidate[2].length >= fence.length) break;
      closing += 1;
    }
    const closed = closing < matchLines.length;
    const bodyEndLine = closed ? closing : matchLines.length;
    blocks.push({
      startLine: index,
      endLine: closed ? closing : matchLines.length - 1,
      bodyEndLine,
      body: lines.slice(index + 1, bodyEndLine).join('\n'),
    });
    index = bodyEndLine + (closed ? 1 : 0);
  }
  return blocks;
}

export function transformFencedCodeBlocks(
  markdown: string,
  transform: (body: string) => string,
): string {
  const blocks = extractFencedCodeBlocks(markdown);
  if (blocks.length === 0) return markdown;
  const lines = markdown.split('\n');
  // Splice from the end so earlier line numbers stay valid.
  for (const block of [...blocks].reverse()) {
    const transformed = transform(block.body);
    if (transformed === block.body) continue;
    lines.splice(
      block.startLine + 1,
      block.bodyEndLine - block.startLine - 1,
      ...transformed.split('\n'),
    );
  }
  return lines.join('\n');
}

export interface NonFencedLine {
  // 1-based line number in the document.
  line: number;
  text: string;
}

function fencedLineMask(markdown: string): {lines: string[]; fenced: Uint8Array} {
  const lines = markdown.split('\n');
  const fenced = new Uint8Array(lines.length);
  for (const block of extractFencedCodeBlocks(markdown)) {
    for (let line = block.startLine; line <= block.endLine; line += 1) fenced[line] = 1;
  }
  return {lines, fenced};
}

// Chinese Guides keep Global values in prose, inline code, and table cells as
// well as in fenced blocks (for example an inline `aws-us-west-2` or an
// endpoint-format table cell). The fenced pass handles blocks; this exposes the
// remaining lines so callers can apply the same rules to the whole document.
export function extractNonFencedLines(markdown: string): NonFencedLine[] {
  const {lines, fenced} = fencedLineMask(markdown);
  const result: NonFencedLine[] = [];
  for (let index = 0; index < lines.length; index += 1) {
    if (fenced[index]) continue;
    result.push({line: index + 1, text: lines[index]});
  }
  return result;
}

export function transformNonFencedText(
  markdown: string,
  transform: (text: string) => string,
): string {
  const {lines, fenced} = fencedLineMask(markdown);
  for (let index = 0; index < lines.length; index += 1) {
    if (fenced[index]) continue;
    lines[index] = transform(lines[index]);
  }
  return lines.join('\n');
}
