import { useMemo, useState } from 'react';
import { useParams } from 'react-router';
import { DataTable, EmptyState, Field, Input, NativeSelect, PageHeader, PropertyList, Status, TextLink } from 'strata-react';
import { Back, Chips, Section, Triad } from '../components/bits';
import { D, byId, decision, designTone, feature, implTone, label } from '../data';

const bestImpl = (d: any) => {
  const s = (d.features ?? []).map((f: string) => feature(f)?.implementation);
  if (!s.length) return 'no feature';
  return ['deployed', 'implemented', 'partial', 'prototype', 'not-started'].find((k) => s.includes(k)) ?? 'no feature';
};
const evKind = (d: any) => (d.evidence ?? []).some((e: any) => e.ref.startsWith('EVAL-')) ? 'evaluation' : (d.evidence ?? []).length ? 'source only' : 'author reasoning';

// The first sentence of what was chosen, cut at a word, so the table says what the decision is without opening it.
const firstSentence = (t: string) => { const s = t.replace(/`/g, '').split(/(?<=[.:])\s/)[0]; return s.length > 130 ? `${s.slice(0, s.lastIndexOf(' ', 128))}…` : s; };

export function Decisions() {
  const [q, setQ] = useState('');
  const [st, setSt] = useState('all');
  const rows = useMemo(() => D.decisions.filter((d) => (st === 'all' || d.status === st) && `${d.title} ${d.chosen} ${d.rationale}`.toLowerCase().includes(q.toLowerCase())).sort((a, b) => b.date.localeCompare(a.date)), [q, st]);
  const byDate = useMemo(() => Object.entries(D.decisions.reduce((m: any, d) => ((m[d.date] ??= []).push(d), m), {})).sort(([a], [b]) => (a < b ? 1 : -1)) as [string, any[]][], []);
  return (
    <>
      <PageHeader title="Decisions" scope={`${D.decisions.length} recorded`} finding={{ text: `${D.decisions.filter((d) => evKind(d) === 'evaluation').length} decisions rest on a measured result; the rest rest on stated author reasoning.` }} />
      <div className="mt-4 flex flex-wrap items-end gap-4">
        <Field label="Search decisions"><Input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="authority, budget, MCP…" /></Field>
        <Field label="Status"><NativeSelect value={st} onChange={(e) => setSt(e.target.value)}><option value="all">All</option><option value="accepted">Accepted</option><option value="proposed">Proposed</option><option value="superseded">Superseded</option></NativeSelect></Field>
      </div>
      <div className="mt-4">
        <DataTable caption="Decisions: design status, what supports each, and whether it is in code"
          rows={rows} rowKey={(r: any) => r.id} initialSort={{ key: 'date', direction: 'desc' } as any}
          columns={[
            { key: 'title', header: 'Decision', cell: (r: any) => <TextLink to={`/decisions/${r.id}`}>{r.title}</TextLink>, value: (r: any) => r.title },
            { key: 'chose', header: 'Chose', value: (r: any) => r.chosen, cell: (r: any) => firstSentence(r.chosen), hideBelow: 'lg' },
            { key: 'date', header: 'Date', value: (r: any) => r.date, cell: (r: any) => r.date },
            { key: 'status', header: 'Design', value: (r: any) => r.status, cell: (r: any) => <Status tone={designTone(r.status) as any}>{r.status}</Status> },
            { key: 'ev', header: 'Rests on', value: (r: any) => evKind(r), cell: (r: any) => evKind(r), hideBelow: 'md' },
            { key: 'impl', header: 'Code', value: (r: any) => bestImpl(r), cell: (r: any) => { const b = bestImpl(r); return <Status tone={b === 'no feature' ? 'neutral' : (implTone(b) as any)}>{label(b)}</Status>; }, hideBelow: 'sm' },
          ] as any} />
        {!rows.length && <EmptyState title="No decision matches">Clear the search or choose another status.</EmptyState>}
      </div>
      <Section title="Decision history" lead="Dates are when the owner recorded each decision. A later row can supersede or amend an earlier one; both stay visible.">
        <ol className="grid gap-4 border-l border-border pl-5">
          {byDate.map(([date, ds]) => (
            <li key={date}>
              <p className="font-medium tabular-nums">{date}</p>
              <ul className="mt-1 grid gap-1">{ds.map((d) => (
                <li key={d.id}><TextLink to={`/decisions/${d.id}`}>{d.title}</TextLink>{d.supersedes_note && <span className="text-sm text-muted-foreground"> · {d.supersedes_note}</span>}{d.amended_by && <span className="text-sm text-muted-foreground"> · amended by {D.titles[d.amended_by]}</span>}</li>
              ))}</ul>
            </li>
          ))}
        </ol>
      </Section>
    </>
  );
}

export function DecisionPage() {
  const { id } = useParams();
  const d = decision(id!);
  if (!d) return <EmptyState title="No such decision">It may have been renamed. <TextLink to="/decisions">Back to decisions</TextLink></EmptyState>;
  const hyps = (d.hypotheses ?? []).map((h: string) => byId(D.hypotheses, h)).filter(Boolean);
  const succ = d.amended_by ? decision(d.amended_by) : null;
  const preds = D.decisions.filter((x) => x.amended_by === d.id);
  return (
    <>
      <Back to="/decisions">Decisions</Back>
      <PageHeader title={d.title} scope={<Triad design={d.status} impl={bestImpl(d) === 'no feature' ? undefined : bestImpl(d)} />} />
      <PropertyList className="mt-4 max-w-xl" items={[{ term: 'Decided', value: d.date }, { term: 'Recorded as', value: label(d.decided_by) }, { term: 'Owner', value: d.owner }, { term: 'Original record', value: <Chips ids={[d.origin.ref]} /> }, { term: 'Row', value: d.origin.locator }]} />
      {(succ || preds.length > 0 || d.supersedes_note) && (
        <p className="mt-4 max-w-[68ch] rounded-surface border border-border bg-muted p-3 text-sm">
          {d.supersedes_note && <>{d.supersedes_note} </>}{succ && <>Amended by <TextLink to={`/decisions/${succ.id}`}>{succ.title}</TextLink>. </>}
          {preds.map((p) => <span key={p.id}>Amends <TextLink to={`/decisions/${p.id}`}>{p.title}</TextLink>. </span>)}
        </p>
      )}
      <Section title="Options">
        <table className="w-full max-w-[80ch] border-collapse text-left">
          <thead><tr className="text-muted-foreground"><th className="py-1 pr-4 font-medium">Option</th><th className="py-1 font-medium">Outcome</th></tr></thead>
          <tbody>
            <tr className="border-t border-border align-top"><td className="py-2 pr-4">{d.chosen}</td><td className="py-2"><Status tone="success">chosen</Status></td></tr>
            {d.rejected.map((r: any) => <tr key={r.option} className="border-t border-border align-top"><td className="py-2 pr-4">{r.option}</td><td className="py-2"><Status tone="neutral">rejected</Status></td></tr>)}
          </tbody>
        </table>
        <p className="mt-2 text-sm text-muted-foreground">Alternatives are those the decision log recorded at the time. Nothing here is scored.</p>
      </Section>
      <Section title="Why"><p className="max-w-[68ch]">{d.rationale}</p></Section>
      <Section title="Evidence" lead={d.evidence ? undefined : 'No external source or evaluation is recorded for this decision. It is stated author reasoning.'}>
        {d.evidence ? (
          <ul className="grid gap-3">{d.evidence.map((e: any) => (
            <li key={e.ref} className="rounded-surface border border-border bg-card p-3">
              <div className="flex flex-wrap items-center gap-2"><Status tone={e.relation === 'supports' ? 'success' : e.relation === 'contradicts' ? 'danger' : 'info'}>{e.relation}</Status><Chips ids={[e.ref]} /></div>
              <p className="mt-1 text-sm text-muted-foreground">Scope: {e.scope}. {D.titles[e.ref]}</p>
            </li>
          ))}</ul>
        ) : <p className="max-w-[68ch]">{d.basis}</p>}
        {d.evidence && d.basis && <p className="mt-2 max-w-[68ch]">{d.basis}</p>}
      </Section>
      {(d.features ?? []).length > 0 && (
        <Section title="Implementation">
          <ul className="grid gap-1.5">{d.features.map((f: string) => { const ft = feature(f)!; return <li key={f} className="flex flex-wrap items-center gap-2"><Status tone={implTone(ft.implementation) as any}>{label(ft.implementation)}</Status><TextLink to={`/implementation/${f}`}>{ft.title}</TextLink></li>; })}</ul>
        </Section>
      )}
      {hyps.length > 0 && (
        <Section title="What would validate it">
          <ul className="grid gap-2">{hyps.map((h: any) => <li key={h.id} className="max-w-[68ch]"><Chips ids={[h.id]} /> {h.statement} <span className="text-muted-foreground">({label(h.status)})</span></li>)}</ul>
        </Section>
      )}
    </>
  );
}
