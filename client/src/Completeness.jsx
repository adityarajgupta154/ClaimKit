import React from 'react'
import { Check, FileText, Info, TriangleAlert, Upload } from 'lucide-react'
import { EXPECTED_FOR_NON_DELIVERY, missingTypes } from '../../shared/completeness.js'
import { SourceBadge } from './Source.jsx'
import './styles/completeness.css'

const typeLabels = {
  invoice: 'Invoice',
  payment_receipt: 'Payment proof',
  order_email: 'Order email',
  support_chat: 'Support chat',
  delivery_status: 'Delivery status',
}

export default function Completeness({ documents, variant = 'default', onOpen, onUpload }) {
  const missing = missingTypes(documents)
  const total = EXPECTED_FOR_NON_DELIVERY.length
  const present = total - missing.length

  if (variant === 'light') {
    const presentTypes = EXPECTED_FOR_NON_DELIVERY.filter(type => !missing.includes(type))
    return (
      <div className="cc-cov" aria-live="polite" aria-atomic="true">
        <div className="cc-cov-top">
          <strong>Evidence Coverage</strong>
          <span>{present} of {total} document types <Info size={13} aria-hidden="true" /></span>
        </div>
        <div className="cc-cov-bar" aria-hidden="true">
          {EXPECTED_FOR_NON_DELIVERY.map(type => (
            <span key={type} data-present={!missing.includes(type)} />
          ))}
        </div>
        <div className="cc-cov-boxes">
          <div className="cc-cov-box ok">
            <h4>
              <span className="cc-cov-dot ok"><Check size={10} strokeWidth={3} /></span>
              <span>Available ({presentTypes.length})</span>
            </h4>
            {presentTypes.length === 0 ? (
              <p className="cc-cov-empty">No expected document types uploaded yet.</p>
            ) : (
              <ul>
                {presentTypes.map(type => {
                  const doc = documents.find(item => item.docType === type && item.status === 'extracted') ||
                    documents.find(item => item.docType === type)
                  return (
                    <li key={type}>
                      <span className="cc-cov-label">
                        <FileText size={13} aria-hidden="true" />
                        {typeLabels[type]}
                      </span>
                      {doc && <SourceBadge doc={doc} onOpen={onOpen} />}
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
          <div className="cc-cov-box miss">
            <h4>
              <TriangleAlert size={15} className="cc-cov-warn-icon" aria-hidden="true" />
              <span>Missing ({missing.length})</span>
            </h4>
            {missing.length === 0 ? (
              <p className="cc-cov-empty">All {total} expected document types are present.</p>
            ) : (
              <ul>
                {missing.map(type => (
                  <li key={type}>
                    <span className="cc-cov-label">
                      <FileText size={13} aria-hidden="true" />
                      {typeLabels[type]}
                    </span>
                    <button type="button" className="cc-cov-upload" onClick={onUpload}>
                      <Upload size={12} aria-hidden="true" />
                      Upload
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="completeness" aria-live="polite" aria-atomic="true">
      <div className="type-count">{present} of {total} document types present.</div>
      <div className="type-strip" aria-hidden="true">
        {EXPECTED_FOR_NON_DELIVERY.map(type => (
          <span key={type} data-present={!missing.includes(type)} />
        ))}
      </div>
      <p>Non-delivery claims usually need {total} document types. You have {present}.</p>
      {missing.length > 0 && <p>Missing: {missing.map(type => type.replaceAll('_', ' ')).join(', ')}.</p>}
    </div>
  )
}
