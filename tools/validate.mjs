// The mechanical gate (standard §4.4, §8): schemas, unique IDs, reference graph, citation resolution,
// evidence rules, placeholders and a publication-safety scan. It cannot judge whether a citation supports
// its claim; that stays a human review (see AGENTS.md).
import fs from 'node:fs';
import path from 'node:path';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { load, ROOT } from './lib.mjs';
import { drift } from './drift.mjs';

const SAFETY_RULES = [
  [/\bTODO\b|\bTBD\b|\bFIXME\b|<[a-z][a-z -]*to-complete>|lorem ipsum/i, 'placeholder text'],
  [/gh[pousr]_[A-Za-z0-9]{30,}|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY-----|sk-[A-Za-z0-9]{20,}/, 'secret-like string'],
  [/[A-Za-z0-9._%+-]+@(?!example\.)[A-Za-z0-9-]+\.[A-Za-z]{2,}/, 'email address'],
  [/\b(?:10|192\.168|172\.(?:1[6-9]|2\d|3[01]))\.\d{1,3}\.\d{1,3}(?:\.\d{1,3})?\b/, 'private network address'],
  [/\.internal\b|\.corp\b|\/home\/[a-z]+\/|\/Users\/[A-Za-z]+\//, 'internal host or local path'],
];
// Exact strings that are documentation, not hosts, removed before the scan. Only these: any other match still fails.
// `::ffff:10.0.0.1` is the IPv4-mapped example in spec/'s SSRF rules; `invoke_agent.internal` is an
// OpenTelemetry span name (span kind INTERNAL) in spec/'s telemetry mapping.
const DOC_STRINGS = ['::ffff:10.0.0.1', 'invoke_agent.internal'];

/** Publication-safety labels for one published text. spec/ is the working design and discusses placeholder
 * tokens as a subject (placeholder checks, todo tools), so only the placeholder rule is skipped there. */
export function safetyIssues(rel, text) {
  const inSpec = rel.split(/[\\/]/)[0] === 'spec';
  const t = DOC_STRINGS.reduce((s, d) => s.split(d).join(''), text);
  return SAFETY_RULES.filter(([re, label]) => !(inSpec && label === 'placeholder text') && re.test(t)).map(([, label]) => label);
}

export function validate(data = load()) {
  const errors = [];
  const warn = [];
  const err = (where, msg) => errors.push(`${where}: ${msg}`);

  const ajv = new Ajv2020({ allErrors: true, strict: false });
  addFormats(ajv);
  const schemas = {};
  for (const f of fs.readdirSync(path.join(ROOT, 'schemas'))) schemas[f.replace('.schema.json', '')] = JSON.parse(fs.readFileSync(path.join(ROOT, 'schemas', f), 'utf8'));
  const check = {};
  for (const [k, s] of Object.entries(schemas)) check[k] = ajv.compile(s);

  const byId = new Map();
  for (const { rec, schema, file } of data.records) {
    const v = check[schema];
    if (!v(rec)) for (const e of v.errors) err(file, `${e.instancePath || '/'} ${e.message}`);
    if (byId.has(rec.id)) err(file, `duplicate id ${rec.id}`);
    byId.set(rec.id, { rec, file });
  }
  if (!check.design(data.design)) for (const e of check.design.errors) err('design.yaml', `${e.instancePath} ${e.message}`);
  const findingIds = new Set(data.findings.map((f) => f.meta.id));
  for (const f of data.findings) byId.set(f.meta.id, { rec: { kind: 'finding', ...f.meta }, file: f.file });

  const has = (id) => byId.has(id);
  const ref = (where, id, prefix) => {
    if (!has(id)) err(where, `dangling reference ${id}`);
    else if (prefix && !id.startsWith(prefix)) err(where, `${id} should start with ${prefix}`);
  };
  const eachRec = (kind) => data.records.filter((r) => r.rec.kind === kind);

  for (const { rec, file } of eachRec('decision')) {
    for (const e of rec.evidence ?? []) ref(file, e.ref);
    for (const f of rec.features ?? []) ref(file, f, 'FEAT-');
    for (const h of rec.hypotheses ?? []) ref(file, h, 'HYP-');
    for (const k of ['amended_by', 'superseded_by']) if (rec[k]) ref(file, rec[k], 'DEC-');
    ref(file, rec.origin.ref, 'SRC-');
    if (rec.status === 'accepted' && !rec.owner) err(file, 'accepted decision needs an owner');
    // Two-way consistency between a decision's features and the features' decisions.
    for (const f of rec.features ?? []) {
      const feat = byId.get(f)?.rec;
      if (feat && !(feat.decisions ?? []).includes(rec.id)) warn.push(`${file}: ${f} does not list ${rec.id} back`);
    }
  }
  for (const { rec, file } of eachRec('feature')) {
    for (const d of rec.decisions) ref(file, d, 'DEC-');
    for (const h of rec.hypotheses ?? []) ref(file, h, 'HYP-');
    if (rec.implementation !== 'not-started' && !(rec.code ?? []).length) err(file, 'implemented feature needs a pinned code pointer');
    for (const c of rec.code ?? []) if (!/^[0-9a-f]{40}$/.test(c.revision)) err(file, 'code revision must be a full commit sha');
    const open = ['prototype', 'partial'].includes(rec.implementation);
    if (open && !(rec.missing ?? []).length) err(file, `a ${rec.implementation} feature must list what is missing`);
    if (['implemented', 'deployed'].includes(rec.implementation) && (rec.missing ?? []).length) err(file, 'an implemented feature cannot list missing parts');
    if (['implemented', 'deployed'].includes(rec.implementation) && rec.design_status !== 'accepted') err(file, 'only an accepted design can be implemented; a proposal is at most a prototype');
    if (rec.implementation === 'not-started' && rec.evidence_level !== 'untested') err(file, 'a feature not started cannot have evidence');
  }
  for (const { rec, file } of eachRec('hypothesis')) {
    for (const e of rec.evidence) ref(file, e.ref);
    if (rec.status !== 'untested' && !rec.evidence.length) err(file, 'a hypothesis with evidence status needs evidence');
    if (rec.status === 'confirmed') err(file, 'confirmed needs a controlled evaluation record; none exists yet');
  }
  for (const { rec, file } of eachRec('eval')) {
    ref(file, rec.hypothesis, 'HYP-');
    for (const h of rec.also_tests ?? []) ref(file, h, 'HYP-');
    ref(file, rec.source, 'SRC-');
    if (rec.status === 'executed') {
      if (!rec.origin.revision) err(file, 'executed evaluation needs a pinned revision');
      if (!rec.headline) err(file, 'executed evaluation needs a headline (the one-line result shown on the Evaluations page)');
      for (const r of rec.results) {
        if (!r.unit) err(file, `result ${r.metric} lacks a unit`);
        const nums = [...Object.values(r.values ?? {}), ...(r.range ?? [])];
        if (nums.some((n) => typeof n !== 'number' && n !== null)) err(file, `result ${r.metric} has a non-numeric value`);
        if (!r.values && !r.range && !r.table) err(file, `result ${r.metric} has no values, range or table`);
      }
      if (rec.limitations.length < 1) err(file, 'executed evaluation must list limitations');
    }
    if (rec.workload.n < 30 && rec.maturity !== 'exploratory') err(file, `n=${rec.workload.n} cannot be labelled ${rec.maturity}`);
  }
  for (const { rec, file } of eachRec('component')) {
    for (const d of rec.decisions ?? []) ref(file, d, 'DEC-');
    for (const f of rec.features ?? []) ref(file, f, 'FEAT-');
    if (rec.contract && !fs.existsSync(path.join(ROOT, rec.contract))) err(file, `contract file ${rec.contract} missing`);
  }
  for (const { rec, file } of data.records.filter((r) => r.rec.kind === 'edge-list')) {
    for (const e of rec.edges) { ref(file, e.source, 'CMP-'); ref(file, e.target, 'CMP-'); }
  }
  for (const { rec, file } of eachRec('harness')) ref(file, rec.source, 'SRC-');
  for (const { rec, file } of eachRec('loop')) {
    const ids = new Set(rec.nodes.map((n) => n.id));
    for (const n of rec.nodes) { for (const f of n.features) ref(`${file} ${n.id}`, f, 'FEAT-'); for (const d of n.decisions) ref(`${file} ${n.id}`, d, 'DEC-'); }
    for (const e of rec.edges) { if (!ids.has(e.source) || !ids.has(e.target)) err(file, `edge ${e.source}->${e.target} names an unknown node`); if (e.path.length < 2) err(file, 'edge path needs two points'); }
  }
  for (const { rec, file } of eachRec('eval')) for (const a of rec.artifacts ?? []) if (!fs.existsSync(path.join(ROOT, a))) err(file, `artifact ${a} missing`);
  for (const o of data.design.opinions ?? []) for (const r of o.refs) ref('design.yaml opinions', r);
  for (const { rec, file } of [...eachRec('requirement'), ...eachRec('risk')]) {
    for (const d of rec.decisions ?? []) ref(file, d, 'DEC-');
    for (const f of rec.features ?? []) ref(file, f, 'FEAT-');
  }
  for (const f of data.findings) {
    if (!f.meta.evidence?.length) err(f.file, 'a finding needs evidence');
    for (const e of f.meta.evidence ?? []) ref(f.file, e.ref);
    const hasEval = (f.meta.evidence ?? []).some((e) => e.ref.startsWith('EVAL-'));
    if (!hasEval) err(f.file, 'a finding must rest on at least one evaluation');
  }
  for (const s of data.scenarios) for (const [i, st] of (s.meta.steps ?? []).entries()) {
    for (const f of st.features ?? []) ref(`${s.file} step ${i + 1}`, f, 'FEAT-');
    for (const d of st.decisions ?? []) ref(`${s.file} step ${i + 1}`, d, 'DEC-');
  }

  // Citations in prose: [@ID] or [@ID: locator]. Every resolves; unresolved ones fail.
  const prose = [
    ...Object.values(data.pages).map((p) => ({ text: p.body, file: p.file })),
    ...data.findings.map((f) => ({ text: f.body, file: f.file })),
    ...data.scenarios.map((s) => ({ text: s.body, file: s.file })),
  ];
  const cited = new Set();
  // spec/ cites records too, so a citation there must resolve; it does not make an evaluation "used" (the site shows content/).
  const spec = fs.readdirSync(path.join(ROOT, 'spec'), { recursive: true }).filter((f) => f.endsWith('.md'))
    .map((f) => ({ text: fs.readFileSync(path.join(ROOT, 'spec', f), 'utf8'), file: `spec/${f}`, spec: true }));
  for (const { text, file, spec: inSpec } of [...prose, ...spec]) for (const m of text.matchAll(/\[@([A-Z]+-[A-Z0-9-]+)(?::[^\]]*)?\]/g)) {
    if (!inSpec) cited.add(m[1]);
    if (!has(m[1])) err(file, `citation [@${m[1]}] does not resolve`);
  }
  // Evidence records nobody uses are suspicious: either cite them or drop them.
  const used = new Set();
  for (const { rec } of data.records) for (const e of rec.evidence ?? []) used.add(e.ref);
  for (const { rec } of data.records) { if (rec.origin?.ref) used.add(rec.origin.ref); if (rec.source) used.add(rec.source); }
  for (const f of data.findings) for (const e of f.meta.evidence ?? []) used.add(e.ref);
  for (const { rec, file } of eachRec('source')) if (!used.has(rec.id) && !cited.has(rec.id)) warn.push(`${file}: source ${rec.id} is never cited`);
  for (const { rec, file } of eachRec('eval')) if (!used.has(rec.id) && !cited.has(rec.id)) err(file, 'evaluation is not referenced by any hypothesis, decision or finding');
  // Every hypothesis cited as evaluated must be one the evaluation names.
  for (const { rec, file } of eachRec('hypothesis')) for (const e of rec.evidence) {
    const ev = byId.get(e.ref)?.rec;
    if (ev?.kind === 'eval' && ev.hypothesis !== rec.id && !(ev.also_tests ?? []).includes(rec.id) && e.relation === 'supports') warn.push(`${file}: ${e.ref} targets ${ev.hypothesis}, cited as supporting ${rec.id}`);
  }
  // A private source must not carry a uri a reader would expect to open.
  for (const { rec, file } of eachRec('source')) if (rec.access === 'private' && rec.uri) err(file, 'private source must not have a uri');

  // Placeholders and publication safety, over every text we publish.
  const texts = [];
  const walk = (dir) => { for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', 'dist', '.git', 'generated'].includes(f.name)) continue;
    const p = path.join(dir, f.name);
    if (f.isDirectory()) walk(p); else if (/\.(md|ya?ml|json|mjs|ts|tsx|css|html)$/.test(f.name) && f.name !== 'package-lock.json') texts.push(p);
  } };
  walk(ROOT);
  for (const f of texts) {
    if (f.endsWith('validate.mjs')) continue; // the rules themselves
    if (/\.(ts|tsx|mjs|css)$/.test(f)) continue;
    for (const label of safetyIssues(path.relative(ROOT, f), fs.readFileSync(f, 'utf8'))) err(path.relative(ROOT, f), label);
  }
  for (const r of drift(data)) if (r.state === 'drifted') warn.push(`${r.file}: the design changed since this feature was checked (${r.changed.join(', ')}); re-check the code, then npm run stamp -- ${r.id}`);
  return { errors, warn, counts: Object.fromEntries([...byId.values()].reduce((m, { rec }) => (m.set(rec.kind, (m.get(rec.kind) ?? 0) + 1), m), new Map())) };
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const { errors, warn, counts } = validate();
  for (const w of warn) console.warn(`warn  ${w}`);
  for (const e of errors) console.error(`error ${e}`);
  console.log(`records: ${JSON.stringify(counts)}`);
  if (errors.length) { console.error(`\n${errors.length} error(s)`); process.exit(1); }
  console.log('validation passed');
}
