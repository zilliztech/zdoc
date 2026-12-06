'use strict'

// Contract tests for the bounded turn pool (CA-WP10). The lanes depend on four properties:
// results keep input order whatever the completion order, at most `concurrency` turns run at
// once, a turn is not started once the budget is spent, and one failing unit never cancels the
// others or loses their results.

const test = require('node:test')
const assert = require('node:assert')

const { createTurnBudget, runBounded } = require('./bounded-turns')

const delay = ms => new Promise(resolve => setTimeout(resolve, ms))

test('returns results in input order even when later turns finish first', async() => {
    const items = [40, 1, 20, 0]
    const results = await runBounded(items, { concurrency: 4 }, async ms => {
        await delay(ms)
        return `slept:${ms}`
    })
    assert.deepEqual(results, [
        { value: 'slept:40' }, { value: 'slept:1' }, { value: 'slept:20' }, { value: 'slept:0' },
    ])
})

test('never runs more than the requested concurrency at once', async() => {
    let active = 0
    let peak = 0
    const items = Array.from({ length: 10 }, (_, index) => index)
    await runBounded(items, { concurrency: 3 }, async() => {
        active += 1
        peak = Math.max(peak, active)
        await delay(5)
        active -= 1
    })
    assert.equal(peak, 3)
})

test('a worker failure is recorded in place and does not cancel the other turns', async() => {
    const items = ['ok-1', 'boom', 'ok-2']
    const results = await runBounded(items, { concurrency: 3 }, async item => {
        if (item === 'boom') throw new Error('gateway exploded')
        return item
    })
    assert.equal(results[0].value, 'ok-1')
    assert.match(results[1].error.message, /gateway exploded/)
    assert.equal(results[2].value, 'ok-2')
})

test('a spent budget skips a turn instead of starting it', async() => {
    const clock = { now: 0 }
    const budget = createTurnBudget({ deadlineMs: 1000, minTurnMs: 100, now: () => clock.now })
    const started = []
    const results = await runBounded([1, 2, 3], { concurrency: 1, budget }, async item => {
        started.push(item)
        clock.now += 950   // the first turn consumes almost the whole budget
        return item * 10
    })
    assert.deepEqual(started, [1])
    assert.deepEqual(results, [{ value: 10 }, { skipped: 'deadline' }, { skipped: 'deadline' }])
})

test('turnTimeout is capped by what is left of the run', () => {
    const clock = { now: 0 }
    const budget = createTurnBudget({ deadlineMs: 10_000, minTurnMs: 1, now: () => clock.now })
    assert.equal(budget.turnTimeout(300_000), 10_000)
    clock.now = 9_000
    assert.equal(budget.turnTimeout(300_000), 1_000)
    clock.now = 12_000
    assert.equal(budget.turnTimeout(300_000), 1)
    assert.equal(budget.canStart(), false)
    assert.equal(budget.exceeded(), true)
})

test('a disabled budget never skips and passes the provider timeout through', () => {
    const budget = createTurnBudget({ deadlineMs: 0 })
    assert.equal(budget.enabled, false)
    assert.equal(budget.canStart(), true)
    assert.equal(budget.remaining(), Infinity)
    assert.equal(budget.turnTimeout(300_000), 300_000)
    assert.equal(budget.exceeded(), false)
})

test('rejects unusable wiring', async() => {
    assert.throws(() => createTurnBudget({ deadlineMs: -1 }), /TURN_BUDGET_DEADLINE/)
    await assert.rejects(runBounded([], { concurrency: 0 }, async() => {}), /TURN_POOL_CONCURRENCY/)
    await assert.rejects(runBounded([], { concurrency: 9 }, async() => {}), /TURN_POOL_CONCURRENCY/)
    await assert.rejects(runBounded([], { concurrency: 1 }, null), /TURN_POOL_WORKER/)
})