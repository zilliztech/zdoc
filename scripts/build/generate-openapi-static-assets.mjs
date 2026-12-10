#!/usr/bin/env node
// Emit the site's downloadable OpenAPI specifications after the Docusaurus
// build. The files are written into the build output (post-build, before
// write-provenance) so they are covered by the artifact digest. Each site
// serves its primary language at /openapi/zilliz-v2.json; the English build
// also serves the Japanese i18n spec at /openapi/zilliz-v2-ja-JP.json.
//
// The Japanese landing page lives in the docusaurus-i18n ja-JP tree, so its
// root-absolute /openapi/... link is rewritten to /ja-JP/openapi/... at render
// time. The ja-JP spec must therefore also be emitted under the ja-JP locale
// prefix; otherwise the rendered link 404s even though the English copy of the
// same file exists.

import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const require = createRequire(import.meta.url);
const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const {loadSpecifications} = require(path.join(repositoryRoot, 'packages/docs-tooling/src/reference/rest/specLoader.js'));
const {buildPublicSpec} = require(path.join(repositoryRoot, 'packages/docs-tooling/src/reference/rest/specBundle.js'));

const DEFAULT_FRAGMENT_ROOT = path.join(repositoryRoot, 'packages/docs-tooling/src/reference/rest/meta/openapi');
// `outputSubdirectories` lists every path below the build output that must serve
// the file. Docusaurus localizes root-absolute links inside the ja-JP content
// tree, so the Japanese spec has to sit at the ja-JP-prefixed path as well as
// the locale-neutral one; a single copy would leave the rendered link 404ing.
const SITE_ARTIFACTS = {
  'en': [
    {lang: 'en-US', filename: 'zilliz-v2.json', outputSubdirectories: ['openapi']},
    {lang: 'ja-JP', filename: 'zilliz-v2-ja-JP.json', outputSubdirectories: ['openapi', 'ja-JP/openapi']},
  ],
  'zh-CN': [
    {lang: 'zh-CN', filename: 'zilliz-v2.json', outputSubdirectories: ['openapi']},
  ],
};

export function buildOpenApiStaticAssets({site, fragmentRoot = DEFAULT_FRAGMENT_ROOT}) {
  const artifacts = SITE_ARTIFACTS[site];
  if (!artifacts) throw new Error(`Unknown site: ${site}`);
  const specifications = loadSpecifications(fragmentRoot);
  // A spec serialized for two output paths is still built only once.
  const bytesByArtifact = new Map();
  const artifactsByOutputPath = [];
  for (const {lang, filename, outputSubdirectories} of artifacts) {
    const key = `${lang}\0${filename}`;
    if (!bytesByArtifact.has(key)) {
      const spec = buildPublicSpec(specifications, {target: 'zilliz', version: 'v2', lang});
      bytesByArtifact.set(key, `${JSON.stringify(spec, null, 2)}\n`);
    }
    for (const outputSubdirectory of outputSubdirectories) {
      artifactsByOutputPath.push({filename, lang, outputSubdirectory, bytes: bytesByArtifact.get(key)});
    }
  }
  return artifactsByOutputPath;
}

function parseArgs(argv) {
  const values = {};
  for (let index = 0; index < argv.length; index += 2) {
    const flag = argv[index];
    const value = argv[index + 1];
    if (!['--site', '--out', '--fragment-root'].includes(flag) || !value || value.startsWith('--')) {
      throw new Error('Usage: generate-openapi-static-assets.mjs --site <en|zh-CN> --out <build dir> [--fragment-root <dir>]');
    }
    if (Object.hasOwn(values, flag)) throw new Error(`Duplicate argument: ${flag}`);
    values[flag] = value;
  }
  if (!values['--site'] || !values['--out']) {
    throw new Error('Usage: generate-openapi-static-assets.mjs --site <en|zh-CN> --out <build dir> [--fragment-root <dir>]');
  }
  return values;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  // Paths are resolved against the caller's cwd: the build scripts run this
  // from apps/docs with `--out ../../build/<site>`, while manual runs use a
  // repo-relative path from the repository root.
  const buildDirectory = path.resolve(process.cwd(), args['--out']);
  const fragmentRoot = args['--fragment-root']
    ? path.resolve(process.cwd(), args['--fragment-root'])
    : DEFAULT_FRAGMENT_ROOT;
  const artifacts = buildOpenApiStaticAssets({site: args['--site'], fragmentRoot});
  for (const {filename, outputSubdirectory, bytes} of artifacts) {
    const outputDirectory = path.join(buildDirectory, outputSubdirectory);
    fs.mkdirSync(outputDirectory, {recursive: true});
    const outputPath = path.join(outputDirectory, filename);
    fs.writeFileSync(outputPath, bytes);
    console.log(`openapi static asset: ${path.relative(repositoryRoot, outputPath)} (${Buffer.byteLength(bytes)} bytes)`);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}