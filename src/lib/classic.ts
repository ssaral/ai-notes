// Small, exact versions of classical machine-learning procedures for the
// figures of the learning-from-data pages: polynomial (basis-function)
// regression with and without an L2 penalty, the lasso, the bias-variance
// decomposition, learning curves, k-means, PCA, precision and recall on an
// imbalanced problem, held-out and cross-validated error estimates, and
// gradient descent on raw and standardized features. Everything is computed
// at build time from a seeded generator, so every figure and every number
// quoted from one is reproducible.
import { gaussian, mulberry32 } from './datapipe';
import { solveSpd } from './toys';
import { symEig } from './mathkit';

type Mat = number[][];

/** The target used throughout: one period of a sine on [0, 1]. */
export const sineTarget = (x: number) => Math.sin(2 * Math.PI * x);

/** n points with x uniform on [0, 1] and y = sin(2πx) + noise·N(0, 1). */
export function noisySine(n: number, seed: number, noise = 0.3): { x: number[]; y: number[] } {
  const r = mulberry32(seed);
  const x = Array.from({ length: n }, () => r());
  return { x, y: x.map((v) => sineTarget(v) + noise * gaussian(r)) };
}

/** n points at evenly spaced x = 0, 1/(n−1), ..., 1 with y = sin(2πx) + noise·N(0, 1). */
export function evenSine(n: number, seed: number, noise = 0.3): { x: number[]; y: number[] } {
  const r = mulberry32(seed);
  const x = Array.from({ length: n }, (_, i) => i / (n - 1));
  return { x, y: x.map((v) => sineTarget(v) + noise * gaussian(r)) };
}

/**
 * Polynomial features of degree `deg` for x in [0, 1]: 1, P₁(t), ..., P_deg(t),
 * Legendre polynomials of t = 2x − 1. They span exactly the same functions as
 * 1, x, ..., x^deg, but are far better conditioned, so high degrees can be
 * solved reliably in double precision.
 */
export function polyFeatures(x: number, deg: number): number[] {
  const t = 2 * x - 1;
  const P = [1, t];
  for (let k = 1; k < deg; k++) P.push(((2 * k + 1) * t * P[k] - k * P[k - 1]) / (k + 1));
  return P.slice(0, deg + 1);
}

/**
 * Least squares with an L2 penalty lam on every weight except the first
 * (the intercept): minimizes Σ (y − F w)² + lam Σ_{j≥1} w_j². lam = 0 is
 * ordinary least squares (a tiny 1e-10 keeps the solve stable when
 * features outnumber points).
 */
export function ridgeFit(F: Mat, y: number[], lam: number): number[] {
  const m = F[0].length;
  const A = Array.from({ length: m }, (_, i) =>
    Array.from({ length: m }, (_, j) => F.reduce((s, row) => s + row[i] * row[j], 0) + (i === j ? (i === 0 ? 1e-10 : lam + 1e-10) : 0)),
  );
  const b = Array.from({ length: m }, (_, i) => F.reduce((s, row, k) => s + row[i] * y[k], 0));
  return solveSpd(A, b);
}

export const predict = (w: number[], f: number[]) => f.reduce((s, v, i) => s + v * w[i], 0);

export const mse = (a: number[], b: number[]) => a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0) / a.length;

/** Training and test mean squared error of a degree-`deg` polynomial fit. */
export function polyErrors(train: { x: number[]; y: number[] }, test: { x: number[]; y: number[] }, deg: number, lam = 0) {
  const w = ridgeFit(train.x.map((v) => polyFeatures(v, deg)), train.y, lam);
  const f = (v: number) => predict(w, polyFeatures(v, deg));
  return { w, f, train: mse(train.x.map(f), train.y), test: mse(test.x.map(f), test.y) };
}

/**
 * Bias² and variance of a degree-`deg` polynomial fit to n evenly spaced noisy sine points,
 * averaged over a grid on [0, 1], estimated from `draws` independent training
 * sets. Also returns the first few fitted curves on the grid.
 */
export function biasVariance(deg: number, n: number, draws = 200, noise = 0.3, lam = 0) {
  const grid = Array.from({ length: 101 }, (_, i) => i / 100);
  const fits = Array.from({ length: draws }, (_, s) => {
    const d = evenSine(n, 500 + s, noise);
    const { f } = polyErrors(d, d, deg, lam);
    return grid.map(f);
  });
  const mean = grid.map((_, g) => fits.reduce((a, fit) => a + fit[g], 0) / draws);
  const bias2 = grid.reduce((a, x, g) => a + (mean[g] - sineTarget(x)) ** 2, 0) / grid.length;
  const variance = grid.reduce((a, _, g) => a + fits.reduce((b, fit) => b + (fit[g] - mean[g]) ** 2, 0) / draws, 0) / grid.length;
  return { grid, bias2, variance, noise2: noise * noise, examples: fits.slice(0, 20), mean };
}

/**
 * The lasso by cyclic coordinate descent: minimizes
 * (1/2n) Σ (y − b − F w)² + lam Σ |w_j| with an unpenalized intercept b.
 * Columns of F should be standardized. Returns the weights.
 */
export function lassoFit(F: Mat, y: number[], lam: number, iters = 2000): { b: number; w: number[] } {
  const n = F.length;
  const m = F[0].length;
  const w = new Array(m).fill(0);
  const ybar = y.reduce((a, v) => a + v, 0) / n;
  const r = y.map((v) => v - ybar);
  const colSq = Array.from({ length: m }, (_, j) => F.reduce((a, row) => a + row[j] * row[j], 0) / n);
  for (let it = 0; it < iters; it++) {
    let maxStep = 0;
    for (let j = 0; j < m; j++) {
      const rho = F.reduce((a, row, i) => a + row[j] * (r[i] + row[j] * w[j]), 0) / n;
      const wNew = Math.sign(rho) * Math.max(Math.abs(rho) - lam, 0) / colSq[j];
      const d = wNew - w[j];
      if (d !== 0) {
        for (let i = 0; i < n; i++) r[i] -= F[i][j] * d;
        w[j] = wNew;
        maxStep = Math.max(maxStep, Math.abs(d));
      }
    }
    if (maxStep < 1e-12) break;
  }
  return { b: ybar, w };
}

/** A regression problem with m standardized features of which only `active` matter. */
export function sparseRegression(n: number, m: number, active: number[], seed: number, noise = 0.5) {
  const r = mulberry32(seed);
  const F = Array.from({ length: n }, () => Array.from({ length: m }, () => gaussian(r)));
  const wTrue = Array.from({ length: m }, (_, j) => active[j] ?? 0);
  const y = F.map((row) => predict(wTrue, row) + noise * gaussian(r));
  // standardize columns
  for (let j = 0; j < m; j++) {
    const mu = F.reduce((a, row) => a + row[j], 0) / n;
    const sd = Math.sqrt(F.reduce((a, row) => a + (row[j] - mu) ** 2, 0) / n);
    for (const row of F) row[j] = (row[j] - mu) / sd;
  }
  return { F, y, wTrue };
}

/** Gaussian blobs in 2-D: `per` points around each centre, spread `sd`. */
export function blobs(centres: [number, number][], per: number, sd: number, seed: number): { X: Mat; label: number[] } {
  const r = mulberry32(seed);
  const X: Mat = [];
  const label: number[] = [];
  centres.forEach(([cx, cy], k) => {
    for (let i = 0; i < per; i++) {
      X.push([cx + sd * gaussian(r), cy + sd * gaussian(r)]);
      label.push(k);
    }
  });
  return { X, label };
}

/**
 * Lloyd's algorithm for k-means from given starting centroids. Returns the
 * centroids after each iteration (index 0 = start), the final assignment and
 * the within-cluster sum of squares after each iteration.
 */
export function kmeans(X: Mat, start: Mat, iters = 10) {
  let C = start.map((c) => [...c]);
  const history: Mat[] = [C.map((c) => [...c])];
  const sse: number[] = [];
  let assign: number[] = [];
  for (let it = 0; it < iters; it++) {
    assign = X.map((x) => {
      let best = 0;
      let bd = Infinity;
      C.forEach((c, k) => {
        const d = (x[0] - c[0]) ** 2 + (x[1] - c[1]) ** 2;
        if (d < bd) {
          bd = d;
          best = k;
        }
      });
      return best;
    });
    sse.push(X.reduce((a, x, i) => a + (x[0] - C[assign[i]][0]) ** 2 + (x[1] - C[assign[i]][1]) ** 2, 0));
    C = C.map((c, k) => {
      const pts = X.filter((_, i) => assign[i] === k);
      return pts.length ? [pts.reduce((a, p) => a + p[0], 0) / pts.length, pts.reduce((a, p) => a + p[1], 0) / pts.length] : c;
    });
    history.push(C.map((c) => [...c]));
  }
  return { history, assign, sse };
}

/** Principal axes of 2-D data: mean, eigenvalues (largest first) and unit eigenvectors of the covariance. */
export function pca2(X: Mat) {
  const n = X.length;
  const mu = [0, 1].map((j) => X.reduce((a, x) => a + x[j], 0) / n);
  const S = [0, 1].map((i) => [0, 1].map((j) => X.reduce((a, x) => a + (x[i] - mu[i]) * (x[j] - mu[j]), 0) / (n - 1)));
  // symEig returns eigenvalues in decreasing order, eigenvector k as vectors[k]
  const { values, vectors } = symEig(S);
  return { mu, values, vectors };
}

/**
 * An imbalanced detection problem: `nPos` positives with scores ~ N(sep, 1)
 * and `nNeg` negatives with scores ~ N(0, 1). For each threshold, precision,
 * recall, F1 and accuracy of the rule "score > threshold".
 */
export function prCurve(nPos: number, nNeg: number, sep: number, thresholds: number[], seed = 3) {
  const r = mulberry32(seed);
  const pos = Array.from({ length: nPos }, () => sep + gaussian(r));
  const neg = Array.from({ length: nNeg }, () => gaussian(r));
  return thresholds.map((t) => {
    const tp = pos.filter((s) => s > t).length;
    const fp = neg.filter((s) => s > t).length;
    const fn = nPos - tp;
    const tn = nNeg - fp;
    const precision = tp + fp ? tp / (tp + fp) : 1;
    const recall = tp / nPos;
    const f1 = precision + recall ? (2 * precision * recall) / (precision + recall) : 0;
    return { t, tp, fp, fn, tn, precision, recall, f1, accuracy: (tp + tn) / (nPos + nNeg) };
  });
}

/**
 * Winner's curse: k models that are all equally good (true accuracy `acc`)
 * are scored on a validation set of nVal examples and the best is kept.
 * Returns, for each k, the average validation score of the winner and its
 * average score on a fresh test set of nTest, over `reps` repeats.
 */
export function bestOfK(ks: number[], acc: number, nVal: number, nTest: number, reps = 400, seed = 9) {
  const r = mulberry32(seed);
  const score = (n: number) => {
    let c = 0;
    for (let i = 0; i < n; i++) if (r() < acc) c++;
    return c / n;
  };
  return ks.map((k) => {
    let v = 0;
    let t = 0;
    for (let rep = 0; rep < reps; rep++) {
      let best = -1;
      for (let i = 0; i < k; i++) best = Math.max(best, score(nVal));
      v += best;
      t += score(nTest);
    }
    return { k, val: v / reps, test: t / reps };
  });
}

/**
 * Error estimates for a fixed procedure (a degree-3 polynomial fit) on small
 * datasets of size n: a single 80/20 hold-out split, 5-fold and 10-fold
 * cross-validation. Over `reps` datasets, returns each estimate's mean and
 * spread, next to the true test error of the model fit on all n points
 * (measured on a large fresh sample).
 */
export function cvStudy(n = 40, reps = 300, deg = 3, noise = 0.3) {
  const big = noisySine(4000, 77, noise);
  const methods = { holdout: [] as number[], fold5: [] as number[], fold10: [] as number[], truth: [] as number[] };
  const kfold = (d: { x: number[]; y: number[] }, k: number) => {
    let tot = 0;
    for (let f = 0; f < k; f++) {
      const inF = (i: number) => i % k === f;
      const tr = { x: d.x.filter((_, i) => !inF(i)), y: d.y.filter((_, i) => !inF(i)) };
      const te = { x: d.x.filter((_, i) => inF(i)), y: d.y.filter((_, i) => inF(i)) };
      tot += polyErrors(tr, te, deg).test * te.x.length;
    }
    return tot / d.x.length;
  };
  for (let rep = 0; rep < reps; rep++) {
    const d = noisySine(n, 2000 + rep, noise);
    const cut = Math.round(0.8 * n);
    methods.holdout.push(polyErrors({ x: d.x.slice(0, cut), y: d.y.slice(0, cut) }, { x: d.x.slice(cut), y: d.y.slice(cut) }, deg).test);
    methods.fold5.push(kfold(d, 5));
    methods.fold10.push(kfold(d, 10));
    methods.truth.push(polyErrors(d, big, deg).test);
  }
  const stats = (v: number[]) => {
    const m = v.reduce((a, x) => a + x, 0) / v.length;
    return { mean: m, sd: Math.sqrt(v.reduce((a, x) => a + (x - m) ** 2, 0) / v.length) };
  };
  return {
    holdout: stats(methods.holdout),
    fold5: stats(methods.fold5),
    fold10: stats(methods.fold10),
    truth: stats(methods.truth),
    // spread of each estimate's error against the truth for the same dataset
    gap: {
      holdout: stats(methods.holdout.map((v, i) => v - methods.truth[i])),
      fold5: stats(methods.fold5.map((v, i) => v - methods.truth[i])),
      fold10: stats(methods.fold10.map((v, i) => v - methods.truth[i])),
    },
  };
}

/**
 * Full-batch gradient descent on least squares with two features, one of
 * them `scale` times larger than the other, run raw and after
 * standardizing; each run uses the step 1/λ_max for its own problem (λ_max
 * the largest curvature). Returns the excess loss (above the optimum) after
 * each step, and the condition number.
 */
export function scalingRuns(scale: number, steps: number, n = 200, seed = 4) {
  const r = mulberry32(seed);
  const X0 = Array.from({ length: n }, () => [gaussian(r), scale * gaussian(r)]);
  const y0 = X0.map((x) => 2 * x[0] + (0.5 / scale) * x[1] + 0.3 * gaussian(r));
  // centre features and target, which plays the role of an intercept
  const mx = [0, 1].map((j) => X0.reduce((a, x) => a + x[j], 0) / n);
  const my = y0.reduce((a, v) => a + v, 0) / n;
  const X = X0.map((x) => [x[0] - mx[0], x[1] - mx[1]]);
  const y = y0.map((v) => v - my);
  const run = (Z: Mat) => {
    const H = [0, 1].map((i) => [0, 1].map((j) => Z.reduce((a, z) => a + z[i] * z[j], 0) / n));
    const ev = symEig(H).values;
    const lmax = Math.max(...ev);
    const lmin = Math.min(...ev);
    const wOpt = solveSpd(H, [0, 1].map((i) => Z.reduce((a, z, k) => a + z[i] * y[k], 0) / n));
    const loss = (w: number[]) => Z.reduce((a, z, k) => a + (predict(w, z) - y[k]) ** 2, 0) / (2 * n);
    const best = loss(wOpt);
    const eta = 1 / lmax;
    let w = [0, 0];
    const out = [loss(w) - best];
    for (let t = 0; t < steps; t++) {
      const g = [0, 1].map((i) => Z.reduce((a, z, k) => a + (predict(w, z) - y[k]) * z[i], 0) / n);
      w = w.map((v, i) => v - eta * g[i]);
      out.push(loss(w) - best);
    }
    return { excess: out, kappa: lmax / lmin };
  };
  const sd = [0, 1].map((j) => Math.sqrt(X.reduce((a, x) => a + x[j] ** 2, 0) / n));
  return { raw: run(X), scaled: run(X.map((x) => [x[0] / sd[0], x[1] / sd[1]])) };
}
