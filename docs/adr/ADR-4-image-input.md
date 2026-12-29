# ADR-4 — Accept images only in P0

**Decision.** Accept only `image/png`, `image/jpeg` and `image/webp`. Exclude PDF ingestion from the sprint.

**Rationale.** Gemma reads images directly. Turning PDF pages into images would require a rendering backend or external binary. PDF generation libraries cannot do that conversion.

**Consequence.** Users supply screenshots or image files. Reject unsupported uploads with a clear message and keep the server free of PDF conversion tools.
