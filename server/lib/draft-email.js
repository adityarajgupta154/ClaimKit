const labels = {
  order_id: 'Order number', product: 'Product', company_name: 'Company',
  amount: 'Amount', currency: 'Currency', payment_date: 'Payment date',
  order_date: 'Order date', delivery_date: 'Expected delivery',
  non_delivery_date: 'Reported undelivered on', complaint_ref: 'Complaint reference',
}

function annexure(index) {
  let letters = ''
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) {
    letters = String.fromCharCode(65 + (n - 1) % 26) + letters
  }
  return 'Annexure ' + letters
}

export function redact(text) {
  return text
    .replace(/\b\d{4}[-\s]\d{4}[-\s]\d{4}[-\s](\d{4})\b/g, '•••• $1')
    .replace(/\b\d{4}[-\s]\d{4}[-\s](\d{4})\b/g, '•••• $1')
    .replace(/\d{5,}(\d{4})/g, '••••$1')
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

export function draftEmail({ documents, conflicts }, complaintDate = null) {
  const evidence = []
  const annexures = []
  let order
  for (const [index, doc] of documents.entries()) {
    const reference = annexure(index)
    annexures.push(reference + ' — ' + doc.filename)
    if (doc.status !== 'extracted') continue
    const lines = []
    for (const fact of doc.facts) {
      if (!Object.hasOwn(labels, fact.field) || fact.value == null ||
          fact.sourceDocId !== doc.id || !fact.sourceFile || fact.sourceFile !== doc.filename ||
          (fact.confidence !== 'high' && !fact.confirmed)) continue
      const disputed = conflicts.some(item => item.field === fact.field &&
        [item.sourceDocIdA, item.sourceDocIdB].includes(doc.id) &&
        item.resolution !== String(fact.value))
      if (disputed) continue
      if (fact.field === 'order_id') order ??= fact.value
      lines.push(labels[fact.field] + ': ' + fact.value)
    }
    if (lines.length) evidence.push(reference + '\n' + lines.join('\n'))
  }
  if (!evidence.length) return null
  const validDate = typeof complaintDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(complaintDate)
  const responseLine = validDate
    ? `Under the Consumer Protection (E-Commerce) Rules, Rule 4(5), please acknowledge this complaint by ${addDays(complaintDate, 2)} (48 hours) and redress it by ${addMonths(complaintDate, 1)} (one month).`
    : 'Please respond by [enter your requested response date].'
  const subject = redact(order ? 'Complaint regarding order ' + order : 'Complaint regarding my purchase')
  const emailDraft = redact([
    'Dear Grievance Officer,',
    'Please review my complaint. The following details are supported by my evidence.',
    ...evidence,
    `Requested resolution: [enter the remedy you want].\n${responseLine}`,
    'Evidence list\n' + annexures.join('\n'),
    'Yours faithfully,\n[Your name]',
  ].join('\n\n'))
  return { subject, emailDraft }
}
