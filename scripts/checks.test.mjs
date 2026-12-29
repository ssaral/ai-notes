// Tests for the content rules. Run with `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runChecks, findCycle, conceptLinksOf, CAPSTONE_MIN_CONCEPTS, REQUIRED_SECTIONS, RC_SECTIONS } from './lib/checks.mjs';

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
  c.reviews = [{ page: 'gd', kind: 'concept', reviewed: '2026-01-01', reviewer: 'r', verdict: 'pass', _stem: 'gd', _file: 'reviews/gd.md' }];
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

test('a reviewed status needs an independent review record', () => {
  const c = base();
  Object.assign(c.concepts[1], { status: 'stable', sources: ['src-a'], last_reviewed: '2026-12-18', _body: fullBody });
  assert.match(runChecks(c, { today: new Date('2026-12-18') }).errors.join('\n'), /needs an independent review record/);
  c.reviews = [{ page: 'gd', kind: 'concept', reviewed: '2026-12-18', reviewer: 'independent agent', verdict: 'pass after fixes', _stem: 'gd', _file: 'reviews/gd.md' }];
  assert.deepEqual(runChecks(c, { today: new Date('2026-12-18') }).errors, []);
});

const rcBody = (picture) => RC_SECTIONS.map((h) => `## ${h}\n\n${h === 'The resolving picture' ? picture : 'text'}\n`).join('\n');
const rc = (body, status = 'draft') => ({ id: 'rc', title: 'T', summary: 's', claim: 'c', confidence: 'likely', status, sources: ['src-a'], last_reviewed: '2026-12-18', _file: 'reality-checks/rc.mdx', _stem: 'rc', _body: body });

test('a reality check needs its sections in order', () => {
  const c = base();
  c.realityChecks = [rc(rcBody('text'))];
  assert.deepEqual(runChecks(c).errors, []);
  c.realityChecks = [rc(rcBody('text').replace('## Why\n', '## Reasons\n'))];
  assert.match(runChecks(c).errors.join('\n'), /missing sections: Why/);
});

test('a reviewed reality check needs a picture in its resolving picture', () => {
  const c = base();
  c.reviews = [{ page: 'rc', kind: 'reality check', reviewed: '2026-12-18', reviewer: 'r', verdict: 'pass', _stem: 'rc', _file: 'reviews/rc.md' }];
  c.realityChecks = [rc(rcBody('words only'), 'evolving')];
  assert.match(runChecks(c, { today: new Date('2026-12-18') }).errors.join('\n'), /needs a figure or a widget/);
  c.realityChecks = [rc(rcBody('<Figure caption="x">\n</Figure>'), 'evolving')];
  assert.deepEqual(runChecks(c, { today: new Date('2026-12-18') }).errors, []);
});

test('a track may claim a reviewed status only when all its concepts are reviewed', () => {
  const c = base();
  const track = { id: 't', title: 'T', goal: 'g', status: 'evolving', entry: [], concepts: ['loss', 'gd'], _file: 'tracks/t.yaml', _stem: 't' };
  c.tracks = [track];
  assert.match(runChecks(c).errors.join('\n'), /needs every concept reviewed/);
  track.status = 'draft';
  assert.deepEqual(runChecks(c).errors, []);
});

test('a review record must name an existing page and a valid verdict', () => {
  const c = base();
  c.reviews = [{ page: 'nope', kind: 'concept', reviewed: '2026-12-18', reviewer: 'r', verdict: 'fine', _stem: 'nope', _file: 'reviews/nope.md' }];
  const errors = runChecks(c).errors.join('\n');
  assert.match(errors, /no concept with id "nope"/);
  assert.match(errors, /verdict must be one of/);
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

test('notation: a symbol defined in two entries is caught even inside a comma list', async () => {
  const { symbolPieces } = await import('./lib/checks.mjs');
  assert.deepEqual(symbolPieces('Var(·), Cov(·, ·)'), ['Var(·)', 'Cov(·, ·)']);
  const c = base();
  c.notation = [{ symbol: 'G_W, S_L, S_R', latex: 'x', meaning: 'm' }, { symbol: 'Gini(S), S_L', latex: 'x', meaning: 'm' }];
  assert.ok(runChecks(c).errors.some((e) => e.includes('"S_L" is defined twice')));
  c.notation[1].reuses = ['S_L'];
  assert.ok(!runChecks(c).errors.some((e) => e.includes('defined twice')));
});
