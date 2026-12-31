// Design drift: has the design a feature record was checked against changed since the check?
//
// A feature record says "the code at revision R matches the design". The design moves (decisions are amended, spec sections
// rewritten), and then the record is stale without anyone having touched it. Each checked feature therefore carries
// `checked_design`: a short content hash of every design file it was judged against, namely the decisions it lists and the
// `spec` files it names. A record with no stamp has never been checked this way (drift unknown).
//
//   npm run drift                  list features whose design changed since their stamp, and those with no stamp
//   npm run drift -- --strict      exit 1 if any feature drifted, has no stamp, or names no design file (CI runs this)
//   npm run stamp -- FEAT-X ...    after re-reading the code against the CURRENT design, record that (also sets last_verified)
//   npm run stamp -- --unaffected FEAT-X ...
//                                  the design change does not touch what this feature is judged on: record the new hashes and
//                                  leave last_verified alone, since the code was not read again
//
// Hashes are per file, so a change anywhere in a named spec file flags every feature that names it: a prompt to re-check, not
// proof the code is wrong. Re-check, fix `implementation` and `missing` (a feature can drop from implemented to partial here),
// then stamp.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { load, ROOT } from './lib.mjs';

const hash = (rel) => crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, rel))).digest('hex').slice(0, 12);

/** The design files a feature is judged against, relative to the repository root. */
export function designFiles(rec) {
  return [...rec.decisions.map((d) => `data/decisions/${d}.yaml`), ...(rec.spec ?? [])].sort();
}

export function currentStamp(rec) {
  return Object.fromEntries(designFiles(rec).filter((f) => fs.existsSync(path.join(ROOT, f))).map((f) => [f, hash(f)]));
}

/** For every feature: `unstamped`, `current`, or `drifted` with the files that changed, were added or were removed. */
export function drift(data = load()) {
  const out = [];
  for (const { rec, file } of data.records.filter((r) => r.schema === 'feature')) {
    if (rec.checked_design && !Object.keys(rec.checked_design).length && !designFiles(rec).length) {
      // Stamped, but against nothing: with no decision and no spec file named it can never drift, so it is not tracked.
      out.push({ id: rec.id, file, state: 'untracked', changed: [] });
      continue;
    }
    if (!rec.checked_design) {
      // No stamp: the best available signal is a decision dated after the last check.
      const later = rec.decisions.filter((d) => String(data.records.find((r) => r.rec.id === d)?.rec.date ?? '') > String(rec.last_verified));
      out.push({ id: rec.id, file, state: later.length ? 'drifted' : 'unstamped', changed: later });
      continue;
    }
    const now = currentStamp(rec);
    // A named design file that does not exist (mistyped, renamed or deleted) is a change too: nothing is tracked for it.
    const files = new Set([...designFiles(rec), ...Object.keys(rec.checked_design)]);
    const changed = [...files].filter((f) => now[f] === undefined || now[f] !== rec.checked_design[f]).sort();
    out.push({ id: rec.id, file, state: changed.length ? 'drifted' : 'current', changed });
  }
  return out;
}

function stamp(ids, { reread = true } = {}) {
  const data = load();
  for (const id of ids) {
    const hit = data.records.find((r) => r.schema === 'feature' && r.rec.id === id);
    if (!hit) { console.error(`no feature ${id}`); process.exitCode = 1; continue; }
    const p = path.join(ROOT, hit.file);
    let text = fs.readFileSync(p, 'utf8').replace(/\n+$/, '\n').replace(/^checked_design:(?: \{\})?\n(?:  .*\n)*/m, '');
    const lines = Object.entries(currentStamp(hit.rec)).map(([f, h]) => `  ${f}: ${h}\n`).join('');
    if (!lines) console.warn(`${id} names no decision or spec file, so it cannot drift`);
    const today = new Date().toISOString().slice(0, 10);
    if (reread) text = text.replace(/^last_verified: .*$/m, `last_verified: '${today}'`);
    text += lines ? `checked_design:\n${lines}` : 'checked_design: {}\n';
    fs.writeFileSync(p, text);
    console.log(`stamped ${id}${reread ? '' : ' (unaffected: last_verified kept)'}`);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  if (args[0] === '--stamp') {
    const ids = args.slice(1).filter((x) => x !== '--unaffected');
    stamp(ids, { reread: !args.includes('--unaffected') });
  }
  else {
    const rows = drift();
    const bad = rows.filter((r) => r.state === 'drifted');
    for (const r of rows.filter((x) => x.state !== 'current')) {
      console.log(`${r.state.padEnd(9)} ${r.id}${r.changed.length ? `  (${r.changed.join(', ')})` : ''}`);
    }
    const count = (state) => rows.filter((r) => r.state === state).length;
    console.log(`${count('current')} current, ${bad.length} drifted, ${count('unstamped')} unstamped, ${count('untracked')} untracked`);
    if (args.includes('--strict') && rows.some((r) => r.state !== 'current')) {
      console.error('Re-read each listed feature against the current design, update its record, then `npm run stamp -- FEAT-X`. If the change does not touch what the feature is judged on, `npm run stamp -- --unaffected FEAT-X` records that without claiming a new reading. A feature that names no decision or spec file needs one.');
      process.exit(1);
    }
  }
}
