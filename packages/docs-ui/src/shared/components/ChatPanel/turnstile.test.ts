import {afterEach, describe, expect, it} from 'vitest';
import {
  clearChatTurnstilePassHint,
  getTurnstileSitekey,
  hasChatTurnstilePassHint,
  isEnglishChatTurnstileEnabled,
  rememberChatTurnstilePass,
} from './turnstile';

describe('English chat Turnstile helpers', () => {
  afterEach(() => {
    clearChatTurnstilePassHint();
    delete window.__ZDOC_ENV__;
  });

  it('enables Turnstile only for the English site when a sitekey is present', () => {
    window.__ZDOC_ENV__ = {TURNSTILE_SITEKEY: 'site-key'};
    expect(getTurnstileSitekey()).toBe('site-key');
    expect(isEnglishChatTurnstileEnabled('en')).toBe(true);
    expect(isEnglishChatTurnstileEnabled('zh-CN')).toBe(false);
  });

  it('stays disabled when the runtime sitekey is empty', () => {
    window.__ZDOC_ENV__ = {TURNSTILE_SITEKEY: ''};
    expect(isEnglishChatTurnstileEnabled('en')).toBe(false);
  });

  it('honors a still-valid local pass hint and ignores an expired one', () => {
    rememberChatTurnstilePass(60_000);
    expect(hasChatTurnstilePassHint()).toBe(true);
    rememberChatTurnstilePass(-1);
    expect(hasChatTurnstilePassHint()).toBe(false);
  });
});
