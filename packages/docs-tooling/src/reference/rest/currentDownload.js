'use strict';

const {isDeepStrictEqual} = require('node:util');
const {resolveJsonPointer} = require('./componentGraph');

function isCurrent(node) {
  const mark = node?.['x-next-channel'];
  if (mark === undefined || mark === 'exclude') return true;
  if (mark === 'include') return false;
  throw new Error(`Invalid x-next-channel: ${mark}`);
}

function branches(schema) {
  return [...(schema.allOf || []), ...(schema.anyOf || []), ...(schema.oneOf || [])];
}

// Follow the schema for this example only. The same field name can be public
// in a different request, response or nested object. References can be cyclic
// at a single value, but each child value starts a new traversal.
function filterValue(source, schema, value, seen = new Set()) {
  if (!schema || !value || typeof value !== 'object' || seen.has(schema)) return;
  seen.add(schema);
  if (schema.$ref) filterValue(source, resolveJsonPointer(source, schema.$ref), value, seen);
  for (const branch of branches(schema)) filterValue(source, branch, value, seen);
  if (Array.isArray(value)) {
    for (const item of value) filterValue(source, schema.items, item);
    return;
  }
  for (const [key, child] of Object.entries(value)) {
    const field = schema.properties?.[key] ?? schema.additionalProperties;
    if (!isCurrent(field)) delete value[key];
    else filterValue(source, field, child);
  }
}

// A static file has no deployment-time channel switch. Keep the unmodified
// source available for resolving examples through recursive schema references.
function projectCurrentDownload(source) {
  const spec = structuredClone(source);
  const removedTags = new Set();
  const keptTags = new Set();
  for (const [url, methods] of Object.entries(spec.paths)) {
    for (const [method, operation] of Object.entries(methods)) {
      if (!isCurrent(operation)) {
        for (const tag of operation.tags) removedTags.add(tag);
        delete methods[method];
        continue;
      }
      for (const tag of operation.tags) keptTags.add(tag);
      if (operation.parameters) {
        operation.parameters = operation.parameters.filter(parameter =>
          isCurrent(parameter) && isCurrent(resolveJsonPointer(source, parameter.$ref)));
      }
    }
    if (!Object.keys(methods).length) delete spec.paths[url];
  }
  spec.tags = spec.tags.filter(tag => !removedTags.has(tag.name) || keptTags.has(tag.name));

  function filterExamples(node, schema) {
    filterValue(source, schema, node.example);
    for (const localized of Object.values(node['x-i18n'] || {})) {
      filterValue(source, schema, localized.example);
    }
    for (const [name, example] of Object.entries(node.examples || {})) {
      const shared = resolveJsonPointer(source, example.$ref);
      if (shared) {
        // Inline only a changed example. Other operations may use the same
        // component with a schema where all of its fields are public.
        const copy = structuredClone(shared);
        filterValue(source, schema, copy.value);
        if (!isDeepStrictEqual(shared, copy)) node.examples[name] = copy;
      } else {
        filterValue(source, schema, example.value);
      }
    }
  }

  function filterSchema(schema) {
    if (!schema || typeof schema !== 'object') return;
    filterExamples(schema, schema);
    filterValue(source, schema, schema.default);
    for (const [name, field] of Object.entries(schema.properties || {})) {
      if (isCurrent(field)) {
        filterSchema(field);
        continue;
      }
      delete schema.properties[name];
      if (Array.isArray(schema.required)) {
        schema.required = schema.required.filter(key => key !== name);
        if (!schema.required.length) delete schema.required;
      }
    }
    for (const nested of [schema.items, schema.additionalProperties, schema.not, ...branches(schema)]) {
      filterSchema(nested);
    }
  }

  function visit(node) {
    if (!node || typeof node !== 'object') return;
    if (node.schema) {
      filterExamples(node, node.schema);
      filterSchema(node.schema);
    }
    for (const [key, child] of Object.entries(node)) {
      if (key === 'schema' || key === 'example' || key === 'examples' || key.startsWith('x-')) continue;
      visit(child);
    }
  }

  visit(spec.paths);
  for (const [kind, entries] of Object.entries(spec.components || {})) {
    if (kind === 'schemas') Object.values(entries).forEach(filterSchema);
    else if (kind !== 'examples') visit(entries);
  }
  return spec;
}

module.exports = {projectCurrentDownload};
