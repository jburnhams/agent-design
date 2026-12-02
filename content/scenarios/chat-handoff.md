---
id: chat-handoff
title: A chat question starts cheap and hands over to a stronger agent
summary: The data-analysis use case, designed to spend little unless the question turns out to be hard.
steps:
  - {actor: person, action: "A user sends a chat command. The trigger runs as the invoker, minting a session delegation scoped to this one pipeline run.", features: [FEAT-TRIGGERS, FEAT-DELEGATION-OBO], decisions: [DEC-KEEL-OBO]}
  - {actor: agent, action: "The entry stage runs on an economy tier with four tools. If the question is harder than it looks, it ends through a handoff reason instead of guessing.", features: [FEAT-DEPLOYMENT-TIERS, FEAT-ENDING-TOOLS], decisions: [DEC-KEEL-GENERATED-ENDINGS]}
  - {actor: harness, action: "The handoff reason is a declared edge. The harness starts the investigate stage on a standard tier with every source and the full tool set, and announces it to the thread.", features: [FEAT-PIPELINES], decisions: [DEC-KEEL-OUTPUTS, DEC-KEEL-NO-MODE]}
  - {actor: harness, action: "The investigate stage can still query the warehouse as the user, because the session delegation outlives the chat request.", features: [FEAT-DELEGATION-OBO], decisions: [DEC-KEEL-OBO]}
  - {actor: harness, action: "A sink targeting the thread posts the answer whichever stage produced it, with a line listing sources that could not be read.", features: [FEAT-SINKS-CONTINUATIONS, FEAT-UNREAD], decisions: [DEC-KEEL-UNREAD]}
---
Source: the fourth worked use case in [@SRC-KEEL-SPEC] (README §0d). Nothing in this scenario has been run end to end; it is a design scenario.
