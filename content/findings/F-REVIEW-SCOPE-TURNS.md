---
id: F-REVIEW-SCOPE-TURNS
title: A wider review scope with a turn target raised recall and cut turns on a benchmark, at equal precision
status: exploratory
evidence:
  - {ref: EVAL-REVIEWBENCH-PROMPT-V3, relation: supports, scope: 43 PRs, one run each, one reviewer model; scope and turn wording changed together}
---
Adding maintainability, test-gap, reliability and false-documentation findings (marked minor when small), a pass over every changed file, batched reads and a target of about 12 turns raised ReviewBench recall from 24.5 % to 30.9 % on the held-out test PRs, cut turns from 18.1 to 11.2 and cost per review from $0.026 to $0.018, with precision unchanged (91.2 % to 90.6 %); the dev set agreed (score 0.351 to 0.430) ([@EVAL-REVIEWBENCH-PROMPT-V3]).

Two cautions. The two changes (scope, turns) went in together, so neither is credited alone. And the benchmark's known issues are about three quarters low severity, so it rewards small real findings that a product may not want posted; the reviewer core's "do not flag" rules (`spec/system-prompts.md` §4, which `spec/review.md` §4 points to) are a product policy, and this result says what that policy costs on this benchmark, not that it is wrong. Four repeats of three PRs spread the score by 0.05 to 0.08, so single-run differences below about 10 % mean nothing.
