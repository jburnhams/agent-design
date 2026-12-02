---
id: F-HARNESS-VS-POTRACE
title: A harnessed small model beat direct drawing on every item and a classical tracer on none
status: exploratory
evidence:
  - {ref: EVAL-VEC-NOV30-DEPLOYED, relation: constrains, scope: six items, one run per cell, one day's build}
---
Across two synthetic items and four scanned engravings, Haiku steering the harness reached IoU 0.70 to 0.96, against 0.11 to 0.66 drawing SVG directly; Potrace scored 0.82 to 0.97 on the same items ([@EVAL-VEC-NOV30-DEPLOYED]). Direct drawing produced a cartoon of an engraving. The harness output had 14,496 to 44,059 segments on the scans, so its raster agreement came with an SVG nobody would edit, and two scan runs ended blocked.

This is the result that most limits the design's claim: on these items the harness has not yet earned its complexity over a classical baseline. The planned comparison with frontier models and an editability measure ([@SRC-VECTORISATION-SPEC]) is what would settle it ([@HYP-HARNESS-VS-DIRECT]).
