#!/usr/bin/env node
'use strict';

// Schema-parity gate for the Terraform reference (design 13 §4.1).
//
// The fragments' structural fields must equal the pinned provider schema
// exactly: a resource or data source that exists upstream but has no fragment,
// a fragment that no longer exists upstream, an attribute added/removed, or a
// type/flag change all fail. Prose is out of scope: descriptions are stripped
// before comparison, so a documentation edit cannot move the baseline.
//
// Baseline: meta/upstream/terraform-upstream-skeleton.json, the reduced
// projection the refresh lane regenerates from the pinned release.
// With --schema <providers schema -json>, the skeleton is first re-derived from
// that document and must match the committed baseline byte-structurally, so a
// stale baseline cannot silently pass.

import fs from 'node:fs';
import path from 'node:path';
import {isDeepStrictEqual} from 'node:util';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

import {projectSchema, skeletonFromProjection, stripDescriptions} from '../packages/docs-tooling/src/reference/terraform/scripts/schema-projection.mjs';

const require = createRequire(import.meta.url);
const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPOSITORY_ROOT = path.resolve(HERE, '..');
const REFERENCE_ROOT = path.join(REPOSITORY_ROOT, 'packages/docs-tooling/src/reference/terraform');
const DEFAULT_META = path.join(REFERENCE_ROOT, 'meta');
const Ajv2020 = require('ajv/dist/2020');

const SKELETON_SCHEMA = JSON.parse(fs.readFileSync(
  path.join(REPOSITORY_ROOT, 'packages/docs-tooling/src/reference/terraform/contracts/terraform-upstream-skeleton.schema.json'),
  'utf8',
));

function parseArgs(argv) {
  const values = {};
  for (let index = 0; index < argv.length; index += 2) {
    const flag = argv[index];
    const value = argv[index + 1];
    if (!flag?.startsWith('--') || value === undefined) throw new Error(`Invalid argument: ${flag}`);
    values[flag.slice(2).replace(/-([a-z])/g, (_, letter) => letter.toUpperCase())] = value;
  }
  return values;
}

function fail(code, message) {
  throw new Error(`${code}: ${message}`);
}

function firstDifference(actual, expected, at = '$') {
  if (isDeepStrictEqual(actual, expected)) return null;
  if (Array.isArray(actual) || Array.isArray(expected)) {
    if (!Array.isArray(actual) || !Array.isArray(expected)) return `${at} (array)`;
    const named = list => list.every(item => item && typeof item === 'object' && typeof item.name === 'string');
    if (named(actual) && named(expected)) {
      const actualByName = new Map(actual.map(item => [item.name, item]));
      const expectedByName = new Map(expected.map(item => [item.name, item]));
      const actualNames = [...actualByName.keys()].sort();
      const expectedNames = [...expectedByName.keys()].sort();
      if (actualNames.join('\0') !== expectedNames.join('\0')) {
        return `${at} names (${actualNames.join(',')} != ${expectedNames.join(',')})`;
      }
      for (const name of expectedNames) {
        const difference = firstDifference(actualByName.get(name), expectedByName.get(name), `${at}[${name}]`);
        if (difference) return difference;
      }
      return `${at} (array)`;
    }
    if (actual.length !== expected.length) return `${at}.length (${actual.length} != ${expected.length})`;
    for (let index = 0; index < actual.length; index += 1) {
      const difference = firstDifference(actual[index], expected[index], `${at}[${index}]`);
      if (difference) return difference;
    }
    return `${at} (array)`;
  }
  if (actual && expected && typeof actual === 'object' && typeof expected === 'object') {
    const actualKeys = Object.keys(actual).sort();
    const expectedKeys = Object.keys(expected).sort();
    if (actualKeys.join('\0') !== expectedKeys.join('\0')) {
      return `${at} keys (${actualKeys.join(',')} != ${expectedKeys.join(',')})`;
    }
    for (const key of actualKeys) {
      const difference = firstDifference(actual[key], expected[key], `${at}.${key}`);
      if (difference) return difference;
    }
    return `${at} (object)`;
  }
  return `${at} (${JSON.stringify(actual)} != ${JSON.stringify(expected)})`;
}

function comparablePage(page) {
  return {
    attributes: stripDescriptions(page.attributes ?? []),
    ...(page.blocks ? {blocks: stripDescriptions(page.blocks)} : {}),
  };
}

function verify({meta = DEFAULT_META, skeletonPath, schemaPath} = {}) {
  const {loadPages} = require(path.join(REFERENCE_ROOT, 'terraformFragments.js'));
  const resolvedSkeleton = skeletonPath ?? path.join(meta, 'upstream', 'terraform-upstream-skeleton.json');
  const skeleton = JSON.parse(fs.readFileSync(resolvedSkeleton, 'utf8'));

  if (schemaPath) {
    const schema = JSON.parse(fs.readFileSync(schemaPath, 'utf8'));
    const derived = skeletonFromProjection(projectSchema(schema));
    const difference = firstDifference(skeleton, derived);
    if (difference) fail('TERRAFORM_SKELETON_STALE', `${resolvedSkeleton} differs from the pinned schema at ${difference}`);
  }

  const validate = new Ajv2020({allErrors: true, strict: false}).compile(SKELETON_SCHEMA);
  if (!validate(skeleton)) {
    fail('TERRAFORM_SKELETON_SCHEMA_INVALID', validate.errors.map(error => `${error.instancePath || '/'} ${error.message}`).join('; '));
  }

  const {pages} = loadPages(meta);
  const providerPages = pages.filter(page => page.kind === 'provider');
  if (providerPages.length !== 1) fail('TERRAFORM_PARITY_PROVIDER_COUNT', String(providerPages.length));
  const provider = providerPages[0];
  if (provider.name !== skeleton.provider.name) {
    fail('TERRAFORM_PARITY_PROVIDER_NAME', `${provider.name} != ${skeleton.provider.name}`);
  }
  const providerDifference = firstDifference(
    {attributes: stripDescriptions(provider.attributes ?? []), ...(provider.blocks ? {blocks: stripDescriptions(provider.blocks)} : {})},
    {attributes: skeleton.provider.attributes},
  );
  if (providerDifference) fail('TERRAFORM_PARITY_PROVIDER', providerDifference);

  const compare = (kind, fragments, expected, label) => {
    const expectedNames = Object.keys(expected).sort();
    const actualNames = Object.keys(fragments).sort();
    if (actualNames.join('\0') !== expectedNames.join('\0')) {
      const missing = expectedNames.filter(name => !fragments[name]);
      const extra = actualNames.filter(name => !expected[name]);
      fail(
        'TERRAFORM_PARITY_COVERAGE',
        `${label}: missing [${missing.join(', ')}] extra [${extra.join(', ')}]`,
      );
    }
    for (const name of expectedNames) {
      const difference = firstDifference(comparablePage(fragments[name]), expected[name]);
      if (difference) fail('TERRAFORM_PARITY_MISMATCH', `${label}.${name}: ${difference}`);
    }
    return expectedNames.length;
  };

  const resources = Object.fromEntries(pages.filter(page => page.kind === 'resource').map(page => [page.name, page]));
  const dataSources = Object.fromEntries(pages.filter(page => page.kind === 'data-source').map(page => [page.name, page]));
  const resourceCount = compare('resource', resources, skeleton.resources, 'resources');
  const dataSourceCount = compare('data-source', dataSources, skeleton.dataSources, 'dataSources');

  return {
    provider: provider.name,
    resources: resourceCount,
    dataSources: dataSourceCount,
    pages: resourceCount + dataSourceCount + 1,
    skeleton: path.relative(REPOSITORY_ROOT, resolvedSkeleton).split(path.sep).join('/'),
    schemaVerified: Boolean(schemaPath),
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const values = parseArgs(process.argv.slice(2));
    const result = verify({meta: values.meta, skeletonPath: values.skeleton, schemaPath: values.schema});
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  } catch (error) {
    console.error(`Terraform schema parity failed: ${error.message}`);
    process.exitCode = 1;
  }
}

export {verify};