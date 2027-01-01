// Compiles content/ into one graph: nodes, typed edges, threads, tracks.
// Writes src/generated/graph.json (read by pages at build time) and
// public/graph.json (fetched by the map in the browser). Both are generated:
// never edit them by hand.
import fs from 'node:fs';
import path from 'node:path';
import Graph from 'graphology';
import forceAtlas2 from 'graphology-layout-forceatlas2';
import noverlap from 'graphology-layout-noverlap';
import { loadContent, ROOT } from './lib/content.mjs';
import { regionOrders } from './lib/region-order.mjs';


const asList = (value) => (value == null ? [] : Array.isArray(value) ? value : [value]);

// The map is laid out region by region: each region's concepts are arranged
// by a force layout over the links inside that region, scaled to a disc whose
// size follows the number of concepts, and the discs are placed in reading
// order (four per row, region 0 at the top left). Everything is
// deterministic, so the map looks the same on every build.
const COLUMNS = 4;
const SPACING = 14; // disc radius per sqrt(concept count)
const GAP = 90; // space between discs

function hash(text) {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.codePointAt(0), 16777619);
  return (h >>> 0) / 4294967295;
}

function layoutRegion(ids, content) {
  const g = new Graph({ multi: false, type: 'undirected' });
  ids.forEach((id) => {
    const angle = hash(id) * Math.PI * 2;
    g.addNode(id, { x: Math.cos(angle) * 10, y: Math.sin(angle) * 10, size: 1 });
  });
  const link = (a, b, weight) => {
    if (a === b || !g.hasNode(a) || !g.hasNode(b)) return;
    if (g.hasEdge(a, b)) g.updateEdgeAttribute(a, b, 'weight', (w) => w + weight);
    else g.addEdge(a, b, { weight });
  };
  for (const c of content.concepts) {
    if (!g.hasNode(c.id)) continue;
    for (const r of asList(c.requires)) link(c.id, r, 1);
    for (const f of asList(c.fixes)) link(c.id, f.node, 0.6);
    for (const k of ['same_idea_as', 'generalizes', 'alternative_to']) for (const r of asList(c[k])) link(c.id, r, 0.4);
  }
  if (ids.length > 1) {
    forceAtlas2.assign(g, {
      iterations: 400,
      getEdgeWeight: 'weight',
      settings: { ...forceAtlas2.inferSettings(g), gravity: 1.5, scalingRatio: 4, strongGravityMode: true },
    });
  }
  // Centre the region and scale it to its disc.
  let cx = 0;
  let cy = 0;
  g.forEachNode((_, a) => { cx += a.x; cy += a.y; });
  cx /= ids.length;
  cy /= ids.length;
  let far = 0;
  g.forEachNode((_, a) => { far = Math.max(far, Math.hypot(a.x - cx, a.y - cy)); });
  const radius = SPACING * Math.sqrt(ids.length);
  const scale = far > 0 ? radius / far : 1;
  g.forEachNode((id, a) => g.mergeNodeAttributes(id, { x: (a.x - cx) * scale, y: (a.y - cy) * scale, size: 3.2 }));
  noverlap.assign(g, { maxIterations: 150, settings: { margin: 2.5, ratio: 1 } });
  const out = new Map();
  g.forEachNode((id, a) => out.set(id, { x: a.x, y: a.y }));
  return { positions: out, radius };
}

export function layoutPositions(content) {
  const regions = content.regions.map((r) => {
    const ids = content.concepts.filter((c) => c.region === r.id).map((c) => c.id).sort();
    return { id: r.id, ids, ...(ids.length ? layoutRegion(ids, content) : { positions: new Map(), radius: SPACING }) };
  });
  const cell = 2 * Math.max(...regions.map((r) => r.radius)) + GAP;
  const positions = new Map();
  const regionLayout = [];
  const round = (v) => Math.round(v * 100) / 100;
  regions.forEach((r, i) => {
    const ox = (i % COLUMNS) * cell;
    const oy = Math.floor(i / COLUMNS) * cell;
    for (const [id, p] of r.positions) positions.set(id, { x: round(ox + p.x), y: round(oy + p.y) });
    regionLayout.push({ id: r.id, x: round(ox), y: round(oy), r: round(r.radius) });
  });
  return { positions, regionLayout };
}

export function buildGraph(content, { layout = true } = {}) {
  const { positions, regionLayout } = layout ? layoutPositions(content) : { positions: new Map(), regionLayout: [] };
  const nodes = content.concepts.map((c) => ({
    id: c.id,
    title: c.title,
    summary: c.summary,
    region: c.region,
    status: c.status,
    aliases: asList(c.aliases),
    sources: asList(c.sources),
    last_reviewed: c.last_reviewed ?? null,
    ...(positions.get(c.id) ?? {}),
  }));

  // Every edge reads "from <type> to": from requires to, from fixes a problem
  // in to, from generalizes to, and so on. `from` is always the page that
  // declares the edge in its frontmatter.
  const edges = [];
  for (const c of content.concepts) {
    for (const to of asList(c.requires)) edges.push({ from: c.id, to, type: 'requires' });
    for (const fix of asList(c.fixes)) edges.push({ from: c.id, to: fix.node, type: 'fixes', problem: fix.problem });
    for (const to of asList(c.same_idea_as)) edges.push({ from: c.id, to, type: 'same_idea_as' });
    for (const to of asList(c.generalizes)) edges.push({ from: c.id, to, type: 'generalizes' });
    for (const to of asList(c.alternative_to)) edges.push({ from: c.id, to, type: 'alternative_to' });
    for (const to of asList(c.tension)) edges.push({ from: c.id, to, type: 'tension' });
  }

  const threads = content.threads.map((t) => ({
    id: t.id,
    title: t.title,
    summary: t.summary,
    status: t.status,
    members: content.concepts.filter((c) => asList(c.threads).includes(t.id)).map((c) => c.id),
  }));

  const tracks = content.tracks.map((t) => ({
    id: t.id,
    title: t.title,
    goal: t.goal,
    status: t.status ?? 'stub',
    entry: asList(t.entry),
    concepts: asList(t.concepts),
  }));

  const realityChecks = content.realityChecks.map((rc) => ({
    id: rc.id,
    title: rc.title,
    summary: rc.summary,
    claim: rc.claim,
    confidence: rc.confidence,
    status: rc.status,
    sources: asList(rc.sources),
  }));

  // Capstones list the concepts they link, in order of first mention, resolved from aliases.
  const aliasTarget = new Map();
  for (const c of content.concepts) for (const name of [c.id, ...asList(c.aliases)]) aliasTarget.set(name, c.id);
  const capstones = (content.capstones ?? []).map((cap) => {
    const concepts = [];
    for (const m of (cap._body ?? '').matchAll(/<C\s+id="([^"]+)"/g)) {
      const id = aliasTarget.get(m[1]);
      if (id && !concepts.includes(id)) concepts.push(id);
    }
    return { id: cap.id, title: cap.title, summary: cap.summary, status: cap.status, track: cap.track ?? null, concepts };
  });

  // Each region's concepts in reading order (scripts/lib/region-order.mjs).
  const regionOrder = regionOrders({ nodes, edges, tracks, regions: content.regions });

  return {
    version: 1,
    regions: content.regions,
    regionLayout,
    regionOrder,
    notation: content.notation,
    sources: content.sources,
    nodes,
    edges,
    threads,
    tracks,
    realityChecks,
    capstones,
  };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);
if (isMain) {
  const graph = buildGraph(loadContent());
  const json = `${JSON.stringify(graph, null, 2)}\n`;
  for (const out of ['src/generated/graph.json', 'public/graph.json']) {
    const file = path.join(ROOT, out);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, json);
  }
  console.log(`✓ Graph built: ${graph.nodes.length} concepts, ${graph.edges.length} edges.`);
}
