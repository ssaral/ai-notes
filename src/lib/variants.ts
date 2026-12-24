// Small, exact calculations for the pages on optimizer variants: AMSGrad's
// effective step sizes on Reddi et al.'s sequence, Adafactor's memory and
// factored second moments, Lion's sign updates against AdamW's, Muon's
// orthogonalized updates, Shampoo on a Kronecker-structured problem, and an
// exponential moving average of weights under noisy SGD. Everything is
// computed at build time from closed forms or a seeded generator.
import { gaussian, mulberry32 } from './datapipe';
import { matmul, symEig, transpose, type Mat } from './mathkit';

/**
 * Reddi et al.'s (2018) gradient sequence: C on every third step, −1 on the
 * others. Effective step size η/√v per step for Adam (β₁ = 0, no bias
 * correction, β₂ = 1/(1 + C²)) and AMSGrad (running maximum of v), η = 1.
 */
export function effectiveSteps(steps: number, C = 3) {
  const b2 = 1 / (1 + C * C);
  let v = 0;
  let vmax = 0;
  const adam: number[] = [];
  const ams: number[] = [];
  const grads: number[] = [];
  for (let t = 1; t <= steps; t++) {
    const g = t % 3 === 1 ? C : -1;
    v = b2 * v + (1 - b2) * g * g;
    vmax = Math.max(vmax, v);
    adam.push(1 / Math.sqrt(v));
    ams.push(1 / Math.sqrt(vmax));
    grads.push(g);
  }
  // signed movement per 3-step cycle (displacement −Σ step·g), averaged over the later cycles
  const drift = (s: number[]) => -s.slice(-30).reduce((a, st, i) => a + st * grads[grads.length - 30 + i], 0) / 10;
  return { adam, ams, adamDrift: drift(adam), amsDrift: drift(ams) };
}

/** Optimizer-state numbers kept for one m × n weight matrix. */
export const stateCounts = (m: number, n: number) => ({
  adamw: 2 * m * n,
  adafactorMomentum: m * n + m + n,
  adafactor: m + n,
  lion: m * n,
  shampoo: m * m + n * n,
  fullAdagrad: (m * n) ** 2,
});

/**
 * How well Adafactor's rank-1 estimate R·C / sum(R) reproduces a matrix of
 * mean squared gradients whose scale varies by row and by column (plus
 * noise): relative error of the factored estimate, and of a single global
 * mean for comparison.
 */
export function factoredError(m = 64, n = 96, seed = 4, noise = 0.3) {
  const r = mulberry32(seed);
  const rowScale = Array.from({ length: m }, () => Math.exp(gaussian(r)));
  const colScale = Array.from({ length: n }, () => Math.exp(gaussian(r)));
  const V = rowScale.map((a) => colScale.map((b) => a * b * Math.exp(noise * gaussian(r))));
  const R = V.map((row) => row.reduce((s, v) => s + v, 0));
  const Cs = colScale.map((_, j) => V.reduce((s, row) => s + row[j], 0));
  const tot = R.reduce((s, v) => s + v, 0);
  let errF = 0;
  let errM = 0;
  let norm = 0;
  const mean = tot / (m * n);
  for (let i = 0; i < m; i++)
    for (let j = 0; j < n; j++) {
      const est = (R[i] * Cs[j]) / tot;
      errF += (est - V[i][j]) ** 2;
      errM += (mean - V[i][j]) ** 2;
      norm += V[i][j] ** 2;
    }
  return { factored: Math.sqrt(errF / norm), mean: Math.sqrt(errM / norm) };
}

/**
 * Lion against AdamW on a noisy quadratic in d dimensions with curvatures
 * spread from 0.01 to 1: per-step RMS of the update direction (before the
 * learning rate) and loss. Lion's direction is a sign vector, so its RMS is 1.
 */
export function lionVsAdam(opts: { steps?: number; d?: number; noise?: number; lrAdam?: number; lrLion?: number; seed?: number } = {}) {
  const { steps = 400, d = 100, noise = 1, lrAdam = 0.05, lrLion = 0.01, seed = 6 } = opts;
  const h = Array.from({ length: d }, (_, i) => 0.01 * 100 ** (i / (d - 1)));
  const run = (kind: 'adam' | 'lion') => {
    const r = mulberry32(seed);
    const x = new Array(d).fill(1);
    const m = new Array(d).fill(0);
    const v = new Array(d).fill(0);
    const rms: number[] = [];
    const loss: number[] = [];
    for (let t = 1; t <= steps; t++) {
      const g = x.map((xi, i) => h[i] * xi + noise * Math.sqrt(h[i]) * gaussian(r));
      let u: number[];
      if (kind === 'adam') {
        for (let i = 0; i < d; i++) {
          m[i] = 0.9 * m[i] + 0.1 * g[i];
          v[i] = 0.999 * v[i] + 0.001 * g[i] * g[i];
        }
        u = m.map((mi, i) => mi / (1 - 0.9 ** t) / (Math.sqrt(v[i] / (1 - 0.999 ** t)) + 1e-8));
      } else {
        u = m.map((mi, i) => Math.sign(0.9 * mi + 0.1 * g[i]));
        for (let i = 0; i < d; i++) m[i] = 0.99 * m[i] + 0.01 * g[i];
      }
      const lr = kind === 'adam' ? lrAdam : lrLion;
      for (let i = 0; i < d; i++) x[i] -= lr * u[i];
      rms.push(Math.sqrt(u.reduce((s, ui) => s + ui * ui, 0) / d));
      loss.push(0.5 * x.reduce((s, xi, i) => s + h[i] * xi * xi, 0));
    }
    return { rms, loss };
  };
  return { adam: run('adam'), lion: run('lion') };
}

/** Singular values of a matrix (descending). */
export function singular(A: Mat): number[] {
  const G = A.length <= A[0].length ? matmul(A, transpose(A)) : matmul(transpose(A), A);
  return symEig(G)
    .values.map((v) => Math.sqrt(Math.max(0, v)))
    .sort((a, b) => b - a);
}

/**
 * Muon's orthogonalization: normalize by the Frobenius norm, then run five
 * Newton–Schulz steps X ← aX + b(XXᵀ)X + c(XXᵀ)²X with Jordan's coefficients
 * (3.4445, −4.7750, 2.0315), which push every singular value toward about 1.
 */
export function newtonSchulz(G: Mat, steps = 5): Mat {
  const [a, b, c] = [3.4445, -4.775, 2.0315];
  const fro = Math.sqrt(G.reduce((s, row) => s + row.reduce((t, v) => t + v * v, 0), 0));
  let X = G.map((row) => row.map((v) => v / (fro + 1e-7)));
  for (let k = 0; k < steps; k++) {
    const A = matmul(X, transpose(X));
    const B = matmul(A, A).map((row, i) => row.map((v, j) => b * A[i][j] + c * v));
    const BX = matmul(B, X);
    X = X.map((row, i) => row.map((v, j) => a * v + BX[i][j]));
  }
  return X;
}

/**
 * A momentum-like update matrix dominated by a few directions: a sum of a few
 * strong rank-one terms and weak noise (seeded), m × n.
 */
export function skewedUpdate(m = 48, n = 64, seed = 9): Mat {
  const r = mulberry32(seed);
  const M: Mat = Array.from({ length: m }, () => Array.from({ length: n }, () => 0.05 * gaussian(r)));
  const strengths = [8, 4, 2, 1];
  for (const s of strengths) {
    const u = Array.from({ length: m }, () => gaussian(r) / Math.sqrt(m));
    const w = Array.from({ length: n }, () => gaussian(r) / Math.sqrt(n));
    for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) M[i][j] += s * u[i] * w[j];
  }
  return M;
}

/** Stable rank: squared Frobenius norm over squared spectral norm. */
export const stableRank = (sv: number[]) => sv.reduce((s, v) => s + v * v, 0) / (sv[0] * sv[0]);

/** Symmetric matrix power via eigendecomposition. */
function symPow(S: Mat, p: number, eps = 1e-6): Mat {
  const { values, vectors } = symEig(S); // rows of `vectors` are eigenvectors
  const n = S.length;
  const out: Mat = Array.from({ length: n }, () => new Array(n).fill(0));
  values.forEach((lam, k) => {
    const s = Math.pow(Math.max(lam, 0) + eps, p);
    const q = vectors[k];
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) out[i][j] += s * q[i] * q[j];
  });
  return out;
}

/**
 * A matrix least-squares problem with Kronecker-structured curvature:
 * L(W) = ½‖A W B − C‖², A and B n × n with singular values spread from 1 to
 * spread, so the Hessian (BBᵀ) ⊗ (AᵀA) has condition number spread⁴. Loss per
 * step for gradient descent, diagonal AdaGrad and Shampoo (each with its own
 * step size).
 */
export function shampooRace(opts: { n?: number; spread?: number; steps?: number; seed?: number } = {}) {
  const { n = 8, spread = 4, steps = 200, seed = 2 } = opts;
  const r = mulberry32(seed);
  const orth = (): Mat => {
    const X = Array.from({ length: n }, () => Array.from({ length: n }, () => gaussian(r)));
    return symEig(matmul(X, transpose(X))).vectors; // rows: orthonormal eigenvectors
  };
  const svals = Array.from({ length: n }, (_, i) => spread ** (i / (n - 1)));
  const make = (): Mat => {
    const U = orth();
    const V = orth();
    return matmul(transpose(U).map((row) => row.map((v, j) => v * svals[j])), V);
  };
  const A = make();
  const B = make();
  const Wstar = Array.from({ length: n }, () => Array.from({ length: n }, () => gaussian(r)));
  const C = matmul(matmul(A, Wstar), B);
  const lossGrad = (W: Mat) => {
    const Rm = matmul(matmul(A, W), B).map((row, i) => row.map((v, j) => v - C[i][j]));
    const L = 0.5 * Rm.reduce((s, row) => s + row.reduce((t, v) => t + v * v, 0), 0);
    const G = matmul(matmul(transpose(A), Rm), transpose(B));
    return { L, G };
  };
  const zero = (): Mat => Array.from({ length: n }, () => new Array(n).fill(0));
  const runGd = (lr: number) => {
    let W = zero();
    const out: number[] = [];
    for (let t = 0; t <= steps; t++) {
      const { L, G } = lossGrad(W);
      out.push(L);
      W = W.map((row, i) => row.map((v, j) => v - lr * G[i][j]));
    }
    return out;
  };
  const runAdagrad = (lr: number) => {
    let W = zero();
    const S = zero();
    const out: number[] = [];
    for (let t = 0; t <= steps; t++) {
      const { L, G } = lossGrad(W);
      out.push(L);
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) S[i][j] += G[i][j] ** 2;
      W = W.map((row, i) => row.map((v, j) => v - (lr * G[i][j]) / (Math.sqrt(S[i][j]) + 1e-8)));
    }
    return out;
  };
  const runShampoo = (lr: number) => {
    let W = zero();
    let Lm: Mat = zero().map((row, i) => row.map((_, j) => (i === j ? 1e-4 : 0)));
    let Rm: Mat = zero().map((row, i) => row.map((_, j) => (i === j ? 1e-4 : 0)));
    const out: number[] = [];
    for (let t = 0; t <= steps; t++) {
      const { L, G } = lossGrad(W);
      out.push(L);
      const GGt = matmul(G, transpose(G));
      const GtG = matmul(transpose(G), G);
      Lm = Lm.map((row, i) => row.map((v, j) => v + GGt[i][j]));
      Rm = Rm.map((row, i) => row.map((v, j) => v + GtG[i][j]));
      const P = matmul(matmul(symPow(Lm, -0.25), G), symPow(Rm, -0.25));
      W = W.map((row, i) => row.map((v, j) => v - lr * P[i][j]));
    }
    return out;
  };
  const best = (runner: (lr: number) => number[], lrs: number[]) => {
    let bestRun: number[] = [];
    let bestLr = lrs[0];
    for (const lr of lrs) {
      const out = runner(lr);
      const fin = out[out.length - 1];
      if (Number.isFinite(fin) && (bestRun.length === 0 || fin < bestRun[bestRun.length - 1])) {
        bestRun = out;
        bestLr = lr;
      }
    }
    return { loss: bestRun, lr: bestLr };
  };
  const grid = [100, 30, 10, 3, 1, 0.3, 0.1, 0.03, 0.01, 0.003, 0.001];
  const top = Math.max(...singular(A)) ** 2 * Math.max(...singular(B)) ** 2;
  return {
    gd: best(runGd, [1.9, 1.5, 1, 0.3, 0.1].map((g) => g / top)),
    adagrad: best(runAdagrad, grid),
    shampoo: best(runShampoo, grid),
    kappa: spread ** 4,
  };
}

/**
 * Noisy SGD at a constant learning rate on a quadratic in d dimensions, with
 * exponential moving averages of the weights at two decay rates: loss of the
 * raw iterate and of each average, per step.
 */
export function emaRun(opts: { steps?: number; d?: number; lr?: number; noise?: number; decays?: number[]; seed?: number } = {}) {
  const { steps = 3000, d = 20, lr = 0.1, noise = 1, decays = [0.99, 0.999], seed = 8 } = opts;
  const r = mulberry32(seed);
  const h = Array.from({ length: d }, (_, i) => 0.1 + (0.9 * i) / (d - 1));
  const x = new Array(d).fill(3);
  const emas = decays.map(() => x.slice());
  const L = (w: number[]) => 0.5 * w.reduce((s, wi, i) => s + h[i] * wi * wi, 0);
  const raw: number[] = [L(x)];
  const avg: number[][] = decays.map(() => [L(x)]);
  for (let t = 1; t <= steps; t++) {
    for (let i = 0; i < d; i++) x[i] -= lr * (h[i] * x[i] + noise * gaussian(r));
    decays.forEach((a, k) => {
      for (let i = 0; i < d; i++) emas[k][i] = a * emas[k][i] + (1 - a) * x[i];
      avg[k].push(L(emas[k]));
    });
    raw.push(L(x));
  }
  return { raw, avg, decays };
}
