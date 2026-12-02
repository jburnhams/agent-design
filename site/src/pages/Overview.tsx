import { ButtonLink, PageHeader, TextLink } from 'strata-react';
import { AgentLoop, LoopLegend } from '../components/AgentLoop';
import { Chips, Section, Term, Triad } from '../components/bits';
import { D } from '../data';

// The screen's one question: what is Keel, and has the choosing been done on evidence? So it shows a run, then the loop
// that executes it, then the places where research changed the design, with the numbers beside them.
export function Overview() {
  const d = D.design;
  const feats = D.features;
  const inCode = feats.filter((f) => f.implementation !== 'not-started').length;
  const evaluated = feats.filter((f) => f.evidence_level !== 'untested').length;
  const sc = D.scenarios.find((s) => s.id === 'plan-implement') ?? D.scenarios[0];
  const open = D.hypotheses.find((h) => h.id === 'HYP-HARNESS-VS-DIRECT');
  return (
    <>
      <PageHeader title={d.title} scope={<Triad design="proposed" impl="prototype" evidence="exploratory" />} finding={{ text: d.tagline }} />
      <p className="mt-4 max-w-[68ch] text-lg">An unattended <Term id="agent">agent</Term> can exhaust its <Term id="run-budget">budget</Term> halfway, end without saying what it did, ask a person who is not there, or act for a user who never agreed. Keel is a <Term id="harness">harness</Term> that prevents each of these in code, not in the prompt. Of {feats.length} designed features, {inCode} have any code in strata-agent and {evaluated} have been evaluated.</p>
      {d.published === false && <p className="mt-3 text-sm text-warning">Draft, pending owner review.</p>}

      <Section title="One run" lead={`${sc.title}: what happens, step by step, and which steps exist in code.`}>
        <ol className="grid gap-2">
          {sc.steps.slice(0, 6).map((st: any, i: number) => (
            <li key={i} className="grid gap-1 rounded-surface border border-border bg-card p-3 md:grid-cols-[7rem_1fr] md:gap-4">
              <span className="text-sm font-medium text-muted-foreground">{i + 1}. {st.actor}</span><span>{st.action}</span>
            </li>
          ))}
        </ol>
        <p className="mt-3"><TextLink to="/architecture">All {sc.steps.length} steps and the second scenario</TextLink></p>
      </Section>

      <Section title="The loop that executes it" lead="Every run goes round this: assemble, ask, branch on the reply, check authority, call a tool, check budget and completion. Select a step.">
        <AgentLoop onSelect={(id) => { window.location.hash = `#/architecture?n=${id}`; }} />
        <LoopLegend />
      </Section>

      <Section title="Where research changed the design" lead={`Drawn from ${d.research.counts[0].n} harnesses and ${d.research.counts[1].n} product prompt sets read, ${D.evaluations.length} evaluations and ${D.decisions.length} recorded decisions. Each row: what was compared, what was chosen.`}>
        <ul className="grid gap-3">
          {d.opinions.map((o: any) => (
            <li key={o.topic} className="grid gap-2 rounded-surface border border-border bg-card p-4 md:grid-cols-[9rem_1fr_1fr]">
              <h3 className="type-heading">{o.topic}</h3>
              <p><span className="block text-sm font-medium text-muted-foreground">Compared</span>{o.surveyed}</p>
              <div><span className="block text-sm font-medium text-muted-foreground">Chose</span><p>{o.chose}</p><p className="mt-2"><Chips ids={o.refs} /></p></div>
            </li>
          ))}
        </ul>
        {open && <p className="mt-4 max-w-[68ch] text-muted-foreground"><span className="font-medium text-foreground">Still open.</span> {open.statement} Not yet answered: {open.validation}</p>}
      </Section>

      <div className="mt-10 flex flex-wrap gap-3">
        <ButtonLink to="/landscape" variant="default">See where it sits among 21 harnesses</ButtonLink>
        <ButtonLink to="/mcp" variant="outline">MCP: stateless, tasks, elicitation</ButtonLink>
        <ButtonLink to="/tool-results" variant="outline">Tool results: formats measured</ButtonLink>
        <ButtonLink to="/implementation" variant="outline">What is implemented</ButtonLink>
      </div>
    </>
  );
}
