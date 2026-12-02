import { Outlet, createHashRouter } from 'react-router';
import { AppShell, ColorSchemeChoice } from 'strata-react';
import { Architecture } from './pages/Architecture';
import { DecisionPage, Decisions } from './pages/Decisions';
import { EvaluationPage, Evaluations } from './pages/Evaluations';
import { Evidence, SourcePage } from './pages/Evidence';
import { FindingPage, Findings } from './pages/Findings';
import { FeaturePage, Implementation } from './pages/Implementation';
import { Formats } from './pages/Formats';
import { Landscape } from './pages/Landscape';
import { Protocol } from './pages/Protocol';
import { Overview } from './pages/Overview';
import { Requirements } from './pages/Requirements';
import { About } from './pages/About';

const nav = [
  { to: '/', label: 'Overview', end: true }, { to: '/architecture', label: 'Architecture' }, { to: '/landscape', label: 'Landscape' }, { to: '/mcp', label: 'MCP' }, { to: '/tool-results', label: 'Tool results' }, { to: '/decisions', label: 'Decisions' },
  { to: '/evaluations', label: 'Evaluations' }, { to: '/findings', label: 'Findings' }, { to: '/requirements', label: 'Requirements & risks' },
  { to: '/implementation', label: 'Implementation' }, { to: '/evidence', label: 'Evidence' }, { to: '/about', label: 'About' },
];
const Shell = () => (
  <AppShell product="Keel design" nav={nav} navLabel="Sections" topBar={<ColorSchemeChoice compact />}>
    <div className="mx-auto w-full max-w-6xl pb-16"><Outlet /></div>
  </AppShell>
);
// Hash routes: GitHub Pages cannot rewrite unknown paths to the app, so a direct link has to live in the fragment.
export const router = createHashRouter([{ element: <Shell />, children: [
  { path: '/', element: <Overview /> }, { path: '/architecture', element: <Architecture /> }, { path: '/landscape', element: <Landscape /> }, { path: '/mcp', element: <Protocol /> }, { path: '/tool-results', element: <Formats /> },
  { path: '/decisions', element: <Decisions /> }, { path: '/decisions/:id', element: <DecisionPage /> },
  { path: '/evaluations', element: <Evaluations /> }, { path: '/evaluations/:id', element: <EvaluationPage /> },
  { path: '/findings', element: <Findings /> }, { path: '/findings/:id', element: <FindingPage /> },
  { path: '/requirements', element: <Requirements /> },
  { path: '/implementation', element: <Implementation /> }, { path: '/implementation/:id', element: <FeaturePage /> },
  { path: '/evidence', element: <Evidence /> }, { path: '/evidence/:id', element: <SourcePage /> },
  { path: '/about', element: <About /> },
] }]);
