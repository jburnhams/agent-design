# Keel: views (MCP Apps)

How Keel shows interactive views from MCP servers, as a client, a host
and a server. Part of [Keel](./README.md). Section numbers are shared
across Keel's files.

**Status: adopted 2026-12-03**, when the proposal backlog was cleared.
The Keel ecosystem owns most of the agent, the UI and the MCP servers,
and aims to use the breadth of the MCP Apps spec (Jonathan, 2026-11-12),
so the Keel UI is an MCP Apps host. The argument and evidence for each
rule are in
[`../proposals-mcp-apps-2026-11.md`](../proposals-mcp-apps-2026-11.md)
(proposal numbers in brackets); the research is in
[`../../mcp-apps/`](https://github.com/jburnhams/prompts/tree/main/mcp-apps) and
[`../../agent-interactive-views.md`](https://github.com/jburnhams/prompts/blob/main/agent-interactive-views.md).

---

## 18. Views

### 18a. As a client

- **`structuredContent` is minted as an artifact** [1]
  (`../artifacts.md` §8): the model sees `content`'s projection; the
  payload becomes a `table://` or `artifact://` ref and never enters
  context; a mounted view gets the full result.
- **`visibility` is honoured and the view is pinned** [2]. At
  `:discover` an absent visibility means `["model", "app"]`. A tool
  whose explicit visibility lacks `"model"` is recorded `app_only`, and a
  `ToolRef` naming it is refused at publish, so it is never in an agent's
  grant. `_meta.ui.resourceUri`, `_meta.ui.visibility` and the digest of
  the `ui://` HTML join the per-tool digest: a tool that gains a view,
  turns app-only or changes its view's code is `tools_drift`.
- **The UI extension is declared per run** [3]. A template with
  `views: true` (runs started from the Keel UI, or from another host if
  §18f allows) sends `io.modelcontextprotocol/ui` in its request
  capabilities; Jira, PR and Slack-started runs do not. Under
  `2026-07-28` capabilities travel per request, so one deployment serves
  both from the same servers.
- **A view is a run artifact** [4]. A call to a tool with
  `_meta.ui.resourceUri` in a run that declared the extension records a
  `view` artifact (`view_id`, server, tool, call id, resource URI and
  digest, display mode, arguments, result with its `structured` ref,
  `first_party`) in `Run.outcome`. The UI mounts views from these
  records, so a reopened run, chat or pinned dashboard shows the same
  view on any device.

### 18b. As a host [5]

- **Origins.** Each server's views get a stable origin
  `{sha256(server_id)[:32]}.views.<keel-domain>`, served by Keel with CSP
  as HTTP headers, in a single sandboxed iframe streamed from a
  host-served endpoint (`allow-scripts allow-same-origin`; no
  `allow-downloads`; no `allow-forms` unless declared). Views of two
  servers never share an origin.
- **CSP.** The spec's default plus declared domains, filtered by a
  deployment allow-list, with `form-action 'none'`. First-party views
  get the default only.
- **Bridge.** The UI uses the `ext-apps` `AppBridge`; a Keel endpoint
  proxies the view's `tools/call` and `resources/read` through Keel's MCP
  client, so every view call takes the agent's authority, snapshot and
  audit path (§18d).
- **Capabilities offered.** `serverTools`, `serverResources`,
  `openLinks`, `downloadFile`, `logging`, `message`,
  `updateModelContext`, `clipboardWrite`; inline, fullscreen and pip.
- **Trust tiers.** *First-party*: a Keel-owned server whose template
  digest is pinned in a published snapshot. *Third-party*: everything
  else. The tier decides CSP, sampling, how `ui/message` is treated and
  whether app tools need approval.
- **Deployment policy**: which servers may render, the domain
  allow-list, a template size cap (5 MB).
- **Where views render**: chat, run pages and pinned dashboards in the
  Keel UI. Slack and Teams link to the run page for the interactive
  version.

### 18c. What a view and the agent say to each other

- **First-party views** [6], in this order: `ui://lens/answer` (claims,
  each figure expanding to its query and table, charts inline),
  `ui://keel/vega` (any spec `../data.md` §2e accepted, bound to a cited
  `table://`), `ui://keel/table` (sort, filter, page, profile),
  `ui://lens/progress` (a running investigate stage, pip),
  `ui://forge/plan` (approve or request changes, bound to the plan
  digest) and `ui://forge/review` (findings by risk tier, linked to
  hunks). `content` is a summary, never rows; the model writes a spec
  and a binding, not data; every view has a text fallback and a link.
- **The agent drives a live view** [7]. In an interactive run a
  first-party view's app tools (`set_filter`, `highlight`, ...) appear
  to the agent as a dynamic group `view:<view_id>/<tool>`, added on mount
  and removed on teardown. Read-only tools on first-party views need no
  approval; anything else, and every third-party view tool, asks the
  user. Limits: 64 tools, 45 s a call, 100,000 characters of result.
  Never in hands-off runs, never in a published snapshot.
- **View to agent** [8]. `ui/update-model-context` becomes a pinned,
  size-capped view-state block framed with its view and server, last
  write wins, dropped on teardown, untrusted for third-party views.
  `ui/message` is a user turn only when the user clicked in a
  first-party view, recorded "via view X"; for third-party views it
  prefills the input (8,000 characters, no automatic sends, a cooldown
  after a decline). An "Approve" in `ui://forge/plan` is an `approve`
  answer bound to the plan digest.
- **Sampling** [12]: first-party views only, economy tier, no tools,
  charged to the run's budget. Third-party views get none.

### 18d. Traffic a view starts [9]

Every view call runs as the run's principal under the run's delegation,
never wider; app-only tools are read-only unless a template names them
as writes with an approval. View calls count against the run's budget
and a per-view rate limit as `view_call` events, and are in the run
record. A view's callbacks are bound to the run (or view), the server
and the tool that opened it, and every `table://` a view pages is
checked against that run's artifacts.

### 18e. Supersession, state, downloads and standing views

- **Supersession** [10]: older views with the same `(server, resourceUri,
  view key)` (the key minted by the server in `_meta`) are greyed, and
  their context updates, messages and app tools refused.
- **State** [10]: a host-provided app-only `keel/view_state` get/put,
  keyed by `(run, view_id)`, stored server-side and in the run record.
- **Downloads** [11]: `ui/download-file` with a `ResourceLink` to an
  artifact resolves through `../artifacts.md` §6 with the user's
  authority and a confirmation; no large blobs over `postMessage`.
- **Standing views** [13]: a saved call (server, tool, arguments,
  principal) can be pinned in the UI and opens without a prompt; a
  trigger's output becomes a pinned dashboard that remounts the latest
  run's view. Tools used this way accept `{}`.

### 18f. Other hosts [14]

*Decided by Jonathan, 2026-12-03.* Keel's first-party servers may be
reached by Claude, ChatGPT, VS Code, Microsoft 365 Copilot and Cursor as
a remote endpoint (Streamable HTTP, OAuth), **opt-in per deployment and
off by default**. The invoker's delegation is minted from the host's
OAuth identity; row previews leaving through a third-party host are
capped per deployment.

- **Standard first, Keel extras only through `_meta`.** Every Keel MCP
  server, first-party views included, follows the MCP spec and the MCP
  Apps extension and works in any standard harness or host. Anything
  Keel-specific (artifact refs beside `content`, pinning digests,
  provenance, view keys) travels in `_meta` or an advertised extension
  and is optional: a host that ignores it still gets a correct tool,
  result and view. This is `tools-and-agents.md` §4a's rule applied to
  views.
- **Not the public internet by default.** Reaching other hosts does not
  need a public endpoint and Keel discourages one: a deployment exposes
  its servers on its own network (a private address, a VPN, an
  organisation's connector gateway or a host's private-connector
  option). A public internet endpoint is never a default, needs an
  explicit deployment setting, and is flagged in the deployment's
  review.

**If other hosts are on** (Rill proposal 7, Hex proposal 5, adopted
2026-12-03 with this section): app-only tools have minimal schemas and are
listed only when a view is served; view URIs are content-hashed with a
catch-all template that serves the current bundle; `content` is a
summary, never rows; argument decoding is tolerant only as a retry after
schema validation fails; client identity is recorded, never trusted to
select a code path; charts are metered with queries; long runs use
start, get and continue on a handle (`get` with a wait hint, `continue`
refused while running), or the `2026-07-28` task extension where the
host supports it; each chart has a ref and a PNG-rendering fallback
tool; a per-surface source policy (`../data.md` §2k), fixed for the run,
has sensitive sources off by default; view content has a stated
server-side TTL; and the tool surface is versioned additively so old
names keep working in hosts that cache tool lists.

### 18g. Not adopted [15]

WebMCP (no browser ships it), sampling or app-tool auto-approval for
third-party views, view-to-view communication (a dashboard can be one
view), and A2UI or AG-UI (MCP Apps covers server-owned views, and the
hosts that matter speak it).

### 18h. Build order

1. §18a (client rules and the `view` artifact).
2. §18b with `ui://lens/answer` and `ui://keel/vega`, plus §18c's
   view-to-agent rules and §18d.
3. §18e, then the agent driving a view and standing views.
4. Sampling, and other hosts if a deployment turns them on.
