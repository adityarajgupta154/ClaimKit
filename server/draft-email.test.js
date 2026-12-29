import test from 'node:test'
import assert from 'node:assert/strict'
import { draftEmail, redact } from './lib/draft-email.js'

test('refund letter uses the chosen date, preserves IDs and omits placeholders and unsupported claims', () => {
  function file(id, values) {
    const filename = id + '.png'
    const facts = Object.entries(values).map(([field, value]) => ({
      field, value, sourceDocId: id, sourceFile: filename, confidence: 'high',
    }))
    return { id, filename, facts, status: 'extracted' }
  }
  const documents = [
    file('order', { order_id: 'OD33124567890123456', delivery_date: '2026-12-05', amount: 54990, currency: 'INR' }),
    file('support', { delivery_date: '2026-12-08', complaint_ref: 'RF38901245' }),
  ]
  const conflicts = [{ field: 'delivery_date', sourceDocIdA: 'order', sourceDocIdB: 'support', resolution: '2026-12-08' }]
  const timeline = documents.map(doc => ({
    id: doc.id + ':delivery_date', sourceDocId: doc.id, verified: true,
    date: doc.facts.find(f => f.field === 'delivery_date').value, label: 'Expected delivery',
  }))
  const { subject, emailDraft } = draftEmail({ documents, timeline, conflicts }, null, 'Refund not received')
  assert.equal(subject, 'Refund not received | Order OD33124567890123456 | Ref RF38901245')
  assert.match(emailDraft, /INR 54,990/)
  assert.match(emailDraft, /08 Dec 2026 - Expected delivery \(Annexure B\)/)
  assert.match(emailDraft, /original payment method/)
  assert.doesNotMatch(emailDraft, /05 Dec 2026|\[|\]|payment of|reported non-delivery/)
})

test('redact masks formatted Aadhaar, cards and long bank numbers without touching dates, short IDs or preserved order IDs', () => {
  assert.equal(redact('Aadhaar 1234 5678 9012'), 'Aadhaar •••• 9012')
  assert.equal(redact('Aadhaar 1234-5678-9012'), 'Aadhaar •••• 9012')
  assert.equal(redact('Card 4111-1111-1111-4242'), 'Card •••• 4242')
  assert.equal(redact('Card 4111 1111 1111 4242'), 'Card •••• 4242')
  assert.equal(redact('Account 987654321012'), 'Account ••••1012')
  assert.equal(redact('Order OD33124567890123456', ['OD33124567890123456']), 'Order OD33124567890123456')
  assert.equal(redact('Date 2026-12-05 Ticket TKT-9931'), 'Date 2026-12-05 Ticket TKT-9931')
})

test('draftEmail writes a formal complaint using only confirmed facts and verified PRD §11 rules', () => {
  const doc1 = {
    id: 'd1',
    filename: 'ClaimKit_Demo_Invoice.png',
    docType: 'invoice',
    status: 'extracted',
    facts: [
      { field: 'company_name', value: 'Flipkart', sourceDocId: 'd1', sourceFile: 'ClaimKit_Demo_Invoice.png', confidence: 'high', confirmed: false },
      { field: 'order_id', value: 'OD33124567890123456', sourceDocId: 'd1', sourceFile: 'ClaimKit_Demo_Invoice.png', confidence: 'high', confirmed: false },
      { field: 'product', value: 'Lenovo IdeaPad Gaming 3', sourceDocId: 'd1', sourceFile: 'ClaimKit_Demo_Invoice.png', confidence: 'high', confirmed: false },
      { field: 'amount', value: 54990, sourceDocId: 'd1', sourceFile: 'ClaimKit_Demo_Invoice.png', confidence: 'high', confirmed: false },
      { field: 'currency', value: 'INR', sourceDocId: 'd1', sourceFile: 'ClaimKit_Demo_Invoice.png', confidence: 'high', confirmed: false },
    ],
  }
  const result = draftEmail({
    documents: [doc1],
    conflicts: [],
    timeline: [{ id: 'd1:order_date', date: '2026-12-01', label: 'Order placed', sourceDocId: 'd1', verified: true }],
  }, '2026-12-01')
  assert.match(result.subject, /OD33124567890123456/)
  assert.match(result.emailDraft, /OD33124567890123456/)
  assert.match(result.emailDraft, /INR 54,990/)
  assert.match(result.emailDraft, /03 Dec 2026/)
  assert.match(result.emailDraft, /01 Jan 2027/)
  assert.match(result.emailDraft, /Rule 4\(5\)/)
  assert.match(result.emailDraft, /Consumer Protection Act, 2019/)
  assert.match(result.emailDraft, /G\.S\.R\. 789\(E\)/)
  assert.doesNotMatch(result.emailDraft, /\b(Section|INSC)\b| v\. /)
})
