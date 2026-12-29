import React, { useState } from 'react'
import { TriangleAlert } from 'lucide-react'
import { SourceBadge } from './Source.jsx'
import './styles/conflict.css'

function formatValue(field, value, short = false) {
  if (!field.endsWith('_date')) return value
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric', month: 'short', year: short ? undefined : 'numeric', timeZone: 'UTC',
  }).format(new Date(value))
}

export default function ConflictCard({ conflict, docA, docB, onOpen, onResolve }) {
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)
  const { field, valueA, valueB, resolved, resolution } = conflict
  const label = field.replaceAll('_', ' ')
  const options = [{ value: valueA, doc: docA }, { value: valueB, doc: docB }]
  const rejected = options.find(option => option.value !== resolution)

  async function choose(value) {
    setSaving(true)
    setFailed(false)
    try {
      await onResolve(conflict, value)
    } catch {
      setFailed(true)
    } finally {
      setSaving(false)
    }
  }

  return (
    <li className="conflict-row" data-resolved={resolved}>
      <div className="conflict-details" inert={resolved}>
        <div>
          <div className="conflict-card">
            <h3><TriangleAlert size={16} aria-hidden="true" />CONFLICT · {label}</h3>
            {options.map(({ value, doc }) => (
              <div className="conflict-choice" key={doc.id}>
                <span>{formatValue(field, value)}</span>
                <SourceBadge doc={doc} onOpen={onOpen} />
                <button className="neutral-button" type="button" disabled={saving}
                  aria-label={`Correct: ${formatValue(field, value)} from ${doc.filename}`}
                  onClick={() => choose(value)}>Correct</button>
              </div>
            ))}
            <p>ClaimKit does not choose. Confirm which is right.</p>
            {failed && <p role="alert">Could not save your choice. Try again.</p>}
          </div>
        </div>
      </div>
      <div className="resolution" role="status">
        {resolved && `${label} · ${formatValue(field, resolution, true)} confirmed · ${formatValue(field, rejected.value, true)} rejected (${rejected.doc.filename})`}
      </div>
    </li>
  )
}
