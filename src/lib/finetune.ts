// Small, exact calculations for the fine-tuning pages: trainable-parameter
// counts for parameter-efficient methods, LoRA of several ranks fitting a
// low-rank weight change, 4-bit quantization grids and the memory of QLoRA,
// averaging and adding fine-tuned weights, and the statistics of best-of-n
// selection. Everything is computed at build time from closed forms or a
// seeded generator.
import { gaussian, mulberry32 } from './datapipe';

/** A Llama-2-7B-like shape: width 4,096, 32 layers, MLP width 11,008, 32,000-token vocabulary. */
export const SHAPE_7B = { d: 4096, layers: 32, dff: 11008, vocab: 32000 };

/** Trainable parameters for full fine-tuning and several parameter-efficient methods. */
export function peftCounts(s = SHAPE_7B) {
  const { d, layers, dff, vocab } = s;
  const full = layers * (4 * d * d + 3 * d * dff + 2 * d) + 2 * vocab * d + d;
  const loraQV = (r: number) => layers * 2 * r * (d + d);
  const loraAll = (r: number) => layers * (4 * r * (d + d) + 3 * r * (d + dff));
  const adapters = (m: number) => layers * 2 * (2 * d * m + m + d); // two bottleneck adapters per layer
  const prompt = (tokens: number) => tokens * d;
  return { full, loraQV8: loraQV(8), loraAll16: loraAll(16), adapters64: adapters(64), prompt20: prompt(20) };
}

/**
 * Fit a weight change with LoRA: a d × d linear map W0 is fine-tuned toward
 * W0 + ΔW*, where ΔW* has rank 4 (singular values 3, 2, 1.5, 1) plus small
 * full-rank noise. Train either the full ΔW or a rank-r product BA (B starts
 * at zero) by gradient descent on the squared error of N random inputs.
 * Returns the loss per step for each run.
 */
export function loraFit(opts: { d?: number; n?: number; steps?: number; lr?: number; ranks?: number[]; seed?: number } = {}) {
  const { d = 32, n = 256, steps = 600, lr = 0.2, ranks = [1, 2, 4, 8], seed = 3 } = opts;
  const r = mulberry32(seed);
  const g = () => gaussian(r);
  const unit = () => {
    const v = Array.from({ length: d }, g);
    const nv = Math.sqrt(v.reduce((s, x) => s + x * x, 0));
    return v.map((x) => x / nv);
  };
  const strengths = [3, 2, 1.5, 1];
  const target = Array.from({ length: d }, () => Array.from({ length: d }, () => (0.05 * g()) / Math.sqrt(d)));
  strengths.forEach((s) => {
    const u = unit();
    const v = unit();
    for (let i = 0; i < d; i++) for (let j = 0; j < d; j++) target[i][j] += s * u[i] * v[j];
  });
  const X = Array.from({ length: n }, () => Array.from({ length: d }, g));
  // loss of a change D: 1/(2n) Σ ‖(D − ΔW*) x‖²; gradient (D − ΔW*) Σx xᵀ / n
  const S = Array.from({ length: d }, (_, i) => Array.from({ length: d }, (_, j) => X.reduce((s, x) => s + x[i] * x[j], 0) / n));
  const lossGrad = (D: number[][]) => {
    const E = D.map((row, i) => row.map((v, j) => v - target[i][j]));
    const G = E.map((row) => S[0].map((_, j) => row.reduce((s, e, k) => s + e * S[k][j], 0)));
    let L = 0;
    for (let i = 0; i < d; i++) for (let j = 0; j < d; j++) L += 0.5 * E[i][j] * G[i][j];
    return { L, G };
  };
  const full = () => {
    let D = Array.from({ length: d }, () => new Array(d).fill(0));
    const out: number[] = [];
    for (let t = 0; t <= steps; t++) {
      const { L, G } = lossGrad(D);
      out.push(L);
      D = D.map((row, i) => row.map((v, j) => v - lr * G[i][j]));
    }
    return out;
  };
  const lora = (rank: number) => {
    let B = Array.from({ length: d }, () => new Array(rank).fill(0));
    let A = Array.from({ length: rank }, () => Array.from({ length: d }, () => g() / Math.sqrt(d)));
    const out: number[] = [];
    for (let t = 0; t <= steps; t++) {
      const D = B.map((row) => A[0].map((_, j) => row.reduce((s, b, k) => s + b * A[k][j], 0)));
      const { L, G } = lossGrad(D);
      out.push(L);
      const gB = G.map((row) => A.map((arow) => row.reduce((s, gv, j) => s + gv * arow[j], 0)));
      const gA = A.map((_, k) => G[0].map((_, j) => G.reduce((s, row, i) => s + B[i][k] * row[j], 0)));
      B = B.map((row, i) => row.map((v, k) => v - lr * gB[i][k]));
      A = A.map((row, k) => row.map((v, j) => v - lr * gA[k][j]));
    }
    return out;
  };
  return { full: full(), lora: ranks.map((k) => ({ rank: k, loss: lora(k) })), d };
}

/** Standard normal quantile (Acklam's rational approximation). */
export function normInv(p: number): number {
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155211686];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const dd = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  const pl = 0.02425;
  if (p < pl) {
    const q = Math.sqrt(-2 * Math.log(p));
    return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((dd[0] * q + dd[1]) * q + dd[2]) * q + dd[3]) * q + 1);
  }
  if (p > 1 - pl) return -normInv(1 - p);
  const q = p - 0.5;
  const rr = q * q;
  return ((((((a[0] * rr + a[1]) * rr + a[2]) * rr + a[3]) * rr + a[4]) * rr + a[5]) * q) / (((((b[0] * rr + b[1]) * rr + b[2]) * rr + b[3]) * rr + b[4]) * rr + 1);
}

/** 16 levels in [−1, 1]: evenly spaced (plain 4-bit), or at quantiles of a normal distribution (the idea behind NF4). */
export function grids() {
  const uniform = Array.from({ length: 16 }, (_, i) => -1 + (2 * i) / 15);
  const raw = Array.from({ length: 16 }, (_, i) => normInv((i + 0.5) / 16));
  const m = Math.max(...raw.map(Math.abs));
  const normal = raw.map((v) => v / m);
  return { uniform, normal };
}

/**
 * Quantize blocks of 64 normally distributed weights, each block scaled by its
 * largest absolute value, to the nearest of 16 levels; mean squared error
 * relative to the weights' variance, for both grids.
 */
export function gridError(blocks = 2000, size = 64, seed = 5) {
  const r = mulberry32(seed);
  const { uniform, normal } = grids();
  const nearest = (lv: number[], x: number) => lv.reduce((b, v) => (Math.abs(v - x) < Math.abs(b - x) ? v : b), lv[0]);
  let eu = 0;
  let en = 0;
  let tot = 0;
  for (let b = 0; b < blocks; b++) {
    const w = Array.from({ length: size }, () => gaussian(r));
    const s = Math.max(...w.map(Math.abs));
    for (const x of w) {
      eu += (x - s * nearest(uniform, x / s)) ** 2;
      en += (x - s * nearest(normal, x / s)) ** 2;
      tot += x * x;
    }
  }
  return { uniform: eu / tot, normal: en / tot };
}

/**
 * Memory, in GB, to fine-tune a model of nParams parameters: full fine-tuning
 * with 16-bit weights and gradients and an fp32 copy plus two Adam moments
 * (16 bytes per parameter); LoRA on 16-bit frozen weights; and 4-bit frozen
 * weights with a 32-bit scale per block of 64, or with QLoRA's double
 * quantization (8-bit scales, one 32-bit scale per 256 of them). Adapter and
 * activation memory left out.
 */
export function finetuneMemory(nParams: number) {
  const gb = (bits: number) => (nParams * bits) / 8 / 1e9;
  return {
    full16: gb(16 * 8),
    lora16: gb(16),
    q4: gb(4 + 32 / 64),
    q4dq: gb(4 + 8 / 64 + 32 / (64 * 256)),
    dqSaving: 32 / 64 - (8 / 64 + 32 / (64 * 256)),
  };
}

/**
 * Toy linear regression on 20 features, fine-tuned from a shared base (zero
 * weights) by gradient descent on small noisy samples. Soup: two fine-tunes of
 * the same task on different samples, and the test loss along the line between
 * them. Task arithmetic: task A's inputs use features 0-10 and task B's
 * features 9-19 (two shared); each task vector moves only the weights its
 * inputs touch, so adding both, scaled by λ, serves both tasks, with some
 * interference on the shared features.
 */
export function mergeToy(seed = 6) {
  const r = mulberry32(seed);
  const d = 20;
  const wA = Array.from({ length: d }, (_, i) => (i < 12 ? gaussian(r) : 0));
  const wB = Array.from({ length: d }, (_, i) => (i >= 8 ? gaussian(r) : 0));
  const sample = (w: number[], n: number, noise: number, support: (i: number) => boolean = () => true) => {
    const X = Array.from({ length: n }, () => Array.from({ length: d }, (_, i) => (support(i) ? gaussian(r) : 0)));
    const y = X.map((x) => x.reduce((s, xi, i) => s + xi * w[i], 0) + noise * gaussian(r));
    return { X, y };
  };
  // ridge-free least squares by gradient descent from zero (the shared base)
  const fit = ({ X, y }: { X: number[][]; y: number[] }) => {
    const w = new Array(d).fill(0);
    for (let t = 0; t < 2000; t++) {
      const g = new Array(d).fill(0);
      X.forEach((x, k) => {
        const e = x.reduce((s, xi, i) => s + xi * w[i], 0) - y[k];
        for (let i = 0; i < d; i++) g[i] += (e * x[i]) / X.length;
      });
      for (let i = 0; i < d; i++) w[i] -= 0.05 * g[i];
    }
    return w;
  };
  // expected squared error on fresh inputs drawn on a support, plus the noise variance
  const testLoss = (w: number[], truth: number[], support: (i: number) => boolean = () => true, noise = 1) =>
    w.reduce((s, wi, i) => s + (support(i) ? (wi - truth[i]) ** 2 : 0), 0) + noise * noise;
  const a1 = fit(sample(wA, 30, 1));
  const a2 = fit(sample(wA, 30, 1));
  const soup = Array.from({ length: 21 }, (_, i) => {
    const t = i / 20;
    return [t, testLoss(a1.map((v, j) => (1 - t) * v + t * a2[j]), wA)] as [number, number];
  });
  const inA = (i: number) => i < 11;
  const inB = (i: number) => i >= 9;
  const tA = fit(sample(wA, 60, 0.5, inA));
  const tB = fit(sample(wB, 60, 0.5, inB));
  const lams = Array.from({ length: 31 }, (_, i) => i * 0.05);
  const add = lams.map((l) => {
    const w = tA.map((v, j) => l * (v + tB[j]));
    return { l, a: testLoss(w, wA, inA, 0.5), b: testLoss(w, wB, inB, 0.5) };
  });
  const own = { a: testLoss(tA, wA, inA, 0.5), b: testLoss(tB, wB, inB, 0.5), base: { a: testLoss(new Array(d).fill(0), wA, inA, 0.5), b: testLoss(new Array(d).fill(0), wB, inB, 0.5) } };
  return { soup, add, own };
}

/** E[max of n standard normal draws], by numerical integration of x · n φ(x) Φ(x)^(n−1). */
export function expectedMax(n: number): number {
  const phi = (x: number) => Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
  let Phi = 0;
  let s = 0;
  const h = 0.002;
  for (let x = -10; x <= 10; x += h) {
    Phi += phi(x) * h;
    s += x * n * phi(x) * Phi ** (n - 1) * h;
  }
  return s;
}

/** Upper bound on the KL divergence of the best-of-n policy from the base policy, log n − (n − 1)/n (used by Gao et al., 2022, after Stiennon et al., 2020; an upper bound per Beirami et al., 2025). */
export const bestOfNKL = (n: number) => Math.log(n) - (n - 1) / n;
