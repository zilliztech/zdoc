const fetch = require('node-fetch')

const FEISHU_RETRY_ATTEMPTS = parseInt(process.env.FEISHU_RETRY_ATTEMPTS || '5', 10)
const FEISHU_RETRY_DELAY_MS = parseInt(process.env.FEISHU_RETRY_DELAY_MS || '1000', 10)
const FEISHU_RATE_LIMIT_FALLBACK_MS = parseInt(process.env.FEISHU_RATE_LIMIT_FALLBACK_MS || '60000', 10)

function shortError(err) {
    return err?.stack || err?.message || String(err)
}

function isRetryableFetchError(err) {
    return [
        'ECONNRESET',
        'ETIMEDOUT',
        'ERR_STREAM_PREMATURE_CLOSE',
        'ERR_INVALID_CHAR',
        // node-fetch AbortError from the per-attempt timeoutMs signal: a timed-out
        // attempt must be retried with a fresh window, not fail the caller.
    ].includes(err?.code) || ['system', 'request-timeout', 'body-timeout', 'aborted'].includes(err?.type)
}

const FEISHU_RATE_LIMIT_CODES = [99991400, 1254290]
const FEISHU_TRANSIENT_BITABLE_CODES = [1254607, 1254002, 1254291]

function shouldRetryJsonResponse(res, json) {
    // 1254607 (data not ready), 1254002 (generic bitable Fail), 1254290
    // (bitable TooManyRequest), and 1254291 (bitable write conflict) are
    // transient bitable-side failures observed under request pressure;
    // permanent request errors like 1254000 must keep failing closed on the
    // first attempt.
    return res.status === 429
        || res.status >= 500
        || FEISHU_RATE_LIMIT_CODES.includes(json?.code)
        || FEISHU_TRANSIENT_BITABLE_CODES.includes(json?.code)
        || json?.status === 429
}

function parseRetryAfterHeader(value) {
    if (!value) return null

    const seconds = Number(value)
    if (Number.isFinite(seconds)) {
        return seconds > 0 ? seconds * 1000 : null
    }

    const timestamp = Date.parse(value)
    if (Number.isFinite(timestamp)) {
        return Math.max(timestamp - Date.now(), 0)
    }

    return null
}

function isFeishuFrequencyLimit(body) {
    return body && typeof body === 'object' && FEISHU_RATE_LIMIT_CODES.includes(body.code)
}

function retryAfterMs(res, attempt, body) {
    const reset = res?.headers?.get?.('x-ogw-ratelimit-reset')
    const retryAfter = res?.headers?.get?.('retry-after')
    const headerDelay = parseRetryAfterHeader(reset) ?? parseRetryAfterHeader(retryAfter)

    if (headerDelay !== null) {
        return headerDelay
    }

    if (res?.status === 429 || body?.status === 429 || isFeishuFrequencyLimit(body)) {
        return FEISHU_RATE_LIMIT_FALLBACK_MS
    }

    return FEISHU_RETRY_DELAY_MS * attempt
}

async function wait(duration) {
    return new Promise((resolve) => {
        setTimeout(resolve, duration)
    })
}

function requestOptions(options={}) {
    return {
        compress: false,
        ...options,
        headers: {
            // Avoid node-fetch Gunzip failures from truncated compressed responses.
            'Accept-Encoding': 'identity',
            ...options.headers,
        },
    }
}

function responsePreview(body) {
    if (typeof body === 'string') {
        return body ? `: ${body.slice(0, 300)}` : ''
    }

    if (body && typeof body === 'object') {
        const details = []
        if (body.code !== undefined) details.push(`code=${body.code}`)
        if (body.status !== undefined) details.push(`status=${body.status}`)
        if (body.msg !== undefined) details.push(`msg=${body.msg}`)
        if (body.message !== undefined && body.message !== body.msg) details.push(`message=${body.message}`)
        if (details.length > 0) return `: ${details.join(' ')}`
        return `: ${JSON.stringify(body).slice(0, 300)}`
    }

    return ''
}

async function retryFetchBody(url, options, label, readBody, shouldRetryResult=() => false) {
    if (options?.signal && options?.timeoutMs) {
        throw new Error('options.signal cannot be combined with options.timeoutMs; the per-attempt timeout owns the abort signal')
    }
    let lastError

    for (let attempt = 1; attempt <= FEISHU_RETRY_ATTEMPTS; attempt++) {
        // options.timeoutMs bounds one attempt (headers plus body read). Each
        // attempt gets a fresh AbortController so a timed-out attempt retries
        // with a new window instead of an already-aborted signal.
        const { timeoutMs, ...requestInit } = requestOptions(options)
        const controller = timeoutMs ? new AbortController() : null
        const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null
        try {
            const res = await fetch(url, controller ? { ...requestInit, signal: controller.signal } : requestInit)
            const body = await readBody(res)
            if (res.status === 429 || res.status >= 500 || shouldRetryResult(res, body)) {
                const err = new Error(`retryable response ${res.status}${responsePreview(body)}`)
                err.retryDelayMs = retryAfterMs(res, attempt, body)
                throw err
            }

            return body
        } catch (err) {
            lastError = err
            // The attempt is over: retire its window before the backoff wait so
            // the timer cannot fire into the retry delay.
            if (timer) clearTimeout(timer)
            const retryable = err.retryDelayMs !== undefined || isRetryableFetchError(err)

            if (!retryable || attempt === FEISHU_RETRY_ATTEMPTS) {
                break
            }

            const delay = err.retryDelayMs ?? (FEISHU_RETRY_DELAY_MS * attempt)
            process.stderr.write(
                `[fetch-lark-docs] ${label} failed on attempt ${attempt}/${FEISHU_RETRY_ATTEMPTS}; retrying in ${delay}ms: ${shortError(err)}\n`
            )
            await wait(delay)
        } finally {
            if (timer) clearTimeout(timer)
        }
    }

    throw lastError
}

async function fetchTextWithRetry(url, options={}, label=url) {
    return await retryFetchBody(url, options, label, async (res) => await res.text())
}

async function fetchJsonWithRetry(url, options={}, label=url, shouldRetryJson=shouldRetryJsonResponse) {
    return await retryFetchBody(url, options, label, async (res) => {
        const text = await res.text()
        if (!text) return {}

        try {
            return JSON.parse(text)
        } catch (parseError) {
            if (!shouldRetryJsonResponse(res, null)) {
                throw parseError
            }
            return {}
        }
    }, shouldRetryJson)
}

async function fetchBufferWithRetry(url, options={}, label=url) {
    return await retryFetchBody(url, options, label, async (res) => await res.buffer())
}

async function fetchFeishuJsonWithRetry(url, options={}, label=url) {
    return await fetchJsonWithRetry(url, {
        ...options,
        headers: {
            'Content-Type': 'application/json; charset=utf-8',
            ...options.headers,
        },
    }, label, shouldRetryJsonResponse)
}

async function fetchFeishuBufferWithRetry(url, options={}, label=url) {
    return await fetchBufferWithRetry(url, options, label)
}

module.exports = {
    fetchBufferWithRetry,
    fetchFeishuBufferWithRetry,
    fetchFeishuJsonWithRetry,
    fetchJsonWithRetry,
    fetchTextWithRetry,
    isRetryableFetchError,
}
