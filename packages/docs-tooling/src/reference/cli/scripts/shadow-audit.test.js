'use strict'

const assert = require('node:assert/strict')
const test = require('node:test')

const {canonicalBody, parseRequiredFlags} = require('./shadow-audit')

const BODY = [
  '# create',
  '',
  'Creates a backup.',
  '',
  '## Options\\{#options}',
  '',
  '- **--cluster-id** (*string*) -',
  '',
  '    **[REQUIRED]**',
  '',
  '    Indicates the cluster ID.',
  '',
  '- **--database** (*string*) -',
  '',
  '    Indicates the database.',
  '',
].join('\n')

test('parseRequiredFlags records marker presence per option row', () => {
  const flags = parseRequiredFlags(BODY)
  assert.deepEqual([...flags.entries()], [['--cluster-id', true], ['--database', false]])
})

test('required-ness is data that the text normalization cannot lose', () => {
  assert.ok(!canonicalBody(BODY).includes('[REQUIRED]'), 'canonical body strips the marker')
  const withoutMarker = BODY.replace('    **[REQUIRED]**\n\n', '')
  assert.deepEqual([...parseRequiredFlags(withoutMarker).entries()], [['--cluster-id', false], ['--database', false]])
})

test('marker aliases are recognized for zh and ja pages', () => {
  const zh = BODY.replace('**[REQUIRED]**', '**[必需]**').replace('## Options', '## 选项')
  const ja = BODY.replace('**[REQUIRED]**', '**[必須]**').replace('## Options', '## Options')
  assert.equal(parseRequiredFlags(zh).get('--cluster-id'), true)
  assert.equal(parseRequiredFlags(ja).get('--cluster-id'), true)
})
