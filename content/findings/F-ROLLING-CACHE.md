---
id: F-ROLLING-CACHE
title: "A still prefix was not enough: the conversation was never marked cacheable"
status: exploratory
evidence:
  - {ref: EVAL-REVIEWBENCH-ROLLING-CACHE, relation: supports, scope: one 19-PR Haiku run against an earlier 224-run baseline}
---
Keel keeps the system prompt and tools byte-identical and watches for collapses ([@DEC-KEEL-CACHE-COLLAPSE]), and no collapse was ever reported on review runs. Yet Haiku reviews read only 4.5 % of their input tokens from cache, because the gateway marked the system prompt and the last tool and never the conversation, so every turn paid full price for the history it re-sent. Marking the last block of the last message took a review run to 82 % cache reads and 32 % lower cost per review ([@EVAL-REVIEWBENCH-ROLLING-CACHE]).

This extends the design's claim rather than contradicting it: stability is necessary, but a low cache read ratio with no collapses means something upstream is not asking for the cache. The ratio, read per model key, is the check that finds it ([@DEC-KEEL-ROLLING-CACHE]). One run; the baseline is an earlier set of runs.
