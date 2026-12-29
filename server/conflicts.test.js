import test from 'node:test'
import assert from 'node:assert/strict'
import { FIXTURES } from './lib/fixtures.js'
import { populateDocument } from './lib/document.js'
import { detectConflicts } from './lib/conflicts.js'

test('the five demo files disagree only on the delivery date', async () => {
  const documents = await Promise.all(Object.entries(FIXTURES).map(([filename, data], index) =>
    populateDocument({ id: String(index), filename }, Buffer.alloc(0), () => data)
  ))
  assert.deepEqual(detectConflicts(documents), [{
    id: 'cf_delivery_date_0_1',
    field: 'delivery_date',
    valueA: '2026-12-05',
    sourceA: '03_order_email.png',
    valueB: '2026-12-08',
    sourceB: '04_support_chat.png',
    resolved: false,
    resolution: null,
  }])
})
