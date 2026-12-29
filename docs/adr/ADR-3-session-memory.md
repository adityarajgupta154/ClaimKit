# ADR-3 — Keep P0 cases in memory

**Decision.** Store each case in a server-side object keyed by session ID. Defer Firebase and database persistence to P2.

**Rationale.** Firestore, Storage, security rules, SDK configuration and CORS would take about 45 minutes without improving the visible demo.

**Consequence.** Restarting the server clears cases and uploaded evidence. Keep the demo server running throughout judging.
