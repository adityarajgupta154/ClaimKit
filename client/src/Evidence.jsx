import { apiBase } from './api.js'
import React, { useRef, useState } from 'react'
import {
  Check,
  CircleAlert,
  CloudUpload,
  Eye,
  FileImage,
  Layers,
  LoaderCircle,
  RotateCw,
  Trash2,
  Upload,
} from 'lucide-react'
import DocumentCard from './DocumentCard.jsx'
import './styles/evidence.css'

const types = ['image/png', 'image/jpeg', 'image/webp']

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export default function Evidence({ documents, setDocuments, caseId, variant = 'default', onOpen }) {
  const picker = useRef(null)
  const queue = useRef(Promise.resolve())
  const [reading, setReading] = useState(null)
  const [dragging, setDragging] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')

  function updateDocument(id, changes) {
    setDocuments(current => current.map(doc => doc.id === id ? { ...doc, ...changes } : doc))
  }

  function enqueue(ids) {
    queue.current = queue.current.then(async () => {
      for (const [index, id] of ids.entries()) {
        setReading({ id, label: `Reading ${index + 1} of ${ids.length}` })
        try {
          const response = await fetch(apiBase + `/api/extract/${id}`, {
            method: 'POST',
            headers: { 'X-Case-Id': caseId.current },
          })
          if (response.status === 404) {
            updateDocument(id, { status: 'failed', error: 'Case expired. Reload and upload your images again.' })
            continue
          }
          if (!response.ok) throw new Error('Extraction failed')
          const { previewUrl, ...extracted } = await response.json()
          updateDocument(id, extracted)
        } catch {
          updateDocument(id, { status: 'failed', error: 'Server unreachable. Check the connection and retry.' })
        }
      }
      setReading(null)
    })
  }

  function retry(id) {
    updateDocument(id, { status: 'pending', error: null })
    enqueue([id])
  }

  const failed = documents.filter(doc => doc.status === 'failed')
  function retryFailed() {
    setDocuments(current => current.map(doc => doc.status === 'failed'
      ? { ...doc, status: 'pending', error: null } : doc))
    enqueue(failed.map(doc => doc.id))
  }

  async function remove(id) {
    setError('')
    try {
      const response = await fetch(apiBase + `/api/case/${caseId.current}/documents/${id}`, { method: 'DELETE' })
      if (!response.ok) throw new Error('Removal failed')
      URL.revokeObjectURL(documents.find(doc => doc.id === id).previewUrl)
      setDocuments(current => current.filter(doc => doc.id !== id))
    } catch {
      setError('Could not remove the document. Try again.')
    }
  }

  async function upload(files) {
    setDragging(false)
    if (uploading || !files.length) return
    if (files.some(file => !types.includes(file.type))) {
      setError('Upload PNG, JPEG or WebP images only.')
      return
    }

    setError('')
    setUploading(true)
    const body = new FormData()
    for (const file of files) body.append('files', file)
    try {
      const response = await fetch(apiBase + '/api/upload', {
        method: 'POST',
        headers: caseId.current ? { 'X-Case-Id': caseId.current } : {},
        body,
      })
      const result = await response.json()
      if (!response.ok) {
        setError(result.error)
        return
      }
      caseId.current = response.headers.get('X-Case-Id')
      const uploaded = result.map((doc, index) => ({
        ...doc,
        fileSize: files[index].size,
        previewUrl: URL.createObjectURL(files[index]),
      }))
      setDocuments(current => [...current, ...uploaded])
      enqueue(result.map(doc => doc.id))
    } catch {
      setError('Upload failed. Check the server connection and try again.')
    } finally {
      setUploading(false)
    }
  }

  const state = uploading ? 'uploading' : dragging ? 'dragover' : documents.length ? 'has-files' : 'empty'
  const prompts = {
    empty: 'Drop your invoice, payment screenshot, order email, chat and delivery status.',
    dragover: 'Release to upload images.',
    uploading: 'Uploading images…',
    'has-files': 'Drop more evidence here.',
  }

  if (variant === 'light') {
    const busy = Boolean(reading) || uploading
    return (
      <div className="ev-light">
        <input
          ref={picker} type="file" hidden multiple accept={types.join(',')}
          onChange={event => {
            upload(Array.from(event.target.files))
            event.target.value = ''
          }}
        />
        <div
          role="button"
          tabIndex={0}
          className="ev-dropzone"
          data-state={state}
          aria-busy={uploading}
          onClick={() => !uploading && picker.current.click()}
          onKeyDown={event => {
            if ((event.key === 'Enter' || event.key === ' ') && !uploading) {
              event.preventDefault()
              picker.current.click()
            }
          }}
          onDragOver={event => {
            event.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={event => {
            event.preventDefault()
            upload(Array.from(event.dataTransfer.files))
          }}
        >
          <span className="ev-ghost ev-ghost-left" aria-hidden="true" />
          <span className="ev-ghost ev-ghost-right" aria-hidden="true" />
          <CloudUpload size={44} strokeWidth={2} className="ev-cloud" aria-hidden="true" />
          <strong className="ev-drop-title">
            {uploading ? 'Uploading your files…' : dragging ? 'Release to upload images' : 'Drag & drop your files here'}
          </strong>
          <p className="ev-drop-sub">
            or <span className="ev-browse-link">click to browse</span> from your device
          </p>
          <div className="ev-format-row">
            <span className="ev-fmt"><FileImage size={13} aria-hidden="true" /> PNG</span>
            <span className="ev-fmt"><FileImage size={13} aria-hidden="true" /> JPEG</span>
            <span className="ev-fmt"><FileImage size={13} aria-hidden="true" /> WebP</span>
            <span className="ev-limit">(Images only · max 20 MB per file)</span>
          </div>
        </div>

        {error && <p className="ev-alert" role="alert"><CircleAlert size={16} />{error}</p>}

        <div className="ev-list-head">
          <h3>
            <Layers size={17} className="ev-blue-icon" aria-hidden="true" />
            <span>Uploaded Evidence ({documents.length})</span>
          </h3>
          {failed.length > 1 && (
            <button type="button" className="ev-retry-all" disabled={busy} onClick={retryFailed}>
              <RotateCw size={13} aria-hidden="true" />
              Retry failed ({failed.length})
            </button>
          )}
        </div>

        {documents.length === 0 ? (
          <div className="ev-empty-list">No files uploaded yet. Drop screenshots, invoices or chat images above.</div>
        ) : (
          <ul className="ev-file-list">
            {documents.map(doc => {
              const isReading = reading?.id === doc.id
              const size = formatBytes(doc.fileSize)
              const meta = doc.status === 'extracted'
                ? `${doc.docType.replaceAll('_', ' ')} · ${doc.facts.length} ${doc.facts.length === 1 ? 'fact' : 'facts'}${size ? ' · ' + size : ''}`
                : doc.status === 'failed'
                  ? (doc.error || 'Could not read this file.')
                  : `${size ? size + ' · ' : ''}Uploaded just now`
              return (
                <li key={doc.id} className="ev-file-row" data-status={doc.status}>
                  <span className="ev-file-thumb">
                    {doc.previewUrl ? (
                      <img src={doc.previewUrl} alt="" />
                    ) : (
                      <FileImage size={18} aria-hidden="true" />
                    )}
                  </span>
                  <div className="ev-file-info">
                    <strong title={doc.filename}>{doc.filename}</strong>
                    <small>{meta}</small>
                  </div>
                  <div className="ev-file-status">
                    {doc.status === 'extracted' && (
                      <span className="ev-badge ev-badge-ok">
                        <Check size={13} strokeWidth={2.8} aria-hidden="true" />
                        Read &amp; Extracted
                      </span>
                    )}
                    {doc.status === 'pending' && (
                      <span className="ev-badge ev-badge-busy">
                        <LoaderCircle size={13} className="ev-spin" aria-hidden="true" />
                        {isReading ? 'Analysing…' : 'Queued'}
                      </span>
                    )}
                    {doc.status === 'failed' && (
                      <span className="ev-badge ev-badge-fail">
                        <CircleAlert size={13} aria-hidden="true" />
                        Failed
                      </span>
                    )}
                  </div>
                  <div className="ev-file-actions">
                    {doc.status === 'failed' && (
                      <button type="button" className="ev-icon-btn" title="Retry extraction"
                        aria-label={`Retry ${doc.filename}`} onClick={() => retry(doc.id)}>
                        <RotateCw size={15} aria-hidden="true" />
                      </button>
                    )}
                    <button type="button" className="ev-icon-btn" title="Preview image"
                      aria-label={`Preview ${doc.filename}`} onClick={() => onOpen?.(doc)}>
                      <Eye size={16} aria-hidden="true" />
                    </button>
                    <button type="button" className="ev-icon-btn ev-icon-del" title="Remove file"
                      aria-label={`Remove ${doc.filename}`} onClick={() => remove(doc.id)}>
                      <Trash2 size={15} aria-hidden="true" />
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    )
  }

  return (
    <>
      <input
        ref={picker} type="file" hidden multiple accept={types.join(',')}
        onChange={event => {
          upload(Array.from(event.target.files))
          event.target.value = ''
        }}
      />
      <button
        type="button" className="upload-zone" data-state={state}
        aria-busy={uploading} aria-disabled={uploading}
        onClick={() => !uploading && picker.current.click()}
        onDragOver={event => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={event => {
          event.preventDefault()
          upload(Array.from(event.dataTransfer.files))
        }}
      >
        <Upload size={16} aria-hidden="true" />
        <span aria-live="polite">
          {prompts[state]}
          <small>PNG, JPEG or WebP</small>
        </span>
        <span className="browse">{uploading ? 'Uploading…' : 'Choose files'}</span>
      </button>
      {error && <p role="alert"><CircleAlert size={16} />{error}</p>}
      <div className="documents">
        {documents.map(doc => (
          <DocumentCard key={doc.id} doc={doc} onRetry={retry} onRemove={remove}
            progress={reading?.id === doc.id ? reading.label : null} />
        ))}
      </div>
      {failed.length > 0 && <div className="read-errors" role="status">
        {[...new Set(failed.map(doc => doc.error).filter(Boolean))].map(reason => <p key={reason}>{reason}</p>)}
        {failed.length > 1 && <button className="neutral-button" disabled={!!reading || uploading}
          onClick={retryFailed}>Retry failed files ({failed.length})</button>}
      </div>}
    </>
  )
}
