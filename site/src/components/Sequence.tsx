// A call sequence between lanes (client, server, ...). Messages are drawn top to bottom, solid for a request and dashed
// for a reply; a `hot` message is the one the page is about. Text is the message as the design note writes it, not a
// wire capture.
export type Msg = { from: number; to: number; text: string; reply?: boolean; hot?: boolean };

export function Sequence({ title, lanes, msgs, width = 440 }: { title: string; lanes: string[]; msgs: Msg[]; width?: number }) {
  const gap = (width - 40) / (lanes.length - 1), x = (i: number) => 20 + i * gap, row = 34, top = 44, H = top + msgs.length * row + 12;
  return (
    <svg className="diagram w-full" viewBox={`0 0 ${width} ${H}`} role="img" aria-label={`${title}: ${msgs.map((m) => `${lanes[m.from]} to ${lanes[m.to]}: ${m.text}`).join('; ')}`}>
      <defs><marker id="sq-a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="currentColor" /></marker></defs>
      {lanes.map((l, i) => (<g key={l}><text x={x(i)} y={16} fontSize={12} fontWeight={700} textAnchor="middle">{l}</text><line x1={x(i)} y1={24} x2={x(i)} y2={H - 6} stroke="var(--color-border)" strokeDasharray="3 3" /></g>))}
      {msgs.map((m, i) => {
        const y = top + i * row + 10, a = x(m.from), b = x(m.to), self = m.from === m.to;
        return (
          <g key={i} style={{ color: m.hot ? 'var(--color-primary)' : 'var(--color-muted-foreground)' }}>
            {self ? <path d={`M${a},${y - 6}h30v14h-30`} fill="none" stroke="currentColor" markerEnd="url(#sq-a)" /> : <line x1={a} y1={y} x2={b + (b > a ? -2 : 2)} y2={y} stroke="currentColor" strokeWidth={m.hot ? 2 : 1.2} strokeDasharray={m.reply ? '5 4' : undefined} markerEnd="url(#sq-a)" />}
            <text x={self ? a + 36 : (a + b) / 2} y={y - 6} fontSize={11} textAnchor={self ? 'start' : 'middle'} fill="var(--color-foreground)" fontWeight={m.hot ? 700 : 400}>{m.text}</text>
          </g>
        );
      })}
    </svg>
  );
}
