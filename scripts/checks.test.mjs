// Tests for the content rules. Run with `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runChecks, findCycle, conceptLinksOf, CAPSTONE_MIN_CONCEPTS, REQUIRED_SECTIONS } from './lib/checks.mjs';

const base = () => ({
  regions: [{ id: 'optimization' }, { id: 'losses' }],
  sources: [{ id: 'src-a', title: 'A paper', year: 2020 }],
  notation: [],
  threads: [],
  realityChecks: [],
  tracks: [],
  concepts: [
    { id: 'loss', title: 'Loss', summary: 's', region: 'losses', status: 'stub', _file: 'losses/loss.mdx', _stem: 'loss', _folder: 'losses', _body: '' },
    { id: 'gd', title: 'GD', summary: 's', region: 'optimization', status: 'stub', requires: ['loss'], _file: 'optimization/gd.mdx', _stem: 'gd', _folder: 'optimization', _body: '' },
  ],
});

const fullBody = REQUIRED_SECTIONS.map((h) => `## ${h}\n\ntext\n`).join('\n');

test('a clean graph passes', () => {
  const { errors } = runChecks(base());
  assert.deepEqual(errors, []);
});

test('an unknown prerequisite is an error', () => {
  const c = base();
  c.concepts[1].requires = ['nope'];
  assert.match(runChecks(c).errors.join('\n'), /unknown concept "nope"/);
});

test('a cycle in requires is an error', () => {
  const c = base();
  c.concepts[0].requires = ['gd'];
  assert.match(runChecks(c).errors.join('\n'), /cycle/);
});

test('findCycle returns the loop', () => {
  const edges = new Map([['a', ['b']], ['b', ['c']], ['c', ['a']]]);
  assert.deepEqual(findCycle(edges), ['a', 'b', 'c', 'a']);
  assert.equal(findCycle(new Map([['a', ['b']], ['b', []]])), null);
});

test('id must match the file name and folder must match the region', () => {
  const c = base();
  c.concepts[1]._stem = 'gradient-descent';
  c.concepts[1]._folder = 'losses';
  const out = runChecks(c).errors.join('\n');
  assert.match(out, /must match the file name/);
  assert.match(out, /must live in content\/concepts\/optimization/);
});

test('a draft page needs every section, in order, and a source', () => {
  const c = base();
  Object.assign(c.concepts[1], { status: 'draft', last_reviewed: '2026-12-01', _body: '## Why it exists\n\nx\n' });
  const out = runChecks(c, { today: new Date('2026-12-08') }).errors.join('\n');
  assert.match(out, /missing sections/);
  assert.match(out, /at least one source/);

  Object.assign(c.concepts[1], { sources: ['src-a'], _body: fullBody });
  assert.deepEqual(runChecks(c, { today: new Date('2026-12-08') }).errors, []);
});

for (const title of ['What it does at inference', 'What it is used for']) {
  test(`a page may title its fifth section "${title}"`, () => {
    const c = base();
    const body = fullBody.replace('## What it does in training', `## ${title}`);
    Object.assign(c.concepts[1], { status: 'draft', sources: ['src-a'], last_reviewed: '2026-12-01', _body: body });
    assert.deepEqual(runChecks(c, { today: new Date('2026-12-08') }).errors, []);
  });
}

test('a widget in "The equation, decoded" is an error', () => {
  const c = base();
  const body = fullBody.replace('## The equation, decoded', '## The equation, decoded\n\n<WidgetFrame question="q">x</WidgetFrame>');
  Object.assign(c.concepts[1], { status: 'draft', sources: ['src-a'], last_reviewed: '2026-12-01', _body: body });
  assert.match(runChecks(c, { today: new Date('2026-12-08') }).errors.join('\n'), /widget sits in "The equation, decoded"/);
});

test('an overdue frontier page is a warning, not an error', () => {
  const c = base();
  Object.assign(c.concepts[1], { status: 'frontier', sources: ['src-a'], last_reviewed: '2026-01-01', _body: fullBody });
  const { errors, warnings } = runChecks(c, { today: new Date('2026-12-08') });
  assert.deepEqual(errors, []);
  assert.match(warnings.join('\n'), /frontier page last reviewed/);
});

test('a notation symbol defined twice is an error', () => {
  const c = base();
  c.notation = [
    { symbol: 'κ', latex: '\\kappa', meaning: 'condition number' },
    { symbol: 'κ', latex: '\\kappa', meaning: "Cohen's kappa" },
  ];
  assert.match(runChecks(c).errors.join('\n'), /"κ" is defined twice/);
});

test('aliases share the id namespace', () => {
  const c = base();
  c.concepts[1].aliases = ['loss'];
  assert.match(runChecks(c).errors.join('\n'), /already used/);
});

test('a track may not show a concept before its prerequisite', () => {
  const c = base();
  c.tracks = [{ id: 't', title: 'T', goal: 'g', concepts: ['gd', 'loss'], _file: 'tracks/t.yaml', _stem: 't' }];
  assert.match(runChecks(c).errors.join('\n'), /comes before its prerequisite/);
});

// Capstones: a base graph with enough written concepts to link.
const withWritten = (n) => {
  const c = base();
  for (let i = 0; i < n; i++) {
    c.concepts.push({ id: `w${i}`, title: `W${i}`, summary: 's', region: 'losses', status: 'draft', sources: ['src-a'], last_reviewed: '2026-12-01', requires: ['loss'], _file: `losses/w${i}.mdx`, _stem: `w${i}`, _folder: 'losses', _body: fullBody });
  }
  return c;
};
const capstone = (ids, extra = {}) => ({
  id: 'cap', title: 'Cap', summary: 's', status: 'draft', sources: ['src-a'], last_reviewed: '2026-12-01',
  _file: 'capstones/cap.mdx', _stem: 'cap',
  _body: `## One\n\n${ids.map((id) => `<C id="${id}" />`).join(' ')}\n\n## Two\n\nx\n\n## Three\n\nx\n`,
  ...extra,
});

test('conceptLinksOf finds every <C> link', () => {
  assert.deepEqual(conceptLinksOf('a <C id="gd" /> b <C id="loss">text</C>'), ['gd', 'loss']);
});

test('a draft capstone needs enough written concepts', () => {
  const c = withWritten(CAPSTONE_MIN_CONCEPTS);
  const ids = Array.from({ length: CAPSTONE_MIN_CONCEPTS }, (_, i) => `w${i}`);
  c.capstones = [capstone(ids)];
  assert.deepEqual(runChecks(c, { today: new Date('2026-12-08') }).errors, []);

  c.capstones = [capstone([...ids.slice(1), 'gd'])]; // gd is a stub, so one short
  assert.match(runChecks(c, { today: new Date('2026-12-08') }).errors.join('\n'), /needs at least 30/);
});

test('a capstone link to an unknown concept or track is an error', () => {
  const c = withWritten(1);
  c.capstones = [capstone(['nope'], { status: 'stub', track: 'missing' })];
  const out = runChecks(c).errors.join('\n');
  assert.match(out, /links unknown concept "nope"/);
  assert.match(out, /unknown track "missing"/);
});
