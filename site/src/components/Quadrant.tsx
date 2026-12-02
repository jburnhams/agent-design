import { useMemo, useState } from 'react';
import { D } from '../data';

// The survey of harnesses, drawn the way analyst quadrants are: two axes, each harness a mark, our target a ring.
// Placement is ordinal (three steps per axis) because it is the author's reading of the archetype note, not a
// measurement; positions inside a cell are spread only to keep names legible and mean nothing.
export const ATTENDANCE = ['interactive', 'mixed', 'unattended'] as const;
export const RICHNESS = ['minimal', 'moderate', 'maximal'] as const;
export const AIM = { attendance: 'unattended', richness: 'maximal' } as const;

export function Quadrant({ selected, onSelect }: { selected?: string; onSelect: (id: string) => void }) {
  const W = 920, H = 560, L = 70, T = 24, cw = (W - L - 12) / 3, ch = (H - T - 48) / 3;
  const [hover, setHover] = useState<string>();
  const cells = useMemo(() => {
    const m: Record<string, any[]> = {};
    for (const h of D.harnesses) (m[`${h.attendance}|${h.richness}`] ??= []).push(h);
    return m;
  }, []);
  return (
    <div className="overflow-x-auto rounded-surface border border-border bg-card">
      <svg className="diagram min-w-[780px]" viewBox={`0 0 ${W} ${H}`} role="group" aria-label="Harnesses by attendance and harness richness">
        {ATTENDANCE.map((m, i) => RICHNESS.map((s, j) => {
          const x = L + i * cw, y = T + (2 - j) * ch;
          const aim = m === AIM.attendance && s === AIM.richness;
          const items = cells[`${m}|${s}`] ?? [];
          return (
            <g key={m + s}>
              <rect x={x} y={y} width={cw} height={ch} fill={aim ? 'var(--color-primary)' : 'var(--color-muted)'} fillOpacity={aim ? 0.1 : 0.35} stroke="var(--color-border)" />
              <text className="muted" x={x + cw - 8} y={y + 16} fontSize={11} textAnchor="end">{items.length}</text>
              {items.map((h, k) => {
                const cols = items.some((i) => i.name.length > 19) ? 1 : 2, px = x + 14 + (k % cols) * (cw / cols - 4), py = y + 36 + Math.floor(k / cols) * 22;
                const on = selected === h.id;
                return (
                  <g key={h.id} role="button" tabIndex={0} aria-pressed={on} aria-label={`${h.name}: ${h.attendance}, ${h.richness} harness`} className="node" onClick={() => onSelect(h.id)}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(h.id); } }} onMouseEnter={() => setHover(h.id)} onMouseLeave={() => setHover(undefined)}>
                    <circle cx={px} cy={py - 4} r={on || hover === h.id ? 6 : 4.5} fill={on ? 'var(--color-primary)' : 'var(--color-muted-foreground)'} />
                    <text x={px + 10} y={py} fontSize={12} fontWeight={on ? 700 : 400}>{h.name}</text>
                  </g>
                );
              })}
              {aim && (<g><rect x={x + 6} y={y + ch - 30} width={cw - 12} height={24} rx={12} fill="none" stroke="var(--color-primary)" strokeWidth={2} strokeDasharray="6 4" /><text x={x + cw / 2} y={y + ch - 14} fontSize={12} fontWeight={700} textAnchor="middle" fill="var(--color-primary)">Keel aims here</text></g>)}
            </g>
          );
        }))}
        {ATTENDANCE.map((m, i) => <text key={m} className="muted" x={L + i * cw + cw / 2} y={H - 28} fontSize={12} textAnchor="middle">{m}</text>)}
        <text className="muted" x={L + (3 * cw) / 2} y={H - 8} fontSize={11} fontWeight={700} textAnchor="middle" letterSpacing="0.06em">ATTENDANCE: who is watching while it runs</text>
        <text className="muted" transform={`translate(14,${T + (3 * ch) / 2}) rotate(-90)`} fontSize={11} fontWeight={700} textAnchor="middle" letterSpacing="0.06em">HARNESS RICHNESS: how much it does around the model</text>
        {RICHNESS.map((s, j) => <text key={s} className="muted" x={L - 8} y={T + (2 - j) * ch + ch / 2} fontSize={12} textAnchor="end">{s}</text>)}
      </svg>
    </div>
  );
}
