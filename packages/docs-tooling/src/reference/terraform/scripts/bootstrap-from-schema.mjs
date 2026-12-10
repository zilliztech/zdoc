#!/usr/bin/env node
'use strict';

// P0 bootstrap for the Terraform reference.
//
// The structural truth is the pinned provider release's
// `terraform providers schema -json` output. This script turns that output plus
// the matching tag's `docs/` (summary prose, import snippets) and `examples/`
// (HCL) into one page fragment per resource / data source plus the provider
// page. It also writes the reduced upstream skeleton the schema-parity gate
// compares fragments against.
//
// The script is a bootstrap, not the refresh lane: P1 replaces the local
// checkout arguments with the pinned release artefact download, and the
// committed fragments remain the source of review. Re-running it is expected to
// be byte-stable for the same schema, docs and examples.

import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

import {countAttributes, projectSchema, skeletonFromProjection} from './schema-projection.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REFERENCE_ROOT = path.resolve(HERE, '..');
const DEFAULT_META = path.join(REFERENCE_ROOT, 'meta');

const PROVIDER_SUMMARY =
  'The Zilliz Cloud provider manages Zilliz Cloud projects, clusters, databases, collections, indexes, users and access control through Terraform.';

const EXAMPLE_OVERRIDES = Object.freeze({
  // BYOC-I resources kept the `byoc_op_` example directory prefix.
  'resources:zillizcloud_byoc_i_project': 'zillizcloud_byoc_op_project',
  'resources:zillizcloud_byoc_i_project_agent': 'zillizcloud_byoc_op_project_agent',
  'resources:zillizcloud_byoc_i_project_settings': 'zillizcloud_byoc_op_project_settings',
  // The singular project data source example lives under the plural name.
  'data-sources:zillizcloud_project': 'zillizcloud_projects',
  // The BYOC-I settings data source shares the agent example directory prefix.
  'data-sources:zillizcloud_byoc_i_project_settings': 'zillizcloud_byoc_op_project_settings',
});

function parseArgs(argv) {
  const values = {};
  for (let index = 0; index < argv.length; index += 2) {
    const flag = argv[index];
    const value = argv[index + 1];
    if (!flag?.startsWith('--') || value === undefined) throw new Error(`Invalid argument: ${flag}`);
    values[flag.slice(2).replace(/-([a-z])/g, (_, letter) => letter.toUpperCase())] = value;
  }
  if (!values.schema) throw new Error('--schema is required (terraform providers schema -json output)');
  if (!values.providerRepo) throw new Error('--provider-repo is required (checkout of the pinned tag)');
  if (!values.release) throw new Error('--release is required (stable version, e.g. 0.6.47)');
  return values;
}

function readFrontMatterDescription(file) {
  const text = fs.readFileSync(file, 'utf8');
  const match = text.match(/^---\n([\s\S]*?)\n---\n/);
  if (!match) return null;
  const lines = match[1].split('\n');
  const start = lines.findIndex(line => line.startsWith('description:'));
  if (start === -1) return null;
  const inline = lines[start].slice('description:'.length).trim();
  if (inline && inline !== '|-' && inline !== '|') {
    return inline.replace(/^"(.*)"$/, '$1').trim() || null;
  }
  const block = [];
  for (const line of lines.slice(start + 1)) {
    if (line && !line.startsWith('  ')) break;
    block.push(line.replace(/^ {2}/, ''));
  }
  return block.join('\n').trim() || null;
}

function readImportSection(file) {
  const text = fs.readFileSync(file, 'utf8');
  const index = text.indexOf('\n## Import\n');
  if (index === -1) return null;
  const section = text.slice(index + '\n## Import\n'.length);
  const fence = section.match(/```(?:shell|hcl|terraform)\n([\s\S]*?)```/);
  return fence ? fence[1].replace(/\n$/, '') : null;
}

function readExample(providerRepo, kind, name) {
  const directory = EXAMPLE_OVERRIDES[`${kind}:${name}`] ?? name;
  const root = path.join(providerRepo, 'examples', kind, directory);
  const file = path.join(root, kind === 'resources' ? 'resource.tf' : 'data-source.tf');
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8').replace(/\s+$/, '') : null;
}

function pageTitle(kind, name) {
  if (kind === 'provider') return 'zillizcloud Provider';
  return kind === 'resources' ? `${name} (Resource)` : `${name} (Data Source)`;
}

// Slugs are site-relative without the `/reference` route base, matching the
// CLI/REST convention: the published route is routeBasePath + slug.
function pageSlug(kind, name) {
  if (kind === 'provider') return '/terraform';
  return `/terraform/${kind}/${name}`;
}

function pageFile(kind, name) {
  if (kind === 'provider') return 'index.md';
  return `${kind}/${name}.md`;
}

function buildPage({kind, name, entry, docsFile, providerRepo, order, summaryFallback, overrides = {}}) {
  const example = kind === 'provider'
    ? fs.readFileSync(path.join(providerRepo, 'examples', 'provider', 'provider.tf'), 'utf8').replace(/\s+$/, '')
    : readExample(providerRepo, kind, name);
  const importSection = kind === 'resources' && docsFile && fs.existsSync(docsFile)
    ? readImportSection(docsFile)
    : null;
  const identity = kind === 'provider'
    ? `provider:${name}`
    : `${kind === 'resources' ? 'resource' : 'data-source'}:${name}`;
  const docsSummary = docsFile && fs.existsSync(docsFile) ? readFrontMatterDescription(docsFile) : null;
  const summary = overrides[identity]
    || (docsSummary && docsSummary.trim())
    || summaryFallback;
  const exampleFile = kind === 'provider'
    ? 'examples/provider/provider.tf'
    : `examples/${kind}/${name}.tf`;
  return {
    schemaVersion: '1.0',
    kind: kind === 'resources' ? 'resource' : kind === 'data-sources' ? 'data-source' : 'provider',
    name,
    title: pageTitle(kind, name),
    slug: pageSlug(kind, name),
    file: pageFile(kind, name),
    order,
    summary,
    lifecycle: {beta: false, addedSince: false},
    attributes: entry.attributes,
    ...(entry.blocks ? {blocks: entry.blocks} : {}),
    ...(example ? {example: {language: 'terraform', file: exampleFile}} : {}),
    ...(importSection ? {import: {language: 'shell', code: importSection}} : {}),
  };
}

function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), {recursive: true});
  fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const meta = path.resolve(args.meta ?? DEFAULT_META);
  const providerRepo = path.resolve(args.providerRepo);
  const overridesPath = path.join(meta, 'summary-overrides.json');
  const overrides = fs.existsSync(overridesPath) ? JSON.parse(fs.readFileSync(overridesPath, 'utf8')) : {};
  const schema = JSON.parse(fs.readFileSync(path.resolve(args.schema), 'utf8'));
  const projection = projectSchema(schema);

  fs.rmSync(path.join(meta, 'resources'), {recursive: true, force: true});
  fs.rmSync(path.join(meta, 'data-sources'), {recursive: true, force: true});
  fs.rmSync(path.join(meta, 'examples'), {recursive: true, force: true});
  fs.mkdirSync(path.join(meta, 'resources'), {recursive: true});
  fs.mkdirSync(path.join(meta, 'data-sources'), {recursive: true});
  fs.mkdirSync(path.join(meta, 'examples', 'resources'), {recursive: true});
  fs.mkdirSync(path.join(meta, 'examples', 'data-sources'), {recursive: true});
  fs.mkdirSync(path.join(meta, 'examples', 'provider'), {recursive: true});

  const providerPage = buildPage({
    kind: 'provider',
    name: 'zillizcloud',
    entry: projection.provider,
    docsFile: path.join(providerRepo, 'docs', 'index.md'),
    providerRepo,
    order: 0,
    summaryFallback: PROVIDER_SUMMARY,
    overrides,
  });
  writeJson(path.join(meta, 'provider.json'), providerPage);

  let order = 1;
  for (const [kind, entries] of [['resources', projection.resources], ['data-sources', projection.dataSources]]) {
    for (const [name, entry] of Object.entries(entries)) {
      const docsFile = path.join(providerRepo, 'docs', kind, `${name.replace(/^zillizcloud_/, '')}.md`);
      const fallback = kind === 'resources'
        ? `${name} resource managed by the Zilliz Cloud provider.`
        : `${name} data source returned by the Zilliz Cloud provider.`;
      const page = buildPage({kind, name, entry, docsFile, providerRepo, order, summaryFallback: fallback, overrides});
      writeJson(path.join(meta, kind === 'resources' ? 'resources' : 'data-sources', `${name}.json`), page);
      if (page.example) {
        const source = path.join(providerRepo, 'examples', kind, EXAMPLE_OVERRIDES[`${kind}:${name}`] ?? name);
        const file = kind === 'resources' ? 'resource.tf' : 'data-source.tf';
        fs.writeFileSync(path.join(meta, 'examples', kind, `${name}.tf`), fs.readFileSync(path.join(source, file)));
      }
      order += 1;
    }
  }
  fs.writeFileSync(
    path.join(meta, 'examples', 'provider', 'provider.tf'),
    fs.readFileSync(path.join(providerRepo, 'examples', 'provider', 'provider.tf')),
  );
  const skeleton = skeletonFromProjection(projection);
  writeJson(path.join(meta, 'upstream', 'terraform-upstream-skeleton.json'), skeleton);

  const resourceCount = Object.keys(skeleton.resources).length;
  const dataSourceCount = Object.keys(skeleton.dataSources).length;
  const attributeCount = Object.values(skeleton.resources)
    .concat(Object.values(skeleton.dataSources))
    .reduce((total, entry) => total + countAttributes(entry.attributes), 0)
    + countAttributes(skeleton.provider.attributes);
  process.stdout.write(`${JSON.stringify({
    release: args.release,
    provider: projection.providerKey,
    resources: resourceCount,
    dataSources: dataSourceCount,
    pages: resourceCount + dataSourceCount + 1,
    attributes: attributeCount,
  }, null, 2)}\n`);
}

main();