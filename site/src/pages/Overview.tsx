import { ButtonLink, Metric, MetricStrip, PageHeader, Status } from 'strata-react';
import { ArchitectureMap } from '../components/ArchitectureMap';
import { Section, Triad } from '../components/bits';
import { D } from '../data';

export function Overview() {
  const d = D.design;
  const feats = D.features;
  const count = (s: string) => feats.filter((f) => f.implementation === s).length;
  const accepted = D.decisions.filter((x) => x.status === 'accepted').length;
  const proposed = D.decisions.filter((x) => x.status === 'proposed').length;
  const open = D.hypotheses.find((h) => h.id === 'HYP-HARNESS-VS-DIRECT');
  const finding = D.findings.find((f) => f.id === 'F-HARNESS-VS-POTRACE');
  const pilot = D.findings.find((f) => f.id === 'F-TOOL-FEEDBACK');
  return (
    <>
      <PageHeader title={d.title} scope={<Triad design="proposed" impl="prototype" evidence="exploratory" />} finding={{ text: d.tagline }} />
      <p className="mt-4 max-w-[68ch] text-lg">{d.problem}</p>
      {d.published === false && (
        <p className="mt-3 max-w-[68ch]"><Status tone="warning">draft, pending owner review</Status>{' '}<span className="text-sm text-muted-foreground">Content has not yet been confirmed for publication by its owner.</span></p>
      )}
      <Section title="What is distinctive">
        <ul className="grid gap-3 md:grid-cols-3">
          {d.contribution.map((c: string) => <li key={c} className="rounded-surface border border-border bg-card p-4">{c}</li>)}
        </ul>
      </Section>
      <Section title="Where it stands" lead="Three separate axes. Design, code and evidence do not move together, and no single percentage hides that.">
        <MetricStrip label="Maturity by axis">
          <Metric label="Design" value={`${accepted + proposed}`} unit="decisions" note={`${accepted} accepted, ${proposed} proposed.`} />
          <Metric label="Code" value={`${count('implemented') + count('deployed') + count('prototype')} of ${feats.length}`} unit="features" note={`${count('implemented')} implemented, ${count('prototype')} prototype, ${count('not-started')} not found in code.`} />
          <Metric label="Evidence" value={`${D.evaluations.length}`} unit="evaluations" note="All exploratory: small runs, one per arm, nothing held out. None controlled." />
        </MetricStrip>
      </Section>
      <Section title="Architecture" lead="Select a component for its decisions, contract and what exists in code.">
        <ArchitectureMap onSelect={(id) => { window.location.hash = `#/architecture?c=${id}`; }} />
      </Section>
      <Section title="Selected findings">
        <div className="grid gap-4 md:grid-cols-2">
          {[pilot, finding].filter(Boolean).map((f: any) => (
            <article key={f.id} className="rounded-surface border border-border bg-card p-4">
              <Status tone="info">exploratory</Status>
              <h3 className="mt-2 type-heading">{f.title}</h3>
              <ButtonLink to={`/findings/${f.id}`} variant="outline" className="mt-3">Read the finding</ButtonLink>
            </article>
          ))}
        </div>
        {open && (
          <p className="mt-4 max-w-[68ch] text-muted-foreground"><span className="font-medium text-foreground">Open question.</span> {open.statement} Not yet answered: {open.validation}</p>
        )}
      </Section>
      <div className="mt-10 flex flex-wrap gap-3">
        <ButtonLink to="/architecture" variant="default">Explore the design</ButtonLink>
        <ButtonLink to="/evaluations" variant="outline">Inspect the evaluations</ButtonLink>
        <ButtonLink to="/implementation" variant="outline">See what is implemented</ButtonLink>
        <ButtonLink href="https://github.com/jburnhams/strata-agent" variant="outline">strata-agent on GitHub</ButtonLink>
      </div>
    </>
  );
}
