// Classic machine learning beyond the basics (Phase 7; src/lib/classic.ts is
// the older regression toolkit): small, exact
// implementations used by the figures, run at build time on seeded toy data.
// Decision trees (CART), bagging, random forests, gradient boosting, support
// vector machines (SMO), kernels and random features, k-nearest neighbours,
// naive Bayes, Gaussian mixtures with EM, t-SNE, Gaussian processes and
// matrix factorization by alternating least squares.
import { gaussian, mulberry32 } from './datapipe';

export type Pt = number[];
export interface Data { X: Pt[]; y: number[] }

// ---------- toy data ----------

/** Two interleaved half-moons in 2D, labels 0/1, with Gaussian noise. */
export function moons(n: number, noise: number, seed: number): Data {
  const r = mulberry32(seed);
  const X: Pt[] = [];
  const y: number[] = [];
  for (let i = 0; i < n; i++) {
    const c = i % 2;
    const t = Math.PI * r();
    const x = c === 0 ? [Math.cos(t), Math.sin(t)] : [1 - Math.cos(t), 0.5 - Math.sin(t)];
    X.push([x[0] + noise * gaussian(r), x[1] + noise * gaussian(r)]);
    y.push(c);
  }
  return { X, y };
}

/** Two concentric rings (inner = 1, outer = 0): not separable by any line. */
export function circles(n: number, noise: number, seed: number): Data {
  const r = mulberry32(seed);
  const X: Pt[] = [];
  const y: number[] = [];
  for (let i = 0; i < n; i++) {
    const c = i % 2;
    const t = 2 * Math.PI * r();
    const rad = c === 1 ? 0.45 : 1;
    X.push([rad * Math.cos(t) + noise * gaussian(r), rad * Math.sin(t) + noise * gaussian(r)]);
    y.push(c);
  }
  return { X, y };
}

/** Noisy 1D regression: y = sin(2x) + noise, x uniform on [-3, 3]. */
export function sine(n: number, noise: number, seed: number): Data {
  const r = mulberry32(seed);
  const X: Pt[] = [];
  const y: number[] = [];
  for (let i = 0; i < n; i++) {
    const x = -3 + 6 * r();
    X.push([x]);
    y.push(Math.sin(2 * x) + noise * gaussian(r));
  }
  return { X, y };
}

/** Two Gaussian blobs in 2D with labels -1/+1. */
export function blobs(n: number, sep: number, sd: number, seed: number): Data {
  const r = mulberry32(seed);
  const X: Pt[] = [];
  const y: number[] = [];
  for (let i = 0; i < n; i++) {
    const c = i % 2 === 0 ? 1 : -1;
    X.push([c * sep + sd * gaussian(r), c * sep * 0.6 + sd * gaussian(r)]);
    y.push(c);
  }
  return { X, y };
}

const mean = (v: number[]) => v.reduce((s, x) => s + x, 0) / v.length;
const mse = (a: number[], b: number[]) => a.reduce((s, x, i) => s + (x - b[i]) ** 2, 0) / a.length;
const acc = (p: number[], y: number[]) => p.reduce((s, x, i) => s + (x === y[i] ? 1 : 0), 0) / y.length;

// ---------- decision trees (CART) ----------

export type Node = { leaf: true; value: number } | { leaf: false; f: number; t: number; left: Node; right: Node };
export interface TreeOpts { task: 'class' | 'reg'; maxDepth: number; minLeaf?: number; mtry?: number; rand?: () => number }

/** Gini impurity of a set with a fraction p of class 1 (two classes). */
export const gini = (p: number) => 2 * p * (1 - p);

/**
 * Grow a binary tree greedily: at each node try every threshold on every
 * feature (or on mtry features drawn at random, for a random forest) and keep
 * the split that most reduces impurity (Gini for classification, squared
 * error for regression). Leaves hold the fraction of class 1 or the mean.
 */
export function growTree(X: Pt[], y: number[], o: TreeOpts, idx?: number[], depth = 0): Node {
  const ids = idx ?? X.map((_, i) => i);
  const ys = ids.map((i) => y[i]);
  const value = mean(ys);
  const minLeaf = o.minLeaf ?? 1;
  const pure = ys.every((v) => v === ys[0]);
  if (depth >= o.maxDepth || ids.length < 2 * minLeaf || pure) return { leaf: true, value };
  const p = X[0].length;
  let feats = [...Array(p).keys()];
  if (o.mtry && o.mtry < p) {
    const r = o.rand ?? Math.random;
    for (let i = p - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [feats[i], feats[j]] = [feats[j], feats[i]];
    }
    feats = feats.slice(0, o.mtry);
  }
  let best = { score: Infinity, f: -1, t: 0 };
  const n = ids.length;
  for (const f of feats) {
    const order = ids.slice().sort((a, b) => X[a][f] - X[b][f]);
    let sl = 0, sl2 = 0;
    let st = 0, st2 = 0;
    for (const i of order) { st += y[i]; st2 += y[i] * y[i]; }
    for (let k = 0; k < n - 1; k++) {
      const i = order[k];
      sl += y[i]; sl2 += y[i] * y[i];
      const nl = k + 1, nr = n - nl;
      if (nl < minLeaf || nr < minLeaf) continue;
      if (X[order[k]][f] === X[order[k + 1]][f]) continue;
      const sr = st - sl, sr2 = st2 - sl2;
      const score = o.task === 'class'
        ? nl * gini(sl / nl) + nr * gini(sr / nr)
        : (sl2 - (sl * sl) / nl) + (sr2 - (sr * sr) / nr);
      if (score < best.score - 1e-12) best = { score, f, t: (X[order[k]][f] + X[order[k + 1]][f]) / 2 };
    }
  }
  if (best.f < 0) return { leaf: true, value };
  const L = ids.filter((i) => X[i][best.f] <= best.t);
  const R = ids.filter((i) => X[i][best.f] > best.t);
  return { leaf: false, f: best.f, t: best.t, left: growTree(X, y, o, L, depth + 1), right: growTree(X, y, o, R, depth + 1) };
}

export function predictTree(node: Node, x: Pt): number {
  let n = node;
  while (!n.leaf) n = x[n.f] <= n.t ? n.left : n.right;
  return n.value;
}

export function countLeaves(node: Node): number {
  return node.leaf ? 1 : countLeaves(node.left) + countLeaves(node.right);
}

/** Predictions on a regular grid over [x0,x1]×[y0,y1], row by row from the top. */
export function grid2d(predict: (x: Pt) => number, x0: number, x1: number, y0: number, y1: number, nx: number, ny: number) {
  const out: number[][] = [];
  for (let j = 0; j < ny; j++) {
    const yy = y1 - ((j + 0.5) / ny) * (y1 - y0);
    const row: number[] = [];
    for (let i = 0; i < nx; i++) row.push(predict([x0 + ((i + 0.5) / nx) * (x1 - x0), yy]));
    out.push(row);
  }
  return out;
}

/** Train and test accuracy of trees of increasing depth on noisy moons. */
/**
 * Train and test accuracy against maximum depth on noisy two moons (noise 0.4),
 * averaged over `draws` training sets of 300 points, each tested on 2,000
 * fresh points; leaves are counted on the first draw.
 */
export function treeDepthCurve(depths = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15], draws = 5) {
  const sets = Array.from({ length: draws }, (_, s) => ({ train: moons(300, 0.4, 11 + 10 * s), test: moons(2000, 0.4, 12 + 10 * s) }));
  return depths.map((d) => {
    let train = 0, test = 0, leaves = 0;
    sets.forEach((S, s) => {
      const t = growTree(S.train.X, S.train.y, { task: 'class', maxDepth: d });
      const pr = (D: Data) => D.X.map((x) => (predictTree(t, x) > 0.5 ? 1 : 0));
      train += acc(pr(S.train), S.train.y) / draws;
      test += acc(pr(S.test), S.test.y) / draws;
      if (s === 0) leaves = countLeaves(t);
    });
    return { depth: d, leaves, train, test };
  });
}

// ---------- bagging ----------

/** Share of distinct examples in a bootstrap sample of size n: 1 − (1 − 1/n)^n. */
export const bootstrapUnique = (n: number) => 1 - (1 - 1 / n) ** n;

function bootstrap(n: number, r: () => number) {
  return Array.from({ length: n }, () => Math.floor(r() * n));
}

/**
 * Test error of bagged regression trees on the noisy sine, as trees are
 * added, against one fully grown tree; the average over B trees is the
 * bagged prediction.
 */
export function baggingCurve(B = 100, seed = 5) {
  const train = sine(80, 0.35, 21);
  const test = sine(1000, 0.35, 22);
  const truth = test.X.map((x) => Math.sin(2 * x[0]));
  const r = mulberry32(seed);
  const single = growTree(train.X, train.y, { task: 'reg', maxDepth: 30 });
  const singleTest = mse(test.X.map((x) => predictTree(single, x)), test.y);
  const sum = new Array(test.X.length).fill(0);
  const curve: { B: number; test: number; vsTruth: number }[] = [];
  const trees: Node[] = [];
  for (let b = 1; b <= B; b++) {
    const t = growTree(train.X, train.y, { task: 'reg', maxDepth: 30 }, bootstrap(train.X.length, r));
    trees.push(t);
    test.X.forEach((x, i) => (sum[i] += predictTree(t, x)));
    const pred = sum.map((s) => s / b);
    curve.push({ B: b, test: mse(pred, test.y), vsTruth: mse(pred, truth) });
  }
  const xs = Array.from({ length: 121 }, (_, i) => -3 + (6 * i) / 120);
  const fits = {
    xs,
    single: xs.map((x) => predictTree(single, [x])),
    bagged: xs.map((x) => mean(trees.map((t) => predictTree(t, [x])))),
  };
  return { singleTest, singleVsTruth: mse(test.X.map((x) => predictTree(single, x)), truth), curve, fits, train, noiseVar: 0.35 ** 2 };
}

// ---------- random forests ----------

/**
 * A regression problem with 10 features that all matter a little: y is a sum
 * of a smooth bump in each feature, plus noise.
 */
export function friedmanLike(n: number, seed: number): Data {
  const r = mulberry32(seed);
  const X: Pt[] = [];
  const y: number[] = [];
  for (let i = 0; i < n; i++) {
    const x = Array.from({ length: 10 }, () => r());
    X.push(x);
    y.push(x.reduce((s, v) => s + 2 * Math.sin(3 * v), 0) + 0.5 * gaussian(r));
  }
  return { X, y };
}

/**
 * Random forests on that problem for several values of mtry (features tried
 * at each split): test error, out-of-bag error, and the average correlation
 * between two trees' test predictions. mtry = 10 is plain bagging.
 */
export function forestSweep(mtrys = [1, 2, 3, 5, 10], B = 200, seed = 9) {
  const train = friedmanLike(200, 31);
  const test = friedmanLike(500, 32);
  return mtrys.map((m) => {
    const r = mulberry32(seed + m);
    const preds: number[][] = [];
    const oobSum = new Array(train.X.length).fill(0);
    const oobCnt = new Array(train.X.length).fill(0);
    for (let b = 0; b < B; b++) {
      const idx = bootstrap(train.X.length, r);
      const inBag = new Set(idx);
      const t = growTree(train.X, train.y, { task: 'reg', maxDepth: 30, minLeaf: 2, mtry: m, rand: r }, idx);
      preds.push(test.X.map((x) => predictTree(t, x)));
      train.X.forEach((x, i) => {
        if (!inBag.has(i)) { oobSum[i] += predictTree(t, x); oobCnt[i]++; }
      });
    }
    const avg = test.X.map((_, i) => mean(preds.map((p) => p[i])));
    const oobIdx = oobCnt.map((c, i) => (c > 0 ? i : -1)).filter((i) => i >= 0);
    const oob = mse(oobIdx.map((i) => oobSum[i] / oobCnt[i]), oobIdx.map((i) => train.y[i]));
    // Breiman's (2001, Section 11) correlation of the trees' residuals, y − tree(x),
    // across test points, averaged over pairs of the first 20 trees
    const corr = (a: number[], c: number[]) => {
      const ma = mean(a), mc = mean(c);
      let sab = 0, saa = 0, scc = 0;
      a.forEach((v, i) => { sab += (v - ma) * (c[i] - mc); saa += (v - ma) ** 2; scc += (c[i] - mc) ** 2; });
      return sab / Math.sqrt(saa * scc);
    };
    let cs = 0, k = 0;
    const resid = preds.slice(0, 20).map((p) => p.map((v, i) => test.y[i] - v));
    for (let i = 0; i < 20; i++) for (let j = i + 1; j < 20; j++) { cs += corr(resid[i], resid[j]); k++; }
    const singleTest = mean(preds.map((p) => mse(p, test.y)));
    return { mtry: m, test: mse(avg, test.y), oob, corr: cs / k, singleTree: singleTest };
  });
}

// ---------- gradient boosting ----------

/**
 * Gradient boosting for squared error with depth-2 trees: each round fits a
 * tree to the current residuals (the negative gradient) and adds a fraction
 * lr of it. Returns train and test error per round and snapshots of the fit.
 */
export function boostingRun(lr: number, rounds = 300, snaps = [1, 10, 100]) {
  const train = sine(150, 0.35, 41);
  const test = sine(1000, 0.35, 42);
  const F = new Array(train.X.length).fill(mean(train.y));
  const Ft = new Array(test.X.length).fill(mean(train.y));
  const xs = Array.from({ length: 121 }, (_, i) => -3 + (6 * i) / 120);
  const Fx = new Array(xs.length).fill(mean(train.y));
  const curve: { m: number; train: number; test: number }[] = [];
  const shots: Record<number, number[]> = {};
  for (let m = 1; m <= rounds; m++) {
    const res = train.y.map((v, i) => v - F[i]);
    const t = growTree(train.X, res, { task: 'reg', maxDepth: 2 });
    train.X.forEach((x, i) => (F[i] += lr * predictTree(t, x)));
    test.X.forEach((x, i) => (Ft[i] += lr * predictTree(t, x)));
    xs.forEach((x, i) => (Fx[i] += lr * predictTree(t, [x])));
    curve.push({ m, train: mse(F, train.y), test: mse(Ft, test.y) });
    if (snaps.includes(m)) shots[m] = Fx.slice();
  }
  return { curve, shots, xs, train };
}

// ---------- support vector machines (simplified SMO) ----------

export type Kernel = (a: Pt, b: Pt) => number;
export const linearK: Kernel = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
export const rbfK = (gamma: number): Kernel => (a, b) => Math.exp(-gamma * a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0));

/**
 * Train a soft-margin SVM by SMO: pairs of dual variables updated in closed
 * form, each time the pair that most violates the optimality conditions,
 * until none does. Labels are ±1. Returns the dual weights, the bias and a
 * predictor.
 */
export function svm(X: Pt[], y: number[], C: number, K: Kernel = linearK, eps = 1e-9, maxIters = 200000) {
  // SMO with the maximal violating pair (Keerthi et al.; the working-set rule
  // of LIBSVM), which converges to the exact optimum of the dual problem.
  const n = X.length;
  const Kc = X.map((p) => X.map((q) => K(p, q)));
  const a = new Array(n).fill(0);
  const G = new Array(n).fill(-1); // gradient of ½aᵀQa − Σa, with Q_ij = y_i y_j K_ij
  const up = (t: number) => (y[t] > 0 ? a[t] < C : a[t] > 0);
  const low = (t: number) => (y[t] > 0 ? a[t] > 0 : a[t] < C);
  let mUp = 0, mLow = 0;
  for (let it = 0; it < maxIters; it++) {
    let i = -1, j = -1;
    mUp = -Infinity;
    mLow = Infinity;
    for (let t = 0; t < n; t++) {
      const v = -y[t] * G[t];
      if (up(t) && v > mUp) { mUp = v; i = t; }
      if (low(t) && v < mLow) { mLow = v; j = t; }
    }
    if (i < 0 || j < 0 || mUp - mLow < eps) break;
    const quad = Math.max(Kc[i][i] + Kc[j][j] - 2 * Kc[i][j], 1e-12);
    // move a_i by y_i·s and a_j by −y_j·s, which keeps Σ a·y fixed
    let s = (mUp - mLow) / quad;
    s = Math.min(s, y[i] > 0 ? C - a[i] : a[i], y[j] > 0 ? a[j] : C - a[j]);
    a[i] += y[i] * s;
    a[j] -= y[j] * s;
    for (let t = 0; t < n; t++) G[t] += y[t] * s * (Kc[t][i] - Kc[t][j]);
  }
  const free = a.map((v, t) => (v > 1e-9 && v < C - 1e-9 ? t : -1)).filter((t) => t >= 0);
  const b = free.length ? mean(free.map((t) => -y[t] * G[t])) : (mUp + mLow) / 2;
  const sv = a.map((v, i) => (v > 1e-6 ? i : -1)).filter((i) => i >= 0);
  const predict = (x: Pt) => sv.reduce((s, i) => s + a[i] * y[i] * K(X[i], x), 0) + b;
  // primal weights for the linear kernel
  const w = X[0].map((_, d) => sv.reduce((s, i) => s + a[i] * y[i] * X[i][d], 0));
  return { alpha: a, b, sv, predict, w };
}

/** Linear SVMs on overlapping blobs with a small and a large C. */
export function svmMargins(Cs = [0.1, 10]) {
  const D = blobs(60, 1.1, 0.75, 51);
  return {
    data: D,
    fits: Cs.map((C) => {
      const m = svm(D.X, D.y, C);
      const norm = Math.hypot(m.w[0], m.w[1]);
      const inside = D.X.filter((x, i) => D.y[i] * m.predict(x) < 1 - 1e-6).length;
      const wrong = D.X.filter((x, i) => D.y[i] * m.predict(x) < 0).length;
      return { C, w: m.w, b: m.b, sv: m.sv, margin: 2 / norm, inside, wrong };
    }),
  };
}

// ---------- kernels ----------

/** An RBF-kernel SVM on two rings, and a linear one for comparison. */
export function kernelRings() {
  const train = circles(160, 0.08, 61);
  const test = circles(1000, 0.08, 62);
  const ys = train.y.map((v) => (v === 1 ? 1 : -1));
  const yt = test.y.map((v) => (v === 1 ? 1 : -1));
  const rbf = svm(train.X, ys, 10, rbfK(2));
  const lin = svm(train.X, ys, 10, linearK);
  const accOf = (p: (x: Pt) => number) => test.X.filter((x, i) => Math.sign(p(x)) === yt[i]).length / test.X.length;
  return { train, ys, rbf, accRbf: accOf(rbf.predict), accLin: accOf(lin.predict), nSv: rbf.sv.length };
}

/**
 * Random Fourier features (Rahimi and Recht, 2007): with D features
 * z(x) = √(2/D) cos(Wx + b), W ~ N(0, 2γ I) and b ~ U[0, 2π], z(x)·z(y)
 * approximates the RBF kernel exp(−γ|x − y|²). Mean absolute error over
 * pairs of points, against D.
 */
export function randomFeatureError(Ds = [5, 10, 20, 50, 100, 200, 500, 1000], gamma = 2, seed = 71) {
  const pts = circles(60, 0.08, 63).X;
  const K = rbfK(gamma);
  return Ds.map((D) => {
    const r = mulberry32(seed + D);
    const W = Array.from({ length: D }, () => [Math.sqrt(2 * gamma) * gaussian(r), Math.sqrt(2 * gamma) * gaussian(r)]);
    const bs = Array.from({ length: D }, () => 2 * Math.PI * r());
    const z = (x: Pt) => W.map((w, k) => Math.sqrt(2 / D) * Math.cos(w[0] * x[0] + w[1] * x[1] + bs[k]));
    const Z = pts.map(z);
    let e = 0, c = 0;
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
      e += Math.abs(Z[i].reduce((s, v, k) => s + v * Z[j][k], 0) - K(pts[i], pts[j]));
      c++;
    }
    return { D, err: e / c };
  });
}

// ---------- k-nearest neighbours ----------

export function knnPredict(X: Pt[], y: number[], k: number, x: Pt) {
  const d = X.map((p, i) => [p.reduce((s, v, j) => s + (v - x[j]) ** 2, 0), y[i]]);
  d.sort((a, b) => a[0] - b[0]);
  let s = 0;
  for (let i = 0; i < k; i++) s += d[i][1];
  return s / k;
}

/** Test error of k-NN on noisy moons against k. */
export function knnCurve(ks = [1, 3, 5, 9, 15, 25, 41, 61, 101, 151]) {
  const train = moons(200, 0.35, 81);
  const test = moons(1000, 0.35, 82);
  return {
    train,
    curve: ks.map((k) => ({
      k,
      test: 1 - acc(test.X.map((x) => (knnPredict(train.X, train.y, k, x) > 0.5 ? 1 : 0)), test.y),
      train: 1 - acc(train.X.map((x) => (knnPredict(train.X, train.y, k, x) > 0.5 ? 1 : 0)), train.y),
    })),
  };
}

/** Distance concentration: (farthest − nearest) / nearest from a random query to n uniform points, by dimension. */
export function distanceContrast(dims = [1, 2, 5, 10, 20, 50, 100, 300, 1000], n = 500, trials = 20, seed = 91) {
  const r = mulberry32(seed);
  return dims.map((d) => {
    let s = 0;
    for (let t = 0; t < trials; t++) {
      const q = Array.from({ length: d }, () => r());
      let lo = Infinity, hi = 0;
      for (let i = 0; i < n; i++) {
        let dist = 0;
        for (let j = 0; j < d; j++) dist += (r() - q[j]) ** 2;
        dist = Math.sqrt(dist);
        lo = Math.min(lo, dist);
        hi = Math.max(hi, dist);
      }
      s += (hi - lo) / lo;
    }
    return { d, contrast: s / trials };
  });
}

// ---------- naive Bayes ----------

/**
 * Bernoulli naive Bayes on synthetic "documents": 20 independent binary
 * features, each present with probability 0.6 in one class and 0.4 in the
 * other. Copying every feature r times breaks the independence assumption:
 * accuracy is unchanged but the predicted probabilities grow overconfident.
 * Returns accuracy, mean confidence and expected calibration error (10 bins).
 */
export function naiveBayesCopies(copies = [1, 2, 4, 8]) {
  const make = (n: number, seed: number) => {
    const r = mulberry32(seed);
    const X: number[][] = [];
    const y: number[] = [];
    for (let i = 0; i < n; i++) {
      const c = i % 2;
      X.push(Array.from({ length: 20 }, (_, j) => (r() < (c === 1 ? (j % 2 ? 0.6 : 0.4) : j % 2 ? 0.4 : 0.6) ? 1 : 0)));
      y.push(c);
    }
    return { X, y };
  };
  const train = make(400, 101);
  const test = make(4000, 102);
  return copies.map((k) => {
    const dup = (x: number[]) => x.flatMap((v) => new Array(k).fill(v));
    const Xtr = train.X.map(dup);
    const d = Xtr[0].length;
    // Laplace-smoothed per-class presence probabilities
    const theta = [0, 1].map((c) => {
      const rows = Xtr.filter((_, i) => train.y[i] === c);
      return Array.from({ length: d }, (_, j) => (rows.reduce((s, x) => s + x[j], 0) + 1) / (rows.length + 2));
    });
    const prior = [0.5, 0.5];
    const probs = test.X.map((x0) => {
      const x = dup(x0);
      const lp = [0, 1].map((c) => Math.log(prior[c]) + x.reduce((s, v, j) => s + Math.log(v ? theta[c][j] : 1 - theta[c][j]), 0));
      return 1 / (1 + Math.exp(lp[0] - lp[1]));
    });
    const pred = probs.map((p) => (p > 0.5 ? 1 : 0));
    const conf = probs.map((p) => Math.max(p, 1 - p));
    const bins = Array.from({ length: 10 }, () => ({ n: 0, c: 0, a: 0 }));
    conf.forEach((c, i) => {
      const b = Math.min(9, Math.floor((c - 0.5) / 0.05));
      bins[b].n++; bins[b].c += c; bins[b].a += pred[i] === test.y[i] ? 1 : 0;
    });
    const ece = bins.reduce((s, b) => s + (b.n ? (b.n / conf.length) * Math.abs(b.a / b.n - b.c / b.n) : 0), 0);
    return { copies: k, accuracy: acc(pred, test.y), confidence: mean(conf), ece };
  });
}

// ---------- Gaussian mixtures and EM ----------

type Gauss2 = { pi: number; mu: Pt; S: number[][] };

function pdf2(x: Pt, g: Gauss2) {
  const [[a, b], [, d]] = g.S;
  const det = a * d - b * b;
  const dx = x[0] - g.mu[0], dy = x[1] - g.mu[1];
  const q = (d * dx * dx - 2 * b * dx * dy + a * dy * dy) / det;
  return Math.exp(-0.5 * q) / (2 * Math.PI * Math.sqrt(det));
}

/** Points from three 2D Gaussians of different shapes. */
export function mixtureData(n = 300, seed = 111): Data {
  const r = mulberry32(seed);
  const comps = [
    { mu: [-2, 0], L: [[0.9, 0], [0.6, 0.35]] },
    { mu: [2, 1.5], L: [[0.35, 0], [0, 0.35]] },
    { mu: [1.5, -1.8], L: [[1.1, 0], [-0.4, 0.3]] },
  ];
  const X: Pt[] = [];
  const y: number[] = [];
  for (let i = 0; i < n; i++) {
    const k = i % 3;
    const c = comps[k];
    const z = [gaussian(r), gaussian(r)];
    X.push([c.mu[0] + c.L[0][0] * z[0] + c.L[0][1] * z[1], c.mu[1] + c.L[1][0] * z[0] + c.L[1][1] * z[1]]);
    y.push(k);
  }
  return { X, y };
}

/**
 * EM for a 3-component Gaussian mixture: the E-step computes each point's
 * responsibilities, the M-step refits weights, means and covariances to them.
 * Returns the log-likelihood after each iteration and the components at
 * chosen iterations.
 */
export function gmmEM(iters = 60, snaps = [0, 3, 60], seed = 7) {
  const D = mixtureData();
  const r = mulberry32(seed);
  const n = D.X.length;
  let comps: Gauss2[] = [0, 1, 2].map(() => ({ pi: 1 / 3, mu: D.X[Math.floor(r() * n)].slice(), S: [[1, 0], [0, 1]] }));
  const ll: number[] = [];
  const shots: Record<number, Gauss2[]> = {};
  const loglik = () => D.X.reduce((s, x) => s + Math.log(comps.reduce((t, g) => t + g.pi * pdf2(x, g), 0)), 0);
  if (snaps.includes(0)) shots[0] = JSON.parse(JSON.stringify(comps));
  for (let it = 1; it <= iters; it++) {
    const R = D.X.map((x) => {
      const w = comps.map((g) => g.pi * pdf2(x, g));
      const s = w.reduce((a, b) => a + b, 0);
      return w.map((v) => v / s);
    });
    comps = comps.map((_, k) => {
      const Nk = R.reduce((s, rr) => s + rr[k], 0);
      const mu = [0, 1].map((d) => R.reduce((s, rr, i) => s + rr[k] * D.X[i][d], 0) / Nk);
      const S = [[0, 0], [0, 0]];
      R.forEach((rr, i) => {
        const dx = [D.X[i][0] - mu[0], D.X[i][1] - mu[1]];
        for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) S[a][b] += (rr[k] * dx[a] * dx[b]) / Nk;
      });
      S[0][0] += 1e-6; S[1][1] += 1e-6;
      return { pi: Nk / n, mu, S };
    });
    ll.push(loglik());
    if (snaps.includes(it)) shots[it] = JSON.parse(JSON.stringify(comps));
  }
  return { data: D, ll, shots };
}

/** Points on the 2-sigma ellipse of a 2D Gaussian. */
export function ellipse(g: Gauss2, k = 2, m = 48) {
  const [[a, b], [, d]] = g.S;
  const tr = a + d, det = a * d - b * b;
  const l1 = tr / 2 + Math.sqrt((tr * tr) / 4 - det), l2 = tr / 2 - Math.sqrt(Math.max(0, (tr * tr) / 4 - det));
  const ang = Math.abs(b) < 1e-12 ? (a >= d ? 0 : Math.PI / 2) : Math.atan2(l1 - a, b);
  return Array.from({ length: m + 1 }, (_, i) => {
    const t = (2 * Math.PI * i) / m;
    const u = k * Math.sqrt(l1) * Math.cos(t), v = k * Math.sqrt(l2) * Math.sin(t);
    return [g.mu[0] + u * Math.cos(ang) - v * Math.sin(ang), g.mu[1] + u * Math.sin(ang) + v * Math.cos(ang)];
  });
}

// ---------- t-SNE ----------

/**
 * Three clusters in 10 dimensions: A tight (sd 0.3), B wide (sd 3), C medium
 * (sd 1); A and B 10 apart, C 50 away from both.
 */
export function clusterData(per = 50, seed = 121): Data {
  const r = mulberry32(seed);
  const centres = [new Array(10).fill(0), [10, ...new Array(9).fill(0)], [5, 50, ...new Array(8).fill(0)]];
  const sds = [0.3, 3, 1];
  const X: Pt[] = [];
  const y: number[] = [];
  for (let k = 0; k < 3; k++) for (let i = 0; i < per; i++) {
    X.push(centres[k].map((c) => c + sds[k] * gaussian(r)));
    y.push(k);
  }
  return { X, y };
}

/**
 * Exact t-SNE (van der Maaten and Hinton, 2008): Gaussian affinities with a
 * per-point bandwidth set by binary search to the target perplexity,
 * Student-t affinities in 2D, gradient descent with momentum and early
 * exaggeration.
 */
export function tsne(X: Pt[], perplexity = 30, iters = 750, seed = 5) {
  const n = X.length;
  const D = X.map((a) => X.map((b) => a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0)));
  const P = Array.from({ length: n }, () => new Array(n).fill(0));
  const H = Math.log(perplexity);
  for (let i = 0; i < n; i++) {
    let lo = 0, hi = Infinity, beta = 1;
    for (let t = 0; t < 60; t++) {
      let s = 0, sd = 0;
      for (let j = 0; j < n; j++) if (j !== i) { const v = Math.exp(-D[i][j] * beta); P[i][j] = v; s += v; sd += D[i][j] * v; }
      const h = Math.log(s) + (beta * sd) / s;
      for (let j = 0; j < n; j++) P[i][j] /= s;
      if (Math.abs(h - H) < 1e-5) break;
      if (h > H) { lo = beta; beta = hi === Infinity ? beta * 2 : (beta + hi) / 2; }
      else { hi = beta; beta = (beta + lo) / 2; }
    }
  }
  const Pj = P.map((row, i) => row.map((v, j) => Math.max((v + P[j][i]) / (2 * n), 1e-12)));
  const r = mulberry32(seed);
  let Y = X.map(() => [1e-4 * gaussian(r), 1e-4 * gaussian(r)]);
  let V = X.map(() => [0, 0]);
  for (let it = 0; it < iters; it++) {
    const ex = it < 100 ? 4 : 1;
    const mom = it < 250 ? 0.5 : 0.8;
    const num = Y.map((a) => Y.map((b) => 1 / (1 + (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2)));
    let Z = 0;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i !== j) Z += num[i][j];
    const G = Y.map((a, i) => {
      const g = [0, 0];
      for (let j = 0; j < n; j++) if (j !== i) {
        const m = 4 * (ex * Pj[i][j] - num[i][j] / Z) * num[i][j];
        g[0] += m * (a[0] - Y[j][0]);
        g[1] += m * (a[1] - Y[j][1]);
      }
      return g;
    });
    V = V.map((v, i) => [mom * v[0] - 200 * G[i][0], mom * v[1] - 200 * G[i][1]]);
    Y = Y.map((y, i) => [y[0] + V[i][0], y[1] + V[i][1]]);
    const c = [mean(Y.map((p) => p[0])), mean(Y.map((p) => p[1]))];
    Y = Y.map((p) => [p[0] - c[0], p[1] - c[1]]);
  }
  return Y;
}

/** First two principal components (power iteration with deflation). */
export function pca2(X: Pt[]) {
  const d = X[0].length;
  const mu = Array.from({ length: d }, (_, j) => mean(X.map((x) => x[j])));
  const Xc = X.map((x) => x.map((v, j) => v - mu[j]));
  const C = Array.from({ length: d }, (_, a) => Array.from({ length: d }, (_, b) => Xc.reduce((s, x) => s + x[a] * x[b], 0) / X.length));
  const comps: number[][] = [];
  for (let k = 0; k < 2; k++) {
    let v = Array.from({ length: d }, (_, i) => 1 + i * 0.01);
    for (let t = 0; t < 300; t++) {
      let w = C.map((row) => row.reduce((s, c, j) => s + c * v[j], 0));
      for (const u of comps) { const p = w.reduce((s, x, i) => s + x * u[i], 0); w = w.map((x, i) => x - p * u[i]); }
      const nrm = Math.hypot(...w);
      v = w.map((x) => x / nrm);
    }
    comps.push(v);
  }
  return Xc.map((x) => comps.map((u) => x.reduce((s, v, i) => s + v * u[i], 0)));
}

/** Root-mean-square distance of a cluster's points from their centre. */
export function spread(P: Pt[]) {
  const c = P[0].map((_, j) => mean(P.map((p) => p[j])));
  return Math.sqrt(mean(P.map((p) => p.reduce((s, v, j) => s + (v - c[j]) ** 2, 0))));
}

// ---------- Gaussian processes ----------

function cholesky(A: number[][]) {
  const n = A.length;
  const L = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) {
    let s = A[i][j];
    for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k];
    L[i][j] = i === j ? Math.sqrt(s) : s / L[j][j];
  }
  return L;
}
const solveL = (L: number[][], b: number[]) => {
  const x = b.slice();
  for (let i = 0; i < x.length; i++) { for (let k = 0; k < i; k++) x[i] -= L[i][k] * x[k]; x[i] /= L[i][i]; }
  return x;
};
const solveLT = (L: number[][], b: number[]) => {
  const x = b.slice();
  for (let i = x.length - 1; i >= 0; i--) { for (let k = i + 1; k < x.length; k++) x[i] -= L[k][i] * x[k]; x[i] /= L[i][i]; }
  return x;
};

/**
 * Gaussian-process regression with a squared-exponential kernel
 * k(x, x') = σf² exp(−(x − x')² / 2ℓ²) and noise σn² (Rasmussen and
 * Williams, 2006, eqs. 2.25-2.26, via a Cholesky factor as in Algorithm 2.1).
 */
export function gpPosterior(xs: number[], ys: number[], grid: number[], ell: number, sf = 1, sn = 0.1) {
  const k = (a: number, b: number) => sf * sf * Math.exp(-((a - b) ** 2) / (2 * ell * ell));
  const K = xs.map((a, i) => xs.map((b, j) => k(a, b) + (i === j ? sn * sn : 0)));
  const L = cholesky(K);
  const alpha = solveLT(L, solveL(L, ys));
  return grid.map((x) => {
    const ks = xs.map((a) => k(a, x));
    const m = ks.reduce((s, v, i) => s + v * alpha[i], 0);
    const v = solveL(L, ks);
    const varf = k(x, x) - v.reduce((s, t) => s + t * t, 0);
    return { x, mean: m, sd: Math.sqrt(Math.max(varf, 0)) };
  });
}

export const GP_POINTS = { x: [-2.6, -1.7, -0.9, 0.4, 1.1, 2.2], y: [] as number[] };
GP_POINTS.y = GP_POINTS.x.map((x) => Math.sin(2 * x) * 0.9 + 0.1 * x);

// ---------- matrix factorization ----------

/**
 * A ratings matrix of 60 users × 40 items with true rank 3 plus noise, 25%
 * observed. Alternating least squares with ridge penalty λ fits user and
 * item vectors of a given rank; returns train and test RMSE.
 */
export function mfSweep(ranks = [1, 2, 3, 4, 6, 8, 12], lambdas = [0.01, 1], seed = 131) {
  const r = mulberry32(seed);
  const U = 60, I = 40;
  const Pu = Array.from({ length: U }, () => [gaussian(r), gaussian(r), gaussian(r)]);
  const Qi = Array.from({ length: I }, () => [gaussian(r), gaussian(r), gaussian(r)]);
  const obs: [number, number, number][] = [];
  const hid: [number, number, number][] = [];
  for (let u = 0; u < U; u++) for (let i = 0; i < I; i++) {
    const v = Pu[u].reduce((s, a, k) => s + a * Qi[i][k], 0) + 0.3 * gaussian(r);
    (r() < 0.25 ? obs : hid).push([u, i, v]);
  }
  const fit = (rank: number, lam: number) => {
    const r2 = mulberry32(seed + rank);
    let P = Array.from({ length: U }, () => Array.from({ length: rank }, () => 0.1 * gaussian(r2)));
    let Q = Array.from({ length: I }, () => Array.from({ length: rank }, () => 0.1 * gaussian(r2)));
    const solve = (A: number[][], b: number[]) => {
      const L = cholesky(A);
      return solveLT(L, solveL(L, b));
    };
    const update = (fixed: number[][], count: number, rows: (e: [number, number, number]) => [number, number]) => {
      const A = Array.from({ length: count }, () => Array.from({ length: rank }, (_, a) => Array.from({ length: rank }, (_, b) => (a === b ? lam : 0))));
      const B = Array.from({ length: count }, () => new Array(rank).fill(0));
      for (const e of obs) {
        const [who, other] = rows(e);
        const f = fixed[other];
        for (let a = 0; a < rank; a++) { B[who][a] += f[a] * e[2]; for (let b = 0; b < rank; b++) A[who][a][b] += f[a] * f[b]; }
      }
      return A.map((M, w) => solve(M.map((row, a) => row.map((v, b) => v + (a === b ? 1e-9 : 0))), B[w]));
    };
    for (let t = 0; t < 30; t++) {
      P = update(Q, U, (e) => [e[0], e[1]]);
      Q = update(P, I, (e) => [e[1], e[0]]);
    }
    const rmse = (E: [number, number, number][]) => Math.sqrt(mean(E.map(([u, i, v]) => (P[u].reduce((s, a, k) => s + a * Q[i][k], 0) - v) ** 2)));
    return { train: rmse(obs), test: rmse(hid) };
  };
  return lambdas.map((lam) => ({ lambda: lam, rows: ranks.map((k) => ({ rank: k, ...fit(k, lam) })) }));
}
