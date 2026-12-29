const COMPARABLE = ["amount", "order_id", "delivery_date", "payment_date", "company_name"];

export function detectConflicts(documents) {
  const out = [];
  for (const field of COMPARABLE) {
    const seen = documents
      .filter(d => d.facts.some(f => f.field === field && f.value !== null))
      .map(d => ({
        value: String(d.facts.find(f => f.field === field).value),
        source: d.filename
      }));
    for (let i = 0; i < seen.length; i++) {
      for (let j = i + 1; j < seen.length; j++) {
        if (seen[i].value !== seen[j].value) {
          out.push({
            id: `cf_${field}_${i}_${j}`, field,
            valueA: seen[i].value, sourceA: seen[i].source,
            valueB: seen[j].value, sourceB: seen[j].source,
            resolved: false, resolution: null
          });
        }
      }
    }
  }
  return out;
}

// The PRD IDs use positions within each field. Keep decisions tied to the
// actual documents even if another upload is removed or has the same name.
export function caseConflicts(documents, decisions) {
  const eligible = documents.filter(doc => doc.status === 'extracted').map(doc => ({
    ...doc,
    facts: doc.facts.filter(fact => fact.sourceDocId === doc.id && fact.sourceFile === doc.filename &&
      (fact.confidence === 'high' || fact.confirmed)),
  }))
  return detectConflicts(eligible).map(conflict => {
    const sources = eligible.filter(doc =>
      doc.facts.some(fact => fact.field === conflict.field && fact.value !== null))
    const [i, j] = conflict.id.split('_').slice(-2)
    const sourceDocIdA = sources[i].id
    const sourceDocIdB = sources[j].id
    const decision = decisions.find(item => item.field === conflict.field &&
      item.sourceDocIdA === sourceDocIdA && item.sourceDocIdB === sourceDocIdB &&
      item.valueA === conflict.valueA && item.valueB === conflict.valueB)
    return {
      ...conflict, sourceDocIdA, sourceDocIdB,
      resolved: Boolean(decision),
      resolution: decision?.resolution ?? null,
    }
  })
}
