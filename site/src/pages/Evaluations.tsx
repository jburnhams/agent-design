import { useParams, useSearchParams } from 'react-router';
import { DataTable, EmptyState, PageHeader, PropertyList, Status, TextLink } from 'strata-react';
import { Back, Chips, Section } from '../components/bits';
import { IouDotPlot, PairBars } from '../components/Plots';
import { D, byId, evidenceTone, label } from '../data';

const Maturity = ({ e }: { e: any }) => <Status tone={evidenceTone(e.maturity) as any}>{`${e.maturity} · n=${e.workload.n}`}</Status>;

export function Evaluations() {
  const [sp] = useSearchParams();
  const hyp = sp.get('hyp');
  return (
    <>
      <PageHeader title="Evaluations" scope={`${D.evaluations.length} executed, ${D.hypotheses.filter((h) => h.status === 'untested').length} hypotheses untested`} finding={{ text: 'Every result is exploratory: small, unrepeated and not held out. Read each with its limitations.' }} />
      <Section title="Executed evaluations" lead="Six come from the strata-agent progress log, four from the table-format benchmark in the research repository. Each pinned to a revision; none re-run for this site. Open one for its arms, numbers and limits.">
        <DataTable caption="Executed evaluations" rows={D.evaluations as any[]} rowKey={(r: any) => r.id}
          columns={[
            { key: 't', header: 'Evaluation', cell: (r: any) => <TextLink to={`/evaluations/${r.id}`}>{r.title}</TextLink>, value: (r: any) => r.title },
            { key: 'f', header: 'What it found', cell: (r: any) => r.headline, value: (r: any) => r.headline, hideBelow: 'lg' },
            { key: 'm', header: 'Maturity', cell: (r: any) => <Maturity e={r} />, value: (r: any) => r.maturity, hideBelow: 'sm' },
            { key: 'd', header: 'Date', value: (r: any) => r.run_date, cell: (r: any) => r.run_date, hideBelow: 'md' },
            { key: 'h', header: 'Tests', cell: (r: any) => <Chips ids={[r.hypothesis]} />, value: (r: any) => r.hypothesis, hideBelow: 'md' },
          ] as any} />
      </Section>
      <Section id="hypotheses" title="Hypotheses" lead="What the design bets on, what has been tried, and what would settle it. Untested means no evaluation has been run.">
        <ul className="grid gap-4">
          {D.hypotheses.filter((h) => !hyp || h.id === hyp).map((h) => (
            <li key={h.id} id={h.id} className="rounded-surface border border-border bg-card p-4">
              <div className="flex flex-wrap items-center gap-2"><Chips ids={[h.id]} /><Status tone={h.status === 'untested' ? 'neutral' : 'info'}>{label(h.status)}</Status></div>
              <p className="mt-2 max-w-[68ch]">{h.statement}</p>
              <p className="mt-2 text-sm text-muted-foreground"><span className="font-medium text-foreground">Comparison:</span> {h.comparison}. <span className="font-medium text-foreground">Measures:</span> {h.measures.join(', ')}.</p>
              {h.evidence.length > 0 && <ul className="mt-2 grid gap-1 text-sm">{h.evidence.map((e: any) => <li key={e.ref}><Status tone={e.relation === 'supports' ? 'success' : 'info'}>{e.relation}</Status> <Chips ids={[e.ref]} /> <span className="text-muted-foreground">{e.scope}</span></li>)}</ul>}
              <p className="mt-2 text-sm"><span className="font-medium">What would validate or refute it:</span> {h.validation}</p>
            </li>
          ))}
        </ul>
        {hyp && <p className="mt-3"><TextLink to="/evaluations">Show all hypotheses</TextLink></p>}
      </Section>
      <Section title="Quality and cost" lead="A quality–cost frontier needs comparable arms with cost per arm and repeats. The records do not have them yet.">
        <EmptyState title="No comparable frontier yet">The six trials report cost totals and quality for different change sets, not for the same arms on the same tasks. The planned comparison is described under the harness hypothesis; until it runs, a scatter plot would invite a comparison the data cannot support.</EmptyState>
      </Section>
    </>
  );
}

export function EvaluationPage() {
  const { id } = useParams();
  const e = byId(D.evaluations, id);
  if (!e) return <EmptyState title="No such evaluation"><TextLink to="/evaluations">Back to evaluations</TextLink></EmptyState>;
  const src = byId(D.sources, e.source);
  const table = e.results.find((r: any) => r.table?.[0] && 'arm_c' in r.table[0])?.table;
  // Any other table is shown as it is recorded: one column per key, values untouched (null is a measurement not taken).
  const plain = e.results.filter((r: any) => r.table && r.table !== table);
  return (
    <>
      <Back to="/evaluations">Evaluations</Back>
      <PageHeader title={e.title} scope={<Maturity e={e} />} />
      <Status tone="warning">exploratory, not held out</Status>
      <PropertyList className="mt-4 max-w-2xl" items={[
        { term: 'Run date', value: e.run_date }, { term: 'Model', value: e.model }, { term: 'Workload', value: e.workload.dataset }, { term: 'Arms', value: e.arms.join(', ') },
        { term: 'Tests', value: <Chips ids={[e.hypothesis]} /> },
        { term: 'Record', value: <>{src ? <Chips ids={[src.id]} /> : null} <TextLink href={`https://github.com/${e.origin.repository}/blob/${e.origin.revision}/${e.origin.path}`}>{`${e.origin.path} @ ${e.origin.revision.slice(0, 7)}`}</TextLink></> },
        { term: 'Section', value: e.origin.locator },
      ]} />
      <Section title="What changed"><p className="max-w-[68ch]">{e.intervention}</p></Section>
      <Section title="Results" lead="Values are as reported in the log. Differences marked calculated were computed here from the reported values.">
        {table && <><IouDotPlot table={table} />
          <div className="mt-4"><DataTable caption="IoU and segment count by item and method" rows={table} rowKey={(r: any) => r.item}
            columns={[{ key: 'item', header: 'Item', cell: (r: any) => r.item, value: (r: any) => r.item },
              { key: 'c', header: 'Direct', numeric: true, value: (r: any) => r.arm_c, cell: (r: any) => r.arm_c.toFixed(3) }, { key: 'cs', header: 'Direct segments', numeric: true, value: (r: any) => r.arm_c_segments, hideBelow: 'md' },
              { key: 'g', header: 'Harness', numeric: true, value: (r: any) => r.arm_g, cell: (r: any) => `${r.arm_g.toFixed(3)}${r.arm_g_note ? ` (${r.arm_g_note})` : ''}` }, { key: 'gs', header: 'Harness segments', numeric: true, value: (r: any) => r.arm_g_segments, hideBelow: 'md' },
              { key: 'p', header: 'Potrace', numeric: true, value: (r: any) => r.potrace, cell: (r: any) => r.potrace.toFixed(3) }] as any} /></div></>}
        {plain.map((r: any) => { const keys = Object.keys(r.table[0]); return (
          <div key={r.metric} className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[480px] border-collapse text-left text-sm">
              <caption className="mb-1 text-left text-muted-foreground">{r.metric}{r.unit ? ` (${r.unit})` : ''}</caption>
              <thead><tr className="text-muted-foreground">{keys.map((k) => <th key={k} className="py-1 pr-3 font-medium">{k.replace(/_/g, ' ')}</th>)}</tr></thead>
              <tbody>{r.table.map((row: any, i: number) => <tr key={i} className="border-t border-border">{keys.map((k) => <td key={k} className="py-1 pr-3 tabular-nums">{row[k] === null || row[k] === undefined ? 'not measured' : String(row[k])}</td>)}</tr>)}</tbody>
            </table>
          </div>
        ); })}
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          {e.results.filter((r: any) => r.values && Object.keys(r.values).length > 1).map((r: any) => <PairBars key={r.metric} metric={r.metric} values={r.values} unit={r.unit} lowerBetter={r.direction === 'lower'} />)}
        </div>
        <table className="mt-6 w-full max-w-[90ch] border-collapse text-left text-sm">
          <caption className="sr-only">All reported metrics</caption>
          <thead><tr className="text-muted-foreground"><th className="py-1 pr-3 font-medium">Metric</th><th className="py-1 pr-3 font-medium">Unit</th><th className="py-1 pr-3 font-medium">Reported</th><th className="py-1 font-medium">Derived</th></tr></thead>
          <tbody>{e.results.filter((r: any) => !r.table).map((r: any) => (
            <tr key={r.metric} className="border-t border-border align-top"><td className="py-1.5 pr-3">{r.metric.replace(/_/g, ' ')}</td><td className="py-1.5 pr-3 text-muted-foreground">{r.unit}</td>
              <td className="py-1.5 pr-3 tabular-nums">{r.values ? Object.entries(r.values).map(([k, v]) => `${k}: ${v}`).join(' · ') : r.range ? `${r.range[0]} to ${r.range[1]}` : ''}</td><td className="py-1.5 text-muted-foreground">{r.derived ?? ''}</td></tr>
          ))}</tbody>
        </table>
      </Section>
      {(e.per_item || e.comparators) && (
        <Section title="Items worth looking at">
          <ul className="grid max-w-[68ch] gap-2">{[...(e.per_item ?? []), ...(e.comparators ?? [])].map((x: any, i: number) => <li key={i}><span className="font-medium">{x.item}.</span> {x.note}</li>)}</ul>
        </Section>
      )}
      <Section title="Failures"><p className="max-w-[68ch]">{e.failures}</p></Section>
      <Section title="What this cannot establish">
        <ul className="grid max-w-[68ch] list-disc gap-1.5 pl-5">{e.limitations.map((l: string) => <li key={l}>{l}</li>)}</ul>
        <p className="mt-3 max-w-[68ch] text-muted-foreground"><span className="font-medium text-foreground">Provenance gap.</span> {e.reproducibility}</p>
      </Section>
    </>
  );
}
