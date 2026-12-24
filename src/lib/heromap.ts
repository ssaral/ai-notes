// Geometry for the concept map drawn in the home page's opening section. It is
// computed at build time from the same layout as the full map (graph.json's
// node positions), so the picture is there before any JavaScript runs; a small
// script then adds hover cards, links and the rotating track highlight.
import { graph, href } from './graph';
import { regionColor } from './regions';

type Region = { id: string; number: number; title: string; short?: string };
type Layout = { id: string; x: number; y: number; r: number };

export function heroMap(width = 760, height = 640, pad = 30) {
  const nodes = graph.nodes;
  const xs = nodes.map((n) => n.x as number);
  const ys = nodes.map((n) => n.y as number);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const s = Math.min((width - 2 * pad) / (x1 - x0), (height - 2 * pad) / (y1 - y0));
  const ox = (width - (x1 - x0) * s) / 2;
  const oy = (height - (y1 - y0) * s) / 2;
  const X = (x: number) => +(ox + (x - x0) * s).toFixed(1);
  const Y = (y: number) => +(oy + (y - y0) * s).toFixed(1);

  const degree = new Map<string, number>();
  for (const e of graph.edges) {
    degree.set(e.from, (degree.get(e.from) ?? 0) + 1);
    degree.set(e.to, (degree.get(e.to) ?? 0) + 1);
  }
  const pos = new Map(nodes.map((n) => [n.id, { x: X(n.x as number), y: Y(n.y as number) }]));
  const regions = graph.regions as Region[];
  const regionShort = new Map(regions.map((r) => [r.id, r.short ?? r.title]));

  const dots = nodes.map((n) => ({
    id: n.id,
    ...pos.get(n.id)!,
    r: +(2.2 + 1.1 * Math.sqrt(degree.get(n.id) ?? 0)).toFixed(1),
    color: regionColor(n.region),
  }));
  const lines = graph.edges
    .filter((e) => pos.has(e.from) && pos.has(e.to))
    .map((e) => ({ a: e.from, b: e.to, x1: pos.get(e.from)!.x, y1: pos.get(e.from)!.y, x2: pos.get(e.to)!.x, y2: pos.get(e.to)!.y }));
  const labels = ((graph as unknown as { regionLayout: Layout[] }).regionLayout ?? []).map((l) => ({
    id: l.id,
    text: regionShort.get(l.id) ?? l.id,
    x: X(l.x),
    y: +(Y(l.y) - l.r * s - 7).toFixed(1),
  }));

  // Per-concept data for the hover card.
  const title = new Map(nodes.map((n) => [n.id, n.title]));
  const cards: Record<string, { t: string; s: string; r: string; c: string; u: string; b: string[]; f: string[] }> = {};
  for (const n of nodes) {
    const out = graph.edges.filter((e) => e.from === n.id);
    cards[n.id] = {
      t: n.title,
      s: n.summary,
      r: regionShort.get(n.region) ?? n.region,
      c: regionColor(n.region),
      u: href(`/concepts/${n.id}/`),
      b: out.filter((e) => e.type === 'requires').map((e) => title.get(e.to)!).filter(Boolean).slice(0, 2),
      f: out.filter((e) => e.type === 'fixes').map((e) => title.get(e.to)!).filter(Boolean).slice(0, 1),
    };
  }
  const tracks = graph.tracks.map((t) => ({ id: t.id, title: t.title, url: href(`/tracks/${t.id}/`), concepts: t.concepts }));
  return { width, height, dots, lines, labels, cards, tracks };
}
