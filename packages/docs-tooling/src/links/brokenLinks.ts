import {existsSync, lstatSync, readFileSync} from 'node:fs';
import path from 'node:path';

import * as z from 'zod';
import {resolveSiteProfile} from '@zilliz/site-config';

import {assertSafeRepositoryRelativePath, resolveOwnedRepositoryPath} from '../validation/ownership.ts';
import {assertSafeAtomicWriteTargets, writeAtomicRepositoryFiles} from '../validation/atomicFiles.ts';

/** A single broken internal link or anchor, mirroring Docusaurus `BrokenLink`. */
const BrokenLinkSchema = z.object({
  link: z.string().min(1),
  resolvedLink: z.string().min(1),
  anchor: z.boolean(),
  path: z.string().min(1),
}).strict();

export type BrokenLink = {
  link: string;
  resolvedLink: string;
  anchor: boolean;
  path: string;
};

const BrokenLinksSummarySchema = z.object({
  broken_links: z.number().int().nonnegative(),
  broken_anchors: z.number().int().nonnegative(),
}).strict();

const canonicalDateTime = z.string().datetime().refine(value => new Date(value).toISOString() === value, {
  message: 'generated_at must be a canonical UTC datetime',
});

export const BrokenLinksReportSchema = z.object({
  schema_version: z.literal(1),
  generated_at: canonicalDateTime,
  site: z.enum(['en', 'zh-CN']),
  summary: BrokenLinksSummarySchema,
  broken_links: z.array(BrokenLinkSchema),
  broken_anchors: z.array(BrokenLinkSchema),
}).strict();

export type BrokenLinksReport = {
  schema_version: 1;
  generated_at: string;
  site: 'en' | 'zh-CN';
  summary: {
    broken_links: number;
    broken_anchors: number;
  };
  broken_links: BrokenLink[];
  broken_anchors: BrokenLink[];
};

/** Parse and validate a broken-links report, typed with required fields. */
export function parseBrokenLinksReport(data: unknown): BrokenLinksReport {
  return BrokenLinksReportSchema.parse(data) as unknown as BrokenLinksReport;
}

/**
 * Parse Docusaurus's own broken-link/anchors report out of a build log.
 *
 * The log format is:
 *   - Broken link on source page path = /docs/foo:
 *      -> linking to ./bar (resolved as: /docs/bar)
 *   - Broken anchor on source page path = /docs/foo:
 *      -> linking to ./bar#anchor (resolved as: /docs/bar#anchor)
 */
export function parseBrokenLinksLog(log: string): {brokenLinks: BrokenLink[]; brokenAnchors: BrokenLink[]} {
  const brokenLinks: BrokenLink[] = [];
  const brokenAnchors: BrokenLink[] = [];
  let type: 'link' | 'anchor' | null = null;
  let sourcePath = '';
  for (const rawLine of log.split('\n')) {
    const line = rawLine.trim();
    const linkHeader = line.match(/^- Broken link on source page path = (\S+):$/);
    const anchorHeader = line.match(/^- Broken anchor on source page path = (\S+):$/);
    if (linkHeader) {
      type = 'link';
      sourcePath = linkHeader[1];
      continue;
    }
    if (anchorHeader) {
      type = 'anchor';
      sourcePath = anchorHeader[1];
      continue;
    }
    const linking = line.match(/^-> linking to (.+?)(?: \(resolved as: (.+)\))?$/);
    if (linking && type && sourcePath) {
      const entry: BrokenLink = {
        link: linking[1],
        resolvedLink: linking[2] ?? linking[1],
        anchor: type === 'anchor',
        path: sourcePath,
      };
      (type === 'anchor' ? brokenAnchors : brokenLinks).push(entry);
    }
  }
  return {brokenLinks, brokenAnchors};
}

/**
 * Static files that the build emits after Docusaurus has already run its
 * broken-link check.
 *
 * Docusaurus resolves internal links against its route manifest, so a link to a
 * file that only exists once `generate-openapi-static-assets.mjs` runs is
 * reported broken on every run, for a file the deployed site serves.
 * Republishing cannot clear it; only a post-emission collection could, and that
 * would move the check off the build log this report is built from.
 *
 * The excuse is self-verifying: a finding is dropped only when this build output
 * actually contains the linked file. If the emitter ever stops writing it, the
 * link is reported again instead of being silently suppressed.
 */
const POST_BUILD_STATIC_ASSET = /^\/openapi\/[A-Za-z0-9._-]+\.json$/u;

function buildOutputRelativePath(resolvedLink: string): string | null {
  const pathname = resolvedLink.split('#')[0];
  // Locale-prefixed links (/ja-JP/openapi/...) address the same emitted file
  // under the localized build subtree, so match on the /openapi/ suffix and keep
  // whatever locale prefix the render added.
  const marker = pathname.indexOf('/openapi/');
  if (marker === -1 || !POST_BUILD_STATIC_ASSET.test(pathname.slice(marker))) return null;
  return pathname.replace(/^\/+/u, '');
}

function dropEmittedStaticAssets(
  repositoryRoot: string,
  site: 'en' | 'zh-CN',
  brokenLinks: BrokenLink[],
): {brokenLinks: BrokenLink[]; excusedLinks: BrokenLink[]} {
  const outputRoot = resolveSiteProfile(site).outputDir;
  const excusedLinks: BrokenLink[] = [];
  const retained = brokenLinks.filter(item => {
    const relativeAsset = buildOutputRelativePath(item.resolvedLink);
    if (relativeAsset === null) return true;
    const target = path.posix.join(outputRoot, relativeAsset);
    assertSafeRepositoryRelativePath(target, 'Post-build static asset');
    const absolute = resolveOwnedRepositoryPath(repositoryRoot, target, 'Post-build static asset');
    if (!existsSync(absolute) || !lstatSync(absolute).isFile()) return true;
    excusedLinks.push(item);
    return false;
  });
  return {brokenLinks: retained, excusedLinks};
}

/**
 * Anchors the rendered page declares but that Docusaurus never collected.
 *
 * Docusaurus registers anchors from `<h1>-<h6 id>` and `<li id>` only (see
 * @docusaurus/theme-classic Heading and MDXComponents/Li). A page that publishes
 * a bare `<a id="...">` alias — on its own line, or inline in a list item — is
 * navigable in the browser and present in the rendered HTML, yet every link to
 * it is reported as a broken anchor. That alias is also invisible to the MDX
 * component map: raw HTML in an `.md`/`.mdx` file compiles to an intrinsic
 * element, so a component-level override of `a` never sees it.
 *
 * The rendered HTML is therefore the authoritative list of anchor targets. As
 * with the post-build static assets above, the excuse is self-verifying: a
 * finding is dropped only when the page the build actually wrote declares that
 * id, and a missing or unreadable page keeps the finding.
 */
const HTML_ID_ATTRIBUTE = /\sid=(?:"([^"]*)"|([^\s"'=<>`]+))/gu;

/** Collect every `id` the rendered page declares. */
export function collectRenderedAnchors(html: string): Set<string> {
  const anchors = new Set<string>();
  for (const match of html.matchAll(HTML_ID_ATTRIBUTE)) anchors.add(match[1] ?? match[2]);
  return anchors;
}

/** Map a route pathname to the HTML file the build served it from. */
function buildOutputPagePath(outputRoot: string, pathname: string): string {
  const decoded = decodeURIComponent(pathname).replace(/^\/+/u, '').replace(/\/+$/u, '');
  if (decoded === '') return path.posix.join(outputRoot, 'index.html');
  return path.posix.join(outputRoot, `${decoded}.html`);
}

function readRenderedAnchorLookup(
  repositoryRoot: string,
  outputRoot: string,
): (pathname: string) => Set<string> | null {
  const cache = new Map<string, Set<string> | null>();
  return pathname => {
    const cached = cache.get(pathname);
    if (cached !== undefined) return cached;
    let anchors: Set<string> | null = null;
    try {
      const relative = buildOutputPagePath(outputRoot, pathname);
      assertSafeRepositoryRelativePath(relative, 'Rendered page');
      const absolute = resolveOwnedRepositoryPath(repositoryRoot, relative, 'Rendered page');
      anchors = existsSync(absolute) && lstatSync(absolute).isFile()
        ? collectRenderedAnchors(readFileSync(absolute, 'utf8'))
        : null;
    } catch {
      anchors = null;
    }
    cache.set(pathname, anchors);
    return anchors;
  };
}

function dropRenderedAnchorFindings(
  repositoryRoot: string,
  site: 'en' | 'zh-CN',
  brokenAnchors: BrokenLink[],
): {brokenAnchors: BrokenLink[]; excusedAnchors: BrokenLink[]} {
  const outputRoot = resolveSiteProfile(site).outputDir;
  const anchorsFor = readRenderedAnchorLookup(repositoryRoot, outputRoot);
  const excusedAnchors: BrokenLink[] = [];
  const retained = brokenAnchors.filter(item => {
    const [pathname, hash = ''] = item.resolvedLink.split('#');
    if (hash === '') return true;
    const anchors = anchorsFor(pathname);
    if (anchors === null) return true;
    // Mirrors Docusaurus: the collected anchor must match the hash exactly, or
    // after percent-decoding.
    if (!anchors.has(hash) && !anchors.has(decodeURIComponent(hash))) return true;
    excusedAnchors.push(item);
    return false;
  });
  return {brokenAnchors: retained, excusedAnchors};
}

export async function checkBrokenLinks(
  options: {repositoryRoot: string; site: string; log: string; output: string},
  dependencies: {now?: () => Date; write?: (message: string) => void} = {},
): Promise<BrokenLinksReport> {
  if (options.site !== 'en' && options.site !== 'zh-CN') throw new Error('site must be en or zh-CN');
  const now = (dependencies.now ?? (() => new Date()))();
  const write = dependencies.write ?? (message => process.stdout.write(`${message}\n`));

  assertSafeRepositoryRelativePath(options.log, 'Broken-links build log');
  const logPath = resolveOwnedRepositoryPath(options.repositoryRoot, options.log, 'Broken-links build log');
  const parsed = parseBrokenLinksLog(readFileSync(logPath, 'utf8'));
  const {brokenLinks, excusedLinks} = dropEmittedStaticAssets(options.repositoryRoot, options.site, parsed.brokenLinks);
  // Anchors are never excused as static assets: a JSON asset has no anchors, so
  // an anchor finding against one is a different defect and must stay visible.
  // They are excused only when the rendered target page declares the id.
  const {brokenAnchors, excusedAnchors} = dropRenderedAnchorFindings(
    options.repositoryRoot,
    options.site,
    parsed.brokenAnchors,
  );

  const report = parseBrokenLinksReport({
    schema_version: 1,
    generated_at: now.toISOString(),
    site: options.site,
    summary: {broken_links: brokenLinks.length, broken_anchors: brokenAnchors.length},
    broken_links: brokenLinks,
    broken_anchors: brokenAnchors,
  });

  const jsonOutput = options.output.replace(/\.md$/u, '.json');
  assertSafeAtomicWriteTargets(options.repositoryRoot, [options.output, jsonOutput], 'Broken-links report output');
  writeAtomicRepositoryFiles(options.repositoryRoot, [
    {path: options.output, contents: renderBrokenLinksMarkdown(report)},
    {path: jsonOutput, contents: JSON.stringify(report, null, 2)},
  ], 'Broken-links report output');

  if (excusedLinks.length > 0) {
    write(`Excused post-build static assets present in the build output: ${excusedLinks.length}`);
    for (const item of excusedLinks) write(`  - ${item.resolvedLink} (on ${item.path})`);
  }
  if (excusedAnchors.length > 0) {
    write(`Excused anchors the rendered page declares without Docusaurus collecting them: ${excusedAnchors.length}`);
    for (const item of excusedAnchors) write(`  - ${item.resolvedLink} (on ${item.path})`);
  }
  write(`Broken links: ${report.summary.broken_links}`);
  write(`Broken anchors: ${report.summary.broken_anchors}`);
  write(`Broken-links report written to ${options.output}`);
  return report;
}

export function renderBrokenLinksMarkdown(report: BrokenLinksReport): string {
  const renderItem = (item: BrokenLink): string => `- \`${item.link}\` (resolved as: \`${item.resolvedLink}\`) on \`${item.path}\``;
  return [
    '# Internal Broken Links Report',
    '',
    `Generated: ${report.generated_at}`,
    `Site: ${report.site}`,
    '',
    '## Summary',
    '',
    `- Broken links: ${report.summary.broken_links}`,
    `- Broken anchors: ${report.summary.broken_anchors}`,
    '',
    '## Broken Links',
    '',
    ...(report.broken_links.length === 0 ? ['- None'] : report.broken_links.map(renderItem)),
    '',
    '## Broken Anchors',
    '',
    ...(report.broken_anchors.length === 0 ? ['- None'] : report.broken_anchors.map(renderItem)),
  ].join('\n');
}
