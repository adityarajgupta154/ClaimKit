# ClaimKit

An online shopper may have a receipt in one app, a delivery promise in another and a support ticket in a third. ClaimKit brings those images into one case file. It sorts events, shows gaps in the evidence and puts conflicting values side by side so the shopper can decide which to accept.

## Start with the source badge

The most important interaction is opening the original evidence from a fact. Put a teal, 11px monospace filename badge beside each fact, sourced timeline event and conflict value. Clicking the badge beside ₹25,000 should open `01_invoice.png`. Shorten filenames over 20 characters in the middle so the extension stays visible. Drop any extracted fact that lacks its source ID or filename.

## Seven invariants

1. Call only Gemma through Google’s Gemini API. Default to `gemma-4-26b-a4b-it`. The sole alternative is `gemma-4-31b-it`.
2. Take statutory text from PRD.md §11. Keep legal citations, references, precedents and conclusions out of model output.
3. Leave missing values null. Ask the user to confirm uncertain readings before using them.
4. JavaScript orders events and calculates deadlines, limitation dates, jurisdiction thresholds, annexure labels and page numbers.
5. The user controls sending and filing. ClaimKit can prepare materials but never transmits them on the user’s behalf.
6. Count evidence types and list gaps. Give no legal advice, claim valuation, strength rating or odds of success.
7. Use only manually verified company contacts with a source link for each. Never generate addresses.

## Stack and scope

React, Vite and plain CSS serve the single-page interface. Node and Express keep session data and uploaded PNG, JPEG and WebP images in memory. Only the server holds the API key and calls Gemma through `@google/genai`. Only `extractDocument` switches between fixtures and live extraction.

P0 ends with the evidence checklist. Drafting, narrative and deadlines depend on a stable P0. PDF export and persistence are roadmap items. See [the decisions](docs/adr/) for the reasoning behind the sprint boundaries.
