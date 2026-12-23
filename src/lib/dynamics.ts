// Small exact computations for the training-dynamics, loss and pre-transformer
// pages: schedules, gradient clipping on a noisy problem, grid against random
// search, robust regression, focal and smoothed losses, z-loss, InfoNCE,
// gradients through time and exposure bias. Seeded and cheap; used by the
// build-time figures.
import { gaussian, mulberry32 } from './datapipe';
import { softmax } from './transformer';

// ------------------------------------------------------------------ schedules

/** Learning rate at step t of T: linear warmup, then cosine from eta_max to eta_min. */
export function cosineLr(t: number, T: number, etaMax = 1, etaMin = 0.1, warm = 0): number {
  if (t < warm) return (etaMax * (t + 1)) / warm;
  const u = Math.min(1, (t - warm) / Math.max(1, T - warm));
  return etaMin + 0.5 * (etaMax - etaMin) * (1 + Math.cos(Math.PI * u));
}

// ------------------------------------------------------------------ clipping

/**
 * SGD on f(θ) = ½‖θ‖² in 10 dimensions with small gradient noise and, on a few
 * seeded steps, a rare huge gradient (a bad batch). Returns the loss after each
 * step, with and without clipping the gradient norm at c.
 */
export function clipRun(steps = 200, lr = 0.1, c = 5, seed = 4): { plain: number[]; clipped: number[]; spikes: number[] } {
  const d = 10;
  const r = mulberry32(seed);
  const noise = Array.from({ length: steps }, () => Array.from({ length: d }, () => 0.3 * gaussian(r)));
  const spikes = [40, 120];
  const run = (clip: boolean) => {
    let th = Array.from({ length: d }, () => 1);
    const out: number[] = [];
    for (let s = 0; s < steps; s++) {
      let g = th.map((v, i) => v + noise[s][i] + (spikes.includes(s) ? 60 : 0));
      const n = Math.sqrt(g.reduce((a, v) => a + v * v, 0));
      if (clip && n > c) g = g.map((v) => (v * c) / n);
      th = th.map((v, i) => v - lr * g[i]);
      out.push(0.5 * th.reduce((a, v) => a + v * v, 0));
    }
    return out;
  };
  return { plain: run(false), clipped: run(true), spikes };
}

// ------------------------------------------------------------------ hyperparameter search

/** Nine trials on [0, 1]²: a 3 × 3 grid, and nine seeded random points. */
export function gridAndRandom(n = 3, seed = 8): { grid: [number, number][]; random: [number, number][] } {
  const grid: [number, number][] = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) grid.push([(i + 0.5) / n, (j + 0.5) / n]);
  const r = mulberry32(seed);
  const random = Array.from({ length: n * n }, () => [r(), r()] as [number, number]);
  return { grid, random };
}
/** A validation score that depends strongly on x (important) and barely on y. */
export const searchScore = (x: number, y: number) => Math.exp(-(((x - 0.62) / 0.12) ** 2)) * (0.9 + 0.1 * Math.cos(3 * y));

// ------------------------------------------------------------------ loss curves

/** Four synthetic training stories, as loss against step (seeded noise). */
export function lossStories(steps = 300, seed = 2) {
  const r = mulberry32(seed);
  const n = () => 0.03 * gaussian(r);
  const t = Array.from({ length: steps }, (_, i) => i + 1);
  const healthy = t.map((s) => 2 + 6 * s ** -0.5 + n());
  const valHealthy = t.map((s) => 2.05 + 6 * s ** -0.5 + n());
  const valOverfit = t.map((s) => 2.05 + 6 * s ** -0.5 + 0.000012 * Math.max(0, s - 80) ** 2 + n());
  const tooHigh = t.map((s) => 2.6 + 4 * s ** -0.4 + 0.35 * Math.abs(gaussian(r)));
  const spike = t.map((s) => 2 + 6 * s ** -0.5 + (s >= 180 && s < 200 ? 2.5 * Math.exp(-(s - 180) / 5) : 0) + n());
  return { t, healthy, valHealthy, valOverfit, tooHigh, spike };
}

// ------------------------------------------------------------------ robust regression

export interface Pt {
  x: number;
  y: number;
}
/** 30 points near y = 1 + 0.5x with noise, plus 4 large outliers (seeded). */
export function outlierData(seed = 6): Pt[] {
  const r = mulberry32(seed);
  const pts: Pt[] = Array.from({ length: 30 }, (_, i) => {
    const x = (i / 29) * 10;
    return { x, y: 1 + 0.5 * x + 0.4 * gaussian(r) };
  });
  [7.5, 8.2, 8.8, 9.4].forEach((x) => pts.push({ x, y: 1 + 0.5 * x - 6 }));
  return pts;
}

/** Weighted least-squares line through the points. */
function wls(pts: Pt[], w: number[]): [number, number] {
  let sw = 0, sx = 0, sy = 0, sxx = 0, sxy = 0;
  pts.forEach((p, i) => {
    sw += w[i]; sx += w[i] * p.x; sy += w[i] * p.y; sxx += w[i] * p.x * p.x; sxy += w[i] * p.x * p.y;
  });
  const b = (sw * sxy - sx * sy) / (sw * sxx - sx * sx);
  return [(sy - b * sx) / sw, b];
}

/**
 * Fit a line by a loss: 'mse' (ordinary least squares), 'mae' or 'huber' (by
 * iteratively reweighted least squares, 200 rounds). Returns [intercept, slope].
 */
export function fitLine(pts: Pt[], loss: 'mse' | 'mae' | 'huber', delta = 1): [number, number] {
  let ab = wls(pts, pts.map(() => 1));
  if (loss === 'mse') return ab;
  for (let it = 0; it < 200; it++) {
    const w = pts.map((p) => {
      const e = Math.abs(p.y - (ab[0] + ab[1] * p.x));
      if (loss === 'mae') return 1 / Math.max(e, 1e-6);
      return e <= delta ? 1 : delta / e;
    });
    ab = wls(pts, w);
  }
  return ab;
}

export const huber = (e: number, delta = 1) => (Math.abs(e) <= delta ? 0.5 * e * e : delta * (Math.abs(e) - 0.5 * delta));

// ------------------------------------------------------------------ focal loss, label smoothing, z-loss

export const focal = (pt: number, gamma: number) => -((1 - pt) ** gamma) * Math.log(pt);

/**
 * K classes, logits m for the correct class and 0 for the others: the
 * cross-entropy against targets with label smoothing eps (eps spread evenly
 * over all K classes).
 */
export function smoothedLoss(m: number, K: number, eps: number): number {
  const p = softmax([m, ...Array(K - 1).fill(0)]);
  const q = [1 - eps + eps / K, ...Array(K - 1).fill(eps / K)];
  return -q.reduce((s, qi, i) => s + qi * Math.log(p[i]), 0);
}
/** The margin that minimizes the smoothed loss: log((1 − eps + eps/K) / (eps/K)). */
export const smoothedBestMargin = (K: number, eps: number) => Math.log((1 - eps + eps / K) / (eps / K));

/** For logits z + c (a shared offset c): cross-entropy of class 0, and log Z. */
export function offsetLoss(z: number[], c: number) {
  const zz = z.map((v) => v + c);
  const m = Math.max(...zz);
  const logZ = m + Math.log(zz.reduce((s, v) => s + Math.exp(v - m), 0));
  return { ce: logZ - zz[0], logZ };
}

// ------------------------------------------------------------------ InfoNCE

/**
 * A batch of n pairs: each second view is its first view plus noise, all
 * normalized. Returns the n × n cosine similarity matrix and its row softmax
 * at temperature tau.
 */
export function infoNceBatch(n = 8, d = 16, noise = 0.6, tau = 0.1, seed = 12) {
  const r = mulberry32(seed);
  const norm = (v: number[]) => {
    const l = Math.sqrt(v.reduce((s, x) => s + x * x, 0));
    return v.map((x) => x / l);
  };
  const a = Array.from({ length: n }, () => norm(Array.from({ length: d }, () => gaussian(r))));
  const b = a.map((v) => norm(v.map((x) => x + (noise / Math.sqrt(d)) * gaussian(r))));
  const S = a.map((u) => b.map((v) => u.reduce((s, x, i) => s + x * v[i], 0)));
  const P = S.map((row) => softmax(row.map((v) => v / tau)));
  const loss = -P.reduce((s, row, i) => s + Math.log(row[i]), 0) / n;
  return { S, P, loss };
}

// ------------------------------------------------------------------ gradients through time

/**
 * Size of ∂h_T/∂h_{T−k} for a linear RNN h_t = W h_{t−1} with W = ρ·(random
 * orthogonal-like matrix): for an orthogonal W it is exactly ρ^k. Returned for
 * k = 0 … K.
 */
export const throughTime = (rho: number, K: number) => Array.from({ length: K + 1 }, (_, k) => rho ** k);

// ------------------------------------------------------------------ exposure bias

/**
 * A model that picks the right next token with probability 1 − e when its
 * context is correct, and 1 − e·m when its context already contains a mistake
 * (errors make further errors likelier). Chance that every token so far is
 * right, after t tokens, when feeding its own outputs; with teacher forcing the
 * per-token error stays e.
 */
export function freeRunAccuracy(e: number, m: number, T: number) {
  let pRight = 1;
  let pAnyWrongSoFar = 0;
  const allRight: number[] = [];
  const perToken: number[] = [];
  for (let t = 1; t <= T; t++) {
    const errHere = pRight * e + pAnyWrongSoFar * Math.min(1, e * m);
    perToken.push(errHere);
    pAnyWrongSoFar = pAnyWrongSoFar + pRight * e;
    pRight = pRight * (1 - e);
    allRight.push(pRight);
  }
  return { allRight, perToken };
}
