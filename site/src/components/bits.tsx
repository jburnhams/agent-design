import { Status, TextLink } from 'strata-react';
import { D, designTone, evidenceTone, implTone, label } from '../data';

export const Triad = ({ design, impl, evidence }: { design?: string; impl?: string; evidence?: string }) => (
  <span className="inline-flex flex-wrap gap-1.5">
    {design && <Status tone={designTone(design) as any}>{`design: ${label(design)}`}</Status>}
    {impl && <Status tone={implTone(impl) as any}>{`code: ${label(impl)}`}</Status>}
    {evidence && <Status tone={evidenceTone(evidence) as any}>{`evidence: ${label(evidence)}`}</Status>}
  </span>
);

export const Section = ({ id, title, lead, children }: { id?: string; title: string; lead?: React.ReactNode; children: React.ReactNode }) => (
  <section id={id} className="mt-10 scroll-mt-20">
    <h2 className="type-heading">{title}</h2>
    {lead && <p className="mt-1 max-w-[68ch] text-muted-foreground">{lead}</p>}
    <div className="mt-4">{children}</div>
  </section>
);

export const Prose = ({ html }: { html: string }) => <div className="prose-keel" dangerouslySetInnerHTML={{ __html: html }} />;

export const Chip = ({ id }: { id: string }) => (
  <a className="cite" href={routeOf(id)} title={D.titles[id] ?? id}>{id}</a>
);

export function routeOf(id: string) {
  if (id.startsWith('SRC-')) return `#/evidence/${id}`;
  if (id.startsWith('EVAL-')) return `#/evaluations/${id}`;
  if (id.startsWith('HYP-')) return `#/evaluations?hyp=${id}`;
  if (id.startsWith('DEC-')) return `#/decisions/${id}`;
  if (id.startsWith('FEAT-')) return `#/implementation/${id}`;
  if (id.startsWith('REQ-') || id.startsWith('RISK-')) return `#/requirements`;
  if (id.startsWith('F-')) return `#/findings/${id}`;
  return '#/';
}

export const Chips = ({ ids }: { ids?: string[] }) => (
  <span className="inline-flex flex-wrap gap-1.5">{(ids ?? []).map((i) => <Chip key={i} id={i} />)}</span>
);

export const Back = ({ to, children }: { to: string; children: string }) => <TextLink to={to}>{`← ${children}`}</TextLink>;

// A word the prompts glossary defines: shown as written, linked to its entry at the pinned commit, with the glossary's
// definition as the tooltip. The site never defines these words itself (see glossary/prompts.json, tools/sync-glossary.mjs).
export function Term({ id, children }: { id: string; children?: React.ReactNode }) {
  const t = D.glossary.terms[id];
  if (!t) throw new Error(`Term "${id}" is not in glossary/prompts.json`);
  return <a className="underline decoration-dotted underline-offset-2" href={`${D.glossary.source}#${t.anchor}`} title={t.definition} target="_blank" rel="noreferrer">{children ?? t.label}</a>;
}
