# ADR-5 — Deploy only the client

**Decision.** Publish the Vite build to Cloudflare Pages. Run Express locally for the demo, with a tunnel if needed.

**Rationale.** Pages serves the static build. Moving the Express and multer upload flow to the Workers runtime would require a separate port beyond the sprint budget.

**Consequence.** The demo browser needs a reachable API endpoint. Keep the local server and any tunnel running alongside the deployed client.
