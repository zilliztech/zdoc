import { createHash } from 'node:crypto'
import { posix } from 'node:path'
import { diagnostic, parseYaml } from '../yaml'
import { collectHeadings, createAnchorResolver } from './anchors'
import { linkCandidates } from './candidates'
import { classifyLink, isMilvusUrl } from './map'
import { collectReferences } from './references'
import type { ImageRecord, LinkRef, Notice, RewriteInput } from './types'

export const imageDigest = (bytes: Uint8Array): string => createHash('sha256').update(bytes).digest('hex')
/** The extension is part of the source pathname, never a query or fragment. */
export function imageAddress(original: string, sha256: string): string {
  const pathname = /^https?:\/\//i.test(original) ? new URL(original).pathname : original.split(/[?#]/)[0]
  const extension = /\.([a-z0-9]+)$/i.exec(pathname)?.[1].toLowerCase()
  return `shared/${sha256}${extension ? `.${extension}` : ''}`
}
function targetTitle(markdown: string): string | undefined {
  const front = /^---[ \t]*\r?\n([\s\S]*?)\r?\n(?:---|\.\.\.)[ \t]*(?:\r?\n|$)/.exec(markdown)
  if (front) {
    const parsed = parseYaml(front[1], 'LINK_UNRESOLVED', {})
    if ('document' in parsed) {
      const title = (parsed.document.value as { title?: unknown } | null)?.title
      if (typeof title === 'string' && title.trim()) return title
    }
  }
  return collectHeadings(markdown).find(heading => heading.level === 1)?.text
}
export function rewriteLinksAndImages(input: RewriteInput) {
  const errors = [...(input.errors ?? [])]
  const notices: Notice[] = []
  const images: ImageRecord[] = []
  const edits = new Map<number, { end: number; url: string }>()
  const refs = collectReferences(input.markdown)
  const anchorResolvers = new Map<string, ReturnType<typeof createAnchorResolver>>()
  function resolveAnchor(source: string, anchor: string, cloudFallback?: boolean) {
    let resolve = anchorResolvers.get(source)
    if (!resolve) {
      resolve = createAnchorResolver(source)
      anchorResolvers.set(source, resolve)
    }
    return resolve(anchor, cloudFallback)
  }
  const context = { ...input.context, file: input.context.file ?? input.sourceFile }
  const fail = (ref: LinkRef, code: string, message: string, detail?: unknown) => {
    errors.push({ ...diagnostic(code, message, context, ref.line), detail })
  }
  const edit = (ref: LinkRef, url: string) => edits.set(ref.start, { end: ref.end, url })
  for (const ref of refs.links) {
    let kind = classifyLink(ref.url)
    if (kind === 'external' || kind === 'milvus-url') continue
    if (kind === 'root' || kind === 'unknown' || (kind === 'page-path' && !input.pathLinks)) {
      // Rustdoc intra-document paths leak into upstream prose as CommonMark autolinks
      // (`Result<Option<response::dql::QueryResponse>>` — `response:` looks like a URI
      // scheme). No legitimate manual or web destination contains `::`, so the link is
      // replaced by its text like an excluded target instead of failing the manual.
      // The angle brackets are Rust generic syntax, so an autolink keeps them (MDX then
      // escapes them); a labeled link keeps just its label.
      if (kind === 'unknown' && ref.url.includes('::') && ref.text !== undefined && ref.full) {
        notices.push({ ...diagnostic('LINK_INTRA_DOC', `Rustdoc intra-document link ${ref.url} has no manual target; the link is replaced with its text.`, context, ref.line),
          code: 'LINK_INTRA_DOC', detail: { target: ref.url } })
        edits.set(ref.full.start, { end: ref.full.end, url: ref.text || `<${ref.url}>` })
        if (ref.definition) edits.set(ref.definition.start, { end: ref.definition.end, url: '' })
        continue
      }
      fail(ref, kind === 'root' ? 'LINK_ROOT_PATH' : 'LINK_UNKNOWN_FORM', `Unsupported link: ${ref.url}`)
      continue
    }
    const hash = ref.url.indexOf('#')
    const file = hash < 0 ? ref.url : ref.url.slice(0, hash)
    let targetKey = file
    if (input.pathLinks && (kind === 'page-path' || kind === 'page')) {
      const relative = posix.join(posix.dirname(input.linkSourceFile ?? input.sourceFile), file)
      targetKey = input.sharedPages.has(relative) ? relative : posix.basename(file)
      kind = 'page'
    }
    // Excluded pages never publish; one-sided pages are absent from this channel's tree.
    // Either way the link is replaced by its visible text and the occurrence reported.
    // Exclusion yields to a basename a live page still owns (never the case after the
    // identity collision checks, but guarded regardless); a channel-absent basename is
    // by definition a live page's, so it strips unconditionally. Without a construct
    // span (HTML anchors) resolution fails closed below.
    const basename = file.slice(file.lastIndexOf('/') + 1)
    const lowercase = basename.toLowerCase()
    const configExcluded = input.excluded?.has(lowercase) && !input.sharedPages.has(targetKey)
    const channelAbsent = input.channelAbsent?.has(lowercase) || input.channelAbsent?.has(targetKey)
    if (kind === 'page' && (configExcluded || channelAbsent) && ref.text !== undefined && ref.full) {
      const other = context.channel === 'next' ? 'current' : 'next'
      const message = configExcluded
        ? `Link to the excluded page ${file} is replaced with its text.`
        : `Link target ${file} is only visible in the ${other} channel; the link is replaced with its text.`
      notices.push({ ...diagnostic('LINK_TARGET_EXCLUDED', message, context, ref.line),
        code: 'LINK_TARGET_EXCLUDED', detail: { target: file } })
      edits.set(ref.full.start, { end: ref.full.end, url: ref.text })
      if (ref.definition) edits.set(ref.definition.start, { end: ref.definition.end, url: '' })
      continue
    }
    const fragment = hash < 0 ? undefined : ref.url.slice(hash + 1)
    const target = kind === 'anchor' ? input.markdown : input.targets.get(targetKey)
    let destination = ''
    // Links to this page's own output must survive the page's projection; raw
    // upstream targets still contain headings that remove/replace transforms drop.
    let projected = false
    if (kind === 'page') {
      const shared = input.sharedPages.get(targetKey)
      const mapped = input.linkMap.get(file)
      if (shared !== undefined) {
        destination = `./${shared}`
        projected = shared === input.context.page
        // Manual-local pages have no upstream commit; they are present by construction.
        if (target == null && !input.manualCloudPages?.has(targetKey)) {
          fail(ref, 'LINK_TARGET_ABSENT', `Shared target is absent in this commit: ${file}`, { target: file })
          continue
        }
      } else if (mapped !== undefined) destination = isMilvusUrl(mapped) ? mapped : `./${mapped}`
      else if (input.cloudPages.some(page => page.slug === file.slice(0, -3))) {
        destination = `./${file.slice(0, -3)}`
        projected = file.slice(0, -3) === input.context.page
      }
      else {
        const fallback = file.slice(0, -3).replace(/-/g, ' ')
        const title = target == null ? fallback : targetTitle(target) ?? fallback
        fail(ref, 'LINK_UNRESOLVED', `Add a destination for ${file} to links.yaml.`, { target: file, candidates: linkCandidates(title, input.cloudPages) })
        continue
      }
      if (isMilvusUrl(destination)) {
        edit(ref, fragment === undefined ? destination : `${destination.split('#')[0]}#${fragment}`)
        continue
      }
    }
    if (fragment !== undefined) {
      let anchor = fragment
      try { anchor = decodeURIComponent(fragment) } catch { /* Invalid fragments cannot match a heading. */ }
      const anchorSource = projected ? input.markdown : target ?? input.manualCloudPages?.get(targetKey)
      const resolved = anchorSource == null ? {} : resolveAnchor(anchorSource, anchor,
        input.anchorCloudFallback)
      if (resolved.ambiguous) {
        fail(ref, 'ANCHOR_AMBIGUOUS', `Multiple emitted elements use #${fragment} in ${file || input.sourceFile}.`, { target: file || input.sourceFile, anchor })
        continue
      }
      if (!resolved.id) {
        const upstream = target != null && resolveAnchor(target, anchor, input.anchorCloudFallback).id
        fail(ref, 'ANCHOR_NOT_FOUND', upstream ? `No heading matches #${fragment} in the projected ${file || input.sourceFile}; the heading exists upstream and the projection removes it.`
          : `No heading matches #${fragment} in ${file || input.sourceFile}.`, { target: file || input.sourceFile, anchor: fragment })
        continue
      }
      destination += `#${encodeURIComponent(resolved.id)}`
    }
    edit(ref, destination)
  }
  const seenImages = new Set<string>()
  for (const ref of refs.images) {
    const content = input.images.get(ref.url)
    if (!content) {
      // A preparation failure already names the same occurrence; do not duplicate it.
      if (!errors.some(error => error.line === ref.line && error.file === context.file && error.code.startsWith('IMAGE_') && (!error.detail || (error.detail as { original?: string }).original === ref.url))) {
        fail(ref, /^https?:\/\//i.test(ref.url) ? 'IMAGE_FETCH_FAILED' : 'IMAGE_NOT_IN_COMMIT', `Image content is unavailable: ${ref.url}`, { original: ref.url })
      }
      continue
    }
    const digest = input.recorded?.get(ref.url) ?? content.sha256
    const address = imageAddress(ref.url, digest)
    edit(ref, address)
    if (seenImages.has(ref.url)) continue
    seenImages.add(ref.url)
    images.push({ original: ref.url, sha256: digest, address })
    if (digest !== content.sha256) notices.push({ ...diagnostic('IMAGE_SOURCE_CHANGED', 'The original image content has changed; keeping the recorded image.', context, ref.line),
      code: 'IMAGE_SOURCE_CHANGED', detail: { original: ref.url, recorded: digest, observed: content.sha256 } })
  }
  if (errors.length) return { errors }
  let markdown = input.markdown
  for (const [start, { end, url }] of [...edits].sort(([a], [b]) => b - a)) markdown = markdown.slice(0, start) + url + markdown.slice(end)
  return { markdown, images, notices }
}
