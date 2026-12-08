#!/usr/bin/env node
// Emit the site's downloadable OpenAPI specifications after the Docusaurus
// build. The files are written into the build output (post-build, before
// write-provenance) so they are covered by the artifact digest. Each site
// serves its primary language at /openapi/zilliz-v2.json; the English build
// also serves the Japanese i18n spec at /openapi/zilliz-v2-ja-JP.json.

import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const require = createRequire(import.meta.url);
const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const {loadSpecifications} = require(path.join(repositoryRoot, 'packages/docs-tooling/src/reference/rest/specLoader.js'));
const {buildPublicSpec} = require(path.join(repositoryRoot, 'packages/docs-tooling/src/reference/rest/specBundle.js'));

const DEFAULT_FRAGMENT_ROOT = path.join(repositoryRoot, 'packages/docs-tooling/src/reference/rest/meta/openapi');
const SITE_ARTIFACTS = {
  'en': [
    {lang: 'en-US', filename: 'zilliz-v2.json'},
    {lang: 'ja-JP', filename: 'zilliz-v2-ja-JP.json'},
  ],
  'zh-CN': [
    {lang: 'zh-CN', filename: 'zilliz-v2.json'},
  ],
};

export function buildOpenApiStaticAssets({site, fragmentRoot = DEFAULT_FRAGMENT_ROOT}) {
  const artifacts = SITE_ARTIFACTS[site];
  if (!artifacts) throw new Error(`Unknown site: ${site}`);
  const specifications = loadSpecifications(fragmentRoot);
  return artifacts.map(({lang, filename}) => {
    const spec = buildPublicSpec(specifications, {target: 'zilliz', version: 'v2', lang});
    return {filename, lang, bytes: `${JSON.stringify(spec, null, 2)}\n`};
  });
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
  const outputDirectory = path.resolve(process.cwd(), args['--out'], 'openapi');
  const fragmentRoot = args['--fragment-root']
    ? path.resolve(process.cwd(), args['--fragment-root'])
    : DEFAULT_FRAGMENT_ROOT;
  const artifacts = buildOpenApiStaticAssets({site: args['--site'], fragmentRoot});
  fs.mkdirSync(outputDirectory, {recursive: true});
  for (const {filename, bytes} of artifacts) {
    const outputPath = path.join(outputDirectory, filename);
    fs.writeFileSync(outputPath, bytes);
    console.log(`openapi static asset: ${path.relative(repositoryRoot, outputPath)} (${Buffer.byteLength(bytes)} bytes)`);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}