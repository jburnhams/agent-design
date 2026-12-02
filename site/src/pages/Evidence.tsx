import { useMemo, useState } from 'react';
import { useParams } from 'react-router';
import { DataTable, EmptyState, Field, Input, NativeSelect, PageHeader, PropertyList, Status, TextLink } from 'strata-react';
import { Back, Chips, Section } from '../components/bits';
import { D, byId, label } from '../data';

const all = (): any[] => [...D.sources.map((s) => ({ ...s, type2: 'source' })), ...D.evaluations.map((e) => ({ ...e, type2: 'evaluation', access: 'public', review_status: 'read' }))];
export function Evidence() {
  const [q, setQ] = useState(''); const [k, setK] = useState('all');
  const rows = useMemo(() => all().filter((r) => (k === 'all' || r.type2 === k || r.review_status === k || r.access === k) && `${r.id} ${r.title}`.toLowerCase().includes(q.toLowerCase())), [q, k]);
  return (
    <>
      <PageHeader title="Evidence" scope={`${D.sources.length} sources, ${D.evaluations.length} evaluations`} finding={{ text: `${D.sources.filter((s) => s.review_status === 'needs-verification').length} sources were not re-read for this publication, and ${D.sources.filter((s) => s.access === 'private').length} live in a private repository.` }} />
      <p className="mt-3 max-w-[68ch] text-muted-foreground">A private source is provenance only: it is cited so the chain is honest, but a reader cannot open it. A source marked needs verification is known only through the author's notes.</p>
      <div className="mt-4 flex flex-wrap items-end gap-4">
        <Field label="Search evidence"><Input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="id or title" /></Field>
        <Field label="Filter"><NativeSelect value={k} onChange={(e) => setK(e.target.value)}><option value="all">Everything</option><option value="source">Sources</option><option value="evaluation">Evaluations</option><option value="private">Private</option><option value="needs-verification">Needs verification</option></NativeSelect></Field>
      </div>
      <div className="mt-4">
        <DataTable caption="Evidence index" rows={rows as any[]} rowKey={(r: any) => r.id}
          columns={[
            { key: 'id', header: 'Record', cell: (r: any) => <TextLink to={r.type2 === 'evaluation' ? `/evaluations/${r.id}` : `/evidence/${r.id}`}>{r.title}</TextLink>, value: (r: any) => r.title },
            { key: 'k', header: 'Kind', value: (r: any) => r.type2, hideBelow: 'sm' },
            { key: 'a', header: 'Access', value: (r: any) => r.access, cell: (r: any) => <Status tone={r.access === 'private' ? 'warning' : 'success'}>{r.access}</Status>, hideBelow: 'sm' },
            { key: 'r', header: 'Review', value: (r: any) => r.review_status, cell: (r: any) => <Status tone={r.review_status === 'read' ? 'success' : 'warning'}>{label(r.review_status)}</Status>, hideBelow: 'md' },
            { key: 'u', header: 'Used by', numeric: true, value: (r: any) => (D.usedBy[r.id] ?? []).length },
          ] as any} />
        {!rows.length && <EmptyState title="No evidence matches">Clear the search or the filter.</EmptyState>}
      </div>
    </>
  );
}
export function SourcePage() {
  const { id } = useParams();
  const s = byId(D.sources, id);
  if (!s) return <EmptyState title="No such source"><TextLink to="/evidence">Back to evidence</TextLink></EmptyState>;
  return (
    <>
      <Back to="/evidence">Evidence</Back>
      <PageHeader title={s.title} scope={<span className="inline-flex gap-2"><Status tone={s.access === 'private' ? 'warning' : 'success'}>{s.access}</Status><Status tone={s.review_status === 'read' ? 'success' : 'warning'}>{label(s.review_status)}</Status>{s.synthesis && <Status tone="info">secondary: a synthesis</Status>}</span>} />
      {s.note && <p className="mt-4 max-w-[68ch]">{s.note}</p>}
      <PropertyList className="mt-4 max-w-2xl" items={[
        { term: 'Id', value: s.id }, { term: 'Type', value: s.type }, { term: 'Repository', value: s.origin.repository }, { term: 'Revision', value: s.origin.revision }, { term: 'Path', value: s.origin.path }, { term: 'Locator', value: s.origin.locator },
        { term: 'Link', value: s.uri ? <TextLink href={s.uri}>open at the pinned revision</TextLink> : 'none (not publicly accessible or no canonical URI recorded)' },
      ]} />
      <Section title="Used by" lead="Every record that cites this source, with the reverse links the standard asks for.">
        <Chips ids={D.usedBy[s.id] ?? []} />
        {!(D.usedBy[s.id] ?? []).length && <p className="text-muted-foreground">Cited only in prose.</p>}
      </Section>
    </>
  );
}
