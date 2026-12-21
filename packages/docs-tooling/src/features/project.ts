import MarkdownIt from 'markdown-it'
import { projectCurrentNext } from '../cloud-docs/core/project-channel.ts'
import { maskCodeAndComments } from '../localized-docs/core/ui-tags.ts'
import { parseFeatureBlocks, type FeatureBlock } from './parser.ts'
import type { Feature, FeatureCatalog, FeatureSite } from './schema.ts'

const featureTag = /<\/?(?:Feature|Current|Next)(?![\w.:-])/
const channelTag = /<\/?NextChannel(?![\w.:-])/
const channelDirective = /(?:next|current)-channel-(?:next-line|start|end)/

function dependsOn(feature: Feature, id: string, catalog: FeatureCatalog, seen = new Set<string>()): boolean {
  if (seen.has(feature.id)) return false
  seen.add(feature.id)
  return feature.depends_on.some(parent => parent === id || dependsOn(catalog.get(parent)!, id, catalog, seen))
}

function currentBody(block: FeatureBlock): string {
  if (block.successor?.feature.stage === 'current') return block.successor.text
  return block.feature.stage === 'current' ? block.after : block.before
}

function nextBody(block: FeatureBlock): string {
  return block.successor?.text ?? block.after
}

function checkConflicts(source: string, blocks: FeatureBlock[], catalog: FeatureCatalog, select: (block: FeatureBlock) => string) {
  const owners = new Map<number, Feature[]>()
  let markdown = ''
  let cursor = 0
  let line = 0
  for (const block of blocks) {
    const prefix = source.slice(cursor, block.start)
    const body = select(block)
    markdown += prefix + body
    line += prefix.split('\n').length - 1
    const start = line
    line += body.split('\n').length - 1
    const end = !body || body.endsWith('\n') ? line : line + 1
    for (let i = start; i < end; i++) {
      const features = owners.get(i) ?? []
      features.push(block.feature)
      if (block.successor) features.push(block.successor.feature)
      owners.set(i, features)
    }
    cursor = block.end
  }
  markdown += source.slice(cursor)
  for (const token of new MarkdownIt().parse(markdown, {})) {
    if (!token.map || !['table_open', 'paragraph_open', 'heading_open'].includes(token.type)) continue
    const features = new Set<Feature>()
    for (let i = token.map[0]; i < token.map[1]; i++) {
      for (const feature of owners.get(i) ?? []) {
        if (features.has(feature)) continue
        for (const other of features) {
          if (!dependsOn(feature, other.id, catalog) && !dependsOn(other, feature.id, catalog)) {
            throw new Error(`FEATURE_CONFLICT_UNORDERED: ${feature.id} and ${other.id} edit the same ${token.tag}`)
          }
        }
        features.add(feature)
      }
    }
  }
}

function plain(source: string) {
  return { currentMarkdown: source, nextMarkdown: source, hasChannelDiff: false, featureIds: [] as string[] }
}

export function projectFeatures(source: string, catalog: FeatureCatalog, site: FeatureSite) {
  const hasTags = featureTag.test(source)
  const hasLegacy = channelTag.test(source) || channelDirective.test(source)
  if (!hasTags && !hasLegacy) return plain(source)

  const normalized = source.replace(/^\uFEFF/, '').replace(/\r\n|\r/g, '\n')
  const legacy = hasLegacy ? projectCurrentNext(source) : undefined
  const projectedLegacy = legacy && (legacy.currentMarkdown !== normalized || legacy.nextMarkdown !== normalized)
  const masked = hasTags ? maskCodeAndComments(normalized) : ''
  if (!featureTag.test(masked)) {
    return legacy && projectedLegacy ? { ...legacy, featureIds: [] as string[] } : plain(source)
  }
  if (projectedLegacy || channelTag.test(masked)) {
    throw new Error('CLOUD_SOURCE_RAW_NEXT_CHANNEL_FORBIDDEN: cannot mix Feature with NextChannel or code directives')
  }

  const blocks = parseFeatureBlocks(normalized, masked, catalog, site)
  if (blocks.length > 1) {
    checkConflicts(normalized, blocks, catalog, currentBody)
    checkConflicts(normalized, blocks, catalog, nextBody)
    // Added and removed rows may never coexist in either individual layout.
    checkConflicts(normalized, blocks, catalog, block => block.after || block.before)
  }
  const ids = new Set<string>()
  let currentMarkdown = ''
  let nextMarkdown = ''
  let cursor = 0
  for (const block of blocks) {
    const prefix = normalized.slice(cursor, block.start)
    ids.add(block.feature.id)
    if (block.successor) ids.add(block.successor.feature.id)
    currentMarkdown += prefix + currentBody(block)
    nextMarkdown += prefix + nextBody(block)
    cursor = block.end
  }
  currentMarkdown += normalized.slice(cursor)
  nextMarkdown += normalized.slice(cursor)
  return { currentMarkdown, nextMarkdown, hasChannelDiff: currentMarkdown !== nextMarkdown, featureIds: [...ids] }
}
