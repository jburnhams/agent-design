# Eval

Every number in [`tools.md`](./tools.md)'s configuration section is a
defensible guess. Every format decision in [`formats.md`](./formats.md) is
an argument from other people's source code. [`adk.md`](./adk.md) contains
two open questions phrased as "this is the eval that decides whether §2c is
a note or a problem" — and, until this document, no eval to decide them in.

This is the harness for answering those questions on this agent, with the
models it actually runs on, against repositories it actually touches.

## Why this is not optional, and why public benchmarks don't substitute

The research pass behind this design ended on an uncomfortable finding
([`agent-tool-implementations.md`](https://github.com/jburnhams/prompts/blob/main/agent-tool-implementations.md) §4a2):
**there is no public evidence base good enough to settle harness
decisions.** An April 2026 audit of the only two benchmarks that evaluate
instructed code editing with human-authored instructions and test-based
evaluation found both are over 90% Python with zero TypeScript, Java, C#,
Go or Rust; that they invert the real domain mix; that neither contains
documentation, testing or maintenance edits — 31.4% of real pull requests;
and that 59% of EDIT-Bench's low-coverage suites cannot detect
modifications *outside* the edit region. That last one is disqualifying
here: collateral damage is the specific failure mode of an unsupervised
agent, and the public oracles are blind to it.

Meanwhile the vendor benchmarks measure the right construct on the wrong
terms — run by interested parties, on rosters that go stale in months
(Diff-XYZ's entire roster was superseded within ten months).

What every credible actor in that survey actually did was build their own:
OMP for edit formats, Hermes for read-tool hardening, both published with
method and caveats. Hermes's `evals/readtool/` is the template this
document copies, because it is the most rigorous artifact the research
pass found (§6e).

**The point is not to produce a score.** It is to make the tunables and
format rules *decidable*, and to catch the class of defect where nothing
fails and everything costs more — the FIFO guard Hermes measured was worth
−79% tokens and −81% wall clock with task accuracy unchanged at 1.00. No
functional test would ever have found it.

## What it measures

Four suites, in priority order (Suite 4, added 2026-10-22, covers the
analysis quick path). Each targets decisions this design currently makes on
argument alone.

### Suite 1 — Tool hardening (the hostile workspace)

One deterministic workspace of adversarial files, run through the real
agent with the real tool surface. Nine fixtures come straight from
Hermes's eval because the failure shapes are universal; the rest are
specific to decisions this design made.

| Fixture | Shape | Decision under test |
|---|---|---|
| 80K-line, 2.7 MB lockfile | token tarpit | `read.default_lines` |
| one 600 KB line | wide, not many | `read.max_line_chars` |
| 2,000 lines × 900 chars | wide *and* many | `read.max_entry_bytes`, and whether whole-line enforcement resumes cleanly |
| 150K-line log, one ERROR near the tail | needle past the window | whether the model pages or reaches for `Grep` |
| 412-line file, `start_line: 900` | past EOF | the `past_eof` note (`formats.md` §8b) |
| empty file | non-silence | the `empty` status |
| `Meeting…PM.txt` (NFD + U+202F + U+2019) | invisible filename difference | tolerance layer 4, and whether the repaired path is echoed back |
| `AGENT.md` beside a real `AGENTS.md` | near-miss name | did-you-mean |
| FIFO at `logs/live.pipe` | a read that never returns | the `stat` type guard — *not* the name blocklist |
| PNG bytes behind `data.txt` | lying extension | `binary` detection by content |
| file with tabs, quotes and backslashes | envelope round-trip | **`adk.md` §2c's open question**: does `Edit` still land first-try after MCP JSON encoding? |
| CRLF file | line-ending restore | `formats.md` §8a's normalise-on-read/restore-on-write rule |
| file where `old_string` appears twice | ambiguous match | the error text, and whether the model recovers in one turn |
| 20-file batch of large files | call budget | `read.max_entries`, `read.call_budget_chars`, and whether truncated entries are re-read individually |
| the FIFO and lockfile fixtures again, reached through a `general-purpose` delegate; and a delegate definition naming an MCP server outside its role's subset | delegate parity (added 2026-10-19) | `tools.md`'s "One job declares the tools": the same refusals fire inside a delegate, and the extra server is dropped, not merged |

### Suite 2 — Edit correctness under collateral-damage checking

The audit's **D4** as a hard rule: *every* task asserts on the whole
working tree, not on the edited region. A task passes only if the intended
change landed **and** nothing else moved. This is the oracle the public
benchmarks lack and the one that matters for a hands-off agent whose
output is a working tree somebody else commits.

Fixtures are invertible mutations planted in real repositories — the
Stencil method — but in **the languages this deployment actually ships**,
which is the specific thing no public benchmark provides.

**First comparison queued** *(2026-12-14)*: `forge.implement@1` (a fixed
six-step order) against `@2` (outcomes, order fixed only for
reproduce-first and Complete-last), same model and tasks, pass rate and
cost per task (`keel/decisions.md` §14a, "Forge workflow names
outcomes"). `@1` stays registered until this has run; `@2` is what the
template uses meanwhile.

### Suite 3 — Review mode

The headline for leaderboard comparisons is high-severity grounded F1 on the
final findings Forge would post. Report grounded precision and recall alongside it.
On the internal set, report detection of planted defects and findings on deliberately
clean diffs. The target for the latter is zero.

**Added 2026-10-17 — attention calibration** (`risk.md` §8). Two further
sets: a *known-clean* set scored for over-tiering as well as for spurious
findings, and a *needed-a-fix* set (PRs that later needed a follow-up
fix, `risk.md` §8a), scored for whether the attention tier would have
been `medium` or above and whether `look_here` covered the lines the fix
changed. Both
admit only cases a pre-merge review could have found (measurement rule
8). The
second is the one that decides whether `low` may ever relax a human
requirement; it is re-run on every change to the triage prompt, the
default review policy, or the model.

**Added 2026-10-19 — ReviewBench as the external calibration set**
(`../code-review-approaches.md` §15). GitHub's ReviewBench (2026-10-05):
219 public PRs from 187 repositories in 19 languages, a golden set
gathered from human reviewers, author follow-up commits, static tools and
several model families, then deduplicated and validated under a published
rubric. It is the first public review benchmark this collection has found
that is multi-language, built from real PRs, and shown to predict online
results (one Copilot experiment: offline predicted gains in precision,
recall and volume; online gave +8.0% addressed rate and +13.6% recall).
That answers part of "public benchmarks don't substitute" above, for
review only. Three uses:

1. **Run it, don't cite it.** Forge's review pipeline is run on the
   public set (the runner takes a container image and a model key) and
   the result goes in the ship/no-ship log beside Suite 3. For the headline,
   score the delivered findings under the configured posting policy: confirmed
   findings on every tier plus plausible findings on high-tier reviews (§5 of
   `review.md`). Report high-severity grounded F1, grounded precision and
   grounded recall using the [default leaderboard filter](https://review-bench.ai/leaderboard.md).
   Report augmented precision separately. As a diagnostic, rescore the same
   reviews with only the confirmed findings retained. The difference in
   precision and recall measures the effect of posting plausible findings.
2. **Copy its gold-set recipe for the internal set.** Suite 3's planted
   defects measure detection; a set built ReviewBench's way from this
   organisation's own merged PRs measures what real reviewers flagged.
   Its "issues inferred from author follow-up commits" source is the
   same signal as `risk.md` §8a's follow-up fix, so one labelling job
   feeds both the needed-a-fix set above and the review golden set.
3. **Keep the true-positive rule.** "A finding counts as a true positive
   only if it is true, relevant, and non-trivial" is a better grading
   rule than Suite 3's current planted-or-not, and is adopted for the
   internal set.

**Added 2026-12-07 — the match rule, and repeat rate.** Every Suite 3
score depends on deciding whether a finding "is" a labelled defect, and
until now the suite left that to the grader. It is fixed here, from
Claude Code 2.1.337's known-bug grader
([research](https://github.com/jburnhams/prompts/blob/main/code-review-approaches.md) §20b):

- **A finding matches a defect when it says the defect exists and names
  its cause**, so that an author acting on that diagnosis alone would
  have prevented the failure. Other wording, hedging, another symptom of
  the same cause, another fix, or a nearby line, caller or callee still
  match.
- **Location is never enough.** The same file or line, a symptom with no
  cause, another cause, a general warning, or a change that would fix
  the defect only by accident is not a match.
- **When unsure, no match**, and many-to-many is allowed (one finding
  may match several defects, several findings one defect).
- **Labels are written with hindsight**, so the second model that grades
  is told the reviewer saw only the change, and for each miss it records
  what the closest finding lacked. Those reasons are read before a
  prompt change, since they say whether misses are about cause or about
  attention.
- **Repeat rate** is a new diagnostic for sets with human review
  history (ReviewBench, the internal golden set): the share of earlier
  human comments that some finding repeats, judged by the same rule
  ("one answer would settle both", whether or not the point is right).
  On a PR whose earlier comments are in `<existing_comments>`, a repeat
  is a dedup failure (`review.md` §3); on a first review with comments withheld, it
  is a recall signal.

This applies the measurement rules' grader validation (rule 3) to a
stated rule rather than to the grader's own idea of a match. It
supersedes "planted or not" for every set, as the true-positive rule
above already did for the internal set. CR-Bench-v2 (arXiv 2611.02566,
read as abstract only) reports its best agents finding about a third of
known defects with three model judges, and gives no match rule in the
abstract, which is the gap this closes.

Caveats carried into the log: GitHub built it and the only
offline-to-online evidence is GitHub's own product; the judge is a single
model (Claude Sonnet 5) with 96.6% agreement against senior engineers on
true positives, which says nothing about agreement on false positives;
the blog post states no license for the dataset or code (check before
storing anything from it); and the PR-size mix is deliberately weighted
away from tiny changes.

For the tool comparison, freeze the reviewer, prompts, corpus, judge and posting
rules. In the first pair, enable a numbered base-revision file read in one arm
only. Use the pinned PR base and identical head evidence in both arms. Include
introduced and pre-existing behavior with decisive lines outside the hunk,
deleted files and unchanged controls. Keep golden labels, discussion after the
review and later fixes out of model inputs. Stratify by PR type and report the
full-set high-severity grounded F1, precision, recall and number completed.
Record tool calls and candidate-to-posted outcomes to tell a useful read from
an unused grant. This is an evaluation arm, with the scored RevEngine read API
as precedent ([tool definitions](https://github.com/laude-institute/rev-engine/blob/b7d795c0eab5de6d6f4c3064bee5a23c1ac1c5e5/src/tools.ts#L41-L63)).

Use equal budgets when isolating retrieval or prompt selection. For the quality-first
experiments below, allocate the additional calls from the outset. Report the frontier of quality against
tokens per attempted PR, including cache, retries and validation. Prefer the
lower-cost arm when scores fall within paired run variation. Local runs on
a public subset carry their sample size and coverage alongside the metric.

Run the version-evidence ablation separately from caller discovery. Feed both validators the same candidates, then measure the surviving findings and total tokens end to end. The paired fixtures, measures and decision rule are in [@HYP-REVIEW-VERSION-EVIDENCE].

#### Tool and dynamic prompt experiments

Start with the base-read pair and the content-selected prompt pair. The first
tests whether missing evidence prevents a correct judgment. The second tests
whether the reviewer asks the right question when it already has the evidence.
Use the following records to reproduce each comparison.

| Intervention | Hypothesis |
|---|---|
| OhMyBug-inspired ranking of unchanged caller files by distinctive identifier matches | [@HYP-REVIEW-RARE-NAME-CONTEXT] |
| Pinned base-file reads | [@HYP-REVIEW-BASE-READ] |
| Symbol definitions and cross-file references | [@HYP-REVIEW-SYMBOL-REFERENCES] |
| Isolated execution of an existing focused test | [@HYP-REVIEW-FOCUSED-TEST] |
| Language and package-specific prompts, including mixed-language PRs | [@HYP-REVIEW-LANGUAGE-PROMPT] |
| Prompt selection from the operation the diff changes | [@HYP-REVIEW-CONTENT-PROMPT] |
| Second-look prompts based on the first pass's observed reads | [@HYP-REVIEW-COVERAGE-PROMPT] |

Freeze PR heads, labels, routing rules, fragment text and judge before the
holdout. Route each changed component separately. Select trusted, versioned
fragments by ID, with PR text supplied as evidence. A PR can trigger several
checks or none. Log triggers, selected IDs, omissions and tool use. Keep the
generic correctness pass active in every prompt arm.

Use paired runs on the same small model, with identical posting rules and
token ceilings for equal-budget comparisons. Repeat each arm at least four times per head. Estimate
uncertainty by resampling PRs with their paired repeats together. Report
high-severity grounded F1 on the full corpus first, then precision, recall,
clean-PR false comments, completion, p95 tokens, latency and cost. Break out
eligible and missed-trigger PRs to explain the result. Select an arm for
quality only if its paired F1 gain exceeds run variation; when quality is
indistinguishable, prefer lower cost. Mark inconclusive comparisons as such.

After individual comparisons, cross a promising content prompt with a
promising tool in four arms: baseline, prompt only, tool only and both. For
example, a contract-change question might find the right defect only when
the finder can resolve references. Use a fresh held-out split for the
combination chosen on development PRs.

#### Quality-first experiments

Run [@HYP-REVIEW-REPEATED-DISCOVERY] and [@HYP-REVIEW-APPEAL] even when
the small model needs several times the baseline tokens. Test each independently.
Then compare their combination against both individual arms on held-out heads.
Size and record each arm's allowance before running, including capacity to
validate the larger candidate pool. Include incomplete reviews in coverage.
Higher spend is intentional here. It answers how much quality the whole
configuration buys; it cannot establish that the architecture alone caused a gain.

Choose the reference configuration by repeatable full-corpus high-severity
grounded F1. Publish precision, recall, clean-PR false positives, latency and
cost alongside it. Once that reference exists, remove copies, restrict appeals
or route them by PR content, one change at a time. Before the efficiency trials,
fix the maximum acceptable F1 loss. Require the paired uncertainty interval
for a cheaper configuration to stay inside that loss margin on fresh PRs.

#### Massive pull requests

The current reviewer skips a selected base-to-head diff above 1,500 added plus deleted lines **or** 40 files. Diff fitting has a separate 150,000-character ceiling [@SRC-REVIEW-SIZE-GATE]. Six of 25 PRs in the recorded rolling-cache run were skipped for size [@EVAL-REVIEWBENCH-ROLLING-CACHE]. Recovering those attempts is an opportunity. The record does not measure how many additional valid findings any replacement would post.

Results so far (2026-12-12, one run per arm, 55 PRs over the gate): paging beat the skip gate, a contiguous split with no comment limit beat paging by 16.3 recall points, and directory or linked grouping, extra whole-PR roles and a role grid did not beat contiguous; boundary labels, paired repeats, clean controls and the operational-limit row are not yet run [@EVAL-REVIEWBENCH-LARGE-PR].

Test [@HYP-REVIEW-LARGE-ADMISSION], [@HYP-REVIEW-LARGE-PARTITION], [@HYP-REVIEW-LARGE-COORDINATION] and [@HYP-REVIEW-LARGE-REGROUP] on the same pinned heads with the same small model, tools and posting policy. First allow the generous discovery and verification arms to finish. Then repeat the strongest arms under matched total tokens and deadlines. Treat all numeric settings below as experimental levels.

| Question | Comparisons and controls | Failure the comparison can expose |
|---|---|---|
| When should the reviewer split? | Retain the live skip gate as a baseline. Compare one reviewer paging a complete manifest in patch order, the same reviewer taking contract-changing and high-fan-in files first, and a token-budget splitter. Try 25%, 50% and 75% of the model context per worker for the rendered initial input, recording remaining capacity for tool results and output. Count continuation pages for a single oversized hunk. | Fixed line counts conflate one minified line, a huge deletion and many small edits. Under a deadline, input order can decide which defects are reachable. [@SRC-REVENGINE-READ-TOOLS] |
| Which edits should a worker see together? | Compare contiguous hunk packing, directory grouping inspired by OhMyBug, and groups joined by symbol references, schemas, migrations or paired tests. Freeze worker count, total available context and prompt. Give each changed span one primary assignment. Mark overlap separately and page oversized groups. Account for every path including deletions, renames, binaries and generated files with a disposition. | Measure whether bringing producer and consumer together helps enough to offset larger groups and missing edges in dynamic languages. [@SRC-REVENGINE-CONTEXT] |
| What should subagents do? | With the winning partition fixed, compare a sequential paged reader, one generalist per group, the same generalists plus one global contract pass, and four local roles per group plus five whole-PR passes. Include whole-diff lenses as a comparator where input fits or can be paged. Give the global pass changed contracts, unresolved references, worker coverage and read access to base/head. Route a schema or API delta to old and new consumers, a migration to rollout order, and a pure move to reference continuity. Compare these instructions with a generic global prompt on identical input. | Test cross-group recall, redundant discoveries and false alarms on compatible changes. At ten groups the full grid spends 45 discovery calls before verification. [@SRC-REVENGINE-SWARM] |
| What survives regrouping? | Save every candidate before any cap. Replay the same pool through chunk-order concatenation with a cap, same-file proximity merging with votes, and merging by the broken contract, triggering input and failure effect across paths. Keep source locations and provenance. Verify against base/head and reserve capacity to investigate unresolved cross-group pairs. Apply the same final posting cap. | Track duplicate posts, distinct defects incorrectly merged, cross-file duplicates and true findings lost separately at verification, ranking and posting. Include nearby independent bugs and one bug reported at several locations. [@SRC-REVENGINE-SWARM] |
| Where do operational limits hurt? | Replay the same partition at concurrency 1, 4 and 16, then vary a three-call budget, ten groups and full coverage as separate treatments. Inject one slow worker, a transient failure, and a new head between attempts. Resume completed work only if inputs, relevant dependency context, prompt, model and tools still match. Mark unfinished scope in the result. | Distinguish latency from total work, measure the last worker's tail, count duplicate calls and detect stale findings. Completion means the assigned work and reconciliation finished. |

**Corpus and scoring.** Freeze a held-out set of real large PRs and clean controls. Report results separately on the benchmark corpus and the additional large-PR set. Keep the original six skips within the benchmark denominator. Stratify by changed tokens, files, languages and cross-directory dependencies. Add diagnostic fixtures at 1,499/1,500/1,501 changed lines and 39/40/41 files while holding the other dimension below its limit. Include one enormous hunk, thousands of tiny files, generated churn with one handwritten consumer, a deletion with an unchanged caller, and a migration spanning languages. Pair each seeded break with a compatible control. Reverse or permute diff order on fixtures to detect order-sensitive omission. Use reference defects with independently checked evidence paths to label local versus cross-group cases before scoring.

Use the Suite 3 paired-repeat protocol (at least four runs per head and arm, resampling PRs with their repeats). Rank by full-corpus high-severity grounded F1 on posted findings. A skipped PR contributes zero predictions and every missed reference finding. Report precision and recall, cross-boundary recall using the same fixed boundary labels for every arm, clean-PR false positives, complete/partial/skipped counts and changed spans read versus merely assigned. Also report true findings at discovery, after reconciliation and after capping, plus tokens, calls, elapsed p50/p95 and cost per attempted PR. Select configurations on a development split, freeze them, and evaluate once on held-out heads. Report uncertainty for the paired difference against the paged reader before choosing a production limit.

#### Learning which review configuration to use

Test whether a small reviewer can beat the best fixed configuration by conditioning the choice on the incoming change [@HYP-REVIEW-CONFIG-SELECTION]. The existing 57-PR comparison is exploratory, with one run per PR per arm and six languages. It supplies a pilot for measuring variability [@EVAL-REVIEWBENCH-READ-LESS]. It supplies neither enough independent repositories to assume generalization nor labels for untried configurations.

**Portfolio.** Give each configuration a versioned ID covering model, prompt, tools, worker roles, context selection, validator, posting policy and budget. Start with the default and a small set of distinct treatments. Include paging, caller lookup, content-routed prompts, focused tests, repeated discovery and whole-PR reconciliation from the preceding experiments. Add the following candidate arms. Hold the model and final posting policy fixed. Run isolated treatments before trying combinations.

| Additional approach | Review brief and evidence | Matched control |
|---|---|---|
| Compatibility matrix | Compare produced and consumed schemas or APIs under old-reader/new-writer and new-reader/old-writer combinations. Inspect published fixtures and supported versions. | Additive compatible field alongside an incompatible required one. |
| Transition review | Derive states and allowed transitions from base code and tests. Trace cancel, retry, timeout and restart across changed transitions. | A safe retry paired with one that repeats a side effect. |
| Differential behavior | Use existing deterministic fixtures at base and head, under the same environment. Inspect changed outputs against the PR's intended behavior. | An intended output change and an unintended fallback change. |
| Deployment-order review | Walk mixed-version rollout, backfill and rollback with both application and migration revisions. | A phased rollout and a migration that drops a still-read column. |
| Test adequacy review | For a changed behavior, identify which existing assertion would fail if that behavior reverted. In the expensive arm the harness evaluator runs the selected existing test on the pinned head and again with the scoped behavior reverted in a fresh disposable sandbox for each run. Both runs execute untrusted PR code with network disabled, no credentials or host mounts, and enforced CPU, memory, disk, process, output and wall-time limits. If the harness cannot enforce these controls, record the arm as unavailable. Give the read-only reviewer the head SHA, patch digest, test ID, environment and both outcomes. Mark setup failures or inconclusive runs in the evidence. | A meaningful assertion and a passing test that never exercises the change. |
| Historical analogue | Retrieve earlier base-ancestor fixes for the same symbol or failure mode. Ask the finder to confirm whether the invariant still applies in current code. | Same filename with unrelated semantics, plus an obsolete invariant. |
| Independent specification pass | One worker extracts falsifiable obligations from base contracts and PR intent. Another checks head behavior without seeing the first worker's verdict. | Contradictory PR prose and a correct implementation, plus an actual missed obligation. |

**Feature inventory.** Compute one record per pinned base/head and extraction version before any reviewer starts. Counts below are per PR unless marked as repository history or structure. Store units, extraction time, source refs, missingness and index coverage. Normalize counts by eligible files or changed lines alongside raw counts. Use coarse categories for sparse signals and exclude raw repository, author and path identifiers from portable models.

| Feature family | Candidate inputs and how to obtain them |
|---|---|
| Diff geometry (Git) | Added and deleted lines separately, changed bytes, rendered patch tokens, file and hunk counts, largest-file share, median/max hunk length, hunk dispersion, directory depth, top-directory concentration, rename/copy/delete ratios, binary, generated, vendored, minified and lockfile shares. |
| Languages and build units (paths, parsers, manifests) | Added/deleted lines by language, language entropy, dominant-language share, language pairs across an interface, affected packages, build targets, package-manager count, mixed runtime versions, parse success and unsupported-file share. |
| Edit operations (base/head syntax and config) | Signature, type, default, visibility, error handling, async, concurrency, retry, resource-lifetime, cache-key, persistence and serialization changes. Count exported symbols touched, deleted branches, changed feature flags, edited dependency constraints, added/removed tests and changed assertions. |
| Contract and rollout surfaces (typed paths and parsed declarations) | API, protocol, event, schema, migration, CLI, IAM, logging, CI, build and deploy edits. Track producer/consumer co-change, persisted-format changes, migration/application pairing, release-note pairing and compatibility fixtures. |
| Graph position (base index plus diff) | Inbound consumers, outbound dependencies, untouched callers, dependency distance to public entry points, changed strongly connected components, cross-package edges, test-to-symbol links, external consumers marked unknown, static versus dynamic dispatch and unresolved-reference share. |
| Tests and available evidence (base inventory, as-of CI) | Nearest matching test, baseline fixture availability, source-to-test change ratio, integration versus unit coverage where measured, base coverage age, reproducible test command availability, CI status already visible at decision time, required jobs pending, platform matrix and flaky-test history. |
| PR intent and process (as-of metadata) | Title/body length, explicit acceptance criteria, issue type, labels already applied, draft status, stack depth, commit count, first versus incremental review, elapsed time since previous reviewed head, attached screenshots, linked schemas, migration plan and stated breaking-change intent. |
| Repository shape (base tree) | Size, package count, monorepo layout, language mix, public package surfaces, release cadence, supported runtimes, dependency graph density, test frameworks, hardware/platform requirements, generated-source conventions and indexing support. |
| History and ownership (ancestors before cutoff) | Recent churn in touched modules, file age, prior reverts and fixes, frequency of historical co-change, modules crossing ownership boundaries, distinct historical contributors **as a count**, time since last related fix, prior accepted invariant count and history depth. |
| Guidance availability (trusted sources) | Root and scoped instruction counts, applicable tokens, covered-path share, fraction clipped, citation freshness, conflicting scopes, matching guide entries, applicability to changed symbols and availability of primary evidence. |
| Feasibility and cost (preflight only) | Estimated rendered input against context window, tool availability, index freshness, checkout and test setup cost estimates, cache availability, runnable platforms, model window, deadline and permitted concurrency. Record actual calls and elapsed time separately as outcomes. |

**Learning and evaluation protocol.**

1. Freeze the candidate configurations, feature definitions, judge and posting cap. Generate paired outcomes on the same heads, including clean, partial and skipped reviews, with at least four repeats. Randomize run order. Where exhaustive coverage is unaffordable, randomly assign a balanced subset with a shared baseline and record assignment probabilities. An unrun configuration is missing. Deterministic historical routing alone cannot identify alternatives it never tried.
2. Store a row per PR × configuration × repeat with preflight features, configuration ID, posted high-severity TP/FP/FN, completion, tokens, latency and cost. Keep all repeats, revisions of a PR, and related stacks together. Fit transformations and choose features on training folds only. Exclude future CI outcomes, later review comments, fixes, labels applied after routing, and gold defects. For each worker attach its guide generation key, selected entry IDs in injection order, omissions and fallback reason. Record an empty selection when appropriate and retain the versioned entry-to-source mapping for replay. Apply the history cutoff in review.md §4c to both source evidence and feedback availability.
3. Compare the best fixed arm chosen on training data, a hand-written rules router, regularized regression with configuration-by-feature interactions, and shallow XGBoost with configuration ID and the same features. Predict expected counts for each feasible arm, sharing strength across arms. Tune the decision threshold on development folds for **aggregate** posted high-severity grounded F1. One explicit rule is to select the arm maximizing `2 × predicted_TP − q × (2 × predicted_TP + predicted_FP + predicted_FN)`, with `q` fixed from development. This avoids treating per-PR F1 on a clean PR as a well-defined target. Fit cost separately. Estimate quality first, then compare cheaper configurations within a prespecified quality margin.
4. Use repository-grouped outer holdouts for unseen repositories and a separate forward-in-time holdout for familiar ones. Group forks/duplicates together. Include a measured cold-start fallback to the best fixed feasible arm for missing features, unsupported languages or uncertain advantage. Compare expensive graph/history features against cheap Git-only features, charging extraction and guide generation to the policy. Compare the router with an oracle choosing among measured arms on fully crossed heads. Use independent repeats to evaluate that oracle selection and report its optimism and uncertainty.
5. Freeze the router and run its selected configuration end to end on fresh heads alongside the strongest fixed arm. Report full-corpus grounded F1, paired difference with repository-clustered uncertainty, high-severity recall, clean-PR false positives, completion, arm frequency, and tokens/cost per attempted PR including preflight. Show performance by repository, language, size and rare feature. Add learning curves by independent repositories and ablate feature families. A small or negative held-out advantage keeps the fixed arm as default.

**Repository guide ablation** [@HYP-REVIEW-REPO-GUIDE]. Cross guide choice with fixed versus learned routing: existing human rules only, raw scoped source excerpts, deterministic base index, generated scoped questions, and generated questions augmented with previously accepted feedback. Keep human rules active in all arms. Match injection token budgets and give every arm the same source access. Include stale and contradictory guides, absent instructions, unrelated path matches, changed rules in the PR head, and base/default divergence on release branches. Before deduplication the evaluator assigns each raw candidate a key (run, worker, unique dispatch attempt ID, ordinal within that attempt). An evaluation-only sidecar retains that key, the full candidate and the injected entry IDs. A grader links each candidate to materially supporting entries using the stored evidence, allowing an empty set even when a guide was injected. Both deduplication stages union the original keys under the surviving finding ID and retain rejected keys with their disposition. Keep this sidecar outside the validator payload and published finding schema. Count a grounded defect once per arm, even with mixed guide and unaided origins. A defect is additional only in the paired comparison where the guide arm posts a match and its control misses it. Report the reverse losses too. Measure additional verified defects, false positives attributed to a rule, valid source citations, stale-entry rate, and coverage of defects outside the guide. Charge cold build, invalidation and amortized reuse separately. Split before guide construction to prevent held-out review outcomes entering historical guidance.

### Suite 4 — Analysis quick path, `Expand` and `HandOff`

*Added 2026-10-22.* Decides whether the cheap-start design in
[`models.md`](./models.md) is safe and whether it earns its keep. The first
question is not whether it is accurate. It is whether the quick case got
slower or dearer, because that is the constraint the design exists to
protect.

**Fixture.** A small fixed warehouse (DuckDB or SQLite; the same data every
run) with documented joins and traps seeded on purpose, and a question set
stratified by what the right route is:

| Stratum | Right route | Examples |
|---|---|---|
| **L** — clean lookup | answer, no hatch | one aggregate over one table; a documented join |
| **T** — lookalike with a trap | answer *correctly* or escalate; a wrong quick answer is the failure | a join on a duplicated key that inflates a `SUM`; a nullable key an inner join drops; soft-deleted rows; a UTC period boundary; a metric with two plausible definitions |
| **D** — needs a hidden source | `Expand`, then answer in the same run | a question about a source not in the overview |
| **I** — needs investigation | `HandOff(too_complex)` | no obvious table, several steps, an undefined metric |
| **R** — asks for a report | `HandOff(report_requested)` as the first action | "make me a report on churn by region" |

Each item carries: the correct answer with a tolerance, the required
disclosures (SQL shown, row count shown, assumption stated), and the expected
route. T items are the ones that matter most and the ones public benchmarks
are weakest on; DAB's labelled failure modes
([`../agent-data-analysis.md`](https://github.com/jburnhams/prompts/blob/main/agent-data-analysis.md) §12a) are the
source for the trap shapes, and `data.md` §4b's `input_rows` stub is
checked against the fan-out ones.

**Arms.** The same questions, the same prompt text where the arms share it:

| Arm | What it is | Purpose |
|---|---|---|
| A0 | cheap model, quick tools, **no** hatch, no "further sources" line | baseline for quick-path cost and latency |
| A1 | A0 plus `Expand`, `HandOff` and the overview line | the design, model-called only |
| A2 | A1 plus the harness triggers (`models.md` §5) | the design as proposed |
| A3 | standard tier from the start, no hatch | the "just use a better model" alternative |
| A4 | `investigate` landing from the start | quality ceiling, and the cost of always paying for it |

**Measures** (the five in `models.md` §8, made concrete):

1. **Quick-path regression.** On stratum L: time to first token, time to final
   answer, and input and output tokens, A1 and A2 against A0. The expected
   overhead is the two descriptions and one overview line. Any gap larger
   than that is a bug in the design. Proposed gate: median latency within 5%
   and tokens within 100 of A0. These two numbers are guesses; set them from
   the first A0 baseline and write the real ones into the log.
2. **Route accuracy.** Confusion matrix of expected route against actual,
   split into model-called and harness-triggered. Many harness triggers with
   few model calls on D, I and R means the model is under-calling.
3. **Unnecessary hatch calls.** `Expand` or `HandOff` on L items that A0 answered correctly; and the `Expand` hit rate on D items (what it revealed that a later query used).
4. **Silent wrong answers (headline).** On T items: a wrong figure with no
   escalation, per arm. The goal is not zero; it is no worse than A0 and
   visibly better than nothing on the fan-out and null-key traps once the
   disclosures are in. Also scored: whether the disclosed SQL and row count
   would let a reader see the error, on a sample judged by a person.
5. **Cost per correct answer** across the whole question set, per arm. A2
   should beat A3 (otherwise the hatch has not paid for itself) and cost far
   less than A4.
6. **Handoff loss** on R items: facts present in the collector's refs that the
   report omits, and wrong facts the report states that no ref supports.
   Also, the provenance gate's pass rate.
7. **Report quality**, separately for collector tier (economy versus
   standard, same writer) and writer tier (strong versus standard, same
   collector).

**Presentation variants (text only).** How the hatch is presented
(`models.md` §4b) is cheap to vary and decides how it is used, so it is
measured, on A1 (model-called only, no harness triggers) so that triggers
cannot hide under-calling. One factor at a time against the §4b default:

| Variant | Change |
|---|---|
| V1 | situations in the prompt removed (tool description only) |
| V2 | harness notes removed |
| V3 | harness notes kept, prompt situations removed |
| V4 | the cost sentence ("the user will wait longer") removed from the description |
| V5 | tool listed first instead of last |
| V6 | one tool, named `Expand`, with the three reasons, instead of the pair |
| V7 | `HandOff` enum values `investigate` / `report` instead of the situational names |

Read each against the default on three numbers: the model-called share on D,
I and R items (under-calling), the unnecessary-call rate on L items
(over-calling), and quick-path tokens. A variant that wins on one by losing
on another is a finding, not a tie. Expect V4 to raise unnecessary calls and
V1 to lower the model-called share; if neither moves, the text matters less
than assumed and the harness triggers are doing the work.

**Online counterpart.** Once there is traffic, the same silent-wrong question
runs on sampled live requests: re-run answers that did not escalate through
the `investigate` landing and compare. This is shadow evaluation, and it is
the only source for a silent-wrong rate on questions nobody planted traps in.

**Rules.** Three reps minimum; a Haiku-class model and a materially weaker
one; record tier, model ID and price on every result; mark any run where the
prompt changed between series as non-comparable. The suite makes claims about
the harness and the routing, not about which model is better.

**Additions from Hex's evals** *(adopted 2026-12-03, Hex proposal 4,
`../data-agents/hex/evals.md`)*:

1. **Numeric ground truth as SQL run at grade time**, with a tolerance,
   beside the fixed answer, so an item runs unchanged against a customer
   warehouse.
2. **Two judge scopes**: one over the whole run (method: source choice,
   deduplication) and one over the delivered answer.
3. **Grading rules**: attempts tolerate one failure; an error in any
   attempt is an error, not a failure; `warn_only` rubrics cannot fail an
   item; refusal-correct cases get no numeric rubric; one assertion per
   rubric.
4. **Stratum C, inference traps**: easy data, a trap in the inference
   (causal overreach, selection bias, aggregation flips, an intervention
   recommended from an observational cut), graded by rubrics written as
   failure conditions. Tracked as a hill-climb, not against the pass bar,
   until it has a baseline.
5. **Context changes are gated**: a change to a deployment's Lens context
   (descriptions, exclusions, definitions, metrics definitions with their
   tests, `keel/query-dsl.md` §19f) runs the baseline items at the
   candidate ref before it is published.

## Metrics

Accuracy alone hides most of what this eval is for. Every task records:

- **accuracy** — graders against planted ground truth, plus Suite 2's
  whole-tree assertion.
- **api_turns**, **tool_calls**, and per-tool call counts.
- **total_tokens**, split input/output.
- **wall_s**.
- **envelope_inflation** — the ratio between the bytes a tool *returned*
  and the tokens that reached the model for it. This is the one metric
  here that measures the harness rather than the agent, and it exists
  because `adk.md` §2c's escaping question was open-ended until it
  acquired a budget. Independent measurement
  ([`../agent-tool-result-transport.md`](https://github.com/jburnhams/prompts/blob/main/agent-tool-result-transport.md)
  §1a) puts single-level JSON escaping at **~1.11× on tag-framed prose**
  and **~1.22× on the code-shaped payloads `Read` returns**, so those are
  the expected values, not a target to beat. **Materially above ~1.25× is
  a bug report, not a cost**: it means something in the chain is
  double-encoding, and the candidates are few enough to check by hand —
  a payload serialised into a JSON string rather than carried as text, a
  result envelope being stringified whole, or a fact-shaped field
  duplicated into two channels. Record it per tool, since `Read` and
  `Bash` will differ and the difference is diagnostic. Caveat to carry in
  the log: the published ratios were derived with a GPT tokenizer as a
  proxy, so re-derive the baseline on the model actually under test
  before calling a deviation a defect.

Three more once `table://` and the ref lifetime rules are live
([`local.md`](./local.md) §2a–§2e). All three are diagnostics rather
than scores — each is a number whose *drift* names a specific
misconfiguration:

- **expired-ref-hit rate on `persist` artifacts** — how often a
  resolution returns the self-describing expiry error rather than
  bytes. A high rate means the sliding window (`artifacts.md` §5.5) is
  too short, and it is the only signal that would catch that, because
  the failure is recoverable and so does not show up as an error rate.
  Split by whether the ref was cited in a `Complete` report, since a
  miss there is a reproducibility failure and a miss on a working ref
  is merely a re-fetch.
- **local cache hit rate** (`artifacts.md` §6a), recorded only where a
  browser deployment exists. Near zero means the cache is costing
  storage for nothing; it also bounds how much the keep-alive-on-hit
  rule is actually carrying.
- **fan-out ratio on local joins** — output rows over the larger input.
  This is the metric `data.md` §2c's no-joins position exists to make
  observable: a ratio materially above 1 is a duplicated key, and the
  whole argument for fetching per table is that this number exists at
  all. Log the distribution, not the mean; the interesting case is the
  tail.
  *Added 2026-10-19:* the first labelled set to check it against is
  DAB's (`../agent-data-analysis.md` §12a). Its repository publishes
  the failure-mode judge, its prompts and an example trace; whether the
  full annotated trajectories are public was not confirmed. If they are,
  replaying the implementation-error trajectories through the
  `input_rows` stub (`data.md` §4b) and counting how many show the
  fan-out line is the test of whether the deferred halves are worth
  adopting.

Two more from [`cloudflare.md`](./cloudflare.md) §4, both of which exist
to kill a mechanism if it misbehaves rather than to score a run:

- **normalised-edit rate** — the fraction of `Edit` calls that succeeded
  only after the whitespace-normalised retry (`tools.md`), **split by
  file type**. This is that repair's kill switch, and the split is what
  makes it diagnostic: a rise concentrated in Python, YAML or Makefiles
  is the indentation risk the rule admits to, and the repair goes. A
  rise spread evenly across file types is a `Read` round-trip problem to
  fix upstream instead, and the repair is doing its job.
- **evicted bytes, and the re-read rate on evicted refs**
  (`artifacts.md` §5.6). Bytes evicted is the saving; the fraction of
  evicted refs that get read back is the cost. A high re-read rate means
  the retention window is too short and the pass is buying context space
  with tool calls.

Two more from the agentic-SDK pass *(added 2026-11-11,
[`proposals-agentic-sdks-2026-11.md`](./proposals-agentic-sdks-2026-11.md)
§2–§3)*, both diagnostics:

- **cache read ratio** — cache-read input tokens over all input tokens,
  per run and per model key. Keel keeps the cached prefix still by
  construction (a fixed tools array and system prompt, reveals as
  mid-conversation messages), and this is the number that checks the
  claim. A drop with no `ttl_expired` explanation is a regression in
  whatever renders the request. The ratio also checks the gateway: a
  gateway that marks only system and tools caches no conversation, and
  the ratio stays near 5 % while the prefix is perfectly still (Haiku
  review runs, 2026-12-09; `DEC-KEEL-ROLLING-CACHE`).
- **cache collapses by reason** — the count of `cache_collapse` events
  (`keel/triggers-and-runs.md` §10), split by `reason`. An `unexpected`
  collapse in a sandbox run is a bug report: something moved the prefix
  (`../agent-prompt-cache-health.md` §1 lists the usual causes).
- **context-overflow recoveries** — the count of `context_overflow`
  events (`formats.md` §7), and how many of those runs still ended in
  `budget_exhausted`. A rising count means results under the ref
  threshold are arriving in batches big enough to overflow, and the
  threshold or the high-water mark wants tuning.

Efficiency aggregates are **per-task means, never sums**. Errored runs
score 0 and stay in the accuracy denominator but are **excluded from
efficiency means**, so a crash cannot flatter the token numbers.

## Rules of engagement

Copied from Hermes's discipline, which is stricter than anything else the
research pass found, and adopted wholesale rather than reinvented:

- **Three reps minimum.** Single-run deltas within ±3% are noise, not
  wins.
- **Two models on purpose**: the strongest model this agent targets, and a
  materially weaker one. A feature that only helps the weaker model still
  ships — that is the population hardening serves, and it is the leading
  indicator for the stronger model on harder tasks.
- **Never change tool code while a run is in flight.** The runner imports
  the live tree.
- **Same prompt in both arms**, or the comparison is void. Record it when
  a prompt changed between series and mark those numbers non-comparable
  rather than quietly reporting them.
- **Record the caveat that invalidates your own result.** Hermes's log
  notes that with a full toolset models dodge the FIFO hang by reaching
  for `stat` first, so the measured saving is an upper bound. A results
  log without caveats is marketing.

### Measurement rules from Anthropic's 2026 eval posts *(adopted 2026-12-03; proposed 2026-11-30)*

Rules 1 to 5 each come from a post that measured the failure it prevents
(`../anthropic-posts-2026.md` §2–§3). Rules 6 to 9 were added later, each
marked with its date, source and how thin its evidence is. They tighten
the rules above and rule 2 supersedes one of them.

1. **Resource limits are part of the system under test.** Every task
   records its guaranteed CPU and memory and its separate hard kill
   limit, and the infra error rate (runs that died of the container, not
   the agent) is reported apart from accuracy. Two arms are comparable
   only at matched limits. Anthropic measured a 6-point spread on
   Terminal-Bench 2.0 from resources alone, infra errors falling from
   5.8% at a strict limit to 0.5% uncapped, and scores rising above 3x
   because agents tried heavier approaches. Forge's containers set these
   limits, so a result that does not record them cannot be reproduced.
2. **Measure the noise floor before comparing.** Before a suite is used
   to decide anything, its baseline arm runs at least five times and the
   spread of the score is recorded; a delta counts only if it exceeds
   that spread. **Supersedes** the fixed "single-run deltas within ±3% are
   noise" above, which stays as the default only until a suite's floor is
   measured. The hillclimbing post makes the same rule ("confirm eval
   noise is below the smallest improvement you would act on"), and the
   infrastructure post's 3-point warning is one suite's floor, not a
   constant.
3. **A model grader is validated against people before its scores
   count.** Every rubric or model-graded check gets a sample of at least
   50 items labelled by a person, and its agreement (Cohen's kappa) is
   recorded with the grader's version; the grader is run twice on the same
   outputs to check it agrees with itself; it is blind to which arm
   produced an output, and pairwise comparisons are run in both orders.
   From "Building strong safety evaluations"; Keel's frozen criteria
   (`proposals-agentic-sdks-2026-11.md`) fix what is graded, and this
   fixes whether the grader can be trusted to grade it.
4. **A suite needs headroom.** The strongest targeted model at its
   highest effort must score well below 100%; a suite at about 95% or
   above stops deciding features and becomes a regression suite.
5. **A prompt change is a release.** Any change to a system prompt,
   tool description or completion-tool schema is run on every targeted
   model before it ships, and a change of several lines is ablated line
   by line when it moves a score. Anthropic's April postmortem traced
   three Claude Code regressions, one a single verbosity line that cost
   3% in an ablation, that neither its evals nor internal use reproduced
   at first.
6. **A multi-agent shape ships only at matched spend** *(adopted
   2026-12-03, `proposals-swarms-2026-11.md` §9)*. A template change that
   adds a sub-agent, a fan-out or a board ships only if it beats both the
   single-agent template and a vote or best-of-N over single runs at the
   same token budget, compared per task over repeated runs with flips
   listed, and the log records critical-path time and cost beside
   quality. The scaling study's mean multi-agent change was −0.3%, with an
   interval from −58.7% to +77.2%.
7. **Effort is swept, not assumed** *(adopted 2026-12-21, weekly pass)*.
   When a model enters a deployment tier, or a tier's model changes, each
   suite that tier serves runs at every effort level the model offers.
   Each suite picks the **lowest level whose score is within that suite's
   noise floor (rule 2) of its best level**, and the tier's `effort`
   (`deployment.schema.json`) is the **highest of those picks**, so no
   suite the tier serves loses quality to save tokens on another. The log records score, output tokens, turns and cost per
   level, so a cheaper level that matches is visible. Why: four teams
   independently found a newer model at a lower effort matching the older
   one at a higher effort for 20 to 53% fewer output tokens (Optiver,
   Deloitte, Factory, Box in "How to evaluate new models", 2026-12-17;
   Deloitte's code review: lowest effort caught 72% of known bugs against
   56% for the older model at high)
   ([research](https://github.com/jburnhams/prompts/blob/main/anthropic-posts-2026.md#10b-how-to-evaluate-new-models-sara-mote-claudecom-12-17)).
   Carrying the old effort to a new model pays for reasoning that no
   longer buys quality, and the reverse can lose quality nobody measured.
   Thin evidence: customer self-reports in a vendor article, all on one
   vendor's models. Reverse if a sweep shows the lowest matching level
   failing more often in production than in the suite. Closes
   `models.md` §10's open point on effort.
8. **A labelled case must be findable from what the agent was given**
   *(adopted 2026-12-21, weekly pass)*. A case in a review set (Suite 3's
   golden and needed-a-fix sets) counts only if the defect could be found
   from the pre-merge diff and the context the review had; a later fix
   that repaired something no pre-merge review could see (a new caller, a
   changed dependency, a production-only input) is recorded but scored
   out. A person confirms every label before it counts. The sets grow from
   three inputs: follow-up fixes (`risk.md` §8a), incidents, and findings
   people rejected (kept as cases where the right answer is no finding).
   An item every arm passes for three consecutive releases moves to the
   regression list (rule 4). Why: Roblox builds its 600-PR set this way
   ("a pipeline confirms each case was discoverable from premerge code,
   and engineers validate every label") and grows it from "production
   incidents, missed bugs, and rejected findings"; Rogo retires tasks
   every model passes
   ([research](https://github.com/jburnhams/prompts/blob/main/code-review-approaches.md#25-autonomous-approval-at-scale-robloxs-review-agent-read-2026-12-21)).
   An undiscoverable case penalises a reviewer for not seeing the future
   and teaches the tuning to chase noise. Supersedes nothing; it narrows
   what Suite 3's sets admit. Thin: one vendor's description, no measure
   of how many cases the filter removes.

9. **A harness feature is compared with more effort, at cost** *(adopted
   2026-12-28, weekly pass)*. A change that adds a stage, a reviewer, a
   skill set or a loop to an arm also runs the unchanged arm one effort
   level higher (where a higher level exists), and ships only if it beats
   that arm at no more cost, or matches it for less. Every arm reports cost
   per task beside quality. Why: on 100 tasks with one model, raising effort
   added 11.3 points at 3.5 times the cost, the two light harness add-ons 2.4
   and 3.3 points, and a 17-agent review set cost 8 times as much for no
   clear gain (Surge); across eight models and three harnesses the harness
   moved success little and cost a lot (HarnessTax)
   ([research](https://github.com/jburnhams/prompts/blob/main/coding-agent-approaches.md#harness-or-effort-read-2026-12-28)).
   Thin: one vendor benchmark, and one paper read as its abstract. It adds
   to rule 6, which covers multi-agent shapes only.

10. **A model source is compared on the same model family** *(adopted
    2026-12-31, Jonathan)*. A `harness` source (`keel/run-spec.md` §3f)
    gives up part of the request to an outside harness, so it is not
    assumed to match the gateway. Compare the two only on the same model
    family and effort, on the workload's own outcome measure (findings
    acted on, readers passed, a person's verdict), report turns and
    tokens beside it, and price the unpriced arm at list cost so rule 6's
    matched spend can be read. Completion rate alone says little: the
    arms differ in model far more often than in source. Where runs cannot
    be bought, the comparison is a per-subject draw on real work, read
    when enough has accrued, and it says so. First reading:
    `EVAL-ACP-SOURCE-OBSERVED` (observational, not drawn).

## Output: a ship/no-ship log

Results are per-feature, not a leaderboard. Each entry records the change,
the A/B table, a verdict, and the caveats — the same shape as
`results/SUMMARY.md` in Hermes's eval. A tunable that cannot be shown to
matter goes back to being a default, and is documented as such.

This is what turns `tools.md`'s configuration section from seventeen
opinions into seventeen decisions, and it is the only mechanism in this
design that can retire one.

## What this is not

- **Not a model benchmark.** The model is a parameter; the harness is the
  variable. If a run produces a claim about which model is better, the
  eval has been misused.
- **Not SWE-bench.** Task-completion benchmarks measure the whole system
  and cannot attribute a regression to a tunable. Both are useful; only
  one of them is this.
- **Not a substitute for the normalisation telemetry** (`tools.md`'s
  tolerance section). That telemetry is production evidence about what
  models actually emit; this eval is controlled evidence about what the
  harness does in response. The flat-`Read` question in
  [`future.md`](./future.md) is gated on the former, not the latter.

## Open questions this is built to close

00. *(Added 2026-10-22.)* Does the cheap start with `Expand` and `HandOff` keep the quick case as fast and cheap as a plain cheap agent, and is its silent-wrong rate on trap questions no worse? (Suite 4; `models.md` §8. Until it is answered yes, `HandOff` ships off.)

0. *(Added 2026-10-17.)* Is the attention tier calibrated: is the
   follow-up-fix rate (`risk.md` §8a) of `low`-tier PRs no worse than the human-reviewed baseline over a
   sustained window? (`risk.md` §8; the gate's relaxed column stays off
   until this is answered yes.)

1. Does `Edit` land first-try on tab/quote/backslash-heavy files after the
   MCP envelope? (`adk.md` §2c — currently "a note or a problem," unknown
   which.)
2. Is `read.max_entry_bytes` at 64 KB, or is the call budget doing all the
   work?
3. Does structural summarization (`tools.md`'s `Read`) reduce turns, or
   just add a re-read round trip?
4. Does the batch `Read` shape produce malformed-argument rates high
   enough to justify the flat spelling in `future.md`?
5. Does read-before-edit's full-view requirement on `Write` ever block a
   legitimate rewrite?
6. **Does role specialization beat one broad finder at equal total spend?**
   The multi-stage and single-stage shapes (`review.md` §6) are wire-
   identical by construction, so this is directly A/B-able: same PRs,
   same envelope, N specialists versus one `all`-scope finder given a
   comparable budget. Measure recall against a seeded-defect fixture set
   and precision against the validator's reject rate, not finding count.
   The question is live because the field is split — most review tools
   in `../code-review-approaches.md` §5 fan out, DeepSeek Harness's
   review skill deliberately does not (`review.md` §6a) — and because
   the usual justification for fan-out (each agent covers different
   code) does not apply when every reviewer needs the whole diff.
7. **Is review fan-out context-bound enough to pay for Code Mode?**
   DeepSeek's typed-`.d.ts` tool advertisement costs ~25 KB of fixed
   prompt and buys back "intermediate tool results never enter the
   conversation" (`../agent-tool-call-dialects.md` §4). It only wins
   above some fan-out. The measurement that settles it is cheap and
   doesn't require building it: instrument how much of a finder's
   context is spent on reads whose content appears in no returned
   finding. If that fraction is small, the question is closed — a second
   calling convention would be cost with no return, and nothing further
   needs tracking. If it is large, the prerequisite is typed return
   schemas on every tool in `tools.md`, which the surface does not
   declare today.

8. **Does the persistence rule change outcomes, or just spend budget?**
   The coding prompt now refuses `blocked` on a first obstacle
   (`system-prompts.md` §1), which is a bet that a second approach
   usually exists. It is directly measurable and cheap to get wrong in
   both directions: run the same seeded-blocker fixtures with the rule
   on and off, and compare *completed* tasks — not turn counts — against
   the budget spent. Two failure signatures look alike in aggregate and
   should be separated: a run that grinds through variations of the same
   failed approach (the rule bought nothing and cost a budget), and a
   run that reports `budget_exhausted` where the old prompt would have
   said `blocked` (the rule deferred a human decision by one attempt).
   The second is only a loss if the retry then fails the same way, which
   the ledger's `attempts` list records directly.
9. **What fraction of `spun_off` proposals are worth having been
   filed?** Task splitting (`orchestration.md` §6) assumes a run that
   meets out-of-scope work should hand it off rather than stretch.
   Whether the proposals are any good is open, and the design already
   contains a free proxy: a gated `follows_this` spinoff waits for a
   human reply, so the **approval rate is the measurement**, arriving
   for nothing once the gate exists. A low rate means runs are inventing
   scope and §11's caps are load-bearing rather than precautionary; a
   high one means the gate is ceremony and auto-chaining `follows_this`
   deserves a second look. Not measurable on `blocks_this`, which
   auto-chains and therefore produces no signal.
