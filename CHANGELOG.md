# Changelog

## 2026-12-02

**Keel flagship site (first draft)**

- **New** `design.yaml`, `content/`, `data/` (19 decisions, 23 features, 6 evaluations, 7 hypotheses, 10 sources, 12 components, requirements, risks), `contracts/` (Keel schemas, OpenAPI, examples with placeholder hosts), `schemas/`, `tools/` (validator and tests, data build), `site/` (strata-react, hash routes), CI and Pages workflows.
- Decisions were extracted from the Keel decision log; evaluation numbers from the strata-agent progress log at a pinned revision; implementation status from reading strata-agent source.
- Found while extracting: the engine's run states and MCP protocol revision differ from the design (recorded as such).
