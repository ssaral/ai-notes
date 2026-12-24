// Site search: the index is built from the graph at build time
// (src/pages/search-index.json.ts) and scored in the browser. No server, no
// third-party service; the same scoring runs anywhere the static files do.

export type SearchItem = {
  /** concept, track, capstone or reality check */
  kind: 'concept' | 'track' | 'capstone' | 'check';
  id: string;
  title: string;
  summary: string;
  url: string;
  /** Region id for concepts; colours the result. */
  region?: string;
  /** What to show on the right: the region's short name or the kind. */
  label: string;
  aliases?: string[];
};

export const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9µμ+]+/g, ' ')
    .trim();

// Question words and articles are skipped, so 'why adamw' finds AdamW.
const STOP = new Set(['why', 'what', 'how', 'when', 'is', 'are', 'does', 'do', 'the', 'a', 'an', 'of', 'in', 'to', 'and', 'for', 'vs', 'versus', 'instead']);

const KIND_BONUS: Record<SearchItem['kind'], number> = { concept: 3, track: 2, capstone: 1, check: 1 };

/**
 * Score one item against a query: every query word (question words aside)
 * must appear somewhere (title, an alias or the summary); a query of three or
 * more words may miss one, at a cost. Matches at the start of the title or of a
 * title word count most, then alias matches, then plain substrings, then the
 * summary.
 */
export function score(item: SearchItem, query: string): number {
  const q = normalize(query);
  if (!q) return 0;
  const all = q.split(' ');
  const kept = all.filter((w) => !STOP.has(w));
  const words = kept.length ? kept : all;
  const title = normalize(item.title).replace(/^(the|a|an) /, '');
  const titleWords = title.split(' ');
  const aliases = (item.aliases ?? []).map(normalize);
  const summary = normalize(item.summary);
  let total = 0;
  if (title === q || aliases.includes(q)) total += 120;
  else if (title.startsWith(q)) total += 80;
  else if (aliases.some((a) => a.startsWith(q))) total += 70;
  else if (words.length > 1 && title.includes(q)) total += 60;
  // Long queries may miss one word (at a cost), so phrasing matters less.
  let misses = 0;
  const allowed = words.length >= 3 ? 1 : 0;
  for (const w of words) {
    let best = 0;
    if (titleWords.some((t) => t === w)) best = 30;
    else if (titleWords.some((t) => t.startsWith(w))) best = 24;
    else if (aliases.some((a) => a.split(' ').some((t) => t.startsWith(w)))) best = 20;
    else if (title.includes(w)) best = 12;
    else if (summary.split(' ').some((t) => t.startsWith(w))) best = 6;
    else if (summary.includes(w)) best = 3;
    if (best === 0) {
      if (++misses > allowed) return 0;
      total -= 10;
    }
    total += best;
  }
  return total + KIND_BONUS[item.kind];
}

export function search(items: SearchItem[], query: string, limit = 8): SearchItem[] {
  return items
    .map((item) => ({ item, s: score(item, query) }))
    .filter((r) => r.s > 0)
    .sort((a, b) => b.s - a.s || a.item.title.length - b.item.title.length)
    .slice(0, limit)
    .map((r) => r.item);
}
