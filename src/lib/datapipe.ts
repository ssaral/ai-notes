// Small, exact versions of the data-pipeline steps on the data pages:
// shingles, Jaccard similarity, MinHash and the LSH banding curve
// (deduplication); temperature sampling over sources (data mixtures); the
// GPT-3 keep probability for a quality score (filtering); the Gopher and C4
// rules (filtering); and the one-dimensional Gaussian version of model
// collapse (synthetic data). A seeded generator keeps every figure
// reproducible.

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function gaussian(rand: () => number): number {
  const u = 1 - rand();
  const v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

// ---------------------------------------------------------------- deduplication

/** Word k-shingles: every run of k consecutive (lowercased) words. */
export function shingles(text: string, k = 3): Set<string> {
  const w = text.toLowerCase().match(/[\p{L}\p{N}']+/gu) ?? [];
  const s = new Set<string>();
  for (let i = 0; i + k <= w.length; i++) s.add(w.slice(i, i + k).join(' '));
  return s;
}

export function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 && b.size === 0) return 1;
  let inter = 0;
  for (const x of a) if (b.has(x)) inter++;
  return inter / (a.size + b.size - inter);
}

/** 32-bit FNV-1a hash of a string, mixed with a seed. */
function hash32(s: string, seed: number): number {
  let h = (0x811c9dc5 ^ seed) >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b) >>> 0;
  h ^= h >>> 13;
  return h >>> 0;
}

/** MinHash signature: for each of `numPerm` hash functions, the smallest hash over the set. */
export function minhash(set: Set<string>, numPerm: number): number[] {
  const sig = new Array(numPerm).fill(Infinity);
  for (const x of set) for (let i = 0; i < numPerm; i++) { const h = hash32(x, i * 0x9e3779b1); if (h < sig[i]) sig[i] = h; }
  return sig;
}

/** Share of signature positions that agree: an unbiased estimate of the Jaccard similarity. */
export function minhashEstimate(a: number[], b: number[]): number {
  let same = 0;
  for (let i = 0; i < a.length; i++) if (a[i] === b[i]) same++;
  return same / a.length;
}

/** Probability that a pair with Jaccard similarity s shares at least one band (b bands of r rows). */
export const lshProb = (s: number, b: number, r: number) => 1 - Math.pow(1 - Math.pow(s, r), b);

/** Where the banding curve is steepest, approximately: (1/b)^(1/r). */
export const lshThreshold = (b: number, r: number) => Math.pow(1 / b, 1 / r);

// ---------------------------------------------------------------- mixtures

/** Temperature sampling: q_i proportional to n_i^alpha (alpha = 1 keeps natural shares; 0 is uniform). */
export function temperatureShares(sizes: number[], alpha: number): number[] {
  const w = sizes.map((n) => Math.pow(n, alpha));
  const z = w.reduce((a, b) => a + b, 0);
  return w.map((x) => x / z);
}

/** GPT-3's training sources (Brown et al., 2020, Table 2.2), training on 300B tokens. */
export const GPT3_SOURCES = [
  { name: 'Common Crawl (filtered)', tokensB: 410, weight: 60, epochs: 0.44 },
  { name: 'WebText2', tokensB: 19, weight: 22, epochs: 2.9 },
  { name: 'Books1', tokensB: 12, weight: 8, epochs: 1.9 },
  { name: 'Books2', tokensB: 55, weight: 8, epochs: 0.43 },
  { name: 'Wikipedia', tokensB: 3, weight: 3, epochs: 3.4 },
];

// ---------------------------------------------------------------- filtering

/**
 * GPT-3 kept a document when np.random.pareto(alpha) > 1 - score (Brown et
 * al., 2020, Appendix A). numpy's pareto is the Lomax distribution, with
 * P(X > x) = (1 + x)^-alpha, so the keep probability is (2 - score)^-alpha.
 */
export const paretoKeep = (score: number, alpha = 9) => Math.pow(2 - score, -alpha);

export interface RuleResult {
  rule: string;
  pass: boolean;
  value: string;
}

const STOP = ['the', 'be', 'to', 'of', 'and', 'that', 'have', 'with'];

/** The Gopher (MassiveWeb) quality rules, Rae et al. (2021), Appendix A.1.1. */
export function gopherRules(doc: string): RuleResult[] {
  const words = doc.split(/\s+/).filter(Boolean);
  const lines = doc.split('\n').filter((l) => l.trim());
  const meanLen = words.reduce((a, w) => a + w.length, 0) / Math.max(words.length, 1);
  const hashes = (doc.match(/#/g) ?? []).length;
  const ellipses = (doc.match(/\.\.\.|…/g) ?? []).length;
  const bullet = lines.filter((l) => /^\s*[•\-*]/.test(l)).length / Math.max(lines.length, 1);
  const ellEnd = lines.filter((l) => /(\.\.\.|…)\s*$/.test(l)).length / Math.max(lines.length, 1);
  const alpha = words.filter((w) => /\p{L}/u.test(w)).length / Math.max(words.length, 1);
  const lower = words.map((w) => w.toLowerCase().replace(/[^\p{L}]/gu, ''));
  const stops = STOP.filter((s) => lower.includes(s)).length;
  return [
    { rule: '50 to 100,000 words', pass: words.length >= 50 && words.length <= 100000, value: `${words.length} words` },
    { rule: 'mean word length 3 to 10', pass: meanLen >= 3 && meanLen <= 10, value: meanLen.toFixed(1) },
    { rule: '# and … at most 0.1 per word', pass: hashes / words.length <= 0.1 && ellipses / words.length <= 0.1, value: `${(hashes / words.length).toFixed(2)}, ${(ellipses / words.length).toFixed(2)}` },
    { rule: '≤ 90% of lines start with a bullet', pass: bullet <= 0.9, value: `${Math.round(100 * bullet)}%` },
    { rule: '≤ 30% of lines end with …', pass: ellEnd <= 0.3, value: `${Math.round(100 * ellEnd)}%` },
    { rule: '≥ 80% of words have a letter', pass: alpha >= 0.8, value: `${Math.round(100 * alpha)}%` },
    { rule: 'at least 2 of 8 stop words', pass: stops >= 2, value: `${stops}` },
  ];
}

// ---------------------------------------------------------------- model collapse

/**
 * Fit a Gaussian (maximum likelihood) to n samples, sample n new points from the
 * fit, and repeat. "replace" trains each generation only on the previous
 * generation's samples; "accumulate" keeps all data so far (Gerstgrasser et
 * al., 2024). Returns the fitted standard deviation per generation.
 */
export function collapseRun(seed: number, n: number, generations: number, mode: 'replace' | 'accumulate'): number[] {
  const rand = mulberry32(seed);
  let pool = Array.from({ length: n }, () => gaussian(rand));
  const sds: number[] = [];
  for (let g = 0; g <= generations; g++) {
    const data = pool;
    const mu = data.reduce((a, b) => a + b, 0) / data.length;
    const sd = Math.sqrt(data.reduce((a, b) => a + (b - mu) ** 2, 0) / data.length);
    sds.push(sd);
    const fresh = Array.from({ length: n }, () => mu + sd * gaussian(rand));
    pool = mode === 'replace' ? fresh : [...pool, ...fresh];
  }
  return sds;
}

/** Mean fitted spread over 50 seeded runs, 20 points per generation, 200 generations. */
export function collapseCurves(runs = 50, n = 20, generations = 200) {
  const avg = (mode: 'replace' | 'accumulate') => {
    const all = Array.from({ length: runs }, (_, i) => collapseRun(i + 1, n, generations, mode));
    return all[0].map((_, g) => all.reduce((a, r) => a + r[g], 0) / runs);
  };
  return { replace: avg('replace'), accumulate: avg('accumulate') };
}
