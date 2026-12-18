import { useMemo, useState } from 'react';
import { useParams } from 'react-router';
import { DataTable, EmptyState, MetricStrip, Metric, NativeSelect, Field, PageHeader, PropertyList, Status, TextLink } from 'strata-react';
import { Back, Chips, Section, Triad } from '../components/bits';
import { D, byId, designTone, evidenceTone, implTone, label } from '../data';

// Every feature as a tile, grouped by where it sits in the architecture, so the gap between design and code is visible
// before any table is read. Status is the marker and the word; the tile border is dashed when nothing was found in code.
function FeatureMap() {
  const groups = ['Configure', 'Start', 'Execute', 'Finish', 'Operate', 'External'];
  const placed = new Map<string, string>();
  for (const c of D.components) for (const f of c.features ?? []) if (!placed.has(f)) placed.set(f, c.group);
  const word = (s: string) => (s === 'not-started' ? 'not in code' : s === 'prototype' ? 'prototype' : s === 'partial' ? 'partial' : 'in code');
  const dot = (s: string) => (s === 'not-started' ? 'bg-transparent border border-muted-foreground' : s === 'prototype' || s === 'partial' ? 'bg-warning' : 'bg-success');
  return (
    <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
      {groups.map((g) => {
        const fs = D.features.filter((f) => placed.get(f.id) === g);
        if (!fs.length) return null;
        return (
          <section key={g} className="rounded-surface border border-border bg-card p-3" aria-label={g}>
            <h3 className="text-sm font-medium text-muted-foreground">{g}</h3>
            <ul className="mt-2 grid gap-1.5">
              {fs.map((f) => (
                <li key={f.id}><a href={`#/implementation/${f.id}`} className={`flex items-start gap-2 rounded-control border px-2 py-1.5 text-sm hover:bg-muted ${f.implementation === 'not-started' ? 'border-dashed border-border' : 'border-border'}`}>
                  <span aria-hidden className={`mt-1.5 inline-block h-2.5 w-2.5 shrink-0 rounded-full ${dot(f.implementation)}`} /><span>{f.title}<span className="block text-xs text-muted-foreground">{word(f.implementation)}</span></span>
                </a></li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

export function Implementation() {
  const [f, setF] = useState('all');
  const rows = useMemo(() => D.features.filter((x) => f === 'all' || x.implementation === f), [f]);
  const n = (s: string) => D.features.filter((x) => x.implementation === s).length;
  const mismatch = D.features.filter((x) => /disagree|differs|not implemented as written|older revision/i.test(x.note));
  return (
    <>
      <PageHeader title="Implementation" scope={`Read from strata-agent at ${D.design.repositories[0].pinned.slice(0, 7)}, checked 2026-12-02`} finding={{ text: `${n('not-started')} designed features have no code, and ${mismatch.length} implemented ones disagree with the design.` }} />
      <p className="mt-3 max-w-[68ch] text-muted-foreground">Status comes from reading the code, not from the design, and nothing was executed to establish it. Absence means a search of the source at the pinned revision found nothing; a file named differently could be missed.</p>
      <div className="mt-4"><MetricStrip label="Features by implementation status">
        <Metric label="Implemented" value={`${n('implemented') + n('deployed')}`} /><Metric label="Prototype" value={`${n('prototype')}`} /><Metric label="Not found in code" value={`${n('not-started')}`} />
      </MetricStrip></div>
      <Section title="Where the gaps are" lead="Each feature in the part of the architecture it belongs to. Dashed means nothing was found in code."><FeatureMap /></Section>
      <div className="mt-4"><Field label="Show"><NativeSelect value={f} onChange={(e) => setF(e.target.value)}><option value="all">All features</option><option value="implemented">Implemented</option><option value="prototype">Prototype</option><option value="not-started">Not found in code</option></NativeSelect></Field></div>
      <div className="mt-4">
        <DataTable caption="Features: design status, implementation status and evidence level" rows={rows as any[]} rowKey={(r: any) => r.id}
          columns={[
            { key: 't', header: 'Feature', cell: (r: any) => <TextLink to={`/implementation/${r.id}`}>{r.title}</TextLink>, value: (r: any) => r.title },
            { key: 'd', header: 'Design', value: (r: any) => r.design_status, cell: (r: any) => <Status tone={designTone(r.design_status) as any}>{r.design_status}</Status>, hideBelow: 'sm' },
            { key: 'i', header: 'Code', value: (r: any) => r.implementation, cell: (r: any) => <Status tone={implTone(r.implementation) as any}>{label(r.implementation)}</Status> },
            { key: 'e', header: 'Evidence', value: (r: any) => r.evidence_level, cell: (r: any) => <Status tone={evidenceTone(r.evidence_level) as any}>{r.evidence_level}</Status>, hideBelow: 'md' },
          ] as any} />
        {!rows.length && <EmptyState title="Nothing in this status">Choose another filter.</EmptyState>}
      </div>
    </>
  );
}

export function FeaturePage() {
  const { id } = useParams();
  const f = byId(D.features, id);
  if (!f) return <EmptyState title="No such feature"><TextLink to="/implementation">Back to implementation</TextLink></EmptyState>;
  return (
    <>
      <Back to="/implementation">Implementation</Back>
      <PageHeader title={f.title} scope={<Triad design={f.design_status} impl={f.implementation} evidence={f.evidence_level} />} />
      <p className="mt-4 max-w-[68ch]">{f.note}</p>
      {(f.missing ?? []).length > 0 && (
        <section className="mt-4 max-w-[68ch]">
          <h2 className="text-base font-medium">Missing or different from the design</h2>
          <ul className="mt-1 grid list-disc gap-1 pl-5">{(f.missing as string[]).map((m, i) => <li key={i}>{m}</li>)}</ul>
        </section>
      )}
      <PropertyList className="mt-4 max-w-xl" items={[{ term: 'Last checked', value: f.last_verified }, { term: 'How', value: f.verified_by }]} />
      <Section title="Code at the pinned revision">
        {f.code ? <ul className="grid gap-1">{f.code.map((c: any) => <li key={c.path}><TextLink href={c.url}>{`${c.repository}/${c.path} @ ${c.revision.slice(0, 7)}`}</TextLink></li>)}</ul> : <p className="text-muted-foreground">None found.</p>}
      </Section>
      {f.decisions.length > 0 && <Section title="Decisions it implements"><Chips ids={f.decisions} /></Section>}
      {(f.hypotheses ?? []).length > 0 && <Section title="Hypotheses that test it"><Chips ids={f.hypotheses} /></Section>}
    </>
  );
}
