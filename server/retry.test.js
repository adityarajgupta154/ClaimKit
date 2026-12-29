import test from 'node:test'
import assert from 'node:assert/strict'
import { populateDocument } from './lib/document.js'

// Stub the SDK transport. Never read a real key or send a request.
process.env.CLAIMKIT_MODE = 'live'
process.env.GEMINI_API_KEY = 'test-only'
process.env.GEMMA_MODEL = 'gemma-4-26b-a4b-it'
const doc = { id: 'example', filename: 'receipt.png', mimeType: 'image/png' }

test('a timed-out attempt can recover with a fresh request', async t => {
  const calls = []
  t.mock.method(globalThis, 'fetch', async url => {
    calls.push(String(url))
    if (calls.length === 1) throw new DOMException('Timed out', 'TimeoutError')
    const text = JSON.stringify({ doc_type: 'payment_receipt', amount: 54990,
      key_statements: [], low_confidence_fields: [] })
    return Response.json({ candidates: [{ content: { parts: [{ text }] } }] })
  })
  const result = await populateDocument(doc, Buffer.alloc(1))
  assert.equal(result.status, 'extracted')
  assert.equal(calls.length, 2)
  assert.match(calls[1], /gemma-4-31b-it/)
  assert.equal(result.facts.find(f => f.field === 'amount').value, 54990)
})

test('busy Gemma recovers on the next attempt', async t => {
  let calls = 0
  t.mock.method(globalThis, 'fetch', async () => {
    if (++calls === 1) return Response.json({ error: { code: 503, message: 'busy' } }, { status: 503 })
    const text = JSON.stringify({ doc_type: 'invoice', amount: 54990, key_statements: [], low_confidence_fields: [] })
    return Response.json({ candidates: [{ content: { parts: [{ text }] } }] })
  })
  assert.equal((await populateDocument(doc, Buffer.alloc(1))).status, 'extracted')
  assert.equal(calls, 2)
})

test('invalid credentials are not retried', async t => {
  const request = t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ error: { code: 403, message: 'denied' } }, { status: 403 }))
  await assert.rejects(populateDocument(doc, Buffer.alloc(1)), { status: 403 })
  assert.equal(request.mock.callCount(), 1)
})
