# Keel: the query DSL and the metrics layer

What Keel's query DSL must express for Lens, how measures and joins are
defined, and who writes the definitions. Part of [Keel](./README.md).
Section numbers are shared across Keel's files.

**Status: adopted 2026-12-03**, when the proposal backlog was cleared
(Rill proposals 1, 2, 10, 11, 12 and Hex proposal 2). What exists today
is Jonathan's (2026-11-12): a query DSL that is a **subset of SQL**,
parses to and from SQL, carries **field mapping and policies** served as
**MCP metadata**, and has no joins; the agent writes both the DSL and
SQL. This file is the target for extending it. The argument and evidence
are in [`../proposals-rill-2026-11.md`](../proposals-rill-2026-11.md)
(R-numbers) and [`../proposals-hex-2026-11.md`](../proposals-hex-2026-11.md)
§2 and §2a (H2); the research is in
[`../../data-agents/rill/`](https://github.com/jburnhams/prompts/tree/main/data-agents/rill) and
[`../../data-agents/hex/`](https://github.com/jburnhams/prompts/tree/main/data-agents/hex).

---

## 19. Query DSL

### 19a. The rule for extending it

Add to the DSL only what the harness can check, compile, edit or
explain, and what SQL text cannot say or says in too many ways to check.
Keep it SQL-shaped so the round trip holds: a measure is a virtual
column used through `MEASURE(name)`, not a new clause language. Every
query, however written, passes through the DSL, so mapping and policy
always apply, which is what makes Keel's source rules a control where
Hex's are only steering. A canonical serialised form gives each query a
stable hash for provenance, caching and re-query.

### 19b. Metrics definitions [R1, R11, H2]

A **metrics definition** is MCP metadata beside the field mapping, in
whatever form the mapping already uses (a resource per definition such
as `metrics://warehouse/orders`, or `_meta` on the query tool). It names
one DSL source and declares:

- a **time dimension** with grains, a calendar (`first_day_of_week`,
  `first_month_of_year`) and a time zone;
- **dimensions** with descriptions and visibility (`public`,
  `internal`, `private`), so a helper field can feed a measure without
  being offered to the agent;
- **measures**: an expression over mapped fields, unit, format,
  description, optional `approx_expr`, optional boolean filters, or a
  formula over other measures, and a **`rollup`** rule;
- **semi-additive** measures (`over: date, pick: max`), so a balance is
  never summed across days;
- **relations** with cardinality (§19d);
- **views**: named subsets of fields that are also what a policy may
  grant;
- `instructions`, rendered into the opening message's context block
  under the server's trust tier, never as instructions in a result.

Keel pins each definition by digest in the server snapshot, so a changed
definition is drift like a changed tool description, and a run records
which definition versions its figures used. Policies stay authoritative:
a definition only names and describes, never widens access. Lens's data
overview lists metrics first, and `DescribeSource` on a definition
returns it whole. A deployment without definitions loses nothing: Lens
uses the overview and SQL as before.

### 19c. Extensions

**Tier 1, adopted** (what metrics, provenance, narrowing and re-query
need): named measures re-aggregated only as their `rollup` allows (sum
of sums; min of mins; averages and ratios from their parts; last value
across time for semi-additive; nothing for distinct counts or
percentiles unless backed by a mergeable sketch), with
`measure_reaggregated` listing the allowed wraps; a two-level aggregate
only with an explicit inner grain whose empty periods the compiler fills
(`sparse_inner_grain` otherwise); a typed **time bucket** normalised from
each dialect's `date_trunc`; a typed **time range** with a resolved
absolute output and an "as of latest" anchor; **comparison ranges** with
`__prev`, `__delta` and `__ratio` computed by the layer (DSL only;
validated non-overlapping and of similar length); and the **filter as a
typed tree**.

**Tier 2, adopted** (what makes results trustworthy): top-N with an
"Other" remainder only for additive measures; a **spine** that fills
missing buckets on purpose; exact or approximate per measure, recorded
per figure; and **query limits as policy** (`require_time_range`,
`max_time_range_days`, row limits), enforced before SQL is rendered.

**Not adopted now:** window measures, pivot and `having` on measures.
Reopen when a Lens question in `../eval.md` Suite 4 needs one.

The prompt says: for comparisons, top-N with a remainder and gap-filled
series, use the DSL.

### 19d. Joins [H2 §2a]

The DSL gains joins under six rules, each closing a named failure:

1. **Only along declared relations.** The agent names a relation or a
   field reached through it (`orders.customer.region`) and the compiler
   writes the `ON`; anything else is `undeclared_join`.
2. **Cardinality is verified, not trusted.** At publish and on a
   schedule the "one" side's key is checked unique and the null-key rate
   recorded; a failing relation is disabled (`relation_unverified`).
3. **Joins may not change the grain.** `many_to_one` and `one_to_one`
   are always allowed; a base measure across `one_to_many` compiles as
   aggregate-then-join or is refused (`fanout_risk`); `many_to_many` is
   never joined directly.
4. **Outer by default, with the loss counted** (`unmatched_rows`);
   `INNER` only for a declared, verified `required` relation.
5. **A runtime row-count assertion** on lookup-only joins
   (`fanout_detected` aborts and disables the relation).
6. **Policy per table, before the join**, so a join cannot widen access
   or use a hidden field as a filter oracle.

Hex's proposal file §2a has the remaining detail (cross-source joins,
classification).

### 19e. Provenance is the DSL query [R2]

Every `table://` minted from a query records in `produced_by` the parsed
DSL query, the rendered SQL, the policy set by version, the definition
versions, and the **resolved absolute time range**. `answer.v1`'s claim
keeps `sql` and gains an optional `query`. "Last 30 days" is then
reproducible next week, and "would another user see the same number" is
answerable.

### 19f. Who writes definitions [R12]

1. **An agent drafts, a person merges** (first): a `lens.define`
   template reads the mapping, schema and column profiles, drafts a
   definition with the time dimension and dimensions filled in
   deterministically, compiles each measure and runs a probe query,
   drops what fails, and opens a pull request on the repo that holds the
   metadata.
2. **Every definition carries tests**: example queries with expected
   results or invariants (non-negative, parts sum to the total for
   additive measures), run on change and in Suite 4.
3. **Grown from usage**, once runs accumulate: a consolidation in
   `propose` mode (`memory.md` §16g) proposes a measure when the same
   aggregate over the same field recurs across at least two distinct
   users.
4. **Promoted from accepted answers**: an accepted answer's DSL query
   becomes a verified query on the definition.
5. **Imported** from dbt MetricFlow, Cube, LookML or Snowflake semantic
   views when a deployment has a layer.

None of these lets an agent change a definition in place.

### 19g. Build order

1. Provenance (§19e), useful without the rest.
2. Tier 1 and metrics definitions as MCP metadata, with `lens.define`
   and tests.
3. Joins (§19d), then tier 2.
