import { D, feature } from '../data';

// The architecture, drawn the way an agent behaves: one big loop (assemble the turn, ask the model, decide, check
// authority, call a tool, handle the result, check the budget, check completion) with the surround that configures,
// starts and receives it. Every node is data (data/components/CMP-LOOP.yaml), so a node's decisions and its
// implementation status come from the same records as every other page. The colour of a node's marker is the
// implementation status of its features; a dashed outline means nothing for it was found in code.
type N = { id: string; title: string; sub?: string; x: number; y: number; w: number; h: number; kind: string; group: string; features: string[]; decisions: string[]; items?: string[] };
type E = { source: string; target: string; path: number[][]; label?: string; label_at?: number[]; dashed?: boolean };

export function nodeStatus(n: { features: string[] }) {
  const ss = n.features.map((f) => feature(f)?.implementation).filter(Boolean) as string[];
  if (!ss.length) return 'none';
  if (ss.every((s) => s === 'not-started')) return 'not-started';
  if (ss.every((s) => s === 'implemented' || s === 'deployed')) return 'implemented';
  return 'partial';
}
export const STATUS_LABEL: Record<string, string> = { 'not-started': 'not in code', implemented: 'in code', partial: 'partly in code', none: '' };
const MARK: Record<string, string> = { 'not-started': 'var(--color-card)', implemented: 'var(--color-success)', partial: 'var(--color-warning)', none: 'transparent' };

const wrap = (s: string, chars: number) => {
  const out: string[] = []; let cur = '';
  for (const w of s.split(' ')) { if ((cur + ' ' + w).trim().length > chars) { out.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); }
  if (cur) out.push(cur); return out;
};

export function AgentLoop({ selected, onSelect }: { selected?: string; onSelect: (id: string) => void }) {
  const loop = D.loop as unknown as { viewbox: number[]; nodes: N[]; edges: E[] };
  const [W, H] = loop.viewbox;
  const nodes = Object.fromEntries(loop.nodes.map((n) => [n.id, n]));
  const hot = (e: E) => selected && (e.source === selected || e.target === selected);
  return (
    <div className="overflow-x-auto rounded-surface border border-border bg-card">
      <svg className="diagram min-w-[920px]" viewBox={`0 0 ${W} ${H}`} role="group" aria-labelledby="loop-t loop-d">
        <title id="loop-t">The Keel agent loop and its surround</title>
        <desc id="loop-d">A loop of assemble turn, model turn, a decision on what came back, an authority check, a tool belt, result handling and a budget check, with a completion check that ends the run. Surrounding it: template, registry and deployment feed the run; triggers and authority start it; strata-models serves its turns; outputs and a human gate receive it. Select a node for its decisions and implementation status.</desc>
        <defs>
          <marker id="lp-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--color-muted-foreground)" /></marker>
          <marker id="lp-arrow-hot" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--color-primary)" /></marker>
        </defs>
        <rect className="lane" x={218} y={96} width={600} height={500} rx={18} />
        <text className="muted" x={232} y={116} fontSize={11} fontWeight={700} letterSpacing="0.06em">THE LOOP: ONE TURN AT A TIME, UNTIL A CHECKED ENDING</text>
        <rect className="lane" x={8} y={96} width={202} height={228} rx={14} opacity={0.7} />
        <text className="muted" x={20} y={112} fontSize={11} fontWeight={700} letterSpacing="0.06em">CONFIGURE</text>
        {loop.edges.map((e, i) => {
          const d = e.path.map((p, k) => `${k ? 'L' : 'M'}${p[0]},${p[1]}`).join(' ');
          const seg = e.path.slice(1).map((p, k) => [e.path[k], p]).sort((a, b) => Math.hypot(b[1][0] - b[0][0], b[1][1] - b[0][1]) - Math.hypot(a[1][0] - a[0][0], a[1][1] - a[0][1]))[0];
          const lp = e.label_at ?? [(seg[0][0] + seg[1][0]) / 2, (seg[0][1] + seg[1][1]) / 2 - 5];
          const on = hot(e);
          return (
            <g key={i}>
              <path className={`edge ${on ? 'hot' : selected ? 'dim' : ''}`} d={d} strokeDasharray={e.dashed ? '5 4' : undefined} markerEnd={`url(#${on ? 'lp-arrow-hot' : 'lp-arrow'})`} />
              {e.label && <text className="edge-label" x={lp[0]} y={lp[1]} fontSize={10} textAnchor="middle" opacity={selected && !on ? 0.6 : 1}>{e.label}</text>}
            </g>
          );
        })}
        {loop.nodes.map((n) => {
          const st = nodeStatus(n);
          const dashed = st === 'not-started';
          const cx = n.w / 2, cy = n.h / 2;
          const press = () => onSelect(n.id);
          const sub = n.sub ? wrap(n.sub, Math.floor(n.w / 5.6)) : [];
          return (
            <g key={n.id} className={`node ${dashed ? 'planned' : ''} ${n.kind === 'surround' ? 'surround' : 'inloop'}`} role="button" tabIndex={0} aria-pressed={selected === n.id}
              aria-label={`${n.title}${STATUS_LABEL[st] ? `, ${STATUS_LABEL[st]}` : ''}`} transform={`translate(${n.x},${n.y})`}
              onClick={press} onKeyDown={(ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); press(); } }}>
              {n.kind === 'decision' ? <polygon points={`${cx},0 ${n.w},${cy} ${cx},${n.h} 0,${cy}`} /> : <rect width={n.w} height={n.h} rx={n.kind === 'surround' ? 8 : 12} />}
              {n.kind === 'tool' ? (
                <>
                  <text x={cx} y={22} fontSize={13.5} fontWeight={700} textAnchor="middle">{n.title}</text>
                  {(n.items ?? []).map((it, i) => <text key={it} className="muted" x={14} y={46 + i * 20} fontSize={11}>{it}</text>)}
                </>
              ) : n.kind === 'step' && n.items ? (
                <>
                  <text x={cx} y={20} fontSize={13} fontWeight={700} textAnchor="middle">{n.title}</text>
                  {n.items.map((it, i) => <text key={it} className="muted" x={cx} y={42 + i * 15} fontSize={10.5} textAnchor="middle">{it}</text>)}
                </>
              ) : (
                <>
                  <text x={cx} y={n.kind === 'decision' ? cy - 2 : sub.length ? 22 : cy + 4} fontSize={13} fontWeight={700} textAnchor="middle">{n.title}</text>
                  {sub.slice(0, 2).map((l, i) => <text key={i} className="muted" x={cx} y={(n.kind === 'decision' ? cy + 13 : 38) + i * 13} fontSize={10.5} textAnchor="middle">{l}</text>)}
                </>
              )}
              {st !== 'none' && <circle cx={n.kind === 'decision' ? cx : 12} cy={n.kind === 'decision' ? n.h - 14 : n.h - 10} r={4.5} fill={MARK[st]} stroke="var(--color-muted-foreground)" strokeWidth={st === 'not-started' ? 1.25 : 0} />}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function LoopLegend() {
  return (
    <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground" aria-label="Legend">
      <li className="inline-flex items-center gap-1.5"><svg width="12" height="12"><circle cx="6" cy="6" r="4.5" fill="var(--color-success)" /></svg>in code</li>
      <li className="inline-flex items-center gap-1.5"><svg width="12" height="12"><circle cx="6" cy="6" r="4.5" fill="var(--color-warning)" /></svg>partly in code</li>
      <li className="inline-flex items-center gap-1.5"><svg width="12" height="12"><circle cx="6" cy="6" r="4.5" fill="var(--color-card)" stroke="var(--color-muted-foreground)" /></svg>not found in code (dashed outline)</li>
      <li className="inline-flex items-center gap-1.5"><svg width="30" height="10"><path d="M0 5H30" stroke="var(--color-muted-foreground)" strokeDasharray="5 4" /></svg>exception path</li>
    </ul>
  );
}
