export const EXPECTED_FOR_NON_DELIVERY = [
  'invoice', 'payment_receipt', 'order_email', 'support_chat', 'delivery_status',
]

export function missingTypes(documents) {
  const present = new Set(documents.map(document => document.docType))
  return EXPECTED_FOR_NON_DELIVERY.filter(type => !present.has(type))
}
