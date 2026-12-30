// English-site chat Turnstile gate for nginx njs (js_content).
//
// /api/chat calls this through auth_request before proxying to docs_agent.
// A missing or disabled runtime file leaves chat open so local/UAT images
// still boot before operators inject TURNSTILE_SECRET. Once the secret is
// present the gate fails closed: a valid signed pass cookie, or a fresh
// Turnstile token that Siteverify accepts for action=chat and an allowlisted
// hostname, is required. Tokens are single-use; a successful check issues a
// short-lived HttpOnly cookie so later messages in the same browser session
// do not need another challenge. nginx copies that Set-Cookie from the
// js_content auth subrequest with $sent_http_set_cookie.

import crypto from 'crypto';
import fs from 'fs';

const RUNTIME_PATH = '/etc/nginx/njs/turnstile-runtime.conf';
const COOKIE_NAME = 'zd_chat_pass';
const TOKEN_HEADER = 'X-Turnstile-Token';
const EXPECTED_ACTION = 'chat';
const MAX_TOKEN_LENGTH = 2048;
const SITEVERIFY_URI = '/_internal/turnstile-siteverify';

function readRuntime() {
  let raw;
  try {
    raw = fs.readFileSync(RUNTIME_PATH, 'utf8');
  } catch (err) {
    return {enabled: false, secret: '', hostnames: [], ttlSeconds: 1800};
  }

  const values = {};
  const lines = String(raw).split('\n');
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].trim();
    if (!line || line.charAt(0) === '#') continue;
    const splitAt = line.indexOf('=');
    if (splitAt <= 0) continue;
    values[line.slice(0, splitAt)] = line.slice(splitAt + 1);
  }

  const secret = values.secret || '';
  const hostnames = String(values.hostnames || '')
    .split(',')
    .map((hostname) => hostname.trim())
    .filter(Boolean);
  const ttlSeconds = parseInt(values.ttl || '1800', 10);
  return {
    enabled: values.enabled === '1' && secret.length > 0 && hostnames.length > 0,
    secret: secret,
    hostnames: hostnames,
    ttlSeconds: ttlSeconds > 0 ? ttlSeconds : 1800,
  };
}

function hmacHex(secret, payload) {
  return crypto.createHmac('sha256', secret).update(payload).digest('hex');
}

function safeEqual(left, right) {
  if (typeof left !== 'string' || typeof right !== 'string' || left.length !== right.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < left.length; i += 1) {
    diff |= left.charCodeAt(i) ^ right.charCodeAt(i);
  }
  return diff === 0;
}

function headerValue(r, name) {
  const headers = r.headersIn;
  if (headers[name]) return String(headers[name]);
  const lower = name.toLowerCase();
  for (const key in headers) {
    if (String(key).toLowerCase() === lower) return String(headers[key]);
  }
  return '';
}

function cookieValue(r) {
  const header = headerValue(r, 'Cookie');
  const parts = String(header).split(';');
  for (let i = 0; i < parts.length; i += 1) {
    const part = parts[i].trim();
    if (part.indexOf(COOKIE_NAME + '=') === 0) {
      return part.slice(COOKIE_NAME.length + 1);
    }
  }
  return '';
}

function issueCookie(runtime) {
  const expiresAt = Math.floor(Date.now() / 1000) + runtime.ttlSeconds;
  const payload = 'v1.' + expiresAt;
  return payload + '.' + hmacHex(runtime.secret, payload);
}

function cookieIsValid(runtime, value) {
  if (!value) return false;
  const parts = String(value).split('.');
  if (parts.length !== 3 || parts[0] !== 'v1') return false;
  const expiresAt = parseInt(parts[1], 10);
  if (!expiresAt || expiresAt <= Math.floor(Date.now() / 1000)) return false;
  const payload = 'v1.' + parts[1];
  return safeEqual(parts[2], hmacHex(runtime.secret, payload));
}

function setPassCookie(r, runtime) {
  const forwardedProto = headerValue(r, 'X-Forwarded-Proto');
  const secure = (r.variables.https === 'on' || forwardedProto === 'https')
    ? '; Secure'
    : '';
  r.headersOut['Set-Cookie'] =
    COOKIE_NAME + '=' + issueCookie(runtime) +
    '; Max-Age=' + runtime.ttlSeconds +
    '; Path=/api/chat; HttpOnly; SameSite=Lax' + secure;
}

function deny(r) {
  r.headersOut['Content-Type'] = 'application/json';
  r.return(403, '{"detail":"Chat verification failed. Please try again."}');
}

function allow(r, runtime) {
  setPassCookie(r, runtime);
  r.return(204);
}

function tokenFromRequest(r) {
  return headerValue(r, TOKEN_HEADER);
}

function clientIp(r) {
  return r.variables.chat_client || r.remoteAddress || '';
}

async function verifyToken(r, runtime, token) {
  const body =
    'secret=' + encodeURIComponent(runtime.secret) +
    '&response=' + encodeURIComponent(token) +
    '&remoteip=' + encodeURIComponent(clientIp(r));
  const reply = await r.subrequest(SITEVERIFY_URI, {
    method: 'POST',
    body: body,
  });
  if (reply.status !== 200) return false;
  let result;
  try {
    result = JSON.parse(reply.responseText);
  } catch (err) {
    return false;
  }
  return result &&
    result.success === true &&
    result.action === EXPECTED_ACTION &&
    runtime.hostnames.indexOf(result.hostname) !== -1;
}

async function verify(r) {
  const runtime = readRuntime();
  if (!runtime.enabled) {
    r.return(204);
    return;
  }

  if (cookieIsValid(runtime, cookieValue(r))) {
    allow(r, runtime);
    return;
  }

  const token = tokenFromRequest(r);
  if (!token || token.length > MAX_TOKEN_LENGTH) {
    deny(r);
    return;
  }

  try {
    if (await verifyToken(r, runtime, token)) {
      allow(r, runtime);
      return;
    }
  } catch (err) {
    deny(r);
    return;
  }
  deny(r);
}

export default {verify};
