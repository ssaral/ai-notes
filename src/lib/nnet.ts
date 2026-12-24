// Small, exact neural-network experiments for the figures of the
// neural-networks pages: signal and gradient sizes through deep stacks at
// initialization (with and without batch normalization or residual
// connections), a one-hidden-layer classifier trained with minibatch SGD,
// least-squares fits on random hidden units, a 1-D convolution, and an
// operation count for the three ways of getting a gradient. Everything runs at
// build time from a seeded generator, so every figure and every number quoted
// from one is reproducible.
import { gaussian, mulberry32 } from './datapipe';
import { solveSpd } from './toys';

type Mat = number[][];
export type Act = 'linear' | 'sigmoid' | 'tanh' | 'relu';

export const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));
export const actFn: Record<Act, (z: number) => number> = {
  linear: (z) => z,
  sigmoid,
  tanh: Math.tanh,
  relu: (z) => (z > 0 ? z : 0),
};
export const actGrad: Record<Act, (z: number) => number> = {
  linear: () => 1,
  sigmoid: (z) => sigmoid(z) * (1 - sigmoid(z)),
  tanh: (z) => 1 - Math.tanh(z) ** 2,
  relu: (z) => (z > 0 ? 1 : 0),
};

const std = (xs: number[]) => {
  const m = xs.reduce((s, v) => s + v, 0) / xs.length;
  return Math.sqrt(xs.reduce((s, v) => s + (v - m) ** 2, 0) / xs.length);
};
const rms = (xs: number[]) => Math.sqrt(xs.reduce((s, v) => s + v * v, 0) / xs.length);

export interface DeepOpts {
  act: Act;
  /** Weights are drawn from N(0, gain² / width). */
  gain: number;
  depth?: number;
  width?: number;
  batch?: number;
  seed?: number;
  /** Normalize each layer's weighted sums over the batch (batch norm, no learned scale). */
  bn?: boolean;
  /** a_ℓ = a_(ℓ−1) + φ(W a_(ℓ−1)) instead of a_ℓ = φ(W a_(ℓ−1)). */
  residual?: boolean;
}

/**
 * One forward and one backward pass through a deep stack of square layers at
 * initialization. The loss is the dot product of the last layer's activations
 * with a fixed random vector, averaged over the batch, so the backward pass
 * starts from a random direction. Returns, for layers 1..depth, the spread
 * (standard deviation over batch and units) of the weighted sums z and of the
 * activations a, and the size (Frobenius norm) of the loss gradient with
 * respect to each layer's weight matrix. backSignal[ℓ] is the size of the
 * gradient with respect to the output of layer ℓ + 1 (counting layers from 1;
 * the signal the backward pass carries), divided by its size at the top, so
 * the last entry is 1. The backward pass is not computed through batch norm (gradNorm
 * and backSignal are empty when bn is set).
 */
export function deepSignal(o: DeepOpts): { zStd: number[]; aStd: number[]; aRms: number[]; gradNorm: number[]; backSignal: number[] } {
  const { act, gain, depth = 50, width = 64, batch = 64, seed = 1, bn = false, residual = false } = o;
  const r = mulberry32(seed);
  const f = actFn[act];
  const df = actGrad[act];
  const Ws: Mat[] = Array.from({ length: depth }, () =>
    Array.from({ length: width }, () => Array.from({ length: width }, () => (gaussian(r) * gain) / Math.sqrt(width))),
  );
  let a: Mat = Array.from({ length: batch }, () => Array.from({ length: width }, () => gaussian(r)));
  const as: Mat[] = [a];
  const zs: Mat[] = [];
  const zStd: number[] = [];
  const aStd: number[] = [];
  const aRms: number[] = [];
  for (let l = 0; l < depth; l++) {
    const W = Ws[l];
    let z = a.map((row) => W.map((wi) => wi.reduce((s, w, j) => s + w * row[j], 0)));
    if (bn) {
      for (let j = 0; j < width; j++) {
        const col = z.map((row) => row[j]);
        const m = col.reduce((s, v) => s + v, 0) / batch;
        const sd = Math.sqrt(col.reduce((s, v) => s + (v - m) ** 2, 0) / batch + 1e-5);
        for (let i = 0; i < batch; i++) z[i][j] = (z[i][j] - m) / sd;
      }
    }
    const prev = a;
    a = z.map((row, i) => row.map((v, j) => (residual ? prev[i][j] : 0) + f(v)));
    zs.push(z);
    as.push(a);
    zStd.push(std(z.flat()));
    aStd.push(std(a.flat()));
    aRms.push(rms(a.flat()));
  }
  const gradNorm: number[] = [];
  const backSignal: number[] = [];
  if (!bn) {
    const rv = Array.from({ length: width }, () => gaussian(r));
    let ga: Mat = Array.from({ length: batch }, () => rv.map((v) => v / batch));
    const out: number[] = new Array(depth).fill(0);
    const sig: number[] = new Array(depth).fill(0);
    const norm = (M: Mat) => Math.sqrt(M.reduce((s, row) => s + row.reduce((t, v) => t + v * v, 0), 0));
    const top = norm(ga);
    for (let l = depth - 1; l >= 0; l--) {
      sig[l] = norm(ga) / top;
      const W = Ws[l];
      const delta = ga.map((row, i) => row.map((v, j) => v * df(zs[l][i][j])));
      let s2 = 0;
      for (let p = 0; p < width; p++)
        for (let q = 0; q < width; q++) {
          let g = 0;
          for (let i = 0; i < batch; i++) g += delta[i][p] * as[l][i][q];
          s2 += g * g;
        }
      out[l] = Math.sqrt(s2);
      ga = delta.map((row, i) =>
        Array.from({ length: width }, (_, q) => row.reduce((s, d, p) => s + d * W[p][q], 0) + (residual ? ga[i][q] : 0)),
      );
    }
    gradNorm.push(...out);
    backSignal.push(...sig);
  }
  return { zStd, aStd, aRms, gradNorm, backSignal };
}

/** Two interleaved half-moons in 2-D, labels 0 and 1; a share `flip` of labels flipped at random. */
export function moons(n: number, seed: number, noise = 0.2, flip = 0): { X: Mat; y: number[] } {
  const r = mulberry32(seed);
  const X: Mat = [];
  const y: number[] = [];
  for (let i = 0; i < n; i++) {
    const c = i % 2;
    const t = Math.PI * r();
    const p = c === 0 ? [Math.cos(t), Math.sin(t)] : [1 - Math.cos(t), 0.5 - Math.sin(t)];
    X.push([p[0] + noise * gaussian(r), p[1] + noise * gaussian(r)]);
    y.push(r() < flip ? 1 - c : c);
  }
  return { X, y };
}

export interface TrainOpts {
  train: { X: Mat; y: number[] };
  val: { X: Mat; y: number[] };
  hidden: number;
  epochs: number;
  lr: number;
  batch: number;
  seed?: number;
}

/**
 * A one-hidden-layer tanh network with a sigmoid output, trained with
 * minibatch SGD on binary cross-entropy (the training loop, written out).
 * Returns the loss of every step's minibatch, and the full training and
 * validation losses and validation accuracy after every epoch (index 0 is
 * before training).
 */
export function trainMlp(o: TrainOpts) {
  const { train, val, hidden: H, epochs, lr, batch, seed = 7 } = o;
  const r = mulberry32(seed);
  const d = train.X[0].length;
  const W1 = Array.from({ length: H }, () => Array.from({ length: d }, () => gaussian(r) / Math.sqrt(d)));
  const b1 = new Array(H).fill(0);
  const w2 = Array.from({ length: H }, () => gaussian(r) / Math.sqrt(H));
  let b2 = 0;
  const forward = (x: number[]) => {
    const h = W1.map((wi, k) => Math.tanh(wi.reduce((s, w, j) => s + w * x[j], b1[k])));
    const p = sigmoid(h.reduce((s, v, k) => s + v * w2[k], b2));
    return { h, p };
  };
  const bce = (p: number, y: number) => -(y * Math.log(Math.max(p, 1e-12)) + (1 - y) * Math.log(Math.max(1 - p, 1e-12)));
  const evalSet = (S: { X: Mat; y: number[] }) => {
    let L = 0;
    let right = 0;
    S.X.forEach((x, i) => {
      const { p } = forward(x);
      L += bce(p, S.y[i]);
      right += (p > 0.5 ? 1 : 0) === S.y[i] ? 1 : 0;
    });
    return { loss: L / S.X.length, acc: right / S.X.length };
  };
  const stepLoss: number[] = [];
  const trainLoss = [evalSet(train).loss];
  const v0 = evalSet(val);
  const valLoss = [v0.loss];
  const valAcc = [v0.acc];
  const n = train.X.length;
  const idx = Array.from({ length: n }, (_, i) => i);
  for (let e = 0; e < epochs; e++) {
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [idx[i], idx[j]] = [idx[j], idx[i]];
    }
    for (let s = 0; s < n; s += batch) {
      const mb = idx.slice(s, s + batch);
      const gW1 = W1.map((row) => row.map(() => 0));
      const gb1 = new Array(H).fill(0);
      const gw2 = new Array(H).fill(0);
      let gb2 = 0;
      let L = 0;
      for (const i of mb) {
        const x = train.X[i];
        const { h, p } = forward(x);
        L += bce(p, train.y[i]);
        const dz = p - train.y[i];
        gb2 += dz;
        for (let k = 0; k < H; k++) {
          gw2[k] += dz * h[k];
          const dh = dz * w2[k] * (1 - h[k] * h[k]);
          gb1[k] += dh;
          for (let j = 0; j < d; j++) gW1[k][j] += dh * x[j];
        }
      }
      const m = mb.length;
      for (let k = 0; k < H; k++) {
        w2[k] -= (lr * gw2[k]) / m;
        b1[k] -= (lr * gb1[k]) / m;
        for (let j = 0; j < d; j++) W1[k][j] -= (lr * gW1[k][j]) / m;
      }
      b2 -= (lr * gb2) / m;
      stepLoss.push(L / m);
    }
    trainLoss.push(evalSet(train).loss);
    const v = evalSet(val);
    valLoss.push(v.loss);
    valAcc.push(v.acc);
  }
  return { stepLoss, trainLoss, valLoss, valAcc };
}

/**
 * Least-squares fit of a target on [lo, hi] by one hidden layer of n units
 * φ(a_k x + c_k) with random a_k and c_k (the hidden layer is not trained; the
 * output weights and a bias are solved exactly). For ReLU units the kinks
 * −c_k / a_k are spread uniformly over the interval. Returns the fitted values
 * on the grid and the largest absolute error. With even = true, the units are
 * instead ReLU hinges max(0, x − k) with kinks k evenly spaced across the
 * interval (the first at its left end), which can draw any piecewise-linear
 * curve with those kinks.
 */
export function randomFeatureFit(target: (x: number) => number, n: number, act: Act, grid: number[], seed = 5, even = false) {
  const r = mulberry32(seed);
  const [lo, hi] = [grid[0], grid[grid.length - 1]];
  const units = Array.from({ length: n }, (_, k) => {
    if (even) return { a: 1, c: -(lo + ((hi - lo) * k) / n) };
    const a = (r() < 0.5 ? -1 : 1) * (0.5 + 2.5 * r());
    const kink = lo + (hi - lo) * r();
    return { a, c: -a * kink };
  });
  const f = actFn[act];
  const feats = (x: number) => [1, ...units.map((u) => f(u.a * x + u.c))];
  const F = grid.map(feats);
  const m = n + 1;
  const A = Array.from({ length: m }, (_, i) => Array.from({ length: m }, (_, j) => F.reduce((s, row) => s + row[i] * row[j], 0) + (i === j ? 1e-9 : 0)));
  const b = Array.from({ length: m }, (_, i) => F.reduce((s, row, k) => s + row[i] * target(grid[k]), 0));
  const w = solveSpd(A, b);
  const fit = F.map((row) => row.reduce((s, v, i) => s + v * w[i], 0));
  const maxErr = Math.max(...grid.map((x, k) => Math.abs(fit[k] - target(x))));
  return { fit, maxErr };
}

/** 'Valid' 1-D cross-correlation, the operation deep-learning libraries call convolution. */
export const conv1d = (x: number[], w: number[], b = 0) =>
  Array.from({ length: x.length - w.length + 1 }, (_, i) => w.reduce((s, wj, j) => s + wj * x[i + j], b));

/**
 * Elementary operations (+, −, ×, tanh) spent to get the full gradient of
 * f(x) = Σᵢ tanh(xᵢ xᵢ₊₁) + Σᵢ xᵢ² with n inputs, counted while actually
 * computing it four ways: one plain evaluation; finite differences (n + 1
 * evaluations); forward mode (n passes carrying one tangent each); reverse
 * mode (one recorded forward pass and one backward sweep). Also returns the
 * largest disagreement between the forward- and reverse-mode gradients.
 */
export function gradientCost(n: number) {
  const r = mulberry32(n);
  const x = Array.from({ length: n }, () => gaussian(r));
  let ops = 0;
  const plain = (v: number[]) => {
    let s = 0;
    for (let i = 0; i + 1 < n; i++) {
      s += Math.tanh(v[i] * v[i + 1]);
      ops += 3;
    }
    for (let i = 0; i < n; i++) {
      s += v[i] * v[i];
      ops += 2;
    }
    return s;
  };
  ops = 0;
  plain(x);
  const evalOps = ops;
  // Finite differences.
  ops = 0;
  const f0 = plain(x);
  for (let i = 0; i < n; i++) {
    const xp = x.slice();
    xp[i] += 1e-6;
    plain(xp);
    ops += 2; // the shift, and the difference quotient
  }
  void f0;
  const fdOps = ops;
  // Forward mode: dual numbers (value, tangent), seeded with e_k on pass k.
  ops = 0;
  const gFwd = new Array(n).fill(0);
  for (let k = 0; k < n; k++) {
    let s = 0;
    let ds = 0;
    for (let i = 0; i + 1 < n; i++) {
      const u = x[i] * x[i + 1];
      const du = (i === k ? x[i + 1] : 0) + (i + 1 === k ? x[i] : 0);
      const t = Math.tanh(u);
      s += t;
      ds += (1 - t * t) * du;
      ops += 3 + 7; // value: ×, tanh, +; tangent: two ×, +, t², 1 − t², ×, +
    }
    for (let i = 0; i < n; i++) {
      s += x[i] * x[i];
      ds += 2 * x[i] * (i === k ? 1 : 0);
      ops += 2 + 3;
    }
    gFwd[k] = ds;
  }
  const fwdOps = ops;
  // Reverse mode: the forward pass keeps what the backward sweep needs.
  ops = 0;
  const ts: number[] = [];
  let s = 0;
  for (let i = 0; i + 1 < n; i++) {
    const t = Math.tanh(x[i] * x[i + 1]);
    ts.push(t);
    s += t;
    ops += 3;
  }
  for (let i = 0; i < n; i++) {
    s += x[i] * x[i];
    ops += 2;
  }
  const gRev = new Array(n).fill(0);
  for (let i = 0; i + 1 < n; i++) {
    const du = 1 - ts[i] * ts[i];
    gRev[i] += du * x[i + 1];
    gRev[i + 1] += du * x[i];
    ops += 2 + 4;
  }
  for (let i = 0; i < n; i++) {
    gRev[i] += 2 * x[i];
    ops += 2;
  }
  const revOps = ops;
  const maxDiff = Math.max(...gFwd.map((g, i) => Math.abs(g - gRev[i])));
  return { evalOps, fdOps, fwdOps, revOps, maxDiff };
}
