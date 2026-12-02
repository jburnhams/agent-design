import { DataTable, PageHeader, Status } from 'strata-react';
import { Chips, Section } from '../components/bits';
import { D, decision, feature, implTone, label } from '../data';

const featuresOf = (r: any) => [...new Set((r.decisions ?? []).flatMap((d: string) => decision(d)?.features ?? []))] as string[];
const best = (fs: string[]) => { const s = fs.map((f) => feature(f)?.implementation); return ['deployed', 'implemented', 'prototype', 'not-started'].find((k) => s.includes(k)) ?? 'no feature'; };
const KIND: Record<string, string> = { 'product-requirement': 'product requirement (author-owned)', 'observed-constraint': 'observed constraint', 'external-constraint': 'external constraint', assumption: 'assumption' };

export function Requirements() {
  return (
    <>
      <PageHeader title="Requirements and risks" scope="Traceability and what is not yet verified" finding={{ text: 'Three of six requirements have no implementation behind them, and none has a verification run yet.' }} />
      <Section title="Coverage" lead="Requirements by the decisions that serve them and the strongest implementation status among those decisions' features. 'Not verified' means there is no test or evaluation record for the requirement itself.">
        <DataTable caption="Requirement coverage" rows={D.requirements as any[]} rowKey={(r: any) => r.id}
          columns={[
            { key: 't', header: 'Requirement', cell: (r: any) => <span id={r.id}>{r.title}</span>, value: (r: any) => r.title },
            { key: 'k', header: 'Kind', value: (r: any) => KIND[r.requirement_kind], hideBelow: 'md' },
            { key: 'p', header: 'Priority', value: (r: any) => r.priority, hideBelow: 'sm' },
            { key: 'c', header: 'Code', value: (r: any) => best(featuresOf(r)), cell: (r: any) => { const b = best(featuresOf(r)); return <Status tone={b === 'no feature' ? 'neutral' : (implTone(b) as any)}>{label(b)}</Status>; } },
            { key: 'v', header: 'Verification', cell: () => <Status tone="warning">not verified</Status>, value: () => 'not verified' },
          ] as any} />
        <ul className="mt-6 grid gap-4">{D.requirements.map((r) => (
          <li key={r.id} className="rounded-surface border border-border bg-card p-4">
            <div className="flex flex-wrap items-center gap-2"><span className="font-medium">{r.title}</span><Status tone="neutral">{KIND[r.requirement_kind]}</Status></div>
            <p className="mt-2 max-w-[68ch] text-sm"><span className="font-medium">Origin.</span> {r.origin}</p>
            <p className="mt-1 max-w-[68ch] text-sm"><span className="font-medium">Acceptance.</span> {r.acceptance}</p>
            <p className="mt-1 max-w-[68ch] text-sm"><span className="font-medium">How it would be verified.</span> {r.verification}</p>
            {r.note && <p className="mt-1 max-w-[68ch] text-sm text-muted-foreground">{r.note}</p>}
            <div className="mt-2"><Chips ids={r.decisions} /></div>
          </li>
        ))}</ul>
      </Section>
      <Section title="Risks">
        <ul className="grid gap-4">{D.risks.map((r) => (
          <li key={r.id} id={r.id} className="rounded-surface border border-border bg-card p-4">
            <p className="font-medium">{r.title}</p>
            <p className="mt-1 max-w-[68ch]">{r.description}</p>
            <p className="mt-2 max-w-[68ch] text-sm"><span className="font-medium">Mitigation.</span> {r.mitigation}</p>
            <p className="mt-1 max-w-[68ch] text-sm"><span className="font-medium">Verification.</span> {r.verification}</p>
            <div className="mt-2"><Chips ids={[...(r.decisions ?? []), ...(r.features ?? [])]} /></div>
          </li>
        ))}</ul>
      </Section>
    </>
  );
}
