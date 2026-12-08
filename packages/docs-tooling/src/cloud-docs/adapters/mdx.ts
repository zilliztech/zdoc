import { validateFrontmatter } from '../../mdx/index.ts'
import { toMdx } from '../../shared-docs/adapters/mdx.ts'
import type { AdaptedPage } from '../../shared-docs/core/site/types.ts'
import type { CloudMdxAdapter, DiagnosticContext, SharedDocsError } from '../core/types.ts'

export const cloudMdxAdapter: CloudMdxAdapter = {
  async toMdx(
    adapted: AdaptedPage,
    context: DiagnosticContext,
    options: { preserveFrontMatter?: boolean } = { preserveFrontMatter: true },
  ): Promise<{ mdx: string } | { errors: SharedDocsError[] }> {
    try {
      validateFrontmatter(adapted.markdown, context.file)
    } catch (error) {
      return {
        errors: [
          {
            ...context,
            code: 'ADAPT_MDX_INVALID',
            message: error instanceof Error ? error.message : String(error),
            line: 1,
          },
        ],
      }
    }

    return toMdx(adapted, context, { preserveFrontMatter: options.preserveFrontMatter ?? true })
  },
}
