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

export default {
    guides,
}
