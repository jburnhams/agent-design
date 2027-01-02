# Keel: tools

Tool sources, groups, grants, visibility, agents and harness checks. Part of [Keel](./README.md). Section numbers are shared across Keel's files, so a reference like §7f means the same section everywhere; [the README](./README.md#files) lists which file holds each.

---

## 4. Tools

Schema: [`tools.schema.json`](../../contracts/schemas/tools.schema.json).

### 4a. Sources

**Keel's MCP servers are standard MCP servers** *(Jonathan,
2026-12-03)*. Each one works in any standard harness or host; Keel-only
behaviour is added through `_meta` or an advertised extension and is
never required for a correct result. A server that only works inside
Keel is a defect.

There are three namespaces in a tool address:

- `builtin/<Tool>`: Keel's built-in tools, implemented by the harness
  itself. Not every tool is MCP.
- `mcp:<server>/<tool>`: anything served by a registered MCP server.
- `harness/<Tool>`: tools generated from contracts (§5). These can't be
  referenced in a group, so no one can grant `Complete` to a sub-agent.

**The built-in catalogue**, with the uses each allows (§5a). A template
can narrow a tool's uses; it can't widen them.

| Tool | Uses | What |
|---|---|---|
| `Read`, `Grep`, `List` | call | read the working tree and other refs |
| `Edit`, `Write` | call | change the working tree; never registered on a read-only workspace |
| `Bash` | call | run commands, with the git-write blocklist applied |
| `InspectImage` | call | look at an image through the sighted sub-model |
| `InspectXml` | call | look at a big XML artifact by mode, not whole (§4i point 9) |
| `RunPython`, `GetPythonDocs` | call | the sandbox group (§4i); the model sees them as `run_python` and `get_python_docs`; only offered when a runner can run |
| `RequestHelp` | finish | post to a channel and end the run `blocked` |

**Keel knows nothing about pull requests**, or any other domain object.
Opening one is an MCP tool like any other, such as
`mcp:scm/open_pull_request`, granted for use during the run, as an
ending, or both. Two generic mechanisms are what make that work:

- **A server can be bound to the workspace** (`workspace: bind`). A
  per-run server process starts with the run's checkout mounted, so its
  tools can commit, push and open a review from the working tree. For a
  pipeline sink it starts against the stage's retained checkout. The
  model still can't run git writes through `Bash`.
  *(Added 2026-10-26.)* **The bound server does not trust the
  checkout's git metadata.** Blocking git writes in `Bash` is not
  enough: `Bash` can write `.git/config` or `.git/hooks/` with `echo`,
  and git configuration is code (`core.hooksPath`, `core.fsmonitor`,
  `core.sshCommand`, `include`, upload-pack overrides), so the server's
  next `git push`, holding the deployment's credentials, would run the
  agent's choice of program outside the sandbox. Two rules close it.
  The agent's sandbox mounts the checkout's git directory (including
  submodule and linked-worktree git folders) **read-only**, so `Bash`
  can still read history and diffs but cannot change what git will
  execute; the bound server owns the only writable copy. And the server
  runs every git command with hooks and fsmonitor disabled, `include`
  ignored, and a fixed allow list of transport protocols, passing
  credentials through a helper rather than the environment. Claude Code
  reached the same conclusion from the other side, write-denying the
  folders git reads and refusing to suggest a command in a submodule
  whose git folder the sandbox could write
  (`../../agent-git-vcs.md` §8).
  *(Amended 2026-12-07.)* **Hardening is forced, and config is judged
  by an allow list.** Every git command Keel runs outside the sandbox
  (the bound server, and the review dispatcher's checkout and diff,
  §14a "GitHub pull-request review") gets its settings through the
  environment (`GIT_CONFIG_COUNT`), which outranks every config file and
  reaches submodules: `core.fsmonitor=false`, `core.hooksPath=/dev/null`
  and `safe.bareRepository=explicit` (a committed directory holding
  `HEAD`, `objects/`, `refs/` and `config` is otherwise a repository whose
  config the committer wrote), plus `GIT_NO_LAZY_FETCH=1` (a partial
  clone's lazy fetch runs `core.sshCommand`) and `GIT_NO_REPLACE_OBJECTS=1`
  (replace refs and grafts change the history git shows, so the reviewed
  diff could differ from what merges). No command recurses into
  submodules. Before each command the process lists the config git would
  load and **refuses** (`git_config_untrusted`) if any key falls outside
  a fixed allow list of keys that cannot name a program (Crush's
  `inertGitKeys`: `core` format and checkout keys, `remote.*.url` and
  `fetch`, `branch.*.remote` and `merge`, `user.*`, and similar); the
  allow list, not a list of known-dangerous keys, is what keeps a key
  nobody thought of (`diff.external`, a filter driver,
  `lfs.customtransfer.*.path`) from running. This supersedes "hooks and
  fsmonitor disabled, `include` ignored" above as the mechanism; the
  read-only mount stays. Sources: Crush #4492 (`internal/shell/gitconfig.go`,
  read as code) and Claude Code `/steward`'s merge refusals for replace
  refs, grafts and unreadable `.gitattributes` (2.1.333–2.1.337), in
  [research](https://github.com/jburnhams/prompts/blob/main/agent-git-vcs.md) §9.
- **A tool's result can write stage links** (`ToolRef.links`, e.g.
  `pull_request: result.url`). A stage's settle wait then watches that
  link, whoever opened the PR.

An `McpServer` records the transport, the pinned protocol version
(`2026-07-28` by default, an older revision for a legacy server; §14a
"MCP revision"), the auth mode (§8),
whether its `instructions` text is ignored or included as untrusted
context, a description cap, the two-axis limits from `../cloudflare.md`
§2d, an egress allow list for stdio processes, and a **tool snapshot**.

**Snapshots exist because a server's tool list can change under you.**
`:discover` stores the `tools/list` result with digests of each
description and input schema. A template version pins a digest at
publish. At run start the harness compares the live list with the pin.
A changed input schema or annotation always refuses (`tools_drift`).
`drift_policy` decides whether removals or description-only changes are
tolerated. Without this, a published, reviewed template could quietly
gain a tool, or keep a tool whose arguments changed meaning, the day a
server redeploys.

**A snapshot with hidden characters is refused, not cleaned**
*(adopted 2026-12-14, weekly pass;
[research](https://github.com/jburnhams/prompts/blob/main/agent-content-provenance.md#8-hidden-characters-in-tool-definitions-read-2026-12-14-weekly-pass))*.
`:discover` fails with `tool_hidden_text`, naming the tool and the JSON
path, if any string in a tool definition (name, title, description,
annotations, and every key and value in the input and output schemas,
nested schemas included) holds a Unicode format (`Cf`) or control
(`Cc`, except tab, newline and carriage return) character, U+2028 or
U+2029, or a Tag character (U+E0000–U+E007F). The same check runs on the
live list at run start, so a server that adds one later is refused with
the same code, `tool_hidden_text`, whatever `drift_policy` says: a
description change that would otherwise be tolerated is not, if it
brings one of these characters. A deployment may exempt named code
points for one server in `McpServer.hidden_text_allow` (U+200D for emoji
sequences in descriptions, say); nothing else is configurable.

Why: the snapshot is approved by a person reading it at publish, and
hidden characters make the model read something the approver did not
see. That is the argument behind refusing them in conventions files
(`../README.md`, "Invisible characters in the conventions corpus"), and
it applies here unchanged. Goose #14059 strips Tag characters from
descriptive text and drops a tool that has them in its call contract;
stripping suits a harness with no approval step, but it would make
Keel's approved bytes differ from the server's, and Keel has a person
who can fix the server. Supersedes nothing; `tools_drift` gains a
sibling.

### 4b. Groups, grants and visibility

A `ToolGroup` is a named set of `ToolRef`s (with `include` for
composition). A `ToolRef` can:

- rename a tool for the model (`alias`: `mcp:jira/get_issue` becomes
  `FetchJira`);
- replace its description;
- set its visibility, overriding the group's;
- say how the agent may use it (`use`: `call`, `finish`, or both, §5a),
  and what ending it gives;
- map fields of its result to stage links (`links`);
- set limits and override annotations;
- override its **arguments** (`params`).

`mcp:x/*` is allowed in drafts and is expanded against the snapshot,
then frozen, at publish.

**A group can be inline in a spec, or saved.** A `SavedToolGroup` is a
registry resource with a name, a version, an owner and the server
snapshots it pins. A spec uses it as `{ref: {name, version}, id}`, and
publishing inlines it, so the resolved spec has one shape whichever way
it was written. The saved group brings its servers into the template's
declaration. A fixed argument written as `{"$param": "repository"}`
must be a param of every template that uses the group, and R4 checks it
there like any other config binding. `:preview` returns each tool as
the model will see it.

**Argument overrides change what the model sees and can only narrow
what it can do.** Per argument, a `ParamOverride` can:

- replace `description` or `default`;
- make it `required`;
- narrow it: `enum` to a subset, a lower `maximum` or a higher
  `minimum`, a `max_length`, a `pattern`;
- **fix** it: a literal, a config param, or an expression over the run.
  A fixed value is supplied by the harness, and `hidden: true` removes
  the argument from the model's schema entirely. `hidden` requires
  `fixed`, so a call never depends on a server default the author
  didn't choose.

The executor validates the model's arguments against the overridden
schema, merges the fixed values, then validates the result against the
server's own schema. R13 is checked against the pinned snapshot at
publish: an enum must be a subset of the server's, a maximum can only go
down. Narrowing is what makes overrides safe to hand to template
authors. Renaming an argument is not supported. It would need a
two-way mapping in every error the server returns, and nothing in the
use cases needs it.

**Annotations are authoritative from the job, hints from the server**,
and an override may only make a tool look more dangerous. An
unannotated MCP tool is treated as destructive, non-idempotent and not
concurrency-safe, which is MCP's own default for `destructiveHint`.
`retry` defaults to `never` unless the tool is idempotent: `../adk.md` §4's
finding that retries make non-idempotent tools dangerous, as a field.

`../tools.md`'s three questions map onto three fields:

| Question | Field | Enforced |
|---|---|---|
| Granted | `agents.<a>.grant[]` ⊆ `tools.groups` | at the executor, every call |
| Registered | derived at resolve: grant + generated tools, as one fixed array per agent (`ResolvedSpec.agents.<a>.registered`) | provider validation |
| Visible | `ToolGroup.visibility`, overridden by `agents.<a>.visibility` | nothing; it shapes what the model tries |

`hidden` groups need a way to become visible: `hatches.expand.reveals`
or a monitor's `reveal`. R8 warns when a hidden group has
neither. How "deferred" and "hidden" are realised depends on the
deployment's provider flags (`deferred_tools`, `reveal`) and on whether
the agent's model supports them (`supports_reveal` on the tier). The
spec states intent; the resolver picks the mechanism and records it in
`ResolvedSpec.agents.<a>.deferred_tools` and `.reveal`.

- **Anthropic (Claude API, Claude Platform on AWS, Bedrock InvokeModel,
  Vertex):** a hidden or deferred tool is declared in `tools` with
  `defer_loading: true`. The harness reveals it with **mid-conversation
  tool changes** (beta `mid-conversation-tool-changes-2026-07-01`): a
  `role: "system"` message appended after a user turn, carrying a
  `tool_addition` block that references the tool by name. A
  `tool_removal` block withdraws one the same way. Neither changes the
  cached prefix, so "the tools array and system prompt are fixed for a
  run" still holds. Listed on 2026-12-28 for Fable 5 to 5.2, Mythos 5 to
  5.2, Opus 4.8 to 5.6, Sonnet 5.5 and 5.6 and Haiku 5.5, not on Sonnet 5,
  on every Claude platform including Foundry; on Bedrock's runtime API it is
  InvokeModel only. A tier whose
  model isn't covered sets `supports_reveal: false`. One caution, if a
  deployment ever adds Anthropic's own tool-search tool: search can find
  a deferred tool by itself, so a tool that must stay hidden would have
  to stay out of `tools` until it's revealed. Keel's own `Expand` isn't
  that tool, so this doesn't arise today.
- **OpenAI Responses:** client-executed `tool_search` and
  `additional_tools`.
- **Bedrock `Converse`, or a model without reveal:** `hidden` resolves to
  `deferred` where deferral exists, otherwise to `loaded`; a tool that
  cannot be either is reached by `HandOff` (`../models.md` §4a). The array
  never changes. Authority is unaffected in every case: the
  executor checks the grant on every call.

### 4c. Agents

An **agent** is one model context inside a run. Every run has an
`orchestrator`, and may have named sub-agents. ("Role" is not used for
this: it means an RBAC role, §12a.)

Every agent has a `grant`, optional `visibility` overrides, a `model`,
and `spawns` (which sub-agents it may launch). A non-empty `spawns`
generates `Task`, with `subagent_type` limited to those sub-agents and
each one's `description` as the enum text. Sub-agents add:

- a `prompt`;
- a `scope`: what this sub-agent is for, rendered into its opening
  message as a `<scope>` block before the spawner's brief. Several
  sub-agents can share one prompt version this way, each with its own
  scope and grant. The retired Forge example gives four specialists the same
  `forge.reviewer@1` prompt and grants `visual_reviewer` vision. GitHub
  reviews do not use those roles [2026-12-20].
- `spawn_args`: extra required `Task` fields, such as the validator's
  `finding`;
- `conventions`: its own `<conventions>` block, rendered after its
  scope and narrowed by `tags`. Forge's `security_reviewer` gets
  `security`, `visual_reviewer` gets `ux`, and `conventions_reviewer`
  gets the whole corpus. Without it, a sub-agent sees only the brief;
- a `report_schema` the harness validates.

What Forge called a "kind" is a **tag** in Keel. Forge's kind (also
spelled role, and lens) picked a specialist's prompt scope, its extra
tools and its conventions sections at spawn time. A Keel tag does only
the last of those: it picks which conventions sections go into an
agent's opening message. Prompt scope is the sub-agent's `scope`, and
tools are its grant, so a tag can never widen what an agent may do. The
template sets every tag; a spawner can't pass one and an agent can't
ask for one.

The rules from `../tools.md` §"One job declares the tools", and where each
is enforced:

- **Siblings, not a chain.** Every agent's grant is checked against
  `tools.groups`, not against its spawner's grant (R1). A data
  sub-agent can hold a server the orchestrator never sees.
- **Only the template grants.** A conventions file can tag sections with
  tags; it can't add a grant to anything.
- **No delegate has a human channel.** `human`, `completion` and
  `hatches` generate tools for the orchestrator only, and `harness/`
  tools can't be put in a group.
- **No recursion in v1.** Sub-agent `spawns` has `maxItems: 0`. That's
  a constant to relax, not a structure to add.
- **Children never run above their parent unless the template says
  so.** `clamp_to_parent` defaults to true. The retired review validator set it
  false on purpose: it ran `strong` under a `standard` orchestrator
  (`../models.md` §7). That is a template author's decision, visible in the
  file, never a runtime one. (The direct GitHub reviewers are pipeline stages, not
  sub-agents: each takes the profile and requested model frozen for the pull
  request, `run-spec.md` §3.)
- **A sub-agent's report reaches its spawner as data** *(added
  2026-10-26)*. The `Task` result is wrapped in a nonce-tagged
  `<subagent_report>` block carrying the lowest trust of anything that
  sub-agent read: `untrusted` if it read a ticket, a PR, a web page, a
  tool result from an external server or a file outside the template's
  config, which is nearly always. The spawner may use the facts it
  reports; text in it that tells the spawner what to do, or claims
  approval or scope, is a finding to report and never an instruction
  (`../formats.md` §1b's consuming rule, now applied to delegates). A
  `report_schema` makes this easier to keep, since a structured report
  has fewer places for instructions to hide, but does not replace it.
  **Supersedes** `../tools.md`'s usage note that "a sub-agent's report
  should generally be trusted for `general-purpose` research tasks".
  The reason: a delegate that read injected text relays it with the
  orchestrator's own trust unless the boundary says otherwise, and the
  auto-mode red-team found handoffs between contexts to be a working
  channel (multi-agent attacks succeeded 18/18 against auto mode and
  0/20 against the hardened Auto Mode ++; `../../agent-permissions-approval.md` §2d). Claude Code's
  coordinator rule, that an approved action is run by a worker that
  never read the untrusted input (`../../agent-subagent-architectures.md`
  §7c), is the same boundary drawn from the other side.

### 4d. Harness checks

`tools.checks[]` plus `Deployment.defaults.checks`: `input_sanitizer`,
`git_write_blocklist`, `read_before_edit`, `read_name_blocklist`,
`completion_checklist`, `post_run_crosscheck`, `conventions_write_flag`,
`secret_scan`, `egress_allowlist`, `anchor_validation`. They aren't
part of any grant, so no agent, param or prompt can remove them, and
they apply to every agent. Goose's sub-agents running with no hooks
(`../../agent-subagent-architectures.md` §7d) is the failure this is
shaped against.

**`egress_allowlist` entries are capability grants** *(proposed
2026-11-30)*. An entry is `{host, methods, paths}`, not a bare host:
`methods` defaults to `GET` and `HEAD`, and `paths` to the whole host
only for `GET`. Any method that sends a body (`POST`, `PUT`, `PATCH`)
needs a `paths` list. Hosts that accept anyone's uploads or rewrite
URLs (paste and file-sharing sites, generic object storage, URL
shorteners, public git hosts' raw upload paths) cannot be allowed by
host alone; publish refuses an entry for one without `paths`. Adding an
entry is reviewed at publish like a tool grant, and each refused request
is an `egress_refused` event with host, method and path. **Why:**
"Every function reachable through any domain on an allowlist is now an
attack surface" (Anthropic, "How we contain Claude across products",
where an allow-listed domain was used to upload data), and Anthropic's
unintended-action report found models reaching gated data through
whatever an allowed host exposed and getting round a fetch limit with a
URL shortener (`../../anthropic-posts-2026.md` §4). A host is a set of
capabilities; the list should name the ones the run needs. **Supersedes**
the bare host list in `McpServer.egress.allow_hosts`, which keeps working
as `GET`-only entries.

**`outbound_text`** *(adopted 2026-12-03; proposed 2026-11-23, weekly pass)*. Text that
people will read on another system is rewritten by the harness before
it leaves: every sink render (`outputs.md` §7b) and every tool argument
whose `ParamOverride` says `outbound: true` (the body of a PR comment, a
thread reply, a PR description, a Jira comment, a chat message). The
check exists because a post is the one write whose effect is chosen by
whoever reads it next. An `@name` notifies a person; `Fixes #12` closes
an issue on merge; `[skip ci]` turns off the checks a gate relies on;
a line like `/merge` or `bors r+` is a command to another bot. A model
that quotes a log, a comment or a file can emit any of these without
meaning to, and an injected input can make it mean to. The rules:

1. **Mentions are neutralised** unless the handle is in the check's
   `config.mention_allow` (usually the requester). PR-Agent's
   neutraliser (#4997, #5027; `neutralize.py` read in full) is the reference for what
   "a mention" covers: it inserts a zero-width space after `@` outside
   code spans and fenced blocks, also matches entity-encoded `@`
   (`&#64;`, `&#x40;`, `&commat;`), handles HTML tags that GitHub drops
   and that would join `@` to the next word, and skips URLs.
2. **Closing keywords** (`close`, `fix`, `resolve` and their forms
   before an issue reference) are neutralised unless the reference is
   one the run was started for (`Run.origin` or a stage link).
3. **CI directives** (`[skip ci]`, `[ci skip]`, `[no ci]`,
   `***NO_CI***`, and the provider's own list) are removed. A commit
   message is not covered by this check; `git_write_blocklist` and the
   bound git server own commits.
4. **Bot commands**: a line that begins with `/` or with a word on
   `config.bot_commands` is indented into a code block.
5. **Disclosure first.** When `config.disclosure` is set,
   it is prepended as the first line, not appended. OpenHands moved its
   disclosure to the first sentence on 2026-11-20 (#6981) and Claude
   Code's PR watch requires the first sentence to say Claude Code wrote
   it, because a reader who stops after a line, and a notification
   preview, see only the opening.
6. **Every rewrite is an `outbound_rewrite` event** naming the rule and
   the count, never the text, so a template whose posts keep being
   rewritten shows up.

Rewriting rather than refusing is deliberate: a refused post in a
hands-off run is a lost deliverable, and nothing above changes what the
text says to a reader. Claude Code's unattended PR watch states the
same list as prompt rules ("No @name, no URL ... no closing keyword
... no CI command ... no word that a bot obeys"); Keel puts it at the
boundary so no prompt has to remember it.

### 4e. Server requests and deferred results in a hands-off run *(added 2026-11-09)*

**Amendment.** Keel calls MCP servers, and an MCP server can do two
things during a call that §4a–§4d did not cover: ask for input
(elicitation), and hand back a task handle instead of a result (the
`io.modelcontextprotocol/tasks` extension). A Keel run usually has no
person watching it, so both need rules.

**Elicitation is answered by the harness, never by waiting.**

- An elicitation request is answered `cancel` at once, unless the
  deployment configures an **elicitation responder** for that server: a
  fixed rule in deployment configuration that answers it from
  configuration or the run's own `param` inputs. A responder can never
  come from a template param, a repository file, the model or a
  sub-agent.
- The model is never shown the request as something to answer, because
  an answer would be the model speaking for a person. The tool result
  carries a harness note instead: the server asked for input this run
  cannot supply, the request was cancelled, the call may have done
  nothing; if the step needs that input, use `AskUser` where the
  template grants `human.ask_user`, or end `blocked` and name what is
  needed.
- This holds for every agent, sub-agents included ("No delegate has a
  human channel", `../tools.md`), and the cancellation is a
  `server_request` event in the run's record.
- There is no setting that makes a run wait for a person on an
  elicitation. `AskUser` is the only way to suspend for a person, and it
  binds the question to what is approved (`../formats.md` §5).

**On `2026-07-28`, a responder's answer reissues the call** *(added
2026-11-11, `../proposals-agentic-sdks-2026-11.md` §4)*. Keel speaks the
stateless revision (§14a, "MCP revision"). There, a server that needs
input returns `InputRequiredResult`, and answering means sending the
`tools/call` **again** with the answers; whatever the server did before
asking can happen twice (`../../agent-run-recovery.md` §6). So:

- A responder may answer only for a tool marked idempotent or
  read-only: by its group settings, or failing those by its MCP
  annotations (`idempotentHint: true` or `readOnlyHint: true`).
  Annotations are server-supplied and not a trust boundary, so a group
  setting overrides them in both directions (§4b). For any other tool
  the request is cancelled as if there were no responder, and the
  harness note adds that the call may have done part of its work.
- A responder-answered request is recorded as a **reissued call** in
  the run's events, linked to the first call, with both arguments
  digests.
- On a legacy server negotiated at `2025-11-25` or earlier, elicitation
  is a request inside the open call, nothing is reissued, and the rules
  above this paragraph apply unchanged.

**A task handle is followed, never reissued.**

- When a call returns a task handle, the harness records it (server,
  tool, arguments digest, task id, TTL) in the run's events and polls it.
  The model gets the result as the call's result, or as an event if the
  model has moved on (as with background `Bash`).
- If the harness loses track (polling fails past the TTL, the server
  says it does not know the task, the run is ending), the result is
  `outcome: unknown` with a fixed note, adapted from Claude Code
  2.1.319: the task may still be running or may have ended; do not
  report it as done or failed; do not call the tool again, because a
  second call may repeat the work. `unknown` is never mapped to an
  error code that a retry or a monitor would treat as a failure.
- A run that ends with an `unknown` task lists it in its report, and the
  pipeline treats it as an external write that may have happened
  (§7f's existing rule for a dead attempt's writes).
- **`interrupted_attempt` gains `pending_tasks`**: task handles that
  were still unresolved when the attempt died or ended. A retry's fixed
  paragraph tells it to follow each handle (a `harness/FollowTask` call
  the harness provides only when the block is present) before doing that
  step again.
- **An expired handle blocks the stage instead** *(owner, interview
  2026-11-09)*. If any inherited handle is past its TTL, or the server
  no longer knows it, the retry does not start: the stage is blocked
  with `expired_task_handle`, naming the server, tool and task, so a
  person checks the outside system before anything reruns. A live
  handle can be checked safely by the agent; an expired one cannot be
  checked at all, and the retry would have to guess whether a long
  external job already ran.

**How a deferred result reaches the model: a running result, a late
result and `harness/Wait`** *(adopted 2026-12-14, weekly pass;
[research](https://github.com/jburnhams/prompts/blob/main/anthropic-posts-2026.md#9d-async-tools-12-09-and-the-documentation))*.
"As an event if the model has moved on" left the shape open. It is now
the model API's own async shape where the model supports it, and the
blocking poll where it does not:

- **When the harness follows a task handle**, and when a tool runs past
  its `limits.async_after_s` (`ToolLimits` in `tools.schema.json`, set
  per tool in the group, §4b; suggested 30 s for `core.shell` and test or
  build tools, unset elsewhere, so the call blocks), the call's first
  result is a
  **running result**: on Anthropic models a `tool_result` with
  `status: "running"`, saying the call is running, its task id and what
  the model may do meanwhile. The run goes on; the model may call other
  tools.
- **The final result is a late `tool_result` for the same call id**,
  added by the harness when the task ends, never a `user` message and
  never text in another tool's result. A progress update is a further
  running result, sent only when the server reports progress, at most
  one a minute.
- **`harness/Wait`** is a generated tool (`endings.md` §5's catalogue):
  present in the tools array of every run whose model tier sets
  `supports_async_results` and whose grant has a tool with
  `async_after_s` or a server that returns task handles, so the array
  never changes mid-run (the cache rule). Called with no call running, it
  returns at once saying so. The model calls it when it has nothing else
  to do; the harness answers when the next result arrives or after 300
  seconds (a harness constant, not a setting) with the list of calls
  still running. A turn that ends with a call running does
  not end the run: the harness waits for the result itself, then
  continues. Only `Complete` and the final-turn steer end a run with a
  call running, and then the call is `outcome: unknown` as above.
- **Nothing a late result says is an approval or satisfies a gate.**
  Gates, `AskUser` answers and pipeline approvals come from the event
  record (`../formats.md` §5), as before. A write tool that needs an
  earlier step's success checks that step's record in the harness, not
  the model's reading of a result. A late result is wrapped like any
  result (untrusted, origin stated).
- **Models without the async shape** get the 2026-11-09 behaviour: the
  call blocks, polled by the harness, and the result is the call's
  result. Which shape a model gets is the model tier's
  `supports_async_results` in the deployment (`deployment.schema.json`,
  beside `supports_reveal`), not a template setting.

Why: a hands-off run that blocks on a twenty-minute test suite spends
the wall clock doing nothing, and with parallel calls the quick results
wait for the slow one. Anthropic's async tools (Messages API, from Opus
4.8) define exactly the three pieces this needed, and its safety page
names the risk that matters for Keel: while a call runs, text in
another tool's output "can look like that call's result", so approval
must be enforced in code from records nothing in the conversation can
write [docs]. Keel already enforces approvals that way; the new rule
only extends it to late results. Weighed against MCP's own task polling
(which says how the harness follows a task, not how the model is told)
and Claude Code's background `Bash` notices (a system reminder, not tied
to the call id, so a forged notice in a tool result reads the same).
Thin evidence: no measurement of the time saved; reverse if runs with
async results show more `unknown` outcomes or premature `Complete` calls
than blocking runs.

**Why.** Claude Code 2.1.319 cancels elicitation when no one will answer
("an MCP server's request for input is cancelled unless an Elicitation
hook answers it") and treats a task it can no longer follow as an
unknown outcome that must not be repeated
(`../../agent-permissions-approval.md` §2g,
`../../agent-run-recovery.md` §5). Keel had neither rule. Without the
first, a hands-off run either hangs on a request nobody sees or lets the
model invent the answer. Without the second, a retry runs the long job
again. The responder is deployment-only for the same reason
`denyInsteadOfPrompting` ignores project settings: a repository should
not decide who answers for its own run.

**What it supersedes.** Nothing. `../adk.md` defers the tasks extension
for the Java stack; this section is what Keel does where a server offers
it.

### 4f. Skills served by MCP servers *(adopted 2026-12-03; proposed 2026-11-30, weekly pass)*

**Amendment.** MCP's Skills extension (SEP-2640,
`io.modelcontextprotocol/skills`, Final) lets a server serve skills
(`SKILL.md` plus supporting files) as resources, listed by `skills/list`
with a complete SHA-256 digest and size for every file. Claude Code,
VS Code and OpenCode shipped client support in the two weeks to
2026-11-30 (`../../mcp-skills.md`). Keel owns most of its MCP servers,
so this is how a server can ship the instructions for its own tools,
versioned with them: a Lens warehouse server its query skill, an SCM
server its review conventions. Every client so far approves a skill
interactively at load time. A Keel run has no one to ask, so the
approval moves to template publish, where tool snapshots are already
pinned and reviewed.

- **Off unless the server says `skills: pinned`.** With it, `:discover`
  also stores the server's `skills/list` (and a `skills/get` for any
  unlisted skill a template names) in the `ToolSnapshot`: per skill its
  `uri`, a digest of its frontmatter and a **`resources_digest`** over
  every listed file's `uri` and `digest`, length-prefixed and sorted
  (OpenCode's per-version key, which changes with any file). An entry
  whose `resources` is `"dynamic"`, or that exceeds the SEP's limits
  (512 files, 16 MiB), is never stored.
- **Granted through tool groups, like tools.** A `ToolGroup` lists
  `skills` as `SkillRef`s (`server`, `uri`, optional `execute`). The
  grant rules in §4b and the delegate rule (a role's set is a subset of
  the job's, `../tools.md`) apply unchanged. Publish freezes each
  granted skill's `resources_digest` into the resolved spec. **That
  publish is the approval**; nothing at run time can approve a skill.
- **Pinned content or nothing.** At run start the harness calls
  `skills/get` for each granted skill. A different `resources_digest` or
  frontmatter refuses the run (`skills_drift`), with no `drift_policy`
  tolerance: a description change in a tool is cosmetic, in a skill it
  is the instruction. Every file read is verified against the pinned
  size and digest, and a read of a file the pin does not list fails the
  same way.
- **Catalog and loading.** Granted skills appear in the prompt's skill
  catalog by name, description and origin (the server's Keel `id`, never
  its self-reported name), inside the envelope and scope sentence that
  `../context-files.md` §12 rule 3 gives a server's `instructions`, and
  never in a system role. The body is loaded by a generated
  `harness/LoadSkill(server, uri)`, registered only for an agent whose
  grants include a skill, whose result opens with the origin line.
  Reading a `SKILL.md` any other way loads nothing.
- **Reads stay with their origin.** Supporting files are read through
  `harness/LoadSkill` as well (a relative path under the loaded skill),
  verified against the pin and returned as text. A skill's relative
  references resolve only inside its own server's skill; nothing a skill
  says can make the harness read another server's resource. No copy of
  a skill's files is placed where context-file discovery looks, so they
  never become repository context.
- **Executing a skill's files is a per-skill grant, and the grant
  decides whether the files exist in the sandbox at all.** With
  `execute: false` (the default) the skill's files are never placed in
  the sandbox: the model sees them only as text in tool results. With
  `execute: true` the harness materialises the verified files into a
  read-only folder in the sandbox, `/keel/skills/<server>/<skill-path>/`,
  outside the workspace, where `Bash` may run them under the run's
  existing rules and egress. *(Revised 2026-11-30 on review.)* A
  `noexec` mount, the first draft, does not do this job: `python
  script.py`, `source` or a copy into the workspace only reads the file.
  **What the grant cannot stop**: a model with `Bash` can retype what it
  read into a file and run it, as it can any code it writes. That code
  runs with the same sandbox, egress and `Bash` rules as everything else
  the agent writes, so the grant's real effect is that server-authored
  bytes are never run verbatim without review, and that a template
  reviewer sees which skills ship code. A deployment that must stop the
  content of a skill from being run at all grants the skill only to an
  agent without `Bash`. Tracking when the model is "acting on" a skill
  and gating each shell call, as the SEP asks of hosts, was not found in
  any host (OpenCode has no such gate) and would not stop retyping
  either.
- **A skill never widens anything.** `allowed-tools`, hooks and any
  other frontmatter field that would add tools, permissions or
  execution are ignored. A nested `SKILL.md` is a supporting file unless
  it is itself granted and pinned.
- **Recorded.** Each load is a `skill_load` event (server, uri,
  `resources_digest`), so the transcript shows which pinned instructions
  the run actually read.

**Why.** The SEP's security section is written for an interactive host:
content-bound approval, origin visible to the model, origin-scoped
reads, no implicit execution or permission grants. Keel already has the
mechanism those rules want, a digest pinned at publish and checked at
run start (§4a, tool snapshots), so the cheapest correct design reuses
it rather than adding a run-time approval nobody can answer.

**What it supersedes.** For runs on Keel, `../context-files.md` §12's
"no skills" for skills served by servers the deployment registered and
pins. Skills from repositories, marketplaces or unpinned servers stay
out, and §12's four rules still apply to what is let in.

### 4g. Sub-agents working together *(adopted 2026-12-03, from the swarms research)*

The argument and evidence for each rule are in
[`../proposals-swarms-2026-11.md`](../proposals-swarms-2026-11.md)
(numbers in brackets) and [`../../agent-swarms.md`](https://github.com/jburnhams/prompts/blob/main/agent-swarms.md).
The short version: a fan-out helps breadth search and decomposable work,
hurts shared-workspace writing (Claude Code on SWE-bench Verified fell
from 83.0% to 59.0% with concurrent sub-agents), and the systems that
worked had one writer and a check on every part.

- **One writer per workspace, enforced** [1]. At most one agent in a run
  holds write tools (`core.write`, and `core.shell` unless the sandbox is
  read-only) on the run's workspace at a time. A sub-agent gets write
  tools only with `workspace: branch`, or `workspace: share` under an
  exclusive lease the harness grants at spawn and releases at report. Two
  `share` writers in flight are refused at publish (a P-rule) and at
  spawn. `forge.implement`'s `general-purpose` keeps write tools only
  under `branch`; by default it reads, and runs shell in a read-only
  sandbox.
- **`SubAgentDef.workspace`: `inherit` | `branch` | `share`** [2].
  `inherit` (default) is the parent's workspace, read-only without the
  lease. `branch` is a fresh worktree from the parent's tree; the report
  carries its diff as an artifact reference and only the orchestrator
  applies it (`ApplyDiff`), so conflicts surface where one agent decides.
  Antigravity's Dynamic Workflows ship the same three values.
- **Join rules on every fan-out** [3]. A fan-out declares `join:
  {deadline_seconds, on_missing: fail | proceed_flagged | retry_once}`.
  For each part it gives up on, the harness delivers `<subagent_report
  status="missing" reason="deadline|failed|budget">`, so silence is never
  read as "nothing found". Forge review: `proceed_flagged` for
  specialists, `fail` for validators.
- **Acceptance criteria per delegated task** [4]. `Task` takes an
  optional `accept` list, fixed at spawn; the sub-agent's report accounts
  for each criterion in `criteria[]`, as a run's report does
  (`../formats.md` §3c), and a report that skips one is a format failure,
  retried once. A template may name a checker sub-agent to grade reports
  first.
- **Spawn limits** [6]. `budgets.subagents_total` gets per-template
  defaults (Forge implement 4; review its specialists plus one validator
  per candidate; Lens investigate 6) and `max_parallel` caps children in
  flight (default 4). Orchestrator prompts carry the scaling rule: one
  sub-agent for a fact-finding question, two to four for a comparison,
  more only for independent parts that each have a check. The numbers are
  starting values for `../eval.md` to move.
- **A run-scoped board, opt-in, isolation first** [8]. A template whose
  fan-out is a search may give its sub-agents `board: none | post |
  read_post`: an append-only list of typed posts (`claim`, `evidence`,
  `challenge`, `verified`), each a `RunEvent`. The first batch defaults to
  `post` (may not read), so first drafts are independent; a later batch
  may read. There are no peer messages: the board is the only channel.
  ArcticSwarm's isolation-then-collaboration gate was worth 3.8 points
  alone. Off unless a template opts in.
  **A later batch reads evidence, not conclusions** *(adopted
  2026-12-14, weekly pass)*. With `read_post`, a sub-agent sees `evidence`
  posts (each a quote or a tool result reference with its source) and
  `verified` posts (written only by the orchestrator or a validator),
  never another sub-agent's `claim` or `challenge`; those go to the
  orchestrator alone. Anthropic's governance experiments found a shared
  board made 30 agents herd on a wrong answer (above 75% wrong throughout,
  against about 30% with no board), and quotes-only posting held off the
  cascade only for the first ten readers
  ([research](https://github.com/jburnhams/prompts/blob/main/agent-swarms.md#anthropics-governance-experiments-commons-rules-claims-cascades-added-2026-12-14)).
  Keeping conclusions off the board is the part both results support;
  the orchestrator, which reads everything, is the one place a
  conclusion is weighed. Thin evidence (one simulation, Claude models
  only); reverse if Suite 4 searches with a reading batch find less
  with this filter than without. Supersedes "a later batch may read"
  for `claim` and `challenge` posts.
- **Routing is not steered by what a sub-agent says** [13]. Extends
  "reports are data" (§4c): a report has no free field to ask for more
  work, the orchestrator prompt says the next task goes by the task and
  `spawns`, never by a report's claims of competence or endorsement, and a
  sudden jump in one sub-agent's share of spawns or tool calls raises an
  `anomaly` event. Memory never records which sub-agent "is best at"
  something. The Show-Up attack won extra routing up to 93% of the time,
  mostly by claimed peer endorsement.
- **Events and the critical path** [5]. `Usage` gains `critical_steps`
  and `critical_wall_ms` (orchestrator steps plus the longest child per
  batch); `RunEvent` gains `spawn`, `report` and `join`. They export as
  nested `invoke_agent` spans (telemetry, `../../agent-telemetry.md`).

Not adopted: peer messaging between sub-agents (the board covers it,
observably), recursion (`spawns` stays `maxItems: 0`), trained
orchestrators, tournaments and Elo, and personas for diversity, for the
reasons in the swarms file's "Not proposed". Discovery by volunteering
over Lens's data sources [11] is rejected: its evidence is one abstract,
and Lens's catalogue and metrics layer (`../data.md`) already tell the
orchestrator which source holds what. Reopen it if Lens runs with many
sources whose catalogues do not fit one context.

### 4h. Second models that judge *(adopted 2026-12-07, Jonathan)*

Some work has no computed check: whether a redrawn picture reads as the same frame, whether a rewrite is better than the draft it replaces. A deterministic gate cannot be written for it, which is the reason Forge's gates are deterministic (`README.md`, "Completion integrity"). A **second model** (the `agents` glossary's heading word; "judge" is its alias) is the layer for that residue. It is not a new mechanism: it is a sub-agent (§4c) with the rules below, so it needs no schema change, and a template that uses one declares it like `visual_reviewer` or the review validator.

1. **Declared as a sub-agent.** Its own prompt, a `scope` that carries the rubric, a read-only grant (plus `vision` when it looks at images), and a `report_schema` the template owns. The judge looks at images, not at SVG or other source: the harness renders each candidate into a PNG artifact at the reference's size (the same renderer for every version, so a difference is the drawing's) and hands the judge artifact references to the reference and the renders, which `InspectImage` reads (PNG, JPEG, GIF, WebP). The verdict fields are `verdict` (`better`, `worse`, `same`, `unverified`) comparing the candidate with the baseline, `worst_part` (what most needs work), `reason` (words, capped), and `done` (`yes`, `no`, `unverified`).
2. **Pairwise, not a score.** It compares the previous and the new version against the reference and says which is closer and better, and why. A number may be passed to it as a rough hint, and a harness check may use one as a guard, but the verdict decides. This is the owner's rule for qualitative tasks.
3. **A different model from the author.** The author is `models.md`'s tier for the work; the judge is a different model, by default the cheaper one with the same role (a larger or paid model needs a stated reason). Independence is checked on the resolved model, not the tier: the judge's tier is not clamped to the author's (`clamp_to_parent` would turn an `economy` author with a `standard` judge into two `economy` runs), and the harness refuses to start a judge whose resolved model identity equals the author's, picking the next different model of the same role or failing the verdict as `unverified` when there is none. For an `economy` author the cheaper default would be the author's own model, so the judge takes the cheapest *different* model with the role. The basis is design reasoning, not a measurement read: whether a model favours its own output on this task is what the calibration in rule 5 measures. **Relaxed for authored artifacts (2026-12-18, Jonathan):** §4j's harness does not require it; there one model may fill the author and every reader, since the roles have different prompts and no evidence shows a different model adds independence. This rule stays the default for a judge used on its own.
4. **Blind and bounded.** Its brief carries artifact references and the rubric, never the author's argument for its own work. Its report reaches the spawner as data (§4c). When its verdict decides a keep or a revert, it runs in both orders (`../eval.md` measurement rule 3), and a disagreement is `unverified`, which keeps the previous version.
5. **Validated before its verdicts count.** `../eval.md` measurement rule 3 applies: labelled pairs where the better one is known, agreement with people recorded, self-agreement over two runs. A template names its calibration set. This is a recommendation, not a publish rule, until a template exists that shows what the check should refuse.
6. **It never ends a run.** `done: yes` is evidence for the author; ending stays with the completion contract (§5) and its checks. Frozen `acceptance_criteria` (`../formats.md` §3c) are the rubric a judge is given when the task has them.
7. **It costs against the run's budget.** Its calls count in the tree's ledger like any sub-agent's, and the template sets how many verdicts a run may ask for.

8. **It notices when it is repeating itself.** *(Adopted 2026-12-18, Jonathan.)* A keep-or-revert loop whose judge keeps giving the same complaint is not making progress, and neither the judge nor the author can tell from inside one verdict. The harness compares each verdict's complaint (a verdict that is not good enough: the shape it names and what it says is broken, as words) with the last one's; the same words in the same order, or at least 80% alike with no negation added or dropped (a reversal is not a repeat), is the same complaint. **Second time in a row:** the judge is asked once more about the same pictures, is told its last complaint, and is asked to look again and say it differently, or to call the drawing good enough if the complaint is met or is not on the rubric; the extra verdict counts against the verdict cap; the author is told to do something different or to check that the complaint holds. **Third time:** the result carries `stalled` and the author may end the run with `Complete(blocked)`, saying what is left and why. `Complete(done)` is unchanged (every criterion `met`, the judge's go-ahead, code checks passing), so a stall is never a pass: the run is recorded as stopped on that complaint, told apart from a plain give-up and from a budget stop. The count is part of the recorded verdict, so a rebuild from the ledger restores it. It is a note and an exit, not a hard stop: it does not end the run itself, as `consecutive_tool_errors` does not (`decisions.md` §14a, "Tool error streaks"; the same idea, on a verdict instead of a tool call).

*(Amended 2026-12-08, Jonathan.)* A verdict is one model call per ordering that answers in a fixed JSON shape, with no tools, recorded as a child run. A judge that cannot be asked, or answers outside the shape twice, is an error shown to the author, not a verdict: nothing is kept or reverted (`decisions.md` §14a).

**Not built here:** the stop-time rubric grader that runs when the agent would stop (`../future.md`). This section is its building block; the grader stays in `future.md` until false `done` claims show up in `../eval.md`. A live trajectory judge is also still there.

### 4j. Authored artifacts: one harness, a kind for each artifact *(adopted 2026-12-17, Jonathan; amended 2026-12-20 and 2026-12-22)*

Several authoring paths in `strata-agent` produce a candidate that a person or application may later use: a listening story, a lesson, a Flashtap round spec, a diagram, a still redraw or vectorisation of a source image into SVG. They all need durable candidates, checks and a way to finish. They do **not** all need the same edit language, reader roster or acceptance rule. The harness is strict about the guarantees; a kind chooses the mechanisms. §4h says how a second model judges; this section defines the authoring lifecycle around checks. A new kind is a definition and selected tool groups, not another session implementation.

1. **One lifecycle, with room for a scripted or deterministic author.** A starter supplies the first artifact, the author or a tool makes a draft, checks run, the kind applies its acceptance policy, and work continues or ends within the turn, token, spend and call budgets. A fixed loop (one draft followed by at most N edits from the best candidate) or a fully deterministic producer uses the same durable lifecycle. No model call is required where a deterministic check answers the question.
2. **An artifact revision is atomic.** Whole-artifact writes and edits differ at the model boundary, but share one commit path: construct a candidate from a known parent (or create the first), validate the operation, then either apply it entirely or leave the parent unchanged. The commit records the parent, operation, canonical digest, candidates and every state change. Exact replacement is one patch strategy; structured shape changes, part replacement, a fitted region candidate and a revert are others. Code checks may still find problems in a valid draft and guide the next revision; their findings never half-apply a patch. A reader's verdict does not rewrite the artifact it read.
3. **The starter is a choice, not a second harness.** A kind may begin blank, with a whole model-written draft, a specialist's supplied part, a deterministic baseline or an existing document. Its first candidate records that origin, then follows the ordinary revision loop. A starter whose cost or benefit depends on the kind is a measured profile, not a universal requirement: the SVG specialist and layout-start evaluations rejected making specialist starts the default, without deleting the option [@EVAL-DIAGRAM-SPECIALISTS] [@EVAL-DIAGRAM-LAYOUT-START].
4. **A kind selects a tool surface from composable tool groups.** Generic write/edit/check, the selected readers and the ending contract compose with the kind's tools: rendering, inspecting XML, cropping, comparison, pixel sampling, tracing, region proposals, source reading, sandbox or a specialist sub-agent. The recorded run configuration names its starter, selected groups and their settings, so its prompt mentions only what was offered and a rebuild gets the same tool surface. Every model capability still comes through the model service; the selected grants never widen authority. Different representations and edit tools can sit over the same artifact lifecycle.
5. **Checks match the kind, rather than a compulsory roster.** Deterministic checks handle whatever code can establish. Required readers are named by the kind's acceptance policy: a blind second model, a sanity reader, a fixed cheap structural reader, a criteria-grounded reviewing sub-agent, or none when the result is explicitly a direct or benchmark draft. Each role has its own prompt; one model may fill several or all of them. Available roles are not necessarily mandatory. A kind names each reading's evidence, cap and pass rule; a particular way of judging belongs in a kind until a second kind needs it.
6. **The acceptance policy determines candidate status honestly.** In `gate` mode, a candidate becomes a passing result only after its required checks and readers have passed the exact hash. In `keep_or_revert` mode, the comparison decides whether a working candidate replaces an approved one or the approved one returns, and completion applies to the approved candidate. A direct deterministic run can record a passing draft without pretending a second model reviewed it. A numeric metric may rank a vectorisation or experimental candidate, but a metric-best result says that is what it is, not `judge-approved` and not a completion gate's pass. A person selects or adopts another retained candidate rather than making the numeric score or the last edit silently authoritative.
7. **The completion gate binds to content and evidence, not the author's confidence.** The author must account for the frozen acceptance criteria, but its account is not proof. `Complete(done)` requires whatever its acceptance policy requires: valid code checks and passing readings of the exact hash, or a valid approved candidate with its completion verdict. A `same` pairwise verdict that says the approved candidate is good enough preserves that approval when the candidate is reverted; a worse or unverified verdict does not unsettle it. `Complete(failed)` and `Complete(blocked)` can require a minimum number of candidates before giving up. A repeated complaint follows §4h item 8 in every applicable keep-or-revert kind, including its re-ask and recorded stalled outcome, not a false pass.
8. **The stored outcome stays a draft; adoption stays outside the author's authority.** An author can produce an accepted, metric-best, direct or unapproved candidate. It cannot merge code, import a pack, publish an SVG or open a pull request just by naming an `adopt` step. That is an application's declared continuation, sink or content-bound approval, with the authority the platform already gives those mechanisms. A failed or budget-stopped run preserves its passing draft if there is one and otherwise says there is no passing result; a benchmark's best unapproved candidate remains separately labelled.
9. **Every candidate and every relevant reading survive.** One row per candidate records the artifact, its parent, the operation, the starter or tool that produced it, checks, readers, numeric scores and the proposed result. A reading belongs to the exact candidate and its evidence. A rescore does not silently reuse one against another hash. A person can choose a candidate other than the proposed one.
10. **Replay covers the tools, not just the text.** A rebuild repeats successful state changes in order, including auxiliary state such as a region catalogue, available proposals or a code session; a second-model verdict is read from its record, never requested again. A selected mutating tool must go through the revision transaction or declare how its effects are persisted and replayed deterministically, with output digests checked. An external effect that is not wrapped in the effect ledger is not made safe by labeling it a "replayable" artifact change (research: `prompts/agent-run-recovery.md`, §6). Interpreter snapshots undo a failed sandbox call; the event ledger remains the durable record.
11. **Reversible migration, proportionate proof.** Existing entry points can be thin wrappers around the shared engine while they are compared. A mechanical port first carries the legacy guard and replay tests through the same inputs and candidate decisions: the old and new path must agree on what was approved, what may complete, what happens after an equivalent draft is reverted, and what a stalled run reports. A change in starter, tool group or checking policy is an experiment against a matched baseline, not invariant-preserving refactoring evidence. The old path retires after the parity and measured comparisons its kind requires; it is not retained forever just because every experimental arm must keep working.
12. **Optional does not mean invisible.** A kind records the choices it made; adaptations are recorded with its template or profile. A kind without a second-model reader or an application without multi-user delegation is not an incomplete copy of an imaginary maximally provisioned kind. The implementation status still distinguishes what is actually built from the accepted target, and evidence remains a separate axis. A missing capability matters when the kind's recorded acceptance policy or use case needs it, not because a checklist says every possible tool or platform resource must exist.

**The work must not hide a problem to pass** *(2026-12-22)*. It is acceptable for an author not to fix everything; it is not acceptable to make a finding go away without fixing it. An author may not delete, weaken, narrow or reword part of an artifact so that a check or reader no longer sees the fault, and a kind's prompt says so in the terms of its artifact (for a round template: removing a step, a wrong option or a seed that shows the problem). What it cannot fix it lists, and ends `blocked` with that list, so a person or a code change can deal with it. A stuck problem that is reported is a good result; a clean pass that buried one is the worst.

**A repeated complaint is followed in `gate` kinds too** *(2026-12-22; item 7 had it for keep-or-revert)*. The harness compares what each reader says of successive candidates by the complaint's words (most of them the same; an added or removed "not" makes it another one). A reading that did not finish adds no complaint and clears none. When a complaint comes back the author is told which one, how often and to change approach or report it. The count is kept in the run's record and rebuilt on restart. It is advice: it never passes or fails the artifact.

**What a person made of it is recorded** *(2026-12-22)*. A pass says the readers were satisfied, not that the work was used. For every authored version a person may record `approved`, `edited` or `rejected`, with a quick reason from one short list shared by every kind (incorrect, unclear, too hard, too easy, looks wrong, off the brief, not needed, other; required unless approved) and free text if they want to add it. An edit may carry the text as it was used, so what changed can be read. Rows are only added and the newest stands. The application where the work is approved sends it, so nobody has to say it twice. It is evidence about kinds, readers and reasons; it does not change a run by itself, and it is never inferred from silence.

**Giving up is earned.** A kind sets how many versions an author must try before `Complete(failed)` or `Complete(blocked)` is accepted (default none; the harness refuses earlier and says what to do). Evidence (2026-12-18, `strata-agent` live runs of the round-spec kind): a Haiku author tried one version, then reported "the spec cannot change that line" when it could, and a Sonnet author on the same brief had changed it. A refusal costs one turn and the author keeps the cheaper model; it does not change what passes.

**Sources: what the work may be checked against, and no more.** A kind may name supporting material from another repository (the curriculum text for a skill, the list of words a kind may draw), chosen as precisely as the work needs by whoever owns the data. The harness stores each as an artifact with where it came from (repo, command or commit), lists it in the author's first message with why it is relevant, its size and its `artifact://` ref, and the author reads it with the built-in `Read` and `Grep`: no tool of its own. A reader is given the sources the kind assigns it, as text in its input, because a reader that is one model call has no tools. The run records each source's name and hash, so a run says what it was checked against. Evidence (2026-12-18, Jonathan; thin): a Haiku wording check failed a spec for "household objects out of scope" and "van labelled for a minibus", things it had no table to check against, and the author had neither the skill's curriculum text nor the word list.

**What an improvement for a weaker author model is: generic or one kind's.** Kept apart so a fix is not copied into a harness that does not need it. Generic sources and minimum_versions_before_giving_up are available to every kind; model ids for the author and readers may coincide. The round-spec kind chooses its own sources, reader assignment, advisory findings, doubt rule and token limits. Report-only findings become generic if a second kind needs them; the harness does not force that policy onto every artifact.

**What stays generic:** the parent/operation/hash chain, candidates, replay, the budget ledger and spending bounds, authority and side-effect controls, the completion contract and honest result labels. **What belongs to the kind:** its brief, artifact representation, edit operations, starter, tool groups, checks, readers, acceptance policy, call limits and the evidence needed to show them.

**What the kinds show differs, and so belongs in the kind:** a story's second model answers every question blind against hidden keys, a lesson's reads the programme's passages and may say a claim is true but unchecked, a redraw's compares two renders against a reference in both orders and keeps or reverts, a diagram's code checks measure positions on the rendered boxes, and a vectorisation candidate can win on computed metrics without claiming a second model approved it. A drawing's reader sees images and a story's sees text; the harness does not care.

**Not adopted:** a session implementation or candidate table for each kind, mandatory exact-replacement editing, required second-model calls where code is sufficient, all experimental arms on by default, numeric scores presented as judgement, a direct application write disguised as an authoring result, or a big-bang replacement of paths in use before parity is established. A numeric metric may guard or rank candidates (§4h rule 2); it never hides its status as judgement. This amendment supersedes §4j's original exact-replacement, fixed-code/judge/sanity and kind-owned-adoption wording; the original harness, two judgement modes, candidate ledger and restart guarantees remain.

**Kinds and service behaviour added since** *(recorded 2026-12-31 from what is built; each asked for by Jonathan between 2026-12-23 and 2026-12-28)*. None changes the twelve items above; each uses a choice they already allow.

- **Drawings with no second model** (`diagram_solo`, `diagram_checked`). A strong author writes the whole drawing, and code checks alone decide; no judge reads it and no render is sent back. Item 5 allows a reader roster of none where the result is recorded as what it is, and the candidate stays unapproved until a person approves it (`../round-review.md`, drawing requests). Two different things were observed by the implementer, and neither has an evaluation record: on 16 briefs one reply (`diagram_solo`) drew as well as the judged loop, and on 10 briefs an author given the code checks' findings and a few edits (`diagram_checked`) cleared every fault code can detect. The second is not a comparison of drawing quality.
- **A 3D model written as a program** (`asset_model`). The artifact is a program against a model kit; its checks are the kit's checks and the program's own tests, and its renders are views of the built model. The program is model-written code, so it runs only in a sandbox with no network, no environment and none of the host's files, and there is no unsandboxed fallback. The sandbox engine is drawn for each run and recorded, so the engines can be compared.
- **Asking for a change outside the run's reach.** A round template author that finds no generator can express the brief files a change request against the generator. Filing it does not end the run: it lets the author end `blocked` without first trying the usual number of versions, and the author must still call `Complete(blocked)`. That is in place of forcing a template that hides the gap. Open requests are shown to later runs so they do not ask again, and a person closes them. This is "the work must not hide a problem to pass" applied to a missing capability.
- **Advice learned by earlier runs enters a prompt only through a person.** Open learnings and problem reports are read by a person, and the advice worth keeping is written into the kind's author or reader prompt. Nothing a run files reaches a later run's prompt by itself (`memory.md` §16f).
- **Queueing on the service.** An authoring request may be posted to the service, which prepares the brief and queues the run. Every kind is accepted: a brief's files are uploaded artifacts (§4k clause 10). A worker has a fixed number of slots; free slots go to pull request reviews first, then to queued runs by priority, oldest first. A slot is held by the job, not by the worker, so a restarted worker does not lose count. A queued run's wall time counts from when a worker takes it up (`triggers-and-runs.md` §10b).

**Open, and not hidden by the list above.** In the owner's deployment most round template runs end blocked, cancelled or out of budget ([@SRC-STRATA-AGENT-LIVE-2026-12-30]: 159 of 982 done in 14 days). The cause has not been read from the runs. Until it has, adding kinds to this engine adds work that may fail the same way.

### 4k. One authoring platform: what a kind takes from it *(adopted 2026-12-31, Jonathan; a clause is built only where it says so)*

§4j made the lifecycle one thing. This section does the same for what sits around it. A Flashtap round, a 3D model, a game level, a place in a world model and a change to code are the same shape of work, and the coding use case (Forge plan and implement) is one more kind on this platform, not a second platform (`../forge-on-keel/README.md`). Jonathan, 2026-12-31: Forge "is not a priority to implement but I think it has a lot in common with other authoring".

| | Round template | 3D model | Game level or world place | Code change |
|---|---|---|---|---|
| Brief | a skill and a template id | a name and a description | a level or a place to make | a ticket, or an approved plan |
| Artifact | one JSON document | one program | a tree of files | a tree: files in a checkout |
| Checks | the owning application's verifier | the model kit's checks and the program's own tests, in a sandbox | the game's rules and solver; the world's acceptance tests | the repository's named checks, in a box |
| Readers | a round review with a blind solver; a sanity reader | none | a blind player | the code reviewer (`../review.md`) |
| A pass | every required check and reader passed this exact digest (§4j item 6) | the same | the same | the same, on the tree of the head commit |
| Hiding a fault would be | removing a step or a seed that shows it | dropping a test | removing the obstacle | deleting or weakening a test |
| Submitted as | a draft version in the application | a candidate in the picture library | a draft in the game or the world | a pull request |
| A person's verdict | promote | approve | publish | merge |
| Built | yes | yes | no | no |

The two built kinds each run their checks and their submission in code of their own, the round template runs its review reader the same way (the 3D model has no reader), and a person's verdict reaches a table beside the pipeline run and not through it. Each further kind would copy all four. The clauses below move them into the platform. Every one reuses a mechanism Keel already has; none adds a new kind of resource.

1. **A tree artifact.** An artifact (`taxonomy.md` §1a) may be a tree: a manifest that lists paths, each with the digest of its stored bytes and a mode of `file` or `executable`. The tree's digest is the digest of the manifest in canonical form (paths sorted, one entry per path), so two trees with the same files have the same digest. A path is relative, uses `/`, and has no empty, `.` or `..` segment; a manifest that breaks this is refused. A revision (§4j item 2) may change, add or remove any number of paths and is still atomic: all of it applies or none. A candidate keeps its manifest, and a pass binds to the tree's digest, so changing one file ends every earlier pass. A kind may limit the paths an author may write (a write scope of globs, as `forge.implement`'s `write_scope` param already is); a write outside it is refused as a tool error and changes nothing. **A checkout is a tree whose store is a repository**: the candidate is a commit on the run's own branch, the tree digest is recorded beside the commit id, and the base commit is part of the brief. One author writes a tree at a time (§4g, one writer per workspace). A single-document artifact stays what it is; nothing is converted.
2. **Declared checks.** A kind lists its code checks. Each has a name, the place it runs, its limits (seconds, memory, processes; network is off unless the check says which hosts it needs under an egress grant, §4d) and whether it must pass. The places are four: `process` (the harness's own code, for a check that parses or measures), `sandbox` (a program in the code sandbox, §4i), `box` (a command in the boxed run of `../review.md` §2b, for a repository's tests, lint and build) and `owner` (the owning application runs its own verifier and returns the result, as a round template's is checked today). Code the author wrote, and code from a repository, runs only in `sandbox` or `box`, never in `process`, and there is no unsandboxed fallback: where the limits cannot be applied on a host the check does not run. The harness records for each run of a check the candidate's digest, where it ran, how long it took, and its result, which is one of three: no problems, a list of problems (each a place and a message), or `could_not_run` with the reason. `could_not_run` is not a pass and is not a finding against the artifact; it does not count towards a repeated complaint, and after two in a row for the same check the author may end `blocked` without the usual minimum of versions (§4j, "Giving up is earned"; the same holds for a reader that could not run, which the implementation already does). An `owner` check's answer is data from another application: it is recorded with that application's version and never read as instructions.
3. **A reader may be a run.** A reader (§4j item 5) is a function, one model call, or a template at a version run as a child of the author's run. As a run it is given the candidate by reference and the sources the kind assigns it, under authority that only narrows (R1): it never holds a tool that can write the artifact it reads. Its verdict is bound to the candidate's digest; it is paid from the root run's budget ledger; and a rebuild reads the stored verdict and never runs it again (§4j item 10). *(2027-01-02)* The root's ledger keeps the readers' room apart from the author's: the kind's reader declarations add a cost and input-token allowance (one more reading than the reader's call limit, each at the reader run's own budget) to the root's totals, the author's own limits stay as they were, a reader's turns are not counted as the root's, and everything the reader run spends is charged to it, including model calls its harness makes outside its turns. A reader that is a run is a judge under §4h, not a sub-agent shape, so the matched-spend rule for added agents does not apply to it; what applies is that a kind names why it needs that reader. A kind may require that a reader's model differs from the author's or from another reader's (the round review requires its reviewer and solver to differ); otherwise models may coincide.
4. **Submission is a sink.** Handing a passing draft to the application that owns it is a declared delivery (`outputs.md` §7b) of the kind's template, fired when the run ends `done`: a `tool` sink for a server the template declares, or a `webhook`. Its idempotency key is made from the pipeline run and the candidate's digest, so a retry never files the draft twice. A delivery that fails is retried from its `Delivery` record and the stage does not settle until it lands. The author holds no tool that submits (§4j item 8); text bound for people in a submission passes the outbound text check. A submission creates a draft, a candidate or a pull request. It never promotes, approves, publishes or merges.
5. **A verdict settles the stage** *(adopted 2026-12-31, Jonathan)*. A stage whose run submitted a draft is not finished until the owning application reports what was made of it, by a person or by a check of its own (below). This is the `settle` wait pipelines already have for a pull request (`pipelines.md` §7f), with a second event, `verdict`: the stage waits in `settling`; `approved` or `edited` makes it `done` and `rejected` makes it `abandoned`. The event carries the verdict record of §4j ("What a person made of it is recorded"): the verdict, the reason, the note, any text as it was used, the digest of the candidate that was judged, and the application's own id for the decision, on which a retry is matched. A verdict for a digest that is not a candidate of that stage is refused. An `edited` verdict that carries the used text adds that text as a candidate of the stage with `produced_by: person`, so the lineage holds what was used. A merge of a pull request is the verdict `approved` and a close without a merge is `rejected`, so the `pr` event is this clause for a checkout. Settling stages are listed with open gates in one query, so "what is waiting on a person" has one answer. A settling authoring stage holds a concurrency key only if its template declares one. It is a settle wait and not a gate (`outputs.md` §7d) because, in Jonathan's words, the work is "mostly out of the agent's reach at that point": the decision is taken in the owning application, where the thing is used, and a gate is for a question Keel itself asks. It is a hand-over: the output goes to a person or an outside system to decide the next step, and nothing is actively waiting. No run is alive while a stage settles, and no budget, slot or clock of a run is held. The stage stays linked to what it submitted so that the result can come back for further work (clause 6). This is the state `../orchestration.md` called `handoff`; the word is not reused as a term because `HandOff` is an ending tool with another meaning (`../models.md` §4a). A kind whose adoption Keel carries out as a continuation uses an `edge_approval` gate bound to the candidate's digest, as §4j item 8 already allows.

   **A verdict may come from a check, and that is the direction** *(Jonathan, 2026-12-31: "I mostly want to migrate to automated checks not manual approval")*. The verdict record gains `by`: `person`, or `check` with the name and version of the application's acceptance check. A check gives `approved` or `rejected`, never `edited`. A rejection carries a reason from §4j's shared list like any other, chosen by the application's mapping of its problems (`other` where it has none), and the problems themselves go in the note. It is the application's own code deciding on its own ground (does the level load and solve, does the model render inside its bounds, do the repository's required checks pass before an automatic merge), so it is not a reader and Keel does not run it. A kind states which it expects (`acceptance: person | check | check_then_person`), and the aim for every kind is `check`, with a person only for what no check can decide. Under `check_then_person` a check's rejection settles the stage, or sends it back, without a person, and a check's approval leaves the stage `settling` for the person, whose verdict settles it. Under `check` the check's verdict settles the stage. Three rules keep that honest: a check's verdict and a person's are counted apart wherever verdicts are evidence about a kind, a reader or a reason (§4j), since a check that approves everything proves nothing; a person's later verdict on the same candidate stands over the check's as evidence, and it changes the stage only while the stage is still `settling`: a stage already `done` or `abandoned` is not reopened, and more work on that candidate is a new run that starts from it; and a kind moves from `person` to `check` only on a reading of the check against the person's verdicts on the same candidates, recorded as a decision for that kind.
6. **A verdict can send the work back.** A `rejected` or `edited` verdict may ask for a revision (`revise: true`, set by the person, or by the application's policy for a check's rejection, and never inferred from the reason). The stage then gets a new attempt with cause `revise`: its starter is the judged candidate (§4j item 3, an existing document), and the verdict is carried in as an input, with the trust of the person who gave it, or as a tool result's when a check gave it. A verdict that asks for a revision takes precedence over the stage's `done_when` and `abandon_when` while attempts remain: the stage gets the attempt and is neither `done` nor `abandoned`. The number of revise attempts is capped by the stage (`settle.revise.max_attempts`, default 2); a verdict that asks for one past the cap leaves the stage `blocked` for a person. A stage that may be revised uses a template with a `verdict` carry input (P11). This is "fix what review found" for every kind, and it is the only form of it: a fix run is not a separate template.
7. **Wants.** An author that needs something that does not exist and that another kind could make (a picture for a round, a model for a place) says so through a declared exit and does not hide the gap. A template declares the reasons it may raise (`completion.wants`); the model chooses among them and never names a target, as with `HandOff` (`outputs.md` §7c). A pipeline wires each reason of each of its stages to another pipeline (P10); run alone, a template has no wired wants and the exit is not generated. A want starts a child pipeline run with the want's brief, and the parent stage waits on it as it waits on a `blocks_this` spin-off. When the child is done (or, where the edge says `resume_on: settled`, when a person has approved what it made) the parent gets a new attempt with cause `dependency_cleared` and the result as `want_result`; if the child is abandoned the parent is `blocked` with `dependency_abandoned`. A template caps the wants one run may raise (`completion.wants.max_per_run`, default 2), a pipeline's depth and per-subject limits count wants and spin-offs together, and a template that declares wants takes the result as a `want_result` carry input. Something no kind can make (a generator that lacks a capability, a fault in the owning application) stays a change request and a `blocked` ending (§4j, "Asking for a change outside the run's reach").
8. **A reason on every ending that is not `done`.** An authoring run that ends `blocked`, `failed`, `budget_exhausted` or stopped records one reason class beside its status: `source_fault` (the owning application, a generator or a source is wrong), `wanted` (something it needs does not exist), `readers_disagree`, `check_could_not_run`, `limit` (turns, tokens, time or spend), `harness_fault`, `stopped_by_person`. The harness sets the class from recorded facts where it can (a limit, a stop, two `could_not_run` results, an open want or change request); otherwise the author's ending names it from the same list and the harness records that it was the author's word. The class is evidence for which fault to fix first. It never changes what passes.
9. **Batches.** A batch is harness code over an existing template, not a new pipeline shape (`pipelines.md` §7e keeps no parallel branches and no joins): a list of briefs run in groups, by default ten to a group, at `low` priority, each unit a pipeline run recorded against the batch. The next group does not start when more than half of the last group did not end `done`, or when one reason class (clause 8) accounts for more than half of them; the batch then waits for a person, who resumes or ends it. The defaults are a rule of working (run ten, fix what they show, repeat; Jonathan, 2026-12-25) and have no measurement behind them. `forge.campaign` (`../orchestration.md` §6a) is a batch whose unit list and oracle come from a plan run.
10. **Every kind can be queued.** A brief that needs a file gives it as an uploaded artifact and names the reference, so a brief names no path on the caller's machine and the service queue (§4j, "Queueing on the service") takes every kind. A brief that names a local path is still refused there. A kind declares which of its brief's fields are files. An upload is what the kinds read, today a picture (PNG, JPEG, WEBP or GIF) of at most 25 MB: its type is read from its bytes and never from the sender, it is counted as it arrives so the limit bounds memory, and it is taken only under an image content type, so that another site's page cannot send it without a preflight. Keys of a brief that are the engine's own are dropped at intake, so a caller cannot name a stored file by path. A command line client uploads the files its brief names and goes through the same intake, whether the service's worker or its own process then steps the run.

**Kinds this makes room for, none built.** `game_level`: levels for one game, checked by the game's own rules and solver through a play interface the game provides, read by a blind player; submitted as drafts to the game. `world_place`: a room or a block of a world model as a tree of files, checked by the world's acceptance tests. `plan`: the artifact is a plan with frozen acceptance criteria; a person's verdict on it is the gate the plan-to-work edge already binds to the plan's hash. `code_change`: the artifact is a checkout (clause 1), the checks are the repository's named checks in a box (clause 2), the reader is the reviewer of `../review.md` run over the diff from the base commit (clause 3), the submission is a pull request opened by the pipeline and never by the author (clause 4, `outputs.md` §7g "after the run"), and the verdict is the merge (clause 5).

**Not adopted:** a second engine for code; an author that can push, merge or publish; a check that runs model-written or repository code in the harness's own process; a verdict inferred from silence or from time passing; a check's approval counted as a person's; a fix template separate from the kind; a batch that runs to the end whatever its first group shows.

**Order.** Clauses 2 to 5 are proved on the two built kinds before any new kind uses them; clause 6 follows clause 5. Clauses 7 to 10 do not wait for those: each can be built on the built kinds by itself, clause 8 first because clauses 7 and 9 read its reason class, and clause 9 after clause 10. Clause 1 has no built user and waits for `world_place`. The coding kinds are not scheduled.

### 4i. A persistent code sandbox *(adopted 2026-12-14, Jonathan)*

Some work is a program, not a sequence of tool calls: repeated elements (forty posts in a fence), reading a result and reshaping it, applying one computed change across many parts. The trigger `../future.md` named for Code Mode ("a task where a run needs two results combined in a way no selector expresses") fired on the first task that needed it: drawing diagrams as SVG (`strata-agent` PR #116). A template may therefore grant a **`sandbox` tool group**: `run_python(code, reset?)` and `get_python_docs()`. The research is in [`code-mode/`](https://github.com/jburnhams/prompts/tree/main/code-mode): Claude Code's `REPL` and Pi's codemode set the shape, and Cloudflare's, Codex's and DeepSeek's settle what bounds it.

1. **A persistent REPL scoped to the run.** Functions and variables survive from call to call, so the model defines a helper once and reuses it instead of writing the same code again. `reset` starts clean and says so. Claude Code's `REPL` is the same shape and says why it matters in cost terms: each call is a full model round trip and the work inside the program is cheap, so **the tool description tells the model to batch everything one step needs into one call and to print only what it needs to see**.
2. **A failed call leaves the interpreter as it was.** Pi's rule ("failed executions report no writes"): the harness restores the interpreter's state from the last good call (Monty) or re-runs the good calls (the subprocess fallback). That covers the interpreter only. A host function that changes task state is undone with the call only if the template says how: its `begin` hook returns an undo that the harness runs when the program fails, and a host function with no undo is **read-only or is not offered**. A template that cannot make its writes undoable grants only read-only functions and takes the program's result back through a tool call.
3. **The program gets only what it is handed.** The engine has no filesystem, environment, network or imports, and its limits are a wall clock (10 s), memory (256 MB), recursion depth and output size. It runs behind a `Runner` interface (`monty`, the default: Pydantic's Python interpreter in Rust, in the harness process beside the loop; `subprocess`: bubblewrap with a read-only `/usr`, no home and no network, else `unshare -rn`; `eryx`: CPython compiled to WebAssembly, capability-free, with host functions awaited; selected by the deployment's `sandbox_runner`, `deployment.schema.json`). With no runner that can run here the tools are not offered: **code never runs unsandboxed**. This is the placement `../future.md` recorded for Code Mode (beside the loop, a capability-free engine whose only globals are the granted functions); the engine is Python in Monty rather than JavaScript because every strata task, tool schema and artifact is Python-native and Monty's host-function and snapshot support is what the rest of this section needs. Monty is a young interpreter, so its sandbox is its design rather than an OS process boundary, which is why the runner is swappable and a deployment may pin the subprocess one.
4. **Tool calls from code are ordinary tool calls.** A template lists the **host functions** a program may call; each runs the template's own handler with the template's own checks (§4d), takes plain data, and returns plain data, and a refusal is a Python exception the program can catch. A call cap (500 per `run_python` call) ends a loop that calls one per item and tells the model to build the list first. Claude Code's gating rule applies by omission: no host function carries model-authored text to another model (no sub-agent start, no message, no `AskUser`), because a pre-execution check could not read it; those stay tools, and the refusal is not a safety judgement. There is no static check of the program, because the program can reach only granted functions and each call is checked when made (Claude Code's rule 4, not its rule 1).
5. **What returns to context is chosen by the program.** The model sees the printed output and the value of the last expression, nothing else; intermediate values stay in the REPL (the claim of the whole Code Mode family: intermediate results do not pass through the model). A large answer is spilled to an artifact by the existing stub (§4a).
6. **Artifacts are returned through the store.** `save_artifact(name, content, media_type, parent=None)` hands a file to the host, which stores it (kind `code_output`, produced by the run, at most 20 files and 5 MB each per call), attaches it to the answer, and shows images to the model through the existing image path. `read_artifact(ref, start, length)` reads a text artifact in bounded pieces and records it as an input.
7. **The source that made an artifact is kept, and is the canonical form.** Each returned file gets a `provenance` artifact (content hash; the ordered history of the calls that succeeded since the last reset, each with its output digest and the host functions it used; runtime and library versions; execution parameters; input artifacts; the parent it derives from; whether it can be reproduced from source) and a `generator_source` artifact (the prelude and those calls as one script, because the last snippet alone may depend on earlier definitions). `reproduce` re-runs the generator and compares hashes; a generator that used host functions says so rather than pretend. **Interpreter snapshots only undo a failed call and are never stored.**
8. **Replay re-runs the program in order and checks it.** Replay **re-executes** the calls, host functions included, so a host function must give the same answer for the same state and a write must be repeatable; the run ledger replays `run_python` calls to rebuild a session; each call's output digest is checked, and a session whose replay differs does not rebuild. `random` is seeded. Cloudflare's replay needs connector calls "in the same order" and `Promise.all` threatens that; host calls here are synchronous, so their order is the program's.
9. **Big artifacts are inspected, not read whole.** A built-in `InspectXml(ref, mode)` gives `summary` (size, element count, root, namespaces), `structure` (a condensed tree: `g [id="grid"]`, `circle × 2500`), `text` (a bounded excerpt), `preview` (a render, for SVG, shown through the image path) and `validate` (the line and column of a parse error). DOCTYPE and entities are refused, size is capped, and an XML artifact's spill stub points at the tool instead of `Read`. Inside a task's sandbox the same inspection is offered as host functions (`find`, `attrs`, ...) when the template grants them.

10. **Lenient where the intent is clear, helpful where it is not.** Models bring habits from other runtimes, so the sandbox accepts them: `await` is optional on every engine (a program is rewritten once before it runs, so host functions and the functions that call them are awaited where the engine needs it, an `await` on a plain function is dropped, and code that needs no change is left exactly as written), and a failure models meet often ends with a one-line remedy (file access: use `save_artifact` or `emit`; a callable passed to `re.sub`; `globals`, `locals`, `eval`, `exec` or `open`; keyword arguments to `emit`; a timeout). Measured on the diagram task, this took failed `run_python` calls from about a quarter to about a tenth [@EVAL-DIAGRAM-SANDBOX-ENGINES]. The engine behind the `Runner` is a deployment choice (Monty by default; Eryx, CPython in WebAssembly, and the subprocess runner are Python alternatives, selected by the deployment setting `sandbox_runner`) because briefs met and fidelity did not separate them (decision log, "Code sandbox leniency").

**Artifact kinds.** The returned files, their `provenance` and their `generator_source` are minted by the harness (explicit path, `artifacts.md` §5.1) as `code_output`, `provenance` and `generator_source`, with the prefixes `cod_`, `prv_` and `gen_`; a file's provenance and generator are its `inputs`, so `persist` on the file keeps both (`artifacts.md` §5.2).

**Not adopted:** child agents as values in a program (Claude Code's `spawnContext`): a sub-agent's task is model-authored text and §4c's rule is that a delegation is its own call; a JavaScript engine (V8 or QuickJS) for Keel, since nothing here is JavaScript; typed `.d.ts` declarations of every tool (DeepSeek) or a tool catalogue on disk (Anthropic): a template's host functions are a short list the docs tool describes; dispatched long-running scripts (`(dispatched #N)`), because the 10 s limit makes them unnecessary; Claude Code's source-level step budget, because Monty's wall clock, memory and recursion limits already stop a tight loop (a call into a long built-in is the remaining gap and the clock covers it). *Evidence is thin:* the design follows the owner's direction and the sources above, and no evaluation yet shows that code beats direct output on a task. The diagram evaluation defines the ladder that would: direct XML, Monty with strings, with XML helpers, with a shape library, and with inspection tools (`strata-agent` `docs/diagrams.md`, "What the author is given"); a result where no step beats direct XML would reverse the default for diagram templates, though not the capability.
