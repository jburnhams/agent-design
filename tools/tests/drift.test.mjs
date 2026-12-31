import test from 'node:test';
import assert from 'node:assert/strict';
import { currentStamp, designFiles, drift } from '../drift.mjs';

test('a feature stamped against the current design is current; a stale hash is drifted', () => {
  const rec = { id: 'FEAT-X', decisions: ['DEC-KEEL-OBO'], spec: ['spec/keel/endings.md'] };
  assert.deepEqual(designFiles(rec), ['data/decisions/DEC-KEEL-OBO.yaml', 'spec/keel/endings.md']);
  const stamp = currentStamp(rec);
  const mk = (checked_design) => ({ records: [{ schema: 'feature', file: 'x.yaml', rec: { ...rec, checked_design } }] });
  assert.equal(drift(mk(stamp))[0].state, 'current');
  const stale = { ...stamp, 'spec/keel/endings.md': '000000000000' };
  const r = drift(mk(stale))[0];
  assert.equal(r.state, 'drifted');
  assert.deepEqual(r.changed, ['spec/keel/endings.md']);
  assert.equal(drift(mk(undefined))[0].state, 'unstamped');
});

test('a named design file that does not exist is drifted, whatever the stamp says', () => {
  const rec = { id: 'FEAT-W', decisions: [], spec: ['spec/missing.md'], checked_design: {} };
  const r = drift({ records: [{ schema: 'feature', file: 'w.yaml', rec }] })[0];
  assert.equal(r.state, 'drifted');
  assert.deepEqual(r.changed, ['spec/missing.md']);
});

test('a feature stamped against no design file is untracked, not current', () => {
  const rec = { id: 'FEAT-Y', decisions: [], checked_design: {} };
  assert.equal(drift({ records: [{ schema: 'feature', file: 'y.yaml', rec }] })[0].state, 'untracked');
  const named = { id: 'FEAT-Z', decisions: [], spec: ['spec/keel/endings.md'], checked_design: {} };
  assert.equal(drift({ records: [{ schema: 'feature', file: 'z.yaml', rec: named }] })[0].state, 'drifted');
});
