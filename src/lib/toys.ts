// Small, exact toy models for three reality checks:
//   - double descent with random ReLU features (bigger-models-overfit),
//   - dropout as a data-scaled penalty in linear regression (dropout-in-pretraining),
//   - SGD on the noisy quadratic model at a fixed token budget (lr-batch-coupling).
// Everything is computed at build time from a seeded generator, so every figure
// and every number quoted from one is reproducible.
import { gaussian, mulberry32 } from './datapipe';

type Mat = number[][];

/** Solve A x = b for a symmetric positive-definite A (Cholesky). */
export function solveSpd(A: Mat, b: number[]): number[] {
  const n = b.length;
  const L: Mat = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let s = A[i][j];
      for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k];
      if (i === j) {
        if (s <= 0) throw new Error('solveSpd: matrix is not positive definite');
        L[i][i] = Math.sqrt(s);
      } else L[i][j] = s / L[j][j];
    }
  }
  const y = new Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    let s = b[i];
    for (let k = 0; k < i; k++) s -= L[i][k] * y[k];
    y[i] = s / L[i][i];
  }
  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let s = y[i];
    for (let k = i + 1; k < n; k++) s -= L[k][i] * x[k];
    x[i] = s / L[i][i];
  }
  return x;
}

const median = (v: number[]) => {
  const s = [...v].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

// ------------------------------------------------------------------ double descent

export interface DoubleDescentPoint {
  /** number of random features (the model's width) */
  p: number;
  /** median test error of the minimum-norm least-squares fit */
  plain: number;
  /** median test error of ridge with the penalty picked on a validation set */
  tuned: number;
}

/**
 * Random ReLU features on a d-dimensional input, n training points, target
 * tanh(1.5 w·x) plus Gaussian noise. For each width p the readout is fitted
 * (a) by minimum-norm least squares, which interpolates once p ≥ n, and
 * (b) by ridge regression with the penalty chosen on a validation set.
 * Both use the n × n dual system when p > n, so wide models stay cheap.
 */
export function doubleDescent(opts: { widths: number[]; n?: number; d?: number; noise?: number; seeds?: number; nTest?: number; penalties?: number[] }): DoubleDescentPoint[] {
  const { widths, n = 100, d = 8, noise = 0.2, seeds = 20, nTest = 400 } = opts;
  const penalties = opts.penalties ?? [1e-2, 1e-1, 1, 10, 100];
  const out: DoubleDescentPoint[] = [];
  const draws = Array.from({ length: seeds }, (_, s) => {
    const r = mulberry32(1000 + s);
    const w = Array.from({ length: d }, () => gaussian(r) / Math.sqrt(d));
    const xs = (m: number) => Array.from({ length: m }, () => Array.from({ length: d }, () => gaussian(r)));
    const f = (x: number[]) => Math.tanh(1.5 * x.reduce((a, xi, i) => a + xi * w[i], 0));
    const X = xs(n);
    const y = X.map((x) => f(x) + noise * gaussian(r));
    const Xv = xs(nTest);
    const yv = Xv.map((x) => f(x) + noise * gaussian(r));
    const Xt = xs(nTest);
    const yt = Xt.map(f);
    const pMax = Math.max(...widths);
    const W = Array.from({ length: pMax }, () => Array.from({ length: d }, () => gaussian(r) / Math.sqrt(d)));
    const b = Array.from({ length: pMax }, () => 0.5 * gaussian(r));
    return { X, y, Xv, yv, Xt, yt, W, b };
  });
  for (const p of widths) {
    const plain: number[] = [];
    const tuned: number[] = [];
    for (const { X, y, Xv, yv, Xt, yt, W, b } of draws) {
      const feat = (x: number[]) => {
        const z = new Array(p);
        for (let j = 0; j < p; j++) {
          let s = b[j];
          for (let i = 0; i < x.length; i++) s += W[j][i] * x[i];
          z[j] = s > 0 ? s : 0;
        }
        return z;
      };
      const F = X.map(feat);
      const Fv = Xv.map(feat);
      const Ft = Xt.map(feat);
      const K0 = p > n ? F.map((u) => F.map((v) => u.reduce((s, ui, j) => s + ui * v[j], 0))) : [];
      const G0 = p > n ? [] : Array.from({ length: p }, (_, j) => Array.from({ length: p }, (_, k) => F.reduce((s, row) => s + row[j] * row[k], 0)));
      const fit = (lam: number): number[] => {
        if (p > n) {
          // dual: a = Fᵀ (F Fᵀ + λI)⁻¹ y
          const K = K0.map((row, i) => row.map((v, j) => (i === j ? v + lam : v)));
          const c = solveSpd(K, y);
          const a = new Array(p).fill(0);
          for (let i = 0; i < n; i++) for (let j = 0; j < p; j++) a[j] += F[i][j] * c[i];
          return a;
        }
        // primal: a = (Fᵀ F + λI)⁻¹ Fᵀ y
        const G = G0.map((row, j) => row.map((v, k) => (j === k ? v + lam : v)));
        const rhs = Array.from({ length: p }, (_, j) => F.reduce((s, row, i) => s + row[j] * y[i], 0));
        return solveSpd(G, rhs);
      };
      const err = (a: number[], Z: number[][], t: number[]) => Z.reduce((s, z, i) => s + (z.reduce((u, zj, j) => u + zj * a[j], 0) - t[i]) ** 2, 0) / Z.length;
      // The minimum-norm solution is the λ → 0 limit; 1e-8 keeps the solve stable.
      plain.push(err(fit(1e-8), Ft, yt));
      let best = { v: Infinity, a: [] as number[] };
      for (const lam of penalties) {
        const a = fit(lam);
        const v = err(a, Fv, yv);
        if (v < best.v) best = { v, a };
      }
      tuned.push(err(best.a, Ft, yt));
    }
    out.push({ p, plain: median(plain), tuned: median(tuned) });
  }
  return out;
}

// ------------------------------------------------------------------ dropout as a penalty

/**
 * Linear regression y = w·x + noise with isotropic Gaussian inputs in d
 * dimensions. Inverted dropout on the inputs with rate q, averaged over its
 * masks, adds the penalty q/(1−q) Σⱼ wⱼ² Σᵢ xᵢⱼ² to the squared error (each
 * squared weight times its input's sum of squares), so the
 * expected-dropout fit is a ridge fit whose penalty grows with the data. Returns
 * the mean excess test error ‖ŵ − w‖² over seeds, for each training-set size,
 * and the mean ‖w‖² of the true weights (the scale of the bias q²‖w‖²).
 */
export function dropoutCurve(opts: { sizes: number[]; rates: number[]; d?: number; noise?: number; seeds?: number }): { points: { n: number; err: number[] }[]; wNorm2: number } {
  const { sizes, rates, d = 50, noise = 0.5, seeds = 20 } = opts;
  const nMax = Math.max(...sizes);
  const sorted = [...sizes].sort((a, b) => a - b);
  const sum = new Map<number, number[]>(sorted.map((n) => [n, rates.map(() => 0)]));
  let wNorm2 = 0;
  for (let s = 0; s < seeds; s++) {
    const r = mulberry32(5000 + s);
    const w = Array.from({ length: d }, () => gaussian(r) / Math.sqrt(d));
    wNorm2 += w.reduce((a, v) => a + v * v, 0) / seeds;
    const G = Array.from({ length: d }, () => new Array(d).fill(0));
    const xy = new Array(d).fill(0);
    let k = 0;
    for (let i = 1; i <= nMax; i++) {
      const x = Array.from({ length: d }, () => gaussian(r));
      const y = x.reduce((a, xi, j) => a + xi * w[j], 0) + noise * gaussian(r);
      for (let j = 0; j < d; j++) {
        xy[j] += x[j] * y;
        for (let l = 0; l <= j; l++) G[j][l] += x[j] * x[l];
      }
      if (i === sorted[k]) {
        const full = G.map((row, j) => row.map((_, l) => (l <= j ? G[j][l] : G[l][j])));
        rates.forEach((q, qi) => {
          const A = full.map((row, j) => row.map((v, l) => (j === l ? v * (1 + q / (1 - q)) : v)));
          // With no dropout and fewer examples than inputs, take the minimum-norm fit
          // (a vanishing ridge), the same rule as the double-descent toy.
          if (q === 0) for (let j = 0; j < d; j++) A[j][j] += 1e-8 * (1 + full[j][j]);
          const wh = solveSpd(A, xy);
          sum.get(i)![qi] += wh.reduce((a, v, j) => a + (v - w[j]) ** 2, 0);
        });
        k++;
      }
    }
  }
  return { points: sizes.map((n) => ({ n, err: sum.get(n)!.map((v) => v / seeds) })), wNorm2 };
}

// ------------------------------------------------------------------ noisy quadratic model

/** Curvatures h_i = 1/i, as in Zhang et al. (2019), who use 10⁴ directions; 100 here. */
export const NQM_H = Array.from({ length: 100 }, (_, i) => 1 / (i + 1));

/**
 * Expected loss of SGD on the noisy quadratic model after t steps, with learning
 * rate eta and batch size B; per-example gradient noise has covariance sigma2·H and
 * every direction starts at E[θᵢ²] = 1. Exact, not sampled. Infinity if eta is
 * past the stability limit 2 / h_max.
 */
export function nqmLoss(t: number, eta: number, B: number, sigma2 = 1): number {
  let L = 0;
  for (const h of NQM_H) {
    const a = (1 - eta * h) ** 2;
    if (a >= 1) return Infinity;
    const floor = (eta * eta * sigma2 * h) / (B * (1 - a));
    L += 0.5 * h * (a ** t * (1 - floor) + floor);
  }
  return L;
}
