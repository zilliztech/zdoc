import type { CloudManual, CloudPageConfig, PublishPathChangeWarning } from './types.ts'

function jaJpTranslationPath(manual: CloudManual, publishPath: string): string {
  const normalized = publishPath.replace(/^\/+|\/+$/g, '')
  if (manual === 'guides-byoc') {
    return `i18n/ja-JP/docusaurus-plugin-content-docs-byoc/current/${normalized}.md`
  }
  return `i18n/ja-JP/docusaurus-plugin-content-docs/current/${normalized}.md`
}

/**
 * Detect when an existing page's `publish[].path` changes for a manual.
 * Changing `publish[].path` leaves flat URLs (`/docs/<page-id>`) intact
 * but shifts `content/en/{guides,byoc}/<path>.md`, breaking ja-JP relative
 * path bindings and triggering full Japanese retranslation.
 */
export function detectPublishPathChanges(
  baseConfig: CloudPageConfig,
  headConfig: CloudPageConfig,
): PublishPathChangeWarning[] {
  const baseByManual = new Map<CloudManual, string>()
  for (const target of baseConfig.publish) {
    baseByManual.set(target.manual, target.path)
  }

  const warnings: PublishPathChangeWarning[] = []
  for (const target of headConfig.publish) {
    const previousPath = baseByManual.get(target.manual)
    if (previousPath !== undefined && previousPath !== target.path) {
      const previousJaPath = jaJpTranslationPath(target.manual, previousPath)
      const currentJaPath = jaJpTranslationPath(target.manual, target.path)
      warnings.push({
        code: 'PUBLISH_PATH_CHANGED',
        manual: target.manual,
        previousPath,
        currentPath: target.path,
        jaJpImpact: {
          previousJaPath,
          currentJaPath,
        },
        message: `publish[].path for manual "${target.manual}" changed from "${previousPath}" to "${target.path}"; ja-JP translation path shifts from "${previousJaPath}" to "${currentJaPath}" and risks full retranslation`,
      })
    }
  }
  return warnings
}
