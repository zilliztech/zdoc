import {referenceTargetNavigation, type ReferenceTargetKind} from './referenceTargets.generated.ts';
import {normalizeReleaseChannel} from '../utils/releaseChannel';

export type DocsSite = 'en' | 'zh-CN';

export type ReferenceNavigationTarget = Readonly<{
  kind: ReferenceTargetKind;
  label: string;
  landingHref: string;
  hrefPrefixes: readonly string[];
  /** Set when the manual's landing page is gated to the NEXT release channel
   * (terraform fragment `nextChannel`): the entry is hidden unless the
   * deployment serves the NEXT channel. */
  landingChannel?: 'next';
}>;

export type ManualReferenceNavigation = Readonly<{
  clientLibrariesLabel: string;
  toolsLabel: string;
  installSdksLabel: string;
  installSdksHref: string;
  toolsHref: string;
  targets: readonly ReferenceNavigationTarget[];
  entryRedirects: Readonly<Record<string, string>>;
}>;

function navigation(
  site: DocsSite,
  clientLibrariesLabel: string,
  toolsLabel: string,
  installSdksLabel: string,
): ManualReferenceNavigation {
  return Object.freeze({
    clientLibrariesLabel,
    toolsLabel,
    installSdksLabel,
    installSdksHref: '/docs/install-sdks',
    toolsHref: '/docs/agents-and-prompts',
    targets: Object.freeze(
      referenceTargetNavigation
        .filter((entry) => entry.sites.includes(site))
        .map((entry) => Object.freeze({
          kind: entry.kind,
          label: entry.label[site],
          landingHref: entry.landingHref,
          hrefPrefixes: Object.freeze([...entry.hrefPrefixes]),
          ...(entry.landingChannel ? {landingChannel: entry.landingChannel} : {}),
        })),
    ),
    entryRedirects: Object.freeze({
      '/reference/cli/overview': '/reference/cli/cli/overview',
    }),
  });
}

const englishNavigation = navigation('en', 'Client Libraries', 'Tools', 'Install SDKs');

const chineseNavigation = navigation('zh-CN', '客户端参考', '工具', '安装 SDK');

function normalizeHref(href: string): string {
  return href.replace(/\/+$/, '') || '/';
}

/** Whether a secondary-navbar leaf (prefix/href from the site profile) points
 * at a reference whose landing page is gated to the NEXT release channel while
 * `releaseChannel` does not serve NEXT — i.e. the entry would be a dead link.
 * Unknown channel values fail closed to CURRENT, mirroring releaseChannel.ts. */
export function referenceNavLeafIsNextChannel(
  leaf: {prefix?: string | null; href?: string},
  releaseChannel: unknown,
): boolean {
  if (normalizeReleaseChannel(releaseChannel) === 'next') return false;
  const matched = referenceTargetNavigation.find(target =>
    (leaf.prefix ? target.hrefPrefixes.includes(leaf.prefix) : false) ||
    (leaf.href ? target.landingHref === normalizeHref(leaf.href) : false));
  return matched?.landingChannel === 'next';
}

/** `releaseChannel` filters entries whose landing page is NEXT-gated; callers
 * that render navigation pass `useRuntimeReleaseChannel()`. Defaults to
 * CURRENT so an omitted channel never leaks unreleased manuals (fail closed). */
export function getManualReferenceNavigation(
  site: DocsSite,
  releaseChannel: unknown = 'current',
): ManualReferenceNavigation {
  const base = site === 'zh-CN' ? chineseNavigation : englishNavigation;
  if (normalizeReleaseChannel(releaseChannel) === 'next') return base;
  const targets = base.targets.filter(target => target.landingChannel !== 'next');
  if (targets.length === base.targets.length) return base;
  return Object.freeze({...base, targets: Object.freeze(targets)});
}
