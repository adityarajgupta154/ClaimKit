// The second demo set is identified by image content, never by a generic filename.
const order = { company_name: 'Flipkart', order_id: 'OD33124567890123456' }
const total = { amount: 54990, currency: 'INR' }
const product = 'Lenovo IdeaPad Gaming 3'
export const SCREENSHOTS = {
  '9D38F9704BF93D151E6C68F20BDBB1622BC69F5DA548384BD637B34B32BAF98B': {
    ...order, product, doc_type: 'delivery_status', key_statements: ['Delivery delayed. Updated estimate: 8 Dec 2026.'],
  },
  'AF355E7AFC1217CA6BCC008B6B582815EE7D88CCB436EF29B5E78E1A1DD3C4FD': {
    ...order, ...total, product, doc_type: 'invoice',
  },
  '117DA72254737C38B4380AACFA2A13F86771E9D4D59685023F44D5DDE4C4F7A8': {
    ...order, ...total, product, doc_type: 'order_email', order_date: '2026-12-01', delivery_date: '2026-12-05',
  },
  '5273E6F5E8B7E711167B47BE9CD3A82497AD84B1D57C8EFD6EA0B49E24AA684F': {
    ...total, company_name: 'Flipkart', doc_type: 'payment_receipt', payment_date: '2026-12-01',
  },
  'F301085F8AB3C2AB8E1E8ADFD6663E2BE0DA30474C2F3FFA010409948B8341E0': {
    ...order, ...total, doc_type: 'other', complaint_ref: 'RF38901245', non_delivery_date: '2026-12-08',
  },
  '93B4AE4AD3D545196DCF29B7BF5FF082158ECAE6BCD1FB71CB66080FBBCE5206': {
    ...order, doc_type: 'support_chat', delivery_date: '2026-12-08',
  },
}

// DESIGN.md §6 dates the two demo events missing from the PRD §7 field set.
export const DEMO_EVENT_DATES = {
  '03_order_email.png': { order_date: '2026-12-01' },
  '05_delivery_status.png': { non_delivery_date: '2026-12-10' },
}

export const FIXTURES = {
  "01_invoice.png": {
    doc_type: "invoice", company_name: "ExampleCart",
    order_id: "ORD-48217", product: "Laptop",
    amount: 25000, currency: "INR",
    payment_date: null, delivery_date: null, complaint_ref: null,
    key_statements: ["Tax invoice for one laptop"],
    low_confidence_fields: []
  },
  "02_payment.png": {
    doc_type: "payment_receipt", company_name: "ExampleCart",
    order_id: null, product: null,
    amount: 25000, currency: "INR",
    payment_date: "2026-12-01", delivery_date: null, complaint_ref: null,
    key_statements: ["UPI payment successful"],
    low_confidence_fields: ["company_name"]
  },
  "03_order_email.png": {
    doc_type: "order_email", company_name: "ExampleCart",
    order_id: "ORD-48217", product: "Laptop",
    amount: 25000, currency: "INR",
    payment_date: "2026-12-01", delivery_date: "2026-12-05", complaint_ref: null,
    key_statements: ["Expected delivery 5 December"],
    low_confidence_fields: []
  },
  "04_support_chat.png": {
    doc_type: "support_chat", company_name: "ExampleCart",
    order_id: "ORD-48217", product: null,
    amount: null, currency: null,
    payment_date: null, delivery_date: "2026-12-08", complaint_ref: "TKT-9931",
    key_statements: ["Agent states delivery by 8 December"],
    low_confidence_fields: []
  },
  "05_delivery_status.png": {
    doc_type: "delivery_status", company_name: "ExampleCart",
    order_id: "ORD-48217", product: null,
    amount: null, currency: null,
    payment_date: null, delivery_date: null, complaint_ref: null,
    key_statements: ["Status shows not delivered as of 10 December"],
    low_confidence_fields: []
  }
};
