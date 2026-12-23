'use strict';

// Single source of truth for the master→dev sync candidate's per-lane,
// per-locale derived-path groups (see .claude/specs/2026-12-23-sync-locale-policy-lockstep-design.md).
//
// The 2026-12-22 sync regression landed because a lane's candidate-derived
// declarations and its publication gate drifted apart by hand. This module
// makes the lockstep mechanical: `regenerate-sync-candidate.js` and
// `master-tooling-sync.js` derive their path sets from these groups, and the
// active set follows each lane's committed `translation.publication_locales`.
//
// Dependency-free by contract: the sync candidate rehearsal runs this module
// without workspace dependencies installed (the #2625 CI regression), so only
// node builtins may be required here.

const fs = require('node:fs');
const path = require('node:path');

const GENERATED_LANE_IDS = Object.freeze(['rest', 'cli', 'terraform', 'cloud-sdk']);

// en paths publish unconditionally; zh-CN/ja-JP groups activate only while the
// lane declares the locale under `translation.publication_locales`. cloud-sdk
// has no ja-JP group yet: its en-site ja generation is not wired into the sync
// publication commands, and the cloud-sdk ja wiring PR adds the group together
// with that work (adding the declaration alone fails closed — see
// `activeDerivedPaths`).
const LANE_PUBLICATION_PATH_GROUPS = Object.freeze({
  rest: Object.freeze({
    en: Object.freeze([
      'content/en/reference/api/restful/restful',
      'generated/en/manifests/rest-derivation.json',
      'generated/en/sidebars/restful.sidebar.js',
    ]),
    'zh-CN': Object.freeze([
      'content/zh-CN/reference/api/restful/restful',
      'generated/zh-CN/manifests/rest-derivation.json',
      'generated/zh-CN/sidebars/restful.sidebar.js',
    ]),
    'ja-JP': Object.freeze([
      'generated/ja-JP/manifests/rest-derivation.json',
      'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/api/restful/restful',
    ]),
  }),
  cli: Object.freeze({
    en: Object.freeze([
      'content/en/reference/cli/cli',
      'generated/en/manifests/cli-derivation.json',
      'generated/en/sidebars/cli.sidebar.js',
    ]),
    'zh-CN': Object.freeze([
      'content/zh-CN/reference/cli/cli',
      'generated/zh-CN/manifests/cli-derivation.json',
      'generated/zh-CN/sidebars/cli.sidebar.js',
    ]),
    'ja-JP': Object.freeze([
      'generated/ja-JP/manifests/cli-derivation.json',
      'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/cli/cli',
    ]),
  }),
  terraform: Object.freeze({
    en: Object.freeze([
      'content/en/reference/terraform',
      'generated/en/manifests/terraform-derivation.json',
      'generated/en/sidebars/terraform.sidebar.js',
    ]),
    'zh-CN': Object.freeze([
      'content/zh-CN/reference/terraform',
      'generated/zh-CN/manifests/terraform-derivation.json',
      'generated/zh-CN/sidebars/terraform.sidebar.js',
    ]),
    'ja-JP': Object.freeze([
      'generated/ja-JP/manifests/terraform-derivation.json',
      'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/terraform',
    ]),
  }),
  'cloud-sdk': Object.freeze({
    en: Object.freeze([
      'content/en/reference/cloud-sdk',
      'generated/en/manifests/cloud-sdk-derivation.json',
      'generated/en/sidebars/cloud-sdk.sidebar.js',
    ]),
    'zh-CN': Object.freeze([
      'content/zh-CN/reference/cloud-sdk',
      'generated/zh-CN/manifests/cloud-sdk-derivation.json',
      'generated/zh-CN/sidebars/cloud-sdk.sidebar.js',
    ]),
  }),
});

const RECONCILE_DERIVED_PATHS = Object.freeze([
  'deploy/contracts/localization-inputs.inventory.json',
  'generated/en/manifests/reference.json',
  'generated/zh-CN/manifests/reference-translations.json',
]);

function laneYamlRelativePath(laneId) {
  return path.join('packages', 'docs-tooling', 'src', 'reference', laneId, 'lane.yaml');
}

/** Targeted block-style scan for `translation.publication_locales` in a
 * committed lane.yaml. `lane.schema.json` stays the shape authority; this
 * reader only consumes the one field the sync lockstep needs and never
 * imports the schema-validating loader (dependency-free rehearsal constraint).
 * Returns null when the field is absent. */
function parsePublicationLocales(yamlText) {
  if (typeof yamlText !== 'string') return null;
  const lines = yamlText.split(/\r?\n/);
  let inTranslation = false;
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (/^translation:\s*(?:#.*)?$/.test(line)) {
      inTranslation = true;
      continue;
    }
    if (/^[^\s#]/.test(line)) {
      inTranslation = false;
      continue;
    }
    if (!inTranslation) continue;
    const inline = line.match(/^\s+publication_locales:\s*\[([^\]]*)\]\s*(?:#.*)?$/);
    if (inline) {
      const locales = inline[1].split(',').map(entry => entry.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean);
      return Object.freeze(locales);
    }
    if (/^\s+publication_locales:\s*(?:#.*)?$/.test(line)) {
      const locales = [];
      for (let scan = index + 1; scan < lines.length; scan += 1) {
        const item = lines[scan].match(/^\s+-\s+(.+?)\s*(?:#.*)?$/);
        if (!item) break;
        locales.push(item[1].replace(/^['"]|['"]$/g, ''));
      }
      return Object.freeze(locales);
    }
  }
  return null;
}

/** Read a committed generated lane's `translation.publication_locales`.
 * Fail-closed: an unreadable file or a missing declaration throws instead of
 * silently deactivating the lane's locale groups. */
function lanePublicationLocales({cwd = process.cwd(), laneId, laneYaml} = {}) {
  if (!GENERATED_LANE_IDS.includes(laneId)) {
    throw new Error(`CLOUD_SYNC_PUBLICATION_LOCALES_UNREADABLE: unknown generated lane ${JSON.stringify(laneId)}`);
  }
  let text = laneYaml;
  if (text === undefined) {
    try {
      text = fs.readFileSync(path.join(cwd, laneYamlRelativePath(laneId)), 'utf8');
    } catch (error) {
      throw new Error(`CLOUD_SYNC_PUBLICATION_LOCALES_UNREADABLE: cannot read ${laneYamlRelativePath(laneId)} from ${cwd}: ${error.message}`);
    }
  }
  const locales = parsePublicationLocales(text);
  if (!Array.isArray(locales)) {
    throw new Error(`CLOUD_SYNC_PUBLICATION_LOCALES_UNREADABLE: ${laneYamlRelativePath(laneId)} declares no translation.publication_locales`);
  }
  return locales;
}

function resolvePublicationLocales({cwd, publicationLocales} = {}) {
  if (publicationLocales) return publicationLocales;
  const resolved = {};
  for (const laneId of GENERATED_LANE_IDS) {
    resolved[laneId] = lanePublicationLocales({cwd, laneId});
  }
  return resolved;
}

/** Union of the derived paths the sync candidate regenerates given each lane's
 * declared publication locales (en groups are unconditional). Declaring a
 * locale a lane has no group for fails closed — that declaration would claim
 * outputs the generator cannot produce (the #2620/#2625 failure shape). */
function activeDerivedPaths({cwd = process.cwd(), publicationLocales} = {}) {
  const declared = resolvePublicationLocales({cwd, publicationLocales});
  const paths = new Set(RECONCILE_DERIVED_PATHS);
  for (const laneId of GENERATED_LANE_IDS) {
    const groups = LANE_PUBLICATION_PATH_GROUPS[laneId];
    for (const relative of groups.en) paths.add(relative);
    for (const locale of declared[laneId] ?? []) {
      const group = groups[locale];
      if (!group) {
        throw new Error(`CLOUD_SYNC_PUBLICATION_LOCALES_UNWIRED: ${laneId} declares ${locale} but has no derived-path group (wire the publication first, then flip the declaration)`);
      }
      for (const relative of group) paths.add(relative);
    }
  }
  return Object.freeze([...paths].sort());
}

/** The full universe: every path any lane could ever regenerate. */
function allDerivedPaths() {
  const paths = new Set(RECONCILE_DERIVED_PATHS);
  for (const laneId of GENERATED_LANE_IDS) {
    const groups = LANE_PUBLICATION_PATH_GROUPS[laneId];
    for (const locale of Object.keys(groups)) {
      for (const relative of groups[locale]) paths.add(relative);
    }
  }
  return Object.freeze([...paths].sort());
}

module.exports = {
  GENERATED_LANE_IDS,
  LANE_PUBLICATION_PATH_GROUPS,
  RECONCILE_DERIVED_PATHS,
  laneYamlRelativePath,
  parsePublicationLocales,
  lanePublicationLocales,
  resolvePublicationLocales,
  activeDerivedPaths,
  allDerivedPaths,
};
