// Helpers over the compiled graph (src/generated/graph.json, written by
// `npm run graph`). Pages use these to show connections, tracks and threads.
import graph from '../generated/graph.json';

export type Edge = { from: string; to: string; type: string; problem?: string };
export type Node = (typeof graph.nodes)[number];

export { graph };

export const nodeById = new Map(graph.nodes.map((n) => [n.id, n]));
export const regionById = new Map(graph.regions.map((r: { id: string }) => [r.id, r]));
export const sourceById = new Map(graph.sources.map((s: { id: string }) => [s.id, s]));
export const checkById = new Map(graph.realityChecks.map((c) => [c.id, c]));
export const threadById = new Map(graph.threads.map((t) => [t.id, t]));
export type Capstone = { id: string; title: string; summary: string; status: string; track: string | null; concepts: string[] };
export const capstones = (graph as unknown as { capstones: Capstone[] }).capstones;
export const capstoneById = new Map(capstones.map((c) => [c.id, c]));

// A region's concepts in reading order: each after the concepts of the region
// it builds on, then the easier first (scripts/lib/region-order.mjs).
const regionOrder = (graph as unknown as { regionOrder: Record<string, string[]> }).regionOrder;
export function conceptsInRegion(regionId: string): Node[] {
  return (regionOrder[regionId] ?? []).map((id) => nodeById.get(id)!).filter(Boolean);
}

export function href(path: string): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return `${base}${path}`;
}

// Everything linked to one concept, grouped the way a reader asks about it.
export function connectionsOf(id: string) {
  const edges = graph.edges as Edge[];
  const out = (type: string) => edges.filter((e) => e.from === id && e.type === type);
  const inc = (type: string) => edges.filter((e) => e.to === id && e.type === type);
  return {
    requires: out('requires').map((e) => e.to),
    leadsTo: inc('requires').map((e) => e.from),
    fixes: out('fixes').map((e) => ({ id: e.to, problem: e.problem ?? '' })),
    fixedBy: inc('fixes').map((e) => ({ id: e.from, problem: e.problem ?? '' })),
    sameIdea: [...out('same_idea_as').map((e) => e.to), ...inc('same_idea_as').map((e) => e.from)],
    generalizes: out('generalizes').map((e) => e.to),
    specialCaseOf: inc('generalizes').map((e) => e.from),
    alternatives: [...out('alternative_to').map((e) => e.to), ...inc('alternative_to').map((e) => e.from)],
    tension: out('tension').map((e) => e.to),
    threads: graph.threads.filter((t) => t.members.includes(id)).map((t) => t.id),
    tracks: graph.tracks.filter((t) => t.concepts.includes(id)).map((t) => t.id),
    capstones: capstones.filter((c) => c.concepts.includes(id)).map((c) => c.id),
  };
}
