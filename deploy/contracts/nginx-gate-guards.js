'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const HTTP_METHODS = new Set(['get', 'put', 'post', 'delete', 'patch', 'options', 'head', 'trace']);
const LOCATION_MODIFIERS = ['^~', '~*', '=', '~'];

/**
 * Tokenize an nginx configuration into structural tokens (`{`, `}`, `;`) and
 * word tokens (preserving quoted strings and unquoted regex `{n,m}` quantifiers)
 * while skipping `#` comments outside quotes.
 */
function tokenizeNginxConf(confText) {
  const tokens = [];
  const length = confText.length;
  let index = 0;
  let line = 1;

  while (index < length) {
    const ch = confText[index];

    if (ch === '\n') {
      line += 1;
      index += 1;
      continue;
    }
    if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\f') {
      index += 1;
      continue;
    }
    if (ch === '#') {
      while (index < length && confText[index] !== '\n') index += 1;
      continue;
    }
    if (ch === '{' || ch === '}' || ch === ';') {
      tokens.push({kind: ch, value: ch, quoted: false, line});
      index += 1;
      continue;
    }

    const startLine = line;
    if (ch === '"' || ch === "'") {
      const quote = ch;
      index += 1;
      let value = '';
      while (index < length && confText[index] !== quote) {
        if (confText[index] === '\\' && index + 1 < length) {
          value += confText[index + 1];
          if (confText[index + 1] === '\n') line += 1;
          index += 2;
          continue;
        }
        if (confText[index] === '\n') line += 1;
        value += confText[index];
        index += 1;
      }
      if (index < length && confText[index] === quote) index += 1;
      tokens.push({kind: 'word', value, quoted: true, line: startLine});
      continue;
    }

    let value = '';
    while (index < length) {
      const cur = confText[index];
      if (cur === ' ' || cur === '\t' || cur === '\r' || cur === '\n' || cur === '\f' || cur === ';' || cur === '}') {
        break;
      }
      if (cur === '{') {
        // Keep unquoted regex quantifiers like `{2}` or `{1,3}` attached to the
        // regex token instead of mistaking them for the opening `{` of a block.
        const quantifier = confText.slice(index).match(/^\{(\d+(?:,\d*)?)\}/u);
        if (quantifier) {
          value += quantifier[0];
          index += quantifier[0].length;
          continue;
        }
        break;
      }
      if (cur === '\\' && index + 1 < length && confText[index + 1] !== '\n') {
        value += confText[index] + confText[index + 1];
        index += 2;
        continue;
      }
      value += cur;
      index += 1;
    }
    tokens.push({kind: 'word', value, quoted: false, line: startLine});
  }

  return tokens;
}

/**
 * Parse every `location` block in an nginx configuration file.
 *
 * Returns:
 * - `exact`: Set of exact-match URIs (`location = /foo` or `location =/foo` or `location = "/foo"`).
 * - `duplicates`: Array of human-readable duplicate descriptions within the same `server {}` scope.
 *   Follows nginx's `ngx_http_core_location` equivalence where `location /foo` and `location ^~ /foo`
 *   in the same `server` block conflict as duplicate prefix locations.
 */
function parseNginxLocations(confText) {
  const tokens = tokenizeNginxConf(confText);
  const exact = new Set();
  const duplicates = [];
  const seenByServer = new Map();

  let serverSeq = 0;
  let currentServerId = 0;
  const blockStack = [];
  let statement = [];

  for (const token of tokens) {
    if (token.kind === ';') {
      statement = [];
      continue;
    }
    if (token.kind === '{') {
      let blockType = 'other';
      const head = statement[0];
      if (head && !head.quoted && head.value === 'server' && statement.length === 1) {
        serverSeq += 1;
        currentServerId = serverSeq;
        blockType = 'server';
      } else if (head && !head.quoted && head.value === 'location' && statement.length >= 2) {
        blockType = 'location';
        const args = statement.slice(1);
        let modifier = '';
        let uri = '';
        if (args.length >= 2 && !args[0].quoted && LOCATION_MODIFIERS.includes(args[0].value)) {
          modifier = args[0].value;
          uri = args[1].value;
        } else {
          const single = args[0];
          if (!single.quoted) {
            const matchedMod = LOCATION_MODIFIERS.find(
              mod => single.value.startsWith(mod) && single.value.length > mod.length,
            );
            if (matchedMod) {
              modifier = matchedMod;
              uri = single.value.slice(matchedMod.length);
            } else {
              uri = single.value;
            }
          } else {
            uri = single.value;
          }
        }

        if (uri) {
          let serverMap = seenByServer.get(currentServerId);
          if (!serverMap) {
            serverMap = new Map();
            seenByServer.set(currentServerId, serverMap);
          }

          // In nginx, bare prefix `location /foo` and `location ^~ /foo` share
          // the same static prefix tree slot and conflict as duplicates.
          const dedupeKey = modifier === '='
            ? `= ${uri}`
            : (modifier === '~' || modifier === '~*')
              ? `${modifier} ${uri}`
              : `prefix ${uri}`;
          const displayKey = modifier ? `${modifier} ${uri}` : uri;
          const prev = serverMap.get(dedupeKey);
          if (prev) {
            duplicates.push(`${displayKey} (lines ${prev.line} and ${head.line})`);
          } else {
            serverMap.set(dedupeKey, {line: head.line, displayKey});
          }

          if (modifier === '=') exact.add(uri);
        }
      }
      blockStack.push({blockType, previousServerId: currentServerId});
      statement = [];
      continue;
    }
    if (token.kind === '}') {
      const popped = blockStack.pop();
      if (popped && popped.blockType === 'server') {
        const enclosingServer = [...blockStack].reverse().find(entry => entry.blockType === 'server');
        currentServerId = enclosingServer ? enclosingServer.previousServerId : 0;
      }
      statement = [];
      continue;
    }
    statement.push(token);
  }

  return {exact, duplicates};
}

function parseNginxLocationsFromFile(confPath) {
  let content;
  try {
    content = fs.readFileSync(confPath, 'utf-8');
  } catch (error) {
    throw new Error(`Unable to read nginx config at ${confPath}: ${String(error)}`);
  }
  return parseNginxLocations(content);
}

/**
 * Given a list of normalized route paths (as written to `release-channel-routes.txt`
 * or `release-channel-retired-routes.txt`), return every route or trailing-slash
 * twin that collides with `exactLocations` — matching the exact pair emitted by
 * `deploy/runtime/40-zdoc-env.sh`.
 */
function findNginxGateCollisions(routes, exactLocations) {
  const collisions = [];
  for (const route of routes) {
    if (exactLocations.has(route)) collisions.push(route);
    if (exactLocations.has(`${route}/`)) collisions.push(`${route}/`);
  }
  return collisions;
}

function toTagSlug(name) {
  return name.replace('&', 'and').split(' ').join('-').replace(/\(|\)|,/gu, '').toLowerCase();
}

function toEnOpSlug(summary) {
  return summary.replace('&', 'and').split(' ').join('-').replace(/\(|\)/gu, '').toLowerCase();
}

function includesTarget(entity, target) {
  const targets = entity?.['x-include-target'];
  return !targets || targets.includes(target);
}

function includesLang(entity, lang) {
  const langs = entity?.['x-include-langs'];
  if (!langs) return true;
  return (Array.isArray(langs) ? langs : [langs]).includes(lang);
}

/**
 * Derive all zilliz-target REST routes staged with `x-next-channel` (`include`
 * or `exclude`) across the OpenAPI fragments, mirroring `refGen.js` slug rules.
 * Fails closed when a staged `zh-CN` operation has no mapping in `titles.json`.
 */
function collectStagedRestRoutes({openapiDir, fragmentFiles, titlesPath}) {
  const titles = JSON.parse(fs.readFileSync(titlesPath, 'utf8'));
  const files = fragmentFiles ?? fs.readdirSync(openapiDir).filter(name => name.endsWith('.json')).sort();
  const entries = {en: [], 'zh-CN': []};
  let stagedOperations = 0;

  for (const file of files) {
    const spec = JSON.parse(fs.readFileSync(path.join(openapiDir, file), 'utf8'));
    const tagsByName = new Map((spec.tags || []).map(tag => [tag.name, tag]));
    for (const [opPath, pathItem] of Object.entries(spec.paths || {})) {
      for (const [method, operation] of Object.entries(pathItem || {})) {
        if (!HTTP_METHODS.has(method.toLowerCase())) continue;
        const stagedChannel = operation?.['x-next-channel'];
        if (stagedChannel !== 'include' && stagedChannel !== 'exclude') continue;
        const tagName = operation.tags?.[0];
        const tagObj = tagName ? tagsByName.get(tagName) : null;
        if (!tagObj || !includesTarget(operation, 'zilliz') || !includesTarget(tagObj, 'zilliz')) continue;
        stagedOperations += 1;

        const suffix = toTagSlug(tagName).includes('v2') ? '-v2' : '';
        const source = `${file} ${method.toUpperCase()} ${opPath}, x-next-channel=${stagedChannel}`;

        if (includesLang(operation, 'en-US') && includesLang(tagObj, 'en-US') && operation.summary) {
          const enRoute = `/reference/restful/${toEnOpSlug(operation.summary)}${suffix}`;
          entries.en.push({
            route: enRoute,
            candidates: [enRoute, `${enRoute}/`, `/ja-JP${enRoute}`, `/ja-JP${enRoute}/`],
            source,
          });
        }

        if (includesLang(operation, 'zh-CN') && includesLang(tagObj, 'zh-CN')) {
          const zhTitle = operation?.['x-i18n']?.['zh-CN']?.summary || operation.summary;
          const zhSlug = zhTitle ? titles[zhTitle] : null;
          assert.ok(
            zhSlug,
            `Missing Chinese title mapping for staged REST operation "${zhTitle}" (${source}) in ${titlesPath}`,
          );
          const zhRoute = `/reference/restful/${zhSlug}${suffix}`;
          entries['zh-CN'].push({
            route: zhRoute,
            candidates: [zhRoute, `${zhRoute}/`],
            source,
          });
        }
      }
    }
  }

  return {entries, stagedOperations};
}

/**
 * Assert that the English and Chinese nginx configs contain zero duplicate
 * `location` blocks and zero exact-match redirects colliding with any
 * `x-next-channel` staged REST route (including `/ja-JP` and trailing-slash twins).
 */
function assertNoStagedRestNginxCollisions({
  rootDir,
  openapiDir = path.join(rootDir, 'packages/docs-tooling/src/reference/rest/meta/openapi'),
  fragmentFiles,
  titlesPath = path.join(rootDir, 'packages/docs-tooling/src/reference/rest/meta/titles.json'),
  siteNginxPaths = {
    en: path.join(rootDir, 'deploy/en/nginx.conf'),
    'zh-CN': path.join(rootDir, 'deploy/zh-CN/nginx.conf'),
  },
}) {
  const siteNginx = {};
  for (const [site, confPath] of Object.entries(siteNginxPaths)) {
    const parsed = parseNginxLocationsFromFile(confPath);
    assert.deepEqual(
      parsed.duplicates,
      [],
      `${confPath} (${site}) contains duplicate location blocks: ${parsed.duplicates.join(', ')}`,
    );
    siteNginx[site] = {confPath, ...parsed};
  }

  const {entries, stagedOperations} = collectStagedRestRoutes({openapiDir, fragmentFiles, titlesPath});
  const collisions = [];
  for (const [site, siteEntries] of Object.entries(entries)) {
    const nginx = siteNginx[site];
    if (!nginx) continue;
    for (const entry of siteEntries) {
      for (const candidate of entry.candidates) {
        if (nginx.exact.has(candidate)) {
          collisions.push(`${nginx.confPath}: ${candidate} (${entry.source})`);
        }
      }
    }
  }

  assert.deepEqual(
    collisions,
    [],
    `staged x-next-channel REST routes collide with exact location blocks in nginx.conf (remove the conflicting 301 rules):\n${collisions.join('\n')}`,
  );

  return {stagedOperations};
}

module.exports = {
  parseNginxLocations,
  parseNginxLocationsFromFile,
  findNginxGateCollisions,
  collectStagedRestRoutes,
  assertNoStagedRestNginxCollisions,
};
