// Copies the definitions of the terms this site uses from the agents glossary (named prompts until 2026-12-03) in jburnhams/taxonomies, at a pinned
// commit, into glossary/agents.json. The site links each term to its entry and shows the definition on hover; it never
// writes its own definition of a word the glossary already defines.
// Usage: node tools/sync-glossary.mjs <commit-sha>      (network; run by hand when the glossary or the term list changes)
import fs from 'node:fs';
const sha = process.argv[2];
if (!/^[0-9a-f]{40}$/.test(sha ?? '')) { console.error('usage: node tools/sync-glossary.mjs <40-hex commit sha>'); process.exit(1); }
const TERMS = ['harness', 'agent', 'run', 'agent-tool', 'tool-surface', 'tool-result', 'mcp', 'mcp-server', 'trigger', 'pipeline', 'approval', 'content-bound-approval', 'authority', 'run-budget', 'completion-gate', 'sub-agent', 'steer', 'compaction', 'truncation', 'suspension', 'resume', 'gate', 'prompt-injection', 'permission-mode', 'system-prompt', 'context-file', 'memory', 'sandbox', 'trace', 'transcript', 'retry', 'escalation'];
const url = `https://raw.githubusercontent.com/jburnhams/taxonomies/${sha}/domains/agents/glossary.md`;
const text = await (await fetch(url)).text();
const slug = (h) => h.toLowerCase().replace(/[^a-z0-9 -]/g, '').trim().replace(/ /g, '-');
const out = {};
for (const block of text.split(/\n(?=### )/)) {
  const m = block.match(/^### (.+?) \(`([a-z0-9-]+)`\)/);
  if (!m || !TERMS.includes(m[2])) continue;
  const field = (name) => block.match(new RegExp(`- \\*\\*${name}\\*\\*: (.+)`))?.[1] ?? '';
  out[m[2]] = { label: m[1], definition: field('Definition'), near_miss: field('Near miss'), status: field('Status'), anchor: slug(`${m[1]} (${m[2]})`) };
}
const missing = TERMS.filter((t) => !out[t]);
if (missing.length) { console.error('not found in glossary:', missing.join(', ')); process.exit(1); }
fs.writeFileSync('glossary/agents.json', JSON.stringify({ source: `https://github.com/jburnhams/taxonomies/blob/${sha}/domains/agents/glossary.md`, commit: sha, domain: 'agents', terms: out }, null, 2) + '\n');
console.log(`wrote glossary/agents.json (${Object.keys(out).length} terms at ${sha.slice(0, 7)})`);
