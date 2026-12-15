import {deepFreeze} from '../immutable.ts';
import {referenceKinds, referenceNavigation} from '../generated/referencePresentation.ts';
import {SiteProfileSchema} from '../schema.ts';

export const zhCNProfile = deepFreeze(SiteProfileSchema.parse({
  id: 'zh-CN',
  language: 'zh-Hans',
  title: 'Zilliz Cloud 开发指南',
  url: 'https://docs.zilliz.com.cn',
  baseUrl: '/',
  outputDir: 'build/zh-CN',
  localization: {
    defaultLocale: 'zh-CN',
    translationRoot: 'i18n',
    locales: [{id: 'zh-CN', htmlLang: 'zh-Hans', source: 'canonical'}],
  },
  content: [
    {id: 'default', sourcePath: 'content/zh-CN/guides', routeBasePath: 'docs', sidebarPath: 'packages/site-config/src/sidebars/zh-CN/guides.ts', exclude: ['tutorials/get-started/release-notes/release-notes.md']},
    {id: 'byoc', sourcePath: 'content/zh-CN/byoc', routeBasePath: 'docs/byoc', sidebarPath: 'packages/site-config/src/sidebars/zh-CN/byoc.ts'},
    {id: 'onpremise', sourcePath: 'content/zh-CN/onpremise', routeBasePath: 'on-premise', sidebarPath: 'packages/site-config/src/sidebars/zh-CN/onpremise.ts', currentVersionPath: 'v2.4.11'},
    {id: 'reference', sourcePath: 'content/zh-CN/reference', routeBasePath: 'reference', sidebarPath: 'packages/site-config/src/sidebars/zh-CN/reference.ts'},
  ],
  manuals: [],
  staticRoots: ['apps/docs/static/shared', 'apps/docs/static/zh-CN'],
  features: {
    chat: true,
    askAi: true,
    feedback: true,
    cloudSelector: false,
    byoc: true,
    onpremise: true,
    agents: false,
    referenceKinds: [...referenceKinds],
  },
  navigation: {
    items: [],
    secondaryItems: [
      {label: 'Cloud 开发指南', href: '/docs/quick-start', prefix: '/docs', icon: 'cloud'},
      {label: 'BYOC 开发指南', href: '/docs/byoc/quick-start', prefix: '/docs/byoc', icon: 'server'},
      {
        label: 'API 与 SDK',
        prefix: '/reference',
        icon: 'code',
        items: referenceNavigation['zh-CN'].dropdown,
      },
      {
        label: 'Terraform 与 CLI',
        prefix: '/reference',
        icon: 'terminal',
        items: referenceNavigation['zh-CN'].ops,
      },
      {label: '版本说明书', href: '/docs/changelogs', prefix: '/docs/changelogs', icon: 'tag'},
    ],
  },
  markdown: {remarkPlugins: ['math', 'math-brace-fix', 'doc-links'], rehypePlugins: ['katex', 'wrap-tables', 'emoji-marks']},
  publicationAdapters: ['zh-CN.markdown-normalizer', 'zh-CN.rest-replacements', 'zh-CN.code-locale-guard', 'zh-CN.aliyun-oss'],
  integrations: {
    searchProvider: 'local',
    chatProvider: 'inkeep',
    // Chinese serves from its own CMS instance; language comes from the
    // hostname, not a locale parameter.
    cloudData: {cmsBaseUrl: 'https://cms-cn.zilliz.cc'},
    // Legacy zdoc_cn container (cn v3.0.0 docusaurus.config.js).
    gtmContainerId: 'GTM-MBBL6Z9Q',
    restApi: {
      planeConfig: {
        dataPlaneKeywords: {
          zilliz: [
            'cluster-role-operations-v2', 'cluster-user-operations-v2',
            '/v2/vectordb/roles', '/v2/vectordb/users',
          ],
          milvus: [],
        },
        controlPlaneKeywords: {
          zilliz: [
            'cloud', 'cluster', 'import', 'pipeline', 'backup', 'restore',
            'invoices', 'usage', 'metrics', 'extract', 'volume', 'project',
            'on-demand', 'region', 'migration', 'job', 'spark', 'alert',
            'etl', 'stage', 'storage-integration', 'storageIntegrations',
            '/v2/roles', '/v2/members', '/v2/groups', '/v2/api-keys',
            // UI classification matches the lowercased operation path
            // (/v2/customerManagedEncryptionKeys...), not the page slug — the
            // slug-form keyword lives in docs-tooling meta/plane-config.json
            // (#2133); without the path-form entry the six CMEK pages render
            // the data-plane endpoint block and db_admin token (CD-69/70).
            'customermanagedencryptionkeys',
          ],
          milvus: [],
        },
      },
    },
  },
  redirects: {rules: [
    // nginx 301s (deploy/zh-CN/nginx.conf) cover full page loads; these rules
    // also feed the client-side redirect map (apps/docs/plugins/spa-redirect-map)
    // that the 404 page consults, so in-app SPA clicks to retired paths
    // redirect too. A rule may only target a route the site serves.
    {from: '/docs/migrate-from-pinecone', to: '/docs/migrate-from-qdrant'},
    {from: '/docs/metrics-and-alerts', to: '/docs/metrics-alerts-reference'},
    {from: '/docs/setup-a-private-link', to: '/docs/setup-a-private-link-aws'},
    {from: '/docs/on-zilliz-cloud-console', to: '/docs/quick-start'},
    // audit-logs links the guides-only cost page with a relative link; the
    // byoc copy must reach it through the guides route (see en site rules).
    {from: '/docs/byoc/audit-log-cost', to: '/docs/audit-log-cost'},
    {from: '/docs/data-import', to: '/docs/data-import-zero-to-hero'},
  ]},
  robots: {index: true},
}));
