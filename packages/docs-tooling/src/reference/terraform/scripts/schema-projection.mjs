'use strict';

// Shared projection from `terraform providers schema -json` to the normalized
// attribute tree used by the fragments, the bootstrap and the parity gate.
// Keeping one projection is what makes "fragments == pinned schema" checkable:
// both sides are reduced by this module before they are compared.

import {isDeepStrictEqual} from 'node:util';

/** Deterministic first difference between two projected values, compared by
 * name wherever the schema is name-keyed. Null when deeply equal. Shared by
 * the parity gate and the watchdog's skeleton reproducibility check. */
export function firstDifference(actual, expected, at = '$') {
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

export function normalizePrimitive(type) {
  if (Array.isArray(type)) return {type: type[0], elementType: normalizePrimitive(type[1])};
  return type;
}

export function normalizeAttribute(name, attribute) {
  const normalized = {
    name,
    type: null,
    required: attribute.required === true,
    optional: attribute.optional === true,
    computed: attribute.computed === true,
    sensitive: attribute.sensitive === true,
    deprecated: attribute.deprecated === true,
    description: attribute.description ?? '',
  };
  if (attribute.nested_type) {
    normalized.type = 'object';
    normalized.nesting = attribute.nested_type.nesting_mode;
    normalized.attributes = normalizeAttributes(attribute.nested_type.attributes ?? {});
    if (attribute.nested_type.block_types) {
      normalized.blocks = normalizeBlocks(attribute.nested_type.block_types);
    }
  } else {
    const primitive = normalizePrimitive(attribute.type);
    if (typeof primitive === 'string') {
      normalized.type = primitive;
    } else {
      normalized.type = primitive.type;
      normalized.elementType = primitive.elementType;
    }
  }
  return normalized;
}

export function normalizeAttributes(attributes) {
  return Object.entries(attributes)
    .map(([name, attribute]) => normalizeAttribute(name, attribute))
    .sort((left, right) => left.name.localeCompare(right.name, 'en'));
}

export function normalizeBlocks(blockTypes) {
  return Object.entries(blockTypes)
    .map(([name, block]) => ({
      name,
      block: true,
      type: 'object',
      nesting: block.nesting_mode,
      required: (block.min_items ?? 0) > 0,
      optional: (block.min_items ?? 0) === 0,
      computed: false,
      sensitive: false,
      deprecated: block.deprecated === true,
      description: block.block.description ?? '',
      attributes: normalizeAttributes(block.block.attributes ?? {}),
      ...(block.block.block_types ? {blocks: normalizeBlocks(block.block.block_types)} : {}),
    }))
    .sort((left, right) => left.name.localeCompare(right.name, 'en'));
}

export function countAttributes(attributes) {
  let count = 0;
  for (const attribute of attributes) {
    count += 1;
    if (attribute.attributes) count += countAttributes(attribute.attributes);
    if (attribute.blocks) count += countAttributes(attribute.blocks);
  }
  return count;
}

export function stripDescriptions(attributes) {
  return attributes.map(attribute => {
    const value = {
      name: attribute.name,
      type: attribute.type,
      required: attribute.required,
      optional: attribute.optional,
      computed: attribute.computed,
      sensitive: attribute.sensitive,
      deprecated: attribute.deprecated,
    };
    if (attribute.elementType) value.elementType = attribute.elementType;
    if (attribute.nesting) value.nesting = attribute.nesting;
    if (attribute.block) value.block = true;
    if (attribute.attributes) value.attributes = stripDescriptions(attribute.attributes);
    if (attribute.blocks) value.blocks = stripDescriptions(attribute.blocks);
    return value;
  });
}

/** Reduce a `providers schema -json` document to the provider, resource and
 * data-source maps the fragments are written from. */
export function projectSchema(schema) {
  const providerKey = Object.keys(schema.provider_schemas)[0];
  const provider = schema.provider_schemas[providerKey];
  if (!provider?.provider?.block) throw new Error('SCHEMA_PROVIDER_MISSING');
  const entry = block => ({
    attributes: normalizeAttributes(block.attributes ?? {}),
    ...(block.block_types ? {blocks: normalizeBlocks(block.block_types)} : {}),
  });
  const map = schemas => Object.fromEntries(
    Object.keys(schemas)
      .sort((left, right) => left.localeCompare(right, 'en'))
      .map(name => [name, entry(schemas[name].block)]),
  );
  return {
    providerKey,
    provider: entry(provider.provider.block),
    resources: map(provider.resource_schemas ?? {}),
    dataSources: map(provider.data_source_schemas ?? {}),
  };
}

/** The description-free skeleton committed under meta/upstream/. */
export function skeletonFromProjection(projection) {
  const entity = value => ({
    attributes: stripDescriptions(value.attributes),
    ...(value.blocks ? {blocks: stripDescriptions(value.blocks)} : {}),
  });
  return {
    schemaVersion: '1.0',
    provider: {
      name: 'zillizcloud',
      attributes: stripDescriptions(projection.provider.attributes),
    },
    resources: Object.fromEntries(Object.entries(projection.resources).map(([name, value]) => [name, entity(value)])),
    dataSources: Object.fromEntries(Object.entries(projection.dataSources).map(([name, value]) => [name, entity(value)])),
  };
}