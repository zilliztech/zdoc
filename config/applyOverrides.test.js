'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const applyOverrides = require('./applyOverrides')

function withOverrides(overrides, fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'apply-overrides-'))
  const file = path.join(dir, 'overrides.json')
  fs.writeFileSync(file, JSON.stringify(overrides))
  try {
    fn(file)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

withOverrides({}, (overridePath) => {
  const result = applyOverrides([
    { type: 'category', label: 'Completion', items: [] },
    {
      type: 'category',
      label: 'MilvusClient',
      items: [
        { type: 'category', label: 'Empty nested', items: [] },
        { type: 'doc', id: 'reference/api/python/python/MilvusClient/Create', label: 'Create' },
      ],
    },
  ], overridePath)

  assert.deepEqual(result, [
    {
      type: 'category',
      label: 'MilvusClient',
      items: [
        { type: 'doc', id: 'reference/api/python/python/MilvusClient/Create', label: 'Create' },
      ],
    },
  ])
})

withOverrides({
  hide: ['reference/api/python/python/MilvusClient/Create'],
}, (overridePath) => {
  const result = applyOverrides([
    {
      type: 'category',
      label: 'MilvusClient',
      items: [
        { type: 'doc', id: 'reference/api/python/python/MilvusClient/Create', label: 'Create' },
      ],
    },
  ], overridePath)

  assert.deepEqual(result, [])
})

withOverrides({}, (overridePath) => {
  const result = applyOverrides([
    {
      type: 'category',
      label: 'Overview',
      link: { type: 'doc', id: 'reference/api/python/python/Overview' },
      items: [],
    },
  ], overridePath)

  assert.deepEqual(result, [
    {
      type: 'category',
      label: 'Overview',
      link: { type: 'doc', id: 'reference/api/python/python/Overview' },
      items: [],
    },
  ])
})

{
  const result = applyOverrides([
    { type: 'category', label: 'Completion', items: [] },
  ], path.join(os.tmpdir(), 'missing-overrides.json'))

  assert.deepEqual(result, [])
}

// Generated reference sidebars start with their landing document. The REST
// override prepends a category and then flattens the wrappers, which used to
// push that landing document to the very end of the secondary navigation.
withOverrides({
  moveCategory: [{ label: 'Control Plane', prepend: true }],
  hideCategories: ['V2'],
  flattenCategories: ['Control Plane'],
}, (overridePath) => {
  const result = applyOverrides([
    { type: 'doc', id: 'api/restful/restful/restful', label: 'RESTful API Reference' },
    {
      type: 'category',
      label: 'V2',
      items: [
        { type: 'category', label: 'Control Plane', items: [{ type: 'doc', id: 'cp/a', label: 'A' }] },
      ],
    },
  ], overridePath)

  assert.deepEqual(result.map(item => item.id ?? item.label), ['api/restful/restful/restful', 'cp/a'])
})
