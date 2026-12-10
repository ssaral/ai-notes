// Byte pair encoding on characters, as in Sennrich et al. (2016): start from
// single characters, repeatedly merge the most frequent adjacent pair, and
// tokenize new text by replaying the merges in the order they were learned.
// Words are split on whitespace; "▁" marks the start of a word, as in
// SentencePiece, so a token knows whether it begins a word.

export const WORD_START = '▁';

export interface Merge {
  pair: [string, string];
  merged: string;
  count: number;
}

export function wordsOf(text: string): string[] {
  return text
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => WORD_START + w);
}

/** Learn up to `numMerges` merges from a corpus. Ties are broken alphabetically, so results are reproducible. */
export function learnBpe(text: string, numMerges: number): Merge[] {
  const counts = new Map<string, number>();
  for (const w of wordsOf(text)) counts.set(w, (counts.get(w) ?? 0) + 1);
  let words = [...counts.entries()].map(([w, c]) => ({ symbols: [...w], count: c }));
  const merges: Merge[] = [];
  for (let m = 0; m < numMerges; m++) {
    const pairs = new Map<string, number>();
    for (const { symbols, count } of words) {
      for (let i = 0; i < symbols.length - 1; i++) {
        const key = symbols[i] + '\u0000' + symbols[i + 1];
        pairs.set(key, (pairs.get(key) ?? 0) + count);
      }
    }
    if (pairs.size === 0) break;
    let best = '';
    let bestCount = 0;
    for (const [key, c] of pairs) {
      if (c > bestCount || (c === bestCount && key < best)) {
        best = key;
        bestCount = c;
      }
    }
    if (bestCount < 2) break; // merging a pair seen once adds a token used once
    const [a, b] = best.split('\u0000') as [string, string];
    merges.push({ pair: [a, b], merged: a + b, count: bestCount });
    words = words.map(({ symbols, count }) => {
      const out: string[] = [];
      for (let i = 0; i < symbols.length; i++) {
        if (i < symbols.length - 1 && symbols[i] === a && symbols[i + 1] === b) {
          out.push(a + b);
          i++;
        } else out.push(symbols[i]);
      }
      return { symbols: out, count };
    });
  }
  return merges;
}

/** Tokenize one word by applying the learned merges in order of rank. */
export function tokenizeWord(word: string, merges: Merge[]): string[] {
  const rank = new Map(merges.map((m, i) => [m.pair[0] + '\u0000' + m.pair[1], i]));
  let symbols = [...word];
  for (;;) {
    let bestI = -1;
    let bestRank = Infinity;
    for (let i = 0; i < symbols.length - 1; i++) {
      const r = rank.get(symbols[i] + '\u0000' + symbols[i + 1]);
      if (r !== undefined && r < bestRank) {
        bestRank = r;
        bestI = i;
      }
    }
    if (bestI < 0) return symbols;
    symbols = [...symbols.slice(0, bestI), symbols[bestI] + symbols[bestI + 1], ...symbols.slice(bestI + 2)];
  }
}

export function tokenize(text: string, merges: Merge[]): string[] {
  return wordsOf(text).flatMap((w) => tokenizeWord(w, merges));
}

/** The vocabulary after the merges: every starting character plus one token per merge. */
export function vocabulary(text: string, merges: Merge[]): string[] {
  const chars = new Set<string>();
  for (const w of wordsOf(text)) for (const ch of w) chars.add(ch);
  return [...[...chars].sort(), ...merges.map((m) => m.merged)];
}

export const SAMPLE_CORPUS = `the lowest point of the newest road is lower than the widest bridge
the newer roads are wider and lower than the older ones
a low wall stood beside the widest and newest road in town
the slowest walkers took the lower road and the fastest took the newer road
lowering the road made it newer wider and lower`;
