const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const RefGen = require('./refGen')

const OPENAPI_DIR = path.join(__dirname, 'meta', 'openapi')

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf-8'))
}

async function withTempDir(callback) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'apifox-refgen-lang-filter-'))
  try {
    await callback(dir)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

async function testOperationWithIncludeLangExcludesEnUsOutput() {
  await withTempDir(async targetPath => {
    const spec = {
      openapi: '3.0.1',
      info: { title: 'test', version: '1.0.0' },
      tags: [
        {
          name: 'Project Operations (V2)',
        },
      ],
      paths: {
        '/v2/projects/{projectId}/plan': {
          patch: {
            summary: 'Upgrade Project',
            'x-i18n': {
              'zh-CN': {
                summary: '升级项目',
                description: '本接口可更新指定项目的订阅计划。',
              },
            },
            'x-include-langs': ['zh-CN'],
            tags: ['Project Operations (V2)'],
            parameters: [
              {
                name: 'Authorization',
                in: 'header',
                description: 'API key token',
                required: true,
                schema: { type: 'string' },
              },
            ],
            responses: {
              200: {
                description: 'ok',
                content: {
                  'application/json': {
                    schema: {
                      type: 'object',
                      properties: {
                        code: { type: 'integer' },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
      components: {},
      servers: [],
    }

    const refGen = new RefGen({
      specifications: spec,
      lang: 'en-US',
      target: 'zilliz',
      target_path: targetPath,
    })

    refGen.make_groups()
    await refGen.write_refs()

    const filePath = path.join(
      targetPath,
      'v2',
      'control-plane',
      'project-operations-v2',
      'upgrade-project-v2.mdx',
    )

    assert.equal(fs.existsSync(filePath), false)
  })
}

async function testGlobalClustersGenerateUnderControlPlane() {
  await withTempDir(async targetPath => {
    const spec = {
      openapi: '3.0.1',
      info: { title: 'test', version: '1.0.0' },
      tags: [
        {
          name: 'Global Clusters (V2)',
          'x-include-target': ['zilliz'],
        },
      ],
      paths: {
        '/v2/globalClusters': {
          get: {
            summary: 'List Global Clusters',
            description: 'List all global clusters in the account.',
            tags: ['Global Clusters (V2)'],
            parameters: [
              {
                name: 'Authorization',
                in: 'header',
                description: 'API key token',
                required: true,
                schema: { type: 'string' },
              },
            ],
            responses: {
              200: {
                description: 'ok',
                content: {
                  'application/json': {
                    schema: {
                      type: 'object',
                      properties: {
                        code: { type: 'integer' },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
      components: {},
      servers: [],
    }

    const refGen = new RefGen({
      specifications: spec,
      lang: 'en-US',
      target: 'zilliz',
      target_path: targetPath,
    })

    refGen.make_groups()
    await refGen.write_refs()

    const controlPlanePath = path.join(
      targetPath,
      'v2',
      'control-plane',
      'global-clusters-v2',
      'list-global-clusters-v2.mdx',
    )
    const dataPlanePath = path.join(
      targetPath,
      'v2',
      'data-plane',
      'global-clusters-v2',
      'list-global-clusters-v2.mdx',
    )

    assert.equal(fs.existsSync(controlPlanePath), true)
    assert.equal(fs.existsSync(dataPlanePath), false)
  })
}

async function testSidebarCustomPropsUsesBlockYaml() {
  await withTempDir(async targetPath => {
    const spec = {
      openapi: '3.0.1',
      info: { title: 'test', version: '1.0.0' },
      tags: [
        {
          name: 'Cluster Operations (V2)',
        },
      ],
      paths: {
        '/v2/clusters/modifyOnDemandCluster': {
          post: {
            summary: 'Modify On-Demand Cluster',
            description: 'Modify the settings of an on-demand cluster.',
            tags: ['Cluster Operations (V2)'],
            parameters: [
              {
                name: 'Authorization',
                in: 'header',
                description: 'API key token',
                required: true,
                schema: { type: 'string' },
              },
            ],
            responses: {
              200: {
                description: 'ok',
                content: {
                  'application/json': {
                    schema: {
                      type: 'object',
                      properties: {
                        code: { type: 'integer' },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
      components: {},
      servers: [],
    }

    const refGen = new RefGen({
      specifications: spec,
      lang: 'en-US',
      target: 'zilliz',
      target_path: targetPath,
    })

    refGen.make_groups()
    await refGen.write_refs()

    const filePath = path.join(
      targetPath,
      'v2',
      'control-plane',
      'cluster-operations-v2',
      'modify-on-demand-cluster-v2.mdx',
    )
    const content = fs.readFileSync(filePath, 'utf-8')

    assert.match(content, /sidebar_custom_props:\n  badges:\n    - "post"/)
    assert.doesNotMatch(content, /sidebar_custom_props: \\?\{/)
  })
}

function testGroupDescriptionUsesLocalizedMetadata() {
  const specifications = {
    openapi: '3.0.1',
    info: { title: 'test', version: '1.0.0' },
    tags: [{ name: 'Cloud API Key Operations (V2)' }],
    paths: {
      '/v2/api-keys': {
        get: {
          summary: 'List API Keys',
          tags: ['Cloud API Key Operations (V2)'],
        },
      },
    },
  }

  const english = new RefGen({
    specifications,
    lang: 'en-US',
    target: 'zilliz',
    target_path: '/tmp/refgen-description-en',
  })
  const chinese = new RefGen({
    specifications,
    lang: 'zh-CN',
    target: 'zilliz',
    target_path: '/tmp/refgen-description-zh',
  })

  assert.equal(
    english.lookupDescription('cloud-api-key-operations-v2', 'fallback'),
    'This set of APIs provides a way to manage customized ACL API keys and their role assignments.',
  )
  assert.equal(
    chinese.lookupDescription('cloud-api-key-operations-v2', 'fallback'),
    '本系列 API 提供了管理自定义 ACL API Key 及其角色授权的相关接口。',
  )

  chinese.descriptions = [{ name: 'fallback-only', description: 'English fallback' }]
  assert.equal(chinese.lookupDescription('fallback-only', 'spec fallback'), 'English fallback')
}

function testChineseSidebarInventoryExceptionsAreExplicit() {
  const titles = readJson(path.join(__dirname, 'meta', 'titles.json'))
  assert.deepEqual(
    {
      '创建湖检索型集群': titles['创建湖检索型集群'],
      '查看湖检索型集群列表': titles['查看湖检索型集群列表'],
      '删除湖检索型集群': titles['删除湖检索型集群'],
    },
    {
      '创建湖检索型集群': 'create-lake-search-cluster',
      '查看湖检索型集群列表': 'list-lake-search-clusters',
      '删除湖检索型集群': 'delete-lake-search-cluster',
    },
  )

  const languageRestrictedOperations = []
  for (const fileName of fs.readdirSync(OPENAPI_DIR).filter(name => name.endsWith('.json')).sort()) {
    const spec = readJson(path.join(OPENAPI_DIR, fileName))
    for (const [route, pathItem] of Object.entries(spec.paths || {})) {
      for (const method of ['get', 'post', 'put', 'patch', 'delete']) {
        const operation = pathItem?.[method]
        if (!operation?.['x-include-langs']) continue
        languageRestrictedOperations.push({
          fileName,
          route,
          method,
          summary: operation.summary,
          includeLangs: operation['x-include-langs'],
        })
      }
    }
  }

  const languageRestrictedFields = []
  const collectLanguageRestrictedFields = (value, trail) => {
    if (Array.isArray(value)) {
      value.forEach((child, index) => collectLanguageRestrictedFields(child, `${trail}[${index}]`))
      return
    }
    if (!value || typeof value !== 'object') return
    if (Array.isArray(value['x-include-langs']) && trail.includes('.properties.')) {
      languageRestrictedFields.push({
        trail,
        includeLangs: value['x-include-langs'],
      })
    }
    for (const [key, child] of Object.entries(value)) {
      collectLanguageRestrictedFields(child, `${trail}.${key}`)
    }
  }
  for (const fileName of fs.readdirSync(OPENAPI_DIR).filter(name => name.endsWith('.json')).sort()) {
    collectLanguageRestrictedFields(readJson(path.join(OPENAPI_DIR, fileName)), fileName)
  }
  assert.deepEqual(languageRestrictedFields, [
    {
      trail: '34-cloud-access-control-operations-v2.json.paths./v2/members/{user_id}/roles.get.responses.200.content.application/json.schema.oneOf[0].properties.data.properties.orgRolesFromGroups',
      includeLangs: ['en-US', 'ja-JP'],
    },
    {
      trail: '34-cloud-access-control-operations-v2.json.paths./v2/members/{user_id}/roles.get.responses.200.content.application/json.schema.oneOf[0].properties.data.properties.projectRolesFromGroups',
      includeLangs: ['en-US', 'ja-JP'],
    },
  ])

  assert.deepEqual(languageRestrictedOperations, [
    {
      fileName: '21-project-operations-v2.json',
      route: '/v2/projects/{projectId}/plan',
      method: 'patch',
      summary: 'Upgrade Project',
      includeLangs: ['en-US', 'ja-JP'],
    },
    {
      fileName: '34-cloud-access-control-operations-v2.json',
      route: '/v2/groups',
      method: 'get',
      summary: 'List Groups',
      includeLangs: ['en-US', 'ja-JP'],
    },
    {
      fileName: '34-cloud-access-control-operations-v2.json',
      route: '/v2/groups/{groupId}/roles',
      method: 'get',
      summary: 'List Group Roles',
      includeLangs: ['en-US', 'ja-JP'],
    },
    {
      fileName: '34-cloud-access-control-operations-v2.json',
      route: '/v2/groups/{groupId}/members',
      method: 'get',
      summary: 'List Group Members',
      includeLangs: ['en-US', 'ja-JP'],
    },
    {
      fileName: '34-cloud-access-control-operations-v2.json',
      route: '/v2/groups/{groupId}/roles/{roleId}',
      method: 'put',
      summary: 'Grant Role To Group',
      includeLangs: ['en-US', 'ja-JP'],
    },
    {
      fileName: '34-cloud-access-control-operations-v2.json',
      route: '/v2/groups/{groupId}/roles/{roleId}',
      method: 'delete',
      summary: 'Revoke Role From Group',
      includeLangs: ['en-US', 'ja-JP'],
    },
    {
      fileName: '41-customer-managed-encryption-keys-v2.json',
      route: '/v2/customerManagedEncryptionKeys',
      method: 'get',
      summary: 'List Customer Managed Encryption Keys',
      includeLangs: ['en-US', 'ja-JP'],
    },
    {
      fileName: '41-customer-managed-encryption-keys-v2.json',
      route: '/v2/customerManagedEncryptionKeys',
      method: 'post',
      summary: 'Create Customer Managed Encryption Key Configuration',
      includeLangs: ['en-US', 'ja-JP'],
    },
    {
      fileName: '41-customer-managed-encryption-keys-v2.json',
      route: '/v2/customerManagedEncryptionKeys/{integrationId}',
      method: 'get',
      summary: 'Describe Customer Managed Encryption Key',
      includeLangs: ['en-US', 'ja-JP'],
    },
    {
      fileName: '41-customer-managed-encryption-keys-v2.json',
      route: '/v2/customerManagedEncryptionKeys/{integrationId}',
      method: 'delete',
      summary: 'Delete Customer Managed Encryption Key Configuration',
      includeLangs: ['en-US', 'ja-JP'],
    },
    {
      fileName: '41-customer-managed-encryption-keys-v2.json',
      route: '/v2/customerManagedEncryptionKeys/authorizationMaterials',
      method: 'post',
      summary: 'Prepare Customer Managed Encryption Key Authorization Materials',
      includeLangs: ['en-US', 'ja-JP'],
    },
    {
      fileName: '41-customer-managed-encryption-keys-v2.json',
      route: '/v2/customerManagedEncryptionKeys/validate',
      method: 'post',
      summary: 'Validate Customer Managed Encryption Key Configuration',
      includeLangs: ['en-US', 'ja-JP'],
    },
  ])
}

async function testLanguageScopedFieldsAreOmittedFromChinesePages() {
  const spec = {
    openapi: '3.0.1',
    info: { title: 'test', version: '1.0.0' },
    tags: [{ name: 'Cloud Access Control Operations (V2)' }],
    paths: {
      '/v2/members/{user_id}/roles': {
        get: {
          summary: 'List Member Roles',
          description: 'List ACL roles directly assigned to an organization member.',
          tags: ['Cloud Access Control Operations (V2)'],
          'x-i18n': {
            'zh-CN': {
              summary: '查看成员角色',
              description: '列出直接分配给指定组织成员的 ACL 角色。',
            },
            'ja-JP': {
              summary: 'メンバーロールの一覧表示',
              description: '組織メンバーに直接割り当てられた ACL ロールを一覧表示します。',
            },
          },
          parameters: [
            {
              name: 'user_id',
              in: 'path',
              required: true,
              schema: { type: 'string' },
            },
            {
              name: 'includeInherited',
              in: 'query',
              schema: { type: 'boolean' },
              'x-include-langs': ['en-US', 'ja-JP'],
            },
          ],
          responses: {
            200: {
              description: 'ok',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      data: {
                        type: 'object',
                        properties: {
                          orgRoles: { type: 'array', items: { type: 'object' } },
                          orgRolesFromGroups: {
                            type: 'array',
                            items: { type: 'object' },
                            'x-include-langs': ['en-US', 'ja-JP'],
                          },
                          projectRolesFromGroups: {
                            type: 'array',
                            items: { type: 'object' },
                            'x-include-langs': ['en-US', 'ja-JP'],
                          },
                        },
                        required: ['orgRoles', 'orgRolesFromGroups'],
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    components: {},
    servers: [],
  }

  const pages = {
    'en-US': 'list-member-roles-v2.mdx',
    'ja-JP': 'list-member-roles-v2.mdx',
    'zh-CN': 'list-member-roles-v2.mdx',
  }

  for (const [lang, fileName] of Object.entries(pages)) {
    await withTempDir(async targetPath => {
      const refGen = new RefGen({
        specifications: spec,
        lang,
        target: 'zilliz',
        target_path: targetPath,
      })
      refGen.make_groups()
      await refGen.write_refs()

      const filePath = path.join(
        targetPath,
        'v2',
        'control-plane',
        'cloud-access-control-operations-v2',
        fileName,
      )
      assert.equal(fs.existsSync(filePath), true, `${lang}: List Member Roles page`)
      const specs = JSON.parse(fs.readFileSync(filePath, 'utf8').match(/^export const specs = (.+)$/m)[1])
      const data = specs.responses['200'].content['application/json'].schema.properties.data
      const paramNames = specs.parameters.map(param => param.name)

      assert.deepEqual(paramNames.includes('includeInherited'), lang !== 'zh-CN', `${lang}: includeInherited visibility`)
      assert.equal('orgRolesFromGroups' in data.properties, lang !== 'zh-CN', `${lang}: orgRolesFromGroups visibility`)
      assert.equal('projectRolesFromGroups' in data.properties, lang !== 'zh-CN', `${lang}: projectRolesFromGroups visibility`)
      assert.equal('orgRoles' in data.properties, true, `${lang}: orgRoles remains`)
      if (lang === 'zh-CN') {
        assert.deepEqual(data.required, ['orgRoles'])
      } else {
        assert.deepEqual(data.required, ['orgRoles', 'orgRolesFromGroups'])
      }
    })
  }
}

async function testCmekGroupProducesNoChineseOutput() {
  const spec = readJson(path.join(OPENAPI_DIR, '41-customer-managed-encryption-keys-v2.json'))
  for (const [lang, expectedCount] of [['en-US', 7], ['ja-JP', 7], ['zh-CN', 0]]) {
    await withTempDir(async targetPath => {
      const refGen = new RefGen({
        specifications: spec,
        lang,
        target: 'zilliz',
        target_path: targetPath,
      })
      refGen.make_groups()
      await refGen.write_refs()

      const files = []
      const visit = directory => {
        for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
          const entryPath = path.join(directory, entry.name)
          if (entry.isDirectory()) visit(entryPath)
          else files.push(path.relative(targetPath, entryPath))
        }
      }
      visit(targetPath)
      const cmekFiles = files.filter(file => file.includes('customer-managed-encryption-key-operations-v2'))

      assert.equal(cmekFiles.length, expectedCount, `${lang}: CMEK output file count`)
    })
  }
}

function validSpec() {
  return {
    openapi: '3.0.1',
    info: { title: 'test', version: '1.0.0' },
    tags: [{ name: 'Project Operations (V2)' }],
    paths: {
      '/v2/projects': {
        get: {
          summary: 'List Projects',
          tags: ['Project Operations (V2)'],
          responses: { 200: { description: 'ok' } },
        },
      },
    },
  }
}

function testMalformedI18nIsRejectedWithJsonPath() {
  const cases = [
    {
      label: 'locale outside the locale map',
      mutate: spec => { spec.paths['/v2/projects'].get.responses[200]['x-i18n'] = { description: '返回项目列表。' } },
      expected: /\$\["paths"\]\["\/v2\/projects"\]\["get"\]\["responses"\]\["200"\]\["x-i18n"\]\["description"\]/,
    },
    {
      label: 'locale string instead of localized fields',
      mutate: spec => { spec.tags[0]['x-i18n'] = { 'zh-CN': '项目操作' } },
      expected: /\$\["tags"\]\[0\]\["x-i18n"\]\["zh-CN"\]/,
    },
    {
      label: 'misspelled localized field',
      mutate: spec => { spec.paths['/v2/projects'].get['x-i18n'] = { 'zh-CN': { descripiton: '返回项目列表。' } } },
      expected: /\$\["paths"\]\["\/v2\/projects"\]\["get"\]\["x-i18n"\]\["zh-CN"\]\["descripiton"\]/,
    },
  ]

  for (const testCase of cases) {
    const spec = validSpec()
    testCase.mutate(spec)
    assert.throws(() => new RefGen({
      specifications: spec,
      lang: 'en-US',
      target: 'zilliz',
      target_path: '/tmp/refgen-invalid-i18n',
    }), testCase.expected, testCase.label)
  }
}

function testAllRestSegmentsUseCanonicalI18nShape() {
  const segmentFiles = fs.readdirSync(OPENAPI_DIR).filter(name => name.endsWith('.json')).sort()
  assert.equal(segmentFiles.length, 41)
  for (const fileName of segmentFiles) {
    const spec = readJson(path.join(OPENAPI_DIR, fileName))
    assert.doesNotThrow(() => new RefGen({
      specifications: spec,
      lang: 'en-US',
      target: 'zilliz',
      target_path: '/tmp/refgen-valid-i18n',
    }), fileName)
  }
}

function testPrivateEndpointMetadataIsComplete() {
  const descriptions = readJson(path.join(__dirname, 'meta', 'descriptions.json'))
  const planeConfig = readJson(path.join(__dirname, 'meta', 'plane-config.json'))
  const titles = readJson(path.join(__dirname, 'meta', 'titles.json'))

  assert.ok(descriptions.some(entry => entry.name === 'private-endpoint-operations-v2'))
  assert.ok(planeConfig.controlPlaneKeywords.zilliz.includes('private-endpoint'))
  assert.ok(planeConfig.controlPlaneKeywords.zilliz.includes('privateEndpoint'))
  assert.equal(titles['列出 Private Endpoint 服务'], 'list-private-endpoint-services')
  assert.equal(titles['添加 Private Endpoint 白名单条目'], 'add-private-endpoint-whitelist-entry')
}

function testAllRestSegmentsUseUniquePageRoutes() {
  for (const target of ['zilliz', 'milvus']) {
    for (const fileName of fs.readdirSync(OPENAPI_DIR).filter(name => name.endsWith('.json')).sort()) {
      const spec = readJson(path.join(OPENAPI_DIR, fileName))
      const generator = new RefGen({specifications: spec, lang: 'en-US', target, target_path: '/tmp/refgen-unique-routes'})
      const routes = new Map()
      for (const [endpoint, pathItem] of Object.entries(spec.paths || {})) {
        for (const [method, operation] of Object.entries(pathItem || {})) {
          if (!['get', 'put', 'post', 'delete', 'patch', 'options', 'head', 'trace'].includes(method.toLowerCase())) continue
          if (operation['x-include-target'] && !operation['x-include-target'].includes(target)) continue
          const suffix = target === 'zilliz' && operation.tags?.[0]?.includes('(V2)') ? '-v2' : ''
          const route = `/restful/${generator.get_slug(operation.summary, target)}${suffix}`
          assert.ok(!routes.has(route), `${target}/${fileName}: ${route} conflicts for ${routes.get(route)} and ${method.toUpperCase()} ${endpoint}`)
          routes.set(route, `${method.toUpperCase()} ${endpoint}`)
        }
      }
    }
  }
}

async function run() {
  await testOperationWithIncludeLangExcludesEnUsOutput()
  await testGlobalClustersGenerateUnderControlPlane()
  await testSidebarCustomPropsUsesBlockYaml()
  testGroupDescriptionUsesLocalizedMetadata()
  testChineseSidebarInventoryExceptionsAreExplicit()
  await testLanguageScopedFieldsAreOmittedFromChinesePages()
  await testCmekGroupProducesNoChineseOutput()
  testMalformedI18nIsRejectedWithJsonPath()
  testAllRestSegmentsUseCanonicalI18nShape()
  testPrivateEndpointMetadataIsComplete()
  testAllRestSegmentsUseUniquePageRoutes()
  console.log('apifox refGen lang filter tests passed')
}

run()
