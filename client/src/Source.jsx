import React, { useEffect, useRef } from 'react'
import { ArrowUpRight, X } from 'lucide-react'
import './styles/source.css'

export function SourceBadge({ doc, onOpen }) {
  const name = Array.from(doc.filename)
  const label = name.length > 20
    ? name.slice(0, 10).join('') + '…' + name.slice(-9).join('')
    : doc.filename
  return (
    <button className="source-badge" type="button" title={doc.filename}
      aria-label={`Open source ${doc.filename}`} aria-haspopup="dialog" onClick={() => onOpen(doc)}>
      <ArrowUpRight size={14} aria-hidden="true" />
      {label}
    </button>
  )
}

export function SourceViewer({ doc, onClose }) {
  const viewer = useRef(null)
  useEffect(() => {
    viewer.current.showModal()
  }, [])

  return (
    <dialog className="source-viewer" ref={viewer} onClose={onClose} aria-labelledby="source-name">
      <div className="viewer-bar">
        <span id="source-name">{doc.filename}</span>
        <button className="neutral-button" type="button" onClick={() => viewer.current.close()}>
          <X size={16} aria-hidden="true" /> Close
        </button>
      </div>
      <img src={doc.previewUrl} alt={doc.filename} />
    </dialog>
  )
}
