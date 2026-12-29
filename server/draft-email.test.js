import test from 'node:test'
import assert from 'node:assert/strict'
import { draftEmail, redact } from './lib/draft-email.js'

test('redact masks formatted Aadhaar, cards and long bank numbers without touching dates or short IDs', () => {
  assert.equal(redact('Aadhaar 1234 5678 9012'), 'Aadhaar •••• 9012')
  assert.equal(redact('Aadhaar 1234-5678-9012'), 'Aadhaar •••• 9012')
  assert.equal(redact('Card 4111-1111-1111-4242'), 'Card •••• 4242')
  assert.equal(redact('Card 4111 1111 1111 4242'), 'Card •••• 4242')
  assert.equal(redact('Account 987654321012'), 'Account ••••1012')
  assert.equal(redact('Order OD33124567890123456'), 'Order OD••••3456')
  assert.equal(redact('Date 2026-12-05 Ticket TKT-9931'), 'Date 2026-12-05 Ticket TKT-9931')
})

test('draftEmail inserts statutory deadline wording when complaintDate is provided and avoids prohibited citations', () => {
  const doc = {
    id: 'd1',
    filename: '01_invoice.png',
    status: 'extracted',
    facts: [
      { field: 'order_id', value: 'ORD-48217', sourceDocId: 'd1', sourceFile: '01_invoice.png', confidence: 'high', confirmed: false },
      { field: 'amount', value: 25000, sourceDocId: 'd1', sourceFile: '01_invoice.png', confidence: 'high', confirmed: false },
    ],
  }
  const result = draftEmail({ documents: [doc], conflicts: [] }, '2026-12-01')
  assert.match(result.emailDraft, /2026-12-03 \(48 hours\)/)
  assert.match(result.emailDraft, /2027-01-01 \(one month\)/)
  assert.match(result.emailDraft, /Rule 4\(5\)/)
  assert.doesNotMatch(result.emailDraft, /\b(Section|Act|INSC)\b| v\. /)
})
