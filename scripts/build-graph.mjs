// Compiles content/ into one graph: nodes, typed edges, threads, tracks.
// Writes src/generated/graph.json (read by pages at build time) and
// public/graph.json (fetched by the map in the browser). Both are generated:
// never edit them by hand.
import fs from 'node:fs';
import path from 'node:path';
import { loadContent, ROOT } from './lib/content.mjs';

const asList = (value) => (value == null ? [] : Array.isArray(value) ? value : [value]);

export function buildGraph(content) {
  const nodes = content.concepts.map((c) => ({
    id: c.id,
    title: c.title,
    summary: c.summary,
    region: c.region,
    status: c.status,
    aliases: asList(c.aliases),
    sources: asList(c.sources),
    last_reviewed: c.last_reviewed ?? null,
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

  return {
    version: 1,
    regions: content.regions,
    sources: content.sources,
    nodes,
    edges,
    threads,
    tracks,
    realityChecks,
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
