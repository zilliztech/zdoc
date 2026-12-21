'use strict'

// Unit contract tests for the Terraform translation adapter's PR-9 identity
// keys (H13): stable `<page-slug>#<attribute-path>` description keys, legacy
// English-string overlay compatibility/migration, per-key sourceHash change
// detection, and context-independent translations for shared source strings.

const assert = require('node:assert/strict')
const test = require('node:test')

const {
    applyTerraformTranslationAccepted,
    buildTerraformProvenance,
    collectTerraformTranslationState,
    descriptionIdentityKey,
} = require('./terraformTranslation')
const {sha256Hex} = require('../../common/upstream/translation-stage')

function pagesFixture() {
    return [
        {
            slug: '/terraform/resources/cluster',
            name: 'zillizcloud_cluster',
            summary: 'Cluster resource summary',
            attributes: [
                {name: 'name', type: 'string', description: 'The name.'},
                {name: 'zone_id', type: 'string', description: 'Shared description.'},
            ],
            blocks: [
                {name: 'endpoint', attributes: [{name: 'ip', type: 'string', description: 'Shared description.'}]},
            ],
        },
        {
            slug: '/terraform/resources/project',
            name: 'zillizcloud_project',
            summary: 'Project resource summary',
            attributes: [
                {name: 'name', type: 'string', description: 'Shared description.'},
            ],
            blocks: [],
        },
    ]
}

test('collect keys descriptions by stable identity and deduplicates neither context nor source', () => {
    const pages = pagesFixture()
    const state = collectTerraformTranslationState({pages, translations: null, provenanceState: null})
    const descriptionKeys = state.descriptors.filter(descriptor => descriptor.type === 'description').map(descriptor => descriptor.target)
    assert.deepEqual(descriptionKeys.sort(), [
        '/terraform/resources/cluster#endpoint.ip',
        '/terraform/resources/cluster#name',
        '/terraform/resources/cluster#zone_id',
        '/terraform/resources/project#name',
    ].sort())
    // The shared English string exists as four independent identity keys.
    assert.equal(new Set(descriptionKeys).size, 4)
    const sharedKey = descriptionIdentityKey('/terraform/resources/project', 'name')
    const sharedDescriptor = state.descriptors.find(descriptor => descriptor.target === sharedKey)
    assert.equal(sharedDescriptor.sourceText, 'Shared description.')
})

test('a legacy English-string overlay is matched by source text and the working overlay is pre-migrated', () => {
    const pages = pagesFixture()
    const translations = {
        locale: 'zh-CN',
        summaries: {'/terraform/resources/cluster': '集群'},
        descriptions: {
            'The name.': '旧格式名称',
            'Shared description.': '共享描述',
            'Stale legacy source.': '已失效',
        },
    }
    const state = collectTerraformTranslationState({pages, translations, provenanceState: null})
    assert.equal(state.identity, false)
    // Legacy entries matched by source: every referenced identity carries the
    // migrated translation, and the stale key is reported as removed.
    assert.equal(state.workingOverlay.descriptions['/terraform/resources/cluster#name'], '旧格式名称')
    assert.equal(state.workingOverlay.descriptions['/terraform/resources/project#name'], '共享描述')
    assert.equal('Stale legacy source.' in state.workingOverlay.descriptions, false)
    assert.deepEqual(state.removedKeys.descriptions, ['Stale legacy source.'])
    const migratedKey = state.keyMap.get([...state.keyMap.entries()].find(([, descriptor]) => descriptor.target === '/terraform/resources/cluster#name')[0])
    assert.equal(state.existingTranslations[migratedKey ? [...state.keyMap.entries()].find(([, d]) => d.target === '/terraform/resources/cluster#name')[0] : ''], '旧格式名称')
    // Legacy provenance is read through the English source string.
    const provenanceState = {
        locale: 'zh-CN',
        summaries: {},
        descriptions: {'The name.': {sourceHash: sha256Hex('The name.'), provenance: 'reviewed'}},
    }
    const stateWithProvenance = collectTerraformTranslationState({pages, translations, provenanceState})
    const nameStageKey = [...stateWithProvenance.keyMap.entries()].find(([, d]) => d.target === '/terraform/resources/cluster#name')[0]
    assert.equal(stateWithProvenance.provenanceByKey[nameStageKey], 'reviewed')
})

test('an identity overlay resolves entries by key and a sourceHash mismatch flips the key to changed', () => {
    const pages = pagesFixture()
    const translations = {
        locale: 'zh-CN',
        identityDescriptions: true,
        summaries: {'/terraform/resources/cluster': '集群'},
        descriptions: {
            '/terraform/resources/cluster#name': '名称',
            '/terraform/resources/cluster#zone_id': '区域',
        },
    }
    const provenanceState = {
        locale: 'zh-CN',
        summaries: {},
        descriptions: {
            '/terraform/resources/cluster#name': {sourceHash: sha256Hex('An edited English name description.'), provenance: 'translated'},
            '/terraform/resources/cluster#zone_id': {sourceHash: sha256Hex('Shared description.'), provenance: 'translated'},
        },
    }
    const state = collectTerraformTranslationState({pages, translations, provenanceState})
    const nameStageKey = [...state.keyMap.entries()].find(([, d]) => d.target === '/terraform/resources/cluster#name')[0]
    const zoneStageKey = [...state.keyMap.entries()].find(([, d]) => d.target === '/terraform/resources/cluster#zone_id')[0]
    assert.deepEqual(state.changedKeys, [nameStageKey], 'the hash mismatch marks exactly the edited source as changed')
    assert.equal(state.existingTranslations[nameStageKey].text, '名称')
    assert.equal(state.existingTranslations[nameStageKey].sourceHash, sha256Hex('An edited English name description.'))
    assert.equal(state.existingTranslations[zoneStageKey].sourceHash, sha256Hex('Shared description.'))
})

test('apply writes identity-keyed entries and provenance keeps the English source hash', () => {
    const pages = pagesFixture()
    const state = collectTerraformTranslationState({pages, translations: null, provenanceState: null})
    const key = [...state.keyMap.entries()].find(([, d]) => d.target === '/terraform/resources/cluster#name')[0]
    applyTerraformTranslationAccepted(state, [{key, translation: '名称', provenance: 'translated'}])
    assert.equal(state.workingOverlay.descriptions['/terraform/resources/cluster#name'], '名称')
    const provenance = buildTerraformProvenance(state)
    assert.equal(provenance.descriptionsKey, 'identity')
    assert.equal(provenance.descriptions['/terraform/resources/cluster#name'].sourceHash, sha256Hex('The name.'))
    assert.equal(provenance.descriptions['/terraform/resources/cluster#name'].provenance, 'translated')
})
