// Small, exact calculations for the figures of the architecture pages:
// ALiBi's per-head slopes and the attention they produce, RoPE wavelengths
// and how context-extension methods rescale each frequency, memory and
// compute against context length, attention masks, a one-dimensional
// state-space recurrence, residual streams with pre- and post-norm, and
// attention entropy with and without query-key normalization. Everything
// is computed at build time from closed forms or a seeded generator.
import { gaussian, mulberry32 } from './datapipe';

/** ALiBi slopes for n heads: the geometric sequence 2^(−8/n), 2^(−16/n), ..., 2^(−8) (Press et al., 2022). */
export const alibiSlopes = (n: number) => Array.from({ length: n }, (_, h) => 2 ** ((-8 * (h + 1)) / n));

/** Softmax over a vector. */
export function softmax(z: number[]): number[] {
  const m = Math.max(...z);
  const e = z.map((v) => Math.exp(v - m));
  const s = e.reduce((a, v) => a + v, 0);
  return e.map((v) => v / s);
}

/** Entropy in nats of a probability vector. */
export const entropy = (p: number[]) => -p.reduce((a, v) => a + (v > 0 ? v * Math.log(v) : 0), 0);

/** RoPE: wavelength in tokens of dimension pair i, 2π·base^(2i/d). */
export const ropeWavelength = (i: number, d: number, base: number) => 2 * Math.PI * base ** ((2 * i) / d);

/**
 * How much each RoPE dimension pair's frequency is divided by when a model
 * trained on context L is stretched by a factor s, under three methods:
 * position interpolation (every pair by s), "NTK-aware" scaling (new base
 * b·s^(d/(d−2)), so the factor grows from 1 for the fastest pair to s for
 * the slowest) and "NTK-by-parts" (interpolate pairs that complete fewer than
 * alpha rotations within L, leave pairs with more than beta rotations alone,
 * blend linearly in between). Formulas as summarized by Peng et al. (2023).
 */
export function extensionFactors(d: number, base: number, L: number, s: number, alpha = 1, beta = 32) {
  const pairs = d / 2;
  return Array.from({ length: pairs }, (_, i) => {
    const lam = ropeWavelength(i, d, base);
    const ntkBase = base * s ** (d / (d - 2));
    const ntk = ropeWavelength(i, d, ntkBase) / lam;
    const r = L / lam; // rotations completed within the training context
    const gamma = r < alpha ? 0 : r > beta ? 1 : (r - alpha) / (beta - alpha);
    const parts = 1 / ((1 - gamma) / s + gamma);
    return { i, wavelength: lam, rotations: r, pi: s, ntk, parts };
  });
}

/** Key-value cache bytes per token for a transformer: 2 (K and V) × layers × KV heads × head dim × bytes. */
export const kvBytesPerToken = (layers: number, kvHeads: number, headDim: number, bytes = 2) => 2 * layers * kvHeads * headDim * bytes;

/**
 * Forward FLOPs per token at context length n for a decoder with nParams
 * weights (2 per weight) plus attention's score and value products,
 * 2 × layers × n × d (Kaplan et al.'s count, averaged over a causal context).
 */
export const flopsPerToken = (nParams: number, layers: number, d: number, n: number) => ({ weights: 2 * nParams, attention: 2 * layers * n * d });

/** A causal attention mask: entry (i, j) is true when query i may attend to key j; window w (Infinity = full). */
export const causalMask = (n: number, w = Infinity) =>
  Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => j <= i && i - j < w));

/**
 * A one-dimensional linear state-space recurrence h_t = a_t h_(t−1) + b x_t,
 * y_t = h_t, driven by inputs x. With a fixed a the memory of an input
 * decays geometrically; a_t can also depend on the input (a selective SSM).
 */
export function ssmRun(x: number[], a: (t: number) => number, b = 1): number[] {
  let h = 0;
  return x.map((v, t) => (h = a(t) * h + b * v));
}

/** Layer normalization of a vector (no learned gain or shift). */
function ln(v: number[]): number[] {
  const m = v.reduce((a, x) => a + x, 0) / v.length;
  const s = Math.sqrt(v.reduce((a, x) => a + (x - m) ** 2, 0) / v.length + 1e-5);
  return v.map((x) => (x - m) / s);
}

/**
 * A stack of residual blocks with random two-layer ReLU branches (He-scaled
 * weights), in post-norm form x ← LN(x + f(x)) or pre-norm form
 * x ← x + f(LN(x)). Returns, for each layer, the size (RMS) of the residual
 * stream after it and the ratio of the branch's output size to the stream's
 * size going in: how much each layer can change the stream.
 */
export function normStack(kind: 'pre' | 'post', depth = 48, width = 64, seed = 3) {
  const r = mulberry32(seed);
  const mat = (m: number, n: number) => Array.from({ length: m }, () => Array.from({ length: n }, () => (gaussian(r) * Math.sqrt(2)) / Math.sqrt(n)));
  const mv = (M: number[][], v: number[]) => M.map((row) => row.reduce((a, w, j) => a + w * v[j], 0));
  const rms = (v: number[]) => Math.sqrt(v.reduce((a, x) => a + x * x, 0) / v.length);
  let x = Array.from({ length: width }, () => gaussian(r));
  const streamRms: number[] = [];
  const updateRatio: number[] = [];
  for (let l = 0; l < depth; l++) {
    const W1 = mat(width, width);
    const W2 = mat(width, width).map((row) => row.map((w) => w / Math.SQRT2));
    const f = (v: number[]) => mv(W2, mv(W1, v).map((z) => Math.max(0, z)));
    const before = rms(x);
    if (kind === 'post') {
      const u = f(x);
      updateRatio.push(rms(u) / before);
      x = ln(x.map((v, i) => v + u[i]));
    } else {
      const u = f(ln(x));
      updateRatio.push(rms(u) / before);
      x = x.map((v, i) => v + u[i]);
    }
    streamRms.push(rms(x));
  }
  return { streamRms, updateRatio };
}

/**
 * Attention entropy (nats) of one query over n keys, d dimensions, entries
 * N(0, 1), when queries and keys have been scaled up by a factor `scale`:
 * plain scaled dot-product attention against QK-norm (both vectors
 * normalized to unit length, then multiplied by a fixed gain g).
 * Averages over `reps` random draws.
 */
export function attentionEntropy(scale: number, n = 128, d = 64, g = 8, reps = 50, seed = 5) {
  const r = mulberry32(seed);
  let plain = 0;
  let normed = 0;
  for (let k = 0; k < reps; k++) {
    const q = Array.from({ length: d }, () => scale * gaussian(r));
    const K = Array.from({ length: n }, () => Array.from({ length: d }, () => scale * gaussian(r)));
    const dot = (a: number[], b: number[]) => a.reduce((s, v, i) => s + v * b[i], 0);
    const norm = (a: number[]) => Math.sqrt(dot(a, a));
    plain += entropy(softmax(K.map((kk) => dot(q, kk) / Math.sqrt(d))));
    normed += entropy(softmax(K.map((kk) => (g * dot(q, kk)) / (norm(q) * norm(kk)))));
  }
  return { plain: plain / reps, normed: normed / reps, uniform: Math.log(n) };
}
