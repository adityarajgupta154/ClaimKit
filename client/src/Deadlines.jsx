import React, { useState } from 'react'
import { Calendar, Info } from 'lucide-react'
import { computeDeadlines } from './deadlines.js'
import './styles/deadlines.css'

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function formatLimitDate(iso) {
  const [year, month, day] = iso.split('-')
  return `${day} ${months[Number(month) - 1]} ${year}`
}

export default function Deadlines({
  variant = 'default',
  complaintDate: controlledComplaint,
  setComplaintDate: setControlledComplaint,
  causeOfActionDate: controlledCause,
  setCauseOfActionDate: setControlledCause,
}) {
  const [localComplaint, setLocalComplaint] = useState('')
  const [localCause, setLocalCause] = useState('')
  const complaintDate = controlledComplaint ?? localComplaint
  const setComplaintDate = setControlledComplaint ?? setLocalComplaint
  const causeOfActionDate = controlledCause ?? localCause
  const setCauseOfActionDate = setControlledCause ?? setLocalCause
  const deadlines = complaintDate && causeOfActionDate
    ? computeDeadlines(complaintDate, causeOfActionDate)
    : []

  if (variant === 'wide') {
    const limitation = causeOfActionDate
      ? computeDeadlines(complaintDate || causeOfActionDate, causeOfActionDate)[3]?.date
      : null
    return (
      <div className="cc-dl-wide">
        <div className="cc-dl-wide-head">
          <Calendar size={18} className="cc-field-icon" aria-hidden="true" />
          <div>
            <h3>Deadlines</h3>
            <p>Important dates for your complaint (as per consumer law).</p>
          </div>
        </div>
        <div className="cc-dl-wide-row">
          <label>
            Earliest confirmed complaint date
            <input type="date" value={complaintDate}
              onChange={event => setComplaintDate(event.target.validity.valid ? event.target.value : '')}
              max="9998-12-31" />
          </label>
          <label>
            Cause of action date
            <input type="date" value={causeOfActionDate}
              onChange={event => setCauseOfActionDate(event.target.validity.valid ? event.target.value : '')}
              max="9997-12-31" />
          </label>
          <div className="cc-dl-callout">
            <Info size={16} className="cc-field-icon" aria-hidden="true" />
            <p>
              <strong>Limitation:</strong> You can file a consumer complaint within 2 years from the date of cause of action
              {limitation ? <> (<strong>till {formatLimitDate(limitation)}</strong>).</> : '.'}
            </p>
          </div>
        </div>
        {deadlines.length > 0 && (
          <div className="cc-dl-wide-list" aria-live="polite" aria-atomic="true">
            {deadlines.map(({ label, date, basis }) => (
              <div className="cc-dl-wide-item" key={label}>
                <span>{label}</span>
                <time dateTime={date}>{date}</time>
                <small>{basis}</small>
              </div>
            ))}
          </div>
        )}
      </div>
    )
  }

  if (variant === 'card') {
    return (
      <div className="cc-deadlines-card">
        <h3>
          <Calendar size={17} className="cc-field-icon" aria-hidden="true" />
          <span>Case Deadlines</span>
        </h3>
        <div className="cc-dl-fields">
          <label>
            Earliest confirmed complaint date
            <input type="date" value={complaintDate}
              onChange={event => setComplaintDate(event.target.validity.valid ? event.target.value : '')}
              max="9998-12-31" />
          </label>
          <label>
            Cause of action date
            <input type="date" value={causeOfActionDate}
              onChange={event => setCauseOfActionDate(event.target.validity.valid ? event.target.value : '')}
              max="9997-12-31" />
          </label>
        </div>
        {deadlines.length > 0 && (
          <div className="cc-dl-results" aria-live="polite" aria-atomic="true">
            {deadlines.map(({ label, date, basis }) => (
              <div className="cc-dl-row" key={label}>
                <div>
                  <strong>{label}</strong>
                  <small>{basis}</small>
                </div>
                <time dateTime={date}>{date}</time>
              </div>
            ))}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="deadlines">
      <h3>Deadlines</h3>
      <div className="deadline-inputs">
        <label>
          Earliest confirmed complaint date
          <input type="date" value={complaintDate}
            onChange={event => setComplaintDate(event.target.validity.valid ? event.target.value : '')}
            max="9998-12-31" />
        </label>
        <label>
          Cause of action date
          <input type="date" value={causeOfActionDate}
            onChange={event => setCauseOfActionDate(event.target.validity.valid ? event.target.value : '')}
            max="9997-12-31" />
        </label>
      </div>
      <div aria-live="polite" aria-atomic="true">
        {deadlines.map(({ label, date, basis }) => (
          <div className="deadline-row" key={label}>
            <span>{label}</span>
            <time dateTime={date}>{date}</time>
            <small>{basis}</small>
          </div>
        ))}
      </div>
    </div>
  )
}
