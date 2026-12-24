// The search index, built from the graph at build time and fetched by the
// search palette on first use.
import { graph, capstones, href } from '../lib/graph';
import type { SearchItem } from '../lib/search';

type Region = { id: string; short?: string; title: string };
type Check = { id: string; title: string; claim: string; summary: string; status: string };

export function GET() {
  const regionShort = new Map((graph.regions as Region[]).map((r) => [r.id, r.short ?? r.title]));
  const items: SearchItem[] = [
    ...graph.nodes.map((n) => ({
      kind: 'concept' as const,
      id: n.id,
      title: n.title,
      summary: n.summary,
      url: href(`/concepts/${n.id}/`),
      region: n.region,
      label: regionShort.get(n.region) ?? n.region,
      aliases: (n as { aliases?: string[] }).aliases ?? [],
    })),
    ...graph.tracks.map((t) => ({ kind: 'track' as const, id: t.id, title: t.title, summary: t.goal, url: href(`/tracks/${t.id}/`), label: 'Track' })),
    ...capstones.map((c) => ({ kind: 'capstone' as const, id: c.id, title: c.title, summary: c.summary, url: href(`/capstones/${c.id}/`), label: 'Capstone' })),
    ...(graph.realityChecks as Check[]).map((c) => ({
      kind: 'check' as const,
      id: c.id,
      title: c.title,
      summary: `${c.claim} ${c.summary}`,
      url: href(`/reality-checks/${c.id}/`),
      label: 'Reality check',
    })),
  ];
  return new Response(JSON.stringify(items), { headers: { 'Content-Type': 'application/json' } });
}
