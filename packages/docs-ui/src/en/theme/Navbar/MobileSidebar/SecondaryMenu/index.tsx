import React, {type ReactNode, useEffect, useLayoutEffect, useState} from 'react';
import {useNavbarSecondaryMenu, useNavbarMobileSidebar} from '@docusaurus/theme-common/internal';
import {useHistory, useLocation} from '@docusaurus/router';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import {getRefSubnavLabel} from '../../../DocSidebar';
import {
  localeSwitchHref,
  parseDocsRoute,
  withLocalePrefix,
  type DocsRouteContext,
} from '../../../../../shared/navigation/docsRoute';
import {
  getManualReferenceNavigation,
  type ManualReferenceNavigation,
} from '../../../../../shared/navigation/manualReferenceNavigation';
import {getDocsUiText, useDocsUiText} from '../../../../../shared/i18n/uiText';
import {cloudConsoleUrl} from '../../../../../shared/utils/cloudConsole';
import {useRuntimeReleaseChannel} from '../../../../../shared/utils/releaseChannel';

const useBrowserLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

function IconBolt() {
  return (
    <svg width="13" height="13" viewBox="0 0 8 14" fill="none" aria-hidden="true">
      <path d="M0 8.55556L5.6 0L4.8 5.64912H8L1.6 14L3.2 8.55556H0Z" fill="currentColor" />
    </svg>
  );
}

function IconGlobe() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
    </svg>
  );
}

function IconChevronDown() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

/* Reads as one more row in this list, but the picker itself is the platform's:
   a transparent <select> laid over the row, so iOS opens its own wheel. A custom
   dropdown would have to be positioned inside a scrolling panel, which is the
   part that goes wrong on a phone. */
function MobileLanguageRow() {
  const {i18n} = useDocusaurusContext();
  const {pathname, search} = useLocation();
  const isJapanese = i18n.currentLocale === 'ja-JP';
  return (
    <div className="mobile-action-link mobile-language-row">
      <IconGlobe />
      <span>{isJapanese ? '日本語' : 'English'}</span>
      <span className="mobile-language-caret" aria-hidden="true"><IconChevronDown /></span>
      <select
        className="mobile-language-select"
        aria-label="Language"
        value={isJapanese ? 'ja-JP' : 'en'}
        onChange={event => {
          const target = event.target.value === 'ja-JP' ? 'ja-JP' : 'en';
          window.location.href = localeSwitchHref(pathname, target, search);
        }}>
        <option value="en">English</option>
        <option value="ja-JP">日本語</option>
      </select>
    </div>
  );
}

function IconSearch() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

// Lifebuoy — matches the desktop navbar Support icon.
function IconLifeBuoy() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <circle cx="12" cy="12" r="4" />
      <line x1="4.93" y1="4.93" x2="9.17" y2="9.17" />
      <line x1="14.83" y1="14.83" x2="19.07" y2="19.07" />
      <line x1="14.83" y1="9.17" x2="19.07" y2="4.93" />
      <line x1="4.93" y1="19.07" x2="9.17" y2="14.83" />
    </svg>
  );
}

function IconLogIn() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
      <polyline points="10 17 15 12 10 7" />
      <line x1="15" y1="12" x2="3" y2="12" />
    </svg>
  );
}

function MobileActionToolbar() {
  const mobileSidebar = useNavbarMobileSidebar();
  const uiText = useDocsUiText();

  function openSearch() {
    mobileSidebar.toggle();
    window.setTimeout(() => {
      document.dispatchEvent(new CustomEvent('open-mobile-search'));
    }, 80);
  }

  return (
    <div className="mobile-action-toolbar">
      <button
        type="button"
        className="mobile-action-search clean-btn"
        onClick={openSearch}
        aria-label={uiText.search.placeholder}>
        <IconSearch />
        <span>{uiText.search.placeholder}</span>
      </button>
    </div>
  );
}

function MobileActionLinks() {
  const mobileSidebar = useNavbarMobileSidebar();
  const {siteConfig} = useDocusaurusContext();
  const uiText = useDocsUiText();
  // Sign Up Free is deliberately NOT repeated here — on mobile it stays in the
  // bar itself, so listing it again would give the same action two places.
  return (
    <div className="mobile-action-links">
      <MobileLanguageRow />
      <button
        type="button"
        className="mobile-action-link"
        onClick={() => {
          mobileSidebar.toggle();
          document.dispatchEvent(new CustomEvent('toggle-chat'));
        }}>
        <IconBolt />
        {uiText.chat.askAi}
      </button>
      <a
        href="https://support.zilliz.com/hc/en-us"
        className="mobile-action-link"
        target="_blank"
        rel="noopener noreferrer">
        <IconLifeBuoy />
        {uiText.navbar.support}
      </a>
      <a
        href={cloudConsoleUrl(siteConfig.customFields?.site, '/login')}
        className="mobile-action-link"
        target="_blank"
        rel="noopener noreferrer">
        <IconLogIn />
        {uiText.navbar.logIn}
      </a>
    </div>
  );
}

function useMobileDrillDirection() {
  const {pathname} = useLocation();
  const [direction, setDirection] = useState<'forward' | 'back' | null>(null);

  useBrowserLayoutEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const value = document.documentElement.dataset.zdocMobileNavDrill;
    setDirection(value === 'forward' || value === 'back' ? value : null);
    return undefined;
  }, [pathname]);

  useEffect(() => {
    if (!direction) return undefined;
    const timer = window.setTimeout(() => {
      setDirection(null);
      delete document.documentElement.dataset.zdocMobileNavDrill;
    }, 260);
    return () => window.clearTimeout(timer);
  }, [direction]);

  return direction;
}

function seedMobileDrillDirection(direction: 'forward' | 'back') {
  if (typeof window === 'undefined') return;
  document.documentElement.dataset.zdocMobileNavDrill = direction;
  try {
    window.sessionStorage.setItem('zdoc-mobile-nav-drill-direction', direction);
  } catch {
    // Ignore storage failures; the dataset is enough for the current transition.
  }
}

function showMobileNavRouteGuard(searchLabel: string) {
  if (typeof document === 'undefined') return;
  let guard = document.getElementById('zdoc-mobile-nav-route-guard');
  if (!guard) {
    guard = document.createElement('div');
    guard.id = 'zdoc-mobile-nav-route-guard';
    guard.setAttribute('aria-hidden', 'true');
    guard.innerHTML = `
      <div class="zdoc-mobile-nav-route-guard-search">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="11" cy="11" r="8"></circle>
          <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
        </svg>
        <span></span>
      </div>`;
    document.body.appendChild(guard);
  }
  const searchText = guard.querySelector<HTMLElement>('.zdoc-mobile-nav-route-guard-search span');
  if (searchText) searchText.textContent = searchLabel;
  const win = window as typeof window & {__zdocMobileNavRouteGuardTimer?: number};
  if (win.__zdocMobileNavRouteGuardTimer) {
    window.clearTimeout(win.__zdocMobileNavRouteGuardTimer);
  }
  win.__zdocMobileNavRouteGuardTimer = window.setTimeout(() => {
    hideMobileNavRouteGuard();
    win.__zdocMobileNavRouteGuardTimer = undefined;
  }, 700);
}

function hideMobileNavRouteGuard() {
  if (typeof document === 'undefined') return;
  document.getElementById('zdoc-mobile-nav-route-guard')?.remove();
}

export function clearMobileNavRouteGuard() {
  hideMobileNavRouteGuard();
}

function keepMobileNavOpenOnRouteChange(
  targetPath: string,
  direction: 'forward' | 'back' = 'forward',
  searchLabel = 'Search documentation...',
) {
  if (typeof window === 'undefined' || window.innerWidth > 996) return;
  try {
    const target = new URL(targetPath, window.location.origin);
    window.sessionStorage.setItem('zdoc-mobile-nav-keep-open', target.pathname);
    seedMobileDrillDirection(direction);
    showMobileNavRouteGuard(searchLabel);
    document.documentElement.classList.add('zdoc-mobile-nav-keep-visible');
    document.documentElement.classList.add('zdoc-mobile-nav-route-guard');
    document.documentElement.classList.remove('zdoc-mobile-nav-drill-forward', 'zdoc-mobile-nav-drill-back');
    document.documentElement.classList.add(`zdoc-mobile-nav-drill-${direction}`);
  } catch {
    // Ignore storage failures; navigation should still proceed.
  }
}

function normalizeMobileNavPath(href: string) {
  try {
    const url = new URL(href, window.location.origin);
    if (url.origin !== window.location.origin) return null;
    const pathname = url.pathname.replace(/^\/ja-JP(?=\/)/, '').replace(/\/$/, '') || '/';
    return {
      key: pathname,
      to: `${url.pathname}${url.search}${url.hash}`,
    };
  } catch {
    const [path = href] = href.split(/[?#]/);
    return {
      key: path.replace(/^\/ja-JP(?=\/)/, '').replace(/\/$/, '') || '/',
      to: href,
    };
  }
}

function shouldKeepLinkInsideMobileNav(link: HTMLAnchorElement) {
  if (link.target && link.target !== '_self') return false;
  const normalized = normalizeMobileNavPath(link.href);
  if (!normalized) return null;
  return normalized.key.startsWith('/docs/') || normalized.key.startsWith('/reference/');
}

function isMobileSubnavEntry(pathKey: string, navigation: ManualReferenceNavigation) {
  const normalizedPathKey = pathKey.replace(/\/$/, '');
  return navigation.targets.some(target =>
    target.hrefPrefixes.some(prefix => prefix === normalizedPathKey));
}

// Inside a client-library reference (Python, Java, …) the mobile doc nav gets a
// back link to Client Libraries + the language title, mirroring desktop.
function MobileRefHeader({
  route,
  navigation,
  searchLabel,
}: {
  route: DocsRouteContext;
  navigation: ManualReferenceNavigation;
  searchLabel: string;
}) {
  const history = useHistory();
  const subnav = getRefSubnavLabel(route, navigation);
  if (!subnav) return null;
  const target = navigation.targets.find(item => item.kind === route.referenceTarget);
  const backHref = withLocalePrefix(
    target?.kind === 'cli' ? navigation.toolsHref : navigation.installSdksHref,
    route,
  );
  const backLabel = target?.kind === 'cli'
    ? navigation.toolsLabel
    : navigation.clientLibrariesLabel;

  const handleBackClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    event.nativeEvent.stopImmediatePropagation();
    keepMobileNavOpenOnRouteChange(backHref, 'back', searchLabel);
    history.push(backHref);
  };

  return (
    <div className="mobile-ref-header">
      <button
        type="button"
        className="mobile-ref-back clean-btn"
        onClick={handleBackClick}>
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M13 8H3.5M7 4.5L3.5 8l3.5 3.5" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {backLabel}
      </button>
      <div className="mobile-ref-title">{subnav}</div>
    </div>
  );
}

export default function NavbarMobileSidebarSecondaryMenu(): ReactNode {
  const secondaryMenu = useNavbarSecondaryMenu();
  const mobileSidebar = useNavbarMobileSidebar();
  const history = useHistory();
  const {pathname} = useLocation();
  const {siteConfig, i18n} = useDocusaurusContext();
  const site = siteConfig.customFields?.site === 'zh-CN' ? 'zh-CN' : 'en';
  const uiText = getDocsUiText(site, i18n.currentLocale);
  const locale = i18n.currentLocale === 'ja-JP' ? 'ja-JP' : site;
  const route = parseDocsRoute(pathname, locale);
  const runtimeChannel = useRuntimeReleaseChannel();
  const referenceNavigation = getManualReferenceNavigation(site, runtimeChannel);
  const drillDirection = useMobileDrillDirection();

  const keepDrillInNav = (event: React.MouseEvent<HTMLDivElement>) => {
    const link = (event.target as HTMLElement).closest<HTMLAnchorElement>('a[href]');
    if (!link) return;
    const shouldKeep = shouldKeepLinkInsideMobileNav(link);
    if (!shouldKeep) return;
    const normalized = normalizeMobileNavPath(link.href);
    if (!normalized) return;

    const shouldDrillInNav =
      link.classList.contains('menu__link--sublist') ||
      // Non-collapsible category that navigates to a deeper level (has a ">"
      // caret) — drill in place and keep the nav open, don't treat it as a leaf.
      link.hasAttribute('data-sidebar-drill') ||
      isMobileSubnavEntry(normalized.key, referenceNavigation);
    if (!shouldDrillInNav) {
      try {
        window.sessionStorage.removeItem('zdoc-mobile-nav-keep-open');
        window.sessionStorage.removeItem('zdoc-mobile-nav-drill-direction');
      } catch {
        // Ignore storage failures; the normal link navigation still works.
      }
      document.documentElement.classList.remove(
        'zdoc-mobile-nav-keep-visible',
        'zdoc-mobile-nav-route-guard',
        'zdoc-mobile-nav-drill-forward',
        'zdoc-mobile-nav-drill-back'
      );
      hideMobileNavRouteGuard();
      window.setTimeout(() => {
        if (document.querySelector('.navbar')?.classList.contains('navbar-sidebar--show')) {
          mobileSidebar.toggle();
        }
      }, 0);
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    event.nativeEvent.stopImmediatePropagation();
    keepMobileNavOpenOnRouteChange(normalized.to, 'forward', uiText.search.placeholder);
    history.push(normalized.to);
  };

  return (
    <div className="mobile-secondary-menu-wrapper" onClickCapture={keepDrillInNav}>
      <MobileActionToolbar />
      <div className="mobile-secondary-menu-content">
        <div className={`mobile-secondary-menu-stage${drillDirection ? ` mobile-secondary-menu-stage--${drillDirection}` : ''}`}>
          <MobileRefHeader route={route} navigation={referenceNavigation} searchLabel={uiText.search.placeholder} />
          {secondaryMenu.content}
        </div>
      </div>
      <MobileActionLinks />
    </div>
  );
}
