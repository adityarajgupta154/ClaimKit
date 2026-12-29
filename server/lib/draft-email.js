const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function formatDate(iso) {
  if (typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return String(iso)
  const [year, month, day] = iso.split('-')
  return `${day} ${months[Number(month) - 1]} ${year}`
}

function formatMoney(amount, currency) {
  const num = Number(amount)
  if (!Number.isFinite(num)) return String(amount)
  const formatted = num.toLocaleString('en-IN')
  return currency ? `${currency} ${formatted}` : formatted
}

function annexure(index) {
  let letters = ''
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) {
    letters = String.fromCharCode(65 + (n - 1) % 26) + letters
  }
  return 'Annexure ' + letters
}

export function redact(text, preserve = []) {
  const saved = []
  let working = text
  for (const token of preserve) {
    if (!token) continue
    const key = `__CK_PRESERVE_${saved.length}__`
    saved.push([key, String(token)])
    working = working.replaceAll(String(token), key)
  }
  working = working
    .replace(/\b\d{4}[-\s]\d{4}[-\s]\d{4}[-\s](\d{4})\b/g, '•••• $1')
    .replace(/\b\d{4}[-\s]\d{4}[-\s](\d{4})\b/g, '•••• $1')
    .replace(/\d{5,}(\d{4})/g, '••••$1')
  for (const [key, value] of saved) {
    working = working.replaceAll(key, value)
  }
  return working
}

function addDays(iso, n) {
  const d = new Date(iso + 'T00:00:00Z')
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

function addMonths(iso, n) {
  const d = new Date(iso + 'T00:00:00Z')
  d.setUTCMonth(d.getUTCMonth() + n)
  return d.toISOString().slice(0, 10)
}

function cite(refs) {
  const unique = [...new Set(refs)]
  return unique.length ? ` (${unique.join(', ')})` : ''
}

export function draftEmail({ documents, conflicts = [], timeline = [] }, complaintDate = null, issue = '') {
  const annexures = []
  const byField = new Map()
  const docRefs = new Map()
  let hasEvidence = false

  function record(field, value, ref) {
    const key = String(value)
    const entry = byField.get(field) ?? { value, refs: [] }
    if (String(entry.value) === key) {
      entry.refs.push(ref)
      byField.set(field, entry)
    }
  }

  for (const [index, doc] of documents.entries()) {
    const reference = annexure(index)
    docRefs.set(doc.id, reference)
    const kind = doc.docType && doc.docType !== 'other' ? ` (${doc.docType.replaceAll('_', ' ')})` : ''
    annexures.push(`${reference} — ${doc.filename}${kind}`)
    if (doc.status !== 'extracted') continue

    for (const fact of doc.facts) {
      if (fact.value == null || fact.sourceDocId !== doc.id || !fact.sourceFile ||
          fact.sourceFile !== doc.filename || (fact.confidence !== 'high' && !fact.confirmed)) continue
      const disputed = conflicts.some(item => item.field === fact.field &&
        [item.sourceDocIdA, item.sourceDocIdB].includes(doc.id) &&
        item.resolution !== String(fact.value))
      if (disputed) continue
      hasEvidence = true
      record(fact.field, fact.value, reference)
    }
  }

  if (!hasEvidence) return null

  const company = byField.get('company_name')
  const order = byField.get('order_id')
  const product = byField.get('product')
  const amount = byField.get('amount')
  const currency = byField.get('currency')
  const orderDate = byField.get('order_date')
  const paymentDate = byField.get('payment_date')
  const deliveryDate = byField.get('delivery_date')
  const nonDeliveryDate = byField.get('non_delivery_date')
  const complaintRef = byField.get('complaint_ref')

  const moneyText = amount ? formatMoney(amount.value, currency?.value || '') : null
  const request = {
    'Refund not received': [
      'I have not received my refund.',
      'Please check the refund status and return the outstanding amount to my original payment method. If you have already issued the refund, please send the amount, processing date and bank reference number so I can trace the credit. Otherwise, please confirm when I can expect it.',
    ],
    'Product not delivered': [
      'I have not received my order.',
      'Please check the shipment and confirm a delivery date and tracking number. If delivery is no longer possible, please arrange a refund to my original payment method and confirm when it will be credited.',
    ],
    'Wrong or damaged item': [
      'I received an item that was incorrect or damaged.',
      'Please arrange collection and a replacement at no additional cost. If a replacement is unavailable, please explain how to obtain a refund and confirm the expected processing date.',
    ],
    'No response from support': [
      'I have not received a response from customer support.',
      'Please review my earlier correspondence, assign someone to handle the complaint and send a written update with the next steps and expected resolution date.',
    ],
    'Return not processed': [
      'My return is still pending.',
      'Please check the return status and confirm whether collection or inspection is outstanding. Please send the next steps, any documents you need and an expected completion date.',
    ],
  }
  const known = Object.hasOwn(request, issue)
  const [problem, remedy] = known ? request[issue] : [
    'Please review my complaint about this purchase.',
    'Please investigate the transaction and respond with your findings, the action you propose and the expected resolution date.',
  ]
  const subjectRaw = [known ? issue : 'Purchase complaint', order && 'Order ' + order.value,
    complaintRef && 'Ref ' + complaintRef.value].filter(Boolean).join(' | ')

  const purchase = [
    product ? 'Item: ' + product.value : '',
    company ? 'Company: ' + company.value : '',
    order ? 'Order: ' + order.value : '',
    moneyText ? 'Order amount: ' + moneyText : '',
    complaintRef ? 'Reference: ' + complaintRef.value + cite(complaintRef.refs) : '',
  ].filter(Boolean)
  if (!purchase.length && !orderDate && !paymentDate && !deliveryDate && !nonDeliveryDate) return null

  const history = []
  for (const event of timeline) {
    const ref = docRefs.get(event.sourceDocId)
    if (!ref || !event.verified || !event.date) continue
    const fact = byField.get(event.id.slice(event.sourceDocId.length + 1))
    if (fact?.value !== event.date || !fact.refs.includes(ref)) continue
    history.push(formatDate(event.date) + ' - ' + event.label + ' (' + ref + ')')
  }

  const validDate = typeof complaintDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(complaintDate) &&
    Number.isFinite(Date.parse(complaintDate))
  // Keep the original PRD references grouped with the optional response dates.
  const responseDates = validDate && [
    'Response dates',
    'If my complaint was received on ' + formatDate(complaintDate) + ', please confirm acknowledgement by ' +
      formatDate(addDays(complaintDate, 2)) + ' and resolution by ' + formatDate(addMonths(complaintDate, 1)) + '.',
    'References: Consumer Protection Act, 2019 and Consumer Protection (E-Commerce) Rules, Rule 4(5). Amendment: G.S.R. 789(E), effective 1 January 2027.',
  ].join('\n')
  const sections = [
    'Dear Grievance Officer,',
    [problem, product && 'The purchase was for ' + product.value + (company ? ' from ' + company.value : '') + '.',
      paymentDate && moneyText && 'My records show a payment of ' + moneyText + ' on ' + formatDate(paymentDate.value) + '.',
      nonDeliveryDate && 'I reported non-delivery on ' + formatDate(nonDeliveryDate.value) + '.'].filter(Boolean).join(' '),
    purchase.length && 'Transaction details\n' + purchase.join('\n'),
    history.length && 'Timeline\n' + history.join('\n'),
    'Requested resolution\n' + remedy,
    'Please acknowledge this complaint, quote the complaint reference in your reply and let me know if you need any further records.',
    responseDates,
    'Supporting records\n' + annexures.join('\n'),
    'Thank you for looking into this matter.',
  ].filter(Boolean)

  const preserve = order ? [String(order.value)] : []
  return {
    subject: redact(subjectRaw, preserve),
    emailDraft: redact(sections.join('\n\n'), preserve),
  }
}
