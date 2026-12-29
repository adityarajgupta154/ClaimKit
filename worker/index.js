import { DurableObject } from 'cloudflare:workers'
import { extractDocument } from './extract.js'
import { buildTimeline } from '../server/lib/timeline.js'
import { caseConflicts } from '../server/lib/conflicts.js'
import { missingTypes } from '../shared/completeness.js'
import { draftEmail } from '../server/lib/draft-email.js'
import { narrative } from '../server/lib/narrative.js'

const MAX_FILE_SIZE = 20 * 1024 * 1024
const PROMPT = `You are an evidence extraction engine. Read this document image and
return ONLY a JSON object. No prose. No markdown code fences.

{
  "doc_type": "invoice | payment_receipt | order_email | support_chat | delivery_status | other",
  "company_name": string | null,
  "order_id": string | null,
  "product": string | null,
  "amount": number | null,
  "currency": string | null,
  "order_date": "YYYY-MM-DD" | null,
  "payment_date": "YYYY-MM-DD" | null,
  "delivery_date": "YYYY-MM-DD" | null,
  "non_delivery_date": "YYYY-MM-DD" | null,
  "complaint_ref": string | null,
  "key_statements": [string],
  "low_confidence_fields": [string]
}

Rules:
- If a value is not visible in the image, return null. Never guess.
- Any field you are unsure about goes into low_confidence_fields.
- Dates must be YYYY-MM-DD. If no year is shown, use 2026.
- Return numbers for amount, not strings. No currency symbols inside amount.`
const CORRECTION = 'Return valid JSON only. Your previous reply could not be parsed.'

function parseModelJson(raw) {
  const cleaned = raw.replace(/^```(?:json)?/i, '').replace(/```$/, '').trim()
  try { return { ok: true, data: JSON.parse(cleaned) } }
  catch (e) { return { ok: false, error: e.message, raw } }
}

async function populateDocument(document, bytes, env) {
  const file = { originalname: document.filename, mimetype: document.mimeType, bytes, prompt: PROMPT }
  let rawModelOutput = ''
  let parsed
  for (let attempt = 0; attempt < 2; attempt++) {
    const output = await extractDocument(file, env)
    rawModelOutput = typeof output === 'string' ? output.trim() : JSON.stringify(output)
    parsed = parseModelJson(rawModelOutput)
    if (parsed.ok) break
    file.prompt += '\n' + CORRECTION
  }
  const data = parsed.data
  if (!data?.doc_type || !Array.isArray(data.key_statements) || !Array.isArray(data.low_confidence_fields)) {
    return { ...document, status: 'failed', rawModelOutput, facts: [], keyStatements: [] }
  }
  const { key_statements, low_confidence_fields, ...fields } = data
  const facts = Object.entries(fields)
    .filter(([, value]) => value !== null)
    .map(([field, value]) => ({
      field,
      value,
      sourceDocId: document.id,
      sourceFile: document.filename,
      confidence: low_confidence_fields.includes(field) ? 'low' : 'high',
      confirmed: false,
    }))
  return { ...document, docType: data.doc_type, facts, keyStatements: key_statements, rawModelOutput, status: 'extracted' }
}

function isSupportedImage(mimeType, bytes) {
  if (mimeType === 'image/png') {
    const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
    return bytes.length >= 8 && sig.every((b, i) => bytes[i] === b)
  }
  if (mimeType === 'image/jpeg') {
    return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
  }
  if (mimeType === 'image/webp') {
    return bytes.length >= 12 &&
      String.fromCharCode(...bytes.subarray(0, 4)) === 'RIFF' &&
      String.fromCharCode(...bytes.subarray(8, 12)) === 'WEBP'
  }
  return false
}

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
function isIsoDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
}
function computeCaseDeadlines(complaintDate, causeOfActionDate) {
  if (!isIsoDate(complaintDate) || !isIsoDate(causeOfActionDate)) return []
  return [
    { label: 'Grievance officer must acknowledge', date: addDays(complaintDate, 2), basis: '48 hours, Consumer Protection (E-Commerce) Rules, Rule 4(5)' },
    { label: 'Grievance officer must redress', date: addMonths(complaintDate, 1), basis: 'One month from receipt, Rule 4(5)' },
    { label: 'NCH outer response window', date: addDays(complaintDate, 30), basis: 'Up to 30 days, NCH portal' },
    { label: 'Limitation period ends', date: addYears(causeOfActionDate, 2), basis: 'Two years from cause of action, Consumer Protection Act, 2019' },
  ]
}

function assembleCase(record) {
  const { assertions = [], ...data } = record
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

function corsHeaders(request, env) {
  const origin = request.headers.get('Origin') || ''
  const allowed = (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean)
  const isProjectPreview = /^https:\/\/[a-z0-9-]+\.claimkit-evidence-demo\.pages\.dev$/.test(origin)
  const allowOrigin = allowed.includes(origin) || isProjectPreview ? origin : (allowed[0] || '')
  return {
    ...(allowOrigin ? { 'Access-Control-Allow-Origin': allowOrigin } : {}),
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Case-Id',
    'Access-Control-Expose-Headers': 'X-Case-Id',
    'Vary': 'Origin',
  }
}

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...extraHeaders },
  })
}

export class CaseSession extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env)
    this.sql = ctx.storage.sql
    this.sql.exec('CREATE TABLE IF NOT EXISTS state (key TEXT PRIMARY KEY, value TEXT NOT NULL)')
    this.sql.exec('CREATE TABLE IF NOT EXISTS images (id TEXT PRIMARY KEY, mime_type TEXT NOT NULL, data BLOB NOT NULL)')
  }

  getRecord() {
    const rows = this.sql.exec('SELECT value FROM state WHERE key = ?', 'case').toArray()
    return rows.length ? JSON.parse(rows[0].value) : null
  }

  saveRecord(record) {
    this.sql.exec(
      'INSERT INTO state (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
      'case', JSON.stringify(record),
    )
  }

  getImage(docId) {
    const rows = this.sql.exec('SELECT mime_type, data FROM images WHERE id = ?', docId).toArray()
    if (!rows.length) return null
    return { mimeType: rows[0].mime_type, bytes: new Uint8Array(rows[0].data) }
  }

  async fetch(request) {
    const url = new URL(request.url)
    const path = url.pathname
    const method = request.method

    // POST /api/upload
    if (method === 'POST' && path === '/api/upload') {
      const form = await request.formData()
      const files = form.getAll('files').filter(item => typeof item !== 'string')
      if (!files.length) return json({ error: 'Upload PNG, JPEG or WebP images only.' }, 400)

      const parsedFiles = []
      for (const file of files) {
        if (file.size > MAX_FILE_SIZE) return json({ error: 'Each image must be 20 MB or smaller.' }, 400)
        const bytes = new Uint8Array(await file.arrayBuffer())
        if (!isSupportedImage(file.type, bytes)) {
          return json({ error: 'Upload PNG, JPEG or WebP images only.' }, 400)
        }
        parsedFiles.push({ name: file.name, type: file.type, bytes })
      }

      const caseId = url.searchParams.get('caseId')
      const isExisting = url.searchParams.get('existing') === '1'
      let record = this.getRecord()
      if (isExisting && !record) {
        return json({ error: 'Case expired. Reload and upload your images again.' }, 404)
      }
      record ??= {
        id: caseId,
        createdAt: new Date().toISOString(),
        documents: [],
        timeline: [],
        conflicts: [],
        assertions: [],
        missingTypes: [],
        claimAmount: null,
        deadlines: [],
        complaintDate: null,
        causeOfActionDate: null,
        emailDraft: null,
      }

      const documents = parsedFiles.map(file => {
        const id = crypto.randomUUID()
        this.sql.exec('INSERT INTO images (id, mime_type, data) VALUES (?, ?, ?)', id, file.type, file.bytes)
        return {
          id,
          filename: file.name,
          mimeType: file.type,
          uploadedAt: new Date().toISOString(),
          previewUrl: `/api/case/${record.id}/images/${id}`,
          docType: 'other',
          facts: [],
          keyStatements: [],
          rawModelOutput: '',
          status: 'pending',
        }
      })
      record.documents.push(...documents)
      record.emailDraft = null
      this.saveRecord(record)
      return json(documents, 200, { 'X-Case-Id': record.id })
    }

    // POST /api/extract/:docId
    const extractMatch = path.match(/^\/api\/extract\/([^/]+)$/)
    if (method === 'POST' && extractMatch) {
      const record = this.getRecord()
      const docId = extractMatch[1]
      const document = record?.documents.find(item => item.id === docId)
      if (!document) return json({ error: 'Document not found.' }, 404)
      if (document.status === 'extracted') return json(document)
      const img = this.getImage(docId)
      if (!img) return json({ error: 'Image missing.' }, 404)

      try {
        const result = await populateDocument(document, img.bytes, this.env)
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
      this.saveRecord(record)
      return json(document)
    }

    // POST /api/confirm
    if (method === 'POST' && path === '/api/confirm') {
      const { factId, value } = await request.json().catch(() => ({}))
      if (typeof factId !== 'string' || value == null) {
        return json({ error: 'Provide the fact ID and confirmed value.' }, 400)
      }
      const record = this.getRecord()
      const [docId, field] = factId.split(':')
      const document = record?.documents.find(doc => doc.id === docId)
      const fact = document?.facts.find(item => item.field === field && item.sourceDocId === docId)
      if (!fact || fact.sourceFile !== document.filename || factId !== `${docId}:${field}`) {
        return json({ error: 'Fact not found.' }, 404)
      }
      if (fact.confidence !== 'low') {
        return json({ error: 'This fact does not require confirmation.' }, 409)
      }
      let nextValue = value
      if (typeof fact.value === 'number' || fact.field === 'amount') {
        const parsed = Number(String(value).replace(/,/g, '').trim())
        if (!Number.isFinite(parsed)) return json({ error: 'Enter a valid number.' }, 400)
        nextValue = parsed
      } else {
        nextValue = String(value).trim()
        if (!nextValue) return json({ error: 'Confirmed value cannot be empty.' }, 400)
      }
      fact.value = nextValue
      if (fact.field === 'doc_type') document.docType = nextValue
      fact.confirmed = true
      record.emailDraft = null
      this.saveRecord(record)
      return json(fact)
    }

    // GET /api/case/:caseId
    const caseMatch = path.match(/^\/api\/case\/([^/]+)$/)
    if (method === 'GET' && caseMatch) {
      const record = this.getRecord()
      if (!record) return json({ error: 'Case not found.' }, 404)
      return json(assembleCase(record))
    }

    // POST /api/case/:caseId/events
    const eventsMatch = path.match(/^\/api\/case\/([^/]+)\/events$/)
    if (method === 'POST' && eventsMatch) {
      const record = this.getRecord()
      if (!record) return json({ error: 'Case not found.' }, 404)
      const { date, label } = await request.json().catch(() => ({}))
      const cleanLabel = typeof label === 'string' ? label.trim() : ''
      if (!cleanLabel) return json({ error: 'Enter an event description.' }, 400)
      record.assertions ??= []
      record.assertions.push({
        id: `user_${crypto.randomUUID()}`,
        date: isIsoDate(date) ? date : null,
        label: cleanLabel.slice(0, 140),
        sourceDocId: null,
        verified: false,
      })
      record.emailDraft = null
      this.saveRecord(record)
      return json(assembleCase(record), 201)
    }

    // POST /api/case/:caseId/deadlines
    const dlMatch = path.match(/^\/api\/case\/([^/]+)\/deadlines$/)
    if (method === 'POST' && dlMatch) {
      const record = this.getRecord()
      if (!record) return json({ error: 'Case not found.' }, 404)
      const { complaintDate, causeOfActionDate } = await request.json().catch(() => ({}))
      record.complaintDate = isIsoDate(complaintDate) ? complaintDate : null
      record.causeOfActionDate = isIsoDate(causeOfActionDate) ? causeOfActionDate : null
      this.saveRecord(record)
      return json(assembleCase(record))
    }

    // POST /api/case/:caseId/conflicts/:id
    const conflictMatch = path.match(/^\/api\/case\/([^/]+)\/conflicts\/([^/]+)$/)
    if (method === 'POST' && conflictMatch) {
      const record = this.getRecord()
      if (!record) return json({ error: 'Case not found.' }, 404)
      const conflictId = conflictMatch[2]
      const { sourceDocIdA, sourceDocIdB, resolution } = await request.json().catch(() => ({}))
      const conflict = caseConflicts(record.documents, record.conflicts).find(item =>
        item.id === conflictId && item.sourceDocIdA === sourceDocIdA && item.sourceDocIdB === sourceDocIdB)
      if (!conflict || (conflict.resolved && conflict.resolution !== resolution)) {
        return json({ error: 'This conflict has changed.' }, 409)
      }
      if (resolution !== conflict.valueA && resolution !== conflict.valueB) {
        return json({ error: 'Choose one of the two values.' }, 400)
      }
      if (!conflict.resolved) {
        record.conflicts.push({ ...conflict, resolved: true, resolution })
        record.emailDraft = null
        this.saveRecord(record)
      }
      return json(assembleCase(record))
    }

    // POST /api/narrative/:caseId
    const narrativeMatch = path.match(/^\/api\/narrative\/([^/]+)$/)
    if (method === 'POST' && narrativeMatch) {
      const record = this.getRecord()
      if (!record) return json({ error: 'Case not found.' }, 404)
      return json(narrative(assembleCase(record)))
    }

    // POST /api/draft-email/:caseId
    const draftMatch = path.match(/^\/api\/draft-email\/([^/]+)$/)
    if (method === 'POST' && draftMatch) {
      const record = this.getRecord()
      if (!record) return json({ error: 'Case not found.' }, 404)
      const body = await request.json().catch(() => ({}))
      const complaintDate = body?.complaintDate || record.complaintDate || null
      const draft = draftEmail(assembleCase(record), complaintDate)
      if (!draft) return json({ error: 'No confirmed evidence is available yet.' }, 422)
      record.emailDraft = draft.emailDraft
      this.saveRecord(record)
      return json(draft)
    }

    // DELETE /api/case/:caseId/documents/:docId
    const delMatch = path.match(/^\/api\/case\/([^/]+)\/documents\/([^/]+)$/)
    if (method === 'DELETE' && delMatch) {
      const record = this.getRecord()
      if (!record) return json({ error: 'Case not found.' }, 404)
      const docId = delMatch[2]
      record.documents = record.documents.filter(doc => doc.id !== docId)
      record.conflicts = record.conflicts.filter(item => item.sourceDocIdA !== docId && item.sourceDocIdB !== docId)
      this.sql.exec('DELETE FROM images WHERE id = ?', docId)
      record.emailDraft = null
      this.saveRecord(record)
      return new Response(null, { status: 204 })
    }

    // GET /api/case/:caseId/images/:docId
    const imgMatch = path.match(/^\/api\/case\/([^/]+)\/images\/([^/]+)$/)
    if (method === 'GET' && imgMatch) {
      const record = this.getRecord()
      const docId = imgMatch[2]
      const doc = record?.documents.find(item => item.id === docId)
      const img = doc ? this.getImage(docId) : null
      if (!img) return new Response(null, { status: 404 })
      return new Response(img.bytes, {
        status: 200,
        headers: { 'Content-Type': img.mimeType, 'Cache-Control': 'no-store' },
      })
    }

    return json({ error: 'Not found.' }, 404)
  }
}

export default {
  async fetch(request, env) {
    const cors = corsHeaders(request, env)
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors })
    }

    const url = new URL(request.url)
    const path = url.pathname

    if (request.method === 'GET' && path === '/api/health') {
      return json({ ok: true, mode: env.CLAIMKIT_MODE || 'mock' }, 200, cors)
    }

    let caseId = request.headers.get('X-Case-Id')
    let existing = Boolean(caseId)

    if (request.method === 'POST' && path === '/api/upload') {
      if (!caseId) {
        caseId = crypto.randomUUID()
        existing = false
      }
      url.searchParams.set('caseId', caseId)
      url.searchParams.set('existing', existing ? '1' : '0')
    } else if (!caseId) {
      const m = path.match(/^\/api\/(?:case|narrative|draft-email)\/([^/]+)/)
      caseId = m?.[1] || null
    }

    if (!caseId) {
      return json({ error: 'Case ID is required.' }, 400, cors)
    }

    const stub = env.CASE_STORE.get(env.CASE_STORE.idFromName(caseId))
    const forwarded = new Request(url.toString(), request)
    const resp = await stub.fetch(forwarded)
    const headers = new Headers(resp.headers)
    for (const [k, v] of Object.entries(cors)) headers.set(k, v)
    return new Response(resp.body, { status: resp.status, headers })
  },
}
