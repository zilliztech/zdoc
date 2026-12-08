import { createRequire } from 'node:module'
import { addLegacyCloudAnchors, aliasChannelHeadings } from '../../shared-docs/adapters/channel-heading-aliases.ts'
import type { CloudCompileAdapters, CloudPreprocessAdapter } from '../core/types.ts'
import { cloudMdxAdapter } from './mdx.ts'

const require = createRequire(import.meta.url)
const { filterCodeVariants } = require('../../lark/codeVariantFilter.js') as {
  filterCodeVariants: (content: string, targets: string) => string
}

export { addLegacyCloudAnchors, aliasChannelHeadings, filterCodeVariants }

export function createCloudCompileAdapters(preprocessAdapter: CloudPreprocessAdapter): CloudCompileAdapters {
  return {
    preprocessAdapter,
    mdxAdapter: cloudMdxAdapter,
    filterCodeVariants,
    addLegacyCloudAnchors,
    aliasChannelHeadings,
  }
}
