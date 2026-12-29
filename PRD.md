# ClaimKit — Product Requirements Document

Dec 28, 2026 · @Abhishek Anand

**Target implementation agent:** Codex / Astra 6.3\
**Event:** HACKCEMBER ‘26, Parul University, Vadodara — 29 December 2026\
**Build window:** 6 hours, solo developer

## 1. Context and mission

ClaimKit converts a consumer’s scattered proof of a failed online purchase into one organised, source-traceable complaint case.

**The problem.** When an online order goes wrong, the evidence is fragmented across apps: the invoice sits in email, the payment screenshot in a UPI app, the seller conversation in WhatsApp, the damaged-product photo in the phone gallery, and the support ticket number in a separate message. Before a consumer can complain formally, they must collect, order and cross-check all of it themselves. Most give up at this step.

**What ClaimKit is not.** It is not an AI that writes complaints. A complaint generator is replaceable by any general chatbot and must not be the product’s framing. ClaimKit operates on the step *before* drafting: reading the evidence, linking facts to their source files, ordering events in time, and surfacing contradictions between documents.

**Product thesis, one sentence.** Every fact ClaimKit states can be traced back to the document it came from.

**Primary user.** An Indian consumer, age 20 to 45, who has lost money on an e-commerce order, has partial evidence on their phone, and does not know what to do next. They are not a lawyer and will not read legal procedure.

**Category.** Evidence-to-filing infrastructure for consumer disputes. The adjacent players occupy different positions: government portals (National Consumer Helpline, e-Jagriti) handle intake and adjudication; Voxya and similar services provide human legal operations for a fee. The layer between them — turning raw evidence into a filing-ready case — is unoccupied.

**Primary success metric for the build.** A judge watching a live demo can see a fact on screen, click it, and land on the exact uploaded file that fact came from.

## 2. Hard constraints

These are facts about the build environment, not preferences. Every design decision in this document follows from them.

| Constraint | Value | Consequence for the implementation |
| --- | --- | --- |
| Total build time | 6 hours, of which \~5 are usable | Three features done well, not eight features started |
| Team size | 1 developer | No parallel workstreams; no feature needs two people |
| Code freeze | 15:50 local, hard | Deployment and submission must start by 15:20 |
| Gemma API key | Not available until event morning | All code must run in a mock mode with no key |
| Developer experience | Comfortable with React and JavaScript; no prior Gemma API experience | API behaviour is the largest unknown and must be verified first |
| Judging | Live demo plus Q&A | Any feature named in the pitch must be visible on screen |
| Deployment partner | Cloudflare | Frontend deploys to Cloudflare Pages; an Express server does not |

**Event schedule.** Check-in 08:30. Build sprint starts 09:30. Gemma mentorship window 11:00 to 13:00. Lunch 13:00 to 13:45. Final prototyping, deployment and pitch prep 13:45 to 15:30. Code freeze and submission 15:50. Live judging 16:00 to 17:30.

**The controlling constraint.** The build window is shorter than it appears. Subtract lunch and the submission buffer and roughly five hours remain, and pitch preparation sits inside that. A feature list sized for a 24-hour hackathon will produce a broken demo here.

**Scope rule derived from the above.** If a feature cannot be demonstrated on screen in under twenty seconds, it belongs in the roadmap slide, not in the build.

## 3. Non-negotiable rules

The implementing agent must treat these as invariants. Code that violates any of them is wrong even if it works.

**R1 — Gemma models only.** Every model call must use a Gemma model through the Google Gemini API. The permitted model IDs are `gemma-4-26b-a4b-it` and `gemma-4-31b-it`. Calling any non-Gemma model is a disqualifying rule violation for the event’s featured prize. Do not add a non-Gemma fallback path anywhere in the codebase.

**R2 — The system never generates law.** The model must never produce a case citation, a statute number, a section reference, a precedent, or a legal conclusion. All statutory content is hard-coded from the verified table in section 11. This rule exists because in *Pooja Ramesh Singh v. Jammu and Kashmir Bank Ltd.* (2026 INSC 668, decided 2 July 2026) the Supreme Court of India set aside tribunal orders that had relied on six AI-fabricated precedents, holding that a decision contaminated by hallucinated material is no decision in the eyes of the law, and directed a zero-tolerance approach to citing unverified AI-generated material.

**R3 — The model never guesses a value.** If a field is not visible in a document, the extraction must return `null`. If the model is uncertain, the field name goes into `low_confidence_fields` and the user must confirm it before that fact enters the case. Inferred or plausible values are prohibited.

**R4 — Arithmetic and ordering belong to code.** Deadline dates, the limitation date, jurisdiction thresholds, annexure numbering and page numbering are computed by deterministic JavaScript, never by the model. Models make arithmetic errors; this removes an entire class of demo failure.

**R5 — Nothing is sent on the user’s behalf.** ClaimKit produces a draft email and a downloadable evidence pack. It does not send email, does not integrate a mail provider, and does not submit anything to any portal. The act of sending stays with the user.

**R6 — No legal advice and no outcome prediction.** ClaimKit must not state that a case is strong, likely to succeed, or worth a particular amount. Completeness of evidence may be reported; probability of winning may not. See section 8 for the permitted framing.

**R7 — Contact details are never generated.** Company grievance-officer contact details come from a hand-verified list with a source URL per entry. The model must never be asked to produce an email address.

## 4. Technology stack and decisions

**Stack.** React with Vite on the frontend. Node with Express on the backend. The `@google/genai` SDK for all Gemma calls, invoked only from the backend. No database in the P0 build. No CSS framework beyond plain CSS.

**Dependency policy.** Install only what is listed here: `express`, `cors`, `dotenv`, `multer`, `@google/genai` on the server; `react`, `react-dom`, `lucide-react` on the client. Do not add a state-management library, a component library, a date library, or a PDF library until the phase that needs it. Prefer the smallest working change over a new abstraction: do not write a wrapper component around something the platform already does.

### Architecture decision records

**ADR-1 — The API key lives only on the server.** The browser never holds `GEMINI_API_KEY`. The client uploads files to the Express server; the server calls Gemma and returns structured facts. Rationale: a key in frontend code is both a security failure and a visible mistake during judging.

**ADR-2 — Use `gemma-4-26b-a4b-it` as the only model.** The registration answer described a two-model split, with the 31B dense model for harder reasoning. Do not implement that split during the sprint. The 26B mixture-of-experts model activates roughly 3.8 billion parameters at inference, which makes it materially faster, and demo latency is what judges feel. Keep `gemma-4-31b-it` configurable through an environment variable as a fallback if the 26B model is unavailable on the event key. Rationale: one model is one prompt format, one failure mode, and one latency profile to tune.

**ADR-3 — No Firebase in P0.** Case state lives in a server-side in-memory object keyed by a session id. Rationale: Firestore and Storage setup, security rules, SDK configuration and CORS consume roughly forty-five minutes and add nothing a judge can see. Persistence is a P2 item.

**ADR-4 — Images only as input, no PDF in P0.** Accept `image/png`, `image/jpeg` and `image/webp`. Do not implement PDF ingestion during the sprint. Rationale: Gemma accepts image input directly, but rasterising a PDF page requires `pdfjs-dist` with a canvas backend or an external binary such as Poppler. Note for the agent: `pdf-lib` and `pdfkit` generate PDFs and cannot convert a PDF page into an image. Attempting PDF input is the single most likely way to lose an hour.

**ADR-5 — Deploy the frontend only.** Build the Vite client and deploy it to Cloudflare Pages. Run the Express server locally for the demo, or expose it through a tunnel. Rationale: Cloudflare Pages serves static assets; an Express application with `multer` requires Cloudflare Workers, a different runtime with no Node filesystem and no `multer` support. Porting the server is not a sprint task.

**ADR-6 — Conflict detection is plain JavaScript, not a model call.** Once each document has produced structured facts, comparing a field across documents is a loop. Rationale: it is deterministic, instant, free, cannot hallucinate, and demonstrates identically on screen. See section 8.

## 5. Data model

These shapes are the contract between the extraction layer, the reasoning layer and the UI. Implement them first; everything else depends on them.

```javascript
// A single fact pulled from one document. Provenance is mandatory.
ExtractedFact = {
  field:        string,          // "amount" | "order_id" | "delivery_date" | ...
  value:        string | number | null,
  sourceDocId:  string,          // which EvidenceDocument it came from
  sourceFile:   string,          // original filename, shown in the UI
  confidence:   "high" | "low",
  confirmed:    boolean          // true only after the user confirms a low one
}

// One uploaded file plus what the model read out of it.
EvidenceDocument = {
  id:           string,          // "doc_1"
  filename:     string,
  mimeType:     string,
  uploadedAt:   string,          // ISO 8601
  previewUrl:   string,          // object URL for click-to-source
  docType:      "invoice" | "payment_receipt" | "order_email"
                | "support_chat" | "delivery_status" | "other",
  facts:        ExtractedFact[],
  keyStatements: string[],
  rawModelOutput: string,        // kept for debugging during the sprint
  status:       "pending" | "extracted" | "failed"
}

// One dated event on the case timeline.
TimelineEvent = {
  id:           string,
  date:         string | null,   // "YYYY-MM-DD"; null means undated
  label:        string,          // "Payment successful"
  sourceDocId:  string | null,   // null means the user asserted it
  verified:     boolean          // false renders the unverified marker
}

// A disagreement between two documents about the same field.
Conflict = {
  id:           string,
  field:        string,          // "delivery_date"
  valueA:       string,
  sourceA:      string,          // filename
  valueB:       string,
  sourceB:      string,
  resolved:     boolean,
  resolution:   string | null    // which value the user accepted
}

// The whole case, held in memory on the server for the session.
Case = {
  id:            string,
  createdAt:     string,
  documents:     EvidenceDocument[],
  timeline:      TimelineEvent[],
  conflicts:     Conflict[],
  missingTypes:  string[],        // docTypes absent from the expected set
  claimAmount:   number | null,
  deadlines:     { label: string, date: string, basis: string }[],
  emailDraft:    string | null
}
```

**Invariants the agent must enforce.** Every `ExtractedFact` carries a non-empty `sourceDocId` and `sourceFile`; a fact without provenance is dropped, not displayed. A fact with `confidence: "low"` and `confirmed: false` never enters the timeline, the email draft or the case pack. A `TimelineEvent` with `verified: false` must render with a visible marker reading `Unverified event — user confirmation required`.

**API surface.** `POST /api/upload` accepts multipart files and returns `EvidenceDocument[]` with `status: "pending"`. `POST /api/extract/:docId` runs extraction and returns the populated document. `GET /api/case/:caseId` returns the assembled `Case` with timeline, conflicts and deadlines computed. `POST /api/confirm` accepts a fact id and a value and sets `confirmed: true`. `POST /api/draft-email/:caseId` returns `emailDraft`.

## 6. Gemma 4 integration specification

**Verified capability baseline.** Gemma 4 was released on 2 April 2026 under an Apache 2.0 licence in four sizes: Effective 2B, Effective 4B, 26B mixture-of-experts and 31B dense. The Gemini API hosts exactly two of them: `gemma-4-31b-it` and `gemma-4-26b-a4b-it`. Image input is documented and supported. Function calling is documented and supported. System instructions are documented and supported. Structured JSON output through a response schema is **not** documented on the Gemma on the Gemini API page, although the model card claims the capability.

**Consequence of that last point.** Do not depend on `responseSchema` or `responseMimeType`. Enforce JSON at the prompt level and validate in the backend. This is the most important integration decision in the document.

### Call shape

```javascript
import { GoogleGenAI } from "@google/genai";
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const response = await ai.models.generateContent({
  model: process.env.GEMMA_MODEL || "gemma-4-26b-a4b-it",
  contents: [{
    role: "user",
    parts: [
      { inlineData: { mimeType: file.mimetype, data: base64String } },
      { text: EXTRACTION_PROMPT }
    ]
  }]
});
const raw = (response.text || "").trim();
```

The image part comes before the text part. `data` is a base64 string with no data-URL prefix.

### Prompt A — extraction, one document per call

```text
You are an evidence extraction engine. Read this document image and
return ONLY a JSON object. No prose. No markdown code fences.

{
  "doc_type": "invoice | payment_receipt | order_email | support_chat | delivery_status | other",
  "company_name": string | null,
  "order_id": string | null,
  "product": string | null,
  "amount": number | null,
  "currency": string | null,
  "payment_date": "YYYY-MM-DD" | null,
  "delivery_date": "YYYY-MM-DD" | null,
  "complaint_ref": string | null,
  "key_statements": [string],
  "low_confidence_fields": [string]
}

Rules:
- If a value is not visible in the image, return null. Never guess.
- Any field you are unsure about goes into low_confidence_fields.
- Dates must be YYYY-MM-DD. If no year is shown, use 2026.
- Return numbers for amount, not strings. No currency symbols inside amount.
```

### Prompt B — case narrative, one call for the whole case

This call receives all confirmed facts plus the resolved timeline as JSON text, not images. It produces the chronological narrative described in section 9 as P1.

```text
You are writing a factual chronology for a consumer complaint.

You will receive a JSON array of confirmed facts, each with a source
filename. Write one short sentence per event, in date order.

Rules:
- Every sentence must be supported by a fact in the input.
- After each sentence, append the source filename in square brackets.
- Do not add events, motives, legal conclusions or statutes.
- If the input shows a gap in the sequence, write exactly:
  "Unverified event - user confirmation required"
- Output plain sentences, one per line. No headings, no JSON.
```

### Prompt C — complaint email, grounded drafting

Receives confirmed facts and the company name. Produces the email body only. The subject line, the annexure list and all statutory deadline wording are assembled by code, not by the model.

```text
Write a formal complaint email body for a consumer.

Use ONLY the facts provided below. Do not invent an order id, an amount,
a date, a policy, a statute or a case citation. Do not promise or predict
any outcome. Do not threaten.

Tone: formal, firm, factual. Refer to evidence as "Annexure A", "Annexure B"
in the order given. State clearly what the user wants and by when.

Facts:
{{CONFIRMED_FACTS_JSON}}
```

### JSON handling, mandatory

Models wrap JSON in code fences often enough that stripping is required, not optional.

````javascript
function parseModelJson(raw) {
  const cleaned = raw
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/, "")
    .trim();
  try { return { ok: true, data: JSON.parse(cleaned) }; }
  catch (e) { return { ok: false, error: e.message, raw }; }
}
````

On a parse failure, retry the same call exactly once with the sentence `Return valid JSON only. Your previous reply could not be parsed.` appended to the prompt. If the retry also fails, mark the document `status: "failed"` and show it in the UI as a failed card with a re-run button. Never crash the request and never silently drop the document.

### Operational notes

Set a request timeout of 30 seconds per document. Extract documents sequentially rather than in parallel on a shared event key, because a free-tier rate limit shared across a room of participants is a real risk. Log latency per call during the build so the demo can be paced. Keep `rawModelOutput` on each document during the sprint; it is the fastest way to diagnose a bad extraction while standing at a demo table.

## 7. Mock mode

The Gemma API key will not exist until the morning of the event. Every line of code must therefore be runnable and testable without it. This is not a convenience feature; it is the reason the build can start before the key arrives.

**Switch.** A single environment variable controls it.

```
CLAIMKIT_MODE=mock    # no network calls, fixture responses
CLAIMKIT_MODE=live    # real Gemma calls
GEMINI_API_KEY=
GEMMA_MODEL=gemma-4-26b-a4b-it
```

**Rule for the agent.** The mode check lives in exactly one place: a single `extractDocument(file)` function. Everything upstream and downstream is mode-agnostic. Do not scatter `if (mock)` branches through the codebase.

```javascript
async function extractDocument(file) {
  if (process.env.CLAIMKIT_MODE === "mock") {
    await sleep(900);                      // imitate real latency
    return mockFixtureFor(file.originalname);
  }
  return callGemma(file);                  // section 6
}
```

**The artificial delay matters.** Real extraction takes one to three seconds per document. If mock mode returns instantly, the loading states, the progress indicator and the sequential-extraction logic are never exercised, and they will all break at 10:00 on event morning. Keep the 900 ms sleep.

**Fixtures.** Create five fixture responses matching the five demo files by filename. They must be shaped exactly like real extraction output, including a deliberate low-confidence field and the planted date conflict.

```javascript
const FIXTURES = {
  "01_invoice.png": {
    doc_type: "invoice", company_name: "ExampleCart",
    order_id: "ORD-48217", product: "Laptop",
    amount: 25000, currency: "INR",
    payment_date: null, delivery_date: null, complaint_ref: null,
    key_statements: ["Tax invoice for one laptop"],
    low_confidence_fields: []
  },
  "02_payment.png": {
    doc_type: "payment_receipt", company_name: "ExampleCart",
    order_id: null, product: null,
    amount: 25000, currency: "INR",
    payment_date: "2026-12-01", delivery_date: null, complaint_ref: null,
    key_statements: ["UPI payment successful"],
    low_confidence_fields: ["company_name"]
  },
  "03_order_email.png": {
    doc_type: "order_email", company_name: "ExampleCart",
    order_id: "ORD-48217", product: "Laptop",
    amount: 25000, currency: "INR",
    payment_date: "2026-12-01", delivery_date: "2026-12-05", complaint_ref: null,
    key_statements: ["Expected delivery 5 December"],
    low_confidence_fields: []
  },
  "04_support_chat.png": {
    doc_type: "support_chat", company_name: "ExampleCart",
    order_id: "ORD-48217", product: null,
    amount: null, currency: null,
    payment_date: null, delivery_date: "2026-12-08", complaint_ref: "TKT-9931",
    key_statements: ["Agent states delivery by 8 December"],
    low_confidence_fields: []
  },
  "05_delivery_status.png": {
    doc_type: "delivery_status", company_name: "ExampleCart",
    order_id: "ORD-48217", product: null,
    amount: null, currency: null,
    payment_date: null, delivery_date: null, complaint_ref: null,
    key_statements: ["Status shows not delivered as of 10 December"],
    low_confidence_fields: []
  }
};
```

Note what these fixtures encode: `03_order_email` says the delivery date is 5 December and `04_support_chat` says 8 December. That disagreement is what the conflict detector must find. `02_payment` carries a low-confidence `company_name`, which is what the confirmation step must surface.

**Unknown filenames.** If an uploaded file is not in `FIXTURES`, return a generic `other` document with all fields null and `low_confidence_fields: ["doc_type"]`. The app must not crash on an unexpected upload during a demo.

**Switching to live on event morning.** The only steps are: paste the key into `.env`, set `CLAIMKIT_MODE=live`, restart the server, and run one real extraction against `01_invoice.png`. If the output shape matches the fixture shape, the whole application already works. Budget fifteen minutes for this, not an hour.

## 8. Deterministic logic

Everything in this section runs in plain JavaScript. No model call. This is a correctness requirement and also the product’s strongest answer to the question “how is this different from a chatbot”.

### 8.1 Conflict detection

Compare each comparable field across all extracted documents. If two documents carry different non-null values for the same field, that is a conflict.

```javascript
const COMPARABLE = ["amount", "order_id", "delivery_date", "payment_date", "company_name"];

function detectConflicts(documents) {
  const out = [];
  for (const field of COMPARABLE) {
    const seen = documents
      .filter(d => d.facts.some(f => f.field === field && f.value !== null))
      .map(d => ({
        value: String(d.facts.find(f => f.field === field).value),
        source: d.filename
      }));
    for (let i = 0; i < seen.length; i++) {
      for (let j = i + 1; j < seen.length; j++) {
        if (seen[i].value !== seen[j].value) {
          out.push({
            id: `cf_${field}_${i}_${j}`, field,
            valueA: seen[i].value, sourceA: seen[i].source,
            valueB: seen[j].value, sourceB: seen[j].source,
            resolved: false, resolution: null
          });
        }
      }
    }
  }
  return out;
}
```

Against the fixtures this returns one conflict: `delivery_date` is 2026-12-05 in `03_order_email.png` and 2026-12-08 in `04_support_chat.png`. That single result is the centre of the demo.

### 8.2 Missing evidence

Completeness is measured against a fixed expected set, never predicted by a model.

```javascript
const EXPECTED_FOR_NON_DELIVERY = [
  "invoice", "payment_receipt", "order_email",
  "support_chat", "delivery_status"
];

function missingTypes(documents) {
  const present = new Set(documents.map(d => d.docType));
  return EXPECTED_FOR_NON_DELIVERY.filter(t => !present.has(t));
}
```

**Permitted UI wording:** “Non-delivery claims usually need 5 document types. You have 4. Missing: delivery status.”

**Prohibited UI wording:** any score, percentage or grade describing the case, and any phrase such as “strong case”, “likely to succeed” or “you should win”. Rule R6 forbids outcome prediction. Report completeness of evidence, never strength of claim. A completeness count is a checklist result; a strength score is a legal opinion, and claiming not to give legal advice while displaying one is a contradiction a judge will find.

### 8.3 Deadline and limitation computation

All dates derive from the earliest confirmed complaint date using the verified statutory periods in section 11.

```javascript
function addDays(iso, n) {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
function addMonths(iso, n) {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCMonth(d.getUTCMonth() + n);
  return d.toISOString().slice(0, 10);
}
function addYears(iso, n) {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCFullYear(d.getUTCFullYear() + n);
  return d.toISOString().slice(0, 10);
}

function computeDeadlines(complaintDate, causeOfActionDate) {
  return [
    { label: "Grievance officer must acknowledge",
      date: addDays(complaintDate, 2),
      basis: "48 hours, E-Commerce Rules Rule 4(5)" },
    { label: "Grievance officer must redress",
      date: addMonths(complaintDate, 1),
      basis: "One month, E-Commerce Rules Rule 4(5)" },
    { label: "NCH outer response window",
      date: addDays(complaintDate, 30),
      basis: "Up to 30 days, National Consumer Helpline" },
    { label: "Limitation period ends",
      date: addYears(causeOfActionDate, 2),
      basis: "Two years from cause of action, Consumer Protection Act 2019" }
  ];
}
```

Every deadline object carries a `basis` string. The UI must display it. A date without a stated basis looks invented, which is exactly the impression this product exists to avoid.

### 8.4 Annexure labelling and pagination

Annexure letters follow upload order: A, B, C in sequence. Page numbers in the exported case pack are assigned by a counter during document assembly. Neither is ever produced by a model.

### 8.5 Redaction

Pattern-based masking applied to generated output, using regular expressions over the drafted text and the assembled pack: twelve-digit identity numbers, sixteen-digit card numbers, and bank account numbers of nine digits or more are replaced with a masked form showing only the last four characters.

**Honest scoping the agent must preserve.** Redaction in this build applies to ClaimKit’s *outputs*. It does not protect the *inputs*, because the uploaded image is sent to the Gemini API before any masking could occur. The genuine answer for input privacy is running Gemma locally, which is possible only because Gemma ships open weights. That is a roadmap item and must be presented as one. Claiming input-side privacy in a cloud-API architecture is a contradiction, and it is the kind of gap a technical judge finds in thirty seconds.

## 9. Build phases

Phases are ordered by dependency and by demo value. Do not begin a phase until the previous phase’s acceptance criteria pass. A phase that is behind schedule is cut, not rushed.

### P0 — must exist for the demo to mean anything

**P0.1 Project scaffold and upload (target 45 min).** Vite React client, Express server, `POST /api/upload` accepting multiple images with `multer`, files held in memory, `EvidenceDocument` records created with `status: "pending"`.

*Acceptance:* five images upload in one action and render as five cards showing filename and a thumbnail. No extraction yet.

**P0.2 Extraction in mock mode (target 45 min).** Implement `extractDocument`, the fixtures, `parseModelJson`, the retry path and the failed state. Extract sequentially with a visible per-card loading state.

*Acceptance:* each card progresses from pending to extracted and displays `docType`, amount, order id and dates. One card shows a low-confidence badge. A deliberately misnamed file produces a failed card with a re-run button rather than a crash.

**P0.3 Evidence dashboard with click-to-source (target 45 min).** Render every extracted fact as a chip carrying its source filename. Clicking a fact opens the source image.

*Acceptance:* clicking the amount chip opens `01_invoice.png`. This single interaction is the product thesis made visible and is the highest-value item in the entire build.

**P0.4 Timeline and conflict flag (target 90 min, the centrepiece).** Sort confirmed dated facts into `TimelineEvent[]`. Run `detectConflicts`. Render the timeline with a source label per event and the conflict as an inline card offering the two values with their sources and asking the user to confirm which is correct.

*Acceptance:* the timeline shows order placed, payment successful, expected delivery and not delivered, each with its source file. The 5 December versus 8 December conflict appears as an unresolved card. Choosing a value marks it resolved and updates the timeline.

**P0.5 Missing evidence strip (target 20 min).** Display `missingTypes` output using the permitted wording from section 8.2.

*Acceptance:* removing one file from the upload set changes the displayed count correctly.

### P1 — build only if P0 is complete and stable

**P1.1 Complaint email draft (target 45 min).** Prompt C against confirmed facts. Subject line, annexure list and deadline sentences assembled by code. Render in an editable textarea with a copy button and a `mailto:` link.

*Acceptance:* the draft contains no fact absent from the confirmed set, and no statute or citation the model produced.

*Note for the agent:* `mailto:` cannot carry attachments. The UI must say so in plain words next to the button. Do not build Gmail OAuth.

**P1.2 Case narrative (target 30 min).** Prompt B producing the chronological narrative with a source filename after each sentence and the exact string `Unverified event - user confirmation required` where the sequence has a gap.

*Positioning note:* present this in the pitch as a **Synopsis and List of Dates generator**, not as a “case story”. A chronological narrative with per-sentence sourcing is substantially the Synopsis with List of Dates that a formal consumer filing requires. That framing is credible to a judge; “AI writes your story” is not.

**P1.3 Deadline panel (target 20 min).** Render `computeDeadlines` output with each `basis` string visible.

### P2 — roadmap only, do not build during the sprint

Indexed PDF case pack export. Evidence integrity hashing and timestamps. WhatsApp chat import. Hindi interface. Voice input. Verified company contact directory. Firebase persistence. Local Gemma deployment for input-side privacy. Evidence graph visualisation. Jurisdiction and court-fee calculator.

**Discipline rule.** Items in P2 may appear on a roadmap slide. They must not appear in the live demo narration as though they exist, and they must not be described in the present tense. A feature named but not shown is the most common way a strong hackathon project loses to a weaker one.

### Schedule mapping

| Clock | Phase |
| --- | --- |
| 09:30 - 10:15 | P0.1 scaffold and upload |
| 10:15 - 11:00 | P0.2 extraction, mock mode |
| 11:00 - 11:15 | Switch to live key, verify one real extraction |
| 11:15 - 12:00 | P0.3 dashboard and click-to-source |
| 12:00 - 13:00 | P0.4 timeline and conflict, part one |
| 13:00 - 13:45 | Lunch; let a real extraction run and watch latency |
| 13:45 - 14:15 | P0.4 part two, plus P0.5 |
| 14:15 - 15:00 | P1.1 email draft |
| 15:00 - 15:20 | Deploy client to Cloudflare Pages |
| 15:20 - 15:50 | Rehearse demo twice, submit before freeze |

The 11:00 slot is deliberate: the Gemma mentorship window opens then, so the switch from mock to live happens with mentors in the room.

## 10. UI specification and design direction

**Screen count: one.** A single vertical page with four stacked regions. No routing, no tabs, no modals except the source-image viewer. A judge watches one scroll, not a navigation tour.

```
[ Region 1 ]  Upload zone + uploaded file cards
[ Region 2 ]  Evidence dashboard: extracted fact chips, each with source
[ Region 3 ]  Timeline + conflict cards + missing-evidence strip
[ Region 4 ]  Email draft panel (P1)
```

### Required states

Every asynchronous region needs four visible states and the agent must implement all four: **empty** (no files yet), **loading** (extraction running, per card), **loaded**, **failed** (extraction failed, with a re-run button). Skipping the failed state is how a demo dies in front of judges.

### Components

| Component | Content | Behaviour |
| --- | --- | --- |
| Upload zone | Drag-and-drop plus file picker | Accepts multiple images, rejects non-images with a clear message |
| Document card | Thumbnail, filename, detected type, status | Low-confidence badge when applicable |
| Fact chip | Field label, value, source filename | Click opens source image viewer |
| Timeline event | Date, label, source filename | Unverified events carry the required marker text |
| Conflict card | Field name, both values with their sources, two choice buttons | Resolving updates the timeline immediately |
| Completeness strip | Count present out of expected, list of missing types | No score, no percentage, no grade |
| Email panel | Editable textarea, copy button, mailto link | States plainly that mailto carries no attachments |

### Design direction

The instruction here is to avoid the default look that generated interfaces converge on: a cream or light-grey background, a generic geometric sans, three evenly spaced rounded cards, and a purple-to-blue gradient somewhere. Judges have seen that layout all day by the time they reach the fourth table.

Decide the following deliberately rather than by default:

- **A single accent colour with intent.** This product is about evidence and provenance. Pick one accent and use it only for provenance affordances — source links, the conflict state. Everything else stays neutral.
- **Monospace for evidence values.** Order ids, amounts and dates are data, not prose. Rendering them in a monospace face makes the interface read as a record rather than a chat. This is a small decision with a large effect on perceived credibility.
- **Density over whitespace.** Evidence tooling should look dense and instrumented, closer to a case file than a landing page. Resist generous padding.
- **One deliberate visual idea.** The source link is the product’s thesis. Give it a distinct, consistent visual treatment that appears nowhere else in the interface, so that a judge’s eye learns it within ten seconds of the demo starting.
- **Dark surface is a reasonable default here** and separates the project from the pale-card look, but commit to it fully rather than half-way.

### Accessibility and robustness minimums

Text contrast must remain readable at a projector’s washed-out gamma, which is harsher than a laptop screen. Every interactive element needs a visible focus state. The layout must survive a 1366 by 768 projector resolution without horizontal scrolling. Test at that size before the demo, not after.

## 11. Verified reference data

Every value here was verified against a primary or reported source. Hard-code these. The model must never produce them (rule R2).

### Statutory timelines

| Rule | Period | Source |
| --- | --- | --- |
| Grievance officer must acknowledge a consumer complaint | 48 hours | Consumer Protection (E-Commerce) Rules, Rule 4(5) |
| Grievance officer must provide a copy of the complaint as recorded | On acknowledgement | Added by the 2026 Amendment Rules |
| Grievance officer must redress the complaint | One month from receipt | Rule 4(5) |
| Intermediaries, for contrast, acknowledge and resolve | 24 hours and 7 days | IT Intermediary Guidelines, different regime |
| National Consumer Helpline outer window | Up to 30 days | NCH portal |
| Limitation period to file a consumer complaint | Two years from cause of action | Consumer Protection Act, 2019 |

**Gazette citation for the amendment:** Consumer Protection (E-Commerce) (Amendment) Rules, 2026, notified by the Department of Consumer Affairs vide G.S.R. 789(E) dated 9 September 2026, coming into force on 1 January 2027.

**Why this matters for the pitch.** Those rules come into force three days after the event. The amendment also requires e-commerce entities to disclose the grievance officer’s email address, landline and mobile number, which is the legal basis for ClaimKit’s contact directory — the details are required to be published, so nothing needs to be guessed. Rule R7 is therefore not a limitation; it is how the feature is supposed to work.

### Scale of the problem

| Figure | Value | Period |
| --- | --- | --- |
| Grievances received by NCH | 20,48,747 | FY 2025-26 |
| Average disposal time | 28 days | FY 2025-26, down from 53 days |
| Refunds facilitated, e-commerce sector | Over Rs 120 crore | 25 April 2025 to 30 November 2026 |
| Languages supported by NCH 1915 | 17 | Current |
| Companies in the NCH convergence programme | Over 2,000 | Current |
| Cases filed on e-Jagriti | Over 2.29 lakh, over 2.07 lakh disposed | Since 1 January 2025 launch |

**Correction to earlier drafts.** The figure of 1,169 partner companies is outdated; the current number exceeds 2,000. The refund figure of Rs 91 crore has been superseded by the Rs 120 crore e-commerce figure above.

**Claim to avoid.** Do not state that five lakh e-commerce complaints produced only 1.6 lakh e-Jagriti filings as though one funnels into the other. The first counts e-commerce complaints at NCH; the second counts e-Jagriti cases across all sectors. They are different populations and a judge with domain knowledge will catch the comparison. Use directional phrasing instead: *only a small fraction of these complaints ever reach a formal filing.*

### The disposal gap, the strongest available hook

The parliamentary reply records that all grievances from FY 2023-24 through FY 2025-26 have been disposed, a 100 per cent rate. Reported analysis of that same reply notes two things about it: participating firms enter their own resolutions into the system, and the ministry’s table contains no column for reopened cases.

So “disposed” is not the same as “resolved”, and the consumer holds no independent record of either. That gap is ClaimKit’s reason to exist, stated in one sentence a judge will remember.

### Legal-safety anchor

*Pooja Ramesh Singh v. Jammu and Kashmir Bank Ltd.*, 2026 INSC 668, decided 2 July 2026. The Supreme Court set aside orders of the NCLT dated 28 August 2024 and the NCLAT dated 11 September 2025 because the tribunal had relied on six precedents that were fake, wrongly cited, or contained paragraphs absent from the real judgments. The Court held that a decision contaminated by hallucinated material is no decision in the eyes of the law regardless of its correctness on the merits, directed a zero-tolerance approach to producing or citing unverified AI-generated precedent, and directed the Bar Council of India to frame guidelines.

This is the citation that justifies rule R2. Cite it by name and number; it is six months old and verifiable.

## 12. Out of scope

Explicit anti-goals. The implementing agent must not build these during the sprint even if they seem quick, and must not add them on its own initiative.

**Not building, technical.** PDF ingestion of any kind. Gmail or any OAuth integration. Automatic email sending. Firebase, Firestore or any database. User accounts or authentication. A Cloudflare Workers port of the backend. Server-side rendering. Any state-management library. Any component library. A graph visualisation library. Dark-mode toggling (pick one theme and commit).

**Not building, product.** Direct submission to e-Jagriti, the National Consumer Helpline, or any government portal. A payment or subscription flow. Multi-language interface beyond English in P0. Voice input. Case-status tracking over time. Reminder notifications. A company contact directory beyond a hard-coded sample of two or three entries for the demo.

**Not claiming, ever.** That ClaimKit is the first product of its kind in India. That it predicts case outcomes or success probability. That it provides legal advice. That a model was trained or fine-tuned on real data — the architecture calls a hosted Gemma model through the Gemini API and no training occurs anywhere in the system, so any claim of training is false and will collapse under one question in Q&A. That sensitive documents never leave the device, unless local inference has actually been implemented.

**Not generating, ever.** Case citations, statute numbers, section references, court precedents, company email addresses, phone numbers, grievance officer names, or any date that code can compute instead.

### Known gaps to state honestly if asked

An honest answer to a hard question scores better than a confident evasion, and judges ask hard questions precisely to see which one they get.

- Extraction accuracy on low-quality phone screenshots is unproven at scale; the confirmation step exists because of this, not in spite of it.
- Input-side privacy is not solved in this build; see section 8.5.
- The company contact directory is a hand-verified sample, not a maintained dataset.
- Voxya already occupies the adjacent, human-operated part of this market; ClaimKit is positioned before it in the process, not against it.
- Whether formal filing documents are required in every case has not been independently verified for every claim type.

## 13. Demo script

Total running time: ninety seconds of demo, thirty seconds of framing. Rehearse it twice before the freeze.

**Opening line, before touching the laptop.**

> “Last year the National Consumer Helpline received twenty lakh grievances and reported that every single one was disposed. But companies mark their own resolutions, and the table has no column for reopened cases. So the consumer never holds an independent record of what actually happened. That is what I built.”

**The run, in order.**

1. Drop all five evidence files into the upload zone at once. Say nothing while they extract; let the per-card loading states carry it.
2. As cards resolve, point at one low-confidence badge. “The model is not sure about this one, so it is not in the case yet. It asks me.”
3. **Click a fact chip and let the source image open.** Pause here. “Every fact on this screen points back to the file it came from. Nothing in this case is something the AI decided.” This is the single most important two seconds of the demo.
4. Scroll to the timeline. Read two events aloud with their source filenames.
5. **Stop on the conflict card.** “The order email says delivery on the fifth. The support chat says the eighth. I did not write that check into a prompt — it is a comparison in code, so it cannot hallucinate. ClaimKit does not pick a side. It asks me which one is right.” Resolve it on screen and let the timeline update.
6. Show the completeness strip. “Four of five document types. Missing: delivery status.” Do not say the case is strong.
7. If P1 shipped, open the email draft. “Formal, factual, annexures numbered, and the deadline wording comes from the rules, not from the model.”

**Closing line.**

> “The amended e-commerce rules come into force on the first of January — three days from now. Grievance officers get forty-eight hours to acknowledge and one month to redress. ClaimKit builds the dated paper trail that starts that clock. One platform, every proof, one organised case.”

### Demo discipline

Run it fully offline-safe. Before judging begins, run the complete flow once and keep the resulting case in memory, so that if the network or the API fails during judging you can still walk the screen. Do not reload the page during the demo.

Narrate only what is on screen. Every roadmap item stays in the future tense or stays unmentioned.

If an extraction returns something wrong in front of a judge, do not hide it. Say: “That is exactly why the confirmation step exists” and correct it on screen. A visible correction demonstrates the product’s core claim better than a clean run does.

## 14. Judge Q&A preparation

Answer in two sentences, then stop. Over-explaining reads as uncertainty.

| Question | Answer |
| --- | --- |
| Why not just use ChatGPT? | ChatGPT writes text from what you paste. ClaimKit reads the files, keeps every fact tied to the file it came from, and finds where two documents disagree — which is a comparison across documents, not a writing task. |
| The government already has an AI chatbot for this. | The helpline guides you through filing. ClaimKit prepares the evidence you need before you get there, and gives you an independent record the portal does not. |
| Why Gemma and not Gemini? | The event requires Gemma, and it is also the right fit: this is multimodal document reading, and Gemma ships open weights, which means the same pipeline can run locally for sensitive documents. A proprietary API cannot offer that. |
| What if the model reads a value wrong? | Every fact shows its source, and anything the model is unsure about is held back until I confirm it. I will show you — here is one being held right now. |
| Isn’t this legal advice? | No. It organises documents and drafts correspondence the user reviews and sends. It states no legal conclusion and predicts no outcome. |
| How do you stop it inventing case law? | It is not allowed to produce law at all. Every statutory date is hard-coded and verified; the model only reads the user’s documents. The Supreme Court set aside tribunal orders over fabricated citations in July, so this was a design constraint from the start. |
| How do you get grievance officer emails? | From a hand-verified list with a source link per entry, and the user confirms before sending. The amended e-commerce rules actually require platforms to publish those details, so nothing needs guessing. |
| What about privacy? The documents have account numbers. | Outputs are redacted before they leave. Input-side privacy is not solved here — the images still go to the API. The real answer is running Gemma locally, and that is possible because the weights are open. That is on the roadmap, not in this build. |
| Is anyone already doing this? | Voxya runs the human, lawyer-led side of this market and does it at scale. They send the legal notice; ClaimKit does the step before — turning evidence into a file-ready case. |
| How would you make money? | Free evidence organisation, paid case packs per dispute, and institutional access for legal-aid clinics. Average disputes are small, so pricing has to stay low. That is a hypothesis I have not validated. |
| You built this in six hours alone? | Yes, and that is why the scope is narrow. Upload, extraction with provenance, timeline, conflict detection. The rest is roadmap and I will not pretend otherwise. |
| What breaks at scale? | Extraction accuracy on poor screenshots, and the contact directory needs maintaining. Both are why the confirmation step is not optional. |

### The one-liner to repeat

> “ClaimKit does not write your complaint. It builds a record of your evidence where every single line can be traced back to its source.”

### Three things not to say

Do not say the model was trained on real data; nothing is trained anywhere in this system. Do not say this is India’s first such product. Do not describe a roadmap feature in the present tense. Each of these collapses under one follow-up question, and a judge who catches one will stop trusting everything else.
