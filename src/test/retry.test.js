import { test } from 'node:test'
import assert from 'node:assert/strict'
import { withRetry } from '../lib/retry.js'

// Mock timers own the clock, so a slow runner cannot change the times below.
test('retries until success, with one delay between attempts', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] })
  // Not the default of 100 ms, so a hardcoded default fails the test.
  const delayMs = 137
  const callTimes = []
  let resolvedAt
  const done = withRetry(
    async () => {
      callTimes.push(Date.now())
      if (callTimes.length < 3) throw new Error('nope')
      return 'ok'
    },
    { delayMs },
  ).then((result) => {
    resolvedAt = Date.now()
    return result
  })
  for (let ms = 0; ms <= 5 * delayMs && resolvedAt === undefined; ms++) {
    await new Promise(setImmediate)
    t.mock.timers.tick(1)
  }
  assert.notEqual(resolvedAt, undefined, `withRetry did not resolve within ${5 * delayMs} ms`)
  assert.equal(await done, 'ok')
  assert.deepEqual(callTimes, [0, delayMs, 2 * delayMs])
  assert.equal(resolvedAt, 2 * delayMs)
})
