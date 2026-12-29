import test from 'node:test'
import assert from 'node:assert/strict'
import { parseModelJson, populateDocument } from './lib/document.js'
import { extractDocument } from './lib/extract.js'

process.env.CLAIMKIT_MODE = 'mock'

const payment = { id: 'doc_2', filename: '02_payment.png', mimeType: 'image/png' }

test('a valid retry replaces malformed output and completes extraction', async () => {
  const valid = '{"doc_type":"payment_receipt","amount":25000,"key_statements":[],"low_confidence_fields":[]}'
  const replies = ['{broken', valid]
  const doc = await populateDocument(payment, Buffer.alloc(0), async () => replies.shift())
  assert.equal(doc.status, 'extracted')
  assert.equal(doc.rawModelOutput, valid)
  assert.equal(doc.facts.find(fact => fact.field === 'amount').value, 25000)
})

test('malformed JSON retries once with the correction, then preserves the failed card', async () => {
  const prompts = []
  const result = await populateDocument(payment, Buffer.alloc(0), async file => {
    prompts.push(file.prompt)
    return '{broken'
  })
  assert.equal(prompts.length, 2)
  assert.equal(prompts[1], prompts[0] + '\nReturn valid JSON only. Your previous reply could not be parsed.')
  assert.equal(result.status, 'failed')
  assert.equal(result.id, payment.id)
  assert.equal(result.rawModelOutput, '{broken')
})

test('payment facts retain provenance and flag only the uncertain company', async () => {
  const doc = await populateDocument(payment, Buffer.alloc(0))
  assert.equal(doc.status, 'extracted')
  assert.equal(doc.docType, 'payment_receipt')
  assert.deepEqual(doc.keyStatements, ['UPI payment successful'])
  assert.equal(doc.facts.find(f => f.field === 'amount').value, 25000)
  for (const fact of doc.facts) {
    assert.equal(fact.sourceDocId, 'doc_2')
    assert.equal(fact.sourceFile, '02_payment.png')
  }
  assert.deepEqual(doc.facts.filter(f => f.confidence === 'low'), [{
    field: 'company_name', value: 'ExampleCart', sourceDocId: 'doc_2',
    sourceFile: '02_payment.png', confidence: 'low', confirmed: false,
  }])
})

test('an unknown image has no invented values and needs type confirmation', async () => {
  const data = await extractDocument({ originalname: 'random.png' })
  assert.deepEqual(data, {
    doc_type: 'other', company_name: null, order_id: null, product: null,
    amount: null, currency: null, payment_date: null, delivery_date: null,
    complaint_ref: null, key_statements: [], low_confidence_fields: ['doc_type'],
  })
})

test('reads a JSON object inside a Markdown fence', () => {
  const raw = '```json\n{"amount":25000}\n```'
  assert.deepEqual(parseModelJson(raw), { ok: true, data: { amount: 25000 } })
})
