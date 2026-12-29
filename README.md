# ClaimKit

**Evidence-to-filing infrastructure for Indian consumer disputes.**

ClaimKit converts a consumer's scattered proof of a failed online purchase — invoices, UPI receipts, order emails, support chats, and delivery screenshots — into one organised, source-traceable complaint case.

> **Core thesis:** Every fact ClaimKit states can be traced back to the document it came from.

---

## Why ClaimKit

When an online order goes wrong, evidence lives across multiple apps. Before a consumer can file on NCH or e-Jagriti, they must gather, verify, order, and cross-check everything manually. ClaimKit operates on the step *before* drafting:

- **Source-linked extraction:** Every extracted fact carries mandatory `sourceDocId` and `sourceFile` provenance. Facts without provenance are dropped.
- **Human-in-the-loop confirmation:** Unseen values return `null` (never guessed). Uncertain readings go to `low_confidence_fields` and must be confirmed or corrected by the user before entering the timeline or draft.
- **Deterministic conflict detection:** Contradictions across documents (such as conflicting delivery dates) are detected in plain JavaScript — never by an LLM — and surfaced side by side for the user to resolve.
- **Hard-coded statutory deadlines:** Acknowledgement, redressal, NCH, and 2-year limitation dates are computed deterministically from verified Consumer Protection rules.

---

## System Architecture

```mermaid
flowchart LR
    U["Browser (React + Vite)"] -->|"Multipart PNG/JPEG/WebP + JSON"| API["Express API Server (:5000)"]
    API -->|"In-Memory Session Store"| MEM[("Cases & Image Buffers")]

    API -->|"extractDocument(file)"| SW{"CLAIMKIT_MODE"}
    SW -->|"live"| GEM["Google Gemini API\n(gemma-4-26b-a4b-it / gemma-4-31b-it)"]
    SW -->|"mock (900ms)"| FIX["Fixture & SHA-256\nScreenshot Set"]

    API --> DET["Deterministic JS Engine"]
    DET --> CONF["Conflict Detection"]
    DET --> TIME["Timeline & Synopsis"]
    DET --> COMP["Evidence Completeness"]
    DET --> DRAFT["Draft Email + Redaction"]

    U -->|"Client-side Canvas PDF"| PDF["Indexed Case Pack (PDF)"]
```

---

## End-to-End Case Flow

```mermaid
flowchart TD
    S1["01 · Create a Case\nCompany / Platform & Issue Type"] --> S2["02 · Upload Evidence\nPNG, JPEG or WebP (max 20 MB)"]
    S2 --> S3["03 · Extract Facts\nSequential Gemma 4 Reading + JSON Retry"]
    S3 --> Q1{"Low-Confidence\nFields?"}
    Q1 -->|"Yes"| C1["User Edits & Confirms Value"]
    Q1 -->|"No"| S4
    C1 --> S4["04 · Evidence Timeline\nDate-Sorted Events + Unverified Assertions"]
    S4 --> Q2{"Cross-Document\nConflicts?"}
    Q2 -->|"Yes"| C2["Conflict Card: User Picks Correct Source"]
    Q2 -->|"No"| S5
    C2 --> S5["05 · Check & Verify\nCompleteness Count + Statutory Deadlines"]
    S5 --> S6["06 · Grievance Contact\nHand-Verified Officers + Official Source URL"]
    S6 --> S7["07 · Generate Complaint\nGrounded Draft + PII Redaction + mailto:"]
    S7 --> S8["08 · Download Case Pack\nA4 PDF with Annexures A, B, C..."]
```

---

## Extraction & Retry Sequence

```mermaid
sequenceDiagram
    participant C as React Client
    participant S as Express Server
    participant G as Gemma 4 (Gemini API)

    C->>S: POST /api/upload (images)
    S-->>C: EvidenceDocument[] (status: "pending")

    loop Sequential per document
        C->>S: POST /api/extract/:docId
        S->>G: generateContent(image + Prompt A)
        alt 429 / 503 High Demand
            G-->>S: 503 UNAVAILABLE
            S->>G: Retry primary / alternate Gemma 4 model
        end
        G-->>S: Raw model output
        S->>S: parseModelJson (strip markdown fences)
        opt Malformed JSON (1 retry)
            S->>G: Retry with JSON correction prompt
        end
        S-->>C: EvidenceDocument (extracted or failed)
    end
```

---

## Seven Non-Negotiable Invariants

| Rule | Guarantee |
| :--- | :--- |
| **R1 — Gemma only** | Calls only `gemma-4-26b-a4b-it` or `gemma-4-31b-it` via `@google/genai` on the server. No non-Gemma fallback. |
| **R2 — Never generate law** | Statutory timelines and rules are hard-coded from verified sources. Models never produce statutes, sections, or citations. |
| **R3 — Never guess** | Unseen fields return `null`; uncertain fields go into `low_confidence_fields` and require user confirmation. |
| **R4 — Deterministic arithmetic & ordering** | Timeline sorting, conflict detection, deadlines, limitation dates, annexure letters, and PDF pagination run in plain JavaScript. |
| **R5 — User controls sending** | Generates editable drafts and `mailto:` links + downloadable PDFs. Never sends emails or submits to portals automatically. |
| **R6 — No legal advice or outcome prediction** | Completeness is reported as plain counts (`X of 5 document types`) — never as a percentage, grade, or strength score. |
| **R7 — Never generate contacts** | Grievance officer contacts come strictly from hand-verified records with official source URLs. |

---

## Tech Stack

- **Frontend:** React 19, Vite 8, `lucide-react`, plain CSS
- **Backend:** Node.js, Express 5, `multer`, `cors`, `dotenv`, `@google/genai`
- **Shared:** Deterministic completeness check (`shared/completeness.js`)

---

## API Surface

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Server health and active `CLAIMKIT_MODE` (`live` or `mock`) |
| `POST` | `/api/upload` | Upload PNG/JPEG/WebP images into memory (`max 20 MB/file`) |
| `POST` | `/api/extract/:docId` | Run single-document extraction via `extractDocument(file)` |
| `POST` | `/api/confirm` | Confirm or correct a `low`-confidence extracted fact |
| `GET` | `/api/case/:caseId` | Return assembled `Case` (`timeline`, `conflicts`, `missingTypes`, `claimAmount`, `deadlines`) |
| `POST` | `/api/case/:caseId/conflicts/:id` | Resolve a cross-document conflict |
| `POST` | `/api/case/:caseId/events` | Add a user-asserted (`verified: false`) timeline event |
| `POST` | `/api/case/:caseId/deadlines` | Sync complaint & cause-of-action dates for statutory deadlines |
| `POST` | `/api/narrative/:caseId` | Generate chronological Synopsis & List of Dates |
| `POST` | `/api/draft-email/:caseId` | Assemble grounded, redacted complaint email draft |
| `DELETE` | `/api/case/:caseId/documents/:docId` | Remove an uploaded document and recompute case state |
| `GET` | `/api/case/:caseId/images/:docId` | Serve original uploaded image for click-to-source preview |

---

## Project Structure

```text
ClaimKit/
├── client/                  # Vite + React frontend
│   ├── src/
│   │   ├── Pages.jsx        # Home landing page + Terms & Privacy
│   │   ├── Workspace.jsx    # 8-step case workflow (01–08)
│   │   ├── Evidence.jsx     # Upload dropzone + sequential extraction queue
│   │   ├── Facts.jsx        # Extracted facts + editable confirmation
│   │   ├── Timeline.jsx     # Chronological timeline + unverified event entry
│   │   ├── ConflictCard.jsx # Side-by-side conflict resolution
│   │   ├── Completeness.jsx # Plain-count evidence coverage
│   │   ├── Deadlines.jsx    # Deterministic statutory deadline calculator
│   │   ├── EmailDraft.jsx   # Editable draft + copy + mailto:
│   │   └── pack.js          # Client-side A4 PDF case pack generator
│   └── index.html
├── server/                  # Express API + Gemma 4 integration
│   ├── index.js             # Routes & in-memory case store
│   ├── lib/
│   │   ├── extract.js       # Mode switch (live Gemma / mock fixtures)
│   │   ├── document.js      # Prompt A + parseModelJson + retry
│   │   ├── conflicts.js     # Deterministic cross-document comparison
│   │   ├── timeline.js      # Chronological sorting
│   │   ├── narrative.js     # Chronological synopsis generator
│   │   ├── draft-email.js   # Grounded email + PII redaction
│   │   └── fixtures.js      # Demo fixtures & screenshot hashes
│   └── .env.example
├── shared/
│   └── completeness.js      # Expected non-delivery document types
├── PRD.md                   # Product Requirements Document
├── DESIGN.md                # Visual & UI/UX specification
└── docs/adr/                # Architecture Decision Records (ADR-1 to ADR-6)
```

---

## Local Setup

### 1. Configure server environment

Copy `server/.env.example` to `server/.env`:

```env
CLAIMKIT_MODE=mock
GEMINI_API_KEY=
GEMMA_MODEL=gemma-4-26b-a4b-it
PORT=5000
```

- Set `CLAIMKIT_MODE=live` and provide `GEMINI_API_KEY` to extract real documents with Gemma 4.
- Keep `CLAIMKIT_MODE=mock` to run offline with deterministic demo fixtures.

### 2. Install dependencies & start

**Backend:**
```bash
cd server
npm install
npm run dev
```

**Frontend:**
```bash
cd client
npm install
npm run dev
```

Open `http://localhost:5173`.

### 3. Tests & Production Build

```bash
# Server unit tests
cd server
npm test

# Client production build
cd client
npm run build
```
