import assert from 'node:assert/strict'
import test from 'node:test'
import { createSaveQueue } from './save-queue.ts'

test('a question deletion waits for a pending save and later reorder waits for deletion', async () => {
  const queue = createSaveQueue()
  let release: () => void = () => {}
  const gate = new Promise<void>(resolve => { release = resolve })
  let stored = 'initial'
  const save = queue.enqueue(async () => { await gate; stored = 'saved' })
  const deletion = queue.enqueue(async () => { assert.equal(stored, 'saved'); stored = 'deleted' })
  const order = queue.enqueue(async () => { assert.equal(stored, 'deleted'); stored = 'ordered' })
  await Promise.resolve()
  assert.equal(stored, 'initial')
  release()
  await Promise.all([save, deletion, order])
  assert.equal(stored, 'ordered')
})

test('a failed save reaches the caller and does not prevent the next retry', async () => {
  const queue = createSaveQueue()
  let stored = ''
  const failed = queue.enqueue(async () => { throw new Error('offline') })
  const retry = queue.enqueue(async () => { stored = 'retried'; return stored })
  await assert.rejects(failed, /offline/)
  assert.equal(await retry, 'retried')
  assert.equal(stored, 'retried')
})
