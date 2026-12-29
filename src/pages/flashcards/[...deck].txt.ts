// One Anki deck per download: /flashcards/all.txt, /flashcards/tracks/<id>.txt,
// /flashcards/regions/<id>.txt and /flashcards/reality-checks.txt.
import type { APIContext } from 'astro';
import { allCards, deckDefs, deckFile, type DeckDef } from '../../lib/decks';

export function getStaticPaths() {
  return deckDefs().map((def) => ({ params: { deck: def.path }, props: { def } }));
}

export async function GET({ props, site }: APIContext) {
  const cards = await allCards(site);
  return new Response(deckFile((props as { def: DeckDef }).def, cards), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
