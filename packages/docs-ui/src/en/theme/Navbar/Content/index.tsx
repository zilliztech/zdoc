import React, {type ReactNode, useState, useEffect, useLayoutEffect, useCallback} from 'react';
import {useLocation} from '@docusaurus/router';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import {useNavbarMobileSidebar} from '@docusaurus/theme-common/internal';
import NavbarMobileSidebarToggle from '@theme/Navbar/MobileSidebar/Toggle';
import NavbarLogo from '@theme/Navbar/Logo';
import {Search, LifeBuoy, LogIn, Menu, Globe, ChevronDown} from 'lucide-react';
import SecondaryNavbar from '../../../navigation/SecondaryNavbar';
import {hasInkeepCredentials} from '../../../inkeepRuntime';
import {useDocsUiText} from '../../../../shared/i18n/uiText';
import {localeSwitchHref} from '../../../../shared/navigation/docsRoute';
import {trackEvent} from '../../../../shared/utils/analytics';
import {cloudConsoleUrl} from '../../../../shared/utils/cloudConsole';
import InkeepSearchEnhancer from './InkeepSearchEnhancer';
import LazyInkeepModal from './LazyInkeepModal';
import LocalSearchModal from './LocalSearchModal';
import styles from './styles.module.css';

type InkeepPluginOptions = {
  SearchBar?: {
    baseSettings?: {
      apiKey?: string;
      integrationId?: string;
      organizationId?: string;
    };
  };
};

declare global {
  interface Window {
    __ZDOC_ENV__?: {
      INKEEP_API_KEY?: string;
      INKEEP_INTEGRATION_ID?: string;
      INKEEP_ORGANIZATION_ID?: string;
      RELEASE_CHANNEL?: string;
      TURNSTILE_SITEKEY?: string;
    };
  }
}

function isMac() {
  return typeof navigator !== 'undefined' && /Mac|iPod|iPhone|iPad/.test(navigator.platform);
}

function getDocsHomePath(pathname: string) {
  return pathname.startsWith('/ja-JP/') ? '/ja-JP/docs/home' : '/docs/home';
}

const useBrowserLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

function normalizeKeepOpenPath(path: string) {
  return path.replace(/\/$/, '') || '/';
}

function BoltIcon({width = 8.5, height = 14.9}: {width?: number; height?: number}) {
  return (
    <svg width={width} height={height} viewBox="0 0 8 14" fill="none" aria-hidden="true">
      <path d="M0 8.55556L5.6 0L4.8 5.64912H8L1.6 14L3.2 8.55556H0Z" fill="currentColor" />
    </svg>
  );
}

function MediumActionsDropdown(): ReactNode {
  const {siteConfig} = useDocusaurusContext();
  const uiText = useDocsUiText();
  return (
    <div className={`${styles.mediumActions} navbar-medium-actions`}>
      <button
        type="button"
        className={styles.mediumActionsTrigger}
        aria-haspopup="menu"
        aria-label={uiText.navbar.moreActions}>
        <Menu size={15} strokeWidth={1.8} aria-hidden="true" />
      </button>
      <div className={styles.mediumActionsMenu} role="menu">
        <a
          role="menuitem"
          href="https://support.zilliz.com/hc/en-us"
          className={styles.mediumActionsItem}
          target="_blank"
          rel="noopener noreferrer">
          <LifeBuoy size={14} strokeWidth={1.9} aria-hidden="true" />
          <span>{uiText.navbar.support}</span>
        </a>
        <a
          role="menuitem"
          href={cloudConsoleUrl(siteConfig.customFields?.site, '/login')}
          className={styles.mediumActionsItem}
          target="_blank"
          rel="noopener noreferrer">
          <LogIn size={14} strokeWidth={2} aria-hidden="true" />
          <span>{uiText.navbar.logIn}</span>
        </a>
      </div>
    </div>
  );
}

function LanguageDropdown(): ReactNode {
  const {siteConfig, i18n} = useDocusaurusContext();
  const {pathname, search} = useLocation();
  // Only the English site serves the Japanese locale; the Chinese site is a
  // standalone hub with no Japanese entry.
  if (siteConfig.customFields?.site !== 'en') return null;
  const isJapanese = i18n.currentLocale === 'ja-JP';

  return (
    <div className={`${styles.languageDropdown} navbar-language-dropdown`}>
      <button type="button" className={styles.languageTrigger} aria-haspopup="menu" aria-label="Language">
        <Globe size={14} strokeWidth={1.9} aria-hidden="true" />
        <span>{isJapanese ? '日本語' : 'English'}</span>
        <ChevronDown size={12} strokeWidth={1.9} aria-hidden="true" />
      </button>
      <div className={styles.languageMenu} role="menu">
        <a
          role="menuitem"
          href={localeSwitchHref(pathname, 'en', search)}
          className={`${styles.languageItem} ${!isJapanese ? styles.languageItemActive : ''}`}
          onClick={() => trackEvent('lang_switch', {to_locale: 'en'})}>
          English
        </a>
        <a
          role="menuitem"
          href={localeSwitchHref(pathname, 'ja-JP', search)}
          className={`${styles.languageItem} ${isJapanese ? styles.languageItemActive : ''}`}
          onClick={() => trackEvent('lang_switch', {to_locale: 'ja-JP'})}>
          日本語
        </a>
      </div>
    </div>
  );
}

export default function NavbarContent(): ReactNode {
  const mobileSidebar = useNavbarMobileSidebar();
  const {siteConfig} = useDocusaurusContext();
  const {pathname} = useLocation();
  const uiText = useDocsUiText();
  const [searchOpen, setSearchOpen] = useState(false);
  const [runtimeInkeep, setRuntimeInkeep] = useState<{
    apiKey?: string;
    integrationId?: string;
    organizationId?: string;
  }>({});
  // `isMac()` reads `navigator`, which is unavailable during server-side
  // render. Defer it to the client (post-hydration) so the tooltip modifier
  // (`⌘` vs `Ctrl`) never differs between server HTML and first client render.
  const [mod, setMod] = useState('Ctrl');
  const inkeepPlugin = siteConfig.plugins.find(plugin =>
    Array.isArray(plugin) && plugin[0] === '@inkeep/cxkit-docusaurus'
  );
  const inkeepPluginOptions = Array.isArray(inkeepPlugin)
    ? inkeepPlugin[1] as InkeepPluginOptions
    : undefined;
  const pluginBaseSettings = inkeepPluginOptions?.SearchBar?.baseSettings;
  const apiKey = pluginBaseSettings?.apiKey || runtimeInkeep.apiKey;
  const integrationId = pluginBaseSettings?.integrationId || runtimeInkeep.integrationId;
  const organizationId = pluginBaseSettings?.organizationId || runtimeInkeep.organizationId;
  const isLocalSearch =
    (siteConfig.customFields?.integrations as {searchProvider?: string} | undefined)?.searchProvider === 'local';

  const resetSearchInput = useCallback(() => {
    document.dispatchEvent(new CustomEvent('zdoc-search-reset'));
  }, []);

  const openSearch = useCallback((surface: string = 'navbar') => {
    trackEvent('search_open', {surface});
    resetSearchInput();
    setSearchOpen(true);
  }, [resetSearchInput]);

  const openAskAi = useCallback(() => {
    document.dispatchEvent(new CustomEvent('toggle-chat'));
  }, []);

  const handleOpenChange = useCallback((isOpen: boolean) => {
    setSearchOpen(isOpen);
    if (isOpen) window.setTimeout(resetSearchInput, 0);
  }, [resetSearchInput]);

  useEffect(() => {
    const handler = () => openSearch('mobile');
    document.addEventListener('open-mobile-search', handler);
    return () => document.removeEventListener('open-mobile-search', handler);
  }, [openSearch]);

  useEffect(() => {
    const handler = () => setSearchOpen(false);
    document.addEventListener('zdoc-close-search', handler);
    return () => document.removeEventListener('zdoc-close-search', handler);
  }, []);

  useEffect(() => {
    setRuntimeInkeep({
      apiKey: window.__ZDOC_ENV__?.INKEEP_API_KEY,
      integrationId: window.__ZDOC_ENV__?.INKEEP_INTEGRATION_ID,
      organizationId: window.__ZDOC_ENV__?.INKEEP_ORGANIZATION_ID,
    });
  }, []);

  useEffect(() => {
    setMod(isMac() ? '⌘' : 'Ctrl');
  }, []);

  useBrowserLayoutEffect(() => {
    if (typeof window === 'undefined' || window.innerWidth > 996) return undefined;
    let keepOpenTarget: string | null = null;
    let drillDirection: string | null = null;
    try {
      keepOpenTarget = window.sessionStorage.getItem('zdoc-mobile-nav-keep-open');
      drillDirection = window.sessionStorage.getItem('zdoc-mobile-nav-drill-direction');
    } catch {
      keepOpenTarget = null;
      drillDirection = null;
    }
    if (!keepOpenTarget) {
      document.documentElement.classList.remove('zdoc-mobile-nav-keep-visible');
      document.documentElement.classList.remove('zdoc-mobile-nav-drill-forward', 'zdoc-mobile-nav-drill-back');
      return undefined;
    }

    const normalizedTarget = normalizeKeepOpenPath(keepOpenTarget);
    const normalizedPathname = normalizeKeepOpenPath(pathname);
    // Tolerate normalization differences (locale prefix like /ja-JP, trailing
    // slash) so a mismatch never silently skips re-opening the drilled menu.
    const arrivedAtTarget =
      normalizedTarget === '1' ||
      normalizedTarget === normalizedPathname ||
      normalizedPathname.endsWith(normalizedTarget) ||
      normalizedTarget.endsWith(normalizedPathname);
    if (!arrivedAtTarget) return undefined;

    // Re-open ONCE, judged by React's `shown` state — NOT the `.navbar-sidebar--show`
    // DOM class, which lags a frame behind the state. The old code fired 7 retry
    // timers + a MutationObserver that all called toggle() while reading that
    // lagging class, so within one frame several toggles stacked and net-closed the
    // sidebar (even number of flips). React `shown` is consistent within a render,
    // so re-runs never double-toggle: after we open, the next run sees shown=true.
    if (!mobileSidebar.shown) {
      mobileSidebar.toggle();
    }

    const drillClass =
      drillDirection === 'back'
        ? 'zdoc-mobile-nav-drill-back'
        : drillDirection === 'forward'
          ? 'zdoc-mobile-nav-drill-forward'
          : null;
    if (drillClass) {
      document.documentElement.classList.remove('zdoc-mobile-nav-drill-forward', 'zdoc-mobile-nav-drill-back');
      // Force the animation to restart on the newly mounted route content.
      void document.documentElement.offsetWidth;
      document.documentElement.classList.add(drillClass);
    }

    // Keep the flag alive for a short grace window (re-scheduled every run) so a
    // late cross-plugin remount that resets `shown` re-triggers this effect and
    // re-opens; then clear it. NOT consumed immediately — that was why a post-open
    // reset could never be recovered.
    const clearFlag = window.setTimeout(() => {
      try {
        window.sessionStorage.removeItem('zdoc-mobile-nav-keep-open');
        window.sessionStorage.removeItem('zdoc-mobile-nav-drill-direction');
      } catch {
        // ignore
      }
      document.documentElement.classList.remove(
        'zdoc-mobile-nav-keep-visible',
        'zdoc-mobile-nav-route-guard',
        'zdoc-mobile-nav-drill-forward',
        'zdoc-mobile-nav-drill-back'
      );
      document.getElementById('zdoc-mobile-nav-route-guard')?.remove();
    }, 900);
    const removeRouteGuard = window.setTimeout(() => {
      document.documentElement.classList.remove('zdoc-mobile-nav-route-guard');
      document.getElementById('zdoc-mobile-nav-route-guard')?.remove();
    }, 420);
    const removeDrillClass = window.setTimeout(() => {
      document.documentElement.classList.remove('zdoc-mobile-nav-drill-forward', 'zdoc-mobile-nav-drill-back');
    }, 280);
    return () => {
      window.clearTimeout(clearFlag);
      window.clearTimeout(removeRouteGuard);
      window.clearTimeout(removeDrillClass);
    };
  }, [pathname, mobileSidebar]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setSearchOpen(prev => {
          if (!prev) resetSearchInput();
          return !prev;
        });
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [resetSearchInput]);

  return (
    <div className={styles.navbarInner}>
      <div className={styles.navbarLeft}>
        <NavbarLogo />
        <a className={styles.docsLink} href={getDocsHomePath(pathname)}>{uiText.navbar.docs}</a>
        <SecondaryNavbar variant="topbar" />
      </div>

      <div className={styles.navbarRight}>
        <span className={`${styles.navTipWrap} navbar-search-wrap`}>
          <button
            className={styles.searchBtn}
            onClick={openSearch}
            type="button"
            aria-label={uiText.search.placeholder}>
            <Search size={14} aria-hidden="true" />
            <span>{uiText.navbar.search}</span>
          </button>
          <span className={styles.navTip} role="tooltip"><span className={styles.navTipLabel}>{uiText.navbar.search}</span><kbd>{mod}</kbd><kbd>K</kbd></span>
        </span>

        <span className={`${styles.navTipWrap} navbar-askai-wrap`}>
          <button
            type="button"
            className="navbar-ask-ai-btn"
            onClick={openAskAi}
            aria-label={uiText.chat.askAi}>
            <BoltIcon />
            <span>{uiText.chat.askAi}</span>
          </button>
          <span className={styles.navTip} role="tooltip"><span className={styles.navTipLabel}>{uiText.chat.askAi}</span><kbd>{mod}</kbd><kbd>I</kbd></span>
        </span>

        <span className={`${styles.navTipWrap} ${styles.mediumAskAiWrap} navbar-medium-askai-wrap`}>
          <button
            type="button"
            className={`${styles.mediumAskAi} navbar-medium-askai-btn`}
            onClick={openAskAi}
            aria-label={uiText.chat.askAi}>
            <BoltIcon width={9} height={16} />
          </button>
          <span className={styles.navTip} role="tooltip"><span className={styles.navTipLabel}>{uiText.chat.askAi}</span><kbd>{mod}</kbd><kbd>I</kbd></span>
        </span>

        <MediumActionsDropdown />

        <LanguageDropdown />

        <a href="https://support.zilliz.com/hc/en-us" className="navbar-support-link" target="_blank" rel="noopener noreferrer" onClick={() => trackEvent('cta_click', {cta_id: 'support', cta_location: 'navbar'})}>
          <LifeBuoy size={14} strokeWidth={1.9} aria-hidden="true" />
          {uiText.navbar.support}
        </a>
        <span className="navbar-action-divider" aria-hidden="true" />
        <a href={cloudConsoleUrl(siteConfig.customFields?.site, '/login')} className="navbar-login-link" target="_blank" rel="noopener noreferrer" onClick={() => trackEvent('cta_click', {cta_id: 'login', cta_location: 'navbar'})}>
          {uiText.navbar.logIn}
        </a>
        <a href={cloudConsoleUrl(siteConfig.customFields?.site, '/signup')} className="navbar-signup-btn" target="_blank" rel="noopener noreferrer" onClick={() => trackEvent('cta_click', {cta_id: 'signup', cta_location: 'navbar'})}>
          {uiText.navbar.signUpFree}
        </a>
        {!mobileSidebar.disabled && <NavbarMobileSidebarToggle />}
      </div>

      {hasInkeepCredentials({apiKey, integrationId, organizationId}) ? (
        <>
          <LazyInkeepModal
            apiKey={apiKey}
            integrationId={integrationId}
            organizationId={organizationId}
            isOpen={searchOpen}
            onOpenChange={handleOpenChange}
          />
          <InkeepSearchEnhancer />
        </>
      ) : isLocalSearch ? (
        <LocalSearchModal isOpen={searchOpen} onOpenChange={handleOpenChange} />
      ) : null}
    </div>
  );
}
