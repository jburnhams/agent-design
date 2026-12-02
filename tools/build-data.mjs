// Builds site/src/generated/design.json from the canonical records. The site reads only this file, so a page can
// never show a field the records do not have, and a rebuild from one Git revision always gives the same site.
import fs from 'node:fs';
import path from 'node:path';
import { marked } from 'marked';
import { load, ROOT } from './lib.mjs';
import { validate } from './validate.mjs';

const data = load();
const { errors } = validate(data);
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }

const route = (id) => {
  if (id.startsWith('SRC-')) return `#/evidence/${id}`;
  if (id.startsWith('EVAL-')) return `#/evaluations/${id}`;
  if (id.startsWith('HYP-')) return `#/evaluations?hyp=${id}`;
  if (id.startsWith('DEC-')) return `#/decisions/${id}`;
  if (id.startsWith('FEAT-')) return `#/implementation/${id}`;
  if (id.startsWith('REQ-') || id.startsWith('RISK-')) return `#/requirements#${id}`;
  if (id.startsWith('F-')) return `#/findings/${id}`;
  if (id.startsWith('CMP-')) return `#/architecture?c=${id}`;
  return '#/';
};
const records = Object.fromEntries(data.records.map(({ rec }) => [rec.id, rec]));
for (const f of data.findings) records[f.meta.id] = { kind: 'finding', ...f.meta };
const title = (id) => records[id]?.title ?? records[id]?.statement ?? id;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const md = (text) => marked.parse(text.replace(/\[@([A-Z]+-[A-Z0-9-]+)(?::\s*([^\]]*))?\]/g, (_, id, loc) =>
  `<a class="cite" href="${route(id)}" title="${esc(title(id))}">${id}${loc ? `, ${esc(loc)}` : ''}</a>`), { async: false });

// Reverse links: which decisions, findings, hypotheses and prose cite each record.
const usedBy = {};
const add = (target, from) => { (usedBy[target] ??= new Set()).add(from); };
for (const { rec } of data.records) {
  for (const e of rec.evidence ?? []) add(e.ref, rec.id);
  if (rec.origin?.ref) add(rec.origin.ref, rec.id);
  if (rec.source) add(rec.source, rec.id);
  if (rec.hypothesis) add(rec.hypothesis, rec.id);
  for (const k of ['decisions', 'features', 'hypotheses']) for (const t of rec[k] ?? []) add(t, rec.id);
}
for (const f of data.findings) for (const e of f.meta.evidence) add(e.ref, f.meta.id);

const pages = Object.fromEntries(Object.entries(data.pages).map(([k, p]) => [k, md(p.body)]));
const list = (kind) => data.records.filter((r) => r.rec.kind === kind).map((r) => r.rec);
const out = {
  design: data.design,
  generated: { revision: process.env.GITHUB_SHA ?? 'local', note: 'Built from data/ and content/ at this revision.' },
  pages,
  glossary: JSON.parse(fs.readFileSync(path.join(ROOT, 'glossary', 'prompts.json'), 'utf8')),
  findings: data.findings.map((f) => ({ ...f.meta, html: md(f.body) })),
  scenarios: data.scenarios.map((s) => ({ ...s.meta, html: md(s.body) })),
  sources: list('source'), evaluations: list('eval'), hypotheses: list('hypothesis'), decisions: list('decision'),
  features: list('feature'), components: list('component'), requirements: list('requirement'), risks: list('risk'),
  edges: list('edge-list')[0].edges, harnesses: list('harness'), loop: list('loop')[0],
  titles: Object.fromEntries(Object.keys(records).map((id) => [id, title(id)])),
  usedBy: Object.fromEntries(Object.entries(usedBy).map(([k, v]) => [k, [...v].sort()])),
};
const dest = path.join(ROOT, 'site/src/generated');
fs.mkdirSync(dest, { recursive: true });
fs.writeFileSync(path.join(dest, 'design.json'), JSON.stringify(out));
// The contract files are served as static downloads next to the site.
const pub = path.join(ROOT, 'site/public');
fs.rmSync(path.join(pub, 'contracts'), { recursive: true, force: true });
fs.mkdirSync(pub, { recursive: true });
fs.cpSync(path.join(ROOT, 'contracts'), path.join(pub, 'contracts'), { recursive: true });
console.log(`wrote design.json (${Object.keys(records).length} records)`);
