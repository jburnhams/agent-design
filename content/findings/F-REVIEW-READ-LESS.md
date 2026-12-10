---
id: F-REVIEW-READ-LESS
title: "Telling the reviewer that every result is re-sent cut its turns and cost; new tools mostly went unused"
status: exploratory
evidence:
  - {ref: EVAL-REVIEWBENCH-READ-LESS, relation: supports, scope: 57 PRs in six languages, one run each, one reviewer model; tools and paragraph not separated}
---
A prompt paragraph that says each tool result stays in the conversation and is re-sent every turn, so read what you need and not whole files, together with a definition-lookup tool, a file-outline tool and grep context lines, took reviews from 15.0 to 12.8 turns and 16 % lower cost at unchanged recall (41.6 % both) ([@EVAL-REVIEWBENCH-READ-LESS]). The models called the new tools about once a run, so most of the change is probably the paragraph: telling a model what a read costs works where offering a cheaper read mostly does not.

The structural versions of the same idea lost: making the first read of a long file return its outline, or returning only unseen lines, lowered recall; shrinking the default read window won on one set and lost on two others. The `Complete`-time findings list stayed better than a running list of recorded findings, which added tool calls and turns for no recall. A change chosen on three screening PRs failed twice: screens select, so confirm on at least 50 PRs, one run each, not on the PRs that were screened.
