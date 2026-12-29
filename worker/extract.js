import { DEMO_EVENT_DATES, FIXTURES, SCREENSHOTS } from '../server/lib/fixtures.js'

const GEMMA_MODELS = ['gemma-4-26b-a4b-it', 'gemma-4-31b-it']

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

function bytesToBase64(bytes) {
  let binary = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk))
  }
  return btoa(binary)
}

async function sha256Hex(bytes) {
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase()
}

async function requestGemma(apiKey, model, file) {
  const started = Date.now()
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        contents: [{
          role: 'user',
          parts: [
            { inlineData: { mimeType: file.mimetype, data: bytesToBase64(file.bytes) } },
            { text: file.prompt },
          ],
        }],
      }),
      signal: AbortSignal.timeout(30_000),
    })

    if (!response.ok) {
      const text = await response.text().catch(() => '')
      const err = new Error(text || `HTTP ${response.status}`)
      err.status = response.status
      throw err
    }

    const payload = await response.json()
    const raw = (payload?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '').trim()
    return raw
  } finally {
    console.log('Gemma request:', file.originalname, model, Date.now() - started, 'ms')
  }
}

async function callGemma(file, env) {
  const apiKey = env?.GEMINI_API_KEY?.trim()
  if (!apiKey) throw new Error('GEMINI_API_KEY is missing from the Worker secrets')
  const primary = env?.GEMMA_MODEL || GEMMA_MODELS[0]
  if (!GEMMA_MODELS.includes(primary)) throw new Error('Unsupported GEMMA_MODEL')
  const alternate = GEMMA_MODELS.find(name => name !== primary)

  let model = primary
  for (let attempt = 0; ; attempt++) {
    try {
      return await requestGemma(apiKey, model, file)
    } catch (error) {
      if (attempt >= 2) throw error
      if (error.status === 404 && model === primary) {
        model = alternate
        continue
      }
      const timedOut = ['TimeoutError', 'AbortError'].includes(error.name)
      const network = error instanceof TypeError
      if (!timedOut && !network && ![408, 429, 500, 502, 503, 504].includes(error.status)) throw error
      if (attempt === 0 && !network) model = alternate
      await sleep((error.status === 429 ? 4000 : 1000) * 2 ** attempt)
    }
  }
}

export async function extractDocument(file, env) {
  const mode = env?.CLAIMKIT_MODE || 'mock'
  if (mode === 'live') return callGemma(file, env)
  if (mode !== 'mock') throw new Error('Invalid CLAIMKIT_MODE')

  await sleep(900)
  if (file.bytes) {
    const key = await sha256Hex(file.bytes)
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
