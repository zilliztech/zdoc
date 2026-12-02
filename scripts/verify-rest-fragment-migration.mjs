import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const inventoryPath = path.join(root, 'packages/docs-tooling/src/reference/rest/meta/fragment-migration.json');
const titlesPath = path.join(root, 'packages/docs-tooling/src/reference/rest/meta/titles.json');
const inventory = JSON.parse(fs.readFileSync(inventoryPath, 'utf8'));
const titles = JSON.parse(fs.readFileSync(titlesPath, 'utf8'));
const legacyRoot = path.join(root, inventory.legacyRoot);
const httpMethods = new Set(['get', 'put', 'post', 'delete', 'patch', 'options', 'head', 'trace']);

function parseNginxLocations(confPath) {
  const text = fs.readFileSync(confPath, 'utf8');
  const seen = new Map();
  const duplicates = [];
  const exact = new Set();
  const lines = text.split(/\r?\n/u);
  for (let index = 0; index < lines.length; index++) {
    const trimmed = lines[index].trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const match = trimmed.match(/^location\s+(.+?)\s*\{/u);
    if (!match) continue;
    const key = match[1].trim().replace(/\s+/gu, ' ');
    const lineNumber = index + 1;
    if (seen.has(key)) {
      duplicates.push(`${key} (lines ${seen.get(key)} and ${lineNumber})`);
    } else {
      seen.set(key, lineNumber);
    }
    const exactMatch = key.match(/^=\s+(\S+)$/u);
    if (exactMatch) exact.add(exactMatch[1]);
  }
  return {exact, duplicates};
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

assert.equal(inventory.schemaVersion, '1.0');
assert.ok(Array.isArray(inventory.fragments) && inventory.fragments.length > 0);

const actualFiles = fs.readdirSync(legacyRoot).filter(file => file.endsWith('.json')).sort();
const declaredFiles = inventory.fragments.map(entry => entry.file).sort();
assert.deepEqual(declaredFiles, actualFiles, 'fragment migration inventory must cover the legacy directory exactly');

const siteNginx = {
  en: {path: 'deploy/en/nginx.conf', ...parseNginxLocations(path.join(root, 'deploy/en/nginx.conf'))},
  'zh-CN': {path: 'deploy/zh-CN/nginx.conf', ...parseNginxLocations(path.join(root, 'deploy/zh-CN/nginx.conf'))},
};
for (const [site, info] of Object.entries(siteNginx)) {
  assert.deepEqual(
    info.duplicates,
    [],
    `${info.path} (${site}) contains duplicate location blocks: ${info.duplicates.join(', ')}`,
  );
}

const services = new Set();
const counts = {'data-plane': 0, 'control-plane': 0};
const nginxGateCollisions = [];
let stagedOperations = 0;
for (const entry of inventory.fragments) {
  assert.match(entry.service, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  assert.ok(!services.has(entry.service), `duplicate migration service: ${entry.service}`);
  services.add(entry.service);
  assert.ok(Object.hasOwn(counts, entry.apiSurface), `invalid apiSurface for ${entry.file}`);
  assert.ok(inventory.allowedStates.includes(entry.migrationState), `invalid migrationState for ${entry.file}`);

  const spec = JSON.parse(fs.readFileSync(path.join(legacyRoot, entry.file), 'utf8'));
  const tagsByName = new Map((spec.tags || []).map(tag => [tag.name, tag]));
  let operationCount = 0;
  for (const [opPath, pathItem] of Object.entries(spec.paths || {})) {
    for (const [method, operation] of Object.entries(pathItem || {})) {
      if (!httpMethods.has(method.toLowerCase())) continue;
      operationCount++;

      // Any REST operation carrying x-next-channel ("include" or "exclude")
      // emits `channel: next` / `channel: retire-in-next` frontmatter, which
      // deploy/runtime/40-zdoc-env.sh turns into `location = <route>` and
      // `location = <route>/` blocks in the same nginx server block. Check
      // against deploy/{en,zh-CN}/nginx.conf on master PRs before sync can
      // ship a duplicate-location crash.
      const stagedChannel = operation?.['x-next-channel'];
      if (stagedChannel !== 'include' && stagedChannel !== 'exclude') continue;
      const tagName = operation.tags?.[0];
      const tagObj = tagName ? tagsByName.get(tagName) : null;
      if (!tagObj || !includesTarget(operation, 'zilliz') || !includesTarget(tagObj, 'zilliz')) continue;
      stagedOperations++;

      const suffix = toTagSlug(tagName).includes('v2') ? '-v2' : '';
      if (includesLang(operation, 'en-US') && includesLang(tagObj, 'en-US') && operation.summary) {
        const enRoute = `/reference/restful/${toEnOpSlug(operation.summary)}${suffix}`;
        for (const candidate of [enRoute, `${enRoute}/`, `/ja-JP${enRoute}`, `/ja-JP${enRoute}/`]) {
          if (siteNginx.en.exact.has(candidate)) {
            nginxGateCollisions.push(`${siteNginx.en.path}: ${candidate} (${entry.file} ${method.toUpperCase()} ${opPath}, x-next-channel=${stagedChannel})`);
          }
        }
      }
      if (includesLang(operation, 'zh-CN') && includesLang(tagObj, 'zh-CN')) {
        const zhTitle = operation?.['x-i18n']?.['zh-CN']?.summary || operation.summary;
        const zhSlug = zhTitle ? titles[zhTitle] : null;
        if (zhSlug) {
          const zhRoute = `/reference/restful/${zhSlug}${suffix}`;
          for (const candidate of [zhRoute, `${zhRoute}/`]) {
            if (siteNginx['zh-CN'].exact.has(candidate)) {
              nginxGateCollisions.push(`${siteNginx['zh-CN'].path}: ${candidate} (${entry.file} ${method.toUpperCase()} ${opPath}, x-next-channel=${stagedChannel})`);
            }
          }
        }
      }
    }
  }
  assert.equal(operationCount, entry.operationCount, `operation count drift for ${entry.file}`);

  const identity = spec['x-zdoc-fragment'];
  if (entry.migrationState === 'canonical') {
    assert.deepEqual(identity, {schemaVersion: '1.0', apiSurface: entry.apiSurface, service: entry.service});
  } else {
    assert.equal(identity, undefined, `${entry.file} has canonical identity but migrationState is ${entry.migrationState}`);
  }
  counts[entry.apiSurface]++;
}

assert.deepEqual(
  nginxGateCollisions,
  [],
  `staged x-next-channel REST routes collide with exact location blocks in nginx.conf (remove the conflicting 301 rules):\n${nginxGateCollisions.join('\n')}`,
);

console.log(`Verified ${inventory.fragments.length} legacy REST fragments: ${counts['data-plane']} data-plane, ${counts['control-plane']} control-plane (${stagedOperations} x-next-channel op(s) clear of nginx gate collisions).`);
