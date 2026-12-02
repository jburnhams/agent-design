import { DataTable, PageHeader, PropertyList } from 'strata-react';
import { useSearchParams } from 'react-router';
import { Radar } from '../components/Radar';
import { AIM, ATTENDANCE, Quadrant, RICHNESS } from '../components/Quadrant';
import { Chip, Section, Term } from '../components/bits';
import { D } from '../data';

// Share of each component group's features that are designed-and-accepted, in code at all, and have any executed evaluation.
// Computed from the feature records through the components that list them; a feature in no component is not counted.
function coverage() {
  const groups = [...new Set(D.components.map((c) => c.group))];
  return groups.map((g) => {
    const ids = [...new Set(D.components.filter((c) => c.group === g).flatMap((c) => c.features ?? []))];
    const fs = ids.map((i) => D.features.find((f) => f.id === i)).filter(Boolean) as any[];
    const share = (p: (f: any) => boolean) => (fs.length ? fs.filter(p).length / fs.length : 0);
    return { group: g, n: fs.length, accepted: share((f) => f.design_status === 'accepted'), code: share((f) => f.implementation !== 'not-started'), evidence: share((f) => f.evidence_level !== 'untested') };
  });
}

export function Landscape() {
  const [sp, setSp] = useSearchParams();
  const sel = D.harnesses.find((h) => h.id === sp.get('h'));
  const inAim = D.harnesses.filter((h) => h.attendance === AIM.attendance && h.richness === AIM.richness);
  const cov = coverage();
  const src = D.design.research?.counts ?? {};
  return (
    <>
      <PageHeader title="Landscape" scope="Where the surveyed harnesses sit, and where Keel aims" finding={{ text: `${D.harnesses.length} harnesses placed on two axes. ${inAim.length === 0 ? 'None sits in the unattended, maximal-richness cell.' : `${inAim.length} sit where Keel aims.`}` }} />
      <p className="mt-4 max-w-[68ch]">
        The research folder holds {src.harnesses_placed ?? D.harnesses.length} <Term id="harness">harnesses</Term> read as prompts or code, from Claude Code and Codex to SWE-agent and mini-swe-agent. Each is placed by who is watching while it runs (attendance) and how much the harness does around the model (richness). {D.harnesses.filter((h) => h.attendance === 'interactive').length} of {D.harnesses.length} are built for a person at the keyboard; Keel is built for the corner nobody occupies: unattended, with a rich harness.
      </p>
      <Section title="Survey" lead="Select a harness. Placement is the author's reading of the research note on archetypes, in three steps per axis; it is not a measurement.">
        <Quadrant selected={sel?.id} onSelect={(id) => setSp({ h: id }, { replace: true })} />
        <div className="mt-3 rounded-surface border border-border bg-card p-4" aria-live="polite">
          {sel ? (
            <PropertyList items={[{ term: 'Harness', value: sel.name }, { term: 'Attendance', value: sel.attendance }, { term: 'Harness richness', value: sel.richness }, { term: 'Archetype', value: `${sel.archetype}` }, { term: 'Note', value: sel.note || 'None' }, { term: 'Source', value: <Chip id={sel.source} /> }]} />
          ) : <p className="text-muted-foreground">Select a mark to see why it sits there.</p>}
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-sm">
            <caption className="mb-2 text-left text-muted-foreground">The same placement as counts</caption>
            <thead><tr><th className="p-2 text-left font-medium"> </th>{ATTENDANCE.map((m) => <th key={m} className="p-2 text-right font-medium">{m}</th>)}</tr></thead>
            <tbody>{[...RICHNESS].reverse().map((s) => (
              <tr key={s} className="border-t border-border"><th className="p-2 text-left font-medium">{s} richness</th>
                {ATTENDANCE.map((m) => <td key={m} className="p-2 text-right tabular-nums">{D.harnesses.filter((h) => h.attendance === m && h.richness === s).length}</td>)}</tr>
            ))}</tbody>
          </table>
        </div>
        <p className="mt-3 max-w-[68ch] text-muted-foreground">Nearest neighbours to the corner: OpenHands, SWE-agent, PR-Agent and Augment run unattended with a moderate richness; OpenCode and Codex have a headless path but are built around a person at a terminal. Why nobody sits in the corner is not answered by this research.</p>
      </Section>
      <Section title="Where the design stands" lead="Share of the features in each part of the architecture that are accepted in the design, present in code, and covered by at least one executed evaluation. Computed from the feature records; no weights.">
        <div className="grid items-center gap-6 md:grid-cols-[minmax(0,460px)_1fr]">
          <Radar axes={cov.map((c) => c.group)} series={[
            { name: 'accepted in design', color: 'var(--color-primary)', values: cov.map((c) => c.accepted) },
            { name: 'in code', color: 'var(--color-warning)', values: cov.map((c) => c.code), dash: '6 4' },
            { name: 'covered by an evaluation', color: 'var(--color-success)', values: cov.map((c) => c.evidence), dash: '2 3' },
          ]} />
          <DataTable caption="Coverage by component group" rows={cov} rowKey={(r) => r.group} columns={[
            { key: 'g', header: 'Group', cell: (r) => r.group }, { key: 'n', header: 'Features', numeric: true, cell: (r) => r.n },
            { key: 'a', header: 'Accepted', numeric: true, cell: (r) => `${Math.round(r.accepted * 100)}%` },
            { key: 'c', header: 'In code', numeric: true, cell: (r) => `${Math.round(r.code * 100)}%` },
            { key: 'e', header: 'Evaluated', numeric: true, cell: (r) => `${Math.round(r.evidence * 100)}%` },
          ]} />
        </div>
        <p className="mt-3 max-w-[68ch] text-muted-foreground">Read the gap between the polygons: design is ahead of code, and code is ahead of evidence.</p>
      </Section>
    </>
  );
}
