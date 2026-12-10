import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

import {verify} from '../../../../../scripts/verify-terraform-schema-parity.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const META_DIR = path.join(HERE, 'meta');
const SKELETON = path.join(META_DIR, 'upstream/terraform-upstream-skeleton.json');

function copyMeta() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'terraform-parity-'));
  fs.cpSync(META_DIR, root, {recursive: true});
  return root;
}

test('committed fragments match the pinned skeleton', () => {
  const result = verify();
  assert.equal(result.provider, 'zillizcloud');
  assert.equal(result.resources, 23);
  assert.equal(result.dataSources, 23);
  assert.equal(result.pages, 47);
  assert.equal(result.schemaVerified, false);
});

test('a changed type in the skeleton fails parity', () => {
  const root = copyMeta();
  const skeletonPath = path.join(root, 'upstream/terraform-upstream-skeleton.json');
  const skeleton = JSON.parse(fs.readFileSync(skeletonPath, 'utf8'));
  skeleton.resources.zillizcloud_cluster.attributes.find(attribute => attribute.name === 'cu_size').type = 'string';
  fs.writeFileSync(skeletonPath, `${JSON.stringify(skeleton, null, 2)}\n`);
  assert.throws(
    () => verify({meta: root, skeletonPath}),
    /TERRAFORM_PARITY_MISMATCH: resources\.zillizcloud_cluster.*cu_size/,
  );
});

test('a missing resource fragment fails coverage', () => {
  const root = copyMeta();
  fs.rmSync(path.join(root, 'resources/zillizcloud_volume.json'));
  assert.throws(
    () => verify({meta: root}),
    /TERRAFORM_PARITY_COVERAGE: resources: missing \[zillizcloud_volume\]/,
  );
});

test('a stale skeleton is rejected when the pinned schema is supplied', () => {
  const schemaPath = path.join(os.tmpdir(), `terraform-schema-stale-${process.pid}.json`);
  fs.writeFileSync(schemaPath, `${JSON.stringify({
    provider_schemas: {
      'registry.terraform.io/zilliztech/zillizcloud': {
        provider: {block: {attributes: {}}},
        resource_schemas: {},
        data_source_schemas: {},
      },
    },
  }, null, 2)}\n`);
  try {
    assert.throws(
      () => verify({schemaPath}),
      /TERRAFORM_SKELETON_STALE/,
    );
  } finally {
    fs.rmSync(schemaPath, {force: true});
  }
});

test('a synthetic schema that matches the skeleton passes', () => {
  const skeleton = JSON.parse(fs.readFileSync(SKELETON, 'utf8'));
  const toBlockTypes = blocks => Object.fromEntries((blocks ?? []).map(block => [block.name, {
    nesting_mode: block.nesting,
    min_items: block.required ? 1 : 0,
    block: {
      attributes: toSchemaAttributes(block.attributes ?? []),
      ...(block.blocks ? {block_types: toBlockTypes(block.blocks)} : {}),
    },
  }]));
  const toSchemaAttributes = attributes => Object.fromEntries(attributes.map(attribute => {
    const value = {
      required: attribute.required || undefined,
      optional: attribute.optional || undefined,
      computed: attribute.computed || undefined,
      sensitive: attribute.sensitive || undefined,
      deprecated: attribute.deprecated || undefined,
      description: '',
    };
    if (attribute.type === 'object') {
      value.nested_type = {
        nesting_mode: attribute.nesting,
        attributes: toSchemaAttributes(attribute.attributes ?? []),
        ...(attribute.blocks ? {block_types: toBlockTypes(attribute.blocks)} : {}),
      };
    } else if (attribute.elementType) {
      value.type = [attribute.type, typeof attribute.elementType === 'string'
        ? attribute.elementType
        : [attribute.elementType.type, attribute.elementType.elementType]];
    } else {
      value.type = attribute.type;
    }
    return [attribute.name, value];
  }));
  const schema = {
    provider_schemas: {
      'registry.terraform.io/zilliztech/zillizcloud': {
        provider: {block: {attributes: toSchemaAttributes(skeleton.provider.attributes)}},
        resource_schemas: Object.fromEntries(Object.entries(skeleton.resources).map(([name, entry]) => [name, {block: {attributes: toSchemaAttributes(entry.attributes), ...(entry.blocks ? {block_types: toBlockTypes(entry.blocks)} : {})}}])),
        data_source_schemas: Object.fromEntries(Object.entries(skeleton.dataSources).map(([name, entry]) => [name, {block: {attributes: toSchemaAttributes(entry.attributes), ...(entry.blocks ? {block_types: toBlockTypes(entry.blocks)} : {})}}])),
      },
    },
  };
  const schemaPath = path.join(os.tmpdir(), `terraform-schema-synthetic-${process.pid}.json`);
  fs.writeFileSync(schemaPath, `${JSON.stringify(schema, null, 2)}\n`);
  try {
    assert.equal(verify({schemaPath}).schemaVerified, true);
  } finally {
    fs.rmSync(schemaPath, {force: true});
  }
});