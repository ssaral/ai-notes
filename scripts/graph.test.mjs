// Tests for the graph compiler. Run with `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildGraph } from './build-graph.mjs';
import { loadContent } from './lib/content.mjs';

const content = loadContent();

test('every concept gets a position, and the layout is deterministic', () => {
  const a = buildGraph(content);
  const b = buildGraph(content);
  assert.equal(a.nodes.length, content.concepts.length);
  for (const n of a.nodes) {
    assert.ok(Number.isFinite(n.x) && Number.isFinite(n.y), `${n.id} has no position`);
  }
  assert.deepEqual(
    a.nodes.map((n) => [n.id, n.x, n.y]),
    b.nodes.map((n) => [n.id, n.x, n.y]),
  );
  assert.equal(a.regionLayout.length, content.regions.length);
});

test('edges always start at the page that declares them', () => {
  const { edges } = buildGraph(content, { layout: false });
  const ids = new Set(content.concepts.map((c) => c.id));
  for (const e of edges) assert.ok(ids.has(e.from), `edge from unknown "${e.from}"`);
  const fixes = edges.filter((e) => e.type === 'fixes');
  assert.ok(fixes.every((e) => e.problem), 'every fixes edge carries its problem');
});
