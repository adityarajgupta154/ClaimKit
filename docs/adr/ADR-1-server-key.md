# ADR-1 — Keep the API key on the server

**Decision.** Store `GEMINI_API_KEY` only in the Express server’s environment.

**Rationale.** A key shipped to the browser is accessible to users and would expose a security flaw during judging.

**Consequence.** The browser uploads images to Express. Express calls Gemma and returns structured facts without exposing credentials.
