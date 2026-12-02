import { useState } from 'react';
import { Button } from 'strata-react';
import { CitedList } from './CitedList';

// Two run lifecycles drawn from the same notation: the designed one (SRC-KEEL-RUN-LIFECYCLE §10) and the one
// the engine implements (SRC-STRATA-AGENT-CODE, engine.py RunStatus and its transitions). Drawing them together
// is the point: the design page must not read as a description of the running system.
type Kind = 'success' | 'failure' | 'retry' | 'cancel' | 'recovery';
type Node = { id: string; x: number; y: number; note?: string; dashed?: boolean; terminal?: boolean };
type Tr = { from: string; to: string; kind: Kind; guard: string };
const KINDS: { value: 'all' | Kind; label: string }[] = [
  { value: 'all', label: 'All' }, { value: 'success', label: 'Success' }, { value: 'failure', label: 'Failure' },
  { value: 'retry', label: 'Retry' }, { value: 'cancel', label: 'Cancellation' }, { value: 'recovery', label: 'Recovery' },
];
const DESIGN: { nodes: Node[]; tr: Tr[] } = {
  nodes: [
    { id: 'queued', x: 20, y: 70 }, { id: 'provisioning', x: 170, y: 70 }, { id: 'running', x: 340, y: 70 }, { id: 'finalizing', x: 510, y: 70 },
    { id: 'ended', x: 680, y: 70, terminal: true }, { id: 'suspended', x: 340, y: 170, note: 'holds a gate' },
  ],
  tr: [
    { from: 'queued', to: 'provisioning', kind: 'success', guard: 'a concurrency slot is free' },
    { from: 'provisioning', to: 'running', kind: 'success', guard: 'spec resolved for this principal, tool snapshots match, checkout provisioned' },
    { from: 'provisioning', to: 'ended', kind: 'failure', guard: 'refusal code before any model call' },
    { from: 'running', to: 'finalizing', kind: 'success', guard: 'the model makes its terminal call' },
    { from: 'finalizing', to: 'running', kind: 'retry', guard: 'first-done checklist or a completion check fails: back to the model' },
    { from: 'finalizing', to: 'ended', kind: 'success', guard: 'report valid, checks passed, sinks and continuations run' },
    { from: 'running', to: 'finalizing', kind: 'cancel', guard: ':stop injects the final-turn steer; the run still ends through Complete' },
    { from: 'running', to: 'suspended', kind: 'recovery', guard: 'a gate holds: the run itself ends; the record keeps envelope and transcript' },
    { from: 'suspended', to: 'running', kind: 'recovery', guard: 'principal replies: a resume run or an execute continuation' },
  ],
};
const IMPL: { nodes: Node[]; tr: Tr[] } = {
  nodes: [
    { id: 'queued', x: 20, y: 70 }, { id: 'running', x: 230, y: 70 }, { id: 'waiting_llm', x: 230, y: 170, note: 'parked on a provider batch' },
    { id: 'waiting_human', x: 440, y: 170, dashed: true, note: 'declared; no entry found' },
    { id: 'done', x: 470, y: 20, terminal: true }, { id: 'failed', x: 470, y: 70, terminal: true }, { id: 'blocked', x: 470, y: 120, terminal: true }, { id: 'budget_exhausted', x: 650, y: 70, terminal: true },
  ],
  tr: [
    { from: 'queued', to: 'running', kind: 'success', guard: 'the engine takes its first step' },
    { from: 'running', to: 'waiting_llm', kind: 'recovery', guard: 'normal or low priority: the turn is submitted as a strata-models job and the run parks' },
    { from: 'waiting_llm', to: 'running', kind: 'recovery', guard: 'the batch job finished; the worker polls parked runs' },
    { from: 'running', to: 'done', kind: 'success', guard: 'the model ends with an accepted terminal call and the completion checks pass' },
    { from: 'running', to: 'blocked', kind: 'failure', guard: 'the model ends through its ending tool with status blocked' },
    { from: 'running', to: 'failed', kind: 'failure', guard: 'a model-call error, a second context overflow, an ending tool reporting failed, or running out of driver steps' },
    { from: 'running', to: 'budget_exhausted', kind: 'cancel', guard: 'a budget ends the run through the final-turn steer; a context overflow stubs results and retries once first' },
  ],
};
const STROKE: Record<Kind, string> = { success: 'var(--color-primary)', failure: 'var(--color-danger)', retry: 'var(--color-warning)', cancel: 'var(--color-muted-foreground)', recovery: 'var(--color-info)' };
const NW = 120, NH = 44;

function Machine({ m, title, filter }: { m: typeof DESIGN; title: string; filter: string }) {
  const pos = Object.fromEntries(m.nodes.map((n) => [n.id, n]));
  return (
    <svg className="diagram w-full min-w-[760px]" viewBox="0 0 810 240" role="img" aria-label={`${title} state machine; transitions are listed in the table below`}>
      <defs>{(Object.keys(STROKE) as Kind[]).map((k) => (
        <marker key={k} id={`sm-${title.slice(0, 3)}-${k}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill={STROKE[k]} /></marker>
      ))}</defs>
      {m.tr.map((t, i) => {
        const a = pos[t.from], b = pos[t.to];
        const dim = filter !== 'all' && filter !== t.kind;
        const same = a.y === b.y;
        const back = same && b.x < a.x;
        const sx = a.x + NW / 2, sy = a.y + NH / 2, ex = b.x + NW / 2, ey = b.y + NH / 2;
        const lift = same ? (back || t.kind === 'cancel' ? 34 : t.kind === 'failure' ? -34 : 0) : 0;
        const x1 = same ? (b.x > a.x ? a.x + NW : a.x) : sx, y1 = same ? sy : (b.y > a.y ? a.y + NH : a.y);
        const x2 = same ? (b.x > a.x ? b.x : b.x + NW) : ex, y2 = same ? ey : (b.y > a.y ? b.y : b.y + NH);
        const d = same ? `M${x1},${y1 + lift / 3} C${(x1 + x2) / 2},${y1 + lift} ${(x1 + x2) / 2},${y2 + lift} ${x2},${y2 + lift / 3}` : `M${x1 + (t.kind === 'recovery' && !same ? (b.y > a.y ? -14 : 14) : 0)},${y1} L${x2 + (t.kind === 'recovery' && !same ? (b.y > a.y ? -14 : 14) : 0)},${y2}`;
        return <path key={i} d={d} fill="none" stroke={STROKE[t.kind]} strokeWidth={dim ? 1 : 2} opacity={dim ? 0.12 : 0.9} markerEnd={`url(#sm-${title.slice(0, 3)}-${t.kind})`} strokeDasharray={t.kind === 'retry' ? '5 3' : undefined} />;
      })}
      {m.nodes.map((n) => (
        <g key={n.id} transform={`translate(${n.x},${n.y})`}>
          <rect width={NW} height={NH} rx={n.terminal ? 22 : 8} fill="var(--color-card)" stroke="var(--color-border)" strokeWidth={1.5} strokeDasharray={n.dashed ? '5 4' : undefined} />
          <text x={NW / 2} y={n.note ? 19 : 27} textAnchor="middle" fontSize={13} fontWeight={600}>{n.id}</text>
          {n.note && <text className="muted" x={NW / 2} y={34} textAnchor="middle" fontSize={9.5}>{n.note.length > 26 ? n.note.slice(0, 25) + '…' : n.note}</text>}
        </g>
      ))}
    </svg>
  );
}

export function StateMachines() {
  const [filter, setFilter] = useState<'all' | Kind>('all');
  const [which, setWhich] = useState<'design' | 'impl'>('design');
  const m = which === 'design' ? DESIGN : IMPL;
  const rows = m.tr.filter((t) => filter === 'all' || t.kind === filter);
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2" role="group" aria-label="Which lifecycle">
        <Button variant={which === 'design' ? 'default' : 'outline'} onPress={() => setWhich('design')}>Designed lifecycle</Button>
        <Button variant={which === 'impl' ? 'default' : 'outline'} onPress={() => setWhich('impl')}>Implemented in strata-agent</Button>
      </div>
      <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Filter transitions">
        {KINDS.map((k) => <Button key={k.value} size="sm" variant={filter === k.value ? 'secondary' : 'ghost'} onPress={() => setFilter(k.value)}>{k.label}</Button>)}
      </div>
      <div className="overflow-x-auto rounded-surface border border-border bg-card p-2"><Machine m={m} title={which === 'design' ? 'Designed' : 'Implemented'} filter={filter} /></div>
      <div className="mt-3 overflow-x-auto"><table className="w-full border-collapse text-left text-sm">
        <caption className="sr-only">Transitions of the {which === 'design' ? 'designed' : 'implemented'} lifecycle</caption>
        <thead><tr className="text-muted-foreground"><th className="py-1 pr-3 font-medium">From</th><th className="py-1 pr-3 font-medium">To</th><th className="py-1 pr-3 font-medium">Kind</th><th className="py-1 font-medium">Guard</th></tr></thead>
        <tbody>{rows.map((t, i) => (
          <tr key={i} className="border-t border-border"><td className="py-1.5 pr-3 font-mono text-xs">{t.from}</td><td className="py-1.5 pr-3 font-mono text-xs">{t.to}</td><td className="py-1.5 pr-3">{t.kind}</td><td className="py-1.5 text-muted-foreground">{t.guard}</td></tr>
        ))}</tbody>
      </table></div>
      <p className="mt-3 max-w-[68ch] text-sm text-muted-foreground">
        The two differ: the implementation has no provisioning or finalizing state, parks on a batch, and
        declares <code>waiting_human</code> without any code that enters it. Sources: <CitedList ids={which === 'design' ? ['SRC-KEEL-RUN-LIFECYCLE'] : ['SRC-STRATA-AGENT-CODE', 'FEAT-RUN-ENGINE']} />
      </p>
    </div>
  );
}
