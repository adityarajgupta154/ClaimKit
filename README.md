<div align="center">

# ClaimKit

### Evidence-to-Filing Infrastructure for Consumer Disputes

*Every fact ClaimKit states can be traced back to the document it came from.*

[![Gemma 4](https://img.shields.io/badge/Google_DeepMind-Gemma_4-4285F4?style=for-the-badge&logo=google&logoColor=white)](https://ai.google.dev/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Express](https://img.shields.io/badge/Express-5-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![Node.js](https://img.shields.io/badge/Node.js-ESM-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)

[Architecture](#system-architecture) · [Workflow](#end-to-end-case-workflow) · [Components](#ui-components--modules) · [Invariants](#seven-non-negotiable-invariants) · [Quick Start](#quick-start)

</div>

---

> [!IMPORTANT]
> **What ClaimKit is not:** ClaimKit is not a chatbot that invents complaints or legal advice. It operates on the critical step *before* drafting — reading scattered evidence images with Gemma 4, linking every fact to its source file, ordering events deterministically, and surfacing cross-document contradictions for the user to resolve.

---

## The Problem vs. ClaimKit

| Scattered Evidence Problem | How ClaimKit Solves It |
| :--- | :--- |
| Invoices, UPI receipts, emails, and support chats live across separate apps | **Single 8-step workspace** brings all proof images into one in-memory case |
| AI chatbots hallucinate order IDs, amounts, dates, and fake legal citations | **Mandatory provenance** (`sourceDocId` + `sourceFile`) & zero model-generated law |
| Uncertain OCR readings silently corrupt complaint letters | **Low-confidence holding** lets users edit and confirm values before use |
| Conflicting delivery dates across emails & chats go unnoticed | **Deterministic JS conflict detector** puts both sources side by side for user choice |
| Consumers miss statutory grievance & limitation deadlines | **Hard-coded statutory calculator** (`Rule 4(5)`, NCH, Consumer Protection Act) |

---

## System Architecture

```mermaid
flowchart LR
    subgraph Client ["Frontend (React 19 + Vite 8)"]
        UI["8-Step Workspace\n& Landing Pages"]
        PDF["Client Canvas\nPDF Exporter (pack.js)"]
    end

    subgraph Server ["Backend (Node + Express 5)"]
        API["REST API\n(:5000)"]
        MEM[("In-Memory\nCase & Image Store")]
        SW{"extractDocument()\nCLAIMKIT_MODE"}
        DET["Deterministic JS Engine\nConflicts · Timeline · Narrative · Email"]
    end

    subgraph Models ["Multimodal Extraction"]
        GEM["Google Gemini API\ngemma-4-26b-a4b-it / gemma-4-31b-it"]
        MOCK["Demo Fixtures &\nSHA-256 Screenshot Set"]
    end

    UI -->|"PNG / JPEG / WebP + JSON"| API
    API <--> MEM
    API --> SW
    SW -->|"live"| GEM
    SW -->|"mock (900ms)"| MOCK
    API --> DET
    UI --> PDF
```

---

## End-to-End Case Workflow

```mermaid
flowchart TD
    S1["01 · Create a Case\nCompany / Platform & Issue Type"] --> S2["02 · Upload Evidence\nPNG, JPEG or WebP (max 20 MB/file)"]
    S2 --> S3["03 · Extract Facts\nSequential Gemma 4 Reading + JSON Retry"]
    S3 --> Q1{"Low-Confidence\nFields?"}
    Q1 -->|"Yes"| C1["Inline Edit & Confirm\n(POST /api/confirm)"]
    Q1 -->|"No"| S4
    C1 --> S4["04 · Evidence Timeline\nDate-Sorted Events + Unverified Assertions"]
    S4 --> Q2{"Cross-Document\nConflict?"}
    Q2 -->|"Yes"| C2["Conflict Card\nUser Picks Authoritative Source"]
    Q2 -->|"No"| S5
    C2 --> S5["05 · Check & Verify\nPlain-Count Coverage + Statutory Deadlines"]
    S5 --> S6["06 · Grievance Contact\nHand-Verified Officers + Official URL"]
    S6 --> S7["07 · Generate Complaint\nGrounded Draft + PII Redaction + mailto:"]
    S7 --> S8["08 · Download Case Pack\nIndexed A4 PDF with Annexures A, B, C..."]
```

---

## Extraction & Resilience Pipeline

```mermaid
sequenceDiagram
    autonumber
    participant U as React Client
    participant S as Express Server
    participant G as Gemma 4 (Gemini API)

    U->>S: POST /api/upload (multipart images)
    S-->>U: EvidenceDocument[] (status: "pending")

    loop Sequential queue per document
        U->>S: POST /api/extract/:docId
        S->>G: generateContent(image + Prompt A, 30s timeout)
        alt Transient 429 / 503 High Demand
            G-->>S: 503 UNAVAILABLE
            S->>G: Backoff + retry / alternate Gemma 4 model
        end
        G-->>S: Raw model output
        S->>S: parseModelJson (strip Markdown fences)
        opt Malformed JSON (1 retry)
            S->>G: Retry with JSON correction prompt
        end
        S-->>U: EvidenceDocument (extracted or failed)
    end
```

---

## UI Components & Modules

| Module | Responsibility |
| :--- | :--- |
| [`Pages.jsx`](client/src/Pages.jsx) | Landing page, `How it works` guide, and Terms / Privacy pages |
| [`Workspace.jsx`](client/src/Workspace.jsx) | Guided 8-step case workflow (`01` to `08`), verified grievance contacts, and case state |
| [`Evidence.jsx`](client/src/Evidence.jsx) | Drag-and-drop image uploader, sequential extraction queue, retry & delete controls |
| [`Facts.jsx`](client/src/Facts.jsx) | Click-to-source fact chips and inline editable confirmation for low-confidence fields |
| [`Timeline.jsx`](client/src/Timeline.jsx) | Chronological event rail, user-asserted unverified events, and Synopsis view |
| [`ConflictCard.jsx`](client/src/ConflictCard.jsx) | Side-by-side disagreement card where the user selects the authoritative document |
| [`Completeness.jsx`](client/src/Completeness.jsx) | Plain-count evidence coverage strip (no percentages or strength scores) |
| [`Deadlines.jsx`](client/src/Deadlines.jsx) | Deterministic statutory deadline calculator (48h ack, 1mo redress, 30d NCH, 2yr limit) |
| [`EmailDraft.jsx`](client/src/EmailDraft.jsx) | Editable complaint letter with auto statutory deadlines, copy, and `mailto:` trigger |
| [`pack.js`](client/src/pack.js) | Client-side A4 PDF generator bundling letter, timeline, annexure index, and images |

---

## Seven Non-Negotiable Invariants

| # | Invariant | Implementation |
| :---: | :--- | :--- |
| **R1** | **Gemma models only** | Exclusively `gemma-4-26b-a4b-it` and `gemma-4-31b-it` via `@google/genai` on the server |
| **R2** | **Never generate law** | Statutory periods and basis strings are hard-coded in [`deadlines.js`](client/src/deadlines.js) |
| **R3** | **Never guess values** | Missing fields return `null`; uncertain fields require user confirmation |
| **R4** | **Deterministic code for math & order** | Sorting, conflicts, deadlines, annexures (`A, B, C`), and PDF pagination run in JS |
| **R5** | **User sends and files** | Produces editable drafts, `mailto:` links, and PDF packs — never auto-sends |
| **R6** | **No legal advice or scoring** | Reports completeness as counts (`X of 5 document types`) with zero `%` or grades |
| **R7** | **Never generate contacts** | Uses only hand-verified grievance officer entries with official source URLs |

---

## API & Project Details

<details>
<summary><strong>REST API Endpoints (12 routes)</strong></summary>

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Health check and active mode (`live` / `mock`) |
| `POST` | `/api/upload` | Upload PNG, JPEG, or WebP images (`max 20 MB/file`) |
| `POST` | `/api/extract/:docId` | Extract structured facts for one document via `extractDocument` |
| `POST` | `/api/confirm` | Confirm or edit a `low`-confidence extracted fact |
| `GET` | `/api/case/:caseId` | Assemble full case (`timeline`, `conflicts`, `missingTypes`, `claimAmount`, `deadlines`) |
| `POST` | `/api/case/:caseId/conflicts/:id` | Resolve a cross-document conflict |
| `POST` | `/api/case/:caseId/events` | Add a user-asserted (`verified: false`) timeline event |
| `POST` | `/api/case/:caseId/deadlines` | Store complaint & cause-of-action dates on the case |
| `POST` | `/api/narrative/:caseId` | Build chronological Synopsis & List of Dates |
| `POST` | `/api/draft-email/:caseId` | Generate grounded, PII-redacted complaint email draft |
| `DELETE` | `/api/case/:caseId/documents/:docId` | Delete a document and recompute case state |
| `GET` | `/api/case/:caseId/images/:docId` | Serve original uploaded image for click-to-source preview |

</details>

<details>
<summary><strong>Project Structure</strong></summary>

```text
ClaimKit/
├── client/                  # React + Vite frontend
│   ├── src/
│   │   ├── Pages.jsx        # Landing + Legal views
│   │   ├── Workspace.jsx    # 8-step case workflow
│   │   ├── Evidence.jsx     # Upload & sequential extraction
│   │   ├── Facts.jsx        # Provenance chips & inline confirmation
│   │   ├── Timeline.jsx     # Sorted events & unverified assertions
│   │   ├── ConflictCard.jsx # Conflict resolution UI
│   │   ├── Completeness.jsx # Plain-count evidence checklist
│   │   ├── Deadlines.jsx    # Statutory deadline calculator
│   │   ├── EmailDraft.jsx   # Grounded draft & mailto:
│   │   └── pack.js          # A4 PDF case pack exporter
│   └── index.html
├── server/                  # Express backend & Gemma 4 client
│   ├── index.js             # API routes & in-memory store
│   ├── lib/
│   │   ├── extract.js       # live/mock mode switch & Gemma retries
│   │   ├── document.js      # Prompt A & JSON fence parser
│   │   ├── conflicts.js     # Cross-document comparison
│   │   ├── timeline.js      # Chronological sorter
│   │   ├── narrative.js     # Synopsis builder
│   │   ├── draft-email.js   # Draft builder & PII redaction
│   │   └── fixtures.js      # Demo fixtures & SHA-256 hashes
│   └── .env.example
├── shared/
│   └── completeness.js      # Expected non-delivery document set
├── docs/adr/                # Architecture Decision Records (ADR-1..6)
├── PRD.md                   # Product Requirements Document
└── DESIGN.md                # Design specification
```

</details>

---

## Quick Start

### 1. Environment Setup

Create `server/.env` from [`server/.env.example`](server/.env.example):

```env
CLAIMKIT_MODE=mock
GEMINI_API_KEY=
GEMMA_MODEL=gemma-4-26b-a4b-it
PORT=5000
```

> [!TIP]
> Use `CLAIMKIT_MODE=mock` for instant offline demos with built-in fixtures, or switch to `CLAIMKIT_MODE=live` with your `GEMINI_API_KEY` for real multimodal Gemma 4 extraction.

### 2. Run Locally

```bash
# Terminal 1 — Backend
cd server
npm install
npm run dev

# Terminal 2 — Frontend
cd client
npm install
npm run dev
```

Open **`http://localhost:5173`** in your browser.

### 3. Tests & Production Build

```bash
# Server unit tests (11/11)
cd server
npm test

# Client production bundle
cd client
npm run build
```

---

<div align="center">

Built for **HACKCEMBER '26** · **X Builders Club, Parul University** · Powered by **Google DeepMind Gemma 4**

</div>
