import { FEATURE_ID, requireFeature, type FeatureCatalog } from '../../features/schema.ts'
import { parseYaml } from '../../shared-docs/core/yaml.ts'
import type {
  TocChannel,
  TocDiagnostic,
  TocDiagnosticContext,
  TocExtraSidebarEntry,
  TocExtraSidebars,
  TocGroupNode,
  TocIndexDocument,
  TocIndexSection,
  TocLinkNode,
  TocNode,
  TocPageNode,
  TocSectionDocument,
  TocTarget,
} from './types.ts'
import { TOC_CHANNELS, TOC_TARGETS, tocError } from './types.ts'

type KeyPath = (string | number)[]

export const TOC_PAGE_ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
export const TOC_SECTION_FILE_PATTERN = /^[a-z0-9][a-z0-9._-]*\.yaml$/

const INDEX_ROOT_ALLOWED_KEYS = new Set(['schema_version', 'sections', 'extra_sidebars'])
const INDEX_SECTION_ALLOWED_KEYS = new Set([
  'group',
  'file',
  'key',
  'targets',
  'collapsed',
  'icon',
  'index',
])
const EXTRA_SIDEBARS_ALLOWED_KEYS = new Set(['releasesSidebar'])
const EXTRA_SIDEBAR_ENTRY_ALLOWED_KEYS = new Set(['file', 'key', 'label', 'targets'])
const SECTION_ROOT_ALLOWED_KEYS = new Set(['schema_version', 'pages'])
const PAGE_NODE_ALLOWED_KEYS = new Set([
  'page', 'label', 'targets', 'status', 'channel', 'feature', 'retired_by', 'key', 'nav_only',
])
const GROUP_NODE_ALLOWED_KEYS = new Set([
  'group',
  'pages',
  'key',
  'index',
  'icon',
  'collapsed',
  'targets',
  'channel',
])
const LINK_NODE_ALLOWED_KEYS = new Set(['label', 'link', 'key', 'targets', 'channel'])

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

interface ParsedYamlDoc {
  value: unknown
  line(path: KeyPath): number
}

function checkForbiddenCommonFields(
  record: Record<string, unknown>,
  path: KeyPath,
  doc: ParsedYamlDoc,
  context: TocDiagnosticContext,
  errors: TocDiagnostic[],
): Set<string> {
  const handled = new Set<string>()
  if (Object.hasOwn(record, 'type')) {
    handled.add('type')
    errors.push(
      tocError(
        'TOC_SCHEMA_INVALID',
        'Boilerplate field "type" is forbidden in toc/ YAML; node kind is inferred from its shape (page, group, or link)',
        context,
        doc.line([...path, 'type', '$key']),
      ),
    )
  }
  if (Object.hasOwn(record, 'beta')) {
    handled.add('beta')
    errors.push(
      tocError(
        'TOC_SCHEMA_INVALID',
        'Field "beta" is forbidden in toc/ YAML; declare metadata.beta in page.yaml as the single source of truth',
        context,
        doc.line([...path, 'beta', '$key']),
      ),
    )
  }
  return handled
}

function checkUnknownKeys(
  record: Record<string, unknown>,
  allowed: ReadonlySet<string>,
  alreadyReported: ReadonlySet<string>,
  path: KeyPath,
  doc: ParsedYamlDoc,
  context: TocDiagnosticContext,
  errors: TocDiagnostic[],
): void {
  for (const key of Object.keys(record)) {
    if (allowed.has(key) || alreadyReported.has(key)) continue
    errors.push(
      tocError(
        'TOC_SCHEMA_INVALID',
        `Unknown field "${[...path, key].join('.')}"`,
        context,
        doc.line([...path, key, '$key']),
      ),
    )
  }
}

function validateNonEmptyString(
  value: unknown,
  path: KeyPath,
  doc: ParsedYamlDoc,
  context: TocDiagnosticContext,
  errors: TocDiagnostic[],
): string | undefined {
  if (typeof value !== 'string' || !value.trim()) {
    errors.push(
      tocError(
        'TOC_SCHEMA_INVALID',
        `Field "${path.join('.')}" must be a nonempty string`,
        context,
        doc.line(path),
      ),
    )
    return undefined
  }
  return value
}

export function isValidTocPageId(pageId: string): boolean {
  return TOC_PAGE_ID_PATTERN.test(pageId)
}

function validatePageIdField(
  value: unknown,
  path: KeyPath,
  doc: ParsedYamlDoc,
  context: TocDiagnosticContext,
  errors: TocDiagnostic[],
): string | undefined {
  const str = validateNonEmptyString(value, path, doc, context, errors)
  if (str === undefined) return undefined
  if (!isValidTocPageId(str)) {
    errors.push(
      tocError(
        'TOC_SCHEMA_INVALID',
        `Invalid page ID "${str}" at "${path.join('.')}"; expected lowercase hyphenated slug`,
        context,
        doc.line(path),
      ),
    )
    return undefined
  }
  return str
}

export function isSafeSectionFileName(file: string): boolean {
  if (!file || file === 'index.yaml') return false
  if (file.includes('/') || file.includes('\\') || file.includes('..')) return false
  return TOC_SECTION_FILE_PATTERN.test(file)
}

function validateSectionFileField(
  value: unknown,
  path: KeyPath,
  doc: ParsedYamlDoc,
  context: TocDiagnosticContext,
  errors: TocDiagnostic[],
): string | undefined {
  const str = validateNonEmptyString(value, path, doc, context, errors)
  if (str === undefined) return undefined
  if (str === 'index.yaml') {
    errors.push(
      tocError(
        'TOC_SCHEMA_INVALID',
        `Field "${path.join('.')}" must not reference "index.yaml"`,
        context,
        doc.line(path),
      ),
    )
    return undefined
  }
  if (!isSafeSectionFileName(str)) {
    errors.push(
      tocError(
        'TOC_SCHEMA_INVALID',
        `Invalid section file "${str}" at "${path.join('.')}"; must be a single-level "*.yaml" filename without path separators or traversal`,
        context,
        doc.line(path),
      ),
    )
    return undefined
  }
  return str
}

function validateTargetsField(
  value: unknown,
  path: KeyPath,
  doc: ParsedYamlDoc,
  context: TocDiagnosticContext,
  errors: TocDiagnostic[],
): readonly TocTarget[] | undefined {
  if (!Array.isArray(value) || value.length === 0) {
    errors.push(
      tocError(
        'TOC_SCHEMA_INVALID',
        `Field "${path.join('.')}" must be a nonempty list of "saas" and/or "paas"`,
        context,
        doc.line(path),
      ),
    )
    return undefined
  }
  const seen = new Set<TocTarget>()
  const targets: TocTarget[] = []
  value.forEach((entry, index) => {
    if (typeof entry !== 'string' || !TOC_TARGETS.includes(entry as TocTarget)) {
      errors.push(
        tocError(
          'TOC_SCHEMA_INVALID',
          `Invalid target "${String(entry)}" at "${[...path, index].join('.')}"; expected "saas" or "paas"`,
          context,
          doc.line([...path, index]),
        ),
      )
      return
    }
    const target = entry as TocTarget
    if (seen.has(target)) {
      errors.push(
        tocError(
          'TOC_SCHEMA_INVALID',
          `Duplicate target "${target}" in "${path.join('.')}"`,
          context,
          doc.line([...path, index]),
        ),
      )
      return
    }
    seen.add(target)
    targets.push(target)
  })
  return targets.length > 0 ? targets : undefined
}

function validateChannelField(
  value: unknown,
  path: KeyPath,
  doc: ParsedYamlDoc,
  context: TocDiagnosticContext,
  errors: TocDiagnostic[],
): TocChannel | undefined {
  if (typeof value !== 'string' || !TOC_CHANNELS.includes(value as TocChannel)) {
    errors.push(
      tocError(
        'TOC_SCHEMA_INVALID',
        `Invalid channel "${String(value)}" at "${path.join('.')}"; expected "current", "next", or "retire-in-next"`,
        context,
        doc.line(path),
      ),
    )
    return undefined
  }
  return value as TocChannel
}

function validateSchemaVersion(
  record: Record<string, unknown>,
  doc: ParsedYamlDoc,
  context: TocDiagnosticContext,
  errors: TocDiagnostic[],
): 1 {
  if (Object.hasOwn(record, 'schema_version') && record.schema_version !== 1) {
    errors.push(
      tocError(
        'TOC_SCHEMA_INVALID',
        `Unsupported schema_version "${String(record.schema_version)}"; expected 1`,
        context,
        doc.line(['schema_version']),
      ),
    )
  }
  return 1
}

export function parseTocIndexYaml(
  text: string,
  context: TocDiagnosticContext = {},
): { index: TocIndexDocument } | { errors: TocDiagnostic[] } {
  const location: TocDiagnosticContext = { file: context.file ?? 'index.yaml', ...context }
  const parsed = parseYaml(text, 'TOC_YAML_SYNTAX_INVALID', { file: location.file })
  if ('errors' in parsed) {
    return {
      errors: parsed.errors.map(err => tocError(err.code, err.message, location, err.line)),
    }
  }

  const doc = parsed.document
  const value = doc.value
  const errors: TocDiagnostic[] = []

  if (!isPlainRecord(value)) {
    return {
      errors: [tocError('TOC_SCHEMA_INVALID', 'index.yaml must be a YAML mapping', location, 1)],
    }
  }

  const reported = checkForbiddenCommonFields(value, [], doc, location, errors)
  checkUnknownKeys(value, INDEX_ROOT_ALLOWED_KEYS, reported, [], doc, location, errors)
  validateSchemaVersion(value, doc, location, errors)

  const seenFiles = new Set<string>()
  const sections: TocIndexSection[] = []

  if (!Object.hasOwn(value, 'sections')) {
    errors.push(tocError('TOC_SCHEMA_INVALID', 'Missing required field "sections" in index.yaml', location, 1))
  } else if (!Array.isArray(value.sections) || value.sections.length === 0) {
    errors.push(
      tocError('TOC_SCHEMA_INVALID', 'Field "sections" must be a nonempty array', location, doc.line(['sections'])),
    )
  } else {
    value.sections.forEach((rawSection, idx) => {
      const sectionPath: KeyPath = ['sections', idx]
      if (!isPlainRecord(rawSection)) {
        errors.push(
          tocError(
            'TOC_SCHEMA_INVALID',
            `Section entry at "${sectionPath.join('.')}" must be a YAML mapping`,
            location,
            doc.line(sectionPath),
          ),
        )
        return
      }
      const sectionReported = checkForbiddenCommonFields(rawSection, sectionPath, doc, location, errors)
      checkUnknownKeys(rawSection, INDEX_SECTION_ALLOWED_KEYS, sectionReported, sectionPath, doc, location, errors)

      let group: string | undefined
      if (!Object.hasOwn(rawSection, 'group')) {
        errors.push(
          tocError(
            'TOC_SCHEMA_INVALID',
            `Missing required field "${[...sectionPath, 'group'].join('.')}"`,
            location,
            doc.line(sectionPath),
          ),
        )
      } else {
        group = validateNonEmptyString(rawSection.group, [...sectionPath, 'group'], doc, location, errors)
      }

      let file: string | undefined
      if (!Object.hasOwn(rawSection, 'file')) {
        errors.push(
          tocError(
            'TOC_SCHEMA_INVALID',
            `Missing required field "${[...sectionPath, 'file'].join('.')}"`,
            location,
            doc.line(sectionPath),
          ),
        )
      } else {
        file = validateSectionFileField(rawSection.file, [...sectionPath, 'file'], doc, location, errors)
        if (file) {
          if (seenFiles.has(file)) {
            errors.push(
              tocError(
                'TOC_SCHEMA_INVALID',
                `Duplicate section file "${file}" in index.yaml`,
                location,
                doc.line([...sectionPath, 'file']),
              ),
            )
          } else {
            seenFiles.add(file)
          }
        }
      }

      const key = Object.hasOwn(rawSection, 'key')
        ? validateNonEmptyString(rawSection.key, [...sectionPath, 'key'], doc, location, errors)
        : undefined
      const targets = Object.hasOwn(rawSection, 'targets')
        ? validateTargetsField(rawSection.targets, [...sectionPath, 'targets'], doc, location, errors)
        : undefined
      let collapsed: boolean | undefined
      if (Object.hasOwn(rawSection, 'collapsed')) {
        if (typeof rawSection.collapsed !== 'boolean') {
          errors.push(
            tocError(
              'TOC_SCHEMA_INVALID',
              `Field "${[...sectionPath, 'collapsed'].join('.')}" must be a boolean`,
              location,
              doc.line([...sectionPath, 'collapsed']),
            ),
          )
        } else {
          collapsed = rawSection.collapsed
        }
      }
      const icon = Object.hasOwn(rawSection, 'icon')
        ? validateNonEmptyString(rawSection.icon, [...sectionPath, 'icon'], doc, location, errors)
        : undefined
      const index = Object.hasOwn(rawSection, 'index')
        ? validatePageIdField(rawSection.index, [...sectionPath, 'index'], doc, location, errors)
        : undefined

      if (group && file) {
        sections.push({
          group,
          file,
          ...(key !== undefined ? { key } : {}),
          ...(targets !== undefined ? { targets } : {}),
          ...(collapsed !== undefined ? { collapsed } : {}),
          ...(icon !== undefined ? { icon } : {}),
          ...(index !== undefined ? { index } : {}),
          line: doc.line(sectionPath),
        })
      }
    })
  }

  let extraSidebars: TocExtraSidebars | undefined
  if (Object.hasOwn(value, 'extra_sidebars')) {
    const rawExtra = value.extra_sidebars
    if (!isPlainRecord(rawExtra)) {
      errors.push(
        tocError(
          'TOC_SCHEMA_INVALID',
          'Field "extra_sidebars" must be a YAML mapping',
          location,
          doc.line(['extra_sidebars']),
        ),
      )
    } else {
      const extraReported = checkForbiddenCommonFields(rawExtra, ['extra_sidebars'], doc, location, errors)
      checkUnknownKeys(rawExtra, EXTRA_SIDEBARS_ALLOWED_KEYS, extraReported, ['extra_sidebars'], doc, location, errors)
      if (Object.hasOwn(rawExtra, 'releasesSidebar')) {
        const entryPath: KeyPath = ['extra_sidebars', 'releasesSidebar']
        const rawEntry = rawExtra.releasesSidebar
        if (typeof rawEntry === 'string') {
          const file = validateSectionFileField(rawEntry, entryPath, doc, location, errors)
          if (file) {
            if (seenFiles.has(file)) {
              errors.push(
                tocError(
                  'TOC_SCHEMA_INVALID',
                  `Duplicate file "${file}" in extra_sidebars.releasesSidebar (already referenced in index.yaml)`,
                  location,
                  doc.line(entryPath),
                ),
              )
            } else {
              seenFiles.add(file)
              extraSidebars = {
                releasesSidebar: {
                  file,
                  line: doc.line(entryPath),
                },
              }
            }
          }
        } else if (!isPlainRecord(rawEntry)) {
          errors.push(
            tocError(
              'TOC_SCHEMA_INVALID',
              'Field "extra_sidebars.releasesSidebar" must be a filename string or a YAML mapping',
              location,
              doc.line(entryPath),
            ),
          )
        } else {
          const entryReported = checkForbiddenCommonFields(rawEntry, entryPath, doc, location, errors)
          checkUnknownKeys(rawEntry, EXTRA_SIDEBAR_ENTRY_ALLOWED_KEYS, entryReported, entryPath, doc, location, errors)
          let file: string | undefined
          if (!Object.hasOwn(rawEntry, 'file')) {
            errors.push(
              tocError(
                'TOC_SCHEMA_INVALID',
                'Missing required field "extra_sidebars.releasesSidebar.file"',
                location,
                doc.line(entryPath),
              ),
            )
          } else {
            file = validateSectionFileField(rawEntry.file, [...entryPath, 'file'], doc, location, errors)
            if (file) {
              if (seenFiles.has(file)) {
                errors.push(
                  tocError(
                    'TOC_SCHEMA_INVALID',
                    `Duplicate file "${file}" in extra_sidebars.releasesSidebar (already referenced in index.yaml)`,
                    location,
                    doc.line([...entryPath, 'file']),
                  ),
                )
              } else {
                seenFiles.add(file)
              }
            }
          }
          const key = Object.hasOwn(rawEntry, 'key')
            ? validateNonEmptyString(rawEntry.key, [...entryPath, 'key'], doc, location, errors)
            : undefined
          const label = Object.hasOwn(rawEntry, 'label')
            ? validateNonEmptyString(rawEntry.label, [...entryPath, 'label'], doc, location, errors)
            : undefined
          const targets = Object.hasOwn(rawEntry, 'targets')
            ? validateTargetsField(rawEntry.targets, [...entryPath, 'targets'], doc, location, errors)
            : undefined
          if (file) {
            const entry: TocExtraSidebarEntry = {
              file,
              ...(key !== undefined ? { key } : {}),
              ...(label !== undefined ? { label } : {}),
              ...(targets !== undefined ? { targets } : {}),
              line: doc.line(entryPath),
            }
            extraSidebars = { releasesSidebar: entry }
          }
        }
      }
    }
  }

  if (errors.length > 0) {
    return { errors }
  }

  return {
    index: {
      schema_version: 1,
      sections,
      ...(extraSidebars !== undefined ? { extra_sidebars: extraSidebars } : {}),
    },
  }
}

function resolvePageRelease(
  node: Record<string, unknown>,
  path: KeyPath,
  doc: ParsedYamlDoc,
  context: TocDiagnosticContext,
  errors: TocDiagnostic[],
  catalog: FeatureCatalog,
): Pick<TocPageNode, 'channel' | 'status'> {
  const fields = (['channel', 'feature', 'retired_by'] as const).filter(key => Object.hasOwn(node, key))
  const field = fields[0]
  if (!field) return {}
  if (fields.length > 1 || (field !== 'channel' && node.nav_only === true)) {
    errors.push(tocError(
      'TOC_CHANNEL_AMBIGUOUS',
      'Use only one of "channel", "feature", or "retired_by". Feature bindings control the entire page and cannot be nav_only.',
      context,
      doc.line(path),
    ))
    return {}
  }
  const keyPath = [...path, field]
  const value = node[field]
  if (field === 'channel') {
    return { channel: validateChannelField(value, keyPath, doc, context, errors) }
  }
  if (typeof value !== 'string' || !FEATURE_ID.test(value) || !context.site) {
    errors.push(tocError(
      'TOC_SCHEMA_INVALID',
      `"${field}" requires a lowercase hyphenated feature ID and a TOC site`,
      context,
      doc.line(keyPath),
    ))
    return {}
  }
  try {
    const { stage } = requireFeature(catalog, value, context.site)
    if (field === 'feature') return { channel: stage }
    // Keep the retired mount for ownership, target, orphan and shortcut validation.
    return stage === 'next' ? { channel: 'retire-in-next' } : { status: 'hidden' }
  } catch (error) {
    errors.push(tocError(
      'FEATURE_UNKNOWN_ID',
      error instanceof Error ? error.message : String(error),
      context,
      doc.line(keyPath),
    ))
    return {}
  }
}

function parseTocNodeList(
  rawList: unknown,
  path: KeyPath,
  doc: ParsedYamlDoc,
  context: TocDiagnosticContext,
  errors: TocDiagnostic[],
  catalog: FeatureCatalog,
): TocNode[] {
  if (!Array.isArray(rawList)) {
    errors.push(
      tocError('TOC_SCHEMA_INVALID', `Field "${path.join('.')}" must be an array`, context, doc.line(path)),
    )
    return []
  }

  const nodes: TocNode[] = []
  rawList.forEach((rawNode, index) => {
    const nodePath: KeyPath = [...path, index]
    const line = doc.line(nodePath)

    // Shape 1 shorthand: plain page-id string
    if (typeof rawNode === 'string') {
      const page = validatePageIdField(rawNode, nodePath, doc, context, errors)
      if (page) {
        nodes.push({ kind: 'page', page, line })
      }
      return
    }

    if (!isPlainRecord(rawNode)) {
      errors.push(
        tocError(
          'TOC_SCHEMA_INVALID',
          `Node at "${nodePath.join('.')}" must be a page ID string or a YAML mapping`,
          context,
          line,
        ),
      )
      return
    }

    const reported = checkForbiddenCommonFields(rawNode, nodePath, doc, context, errors)

    const presentShapes = (['page', 'group', 'link'] as const).filter(key => Object.hasOwn(rawNode, key))
    if (presentShapes.length === 0) {
      errors.push(
        tocError(
          'TOC_SCHEMA_INVALID',
          `Node at "${nodePath.join('.')}" must specify exactly one of "page", "group", or "link"`,
          context,
          line,
        ),
      )
      return
    }
    if (presentShapes.length > 1) {
      errors.push(
        tocError(
          'TOC_SCHEMA_INVALID',
          `Node at "${nodePath.join('.')}" cannot combine multiple node shapes (${presentShapes.join(', ')})`,
          context,
          line,
        ),
      )
      return
    }

    const shape = presentShapes[0]

    if (shape === 'page') {
      checkUnknownKeys(rawNode, PAGE_NODE_ALLOWED_KEYS, reported, nodePath, doc, context, errors)
      const page = validatePageIdField(rawNode.page, [...nodePath, 'page'], doc, context, errors)
      const label = Object.hasOwn(rawNode, 'label')
        ? validateNonEmptyString(rawNode.label, [...nodePath, 'label'], doc, context, errors)
        : undefined
      const targets = Object.hasOwn(rawNode, 'targets')
        ? validateTargetsField(rawNode.targets, [...nodePath, 'targets'], doc, context, errors)
        : undefined
      let status: 'hidden' | undefined
      if (Object.hasOwn(rawNode, 'status')) {
        if (rawNode.status === 'draft') {
          errors.push(
            tocError(
              'TOC_SCHEMA_INVALID',
              `Field "${[...nodePath, 'status'].join('.')}" must not be "draft"; use "hidden" instead`,
              context,
              doc.line([...nodePath, 'status']),
            ),
          )
        } else if (rawNode.status !== 'hidden') {
          errors.push(
            tocError(
              'TOC_SCHEMA_INVALID',
              `Invalid status "${String(rawNode.status)}" at "${[...nodePath, 'status'].join('.')}"; only "hidden" is allowed`,
              context,
              doc.line([...nodePath, 'status']),
            ),
          )
        } else {
          status = 'hidden'
        }
      }
      const release = resolvePageRelease(rawNode, nodePath, doc, context, errors, catalog)
      const channel = release.channel
      status ??= release.status
      const key = Object.hasOwn(rawNode, 'key')
        ? validateNonEmptyString(rawNode.key, [...nodePath, 'key'], doc, context, errors)
        : undefined
      let navOnly: boolean | undefined
      if (Object.hasOwn(rawNode, 'nav_only')) {
        if (typeof rawNode.nav_only !== 'boolean') {
          errors.push(
            tocError(
              'TOC_SCHEMA_INVALID',
              `Field "${[...nodePath, 'nav_only'].join('.')}" must be a boolean`,
              context,
              doc.line([...nodePath, 'nav_only']),
            ),
          )
        } else {
          navOnly = rawNode.nav_only
        }
      }
      if (page) {
        const node: TocPageNode = {
          kind: 'page',
          page,
          ...(label !== undefined ? { label } : {}),
          ...(targets !== undefined ? { targets } : {}),
          ...(status !== undefined ? { status } : {}),
          ...(channel !== undefined ? { channel } : {}),
          ...(key !== undefined ? { key } : {}),
          ...(navOnly !== undefined ? { nav_only: navOnly } : {}),
          line,
        }
        nodes.push(node)
      }
      return
    }

    if (shape === 'group') {
      checkUnknownKeys(rawNode, GROUP_NODE_ALLOWED_KEYS, reported, nodePath, doc, context, errors)
      const group = validateNonEmptyString(rawNode.group, [...nodePath, 'group'], doc, context, errors)
      if (!Object.hasOwn(rawNode, 'pages')) {
        errors.push(
          tocError(
            'TOC_SCHEMA_INVALID',
            `Group node at "${nodePath.join('.')}" is missing required field "pages"`,
            context,
            line,
          ),
        )
      }
      const pages = Object.hasOwn(rawNode, 'pages')
        ? parseTocNodeList(rawNode.pages, [...nodePath, 'pages'], doc, context, errors, catalog)
        : []
      const key = Object.hasOwn(rawNode, 'key')
        ? validateNonEmptyString(rawNode.key, [...nodePath, 'key'], doc, context, errors)
        : undefined
      const indexPage = Object.hasOwn(rawNode, 'index')
        ? validatePageIdField(rawNode.index, [...nodePath, 'index'], doc, context, errors)
        : undefined
      const icon = Object.hasOwn(rawNode, 'icon')
        ? validateNonEmptyString(rawNode.icon, [...nodePath, 'icon'], doc, context, errors)
        : undefined
      let collapsed: boolean | undefined
      if (Object.hasOwn(rawNode, 'collapsed')) {
        if (typeof rawNode.collapsed !== 'boolean') {
          errors.push(
            tocError(
              'TOC_SCHEMA_INVALID',
              `Field "${[...nodePath, 'collapsed'].join('.')}" must be a boolean`,
              context,
              doc.line([...nodePath, 'collapsed']),
            ),
          )
        } else {
          collapsed = rawNode.collapsed
        }
      }
      const targets = Object.hasOwn(rawNode, 'targets')
        ? validateTargetsField(rawNode.targets, [...nodePath, 'targets'], doc, context, errors)
        : undefined
      const channel = Object.hasOwn(rawNode, 'channel')
        ? validateChannelField(rawNode.channel, [...nodePath, 'channel'], doc, context, errors)
        : undefined
      if (group) {
        const node: TocGroupNode = {
          kind: 'group',
          group,
          pages,
          ...(key !== undefined ? { key } : {}),
          ...(indexPage !== undefined ? { index: indexPage } : {}),
          ...(icon !== undefined ? { icon } : {}),
          ...(collapsed !== undefined ? { collapsed } : {}),
          ...(targets !== undefined ? { targets } : {}),
          ...(channel !== undefined ? { channel } : {}),
          line,
        }
        nodes.push(node)
      }
      return
    }

    // shape === 'link'
    checkUnknownKeys(rawNode, LINK_NODE_ALLOWED_KEYS, reported, nodePath, doc, context, errors)
    let label: string | undefined
    if (!Object.hasOwn(rawNode, 'label')) {
      errors.push(
        tocError(
          'TOC_SCHEMA_INVALID',
          `Link node at "${nodePath.join('.')}" is missing required field "label"`,
          context,
          line,
        ),
      )
    } else {
      label = validateNonEmptyString(rawNode.label, [...nodePath, 'label'], doc, context, errors)
    }
    const link = validateNonEmptyString(rawNode.link, [...nodePath, 'link'], doc, context, errors)
    const key = Object.hasOwn(rawNode, 'key')
      ? validateNonEmptyString(rawNode.key, [...nodePath, 'key'], doc, context, errors)
      : undefined
    const targets = Object.hasOwn(rawNode, 'targets')
      ? validateTargetsField(rawNode.targets, [...nodePath, 'targets'], doc, context, errors)
      : undefined
    const channel = Object.hasOwn(rawNode, 'channel')
      ? validateChannelField(rawNode.channel, [...nodePath, 'channel'], doc, context, errors)
      : undefined
    if (label && link) {
      const node: TocLinkNode = {
        kind: 'link',
        label,
        link,
        ...(key !== undefined ? { key } : {}),
        ...(targets !== undefined ? { targets } : {}),
        ...(channel !== undefined ? { channel } : {}),
        line,
      }
      nodes.push(node)
    }
  })

  return nodes
}

export function parseTocSectionYaml(
  file: string,
  text: string,
  context: TocDiagnosticContext = {},
  catalog: FeatureCatalog = new Map(),
): { section: TocSectionDocument } | { errors: TocDiagnostic[] } {
  const location: TocDiagnosticContext = { file: context.file ?? file, ...context }
  const parsed = parseYaml(text, 'TOC_YAML_SYNTAX_INVALID', { file: location.file })
  if ('errors' in parsed) {
    return {
      errors: parsed.errors.map(err => tocError(err.code, err.message, location, err.line)),
    }
  }

  const doc = parsed.document
  const value = doc.value
  const errors: TocDiagnostic[] = []

  if (!isPlainRecord(value)) {
    return {
      errors: [tocError('TOC_SCHEMA_INVALID', `${file} must be a YAML mapping`, location, 1)],
    }
  }

  const reported = checkForbiddenCommonFields(value, [], doc, location, errors)
  checkUnknownKeys(value, SECTION_ROOT_ALLOWED_KEYS, reported, [], doc, location, errors)
  validateSchemaVersion(value, doc, location, errors)

  let pages: TocNode[] = []
  if (!Object.hasOwn(value, 'pages')) {
    errors.push(tocError('TOC_SCHEMA_INVALID', `Missing required field "pages" in ${file}`, location, 1))
  } else {
    pages = parseTocNodeList(value.pages, ['pages'], doc, location, errors, catalog)
  }

  if (errors.length > 0) {
    return { errors }
  }

  return {
    section: {
      schema_version: 1,
      file,
      pages,
    },
  }
}

export interface ParsedTocLink {
  kind: 'external' | 'absolute' | 'shortcut'
  raw: string
  pageId?: string
  anchor?: string
}

export function classifyTocLink(link: string): ParsedTocLink {
  if (/^https?:\/\//i.test(link)) {
    return { kind: 'external', raw: link }
  }
  if (link.startsWith('/')) {
    return { kind: 'absolute', raw: link }
  }
  const hashIndex = link.indexOf('#')
  if (hashIndex < 0) {
    return { kind: 'shortcut', raw: link, pageId: link }
  }
  const pageId = link.slice(0, hashIndex)
  const anchor = link.slice(hashIndex + 1)
  return {
    kind: 'shortcut',
    raw: link,
    pageId,
    anchor,
  }
}
