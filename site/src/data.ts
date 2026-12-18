import raw from './generated/design.json';

// The site reads one generated file (tools/build-data.mjs) and nothing else, so it can only show what the records hold.
export type Rec = Record<string, any>;
export const D = raw as unknown as {
  design: Rec; generated: Rec; pages: Record<string, string>; findings: Rec[]; scenarios: Rec[]; sources: Rec[]; evaluations: Rec[]; hypotheses: Rec[];
  decisions: Rec[]; features: Rec[]; components: Rec[]; requirements: Rec[]; risks: Rec[]; edges: Rec[]; harnesses: Rec[]; loop: Rec; glossary: { source: string; commit: string; terms: Record<string, { label: string; definition: string; near_miss: string; status: string; anchor: string }> }; titles: Record<string, string>; usedBy: Record<string, string[]>;
};
export const byId = <T extends Rec>(list: T[], id?: string) => list.find((r) => r.id === id);
export const feature = (id: string) => byId(D.features, id);
export const decision = (id: string) => byId(D.decisions, id);

export const IMPL = ['not-started', 'prototype', 'partial', 'implemented', 'deployed'] as const;
export const implTone = (s: string) => ({ 'not-started': 'neutral', prototype: 'warning', partial: 'warning', implemented: 'success', deployed: 'success' } as const)[s as 'deployed'] ?? 'neutral';
export const designTone = (s: string) => ({ proposed: 'info', accepted: 'success', superseded: 'neutral', rejected: 'danger' } as const)[s as 'proposed'] ?? 'neutral';
export const evidenceTone = (s: string) => ({ untested: 'neutral', exploratory: 'info', controlled: 'success', 'independently-reproduced': 'success' } as const)[s as 'untested'] ?? 'neutral';
export const label = (s: string) => s.replace(/-/g, ' ');
