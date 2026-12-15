import type {SidebarsConfig} from '@docusaurus/plugin-content-docs';
import {buildChineseGuidesSidebars} from './guides-layout.ts';

// eslint-disable-next-line @typescript-eslint/no-var-requires
const generated = require('../../../../../generated/zh-CN/sidebars/guides.sidebar');
// eslint-disable-next-line @typescript-eslint/no-var-requires
const generatedTools = require('../../../../../generated/zh-CN/sidebars/tools.sidebar');

function loadOptionalReleasesSidebar(): readonly (string | Record<string, unknown>)[] | undefined {
  const modulePath = '../../../../../generated/zh-CN/sidebars/releases.sidebar';
  let resolvedPath: string;
  try {
    resolvedPath = require.resolve(modulePath);
  } catch (error) {
    if ((error as {code?: string})?.code === 'MODULE_NOT_FOUND') {
      return undefined;
    }
    throw error;
  }
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const loaded = require(resolvedPath);
  const resolved = loaded && typeof loaded === 'object' && !Array.isArray(loaded) && 'default' in loaded
    ? (loaded as {default: unknown}).default
    : loaded;
  if (!Array.isArray(resolved)) {
    throw new Error(`[zh-CN guides] ${modulePath} must export an array`);
  }
  return resolved as readonly (string | Record<string, unknown>)[];
}

const sidebars: SidebarsConfig = buildChineseGuidesSidebars(
  generated.default ?? generated,
  generatedTools.default ?? generatedTools,
  loadOptionalReleasesSidebar(),
);

export default sidebars;
