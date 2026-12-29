# ADR-6 — Compare facts in JavaScript

**Decision.** Compare non-null values for each comparable field across extracted documents in plain JavaScript.

**Rationale.** Once the facts are structured, a loop gives repeatable results immediately, without another model call, cost or risk of inventing a disagreement.

**Consequence.** Show both values with their sources and leave the choice to the user. The demo must flag 5 December from the order email against 8 December from the support chat and update the timeline when the user chooses.
