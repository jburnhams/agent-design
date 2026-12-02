# Limitations and unresolved issues

- **The specification is ahead of the code.** Seven designed features have no implementation found ([@RISK-SPEC-AHEAD]), and two implemented ones disagree with the design: the run states, and the MCP protocol revision ([@FEAT-RUN-ENGINE], [@FEAT-MCP-CLIENT]).
- **Evidence is small and exploratory.** All ten executed evaluations are small: 3 to 50 items or runs, one run per cell, none held out ([@RISK-THIN-EVIDENCE]). Six test the strata-agent harness (vectorisation trials, memory, the cache); four are the table-format benchmark. None tests Keel's central stance about safety, that the harness and not the prompt enforces authority.
- **The strongest result is a narrow one.** In the deployed vectorisation trial a harnessed small model beat the same model drawing directly on every item, and lost to a traditional tracer (Potrace) on every item ([@EVAL-VEC-NOV30-DEPLOYED]). The planned comparison with a frontier model has no recorded result.
- **Authority and multi-user operation are untested.** Delegations, on-behalf-of exchange and gates are design only; strata-agent is single-owner today.
- **Some cited sources were not re-read.** Four evidence records are marked needs-verification ([@RISK-UNVERIFIED-SOURCES]).
- **Run artifacts are not published.** Evaluation results come from a narrative log; no run manifest, per-image output or trace is linked.
