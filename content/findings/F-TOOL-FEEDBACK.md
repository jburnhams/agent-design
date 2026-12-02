---
id: F-TOOL-FEEDBACK
title: Showing a small model where the remaining error is cut its turns by a fifth
status: exploratory
evidence:
  - {ref: EVAL-VEC-V8-V8B, relation: supports, scope: four engravings, one run per arm, not held out}
  - {ref: HYP-TOOL-FEEDBACK, relation: motivates, scope: the hypothesis this pilot motivates}
---
Adding per-region quality gaps, a ranked list and paging to the scene inspector took total turns from 16 to 13 (-18.8%) and cost from $0.01163 to $0.01010 (-13.2%) on four real engravings, with a mean IoU change of +0.0037 ([@EVAL-VEC-V8-V8B]). The effect on the largest case is the informative one: on the 116-region engraving the model used the new ranking to upgrade regions it could not previously see, gaining +0.0124 IoU.

**What this does not show.** n=4, one run each, no variance, nothing held out, three changes bundled, and in the earlier v8 run Potrace scored higher than the harness on both items it was compared on. It is a reason to run the ablation, not a result.
