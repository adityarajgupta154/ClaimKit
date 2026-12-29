# ClaimKit standing rules

## Invariants (PRD.md §3)

- **R1 — Gemma only.** Use the Google Gemini API exclusively with `gemma-4-26b-a4b-it` or `gemma-4-31b-it`. Never add a non-Gemma fallback.
- **R2 — Never generate law.** Hard-code statutory content from PRD.md §11. Never let the model produce case citations, statute numbers, section references, precedents or legal conclusions.
- **R3 — Never guess.** Return `null` for unseen values, list uncertain fields in `low_confidence_fields` and require user confirmation before using them in the case. Never infer plausible values.
- **R4 — Use deterministic JavaScript for arithmetic and ordering.** Code handles chronological order, deadlines, the limitation date, jurisdiction thresholds, annexure numbering and pagination. Never delegate them to a model.
- **R5 — The user sends and files.** Limit outputs to drafts and downloadable evidence packs in their respective phases. Never send email, integrate a mail provider or submit to a portal.
- **R6 — Give no legal advice or outcome predictions.** Report evidence completeness as counts and missing types. Never score, grade or value a claim, assess its strength or predict success.
- **R7 — Never generate contacts.** Use only hand-verified grievance-officer records with a source URL per entry. Never ask the model for an email address, phone number or officer name.
- For every company grievance or support email lookup, search [ConsumerCourt.net](https://consumercourt.net/) first and open the relevant thread, such as [Blinkit](https://consumercourt.net/threads/blinkit.1384/). Search by public company name only. Check the exact address and role against the company's current official page. Keep support, grievance and nodal contacts separate. Cite the thread and official source when available. Leave unverified recipients blank.

## Implementation

- Use plain JavaScript with Node and Express on the server and React with Vite on the client. Use plain CSS.
- Allow only `express`, `cors`, `dotenv`, `multer` and `@google/genai` on the server and `react`, `react-dom` and `lucide-react` on the client. No other application dependencies. No TypeScript, CSS framework, state-management library, component library, date library or PDF library.
- The smallest working change wins. Use platform features directly. Do not write a wrapper component around something the platform already does.
- Keep `GEMINI_API_KEY` exclusively in the server environment. Only the server calls Gemma. Never expose the key to the browser through bundles, configuration or responses.
- Check `CLAIMKIT_MODE` in exactly one function, `extractDocument(file)`. Keep all callers and downstream logic mode-agnostic. Never scatter `if (mock)` branches. Mock extraction uses fixtures, waits 900 ms and makes no network calls.
- Drop facts missing either `sourceDocId` or `sourceFile`. Give every displayed fact, sourced event and conflict value a clickable filename badge that opens its original image. Label unsupported events exactly `Unverified event — user confirmation required`.

## Interface

Use the exact CSS custom property values in DESIGN.md §§3–5 for colours, fonts, type scale, spacing and radii. Use the specified weights, line heights and borders. Never invent colours or sizes.

Reserve `--accent` for provenance only. Never use it for buttons, headings, logos or decoration. Use neutral buttons. Render extracted data, including amounts, IDs, dates, filenames and annexure labels, in `--font-data` (mono). Render interface text in `--font-ui` (sans).

### Banned visual patterns (DESIGN.md §2)

- Purple-to-blue gradients anywhere.
- Floating white cards on cream or light-grey backgrounds.
- Three equally sized cards in a row.
- Glassmorphism, backdrop blur or translucent panels.
- Widespread large corner radii of 16px or more, including `rounded-2xl`.
- Emoji in the interface.
- A centred hero with a large headline and call to action. Open directly on the work.
- “AI-powered” badges, sparkle icons or glow effects.
- Pulsing or breathing animations on idle elements.
- Drop shadows for elevation. Use hairline borders.
- Colour as the only state signal. Pair semantic colours with an icon and a text label.

## Acceptance

Run the task’s acceptance checks in the browser before calling it done. A successful build alone is insufficient. Check the demo flow at 1366 × 768 and 100% zoom for horizontal overflow. Never report a task complete with a failing check.
