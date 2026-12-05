'use strict'

// Bounded parallel model turns with a wall-clock budget (CA-WP10).
//
// The two cloud proposal lanes drafted one page per paid turn, strictly serially, inside a
// 30–45 minute job cap. A group with several pages could spend the whole budget before the last
// pages were reached, and because the artifacts are written once at the end, a job killed at the
// cap delivered nothing — "runs every day, delivers every day nothing".
//
// This helper gives the lanes two knobs that keep a run inside its job:
//
//   - `concurrency`: first turns in flight at once. Every unit owns an isolated sandbox, so the
//     turns share no file state; the caller's acceptance, id dedupe and report order stay
//     serial and deterministic because results come back in input order, not completion order.
//   - `deadlineMs`: a soft wall clock. A turn is not started once the remaining budget is below
//     `minTurnMs`, and `turnTimeout` caps one provider timeout to what is left, so a single slow
//     turn cannot consume the rest of the job.
//
// A skipped item is reported as `{ skipped: 'deadline' }` and a thrown worker as `{ error }`;
// the pool never rejects, so one unit's failure cannot cancel its siblings or lose the run's
// partial delivery.

const DEFAULT_MIN_TURN_MS = 60_000
const MAX_CONCURRENCY = 8

function fail(code, message) {
    throw new Error(`${code}: ${message}`)
}

/**
 * The run's wall-clock budget. `deadlineMs <= 0` disables it (an unopened local run keeps the
 * provider timeout as its only bound), which is also what makes the helper usable in tests.
 */
function createTurnBudget({ deadlineMs = 0, minTurnMs = DEFAULT_MIN_TURN_MS, now = Date.now } = {}) {
    if (!Number.isFinite(deadlineMs) || deadlineMs < 0) fail('TURN_BUDGET_DEADLINE', String(deadlineMs))
    if (!Number.isFinite(minTurnMs) || minTurnMs < 0) fail('TURN_BUDGET_MIN_TURN', String(minTurnMs))
    const startedAt = now()
    const deadlineAt = deadlineMs > 0 ? startedAt + deadlineMs : 0
    const remaining = () => (deadlineAt === 0 ? Infinity : Math.max(0, deadlineAt - now()))
    return {
        startedAt,
        deadlineAt,
        enabled: deadlineAt > 0,
        remaining,
        exceeded: () => deadlineAt > 0 && now() >= deadlineAt,
        /** May a turn of at least `minMs` start now? Always true when the budget is disabled. */
        canStart: (minMs = minTurnMs) => deadlineAt === 0 || remaining() >= minMs,
        /**
         * The timeout to hand one provider turn: never more than what is left of the run, so a
         * slow turn aborts while there is still time to write the artifacts.
         */
        turnTimeout: defaultMs => (deadlineAt === 0 ? defaultMs : Math.max(1, Math.min(defaultMs, remaining()))),
    }
}

/**
 * Run `worker(item, index, budget)` over `items` with at most `concurrency` in flight, results in
 * input order. `worker` owns its own retries; the pool only decides when a turn may start.
 */
async function runBounded(items, { concurrency = 1, budget = createTurnBudget() } = {}, worker) {
    if (typeof worker !== 'function') fail('TURN_POOL_WORKER', 'worker must be a function')
    if (!Number.isInteger(concurrency) || concurrency < 1 || concurrency > MAX_CONCURRENCY) {
        fail('TURN_POOL_CONCURRENCY', `concurrency must be an integer from 1 to ${MAX_CONCURRENCY}, got ${concurrency}`)
    }
    const results = new Array(items.length)
    let next = 0
    const width = Math.max(1, Math.min(concurrency, items.length))
    const runners = Array.from({ length: width }, async() => {
        for (;;) {
            const index = next
            next += 1
            if (index >= items.length) return
            const item = items[index]
            if (!budget.canStart()) {
                results[index] = { skipped: 'deadline' }
                continue
            }
            try {
                results[index] = { value: await worker(item, index, budget) }
            } catch (error) {
                results[index] = { error: error instanceof Error ? error : new Error(String(error)) }
            }
        }
    })
    await Promise.all(runners)
    return results
}

module.exports = {
    DEFAULT_MIN_TURN_MS,
    MAX_CONCURRENCY,
    createTurnBudget,
    runBounded,
}