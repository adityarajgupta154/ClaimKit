import { apiBase } from './api.js'
import React, { useState } from 'react'
import { SourceBadge } from './Source.jsx'
import './styles/facts.css'

function displayValue(fact, doc) {
  if (fact.field === 'amount' && doc.facts.some(item =>
    item.field === 'currency' && item.value === 'INR' && (item.confidence === 'high' || item.confirmed)
  )) {
    return '₹' + fact.value.toLocaleString('en-IN')
  }
  return fact.value
}

function FactChip({ fact, doc, onOpen, onConfirm }) {
  const [draftValue, setDraftValue] = useState(String(fact.value ?? ''))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const label = fact.field.replaceAll('_', ' ').replace(/\bid\b/, 'ID')

  async function confirm() {
    setSaving(true)
    setError('')
    try {
      await onConfirm(fact, draftValue)
    } catch (err) {
      setError(err.message || 'Could not confirm. Try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <li className="fact-chip">
      <span className="fact-label">{label}</span>
      <div className="fact-content">
        {onConfirm ? (
          <>
            <input
              type="text"
              className="fact-edit-input"
              aria-label={`Edit ${label}`}
              value={draftValue}
              onChange={event => setDraftValue(event.target.value)}
            />
            <button type="button" className="neutral-button" disabled={saving || !draftValue.trim()} onClick={confirm}>
              {saving ? 'Confirming…' : 'Confirm'}
            </button>
            <small>This value needs your confirmation.</small>
            {error && <small role="alert">{error}</small>}
          </>
        ) : (
          <span className="fact-value">{displayValue(fact, doc)}</span>
        )}
      </div>
      <SourceBadge doc={doc} onOpen={onOpen} />
    </li>
  )
}

export default function Facts({ documents, caseId, setDocuments, onOpen }) {
  async function confirm(fact, rawValue) {
    const response = await fetch(apiBase + '/api/confirm', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Case-Id': caseId },
      body: JSON.stringify({ factId: `${fact.sourceDocId}:${fact.field}`, value: rawValue }),
    })
    const result = await response.json().catch(() => ({}))
    if (!response.ok) throw new Error(result.error || 'Confirmation failed')
    setDocuments(current => current.map(doc => doc.id !== fact.sourceDocId ? doc : {
      ...doc,
      docType: fact.field === 'doc_type' ? result.value : doc.docType,
      facts: doc.facts.map(item => item.field === fact.field ? result : item),
    }))
  }

  const proposals = []
  const facts = []
  for (const doc of documents) {
    if (!doc.previewUrl || !doc.id?.trim() || !doc.filename?.trim()) continue
    const ordered = doc.facts.toSorted((a, b) => Number(b.field === 'amount') - Number(a.field === 'amount'))
    for (const fact of ordered) {
      if (fact.sourceDocId !== doc.id || fact.sourceFile !== doc.filename || fact.value == null) continue
      const pending = fact.confidence === 'low' && !fact.confirmed
      const list = pending ? proposals : facts
      list.push(
        <FactChip key={`${doc.id}:${fact.field}`} fact={fact} doc={doc}
          onOpen={onOpen} onConfirm={pending ? confirm : undefined} />,
      )
    }
  }

  return (
    <>
      {proposals.length > 0 && <ul className="proposals" aria-label="Needs confirmation">{proposals}</ul>}
      {facts.length > 0 && <ul className="facts" aria-label="Extracted facts">{facts}</ul>}
    </>
  )
}
