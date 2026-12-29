import { extractDocument } from './extract.js'

const prompt = `You are an evidence extraction engine. Read this document image and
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
const correction = 'Return valid JSON only. Your previous reply could not be parsed.'

export function parseModelJson(raw) {
  const cleaned = raw
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/, "")
    .trim();
  try { return { ok: true, data: JSON.parse(cleaned) }; }
  catch (e) { return { ok: false, error: e.message, raw }; }
}

export async function populateDocument(document, buffer, read = extractDocument) {
  const file = { originalname: document.filename, mimetype: document.mimeType, buffer, prompt }
  let rawModelOutput = ''
  let parsed
  for (let attempt = 0; attempt < 2; attempt++) {
    const output = await read(file)
    rawModelOutput = typeof output === 'string' ? output.trim() : JSON.stringify(output)
    parsed = parseModelJson(rawModelOutput)
    if (parsed.ok) break
    file.prompt += '\n' + correction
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
  return {
    ...document,
    docType: data.doc_type,
    facts,
    keyStatements: key_statements,
    rawModelOutput,
    status: 'extracted',
  }
}
