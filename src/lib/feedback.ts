// Small, exact calculations for the later post-training pages: the bias and
// variance of generalized advantage estimation, step labels estimated from
// rollouts, the per-pair losses of DPO and its variants, reward models trained
// on noisy labels, and the trade-off between refusing harmful prompts and
// refusing harmless ones. Everything is computed at build time from closed
// forms or a seeded generator.
import { gaussian, mulberry32 } from './datapipe';

/**
 * The λ-return R_λ = V̂(s₀) + Σ_l (γλ)^l δ_l as an estimate of the true value
 * V(s₀), for an episode of H steps with independent rewards of mean 1 and
 * standard deviation sigma, and a critic that predicts only `shrink` times the
 * true value at every state. Exact squared bias and variance, since R_λ is
 * linear in the rewards.
 */
export function gaeBiasVariance(lambda: number, opts: { gamma?: number; H?: number; sigma?: number; shrink?: number } = {}) {
  const { gamma = 0.99, H = 200, sigma = 0.5, shrink = 0.95 } = opts;
  const V = Array.from({ length: H + 1 }, (_, t) => (t >= H ? 0 : (1 - gamma ** (H - t)) / (1 - gamma)));
  const Vh = V.map((v) => shrink * v);
  let mean = Vh[0];
  let variance = 0;
  for (let l = 0; l < H; l++) {
    const w = (gamma * lambda) ** l;
    mean += w * (1 + gamma * Vh[l + 1] - Vh[l]);
    variance += w * w * sigma * sigma;
  }
  const bias = mean - V[0];
  return { bias2: bias * bias, variance, mse: bias * bias + variance, trueValue: V[0] };
}

/**
 * Math-Shepherd's hard estimation: a step is labelled good if any of n
 * completions from it reaches the right answer. For a step whose completions
 * succeed with probability q, the chance of a "good" label is 1 − (1 − q)^n;
 * soft estimation's expected label is q itself.
 */
export const hardLabelProb = (q: number, n: number) => 1 - (1 - q) ** n;

const sig = (z: number) => 1 / (1 + Math.exp(-z));

/**
 * Per-pair losses against the margin h = (log-ratio of the chosen) − (log-ratio
 * of the rejected): DPO −log σ(βh) and IPO (h − 1/(2τ))², with their
 * derivatives in h; DPO's gradient never vanishes, IPO's does at its target.
 */
export function pairLosses(h: number, beta = 0.1, tau = 0.1) {
  const dpo = -Math.log(sig(beta * h));
  const dDpo = -beta * (1 - sig(beta * h));
  const target = 1 / (2 * tau);
  const ipo = (h - target) ** 2;
  const dIpo = 2 * (h - target);
  return { dpo, dDpo, ipo, dIpo, target };
}

/**
 * Reward models from noisy labels: pairs of responses with 8-dimensional
 * features, a true linear reward, and a labeller who flips each preference
 * with probability flip. A logistic (Bradley-Terry) model is trained on nPairs
 * labelled pairs by gradient descent; returns its accuracy at ordering fresh
 * pairs by the true reward, averaged over several independent datasets.
 */
export function noisyLabelAccuracy(nPairs: number, flip: number, seed = 4, repeats = 4): number {
  let total = 0;
  for (let k = 0; k < repeats; k++) total += noisyLabelAccuracyOnce(nPairs, flip, seed + 101 * k);
  return total / repeats;
}

function noisyLabelAccuracyOnce(nPairs: number, flip: number, seed: number) {
  const r = mulberry32(seed + Math.round(1000 * flip) + 7 * nPairs);
  const d = 8;
  const truth = Array.from({ length: d }, () => gaussian(r));
  const diff = () => Array.from({ length: d }, () => gaussian(r));
  const dot = (a: number[], b: number[]) => a.reduce((s, v, i) => s + v * b[i], 0);
  const data = Array.from({ length: nPairs }, () => {
    const x = diff();
    // a person (or model) prefers the better response with Bradley-Terry odds, then the label may be flipped
    let y = r() < sig(dot(truth, x)) ? 1 : 0;
    if (r() < flip) y = 1 - y;
    return { x, y };
  });
  const w = new Array(d).fill(0);
  for (let it = 0; it < 300; it++) {
    const g = new Array(d).fill(0);
    for (const { x, y } of data) {
      const e = sig(dot(w, x)) - y;
      for (let i = 0; i < d; i++) g[i] += (e * x[i]) / nPairs;
    }
    for (let i = 0; i < d; i++) w[i] -= 0.5 * (g[i] + 0.001 * w[i]);
  }
  let right = 0;
  const tests = 2000;
  for (let k = 0; k < tests; k++) {
    const x = diff();
    if (Math.sign(dot(w, x)) === Math.sign(dot(truth, x))) right++;
  }
  return right / tests;
}

/** Standard normal CDF. */
export function Phi(x: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const poly = t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  const p = 1 - (Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI)) * poly;
  return x >= 0 ? p : 1 - p;
}

/**
 * A refusal threshold on a "how harmful does this look" score: harmful prompts
 * score N(sep, 1), harmless prompts N(0, 1) (borderline ones overlap more).
 * Refusing above threshold c refuses 1 − Φ(c − sep) of harmful prompts and
 * 1 − Φ(c) of harmless ones.
 */
export function refusalTradeoff(sep: number, cs: number[]) {
  return cs.map((c) => ({ c, harmfulRefused: 1 - Phi(c - sep), harmlessRefused: 1 - Phi(c) }));
}
