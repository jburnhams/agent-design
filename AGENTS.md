# Authoring instructions

For people and coding agents. The records in `data/` are canonical; Markdown in `content/` explains them and must not restate their fields.

## Evidence rules (non-negotiable)

1. Every substantive claim, rationale and result cites a source (`SRC-*`) or evaluation (`EVAL-*`) with `[@ID]` in prose or an `evidence` entry in a record. A decision with no external evidence says so in `basis`; never invent a citation for a preference.
2. Never invent an id, quotation, date, benchmark number or commit hash. Numbers are copied from the pinned source with their unit; derived values are marked "calculated".
3. A source not read is `needs-verification`. A private source has no `uri`. Do not cite an AI summary instead of the underlying source.
4. Proposals stay proposals: a hypothesis is `confirmed` only with a controlled evaluation record. Label n and `exploratory` on every result; list limitations and provenance gaps.
5. Implementation status comes from code at a pinned revision (`data/implementation/`), never from the design. Record how and when it was checked. Status is strict and is judged against the accepted design, clause by clause:
   - `not-started`: no code found for it.
   - `prototype`: code exists for a narrow use, or the design is only a proposal; most clauses are missing or unchecked.
   - `partial`: the core is built, and some clause of the accepted design is missing or differs. This is the default for anything not checked clause by clause.
   - `implemented`: every clause of the accepted decision and spec section is present in code as designed, a test names it, and nothing is listed under `missing`. Read once and "it looks done" is not enough; a feature with no design clause to check against cannot be `implemented`.
   - `deployed`: `implemented` and running in live use, with a record of it.
   The design moves, so a status is only as current as the design it was judged against. `checked_design` holds a content hash of every decision and `spec` file the feature was checked against (written by `npm run stamp -- FEAT-X` after re-reading the code against the current design). When a decision or a named spec file changes, `npm run validate` warns that the feature drifted, `npm run drift` lists it, and CI fails (`npm run drift -- --strict`) until it is re-read in the same pull request: re-check the code against the new design, lower the status or extend `missing` if the design now asks for more (an `implemented` feature can fall to `partial` without anyone touching the code), then stamp it again. The hash is of the whole file, so a change elsewhere in a named file also flags the feature: when the change does not touch what the feature is judged on, `npm run stamp -- --unaffected FEAT-X` records the new hash and leaves `last_verified` alone, because the code was not read again. Never use the plain stamp for that; it claims a reading. A feature with no stamp has not been checked this way, and one that names no decision or spec file cannot drift; CI refuses both. Name the spec files in `spec` when adding a feature.
   `missing` lists what was searched for and not found, or found different; it is required for `prototype` and `partial`. A search that finds nothing is recorded as such, because an unreferenced file would be missed. Evidence (that it works, or helps) is a separate axis and never raises the status.
6. Maturity is three axes: design, code, evidence. No percentage complete.

## Workflow

Edit records, then `npm run validate && npm test && npm run build`. The validator is mechanical: it cannot tell whether a citation supports its claim, so a human reviews that and the owner accepts decisions and findings. Publication safety: no employer, customer, credential, hostname or personal data; examples use placeholders.

Authoring notes: AI assistance was used to extract records and draft text; the owner makes the design decisions.

## The working design (`spec/`)

`spec/` is the full design text for Forge, Keel and Lens: system prompts, tools, wire formats, Keel's
platform docs and decision log (`spec/keel/decisions.md` §14a), and the Forge and Lens configurations.
It moved here from the private research repository `jburnhams/prompts` on 2026-12-03
([`spec/SOURCE.md`](./spec/SOURCE.md)). The records in `data/` are extracted from it.

Check it with `python3 -I spec/keel/check.py` (needs `jsonschema` and `PyYAML`): it validates
`contracts/examples/`, `spec/forge-on-keel/` and `spec/lens-on-keel/` against `contracts/schemas/` and
runs the publish rules in `spec/keel/rules.md`. `npm run validate` scans `spec/` for publication
safety too: it is a public repository.

### The design evolves with the research

Research happens in `jburnhams/prompts`; it exists to keep Keel, Forge and Lens as good as the best
published practice. A finding that should change the design is written as a design change in a pull
request **here**, not left as a note there. (Moved from `prompts/CLAUDE.md` on 2026-12-03, as it stood
after prompts #58.)

- **Research and decide in the same pass: adopt or reject, never park.** When research bears on the
  design, the same pass decides each change on the evidence and writes the outcome. An adopted change
  goes straight into the relevant `spec/` file as design text (not a "proposed" note beside it), with a
  row in the decision log (`spec/keel/decisions.md` §14a): what it changes, the alternatives, why, and
  what it **supersedes**. A rejected one gets a row too, with the reason, so the next pass does not
  re-argue it without new evidence. The pull request is the review gate: Jonathan overrides any call
  there, and merging it adopts what it says. No "candidate for later", no "nothing until X is
  decided", no "discuss" sections, and no new `proposals-*.md` files: the backlog of those was cleared
  on 2026-12-03 and must not be rebuilt. An unadopted parent design is not a reason to defer; decide
  the parent in the same pass.
- **Ask only when it is a goal, not a mechanism.** If a choice would change what Keel, Forge or Lens
  are for (a new product surface, a scope cut), put that one question to Jonathan and decide
  everything else. Thin evidence is not a reason to ask: decide, say the evidence is thin, and name
  what would reverse the decision.
- **Best of breed, not first found.** Before deciding, compare how the strongest sources solve it
  (harnesses read as code, lab engineering posts with measurements, the spec), and take the best
  mechanism, or combine them, rather than the first one met. Say which sources were weighed and why
  the chosen one wins, linking the research in `prompts`.
- **Evidence decides.** Prefer measured results and code over docs and opinion. Say what is inferred.
  If the evidence is thin, still decide, but say so and name what would settle it.
- **Retire as well as add.** Every amendment names what it supersedes, and a mechanism that the
  evidence says no longer helps (for example a rule newer models do better without) is removed in the
  same way. Correct earlier claims explicitly.
- **Fit the platform.** Keel runs unattended on MCP and containers. Translate interactive patterns to
  that (approval at publish rather than run time, enforcement in the harness or container rather than
  in the prompt) and say how.
- **Older proposal files are records, not a queue.** Each `spec/proposals-*.md` states its outcome
  per proposal (adopted, with where it landed, or rejected, with why). When new research bears on a
  rejected item, reopen it with a new decision row.
- **Keep `data/` in step.** When a change alters a decision, feature or contract that has a record in
  `data/` or a file in `contracts/`, update it in the same pull request.

### Vocabulary

Words for agent concepts (agent, harness, run, turn, tool surface, skill, sub-agent, approval, steer,
...) come from the `agents` glossary in `jburnhams/taxonomies`
([`domains/agents/glossary.md`](https://github.com/jburnhams/taxonomies/blob/main/domains/agents/glossary.md);
named `prompts` until 2026-12-03). Use each entry's heading word, not its aliases. With no checkout:

```bash
T=https://raw.githubusercontent.com/jburnhams/taxonomies/main/tools/term.py
curl -fsSL $T | python3 - lookup agents "words for the concept"   # the term to use
curl -fsSL $T | python3 - changes agents --since <date>           # what changed; BREAKING marked
curl -fsSL $T | python3 - audit agents spec content               # aliases used in this repo's prose
```

`audit` flags every alias, so most hits are quotes, product names or a different sense of a common
word; change the ones that mean the glossary's concept. Request a missing term with a `term-request`
issue in `jburnhams/taxonomies` (domain `agents`). Keel's schema identifiers and words inside stored
prompts and quoted sources keep their own wording. `glossary/agents.json` is the site's pinned copy
(`tools/sync-glossary.mjs <commit>`).
