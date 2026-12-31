#!/usr/bin/env python3
"""Validate Keel's examples, and Forge's configuration in ../forge-on-keel, against the schemas, then run the
publish-time rules from rules.md §11 that a JSON Schema cannot express.

    python3 -I spec/keel/check.py

Needs jsonschema>=4.18 and PyYAML. Exits 1 on any error.
"""

import copy
import datetime
import hashlib
import json
import pathlib
import re
import sys

import yaml
from jsonschema import Draft202012Validator, FormatChecker
from referencing import Registry, Resource

HERE = pathlib.Path(__file__).resolve().parent
# Keel's schemas, examples and OpenAPI live in the repository's contracts/ (moved from prompts 2026-12-03).
ROOT = HERE.parent.parent
CONTRACTS = ROOT / "contracts"
SCHEMAS = CONTRACTS / "schemas"
EXAMPLES = [CONTRACTS / "examples", HERE.parent / "forge-on-keel", HERE.parent / "lens-on-keel"]
BASE = "https://keel.example/schemas/"

TIER_ORDER = {"economy": 0, "standard": 1, "strong": 2}
INPUT_ONLY_TRUST = {"principal", "external"}
WRITE_TOOLS = {"builtin/Edit", "builtin/Write"}
HARNESS_NAMES = {"Complete", "AskUser", "HandOff", "Expand", "Task", "Narrate"}
# A $param is allowed under these grant-bearing sections only as a fixed tool argument.
FIXED_ARG = re.compile(r"^/tools/groups/\d+/tools/\d+/params/[^/]+/fixed$")
# Keel's built-in tools and the uses each allows (tools-and-agents.md §4a).
BUILTIN_USES = {"Read": {"call"}, "Edit": {"call"}, "Write": {"call"}, "Bash": {"call"}, "Grep": {"call"},
                "List": {"call"}, "InspectImage": {"call"}, "InspectXml": {"call"}, "RunPython": {"call"},
                "GetPythonDocs": {"call"}, "RequestHelp": {"finish"}}
RESERVED_FINISH_ARGS = {"summary", "report"}

errors = []
warnings = []


def err(where, msg):
    errors.append(f"{where}: {msg}")


def warn(where, msg):
    warnings.append(f"{where}: {msg}")


# --- schema loading ---------------------------------------------------------

def load_registry():
    resources = []
    for path in sorted(SCHEMAS.glob("*.schema.json")):
        schema = json.loads(path.read_text())
        resources.append((schema["$id"], Resource.from_contents(schema)))
    return Registry().with_resources(resources)


REGISTRY = load_registry()


def validate(where, ref, instance):
    v = Draft202012Validator({"$ref": BASE + ref}, registry=REGISTRY, format_checker=FormatChecker())
    for e in sorted(v.iter_errors(instance), key=lambda e: list(e.absolute_path)):
        path = "/" + "/".join(str(p) for p in e.absolute_path)
        err(where, f"schema {ref} at {path}: {e.message[:300]}")


# --- resolution: extends and saved groups --------------------------------------

def merge(parent, child):
    """Objects deep-merge, arrays replace, null deletes (template.schema.json)."""
    if not isinstance(parent, dict) or not isinstance(child, dict):
        return child
    out = dict(parent)
    for key, value in child.items():
        if value is None:
            out.pop(key, None)
        elif key in out:
            out[key] = merge(out[key], value)
        else:
            out[key] = value
    return out


def flatten(template, templates, seen=()):
    """Return (params, spec) with every ancestor merged in."""
    parent_ref = template.get("extends")
    if not parent_ref:
        return template.get("params", {}), template["spec"]
    key = (parent_ref["name"], parent_ref["version"])
    if key in seen:
        raise ValueError(f"extends cycle through {key}")
    parent = templates.get(key)
    if parent is None:
        raise ValueError(f"extends unknown template {key}")
    params, spec = flatten(parent, templates, seen + (key,))
    return merge(params, template.get("params", {})), merge(spec, template["spec"])


def saved_tools(ref, saved, stack=()):
    key = (ref["name"], ref["version"])
    if key in stack:
        raise ValueError(f"saved group include cycle at {key}")
    group = saved.get(key)
    if group is None:
        raise ValueError(f"unknown saved tool group {key}")
    tools, servers = list(group["tools"]), list(group.get("servers", []))
    for inc in group.get("include", []):
        t, s = saved_tools(inc, saved, stack + (key,))
        tools += t
        servers += s
    return tools, servers


def resolve_groups(spec, saved):
    """Inline saved groups the way :publish does, so every later rule sees one shape."""
    tools_spec = spec.get("tools")
    if not tools_spec:
        return spec
    groups, servers = [], list(tools_spec.get("servers", []))
    for g in tools_spec.get("groups", []):
        if "ref" not in g:
            groups.append(g)
            continue
        tools, extra = saved_tools(g["ref"], saved)
        group = saved[(g["ref"]["name"], g["ref"]["version"])]
        inline = {"id": g.get("id", g["ref"]["name"]), "tools": tools}
        if "visibility" in group:
            inline["visibility"] = group["visibility"]
        groups.append(inline)
        servers += [s for s in extra if s["id"] not in {x["id"] for x in servers}]
    return {**spec, "tools": {**tools_spec, "groups": groups, "servers": servers}}


# --- helpers ------------------------------------------------------------------

def walk_params(node, path=""):
    """Yield (json_path, param_name) for every {"$param": ...} in node."""
    if isinstance(node, dict):
        if set(node) == {"$param"}:
            yield path, node["$param"]
            return
        for k, v in node.items():
            yield from walk_params(v, f"{path}/{k}")
    elif isinstance(node, list):
        for i, v in enumerate(node):
            yield from walk_params(v, f"{path}/{i}")


def group_tools(spec):
    groups = {g["id"]: g for g in (spec.get("tools") or {}).get("groups", [])}

    def expand(gid, stack=()):
        if gid in stack:
            raise ValueError(f"tool group include cycle at {gid}")
        tools = list(groups[gid].get("tools", []))
        for inc in groups[gid].get("include", []):
            tools += expand(inc, stack + (gid,))
        return tools

    return groups, {gid: expand(gid) for gid in groups}


def tool_name(ref):
    return ref.get("alias") or ref["tool"].split("/", 1)[1]


def uses(ref):
    return set(ref.get("use", ["call"]))


def finish_name(ref):
    """The generated ending tool's name: finish.name, else the alias, else Finish + alias when also callable."""
    if (ref.get("finish") or {}).get("name"):
        return ref["finish"]["name"]
    return tool_name(ref) if uses(ref) == {"finish"} else "Finish" + tool_name(ref)


def finish_tools(spec, agent_name="orchestrator"):
    _, tools_by_group = group_tools(spec)
    agent = spec["agents"].get(agent_name, {})
    return [t for gid in agent.get("grant", []) for t in tools_by_group.get(gid, []) if "finish" in uses(t)]


def want_reasons(spec):
    wants = (spec.get("completion") or {}).get("wants")
    return {r["id"] for r in wants["reasons"]} if wants else set()

def p10(where, name, stages, specs, wants, known=None):
    """P10: every want reason of every stage is wired once to another pipeline, and nothing else is wired."""
    ids, pairs = set(), set()
    for w in wants:
        if w["id"] in ids:
            err(where, f"P10 want id {w['id']} is used twice")
        ids.add(w["id"])
        pair = (w["from"], w["reason"])
        if pair in pairs:
            err(where, f"P10 stage {w['from']} wires want reason {w['reason']} twice")
        pairs.add(pair)
        if w["from"] not in stages:
            err(where, f"P10 want {w['id']} is from unknown stage {w['from']}")
        elif w["from"] in specs and w["reason"] not in want_reasons(specs[w["from"]][1]):
            err(where, f"P10 want {w['id']} wires reason {w['reason']}, which {specs[w['from']][0]} does not declare")
        target = w["pipeline"]
        if target["name"] == name:
            err(where, f"P10 want {w['id']} names its own pipeline")
        elif known is not None and target["name"] not in known:
            warn(where, f"P10 want {w['id']} names pipeline {target['name']}, not among the examples")
        elif known is not None and known[target["name"]] != target["version"]:
            err(where, f"P10 want {w['id']} names {target['name']}@{target['version']}, but the pipeline is at version {known[target['name']]}")
    for sid, (tname, spec) in specs.items():
        wired = {w["reason"] for w in wants if w["from"] == sid}
        for r in sorted(want_reasons(spec) - wired):
            err(where, f"P10 stage {sid} ({tname}) has want reason {r} wired to no pipeline")
        if want_reasons(spec) and "want_result" not in carry_inputs(spec):
            err(where, f"P10 stage {sid} ({tname}) declares wants but has no want_result carry input")

def p11(where, stages, specs):
    """P11: a stage that settles on a verdict and allows a revise attempt takes the verdict as a carry input."""
    for sid, (tname, spec) in specs.items():
        settle = stages[sid].get("settle") or (spec.get("stage_defaults") or {}).get("settle")
        if not settle or settle["event"] != "verdict":
            continue
        if (settle.get("revise") or {}).get("max_attempts", 2) > 0 and "verdict" not in carry_inputs(spec):
            err(where, f"P11 stage {sid} ({tname}) may be revised after a verdict but has no verdict carry input; declare one or set settle.revise.max_attempts to 0")

def p10_self_test():
    """P10 and P11 fire on the cases tools-and-agents.md §4k clauses 6 and 7 name (no failing example ships in contracts/)."""
    carry = lambda c: {"name": c, "source": {"carry": c}}
    spec = {"completion": {"wants": {"reasons": [{"id": "picture", "situation": "x"}]}}, "inputs": [carry("want_result")]}
    plain = {"completion": {}}
    wire = {"id": "w", "from": "author", "reason": "picture", "pipeline": {"name": "drawing", "version": 1}}
    known = {"drawing": 1}
    cases = [
        ({"author": ("t", spec)}, [wire], 0),
        ({"author": ("t", spec)}, [], 1),
        ({"author": ("t", plain)}, [wire], 1),
        ({"author": ("t", spec)}, [{**wire, "pipeline": {"name": "self", "version": 1}}], 1),
        ({"author": ("t", spec)}, [wire, {**wire, "id": "v", "from": "nobody"}], 1),
        ({"author": ("t", spec)}, [wire, wire], 2),
        ({"author": ("t", spec)}, [wire, {**wire, "id": "v", "pipeline": {"name": "drawing", "version": 1}}], 1),
        ({"author": ("t", spec)}, [{**wire, "pipeline": {"name": "drawing", "version": 2}}], 1),
        ({"author": ("t", {**spec, "inputs": []})}, [wire], 1),
    ]
    for specs, wants, want in cases:
        before = len(errors)
        p10("check.py self-test", "self", {"author": {}}, specs, wants, known)
        got = len(errors) - before
        del errors[before:]
        if got != want:
            err("check.py self-test", f"P10 on {wants} gave {got} errors, expected {want}")
    verdict = {"event": "verdict", "ref": "stage.links.submission", "done_when": ["approved", "edited"]}
    cases = [
        ({"settle": verdict}, {"inputs": [carry("verdict")]}, 0),
        ({"settle": verdict}, {"inputs": []}, 1),
        ({"settle": {**verdict, "revise": {"max_attempts": 0}}}, {"inputs": []}, 0),
        ({"settle": {**verdict, "event": "pr"}}, {"inputs": []}, 0),
        ({}, {"inputs": [], "stage_defaults": {"settle": verdict}}, 1),
    ]
    for stage, tspec, want in cases:
        before = len(errors)
        p11("check.py self-test", {"author": stage}, {"author": ("t", tspec)})
        got = len(errors) - before
        del errors[before:]
        if got != want:
            err("check.py self-test", f"P11 on {stage} gave {got} errors, expected {want}")

def carry_inputs(spec):
    return {i["source"]["carry"] for i in spec.get("inputs", []) if "carry" in i["source"]}


def handoff_reasons(spec):
    handoff = (spec.get("hatches") or {}).get("handoff")
    return {r["id"] for r in handoff["reasons"]} if handoff else set()


def check_constrained(where, path, pname, p):
    if p["trust"] in INPUT_ONLY_TRUST:
        err(where, f"R4 {path}: param {pname} has trust {p['trust']} and may bind to an input only")
    if p["type"] != "boolean" and not any(k in p for k in ("enum", "pattern", "subset_of", "maximum", "max_tier")):
        err(where, f"R4 {path}: config-bound param {pname} must be constrained (enum, pattern, subset_of, maximum or max_tier)")


# --- template rules -----------------------------------------------------------

def check_spec(where, params, spec):
    agents = spec["agents"]
    orch = agents["orchestrator"]
    groups, tools_by_group = group_tools(spec)
    declared_servers = {s["id"] for s in spec.get("tools", {}).get("servers", [])}
    declared_tools = {t["tool"] for tools in tools_by_group.values() for t in tools}

    # R1 grants come only from the job's declaration
    for agent_name, agent in agents.items():
        grants = set(agent.get("grant", []))
        for gid in sorted(grants - set(groups)):
            err(where, f"R1 agent {agent_name} grants undeclared group {gid}")

    # R2 every MCP tool names a declared server
    for gid, tools in tools_by_group.items():
        for t in tools:
            src = t["tool"].split("/", 1)[0]
            if src.startswith("mcp:") and src[4:] not in declared_servers:
                err(where, f"R2 group {gid} uses {t['tool']} but tools.servers lacks {src[4:]}")

    # R3 spawn graph
    for agent_name, agent in agents.items():
        for child in agent.get("spawns", []):
            if child not in agents or child == "orchestrator":
                err(where, f"R3 agent {agent_name} spawns unknown agent {child}")

    # R17 a sub-agent's conventions block is resolved with the run's context.conventions
    for agent_name, agent in agents.items():
        if "conventions" in agent and "conventions" not in spec.get("context", {}):
            err(where, f"R17 agent {agent_name} has conventions but the run has no context.conventions")

    # R4 params: declared, bound by trust, constrained when config-bound
    for path, pname in walk_params(spec):
        if pname not in params:
            err(where, f"R4 {path} binds undeclared param {pname}")
            continue
        at_input = path.startswith("/inputs/") and path.endswith("/source/param")
        grant_bearing = path.startswith(("/system_prompt", "/tools", "/agents", "/completion", "/hatches", "/authority", "/monitors")) or path == "/model/max_tier"
        if grant_bearing and not FIXED_ARG.match(path):
            err(where, f"R4 {path} is not bindable")
        if not at_input:
            check_constrained(where, path, pname, params[pname])
    for inp in spec.get("inputs", []):
        if "param" in inp["source"] and inp["source"]["param"] not in params:
            err(where, f"R4 input {inp['name']} reads undeclared param {inp['source']['param']}")

    # R5 completion form text is the bare form
    comp = spec["completion"]
    if comp.get("form") == "text":
        for k in ("report_schema", "checks", "spinoffs", "wants"):
            if comp.get(k):
                err(where, f"R5 completion.form text forbids {k}")
        if finish_tools(spec):
            err(where, "R5 completion.form text forbids tools marked use: finish")
        if comp["statuses"] != ["done"]:
            err(where, "R5 completion.form text allows statuses [done] only")

    # R6 HandOff reasons are exits; harness triggers name real ones
    reasons = handoff_reasons(spec)
    for ht in spec.get("monitors", []):
        target = ht["action"].get("handoff") or ht["action"].get("skip_to")
        if target and target not in reasons:
            err(where, f"R6 monitor {ht['id']} names unknown handoff reason {target}")

    # R7 continuations (self only): required params bound, carries accepted
    conts = spec.get("outputs", {}).get("continuations", [])
    for c in conts:
        missing = sorted(set(c.get("carry", [])) - carry_inputs(spec) - {"artifacts"})
        if missing:
            err(where, f"R7 continuation {c['id']} carries {missing} but the template has no such carry input")
        for pname, p in params.items():
            if p.get("required") and "default" not in p and pname not in c.get("params", {}):
                err(where, f"R7 continuation {c['id']} does not bind required param {pname}")
        for pname in c.get("params", {}):
            if pname not in params:
                err(where, f"R7 continuation {c['id']} binds undeclared param {pname}")
        if c["on"].get("spinoff") and not comp.get("spinoffs"):
            err(where, f"R7 spinoff continuation {c['id']} needs completion.spinoffs")
    for sink in spec.get("outputs", {}).get("sinks", []):
        if "at" in sink:
            err(where, f"R7 sink {sink['id']} sets at, which only a pipeline sink may")
    ask = (spec.get("human") or {}).get("ask_user")
    if ask and "approve" in ask["kinds"]:
        if not any(c["on"]["terminal"] == "suspend" and c["on"].get("answer") == "approve" for c in conts):
            err(where, "R7 ask_user allows approve but no continuation handles answer approve")

    # R8 Expand reveals only what the orchestrator is granted
    expand = (spec.get("hatches") or {}).get("expand")
    if expand:
        for gid in expand.get("reveals", []):
            if gid not in orch["grant"]:
                err(where, f"R8 Expand reveals {gid}, outside the orchestrator's grant")
    revealable = set(expand.get("reveals", [])) if expand else set()
    revealable |= {ht["action"]["reveal"] for ht in spec.get("monitors", []) if "reveal" in ht["action"]}
    granted_anywhere = {gid for r in agents.values() for gid in r.get("grant", [])}
    for gid, g in groups.items():
        if g.get("visibility") == "hidden" and gid in granted_anywhere and gid not in revealable:
            warn(where, f"R8 group {gid} is granted and hidden with no Expand or trigger to reveal it")

    # R9 a read-only workspace grants no write tools
    ws = spec.get("workspace", {"kind": "none"})
    writable = ws["kind"] == "checkout" and ws.get("writable")
    if not writable:
        for agent_name, agent in agents.items():
            for gid in agent.get("grant", []):
                hits = {t["tool"] for t in tools_by_group.get(gid, [])} & WRITE_TOOLS
                if hits:
                    err(where, f"R9 agent {agent_name} is granted {sorted(hits)} on a read-only workspace")

    # R10 tiers
    max_tier = spec["model"]["max_tier"]
    top = spec["model"]["tier"]
    if isinstance(top, str) and TIER_ORDER[top] > TIER_ORDER[max_tier]:
        err(where, f"R10 model.tier {top} exceeds max_tier {max_tier}")
    for agent_name, agent in agents.items():
        t = (agent.get("model") or {}).get("tier")
        if not isinstance(t, str):
            continue
        if TIER_ORDER[t] > TIER_ORDER[max_tier]:
            err(where, f"R10 agent {agent_name} tier {t} exceeds max_tier {max_tier}")
        if agent_name != "orchestrator" and agent["model"].get("clamp_to_parent", True) and isinstance(top, str) and TIER_ORDER[t] > TIER_ORDER[top]:
            warn(where, f"R10 agent {agent_name} asks for {t} but is clamped to its parent's {top}")

    # R23 a template an outside harness may serve needs a budget that binds without a price (run-spec.md §3f)
    r23(where, spec)

    # R11 tool names unique per agent, including generated ending tools
    for agent_name, agent in agents.items():
        names = {}
        for gid in agent.get("grant", []):
            for t in tools_by_group.get(gid, []):
                generated = ([tool_name(t)] if "call" in uses(t) else []) + ([finish_name(t)] if "finish" in uses(t) else [])
                for n in generated:
                    if n in HARNESS_NAMES or names.setdefault(n, t["tool"]) != t["tool"]:
                        err(where, f"R11 agent {agent_name} sees two tools named {n}")

    # R13 argument overrides
    for gid, tools in tools_by_group.items():
        for t in tools:
            for arg, o in t.get("params", {}).items():
                if "fixed" in o and any(k in o for k in ("default", "enum", "description", "required")):
                    warn(where, f"R13 {t['tool']} argument {arg} is fixed, so its other overrides are never shown")

    # R14 ending tools: how each tool may be used
    for agent_name, agent in agents.items():
        for gid in agent.get("grant", []):
            for t in tools_by_group.get(gid, []):
                src, name = t["tool"].split("/", 1)
                if src == "builtin" and name in BUILTIN_USES and not uses(t) <= BUILTIN_USES[name]:
                    err(where, f"R14 builtin/{name} allows only {sorted(BUILTIN_USES[name])}, not {sorted(uses(t))}")
                if "finish" not in uses(t):
                    continue
                if agent_name != "orchestrator":
                    err(where, f"R14 sub-agent {agent_name} is granted {t['tool']} for use as an ending; only the orchestrator ends a run")
                fin = t.get("finish") or {}
                if fin.get("status") not in comp["statuses"]:
                    err(where, f"R14 {t['tool']} ends with status {fin.get('status')}, not in completion.statuses")
                if fin.get("report") and not comp.get("report_schema"):
                    err(where, f"R14 {t['tool']} takes a report but there is no report_schema")
                for arg in RESERVED_FINISH_ARGS & set(t.get("params", {})):
                    err(where, f"R14 {t['tool']} has an argument named {arg}, which an ending tool reserves")
    if comp.get("complete") is False and not finish_tools(spec):
        err(where, "R14 completion.complete is false but the orchestrator has no tool marked use: finish")

def r23(where, spec):
    """A turn on a plan sign-in has no money cost, so cost_usd cannot stop the run: turns and one of wall_seconds
    and tokens_by_tier must be set unless the template keeps to the gateway."""
    if "harness" not in spec["model"].get("sources", ["gateway", "harness"]):
        return
    budgets = spec.get("budgets") or {}
    if "turns" not in budgets or not ({"wall_seconds", "tokens_by_tier"} & set(budgets)):
        err(where, "R23 budget_needs_unpriced_limit: a template an outside harness may serve sets budgets.turns and one of wall_seconds and tokens_by_tier (cost_usd cannot stop an unpriced run); or set model.sources to [\"gateway\"]")

def r23_self_test():
    """R23 fires on the cases run-spec.md §3f names (no failing example ships in contracts/)."""
    cases = [
        ({"model": {"tier": "economy"}, "budgets": {"turns": 10, "wall_seconds": 60}}, 0),
        ({"model": {"tier": "economy"}, "budgets": {"turns": 10, "tokens_by_tier": {"economy": 1}}}, 0),
        ({"model": {"tier": "economy"}, "budgets": {"turns": 10, "cost_usd": 1}}, 1),
        ({"model": {"tier": "economy"}, "budgets": {"wall_seconds": 60}}, 1),
        ({"model": {"tier": "economy"}}, 1),
        ({"model": {"tier": "economy", "sources": ["gateway"]}, "budgets": {"cost_usd": 1}}, 0),
    ]
    for spec, want in cases:
        before = len(errors)
        r23("check.py self-test", spec)
        got = len(errors) - before
        del errors[before:]
        if got != want:
            err("check.py self-test", f"R23 on {spec} gave {got} errors, expected {want}")

def r12(where, run_as, tool_addresses, servers):
    """Actor credentials (service or workload) plus write tools plus user principals need a harness entitlement check."""
    if "user" not in run_as:
        return
    for address, annotations in tool_addresses:
        src = address.split("/", 1)[0]
        server = servers.get(src[4:]) if src.startswith("mcp:") else None
        if server is None:
            continue
        auth = server["auth"]
        if auth["mode"] in ("service", "workload") and not annotations.get("read_only") and auth.get("entitlement_check") != "harness_policy":
            err(where, f"R12 {address} writes as the actor ({auth['mode']} auth) in something users can run, and {server['id']} has no harness_policy entitlement check")


WAG_PROFILE = "urn:ietf:params:oauth:grant-profile:wag"


def r21(where, server):
    """An actor credential matches what the server's authorization server advertises (authority.md §8)."""
    auth = server["auth"]
    profiles = server.get("snapshot", {}).get("auth_profiles", [])
    if auth["mode"] == "service" and WAG_PROFILE in profiles and not auth.get("workload_declined_reason", "").strip():
        err(where, f"R21 spec_invalid: {server['id']} advertises the WAG profile but is registered with a stored service secret and no workload_declined_reason")
    if auth["mode"] == "workload" and WAG_PROFILE not in profiles:
        err(where, f"R21 spec_invalid: {server['id']} is registered with workload auth but its snapshot's auth_profiles does not list the WAG profile; use service")


def r21_self_test():
    """R21's refusals fire on the cases authority.md §8 names (no failing example ships in contracts/)."""
    cases = [
        ({"mode": "workload"}, [], 1),
        ({"mode": "service"}, [WAG_PROFILE], 1),
        ({"mode": "service", "workload_declined_reason": "  "}, [WAG_PROFILE], 1),
        ({"mode": "service", "workload_declined_reason": "grant TTL too short for batch jobs"}, [WAG_PROFILE], 0),
        ({"mode": "workload"}, [WAG_PROFILE], 0),
        ({"mode": "service"}, [], 0),
    ]
    for auth, profiles, want in cases:
        before = len(errors)
        r21("self-test", {"id": "fixture", "auth": auth, "snapshot": {"auth_profiles": profiles}})
        got = len(errors) - before
        del errors[before:]
        if got != want:
            err("check.py self-test", f"R21 on auth={auth} auth_profiles={profiles} gave {got} errors, expected {want}")


def check_server_auth(where, spec, servers):
    _, tools_by_group = group_tools(spec)
    by_address = {t["tool"]: t.get("annotations", {}) for tools in tools_by_group.values() for t in tools}
    used = {gid for agent in spec["agents"].values() for gid in agent.get("grant", [])}
    addresses = [(t["tool"], t.get("annotations", {})) for gid in used for t in tools_by_group.get(gid, [])]
    r12(where, spec.get("authority", {}).get("run_as", []), addresses, servers)


# --- pipeline rules -----------------------------------------------------------

def check_pipeline(where, pipe, flat_specs, params_by_template, servers, base_templates, known_pipelines=None):
    stages = pipe["stages"]
    pparams = pipe.get("params", {})
    if pipe["entry"] not in stages:
        err(where, f"P1 entry {pipe['entry']} is not a stage")
    for e in pipe["edges"]:
        for end in ("from", "to"):
            if e[end] not in stages:
                err(where, f"P1 edge {e['id']} {end} unknown stage {e[end]}")
    blob = json.dumps(pipe)
    for ref in sorted(set(re.findall(r"pipeline\.params\.([a-z][a-z0-9_]*)", blob))):
        if ref not in pparams:
            err(where, f"P1 expressions read pipeline.params.{ref}, which is not declared")

    specs = {}
    for sid, st in stages.items():
        tname = st["template"]["name"]
        if tname in base_templates:
            err(where, f"P1 stage {sid} uses base template {tname}, which cannot run")
        elif tname not in flat_specs:
            warn(where, f"P1 stage {sid} uses {tname}, not among the examples")
        else:
            specs[sid] = (tname, flat_specs[tname])

    # P2 every exit used is real, and every HandOff reason is wired
    for sid, (tname, spec) in specs.items():
        out = [e for e in pipe["edges"] if e["from"] == sid]
        wired = {e["on"].get("handoff_reason") for e in out if e["on"]["terminal"] == "handoff"}
        for r in sorted(handoff_reasons(spec) - wired):
            err(where, f"P2 stage {sid} ({tname}) has HandOff reason {r} with no edge")
        finish_names = {finish_name(t) for t in finish_tools(spec)}
        for e in out:
            r = e["on"].get("handoff_reason")
            if r and r not in handoff_reasons(spec):
                err(where, f"P2 edge {e['id']} uses HandOff reason {r}, which {tname} does not declare")
            f = e["on"].get("finished_with")
            if f and f not in finish_names:
                err(where, f"P2 edge {e['id']} waits for ending {f}, which {tname}'s orchestrator doesn't have")
            bad = set(e["on"].get("status", [])) - set(spec["completion"]["statuses"])
            if bad:
                err(where, f"P2 edge {e['id']} waits for status {sorted(bad)}, which {tname} never ends with")

    p10(where, pipe["name"], stages, specs, pipe.get("wants", []), known_pipelines)
    p11(where, stages, specs)

    # P3 carry, P4 params
    for e in pipe["edges"]:
        if e["to"] not in specs:
            continue
        tname, spec = specs[e["to"]]
        missing = sorted(set(e.get("carry", [])) - carry_inputs(spec) - {"artifacts"})
        if missing:
            err(where, f"P3 edge {e['id']} carries {missing} but {tname} has no such carry input")
    for sid, (tname, spec) in specs.items():
        tparams = params_by_template[tname]
        bound_sets = []
        incoming = [e for e in pipe["edges"] if e["to"] == sid]
        base = set(stages[sid].get("params", {}))
        if sid == pipe["entry"]:
            bound_sets.append(("entry", base))
        for e in incoming:
            bound_sets.append((f"edge {e['id']}", base | set(e.get("params", {}))))
        for label, bound in bound_sets:
            for pname in sorted(bound - set(tparams)):
                err(where, f"P4 stage {sid} via {label} binds {pname}, which {tname} does not declare")
            for pname, p in tparams.items():
                if p.get("required") and "default" not in p and pname not in bound:
                    err(where, f"P4 stage {sid} via {label} does not bind required param {pname} of {tname}")

    # P5 tiers within the pipeline's ceiling
    if "max_tier" in pipe:
        for sid, (tname, spec) in specs.items():
            tier = spec["model"]["tier"]
            if isinstance(tier, str) and TIER_ORDER[tier] > TIER_ORDER[pipe["max_tier"]]:
                err(where, f"P5 stage {sid} runs at {tier}, above the pipeline's max_tier")

    # P6 reachable, acyclic, within max_hops
    succ = {sid: [e["to"] for e in pipe["edges"] if e["from"] == sid] for sid in stages}
    depth, longest = {}, 0

    def visit(sid, d, path):
        nonlocal longest
        if sid in path:
            err(where, f"P6 cycle through {sid}")
            return
        depth[sid] = max(depth.get(sid, 0), d)
        longest = max(longest, d)
        for nxt in succ.get(sid, []):
            visit(nxt, d + 1, path | {sid})

    if pipe["entry"] in stages:
        visit(pipe["entry"], 0, frozenset())
    for sid in sorted(set(stages) - set(depth)):
        err(where, f"P6 stage {sid} is unreachable from the entry")
    if longest > pipe.get("max_hops", 3):
        err(where, f"P6 the longest path is {longest} hops, above max_hops {pipe.get('max_hops', 3)}")

    # P7 every stage can run as the same principal type
    kinds = None
    for sid, (tname, spec) in specs.items():
        ra = set(spec.get("authority", {}).get("run_as", []))
        kinds = ra if kinds is None else kinds & ra
    if kinds is not None and not kinds:
        err(where, "P7 no principal type every stage allows")

    # P8 sink tools are the pipeline's own declaration
    groups, tools_by_group = group_tools(pipe)
    declared = {t["tool"]: t.get("annotations", {}) for tools in tools_by_group.values() for t in tools}
    declared_servers = {s["id"] for s in (pipe.get("tools") or {}).get("servers", [])}
    for addr in declared:
        if addr.startswith("mcp:") and addr.split("/", 1)[0][4:] not in declared_servers:
            err(where, f"P8 {addr} names a server the pipeline does not declare")
    used = []
    for s in pipe.get("sinks", []):
        server = servers.get(s.get("tool", "/").split("/", 1)[0][4:]) if s.get("tool", "").startswith("mcp:") else None
        if s["kind"] == "tool" and server and server.get("workspace") == "bind":
            st = s.get("at", {}).get("stage")
            spec = specs.get(st, (None, None))[1] if st else None
            ws = (spec or {}).get("workspace", {})
            if not st:
                err(where, f"P9 sink {s['id']} calls a workspace-bound tool but has no at naming the stage whose checkout it acts on")
            elif spec and not (ws.get("kind") == "checkout" and ws.get("retain", "stage") == "stage"):
                err(where, f"P9 sink {s['id']} acts on {st}'s checkout, which is not retained for the stage")
        if "at" in s and s["at"]["stage"] not in stages:
            err(where, f"P8 sink {s['id']} fires at unknown stage {s['at']['stage']}")
        settles = "settle" in stages.get(s["at"]["stage"], {}) if "at" in s else False
        if "at" in s and not settles and s["at"]["stage"] in specs:
            settles = "settle" in (specs[s["at"]["stage"]][1].get("stage_defaults") or {})
        if "at" in s and s["at"]["event"] == "settled" and not settles:
            err(where, f"P8 sink {s['id']} fires when {s['at']['stage']} settles, but that stage has no settle")
        if s["kind"] == "tool":
            if s["tool"] not in declared:
                err(where, f"P8 sink {s['id']} calls {s['tool']}, which the pipeline does not declare")
            else:
                used.append((s["tool"], declared[s["tool"]]))
    r12(where, sorted(kinds or []), used, servers)


# --- main ---------------------------------------------------------------------

def check_ladder(where, tier, binding):
    """tools.md, "When a conversation nears its model's limit": a tier's context ladder rises from its own limit."""
    last = binding.get("context_limit_tokens")
    for i, step in enumerate(binding.get("context_ladder", [])):
        limit = step.get("context_limit_tokens")
        if last is not None and limit is not None and limit <= last:
            err(where, f"tier {tier} context_ladder[{i}] has a limit of {limit}, not above the {last} before it")
        last = limit if limit is not None else last


def ladder_self_test():
    """A ladder that falls, or repeats a limit, is an error; one that rises is not."""
    global errors
    saved_errors, errors = errors, []
    try:
        check_ladder("t", "economy", {"context_limit_tokens": 100, "context_ladder": [{"context_limit_tokens": 200}, {"context_limit_tokens": 300}]})
        assert not errors, errors
        check_ladder("t", "economy", {"context_limit_tokens": 100, "context_ladder": [{"context_limit_tokens": 100}]})
        check_ladder("t", "economy", {"context_limit_tokens": 100, "context_ladder": [{"context_limit_tokens": 300}, {"context_limit_tokens": 200}]})
        assert len(errors) == 2, errors
    finally:
        errors = saved_errors


def check_openapi():
    openapi = yaml.safe_load((CONTRACTS / "openapi.yaml").read_text())
    refs = set()

    def collect(node):
        if isinstance(node, dict):
            if isinstance(node.get("$ref"), str):
                refs.add(node["$ref"])
            for v in node.values():
                collect(v)
        elif isinstance(node, list):
            for v in node:
                collect(v)

    collect(openapi)
    for ref in sorted(refs):
        file, _, pointer = ref.partition("#")
        if file:
            target = (CONTRACTS / file).resolve()
            if not target.exists():
                err("openapi.yaml", f"missing file {file}")
                continue
            node = json.loads(target.read_text())
        else:
            node = openapi
        for part in pointer.lstrip("/").split("/") if pointer else []:
            node = node.get(part) if isinstance(node, dict) else None
        if node is None:
            err("openapi.yaml", f"dangling {ref}")


def load_registries():
    """Merge each configuration folder's registry.json; entries resolve relative to that folder."""
    entries = {"prompts": {}, "report_schemas": {}}
    for d in EXAMPLES:
        p = d / "registry.json"
        if not p.exists():
            continue
        reg = json.loads(p.read_text())
        validate(str(p.relative_to(ROOT)), "registry.schema.json", reg)
        for kind in entries:
            for ref, entry in reg.get(kind, {}).items():
                if ref in entries[kind]:
                    err(p.name, f"R16 {ref} is registered twice")
                entries[kind][ref] = (d, entry)
    for ref, (d, entry) in entries["prompts"].items():
        if not (d / entry["file"]).exists():
            err(ref, f"R16 prompt file {entry['file']} is missing")
    for ref, (d, entry) in entries["report_schemas"].items():
        f = d / entry["file"]
        if not f.exists():
            err(ref, f"R16 report schema file {entry['file']} is missing")
            continue
        schema = json.loads(f.read_text())
        Draft202012Validator.check_schema(schema)
        for m in re.finditer(r'"\$ref": "([^"#]+)', f.read_text()):
            if not (f.parent / m.group(1)).exists():
                err(ref, f"R16 {entry['file']} refers to missing {m.group(1)}")
    return entries


def check_refs(where, spec, registry):
    """R16 every prompt and report-schema ref resolves in a configuration registry."""
    def need(kind, ref, path):
        key = f"{ref['name']}@{ref['version']}"
        if key not in registry[kind]:
            err(where, f"R16 {path} refers to {key}, which no registry.json lists")
    base = (spec.get("system_prompt") or {}).get("base", {})
    if "ref" in base:
        need("prompts", base["ref"], "/system_prompt")
    for name, agent in spec["agents"].items():
        pb = (agent.get("prompt") or {}).get("base", {})
        if "ref" in pb:
            need("prompts", pb["ref"], f"/agents/{name}/prompt")
        rs = agent.get("report_schema") or {}
        if "ref" in rs:
            need("report_schemas", rs["ref"], f"/agents/{name}/report_schema")
    rs = spec["completion"].get("report_schema") or {}
    if "ref" in rs:
        need("report_schemas", rs["ref"], "/completion/report_schema")


def _pipeline_observation_invariants(filename, doc):
    """Strict v1 checks JSON Schema cannot express."""
    attempts = doc.get("attempts")
    if not isinstance(attempts, list) or doc.get("version") != 1:
        return
    ids, ordinals, running, previous, linked = set(), {}, [], None, set()
    row_tolerated_dispositions = {"failed", "tolerated", "skipped", "interrupted"}
    for row in attempts:
        if not isinstance(row, dict):
            continue
        aid = row.get("attempt_id")
        if aid in ids:
            err(filename, f"duplicate attempt ID {aid!r}")
        ids.add(aid)
        key = (row.get("stage_index"), row.get("stage"))
        if row.get("ordinal") != ordinals.get(key, 0) + 1:
            err(filename, f"nonsequential ordinal for stage {key!r}")
        ordinals[key] = row.get("ordinal")
        try:
            start = datetime.datetime.fromisoformat(row["started_at"].replace("Z", "+00:00"))
            end = datetime.datetime.fromisoformat(row["finished_at"].replace("Z", "+00:00")) if row.get("finished_at") is not None else None
            if start.tzinfo is None or (end is not None and end.tzinfo is None):
                err(filename, "attempt timestamps require a timezone")
            if previous is not None and start < previous:
                err(filename, "attempts are not in start-time order")
            previous = start
            if row.get("disposition") == "running":
                if end is not None:
                    err(filename, "running attempt cannot be finished")
                running.append(aid)
            elif end is None or end < start:
                err(filename, "finished attempt requires a nondecreasing finish")
        except (KeyError, TypeError, ValueError) as exc:
            err(filename, f"invalid attempt timestamps: {exc}")
        if row.get("kind") == "deterministic" and row.get("agent_run_ids"):
            err(filename, "deterministic stage cannot have an agent run")
        runs = row.get("agent_run_ids") or []
        if linked & set(runs):  # a run belongs to the attempt that made it; a reused result names none
            err(filename, "an agent run is linked by more than one attempt")
        linked |= set(runs)
        if (row.get("disposition") == "tolerated") != (row.get("tolerated") is True) and row.get("disposition") != "failed":
            err(filename, "the tolerated marker and disposition disagree")
        if row.get("disposition") not in row_tolerated_dispositions and row.get("error"):
            err(filename, "non-failure/tolerated/skip must not claim an error")
        for name in ("input", "result"):
            ref = row.get(name)
            if not isinstance(ref, dict):
                continue
            if ref.get("truncated") and ref.get("value") is not None:
                err(filename, "oversized snapshot was not elided")
            if not ref.get("truncated") or ref.get("value") is not None:  # a JSON null has a digest too; only an elided one is unread
                canonical = json.dumps(ref.get("value"), sort_keys=True, separators=(",", ":"), default=str).encode()
                if hashlib.sha256(canonical).hexdigest() != ref.get("sha256"):
                    err(filename, "snapshot digest does not match canonical value")
                if len(canonical) > 8192:
                    err(filename, "bundled observation snapshot exceeds 8192 bytes")
    active = doc.get("active_attempt_id")
    if len(running) > 1 or running != ([active] if active else []):
        err(filename, "active identity must be the sole running attempt")


def pipeline_observation_self_test(docs):
    deterministic = copy.deepcopy(docs["pipeline-observation.deterministic.v1.json"])
    agent = copy.deepcopy(docs["pipeline-observation.agent.v1.json"])
    running = copy.deepcopy(docs["pipeline-observation.running.v1.json"])
    live = len(running["attempts"]) - 1
    bad = []
    mutations = [
        ("deterministic cannot invent an agent turn", deterministic, {("attempts", 0, "agent_run_ids"): [1]}),
        ("unsupported or invented legacy version", agent, {("version",): 0}),
        ("unsupported legacy reconstruction fields", agent, {("legacy",): True}),
        ("no fabricated success/incomplete enum", agent, {("attempts", 0, "disposition"): "observation_incomplete"}),
        ("active must match the sole running attempt", agent, {("active_attempt_id",): "a" * 24}),
        ("digest of referenced snapshot", agent, {("attempts", 0, "result", "sha256"): "0" * 64}),
        ("a running attempt with a finish", running, {("attempts", live, "finished_at"): "2026-12-20T13:00:00Z"}),
        ("a running attempt that is not the active one", running, {("active_attempt_id",): None}),
        ("two running attempts", running, {("attempts", 0, "disposition"): "running", ("attempts", 0, "finished_at"): None}),
        ("an error over the bound", docs["pipeline-observation.failed-observation.v1.json"], {("attempts", 0, "error"): "x" * 8001}),
        ("a tolerated failure without its marker", docs["pipeline-observation.tolerated.v1.json"], {("attempts", 0, "tolerated"): False}),
        ("a completed attempt marked tolerated", agent, {("attempts", 0, "tolerated"): True}),
        ("a null snapshot with another value's digest", agent, {("attempts", 0, "result", "value"): None}),
        ("one agent run in two attempts", docs["pipeline-observation.interrupted-reuse.v1.json"], {("attempts", 1, "agent_run_ids"): [42]}),
        ("finish before start", deterministic, {("attempts", 0, "started_at"): "2026-12-20T12:00:02Z"}),
    ]
    for label, original, changes in mutations:
        item = copy.deepcopy(original)
        for path, value in changes.items():
            target = item
            for key in path[:-1]:
                target = target[key]
            target[path[-1]] = value
        bad.append((label, item))
    item = copy.deepcopy(agent)
    item["attempts"].append(copy.deepcopy(item["attempts"][0]))
    bad.append(("duplicate/ordinal history", item))
    for filename, doc in docs.items():
        if filename.startswith("pipeline-observation."):
            _pipeline_observation_invariants(filename, doc)
    for label, item in bad:
        before = len(errors)
        validate("pipeline-observation self-test", "pipeline-observation.schema.json", item)
        _pipeline_observation_invariants("pipeline-observation self-test", item)
        rejected = len(errors) > before
        del errors[before:]  # the expected rejections; the verdict is added after, so it is not deleted with them
        if not rejected:
            err("pipeline-observation self-test", f"failed to reject {label}")


def main():
    for path in sorted(SCHEMAS.glob("*.schema.json")):
        Draft202012Validator.check_schema(json.loads(path.read_text()))
    check_openapi()
    r21_self_test()
    r23_self_test()
    p10_self_test()
    ladder_self_test()

    docs = {p.name: json.loads(p.read_text()) for d in EXAMPLES for p in sorted(d.glob("*.json")) if p.name != "registry.json"}
    # run-spec.md §3f: a tier's harness members name harnesses the deployment registers
    for name, doc in docs.items():
        if isinstance(doc, dict) and "tiers" in doc and "providers" in doc:
            for tier, binding in doc["tiers"].items():
                for member in binding.get("harnesses", []):
                    if member["harness"] not in doc.get("harnesses", {}):
                        err(name, f"tier {tier} names harness {member['harness']}, which the deployment does not register")
                check_ladder(name, tier, binding)
    registry = load_registries()
    pipeline_observation_self_test(docs)
    templates, servers, saved, pipelines = {}, {}, {}, {}
    kinds = [
        (".template.json", "template.schema.json"),
        (".pipeline.json", "pipeline.schema.json"),
        (".tool-group.json", "tools.schema.json#/$defs/SavedToolGroup"),
        (".trigger.json", "trigger.schema.json#/$defs/Trigger"),
        (".mcp-server.json", "tools.schema.json#/$defs/McpServer"),
        ("delegation.json", "principal.schema.json#/$defs/Delegation"),
        ("deployment.json", "deployment.schema.json"),
    ]
    for fname, doc in docs.items():
        if fname.startswith("run-request"):
            validate(fname, "run.schema.json#/$defs/RunRequest", doc)
            continue
        ref = ("pipeline-observation.schema.json" if fname.startswith("pipeline-observation.") else next((r for suffix, r in kinds if fname.endswith(suffix)), None))
        if ref is None:
            err(fname, "no rule says what this example is")
            continue
        before = len(errors)
        validate(fname, ref, doc)
        if fname.endswith(".template.json"):
            templates[(doc["name"], doc["version"])] = doc
        elif fname.endswith(".pipeline.json"):
            pipelines[doc["name"]] = doc
        elif fname.endswith(".tool-group.json"):
            saved[(doc["name"], doc["version"])] = doc
        elif fname.endswith(".mcp-server.json"):
            servers[doc["id"]] = doc
            if len(errors) == before:  # R21 reads auth fields the schema guarantees; skip on a schema-invalid doc
                r21(fname, doc)

    flat_specs, params_by_template = {}, {}
    base_templates = {name for (name, _), t in templates.items() if t.get("runnable") is False}
    for (tname, version), t in templates.items():
        where = f"{tname}@{version}"
        if tname in base_templates:
            continue  # a base template is checked only through the templates that extend it
        try:
            params, spec = flatten(t, templates)
            spec = resolve_groups(spec, saved)
        except ValueError as e:
            err(where, str(e))
            continue
        validate(where, "run-spec.schema.json", spec)
        flat_specs[tname] = spec
        params_by_template[tname] = params
    for (tname, version), t in templates.items():
        if tname in flat_specs:
            where = f"{tname}@{version}"
            check_spec(where, params_by_template[tname], flat_specs[tname])
            check_server_auth(where, flat_specs[tname], servers)
            check_refs(where, flat_specs[tname], registry)
            if handoff_reasons(flat_specs[tname]) and not any(st["template"]["name"] == tname for p in pipelines.values() for st in p["stages"].values()):
                warn(where, "R6 declares HandOff reasons but no pipeline wires them; run alone it has no HandOff")
            if want_reasons(flat_specs[tname]) and not any(st["template"]["name"] == tname for p in pipelines.values() for st in p["stages"].values()):
                warn(where, "P10 declares want reasons but no pipeline wires them; run alone it has no wants exit")
    for name, p in pipelines.items():
        check_pipeline(f"{name}@{p['version']}", p, flat_specs, params_by_template, servers, base_templates, {n: q["version"] for n, q in pipelines.items()})

    targets = {**{t: params_by_template[t] for t in params_by_template}, **{f"pipeline:{n}": p["params"] for n, p in pipelines.items()}}
    for fname, doc in docs.items():
        if not (fname.endswith(".trigger.json") or fname.startswith("run-request")) or "adhoc" in doc:
            continue
        key = f"pipeline:{doc['pipeline']['name']}" if "pipeline" in doc else doc["template"]["name"]
        tparams = targets.get(key)
        if key in base_templates:
            err(fname, f"targets base template {key}, which cannot run")
            continue
        if tparams is None:
            warn(fname, f"targets {key}, not among the examples")
            continue
        for p in doc.get("params", {}):
            if p not in tparams:
                err(fname, f"binds {p}, which {key} does not declare")
        for pname, p in tparams.items():
            if p.get("required") and "default" not in p and pname not in doc.get("params", {}):
                err(fname, f"does not bind required param {pname} of {key}")
        if doc.get("run_as", {}).get("mode") == "invoker" and doc["source"]["kind"] != "manual":
            err(fname, "run_as invoker is for manual sources only")

    for w in warnings:
        print("warn ", w)
    for e in errors:
        print("error", e)
    print(f"{len(templates)} templates ({len(base_templates)} base), {len(pipelines)} pipelines, {len(saved)} saved tool groups, {len(docs)} examples, {len(errors)} errors, {len(warnings)} warnings")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
