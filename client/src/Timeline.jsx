import { apiBase } from './api.js'
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { SourceBadge } from './Source.jsx'
import ConflictCard from './ConflictCard.jsx'
import Synopsis from './Synopsis.jsx'
import './styles/timeline.css'

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function displayDate(date) {
  if (!date) return 'Undated'
  const [, month, day] = date.split('-')
  return `${day} ${months[Number(month) - 1]}`
}

export default function Timeline({ documents, caseId, onOpen, onResolve, data, setData }) {
  const revision = useRef(0)
  const timeline = useRef(null)
  const centerAfterResolution = useRef(false)
  useLayoutEffect(() => {
    if (centerAfterResolution.current) {
      timeline.current?.scrollIntoView({ block: 'center' })
      centerAfterResolution.current = false
    }
  }, [data])
  const [failed, setFailed] = useState(false)
  const [adding, setAdding] = useState(false)
  const [eventDate, setEventDate] = useState('')
  const [eventLabel, setEventLabel] = useState('')
  const [eventError, setEventError] = useState('')

  async function addEvent(event) {
    event.preventDefault()
    if (!caseId || !eventLabel.trim()) return
    setEventError('')
    try {
      const response = await fetch(apiBase + `/api/case/${caseId}/events`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date: eventDate || null, label: eventLabel.trim() }),
      })
      const updated = await response.json()
      if (!response.ok) throw new Error(updated.error)
      revision.current++
      setData({ ...updated, evidence: documents })
      setEventDate('')
      setEventLabel('')
      setAdding(false)
    } catch (err) {
      setEventError(err.message || 'Could not add event.')
    }
  }

  useEffect(() => {
    if (!caseId) return
    const controller = new AbortController()
    const version = revision.current
    async function refresh() {
      try {
        const response = await fetch(apiBase + `/api/case/${caseId}`, { signal: controller.signal })
        if (!response.ok) throw new Error('Case unavailable')
        const data = await response.json()
        if (controller.signal.aborted || version !== revision.current) return
        setData({ ...data, evidence: documents })
        setFailed(false)
      } catch {
        if (!controller.signal.aborted && version === revision.current) setFailed(true)
      }
    }
    refresh()
    return () => controller.abort()
  }, [caseId, documents, setData])

  async function resolve(conflict, resolution) {
    const { id, sourceDocIdA, sourceDocIdB } = conflict
    const response = await fetch(apiBase + `/api/case/${caseId}/conflicts/${id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resolution, sourceDocIdA, sourceDocIdB }),
    })
    if (!response.ok) throw new Error('Could not save the decision')
    const updated = await response.json()
    revision.current++
    centerAfterResolution.current = true
    setData({ ...updated, evidence: documents })
    onResolve()
    setFailed(false)
  }

  if (failed) return <p role="alert">Could not load the timeline.</p>
  const rows = [...data.timeline]
  for (const conflict of data.conflicts) {
    const docA = documents.find(doc => doc.id === conflict.sourceDocIdA)
    const docB = documents.find(doc => doc.id === conflict.sourceDocIdB)
    if (!docA || !docB) continue
    const date = conflict.field.endsWith('_date')
      ? conflict.resolution ?? [conflict.valueA, conflict.valueB].sort()[0]
      : null
    rows.push({ date, conflict, docA, docB })
  }
  if (!rows.length && !caseId) return null
  rows.sort((a, b) => (a.date ?? 'undated').localeCompare(b.date ?? 'undated'))

  return (
    <>
    {rows.length > 0 && <ol className="timeline" ref={timeline}>
      {rows.map(event => {
        if (event.conflict) {
          const { conflict, docA, docB } = event
          return (
            <ConflictCard key={`${conflict.field}:${docA.id}:${docB.id}`}
              conflict={conflict} docA={docA} docB={docB} onOpen={onOpen} onResolve={resolve} />
          )
        }
        const doc = documents.find(item => item.id === event.sourceDocId)
        if (event.sourceDocId && !doc) return null
        const verified = Boolean(doc && event.verified)
        return (
          <li key={event.id} data-verified={verified}>
            <time dateTime={event.date ?? undefined} title={event.date}>{displayDate(event.date)}</time>
            <div className="event-label">
              {event.label}
              {!verified && <span>Unverified event — user confirmation required</span>}
            </div>
            {doc && <SourceBadge doc={doc} onOpen={onOpen} />}
          </li>
        )
      })}
    </ol>}
    {caseId && (
      <div className="tl-add-wrap">
        {!adding ? (
          <button type="button" className="neutral-button" onClick={() => setAdding(true)}>
            + Add unverified event
          </button>
        ) : (
          <form className="tl-add-form" onSubmit={addEvent}>
            <input type="date" value={eventDate} onChange={e => setEventDate(e.target.value)} aria-label="Event date" />
            <input type="text" required maxLength={140} value={eventLabel}
              onChange={e => setEventLabel(e.target.value)} placeholder="Describe the event (no file attached)" />
            <button type="submit" className="neutral-button">Add</button>
            <button type="button" className="neutral-button" onClick={() => { setAdding(false); setEventError('') }}>Cancel</button>
            {eventError && <small role="alert">{eventError}</small>}
          </form>
        )}
      </div>
    )}
    {rows.length > 0 && <Synopsis caseId={caseId} data={data} documents={documents} onOpen={onOpen} />}
    </>
  )
}
