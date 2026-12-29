import { apiBase } from './api.js'
import React, { useEffect, useState } from 'react'
import { SourceBadge } from './Source.jsx'

export default function Synopsis({ caseId, data, documents, onOpen }) {
  const [result, setResult] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      try {
        const response = await fetch(apiBase + `/api/narrative/${caseId}`, {
          method: 'POST', signal: controller.signal,
        })
        if (!response.ok) throw new Error('Synopsis unavailable')
        const { narrative, sourceDocIds } = await response.json()
        if (!controller.signal.aborted) setResult({ data, narrative, sourceDocIds })
      } catch {
        if (!controller.signal.aborted) setResult({ data, failed: true })
      }
    }
    load()
    return () => controller.abort()
  }, [caseId, data])

  if (result?.data !== data) return null
  if (result.failed) return <p role="alert">Could not load the synopsis.</p>
  if (!result.narrative) return null

  return (
    <div className="synopsis">
      <h3>Synopsis and List of Dates generator</h3>
      {result.narrative.split('\n').map((line, index) => {
        if (line === 'Unverified event - user confirmation required') {
          return <p key={index} className="synopsis-gap">{line}</p>
        }
        const doc = documents.find(item => item.id === result.sourceDocIds[index])
        if (!doc) return null
        const suffix = ` [${doc.filename}]`
        if (!line.endsWith(suffix)) return null
        return (
          <p key={index}>
            {line.slice(0, -suffix.length)}
            <SourceBadge doc={doc} onOpen={onOpen} />
          </p>
        )
      })}
    </div>
  )
}
