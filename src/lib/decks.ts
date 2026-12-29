// Flashcard decks for Anki, built at build time from the pages' Check
// yourself questions and from the reality checks. See src/lib/readertools.mjs
// for the file format, and src/pages/flashcards/ for the downloads.
import { getCollection } from 'astro:content';
import { graph, nodeById, href } from './graph';
import { checkQuestions, ankiHtml, ankiDeck } from './readertools.mjs';

export type Card = { front: string; back: string; tags: string[]; guid: string; page: string };
export type DeckDef = { path: string; title: string; deck: string; pages: Set<string> | null; checks: boolean };

const DECK_ROOT = 'AI field notes';
const tag = (s: string) => s.replace(/[^A-Za-z0-9_-]+/g, '-');
const titleOf = (id: string) => nodeById.get(id)?.title ?? id;
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Every card on the site, concept questions first in graph order, then reality checks. */
export async function allCards(site: URL | undefined): Promise<Card[]> {
  const link = (path: string, title: string) =>
    site ? `<p class="source">From <a href="${new URL(href(path), site).href}">${esc(title)}</a></p>` : `<p class="source">From ${esc(title)}</p>`;
  const concepts = await getCollection('concepts');
  const byId = new Map(concepts.map((e) => [e.id, e]));
  const cards: Card[] = [];
  for (const node of graph.nodes) {
    const entry = byId.get(node.id);
    if (!entry || entry.data.status === 'stub') continue;
    checkQuestions(entry.body ?? '').forEach(({ q, a }, i) => {
      cards.push({
        page: node.id,
        front: `<p class="context">${esc(node.title)}</p>${ankiHtml(q, titleOf)}`,
        back: `${ankiHtml(a, titleOf)}${link(`/concepts/${node.id}/`, node.title)}`,
        tags: [`region::${tag(node.region)}`, `page::${tag(node.id)}`],
        guid: `ai-notes:${node.id}:${i + 1}`,
      });
    });
  }
  type Check = { id: string; title: string; claim: string; summary: string; status: string; confidence?: string };
  for (const rc of graph.realityChecks as Check[]) {
    if (rc.status === 'stub') continue;
    cards.push({
      page: rc.id,
      front: `<p class="context">Reality check: ${esc(rc.title)}</p>The textbook claim: ${ankiHtml(rc.claim, titleOf)} How well does it hold?`,
      back: `${ankiHtml(rc.summary, titleOf)}${rc.confidence ? `<p>Confidence: ${rc.confidence}.</p>` : ''}${link(`/reality-checks/${rc.id}/`, rc.title)}`,
      tags: ['reality-check', `page::${tag(rc.id)}`],
      guid: `ai-notes:rc:${rc.id}`,
    });
  }
  return cards;
}

/** The decks offered for download: everything, one per track, one per region, and the reality checks. */
export function deckDefs(): DeckDef[] {
  type Region = { id: string; title: string; number: number };
  return [
    { path: 'all', title: 'Everything', deck: DECK_ROOT, pages: null, checks: true },
    ...graph.tracks.map((t) => ({ path: `tracks/${t.id}`, title: t.title, deck: `${DECK_ROOT}::Tracks::${t.title}`, pages: new Set(t.concepts), checks: false })),
    ...(graph.regions as Region[]).map((r) => ({
      path: `regions/${r.id}`,
      title: `${r.number} · ${r.title}`,
      deck: `${DECK_ROOT}::Regions::${String(r.number).padStart(2, '0')} ${r.title}`,
      pages: new Set(graph.nodes.filter((n) => n.region === r.id).map((n) => n.id)),
      checks: false,
    })),
    { path: 'reality-checks', title: 'Reality checks', deck: `${DECK_ROOT}::Reality checks`, pages: new Set<string>(), checks: true },
  ];
}

export function deckCards(def: DeckDef, cards: Card[]): Card[] {
  return cards.filter((c) => (c.tags.includes('reality-check') ? def.checks : def.pages === null || def.pages.has(c.page)));
}

export function deckFile(def: DeckDef, cards: Card[]): string {
  return ankiDeck(def.deck, deckCards(def, cards));
}
