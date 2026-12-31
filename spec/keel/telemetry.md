# Keel: telemetry

What Keel records about its runs, what it exports, and where it goes.
Part of [Keel](./README.md). Section numbers are shared across Keel's
files.

**Status: adopted 2026-12-03**, when the proposal backlog was cleared.
The argument and evidence for each rule are in
[`../proposals-telemetry-2026-11.md`](../proposals-telemetry-2026-11.md)
(proposal numbers in brackets), the research in
[`../../agent-telemetry.md`](https://github.com/jburnhams/prompts/blob/main/agent-telemetry.md) and
[`../../telemetry/`](https://github.com/jburnhams/prompts/tree/main/telemetry). Decision rows are in
[`decisions.md`](./decisions.md) §14a.

---

## 17. Telemetry

### 17a. One emitter, two projections [1]

The harness writes `RunEvent`s and the transcript, as before; they stay
the record that the API, the UI, pipelines and health queries read. An
exporter in the harness process turns the same calls into OpenTelemetry
spans, metrics and events. No Keel concept exists *only* in OTel: the
GenAI conventions are at Development stability, with breaking changes
queued, and have no words for gates, refusals, endings or stages.

### 17b. The mapping, pinned [2]

Exports are pinned to one commit of `semantic-conventions-genai`
(`e6658f1` at adoption), recorded as the schema URL and
`keel.semconv.commit`. A pipeline run is `invoke_agent` with operation
`invoke_workflow`; a run is `invoke_agent` with `gen_ai.agent.name` =
template and `gen_ai.agent.version` = version; a sub-agent is a nested
`invoke_agent`; a model call is `chat {model}` with cache and reasoning
usage; a built-in tool is `execute_tool {name}`; an MCP call is the MCP
client span `tools/call {name}`; waiting on a person is a `keel.wait`
child span with who answered; steers, harness notes, `cache_collapse`,
`context_overflow` and `reissued_call` are span events. Span status is
`ERROR` only for infrastructure death: a run ending with `RequestHelp` is
not an error. The full table is in the proposals file, §2. `keel.*`
names are a registry in this file, versioned with Keel; a Weaver model
can come later if validation needs it.

### 17c. Trace boundaries [3]

**Each run is its own trace**, whose root span links to the run that
caused it (previous stage, suspended run, parent). A gate can hold work
for days, and backends and tail samplers work in time windows.
`gen_ai.conversation.id` is the chat thread id when a chat started the
work, otherwise `root_run_id`, so backends that group by conversation
show the whole request. The pipeline run has a short trace of its own,
linked from each stage. Mastra's alternative (one trace per request that
survives suspension) was weighed and not chosen: it needs the original
trace to outlive the wait, which most backends do not tolerate.

### 17d. Context propagation [4]

Keel accepts `traceparent` / `tracestate` on `POST /v1/runs` and on
inbound events, and records them as a **span link** on the run's root
span, not as its parent, so §17c's one-trace-per-run boundary holds even
when an event carries an earlier run's context. Its MCP client writes
them, with filtered `baggage`, into `params._meta` on every request and
notification (SEP-414) and as headers on Streamable HTTP, which covers
stdio servers too. Sandbox commands get `TRACEPARENT` / `TRACESTATE` in
their environment; providers get the header where they record it.
Baggage holds only `keel.run.id`, `keel.root_run.id` and the tenant, and
nothing goes to servers outside the first-party trust tier. Never the
principal.

### 17e. Content [5]

Export defaults to `NO_CONTENT`: spans carry `*_ref` URIs
(`run://{run_id}/transcript#{entry_id}`) that resolve only with
`runs:transcript`, with content-derived ids for system prompts and tool
definitions. A `sandbox` deployment may export `SPAN_ONLY` content; a
production deployment may opt in explicitly; zero-retention and HIPAA
deployments cannot. Redaction and export are one exporter that **fails
closed**: a batch it cannot serialise or redact is dropped with a fixed
log line. Metric labels never carry user-supplied names: a user-configured
server or tool is labelled `custom` unless the deployment opts in.

### 17f. The transcript format [6]

The transcript is append-only JSONL of typed entries with stable ids and
parent ids: user, model and tool messages, tool results, reveals,
compactions with tokens before and after, model changes, harness notes,
waits. Two of these are named by the context policy (`../tools.md`,
"When a conversation nears its model's limit", 2026-12-31): a model
change made because the conversation neared a limit is a
`context_switch` entry with the model left, the model taken and the
size of the largest request; and a `conversation_restart` entry, with
a reason (`context`, or one of the member moves of `run-spec.md` §3f)
and the tokens before and after, marks where a new conversation
begins. The entries before a restart stay in the transcript. A
compaction entry is written only for a provider's own server-side
compaction, since the harness makes none. Every `RunEvent` with a matching entry carries `entry_id`, and
every span carries `keel.transcript.entry_id`, so a content-free trace
reaches the content in one hop. `GET /v1/runs/{id}/transcript?format=atif`
exports ATIF v1.8 with sub-agents embedded by `trajectory_id`. Memory's
transcript layer (§16e) indexes this format.

### 17g. Cost attribution [7]

Each model call's input tokens are attributed to what was new since the
previous call (a tool result, a reveal, a sub-agent report, a steer, the
user): `keel.cost.attributed_to` on usage events and the model-call span,
and a per-source total on the run outcome, beside
`keel.run.inference_calls` and `keel.run.tool_calls`. "Which MCP tool is
costing us" is the question a tool-group author can act on.

### 17h. Metrics [8]

The semconv metrics (inference duration, time to first chunk, usage
counters, tool and agent duration, MCP operation duration) plus
`keel.run.count` (by terminal outcome, template, version, deployment,
trigger kind), `keel.run.cost`, `keel.refusal.count`,
`keel.cache_collapse.count`, `keel.context_overflow.count`,
`keel.wait.duration` and the `keel.stage.blocked` gauge. **No run,
principal, session or trace id on any metric**; delta temporality by
default with a switch for cumulative backends.

### 17i. Scores [9]

A `Score` is a resource of its own (`/v1/scores`), because scores arrive
later and from elsewhere: `{name, value | label, explanation, source:
check | eval | judge | human | outcome, judge_run_id?}`, keyed by run,
model call, tool call, pipeline run or root run. Completion gates,
report validation, `../eval.md` suites, Forge's finding outcomes, Lens's
answer gate and human reactions on a delivered result all write them.
They export as `gen_ai.evaluation.result` events on the scored span
when it is still open; a score that arrives later (a human reaction, a
PR outcome) is exported as a standalone event carrying the scored span's
trace and span ids and `keel.run.id`, so late feedback still reaches the
backend.

### 17j. Storage and backends [10]

Keel's run store stays the system of record. Telemetry leaves over OTLP
to an OpenTelemetry Collector the deployment configures, which routes it
to the organisation's APM for infrastructure correlation and to an
LLM-native backend for the agent view. Keel builds no analytics backend
first; the reference deployment uses a self-hosted Langfuse (Phoenix is
the lighter alternative). If Keel later needs its own store, it copies
the wide-row ClickHouse shape Langfuse and Mastra converged on. Which
APM a given organisation runs is a deployment setting, not a design
choice: the Collector makes the design the same either way.

### 17k. The run view [11]

The Keel UI's run page renders from `RunEvent`s and the transcript, not
from the trace backend: the transcript with per-turn tokens, cost,
latency and cache hit; tool calls with arguments, status, duration and a
collapsed result; sub-agents as nested transcripts, parallel ones as
lanes; waits as visible gaps with who answered; refusals, steers and
notes inline; a header with outcome, cost by source, scores and links to
the trace and to parent and child runs; and a panel per use case (Forge:
diff, checks, findings and their outcomes; Lens: queries, rows scanned,
and the refs each claim cites). A waterfall tab is for latency work.

### 17l. Loops and alerts [12]

Three built-in monitors: the same tool with the same argument digest N
times in a row (default 3); the same error from the same tool N times in
a row; N turns with no state-changing call. Each emits `loop_suspected`
and takes its configured action (note, steer, stop). Across runs, a
template's `alerts` block (p95 cost, refusal rate, tool error rate per
server, `cache_collapse` rate, score mean) **compares the current
published version with the previous one** and links the diff. Keel
evaluates them or exports them as rules.

### 17m. Lens on Keel's telemetry, and use-case specifics [13, 14]

Two Lens templates read the run store through the query DSL: a quick one
("which tool failed most for Forge implement v4 last week, and what did
it cost") and an investigate one that reads transcripts (with
`runs:transcript`) to cluster failed runs and say why, citing run ids.
Forge writes finding outcomes and PR follow-up fixes as scores, labels
spans with repository and ticket, and puts cost per ticket in the PR
report. Lens attributes warehouse query cost and rows scanned to the run
and records its answer gate's citation check as a score.

### 17n. Build order

1. 17a, 17b, 17d, 17e: the exporter, the mapping, propagation, content
   off.
2. 17f and 17i: the transcript format and scores.
3. 17g, 17h, 17c's links.
4. 17k, 17l, 17m, which read what the steps above produce.
