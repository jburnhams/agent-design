# Tool-result format experiments

Scripts and raw results behind the token-cost, null-literal and accuracy measurements on the Formats page (`EVAL-FMT-*` records). They run on synthetic data only.

- `tabular-formats.py`: renders the same synthetic rows eleven ways and counts tokens with `tiktoken` (`o200k_base`, `cl100k_base`: OpenAI tokenizers, not Claude's).
- `tabular-accuracy.py`: 24 questions over a 120 x 8 table in nine formats, one batched request per (format, model), temperature 0. API keys come from environment variables; none are stored here.
- `nested-accuracy.py`, `render.py`: the nested/escaped-data check and the reference renderer.
- `results-*.json`: per-question results for the runs that returned data. Runs that returned nothing were not kept (see the Formats page for the list).

Provenance: copied from the private research repository at the revision named in each record's `origin`. Not yet re-run from this repository.
