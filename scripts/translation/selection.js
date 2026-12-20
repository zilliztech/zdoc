#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const {loadTypeScript} = require('../lib/load-typescript');

// The canonical translation group set is the registry's publication groups,
// so a new manual only needs its groupOrder set in the registry to enter the
// translation pipeline (instead of hand-editing this list).
const {sourcePublicationGroups} = loadTypeScript('../../packages/docs-tooling/src/manuals/derive/workflowUnits.ts');
const {manualLocalizedSites} = loadTypeScript('../../packages/docs-tooling/src/manuals/registry.ts');
const GROUPS = sourcePublicationGroups();

// English-only references (localizedSites: []) never enter the translation
// pipeline, so their locales resolve to no targets and comma lists must
// reject them exactly like the spec-generated rest/cli groups.
function hasLocalizedSite(group, locale) {
  return group === 'guides' || manualLocalizedSites(group).includes(locale);
}

function selectionItem(locale, group, order) {
  return {
    locale,
    target: locale === 'ja-JP' ? 'ja-JP' : 'zh-CN-reference',
    group,
    sourceGroup: group,
    order,
    publicationOrder: order,
  };
}

// Spec-generated reference groups: their zh pages come from the in-repo
// generators (OpenAPI x-i18n, Click fragments, Terraform fragments + overlay),
// so the generic Translation chain never selects them. ja follows
// localizedSites (Terraform ja stays deferred, D8).
const SPEC_GENERATED_GROUPS = ['rest', 'cli', 'terraform', 'cloud-sdk'];

function targetsFor(group, locale) {
  if (locale === 'ja-JP') return SPEC_GENERATED_GROUPS.includes(group) || !hasLocalizedSite(group, 'ja-JP') ? [] : ['ja-JP'];
  if (locale === 'zh-CN') {
    if (group === 'reference-landings') return ['zh-CN'];
    if (SPEC_GENERATED_GROUPS.includes(group)) return [];
    if (!hasLocalizedSite(group, 'zh-CN')) return [];
    return group === 'guides' ? [] : ['zh-CN'];
  }
  if (locale === 'all') {
    if (group === 'reference-landings') return ['ja-JP', 'zh-CN'];
    if (SPEC_GENERATED_GROUPS.includes(group)) return [];
    if (!hasLocalizedSite(group, 'zh-CN')) return [];
    return group === 'guides' ? ['ja-JP'] : ['ja-JP', 'zh-CN'];
  }
  throw new Error(`Unsupported translation locale: ${locale}`);
}

function buildTranslationSelection({locale, group}) {
  if (!['all', 'ja-JP', 'zh-CN'].includes(locale)) throw new Error(`Unsupported translation locale: ${locale}`);
  let groups;
  if (group === 'all') {
    groups = [...GROUPS];
  } else if (group.includes(',')) {
    // Comma lists select a subset in canonical group order (the dispatcher
    // dispatches several groups in one producer run); unknown tokens and
    // empty selections fail closed exactly like a single unknown group.
    const requested = new Set(group.split(',').map(part => part.trim()).filter(Boolean));
    // Comma lists are dispatch-group sets for budgeted producer runs; the
    // landings-only selector stays a single-token form, matching the manual
    // handoff builder which rejects landings inside comma lists.
    if (requested.size === 0 || [...requested].some(token => !GROUPS.includes(token) || SPEC_GENERATED_GROUPS.includes(token) || (token !== 'guides' && !hasLocalizedSite(token, 'zh-CN')))) {
      throw new Error(`Unsupported translation selection: ${locale}/${group}`);
    }
    groups = GROUPS.filter(candidate => requested.has(candidate));
  } else if (group === 'reference-landings' || GROUPS.includes(group)) {
    groups = [group];
  } else {
    throw new Error(`Unsupported translation selection: ${locale}/${group}`);
  }

  const selected = [];
  for (const selectedGroup of groups) {
    for (const selectedLocale of targetsFor(selectedGroup, locale)) {
      selected.push(selectionItem(selectedLocale, selectedGroup, selected.length));
    }
  }
  if (selected.length === 0) throw new Error(`Unsupported translation selection: ${locale}/${group}`);
  return selected;
}

function main() {
  const args = new Map();
  for (let index = 2; index < process.argv.length; index += 2) args.set(process.argv[index], process.argv[index + 1]);
  const selection = buildTranslationSelection({locale: args.get('--locale'), group: args.get('--group')});
  const output = args.get('--output');
  const value = `${JSON.stringify({include: selection})}\n`;
  if (output) fs.writeFileSync(output, value, 'utf8');
  else process.stdout.write(value);
}

if (require.main === module) {
  try { main(); } catch (error) { console.error(error.message); process.exitCode = 1; }
}

module.exports = {buildTranslationSelection};
