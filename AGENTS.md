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

## The working design (`spec/`)

`spec/` is the full design text for Forge, Keel and Lens: system prompts, tools, wire formats, Keel's
platform docs and decision log (`spec/keel/decisions.md` §14a), and the Forge and Lens configurations.
It moved here from the private research repository `jburnhams/prompts` on 2026-12-03
([`spec/SOURCE.md`](./spec/SOURCE.md)). The records in `data/` are extracted from it; when a design
change alters a decision, feature or contract, update the record in the same pull request.

Check it with `python3 -I spec/keel/check.py` (needs `jsonschema` and `PyYAML`): it validates
`contracts/examples/`, `spec/forge-on-keel/` and `spec/lens-on-keel/` against `contracts/schemas/` and
runs the publish rules in `spec/keel/rules.md`. `npm run validate` scans `spec/` for publication
safety too: it is a public repository.

### The design evolves with the research

Research happens in `jburnhams/prompts`; it exists to keep this design as good as the best published
practice. A research pass that finds a better approach opens a pull request **here**, written as a
design change, not a note.

- **Adopt or reject in the same pass.** Each change is decided on the evidence in the pass that finds
  it: an adopted change goes into `spec/` as design text with a row in `spec/keel/decisions.md` §14a
  (what it changes, the alternatives, why, and what it **supersedes**); a rejected one gets a row with
  the reason. No "proposed" or "candidate" limbo and no new `proposals-*.md` files. The pull request is
  the review gate: Jonathan overrides there, and merging adopts. Ask him only when a choice changes
  what Keel, Forge or Lens are for.
- **Best of breed, not first found.** Compare how the strongest sources solve it (harnesses read as
  code, lab engineering posts with measurements, the spec) and take the best mechanism, or combine
  them. Say which sources were weighed and why the chosen one wins; link the research in `prompts`.
- **Evidence decides.** Prefer measured results and code over docs and opinion. Say what is inferred.
  If the evidence is thin, still decide, say so and name what would settle it.
- **Retire as well as add.** Every change names what it supersedes, and a mechanism the evidence says
  no longer helps is removed. Correct earlier claims explicitly.
- **Fit the platform.** Keel runs unattended on MCP and containers: translate interactive patterns
  (approval at publish rather than run time, enforcement in the harness or container rather than in
  the prompt) and say how.

### Vocabulary

Words for agent concepts (agent, harness, run, turn, tool surface, skill, sub-agent, approval, steer,
...) come from the `prompts` glossary in `jburnhams/taxonomies`
([`domains/prompts/glossary.md`](https://github.com/jburnhams/taxonomies/blob/main/domains/prompts/glossary.md)).
Use each entry's heading word, not its aliases; look terms up and request missing ones with
`tools/term.py` there (`lookup prompts "<words>"`). Keel's schema identifiers and words inside stored
prompts keep their own wording. `glossary/prompts.json` is the site's pinned copy (`tools/sync-glossary.mjs`).
