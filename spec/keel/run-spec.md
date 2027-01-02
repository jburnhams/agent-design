# Keel: the run spec, templates and params

What defines a run, and how a template makes it reusable. Part of [Keel](./README.md). Section numbers are shared across Keel's files, so a reference like §7f means the same section everywhere; [the README](./README.md#files) lists which file holds each.

---

## 3. The RunSpec

Schema: [`run-spec.schema.json`](../../contracts/schemas/run-spec.schema.json).
It was called `AgentSpec` until "agent" came to mean one model context
inside a run ([`taxonomy.md`](./taxonomy.md)).
The fields, with the reason each is shaped the way it is:

- **`model`**: `tier`, optional `effort`, and `max_tier`. The ceiling
  applies to this run and to every continuation from it, so a handoff
  chain can't climb above it (`../models.md` §5, "escalation is clamped by
  config"). `max_tier` is never bindable.
  `requires` lists what the run needs from whatever answers its turns,
  and `sources` narrows which kind of model source may (§3f). Neither is
  bindable: a param cannot widen where a run's content is sent.
- **`system_prompt`**: `base` is a versioned prompt ref (or inline text).
  `omit_sections` is subtraction by heading, the only variation the
  README's per-model-prompt decision allows. `generated` lists the
  harness blocks (`env`, `capabilities`, `git_status`, `repo_context`,
  `data_overview`), in order. No field accepts a param (§6).

  **Where each part is rendered.** The system prompt holds only what is
  the same for every run of the template version: the base text and the
  `capabilities` block, which is computed from the tools array and so is
  fixed per version too. Everything that varies per run goes into the
  **opening user message**, in this order: the other generated blocks
  (`env`, `git_status`, `repo_context`, `data_overview`), then the
  inputs. Anything that changes during the run (a revealed tool, a
  harness note, a steer) is appended as a message, never written into
  what was already sent. A prompt's text therefore has no placeholders.
  It refers to "the first message" for its task. For a sub-agent, the
  opening message is its `<scope>` block (from the sub-agent's `scope`),
  then its own `<conventions>` block if it has `conventions` (resolved
  with the run's tiers and `at`, narrowed by its tags), then the
  spawner's brief. This is what makes the
  shared cache prefix in §6 true, and it is the shape Anthropic's API
  guidance gives for harnesses: freeze the rendered system prompt and
  announce per-session facts in the first user turn, then send deltas.
  Forge's original prompts (`../system-prompts.md`) put `{{ENV_BLOCK}}`
  and `{{TASK_ENVELOPE}}` inside the system prompt. Its Keel prompts
  (`../forge-on-keel/prompts/`) don't.
- **`inputs[]`**: the task envelope as an ordered list of tagged blocks.
  Each one has a `kind`, a `source` and a `trust`. There are four kinds
  of source:
  - `param`: the starting query, a manual instruction.
  - `fetch`: pre-fetched through a declared tool before turn 0, like
    the ticket in `../formats.md` §1a.
  - `carry`: filled only by a continuation, a resume or a retry: plan,
    prior attempt, approved action, resumed answer, findings, and an
    interrupted attempt (`pipelines.md` §7f, added 2026-10-26).
  - `builder`: a harness component, such as the review diff builder or
    the comment-thread model.

  Anything not authored by `harness` or `config` is sanitised and
  nonce-wrapped.
- **`context`**: the context-service resolution (`tiers`, `team`,
  `paths`, `tags`, `at: base_sha` for review) and, for data
  analysis, the data overview. A failed resolution means the run doesn't start, as
  `../context-files.md` §1b already says.
- **`workspace`**: `none`, or `checkout`. `writable: false` registers no
  write tools for any agent, whatever the grants say (rule R9 rejects
  the contradiction at publish). `retain: stage` keeps the checkout
  until the stage settles, so a pipeline sink's workspace-bound tool can
  still act on it after the run (§7g).
- **`tools`**: the job's declaration (§4).
- **`agents`**: `orchestrator` plus named sub-agents (§4c).
- **`human`**, **`completion`**, **`hatches`**: these generate tools (§5).
- **`monitors[]`**: `../models.md` §5's "harness triggers" table as data,
  renamed so that "trigger" only ever means what starts a run. Each is a
  signal (consecutive errors on a tool, zero rows, turns without an
  answer, an unlisted source named, a request matching keywords) and an
  action (hand off, reveal a group, add a harness note, skip to a
  landing before turn 0).

  *Amended 2026-11-02 (weekly pass): how `consecutive_tool_errors`
  counts.* Until now the signal said "consecutive errors on a tool" and
  nothing about what makes two errors the same, which decides whether
  it catches a loop or stops a repair. It now counts **model
  responses**, not calls, and continues a streak only on the **same
  failure**:

  1. All failing calls to the tool in one response are one step, since
     the model sees their errors together.
  2. A schema-validation failure is identified by the set of
     `(error type, path)` pairs the validator reported, with array
     indices replaced by `*`. Two failures with the same set continue the
     streak whatever else in the arguments changed; a failure on a
     different or smaller set starts a new streak, because a call that
     fails on fewer fields is a repair in progress.
  3. Any other tool error is identified by the tool's error `code` plus
     a digest of the arguments, with the reserved fields that do not
     change behaviour (`description` on `Bash`, `summary` on endings)
     removed first.
  4. A successful call to the tool, or a principal message, ends the
     streak.
  5. A monitor with no `tool` watches each tool separately, keeping
     one streak per tool.

  When a validation streak reaches the threshold, the harness note is
  fixed text naming the paths still failing and the latest error, and
  telling the model to correct those fields or take another approach
  before calling the tool again. The authored action (`note`,
  `handoff`, `reveal`) still applies; the note is in addition.
  Adapted from OpenHands SDK #6278 (`../../agent-run-recovery.md` §4):
  comparing arguments missed a model that reworded its free-text field
  each time and stopped one repairing six fields one at a time. No
  schema change: `threshold` keeps its meaning, counted in steps.
- **`budgets`**: crossing `turns` or `context_high_water_tokens` triggers
  the final-turn steer. `context_restarts` *(adopted 2026-12-31)* lets
  a run continue in a new conversation from a summary when it nears the
  limit of the last model it can switch to (`../tools.md`, "When a
  conversation nears its model's limit"); 0 by default. `tokens_by_tier` counts the run and its children
  together, so spend can't hide in a cheap child (`../models.md` §10).
  **Where the hard budgets are checked** *(added 2026-11-16, weekly pass,
  from Codex's rollout budgets #61578–#61583; `../../sources.md`, "The
  weekly pass (read 2026-11-16)")*. `tokens_by_tier`, `cost_usd` and
  `wall_seconds` stop the run harness-side, and until now the spec did not
  say when the check runs. A check only when a call is scheduled lets work
  start after the budget is gone, because calls wait for a slot, a gate or
  a parallel sibling. The harness checks one ledger, shared by the run and
  all its children, at every **admission point**: before each model
  request, before each tool handler starts (after it has its slot), before
  a request is handed to an MCP server, and before a sub-agent is spawned.
  Then:
  - A call refused at admission gets a result with `aborted:
    budget_exhausted` and does not run. Work already running finishes and
    its result is kept.
  - A response whose own bill crossed the budget is kept in the
    transcript, not discarded. It was paid for, and the report needs it.
  - The run then ends through the final-turn steer, as
    `budget_exhausted` unless more room could not help
    (`../formats.md` §7), if the steer turn still fits in what remains of the
    run's wall time. The steer turn is the one model request admitted past
    a token or cost budget, and it allows no tools but the endings;
    otherwise the harness ends it as
    `budget_exhausted` with the last report it has. A pipeline retry
    (`pipelines.md` §7f) raises budgets as for any `budget_exhausted`.
  - The transcript records a neutral harness note ("the run's budget was
    reached"), never an interruption attributed to a person, and the run
    gets a `budget_stop` event (`triggers-and-runs.md` §10) naming the
    budget and the admission point.
  - **Tool-reported charges.** A first-party MCP server may report a
    charge for a call in the result's `_meta` (`keel/charge`: `{usd}`),
    for example a warehouse query billed by bytes scanned. The harness
    adds it to `cost_usd`, keeps it apart from model usage in `Usage`, and
    ignores it from any server whose registry entry does not set
    `reports_charges: true` (`schemas/tools.schema.json`). A negative, non-finite or malformed charge is dropped and
    logged; it never stops the run on its own. Codex lets model-request
    hooks add charges the same way (#61580). Without this a Lens run's
    `cost_usd` measures only tokens, which is the smaller part of an
    expensive analysis.
- **`outputs`**: sinks and continuations (§7).
- **`authority`**: who the run may act for (§8).
- **`concurrency`**: from `../orchestration.md` §4; held through a stage's
  settle wait (§7f).
- **`stage_defaults`**: the template's default `retry` and `settle` when
  it runs as a stage, alone or in a pipeline that leaves them unset
  (§7f).

**Execution assignment belongs in the frozen run context** *(2026-12-20)*.
`RunSpec` remains generic and `spec` remains the job declaration; these fields
are not a review-only model configuration. When a job has an optional
versioned choice assignment, the resolver chooses it once before model/tools
or sink effects and stores in the immutable execution context: draw namespace
and subject digest, alternatives, exact proportions, selected behavior and
configuration identity. The selected behavior's complete effective settings
and requested alias are also frozen. `dataclasses.replace()` cannot fill an
assignment after execution begins; `*spec` replacement replaces the entire
frozen value. No pipeline/type-dependent key is required.

The assignment lives only in that execution context, which is the harness's own
record and not part of the `RunSpec` contract: the closed `RunSpec` schema has
no field for it. The context of a pass, file worker, retry or continuation
repeats the assignment and original resolved model/provider, and its
observation links it to the immutable `RunSpec` digest. A follow-up adopts the original
cohort/profile, even when it uses its explicitly separate responder model
selection; it cannot prescribe the reviewer that produced the original run.
Missing actual provider identity or an unbound profile is a provenance or
execution defect to report, not permission to infer success. Archives include
the assignment digest and the resolved identities for successful model
executions. The profile remains a proportions draw, never size/difficulty
routing [@DEC-REVIEW-LIVE-PROFILES] [@DEC-PIPELINE-OBSERVATION].

### 3e. Deployment

[`deployment.schema.json`](../../contracts/schemas/deployment.schema.json).
The tier map, provider capabilities (`deferred_tools: native | client |
none`, cache minimum, advisor), the outside harnesses that may serve
model turns and what each tier may use of them (§3f), the global
`max_tier`, default budgets, and checks added to every template that no
template can remove. This is
where `../models.md` §10's open point ("the tier→model mapping … needs a
home") lands. It isn't in the template, because the same template should
run on Bedrock and on the Anthropic API without a new version.

### 3f. Model sources: the gateway and outside harnesses *(adopted 2026-12-31, Jonathan)*

A model turn can come from two kinds of source, and both are first
class. The deployment says which sources serve each tier; a template
never names one.

- **`gateway`**: Keel's own loop over plain model calls. The model
  gateway (strata-models in the implementation) holds the provider keys
  and the spend ledger, and Keel sends it the whole request: system
  prompt, tools, messages, sampling settings. This is the source every
  earlier section assumes.
- **`harness`**: an outside harness (Claude Code, Codex, Antigravity,
  OpenCode) signed in to its vendor's plan, reached over the Agent
  Client Protocol (ACP). The harness is used as a model source only.
  Keel holds no key and no token for it: the sign-in belongs to the
  operator's account on the machine.

**Keel owns the loop on both.** On a `harness` source the outside
harness is started with every tool of its own denied, Keel's tools
offered over an MCP server that the run's executor answers, and the
template's system prompt. A tool call it makes is held and returned to
the engine as the turn's tool calls; the engine runs the tool, through
the same grants, argument checks, completion gates and budget ledger as
on the gateway, and the result answers the held call. Nothing the
outside harness does can end a run, widen a grant or skip a completion
gate, because none of those are its to do.

**What Keel does not control on a `harness` source** is stated, not
hidden. Each outside harness is registered in the deployment (`harnesses`) with
its `control` facts:

| Fact | Values | Why it matters |
|---|---|---|
| `system_prompt` | `replace`, `append` | `append` means the vendor's own prompt, and any global rules file of the signed-in account, sit in front of ours |
| `own_tools` | `none`, `residual` | `residual` means some built-ins cannot be switched off; a run of one is refused and stops the turn |
| `parallel_calls` | `native`, `recovered`, `serial` | whether a response's several tool calls arrive as one turn, are rebuilt into one from the outside harness's log, or come one per turn |
| `usage` | `reported`, `log` | where token counts come from; `log` is read after the step and can lag |
| `thinking` | `process` | thinking lives in the outside harness's process and is lost when the conversation moves to another process |

An outside harness adds its own hidden steps and prompt text to a turn. Their
tokens are counted when reported; their content is not in the ledger.
That is the price of this source, and the reason the two rules below
exist.

**A template says what it needs; Keel refuses a source that cannot
give it.** `model.requires` takes any of:

| Capability | `gateway` | `harness` |
|---|---|---|
| `exact_prompt`: the request the model reads is the one Keel built, with nothing added | yes | only where `control.system_prompt` is `replace` and `own_tools` is `none` |
| `forced_tool_choice` | provider-dependent | no |
| `sampling`: temperature and the output token limit | yes | no |
| `batch`: a turn may park on a provider batch | yes | no; every turn is taken at once |
| `priced`: every turn has a money cost in the ledger | yes | no; a plan bills nothing per turn |
| `thinking_replay`: thinking is sent back as returned (`../tools.md`, append-only) | provider-dependent | within one process only |

`model.sources` (`["gateway"]`, `["harness"]`, or both, the default)
narrows by kind. A run whose tier has no source that meets `requires`
and `sources` is refused before its first model call with
`no_model_source`; it never runs on less than it asked for. A judge
that needs `temperature: 0`, an evaluation that must be priced, and a
template whose content may not go to a plan that keeps prompts
(`sources: ["gateway"]`) are the cases this is for.

**Tier bindings.** A tier keeps its gateway binding (`provider`,
`model_id`) and may add `harnesses`: an ordered list of members, each
`{harness, model_id, effort?, priority?}`. Members of the lowest
`priority` number are tried first; a higher number is asked only when
none of the earlier ones can take the call. Among members of one
priority, Keel draws in proportion to what each plan has left
(the smaller of its windows), so the fullest plan is used first. A
member whose plan reports nothing takes the average of those that do.
Where the deployment ranks its models by outcome, that rank multiplies
the allowance, for every caller, and a request naming no effort has one
drawn by it; members whose plan has an allowance of its own are asked
first, as listed, and are not drawn (`../review.md` §6d).
The gateway binding serves the tier when it has no members, when
`requires` or `sources` rules them all out, or under
`on_unavailable: gateway`.

**Allowance.** A plan is a shared, unpriced, rate-limited resource, so
Keel tracks it per `harnesses` entry:

- `reserve_percent` (default 10): a plan with no more than this share
  of any window left takes no new runs. It keeps room for the
  operator's own interactive use of the same sign-in.
- **Spent** is the plan's own used-up message, not a passing rate
  limit. It marks that outside harness (or that model family within it, where
  allowances are separate) for every process on the machine; one call
  every ten minutes tries it, and the first success clears the mark.
- `concurrency`: turns an outside harness may work on at once, across all
  processes, as the gateway limits turns per model. A conversation
  waiting on a tool result holds no place, so a run waiting on its own
  sub-agent cannot deadlock.
- `on_unavailable`, per tier: `wait` (default) keeps the run queued and
  goes round the members again every ten minutes; `gateway` moves the
  run to the tier's gateway binding; `fail` ends the call. A member that
  fails for another reason (the process will not start) is tried after
  the others for ten minutes. Work never moves to the gateway unless
  the tier says `gateway`, because that is the difference between
  spending nothing and spending money. A run that has waited
  `stranded_after_s` is reported `stranded` like any stage that cannot
  start (§7f).

**A run stays on the member that served it.** Its conversation is in
that process. When the conversation has to move (the process died,
another worker took the run, the member failed a call, or the member
is spent mid-run and the tier allows another), the next member starts from the transcript written out
as text, and the run records `conversation_restart` with the reason.
That is a new conversation in the sense of the append-only rule: the
earlier thinking is gone and no earlier request is edited. A context
overflow is not a reason to change member.

**Budgets without a price.** `cost_usd` cannot stop a run whose turns
cost nothing, so:

- publish rule R23 (`rules.md`): a template that a `harness` source may
  serve sets `turns` and at least one of `wall_seconds` and
  `tokens_by_tier`. `cost_usd` alone is refused.
- the ledger records, beside the zero cost, a **list cost**: the
  tokens at the gateway's price for the same model family, marked as
  calculated. Budgets do not read it. Comparisons do, so that a
  `harness` arm and a `gateway` arm can be set side by side at matched
  spend (`../eval.md`, rule 10).
- a turn with no reply within the harness entry's `turn_timeout_s`
  (default 1800, at least 60)
  fails the call, and the member is treated as failed, not spent.

**What is recorded per turn**: the tier asked for, the member that
served it (harness, model and effort), tokens in, out, cache read and
write, the thinking part of the output, the number of model requests
the outside harness made inside the turn, the model's own time apart
from the time its tools took (so that machine load is not read as model
latency; empty where the source cannot say, as for a batch), and
`source: gateway | harness`. A
run's summary carries the source of its first turn and whether it
restarted.

**Sources are compared on real work, not assumed equal.** Less control
may mean worse results, and nothing settles that but outcomes. So a
tier with both kinds of source may be drawn per subject like any other
option (`a|b`, `../review.md` §6), the draw is recorded, and the workload's own
outcome measure is reported by source and model family: findings acted
on for review, readers passed and a person's verdict for authored
artifacts. A workload keeps a `harness` member only while its outcome
per run on that member is not worse than the gateway's for the same
model family at the same effort; the first reading is
`EVAL-ACP-SOURCE-OBSERVED` and it is observational. `exact_prompt` and
`sources: ["gateway"]` are there for a template that should not wait
for that evidence.

**What a `harness` source is not.** It is not a sub-agent: nothing is
delegated to it, and it has no grant of its own. It is not a way to
hand a task to Claude Code or Codex with their own tools and loop; a
deployment that wants that registers that harness's work as an MCP tool
with a task handle (§4e), where its authority is declared like any
other tool's. And the provider's terms apply to everything sent: a plan
sign-in may log prompts and train on them, which is why `sources` is a
template field and not a deployment default.

---

## 6. Templates and params

Schema: [`template.schema.json`](../../contracts/schemas/template.schema.json).

A template is `{name, version, params, spec}`, optionally `extends` one
published parent. Versions are numbered. Drafts are mutable. Publishing
does all of this:

- flattens `extends` (objects deep-merge, arrays replace, `null`
  deletes);
- expands tool wildcards against pinned snapshots;
- resolves `version: "pinned"` continuation targets to concrete
  versions;
- generates harness tools per agent;
- runs the rules in §11;
- computes three digests: the spec, the fixed prompt text per agent,
  and each server snapshot.

After that the version never changes.

**Params are typed, and their `trust` decides where they may bind.**
Placeholders are structural (`{"$param": "issue_key"}`), allowed only in
fields the schema marks bindable. There's no string interpolation
anywhere.

| `trust` | Typical source | May bind to | Must be |
|---|---|---|---|
| `external` | event text, a PR title | an input (`inputs[].source.param`) only | — |
| `principal` | the user's question, a manual instruction | an input only | — |
| `config` | an issue key, a repo, a branch, a tier, a budget, a kinds list | config slots: workspace, context paths/kinds, model tier, budgets | constrained: `enum`, `pattern`, `subset_of`, `maximum` or `max_tier` |

Not bindable at all: `system_prompt`, `tools`, `agents`, `completion`,
`hatches`, `authority`, `monitors`, `model.max_tier`. That is
R4. It's the reason "params narrow, never widen" holds: every
config-bound param has a declared ceiling, and the fields that grant
anything take no params.

**Two consequences worth wanting:**

- **One cacheable prefix per template version.** Params never reach
  the system prompt, per-run blocks go into the opening message (§3),
  and the tools array per agent is fixed at publish (up to the
  deployment's tier map). So every run of a version shares the same
  tools-plus-system prefix, and the cache is shared across runs, not
  just within one. `Template.resolved.prompt_digest` names it.

**Prompts and report schemas are registry entries.** Both are referenced
as `{name, version}` and are immutable once created
(`POST /v1/prompts/{name}/versions`). A configuration kept in a folder
lists the entries it uses in a `registry.json`
([`schemas/registry.schema.json`](../../contracts/schemas/registry.schema.json)):
each ref maps to a file in the folder. Rule R16 checks
every ref in every template resolves, and that every report schema is a
valid JSON Schema.
- **`:render`** shows exactly what a model would be given for a set of
  params (tools array, visibility, rendered prompt, envelope with
  placeholder nonces) without running anything. It's what you diff when
  someone asks why a run behaved the way it did.

**Ad-hoc runs** (use case 0a's "just run it"): `POST /v1/runs` with
`adhoc: {params, spec}` instead of `template`. The harness publishes the
body as `adhoc.<digest>`, a content-addressed version (the same body is
the same version and shares its prompt cache), runs every rule, then
runs it. The body can reference saved tool groups and saved prompts like
any template. It needs a `runs:adhoc` permission, because it skips the
review a named template gets. It never skips a rule.
