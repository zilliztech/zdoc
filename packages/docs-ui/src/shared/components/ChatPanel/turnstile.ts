const SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
const PASS_HINT_KEY = 'zd-chat-turnstile-pass-until';
const HOST_ID = 'zd-chat-turnstile';
const ACTION = 'chat';

type TurnstileApi = {
  render: (container: string | HTMLElement, options: Record<string, unknown>) => string;
  execute: (widgetId: string) => void;
  reset: (widgetId: string) => void;
  remove: (widgetId: string) => void;
};

type TurnstileWindow = Window & {
  turnstile?: TurnstileApi;
  __ZDOC_ENV__?: {
    TURNSTILE_SITEKEY?: string;
  };
};

function turnstileWindow(): TurnstileWindow {
  return window as TurnstileWindow;
}

let scriptPromise: Promise<void> | null = null;
let widgetId: string | null = null;
let pending: {
  resolve: (token: string) => void;
  reject: (error: Error) => void;
} | null = null;

export function getTurnstileSitekey(): string {
  if (typeof window === 'undefined') return '';
  const value = turnstileWindow().__ZDOC_ENV__?.TURNSTILE_SITEKEY;
  return typeof value === 'string' ? value.trim() : '';
}

export function isEnglishChatTurnstileEnabled(site: unknown): boolean {
  return site !== 'zh-CN' && getTurnstileSitekey().length > 0;
}

export function hasChatTurnstilePassHint(): boolean {
  try {
    const until = Number(localStorage.getItem(PASS_HINT_KEY) || '0');
    return Number.isFinite(until) && until > Date.now();
  } catch {
    return false;
  }
}

export function rememberChatTurnstilePass(ttlMs = 25 * 60 * 1000): void {
  try {
    localStorage.setItem(PASS_HINT_KEY, String(Date.now() + ttlMs));
  } catch {
    // Private mode can reject storage; the next send will challenge again.
  }
}

export function clearChatTurnstilePassHint(): void {
  try {
    localStorage.removeItem(PASS_HINT_KEY);
  } catch {
    // Ignore storage failures; the missing hint simply forces a new token.
  }
}

function loadTurnstileScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Turnstile requires a browser'));
  }
  if (turnstileWindow().turnstile) return Promise.resolve();
  if (scriptPromise) return scriptPromise;
  scriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${SCRIPT_SRC}"]`);
    if (existing) {
      if (turnstileWindow().turnstile) {
        resolve();
        return;
      }
      existing.addEventListener('load', () => resolve(), {once: true});
      existing.addEventListener('error', () => reject(new Error('Turnstile script failed to load')), {once: true});
      return;
    }
    const script = document.createElement('script');
    script.src = SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Turnstile script failed to load'));
    document.head.appendChild(script);
  });
  return scriptPromise;
}

function ensureHost(): HTMLElement {
  let host = document.getElementById(HOST_ID);
  if (!host) {
    host = document.createElement('div');
    host.id = HOST_ID;
    host.setAttribute('aria-hidden', 'true');
    document.body.appendChild(host);
  }
  return host;
}

async function ensureWidget(): Promise<string> {
  await loadTurnstileScript();
  const api = turnstileWindow().turnstile;
  const sitekey = getTurnstileSitekey();
  if (!api || !sitekey) throw new Error('Turnstile is unavailable');
  if (widgetId) return widgetId;
  const host = ensureHost();
  widgetId = api.render(host, {
    sitekey,
    action: ACTION,
    appearance: 'interaction-only',
    execution: 'execute',
    callback: (token: string) => {
      pending?.resolve(token);
      pending = null;
    },
    'error-callback': () => {
      pending?.reject(new Error('Turnstile challenge failed'));
      pending = null;
    },
    'expired-callback': () => {
      pending?.reject(new Error('Turnstile token expired'));
      pending = null;
    },
  });
  return widgetId;
}

export async function getChatTurnstileToken(): Promise<string> {
  const id = await ensureWidget();
  const api = turnstileWindow().turnstile;
  if (!api) throw new Error('Turnstile is unavailable');
  api.reset(id);
  return new Promise((resolve, reject) => {
    pending = {resolve, reject};
    try {
      api.execute(id);
    } catch (error) {
      pending = null;
      reject(error instanceof Error ? error : new Error('Turnstile challenge failed'));
    }
  });
}

export function resetChatTurnstile(): void {
  const api = typeof window === 'undefined' ? undefined : turnstileWindow().turnstile;
  if (widgetId && api) {
    try {
      api.reset(widgetId);
    } catch {
      // A missing widget is recreated on the next send.
    }
  }
}
