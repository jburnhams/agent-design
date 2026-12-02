import { PageHeader, PropertyList, TextLink } from 'strata-react';
import { Prose, Section } from '../components/bits';
import { D } from '../data';

export function About() {
  return (
    <>
      <PageHeader title="Limitations and authorship" scope="What this design cannot claim, and how it was made" />
      <Section title="Limitations"><Prose html={D.pages.limitations} /></Section>
      <Section title="Authorship and boundaries"><Prose html={D.pages.about} /></Section>
      <Section title="Overview text"><Prose html={D.pages.overview} /></Section>
      <Section title="Contracts" lead="The machine-readable contracts the design is written against. They are the proposal's schemas; strata-agent implements only part of them.">
        <PropertyList items={['run-spec', 'template', 'pipeline', 'run', 'tools', 'registry', 'deployment', 'principal', 'gate', 'trigger', 'common'].map((n) => ({ term: n, value: <TextLink href={`./contracts/schemas/${n}.schema.json`}>{`${n}.schema.json`}</TextLink> }))} />
        <p className="mt-3"><TextLink href="./contracts/openapi.yaml">openapi.yaml</TextLink></p>
      </Section>
      <p className="mt-10 text-sm text-muted-foreground">Built from <code>data/</code> and <code>content/</code> at revision {String(D.generated.revision).slice(0, 7)}.</p>
    </>
  );
}
