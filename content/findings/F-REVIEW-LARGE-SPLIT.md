---
id: F-REVIEW-LARGE-SPLIT
title: A very large PR needs one reviewer per contiguous group of files and no comment limit; the other partitions and extra roles did not beat that
status: exploratory
evidence:
  - {ref: EVAL-REVIEWBENCH-LARGE-PR, relation: supports, scope: 55 PRs over a 1 500-line or 40-file gate, one run per arm, one reviewer model}
---
On 55 PRs over the size gate, one reviewer reading the diff in pages found 27.3 % of the known issues; cutting the files in patch order into at most 8 groups, with one reviewer each limited to its own files, found 46.7 % at 96.0 % precision (paired +16.3 points, t 6.55) for $0.14 a PR against $0.055 ([@EVAL-REVIEWBENCH-LARGE-PR]). The gain grows with size: +4.5 in the smallest quarter of these PRs, +25.5 in the largest. Grouping by directory (-5.5 against contiguous, t -2.2) or by producers and consumers (-1.6) did not help; an added whole-PR reviewer for contracts (+2.1, t 0.9), a generic extra reviewer (+3.0, t 1.4) and a grid of roles (3.4 times the cost) stayed within noise.

The comment limit decides the score: with a limit of 10 every arm landed at 22 to 26 %, because a very large PR holds many more than 10 real issues (median 22, one with 114). A proximity merge that keeps up to 20 candidates scored 33.9 %; no limit 46.7 %. Whether a maintainer wants 28 comments on a very large PR is not measured; the live review (strata-agent #85) posts with no limit and a setting limits it.

Caution: one run per PR per arm; the benchmark rewards every real finding; same-family reviewer and judge; the judge matcher needed retries on PRs with about 56 or more findings.
