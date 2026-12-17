import { isRepositoryPath } from '../../shared-docs/core/yaml.ts'
import { legacyDualSharedPages } from './legacy-publish.ts'
import type { ManualId, PageConfig, PublishTarget } from './types.ts'

type PublishConfig = Pick<PageConfig, 'publish' | 'en_source'>

/** The English input manual selects the translation source, not extra output manuals. */
export function localizedPublishManuals(pageId: string, config: PublishConfig): ManualId[] {
  if (config.publish) return config.publish.map(target => target.manual)
  if (config.en_source?.shared_page === pageId && legacyDualSharedPages.has(pageId)) {
    return ['guides', 'guides-byoc']
  }
  return ['guides']
}

/** English source YAML is untyped at the filesystem and Git boundaries. */
export function englishGuidesPublish(value: unknown): PublishTarget[] {
  if (!value || typeof value !== 'object' || !('publish' in value) || !Array.isArray(value.publish)) return []
  const guides = value.publish.filter(entry => entry?.manual === 'guides')
  const path: unknown = guides[0]?.path
  if (guides.length !== 1 || typeof path !== 'string' || !path.trim() || !isRepositoryPath(path)) return []
  return [{ manual: 'guides', path }]
}

/** Resolve physical paths from current inputs only. A prior page_url identifies the receipt. */
export function resolveLocalizedPublish(
  pageId: string,
  config: PublishConfig,
  englishPublish?: readonly PublishTarget[],
): PublishTarget[] {
  if (config.publish) return config.publish
  const source = config.en_source
  if (!source) return [{ manual: 'guides', path: `tutorials/${pageId}` }]

  const englishId = source.shared_page ?? source.cloud_page
  const guides = englishPublish?.find(entry => entry.manual === 'guides')
  if (!guides?.path) {
    const kind = source.shared_page ? 'shared_page' : 'cloud_page'
    const code = 'LOCALIZED_PUBLISH_SOURCE_MISSING'
    throw Object.assign(new Error(
      `${code}: "${pageId}" cannot inherit guides from ${kind} "${englishId}". Check en_source or declare publish explicitly.`,
    ), { code })
  }

  // This page was published under product-architecture before the EN directory moved.
  const path = pageId === 'multi-tenancy' && source.shared_page === pageId
    ? 'tutorials/product-architecture/best-practices/multi-tenancy'
    : guides.path
  return localizedPublishManuals(pageId, config).map(manual => ({ manual, path }))
}
