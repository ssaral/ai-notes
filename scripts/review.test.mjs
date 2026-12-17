import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reviewQueue, reviewMarkdown } from './lib/review.mjs';

const content = {
  concepts: [
    { id: 'a', title: 'A', status: 'frontier', last_reviewed: '2026-01-01' },
    { id: 'b', title: 'B', status: 'evolving', last_reviewed: '2026-11-01' },
    { id: 'c', title: 'C', status: 'draft', last_reviewed: '2026-12-01' },
    { id: 'd', title: 'D', status: 'stub' },
    { id: 'e', title: 'E', status: 'stable', last_reviewed: '2026-12-01' },
  ],
  realityChecks: [{ id: 'r', title: 'R', status: 'draft', last_reviewed: '2026-11-15' }],
  capstones: [],
};
const today = new Date('2027-04-20T00:00:00Z');

test('pages are sorted overdue, due soon, awaiting review, up to date; stubs are left out', () => {
  const rows = reviewQueue(content, { today });
  assert.deepEqual(rows.map((r) => [r.id, r.state]), [
    ['a', 'overdue'],
    ['b', 'due soon'],
    ['r', 'awaiting first review'],
    ['c', 'awaiting first review'],
    ['e', 'up to date'],
  ]);
  assert.equal(rows[0].due, '2026-04-03');
  assert.equal(rows[1].daysLeft, 13);
});

test('the markdown summary counts each state and links pages to the site', () => {
  const md = reviewMarkdown(reviewQueue(content, { today }), { today, site: 'https://example.org' });
  assert.match(md, /1 overdue, 1 due within 30 days, 2 drafts awaiting their first technical review, 1 up to date/);
  assert.match(md, /\[A\]\(https:\/\/example\.org\/concepts\/a\/\)/);
});
