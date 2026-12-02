---
id: plan-implement
title: A ticket is assigned; plan, then implement
summary: The designed path for a coding use case. Only the middle of it exists in code today.
steps:
  - {actor: trigger, action: "An issue is assigned to the bot. The trigger runs as the person who assigned it, and only if they hold a delegation for this pipeline.", features: [FEAT-TRIGGERS, FEAT-DELEGATION-OBO], decisions: [DEC-KEEL-OBO]}
  - {actor: harness, action: "The pipeline run is created. The plan stage's spec is resolved for this principal and deployment, and each MCP server's tool list is checked against its pinned digest. A mismatch refuses the run before any model call.", features: [FEAT-TOOL-SNAPSHOTS, FEAT-PIPELINES], decisions: [DEC-KEEL-TOOL-SNAPSHOTS, DEC-KEEL-NO-LEDGER]}
  - {actor: agent, action: "The plan agent reads the ticket in a read-only workspace and ends through a generated ending tool with status planned and a fixed list of acceptance criteria.", features: [FEAT-ENDING-TOOLS, FEAT-FROZEN-CRITERIA], decisions: [DEC-KEEL-GENERATED-ENDINGS, DEC-KEEL-FROZEN-CRITERIA]}
  - {actor: person, action: "The edge into implement is gated: the assignee or reporter must approve that exact plan, bound to its hash. The run suspends until they do.", features: [FEAT-GATES], decisions: [DEC-KEEL-OUTPUTS]}
  - {actor: agent, action: "The implement agent edits the checkout. When it finishes, the completion check fails unless its report accounts for every frozen criterion with the text unchanged; a failure returns to the model and the run continues.", features: [FEAT-FROZEN-CRITERIA, FEAT-RUN-ENGINE], decisions: [DEC-KEEL-FROZEN-CRITERIA]}
  - {actor: agent, action: "The agent ends by calling an MCP tool bound to the workspace that commits, pushes and opens the pull request as the user. Keel itself knows nothing about pull requests.", features: [FEAT-WORKSPACE-BINDING], decisions: [DEC-KEEL-NO-PRS, DEC-KEEL-FINISHERS]}
  - {actor: harness, action: "Sinks on the pipeline update the ticket: one transition when the run ends, another when the pull request merges, which the stage waits on.", features: [FEAT-SINKS-CONTINUATIONS], decisions: [DEC-KEEL-NO-LEDGER, DEC-KEEL-OUTPUTS]}
---
Source: the first worked use case in [@SRC-KEEL-SPEC] (README §0c), with the ending and output decisions that shape it. The right-hand badges show what exists in strata-agent today; most of the chain around the engine does not.
