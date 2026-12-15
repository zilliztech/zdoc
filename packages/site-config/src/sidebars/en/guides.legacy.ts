import type {SidebarsConfig} from '@docusaurus/plugin-content-docs';
import {buildEnglishGuidesSidebars} from './guides-layout.ts';

// Compatibility shim for tooling that still imports the former root loader.
// eslint-disable-next-line @typescript-eslint/no-var-requires
const generated = require('../../../../../generated/en/sidebars/guides.sidebar');

function loadOptionalReleasesSidebar(): readonly (string | Record<string, unknown>)[] | undefined {
  const modulePath = '../../../../../generated/en/sidebars/releases.sidebar';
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
    throw new Error(`[en guides] ${modulePath} must export an array`);
  }
  return resolved as readonly (string | Record<string, unknown>)[];
}

const sidebars: SidebarsConfig = buildEnglishGuidesSidebars(
  generated.default ?? generated,
  loadOptionalReleasesSidebar(),
);

export default sidebars;
