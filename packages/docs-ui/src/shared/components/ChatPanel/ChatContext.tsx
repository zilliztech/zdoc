import React, {createContext, useContext, useState, useRef, useCallback, useEffect, useMemo} from 'react';
import {useLocation} from '@docusaurus/router';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import type {Source, ChatMessage, ChatHistoryEntry, AgentType, ConfidenceLevel, GroundingCitation} from './types';
import {getVisitorId} from './visitorIdentity';
import {createAgentStreamState, parseAgentStreamEvent, type AgentStreamUpdate} from './agentStream';
import {getChatAgentConfig} from './agentConfig';
import {createPageContextCache} from './pageContext';
import {
  clearChatTurnstilePassHint,
  getChatTurnstileToken,
  hasChatTurnstilePassHint,
  isEnglishChatTurnstileEnabled,
  rememberChatTurnstilePass,
  resetChatTurnstile,
} from './turnstile';
import {useDocsUiText} from '../../i18n/uiText';
import {durationBucket, trackEvent} from '../../utils/analytics';
export type {Source, FeedbackRating, ChatMessage, ChatHistoryEntry, AgentType, ConfidenceLevel, GroundingCitation} from './types';

export interface ContextChip {
  id: string;
  kind: 'text' | 'code';
  label: string;
  content: string;
  lang?: string;
}

export interface ChatContextValue {
  messages: ChatMessage[];
  setMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
  input: string;
  setInput: React.Dispatch<React.SetStateAction<string>>;
  isStreaming: boolean;
  send: (text: string) => Promise<void>;
  stop: () => void;
  prefetchPageContext: () => () => void;
  newChat: () => void;
  rateFeedback: (messageIndex: number, rating: 'up' | 'down') => void;
  chatHistory: ChatHistoryEntry[];
  activeChatId: string | null;
  loadChat: (id: string) => void;
  deleteChat: (id: string) => void;
  contextChips: ContextChip[];
  removeContextChip: (id: string) => void;
}

const ChatContext = createContext<ChatContextValue | null>(null);

export function useChatContext(): ChatContextValue {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error('useChatContext must be used within ChatProvider');
  return ctx;
}

function getPageContext(): string | undefined {
  const article = document.querySelector('article');
  if (!article) return undefined;
  return (article.textContent || '').slice(0, 6000);
}

function uuid(): string {
  // crypto.randomUUID() requires a secure context (HTTPS / localhost).
  // Fall back to crypto.getRandomValues() for plain HTTP origins.
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = (crypto.getRandomValues(new Uint8Array(1))[0] & 15) >> (c === 'x' ? 0 : 2);
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

const HISTORY_KEY = 'zd-chat-history';
const DEBUG_KEY = 'zd-chat-debug';

function summarizeClientText(text: string): {chars: number; bytes: number} {
  return {chars: text.length, bytes: new TextEncoder().encode(text).length};
}

/** The 404 page embeds the same chat surface as the docs shell; the body class
 * its layout effect sets is the only signal distinguishing the two, and it is
 * present well before any query can be submitted. */
export function chatSurface(): 'notfound' | 'panel' {
  return document.body.classList.contains('zd-notfound-page') ? 'notfound' : 'panel';
}

function summarizeClientValue(value: unknown, key?: string, sensitiveContainer = false): unknown {
  const normalized = key?.replace(/[^a-z0-9]/gi, '').toLowerCase();
  const nextSensitiveContainer = sensitiveContainer || Boolean(normalized && /payload|data|messages|content|text|query|response|answer|context|error/.test(normalized));
  if (typeof value === 'string') {
    if (normalized === 'userid' || normalized === 'sessionid' || normalized === 'conversationid') return '[redacted]';
    if (nextSensitiveContainer || value.length > 100) return summarizeClientText(value);
    return value;
  }
  if (Array.isArray(value)) {
    return {length: value.length, items: value.slice(0, 5).map(item => summarizeClientValue(item, key, nextSensitiveContainer))};
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value).slice(0, 20)) {
      out[k] = summarizeClientValue(v, k, nextSensitiveContainer);
    }
    return out;
  }
  return value;
}

function resolveChatDebugEnabled(defaultEnabled: boolean): boolean {
  try {
    const params = new URLSearchParams(window.location.search);
    const param = params.get('chatDebug');
    if (param === '1') localStorage.setItem(DEBUG_KEY, '1');
    if (param === '0') localStorage.setItem(DEBUG_KEY, '0');
    const stored = localStorage.getItem(DEBUG_KEY);
    if (stored === '1') return true;
    if (stored === '0') return false;
  } catch {}
  return defaultEnabled;
}

function loadHistory(): ChatHistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? (JSON.parse(raw) as ChatHistoryEntry[]) : [];
  } catch {
    return [];
  }
}

interface ChatProviderProps {
  chatEndpoint: string;
  debugDefault?: boolean;
  releaseChannel?: string;
  children: React.ReactNode;
}

export function ChatProvider({chatEndpoint, debugDefault = false, releaseChannel, children}: ChatProviderProps) {
  const {siteConfig, i18n} = useDocusaurusContext();
  const uiText = useDocsUiText();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [chatHistory, setChatHistory] = useState<ChatHistoryEntry[]>(() => loadHistory());
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [contextChips, setContextChips] = useState<ContextChip[]>([]);
  const contextChipsRef = useRef<ContextChip[]>([]);
  contextChipsRef.current = contextChips;
  const abortRef = useRef<AbortController | null>(null);
  const sessionIdRef = useRef<string | null>(null);
  const conversationIdRef = useRef<string | null>(null);
  const requestGenerationRef = useRef(0);
  const requestEndedRef = useRef(true);
  const cancelProgressRef = useRef<(() => void) | null>(null);

  useEffect(() => () => {
    cancelProgressRef.current?.();
    abortRef.current?.abort();
    requestGenerationRef.current += 1;
  }, []);
  const messagesRef = useRef(messages);
  messagesRef.current = messages;
  const activeChatIdRef = useRef(activeChatId);
  activeChatIdRef.current = activeChatId;
  const location = useLocation();
  const pageContextCache = useMemo(() => createPageContextCache(location.pathname),
    [location.pathname, i18n.currentLocale, siteConfig.customFields?.site, releaseChannel]);
  useEffect(() => pageContextCache.clear, [pageContextCache]);
  const debugEnabledRef = useRef(resolveChatDebugEnabled(debugDefault));
  const chatDebug = useCallback((event: string, data: Record<string, unknown> = {}) => {
    if (!debugEnabledRef.current) return;
    console.debug('[chat-debug]', {
      event,
      timestamp: new Date().toISOString(),
      ...summarizeClientValue(data) as Record<string, unknown>,
    });
  }, []);

  // Auto-save current chat to history when first assistant message arrives
  useEffect(() => {
    if (messages.length < 2) return;
    const hasAssistant = messages.some(m => m.role === 'assistant' && m.text);
    if (!hasAssistant) return;

    const firstUserMsg = messages.find(m => m.role === 'user');
    const title = firstUserMsg ? firstUserMsg.text.slice(0, 50) : uiText.chat.defaultHistoryTitle;

    if (activeChatIdRef.current) {
      setChatHistory(prev =>
        prev.map(entry =>
          entry.id === activeChatIdRef.current
            ? {
                ...entry,
                title,
                messages: messages.map(({status, busy, ...message}) => message),
                sessionId: sessionIdRef.current,
                conversationId: conversationIdRef.current,
              }
            : entry
        )
      );
    } else {
      const id = uuid();
      setActiveChatId(id);
      activeChatIdRef.current = id;
      setChatHistory(prev => [{
        id,
        title,
        messages: messages.map(({status, busy, ...message}) => message),
        createdAt: Date.now(),
        sessionId: sessionIdRef.current,
        conversationId: conversationIdRef.current,
      }, ...prev]);
    }
  }, [messages, uiText.chat.defaultHistoryTitle]);

  // Persist chat history to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(chatHistory));
    } catch { /* quota exceeded */ }
  }, [chatHistory]);

  const removeContextChip = useCallback((id: string) => {
    setContextChips(prev => prev.filter(c => c.id !== id));
  }, []);

  // Snippets pushed in from the doc (text selection / code block "Ask AI").
  useEffect(() => {
    const handler = (e: Event) => {
      const d = (e as CustomEvent).detail || {};
      if (!d.content) return;
      const chip: ContextChip = {
        id: uuid(),
        kind: d.kind === 'code' ? 'code' : 'text',
        label: String(d.label || d.content).replace(/\s+/g, ' ').trim(),
        content: String(d.content),
        lang: d.lang ? String(d.lang) : undefined,
      };
      setContextChips(prev =>
        prev.some(c => c.content === chip.content && c.kind === chip.kind) ? prev : [...prev, chip],
      );
    };
    document.addEventListener('ask-ai-context', handler);
    return () => document.removeEventListener('ask-ai-context', handler);
  }, []);

  const send = useCallback(async (text: string) => {
    if (!text.trim() || (abortRef.current && !requestEndedRef.current)) return;
    abortRef.current?.abort();
    requestEndedRef.current = false;

    // Fold any pending context chips into the outgoing message, then clear them.
    const chips = contextChipsRef.current;
    const contextPrefix = chips.length
      ? chips
          .map(c => (c.kind === 'code' ? `\`\`\`${c.lang || ''}\n${c.content}\n\`\`\`` : `> ${c.content}`))
          .join('\n\n') + '\n\n'
      : '';
    if (chips.length) setContextChips([]);
    const outgoing = contextPrefix + text;

    const userMessage: ChatMessage = {role: 'user', text: outgoing};
    const updatedMessages = [...messagesRef.current, userMessage, {role: 'assistant' as const, text: '', status: uiText.chat.readingPage, busy: true}];
    setMessages(updatedMessages);
    setInput('');
    setIsStreaming(true);

    const requestId = uuid();
    const generation = requestGenerationRef.current + 1;
    requestGenerationRef.current = generation;
    const startedAt = Date.now();
    const eventCounts: Record<string, number> = {};
    const debugPageContext = getPageContext();
    chatDebug('chat.client.send.started', {
      requestId,
      pagePath: location.pathname,
      messageCount: updatedMessages.length,
      userText: text,
      pageContext: debugPageContext,
    });
    trackEvent('ask_ai_query', {
      query_chars: text.length,
      has_context: chips.length > 0,
      surface: chatSurface(),
    });

    let controller: AbortController | null = null;
    const isCurrentRequest = () =>
      requestGenerationRef.current === generation && !controller?.signal.aborted;
    let progressTimer: ReturnType<typeof setTimeout> | undefined;
    let pendingProgress: {status: string; busy: boolean} | undefined;
    let loadingEnded = false;
    const clearProgressTimer = () => {
      clearTimeout(progressTimer);
      progressTimer = undefined;
      pendingProgress = undefined;
    };
    cancelProgressRef.current = clearProgressTimer;
    const updateLastAssistant = (patch: Partial<ChatMessage>) => {
      if (!isCurrentRequest()) return;
      setMessages(prev => {
        if (!isCurrentRequest()) return prev;
        const updated = [...prev];
        const last = updated[updated.length - 1];
        if (last && last.role === 'assistant') {
          updated[updated.length - 1] = {...last, ...patch};
        }
        return updated;
      });
    };

    const finishLoading = () => {
      clearProgressTimer();
      if (!isCurrentRequest() || loadingEnded) return;
      loadingEnded = true;
      requestEndedRef.current = true;
      updateLastAssistant({status: undefined, busy: false});
      setIsStreaming(false);
    };

    try {
      controller = new AbortController();
      abortRef.current = controller;
      if (!conversationIdRef.current) conversationIdRef.current = uuid();
      const conversationId = conversationIdRef.current;
      const {agentConfigCode, site} = getChatAgentConfig(siteConfig.customFields?.site);
      const pageContext = await pageContextCache.read(controller.signal);
      if (!isCurrentRequest()) return;
      updateLastAssistant({status: 'preparing', busy: true});
      const requestBody = {
        message: outgoing,
        user_id: getVisitorId(),
        session_id: sessionIdRef.current,
        conversationId,
        streaming_mode: 'token',
        site,
        agent_config: {agent_config_code: agentConfigCode},
        page_context: pageContext,
      };
      chatDebug('chat.client.fetch.started', {
        requestId,
        endpointPath: chatEndpoint,
        pagePath: location.pathname,
        hasSessionId: Boolean(sessionIdRef.current),
        conversationId,
        agentConfigCode,
      });
      const turnstileEnabled = isEnglishChatTurnstileEnabled(siteConfig.customFields?.site);
      const postChat = async (token?: string) => {
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream',
          'X-Request-ID': requestId,
          'X-Conversation-ID': conversationId,
        };
        if (token) headers['X-Turnstile-Token'] = token;
        return fetch(chatEndpoint, {
          method: 'POST',
          headers,
          body: JSON.stringify(requestBody),
          signal: controller.signal,
          credentials: 'same-origin',
        });
      };
      let turnstileToken: string | undefined;
      if (turnstileEnabled && !hasChatTurnstilePassHint()) {
        turnstileToken = await getChatTurnstileToken();
        if (!isCurrentRequest()) return;
      }
      let res = await postChat(turnstileToken);
      if (turnstileEnabled && res.status === 403 && !turnstileToken) {
        clearChatTurnstilePassHint();
        turnstileToken = await getChatTurnstileToken();
        if (!isCurrentRequest()) return;
        res = await postChat(turnstileToken);
      }
      if (turnstileEnabled) resetChatTurnstile();
      if (!isCurrentRequest()) return;
      chatDebug('chat.client.fetch.response', {
        requestId,
        status: res.status,
        contentType: res.headers.get('content-type'),
        serverRequestId: res.headers.get('x-request-id'),
      });

      if (!res.ok) {
        if (res.status === 403) clearChatTurnstilePassHint();
        const errorBody = await res.json().catch(() => ({}));
        const errorText = (errorBody as {detail?: string; error?: string}).detail
          || (errorBody as {error?: string}).error
          || (res.status === 403 ? uiText.chat.verificationFailed : uiText.chat.requestFailed(res.status));
        setMessages(prev => {
          const updated = [...prev];
          const last = updated[updated.length - 1];
          if (last && last.role === 'assistant') {
            updated[updated.length - 1] = {...last, text: errorText};
          }
          return updated;
        });
        chatDebug('chat.client.error', {requestId, status: res.status, error: errorText});
        trackEvent('ask_ai_completed', {
          status: 'error',
          duration_bucket: durationBucket(Date.now() - startedAt),
          surface: chatSurface(),
        });
        setIsStreaming(false);
        return;
      }

      const reader = res.body?.getReader();
      if (!reader) throw new Error('No response body');

      const decoder = new TextDecoder();
      let buffer = '';
      let assistantText = '';
      let currentEvent = '';
      const streamState = createAgentStreamState();
      let sourceCount = 0;
      let confidence: ConfidenceLevel | undefined;
      let agentType: AgentType | undefined;

      const applyUpdate = (update: AgentStreamUpdate) => {
        if (!isCurrentRequest()) return;
        if (update.type === 'session') {
          sessionIdRef.current = update.sessionId;
          return;
        }
        if (update.type === 'text') {
          assistantText += update.text;
          clearProgressTimer();
          updateLastAssistant({text: assistantText, status: undefined, busy: false});
          return;
        }
        if (update.type === 'agent') {
          agentType = update.agentType;
          updateLastAssistant({agent: update.name, agentType: update.agentType});
          return;
        }
        if (update.type === 'status') {
          if (loadingEnded) return;
          if (pendingProgress?.status === update.status && pendingProgress.busy === update.busy) return;
          clearProgressTimer();
          const applyStatus = () => {
            if (!isCurrentRequest() || loadingEnded) return;
            updateLastAssistant({status: update.status, busy: update.busy});
          };
          pendingProgress = {status: update.status, busy: update.busy};
          if (update.busy) progressTimer = setTimeout(applyStatus, 150);
          else applyStatus();
          return;
        }
        if (update.type === 'tool-call') {
          updateLastAssistant({toolCallCount: update.count});
          return;
        }
        if (update.type === 'sources') {
          sourceCount = update.sources.length;
          updateLastAssistant({sources: update.sources});
          return;
        }
        if (update.type === 'grounding') {
          updateLastAssistant({grounding: update.citations});
          return;
        }
        if (update.type === 'confidence') {
          confidence = update.level;
          updateLastAssistant({confidence: update.level});
          return;
        }
        if (update.type === 'error') {
          finishLoading();
          if (!assistantText) {
            assistantText = update.message;
            updateLastAssistant({text: assistantText, status: undefined});
          } else {
            updateLastAssistant({status: undefined});
          }
          return;
        }
        finishLoading();
      };

      while (true) {
        const {done, value} = await reader.read();
        if (!isCurrentRequest()) break;
        if (done) {
          if (buffer.trim()) {
            buffer += '\n';
          }
        } else {
          buffer += decoder.decode(value, {stream: true});
          chatDebug('chat.client.sse.chunk', {requestId, bytes: value.byteLength, bufferChars: buffer.length});
        }

        const lines = buffer.split('\n');
        buffer = done ? '' : (lines.pop() || '');

        for (const line of lines) {
            if (line.startsWith('event: ')) {
            currentEvent = line.slice(7).trim();
          } else if (line.startsWith('data: ')) {
            const data = line.slice(6).trim();
            const eventName = currentEvent;
            currentEvent = '';
            let parsedForDebug: unknown = data;
            try { parsedForDebug = JSON.parse(data); } catch {}
            const effectiveEvent = eventName || (data === '[DONE]'
              ? 'done'
              : parsedForDebug && typeof parsedForDebug === 'object' && 'type' in parsedForDebug
                ? String((parsedForDebug as {type?: unknown}).type || '')
                : '');
            eventCounts[effectiveEvent] = (eventCounts[effectiveEvent] || 0) + 1;
            chatDebug('chat.client.sse.event', {requestId, sseEvent: effectiveEvent, payload: parsedForDebug});
            for (const update of parseAgentStreamEvent(eventName, data, streamState)) {
              if (!isCurrentRequest()) break;
              if (update.type === 'text') {
                chatDebug('chat.client.delta.applied', {
                  requestId,
                  deltaChars: update.text.length,
                  assistantChars: assistantText.length + update.text.length,
                });
              }
              applyUpdate(update);
            }
          }
        }

        if (done) break;
      }

      chatDebug('chat.client.completed', {
        requestId,
        durationMs: Date.now() - startedAt,
        eventCounts,
        assistantText,
        sourceCount,
        confidence,
        agentType,
      });
      if (turnstileEnabled) rememberChatTurnstilePass();
      trackEvent('ask_ai_completed', {
        status: 'completed',
        duration_bucket: durationBucket(Date.now() - startedAt),
        source_count: sourceCount,
        surface: chatSurface(),
      });
    } catch (err: unknown) {
      if (!isCurrentRequest() || (err instanceof DOMException && err.name === 'AbortError')) {
        // User cancelled
      } else {
        const errorMsg = err instanceof Error && /Turnstile/i.test(err.message)
          ? uiText.chat.verificationFailed
          : (err instanceof Error ? err.message : uiText.chat.requestFailed(0));
        chatDebug('chat.client.error', {requestId, error: errorMsg});
        trackEvent('ask_ai_completed', {
          status: 'error',
          duration_bucket: durationBucket(Date.now() - startedAt),
          surface: chatSurface(),
        });
        finishLoading();
        setMessages(prev => [...prev, {role: 'assistant', text: uiText.chat.unexpectedError(errorMsg)}]);
      }
    } finally {
      finishLoading();
      if (requestGenerationRef.current === generation) {
        cancelProgressRef.current = null;
        setIsStreaming(false);
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
      }
    }
  }, [chatDebug, chatEndpoint, location.pathname, pageContextCache, siteConfig.customFields?.site, uiText.chat]);

  const rateFeedback = useCallback((messageIndex: number, rating: 'up' | 'down') => {
    // Feedback is analytics-only since the chat-proxy /api/feedback backend
    // was retired; ask_ai_feedback in GA4 is the durable record. Fired outside
    // the state updater so StrictMode double-invocation cannot double-count it.
    trackEvent('ask_ai_feedback', {rating, surface: chatSurface()});
    setMessages(prev => {
      const updated = [...prev];
      const msg = updated[messageIndex];
      if (!msg || msg.role !== 'assistant') return prev;
      updated[messageIndex] = {...msg, feedback: msg.feedback === rating ? null : rating};
      return updated;
    });
  }, []);

  const stop = useCallback(() => {
    const sessionId = sessionIdRef.current;
    const conversationId = conversationIdRef.current;
    if (sessionId && conversationId) {
      void fetch(`${chatEndpoint.replace(/\/+$/, '')}/interrupt`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Conversation-ID': conversationId,
        },
        body: JSON.stringify({session_id: sessionId, conversationId}),
        keepalive: true,
      }).catch(() => {});
    }
    cancelProgressRef.current?.();
    requestGenerationRef.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
    setMessages(prev => prev.map((message, index) =>
      index === prev.length - 1 && message.role === 'assistant'
        ? {...message, status: undefined, busy: false}
        : message,
    ));
  }, [chatEndpoint]);

  const newChat = useCallback(() => {
    cancelProgressRef.current?.();
    requestGenerationRef.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;
    setMessages([]);
    setInput('');
    setIsStreaming(false);
    setActiveChatId(null);
    sessionIdRef.current = null;
    conversationIdRef.current = null;
  }, []);

  const loadChat = useCallback((id: string) => {
    cancelProgressRef.current?.();
    requestGenerationRef.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;
    const entry = chatHistory.find(e => e.id === id);
    if (!entry) return;
    setMessages([...entry.messages]);
    setActiveChatId(id);
    setInput('');
    setIsStreaming(false);
    sessionIdRef.current = entry.sessionId ?? null;
    conversationIdRef.current = entry.conversationId ?? null;
  }, [chatHistory]);

  // Listen for chat-send events from the search bar / DocRoot
  useEffect(() => {
    const handler = (e: Event) => {
      const query = (e as CustomEvent).detail?.query;
      if (query) {
        setInput(query);
        // Send on next tick after input is set
        setTimeout(() => send(query), 0);
      }
    };
    document.addEventListener('chat-send', handler);
    return () => document.removeEventListener('chat-send', handler);
  }, [setInput, send]);

  const deleteChat = useCallback((id: string) => {
    setChatHistory(prev => prev.filter(e => e.id !== id));
    if (activeChatIdRef.current === id) {
      cancelProgressRef.current?.();
      requestGenerationRef.current += 1;
      abortRef.current?.abort();
      abortRef.current = null;
      setIsStreaming(false);
      setMessages([]);
      setActiveChatId(null);
      setInput('');
      sessionIdRef.current = null;
      conversationIdRef.current = null;
    }
  }, []);

  return (
    <ChatContext.Provider value={{messages, setMessages, input, setInput, isStreaming, send, stop, prefetchPageContext: pageContextCache.prefetch, newChat, rateFeedback, chatHistory, activeChatId, loadChat, deleteChat, contextChips, removeContextChip}}>
      {children}
    </ChatContext.Provider>
  );
}
