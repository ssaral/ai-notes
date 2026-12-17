// Models of inference shared by the decoding and serving figures and widgets:
// sampling transforms, KV-cache sizes, the cost of a decode step, speculative
// decoding, beam search on a toy tree, paged allocation and quantization.

// ---------------------------------------------------------------------------
// Sampling: temperature, top-k and top-p applied to one next-token distribution.

/** An illustrative next-token distribution after "The cat sat on the". */
export const NEXT_TOKENS = [
  { t: 'mat', logit: 4.2 },
  { t: 'floor', logit: 3.6 },
  { t: 'sofa', logit: 3.1 },
  { t: 'bed', logit: 2.6 },
  { t: 'chair', logit: 2.4 },
  { t: 'roof', logit: 1.9 },
  { t: 'table', logit: 1.5 },
  { t: 'keyboard', logit: 1.1 },
  { t: 'moon', logit: 0.2 },
  { t: 'idea', logit: -0.6 },
  { t: 'banana', logit: -1.2 },
  { t: 'seventeen', logit: -2.0 },
];

export function softmaxT(logits: number[], tau: number) {
  if (tau <= 0) {
    const m = Math.max(...logits);
    return logits.map((l) => (l === m ? 1 : 0));
  }
  const m = Math.max(...logits);
  const e = logits.map((l) => Math.exp((l - m) / tau));
  const s = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / s);
}

/** Keep the k most likely tokens and renormalize. */
export function topK(p: number[], k: number) {
  const keep = new Set([...p.keys()].sort((a, b) => p[b] - p[a]).slice(0, k));
  return renorm(p.map((v, i) => (keep.has(i) ? v : 0)));
}

/** Keep the smallest set of most likely tokens whose total is at least pTop, and renormalize. */
export function topP(p: number[], pTop: number) {
  const order = [...p.keys()].sort((a, b) => p[b] - p[a]);
  const keep = new Set<number>();
  let total = 0;
  for (const i of order) {
    keep.add(i);
    total += p[i];
    if (total >= pTop - 1e-12) break;
  }
  return renorm(p.map((v, i) => (keep.has(i) ? v : 0)));
}

const renorm = (p: number[]) => {
  const s = p.reduce((a, b) => a + b, 0);
  return p.map((v) => v / s);
};

export const entropyBits = (p: number[]) => -p.reduce((s, v) => (v > 0 ? s + v * Math.log2(v) : s), 0);

// ---------------------------------------------------------------------------
// KV cache and the cost of a decode step (published Llama 3 shapes).

export interface ModelShape {
  id: string;
  name: string;
  params: number;
  layers: number;
  heads: number;
  kvHeads: number;
  headDim: number;
}

export const MODELS: ModelShape[] = [
  { id: 'l3-8b', name: 'Llama 3 8B', params: 8.0e9, layers: 32, heads: 32, kvHeads: 8, headDim: 128 },
  { id: 'l3-70b', name: 'Llama 3 70B', params: 70e9, layers: 80, heads: 64, kvHeads: 8, headDim: 128 },
  { id: 'l3-405b', name: 'Llama 3 405B', params: 405e9, layers: 126, heads: 128, kvHeads: 8, headDim: 128 },
];

/** Bytes of keys and values stored per token: 2 (K and V) × layers × KV heads × head size × bytes. */
export const kvBytesPerToken = (m: ModelShape, kvHeads = m.kvHeads, bytes = 2) => 2 * m.layers * kvHeads * m.headDim * bytes;

export const H100 = { bw: 3.35e12, flops: 989e12, mem: 80e9 };

/**
 * Lower bound on one forward step's time: the larger of reading every weight
 * (plus the KV cache) from memory and doing the arithmetic.
 */
export function stepTime(m: ModelShape, tokensInStep: number, kvTokens: number, weightBytes = 2, gpus = 1) {
  const bytes = m.params * weightBytes + kvTokens * kvBytesPerToken(m);
  const flops = 2 * m.params * tokensInStep;
  return Math.max(bytes / (H100.bw * gpus), flops / (H100.flops * gpus));
}

// ---------------------------------------------------------------------------
// Speculative decoding (Leviathan et al., 2023).

/** Expected tokens produced per target-model pass, with n draft tokens accepted with rate a each. */
export const specExpectedTokens = (a: number, n: number) => (a >= 1 ? n + 1 : (1 - a ** (n + 1)) / (1 - a));

/** Expected speedup over plain decoding, when one draft pass costs c target passes. */
export const specSpeedup = (a: number, n: number, c: number) => specExpectedTokens(a, n) / (n * c + 1);

// ---------------------------------------------------------------------------
// Beam search on a toy two-step tree: greedy takes the best first token, but
// the most probable two-token sequence starts with the second-best one.

export const TOY_TREE: { first: string; p: number; next: { t: string; p: number }[] }[] = [
  { first: 'nice', p: 0.5, next: [{ t: 'woman', p: 0.4 }, { t: 'house', p: 0.3 }, { t: 'guy', p: 0.3 }] },
  { first: 'dog', p: 0.4, next: [{ t: 'has', p: 0.9 }, { t: 'and', p: 0.05 }, { t: 'runs', p: 0.05 }] },
  { first: 'car', p: 0.1, next: [{ t: 'is', p: 0.6 }, { t: 'drives', p: 0.4 }] },
];

// ---------------------------------------------------------------------------
// Continuous batching: static batches wait for their longest request; an
// iteration-level scheduler refills a slot as soon as a request finishes.

/** 64 output lengths from 20 to 500 tokens, most short and a few long, in a fixed shuffled order (pages reproduce them in Python). */
export function requestLengths(n = 64) {
  return Array.from({ length: n }, (_, i) => Math.floor(20 + 480 * (((i * 37) % 64) / 63) ** 3));
}

export function batchingSteps(lengths: number[], slots: number, continuous: boolean) {
  if (!continuous) {
    let steps = 0;
    for (let i = 0; i < lengths.length; i += slots) steps += Math.max(...lengths.slice(i, i + slots));
    return steps;
  }
  const remaining = new Array(slots).fill(0);
  let next = 0;
  let steps = 0;
  for (let s = 0; s < slots && next < lengths.length; s++) remaining[s] = lengths[next++];
  while (remaining.some((r) => r > 0)) {
    steps++;
    for (let s = 0; s < slots; s++) {
      if (remaining[s] > 0 && --remaining[s] === 0 && next < lengths.length) remaining[s] = lengths[next++];
    }
  }
  return steps;
}

// ---------------------------------------------------------------------------
// Paged KV allocation: reserving the maximum length per request vs blocks of 16.

export function kvUtilization(lengths: number[], maxLen: number, block: number) {
  const used = lengths.reduce((a, b) => a + b, 0);
  const reserved = block ? lengths.reduce((a, l) => a + Math.ceil(l / block) * block, 0) : lengths.length * maxLen;
  return used / reserved;
}

// ---------------------------------------------------------------------------
// Integer quantization with one absmax scale per group of weights.

const frac = (x: number) => x - Math.floor(x);

/** Bell-shaped weights with standard deviation about 0.02, from Box-Muller on two fixed low-discrepancy sequences (reproducible in Python). */
export function bellWeights(n = 4096) {
  return Array.from({ length: n }, (_, i) => {
    const u1 = frac((i + 1) * 0.6180339887498949);
    const u2 = frac((i + 1) * 0.41421356237309515);
    return 0.02 * Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  });
}

/** Relative error of round-to-nearest with one absmax scale per group; an optional outlier at index 100 is left out of the error. */
export function quantError(bits: number, group: number, n = 4096, outlier = 0) {
  const w = bellWeights(n);
  if (outlier) w[100] = outlier;
  const qmax = 2 ** (bits - 1) - 1;
  let err = 0;
  let ref = 0;
  for (let s = 0; s < n; s += group) {
    const block = w.slice(s, s + group);
    const scale = Math.max(...block.map(Math.abs)) / qmax;
    block.forEach((v, i) => {
      if (outlier && s + i === 100) return;
      const q = Math.max(-qmax, Math.min(qmax, Math.round(v / scale))) * scale;
      err += (q - v) ** 2;
      ref += v * v;
    });
  }
  return Math.sqrt(err / ref);
}
