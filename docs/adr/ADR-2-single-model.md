# ADR-2 — Run one Gemma model at a time

**Decision.** Default to `gemma-4-26b-a4b-it`. If the event key lacks access, set `GEMMA_MODEL` to `gemma-4-31b-it`.

**Rationale.** The 26B mixture-of-experts model activates roughly 3.8 billion parameters per inference. The expected latency advantage matters in a live demo.

**Consequence.** Tune one prompt format, failure path and latency profile. Changing models is a configuration choice. The sprint has no per-task model routing.
