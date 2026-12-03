# Where `spec/` came from

`spec/` is the full design (Forge, Keel, Lens) as it stood in the private research repository
`jburnhams/prompts`, folder `agent-design/`, at commit
`d77fe5e5390349dca9d80db330a10bfe5cb02181` (main after prompts #58, "Clear the design proposal
backlog", merged 2026-12-03). It was moved here on 2026-12-03; from then on this repository is the
design's only home, and `prompts` keeps the research.

## What changed in the move

- **Layout kept.** `prompts/agent-design/<path>` is `spec/<path>`, except Keel's contracts, which
  already lived in this repository and are not duplicated:
  - `agent-design/keel/schemas/` is `contracts/schemas/` (byte-identical),
  - `agent-design/keel/examples/` is `contracts/examples/` (identical except one placeholder host in
    `warehouse.mcp-server.json`, now `mcp.warehouse.example.com`),
  - `agent-design/keel/openapi.yaml` is `contracts/openapi.yaml` (identical except the placeholder server URL,
    now `agents.example.com`).
- **Links.** Links between design files were rewritten to the new paths. Links to research files
  (`../agent-*.md`, source folders, `leaked/`, `changelog.md`) now point at
  `https://github.com/jburnhams/prompts/blob/main/...`; that repository is private, so only its owner
  can follow them. No other text changed.
- **`keel/check.py`** reads schemas, examples and the OpenAPI from `contracts/`; run it as
  `python3 -I spec/keel/check.py` (CI does, see `.github/workflows/pages.yml`).
- **Edits made with the move:** a one-line note at the top of `README.md`; in `keel/decisions.md`
  §14a, the "Name and layout" row records where its folders now live and a new "Design home" row
  records the move.

## Parity at the move

Checked file by file against `prompts` at the commit above: 110 source files, of which 71 are
byte-identical here, 33 differ only in link targets (text equal once every link target is blanked),
and 6 differ as listed above (`README.md` note; `keel/README.md` links and run command;
`keel/check.py` paths; `keel/decisions.md` rows; the two placeholder hosts). None missing; the only
extra file is this one. `check.py` gives the same result in both places (8 templates, 3 pipelines,
1 saved tool group, 24 examples, 0 errors, 0 warnings).

## History

The design's earlier history is in `prompts`: `git log -- agent-design/` there, and its
`changelog.md`, which logged design changes alongside research passes up to 2026-12-03. Decisions
keep their record in `keel/decisions.md` §14a and Forge's log in `README.md`.
