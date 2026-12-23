// Loads every canonical record (data/**/*.yaml), the Markdown content with its front matter, and design.yaml.
// One loader for the validator and the site build, so the two can never disagree about what a record is.
import fs from 'node:fs';
import path from 'node:path';
import * as yaml from 'js-yaml';

export const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
export const FOLDERS = {
  evidence: 'source', evaluations: 'evaluation', hypotheses: 'hypothesis', decisions: 'decision',
  implementation: 'feature', components: 'component', requirements: 'requirement', risks: 'risk', landscape: 'harness',
};

const read = (p) => fs.readFileSync(p, 'utf8');
const files = (dir, ext) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith(ext)).sort().map((f) => path.join(dir, f)) : []);

export function splitFrontMatter(text, file) {
  const m = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(text);
  if (!m) return { meta: {}, body: text, file };
  return { meta: yaml.load(m[1]) ?? {}, body: m[2], file };
}

export function load() {
  const records = [];
  for (const [folder, schema] of Object.entries(FOLDERS)) {
    for (const f of files(path.join(ROOT, 'data', folder), '.yaml')) {
      const rec = yaml.load(read(f));
      records.push({ rec, folder, schema: rec?.kind === 'edge-list' ? 'edges' : rec?.kind === 'loop' ? 'loop' : schema, file: path.relative(ROOT, f) });
    }
  }
  const pages = {};
  for (const name of ['overview', 'architecture', 'limitations', 'about']) pages[name] = splitFrontMatter(read(path.join(ROOT, 'content', `${name}.md`)), `content/${name}.md`);
  const findings = files(path.join(ROOT, 'content', 'findings'), '.md').map((f) => splitFrontMatter(read(f), path.relative(ROOT, f)));
  const scenarios = files(path.join(ROOT, 'content', 'scenarios'), '.md').map((f) => splitFrontMatter(read(f), path.relative(ROOT, f)));
  const design = yaml.load(read(path.join(ROOT, 'design.yaml')));
  const spec = fs.readdirSync(path.join(ROOT, 'spec'), { recursive: true }).filter((f) => f.endsWith('.md')).sort()
    .map((f) => ({ body: read(path.join(ROOT, 'spec', f)), file: `spec/${f.split(path.sep).join('/')}` }));
  return { records, pages, findings, scenarios, design, spec };
}
