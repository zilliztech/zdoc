'use strict';

// Shared projection from `terraform providers schema -json` to the normalized
// attribute tree used by the fragments, the bootstrap and the parity gate.
// Keeping one projection is what makes "fragments == pinned schema" checkable:
// both sides are reduced by this module before they are compared.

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