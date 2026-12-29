const gap = 'Unverified event - user confirmation required'
const sentences = {
  order_date: 'The order was placed on',
  payment_date: 'Payment succeeded on',
  delivery_date: 'Delivery was expected on',
  non_delivery_date: 'The order was reported undelivered on',
}

// Apply Prompt B's chronology rules locally. Only dated facts can supply prose.
export function narrative({ documents, timeline, conflicts }) {
  const facts = new Map()
  for (const doc of documents) {
    if (!doc.id || !doc.filename || doc.status !== 'extracted') continue
    for (const fact of doc.facts) {
      if (fact.sourceDocId !== doc.id || fact.sourceFile !== doc.filename) continue
      if (fact.confidence !== 'high' && !fact.confirmed) continue
      if (Object.hasOwn(sentences, fact.field)) facts.set(`${doc.id}:${fact.field}`, fact)
    }
  }

  const lines = []
  const sourceDocIds = []
  const gaps = new Set()
  for (const conflict of conflicts) {
    if (conflict.resolved || !conflict.field.endsWith('_date')) continue
    const first = conflict.valueA < conflict.valueB ? conflict.valueA : conflict.valueB
    const next = timeline.findIndex(event => !event.date || event.date > first)
    gaps.add(next < 0 ? timeline.length : next)
  }
  for (const [index, event] of timeline.entries()) {
    if (gaps.has(index)) {
      lines.push(gap)
      sourceDocIds.push(null)
    }
    const fact = facts.get(event.id)
    if (!event.verified || !event.date || !fact || fact.sourceDocId !== event.sourceDocId ||
        fact.value !== event.date) {
      lines.push(gap)
      sourceDocIds.push(null)
      continue
    }
    lines.push(`${sentences[fact.field]} ${event.date}. [${fact.sourceFile}]`)
    sourceDocIds.push(fact.sourceDocId)
  }
  if (gaps.has(timeline.length)) {
    lines.push(gap)
    sourceDocIds.push(null)
  }
  return { narrative: lines.join('\n'), sourceDocIds }
}
