# Changelog

## 2026-12-31

**The running trials read, and a context policy adopted** (branch `claude/trial-readings`)

Jonathan: "Do the remaining design work". Items 1.11 and 1.13 of the plan of work. Design only. Every reading is one printing of the implementation's own reports on live reviews (`SRC-STRATA-AGENT-LIVE-2026-12-31`): findings counted and not judged, no interval.

- `spec/review.md` §2b, "First reading": `RunCode` and `Dependency` to every review, `Query` and `LongContext` removed, the notes by kind of file and the two shared tools kept on their shares (adopted by Jonathan the same day). §6d, "First reading": the draw of model and effort by findings is kept unchanged. §2c (**new**): how the built context options compared.
- `spec/tools.md`, "When a conversation nears its model's limit" (**new**, adopted by Jonathan the same day, not built): switch up the tier's ladder at 90 % of a trusted limit, then a new conversation from a summary where the template allows, then the final-turn steer; a result the model has answered is never stubbed in place, which retires the built `compact` behaviour; a harness member copes for itself. Rule 2: the half-and-half trial of sending thinking back has no data and ends.
- Contracts: `deployment.schema.json` (`context_limit_tokens` and `context_ladder` on a tier's binding), `run-spec.schema.json` (`budgets.context_restarts`, 0 by default), the example deployment, and `check.py` refuses a ladder that does not rise, with a self-test.
- `spec/keel/taxonomy.md` §1a: trusted limit, context ladder, conversation restart. `spec/keel/decisions.md`: four rows. `data/`: `DEC-REVIEW-ABILITIES-FIRST-READING`, `DEC-KEEL-THINKING-TRIAL-ENDS` and `DEC-KEEL-CONTEXT-POLICY`, `DEC-REVIEW-ARM-WEIGHT-KEPT`; `HYP-REVIEW-DRAWN-ABILITIES` moves from untested to exploratory evidence; `FEAT-CONTEXT-OVERFLOW` and `FEAT-APPEND-ONLY` re-read at the pin and list what the decisions change.
- `spec/keel/tools-and-agents.md` §4k clause 5 is adopted and widened: a verdict settles the stage and is not a gate, the link stays so the result can come back as a `revise` attempt, and a verdict may come from the owning application's own acceptance check (`by: person | check`), which is where every kind is to move (Jonathan: "I mostly want to migrate to automated checks not manual approval"). A check's verdicts are counted apart from a person's. `DEC-KEEL-VERDICT-SETTLES` is accepted.
- Jonathan, 2026-12-31: "Yes to 123" (compaction goes, the abilities, the thinking trial ends).

**One authoring platform, and Forge as kinds on it** (branch `claude/authoring-platform`)

Jonathan: Forge "is not a priority to implement but I think it has a lot in common with other authoring - Flashtap rounds, 3D models and worlds". Item 2.1 of the plan of work. Design only; nothing here is built beyond what the two live kinds do in code of their own.

- `spec/keel/tools-and-agents.md` §4k (**new**): what a kind takes from the platform, in ten clauses. A tree artifact (a checkout is one); declared checks with a place to run (`process`, `sandbox`, `box`, `owner`) and a `could_not_run` result; a reader that may be a run; submission as a sink; a person's verdict that settles the stage (**proposed**, for the owner to confirm against a gate); a verdict that sends the work back as a `revise` attempt; wants wired by pipelines; a reason class on every ending that is not `done`; batches of ten that stop when a group mostly fails; every kind on the queue. Four kinds it makes room for, none built: `game_level`, `world_place`, `plan`, `code_change`.
- `spec/forge-on-keel/README.md`: plan and implement are authoring kinds and are not scheduled, with a table of what each Forge part becomes. The template and pipeline files are unchanged. `spec/orchestration.md` §6a: a campaign is a batch.
- `spec/keel/pipelines.md` §7f, `spec/keel/outputs.md` §7b and §7c: the `verdict` settle event, the `revise` attempt cause, the want edge, submission as a sink.
- Contracts: `pipeline.schema.json` (`settle.event: verdict`, `settle.revise`, attempt cause `revise`, `wants`), `run-spec.schema.json` (`completion.wants`, carry inputs `verdict` and `want_result`), `run.schema.json` (cause `revise`).
- `spec/keel/rules.md` P10 and P11 (**new**) and `check.py` with a self-test: every want reason of every stage is wired once to another pipeline, and a stage that may be revised after a verdict takes the verdict as an input. R5 forbids wants on the text form.
- `spec/keel/taxonomy.md` §1a: tree artifact, declared check, submission, verdict, want, batch, reason class.
- `spec/keel/decisions.md`: three rows. `data/`: `DEC-KEEL-AUTHORING-PLATFORM`, `DEC-FORGE-AUTHORING-KINDS`, `DEC-KEEL-VERDICT-SETTLES` (proposed); `FEAT-AUTHORING-ENGINE` lists each clause as missing, read against the code at the pin; `FEAT-PIPELINES`, `FEAT-SINKS-CONTINUATIONS` and `FEAT-RUN-ENGINE` list what was added and is not built.

**What was built without design text is written down** (branch `claude/phase0-undesigned`)

Phase 0 of the reconciliation plan, last design step. Each item was asked for by Jonathan in strata-agent during December and built there; the text records it and names what is unmeasured.

- `spec/review.md` §2b (**new**): abilities on trial on a drawn share (data queries, longer context, locked dependencies, a boxed run of tests or a few lines, notes by kind of file), pictures and the owner's other repositories for every review, and how an ability is kept or dropped. §6d (**new**): model and effort drawn by what each has found, with the limit that the weight counts findings and does not judge them.
- `spec/keel/tools-and-agents.md` §4j: kinds and service behaviour added since (drawings checked by code alone, a 3D model as a sandboxed program, a change request that lets a run end `blocked` early, learned advice through a person only, the service queue), and the open problem that most round template runs do not end done.
- `spec/tools.md`: several items in one call, several calls in a turn, and an unchanged repeated read shown once. `spec/keel/memory.md` §16a: reports that say the same thing are read as one.
- `spec/keel/decisions.md`: four rows. `data/`: `DEC-REVIEW-DRAWN-ABILITIES`, `DEC-KEEL-AUTHORING-ADDITIONS`, `DEC-KEEL-BATCHED-READS-AND-REPORT-GROUPS`, `HYP-REVIEW-DRAWN-ABILITIES` (untested), `SRC-STRATA-AGENT-DOCS-2026-12-30`; six feature records lose their "no design text" items and cite the decisions.
- Not recorded here: how a review copes with a full context (compaction against the append-only rule), which waits on a decision.

**The implementation record re-read at a new pin** (branch `claude/phase0-reread`)

Phase 0 of the reconciliation plan Jonathan asked for: make the record true. The design is unchanged.

- `design.yaml`: strata-agent pinned at `ad81da2` (2026-12-30), 162 commits after the old pin.
- `data/implementation/`: the 17 feature records that had drifted or were never stamped were re-read against the code at the new pin, by search and change history, not by running it. Each says what was found, what was built without design text, and what is still missing. No status moved.
- Six records are **new**: `FEAT-TELEMETRY`, `FEAT-VIEWS`, `FEAT-QUERY-DSL`, `FEAT-MCP-SKILLS-EVENTS` and `FEAT-EGRESS-GRANTS` (`not-started`: adopted design with no code) and `FEAT-OUTBOUND-TEXT` (`partial`: built for GitHub text only).
- `content/limitations.md`: counts brought up to date (33 evaluations, 42 features), and two limitations added: much accepted design has no code, and the built platform parts are unused by live work.
- `spec/keel/triggers-and-runs.md` §10b (**new**): parked runs. The engine has parked runs on a provider batch, an MCP task or a gate since its first version and the design had no clause for it, so `FEAT-BATCH-PARKING` could not be checked against anything. The section records what is built; `DEC-KEEL-PARKED-RUNS` and a decision row go with it.
- CI (**new**): `npm run drift -- --strict` fails a pull request that leaves a feature drifted, unstamped or naming no design file, and a stale committed copy of the contracts under `site/public/` fails after the build. `AGENTS.md` says so. `npm run stamp -- --unaffected FEAT-X` (**new**) records new hashes without moving `last_verified`, for a change that does not touch what the feature is judged on.
- `spec/keel/decisions.md` §14: the summary line said completion "checks (not gates)"; the word has been "completion gate" since 2026-12-11 (`taxonomy.md`).

**Outside harnesses on plan sign-ins are a model source** (branch `claude/acp-model-source`)

Jonathan: ACP is to be a first-class option beside Keel's own loop over model calls. His concern is that Keel does not have total control of an outside harness, so it may be less effective. Already built in part in strata-agent, with no design text until now.

- `spec/keel/run-spec.md` §3f (**new**): two kinds of model source, the gateway and outside harnesses. Keel owns the loop on both. Each harness source declares `control` facts; a template states `model.requires` and may narrow `model.sources`; a run no source can serve is refused with `no_model_source`. Allowance, reserve, `on_unavailable`, a run staying on its member, list cost, and comparing the sources on real work.
- `contracts/schemas/run-spec.schema.json`: `model.requires`, `model.sources`. `contracts/schemas/deployment.schema.json`: `harnesses`, and on a tier `harnesses` members and `on_unavailable`. The example deployment uses them.
- `spec/keel/rules.md` and `spec/keel/check.py`: R23 (**new**), a run a harness may serve needs a turn limit and a time or token limit. **Breaking** for a template with a money budget only, unless it sets `model.sources: ["gateway"]`; no template in this repository is affected.
- `spec/eval.md` rule 10 (**new**): a model source is compared on the same model family.
- `spec/keel/taxonomy.md`: model source, member, allowance, list cost. `spec/keel/decisions.md`: four rows and a summary line.
- `content/overview.md`: the constraint that all model access goes through strata-models is replaced; Keel still holds no provider keys.
- `data/`: `DEC-KEEL-MODEL-SOURCES`, `FEAT-ACP-MODEL-SOURCE` (**new**, `partial`, seven missing items), `HYP-ACP-SOURCE-PARITY`, `EVAL-ACP-SOURCE-OBSERVED` (observational: one model family found as much on live reviews through either source), two sources; `FEAT-DEPLOYMENT-TIERS` and `CMP-STRATA-MODELS` updated.

## 2026-12-28

**What strata-agent now does about the append-only conversation** (branch `claude/project-thread-2i6p5l`)

Jonathan asked for the strata-agent changes the weekly pass called for. The design is unchanged.

- `data/implementation/FEAT-APPEND-ONLY` (**new**, `prototype`): thinking sent back in half of the runs, drawn once per run and recorded, a tool list that stays fixed, and what still edits the history.
- `FEAT-CONTEXT-OVERFLOW`: the compaction code was re-read against `DEC-KEEL-APPEND-ONLY`. `FEAT-TOOL-GROUPS`: deferred tools are gone.

**Append-only conversations and a harness-against-effort eval rule** (branch `claude/project-thread-u808zw`)

Weekly research pass. Claude 5.6 rejects a request whose earlier system prompt, tools or messages changed.

- `spec/tools.md`: the conversation is append-only. `spec/future.md`: what that means for compaction.
- `spec/models.md` §4a, `spec/keel/`, the run-spec schema and the Lens quick template: the once-only tools array growth is retired. **Breaking:** `hatches.expand.array_growth` is no longer accepted.
- `spec/eval.md` rule 9: a harness feature must beat one more effort level at cost.
- `data/`: `DEC-KEEL-APPEND-ONLY`, `DEC-KEEL-HARNESS-VS-EFFORT`, two sources, a line on `FEAT-CONTEXT-OVERFLOW`.

## 2026-12-27

**More data file types are left out when the change is big** (branch `claude/more-data-types`)

Jonathan: a big change to certain file types is only mentioned. Built in [strata-agent#282](https://github.com/jburnhams/strata-agent/pull/282).

- `spec/review.md` §2: the list of types.

**Big data files are left out of a review** (branch `claude/big-data-elision`)

Jonathan: big JSON files should be noted and readable, not included or counted towards the size limit. Built in [strata-agent#281](https://github.com/jburnhams/strata-agent/pull/281).

- `spec/review.md` §2: the new elision, and what counts towards the size limits.

## 2026-12-23

**Flashtap and Etch send a person's verdict** (branch `claude/project-thread-aftx63`)

Jonathan asked for the two apps to send approve, edit and reject to `strata-agent`. Built in [flashtap#256](https://github.com/jburnhams/flashtap/pull/256) and [strata-etch#33](https://github.com/jburnhams/strata-etch/pull/33); the design is unchanged.

- `FEAT-AUTHORING-ENGINE`, `FEAT-DRAWING-REQUESTS`: cite the two senders and drop the lines that said they were missing. Both stay `partial` for what else they list. Flashtap sends nothing until its service is given strata-agent's address.

## 2026-12-22

**Bring the design into line with strata-agent for code review, rounds and SVG authoring** (branch `claude/project-thread-aftx63`)

Jonathan asked for the differences between `strata-agent` and this design to be settled, code review, rounds and SVG authoring first. The code is in [strata-models#401](https://github.com/jburnhams/strata-models/pull/401) and [strata-agent#214](https://github.com/jburnhams/strata-agent/pull/214) and [strata-agent#216](https://github.com/jburnhams/strata-agent/pull/216). Each change has a row in `spec/keel/decisions.md` §14a.

- `spec/review.md`: a later pass prefers a model that has not answered yet (§3). A second-model check of the findings returns as an off-by-default share of live reviews (§3a, **new**, not built); this amends the 2026-12-20 text that said there is no validator.
- `spec/review.md` §1: large and follow-up reviews wait to be asked, as built in [strata-agent#215](https://github.com/jburnhams/strata-agent/pull/215); **new** `DEC-REVIEW-ON-REQUEST`.
- `spec/medium.md` §3e: how acted-on is read from the two commits, and when it is `unknown`.
- `spec/keel/tools-and-agents.md` §4j: an author may not hide a fault, a repeated complaint is followed in gate kinds, and a person's approve, edit or reject is recorded with a quick reason.
- `spec/round-review.md` (**new**): round review, batch triage and Etch's drawing requests, which were built without design text.
- `EVAL-DIAGRAM-AUTHORING-CORPUS` and `SRC-STRATA-AGENT-AUTHORING-CORPUS` (**new**): the 30-brief, 120-run comparison of the two SVG paths. It is mixed, so the legacy path stays; `HYP-AUTHORING-PARITY` and `DEC-KEEL-AUTHORING-MECHANISMS` cite it as a constraint.
- **New** records: `DEC-REVIEW-SECOND-PASS-MODEL`, `DEC-REVIEW-SECOND-MODEL-SHARE`, `DEC-KEEL-AUTHORING-OUTCOMES`, `DEC-ROUND-REVIEW-AND-ETCH`, `FEAT-ROUND-REVIEW`, `FEAT-DRAWING-REQUESTS`, `FEAT-REVIEW-SECOND-MODEL-CHECK` and `SRC-STRATA-AGENT-LEARNING-PRODUCTS`.
- `data/implementation/`, `design.yaml`: strata-agent and strata-models are pinned to the merged code (strata-agent `504378c9`), and the six features this touches were re-checked against the design and stamped. What stays missing: Flashtap and Etch do not send verdicts yet.
- `tools/validate.mjs`: citations in `spec/` must resolve too. Three that did not had been found by hand on 2026-12-22.
- **Fix:** the two 2026-12-20 review rows had a rule and blank lines before them, which put them outside §14a's table.

## 2026-12-21 (Weekly research pass)

**Eight changes adopted and three rejected from the week's research** (branch `claude/project-thread-8go41l`)

Scheduled weekly pass. The research is in [jburnhams/prompts](https://github.com/jburnhams/prompts) on the same branch: Roblox's review agent (`code-review-approaches.md` §25), two Anthropic posts of 2026-12-16 and 17 (`anthropic-posts-2026.md` §10), Crush's tool budget (`agent-tool-surfaces.md` §11) and Claude Code 2.1.338 to 2.1.350 from Piebald's summaries. Each change has a row in `spec/keel/decisions.md` §14a.

- **Adopted:** effort swept on every model change, each suite picking the lowest level within its noise floor of its best and the tier taking the highest of those picks (`spec/eval.md` rule 7; closes `spec/models.md` §10's open point); review eval cases admitted only if findable before merge, person-validated, grown from fixes, incidents and rejected findings (rule 8, Suite 3); a kill switch for relaxed approval, thrown by a person or tripped by a failing calibration (`spec/risk.md` §6); acted-on means a code change between the reviewed and merged commits, never thread state (`spec/medium.md` §3e, `spec/risk.md` §8); changed or skipped existing tests raise the floor to `medium` (`spec/risk.md` §3a); a 24 KiB tool footprint budget, tools named only when present, no required mode switch (`spec/tools.md`, publish rule R22, `deployment.schema.json` `defaults.policy.tool_footprint_budget`); Lens reads status and note columns before totals (`spec/data.md` §2l, `spec/system-prompts.md` §8d, three Lens prompts); a compaction summary keeps checks and changes (`spec/future.md`).
- **Rejected:** one sub-agent per review rule; post-merge canaries and rollback in Forge; a Stop-hook retry limit and acceptance-tests-first as new mechanisms.
- **Records:** `DEC-FORGE-APPROVAL-KILL-SWITCH`, `DEC-KEEL-TOOL-FOOTPRINT`, `DEC-KEEL-EFFORT-SWEEP`, `SRC-ROBLOX-REVIEW-AGENT`, `SRC-CRUSH-TOOL-FOOTPRINT` and `SRC-ANTHROPIC-MODEL-EVALS` are new.
- **Fix:** the 2026-12-20 "Authoring mechanisms" row had a blank line before it, which put it outside §14a's table; it is back inside.
- Validation: `npm run validate` (the same five unrelated drift warnings as before), `npm test` (14 passed), `npm run build`, `npm run typecheck` and `python3 -I spec/keel/check.py` (25 examples, 0 errors, 0 warnings) pass. R22 is not yet in `check.py`.

## 2026-12-20 (Pragmatic artifact authoring)

**Record the first paired legacy/shared SVG authoring smoke**

Continuing the accepted authoring migration adds a real `author_svg` comparison arm in `strata-agent`, then runs the hen/barn brief once through both paths with the configured free author, reviewing judge and scorer. No paid evaluation was used, and no legacy path retires on this evidence.

- `HYP-AUTHORING-PARITY`, `EVAL-DIAGRAM-AUTHORING-PARITY-SMOKE` and `SRC-STRATA-AGENT-AUTHORING-PARITY-SMOKE` are **new**. They record two runs total, one per path [@EVAL-DIAGRAM-AUTHORING-PARITY-SMOKE]: both finished done with no code problems in 3 author turns. Legacy/shared fidelity is 0.8700/0.8467, tokens 20,152/26,103, run-tree steps 4/5, tool calls 5/6 and list cost $0.002964/$0.003422. Both charged $0. A dated `strata-agent docs/progress.md` entry and the raw result/readback method are pinned in the source record.
- `DEC-KEEL-AUTHORING-MECHANISMS` cites the smoke as a constraint on parity claims, not support for replacing the old path. `FEAT-AUTHORING-ENGINE` gains the comparison arm and `HYP-AUTHORING-PARITY`; status stays `partial`, evidence becomes `exploratory`, and the larger corpus/retirement gaps remain. `FEAT-JUDGE-NO-PROGRESS` stays `partial`/`untested`: this smoke did not exercise a live restart, repeated complaint or unapproved fallback.
- A second independent diff review of [strata-agent#191](https://github.com/jburnhams/strata-agent/pull/191) found four reporting faults missed by the first implementation review: generic authoring runs entering comparisons, local reversions inflating judgement counts, truncated re-asks losing their counted verdicts, and an older stall surviving a later verdict. They and an additional truncated-local-revert edge are fixed in `7c264a389cf46a13d206cea5a1cf03f289d692e2`, whose focused re-review had no findings. `FEAT-AUTHORING-ENGINE` records the validated correction and advances its current code pointers to that commit; the smoke execution/evaluation/source pins remain at `3ea7ec2`. Its full gate passed 1,709 unit tests and met the unchanged 95% coverage floor.
- The final consistency guard at `7d825486b07f0a635d28cb90d6242728450d918f` makes the shared comparison reject identical resolved author and judge models, as the legacy path already did. The reported review thread is resolved after its regression and the full **1,710-test**, **95.02%-coverage** gate passed. The feature's current pointers use this corrected revision; there is no change to the historical experiment, evidence level or retirement decision.
- **Correction to the previous entry:** its statement that both features stay `untested` is superseded only for `FEAT-AUTHORING-ENGINE`, by this explicitly limited experiment. It is not a general quality finding and gives no winner: free queued wall time is not causally attributed, and the two paths also have different real prompts/tool surfaces.
- Validation: `npm run validate`, `npm test` (14 passed), `npm run typecheck`, `npm run build` (228 generated records) and `uv run --with jsonschema --with pyyaml python -I spec/keel/check.py` (25 examples, zero errors and warnings) pass. Both authoring features are freshly stamped; `npm run drift` reports 21 current, five unrelated drifted and four unstamped features. The site bundle-size warning remains unchanged.

**Reflect shipped authoring and SVG implementation (#188)**

[Strata-agent#188](https://github.com/jburnhams/strata-agent/pull/188) is merged. Its implementation tree is now pinned as `0eb9e233dd98072896a799c3ee4613fd22966e0d`, and the two related implementation records remove obsolete missing capabilities rather than claiming universal completion.

- `FEAT-AUTHORING-ENGINE` now records the selected structured-shape, redraw-pixel and direct/scene vector mechanisms on the shared lifecycle, including replayed tool state, model-output section recovery and exact-run result recording. Original text-task and diagram entry points remain live; a measured universal parity claim is still absent, so implementation remains partial. The old statement that there was no whole-suite run is replaced by the recorded `scripts/check` result: 1,699 unit tests passing the unchanged 95.00% floor, plus 14 integration and 117 focused PostgreSQL tests.
- `FEAT-JUDGE-NO-PROGRESS` now includes the shared diagram/redraw complaint history, bounded re-ask, equivalent-approved completion and replayed progress handling. Other workload migrations and quality/utility comparisons remain outstanding. Both features stay `untested` at the comparison/evidence axis; repository and recovery tests are not being presented as a matched engine-quality evaluation.
- Validation: `npm run validate`, `npm test` (**14 validator tests passed, zero skipped**), `npm run build`, and `npm run typecheck` pass. `npm run stamp -- FEAT-AUTHORING-ENGINE` and `npm run stamp -- FEAT-JUDGE-NO-PROGRESS` confirm the clauses were checked. `uv run --with jsonschema --with pyyaml python -I spec/keel/check.py` passes **25 contract examples with zero errors and zero warnings**. The previously recorded unrelated feature drift and site bundle-size warnings remain.

**Amend §4j for shared guarantees and kind-selected mechanisms** (branch `claude/authoring-pragmatism`)

Asked by Jonathan to run the taxonomy process, update the design and its site, then implement. Following a comparison of the five existing authoring kinds and the remaining diagram, redraw and vectorisation loops, the design now separates atomic artifact revisions, budget/authority and replay from optional artifact representations, starters, tool groups, readers and acceptance policies. The change was reviewed against `prompts/agent-generative-output.md`, `prompts/code-mode/README.md` and `prompts/agent-run-recovery.md`.

- Taxonomy ran before naming: term lookups and changes checked against current `agents` vocabulary; new requests are [artifact](https://github.com/jburnhams/taxonomies/issues/195), [starter](https://github.com/jburnhams/taxonomies/issues/196), [artifact revision](https://github.com/jburnhams/taxonomies/issues/197) and [acceptance policy](https://github.com/jburnhams/taxonomies/issues/198). Existing `tool surface` and `completion gate` are glossary entries; `tool group`, `second model` and `replay` are Keel's own words used inside definitions rather than claimed glossary headings.
- `spec/keel/tools-and-agents.md` §4j now accepts atomic revision rather than only exact replacement, kind-selected starters and tool groups, direct/deterministic and metric-best outcomes with honest labels, and replay of auxiliary state. It makes the previously missed same-and-good-enough and repeated-complaint safeguards migration requirements. `spec/keel/decisions.md` records the accepted amendment; `DEC-KEEL-AUTHORED-ARTIFACTS` links it.
- `data/decisions/DEC-KEEL-AUTHORING-MECHANISMS.yaml`, `data/evidence/SRC-STRATA-AGENT-AUTHORING.yaml` and `data/components/CMP-AUTHORING.yaml` are new. `DEC-KEEL-AUTHORED-ARTIFACTS.yaml` records the amendment, and `CMP-EDGES.yaml` connects templates, authoring, draft artifacts and authorised adoption. `content/architecture.md` adds the corresponding public summary.
- `data/implementation/FEAT-AUTHORING-ENGINE.yaml` is updated to strata-agent `ee49a131a7c043344ce4af260a0398620bdd83ea`: the five kinds are recorded, status becomes partial and the tool/replay/parity gaps replace its outdated claim that only the round-spec kind exists. A minimal reproduction found the generic path loses same-and-good-enough completion. `FEAT-JUDGE-NO-PROGRESS.yaml` records #166 merged and still absent from the generic path; both remain `untested` because no matched engine comparison exists.
- Validation: `npm run validate`, `npm test` (14 passed), `npm run build`, `npm run typecheck` and `uv run --with jsonschema --with pyyaml python -I spec/keel/check.py` (25 examples, no errors) pass. `spec/keel/taxonomy.md` records the working terms and requests. `glossary/agents.json` is synced to taxonomy `f87209e`. Five unrelated features remain drifted under the full-file drift checker; only the two re-read authoring features were stamped.
- Review fixes: the architecture map’s accessible description derives its component count from the canonical records instead of a hard-coded number. The decision row stays inside §14a’s table, its glossary claims distinguish headings from Keel's own words, and `FEAT-JUDGE-NO-PROGRESS` now names the missing no-progress safeguards and links the authoring decision. The independent review found no blocker and otherwise confirmed the record comparisons, generated data, tests, types and contract checks.

## 2026-12-18 (Judge no-progress)

**Design a judge that notices it is repeating itself** (branch `claude/stall-detection`)

Asked by Jonathan: runs need a way to detect lack of progress; when the judge gives the same finding as last time it is reprompted, or the author may complete saying no further progress is possible. Adopted in `spec/keel/tools-and-agents.md` §4h item 8 and the decision log row "Judge no-progress" (`DEC-KEEL-JUDGE-NO-PROGRESS`): the same complaint twice in a row re-asks the judge once and tells the author to change approach; a third time marks the result `stalled` and lets the author end with `Complete(blocked)`, never as a pass. Thin evidence, stated as such: a hand reading of five runs, not an evaluation. New `FEAT-JUDGE-NO-PROGRESS` (prototype: strata-agent pull request 166, not merged).

## 2026-12-18 (Authored artifacts: one model)

**Drop the "different models" requirement from §4j** (branch `claude/authored-one-model`)

Jonathan: the rule is too strict and impractical, with no evidence behind it; the roles have different prompts, so one model for all three is fine. §4j, the decision row and `DEC-KEEL-AUTHORED-ARTIFACTS` now say each role has its own prompt and one model may fill every role. §4h's rule 3 for a judge on its own is unchanged. §4j gains item 9 (sources: supporting material stored as artifacts, read with `Read`/`Grep`, given to the readers that name it) and item 8 (giving up is earned) and a paragraph separating generic harness improvements from one kind's, with the live evidence from Haiku runs of the round-spec kind.

## 2026-12-17 (Diagram layout starts)

**Record the layout-first experiments** (branch `claude/layout-start-results`)

Asked by Jonathan to write results up here. New `data/evaluations/EVAL-DIAGRAM-LAYOUT-START.yaml` (30 briefs, one run per arm, exploratory): a layout sketch, a specialist's drawing of the layout words, an overview in the brief and a layout taken from the agent's own finished drawings did not beat the agent alone (22 of 30 met, fidelity 0.814); SVGThinker-7B's drawing of the whole brief as the start tied it (22, 0.824). No decision changes: a blank start stays the default and the plan-first arms stay options.
## 2026-12-18 (Design drift)

**Flag features whose design changed after they were checked** (branch `claude/implementation-state`)

Asked by Jonathan: the design will change, and the code then has to follow. A status is only true of the design it was judged against, so `schemas/feature.schema.json` adds `spec` (the spec files a feature is judged against) and `checked_design` (a content hash of each decision and spec file at the check). `tools/drift.mjs`: `npm run drift` lists features whose design changed since their stamp (and unstamped ones with a decision dated after the last check), `npm run drift -- --strict` fails on drift, `npm run stamp -- FEAT-X` records a fresh check; `npm run validate` warns on drift. The 22 features re-read on 2026-12-18 are stamped; seven are not (batch parking has no design file to name), and three of the unstamped ones already have a decision dated after their last check (delegation on-behalf-of, MCP client, tool snapshots). Hashes are per file, so editing a spec file flags every feature that names it: a prompt to re-check, not proof the code is wrong. `AGENTS.md` rule 5 describes the loop. A test covers the check.

## 2026-12-18 (Stricter implementation status)

**Judge implementation clause by clause; add `partial` and `missing`** (branch `claude/implementation-state`)

Asked by Jonathan after the memory design turned out to be mostly unbuilt while the records said otherwise: be far stricter, partial is probably the honest status for most. `AGENTS.md` rule 5 now defines the five statuses (an `implemented` feature needs every clause of the accepted design present in code and named by a test; a feature with no design clause to check, or whose design is only proposed, cannot be `implemented`). `schemas/feature.schema.json` and `tools/validate.mjs`: new status `partial`, new `missing` list, required for `prototype` and `partial`, forbidden for `implemented`. The site shows the list on each feature page and treats `partial` like a prototype in its summaries.

Audit: the 13 features marked `implemented`, and the new retrospective record, were each read against their decision and spec text in strata-agent `915ef11` (code and tests found by name, not run). None passed. Twelve are now `partial` (run engine, unread sources, tool error streaks, frozen criteria, templates, context overflow, cache collapse, ending tools, batch parking, artifact store, sub-agents, tool groups) and the two features resting only on a memory proposal (feedback tools, retrospective) are `prototype`. Examples of what the clause check found: tool error streaks are counted per failing call by tool name, where the decision counts model responses and continues a streak only on the same failure; the unremovable "Not read" line on sink renders is not in the code; no pipeline carries a plan's acceptance criteria into the implement run; ending tools are not generated from a completion contract and no finisher code exists; a published template version is immutable only because the API never updates one. Every prototype now lists what is missing, from its own note. Zero features are `implemented`. Status here means code against design only; whether a feature works or helps is still the evidence axis. Two decisions that had no feature of their own (artifact store, batch parking) stay unlinked.

## 2026-12-18 (Implementation state)

**Bring the implementation records up to strata-agent main** (branch `claude/implementation-state`)

Asked by Jonathan to update the design to reflect the implementation. Read strata-agent `origin/main` at `915ef11` (83 commits after the revision `design.yaml` pins) and re-verified the records for the features that had moved, by reading code, not running it: `FEAT-RUN-ENGINE` (nine statuses including `waiting_tool`; `waiting_human` is used; still no provisioning or finalizing), `FEAT-TRIGGERS` (large-pull-request split, resume, queue, documentation-only pull requests reviewed, now in the live path), `FEAT-CONTEXT-OVERFLOW` (the compact and switch context policy), `FEAT-CODE-SANDBOX` (moved to `sandbox.py`, Eryx and QuickJS runners, #135 and #144 merged), `FEAT-TOOL-GROUPS` (reveal on condition, per-tool notes and shares), `FEAT-WORKSPACE-BINDING` (History and other revisions), `FEAT-DEPLOYMENT-TIERS` (named fallback, run pinned to the answering model; still no Deployment resource). New `FEAT-AUTHORING-ENGINE` (prototype: engine v1 and the round spec kind, no other harness ported) and `FEAT-OPTION-DRAWS` (prototype). Three decisions that cited no feature now do (`DEC-KEEL-AUTHORED-ARTIFACTS`, `DEC-REVIEW-TOOL-SURFACE-AND-SHARES`, `DEC-REVIEW-MODEL-POLICY`), and a later commit links `DEC-KEEL-STAGED-CONSOLIDATION` to the new memory consolidation feature. `spec/keel/triggers-and-runs.md` §10 has a note on the implemented statuses.

Memory (raised by Jonathan: the records said more was built than is): the adopted memory design of §16 (stores, notes, search, moderation) and staged consolidation have no code, so `FEAT-MEMORY-STORES` and `FEAT-MEMORY-CONSOLIDATION` are new, `not-started`. `FEAT-RETROSPECTIVE-ANALYSIS` records the after-run retrospective that is built. `FEAT-FEEDBACK-TOOLS` now says it comes from the early proposal, not §16, and `CMP-MEMORY`'s summary separates built from designed.

Not done: `design.yaml` still pins `464186a`, because the other 15 feature records were not re-read at the new revision (their own `last_verified` dates say when they were). Five decisions still cite no feature: `DEC-DIAGRAM-SPECIALIST-SVG` (arms.py has a specialist start prefix, unchecked), `DEC-KEEL-ELICITATION`, `DEC-KEEL-ONE-VOCABULARY`, `DEC-KEEL-RESULT-RENDERING` and `DEC-KEEL-ROLLING-CACHE` (a model gateway behaviour in strata-models, not read). Evidence levels are unchanged: nothing here was run.

## 2026-12-17 (Authored artifacts)

**Adopt one harness for artifacts an author agent writes and checks, with a kind for each (§4j)** (branch `claude/authored-artifacts`)

Asked by Jonathan while planning agents that create, edit and judge Flashtap round specs: stories, lessons, redraw and diagrams in `strata-agent` already do the same job, so the pattern should be written down once. §4h covered the judge only. `spec/keel/tools-and-agents.md` §4j (new): the author loop (whole write, then exact patches; a fixed loop is the same harness with a scripted author), independent check layers on different models, two judgement modes (gate, keep-or-revert), the completion gate bound to a hash of the exact text, the last passing text as the result (a draft a person adopts), every candidate kept, ledger rebuild, and a kind as a definition (brief, artifact and patch form, checks, readers, adoption). `spec/keel/decisions.md` §14a: one row (adopted, thin evidence: a reading of the four harnesses, not a measurement). `data/decisions/DEC-KEEL-AUTHORED-ARTIFACTS.yaml`: new. The §4 table in `spec/keel/README.md` lists §4j.


## 2026-12-16 (Review sandbox, tools, shares and models)

**Record the Python sandbox trial, the tools built from it, per-tool shares and the model policy** (branch `claude/review-sandbox-tools-record`)

Asked by Jonathan to write results and changes up here. New `data/evaluations/EVAL-REVIEW-SANDBOX-AND-TOOLS.yaml` (57 PRs: no engine raised recall, eryx fewest tool errors, the sandbox's uses became tool options), `data/hypotheses/HYP-REVIEW-CODE-SANDBOX.yaml`, `data/decisions/DEC-REVIEW-TOOL-SURFACE-AND-SHARES.yaml` and `DEC-REVIEW-MODEL-POLICY.yaml`; `spec/review.md` §6c and a row in §6b's table. Sourced from strata-agent's `docs/progress.md` (strata-agent #138); the tools are strata-agent #126, #127, #130, #132, #134, #135, #136 and the models #137.

## 2026-12-16 (Specialist SVG models and the sandbox engines)

**Record the specialist text-to-SVG evaluation, the sandbox engine comparison and the leniency change** (branch `claude/specialist-svg-record2`)

Asked by Jonathan to write results and decisions up here. New `data/evaluations/EVAL-DIAGRAM-SPECIALISTS.yaml` (30 briefs: five specialists alone scored 0.016 to 0.067 against 0.855 for the author agent, which was no better started from a specialist's drawing, 0.852), `EVAL-DIAGRAM-SANDBOX-ENGINES.yaml` (36-run batches: no engine separated briefs met or fidelity; optional `await` and failure hints took failed code-tool calls from about a quarter to about a tenth), hypotheses `HYP-DIAGRAM-SPECIALIST-SVG` and `HYP-DIAGRAM-SANDBOX-ENGINE`, decisions `DEC-DIAGRAM-SPECIALIST-SVG` (an option the author can start from, not the drawer or the default first draft) and `DEC-DIAGRAM-SANDBOX-LENIENCY` (lenient where the intent is clear, a remedy on common failures, engine not chosen on quality), two rows in `spec/keel/decisions.md` §14a, point 10 in `spec/keel/tools-and-agents.md` §4i, and `FEAT-CODE-SANDBOX` points at both. Thin evidence all round (one free author, one drawing per arm, no person has judged yet); the blind human eval is `diagram-arms-blind` in strata-models, and the agent arms are being rerun on one paid author, to be recorded when they finish.

## 2026-12-15 (Review hints and repeat study)

**Record that hints from earlier pull requests did not raise review recall, and that the per-PR "extended helps" label does not repeat** (branch `claude/review-hints-repeat-record`)

Asked by Jonathan to check whether earlier PRs' findings (embeddings, themes) help the reviewer and whether the router's label is noise. New `data/evaluations/EVAL-REVIEW-HINTS-AND-REPEATS.yaml`: two hint arms made no difference to high-severity recall against plain normal on paired PRs; three runs per arm on 204 PRs show extended better on average (+0.048) but only 27 of 88 PRs where one run showed extended ahead stayed ahead, so single-run labels are too unstable for a router to learn from. `HYP-REVIEW-CONFIG-SELECTION` cites it.

## 2026-12-14 (Code sandbox)

**Adopt a persistent code sandbox for Keel templates, from the diagram work and the Code Mode research** (branch `claude/code-mode-sandbox`; research in `jburnhams/prompts` `code-mode/`)

Asked by Jonathan: see what agent-design already has for code mode, learn from it and update it. It had Code Mode deferred in `future.md` with a trigger (a task needing results combined in a way no selector expresses), a decided placement (beside the loop, capability-free) and a gating rule borrowed from Claude Code; the diagram task in strata-agent PR #116 fired the trigger and built it.

- `spec/keel/tools-and-agents.md` §4i: **new**: the `sandbox` tool group (`run_python`, `get_python_docs`): persistent REPL, a failed call has no effect, a swappable `Runner` (Monty, subprocess fallback, none means not offered), host functions as the template's own tools with their own checks and a 500-call cap, artifacts returned through the store with the generator source kept as the canonical form, replay with digest checks, `InspectXml` for big XML, and what is not adopted.
- Review fixes: `RunPython`, `GetPythonDocs` and `InspectXml` in the §4a catalogue and `check.py`'s `BUILTIN_USES`; a failed call undoes only the interpreter, host-function writes need an undo or are not offered, and replay re-executes; `sandbox_runner` declared in `deployment.schema.json`; the artifact kinds (`code_output`, `provenance`, `generator_source`) tied into `artifacts.md` §5.1/§5.2; `FEAT-CODE-SANDBOX` added and linked; `supersedes_note` states what `future.md` keeps.
- `spec/keel/decisions.md` §14a: two rows (adopted with thin evidence; not adopted). `data/decisions/DEC-KEEL-CODE-SANDBOX.yaml`: **new**.
- `spec/future.md`: the Code Mode item is rewritten to keep only what is still deferred (Forge's data surface; a whole-program static check and abort-and-replay for a sandbox with writes; a JavaScript engine for a browser task), and the "engine is chosen when the trigger fires" clause is superseded. `spec/local.md` §2f and `spec/README.md` point at §4i.
- Learned from the research and applied to the strata-agent implementation: batching guidance in the tool description (Claude Code's `REPL`), a cap on host calls per call, failed calls applying nothing (Pi).

## 2026-12-14 (Review router measured)

**Record the router results: no feature set picks a significantly better review configuration than always using extended** (branch `claude/review-router-record`)

Asked by Jonathan: record the router, embedding and hint results (the earlier ones were invalidated because the background jobs lacked the database setting). The router and embedding runs are redone with features and are recorded; the hint arms and a repeat study are still running and get their own record when they finish.

- `data/evaluations/EVAL-REVIEW-ROUTER-REPLAYS.yaml`: **new**: 1,380 own PRs replayed once under normal and extended on the free group; rules, ridge and XGBoost on 246 features (234 of which vary) and on bge-m3 diff embeddings do not beat always using extended on unseen repositories (on the forward-in-time split the rules router is 0.0018 above, inside the noise; F1 0.0462 fixed against 0.0435 to 0.0450 learned; the oracle is 0.0702); no feature survives correction for the label "extended better" (246 features, 234 tested after 12 constant or empty ones were left out); 735 of 965 PRs with a high or medium gold finding found nothing under either arm.
- `data/hypotheses/HYP-REVIEW-CONFIG-SELECTION.yaml`: status `exploratory-evidence`, the new evaluation as `constrains`, and the validation text says what is next (a repeat study on the 240 PRs where a normal or extended run matched a high or medium gold finding: 231 with both arms measured, 9 with one).
- Review fixes (second pass): the recall denominators are labelled as different populations (1,231 and 1,220 PRs with gold of any severity per arm; 965 with high or medium gold and both arms); the embedding comparison entry is renamed `fixed_extended` and the embedding and replay arms are listed in `arms`; the 246 versus 234 features is explained (12 constant); the repeat-study population is 230 by the record's counts, with the 240-PR list marked as undefined; the 15k split row no longer cites MID-SPLIT-RULE.

## 2026-12-14 (Weekly research pass)

**Seven design changes adopted and four items rejected from the week's research** (branch `claude/project-thread-ouldi4`; research in [jburnhams/prompts#65](https://github.com/jburnhams/prompts/pull/65))

Asked: the scheduled weekly pass (tracked sources, new projects and posts, adopt or reject each design change in the same pass). Most of the week's material was five Anthropic posts of 2026-12-08 and 09 and the Workload Authorization Grant draft; each change has a §14a row in `spec/keel/decisions.md`.

- `spec/keel/tools-and-agents.md` §4e, `data/decisions/DEC-KEEL-ASYNC-RESULTS`, `data/evidence/SRC-ANTHROPIC-ASYNC-TOOLS`: a long call answers with a running result, its final result arrives later for the same call id, `harness/Wait` while a call runs; a late result is never an approval. Amends `DEC-KEEL-TASK-HANDLES`.
- `spec/keel/authority.md` §8, `contracts/schemas/tools.schema.json` (`ServerAuth` mode `workload`), `spec/keel/rules.md` R12, `spec/keel/check.py`, `DEC-KEEL-WORKLOAD-GRANT`, `SRC-WAG-DRAFT`: service calls use a per-call Workload Authorization Grant where the authorization server advertises the profile. Amends `DEC-KEEL-OBO`.
- `spec/keel/tools-and-agents.md` §4a, `contracts/schemas/common.schema.json` (`tool_hidden_text`), `DEC-KEEL-HIDDEN-TEXT`, `SRC-GOOSE-UNICODE-TAGS`: a tool snapshot with hidden characters is refused, not cleaned. Amends `DEC-KEEL-TOOL-SNAPSHOTS`.
- `spec/keel/tools-and-agents.md` §4g: a sub-agent reading the board sees evidence and verified posts, not other sub-agents' conclusions.
- `spec/system-prompts.md` §6: `<env>` states the run's turn budget, high-water mark, start time and deadline.
- `spec/system-prompts.md` §1, `spec/forge-on-keel/prompts/forge.implement.v2.md`, `registry.json`, `forge.implement.template.json` v2, `spec/keel/README.md`, `spec/eval.md` Suite 2: the implement workflow names outcomes and fixes order only for reproduce-first and Complete-last; `@1` stays registered until Suite 2 compares them.
- `spec/risk.md` §6, §11a: an approval carries to a new head with the same patch-ids, or after a `low`/`medium` follow-up inside the approved paths with no new floor driver and no blocking finding; `high` never carries.
- Rejected (one row): quotas or prices on shared downstream limits, caps or sunsets on memory rules, a 400k working window for 1M-context models, subdirectory hints in tool results (already §9 of `spec/context-files.md`).
- Review fixes (strata-agent on the PR): schema homes for the new settings (`ToolLimits.async_after_s`, `supports_async_results` on a deployment tier, `McpServer.hidden_text_allow`, `ToolSnapshot.auth_profiles`, `workload_declined_reason`), `harness/Wait` in `spec/keel/endings.md`, new publish rule R21 (workload auth against advertised profiles) with `contracts/examples/tracker.mcp-server.json`, approval carry scoped to the approver's threads and capped from the last approved head, and same-patch rebinds that never clear base drift.
- Checks: `npm run validate`, `npm test`, `npm run build` and `python3 -I spec/keel/check.py` pass.

## 2026-12-14 (Audit of the review evals against the records)

**Record the review evals that had no record, and say where their raw data is** (branch `claude/project-thread-v1174w`)

Asked by Jonathan: check every eval run for the review agent, from the strata-agent pull requests and the project threads, and make sure hypotheses and results are here and consistent. The audit found five results held only in a thread, a private log or an open pull request, one result recorded only as a limitation line, and two hypotheses still marked untested that had been run. Not touched: PR 50 (the resume eval, with its decision row), PR 49 (repository guide reruns) and PR 48 (extended stays two passes), which cover three more of the audited items and are open.

- `data/evaluations/EVAL-REVIEWBENCH-CONTRACT-LINE.yaml`, `data/hypotheses/HYP-REVIEW-CALLERS.yaml`, `spec/review.md` §4, `spec/system-prompts.md` §2 (`all` role), `spec/keel/decisions.md`: **new** eval (rounds 5 and 6): the changed-contract line cost 6.2 recall points (t -2.4) on 57 PRs and strata-agent reverted it on 2026-12-10, but the design only said so in a limitation of EVAL-REVIEWBENCH-READ-LESS and still carried the line in the single-stage prompt. The hypothesis moves to `exploratory-evidence`; the single-stage sentences are removed; a decision row reverses the single-stage half of the 2026-12-09 row and keeps the `bugs` finder's sentence, unmeasured. **Correction**: `spec/review.md` said the benefit "remains untested".
- `data/evaluations/EVAL-REVIEWBENCH-PROMPT-CONTENT.yaml`, `data/hypotheses/HYP-REVIEW-LANGUAGE-PROMPT.yaml`, `data/evidence/SRC-REVIEWBENCH-RESULTS-LOG.yaml`: **new** (round 7): three generic lines, language and file-kind blocks and ten principles mined from 645 CodeRabbit comments left recall within noise on 61 TypeScript and Python PRs. The language hypothesis moves to `exploratory-evidence`; `HYP-REVIEW-CONTENT-PROMPT` (selection by edited operation) is still untested. The private results log is pinned at checkout `568ebfc72287df61b3df2ad278d33b60c5062dde` (agent-eval/README.md, Round 7).
- `data/evaluations/EVAL-REVIEW-ONESHOT-CHEAP.yaml`, `data/evidence/SRC-DOCS-REVIEW-ONESHOT.yaml`, `data/hypotheses/HYP-REVIEW-SINGLE-STAGE.yaml`: **new**: the cheap, free and local one-shot reviewer eval of 2026-12-08, held only in the private docs repository. Hand-checked on 43 bugs, not the ReviewBench protocol; the local-model runs were pending in the note and are not recorded.
- `data/evaluations/EVAL-REVIEW-REPORT-COMPACTION.yaml`, `data/hypotheses/HYP-REVIEW-LONG-CONTEXT.yaml`, `data/evidence/SRC-STRATA-AGENT-PR-104.yaml`: **new**: history compaction and ReportFindings on 12 large PRs (strata-agent #104, still open): recall 0.21 to 0.23 in every arm; cost 1.13 times the plain review for ReportFindings and 1.6 to 2.5 times for the three compaction arms. The first version of the record had only the range from the pull request description; the per-arm table was added from `rd_replays` in the follow-up bullet below.
- `data/hypotheses/HYP-REVIEW-CONFIG-SELECTION.yaml`: a dated status in `validation`: replays and the router are in progress, and the router and hint results launched on 2026-12-13 were invalidated (the jobs lacked the database setting, so they saw no PR features) and are being rerun; no numbers recorded yet.
- `data/evaluations/EVAL-REVIEWBENCH-*.yaml` (read-less, free-group, passes, repo-guide, small-options, mid-split-rule, large-pr): `reproducibility` now says the judged run folders are in the strata-agent database (`bench_runs`, `bench_prs`, traces in `rd_runs`). On 2026-12-14 the missing ones were imported (repository guide arms and controls, free group, mid-split and the three large-PR variants, plus the five resume runs); nothing was replaced.
- `data/evaluations/EVAL-REVIEWBENCH-{PASSES,LARGE-PR,REPO-GUIDE,FREE-GROUP,MID-SPLIT-RULE}.yaml`: limitations record that the findings-only runs (no-cap, k1, k2, uncapped, prox) have scores but no traces in the database, and that the reviewer model on the imported rows was set by hand.
- Follow-ups from the audit (2026-12-14): `EVAL-REVIEW-REPORT-COMPACTION.yaml` now has the per-arm table read from `rd_replays` (five arms, 12 PRs, 344 gold: recall 0.209 to 0.230, precision 0.131 to 0.200, turns 53.5 to 97.8, cost 1.0 to 2.5 times the plain review); `EVAL-REVIEWBENCH-PROMPT-CONTENT.yaml` reconciles the round 7 counts (59 / 57 / 59 / 58 reviewed in the log and `rd_runs`; `bench_runs` counts 60 / 58 / 60 / 59 because it includes the one PR skipped by the size rule; the rest failed or never started, listed); `SRC-REVIEWBENCH-RESULTS-LOG.yaml` records the full commit hash and that the six earliest runs (baseline-001, its two small-judge folders, review-muse-ember, judge-muse-ember, judge-muse-spark) have no traces in `rd_runs`, and where their reviews survive.
- Still outside the database: the router outputs, embeddings and hint files; findings-only folders without traces (the no-cap, k1, k2 and prox runs); `h-part-15k-c10` (never judged); 82 replay rows that are in the database (`rd_replays`) but unscored or failed (a missing score, not a missing row). Still not recorded here: the hypotheses `HYP-REVIEW-FOCUSED-TEST` and `HYP-REVIEW-CONTENT-PROMPT` have no runs; the round 8 and 9 arms are in the existing records and PR 49.

## 2026-12-14 (resume eval data)

**Say where the resume evaluation's runs and scores are** (branch `claude/resume-eval-data`)
From the eval audit: the six resume runs (r-compact, r-full, r-resume, r-wide, r2-resume, r2-wide) are archived in the strata-agent database with traces, but their scores exist only in the judged folders of the scratch space (the PR counts are PRs attempted; the scored counts stay as the record states them). `data/evaluations/EVAL-REVIEWBENCH-RESUME.yaml`: the reproducibility note names the runs, their row counts and where each score lives.

## 2026-12-14 (Repository guide trial finished)

EVAL-REVIEWBENCH-REPO-GUIDE gains a repeat guide-less control (37.0 % recall against 40.7 %, so the spread between two guide-less runs is 6.5 points, with a different model mix (Ember 92 % against 79 % of turns), t 1.9) and a rerun of the deterministic index guide on Ember (41.2 %). Every guide result sits within or near that spread; the hypothesis stays at exploratory-evidence with no effect found.

## 2026-12-13 (Reviews carry on the earlier review)

**Record that a re-review resumes and carries the earlier review** (branch `resume-reviews`; strata-agent #105)

Asked by Jonathan: a PR updated while a review ran should not throw the review away (strata-reels#112); resume it with the new changes, interrupt a review in flight, one solution for updated, retriggered, retried and reopened PRs.

- `spec/review.md` §7d (new), §6b, §2a text; `spec/keel/decisions.md` §14a row; `data/decisions/DEC-KEEL-REVIEW-RESUME`, `data/hypotheses/HYP-REVIEW-RESUME`.
- `data/evaluations/EVAL-REVIEWBENCH-RESUME`: 10 PRs with a real earlier push (a fifth of the turns at the same recall) and 23 PRs for the scope of new findings (no difference; `delta` stays the default). Exploratory.
- The implementation pin in `design.yaml` is not moved here.

## 2026-12-13 (Coupling guide arm added)

EVAL-REVIEWBENCH-REPO-GUIDE gains the coupling guide: recall -9.2 points against the control (t -2.2, 56 PRs), answered by a different model mix (Ember 49 % of turns against 92 %), so the loss cannot be attributed to the guide. The third control and the index rerun were still not run.

## 2026-12-13 (Two passes or a split on mid-size PRs)

**Record the 18 000-character rule: built and measured, same recall as two passes** (branch `claude/mid-split-rule`)

Asked by Jonathan: build "two passes up to about 18 000 characters, a split above".

- `data/evaluations/EVAL-REVIEWBENCH-MID-SPLIT-RULE`: 57 PRs and 54 held-out PRs, recall +0.9 and +0.7 points over two passes (not significant), a quarter to a third more turns, precision +4.1 on the held-out set only.
- `HYP-REVIEW-REPEATED-DISCOVERY` evidence; `spec/review.md` §6b and the decision row in `spec/keel/decisions.md` §14a say the rule is built and not shown to help recall.

## 2026-12-13 (Repository review guides tried on ReviewBench)

Added EVAL-REVIEWBENCH-REPO-GUIDE: guides written from the pinned base tree (the repository's own documents, or conventions and risk questions written by the free group) did not raise recall on 57 PRs. The two guide-less controls on the free group differed by 24 recall points (paired over the 53 PRs both reviewed), and their model mix also differed (Ember 92 % against 36 % of turns); the cause was not isolated. HYP-REVIEW-REPO-GUIDE moves to exploratory-evidence; the coupling arm, an index rerun and a third control were not run.

## 2026-12-13 (Free model group, all 57 PRs)

**Complete the free-group evaluation**: the 18 PRs that failed on the data-policy refusal were re-run, so `EVAL-REVIEWBENCH-FREE-GROUP` now covers all 57 (recall 40.2 %, precision 91.1 %, about $0.012 a review against 41.6 %, 92.7 %, $0.026; paired recall -3.2, t -0.9). `HYP-REVIEW-SINGLE-STAGE` scope updated.

## 2026-12-12 (Review hypotheses run on ReviewBench)

**Record the runs of the review hypotheses, and what was adopted** (branch `claude/reviewbench-hypotheses`)

Asked by Jonathan: test the new hypotheses on ReviewBench with the review agent, start with large PRs, adopt what helps, recall before cost.

- `data/evaluations/EVAL-REVIEWBENCH-PASSES`, `-SMALL-OPTIONS`, `-LARGE-PR`, `-FREE-GROUP`: 57 PRs in six languages and 55 PRs over the size gate, one run per arm, paired by PR, the judge code unmodified. Muse Ember 1.1 was reviewer and judge for the first three; `-FREE-GROUP` used the free model group (a mix of models) as reviewer.
- Eleven `HYP-REVIEW-*` records move from `untested` to `exploratory-evidence` with their evidence; `HYP-REVIEW-CALLERS`, `-CONTENT-PROMPT`, `-LANGUAGE-PROMPT`, `-REPO-GUIDE`, `-CONFIG-SELECTION` and `-FOCUSED-TEST` stay untested.
- `content/findings/F-REVIEW-REPEATED-PASSES`, `F-REVIEW-LARGE-SPLIT`.
- `spec/keel/decisions.md` §14a: a row for the review profiles and the large-PR split, built in strata-agent (#85, main).
- Not run: the test-running tool (CI already runs the tests; sandboxed execution has no leaderboard evidence behind it). Open items: a switch from two passes to a split near 18 000 characters needs a larger sample; the ledger-recorded model mix of the free group is not broken down per model.

## 2026-12-11 (Catch-up with strata-agent's review work)

**Record the review features strata-agent built since 2026-12-06, and settle "completion gate"** (branch `claude/catch-up-strata-agent-review`)

Asked by Jonathan: look at what changed in agent-design and prompts and compare with strata-agent; yes to the record catch-up first, then large-pull-request review with no findings cap; settle the name by the taxonomy process.

- `data/implementation/FEAT-TRIGGERS.yaml`: note and code pin move to `ed9eafc` for the dispatcher (all-repository poll, drafts reviewed when ready, skip comments, mentions, follow-ups, status comment and Checks-tab run, retry on 500). `design.yaml` pin not moved: the other records were not re-read.
- `spec/keel/decisions.md` §14a: rows for the vocabulary reversal and for the built review profiles.
- Vocabulary: prose in `spec/`, `data/` and `content/` says "completion gate" again, as the `agents` glossary approved. `taxonomy.md` §5 and §11 record the reversal; `completion.checks` and the `HYP-COMPLETION-CHECKS` id are unchanged. The stored example prompt under `contracts/` keeps its wording.
- Review fixes 2026-12-14 (merge of main plus seven findings): the profiles row says partitioned review is benchmark-only and the v1 skip-only policy stands; the vocabulary pointer names its row; `endings.md`, `review.md` and the taxonomy's `check` row use "completion gate"; the taxonomy header names the `agents` glossary; `HYP-COMPLETION-CHECKS` compares "with vs without completion gates". The §14 summary line cubic flagged no longer exists in the text.

## 2026-12-11

**Record template continuations and spin-offs, built in strata-agent** (branch `claude/project-thread-pg4c8c`; strata-agent PR 82)

Asked by Jonathan: build template continuations so spin-off approvals can follow, and keep `bound_digest` on every UI reply (confirmed).

- `spec/keel/decisions.md` §14a: a row for the build, listing the adaptations (literal params, no `on.expr`, `report_hash` binding only, no channel on an approval, no `run_as: service`, `/api` routes, wrapper pipeline for standalone runs, depth rule) and what is not built.
- `contracts/schemas/run-spec.schema.json`: an approval continuation requires only `kind`; `channel` and `principal_set` are optional (found by review: the build answers approvals at the run page, so a publish-valid template could not otherwise use one).
- `spec/keel/outputs.md` §7d: says spin-off approvals are built; channel posting and more channel types are not.
- `data/implementation/FEAT-SINKS-CONTINUATIONS.yaml`: `not-started` becomes `prototype`, with the two modules; `FEAT-GATES.yaml` and `FEAT-PIPELINES.yaml` notes updated.
- `design.yaml`: the strata-agent pin moves to `464186a`.
## 2026-12-11 (Choosing a review configuration)

Suite 3 specifies a comparison of fixed, rules-based, regression and XGBoost selection across held-out repositories. It also specifies how to evaluate precomputed repository review guides against raw instructions and a deterministic evidence index.

## 2026-12-10

**Gate text catches up with the build (`claude/project-thread-pg4c8c`, follow-up to #37)**: the automated review of #37 found two stale passages that merged unchanged.

- `spec/keel/outputs.md` §7d: replaced "first gate slice is clarify only ... wait for later slices" with what is built and what is not (`spinoff_approval`, more channel types).
- `spec/formats.md` §5: the staged-bytes rule now says strata-agent hashes only `artifact://<sha256>` paths; other builds bind every staged path.

## 2026-12-10 (Gates built)

**Record the gate work built in strata-agent and the digest a UI approval sends** (branch `claude/project-thread-pg4c8c`; strata-agent PRs 66, 69, 71, 72, 77, 79, 80)

Asked by Jonathan: pick up the other gate slices and implement the design as fully as it can be. Built: channels, principal sets, approval bound to the bytes of staged files, approvals from a pipeline stage, and the one gate resource. Not built: spinoff approvals (no template continuations in strata-agent).

- `data/implementation/FEAT-GATES.yaml`: the note says what is built and what is open; code entries pinned at `7cd4d64`; the gaps named on 2026-12-09 are closed.
- `contracts/schemas/gate.schema.json`: `ReplyRequest.bound_digest`, required from the UI on every kind. `spec/formats.md` §5a rule 3 says why.
- `spec/keel/decisions.md` §14a: a row for the build's decisions, with the alternatives rejected and what would reverse the digest rule.
- `design.yaml`: the strata-agent pin moves to `7cd4d64`.
- Open question for Jonathan: should the design require `bound_digest` on every UI reply (as built), or find another way to bind a click to what it showed?

## 2026-12-10 (Large pull request evaluation)

Suite 3 adds comparisons for admission, partitioning, subagent roles, cross-group reconciliation and incomplete reviews. The [experiment design](spec/eval.md#massive-pull-requests) keeps skipped PRs in the score.

## 2026-12-10 (Review tooling and dynamic prompts)

Suite 3 adds nine untested hypotheses covering evidence tools (including base-file reads) and prompt selection. The paired protocol compares full-corpus high-severity grounded F1, reports cost per attempted PR, and measures tool–prompt interactions separately. Two quality-first arms spend additional calls on independent discovery and on recovering mistakenly rejected findings. The caller-context arm isolates the weighting and cutoff found in OhMyBug’s later public plugin [@SRC-OHMYBUG-CALLER-SELECTION].

## 2026-12-10 (Review validation)

Check runtime-dependent findings against the component’s supported versions [@SRC-REVENGINE-VERIFIER].

## 2026-12-10 (ReviewBench round 4)

**Record what the 57-PR ReviewBench rounds showed about reading** (branch `claude/reviewbench-round4`)
- `data/evaluations/EVAL-REVIEWBENCH-READ-LESS.yaml` (**new**), `content/findings/F-REVIEW-READ-LESS.md` (**new**): a reading paragraph with a definition tool, an outline tool and grep context cut turns 15.0 to 12.8 and cost 16 % at equal recall on 57 PRs in six languages; outline-first reads, delta reads, a 150-line window, a running findings list and a wider diff context did not help. Cites strata-agent `e0d0865` (PR 70).
- `data/hypotheses/HYP-REVIEW-SINGLE-STAGE.yaml`: links the new eval. The eval also records, as a limitation, that the later prompt line on main lowers recall by 6.2 points (paired t -2.4) while saving 3.4 turns and 17 % of the cost, and the precision change.

## 2026-12-09 (Approve gates implemented)

**Record that strata-agent builds the approve_action gate** (branch `claude/project-thread-pg4c8c`; strata-agent PR 69)

Asked by Jonathan: pick up the other gate slices. The second slice is built; spinoff approvals and channels are not, and the first needs template continuations that strata-agent lacks.

- `data/implementation/FEAT-GATES.yaml`: approve_action recorded as built, the `clarify.py` code entry moved to `2e64e27`, and three gaps against `formats.md` §5 named (staged file bytes not hashed, no approval from a pipeline stage, no principal check).

## 2026-12-09 (Clarify gate implemented)

**Record that strata-agent builds the clarify gate** (branch `claude/project-thread-pg4c8c`; strata-agent PR 66 and PR 67)

Asked by Jonathan: see what changed here and implement what strata-agent lacks. PR 66 builds the first clarify slice; PR 67 adds the changed-contract check to the review prompt (the benefit stays the untested [@HYP-REVIEW-CALLERS]).

- `data/implementation/FEAT-GATES.yaml`: clarify gate recorded as built, with a code entry at `4af7fda`; says the reply routes differ from the design's path and why. Action approvals, spinoffs, principal sets and channels stay open.
- `design.yaml` pin not moved: the other implementation records were not re-read at the new commit.

## 2026-12-09 (Changed contracts in review)

Forge checks a changed contract against its consumers using the existing finder. The design records a paired small-model test for recall and total tokens [@HYP-REVIEW-CALLERS].

## 2026-12-09 (ReviewBench evidence pin)

**Pin the ReviewBench evals to the merged strata-agent commit** (branch `claude/reviewbench-pin`): `EVAL-REVIEWBENCH-PROMPT-V3` and `EVAL-REVIEWBENCH-ROLLING-CACHE` cite `docs/progress.md` at `50fe1bb`, where PR 57 merged, instead of the PR branch commit `081e351`; the review of PR 29 noted that the branch commit would not survive a squash.

## 2026-12-09 (ReviewBench evidence)

**Record what ReviewBench runs showed about the cache and the review prompt** (branch `claude/reviewbench-evidence`; strata-agent PR 57 holds the log entry the records cite)

Asked by Jonathan: improve the review agent on ReviewBench (score, turns, request size, cache) and update agent-design where evaluation evidence extends or contradicts it.

- `spec/keel/decisions.md` §14a: row "Conversation-tail cache breakpoint". Extends the cache-collapse row: a still prefix did not make the cache work, because the gateway marked only system and tools (Haiku review runs read 4.5 % from cache; 82 % after marking the tail).
- `spec/eval.md`: the cache read ratio is also the check on the gateway.
- `data/`: **new** `EVAL-REVIEWBENCH-ROLLING-CACHE`, `EVAL-REVIEWBENCH-PROMPT-V3`, `HYP-REVIEW-SINGLE-STAGE`, `DEC-KEEL-ROLLING-CACHE`; `HYP-STABLE-PREFIX` and `FEAT-CACHE-COLLAPSE` link them.
- `content/findings/`: **new** `F-ROLLING-CACHE`, `F-REVIEW-SCOPE-TURNS`. The second says what the narrow "do not flag" policy of `spec/review.md` §4 costs on this benchmark (recall 24.5 % to 30.9 % when widened), not that the policy is wrong: the benchmark rewards low-severity findings.
- Pin: the evals cite strata-agent commit `081e351` (the PR 57 branch); move the pin to the merge commit once PR 57 merges.

## 2026-12-07 (second models)

**Decide second models that judge for Keel** (branch `claude/project-thread-e0zn1l`; implementation proposal in jburnhams/strata-agent, same branch)

Asked: strata-agent should be a full harness built from this design that supports many kinds of tools and judges; the first new task (redrawing a colour still as a clean SVG) needs a model, not a number, to decide whether a step improved the picture.

- `spec/keel/tools-and-agents.md` §4h (**new**): a second model that judges is a sub-agent with a rubric, a read-only grant, a different model from the author and a verdict report; pairwise, both orders when it decides a keep or revert, a disagreement is `unverified`, calibrated by `eval.md` measurement rule 3, and it never ends a run. No schema change.
- `spec/keel/decisions.md` §14a: one row, adopted with thin evidence and what would reverse it.
- `spec/future.md`: the "second model over completed work" entry says what moved; the stop-time grader and the trajectory judge stay.
- `spec/keel/README.md`: the file table names §4g and §4h.
- No `data/` record is altered.

## 2026-12-07 (weekly research)

**Weekly research pass: three design changes adopted, two items rejected** (branch `claude/project-thread-yfs9v2`; research in jburnhams/prompts, same branch)

Asked: the weekly pass over tracked sources and new work, deciding each design change in the same pass.

- `spec/review.md` §4b (**new**), `spec/context-files.md` §5 rule 4: a base conventions file's additions apply at every review stage; its subtractions apply once, at selection, from the root file only, and not at all if it was not fully read; rules say what to check, never what to run. `review.v1` gains `review_rules.subtractive`. From Claude Code 2.1.333–2.1.337's default-branch `REVIEW.md` instructions.
- `spec/eval.md` Suite 3: a match rule for grading findings against labelled defects (cause, never location; unsure is no match; hindsight stated; closest miss recorded) and a repeat-rate diagnostic. From Claude Code 2.1.337's review graders.
- `spec/keel/tools-and-agents.md` §4a: git run outside the sandbox forces `safe.bareRepository=explicit`, `GIT_NO_LAZY_FETCH`, `GIT_NO_REPLACE_OBJECTS` and the earlier hook and fsmonitor settings through the environment, skips submodules, and refuses config keys outside an allow list (`git_config_untrusted` in `contracts/schemas/common.schema.json`). Supersedes the deny-list wording of 2026-10-26. From Crush #4492.
- `spec/keel/decisions.md` §14a: four rows (three adopted, one rejecting OpenCode's reconnect-resend guard and Claude Code's nested `AGENTS.md` loading as already covered).
- No `data/` record is altered by these rows.

## 2026-12-06 (implementation status)

**Move FEAT-TRIGGERS and FEAT-WORKSPACE-BINDING to prototype** (branch `claude/project-thread-75abj1`)

strata-agent #34 (the GitHub review pipeline) merged at 6decf14, with strata-python #144 released as 0.5.5. Only the two features that pass moves are re-pinned; the other 17 stay at their older pins.

- `data/implementation/FEAT-TRIGGERS.yaml`, `FEAT-WORKSPACE-BINDING.yaml`: `implementation: prototype`, code pinned at 6decf14 (`review/dispatcher.py`, `review/tools.py`), linked to DEC-KEEL-GITHUB-REVIEW, verified 2026-12-06 by reading the code, with the tests passing in CI. Evidence level stays `untested`: the only evaluation is the exploratory 20-PR back-test in strata-agent `docs/review.md`.

## 2026-12-06

**Decide GitHub pull-request review for Keel** (branch `claude/project-thread-75abj1`)

Asked: review every GitHub pull request automatically with strata-agent, from the exact commit, with carefully chosen tools and diff format, and post from day one.

- `spec/keel/decisions.md` §14a: two rows, "GitHub pull-request review" (polling trigger, in-process client, exact-SHA checkout, confined reads plus `RunCheck`, `numbered` diff default with thin evidence and a back-test to decide, line-anchor completion gate) and "Posting policy for review" (post from day one, Jonathan).
- CodeRabbit review, fixed: `spec/review.md` (§2 says how removed lines and hunk headers render under `numbered`, and that a finding about a deleted or elided file is file-level and posts in the review body; §7a's interdiff uses the format §2 selects), `spec/keel/decisions.md` (same two points in the row), `spec/formats.md` (the envelope's `<diff>` and its prose now say `numbered` by default), `spec/medium.md` (batched delivery is adopted for GitHub; the condition applies to Bitbucket only).
- `data/decisions/DEC-KEEL-GITHUB-REVIEW.yaml` (**new**): the record, linked to FEAT-TRIGGERS and FEAT-WORKSPACE-BINDING.
- `spec/review.md` §2 (`numbered` default, `unified` option, supersedes the plain-unified-only rule) and §8 (the head-moved rule is the incremental `AddComment` path; a batch-review provider drops the review), and the row's anchor wording (context lines in a hunk are allowed), after CodeRabbit's three findings, and the two remaining "line-number injection is later work" entries in `review.md` (phasing table) and `medium.md` (escalation list).
- Not done: the `design.yaml` pin bump (after jburnhams/strata-agent#34 merges), and the back-test that settles `numbered` against `unified`.

## 2026-12-05

**Record bounded automatic stage retries**

- `design.yaml`, `FEAT-GATES`, `FEAT-MCP-CLIENT`, and `FEAT-PIPELINES` pin strata-agent at `e057f6f` (where strata-agent PR #33 merged; the earlier branch commits `3f630e9`, `1caeba4`, `214c88c`, and `b2d8ea8` were squashed on merge); `FEAT-BUDGET-LEDGER` and `FEAT-TOOL-SNAPSHOTS` pin `50ffb49`.
- The pipeline and MCP implementation records cover opt-in retry policy, attempt caps, and recovery of acknowledged tasks. Template defaults, budget multipliers, and API controls remain open.

**Record explicit pipeline task retry**

- The pipeline and MCP implementation records cover inherited task handles and expiry. Automatic retry policy and model-invoked FollowTask remain open.

**Record MCP task recovery**

- The MCP implementation record describes restart recovery and unknown outcomes. Pipeline retry inheritance and responders remain open.

**Record the vectorisation approval edge**

- The implementation records note the vectorisation approval prototype, per-run tool snapshots, and the shared budget ledger.
- The overview and limitations describe the new implementation boundaries.

## 2026-12-03

**Follow the glossary's rename to `agents` and audit the moved text against it** (branch `claude/project-thread-vtwsas`)

Asked: the taxonomies domain `prompts` is now `agents`; run it against this repository and make the changes.

- `glossary/prompts.json` → `glossary/agents.json`, re-synced at taxonomies `8ab676c` (the rename commit; definitions unchanged); `tools/sync-glossary.mjs`, `tools/build-data.mjs`, `site/src/components/bits.tsx` and the About page follow.
- `AGENTS.md` "Vocabulary": the `agents` glossary, with `lookup`, `changes` and the new `audit` command.
- Wording fixed by `term.py audit agents spec content` (the rename list `prompts` adopted on 2026-11-27, which text written since had missed): "final-turn nudge" → "final-turn steer" (`formats.md` §7, `keel/taxonomy.md`, `keel/decisions.md`, `keel/run-spec.md`, and the record `DEC-KEEL-CONTEXT-OVERFLOW`), "allowlist" → "allow list" (3), and "LLM judge" → "second model" in Forge's own prose (9). Left as written: quotes, headings (anchors), product names, the API's "system message" role, Codex's "hand-off required".

**Move the full design here from `prompts`**

Asked: move the agent design out of `jburnhams/prompts` into this repository, show parity, then remove it there.

- **New** `spec/`: all of `prompts/agent-design/` at d77fe5e (after prompts #58), same layout; Keel's schemas, examples and OpenAPI are the existing `contracts/` (not duplicated). Links between design files rewritten; links to research point at the private `prompts` repository. Provenance and the parity result in `spec/SOURCE.md`.
- `spec/keel/check.py` reads `contracts/`; CI runs it (`.github/workflows/pages.yml`).
- `spec/keel/decisions.md` §14a: **new** row "Design home"; "Name and layout" row notes where its folders now live.
- `AGENTS.md`: **new** section on `spec/`: the design-evolution rules (adopt or reject in the same pass, ask only on goals, best of breed, evidence decides, retire as well as add, fit the platform, proposal files as records) and the vocabulary rule, moved from `prompts/CLAUDE.md`. **New** `CLAUDE.md` importing it.
- `tools/validate.mjs`: the placeholder rule skips `spec/` (it discusses placeholder tokens as a subject); the exact strings `::ffff:10.0.0.1` (an SSRF example) and `invoke_agent.internal` (a span name) are exempt, nothing else. Every other safety rule scans `spec/`. The rules are now `safetyIssues()`, with a test that other mapped private addresses and internal hostnames still fail.
- `design.yaml`: the seven proposal sets are no longer "awaiting review" (all decided 2026-12-03).

## 2026-12-02 (third pass)

**Link to the taxonomies glossary instead of defining words** (same pass)

Asked: check what `jburnhams/taxonomies` defines for agents and prompts and whether to link to it.

- **New** `glossary/prompts.json` and `tools/sync-glossary.mjs`: the definitions of 32 terms the site uses, copied from the prompts glossary at a pinned commit (aba9264). `build-data` passes them to the site.
- `site/src/components/bits.tsx` **new** `Term`: a word linked to its glossary entry, definition as tooltip. Used on Overview, Landscape and MCP; About gets a Vocabulary section listing every term and the words the glossary does not define.
- **Renamed** the Landscape axes, because the glossary lists "scaffold" as an alias of harness: operating mode became attendance, scaffold became harness richness (fields `attendance` and `richness` in `data/landscape/` and its schema). Loop labels "Tool belt" and "hash-bound" became "Tool surface" and "content-bound approval".
- Not in the glossary: attendance, harness richness, elicitation, task handle, responder, idempotent tool (listed on About; term requests not yet filed).

**Older pages: show the substance, not a description of it**

Asked: improve all existing pages, with less vague text (ux-research's slop taxonomy: show, don't tell; precise, not vague).

- `data/evaluations/*.yaml` and `schemas/evaluation.schema.json`: **new** optional `headline`, one line with the recorded numbers for each of the ten evaluations; shown as "What it found" on the Evaluations page, whose lead was corrected (four evaluations come from the table-format benchmark, not the progress log).
- `site/src/pages/Decisions.tsx`: new "Chose" column (first sentence of what was chosen).
- `site/src/pages/Implementation.tsx`: new feature map by architecture group (dashed where not in code); dropped the all-identical "Checked" column.
- `site/src/pages/Findings.tsx`: each card leads with the result's first paragraph and its numbers.
- `site/src/pages/Overview.tsx`: the opening names the four failure modes instead of a general claim.
- `content/limitations.md`: **correction**: the evaluation count and description said six; there are ten (six harness trials, four table-format).

## 2026-12-02 (second pass)

**Make the site concrete: loop, landscape, MCP and tool-result pages**

Asked: less boring, show the survey of harnesses, a real agent loop, MCP in depth with measurements; later, less vague text, with concrete examples (ux-research's slop taxonomy).

- **New** pages `Landscape` (21 harnesses on operating mode by scaffold, aim cell, radar of design/code/evaluation share per component group, computed from the records), `MCP` (stateless, elicitation, tasks as before/after call sequences, with what Keel does and what is in code), `Tool results` (12 renderings costed, null literal, escaping, 9-format accuracy, counting questions; example renderings built from made-up rows).
- **New** `site/src/components/` `AgentLoop`, `Quadrant`, `Radar`, `Sequence`; Architecture now leads with the loop (data in `data/components/CMP-LOOP.yaml`), Overview rewritten around one run, the loop and a compared/chose table.
- **New** records: 4 evaluations (`EVAL-FMT-*`), 2 hypotheses, 4 decisions (`DEC-KEEL-RESULT-RENDERING`, `-ELICITATION`, `-RESPONDER-REISSUE`, `-TASK-HANDLES`), 4 sources, 21 harness records (`data/landscape/`); `evals/formats/` scripts and results copied from the research repository (not re-run here).
- Schemas for `harness` and `loop`; validator checks for them. Harness placement is qualitative and labelled so.
- Follow-up evals filed as strata-models #221, #222, #223; component proposals as strata-react #465 to #469.

## 2026-12-02

**Keel flagship site (first draft)**

- **New** `design.yaml`, `content/`, `data/` (19 decisions, 23 features, 6 evaluations, 7 hypotheses, 10 sources, 12 components, requirements, risks), `contracts/` (Keel schemas, OpenAPI, examples with placeholder hosts), `schemas/`, `tools/` (validator and tests, data build), `site/` (strata-react, hash routes), CI and Pages workflows.
- Decisions were extracted from the Keel decision log; evaluation numbers from the strata-agent progress log at a pinned revision; implementation status from reading strata-agent source.
- Found while extracting: the engine's run states and MCP protocol revision differ from the design (recorded as such).
