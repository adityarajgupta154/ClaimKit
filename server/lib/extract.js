import { setTimeout as sleep } from 'node:timers/promises'
import { GoogleGenAI } from '@google/genai'
import { createHash } from 'node:crypto'
import { DEMO_EVENT_DATES, FIXTURES, SCREENSHOTS } from './fixtures.js'

const GEMMA_MODELS = ['gemma-4-26b-a4b-it', 'gemma-4-31b-it']

async function requestGemma(ai, model, file) {
  const started = performance.now()
  try {
    const response = await ai.models.generateContent({
      model,
      contents: [{
        role: 'user',
        parts: [
          { inlineData: { mimeType: file.mimetype, data: file.buffer.toString('base64') } },
          { text: file.prompt },
        ],
      }],
      config: { httpOptions: { timeout: 30_000 } },
    })
    return (response.text || '').trim()
  } finally {
    console.log('Gemma request:', file.originalname, model, Math.round(performance.now() - started), 'ms')
  }
}

async function callGemma(file) {
  const apiKey = process.env.GEMINI_API_KEY?.trim()
  if (!apiKey) throw new Error('GEMINI_API_KEY is missing from the server environment')
  const primary = process.env.GEMMA_MODEL || GEMMA_MODELS[0]
  if (!GEMMA_MODELS.includes(primary)) {
    throw new Error('Unsupported GEMMA_MODEL')
  }
  const alternate = GEMMA_MODELS.find(name => name !== primary)
  const ai = new GoogleGenAI({ apiKey })
  // The SDK creates a fresh 30-second timeout for each request.
  let model = primary
  for (let attempt = 0; ; attempt++) {
    try {
      return await requestGemma(ai, model, file)
    } catch (error) {
      if (attempt >= 2) throw error
      if (error.status === 404 && model === primary) {
        model = alternate
        continue
      }
      const timedOut = ['TimeoutError', 'AbortError'].includes(error.name)
      const network = error instanceof TypeError && error.message === 'fetch failed'
      if (!timedOut && !network && ![408, 429, 500, 502, 503, 504].includes(error.status)) throw error
      if (attempt === 0 && !network) model = alternate
      await sleep((error.status === 429 ? 4000 : 1000) * 2 ** attempt)
    }
  }
}

export async function extractDocument(file) {
  const mode = process.env.CLAIMKIT_MODE || 'mock'
  if (mode === 'live') return callGemma(file)
  if (mode !== 'mock') throw new Error('Invalid CLAIMKIT_MODE')

  await sleep(900)
  if (file.buffer) {
    const key = createHash('sha256').update(file.buffer).digest('hex').toUpperCase()
    if (SCREENSHOTS[key]) return { low_confidence_fields: [], key_statements: [], ...SCREENSHOTS[key] }
  }
  if (Object.hasOwn(FIXTURES, file.originalname)) {
    return { ...FIXTURES[file.originalname], ...DEMO_EVENT_DATES[file.originalname] }
  }
  return {
    doc_type: 'other', company_name: null, order_id: null, product: null,
    amount: null, currency: null, payment_date: null, delivery_date: null,
    complaint_ref: null, key_statements: [], low_confidence_fields: ['doc_type'],
  }
}
