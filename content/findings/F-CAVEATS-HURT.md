---
id: F-CAVEATS-HURT
title: Adding "only if" caveats to a feedback tool made light models stop using it
status: exploratory
evidence:
  - {ref: EVAL-RETROSPECT-AB, relation: constrains, scope: twelve calls in total; two light models}
---
For the `Retrospect` tool, the current wording got every call right, while adding "only if / skip" caveats to the tool description or the system prompt dropped recall of worthwhile signals to 0 of 2 on both models ([@EVAL-RETROSPECT-AB]). The wording was left unchanged. With twelve calls this supports keeping one wording and says nothing about tool descriptions in general.
