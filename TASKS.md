# ClaimKit — Copy-Paste Task Prompts

Every task below maps to a numbered phase in `PRD.md` section 9 and to a step in `DESIGN.md`
section 11. Nothing here invents scope that is not already in those two files.

**How to use:** open this folder in Codex. Paste **one block at a time**, in order. Each block
is self-contained, so it still works if the agent's context has drifted. Do not paste two
blocks together. Do not paste this whole file.

Folder contents: `PRD.md`, `DESIGN.md`, `TASKS.md`, and `AGENTS.md` (the agent creates it in
Task 0).

| Task | PRD phase | DESIGN step | Time |
| --- | --- | --- | --- |
| 0 · Read and align | — | — | no code |
| 1 · Scaffold, tokens, shell | P0.1 | 1 | 30 min |
| 2 · Upload zone and document card | P0.1 | 3, 4 | 40 min |
| 3 · Mock extraction engine | P0.2 | — | 40 min |
| 4 · Source badge, fact chip, viewer | P0.3 | 2, 5, 9 | 45 min |
| 5 · Timeline | P0.4 | 6 | 30 min |
| 6 · Conflict detection and card | P0.4 | 7 | 50 min |
| 7 · Completeness strip | P0.5 | 8 | 15 min |
| 8 · Switch to live Gemma | PRD §7 | — | 15 min |
| 9 · Complaint email draft | P1.1 | 10 | 45 min |
| 10 · Case narrative | P1.2 | — | 30 min |
| 11 · Deadline panel | P1.3 | — | 20 min |
| 12 · Deploy and harden | PRD §13 | — | 30 min |

**If you fall behind:** cut 11, then 10, then 9, then 7. Never cut Task 4 or Task 6 — PRD
section 9 names those two as the demo.

---

## Task 0 — Read and align (no code)

```
Read PRD.md and DESIGN.md in this folder completely before doing anything else. Do not write
any application code in this task.

Then do four things:

1. Create AGENTS.md in the repo root containing the standing rules. Codex reads AGENTS.md
   automatically on every task, so put these in it, written out in full:
   - The seven invariants R1 to R7 from PRD.md section 3, each stated in one line.
   - The dependency policy from PRD.md section 4: only express, cors, dotenv, multer and
     @google/genai on the server, and react, react-dom, lucide-react on the client. Nothing
     else. No TypeScript. No CSS framework. No state-management library. No component library.
   - Smallest working change wins. Do not write a wrapper component around something the
     platform already does.
   - The API key exists only in the server environment. The browser never sees it.
   - The mock/live switch lives in exactly one function, extractDocument. No scattered
     if (mock) branches.
   - The banned visual patterns from DESIGN.md section 2, listed out.
   - Use the exact CSS custom property values from DESIGN.md sections 3, 4 and 5. Do not
     invent colours or sizes.
   - The accent colour is reserved for provenance only. Never for buttons or headings.
   - Extracted data renders in the mono font. Interface text renders in the sans font.
   - A task is done when its acceptance checks pass in the browser, not when the code
     compiles. Never report a task complete with a failing check.

2. Create CONTEXT.md, under 400 words, in your own words: what ClaimKit does, the seven
   invariants, the stack, and the single most important UI element per DESIGN.md section 7.1.
   This is how you re-orient yourself in a later session.

3. Create docs/adr/ and write one short file per decision ADR-1 through ADR-6 from PRD.md
   section 4. Each states the decision, the rationale given, and the consequence.

4. Ask me up to five questions about anything genuinely ambiguous in the two documents that
   would change how you implement it. Then stop and wait for my answers.

If you have a skill for requirements alignment or for writing context files and ADRs, use it
for this task.

Acceptance: AGENTS.md, CONTEXT.md and docs/adr/*.md exist. You have asked your questions and
stopped. No application code was written.
```

---

## Task 1 — Scaffold, design tokens, page shell · PRD P0.1 · DESIGN step 1

```
Set up the project skeleton and the complete visual system. No features yet.

Build:
- client/ with Vite + React in plain JavaScript, not TypeScript. server/ with Node + Express.
- Server deps: express, cors, dotenv, multer, @google/genai. Client deps: react, react-dom,
  lucide-react. Nothing else.
- server/.env.example with CLAIMKIT_MODE=mock, GEMINI_API_KEY=, GEMMA_MODEL=gemma-4-26b-a4b-it,
  PORT=5000. Add .env to .gitignore.
- client/src/styles/tokens.css containing the complete :root block from DESIGN.md section 3,
  plus the font stacks from section 4 and the spacing and radius tokens from section 5. Copy
  the hex values and pixel values literally.
- Load Inter and JetBrains Mono from a CDN in index.html.
- Page shell: body in --bg-base, a 1200px max-width centred container with --sp-5 side padding,
  and a thin top status bar with "ClaimKit" on the left in sans and a placeholder case summary
  on the right in mono.
- Five empty region containers with numbered headings exactly as DESIGN.md section 6 shows:
  1 · EVIDENCE, 2 · EXTRACTED FACTS, 3 · COMPLETENESS, 4 · CASE TIMELINE, 5 · COMPLAINT DRAFT.
  Headings in mono, 12px, --text-muted.
- Region 2 and 3 side by side at 1000px and wider using a 2fr 1fr grid, stacked below that.
- GET /api/health returning { ok: true, mode: <CLAIMKIT_MODE> }.

If you have a design-system skill, use it here, but DESIGN.md overrides any default it would
otherwise apply.

Do not: build any component yet. No routing. No CSS framework.

Acceptance: both servers start. The page renders dark with five labelled empty regions and no
horizontal scroll at 1366 x 768. /api/health returns mode "mock". No gradient, no drop shadow,
no emoji anywhere in the output.
```

---

## Task 2 — Upload zone and document card · PRD P0.1 · DESIGN steps 3, 4

```
Build file upload and the document card with every state.

Build:
- POST /api/upload using multer with memory storage, accepting multiple files. Accept only
  image/png, image/jpeg and image/webp. Reject anything else with a clear message.
- Return an array of EvidenceDocument objects shaped exactly as PRD.md section 5 defines, each
  with status "pending". Keep cases in a plain in-memory object keyed by case id, per ADR-3.
  No database.
- Upload zone with four visual states: empty, dragover, uploading, has-files. Use the empty
  state wording from DESIGN.md section 9 exactly:
  "Drop your invoice, payment screenshot, order email, chat and delivery status."
- Document card per DESIGN.md section 7.2: fixed 150px by 180px, thumbnail on top, filename
  and metadata below, and all four status states. The failed state is built now, not later:
  thumbnail at 25 percent opacity, --danger border, the text "Could not read this file." from
  DESIGN.md section 9, and a Retry button.
- Doc-type pill per DESIGN.md section 7.2: --t-micro, mono, --bg-raised, --text-secondary,
  3px radius.

Do not: call any model. Do not implement extraction. Do not add PDF support — PRD.md ADR-4
forbids it and explains why.

Acceptance: five images upload in one drop and render as five cards in pending state with
visible thumbnails. Dropping a .pdf shows a clear rejection and does not crash. At 1366px wide
all five cards are visible without horizontal scroll.
```

---

## Task 3 — Mock extraction engine · PRD P0.2

```
Build the extraction pipeline so it runs fully without an API key. This is what lets the rest
of the app be built before the key arrives on event morning.

Build:
- server/lib/extract.js exporting one function extractDocument(file) that checks
  process.env.CLAIMKIT_MODE. In mock it sleeps 900 ms and returns a fixture. In live it calls
  callGemma(file). Leave callGemma as a stub that throws "live mode not wired yet" — Task 8
  implements it.
- server/lib/fixtures.js with the five FIXTURES objects from PRD.md section 7, copied exactly.
  Do not change any value: they encode the planted delivery-date disagreement between
  03_order_email.png and 04_support_chat.png, and the low-confidence company_name on
  02_payment.png. Both are load-bearing for the demo.
- Unknown filenames return a generic "other" document with all fields null and
  low_confidence_fields ["doc_type"]. The app must never crash on an unexpected upload.
- parseModelJson(raw) exactly as PRD.md section 6 specifies, including code-fence stripping.
  On parse failure retry once with the sentence from PRD.md section 6 appended, then mark the
  document status "failed".
- Map each fixture into ExtractedFact[] per PRD.md section 5, with sourceDocId and sourceFile
  populated on every single fact, and confidence set to "low" for any field named in
  low_confidence_fields.
- POST /api/extract/:docId running extraction for one document and returning the populated
  EvidenceDocument.
- The client extracts documents sequentially, not in parallel, with a per-card loading state
  and the progress wording from DESIGN.md section 9: "Reading 3 of 5".

This module is pure logic with no UI, so write tests first if you have a test-driven
development skill. Cover: fence-wrapped JSON, malformed JSON and its retry, an unknown
filename, and the fixture-to-ExtractedFact mapping with provenance populated.

Do not: remove the 900 ms sleep. PRD.md section 7 explains why — without it the loading states
are never exercised and they break on event morning. Do not make any network call in mock mode.

Acceptance: uploading the five demo files moves each card pending to extracted with a visible
loading state lasting about a second. Every ExtractedFact has a non-empty sourceDocId and
sourceFile. 02_payment.png yields a low-confidence company_name. A file named random.png
produces an "other" card, not an error.
```

---

## Task 4 — Source badge, fact chip, source viewer · PRD P0.3 · DESIGN steps 2, 5, 9

```
Build the most important element in the product. PRD.md section 1 names click-to-source as the
primary success metric for the whole build, and PRD.md P0.3 calls it the highest-value item.

Build:
- SourceBadge per DESIGN.md section 7.1: mono, 11px, --accent text, --accent-dim background,
  1px --accent border at 35 percent opacity, 3px radius, 2px 6px padding, an up-right arrow
  glyph. Always clickable, 32px minimum hit area, hover raises the background to --accent at
  18 percent. Filenames over 20 characters truncate in the middle, never at the end, because
  the extension carries meaning.
- FactChip per DESIGN.md section 7.3: --bg-surface, 1px --border, 5px radius, --sp-2 --sp-3
  padding. Grid auto 1fr auto with the label column fixed at 110px so values align down the
  list. Label in sans --text-muted, value in mono --text-primary, SourceBadge on the right.
- Low-confidence variant: 2px --warn left border. The unconfirmed value is shown in
  --text-muted italic, not as established fact, with a Confirm action beside it and the
  wording from DESIGN.md section 9: "This value needs your confirmation."
- POST /api/confirm sets confirmed true, and the chip converts to the normal variant.
- SourceViewer per DESIGN.md section 7.7: full-screen overlay in --bg-overlay at 92 percent,
  image centred at max-height 85vh with a 1px --border, filename in mono at the top, closes on
  Esc and on a close button. 120ms opacity transition, no scale, no bounce, no zoom controls,
  no carousel.
- Region 2 renders every confirmed fact from every document as a chip list.

Do not: render any fact without a source badge — drop it instead, per PRD.md section 5
invariants. Do not use the accent colour anywhere outside the source badge.

Acceptance: clicking the amount chip's badge opens 01_invoice.png in the overlay. Esc closes
it. The low-confidence company_name chip shows amber and stays out of the fact list until
confirmed. Scan the whole page visually and confirm the accent colour appears only on source
badges.
```

---

## Task 5 — Timeline · PRD P0.4 part one · DESIGN step 6

```
Assemble confirmed dated facts into the case timeline. This is the first half of PRD.md P0.4.

Build:
- Server builds TimelineEvent[] from confirmed dated facts per PRD.md section 5, sorted
  ascending by date. Each event carries sourceDocId. An event with no supporting document gets
  verified false.
- GET /api/case/:caseId returns the assembled Case object with the timeline included.
- Timeline UI per DESIGN.md section 7.4: a 1px vertical rail in --border at x=8px, a 7px node
  per event on the rail, a fixed 64px mono date column so dates align vertically, the label in
  sans, and the SourceBadge from Task 4 on the right.
- Verified events get a filled --accent node. Unverified events get a hollow 1.5px
  --unverified ring, --text-secondary label, and a --t-micro pill below the label in
  --unverified-dim with --unverified text reading exactly:
  Unverified event — user confirmation required

Do not: compute any date arithmetic here — ordering only, deadlines come in Task 11. Do not let
the model produce the timeline; it is assembled in code from already-extracted facts, per
PRD.md invariant R4.

Acceptance: the timeline shows order placed, payment successful, expected delivery and not
delivered, each with its correct source filename. Dates align in a column. Removing a document
removes its events and the timeline re-sorts correctly.
```

---

## Task 6 — Conflict detection and conflict card · PRD P0.4 part two · DESIGN step 7

```
This is the demo's centrepiece. PRD.md section 13 step 5 is built entirely on this component,
and DESIGN.md section 11 says to give it more polish time than anything else on the page.

Build:
- detectConflicts(documents) in server/lib/conflicts.js, implemented exactly as PRD.md section
  8.1 specifies, over the COMPARABLE field list given there. Plain JavaScript comparison across
  documents. No model call — ADR-6 explains why.
- Against the five fixtures it must return exactly one conflict: delivery_date, 2026-12-05
  from 03_order_email.png versus 2026-12-08 from 04_support_chat.png.
- ConflictCard per DESIGN.md section 7.5, nested inside the timeline at the position of the
  conflicting date: 1px --warn border at 45 percent opacity, --warn-dim background, 5px radius,
  --sp-4 padding. A header line in mono --t-micro --warn reading "CONFLICT · delivery date"
  with a warning glyph.
- Both values in mono at --t-sub, which is larger than normal data because the comparison is
  the point, each with its SourceBadge and a Correct button.
- The Correct buttons are neutral-bordered per DESIGN.md section 3: --bg-raised with
  --border-strong. Amber is the state, not the action.
- The explanatory line in --text-muted --t-small: "ClaimKit does not choose. Confirm which is
  right."
- On resolve the card collapses over 200ms to a single --text-secondary line reading
  "delivery date · 5 Dec confirmed · 8 Dec rejected (04_support_chat.png)" and the timeline
  updates in the same frame.

If you have a skill for distinctive interface design, apply it to this component specifically,
within the constraints of DESIGN.md section 7.5.

Do not: auto-resolve. Do not pre-select a value. Do not show a confidence score for either
side. Do not colour the Correct buttons amber. Do not implement this check as a prompt.

Acceptance: the conflict appears unresolved in the timeline with both source filenames visible.
Clicking either Correct resolves it and updates the timeline with no page reload. The card is
legible from two metres away at 1366 x 768. Assert in a test or a log that detectConflicts
returns exactly one conflict for the fixture set.
```

---

## Task 7 — Completeness strip · PRD P0.5 · DESIGN step 8

```
Build the missing-evidence display.

Build:
- missingTypes(documents) per PRD.md section 8.2, measured against the
  EXPECTED_FOR_NON_DELIVERY set given there.
- Render per DESIGN.md section 7.6 in region 3: a segmented bar with one 4px segment per
  expected type and --sp-1 gaps, present segments in --accent at 60 percent, missing segments
  in --border.
- The text is a plain count, using the permitted wording from PRD.md section 8.2:
  "Non-delivery claims usually need 5 document types. You have 4."
  followed by "Missing: delivery status."

Do not: display a percentage, a score, a grade, or any word describing the case rather than
the evidence. PRD.md invariant R6 forbids outcome framing, and PRD.md section 8.2 explains
that a strength score contradicts the product's own no-legal-advice claim. This is a
correctness requirement, not a style preference.

Acceptance: uploading four of the five demo files shows "4 of 5" and names the missing type
correctly. Grep the client source for "%" and for the word "strong" and confirm neither
appears in any user-facing string.
```

---

## Task 8 — Switch to live Gemma · PRD section 7, "switching to live"

```
Run this at the event once the API key is available. PRD.md section 9 schedules it for the
11:00 mentorship window so that mentors are in the room.

Build: implement callGemma(file) in server/lib/extract.js exactly as PRD.md section 6
specifies — @google/genai, the inlineData part before the text part, base64 with no data-URL
prefix, prompt A verbatim, a 30 second timeout, and the existing parseModelJson retry path.
Keep rawModelOutput on each document, per PRD.md section 6 operational notes.

Steps in order:
1. Put the real key in server/.env and set CLAIMKIT_MODE=live. Confirm .env is gitignored.
2. Restart the server. Check /api/health reports mode "live".
3. Run extraction on 01_invoice.png only. Log the raw response and the latency.
4. Compare the parsed shape against the fixture shape for the same file. If the shapes match,
   the whole application already works.
5. Then run all five, sequentially, and record total latency so the demo can be paced.

If the model id is rejected: set GEMMA_MODEL=gemma-4-31b-it and retry. Do not switch to a
non-Gemma model under any circumstance — PRD.md invariant R1 makes that a disqualifying rule
violation for the event's featured prize.

If JSON parsing fails twice: keep mock mode for the demo rather than shipping a broken live
path, and say so honestly during judging. A working mock demo beats a failing live one.

Acceptance: at least one real document extracts end to end with the amount and a date
populated, and latency is recorded. Grep the entire repo for "the prohibited model prefix" and confirm zero
matches.
```

---

## Task 9 — Complaint email draft · PRD P1.1 · DESIGN step 10

```
Build this only if Tasks 1 to 8 are complete and every acceptance check passes. If any P0
check is failing, skip this task entirely — PRD.md section 9 states that P1 starts only after
P0 is stable.

Build:
- POST /api/draft-email/:caseId using prompt C from PRD.md section 6, against confirmed facts
  only.
- The subject line, the annexure list and all deadline wording are assembled in code, not by
  the model, per PRD.md invariant R4 and section 8.4. Annexure letters follow upload order
  A, B, C.
- Render per DESIGN.md section 7.8: a mono textarea in --bg-surface with a 1px --border, 14
  rows, editable, with Copy and "Open in mail app" buttons below it.
- Below the buttons, one --t-small --text-muted line reading exactly:
  "Attachments are not carried by the mail link — download the evidence pack separately."
  PRD.md P1.1 requires this limitation to be stated in the UI rather than discovered by a judge.

Do not: build Gmail OAuth. Do not send anything — PRD.md invariant R5. Do not let the model
produce a statute, a section number or a case citation — invariant R2. Do not generate a
recipient email address — invariant R7; use a hard-coded placeholder the user edits.

Acceptance: the draft contains no fact absent from the confirmed set. Grep the generated
output for "Section", "Act", "v." and "INSC" and confirm none appear. The mailto limitation
line is visible in the UI.
```

---

## Task 10 — Case narrative · PRD P1.2

```
Build this only if Task 9 is complete.

Build: POST /api/narrative/:caseId using prompt B from PRD.md section 6, receiving all
confirmed facts and the resolved timeline as JSON text, not images. Output is one short
sentence per event in date order, each with its source filename appended in square brackets,
and the exact string "Unverified event - user confirmation required" wherever the input shows
a gap in the sequence.

Render it as a plain read-only block in mono below the timeline, with each bracketed filename
converted into a SourceBadge from Task 4.

Positioning note, which matters for the pitch: PRD.md P1.2 says to present this as a
"Synopsis and List of Dates generator", not as a "case story". A chronological narrative with
per-sentence sourcing is substantially the Synopsis with List of Dates that a formal consumer
filing requires. Label it that way in the UI heading.

Do not: let the model add events, motives, legal conclusions or statutes — PRD.md invariant
R2. Do not let it reorder events; the order comes from the timeline you pass in.

Acceptance: every sentence in the output traces to a confirmed fact, and every sentence ends
with a source filename. Introduce a deliberate gap in the input and confirm the exact
unverified string appears.
```

---

## Task 11 — Deadline panel · PRD P1.3

```
Build this only if Task 10 is complete. This is the lowest-priority item in the whole plan.

Build: computeDeadlines(complaintDate, causeOfActionDate) exactly as PRD.md section 8.3
specifies, using the addDays, addMonths and addYears helpers given there. All four deadline
objects, each carrying its basis string from the verified table in PRD.md section 11.

Render each deadline as a row: label in sans, date in mono, and the basis string in
--t-small --text-muted beside it. PRD.md section 8.3 requires the basis to be displayed — a
date without a stated basis looks invented, which is the exact impression this product exists
to avoid.

Do not: compute any date in the model. Do not add a deadline that is not in PRD.md section 8.3.
Do not invent a statute reference — the basis strings are copied from PRD.md section 11
verbatim.

Acceptance: all four deadlines render with their basis strings visible. Changing the complaint
date updates all four correctly. Verify the two-year limitation date by hand against a
calendar.
```

---

## Task 12 — Deploy and demo hardening · PRD section 13

```
Final task before code freeze at 15:50.

Do these in order:
1. Run npm run build in client/ and deploy client/dist to Cloudflare Pages. The Express server
   stays local or behind a tunnel — PRD.md ADR-5 explains why a Workers port is not a sprint
   task.
2. Make the client's API base URL configurable through an environment variable so the deployed
   frontend can reach the local server.
3. Resize the browser to exactly 1366 x 768 and walk the full flow. Fix any horizontal scroll.
   Per DESIGN.md section 6, the timeline and the conflict card must both be visible together
   after the conflict resolves, with no scroll — that is the demo's peak moment.
4. Run the complete flow once and leave the resulting case in memory, per PRD.md section 13
   demo discipline, so the screen can still be walked if the network fails during judging.
5. Verify all four states render: empty, loading, loaded, failed. Force a failure deliberately
   and confirm the Retry button works.
6. Grep the repo for "the prohibited model prefix", for any gradient declaration, and for emoji characters. Remove
   anything found.
7. Confirm .env is gitignored and no API key is committed.

Acceptance: the deployed URL loads. The demo sequence in PRD.md section 13 runs start to finish
without a page reload. All four states render. The 1366 x 768 check passes.

Then stop coding. Spend the remaining time rehearsing the demo script in PRD.md section 13
twice, out loud, including the opening and closing lines.
```

---

## Progress checklist

- [ ] Task 0 — read, align, AGENTS.md, CONTEXT.md, ADRs
- [ ] Task 1 — P0.1 scaffold, tokens, shell
- [ ] Task 2 — P0.1 upload zone and document card
- [ ] Task 3 — P0.2 mock extraction engine
- [ ] Task 4 — P0.3 source badge, fact chip, viewer
- [ ] Task 5 — P0.4 timeline
- [ ] Task 6 — P0.4 conflict detection and card
- [ ] Task 7 — P0.5 completeness strip
- [ ] Task 8 — live Gemma switch
- [ ] Task 9 — P1.1 email draft
- [ ] Task 10 — P1.2 case narrative
- [ ] Task 11 — P1.3 deadline panel
- [ ] Task 12 — deploy and harden
