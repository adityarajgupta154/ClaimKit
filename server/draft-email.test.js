import test from 'node:test'
import assert from 'node:assert/strict'
import { draftEmail, redact } from './lib/draft-email.js'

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
