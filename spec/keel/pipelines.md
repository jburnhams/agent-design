# Keel: pipelines

Template stages wired together, and the pipeline run as the durable record of work. Part of [Keel](./README.md). Section numbers are shared across Keel's files, so a reference like §7f means the same section everywhere; [the README](./README.md#files) lists which file holds each.

---

## 7e. Pipelines

[`pipeline.schema.json`](../../contracts/schemas/pipeline.schema.json). A
pipeline is versioned like a template: `{name, version, params, entry,
stages, edges, sinks, tools, max_hops, max_tier}`.

- **Stages are templates, used unchanged.** A stage names a template
  (`version: "pinned"` resolves at publish) and binds its params from
  `pipeline.params`, `origin` and `principal`. An edge into a stage can
  add params from the previous `result`. For example, implement's
  `write_scope` comes from the plan's report. P4 checks every route into
  every stage binds its template's required params.
- **Edges wire exits.** `on` names exactly one exit of the `from` stage:
  a status, an ending tool, a HandOff reason, or a gate answer, plus an
  optional expression. P2 checks every exit named is one that template
  really has, and every HandOff reason is wired.
- **Pipeline sinks run once, when the pipeline ends**, with `stage` and
  `result` set to the last stage's. The Jira update in use case 0c and
  the chat answer in 0d are pipeline sinks, so whichever stage ends the
  pipeline, the person hears back once, in one place. A pipeline that
  calls tools in its sinks declares them in its own `tools`. That
  declaration is never granted to a stage (P8).
- **`announce`** posts a line to the origin channel when an edge is
  taken. This is `../models.md` §4c's "what the user sees" row ("Taking a
  closer look"), now on the edge that causes it.
- **A `PipelineRun`** is the durable record of the work (§7f): the
  principal, delegation, origin and subject, a record per stage entered,
  child runs, the final outcome and the deliveries. Each attempt at a
  stage is an ordinary `Run` with `pipeline_run_id`, `stage` and
  `attempt` set, and its own events stream.

**Not a workflow engine.** There are no loops, no parallel branches and
no joins. Each stage ends in one exit, and at most one edge fires, so
the run is always a path through the graph. Fan-out lives inside a run,
where Forge already has it (`Task`, the review team). Nothing in the
use cases needs more, and a join would have to answer what "both stages
done" means when one was gated and the other wasn't.

---

## 7f. Pipeline runs are the durable record

There is no ledger. Everything `../orchestration.md` designed a ledger
for is a property of a pipeline run. **Every run belongs to one**: a
template run on its own is a one-stage pipeline run named after the
template. The cost on the quick chat path is one row written before the
first turn, and the dispatcher starts the stage at once rather than on a
polling cycle.

**A template can say how it behaves as a stage.** Its `stage_defaults`
carry a `retry` policy and a `settle` wait, used when it runs alone and
whenever a pipeline stage leaves them unset. A pipeline stage that sets
its own `retry` or `settle` replaces that default as a whole. So
`coding.java`, which opens a PR as its ending, waits for the merge even
when nobody wrapped it in a pipeline.

**Platform defaults** (the deployment's `defaults.policy`), which
templates and pipelines override where they have a field:

| Policy | Default |
|---|---|
| gate expiry | 7 days |
| on expiry | the waiting stage is **blocked**, for a person to retry or abandon (`abandon` is the alternative a template may choose) |
| session delegation cap | 24 hours |
| `stranded` | a ready stage not started within 1 hour |
| `waiting_stale` | a stage waiting more than 3 days |
| retry on `failed` | off: a genuine failure blocks the stage for a human; a template or stage can opt in |
| `tool_footprint_budget` *(2026-12-21)* | 24 KiB of rendered tool descriptions plus input schemas per agent; over it, publish warns (`../tools.md` "Tool footprint", `rules.md` R22) |

A pipeline run holds one **stage record** per stage it entered. Each
record has:

- `state`: `ready`, `running`, `waiting`, `settling`, `blocked`, `done`
  or `abandoned`;
- its frozen params;
- its **attempts**, each one run, with its cause (`entered`, `retry`,
  `resume`, `approved_action`, `dependency_cleared`, `revise`), terminal,
  status and summary;
- `waiting_on`, when it's waiting;
- `links` written back from downstream;
- the last outcome, and the concurrency key it holds.

Where each ledger job now lives:

| `../orchestration.md` (ledger) | Pipeline run |
|---|---|
| `attempts`, `max_attempts`, retry with a raised budget on `budget_exhausted` | the stage's `retry`: `max_attempts`, which ending statuses retry (by default `budget_exhausted`, `infra_failure` and a lost lease, but not `failed`), `raise_budgets` multipliers capped by the params' maxima. The previous attempt's report rides in as `prior_attempt`, so the persistence rule still spans attempts |
| `handoff` until the PR merges or closes | the stage's `settle`. A `done` run moves the stage to `settling`. The committer links the PR (`POST …/stages/{stage}:link`); merged → `done`, closed unmerged → `abandoned`. The concurrency key is held throughout (`held_while_settling`). `link_within_s` flags the case where the committer never ran. *(adopted 2026-12-31, Jonathan)* A second settle event, `verdict`, is the same wait for an authored draft that was submitted to the application that owns it: `approved` or `edited` → `done`, `rejected` → `abandoned`, and a verdict that asks for a revision gives the stage a new attempt with cause `revise`, capped by `settle.revise.max_attempts`; asking for a revision takes precedence over `done` and `abandoned` while attempts remain, and past the cap the stage is `blocked` (`tools-and-agents.md` §4k clauses 5 and 6, P11). The verdict comes from a person or from the application's own acceptance check (`by`). Settling stages are listed with open gates when the question is what waits on a person |
| `parked` with a wake predicate | `waiting_on`: a gate, a child pipeline run, a settle event, a concurrency key held elsewhere, or a timer |
| `depends_on` from a `blocks_this` spinoff | the spinoff is a **child pipeline run** of the same template. The parent stage waits on it, and when it's done the parent gets a new attempt with `spinoff_report` carried in. If the child is abandoned, the parent stage is blocked with `dependency_abandoned`. *(2026-12-31)* A **want** is the same wait on a child run of another pipeline, one the pipeline's `wants` wires to a reason the stage's template declares; the parent resumes with `want_result` (`tools-and-agents.md` §4k clause 7, P10) |
| `follows_this` spinoff, gated | a child pipeline run that starts only after a `spinoff_approval` gate. The parent doesn't wait |
| caps: 2 per run, depth 0, 8 per ticket | `completion.spinoffs.max_per_run`, the pipeline's `limits.spinoff_depth` and `limits.runs_per_subject` |
| one task per owner, `handoff` occupied | the template's concurrency key, taken per stage and held while settling. Read-only stages declare none, so they never queue behind implementation |
| health as queries, not a supervisor | `GET /v1/pipeline-runs?health=`: `stranded`, `waiting_stale`, `unlinked`, `repeated_failure`, `orphan_dependency`. These are still stored-field checks: nothing reads task text and decides |
| lease taken by the harness, never by the run | unchanged. The run never sees its pipeline run, its stage record or a lease |
| tracker reconciliation (§10a: adopt, stop, say) | unchanged rules, applied to the pipeline run's `subject`. A ticket closed under a running stage lets the run finish, delivers its report, then abandons with `ticket_closed`. A reopened ticket starts a new pipeline run with `supersedes`, and the old one is never resurrected |
| tracker updates on four transitions | stage-timed pipeline sinks: `at: {stage, event: run_ended \| settled \| blocked \| abandoned}` |

Two things are **not** carried over. A pipeline run can't be filed by
hand as an empty obligation: work starts by running something. And the
"one task, many unrelated runs sharing a ticket key" picture is gone.
Retries are attempts at a stage, follow-on work is a child run, and both
are visible on one record.

The invariant stays exactly as it was, under its new subject: **a run
may file, propose or report; it may not act on what it oversees.** A
run proposes spinoffs in its report, and the pipeline starts them. A
run never sees, retries, settles or abandons its own pipeline run.

### Interrupted attempts *(added 2026-10-26)*

**Amendment.** An attempt that ended `infra_failure` or by a lost lease
has no report, so until now its retry started blind: `prior_attempt`
was empty and the new attempt repeated whatever killed the last one.
The harness already records every tool call in the run's events
(`triggers-and-runs.md` §10), so it now writes what it knows into the
retry instead:

- **An `interrupted_attempt` carry block** (`run-spec.md`'s `carry`
  kind, authored by `harness`, so not sanitised), holding: the tool
  calls in flight when the attempt died (tool, arguments digest and a
  rendered summary, how long each had run); the last few completed
  calls; the death signal if the platform reported one (`oom_killed`,
  `timeout`, `node_lost`, `unknown`); and whether the workspace
  survived (`retained` or `fresh`).
  Since 2026-11-09 it also carries `pending_tasks`, the MCP task
  handles still unresolved, which the retry follows rather than
  reissuing; an expired handle blocks the stage with
  `expired_task_handle` instead of retrying (`tools-and-agents.md` §4e).
- **One fixed paragraph in the opening message** when the block is
  present, adapted from Claude Code 2.1.309: the calls in flight may not
  have run, or not completely; check what each did before issuing it
  again; if one could have brought the runner down, do the work another
  way. When the workspace is `fresh`, it adds that earlier edits are
  gone.
- **A deterministic-crash stop.** If two consecutive attempts died with
  the same tool and arguments digest in flight, the stage does not
  retry a third time. It is blocked with `repeated_infra_failure`, and
  `GET /v1/pipeline-runs?health=repeated_failure` already surfaces it.
  A different death, or a death outside a tool call, retries as before.
- **Budget accounting stays as it is.** A died attempt still counts
  against `max_attempts`; `raise_budgets` does not apply, since running
  out of budget is not what happened.

**Why.** The common self-inflicted runner deaths (a test suite that
exhausts memory, a build that fills the disk, a runaway process) all
happen inside a tool call, so the call in flight is evidence, and a
blind retry repeats it. Claude Code is the only source that tells the
model this; Goose and OpenHands resume without it, and none of the
sources counts consecutive deaths on the same call
(`../../agent-run-recovery.md` §1–§2). The stop rule is a stored-field
check like the other health queries; nothing reads the transcript and
decides.

**What it supersedes.** The retry row in the ledger table above, as far
as `infra_failure` and a lost lease are concerned: those retries were
"a new attempt with `prior_attempt`", which for these two causes was
always empty. The default list of retried statuses is unchanged.
External writes the dead attempt may have made are still protected only
by idempotency keys (`../adk.md` §4); the paragraph asks the model to
check, which does not replace them.


---

## 7g. Stage and agent lifecycle observation *(adopted 2026-12-20)*

Every generic pipeline/run stage is observed under the versioned
[pipeline-observation contract](../../contracts/schemas/pipeline-observation.schema.json).
It augments ordinary checkpoints, `Run`/`AgentRun`, turns, events, artifacts and
saved outputs. It is not a review-only ledger or an authoring orchestration import.
`FEAT-PIPELINES` at c2c04b2 has partial progress tracking but not this uniform
layer; design acceptance is not runtime proof [@DEC-PIPELINE-OBSERVATION]
[@SRC-STRATA-AGENT-REVIEW-REALIGNMENT].

The v1 `Observation` is `{version: 1, complete, active_attempt_id, attempts}`.
It is the `pipeline_observation` field of a `PipelineRun` (strata-agent keeps it in
its `state_json` column), beside
existing pipeline data, active-run and attempt list, with the same-pipeline
checkpoint as the work. Generic inspection/export includes it without a second
review state machine. Checkpointing the observation before and after every real
stage/retry binds its immutable identity and references; it never substitutes
for a successful call. Each `StageAttempt` has `attempt_id`, `stage`, `stage_index`, `ordinal`, `kind`,
`cause`, `disposition`, `started_at`, `finished_at`, `agent_run_ids`, `input`,
`result`, `error` (cut to 8,000 characters) and `tolerated`.

- **Identity and dispositions.** Identity derives from persisted pipeline run,
  stage identity and per-stage ordinal, not transient call order. Kinds are
  `deterministic` or `agent`; dispositions are `running`, `completed`, `tolerated`,
  `skipped`, `failed` or `interrupted`. **Queueing is not an extra attempt state:** a waiting
  execution stays queued in its outer pipeline/stage record; a stage attempt has
  `disposition: running` when execution starts. **Reuse is not an extra disposition:** use
  `disposition: skipped` and `cause: reuse`, retaining the actual reused result with no fabricated
  call. **Continuation is not a new attempt disposition:** append actual agent-run IDs to the same
  attempt for continuation/handover. Retries are new attempts preserving earlier history. `cause`
  records `initial`, `retry`, `resume`, `skip`, `reuse`, `continuation` or another execution reason.
  **Incomplete history is not success:** aggregate `complete: false` marks observation-incomplete
  or legacy history rather than synthesizing another disposition. A skipped stage is not a reviewer
  reporting no findings. A tolerated disposition records the contained failure/result separately
  from the `tolerated: true` marker; it never upgrades a missing observation or converts an actual
  failure to a successful call.
- **Strict reads.** Per-stage ordinals are contiguous from one; start times are
  ordered; non-running attempts have nondecreasing finishes. Readers reject
  malformed/unsupported versions, duplicate identities and agent links,
  deterministic agent links, ambiguous active/running identity and out-of-order
  timestamps. Missing history is not silently completed.
- **Neutral durable references.** `input` and `result` use `Reference`: a durable
  pointer, SHA-256 of compact canonical JSON, small snapshot and truncation marker.
  Snapshots over 8192 bytes retain the full-data digest and pointer, not an
  oversized snapshot. Pointers resolve to actual pipeline results, AgentRuns,
  turns, artifacts and saved outputs under ordinary privacy/retention rules.
  Observation readers remain independent of review/authoring payload schemas.
- **Deterministic work is not an LLM turn.** Deterministic attempts cannot link
  AgentRuns. Agent attempts link actual runs; existing linked run/context/archive
  records retain requested alias, actual resolved model/provider, full effective
  configuration, genuine turns/tools/tokens and cost. `small` is only a requested
  alias. Unknown resolution or continuation is explicit, never substituted with
  an invented successful model turn or another run/profile's assignment.
- **Observation failure is not success.** Record a deterministic start before
  invocation and an agent attempt before starting/binding its AgentRun. Record
  actual terminal output/error before treating an execution as observed.
  Rejected or failed observation is failed or explicitly incomplete, never a
  successful aggregate. Exact-head/action-identity publication checks remain
  independently mandatory. Existing authoritative failure is not overwritten.
- **Legacy and configuration.** Absence exports v1 `complete: false` with no
  invented attempts. Back-filling a real legacy active agent links that run and
  marks the aggregate incomplete, without inventing earlier deterministic work.
  There is no invented `legacy.v0` wire format; unknown versions fail closed.
  Full profile/admission/alternatives/weights/bucket and effective configuration
  live in the immutable RunSpec/run context through retry/pass/worker/followup.
  Linked AgentRun/archive records carry actual model/provider identity. The
  neutral envelope uses existing pipeline/run identities, no review-only
  fields [@DEC-REVIEW-LIVE-PROFILES].
