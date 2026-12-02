// A radar chart that draws only what it is given and prints the numbers beside it, because a radar alone is hard to
// read exactly. Axes are the groups, each series a share between 0 and 1. A polygon is closed with straight lines
// (no smoothing, which would invent values between axes). The same numbers are in the table under the chart.
export type RadarSeries = { name: string; color: string; values: number[]; dash?: string };

export function Radar({ axes, series, size = 380 }: { axes: string[]; series: RadarSeries[]; size?: number }) {
  const c = size / 2, R = size / 2 - 64, n = axes.length;
  const pt = (i: number, v: number) => { const a = -Math.PI / 2 + (2 * Math.PI * i) / n; return [c + Math.cos(a) * R * v, c + Math.sin(a) * R * v] as const; };
  const ring = (v: number) => axes.map((_, i) => pt(i, v).join(',')).join(' ');
  return (
    <svg className="diagram mx-auto max-w-[460px]" viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`Radar chart of ${series.map((s) => s.name).join(', ')} across ${axes.join(', ')}`}>
      {[0.25, 0.5, 0.75, 1].map((v) => <polygon key={v} points={ring(v)} fill="none" stroke="var(--color-border)" strokeWidth={1} />)}
      {[0.5, 1].map((v) => <text key={v} className="muted" x={c + 4} y={c - R * v - 2} fontSize={9}>{Math.round(v * 100)}%</text>)}
      {axes.map((a, i) => { const [x, y] = pt(i, 1); const [lx, ly] = pt(i, 1.16); return (
        <g key={a}><line x1={c} y1={c} x2={x} y2={y} stroke="var(--color-border)" /><text x={lx} y={ly + 4} fontSize={12} fontWeight={600} textAnchor={Math.abs(lx - c) < 8 ? 'middle' : lx > c ? 'start' : 'end'}>{a}</text></g>
      ); })}
      {series.map((s) => (
        <g key={s.name}>
          <polygon points={s.values.map((v, i) => pt(i, v).join(',')).join(' ')} fill={s.color} fillOpacity={0.12} stroke={s.color} strokeWidth={2} strokeDasharray={s.dash} />
          {s.values.map((v, i) => { const [x, y] = pt(i, v); return <circle key={i} cx={x} cy={y} r={3} fill={s.color} />; })}
        </g>
      ))}
    </svg>
  );
}
