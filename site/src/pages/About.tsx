import { PageHeader, PropertyList, TextLink } from 'strata-react';
import { Prose, Section, Term } from '../components/bits';
import { D } from '../data';

export function About() {
  return (
    <>
      <PageHeader title="Limitations and authorship" scope="What this design cannot claim, and how it was made" />
      <Section title="Limitations"><Prose html={D.pages.limitations} /></Section>
      <Section title="Authorship and boundaries"><Prose html={D.pages.about} /></Section>
      <Section title="Scope: goals, non-goals and constraints"><Prose html={D.pages.overview} /></Section>
      <Section title="Vocabulary" lead={<>Words for agent concepts are defined once, in the prompts glossary of the taxonomies repository, at commit {D.glossary.commit.slice(0, 7)}. This site uses those words and links to them instead of defining its own. <TextLink href={D.glossary.source}>Full glossary</TextLink></>}>
        <dl className="grid gap-x-6 gap-y-3 md:grid-cols-2">
          {Object.entries(D.glossary.terms).map(([id, t]) => (<div key={id}><dt className="font-medium"><Term id={id} /></dt><dd className="text-sm text-muted-foreground">{t.definition}</dd></div>))}
        </dl>
        <h3 className="mt-6 type-heading">Words used here that the glossary does not define</h3>
        <ul className="mt-2 grid max-w-[75ch] gap-1.5">
          <li><strong>attendance</strong>: whether a person is watching while an agent runs (interactive, mixed, unattended). The glossary has the permission mode, which is a different thing.</li>
          <li><strong>harness richness</strong>: how much a harness does around the model. The glossary lists "scaffold" as an alias of harness, so that word is not used for this.</li>
          <li><strong>elicitation</strong>, <strong>task handle</strong>, <strong>responder</strong>: MCP terms used on the MCP page, each explained where it first appears.</li>
          <li><strong>idempotent tool</strong>: a tool whose second identical call changes nothing more than the first.</li>
        </ul>
      </Section>
      <Section title="Contracts" lead="The machine-readable contracts the design is written against. They are the proposal's schemas; strata-agent implements only part of them.">
        <PropertyList items={['run-spec', 'template', 'pipeline', 'run', 'tools', 'registry', 'deployment', 'principal', 'gate', 'trigger', 'common'].map((n) => ({ term: n, value: <TextLink href={`./contracts/schemas/${n}.schema.json`}>{`${n}.schema.json`}</TextLink> }))} />
        <p className="mt-3"><TextLink href="./contracts/openapi.yaml">openapi.yaml</TextLink></p>
      </Section>
      <p className="mt-10 text-sm text-muted-foreground">Built from <code>data/</code> and <code>content/</code> at revision {String(D.generated.revision).slice(0, 7)}.</p>
    </>
  );
}
