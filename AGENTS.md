# Authoring instructions

For people and coding agents. The records in `data/` are canonical; Markdown in `content/` explains them and must not restate their fields.

## Evidence rules (non-negotiable)

1. Every substantive claim, rationale and result cites a source (`SRC-*`) or evaluation (`EVAL-*`) with `[@ID]` in prose or an `evidence` entry in a record. A decision with no external evidence says so in `basis`; never invent a citation for a preference.
2. Never invent an id, quotation, date, benchmark number or commit hash. Numbers are copied from the pinned source with their unit; derived values are marked "calculated".
3. A source not read is `needs-verification`. A private source has no `uri`. Do not cite an AI summary instead of the underlying source.
4. Proposals stay proposals: a hypothesis is `confirmed` only with a controlled evaluation record. Label n and `exploratory` on every result; list limitations and provenance gaps.
5. Implementation status comes from code at a pinned revision (`data/implementation/`), never from the design. Record how and when it was checked.
6. Maturity is three axes: design, code, evidence. No percentage complete.

## Workflow

Edit records, then `npm run validate && npm test && npm run build`. The validator is mechanical: it cannot tell whether a citation supports its claim, so a human reviews that and the owner accepts decisions and findings. Publication safety: no employer, customer, credential, hostname or personal data; examples use placeholders.

Authoring notes: AI assistance was used to extract records and draft text; the owner makes the design decisions.
