# Architecture

Keel is a short chain. A **Deployment** sets the ceiling. A **Registry** holds MCP servers, saved tool groups and prompts. A **Template** at a version is a run spec with named holes and is immutable once published. A **Pipeline** wires templates together without changing them. A **Run** is one template version with the holes filled, under one principal. A **Trigger** decides when work starts, and **Outputs** (sinks, continuations, gates) decide what a run leads to ([@SRC-KEEL-SPEC]).

## Who may change what, and when

| Thing | Changed by | Can it widen authority? |
|---|---|---|
| Deployment | operators, applies to later runs | it is the ceiling |
| Registry server and tool snapshot | registry owners | only by a new template version that pins it |
| Template version | nobody; publish freezes it | no |
| Params | callers, triggers, continuations, per run | no: params narrow only |
| Delegation | the user it names | no: it caps what a template may do for that user |
| Anything the model reads | tickets, PRs, repos, tool results | no: data only |
| Anything the model calls | the model | no: every call is checked at the executor |

This table is the design's central claim about safety; its first four rows are proposals, and none of the rows has been tested by an adversarial evaluation ([@RISK-CONFUSED-DEPUTY]).

## Run lifecycle

The designed lifecycle is `queued → provisioning → running ⇄ finalizing → ended`, with `suspended` holding a gate ([@SRC-KEEL-RUN-LIFECYCLE]). The implemented engine uses a different, smaller set of states, and the two are drawn side by side below ([@FEAT-RUN-ENGINE]).

## The two trust boundaries that matter

1. **Model output is data.** A model can propose a tool call; the executor decides, checking grants, argument pins, budgets and the completion contract. No tool flag lets a server end a run ([@DEC-KEEL-GENERATED-ENDINGS]).
2. **Configuration narrows.** A param binds to a slot with a declared ceiling; a grant-bearing field takes no param at all ([@DEC-KEEL-PARAMS]).

## Authoring artifacts

Some runs produce artifact drafts. One durable lifecycle (`starter -> artifact revision -> checks -> acceptance policy -> draft`) can replace duplicate sessions, while allowing the starter, patch form, tool groups and checking policy to vary. Auxiliary state such as vectorisation's region catalogue belongs to the same replay contract as candidate lineage ([@DEC-KEEL-AUTHORING-MECHANISMS], [@FEAT-AUTHORING-ENGINE]). A result is clearly marked as judged, deterministic, metric-best or unapproved. Adoption is an authorised continuation, never something the author gets by declaring the work done.
