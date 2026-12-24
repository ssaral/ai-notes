// Small, exact calculations for the pages on encoders, encoder-decoders,
// multi-token prediction and vision-language models: how much context on
// both sides tells about a hidden token in a Markov chain, the cost of
// generating with and without a key-value cache, sequence lengths under span
// corruption, tokens per forward pass with self-speculative decoding, patch
// counts, and a tiny CLIP trained on synthetic paired data. Everything is
// computed at build time from closed forms or a seeded generator.
import { gaussian, mulberry32 } from './datapipe';
import { softmax } from './arch';

/** A random first-order Markov chain over V states with peaked rows (seeded). */
export function markovChain(V: number, seed = 7, sharpness = 2.5): number[][] {
  const r = mulberry32(seed);
  return Array.from({ length: V }, () => softmax(Array.from({ length: V }, () => sharpness * gaussian(r))));
}

/** Stationary distribution of a transition matrix, by power iteration. */
export function stationary(P: number[][]): number[] {
  const V = P.length;
  let pi = new Array(V).fill(1 / V);
  for (let it = 0; it < 2000; it++) pi = pi.map((_, j) => pi.reduce((s, pk, k) => s + pk * P[k][j], 0));
  return pi;
}

const H = (p: number[]) => -p.reduce((a, v) => a + (v > 0 ? v * Math.log2(v) : 0), 0);

/**
 * Uncertainty (bits) about a hidden token x_t of a stationary Markov chain:
 * with no context, given the token before, given the token after, and given
 * both neighbours. Exact sums over the chain.
 */
export function contextEntropies(P: number[][]) {
  const V = P.length;
  const pi = stationary(P);
  const none = H(pi);
  const left = pi.reduce((a, pi_i, i) => a + pi_i * H(P[i]), 0);
  // p(x_{t-1} = i | x_t = j) = pi_i P[i][j] / pi_j
  const right = pi.reduce((a, pj, j) => a + pj * H(Array.from({ length: V }, (_, i) => (pi[i] * P[i][j]) / pj)), 0);
  let both = 0;
  for (let i = 0; i < V; i++)
    for (let k = 0; k < V; k++) {
      const w = Array.from({ length: V }, (_, j) => pi[i] * P[i][j] * P[j][k]);
      const z = w.reduce((a, v) => a + v, 0);
      both += z * H(w.map((v) => v / z));
    }
  return { none, left, right, both };
}

/**
 * Token positions computed to generate n_out tokens after an n_in-token
 * prompt. A causal decoder with a key-value cache computes each position
 * once; a bidirectional encoder must recompute every position at every step,
 * since a new token changes all earlier positions' representations.
 */
export function generationPositions(n_in: number, n_out: number) {
  const cached = n_in + n_out;
  let recomputed = 0;
  for (let t = 1; t <= n_out; t++) recomputed += n_in + t;
  return { cached, recomputed };
}

/**
 * T5-style span corruption of n tokens: noise = round(rate · n) tokens in
 * spans = round(noise / meanSpan) spans, each replaced by one sentinel in the
 * input; the target lists the sentinels and the dropped tokens, closed by one
 * more sentinel (end-of-sequence not counted).
 */
export function spanLengths(n: number, rate = 0.15, meanSpan = 3) {
  const noise = Math.round(rate * n);
  const spans = Math.round(noise / meanSpan);
  return { noise, spans, input: n - noise + spans, target: noise + spans + 1 };
}

/** Choose span positions for a short example (seeded): returns a 0/1 mask of dropped tokens. */
export function spanMask(n: number, noise: number, spans: number, seed = 4): number[] {
  const r = mulberry32(seed);
  // split the dropped tokens into `spans` positive lengths and the kept ones into spans + 1 positive gaps
  const split = (total: number, parts: number) => {
    const cuts = new Set<number>();
    while (cuts.size < parts - 1) cuts.add(1 + Math.floor(r() * (total - 1)));
    const c = [0, ...[...cuts].sort((a, b) => a - b), total];
    return c.slice(1).map((v, i) => v - c[i]);
  };
  const lens = split(noise, spans);
  const gaps = split(n - noise, spans + 1);
  const mask: number[] = [];
  for (let s = 0; s < spans; s++) {
    for (let g = 0; g < gaps[s]; g++) mask.push(0);
    for (let l = 0; l < lens[s]; l++) mask.push(1);
  }
  for (let g = 0; g < gaps[spans]; g++) mask.push(0);
  return mask;
}

/**
 * Self-speculative decoding with n_fut prediction heads: the extra heads
 * draft n_fut − 1 tokens, accepted one after another, each with probability
 * a, until the first rejection. Expected tokens produced per forward pass.
 */
export const tokensPerPass = (n_fut: number, a: number) => Array.from({ length: n_fut }, (_, i) => a ** i).reduce((s, v) => s + v, 0);

/** Number of square patches in an image. */
export const patchCount = (h: number, w: number, p: number) => Math.floor(h / p) * Math.floor(w / p);

// ------------------------------------------------------------------ a tiny CLIP

type Mat = number[][];
const matvec = (W: Mat, x: number[]) => W.map((row) => row.reduce((s, w, j) => s + w * x[j], 0));
const norm = (v: number[]) => Math.sqrt(v.reduce((s, x) => s + x * x, 0));
const unit = (v: number[]) => {
  const n = norm(v);
  return v.map((x) => x / n);
};
const dot = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i], 0);

/**
 * Synthetic paired data: each example has a class c (of nClass), an instance
 * latent z = μ_c + 0.6·noise in k dimensions, an "image" x = A z + noise and a
 * "caption" t = B z + noise in different dimensions. Two linear encoders
 * W_img, W_txt map into a shared k-dimensional space; embeddings are
 * normalized; the loss is CLIP's symmetric cross-entropy over a batch at a
 * fixed temperature. Trained by plain gradient descent. Reports, per
 * checkpoint, the training-batch loss, in-batch retrieval accuracy on held-out
 * pairs, and zero-shot accuracy: classify held-out images by the nearest
 * embedded class "prompt" B μ_c, never having trained a classifier.
 */
export function tinyClip(opts: { steps?: number; batch?: number; lr?: number; tau?: number; seed?: number; every?: number } = {}) {
  const { steps = 400, batch = 128, lr = 2, tau = 0.1, seed = 11, every = 10 } = opts;
  const r = mulberry32(seed);
  const k = 8, dx = 16, dt = 12, nClass = 10;
  const g = () => gaussian(r);
  const A = Array.from({ length: dx }, () => Array.from({ length: k }, () => g() / Math.sqrt(k)));
  const B = Array.from({ length: dt }, () => Array.from({ length: k }, () => g() / Math.sqrt(k)));
  const mu = Array.from({ length: nClass }, () => Array.from({ length: k }, g));
  const sample = () => {
    const c = Math.floor(r() * nClass);
    const z = mu[c].map((m) => m + 0.6 * g());
    const x = matvec(A, z).map((v) => v + 0.3 * g());
    const t = matvec(B, z).map((v) => v + 0.3 * g());
    return { c, x, t };
  };
  let Wi = Array.from({ length: k }, () => Array.from({ length: dx }, () => g() / Math.sqrt(dx)));
  let Wt = Array.from({ length: k }, () => Array.from({ length: dt }, () => g() / Math.sqrt(dt)));
  const test = Array.from({ length: 256 }, sample);
  const prompts = mu.map((m) => matvec(B, m));

  const evaluate = () => {
    const U = test.map((s) => unit(matvec(Wi, s.x)));
    const T = test.map((s) => unit(matvec(Wt, s.t)));
    let retr = 0;
    U.forEach((u, i) => {
      const sims = T.map((t) => dot(u, t));
      if (sims.indexOf(Math.max(...sims)) === i) retr++;
    });
    const P = prompts.map((p) => unit(matvec(Wt, p)));
    let zs = 0;
    U.forEach((u, i) => {
      const sims = P.map((p) => dot(u, p));
      if (sims.indexOf(Math.max(...sims)) === test[i].c) zs++;
    });
    return { retrieval: retr / test.length, zeroShot: zs / test.length };
  };

  const log: { step: number; loss: number; retrieval: number; zeroShot: number }[] = [];
  for (let step = 0; step <= steps; step++) {
    const data = Array.from({ length: batch }, sample);
    const ui = data.map((s) => matvec(Wi, s.x));
    const ut = data.map((s) => matvec(Wt, s.t));
    const U = ui.map(unit);
    const T = ut.map(unit);
    const L = U.map((u) => T.map((t) => dot(u, t) / tau));
    const rows = L.map(softmax);
    const colsT = L[0].map((_, j) => softmax(L.map((row) => row[j]))); // colsT[j][i]
    let loss = 0;
    for (let i = 0; i < batch; i++) loss -= Math.log(rows[i][i]) / (2 * batch) + Math.log(colsT[i][i]) / (2 * batch);
    if (step % every === 0) log.push({ step, loss, ...evaluate() });
    if (step === steps) break;
    // dLoss/dLogits
    const G = L.map((row, i) => row.map((_, j) => (rows[i][j] - (i === j ? 1 : 0) + colsT[j][i] - (i === j ? 1 : 0)) / (2 * batch)));
    const dU = U.map((_, i) => Array.from({ length: k }, (_, m) => G[i].reduce((s, gij, j) => s + gij * T[j][m], 0) / tau));
    const dT = T.map((_, j) => Array.from({ length: k }, (_, m) => G.reduce((s, row, i) => s + row[j] * U[i][m], 0) / tau));
    const back = (u: number[], uh: number[], du: number[]) => {
      const n = norm(u);
      const proj = dot(uh, du);
      return du.map((v, m) => (v - uh[m] * proj) / n);
    };
    const gWi = Wi.map((row) => row.map(() => 0));
    const gWt = Wt.map((row) => row.map(() => 0));
    data.forEach((s, i) => {
      const di = back(ui[i], U[i], dU[i]);
      const dt_ = back(ut[i], T[i], dT[i]);
      for (let m = 0; m < k; m++) {
        for (let j = 0; j < dx; j++) gWi[m][j] += di[m] * s.x[j];
        for (let j = 0; j < dt; j++) gWt[m][j] += dt_[m] * s.t[j];
      }
    });
    Wi = Wi.map((row, m) => row.map((w, j) => w - lr * gWi[m][j]));
    Wt = Wt.map((row, m) => row.map((w, j) => w - lr * gWt[m][j]));
  }
  return { log, nClass, batch, testSize: test.length };
}
