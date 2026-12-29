import React, { useState } from 'react'
import { RotateCw, X } from 'lucide-react'

export default function DocumentCard({ doc, onRetry, onRemove, progress }) {
  const [previewFailed, setPreviewFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const status = previewFailed ? 'failed' : doc.status
  const uncertain = doc.facts.filter(fact => fact.confidence === 'low' && !fact.confirmed).length
  const message = uncertain === 1 ? '1 value needs confirmation' : `${uncertain} values need confirmation`

  function retry() {
    setPreviewFailed(false)
    setAttempt(value => value + 1)
    if (doc.status === 'failed') onRetry?.(doc.id)
  }

  return (
    <article className="document" data-status={status} aria-busy={Boolean(progress)}>
      <img key={attempt} src={doc.previewUrl} alt="" onError={() => setPreviewFailed(true)} />
      <button className="remove-document neutral-button" type="button"
        aria-label={`Remove ${doc.filename}`} title="Remove document" onClick={() => onRemove(doc.id)}>
        <X size={14} aria-hidden="true" />
      </button>
      <div className="metadata">
        <div className="filename" title={doc.filename}>{doc.filename}</div>
        {status === 'pending' && <span role="status">{progress || 'Pending'}</span>}
        {status === 'extracted' && (
          <>
            <span className="doc-type">{doc.docType}</span>
            <div>{doc.facts.length} {doc.facts.length === 1 ? 'fact' : 'facts'}</div>
            {uncertain > 0 && <span className="uncertain" role="img" aria-label={message} title={message} />}
          </>
        )}
        {status === 'failed' && (
          <>
            <div>Could not read this file.</div>
            <button type="button" onClick={retry}><RotateCw size={14} />Retry</button>
          </>
        )}
      </div>
    </article>
  )
}
