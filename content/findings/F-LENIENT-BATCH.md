---
id: F-LENIENT-BATCH
title: Batch-capable tools coincided with a 30% cost drop, but the comparison is confounded
status: exploratory
evidence:
  - {ref: EVAL-VEC-V6-LENIENT-BATCH, relation: supports, scope: six synthetic fixtures; baseline is an earlier run, not a rerun}
---
After tools accepted one item or a batch, with errors the model could resubmit, a six-fixture trial finished 6 of 6 runs in 24 turns for $0.01095, against $0.01563 for an earlier baseline (-29.9%, calculated), with no tool errors ([@EVAL-VEC-V6-LENIENT-BATCH]). The clearest single case went from budget-exhausted in seven turns to done in four ([@HYP-TOOL-BATCHING]).

The baseline predates other changes, and batching was used on only some fixtures, so the cost drop cannot be credited to batching. The design principle (lenient where intent is unambiguous, strict with resubmittable errors otherwise) is the author's, adopted before this evidence.
