// Tokenizers beyond the character-level BPE of src/lib/bpe.ts, all small and
// readable, used by the figures and widgets of the tokenization pages:
//   - UTF-8 inspection (code points and their bytes),
//   - byte-level BPE with GPT-2's pre-splitting pattern (Radford et al., 2019),
//   - WordPiece, trained with the likelihood-style pair score and encoded by
//     greedy longest match (as described in the Hugging Face LLM course),
//   - the unigram model of Kudo (2018): EM training, pruning, Viterbi
//     segmentation and sampling,
//   - two chat templates (ChatML and Llama 3) with the loss mask.
// Bytes are held as one-character strings whose char code is the byte value,
// so tokens can be concatenated and compared as ordinary strings.

// ---------------------------------------------------------------- UTF-8

export interface CharInfo {
  ch: string;
  cp: number;
  bytes: number[];
}

const enc = new TextEncoder();

export function utf8Bytes(text: string): number[] {
  return [...enc.encode(text)];
}

/** Each character (code point) of the text, with its UTF-8 bytes. */
export function charInfo(text: string): CharInfo[] {
  return [...text].map((ch) => ({ ch, cp: ch.codePointAt(0)!, bytes: utf8Bytes(ch) }));
}

/** How many bytes UTF-8 uses for a code point (RFC 3629, section 3). */
export function utf8Length(cp: number): number {
  return cp < 0x80 ? 1 : cp < 0x800 ? 2 : cp < 0x10000 ? 3 : 4;
}

export const hex = (b: number) => b.toString(16).toUpperCase().padStart(2, '0');

// ---------------------------------------------------------------- byte-level BPE

/** GPT-2's pre-splitting pattern (openai/gpt-2, src/encoder.py). */
export const GPT2_SPLIT = /'s|'t|'re|'ve|'m|'ll|'d| ?\p{L}+| ?\p{N}+| ?[^\s\p{L}\p{N}]+|\s+(?!\S)|\s+/gu;

export function preSplit(text: string): string[] {
  return text.match(GPT2_SPLIT) ?? [];
}

const toByteString = (s: string) => String.fromCharCode(...enc.encode(s));

export interface ByteMerge {
  a: string;
  b: string;
  count: number;
}

/**
 * Learn byte-level BPE merges. With `split` on, text is first cut by GPT-2's
 * pattern so merges never cross a word, number or punctuation boundary; with
 * it off, each line is one sequence and merges may cross anything.
 * Ties go to the pair that sorts first, so results are reproducible.
 */
export function trainByteBpe(text: string, numMerges: number, split = true): ByteMerge[] {
  const chunks = split ? preSplit(text) : text.split('\n').filter(Boolean).map((l) => l + '\n');
  const counts = new Map<string, number>();
  for (const c of chunks) {
    const k = toByteString(c);
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  let words = [...counts.entries()].map(([w, c]) => ({ sym: [...w], c }));
  const merges: ByteMerge[] = [];
  for (let m = 0; m < numMerges; m++) {
    const pairs = new Map<string, number>();
    for (const { sym, c } of words) {
      for (let i = 0; i < sym.length - 1; i++) {
        const key = sym[i] + '\u0001' + sym[i + 1];
        pairs.set(key, (pairs.get(key) ?? 0) + c);
      }
    }
    let best = '';
    let bestC = 0;
    for (const [k, c] of pairs) if (c > bestC || (c === bestC && k < best)) { best = k; bestC = c; }
    if (bestC < 2) break;
    const [a, b] = best.split('\u0001');
    merges.push({ a, b, count: bestC });
    words = words.map(({ sym, c }) => {
      if (sym.length < 2) return { sym, c };
      const out: string[] = [];
      for (let i = 0; i < sym.length; i++) {
        if (i < sym.length - 1 && sym[i] === a && sym[i + 1] === b) { out.push(a + b); i++; }
        else out.push(sym[i]);
      }
      return { sym: out, c };
    });
  }
  return merges;
}

/** Encode text with the first `use` merges (all if omitted). Returns byte-string tokens. */
export function encodeByteBpe(text: string, merges: ByteMerge[], use = merges.length, split = true): string[] {
  const rank = new Map<string, number>();
  merges.slice(0, use).forEach((m, i) => rank.set(m.a + '\u0001' + m.b, i));
  const cache = new Map<string, string[]>();
  const chunks = split ? preSplit(text) : text.split(/(?<=\n)/).filter(Boolean);
  const out: string[] = [];
  for (const chunk of chunks) {
    const key = toByteString(chunk);
    let toks = cache.get(key);
    if (!toks) {
      let sym = [...key];
      for (;;) {
        let bi = -1;
        let br = Infinity;
        for (let i = 0; i < sym.length - 1; i++) {
          const r = rank.get(sym[i] + '\u0001' + sym[i + 1]);
          if (r !== undefined && r < br) { br = r; bi = i; }
        }
        if (bi < 0) break;
        sym = [...sym.slice(0, bi), sym[bi] + sym[bi + 1], ...sym.slice(bi + 2)];
      }
      toks = sym;
      cache.set(key, toks);
    }
    out.push(...toks);
  }
  return out;
}

/**
 * Merges as a flat list of token ids, for passing to a widget compactly: ids
 * 0–255 are bytes, id 256 + k is the token made by merge k.
 */
export function packMerges(merges: ByteMerge[]): number[] {
  const id = new Map<string, number>();
  for (let b = 0; b < 256; b++) id.set(String.fromCharCode(b), b);
  const out: number[] = [];
  merges.forEach((m, k) => {
    out.push(id.get(m.a)!, id.get(m.b)!);
    id.set(m.a + m.b, 256 + k);
  });
  return out;
}

export function unpackMerges(flat: number[]): ByteMerge[] {
  const tok: string[] = Array.from({ length: 256 }, (_, b) => String.fromCharCode(b));
  const merges: ByteMerge[] = [];
  for (let i = 0; i < flat.length; i += 2) {
    const a = tok[flat[i]];
    const b = tok[flat[i + 1]];
    merges.push({ a, b, count: 0 });
    tok.push(a + b);
  }
  return merges;
}

/** Show a byte-string token: as text when its bytes are whole UTF-8 characters, else as hex bytes. */
export function showToken(tok: string): string {
  const bytes = Uint8Array.from([...tok].map((c) => c.charCodeAt(0)));
  try {
    const s = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    return s.replace(/ /g, '␣').replace(/\n/g, '↵');
  } catch {
    return [...bytes].map((b) => '<' + hex(b) + '>').join('');
  }
}

// ---------------------------------------------------------------- word counts

/** Lowercased words (runs of letters, apostrophes inside) and their counts. */
export function wordCounts(text: string): Map<string, number> {
  const m = new Map<string, number>();
  for (const w of text.toLowerCase().match(/\p{L}+(?:'\p{L}+)*/gu) ?? []) m.set(w, (m.get(w) ?? 0) + 1);
  return m;
}

// ---------------------------------------------------------------- WordPiece

export interface WordPieceModel {
  vocab: Set<string>;
  merges: { a: string; b: string; score: number }[];
}

/**
 * WordPiece training as the Hugging Face LLM course describes it (Google never
 * published its trainer): start from characters, marking every non-initial one
 * with ##, and repeatedly merge the pair with the highest
 * count(ab) / (count(a) × count(b)). Pairs seen fewer than `minPair` times are skipped.
 */
export function trainWordPiece(counts: Map<string, number>, vocabSize: number, minPair = 2): WordPieceModel {
  let words = [...counts.entries()].map(([w, c]) => ({ sym: [...w].map((ch, i) => (i ? '##' + ch : ch)), c }));
  const vocab = new Set<string>();
  for (const { sym } of words) sym.forEach((s) => vocab.add(s));
  const merges: WordPieceModel['merges'] = [];
  while (vocab.size < vocabSize) {
    const unit = new Map<string, number>();
    const pair = new Map<string, number>();
    for (const { sym, c } of words) {
      sym.forEach((s) => unit.set(s, (unit.get(s) ?? 0) + c));
      for (let i = 0; i < sym.length - 1; i++) {
        const k = sym[i] + '\u0001' + sym[i + 1];
        pair.set(k, (pair.get(k) ?? 0) + c);
      }
    }
    let best = '';
    let bestS = -1;
    for (const [k, c] of pair) {
      if (c < minPair) continue;
      const [a, b] = k.split('\u0001');
      const s = c / (unit.get(a)! * unit.get(b)!);
      if (s > bestS || (s === bestS && k < best)) { best = k; bestS = s; }
    }
    if (bestS < 0) break;
    const [a, b] = best.split('\u0001');
    const merged = a + b.replace(/^##/, '');
    merges.push({ a, b, score: bestS });
    vocab.add(merged);
    words = words.map(({ sym, c }) => {
      const out: string[] = [];
      for (let i = 0; i < sym.length; i++) {
        if (i < sym.length - 1 && sym[i] === a && sym[i + 1] === b) { out.push(merged); i++; }
        else out.push(sym[i]);
      }
      return { sym: out, c };
    });
  }
  return { vocab, merges };
}

/** Greedy longest-match-first encoding of one word; the whole word becomes [UNK] if any part fails. */
export function encodeWordPiece(word: string, vocab: Set<string>): string[] {
  const out: string[] = [];
  const chars = [...word];
  let start = 0;
  while (start < chars.length) {
    let end = chars.length;
    let found = '';
    while (end > start) {
      const piece = (start ? '##' : '') + chars.slice(start, end).join('');
      if (vocab.has(piece)) { found = piece; break; }
      end--;
    }
    if (!found) return ['[UNK]'];
    out.push(found);
    start = end;
  }
  return out;
}

/** Character-level BPE trained on the same word counts, for comparison (merges replayed in order). */
export function trainWordBpe(counts: Map<string, number>, vocabSize: number): { merges: [string, string][]; vocab: Set<string> } {
  let words = [...counts.entries()].map(([w, c]) => ({ sym: [...w].map((ch, i) => (i ? '##' + ch : ch)), c }));
  const vocab = new Set<string>();
  for (const { sym } of words) sym.forEach((s) => vocab.add(s));
  const merges: [string, string][] = [];
  while (vocab.size < vocabSize) {
    const pair = new Map<string, number>();
    for (const { sym, c } of words)
      for (let i = 0; i < sym.length - 1; i++) {
        const k = sym[i] + '\u0001' + sym[i + 1];
        pair.set(k, (pair.get(k) ?? 0) + c);
      }
    let best = '';
    let bestC = 0;
    for (const [k, c] of pair) if (c > bestC || (c === bestC && k < best)) { best = k; bestC = c; }
    if (bestC < 2) break;
    const [a, b] = best.split('\u0001');
    const merged = a + b.replace(/^##/, '');
    merges.push([a, b]);
    vocab.add(merged);
    words = words.map(({ sym, c }) => {
      const out: string[] = [];
      for (let i = 0; i < sym.length; i++) {
        if (i < sym.length - 1 && sym[i] === a && sym[i + 1] === b) { out.push(merged); i++; }
        else out.push(sym[i]);
      }
      return { sym: out, c };
    });
  }
  return { merges, vocab };
}

/** Replay merges on one word; with a vocabulary, pieces outside it (unseen characters) become [UNK]. */
export function encodeWordBpe(word: string, merges: [string, string][], vocab?: Set<string>): string[] {
  const rank = new Map(merges.map(([a, b], i) => [a + '\u0001' + b, i]));
  let sym = [...word].map((ch, i) => (i ? '##' + ch : ch));
  for (;;) {
    let bi = -1;
    let br = Infinity;
    for (let i = 0; i < sym.length - 1; i++) {
      const r = rank.get(sym[i] + '\u0001' + sym[i + 1]);
      if (r !== undefined && r < br) { br = r; bi = i; }
    }
    if (bi < 0) return vocab ? sym.map((s) => (vocab.has(s) ? s : '[UNK]')) : sym;
    sym = [...sym.slice(0, bi), sym[bi] + sym[bi + 1].replace(/^##/, ''), ...sym.slice(bi + 2)];
  }
}

// ---------------------------------------------------------------- unigram

export const WORD_START = '▁';
export type UnigramVocab = Record<string, number>; // token → log probability

function logsumexp(a: number, b: number) {
  if (a === -Infinity) return b;
  if (b === -Infinity) return a;
  const m = Math.max(a, b);
  return m + Math.log(Math.exp(a - m) + Math.exp(b - m));
}

/** Best segmentation of a word under the unigram model (Viterbi), and its log probability. */
export function viterbi(word: string, lp: UnigramVocab, maxLen = 16, exclude?: string): { tokens: string[]; logp: number } {
  const chars = [...word];
  const n = chars.length;
  const best = new Array(n + 1).fill(-Infinity);
  const back = new Array(n + 1).fill(-1);
  best[0] = 0;
  for (let e = 1; e <= n; e++)
    for (let s = Math.max(0, e - maxLen); s < e; s++) {
      const t = chars.slice(s, e).join('');
      const p = t === exclude ? undefined : lp[t];
      if (p === undefined || best[s] === -Infinity) continue;
      if (best[s] + p > best[e]) { best[e] = best[s] + p; back[e] = s; }
    }
  if (best[n] === -Infinity) return { tokens: [], logp: -Infinity };
  const tokens: string[] = [];
  for (let e = n; e > 0; e = back[e]) tokens.unshift(chars.slice(back[e], e).join(''));
  return { tokens, logp: best[n] };
}

/** Every segmentation of a short word into vocabulary tokens, most probable first. */
export function allSegmentations(word: string, lp: UnigramVocab, limit = 400): { tokens: string[]; logp: number }[] {
  const chars = [...word];
  const out: { tokens: string[]; logp: number }[] = [];
  const rec = (s: number, acc: string[], l: number) => {
    if (out.length >= limit) return;
    if (s === chars.length) { out.push({ tokens: [...acc], logp: l }); return; }
    for (let e = s + 1; e <= chars.length; e++) {
      const t = chars.slice(s, e).join('');
      if (lp[t] !== undefined) { acc.push(t); rec(e, acc, l + lp[t]); acc.pop(); }
    }
  };
  rec(0, [], 0);
  return out.sort((a, b) => b.logp - a.logp);
}

/**
 * Sample a segmentation with probability proportional to P(segmentation)^alpha
 * (subword regularization, Kudo 2018): forward pass, then backward sampling.
 * `rand` returns numbers in [0, 1).
 */
export function sampleSegmentation(word: string, lp: UnigramVocab, alpha: number, rand: () => number, maxLen = 16): string[] {
  const chars = [...word];
  const n = chars.length;
  const fwd = new Array(n + 1).fill(-Infinity);
  fwd[0] = 0;
  for (let e = 1; e <= n; e++)
    for (let s = Math.max(0, e - maxLen); s < e; s++) {
      const p = lp[chars.slice(s, e).join('')];
      if (p !== undefined) fwd[e] = logsumexp(fwd[e], fwd[s] + alpha * p);
    }
  const tokens: string[] = [];
  let e = n;
  while (e > 0) {
    const cands: { s: number; w: number }[] = [];
    for (let s = Math.max(0, e - maxLen); s < e; s++) {
      const p = lp[chars.slice(s, e).join('')];
      if (p !== undefined && fwd[s] > -Infinity) cands.push({ s, w: fwd[s] + alpha * p - fwd[e] });
    }
    let u = rand();
    let pick = cands[cands.length - 1];
    for (const c of cands) { u -= Math.exp(c.w); if (u <= 0) { pick = c; break; } }
    tokens.unshift(chars.slice(pick.s, e).join(''));
    e = pick.s;
  }
  return tokens;
}

/** Expected token counts over all segmentations of each word (forward-backward), for EM. */
function expectedCounts(words: [string, number][], lp: UnigramVocab, maxLen: number): { counts: Map<string, number>; loglik: number } {
  const counts = new Map<string, number>();
  let loglik = 0;
  for (const [w, c] of words) {
    const ch = [...w];
    const n = ch.length;
    const a = new Array(n + 1).fill(-Infinity);
    const b = new Array(n + 1).fill(-Infinity);
    a[0] = 0;
    for (let e = 1; e <= n; e++)
      for (let s = Math.max(0, e - maxLen); s < e; s++) {
        const p = lp[ch.slice(s, e).join('')];
        if (p !== undefined) a[e] = logsumexp(a[e], a[s] + p);
      }
    b[n] = 0;
    for (let s = n - 1; s >= 0; s--)
      for (let e = s + 1; e <= Math.min(n, s + maxLen); e++) {
        const p = lp[ch.slice(s, e).join('')];
        if (p !== undefined) b[s] = logsumexp(b[s], p + b[e]);
      }
    const z = a[n];
    if (z === -Infinity) continue;
    loglik += c * z;
    for (let s = 0; s < n; s++)
      for (let e = s + 1; e <= Math.min(n, s + maxLen); e++) {
        const t = ch.slice(s, e).join('');
        const p = lp[t];
        if (p === undefined) continue;
        const post = Math.exp(a[s] + p + b[e] - z);
        if (post > 1e-12) counts.set(t, (counts.get(t) ?? 0) + c * post);
      }
  }
  return { counts, loglik };
}

function normalize(counts: Map<string, number>, keep: Set<string>): UnigramVocab {
  let total = 0;
  for (const t of keep) total += counts.get(t) ?? 0;
  const lp: UnigramVocab = {};
  for (const t of keep) lp[t] = Math.log(Math.max(counts.get(t) ?? 0, 1e-3) / total);
  return lp;
}

/**
 * Train a unigram tokenizer on word counts (each word prefixed with ▁), as in
 * Kudo (2018): seed with frequent substrings, run EM, and repeatedly drop the
 * `shrink` share of tokens whose removal costs the least likelihood, never a
 * single character, until `vocabSize` remain.
 */
export function trainUnigram(counts: Map<string, number>, vocabSize: number, opts: { seedSize?: number; maxLen?: number; shrink?: number } = {}): UnigramVocab {
  const { seedSize = 4000, maxLen = 12, shrink = 0.2 } = opts;
  const words: [string, number][] = [...counts.entries()].map(([w, c]) => [WORD_START + w, c]);
  const chars = new Set<string>();
  const sub = new Map<string, number>();
  for (const [w, c] of words) {
    const ch = [...w];
    ch.forEach((x) => chars.add(x));
    for (let s = 0; s < ch.length; s++)
      for (let e = s + 2; e <= Math.min(ch.length, s + maxLen); e++) {
        const t = ch.slice(s, e).join('');
        sub.set(t, (sub.get(t) ?? 0) + c);
      }
  }
  const seed = [...sub.entries()]
    .filter(([, c]) => c >= 2)
    .sort((x, y) => y[1] * [...y[0]].length - x[1] * [...x[0]].length || (x[0] < y[0] ? -1 : 1))
    .slice(0, seedSize)
    .map(([t]) => t);
  let keep = new Set<string>([...chars, ...seed]);
  let lp = normalize(new Map([...keep].map((t) => [t, sub.get(t) ?? 1])), keep);
  const em = (iters: number) => {
    for (let i = 0; i < iters; i++) lp = normalize(expectedCounts(words, lp, maxLen).counts, keep);
  };
  em(2);
  while (keep.size > vocabSize) {
    // Cost of removing a token: how often the best segmentations use it, times how
    // much less probable its best alternative split is.
    const use = new Map<string, number>();
    for (const [w, c] of words) for (const t of viterbi(w, lp, maxLen).tokens) use.set(t, (use.get(t) ?? 0) + c);
    const cost: [string, number][] = [];
    for (const t of keep) {
      if ([...t].length === 1) continue;
      const alt = viterbi(t, lp, maxLen, t).logp;
      cost.push([t, (use.get(t) ?? 0) * (lp[t] - alt)]);
    }
    cost.sort((x, y) => x[1] - y[1] || (x[0] < y[0] ? -1 : 1));
    const target = Math.max(vocabSize, Math.floor(keep.size * (1 - shrink)));
    const drop = cost.slice(0, keep.size - target).map(([t]) => t);
    if (drop.length === 0) break;
    for (const t of drop) keep.delete(t);
    lp = normalize(new Map(Object.entries(lp).map(([t, l]) => [t, Math.exp(l)])), keep);
    em(2);
  }
  return lp;
}

// ---------------------------------------------------------------- chat templates

export interface Message {
  role: 'system' | 'user' | 'assistant';
  content: string;
}
export interface Segment {
  text: string;
  special: boolean;
  /** Trained on (the loss counts these tokens) in supervised fine-tuning. */
  loss: boolean;
}
export type TemplateName = 'chatml' | 'llama3';

/**
 * Render a conversation. ChatML: <|im_start|>role\n…<|im_end|>\n (as in the
 * Hugging Face chat-templating docs). Llama 3: <|begin_of_text|>, then per
 * message <|start_header_id|>role<|end_header_id|>, a blank line, the text and
 * <|eot_id|> (Meta's Llama 3 prompt format). Only assistant text and the token
 * that ends an assistant turn are marked for the loss.
 */
export function renderChat(messages: Message[], template: TemplateName, addGenerationPrompt: boolean): Segment[] {
  const seg: Segment[] = [];
  const sp = (text: string, loss = false) => seg.push({ text, special: true, loss });
  const tx = (text: string, loss = false) => seg.push({ text, special: false, loss });
  if (template === 'llama3') sp('<|begin_of_text|>');
  for (const m of messages) {
    const a = m.role === 'assistant';
    if (template === 'chatml') {
      sp('<|im_start|>');
      tx(m.role + '\n');
      tx(m.content, a);
      sp('<|im_end|>', a);
      tx('\n');
    } else {
      sp('<|start_header_id|>');
      tx(m.role);
      sp('<|end_header_id|>');
      tx('\n\n');
      tx(m.content, a);
      sp('<|eot_id|>', a);
    }
  }
  if (addGenerationPrompt) {
    if (template === 'chatml') { sp('<|im_start|>'); tx('assistant\n'); }
    else { sp('<|start_header_id|>'); tx('assistant'); sp('<|end_header_id|>'); tx('\n\n'); }
  }
  return seg;
}
