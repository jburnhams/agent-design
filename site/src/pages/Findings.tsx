import { useParams } from 'react-router';
import { EmptyState, PageHeader, Status, TextLink } from 'strata-react';
import { Back, Chips, Prose } from '../components/bits';

// The first paragraph of a finding is its result with the numbers; the "what this does not show" paragraph follows on its page.
const lead = (html: string) => html.match(/<p>[\s\S]*?<\/p>/)?.[0] ?? '';
import { D, byId } from '../data';

export function Findings() {
  return (
    <>
      <PageHeader title="Findings" scope={`${D.findings.length} curated`} finding={{ text: 'Five results, each from 3 to 12 runs. All are exploratory; each finding page says what the result does not show.' }} />
      <ul className="mt-6 grid gap-4">
        {D.findings.map((f) => (
          <li key={f.id} className="rounded-surface border border-border bg-card p-5">
            <Status tone="info">{f.status}</Status>
            <h2 className="mt-2 type-heading"><TextLink to={`/findings/${f.id}`}>{f.title}</TextLink></h2>
            <div className="prose-keel mt-2 max-w-[75ch]" dangerouslySetInnerHTML={{ __html: lead(f.html) }} />
            <p className="mt-2 text-sm text-muted-foreground">Rests on <Chips ids={f.evidence.map((e: any) => e.ref)} /></p>
          </li>
        ))}
      </ul>
    </>
  );
}
export function FindingPage() {
  const { id } = useParams();
  const f = byId(D.findings, id);
  if (!f) return <EmptyState title="No such finding"><TextLink to="/findings">Back to findings</TextLink></EmptyState>;
  return (
    <>
      <Back to="/findings">Findings</Back>
      <PageHeader title={f.title} scope={<Status tone="info">{f.status}</Status>} />
      <div className="mt-4"><Prose html={f.html} /></div>
      <h2 className="mt-8 type-heading">Evidence</h2>
      <ul className="mt-2 grid gap-2">{f.evidence.map((e: any) => <li key={e.ref}><Status tone={e.relation === 'supports' ? 'success' : 'info'}>{e.relation}</Status> <Chips ids={[e.ref]} /> <span className="text-sm text-muted-foreground">{e.scope}</span></li>)}</ul>
    </>
  );
}
