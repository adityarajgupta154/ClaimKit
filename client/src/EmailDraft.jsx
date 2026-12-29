import { apiBase } from './api.js'
import React, { useState } from 'react'
import './styles/email.css'

export default function EmailDraft({ caseId, documents, decisionVersion, recipient, setRecipient, draft, setDraft, blocked, issue, company, complaintDate }) {
  const ready = documents.some(doc => doc.status === 'extracted') && !documents.some(doc => doc.status === 'pending')
  const [sender, setSender] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const stale = draft && (draft.documents !== documents || draft.decisionVersion !== decisionVersion || draft.complaintDate !== complaintDate || draft.issue !== issue)

  async function generate() {
    setBusy(true)
    setMessage('')
    try {
      const response = await fetch(apiBase + `/api/draft-email/${caseId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ issue, complaintDate: complaintDate || null }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error)
      const emailDraft = result.emailDraft + (sender.trim() ? '\n\nYours faithfully,\n' + sender.trim() : '')
      setDraft({ ...result, emailDraft, documents, decisionVersion, complaintDate, issue, company })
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
      {!draft && <label className="sender">Sign off as (optional)
        <input autoComplete="name" placeholder="Your full name" maxLength={100} value={sender} onChange={e => setSender(e.target.value)}/>
      </label>}
      {blocked && <p>{blocked}</p>}
      <button type="button" className="neutral-button" disabled={!ready || busy || !!blocked} onClick={generate}>
        {busy ? 'Preparing draft…' : draft ? 'Regenerate draft' : 'Prepare draft'}
      </button>
      {stale && <p role="status">Case details changed. Regenerate the draft to include the latest facts.</p>}
      {draft && <form onSubmit={openMail}>
        <label>Recipient<input type="email" placeholder="recipient@example.com" value={recipient}
          onChange={event => setRecipient(event.target.value)} /></label>
        <label>Subject<input value={draft.subject}
          onChange={event => setDraft({ ...draft, subject: event.target.value })} /></label>
        <label>Email body<textarea rows={18} spellCheck="false" value={draft.emailDraft}
          onChange={event => setDraft({ ...draft, emailDraft: event.target.value })} /></label>
        <div className="draft-actions">
          <button className="neutral-button" type="button" disabled={stale || busy || !!blocked || !draft.emailDraft.trim() || !draft.subject.trim()} onClick={copy}>Copy</button>
          <button className="neutral-button" type="submit" disabled={stale || busy || !!blocked || !draft.emailDraft.trim() || !draft.subject.trim()}>Open in mail app</button>
        </div>
        <small>Attachments are not carried by the mail link — download the evidence pack separately.</small>
      </form>}
      <div role="status">{message}</div>
    </div>
  )
}
