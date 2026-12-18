import {resolveBootstrapSite} from '../packages/site-config/src/resolve';

interface TargetConfig {
    outputDir: string;
    contentRoot?: string;
    imageDir: string;
    sidebarPath?: string;
    overridePath?: string;
    preserveOutput?: boolean;
}

interface Targets { [key: string]: TargetConfig | { [key: string]: TargetConfig } }

interface Manual {
    root: string;
    base: string;
    sourceType: 'wiki' | 'drive' | 'onePager';
    version?: string;
    displayedSidebar: string;
    docSourceDir: string;
    fallbackSourceDir?: string;
    targets: Targets;
    sidebarPath?: string;
    overridePath?: string;
    contentRoot?: string;
}

const site = resolveBootstrapSite(undefined);

// guides ========================

const guidesStage = `tmp/docs-tooling/${site}/guides`;
const guidesByocStage = `tmp/docs-tooling/${site}/guides-byoc`;

const guides: Manual = {
    root: site === 'zh-CN' ? 'XyeFwdx6kiK9A6kq3yIcLNdEnDd' : 'Tg6mwbRGDitPQ3kLUQzc44I7nth',
    base: site === 'zh-CN' ? 'I6YUb1M0JajHrqsJGcLcZNh7neP:*' : 'Ac7xbs2k1ad7bjsCXr0ccHe9nMh:*',
    sourceType: 'wiki',
    displayedSidebar: 'default',
    docSourceDir: site === 'zh-CN' ? './packages/docs-tooling/src/lark/meta/sources/guides-zh-CN' : './packages/docs-tooling/src/lark/meta/sources/guides',
    sidebarPath: `./${guidesStage}/generated/${site}/sidebars/guides.sidebar.js`,
    overridePath: `./sidebar-overrides/${site}/guides.json`,
    contentRoot: `${guidesStage}/content/${site}/guides`,
    targets: {
        zilliz: {
            saas: {
                outputDir: `${guidesStage}/content/${site}/guides/tutorials`,
                contentRoot: `${guidesStage}/content/${site}/guides`,
                imageDir: 'static/img',
            },
            paas: {
                outputDir: `${guidesByocStage}/content/${site}/byoc/tutorials`,
                contentRoot: `${guidesByocStage}/content/${site}/byoc`,
                imageDir: 'static/img',
                sidebarPath: `./${guidesByocStage}/generated/${site}/sidebars/guides-byoc.sidebar.js`,
                overridePath: `./sidebar-overrides/${site}/guides-byoc.json`,
            },
        },
    },
}

// sdk: python =============================

const python: Manual = {
    root: 'PTJzfzI0ulKGjwdUsxQcFxfJn6b',
    base: 'D1VabelmAansLwsNTvLc2Wxxn1g',
    sourceType: 'drive',
    version: 'v2.4.x',
    displayedSidebar: 'pythonSidebar',
    docSourceDir: './packages/docs-tooling/src/lark/meta/sources/python/v2.4.x',
    targets: {
        zilliz: {
            outputDir: `content/${site}/reference/api/python/python`,
            imageDir: 'static/img',
        },
    },
}

const pymilvus25: Manual = {
    root: 'Z1SFf89zYlGHXvdo6dxcR6gXntc',
    base: 'B8X9bJjJta2q4NskclYcxT7lngG',
    sourceType: 'drive',
    version: 'v2.5.x',
    displayedSidebar: 'pythonSidebar',
    docSourceDir: './packages/docs-tooling/src/lark/meta/sources/python/v2.5.x',
    fallbackSourceDir: './packages/docs-tooling/src/lark/meta/sources/python/v2.4.x',
    targets: {
        zilliz: {
            outputDir: `content/${site}/reference/api/python/python`,
            imageDir: 'static/img',
        },
    },
}

const pymilvus26: Manual = {
    root: 'IaWgf4osAlpdwqdVIclct97wnCg',
    base: 'J3Qzbv7AWazzivsv7vqcqlGCnFc',
    sourceType: 'drive',
    version: 'v2.6.x',
    displayedSidebar: 'pythonSidebar',
    docSourceDir: './packages/docs-tooling/src/lark/meta/sources/python/v2.6.x',
    fallbackSourceDir: './packages/docs-tooling/src/lark/meta/sources/python/v2.5.x',
    sidebarPath: `generated/${site}/sidebars/python.sidebar.js`,
    overridePath: `sidebar-overrides/${site}/python.json`,
    contentRoot: `content/${site}/reference`,
    targets: {
        zilliz: {
            outputDir: `content/${site}/reference/api/python/python`,
            imageDir: 'static/img',
        },
    },
}

const pymilvus30: Manual = {
    root: 'UxyTfjS3wl0TF8dn9tZcRT39nUe',
    base: 'Hk05b5eI6aXXSSsd6j9cqwwMn5a',
    sourceType: 'drive',
    version: 'v3.0.x',
    displayedSidebar: 'pythonSidebar',
    docSourceDir: './packages/docs-tooling/src/lark/meta/sources/python/v3.0.x',
    fallbackSourceDir: './packages/docs-tooling/src/lark/meta/sources/python/v2.6.x',
    sidebarPath: `generated/${site}/sidebars/python.sidebar.js`,
    overridePath: `sidebar-overrides/${site}/python.json`,
    contentRoot: `content/${site}/reference`,
    targets: {
        zilliz: {
            outputDir: `content/${site}/reference/api/python/python`,
            imageDir: 'static/img',
        },
    },
}

export default {
    guides,
    python,
    pymilvus25,
    pymilvus26,
    pymilvus30,
}
