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

export function draftEmail({ documents, conflicts = [], timeline = [] }, complaintDate = null) {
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
    const kind = doc.docType ? ` (${doc.docType.replaceAll('_', ' ')})` : ''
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
  const amountRefs = amount ? [...amount.refs, ...(currency?.refs || [])] : []
  const openingRefs = [
    ...(order?.refs || []),
    ...(product?.refs || []),
    ...(amountRefs || []),
    ...(paymentDate?.refs || []),
  ]

  const subjectParts = ['Formal Consumer Grievance']
  if (order) subjectParts.push(`Order ${order.value}`)
  if (moneyText) subjectParts.push(moneyText)
  const subjectRaw = subjectParts.join(' — ')

  const opening = [
    'I am writing to formally lodge a consumer grievance',
    product ? `regarding my purchase of ${product.value}` : 'regarding my online purchase',
    order ? `(Order No. ${order.value})` : '',
    company ? `with ${company.value}` : '',
    moneyText ? `for an amount of ${moneyText}` : '',
  ].filter(Boolean).join(' ') + `${cite(openingRefs)}. Despite payment and supporting records, the matter remains unresolved as detailed in the enclosed evidence.`

  const factLines = []
  if (company) factLines.push(`- Company / Platform: ${company.value}${cite(company.refs)}`)
  if (order) factLines.push(`- Order Number: ${order.value}${cite(order.refs)}`)
  if (product) factLines.push(`- Product: ${product.value}${cite(product.refs)}`)
  if (moneyText) factLines.push(`- Amount Paid: ${moneyText}${cite(amountRefs)}`)
  if (orderDate) factLines.push(`- Order Date: ${formatDate(orderDate.value)}${cite(orderDate.refs)}`)
  if (paymentDate) factLines.push(`- Payment Date: ${formatDate(paymentDate.value)}${cite(paymentDate.refs)}`)
  if (deliveryDate) factLines.push(`- Expected Delivery Date: ${formatDate(deliveryDate.value)}${cite(deliveryDate.refs)}`)
  if (nonDeliveryDate) factLines.push(`- Reported Undelivered On: ${formatDate(nonDeliveryDate.value)}${cite(nonDeliveryDate.refs)}`)
  if (complaintRef) factLines.push(`- Prior Complaint / Ticket Ref: ${complaintRef.value}${cite(complaintRef.refs)}`)

  const chronologyLines = []
  for (const event of timeline) {
    if (!event.verified || !event.date || !event.sourceDocId) continue
    const ref = docRefs.get(event.sourceDocId)
    if (!ref) continue
    chronologyLines.push(`- ${formatDate(event.date)}: ${event.label} (${ref})`)
  }

  const validDate = typeof complaintDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(complaintDate)
  const ackClause = validDate
    ? `within 48 hours of receipt (by ${formatDate(addDays(complaintDate, 2))})`
    : 'within 48 hours of receipt'
  const redressClause = validDate
    ? `within one month from the date of receipt (by ${formatDate(addMonths(complaintDate, 1))})`
    : 'within one month from the date of receipt'

  // Statutory references strictly hard-coded from PRD.md §11 (Invariant R2).
  const statutoryBlock = [
    '3. Statutory Grievance Redressal Obligations',
    'Under the Consumer Protection (E-Commerce) Rules, Rule 4(5), the Grievance Officer is required to:',
    `- Acknowledge receipt of this consumer complaint ${ackClause} (and, under the Consumer Protection (E-Commerce) (Amendment) Rules, 2026, G.S.R. 789(E) dated 9 September 2026, coming into force on 1 January 2027, provide a copy of the complaint as recorded upon acknowledgement); and`,
    `- Redress this complaint ${redressClause}.`,
    '',
    'If this grievance is not satisfactorily resolved within the prescribed period, I reserve the right to place this documented record before the National Consumer Helpline (NCH, outer response window of up to 30 days) and, if necessary, pursue formal redressal under the Consumer Protection Act, 2019 (limitation period of two years from the cause of action). This letter presents factual records supported by enclosed evidence and does not constitute legal advice.',
  ].join('\n')

  const remedyText = moneyText
    ? `full refund of ${moneyText} to the original payment method / confirmed delivery of the product`
    : 'a full refund to the original payment method / confirmed delivery of the product'

  const sections = [
    'Dear Grievance Officer,',
    opening,
    '1. Summary of Transaction & Confirmed Facts\n' + factLines.join('\n'),
  ]
  if (chronologyLines.length) {
    sections.push('2. Chronology of Events\n' + chronologyLines.join('\n'))
  }
  sections.push(
    chronologyLines.length ? statutoryBlock : statutoryBlock.replace('3. ', '2. '),
    `${chronologyLines.length ? '4' : '3'}. Relief Requested\nWithout prejudice to my statutory rights, I respectfully request:\n(a) [Confirm requested remedy — e.g., ${remedyText}];\n(b) Written acknowledgement quoting a complaint reference number and a recorded copy of this complaint; and\n(c) Written confirmation of the action taken and expected resolution date.`,
    `${chronologyLines.length ? '5' : '4'}. Index of Enclosed Annexures\n${annexures.join('\n')}`,
    'Kindly treat this correspondence as a formal record of my grievance and reply to this email with your acknowledgement.',
    'Yours faithfully,\n[Your full name]\n[Phone number]\n[Email address]\n[Date]',
  )

  const preserve = order ? [String(order.value)] : []
  return {
    subject: redact(subjectRaw, preserve),
    emailDraft: redact(sections.join('\n\n'), preserve),
  }
}
