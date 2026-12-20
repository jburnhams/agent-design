import { useMemo } from 'react';
import { D, feature, implTone } from '../data';

// Clickable architecture map. Columns follow the life of work through Keel (configure → start → execute → finish);
// the layout is fixed by hand because the graph is small and a force layout would hide that order. A node is a
// button; selecting one highlights its edges. The same edges are listed as a table beside it for anyone who cannot
// use the drawing (standard §7.3).
const COLS = ['Operate', 'Configure', 'Start', 'Execute', 'Finish', 'External'] as const;
const W = 168, H = 74, GX = 28, GY = 22, PAD = 18;

export function layout() {
  const rows: Record<string, number> = {};
  const pos: Record<string, { x: number; y: number }> = {};
  for (const c of D.components) {
    const col = COLS.indexOf(c.group);
    rows[c.group] = (rows[c.group] ?? -1) + 1;
    pos[c.id] = { x: PAD + col * (W + GX), y: 44 + rows[c.group] * (H + GY) };
  }
  return pos;
}

export function status(c: any) {
  const ss = (c.features ?? []).map((f: string) => feature(f)?.implementation).filter(Boolean);
  if (!ss.length) return 'none';
  if (ss.every((s: string) => s === 'not-started')) return 'not-started';
  if (ss.every((s: string) => s === 'implemented' || s === 'deployed')) return 'implemented';
  return 'partial';
}
const LABEL: Record<string, string> = { 'not-started': 'not in code', implemented: 'in code', partial: 'partly in code', none: '' };
const MARK: Record<string, string> = { 'not-started': 'var(--color-neutral-400, var(--color-muted-foreground))', implemented: 'var(--color-success)', partial: 'var(--color-warning)', none: 'transparent' };

export function ArchitectureMap({ selected, onSelect }: { selected?: string; onSelect: (id: string) => void }) {
  const pos = useMemo(layout, []);
  const maxRows = Math.max(...COLS.map((g) => D.components.filter((c) => c.group === g).length));
  const width = PAD * 2 + COLS.length * W + (COLS.length - 1) * GX;
  const height = 44 + maxRows * (H + GY) + 4;
  const hot = (e: any) => selected && (e.source === selected || e.target === selected);
  return (
    <div className="overflow-x-auto rounded-surface border border-border bg-card">
      <svg className="diagram min-w-[1100px]" viewBox={`0 0 ${width} ${height}`} role="group" aria-labelledby="map-title map-desc">
        <title id="map-title">Keel architecture map</title>
        <desc id="map-desc">{D.components.length} components in six columns. Select a component to see its decisions, implementation and contract. The edges are also listed in a table.</desc>
        <defs>
          <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="var(--color-muted-foreground)" /></marker>
        </defs>
        {COLS.map((g, i) => (
          <g key={g}>
            <rect className="lane" x={PAD + i * (W + GX) - 8} y={8} width={W + 16} height={height - 14} rx={10} />
            <text className="muted" x={PAD + i * (W + GX)} y={30} fontSize={12} fontWeight={600}>{g.toUpperCase()}</text>
          </g>
        ))}
        {D.edges.map((e, i) => {
          const a = pos[e.source], b = pos[e.target];
          const x1 = a.x + (b.x > a.x ? W : b.x < a.x ? 0 : W / 2), y1 = a.y + H / 2 + (b.x === a.x ? (b.y > a.y ? H / 2 : -H / 2) : 0);
          const x2 = b.x + (b.x > a.x ? 0 : b.x < a.x ? W : W / 2), y2 = b.y + H / 2 + (b.x === a.x ? (b.y > a.y ? -H / 2 : H / 2) : 0);
          const mx = (x1 + x2) / 2;
          return <path key={i} className={`edge ${hot(e) ? 'hot' : selected ? 'dim' : ''}`} d={`M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`} markerEnd="url(#arrow)" />;
        })}
        {D.components.map((c) => {
          const p = pos[c.id], st = status(c);
          return (
            <g key={c.id} className={`node ${st === 'not-started' ? 'planned' : ''}`} role="button" tabIndex={0} aria-pressed={selected === c.id}
              aria-label={`${c.title}${LABEL[st] ? `, ${LABEL[st]}` : ''}`} transform={`translate(${p.x},${p.y})`}
              onClick={() => onSelect(c.id)} onKeyDown={(ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); onSelect(c.id); } }}>
              <rect width={W} height={H} rx={8} />
              <text x={12} y={26} fontSize={13.5} fontWeight={600}>{c.title.length > 24 ? `${c.title.slice(0, 23)}…` : c.title}</text>
              <circle cx={16} cy={H - 20} r={5} fill={MARK[st]} stroke="var(--color-muted-foreground)" strokeWidth={st === 'none' ? 1 : 0} />
              <text className="muted" x={28} y={H - 16} fontSize={11.5}>{LABEL[st] || 'external service'}</text>
              <text className="muted" x={12} y={H - 36} fontSize={11}>{(c.decisions ?? []).length} decision{(c.decisions ?? []).length === 1 ? '' : 's'}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function EdgeTable() {
  return (
    <details className="mt-3 text-sm">
      <summary className="cursor-pointer text-muted-foreground">Edges as a table</summary>
      <table className="mt-2 w-full border-collapse text-left">
        <thead><tr className="text-muted-foreground"><th className="py-1 pr-3 font-medium">From</th><th className="py-1 pr-3 font-medium">Relation</th><th className="py-1 pr-3 font-medium">To</th><th className="py-1 font-medium">Note</th></tr></thead>
        <tbody>{D.edges.map((e, i) => (
          <tr key={i} className="border-t border-border"><td className="py-1 pr-3">{D.titles[e.source]}</td><td className="py-1 pr-3">{e.type}</td><td className="py-1 pr-3">{D.titles[e.target]}</td><td className="py-1 text-muted-foreground">{e.note}</td></tr>
        ))}</tbody>
      </table>
    </details>
  );
}
export { implTone };
