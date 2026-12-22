import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from '../lib.mjs';
import { validate, safetyIssues } from '../validate.mjs';

const fresh = () => structuredClone(load());
const find = (d, id) => d.records.find((r) => r.rec.id === id).rec;

test('the committed records validate', () => assert.deepEqual(validate().errors, []));
test('a dangling decision feature is rejected', () => {
  const d = fresh(); find(d, 'DEC-KEEL-OBO').features.push('FEAT-NOPE');
  assert.ok(validate(d).errors.some((e) => e.includes('FEAT-NOPE')));
});
test('a result without a unit is rejected', () => {
  const d = fresh(); delete find(d, 'EVAL-VEC-V8-V8B').results[0].unit;
  assert.ok(validate(d).errors.some((e) => e.includes('unit')));
});
test('an executed evaluation needs a pinned revision', () => {
  const d = fresh(); find(d, 'EVAL-VEC-V8-V8B').origin.revision = null;
  assert.ok(validate(d).errors.length > 0);
});
test('a decision needs evidence or an honest basis', () => {
  const d = fresh(); delete find(d, 'DEC-KEEL-OBO').basis;
  assert.ok(validate(d).errors.length > 0);
});
test('a hypothesis cannot be confirmed without a controlled evaluation', () => {
  const d = fresh(); find(d, 'HYP-TOOL-BATCHING').status = 'confirmed';
  assert.ok(validate(d).errors.some((e) => e.includes('confirmed')));
});
test('an unresolved citation in prose is rejected', () => {
  const d = fresh(); d.pages.overview.body += ' See [@EVAL-MADE-UP].';
  assert.ok(validate(d).errors.some((e) => e.includes('EVAL-MADE-UP')));
});
test('an unresolved citation in the design text is rejected, and named by its file', () => {
  const d = fresh(); d.spec.find((s) => s.file === 'spec/review.md').body += ' See [@EVAL-MADE-UP].';
  assert.ok(validate(d).errors.some((e) => e.includes('spec/review.md') && e.includes('EVAL-MADE-UP')));
});
test('a private source cannot carry a uri', () => {
  const d = fresh(); find(d, 'SRC-KEEL-SPEC').uri = 'https://example.com/x';
  assert.ok(validate(d).errors.some((e) => e.includes('private source')));
});
test('a not-started feature cannot claim evidence', () => {
  const d = fresh(); find(d, 'FEAT-DELEGATION-OBO').evidence_level = 'exploratory';
  assert.ok(validate(d).errors.some((e) => e.includes('not started')));
});
test('only the listed documentation strings are exempt from the safety scan', () => {
  assert.deepEqual(safetyIssues('spec/artifacts.md', 'mapped `::ffff:10.0.0.1` and span `invoke_agent.internal`'), []);
  assert.ok(safetyIssues('content/x.md', 'host ::ffff:192.168.50.23').includes('private network address'));
  assert.ok(safetyIssues('spec/x.md', 'host ::ffff:10.0.0.2').includes('private network address'));
  assert.ok(safetyIssues('spec/x.md', 'see mcp.warehouse.internal').includes('internal host or local path'));
  assert.ok(safetyIssues('content/x.md', 'TODO later').includes('placeholder text'));
  assert.deepEqual(safetyIssues('spec/x.md', 'a TODO tool'), []);
});

test('a partial or prototype feature must list what is missing', () => {
  for (const status of ['partial', 'prototype']) {
    const d = fresh(); const f = find(d, 'FEAT-RUN-ENGINE'); f.implementation = status; f.missing = [];
    assert.ok(validate(d).errors.some((e) => e.includes('must list what is missing')), status);
  }
});
test('an implemented feature cannot list missing parts', () => {
  const d = fresh(); const f = find(d, 'FEAT-RUN-ENGINE'); f.implementation = 'implemented'; f.missing = ['something'];
  assert.ok(validate(d).errors.some((e) => e.includes('cannot list missing')));
});
test('a proposed design cannot be implemented', () => {
  const d = fresh(); const f = find(d, 'FEAT-FEEDBACK-TOOLS'); f.implementation = 'implemented'; f.missing = [];
  assert.ok(validate(d).errors.some((e) => e.includes('only an accepted design')));
});
