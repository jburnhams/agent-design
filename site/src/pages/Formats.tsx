import { PageHeader } from 'strata-react';
import { Chip, Section } from '../components/bits';
import { D, byId } from '../data';

// Tool results: what one table costs in tokens in each rendering, what a null costs, and whether the rendering changed
// what a model got right. Every number is read from the evaluation records; the example renderings below are built by
// the functions on this page from three made-up rows, so the shapes shown are real and the data is not the benchmark's.
const ROWS = [
  { id: 1, name: 'Ada Lovelace', team: 'core', revenue: 1200.5, active: true },
  { id: 2, name: 'Grace "Amazing" Hopper', team: 'ops', revenue: null, active: true },
  { id: 3, name: 'Linus, T.', team: 'core', revenue: 87, active: false },
];
const cells = (r: any, nul: string) => [r.id, r.name, r.team, r.revenue ?? nul, r.active];
const q = (v: any) => (typeof v === 'string' && /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : String(v));
const RENDERINGS: { name: string; text: string }[] = [
  { name: 'JSON, array of objects, pretty', text: JSON.stringify(ROWS, null, 2) },
  { name: 'JSON, array of objects, minified', text: JSON.stringify(ROWS) },
  { name: 'Markdown table', text: ['| id | name | team | revenue | active |', '|---|---|---|---|---|', ...ROWS.map((r) => `| ${cells(r, '').join(' | ')} |`)].join('\n') },
  { name: 'CSV', text: ['id,name,team,revenue,active', ...ROWS.map((r) => cells(r, '').map(q).join(','))].join('\n') },
  { name: 'TSV, what Keel proposes', text: ['id\tname\tteam\trevenue\tactive', ...ROWS.map((r) => cells(r, '').map((c) => (typeof c === 'string' && /["\t\n]/.test(c) ? JSON.stringify(c) : String(c))).join('\t'))].join('\n') },
];

function Bars({ rows, max, unit, mark }: { rows: { label: string; value: number; note?: string }[]; max: number; unit: string; mark?: (l: string) => boolean }) {
  const H = 26;
  return (
    <svg className="diagram" viewBox={`0 0 760 ${rows.length * H + 8}`} role="img" aria-label={`Bar chart, ${unit}: ${rows.map((r) => `${r.label} ${r.value}`).join('; ')}`}>
      {rows.map((r, i) => {
        const w = (r.value / max) * 330, hot = mark?.(r.label);
        return (
          <g key={r.label} transform={`translate(0,${i * H + 4})`}>
            <text x={290} y={15} fontSize={12} textAnchor="end" fontWeight={hot ? 700 : 400}>{r.label}</text>
            <rect x={300} y={3} width={w} height={17} rx={3} fill={hot ? 'var(--color-primary)' : 'var(--color-muted-foreground)'} fillOpacity={hot ? 1 : 0.55} />
            <text x={306 + w} y={16} fontSize={12} className="tabular-nums">{r.value.toLocaleString('en-US')}{r.note ? `  ${r.note}` : ''}</text>
          </g>
        );
      })}
    </svg>
  );
}

export function Formats() {
  const tok = byId(D.evaluations, 'EVAL-FMT-TOKENS')!, nul = byId(D.evaluations, 'EVAL-FMT-NULL-LITERAL')!, esc = byId(D.evaluations, 'EVAL-FMT-ESCAPING')!, acc = byId(D.evaluations, 'EVAL-FMT-ACCURACY')!;
  const t = [...tok.results[0].table].sort((a: any, b: any) => a.tokens - b.tokens);
  const models: [string, string][] = [['command_a', 'Command A'], ['gemma_nvidia', 'Gemma 4 31B'], ['laguna', 'Laguna S 2.1'], ['glm', 'GLM 5.3 flash'], ['kimi', 'Kimi K3']];
  const grid = acc.results[0].table as any[];
  const qt = acc.results[1].table as any[];
  const ratio = (s: string) => { const [a, b] = s.split('/').map(Number); return a / b; };
  return (
    <>
      <PageHeader title="Tool results" scope="What a table costs, and whether its format changes the answer" finding={{ text: 'The same 50 rows cost 4,230 tokens as pretty JSON and 1,789 as TSV. Accuracy did not follow the format, so counting moves into a tool.' }} />
      <Section title="The same three rows, five ways" lead="Illustrative rows (not the benchmark table). The first is what two widely used reference MCP servers return; the last is what Keel proposes.">
        <div className="grid gap-3 md:grid-cols-2">
          {RENDERINGS.map((r) => (
            <figure key={r.name} className={`min-w-0 rounded-surface border bg-card p-3 ${r.name.startsWith('TSV') ? 'border-primary' : 'border-border'}`}>
              <figcaption className="mb-2 text-sm font-medium">{r.name}</figcaption>
              <pre className="overflow-x-auto text-xs leading-snug"><code>{r.text}</code></pre>
            </figure>
          ))}
        </div>
      </Section>
      <Section title="Cost: 50 rows, 12 renderings" lead={<>Tokens by o200k_base on one synthetic table ({tok.workload.n} rows, 8 columns). <Chip id="EVAL-FMT-TOKENS" /></>}>
        <Bars rows={t.map((r: any) => ({ label: r.format.replace(/ \(.*\)/, ''), value: r.tokens, note: `${r.vs_tsv.toFixed(2)}×` }))} max={4230} unit="tokens" mark={(l) => l.startsWith('tsv')} />
        <p className="mt-2 max-w-[68ch] text-sm text-muted-foreground">Ratios are against TSV. Array-of-objects JSON repeats every key on every row, which is the whole difference. Tokenizer is OpenAI's, not Claude's: the order should hold, the margins may not.</p>
      </Section>
      <Section title="A null is not free" lead={<>On a table that is mostly empty, how the gaps are written matters more than the delimiter. <Chip id="EVAL-FMT-NULL-LITERAL" /></>}>
        <table className="w-full max-w-xl text-sm">
          <thead><tr>{['Table, TSV tokens', 'empty cell', '"-"', 'NULL', 'NA'].map((h, i) => <th key={h} className={`p-2 font-medium ${i ? 'text-right' : 'text-left'}`}>{h}</th>)}</tr></thead>
          <tbody>{nul.results[0].table.map((r: any) => (
            <tr key={r.table} className="border-t border-border"><td className="p-2">{r.table}</td>{[r.empty, r.dash, r.null_word, r.na].map((v: any, i: number) => <td key={i} className={`p-2 text-right tabular-nums ${i === 0 ? 'font-semibold' : ''}`}>{v === null ? 'not measured' : v.toLocaleString('en-US')}</td>)}</tr>
          ))}</tbody>
        </table>
        <p className="mt-2 max-w-[68ch] text-sm text-muted-foreground">The whole 50×30, 90%-null table costs 2,210 tokens with empty cells and 4,117 with a dash: 1.9× for choosing a visible marker. Keel's rule is an empty cell, with the convention stated in a one-line preamble.</p>
      </Section>
      <Section title="Escaping tax" lead={<>Putting text inside a JSON string, or base64, costs tokens before the model reads a word. <Chip id="EVAL-FMT-ESCAPING" /></>}>
        <Bars rows={esc.results[0].table.map((r: any) => ({ label: `${r.payload.length > 28 ? r.payload.slice(0, 26) + '…' : r.payload} · ${r.encoding}`, value: r.ratio * 100 }))} max={400} unit="percent of raw tokens" />
        <p className="mt-2 max-w-[68ch] text-sm text-muted-foreground">Values are percent of the raw text's tokens (100 is no overhead). Code in a JSON string costs 22% more; base64 of the same code costs 2.58×.</p>
      </Section>
      <Section title="Does the format change what a model gets right?" lead={<>Exploratory: one 120-row table, 24 questions with computed answers, 9 formats, 5 models shown, one run per cell. Cells are questions correct of 24. <Chip id="EVAL-FMT-ACCURACY" /></>}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead><tr><th className="p-2 text-left font-medium">Format</th>{models.map(([, n]) => <th key={n} className="p-2 text-right font-medium">{n}</th>)}</tr></thead>
            <tbody>{grid.map((r) => (
              <tr key={r.format} className="border-t border-border"><td className="p-2">{r.format}</td>
                {models.map(([k]) => { const v = r[k]; return <td key={k} className="p-2 text-right tabular-nums" style={v == null ? undefined : { background: `color-mix(in oklab, var(--color-primary) ${Math.round((v / 24) * 70)}%, transparent)` }}>{v ?? <span className="text-muted-foreground" title="no usable reply">–</span>}</td>; })}</tr>
            ))}</tbody>
          </table>
        </div>
        <p className="mt-2 max-w-[68ch] text-sm text-muted-foreground">Read down a column and little moves; read across a row and the model decides. A dash is a batch that returned nothing, not a wrong answer. Differences of one question are noise at this size.</p>
      </Section>
      <Section title="What separates the models: the counting questions" lead="Exploratory, n as above. Correct of asked, summed over the formats each model answered.">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead><tr><th className="p-2 text-left font-medium">Question</th>{models.map(([, n]) => <th key={n} className="p-2 text-right font-medium">{n}</th>)}</tr></thead>
            <tbody>{qt.map((r) => (
              <tr key={r.question} className="border-t border-border"><td className="p-2">{r.question}</td>
                {models.map(([k]) => <td key={k} className="p-2 text-right tabular-nums" style={{ background: `color-mix(in oklab, var(--color-primary) ${Math.round(ratio(r[k]) * 70)}%, transparent)` }}>{r[k]}</td>)}</tr>
            ))}</tbody>
          </table>
        </div>
        <p className="mt-3 max-w-[68ch]">Lookups are solved everywhere. Two-filter counts are 0 of 130 for three models and 67 of 70 for the other two (sums calculated from this table; exploratory, n as above). No rendering rescues a model that cannot count rows, so Keel gives the model a tool that counts, and sends rows only when it needs to read them. <Chip id="HYP-COUNT-BY-TOOL" /> <Chip id="DEC-KEEL-RESULT-RENDERING" /></p>
        <p className="mt-3 max-w-[68ch] text-sm text-muted-foreground">Limits: one table, one run per cell, no Claude model in the set, one request carrying all 24 questions. The follow-up runs are filed as issues on strata-models.</p>
      </Section>
    </>
  );
}
