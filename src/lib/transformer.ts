// Small, exact computations for the "Inside the transformer" pages: softmax
// saturation, positional encodings (sinusoids, relative buckets, ALiBi, RoPE),
// normalization, activations, parameter and FLOP counts from published
// configurations, key-value cache sizes and mixture-of-experts routing.
// Shared by the build-time figures and the widgets; nothing here is trained.
import { gaussian, mulberry32 } from './datapipe';

export const softmax = (row: number[]): number[] => {
  const m = Math.max(...row);
  const e = row.map((v) => (v === -Infinity ? 0 : Math.exp(v - m)));
  const z = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / z);
};

const dot = (a: number[], b: number[]) => a.reduce((s, ai, i) => s + ai * b[i], 0);

// ------------------------------------------------------------------ scaling

/** Size of the softmax's Jacobian, ‖diag(p) − p pᵀ‖_F: how strongly the weights respond to the scores. */
export function softmaxGradNorm(p: number[]): number {
  const s2 = p.reduce((a, v) => a + v * v, 0);
  const s3 = p.reduce((a, v) => a + v * v * v, 0);
  return Math.sqrt(Math.max(0, s2 - 2 * s3 + s2 * s2));
}

/**
 * Softmax saturation against head width: for random queries and keys with
 * independent unit-variance entries and T keys, the mean size of the
 * softmax's Jacobian (how much gradient flows back to the scores), with and
 * without dividing the scores by √d_k. Monte Carlo, seeded.
 */
export function saturation(widths: number[], T = 16, trials = 400): { dk: number; unscaled: number; scaled: number }[] {
  return widths.map((dk) => {
    const r = mulberry32(31 + dk);
    let u = 0;
    let s = 0;
    for (let t = 0; t < trials; t++) {
      const q = Array.from({ length: dk }, () => gaussian(r));
      const scores = Array.from({ length: T }, () => dot(q, Array.from({ length: dk }, () => gaussian(r))));
      u += softmaxGradNorm(softmax(scores));
      s += softmaxGradNorm(softmax(scores.map((v) => v / Math.sqrt(dk))));
    }
    return { dk, unscaled: u / trials, scaled: s / trials };
  });
}

// ------------------------------------------------------------------ positions

/** Sinusoidal encoding (Vaswani et al., 2017): sin on even dimensions, cos on odd. */
export function sinusoid(pos: number, d: number, base = 10000): number[] {
  return Array.from({ length: d }, (_, j) => {
    const i = Math.floor(j / 2);
    const a = pos / base ** ((2 * i) / d);
    return j % 2 === 0 ? Math.sin(a) : Math.cos(a);
  });
}

/** Dot product of the sinusoidal encodings of two positions k apart (independent of where they are). */
export const sinusoidSimilarity = (k: number, d: number, base = 10000) => dot(sinusoid(0, d, base), sinusoid(k, d, base));

/**
 * T5's relative-position bucket for a key at offset (key − query) in a
 * causal model: exact buckets for small distances, logarithmically wider ones
 * up to maxDistance, and one shared bucket beyond (Raffel et al., 2020).
 */
export function t5Bucket(distance: number, buckets = 32, maxDistance = 128): number {
  const n = Math.max(0, distance); // distance = query − key ≥ 0 in a causal model
  const exact = buckets >> 1;
  if (n < exact) return n;
  const v = exact + Math.floor((Math.log(n / exact) / Math.log(maxDistance / exact)) * (buckets - exact));
  return Math.min(v, buckets - 1);
}

/** ALiBi's head slopes: a geometric sequence starting at 2^(−8/h) (Press et al.). */
export const alibiSlopes = (h: number) => Array.from({ length: h }, (_, i) => 2 ** ((-8 * (i + 1)) / h));

/** Rotate consecutive pairs of x by angle pos·θ_i, θ_i = base^(−2i/d) (RoPE). */
export function rope(x: number[], pos: number, base = 10000): number[] {
  const d = x.length;
  const out = x.slice();
  for (let i = 0; i < d / 2; i++) {
    const th = pos * base ** ((-2 * i) / d);
    const [a, b] = [x[2 * i], x[2 * i + 1]];
    out[2 * i] = a * Math.cos(th) - b * Math.sin(th);
    out[2 * i + 1] = a * Math.sin(th) + b * Math.cos(th);
  }
  return out;
}

/** RoPE score of an all-ones query and key at relative distance k, divided by d (1 at k = 0). */
export const ropeAllOnes = (k: number, d: number, base = 10000) => {
  const ones = Array.from({ length: d }, () => 1);
  return dot(rope(ones, k, base), rope(ones, 0, base)) / d;
};

// ------------------------------------------------------------------ normalization and activations

export function layerNorm(x: number[], eps = 1e-5): number[] {
  const mu = x.reduce((a, b) => a + b, 0) / x.length;
  const v = x.reduce((a, b) => a + (b - mu) ** 2, 0) / x.length;
  return x.map((xi) => (xi - mu) / Math.sqrt(v + eps));
}

export function rmsNorm(x: number[], eps = 1e-5): number[] {
  const ms = x.reduce((a, b) => a + b * b, 0) / x.length;
  return x.map((xi) => xi / Math.sqrt(ms + eps));
}

/** Standard normal CDF via the Abramowitz–Stegun erf approximation (error < 1.5e-7). */
export function normCdf(x: number): number {
  const t = 1 / (1 + (0.3275911 * Math.abs(x)) / Math.SQRT2);
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-(x * x) / 2);
  return 0.5 * (1 + (x >= 0 ? y : -y));
}
export const relu = (x: number) => Math.max(0, x);
export const gelu = (x: number) => x * normCdf(x);
export const silu = (x: number) => x / (1 + Math.exp(-x));

// ------------------------------------------------------------------ published configurations

export interface Config {
  name: string;
  layers: number;
  d: number;
  dff: number;
  heads: number;
  kvHeads: number;
  vocab: number;
  /** gated feed-forward (three matrices) or plain (two) */
  gated: boolean;
  tied: boolean;
}
// GPT-2 small: OpenAI's released hyperparameters (d_ff = 4d, tied embeddings).
// Llama 3: Table 3 of Dubey et al. (2024); vocabulary 128,000 as listed there.
export const CONFIGS: Config[] = [
  { name: 'GPT-2 small', layers: 12, d: 768, dff: 3072, heads: 12, kvHeads: 12, vocab: 50257, gated: false, tied: true },
  { name: 'Llama 3 8B', layers: 32, d: 4096, dff: 14336, heads: 32, kvHeads: 8, vocab: 128000, gated: true, tied: false },
  { name: 'Llama 3 70B', layers: 80, d: 8192, dff: 28672, heads: 64, kvHeads: 8, vocab: 128000, gated: true, tied: false },
  { name: 'Llama 3 405B', layers: 126, d: 16384, dff: 53248, heads: 128, kvHeads: 8, vocab: 128000, gated: true, tied: false },
];

/** Weight counts per layer and in the embeddings (biases and norms left out). */
export function paramBreakdown(c: Config) {
  const dk = c.d / c.heads;
  const attn = c.d * c.d * 2 + 2 * c.d * c.kvHeads * dk; // W_Q and W_O, plus W_K and W_V for the KV heads
  const ffn = (c.gated ? 3 : 2) * c.d * c.dff;
  const embed = c.vocab * c.d * (c.tied ? 1 : 2);
  const total = c.layers * (attn + ffn) + embed;
  return { attn, ffn, embed, total, perLayer: attn + ffn };
}

// Key-value cache sizes live in src/lib/inference.ts (kvBytesPerToken, MODELS).

/**
 * Forward FLOPs per token at context length T, after Kaplan et al. (2020):
 * 2 per weight in the layers, plus 2·n_layer·T·d for the attention scores and
 * their weighted sum (counted for the full context, as in Kaplan's table).
 */
export function flopsPerToken(c: Config, T: number) {
  const p = paramBreakdown(c);
  const weights = 2 * c.layers * p.perLayer;
  const context = 2 * c.layers * T * c.d;
  return { weights, context, share: context / (weights + context) };
}

// ------------------------------------------------------------------ mixture of experts

export interface Routing {
  /** router probabilities per token (softmax over experts) */
  probs: number[][];
  /** chosen experts per token, best first */
  chosen: number[][];
  /** tokens per expert */
  load: number[];
  /** Switch-style auxiliary loss, N · Σ fᵢ Pᵢ (1 when perfectly balanced), with fᵢ from the first choice */
  aux: number;
}

/** Route tokens with router logits = tokens · W_r + bias; top-k experts per token. */
export function route(tokens: number[][], Wr: number[][], k: number, bias?: number[]): Routing {
  const n = Wr[0].length;
  const logits = tokens.map((x) => Array.from({ length: n }, (_, e) => x.reduce((s, xi, i) => s + xi * Wr[i][e], 0)));
  const probs = logits.map(softmax);
  const chosen = logits.map((l) =>
    l
      .map((v, e) => [v + (bias?.[e] ?? 0), e])
      .sort((a, b) => b[0] - a[0])
      .slice(0, k)
      .map(([, e]) => e),
  );
  const load = Array.from({ length: n }, (_, e) => chosen.filter((c) => c.includes(e)).length);
  const T = tokens.length;
  const f = Array.from({ length: n }, (_, e) => chosen.filter((c) => c[0] === e).length / T);
  const P = Array.from({ length: n }, (_, e) => probs.reduce((s, p) => s + p[e], 0) / T);
  const aux = n * f.reduce((s, fi, e) => s + fi * P[e], 0);
  return { probs, chosen, load, aux };
}

/** Seeded random tokens and router weights for the routing widget. */
export function routingToy(T: number, d: number, n: number, seed = 3, skew = 1.5) {
  const r = mulberry32(seed);
  // Tokens share a common direction, so an untrained router favours a few experts.
  const common = Array.from({ length: d }, () => gaussian(r));
  const tokens = Array.from({ length: T }, () => Array.from({ length: d }, (_, i) => gaussian(r) + skew * common[i]));
  const Wr = Array.from({ length: d }, () => Array.from({ length: n }, () => gaussian(r) / Math.sqrt(d)));
  return { tokens, Wr };
}

/**
 * Bias-based balancing in the style of DeepSeek-V3: after each pass, lower the
 * routing bias of overloaded experts and raise it for underloaded ones by a
 * fixed step. Returns the bias after the given number of updates.
 */
export function balanceBias(tokens: number[][], Wr: number[][], k: number, steps: number, gamma = 0.05): number[] {
  const n = Wr[0].length;
  const bias = new Array(n).fill(0);
  for (let s = 0; s < steps; s++) {
    const { load } = route(tokens, Wr, k, bias);
    const mean = (tokens.length * k) / n;
    for (let e = 0; e < n; e++) bias[e] += load[e] > mean ? -gamma : load[e] < mean ? gamma : 0;
  }
  return bias;
}
