import { test } from 'node:test'
import assert from 'node:assert/strict'
import { withRetry } from '../lib/retry.js'

test('retries until success', async (t) => {
  const delayMs = 100
  let calls = 0
  const started = performance.now()
  const result = await withRetry(
    async () => {
      calls++
      if (calls < 3) throw new Error('nope')
      return 'ok'
    },
    { delayMs },
  )
  const elapsed = performance.now() - started
  t.diagnostic(`elapsed ${elapsed.toFixed(1)} ms`)
  assert.equal(result, 'ok')
  assert.equal(calls, 3)
  // Two failures give two waits. The upper bound sits halfway to a third wait, so runner jitter
  // does not fail the test, but one extra wait or a longer backoff does.
  assert.ok(elapsed >= 2 * delayMs - 1, `waited ${elapsed} ms, expected 2 waits of ${delayMs} ms`)
  assert.ok(elapsed < 2.5 * delayMs, `took ${elapsed} ms, expected under ${2.5 * delayMs} ms`)
})
