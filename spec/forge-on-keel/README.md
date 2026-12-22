# Forge on Keel

**Forge is a set of use cases on [Keel](../keel/README.md)**: plan a
ticket, implement it, review a PR, and fix what review found. This
folder holds their templates, pipelines and triggers. The rest of
[`agent-design/`](../README.md) describes how those use cases behave:
prompts, tool contracts, formats. Forge adds no events, channels,
actions or checks of its own. It uses Keel's, which every other use
case shares. Each choice below is Forge's, made with what Keel provides.

| File | What |
|---|---|
| [`forge.coding.template.json`](./forge.coding.template.json) | base template (`runnable: false`): what plan and implement share |
| [`forge.plan.template.json`](./forge.plan.template.json), [`forge.implement.template.json`](./forge.implement.template.json) | sibling templates; neither is a mode of the other |
| [`forge.review.template.json`](./forge.review.template.json) | multi-stage review |
| [`jira-plan-implement.pipeline.json`](./jira-plan-implement.pipeline.json), [`jira-assigned.trigger.json`](./jira-assigned.trigger.json) | plan → approved → implement, started by a Jira assignment |
| [`pr-review-fix.pipeline.json`](./pr-review-fix.pipeline.json), [`pr-review.trigger.json`](./pr-review.trigger.json) | retired draft (its review stage uses the retired specialist template; the trigger is disabled): review a PR, then fix what its author approves |
| [`prompts/`](./prompts) | Forge's prompts as registered text, derived from `../system-prompts.md`: plan, implement, the delegate, the review orchestrator, the reviewer (core and wrapper together), the validator |
| [`reports/`](./reports) | Forge's report schemas, from `../formats.md` §3–§4 and `../risk.md` §2 |
| [`registry.json`](./registry.json) | which file each prompt and report-schema ref resolves to |

**Forge's choices, which Keel leaves open:**

- **Who opens the PR.** `forge.implement` run alone leaves its working
  tree for an external committer, which links the PR back. Inside
  `jira.plan-implement`, the pipeline opens it after implement ends,
  with `mcp:scm/open_pull_request` from a server bound to the stage's
  checkout. Neither Forge template grants its agents a tool that can
  push.
- **Review is direct.** Ordinary reviews use one read-only reviewer, repeated
  whole-PR passes and, above the configured large threshold, disjoint-file
  workers. There is no specialist lens or model-validator fan-out. Review
  data read from Forge/Keel is untrusted; a stage's read-only tool catalogue
  is independent of the agent named as a run target. The review
  templates in this folder are retired drafts, not deployed strata-agent code.
- **Plan approval** is gated and bound to the plan's hash, rather than
  auto-chained.
- **Review runs as the service identity**; plan and implement run as the
  person who assigned the ticket, under their delegation.

Forge's own documents still use some older words (mode, job, kind,
landing, ledger, `Task.role`); "lens" in them now reads "specialist". [`../keel/taxonomy.md`](../keel/taxonomy.md)
§10 maps each to the Keel term.

---

## What maps to what

The files are the mapping, and [`../keel/check.py`](../keel/check.py) passes on them:

| Forge | Keel |
|---|---|
| coding `implement` | [`forge.implement`](./forge.implement.template.json) |
| what Forge calls the coding modes | three templates: the base [`forge.coding`](./forge.coding.template.json) (`runnable: false`) and its siblings [`forge.plan`](./forge.plan.template.json) (read-only, `jira.comment` granted, `require_tool_called: AddComment`, strong tier) and `forge.implement` |
| plan → implement handoff | pipeline [`jira.plan-implement`](./jira-plan-implement.pipeline.json), edge gated on `plan_hash` |
| review, multi-stage | retired, non-authoritative migration draft; the accepted direct GitHub pipeline is in [`../review.md`](../review.md) |
| review → fix | retired draft: pipeline [`pr.review-fix`](./pr-review-fix.pipeline.json), approval by the PR author |
| the `analyse` entrypoint (`../data.md` §2g) | no longer Forge's: it is [Lens](../lens-on-keel/README.md), a separate set of use cases |
| "the job declares the tools; each sub-agent gets a subset" | `tools.groups` + `agents.*.grant`, R1 |
| `AddComment` absent in `implement` | declared in `tools.groups`, not granted to the orchestrator |
| AskUser `approve` → fresh execute run | continuation `execute_approved`, `carry: [approved_action, resumed_answer]`, no transcript |
| run ledger (`../orchestration.md`) | the pipeline run ([`keel/pipelines.md`](../keel/pipelines.md) §7f): stage attempts and retry policy, `waiting_on`, `settle` for the PR, child runs for spinoffs |
| tier map (`../models.md` §10 open point) | [`deployment.json`](../../contracts/examples/deployment.json) |


---

## Direct review and live configuration

The checked-in `forge.review`, `forge.reviewer` and `forge.review.multi-stage`
files are retained migration sketches, not the current GitHub reviewer. They
must not be instantiated as specialist/model-validation stages. Generic
non-review pipelines can still use sub-agents under the normal recorded
permissions. See [`../review.md`](../review.md) for the authoritative finding
format, passes, worker merge and publication contract.

Live review resolves `small` once through settings/runtime and retains the
asked-for alias and actual model/provider identity. The pipeline-module
fallback `large` is not the deployed default. The `free` model group belongs
to historical ReviewBench generation; it is not a live profile model.
`normal` is one pass and 15 ordinary slots; `extended` is exactly two
pooled passes with no ordinary cap. PR-stable profiling is off by default,
weight `1` on `normal` when off and reuses assignment through every stage,
retry, publication and follow-up. Failure retains provenance and cannot
silently fall back into the other profile. No automatic repository-guide or
retrospective-hint loader is implied by repository overviews or run knowledge.

A pull request over the size limits is split between workers and its ordinary
comments are not capped. The optional split of a mid-size one is off
(`review_split_chars` is 0, not 18,000). Workers own disjoint files, read an
oversized file in pages, and are merged by
ordinary finding rules. There is no specialist/model validator, artificial
winner matrix or per-PR size router. See `DEC-REVIEW-LIVE-PROFILES` and
`DEC-PIPELINE-OBSERVATION` for the pending runtime extensions.
