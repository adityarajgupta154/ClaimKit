const labels = {
  order_date: 'Order placed',
  payment_date: 'Payment successful',
  delivery_date: 'Expected delivery',
  non_delivery_date: 'Not delivered',
}

export function buildTimeline(documents, assertions = []) {
  const events = assertions
    .filter(event => event.sourceDocId == null)
    .map(event => ({ ...event, sourceDocId: null, verified: false }))

  for (const doc of documents) {
    if (doc.status !== 'extracted' || !doc.id || !doc.filename) continue
    for (const fact of doc.facts) {
      if (fact.sourceDocId !== doc.id || fact.sourceFile !== doc.filename) continue
      if (fact.confidence !== 'high' && !fact.confirmed) continue
      if (!Object.hasOwn(labels, fact.field) || !/^\d{4}-\d{2}-\d{2}$/.test(fact.value)) continue
      if (fact.field === 'payment_date' && doc.docType !== 'payment_receipt') continue

      events.push({
        id: `${doc.id}:${fact.field}`,
        date: fact.value,
        label: labels[fact.field],
        sourceDocId: doc.id,
        verified: true,
      })
    }
  }

  return events.sort((a, b) =>
    (a.date ?? 'undated').localeCompare(b.date ?? 'undated') ||
    Number(b.label === 'Order placed') - Number(a.label === 'Order placed')
  )
}
