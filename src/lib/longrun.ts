// Small, exact calculations for the long-run training pages: forgetting and
// replay in a toy continual-learning problem, the cost of checkpointing
// against failures, how a smooth improvement looks under an all-or-nothing
// metric, and padding wasted without sequence packing. Everything is computed
// at build time from closed forms or a seeded generator.
import { gaussian, mulberry32 } from './datapipe';

/**
 * Two linear-regression tasks on 20 features: task A's inputs use features
 * 0-14 and task B's 5-19, and on the ten shared features the two tasks want
 * different weights. A model trained on A is then trained on B with SGD,
 * optionally replaying a fraction of A examples in each batch, or with an
 * EWC-style penalty (λ/2) Σ F_i (w_i − w_A,i)² whose Fisher F_i is the mean
 * squared input of task A on feature i. Returns the test loss on each task
 * after every step of the second phase.
 */
export function continualToy(opts: { replay?: number; ewc?: number; steps?: number; batch?: number; lr?: number; seed?: number } = {}) {
  const { replay = 0, ewc = 0, steps = 400, batch = 32, lr = 0.05, seed = 3 } = opts;
  const r = mulberry32(seed);
  const d = 20;
  const onA = (i: number) => i < 15;
  const onB = (i: number) => i >= 5;
  const r2 = mulberry32(99); // fixed tasks, whatever the run's seed
  const wA = Array.from({ length: d }, (_, i) => (onA(i) ? gaussian(r2) : 0));
  const wB = Array.from({ length: d }, (_, i) => (onB(i) ? (i < 15 ? wA[i] + 1.2 * gaussian(r2) : gaussian(r2)) : 0));
  const sample = (truth: number[], on: (i: number) => boolean) => {
    const x = Array.from({ length: d }, (_, i) => (on(i) ? gaussian(r) : 0));
    return { x, y: x.reduce((s, xi, i) => s + xi * truth[i], 0) + 0.3 * gaussian(r) };
  };
  // expected test loss on a task: Σ over its features of (w − truth)², plus noise variance
  const loss = (w: number[], truth: number[], on: (i: number) => boolean) => w.reduce((s, wi, i) => s + (on(i) ? (wi - truth[i]) ** 2 : 0), 0) + 0.09;
  // phase 1: train on A to convergence (its least-squares solution is wA on A's features)
  const w = wA.map((v) => v);
  const anchor = w.slice();
  const fisher = Array.from({ length: d }, (_, i) => (onA(i) ? 1 : 0));
  const lossA: number[] = [loss(w, wA, onA)];
  const lossB: number[] = [loss(w, wB, onB)];
  for (let t = 0; t < steps; t++) {
    const g = new Array(d).fill(0);
    for (let k = 0; k < batch; k++) {
      const useA = r() < replay;
      const { x, y } = useA ? sample(wA, onA) : sample(wB, onB);
      const e = x.reduce((s, xi, i) => s + xi * w[i], 0) - y;
      for (let i = 0; i < d; i++) g[i] += (e * x[i]) / batch;
    }
    for (let i = 0; i < d; i++) w[i] -= lr * (g[i] + ewc * fisher[i] * (w[i] - anchor[i]));
    lossA.push(loss(w, wA, onA));
    lossB.push(loss(w, wB, onB));
  }
  return { lossA, lossB };
}

/**
 * Fraction of a run lost to checkpointing and failures, to first order: every
 * interval tau hours a checkpoint takes c hours to write, and a failure
 * (mean time between failures m hours) loses on average half an interval of
 * work plus a restart of rHours. Lost fraction ≈ c/τ + (τ/2 + r)/m. The
 * optimum interval is √(2cm).
 */
export const lostFraction = (tau: number, c: number, m: number, rHours = 0) => c / tau + (tau / 2 + rHours) / m;
export const bestInterval = (c: number, m: number) => Math.sqrt(2 * c * m);

/**
 * A smooth improvement seen through two metrics: per-token cross-entropy
 * falls as a power law in parameters N, (Nc/N)^α, so the probability of each
 * correct token p = exp(−CE) rises smoothly; exact match on an answer of len
 * tokens needs all of them, p^len; a per-token (edit-distance-like) score is p.
 */
export function metricView(N: number, len: number, Nc = 3e8, alpha = 0.3) {
  const ce = (Nc / N) ** alpha;
  const p = Math.exp(-ce);
  return { p, exact: p ** len, perToken: p };
}

/**
 * Padding without packing: documents with lognormal lengths (median 300
 * tokens, seeded) placed one per sequence of length L (truncated if longer)
 * waste the padding; packed greedily into rows of length L (first fit,
 * longest first, long documents split into L-sized pieces) they waste only
 * each row's unfilled tail. Returns the padding share for both.
 */
export function paddingShares(L: number, nDocs = 3000, seed = 7) {
  const r = mulberry32(seed);
  const lens = Array.from({ length: nDocs }, () => Math.max(1, Math.round(300 * Math.exp(0.9 * gaussian(r)))));
  let padOne = 0;
  let tokOne = 0;
  for (const n of lens) {
    const used = Math.min(n, L);
    tokOne += used;
    padOne += L - used;
  }
  const pieces: number[] = [];
  for (const n of lens) {
    let left = n;
    while (left > L) {
      pieces.push(L);
      left -= L;
    }
    pieces.push(left);
  }
  pieces.sort((a, b) => b - a);
  const rows: number[] = [];
  for (const p of pieces) {
    const i = rows.findIndex((free) => free >= p);
    if (i >= 0) rows[i] -= p;
    else rows.push(L - p);
  }
  const padPacked = rows.reduce((s, v) => s + v, 0);
  const tokens = lens.reduce((s, v) => s + v, 0);
  return { onePerSequence: padOne / (padOne + tokOne), packed: padPacked / (padPacked + tokens), truncated: 1 - tokOne / tokens, rows: rows.length, sequences: nDocs };
}

/** Causal mask restricted to each document: position i may attend to j only if j ≤ i and both lie in the same document. */
export function docMask(docLens: number[]) {
  const doc = docLens.flatMap((n, d) => new Array(n).fill(d));
  return doc.map((di, i) => doc.map((dj, j) => j <= i && di === dj));
}
