# agent-design

Evidence-led designs for agent systems, published as a static site. The first design is **Keel**, a resumable execution platform for tool-using agents: its architecture, decisions with rejected alternatives, evaluations with their limitations, and what is actually implemented.

- **Site:** built from the records in this repository and deployed to GitHub Pages by `.github/workflows/pages.yml`.
- **Implementation:** [strata-agent](https://github.com/jburnhams/strata-agent) (Keel Core) on [strata-models](https://github.com/jburnhams/strata-models). The design is larger than the code; `data/implementation/` says which parts exist, from reading the code at a pinned revision.
- **Status:** draft pending owner review (`published: false` in `design.yaml`). All evaluations are exploratory.
- **Standard:** repository layout and evidence rules follow the design repository standard; see [AGENTS.md](./AGENTS.md).

```bash
npm install
npm run validate   # schemas, reference graph, citations, evidence rules, publication-safety scan
npm test           # the validator's own tests
npm run dev        # build data and serve the site
npm run build      # validate, build data, build site into dist/
```

Layout: `content/` prose, `data/` canonical records (YAML), `contracts/` the Keel JSON Schemas, OpenAPI and examples, `schemas/` validation schemas for the records, `tools/` validator and data build, `site/` the strata-react presentation.

Research and processing happen in a private repository; this one holds the polished output. Evidence from there is cited as provenance, marked `private`.
