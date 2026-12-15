import { parseProductNames } from '../../shared-docs/core/product-names/rules.ts'
import type { ProductNameRules } from '../../shared-docs/core/product-names/types.ts'
import { parseVariables } from '../../shared-docs/core/variables.ts'
import { ConfigValidation, isRepositoryPath, parseYaml } from '../../shared-docs/core/yaml.ts'
import { detectPublishPathChanges } from './path-change-guard.ts'
import type {
  CloudDisplayedSidebar,
  CloudDocsError,
  CloudManual,
  CloudPageConfig,
  CloudPublishTarget,
  DiagnosticContext,
  PageMetadata,
  Variables,
} from './types.ts'
import { cloudError } from './types.ts'

export { detectPublishPathChanges }

export const CLOUD_PAGE_ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
export const CLOUD_RESERVED_PAGE_IDS = new Set(['active'])
export const CLOUD_MANUALS: readonly CloudManual[] = ['guides', 'guides-byoc']
export const CLOUD_DISPLAYED_SIDEBARS: readonly CloudDisplayedSidebar[] = ['default', 'releasesSidebar']

const FORBIDDEN_TOP_LEVEL_FIELDS: Readonly<Record<string, string>> = {
  source: 'Field "source" is forbidden in cloud-docs page.yaml; content is authored directly in source.md',
  transforms: 'Field "transforms" is forbidden in cloud-docs page.yaml; author SaaS/BYOC differences directly in source.md',
  feishu_record_id: 'Legacy field "feishu_record_id" is forbidden in cloud-docs page.yaml; page identity binds to page_id',
  owner: 'Field "owner" is forbidden in cloud-docs page.yaml; ownership is managed via CODEOWNERS',
  slug: 'Field "slug" is forbidden in cloud-docs page.yaml; directory name <page-id> is the flat URL slug',
}

const METADATA_ALLOWED_KEYS = [
  'title',
  'description',
  'beta',
  'added_since',
  'last_modified',
  'deprecate_since',
  'notebook',
  'type',
  'token',
  'sidebar_position',
  'keywords',
  'displayed_sidebar',
] as const

const ROOT_ALLOWED_KEYS = ['schema_version', 'publish', 'metadata', 'legacy_feishu']

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export function validateCloudPageId(
  pageId: string,
  context: DiagnosticContext = {},
): { pageId: string } | { errors: CloudDocsError[] } {
  if (typeof pageId !== 'string' || !pageId.length) {
    return {
      errors: [cloudError('CONFIG_PAGE_ID_INVALID', 'Page ID must be a nonempty string', context, 1)],
    }
  }
  if (pageId === '.' || pageId === '..' || /[\\/\0\r\n]/.test(pageId)) {
    return {
      errors: [
        cloudError(
          'CONFIG_PAGE_ID_INVALID',
          `Invalid page ID "${pageId}": path separators and traversal segments are forbidden`,
          context,
          1,
        ),
      ],
    }
  }
  if (CLOUD_RESERVED_PAGE_IDS.has(pageId)) {
    return {
      errors: [
        cloudError(
          'CONFIG_PAGE_ID_INVALID',
          `Page ID "${pageId}" is reserved and cannot be used`,
          context,
          1,
        ),
      ],
    }
  }
  if (!CLOUD_PAGE_ID_PATTERN.test(pageId)) {
    return {
      errors: [
        cloudError(
          'CONFIG_PAGE_ID_INVALID',
          `Invalid page ID "${pageId}": must match lowercase hyphenated slug /^[a-z0-9]+(?:-[a-z0-9]+)*$/`,
          context,
          1,
        ),
      ],
    }
  }
  return { pageId }
}

export interface CloudPageConfigContext extends DiagnosticContext {
  betaValues: readonly string[]
  manuals?: readonly string[]
}

export function parseCloudPageConfig(
  pageId: string,
  text: string,
  context: CloudPageConfigContext,
): { config: CloudPageConfig } | { errors: CloudDocsError[] } {
  const location: DiagnosticContext = {
    file: context.file ?? `cloud-docs/guides/pages/${pageId}/page.yaml`,
    page: context.page ?? pageId,
    channel: context.channel ?? 'both',
  }
  const idResult = validateCloudPageId(pageId, location)
  const idErrors = 'errors' in idResult ? idResult.errors : []

  const parsed = parseYaml(text, 'CONFIG_SYNTAX_INVALID', location)
  if ('errors' in parsed) {
    return { errors: [...idErrors, ...parsed.errors] }
  }

  const check = new ConfigValidation(parsed.document, location, 'CONFIG_FIELD_UNKNOWN', 'CONFIG_FIELD_MISSING')
  check.errors.push(...idErrors)
  const value = parsed.document.value

  if (!isPlainRecord(value)) {
    check.error([], 'page.yaml must be a YAML mapping', 'CONFIG_FIELD_INVALID')
    return { errors: check.errors }
  }

  const allowedRoot = [...ROOT_ALLOWED_KEYS]
  for (const [field, message] of Object.entries(FORBIDDEN_TOP_LEVEL_FIELDS)) {
    if (Object.hasOwn(value, field)) {
      check.error([field, '$key'], message, 'CONFIG_FIELD_INVALID')
      allowedRoot.push(field)
    }
  }

  const allowedManuals = context.manuals ?? CLOUD_MANUALS

  if (check.object(value, [], allowedRoot, ['schema_version', 'publish'])) {
    if (Object.hasOwn(value, 'schema_version') && value.schema_version !== 1) {
      check.error(['schema_version'], 'Unsupported schema_version; expected 1', 'CONFIG_FIELD_INVALID')
    }

    if (Object.hasOwn(value, 'publish')) {
      if (!Array.isArray(value.publish) || value.publish.length === 0) {
        check.error(['publish'], 'publish must be a nonempty list', 'CONFIG_FIELD_INVALID')
      } else {
        const seenManuals = new Set<string>()
        value.publish.forEach((target: unknown, index: number) => {
          const itemPath = ['publish', index]
          if (!check.object(target, itemPath, ['manual', 'path'], ['manual', 'path'])) return
          if (Object.hasOwn(target, 'manual') && check.string(target.manual, [...itemPath, 'manual'])) {
            if (!allowedManuals.includes(target.manual) || !CLOUD_MANUALS.includes(target.manual as CloudManual)) {
              check.error([...itemPath, 'manual'], `Unknown manual: ${target.manual}`, 'CONFIG_MANUAL_UNKNOWN')
            } else if (seenManuals.has(target.manual)) {
              check.error([...itemPath, 'manual'], `Duplicate manual in publish: ${target.manual}`, 'CONFIG_FIELD_INVALID')
            } else {
              seenManuals.add(target.manual)
            }
          }
          if (Object.hasOwn(target, 'path') && check.string(target.path, [...itemPath, 'path'])) {
            if (!isRepositoryPath(target.path)) {
              check.error(
                [...itemPath, 'path'],
                'Publish path must be relative to the manual, without traversal',
                'CONFIG_FIELD_INVALID',
              )
            } else if (/\.mdx?$/i.test(target.path)) {
              check.error(
                [...itemPath, 'path'],
                'Publish path must not include a .md or .mdx extension',
                'CONFIG_FIELD_INVALID',
              )
            }
          }
        })
      }
    }

    if (Object.hasOwn(value, 'metadata')) {
      if (check.object(value.metadata, ['metadata'], [...METADATA_ALLOWED_KEYS])) {
        const metadata = value.metadata
        for (const key of ['title', 'description', 'added_since', 'last_modified', 'type', 'token'] as const) {
          if (Object.hasOwn(metadata, key)) {
            check.string(metadata[key], ['metadata', key])
          }
        }
        if (Object.hasOwn(metadata, 'deprecate_since') && metadata.deprecate_since !== false) {
          check.string(metadata.deprecate_since, ['metadata', 'deprecate_since'])
        }
        if (Object.hasOwn(metadata, 'notebook') && typeof metadata.notebook !== 'boolean') {
          check.error(['metadata', 'notebook'], 'notebook must be a boolean', 'CONFIG_FIELD_INVALID')
        }
        if (
          Object.hasOwn(metadata, 'sidebar_position') &&
          (typeof metadata.sidebar_position !== 'number' || !Number.isInteger(metadata.sidebar_position))
        ) {
          check.error(['metadata', 'sidebar_position'], 'sidebar_position must be an integer', 'CONFIG_FIELD_INVALID')
        }
        if (
          Object.hasOwn(metadata, 'keywords') &&
          (!Array.isArray(metadata.keywords) ||
            !metadata.keywords.length ||
            metadata.keywords.some((item: unknown) => typeof item !== 'string' || !item.trim()))
        ) {
          check.error(['metadata', 'keywords'], 'keywords must be a nonempty list of nonempty strings', 'CONFIG_FIELD_INVALID')
        }
        if (Object.hasOwn(metadata, 'displayed_sidebar')) {
          if (
            typeof metadata.displayed_sidebar !== 'string' ||
            !CLOUD_DISPLAYED_SIDEBARS.includes(metadata.displayed_sidebar as CloudDisplayedSidebar)
          ) {
            check.error(
              ['metadata', 'displayed_sidebar'],
              `displayed_sidebar must be one of: ${CLOUD_DISPLAYED_SIDEBARS.join(', ')}`,
              'CONFIG_FIELD_INVALID',
            )
          }
        }
        if (Object.hasOwn(metadata, 'beta')) {
          const beta = metadata.beta === false ? 'FALSE' : metadata.beta
          const untagged = beta === 'FALSE' || beta === 'false'
          if (typeof beta !== 'string' || beta === 'BYOC' || (!untagged && !context.betaValues.includes(beta))) {
            check.error(
              ['metadata', 'beta'],
              'beta must be FALSE or a supported heading tag other than BYOC',
              'CONFIG_BETA_INVALID',
            )
          } else {
            metadata.beta = beta
          }
        }
      }
    }

    if (Object.hasOwn(value, 'legacy_feishu')) {
      if (check.object(value.legacy_feishu, ['legacy_feishu'], ['doc_token', 'migrated_from_dev_sha'], ['doc_token'])) {
        const legacy = value.legacy_feishu
        if (Object.hasOwn(legacy, 'doc_token')) {
          check.string(legacy.doc_token, ['legacy_feishu', 'doc_token'])
        }
        if (Object.hasOwn(legacy, 'migrated_from_dev_sha')) {
          check.string(legacy.migrated_from_dev_sha, ['legacy_feishu', 'migrated_from_dev_sha'])
        }
      }
    }
  }

  if (check.errors.length) {
    return { errors: check.errors }
  }

  const normalizedConfig: CloudPageConfig = {
    schema_version: 1,
    publish: (value.publish as CloudPublishTarget[]).map(target => ({
      manual: target.manual,
      path: target.path,
    })),
    ...(Object.hasOwn(value, 'metadata') ? { metadata: value.metadata as PageMetadata } : {}),
    ...(Object.hasOwn(value, 'legacy_feishu')
      ? { legacy_feishu: value.legacy_feishu as CloudPageConfig['legacy_feishu'] }
      : {}),
  }

  return { config: normalizedConfig }
}

export function parseCloudVariables(
  text: string,
  context: DiagnosticContext = {},
): { variables: Variables } | { errors: CloudDocsError[] } {
  return parseVariables(text, { file: 'config/guides/en/Variables.json', ...context })
}

export function parseCloudProductNames(
  text: string,
  context: DiagnosticContext = {},
): { rules: ProductNameRules } | { errors: CloudDocsError[] } {
  return parseProductNames(text, { file: 'config/guides/en/product-names.yaml', ...context })
}
