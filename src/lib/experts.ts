// Small, exact calculations for the mixture-of-experts pages: how top-k
// gates turn router logits into weights, the balancing loss and the push it
// gives each expert's router logit, tokens dropped by a capacity limit when
// routing is random, bias-based balancing over a stream of batches, and how
// many expert combinations fine-grained segmentation allows. Everything is
// computed at build time from closed forms or a seeded generator.
import { gaussian, mulberry32 } from './datapipe';
import { softmax } from './arch';

/** Indices of the k largest entries, best first. */
export function topK(v: number[], k: number): number[] {
  return v
    .map((x, i) => [x, i] as [number, number])
    .sort((a, b) => b[0] - a[0])
    .slice(0, k)
    .map(([, i]) => i);
}

/**
 * Gate weights for one token's router logits under two conventions:
 * 'all' takes the softmax over every expert and keeps the top k (the weights
 * then sum to less than 1, as in Switch with k = 1); 'topk' keeps the top k
 * logits and takes the softmax over those alone (they sum to 1, as in Mixtral).
 */
export function gates(z: number[], k: number, mode: 'all' | 'topk'): number[] {
  const keep = topK(z, k);
  const out = new Array(z.length).fill(0);
  if (mode === 'all') {
    const p = softmax(z);
    keep.forEach((e) => (out[e] = p[e]));
  } else {
    const p = softmax(keep.map((e) => z[e]));
    keep.forEach((e, j) => (out[e] = p[j]));
  }
  return out;
}

/**
 * A one-dimensional routing toy: a token moves along t in [0, 1]; expert e's
 * router logit is slope[e]·t + offset[e] and its output is the constant
 * value[e]. Returns the layer output Σ g_e · value_e for top-k gates with the
 * softmax over the chosen logits (k = n is the dense softmax mixture).
 */
export function routedOutput(t: number, k: number, slope: number[], offset: number[], value: number[]): number {
  const z = slope.map((s, e) => s * t + offset[e]);
  const g = gates(z, k, 'topk');
  return g.reduce((a, ge, e) => a + ge * value[e], 0);
}

/**
 * Switch's balancing loss n·Σ f_e P_e and, for each expert, the summed
 * gradient of that loss (without α) with respect to its router logit over a
 * batch: Σ_tokens (n / T) · p_e (f_e − Σ_j f_j p_j). Positive means descent
 * lowers that expert's logit. f_e counts first choices.
 */
export function balanceGradient(probs: number[][]) {
  const T = probs.length;
  const n = probs[0].length;
  const first = probs.map((p) => topK(p, 1)[0]);
  const f = Array.from({ length: n }, (_, e) => first.filter((c) => c === e).length / T);
  const P = Array.from({ length: n }, (_, e) => probs.reduce((s, p) => s + p[e], 0) / T);
  const loss = n * f.reduce((s, fe, e) => s + fe * P[e], 0);
  const grad = Array.from({ length: n }, (_, e) =>
    probs.reduce((s, p) => {
      const avg = p.reduce((a, pj, j) => a + pj * f[j], 0);
      return s + (n / T) * p[e] * (f[e] - avg);
    }, 0),
  );
  return { f, P, loss, grad };
}

/**
 * The balancing loss for a family of routings in which one expert takes a
 * share q of the tokens and the others split the rest evenly, with the
 * router's mean probabilities equal to those shares. Switch's n·Σ f P and
 * the squared coefficient of variation of the per-expert importance used by
 * Shazeer et al. (2017).
 */
export function lossFamily(n: number, q: number) {
  const shares = [q, ...new Array(n - 1).fill((1 - q) / (n - 1))];
  const switchLoss = n * shares.reduce((a, s) => a + s * s, 0);
  const mean = 1 / n;
  const variance = shares.reduce((a, s) => a + (s - mean) ** 2, 0) / n;
  return { switchLoss, cv2: variance / (mean * mean) };
}

/** log of the binomial coefficient C(n, k). */
export function logChoose(n: number, k: number): number {
  let s = 0;
  for (let i = 1; i <= k; i++) s += Math.log(n - k + i) - Math.log(i);
  return s;
}

/**
 * Share of routed token slots dropped by a capacity limit when routing is
 * uniformly random: each expert's load is Binomial(slots, 1/n) with mean m,
 * capacity is floor(c · m), and the overflow E[max(0, load − capacity)] is
 * divided by m. Exact sum over the binomial distribution.
 */
export function randomDropShare(m: number, c: number, n = 64): number {
  const slots = m * n;
  const p = 1 / n;
  const cap = Math.floor(c * m);
  let logPmf = slots * Math.log(1 - p);
  let over = 0;
  for (let L = 0; L <= slots; L++) {
    if (L > 0) logPmf += Math.log((slots - L + 1) / L) + Math.log(p / (1 - p));
    if (L > cap) over += Math.exp(logPmf) * (L - cap);
    if (L > cap + 20 * Math.sqrt(m) + 50) break;
  }
  return over / m;
}

/**
 * Bias-based balancing over a stream of batches. Each step draws a fresh batch
 * of tokens that share a common direction (so an untrained router favours a
 * few experts), routes each token to the top k of sigmoid(logit) + bias, as in
 * DeepSeek-V3 and Wang et al. (2024), and then moves
 * every bias by step against the sign of its expert's excess load. Gates
 * would still come from the sigmoid scores alone. Returns the busiest expert's load
 * divided by the mean at each step, and the loads at the first and last step.
 */
export function biasBalancing(opts: { steps: number; step: number; k?: number; n?: number; T?: number; d?: number; skew?: number; seed?: number }) {
  const { steps, step, k = 2, n = 8, T = 256, d = 16, skew = 1.5, seed = 5 } = opts;
  const r = mulberry32(seed);
  const common = Array.from({ length: d }, () => gaussian(r));
  const Wr = Array.from({ length: d }, () => Array.from({ length: n }, () => gaussian(r) / Math.sqrt(d)));
  const bias = new Array(n).fill(0);
  const mean = (T * k) / n;
  const ratio: number[] = [];
  let first: number[] = [];
  let last: number[] = [];
  for (let s = 0; s <= steps; s++) {
    const load = new Array(n).fill(0);
    for (let t = 0; t < T; t++) {
      const x = Array.from({ length: d }, (_, i) => gaussian(r) + skew * common[i]);
      const z = Array.from({ length: n }, (_, e) => 1 / (1 + Math.exp(-x.reduce((a, xi, i) => a + xi * Wr[i][e], 0))) + bias[e]);
      topK(z, k).forEach((e) => load[e]++);
    }
    ratio.push(Math.max(...load) / mean);
    if (s === 0) first = load.slice();
    last = load.slice();
    for (let e = 0; e < n; e++) bias[e] += load[e] > mean ? -step : load[e] < mean ? step : 0;
  }
  return { ratio, first, last, mean, bias };
}
