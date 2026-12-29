import { apiBase } from './api.js'
import React, { useState } from 'react'
import './styles/email.css'

export default function EmailDraft({ caseId, documents, decisionVersion, recipient, setRecipient, draft, setDraft, blocked, issue, complaintDate }) {
  const ready = documents.some(doc => doc.status === 'extracted') && !documents.some(doc => doc.status === 'pending')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const stale = draft && (draft.documents !== documents || draft.decisionVersion !== decisionVersion || draft.complaintDate !== complaintDate)

  async function generate() {
    setBusy(true)
    setMessage('')
    try {
      const response = await fetch(apiBase + `/api/draft-email/${caseId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ complaintDate: complaintDate || null }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error)
      setDraft({ ...result, subject: issue + ' · ' + result.subject, documents, decisionVersion, complaintDate })
    } catch (error) {
      setMessage(error.message || 'Could not prepare the draft.')
    } finally {
      setBusy(false)
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText('Subject: ' + draft.subject + '\n\n' + draft.emailDraft)
      setMessage('Draft copied.')
    } catch {
      setMessage('Select the draft text and copy it manually.')
    }
  }

  function openMail(event) {
    event.preventDefault()
    window.location.href = 'mailto:' + encodeURIComponent(recipient.trim()) +
      '?subject=' + encodeURIComponent(draft.subject) + '&body=' + encodeURIComponent(draft.emailDraft)
  }

  return (
    <div className="email-panel">
      {blocked && <p>{blocked}</p>}
      <button type="button" className="neutral-button" disabled={!ready || busy || !!blocked} onClick={generate}>
        {busy ? 'Preparing draft…' : draft ? 'Regenerate draft' : 'Prepare draft'}
      </button>
      {stale && <p role="status">Evidence changed. Regenerate the draft to include the latest facts.</p>}
      {draft && <form onSubmit={openMail}>
        <label>Recipient<input type="email" placeholder="recipient@example.com" value={recipient}
          onChange={event => setRecipient(event.target.value)} /></label>
        <label>Subject<input value={draft.subject}
          onChange={event => setDraft({ ...draft, subject: event.target.value })} /></label>
        <label>Email body<textarea rows={14} value={draft.emailDraft}
          onChange={event => setDraft({ ...draft, emailDraft: event.target.value })} /></label>
        <div className="draft-actions">
          <button className="neutral-button" type="button" disabled={stale || busy} onClick={copy}>Copy</button>
          <button className="neutral-button" type="submit" disabled={stale || busy}>Open in mail app</button>
        </div>
        <small>Attachments are not carried by the mail link — download the evidence pack separately.</small>
      </form>}
      <div role="status">{message}</div>
    </div>
  )
}
