// Tests for the reading order of each region (scripts/lib/region-order.mjs).
// Run with `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { regionOrders } from './lib/region-order.mjs';

const node = (id, region = 'r') => ({ id, title: id, region });
const req = (from, to) => ({ from, to, type: 'requires' });

test('a concept comes after the concepts of its region that it builds on', () => {
  const g = {
    regions: [{ id: 'r' }],
    nodes: [node('c'), node('a'), node('b')],
    edges: [req('c', 'b'), req('b', 'a')],
    tracks: [],
  };
  assert.deepEqual(regionOrders(g).r, ['a', 'b', 'c']);
});

test('tracks set the order, and a needed concept on no track comes just before its first reader', () => {
  const g = {
    regions: [{ id: 'r' }],
    nodes: [node('x'), node('y'), node('helper'), node('extra')],
    edges: [req('y', 'helper')],
    tracks: [{ id: 't', concepts: ['x', 'y'] }],
  };
  assert.deepEqual(regionOrders(g).r, ['x', 'helper', 'y', 'extra']);
});

test('a track is read after the tracks it lists as entry', () => {
  const g = {
    regions: [{ id: 'r' }],
    nodes: [node('late'), node('early')],
    edges: [],
    tracks: [
      { id: 'second', entry: ['first'], concepts: ['late'] },
      { id: 'first', concepts: ['early'] },
    ],
  };
  assert.deepEqual(regionOrders(g).r, ['early', 'late']);
});

test('concepts on no track come last, the one with fewer prerequisites first', () => {
  const g = {
    regions: [{ id: 'r' }, { id: 'other' }],
    nodes: [node('hard'), node('easy'), node('p1', 'other'), node('p2', 'other')],
    edges: [req('hard', 'p1'), req('p1', 'p2')],
    tracks: [],
  };
  assert.deepEqual(regionOrders(g).r, ['easy', 'hard']);
  assert.deepEqual(regionOrders(g).other, ['p2', 'p1']);
});

test('the built map: every region lists each of its concepts once, after its prerequisites', () => {
  const file = new URL('../src/generated/graph.json', import.meta.url);
  if (!fs.existsSync(file)) return; // built by `npm run graph`
  const g = JSON.parse(fs.readFileSync(file, 'utf8'));
  const region = new Map(g.nodes.map((n) => [n.id, n.region]));
  for (const r of g.regions) {
    const order = g.regionOrder[r.id];
    const members = g.nodes.filter((n) => n.region === r.id).map((n) => n.id);
    assert.deepEqual([...order].sort(), [...members].sort(), `region ${r.id} lists its concepts once each`);
    const at = new Map(order.map((id, i) => [id, i]));
    for (const e of g.edges) {
      if (e.type !== 'requires' || region.get(e.from) !== r.id || region.get(e.to) !== r.id) continue;
      assert.ok(at.get(e.to) < at.get(e.from), `${r.id}: ${e.to} comes before ${e.from}`);
    }
  }
});
