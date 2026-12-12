---
id: F-REVIEW-REPEATED-PASSES
title: A second independent review pass finds about ten points more of a benchmark's known issues on PRs over about 11 000 characters; a third finds almost none
status: exploratory
evidence:
  - {ref: EVAL-REVIEWBENCH-PASSES, relation: supports, scope: 57 PRs in six languages, one run per arm, one reviewer model}
---
Running the same reviewer twice and pooling the findings took recall from 41.6 % to 52.4 % (paired +10.3 points, t 2.76) at 1.9 times the cost and 2.3 points lower precision; a third pass moved it to 52.8 % ([@EVAL-REVIEWBENCH-PASSES]). The gain sits in the larger diffs: no gain under about 11 000 diff characters (+0.7), about +15 above 11 000. A second look that is told what the first pass found, or told which changed files it never read, did worse than a plain repeat (+2.9 to +3.9, not significant) at 77 to 113 % more cost: a second reviewer that starts fresh finds different things, and one that starts from the first answer mostly agrees with it.

The practical reading is a profile, not a default: one pass for the normal review, two for a tier that is allowed to cost twice as much. Cutting a diff over 15 000 characters into contiguous groups, one reviewer each, matched two passes on recall (-2.0, t -0.6) and gained 4.2 points of precision for about 25 % more cost; the size breakdown suggests splitting from about 18 000 characters, but that was not tested as a rule.

Caution: one run per PR per arm, about 14 PRs per size quartile, same-family reviewer and judge.
