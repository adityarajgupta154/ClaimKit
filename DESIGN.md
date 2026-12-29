# ClaimKit — Design & UI/UX Specification

Companion to the PRD. This file is the single source of truth for how ClaimKit looks and
behaves on screen. An implementing agent should treat the token values here as literal, not
as suggestions.

**Build context:** 6-hour sprint, solo developer, demo on a projector, judges who have seen
twenty other projects that day.

---

## 1. Design thesis

ClaimKit's product claim is **provenance**: every fact it states can be traced back to the
document it came from. The interface must make that claim visible before anyone reads a word
of copy.

That dictates the whole visual direction:

> **ClaimKit looks like a case file, not like a SaaS product.**

Dense, instrumented, record-like. Closer to a forensic report tool, an audit log, or a diff
viewer than to a landing page or a chat app. A judge should glance at the screen and think
*"this is a record"*, not *"this is another AI wrapper"*.

### The one signature element

The **source badge** — a small monospace chip showing the filename a fact came from — appears
beside every single fact, timeline event and conflict value. It is the only element with the
accent colour. Nothing else in the interface uses that colour.

Within ten seconds of the demo starting, a judge's eye learns that teal means *traceable*.
That is the entire design strategy. Everything else is in service of it.

---

## 2. Anti-patterns — do not build these

Generated interfaces converge on a recognisable look. Judges have seen it all day. Avoid every
item below; each one actively damages credibility for this particular product.

| Do not | Why |
| --- | --- |
| Purple-to-blue gradient anywhere | The single clearest "AI-generated UI" tell |
| Cream or light-grey background with floating white cards | The default look; reads generic |
| Three equally sized cards in a row | Template layout, says nothing about this product |
| Glassmorphism, `backdrop-filter: blur`, translucent panels | Decorative; obscures data |
| Large border radius (`rounded-2xl`, 16px+) everywhere | Reads as consumer toy, not record tool |
| Emoji in the interface | Undermines a legal-adjacent product instantly |
| A centred hero with a big headline and a CTA | There is no landing page. The app opens on work |
| "AI-powered" badges, sparkle icons, glow effects | Claims novelty instead of showing it |
| Pulsing / breathing animations on idle elements | Distracting on a projector |
| Drop shadows for elevation | Use borders. Shadows are invisible on dark anyway |
| Colour as the only signal for a state | Fails on projectors and for colour-blind judges |

**Rule:** if a visual choice does not help a judge understand the evidence on screen, it is
removed.

---

## 3. Colour system

Dark surface. Committed fully, not a half-dark grey. Three semantic colours only, each earned.

```css
:root {
  /* Surfaces — four steps, cool near-black */
  --bg-base:        #0F1113;   /* page */
  --bg-surface:     #16191C;   /* cards, panels */
  --bg-raised:      #1E2226;   /* chips, inputs, hover */
  --bg-overlay:     #0A0C0E;   /* source viewer scrim, 92% opacity */

  /* Borders — hairlines carry the structure, not shadows */
  --border:         #272C31;
  --border-strong:  #3A4149;
  --border-focus:   #4FC3A1;

  /* Text */
  --text-primary:   #E8EAED;
  --text-secondary: #9BA3AB;
  --text-muted:     #6B747C;
  --text-inverse:   #0F1113;

  /* Semantic — exactly three, each means one thing */
  --accent:         #4FC3A1;   /* PROVENANCE ONLY: source badges, verified */
  --accent-dim:     #1E3A33;   /* accent background fill */
  --warn:           #E0A33E;   /* CONFLICT ONLY */
  --warn-dim:       #3A2E18;
  --danger:         #E05B5B;   /* EXTRACTION FAILURE ONLY */
  --danger-dim:     #3A1D1D;
  --unverified:     #8B7FD4;   /* unverified timeline events */
  --unverified-dim: #241F3A;
}
```

### Colour discipline

- `--accent` is **reserved for provenance**. Never use it for a primary button, a logo, a
  heading, or decoration. Its scarcity is what makes it legible as meaning.
- `--warn` appears only on conflict cards. If amber shows up anywhere else, the signal dies.
- `--danger` appears only on a failed extraction.
- Primary buttons are neutral: `--bg-raised` with `--border-strong`, text `--text-primary`.
  A neutral button next to a teal source badge keeps the hierarchy honest.
- Every semantic colour is paired with an icon and a text label, never used alone.

---

## 4. Typography

The type split is the second half of the design idea.

```css
:root {
  --font-ui:   'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  --font-data: 'JetBrains Mono', 'IBM Plex Mono', ui-monospace, 'SF Mono', monospace;
}
```

**Rule: extracted data renders in `--font-data`. Everything else renders in `--font-ui`.**

Amounts, order IDs, dates, ticket references, filenames and annexure labels are *data*, not
prose. Setting them in monospace makes the interface read as a record rather than a
conversation. This is a small change with a disproportionate effect on perceived credibility,
and it costs nothing to implement.

### Scale

Small and dense. A case file is not a presentation.

| Token | Size / line-height | Weight | Use |
| --- | --- | --- | --- |
| `--t-micro` | 11px / 1.4 | 500 | Source badges, annexure labels, status pills |
| `--t-small` | 12px / 1.5 | 400 | Field labels, metadata, helper text |
| `--t-body` | 13px / 1.6 | 400 | Body copy, descriptions |
| `--t-data` | 13px / 1.5 | 500 | Extracted values (mono) |
| `--t-sub` | 15px / 1.4 | 500 | Card titles, timeline event labels |
| `--t-head` | 18px / 1.3 | 500 | Region headings |
| `--t-title` | 24px / 1.2 | 500 | App title only |

Two weights only: 400 and 500. No 600, no 700, no light weights.

Field labels are `--t-small`, `--text-muted`, `letter-spacing: 0.04em`, sentence case. Not
uppercase — uppercase labels are another generated-UI tell.

---

## 5. Spacing, radius, borders

```css
:root {
  --sp-1: 4px;   --sp-2: 8px;   --sp-3: 12px;
  --sp-4: 16px;  --sp-5: 24px;  --sp-6: 32px;  --sp-7: 48px;

  --r-chip:  3px;   /* badges, pills */
  --r-card:  5px;   /* cards, panels, inputs */
  --r-modal: 8px;   /* source viewer only */
}
```

**Density is deliberate.** Card padding is `--sp-4` (16px), not 24 or 32. Gap between cards is
`--sp-3` (12px). Region spacing is `--sp-6` (32px). The interface should feel packed with
information, because it is.

**Borders over shadows.** All elevation is a 1px `--border` hairline. Hover raises the border
to `--border-strong`, never adds a shadow.

---

## 6. Layout

Single page, four stacked regions, no routing, no tabs.

```
┌──────────────────────────────────────────────────────────────┐
│  ClaimKit            ORD-48217 · 5 documents · ₹25,000       │  ← status bar
├──────────────────────────────────────────────────────────────┤
│  1 · EVIDENCE                                                │
│  ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐     │
│  │ card   │ │ card   │ │ card   │ │ card   │ │ card   │     │  ← doc cards
│  └────────┘ └────────┘ └────────┘ └────────┘ └────────┘     │
├──────────────────────────────────────────────────────────────┤
│  2 · EXTRACTED FACTS            │  3 · COMPLETENESS          │
│  [amount ₹25,000  01_invoice ]  │  4 of 5 document types     │
│  [order  ORD-48217 03_order  ]  │  Missing: delivery status  │
├──────────────────────────────────────────────────────────────┤
│  4 · CASE TIMELINE                                           │
│  ├ 01 Dec  Order placed              03_order_email.png      │
│  ├ 01 Dec  Payment successful        02_payment.png          │
│  │  [!] CONFLICT  delivery date                                │
│  │     5 Dec  03_order_email.png    [ this is correct ]      │
│  │     8 Dec  04_support_chat.png   [ this is correct ]      │
│  └ 10 Dec  Not delivered             05_delivery_status.png  │
├──────────────────────────────────────────────────────────────┤
│  5 · COMPLAINT DRAFT                                  (P1)   │
└──────────────────────────────────────────────────────────────┘
```

- Page max-width **1200px**, centred, `--sp-5` side padding.
- Region 2 and 3 sit side by side at ≥1000px (`2fr 1fr`), stack below that.
- Everything else is full width.
- Region headings are numbered (`1 · EVIDENCE`) in `--t-small`, `--text-muted`, mono. The
  numbering reads as a procedure, which is the right register.

### Projector constraint

Test at **1366 × 768** before the demo. No horizontal scroll at that width. The timeline and
conflict card must both be visible without scrolling after the user resolves the conflict —
that is the demo's peak moment and it must not require a scroll to see.

---

## 7. Components

### 7.1 Source badge — the signature element

The most important component in the application. Build it first.

```
┌─────────────────────┐
│ [source] 01_invoice.png    │   mono · 11px · --accent
└─────────────────────┘   bg --accent-dim · border 1px --accent at 35% · radius 3px
```

- Padding `2px 6px`. Inline with the value it belongs to.
- Always clickable. Hover: background to `--accent` at 18% opacity, cursor pointer.
- Click opens the source viewer at that file.
- Filenames longer than 20 characters truncate in the middle (`01_invo…ice.png`), never at
  the end — the extension carries meaning.
- **Never render a fact without one.** A fact with no source is dropped, not displayed.

### 7.2 Document card

Fixed width 150px, height 180px. Thumbnail on top, metadata below.

| State | Treatment |
| --- | --- |
| `pending` | Thumbnail at 40% opacity, 2px indeterminate bar at card bottom in `--text-muted` |
| `extracted` | Full opacity, doc-type pill, fact count |
| `extracted` + low confidence | As above plus an amber dot (6px) top-right, tooltip "1 value needs confirmation" |
| `failed` | Thumbnail at 25%, `--danger` border, text "Could not read", `Retry` button |

Doc-type pill: `--t-micro`, mono, `--bg-raised`, `--text-secondary`, radius 3px.

### 7.3 Fact chip

```
┌──────────────────────────────────────────────┐
│ amount        ₹25,000      [source] 01_invoice.png  │
└──────────────────────────────────────────────┘
  label(ui)     value(mono)   source badge
  --text-muted  --text-primary
```

- Background `--bg-surface`, border 1px `--border`, radius 5px, padding `--sp-2 --sp-3`.
- Grid: `auto 1fr auto`. Label column fixed at 110px so values align down the list.
- Low-confidence variant: left border 2px `--warn`, and a `Confirm` button replaces the value
  until the user acts. **The unconfirmed value is not shown as fact** — show the proposed value
  in `--text-muted` italic with the confirm action beside it.

### 7.4 Timeline

A 1px vertical rail in `--border` at x=8px. Each event is a row with a 7px node on the rail.

| Variant | Node | Label |
| --- | --- | --- |
| Verified | Filled `--accent` | `--text-primary`, source badge on the right |
| Unverified | Hollow, 1.5px `--unverified` ring | `--text-secondary` + the required marker text |
| Conflict | 9px filled `--warn` with a `!` | Expands into the conflict card |

The unverified marker renders as a `--t-micro` pill below the label, `--unverified-dim`
background, `--unverified` text, reading exactly:
`Unverified event — user confirmation required`

Dates render mono, `--t-data`, fixed 64px column so they align vertically.

### 7.5 Conflict card — the demo's centrepiece

Nested inside the timeline at the position of the conflicting date. This component gets more
visual weight than anything else on the page, because it is what the demo stops on.

```
┌────────────────────────────────────────────────────────┐
│ [!]  CONFLICT · delivery date                            │  --warn, mono, --t-micro
│                                                        │
│    5 Dec 2026     [source] 03_order_email.png    [ Correct ]  │
│    8 Dec 2026     [source] 04_support_chat.png   [ Correct ]  │
│                                                        │
│    ClaimKit does not choose. Confirm which is right.   │  --text-muted, --t-small
└────────────────────────────────────────────────────────┘
```

- Border 1px `--warn` at 45% opacity, background `--warn-dim`, radius 5px, padding `--sp-4`.
- Both values in `--font-data`, `--t-sub` — larger than normal data, because comparison is the
  point.
- `Correct` buttons are neutral-bordered, not amber. The amber is the *state*, not the action.
- On resolve: card collapses to a single line in `--text-secondary` reading
  `delivery date · 5 Dec confirmed · 8 Dec rejected (04_support_chat.png)`, and the timeline
  updates in the same frame.

**Do not auto-resolve. Do not pre-select. Do not show a confidence score for either value.**
The product's claim is that it asks rather than decides, and this is where it is proven.

### 7.6 Completeness strip

```
  4 of 5 document types present
  ████████████████░░░░
  Missing: delivery status
```

- Segmented bar: one 4px segment per expected type, `--sp-1` gap. Present = `--accent` at 60%,
  missing = `--border`.
- Text is a plain count. **No percentage, no score, no grade, no word like "strong".**
  Permitted: *"Non-delivery claims usually need 5 document types. You have 4."*
  Prohibited: anything describing the case rather than the evidence.

### 7.7 Source viewer

Full-screen overlay, `--bg-overlay` at 92%. Image centred, `max-height: 85vh`, 1px `--border`.
Filename in mono at the top, `Esc` and a close button. No carousel, no zoom controls.
Opens in 120ms, no scale or bounce animation.

### 7.8 Email draft panel (P1)

Monospace textarea, `--bg-surface`, 1px `--border`, 14 rows, editable. Below it: `Copy` and
`Open in mail app`, and a single `--t-small` `--text-muted` line reading
*"Attachments are not carried by the mail link — download the evidence pack separately."*
State the limitation in the UI rather than letting a judge discover it.

---

## 8. Motion

Minimal and functional. On a projector, motion costs clarity.

| Element | Transition |
| --- | --- |
| Hover states | 120ms ease-out, border and background only |
| Card status change | 180ms opacity fade |
| Conflict resolve | 200ms height collapse |
| Source viewer | 120ms opacity |
| Extraction progress | Indeterminate 1.2s linear bar, the only looping animation |

No spring physics, no stagger on list entry, no scroll-triggered reveals. Wrap any non-essential
animation in `@media (prefers-reduced-motion: no-preference)`.

---

## 9. Microcopy

Tone: factual, procedural, no marketing. The interface is the voice of a record, not a product.

| Context | Write | Not |
| --- | --- | --- |
| Empty upload | `Drop your invoice, payment screenshot, order email, chat and delivery status.` | `Upload your files to get started!` |
| Extracting | `Reading 3 of 5` | `AI is analysing your documents…` |
| Low confidence | `This value needs your confirmation.` | `We're not quite sure about this one!` |
| Conflict | `Two documents disagree.` | `Uh oh, we found a problem!` |
| Failed | `Could not read this file.` | `Oops! Something went wrong.` |
| Completeness | `4 of 5 document types present.` | `Your case is 80% complete!` |

Never use: *powered by AI*, *smart*, *intelligent*, *magic*, *seamless*, *effortless*. Never
promise an outcome, a refund, or a success likelihood anywhere in the interface.

---

## 10. Accessibility and demo robustness

- Body text contrast ≥ 4.5:1 on `--bg-base`; a projector's washed-out gamma is harsher than a
  laptop screen, so verify there rather than in the browser.
- Every interactive element gets a visible focus ring: `2px solid --border-focus`, `2px` offset.
- No state is communicated by colour alone — conflict carries `[!]` and the word CONFLICT;
  unverified carries a hollow node and explicit text.
- All icons are inline SVG or `lucide-react`, 14–16px, `currentColor`. No icon fonts, no emoji.
- Minimum hit target 32×32px, including source badges.
- Test the full flow at 1366×768 and at 100% browser zoom before the freeze.

---

## 11. Build order for the UI

Follows the PRD's phases. Build in this order; each step is demonstrable on its own.

1. CSS custom properties, both font families, the page shell and the status bar.
2. **The source badge component.** Everything else depends on it visually and conceptually.
3. Upload zone with all four states (empty, dragover, uploading, has-files).
4. Document card with all four states, failed state included — not last, included.
5. Fact chip, including the low-confidence variant.
6. Timeline rail with verified and unverified variants.
7. **Conflict card.** Give this the most polish time of any single component.
8. Completeness strip.
9. Source viewer overlay.
10. Email panel, only if P1 is reached.

### Two moments that must look right

Everything else can be rough. These two carry the demo:

1. **A fact chip's source badge being clicked and the source image opening.** This is the
   product thesis made visible. It must feel instant and obvious.
2. **The conflict card sitting in the timeline with both values and their sources.** This is
   the differentiator made visible. It must read clearly from across a room.

If time runs short, spend the last thirty minutes on these two and leave the rest as it is.
