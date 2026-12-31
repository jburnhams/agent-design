# Keel: context, goals and boundaries

Keel is the platform layer under a family of agent use cases: data models, rules and an API for defining agents, running them, wiring them together and starting them from events. It knows nothing about tickets, code or reports. Use cases such as Forge (plan, implement and review a ticket) and Lens (answer a data question) are configurations built on it.

## The problem

An agent that runs unattended for minutes or hours fails in ways a chat session never shows. It runs out of budget halfway, ends without saying what it did, asks a person who is not there, acts for a user who never agreed to it, or leaves a half-finished change behind. Prompts alone cannot rule these out. Keel's position, argued decision by decision in [Decisions](#/decisions), is that anything that must hold is enforced by the harness (a schema, a check at the executor, a budget ledger) and the prompt only describes the job. That is a design stance of the author, not an established result; where it has been tried it is labelled with how little evidence exists.

## Goals

- A run always ends in a named status with a report, including when it exhausts a budget or a tool fails ([@REQ-UNATTENDED]).
- Configuration can narrow what a run may do and never widen it ([@REQ-AUTHORITY-NARROWS]).
- A run survives restarts and long waits, including waits on a provider batch ([@REQ-RESUMABLE]).
- The prompt prefix stays identical across a run so caching works ([@REQ-STABLE-PREFIX]).

## Non-goals

- Keel has no concept of a pull request, a ticket or a dataset. Those arrive as MCP tools and typed inputs ([@DEC-KEEL-NO-PRS], [@DEC-KEEL-ONE-VOCABULARY]).
- Pipelines are paths. No loops, parallel branches or joins; fan-out lives in sub-agents.
- Keel is not a model host. [strata-models](https://github.com/jburnhams/strata-models) owns the GPU, provider keys, spend limits and the batch API. A deployment may also take model turns from outside harnesses on plan sign-ins; Keel still owns the loop and the tools ([@DEC-KEEL-MODEL-SOURCES]).

## What exists

The design in this repository is larger than the code. The [Implementation](#/implementation) page lists each feature with its design status, implementation status and evidence level separately, from a reading of the code at a pinned revision. In short: the run engine, tool groups, completion gates, batch parking, artifact store and the feedback tools exist in [strata-agent](https://github.com/jburnhams/strata-agent) ([@SRC-STRATA-AGENT-CODE]). Its milestone list covers a narrower scope ([@SRC-STRATA-AGENT-PLAN]). Recent runtime work adds per-run MCP tool snapshots, a shared budget ledger and an approval edge in the vectorisation gallery ([@FEAT-TOOL-SNAPSHOTS], [@FEAT-BUDGET-LEDGER], [@FEAT-GATES]).

## Constraints

- **Product constraint, author-owned:** Keel runs unattended on MCP servers and containers, so interactive patterns such as run-time approval are translated into approval at publish time and enforcement in the harness.
- **Product constraint, author-owned:** Keel holds no provider keys. Paid model access goes through strata-models ([@FEAT-BATCH-PARKING]); an outside harness on a plan sign-in keeps its own sign-in, which Keel never reads ([@DEC-KEEL-MODEL-SOURCES], [@FEAT-ACP-MODEL-SOURCE]).
