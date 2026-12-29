import dotenv from 'dotenv'
dotenv.config({ path: new URL('./.env', import.meta.url) })
import express from 'express'
import cors from 'cors'
import multer from 'multer'
import { randomUUID } from 'node:crypto'
import { populateDocument } from './lib/document.js'
import { buildTimeline } from './lib/timeline.js'
import { caseConflicts } from './lib/conflicts.js'
import { missingTypes } from '../shared/completeness.js'
import { draftEmail } from './lib/draft-email.js'
import { narrative } from './lib/narrative.js'

const app = express()
const port = process.env.PORT || 5000
const cases = Object.create(null)
const upload = multer({
  storage: multer.memoryStorage(),
  defParamCharset: 'utf8',
  limits: { fileSize: 20 * 1024 * 1024 },
})

function isSupportedImage({ mimetype, buffer }) {
  switch (mimetype) {
    case 'image/png':
      return buffer.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))
    case 'image/jpeg':
      return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff
    case 'image/webp':
      return buffer.toString('latin1', 0, 4) === 'RIFF' &&
        buffer.toString('latin1', 8, 12) === 'WEBP'
    default:
      return false
  }
}

app.use(cors({ exposedHeaders: ['X-Case-Id'] }))
app.get('/api/health', (request, response) => {
  response.json({ ok: true, mode: process.env.CLAIMKIT_MODE || 'mock' })
})

app.post('/api/upload', upload.array('files'), (request, response) => {
  const { files } = request
  if (!files?.length || !files.every(isSupportedImage)) {
    return response.status(400).json({ error: 'Upload PNG, JPEG or WebP images only.' })
  }

  const existingId = request.get('X-Case-Id')
  if (existingId && !cases[existingId]) {
    return response.status(404).json({ error: 'Case expired. Reload and upload your images again.' })
  }
  const caseId = existingId || randomUUID()
  const record = cases[caseId] ??= {
    id: caseId,
    createdAt: new Date().toISOString(),
    documents: [],
    timeline: [],
    conflicts: [],
    missingTypes: [],
    claimAmount: null,
    deadlines: [],
    emailDraft: null,
    images: new Map(),
  }

  const documents = files.map(file => {
    const id = randomUUID()
    record.images.set(id, file.buffer)
    return {
      id,
      filename: file.originalname,
      mimeType: file.mimetype,
      uploadedAt: new Date().toISOString(),
      previewUrl: `/api/case/${caseId}/images/${id}`,
      docType: 'other',
      facts: [],
      keyStatements: [],
      rawModelOutput: '',
      status: 'pending',
    }
  })
  record.documents.push(...documents)
  record.emailDraft = null
  response.set('X-Case-Id', caseId).json(documents)
})

app.post('/api/extract/:docId', async (request, response) => {
  const { docId } = request.params
  const caseId = request.get('X-Case-Id')
  const record = caseId ? cases[caseId] : Object.values(cases).find(item => item.images.has(docId))
  const document = record?.documents.find(item => item.id === docId)
  if (!document) return response.status(404).json({ error: 'Document not found.' })
  if (document.status === 'extracted') return response.json(document)

  try {
    const result = await populateDocument(document, record.images.get(docId))
    Object.assign(document, result)
    if (result.status === 'failed') document.error = 'Gemma returned an incomplete response.'
    else delete document.error
    record.emailDraft = null
  } catch (error) {
    console.error('Extraction failed:', error.status || error.name)
    document.status = 'failed'
    if (['TimeoutError', 'AbortError'].includes(error.name) || [408, 504].includes(error.status)) {
      document.error = 'Gemma timed out. Try again shortly.'
    } else if (error.status === 429) {
      document.error = 'Gemma request limit reached. Wait before retrying.'
    } else if ([500, 502, 503].includes(error.status)) {
      document.error = 'Gemma is temporarily unavailable. Retry in a minute.'
    } else if ([401, 403, 404].includes(error.status)) {
      document.error = 'Check the server’s Gemma access and model settings.'
    } else {
      document.error = 'Extraction failed. Check the server connection and retry.'
    }
  }
  response.json(document)
})

app.post('/api/confirm', express.json(), (request, response) => {
  const { factId, value } = request.body ?? {}
  if (typeof factId !== 'string' || value == null) {
    return response.status(400).json({ error: 'Provide the fact ID and confirmed value.' })
  }
  const record = cases[request.get('X-Case-Id')]
  const [docId, field] = factId.split(':')
  const document = record?.documents.find(doc => doc.id === docId)
  const fact = document?.facts.find(item => item.field === field && item.sourceDocId === docId)
  if (!fact || fact.sourceFile !== document.filename || factId !== `${docId}:${field}`) {
    return response.status(404).json({ error: 'Fact not found.' })
  }
  if (fact.confidence !== 'low') {
    return response.status(409).json({ error: 'This fact does not require confirmation.' })
  }
  let nextValue = value
  if (typeof fact.value === 'number' || fact.field === 'amount') {
    const parsed = Number(String(value).replace(/,/g, '').trim())
    if (!Number.isFinite(parsed)) {
      return response.status(400).json({ error: 'Enter a valid number.' })
    }
    nextValue = parsed
  } else {
    nextValue = String(value).trim()
    if (!nextValue) {
      return response.status(400).json({ error: 'Confirmed value cannot be empty.' })
    }
  }
  fact.value = nextValue
  if (fact.field === 'doc_type') document.docType = nextValue
  fact.confirmed = true
  record.emailDraft = null
  response.json(fact)
})

function resolveClaimAmount(documents, conflicts) {
  const amountConflict = conflicts.find(item => item.field === 'amount')
  if (amountConflict?.resolved) {
    const num = Number(amountConflict.resolution)
    return Number.isFinite(num) ? num : null
  }
  if (amountConflict && !amountConflict.resolved) return null
  for (const doc of documents) {
    if (doc.status !== 'extracted') continue
    const fact = doc.facts.find(item =>
      item.field === 'amount' &&
      item.sourceDocId === doc.id &&
      item.sourceFile === doc.filename &&
      (item.confidence === 'high' || item.confirmed) &&
      typeof item.value === 'number')
    if (fact) return fact.value
  }
  return null
}

function addDays(iso, n) {
  const d = new Date(iso + 'T00:00:00Z')
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}
function addMonths(iso, n) {
  const d = new Date(iso + 'T00:00:00Z')
  d.setUTCMonth(d.getUTCMonth() + n)
  return d.toISOString().slice(0, 10)
}
function addYears(iso, n) {
  const d = new Date(iso + 'T00:00:00Z')
  d.setUTCFullYear(d.getUTCFullYear() + n)
  return d.toISOString().slice(0, 10)
}
function computeCaseDeadlines(complaintDate, causeOfActionDate) {
  const valid = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
  if (!valid(complaintDate) || !valid(causeOfActionDate)) return []
  return [
    { label: 'Grievance officer must acknowledge', date: addDays(complaintDate, 2), basis: '48 hours, Consumer Protection (E-Commerce) Rules, Rule 4(5)' },
    { label: 'Grievance officer must redress', date: addMonths(complaintDate, 1), basis: 'One month from receipt, Rule 4(5)' },
    { label: 'NCH outer response window', date: addDays(complaintDate, 30), basis: 'Up to 30 days, NCH portal' },
    { label: 'Limitation period ends', date: addYears(causeOfActionDate, 2), basis: 'Two years from cause of action, Consumer Protection Act, 2019' },
  ]
}

function assembleCase(record) {
  const { images, assertions = [], ...data } = record
  data.missingTypes = missingTypes(data.documents)
  data.conflicts = caseConflicts(record.documents, record.conflicts)
  data.claimAmount = resolveClaimAmount(data.documents, data.conflicts)
  data.deadlines = computeCaseDeadlines(record.complaintDate, record.causeOfActionDate)
  const excluded = new Set()
  for (const conflict of data.conflicts) {
    if (conflict.resolution !== conflict.valueA) excluded.add(`${conflict.sourceDocIdA}:${conflict.field}`)
    if (conflict.resolution !== conflict.valueB) excluded.add(`${conflict.sourceDocIdB}:${conflict.field}`)
  }
  data.timeline = buildTimeline(data.documents, assertions).filter(event => !excluded.has(event.id))
  return data
}

app.post('/api/case/:caseId/events', express.json(), (request, response) => {
  const record = cases[request.params.caseId]
  if (!record) return response.status(404).json({ error: 'Case not found.' })
  const { date, label } = request.body ?? {}
  const cleanLabel = typeof label === 'string' ? label.trim() : ''
  const cleanDate = typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : null
  if (!cleanLabel) return response.status(400).json({ error: 'Enter an event description.' })
  record.assertions ??= []
  record.assertions.push({
    id: `user_${randomUUID()}`,
    date: cleanDate,
    label: cleanLabel.slice(0, 140),
    sourceDocId: null,
    verified: false,
  })
  record.emailDraft = null
  response.status(201).json(assembleCase(record))
})

app.post('/api/case/:caseId/deadlines', express.json(), (request, response) => {
  const record = cases[request.params.caseId]
  if (!record) return response.status(404).json({ error: 'Case not found.' })
  const { complaintDate, causeOfActionDate } = request.body ?? {}
  const valid = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
  record.complaintDate = valid(complaintDate) ? complaintDate : null
  record.causeOfActionDate = valid(causeOfActionDate) ? causeOfActionDate : null
  response.json(assembleCase(record))
})

app.post('/api/narrative/:caseId', (request, response) => {
  const record = cases[request.params.caseId]
  if (!record) return response.status(404).json({ error: 'Case not found.' })
  const data = assembleCase(record)
  response.set('Cache-Control', 'no-store').json(narrative(data))
})

app.post('/api/draft-email/:caseId', express.json(), (request, response) => {
  const record = cases[request.params.caseId]
  if (!record) return response.status(404).json({ error: 'Case not found.' })
  const complaintDate = request.body?.complaintDate || record.complaintDate || null
  const draft = draftEmail(assembleCase(record), complaintDate, request.body?.issue)
  if (!draft) return response.status(422).json({ error: 'No confirmed evidence is available yet.' })
  record.emailDraft = draft.emailDraft
  response.set('Cache-Control', 'no-store').json(draft)
})

app.get('/api/case/:caseId', (request, response) => {
  const record = cases[request.params.caseId]
  if (!record) return response.status(404).json({ error: 'Case not found.' })
  response.set('Cache-Control', 'no-store').json(assembleCase(record))
})

app.post('/api/case/:caseId/conflicts/:id', express.json(), (request, response) => {
  const record = cases[request.params.caseId]
  if (!record) return response.status(404).json({ error: 'Case not found.' })
  const { sourceDocIdA, sourceDocIdB, resolution } = request.body ?? {}
  const conflict = caseConflicts(record.documents, record.conflicts).find(item =>
    item.id === request.params.id && item.sourceDocIdA === sourceDocIdA && item.sourceDocIdB === sourceDocIdB)
  if (!conflict || (conflict.resolved && conflict.resolution !== resolution)) {
    return response.status(409).json({ error: 'This conflict has changed.' })
  }
  if (resolution !== conflict.valueA && resolution !== conflict.valueB) {
    return response.status(400).json({ error: 'Choose one of the two values.' })
  }
  if (!conflict.resolved) {
    record.conflicts.push({ ...conflict, resolved: true, resolution })
    record.emailDraft = null
  }
  response.json(assembleCase(record))
})

app.delete('/api/case/:caseId/documents/:docId', (request, response) => {
  const { caseId, docId } = request.params
  const record = cases[caseId]
  if (!record) return response.status(404).json({ error: 'Case not found.' })
  record.documents = record.documents.filter(doc => doc.id !== docId)
  record.conflicts = record.conflicts.filter(item => item.sourceDocIdA !== docId && item.sourceDocIdB !== docId)
  record.images.delete(docId)
  record.emailDraft = null
  response.sendStatus(204)
})

app.get('/api/case/:caseId/images/:docId', (request, response) => {
  const { caseId, docId } = request.params
  const record = cases[caseId]
  const document = record?.documents.find(item => item.id === docId)
  if (!document) return response.sendStatus(404)
  response.set('Cache-Control', 'no-store').type(document.mimeType).send(record.images.get(docId))
})

app.use((error, request, response, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return response.status(400).json({ error: 'Each image must be 20 MB or smaller.' })
    }
    return response.status(400).json({ error: 'Attach images using the files field.' })
  }
  next(error)
})

app.listen(port, () => {
  console.log(`ClaimKit API listening on http://localhost:${port}`)
})
