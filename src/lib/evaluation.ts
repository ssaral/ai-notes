// Models of evaluation shared by the prompting and evaluation figures and
// widgets: pass@k and its estimators, benchmark noise, calibration and
// temperature scaling, judges with position bias, and Bradley–Terry ratings.
// Data that pages reproduce in Python is built deterministically.

import { rng } from './optimizers';

const frac = (x: number) => x - Math.floor(x);
const PHI = 0.6180339887498949;
const SQRT2M1 = 0.41421356237309515;
export const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));
const logit = (p: number) => Math.log(p / (1 - p));

// ---------------------------------------------------------------------------
// pass@k (Chen et al., 2021).

/** log of the binomial coefficient C(n, k). */
function logChoose(n: number, k: number) {
  let s = 0;
  for (let i = 0; i < k; i++) s += Math.log(n - i) - Math.log(i + 1);
  return s;
}

/** Unbiased estimate of pass@k from n samples of which c are correct: 1 − C(n−c, k) / C(n, k). */
export function passAtKUnbiased(n: number, c: number, k: number) {
  if (n - c < k) return 1;
  return 1 - Math.exp(logChoose(n - c, k) - logChoose(n, k));
}

/** pass@k for a problem the model solves with probability p per sample. */
export const passAtKTrue = (p: number, k: number) => 1 - (1 - p) ** k;

/** Expected value, over the n samples, of the plug-in estimate 1 − (1 − c/n)^k and of the unbiased one. */
export function estimatorMeans(p: number, n: number, k: number) {
  let naive = 0;
  let unbiased = 0;
  for (let c = 0; c <= n; c++) {
    const w = Math.exp(logChoose(n, c) + c * Math.log(p) + (n - c) * Math.log(1 - p));
    naive += w * (1 - (1 - c / n) ** k);
    unbiased += w * passAtKUnbiased(n, c, k);
  }
  return { naive, unbiased };
}

/** Per-problem success rates of a base model on 100 problems: 85 solvable, most only rarely. */
export function baseRates(n = 100) {
  return Array.from({ length: n }, (_, i) => (i < 85 ? 0.02 + 0.4 * frac((i + 1) * PHI) ** 2 : 0));
}

/** A tuned model that solves a fraction `coverage` of the problems, each with probability `reliability`. */
export const tunedRates = (coverage: number, reliability: number, n = 100) =>
  Array.from({ length: n }, (_, i) => (i < Math.round(coverage * n) ? reliability : 0));

export const meanPassAtK = (rates: number[], k: number) => rates.reduce((s, p) => s + passAtKTrue(p, k), 0) / rates.length;

// ---------------------------------------------------------------------------
// Benchmark noise: the standard error of an accuracy measured on N questions.

export const accuracySE = (acc: number, n: number) => Math.sqrt((acc * (1 - acc)) / n);

// ---------------------------------------------------------------------------
// Calibration: 2,000 predictions whose confidence is twice as extreme, in
// logits, as the true chance of being right. Temperature 2 undoes it.

export interface Prediction {
  conf: number;
  correct: boolean;
}

export function overconfidentPredictions(n = 2000, sharpen = 2): Prediction[] {
  return Array.from({ length: n }, (_, i) => {
    const p = 0.5 + 0.49 * frac((i + 1) * PHI);
    const correct = frac((i + 1) * SQRT2M1) < p;
    return { conf: sigmoid(sharpen * logit(p)), correct };
  });
}

/** Rescale confidences by a temperature: divide the logit by tau. */
export const withTemperature = (preds: Prediction[], tau: number) => preds.map((q) => ({ ...q, conf: sigmoid(logit(q.conf) / tau) }));

/** Ten equal-width confidence bins from 0.5 to 1: count, accuracy and mean confidence; and the ECE. */
export function reliability(preds: Prediction[], bins = 10) {
  const rows = Array.from({ length: bins }, () => ({ n: 0, correct: 0, conf: 0 }));
  for (const q of preds) {
    const b = Math.min(bins - 1, Math.floor(((q.conf - 0.5) / 0.5) * bins));
    rows[b].n++;
    rows[b].correct += q.correct ? 1 : 0;
    rows[b].conf += q.conf;
  }
  const table = rows.map((r, i) => ({ lo: 0.5 + (0.5 * i) / bins, hi: 0.5 + (0.5 * (i + 1)) / bins, n: r.n, acc: r.n ? r.correct / r.n : NaN, conf: r.n ? r.conf / r.n : NaN }));
  const ece = table.reduce((s, r) => (r.n ? s + (r.n / preds.length) * Math.abs(r.acc - r.conf) : s), 0);
  return { table, ece };
}

/** Mean negative log-likelihood of the outcomes. */
export const nll = (preds: Prediction[]) => -preds.reduce((s, q) => s + Math.log(q.correct ? q.conf : 1 - q.conf), 0) / preds.length;

export const meanConfidence = (preds: Prediction[]) => preds.reduce((s, q) => s + q.conf, 0) / preds.length;
export const accuracy = (preds: Prediction[]) => preds.filter((q) => q.correct).length / preds.length;

// ---------------------------------------------------------------------------
// A judge that prefers whichever answer it reads first: its logit is the true
// preference's logit plus a position bonus.

/** Win rate the judge reports for answer A, shown first only, or averaged over both orders. */
export function judgedWinRate(truePref: number, bias: number, bothOrders: boolean) {
  const z = logit(truePref);
  const aFirst = sigmoid(z + bias);
  if (!bothOrders) return aFirst;
  const aSecond = sigmoid(z - bias);
  return (aFirst + aSecond) / 2;
}

// ---------------------------------------------------------------------------
// Bradley–Terry ratings from pairwise votes, on the Elo-style scale arenas use.

export const eloWinProb = (diff: number) => 1 / (1 + 10 ** (-diff / 400));

export interface Votes {
  wins: number[][]; // wins[i][j]: times i beat j
}

/** Simulate votes between models with the given true ratings; pairs are chosen uniformly. */
export function simulateVotes(ratings: number[], total: number, seed = 7): Votes {
  const m = ratings.length;
  const u = rng(seed);
  const wins = Array.from({ length: m }, () => new Array(m).fill(0));
  for (let v = 0; v < total; v++) {
    const i = Math.floor(u() * m);
    let j = Math.floor(u() * (m - 1));
    if (j >= i) j++;
    if (u() < eloWinProb(ratings[i] - ratings[j])) wins[i][j]++;
    else wins[j][i]++;
  }
  return { wins };
}

/** Fit Bradley–Terry strengths by the minorization–maximization updates; returns Elo-style ratings with mean 1000. */
export function fitBradleyTerry({ wins }: Votes, iters = 200) {
  const m = wins.length;
  let g = new Array(m).fill(1);
  for (let it = 0; it < iters; it++) {
    const next = g.map((gi, i) => {
      let w = 0;
      let d = 0;
      for (let j = 0; j < m; j++) {
        if (j === i) continue;
        const nij = wins[i][j] + wins[j][i];
        w += wins[i][j];
        if (nij) d += nij / (gi + g[j]);
      }
      return d ? Math.max(w, 0.5) / d : gi;
    });
    const mean = next.reduce((s, x) => s + Math.log(x), 0) / m;
    g = next.map((x) => Math.exp(Math.log(x) - mean));
  }
  return g.map((x) => 1000 + (400 / Math.LN10) * Math.log(x));
}

/** Ratings and a 95% interval from bootstrap resamples of the votes. */
export function bootstrapRatings(votes: Votes, total: number, reps = 60, seed = 11) {
  const m = votes.wins.length;
  const list: [number, number][] = [];
  for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) for (let c = 0; c < votes.wins[i][j]; c++) list.push([i, j]);
  const u = rng(seed);
  const samples: number[][] = [];
  for (let r = 0; r < reps; r++) {
    const wins = Array.from({ length: m }, () => new Array(m).fill(0));
    for (let v = 0; v < list.length; v++) {
      const [i, j] = list[Math.floor(u() * list.length)];
      wins[i][j]++;
    }
    samples.push(fitBradleyTerry({ wins }, 80));
  }
  const point = fitBradleyTerry(votes);
  return point.map((p, i) => {
    const s = samples.map((x) => x[i]).sort((a, b) => a - b);
    return { rating: p, lo: s[Math.floor(0.025 * reps)], hi: s[Math.ceil(0.975 * reps) - 1] };
  });
}
