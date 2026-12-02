---
id: F-CACHE-COLLAPSE
title: Observing cache collapses found a harness defect that a prompt rule would not have
status: exploratory
evidence:
  - {ref: EVAL-CACHE-FINAL-TURN, relation: supports, scope: one incident and one clean re-run}
---
The final-turn steer rebuilt the tool list to allow only ending tools, changing the prompt prefix and causing a 2,158-token cache collapse on one fixture. The collapse was visible because the run records one ([@DEC-KEEL-CACHE-COLLAPSE]). The fix keeps the tools array byte-identical and enforces "endings only" when a tool executes; the re-run reported no collapses ([@EVAL-CACHE-FINAL-TURN]).

It is one defect found and fixed. It supports the design's stance that an invariant is enforced in the harness and checked by observation, not that the stance is generally better.
