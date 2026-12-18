import { Disclosure, PageHeader, PropertyList, Status, TextLink } from 'strata-react';
import { useSearchParams } from 'react-router';
import { AgentLoop, LoopLegend, STATUS_LABEL, nodeStatus } from '../components/AgentLoop';
import { ArchitectureMap, EdgeTable } from '../components/ArchitectureMap';
import { Chips, Prose, Section, Triad } from '../components/bits';
import { StateMachines } from '../components/StateMachine';
import { D, byId, feature, implTone, label } from '../data';

function Detail({ id }: { id: string }) {
  const c = byId(D.components, id)!;
  return (
    <aside className="mt-4 rounded-surface border border-border bg-card p-5" aria-live="polite">
      <h3 className="type-heading">{c.title}</h3>
      <p className="mt-1 max-w-[68ch]">{c.summary}</p>
      <div className="mt-4 grid gap-6 md:grid-cols-2">
        <div>
          <h4 className="text-sm font-medium text-muted-foreground">In code today</h4>
          {(c.features ?? []).length ? (
            <ul className="mt-2 grid gap-1.5">{c.features.map((f: string) => { const ft = feature(f)!; return (
              <li key={f} className="flex flex-wrap items-center gap-2"><Status tone={implTone(ft.implementation) as any}>{label(ft.implementation)}</Status><TextLink to={`/implementation/${f}`}>{ft.title}</TextLink></li>
            ); })}</ul>
          ) : <p className="mt-2 text-muted-foreground">No feature record.</p>}
        </div>
        <div>
          <h4 className="text-sm font-medium text-muted-foreground">Decisions</h4>
          <div className="mt-2">{(c.decisions ?? []).length ? <Chips ids={c.decisions} /> : <span className="text-muted-foreground">None recorded for this component.</span>}</div>
          <PropertyList className="mt-4" items={[{ term: 'Contract', value: c.contract ? <TextLink href={`./${c.contract}`}>{c.contract.replace('contracts/schemas/', '')}</TextLink> : null }, { term: 'Trust boundary', value: c.trust ?? null }]} />
        </div>
      </div>
    </aside>
  );
}


function LoopDetail({ id }: { id: string }) {
  const n = (D.loop as any).nodes.find((x: any) => x.id === id);
  if (!n) return null;
  const st = nodeStatus(n);
  return (
    <aside className="mt-3 rounded-surface border border-border bg-card p-5" aria-live="polite">
      <h3 className="type-heading">{n.title}{STATUS_LABEL[st] ? <span className="ml-2 align-middle text-sm font-normal text-muted-foreground">{STATUS_LABEL[st]}</span> : null}</h3>
      {n.sub && <p className="mt-1 text-muted-foreground">{n.sub}</p>}
      <div className="mt-3 grid gap-6 md:grid-cols-2">
        <div><h4 className="text-sm font-medium text-muted-foreground">Features</h4>
          {n.features.length ? <ul className="mt-2 grid gap-1.5">{n.features.map((f: string) => { const ft = feature(f); return ft ? <li key={f} className="flex flex-wrap items-center gap-2"><Status tone={implTone(ft.implementation) as any}>{label(ft.implementation)}</Status><TextLink to={`/implementation/${f}`}>{ft.title}</TextLink></li> : null; })}</ul> : <p className="mt-2 text-muted-foreground">No feature record.</p>}</div>
        <div><h4 className="text-sm font-medium text-muted-foreground">Decisions</h4><div className="mt-2">{n.decisions.length ? <Chips ids={n.decisions} /> : <span className="text-muted-foreground">None recorded for this step.</span>}</div></div>
      </div>
    </aside>
  );
}

export function Architecture() {
  const [sp, setSp] = useSearchParams();
  const sel = sp.get('c') ?? undefined;
  const node = sp.get('n') ?? undefined;
  return (
    <>
      <PageHeader title="Architecture" scope="Components, run lifecycle and scenarios" finding={{ text: 'One loop does the work; most of what surrounds it is designed but not yet in code.' }} />
      <Section title="The loop" lead="One turn at a time: assemble the prompt, ask the model, branch on what came back, check authority, call a tool, handle the result, check the budget, check completion. Diamonds are decisions; dashed arrows are exception paths. Select any box.">
        <AgentLoop selected={node} onSelect={(id) => setSp((p) => { const q = new URLSearchParams(p); q.set('n', id); return q; }, { replace: true })} />
        <LoopLegend />
        {node ? <LoopDetail id={node} /> : <p className="mt-3 text-muted-foreground">Select a step to see its decisions and what exists in code.</p>}
      </Section>
      <Section title="Who owns what" lead="The same system as components, left to right: configuration, what starts a run, the run itself, what it leads to. A dashed outline means nothing for that component was found in code.">
        <ArchitectureMap selected={sel} onSelect={(id) => setSp({ c: id }, { replace: true })} />
        <EdgeTable />
        {sel && byId(D.components, sel) ? <Detail id={sel} /> : <p className="mt-3 text-muted-foreground">Select a component.</p>}
      </Section>
      <Section title="Authority and boundaries"><Prose html={D.pages.architecture} /></Section>
      <Section title="Run lifecycle" lead="The design and the engine, side by side. Filter by the kind of transition.">
        <StateMachines />
      </Section>
      <Section title="Scenarios" lead="End-to-end behaviour for two designed use cases. Each step shows what exists in code.">
        {D.scenarios.map((s) => (
          <Disclosure key={s.id} summary={s.title} defaultOpen={s.id === 'plan-implement'}>
            <p className="mb-3 text-muted-foreground">{s.summary}</p>
            <ol className="grid gap-3">
              {s.steps.map((st: any, i: number) => {
                const impl = (st.features ?? []).map((f: string) => feature(f)?.implementation);
                const best = impl.includes('implemented') ? 'implemented' : impl.includes('partial') ? 'partial' : impl.includes('prototype') ? 'prototype' : 'not-started';
                return (
                  <li key={i} className="grid gap-1 rounded-surface border border-border p-3 md:grid-cols-[6rem_1fr_auto] md:items-start md:gap-4">
                    <span className="text-sm font-medium text-muted-foreground">{i + 1}. {st.actor}</span>
                    <span>{st.action}<span className="mt-1 block"><Chips ids={[...(st.decisions ?? []), ...(st.features ?? [])]} /></span></span>
                    <Status tone={implTone(best) as any}>{best === 'not-started' ? 'not in code' : best === 'prototype' || best === 'partial' ? 'partly in code' : 'in code'}</Status>
                  </li>
                );
              })}
            </ol>
            <Prose html={s.html} />
          </Disclosure>
        ))}
      </Section>
    </>
  );
}
