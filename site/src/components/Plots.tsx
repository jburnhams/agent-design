import { D } from '../data';

// Two small plots, drawn for the data the pilots actually have. Each sits beside its table, never instead of it,
// and every axis starts at a stated value (the IoU axis is cut at 0 here: nothing is truncated).
const ARMS = [
  { key: 'arm_c', name: 'Direct SVG (arm C)', color: 'var(--color-warning)' },
  { key: 'arm_g', name: 'Harness steered by Haiku (arm G)', color: 'var(--color-primary)' },
  { key: 'potrace', name: 'Potrace baseline', color: 'var(--color-foreground)' },
];
export function IouDotPlot({ table }: { table: any[] }) {
  const L = 130, R = 20, T = 28, row = 34, W = 640, H = T + table.length * row + 48;
  const x = (v: number) => L + v * (W - L - R);
  return (
    <figure>
      <svg className="diagram w-full" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="IoU by item for three methods; the same numbers are in the table below">
        {[0, 0.25, 0.5, 0.75, 1].map((t) => (
          <g key={t}><line x1={x(t)} x2={x(t)} y1={T - 8} y2={H - 40} stroke="var(--color-border)" /><text className="muted" x={x(t)} y={H - 24} fontSize={11} textAnchor="middle">{t.toFixed(2)}</text></g>
        ))}
        <text className="muted" x={x(0.5)} y={H - 2} fontSize={11} textAnchor="middle">IoU against the source (higher is better; axis from 0)</text>
        {table.map((r, i) => (
          <g key={r.item}>
            <text x={L - 10} y={T + i * row + 4} fontSize={12} textAnchor="end">{r.item}</text>
            <line x1={x(r.arm_c)} x2={x(r.potrace)} y1={T + i * row} y2={T + i * row} stroke="var(--color-border)" strokeWidth={3} />
            {ARMS.map((a, k) => <circle key={a.key} cx={x(r[a.key])} cy={T + i * row} r={k === 2 ? 5 : 6} fill={a.key === 'potrace' ? 'var(--color-card)' : a.color} stroke={a.color} strokeWidth={2}><title>{`${r.item}, ${a.name}: ${r[a.key]}`}</title></circle>)}
          </g>
        ))}
      </svg>
      <figcaption className="mt-2 flex flex-wrap gap-4 text-sm text-muted-foreground">
        {ARMS.map((a) => <span key={a.key} className="inline-flex items-center gap-1.5"><svg width="14" height="14"><circle cx="7" cy="7" r="5" fill={a.key === 'potrace' ? 'var(--color-card)' : a.color} stroke={a.color} strokeWidth="2" /></svg>{a.name}</span>)}
      </figcaption>
    </figure>
  );
}

export function PairBars({ metric, values, unit, lowerBetter }: { metric: string; values: Record<string, number>; unit: string; lowerBetter?: boolean }) {
  const entries = Object.entries(values), max = Math.max(...entries.map(([, v]) => v)) || 1;
  return (
    <div>
      <p className="text-sm font-medium">{metric.replace(/_/g, ' ')} <span className="font-normal text-muted-foreground">({unit}{lowerBetter ? ', lower is better' : ', higher is better'}; bars start at 0)</span></p>
      <div className="mt-1 grid gap-1" role="img" aria-label={`${metric}: ${entries.map(([k, v]) => `${k} ${v}`).join(', ')}`}>
        {entries.map(([k, v], i) => (
          <div key={k} className="grid grid-cols-[7rem_1fr_5rem] items-center gap-2 text-sm">
            <span className="text-muted-foreground">{k}</span>
            <span className="h-3 rounded-pill bg-muted"><span className="block h-3 rounded-pill" style={{ width: `${(v / max) * 100}%`, background: i ? 'var(--color-primary)' : 'var(--color-muted-foreground)' }} /></span>
            <span className="tabular-nums">{v}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
export { D };
