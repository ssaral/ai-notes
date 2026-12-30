// Image generation (Phase 8): small, exact computations behind the figures,
// run at build time. Most use one-dimensional or two-dimensional toy data so
// that the quantities a real model would have to learn (scores, denoisers,
// velocities) can be computed exactly: what the figures show is the method
// itself, not the quality of a trained network.
import { gaussian, mulberry32 } from './datapipe';

const mean = (v: number[]) => v.reduce((s, x) => s + x, 0) / v.length;
const variance = (v: number[]) => { const m = mean(v); return mean(v.map((x) => (x - m) ** 2)); };
const npdf = (x: number, m: number, s: number) => Math.exp(-0.5 * ((x - m) / s) ** 2) / (s * Math.sqrt(2 * Math.PI));

// ---------- symmetric eigendecomposition (Jacobi) ----------

/** Eigenvalues and eigenvectors (columns) of a symmetric matrix by cyclic Jacobi rotations. */
export function eigSym(A0: number[][]) {
  const n = A0.length;
  const A = A0.map((r) => r.slice());
  const V: number[][] = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) off += A[p][q] ** 2;
    if (off < 1e-20) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      if (Math.abs(A[p][q]) < 1e-300) continue;
      const th = (A[q][q] - A[p][p]) / (2 * A[p][q]);
      const t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1));
      const c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) {
        const akp = A[k][p], akq = A[k][q];
        A[k][p] = c * akp - s * akq; A[k][q] = s * akp + c * akq;
      }
      for (let k = 0; k < n; k++) {
        const apk = A[p][k], aqk = A[q][k];
        A[p][k] = c * apk - s * aqk; A[q][k] = s * apk + c * aqk;
      }
      for (let k = 0; k < n; k++) {
        const vkp = V[k][p], vkq = V[k][q];
        V[k][p] = c * vkp - s * vkq; V[k][q] = s * vkp + c * vkq;
      }
    }
  }
  return { values: A.map((r, i) => r[i]), vectors: V };
}

function covariance(X: number[][]) {
  const d = X[0].length;
  const mu = Array.from({ length: d }, (_, j) => mean(X.map((x) => x[j])));
  const C = Array.from({ length: d }, (_, a) => Array.from({ length: d }, (_, b) => X.reduce((s, x) => s + (x[a] - mu[a]) * (x[b] - mu[b]), 0) / (X.length - 1)));
  return { mu, C };
}

// ---------- autoencoders ----------

/** 400 points in 10 dimensions that lie near a 3-dimensional subspace. */
export function lowDimData(n = 400, seed = 201) {
  const r = mulberry32(seed);
  const B = Array.from({ length: 3 }, () => Array.from({ length: 10 }, () => gaussian(r)));
  const scales = [3, 2, 1];
  return Array.from({ length: n }, () => {
    const z = scales.map((s) => s * gaussian(r));
    return Array.from({ length: 10 }, (_, j) => z.reduce((acc, zi, k) => acc + zi * B[k][j], 0) + 0.3 * gaussian(r));
  });
}

/**
 * Reconstruction error (mean squared error per coordinate) of PCA with k
 * components, and of a linear autoencoder with a k-dimensional bottleneck
 * trained by gradient descent from a random start. A linear autoencoder
 * trained to convergence spans the same subspace as PCA.
 */
export function autoencoderSweep(ks = [1, 2, 3, 4, 5, 6], steps = 3000, lr = 0.004, seed = 202) {
  const X = lowDimData();
  const { mu, C } = covariance(X);
  const Xc = X.map((x) => x.map((v, j) => v - mu[j]));
  const { values } = eigSym(C);
  const sorted = values.slice().sort((a, b) => b - a);
  const total = sorted.reduce((s, v) => s + v, 0);
  const d = 10, n = Xc.length;
  return ks.map((k) => {
    const pcaErr = (total - sorted.slice(0, k).reduce((s, v) => s + v, 0)) / d * ((n - 1) / n);
    const r = mulberry32(seed + k);
    const E = Array.from({ length: k }, () => Array.from({ length: d }, () => 0.1 * gaussian(r)));
    const D = Array.from({ length: d }, () => Array.from({ length: k }, () => 0.1 * gaussian(r)));
    let err = 0;
    for (let t = 0; t < steps; t++) {
      const gE = E.map((row) => row.map(() => 0));
      const gD = D.map((row) => row.map(() => 0));
      err = 0;
      for (const x of Xc) {
        const z = E.map((row) => row.reduce((s, w, j) => s + w * x[j], 0));
        const xh = D.map((row) => row.reduce((s, w, a) => s + w * z[a], 0));
        const e = xh.map((v, j) => v - x[j]);
        err += e.reduce((s, v) => s + v * v, 0);
        const back = Array.from({ length: k }, (_, a) => D.reduce((s, row, j) => s + row[a] * e[j], 0));
        for (let j = 0; j < d; j++) for (let a = 0; a < k; a++) gD[j][a] += (2 * e[j] * z[a]) / n;
        for (let a = 0; a < k; a++) for (let j = 0; j < d; j++) gE[a][j] += (2 * back[a] * x[j]) / n;
      }
      for (let j = 0; j < d; j++) for (let a = 0; a < k; a++) D[j][a] -= lr * gD[j][a];
      for (let a = 0; a < k; a++) for (let j = 0; j < d; j++) E[a][j] -= lr * gE[a][j];
    }
    return { k, pca: pcaErr, ae: err / (n * d) };
  });
}

// ---------- VAEs: the reparameterization trick ----------

/**
 * Two ways to estimate d/dμ E[f(z)] for z ~ N(μ, 1) with f(z) = z² (true value
 * 2μ): the score-function estimator f(z)(z − μ) and the reparameterized one
 * f′(μ + ε). Returns the per-sample variance of each, by Monte Carlo.
 */
export function gradientVariance(mus = [-3, -2, -1, 0, 1, 2, 3], n = 20000, seed = 211) {
  const r = mulberry32(seed);
  return mus.map((mu) => {
    const sf: number[] = [], rp: number[] = [];
    for (let i = 0; i < n; i++) {
      const eps = gaussian(r);
      const z = mu + eps;
      sf.push(z * z * (z - mu));
      rp.push(2 * z);
    }
    return { mu, scoreMean: mean(sf), scoreVar: variance(sf), reparamMean: mean(rp), reparamVar: variance(rp) };
  });
}

/** KL( N(μ, σ²) ‖ N(0, 1) ) = ½ (μ² + σ² − 1 − ln σ²), the VAE's regularizer for one latent dimension. */
export const klStdNormal = (mu: number, sigma: number) => 0.5 * (mu * mu + sigma * sigma - 1 - Math.log(sigma * sigma));

// ---------- vector quantization ----------

/** 2,000 points from a ring and two blobs in 2D. */
export function vqData(n = 2000, seed = 221) {
  const r = mulberry32(seed);
  return Array.from({ length: n }, (_, i) => {
    if (i % 2 === 0) { const t = 2 * Math.PI * r(); return [Math.cos(t) + 0.08 * gaussian(r), Math.sin(t) + 0.08 * gaussian(r)]; }
    return i % 4 === 1 ? [0.2 * gaussian(r), 0.2 * gaussian(r)] : [2 + 0.3 * gaussian(r), 1.5 + 0.3 * gaussian(r)];
  });
}

/** k-means codebooks of K vectors (k-means++ start); mean squared quantization error against bits per code, log2 K. */
export function codebookSweep(Ks = [2, 4, 8, 16, 32, 64, 128, 256], seed = 222) {
  const X = vqData();
  return Ks.map((K) => {
    const r = mulberry32(seed + K);
    const C: number[][] = [X[Math.floor(r() * X.length)].slice()];
    const d2 = (a: number[], b: number[]) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
    while (C.length < K) {
      const w = X.map((x) => Math.min(...C.map((c) => d2(x, c))));
      let u = r() * w.reduce((s, v) => s + v, 0);
      let i = 0;
      while (u > w[i]) { u -= w[i]; i++; }
      C.push(X[Math.min(i, X.length - 1)].slice());
    }
    let err = 0;
    for (let it = 0; it < 25; it++) {
      const sum = C.map(() => [0, 0, 0]);
      err = 0;
      for (const x of X) {
        let best = 0, bd = Infinity;
        C.forEach((c, j) => { const v = d2(x, c); if (v < bd) { bd = v; best = j; } });
        err += bd;
        sum[best][0] += x[0]; sum[best][1] += x[1]; sum[best][2]++;
      }
      C.forEach((c, j) => { if (sum[j][2]) { c[0] = sum[j][0] / sum[j][2]; c[1] = sum[j][1] / sum[j][2]; } });
    }
    return { K, bits: Math.log2(K), mse: err / X.length / 2, codebook: C };
  });
}

// ---------- GANs: why the original loss saturates ----------

/**
 * Data N(0, s²) against generator N(θ, s²) in 1D with the optimal
 * discriminator D*(x) = p_data / (p_data + p_g). Returns the Jensen-Shannon
 * divergence and the generator's gradient magnitude under the original
 * minimax loss E_g[log(1 − D*)] and the non-saturating loss −E_g[log D*],
 * by numerical integration and finite differences, with D* held fixed at the
 * optimum for the current generator.
 */
export function ganGradients(thetas = Array.from({ length: 31 }, (_, i) => 0.1 * 2 ** (i / 6)), s = 0.3) {
  const grid = Array.from({ length: 4001 }, (_, i) => -12 + (24 * i) / 4000);
  const dx = grid[1] - grid[0];
  // The discriminator is the optimal one for thD and is held fixed while the
  // generator's parameter th moves, as in training, where D is a separate network.
  const losses = (th: number, thD = th) => {
    let js = 0, mm = 0, ns = 0;
    for (const x of grid) {
      const pd = npdf(x, 0, s), pg = npdf(x, th, s), pgD = npdf(x, thD, s);
      const D = pd / (pd + pgD + 1e-300);
      const m = 0.5 * (pd + pg);
      if (pd > 0 && m > 0) js += 0.5 * pd * Math.log(pd / m) * dx;
      if (pg > 0 && m > 0) js += 0.5 * pg * Math.log(pg / m) * dx;
      mm += pg * Math.log(Math.max(1 - D, 1e-300)) * dx;
      ns += -pg * Math.log(Math.max(D, 1e-300)) * dx;
    }
    return { js, mm, ns };
  };
  return thetas.map((th) => {
    const h = 1e-3;
    const a = losses(th + h, th), b = losses(th - h, th), c = losses(th);
    return { theta: th, js: c.js, minimax: Math.abs((a.mm - b.mm) / (2 * h)), nonSat: Math.abs((a.ns - b.ns) / (2 * h)) };
  });
}

// ---------- diffusion: a 1D data distribution and its exact denoiser ----------

/** The toy data distribution: a mixture of two narrow Gaussians, weights w at means m, sd s. */
export const MIX = { w: [0.3, 0.7], m: [-1, 1], s: 0.1 };

/** DDPM's linear noise schedule (β from 1e-4 to 0.02 over T = 1,000 steps) and the cumulative ᾱ_t. */
export function linearSchedule(T = 1000, b0 = 1e-4, b1 = 0.02) {
  const beta = Array.from({ length: T }, (_, i) => b0 + ((b1 - b0) * i) / (T - 1));
  const abar: number[] = [];
  let p = 1;
  for (const b of beta) { p *= 1 - b; abar.push(p); }
  return { beta, abar };
}

/** Density of x_t = √ᾱ x_0 + √(1 − ᾱ) ε when x_0 follows MIX. */
export const noisedDensity = (x: number, abar: number, mix = MIX) =>
  mix.w.reduce((acc, w, k) => acc + w * npdf(x, Math.sqrt(abar) * mix.m[k], Math.sqrt(abar * mix.s ** 2 + 1 - abar)), 0);

/**
 * The exact posterior mean E[x_0 | x_t] (what a perfectly trained denoiser
 * outputs) for MIX, and the corresponding noise prediction ε̂.
 */
export function denoise(x: number, abar: number, mix = MIX) {
  const a = Math.sqrt(abar), s2 = mix.s ** 2, v = abar * s2 + 1 - abar;
  let num = 0, den = 0;
  mix.w.forEach((w, k) => {
    const lik = w * npdf(x, a * mix.m[k], Math.sqrt(v));
    const post = mix.m[k] + ((a * s2) / v) * (x - a * mix.m[k]);
    num += lik * post; den += lik;
  });
  const x0 = num / den;
  return { x0, eps: (x - a * x0) / Math.sqrt(1 - abar) };
}

/** Score ∇ log p_σ(x) of MIX convolved with N(0, σ²). */
export function mixScore(x: number, sigma: number, mix = MIX) {
  let num = 0, den = 0;
  mix.w.forEach((w, k) => {
    const v = mix.s ** 2 + sigma ** 2;
    const p = w * npdf(x, mix.m[k], Math.sqrt(v));
    num += p * (-(x - mix.m[k]) / v); den += p;
  });
  return num / den;
}

/**
 * Langevin sampling from MIX with exact scores, x ← x + η ∇log p_σ(x) + √(2η) z.
 * Plain: one small noise level (σ = 0.05, η = 0.001, 3,000 steps), started
 * from N(0, 1). Annealed (Song and Ermon, 2019): ten noise levels from 1 down
 * to 0.01, 100 steps each, with η proportional to σ².
 */
export function langevin(annealed: boolean, n = 3000, seed = 231) {
  const r = mulberry32(seed);
  return Array.from({ length: n }, () => {
    let x = gaussian(r);
    if (!annealed) {
      for (let t = 0; t < 3000; t++) x += 0.001 * mixScore(x, 0.05) + Math.sqrt(0.002) * gaussian(r);
      return x;
    }
    for (let i = 0; i < 10; i++) {
      const sig = 10 ** ((-2 * i) / 9);
      const eta = 2e-5 * (sig / 0.01) ** 2;
      for (let t = 0; t < 100; t++) x += eta * mixScore(x, sig) + Math.sqrt(2 * eta) * gaussian(r);
    }
    return x;
  });
}

/** Wasserstein-1 distance between a sample and MIX (via quantiles of a large reference sample). */
export function w1ToMix(xs: number[], seed = 241) {
  const r = mulberry32(seed);
  const ref = Array.from({ length: 20000 }, (_, i) => (r() < MIX.w[0] ? MIX.m[0] : MIX.m[1]) + MIX.s * gaussian(r) + 0 * i).sort((a, b) => a - b);
  const s = xs.slice().sort((a, b) => a - b);
  return mean(s.map((v, i) => Math.abs(v - ref[Math.floor(((i + 0.5) / s.length) * ref.length)])));
}

/**
 * Sampling from MIX with the exact denoiser using N steps on a subsequence of
 * the 1,000-step schedule: DDPM's ancestral (stochastic) update, or DDIM's
 * deterministic update (Song et al., 2020).
 */
export function sample(kind: 'ddpm' | 'ddim', steps: number, n = 2000, seed = 251, guide?: (x: number, abar: number) => number) {
  const { abar } = linearSchedule();
  const T = abar.length;
  const ts = Array.from({ length: steps }, (_, i) => Math.round(((steps - i) * T) / steps) - 1);
  const r = mulberry32(seed);
  return Array.from({ length: n }, () => {
    let x = gaussian(r);
    for (let i = 0; i < ts.length; i++) {
      const a = abar[ts[i]];
      const aPrev = i + 1 < ts.length ? abar[ts[i + 1]] : 1;
      const eps = guide ? guide(x, a) : denoise(x, a).eps;
      const x0 = (x - Math.sqrt(1 - a) * eps) / Math.sqrt(a);
      if (kind === 'ddim' || aPrev === 1) {
        x = Math.sqrt(aPrev) * x0 + Math.sqrt(1 - aPrev) * eps;
      } else {
        const beta = 1 - a / aPrev;
        const mu = (Math.sqrt(aPrev) * beta / (1 - a)) * x0 + (Math.sqrt(a / aPrev) * (1 - aPrev) / (1 - a)) * x;
        const v = ((1 - aPrev) / (1 - a)) * beta;
        x = mu + Math.sqrt(v) * gaussian(r);
      }
    }
    return x;
  });
}

/**
 * DDPM and DDIM against the number of steps: Wasserstein-1 distance of 2,000
 * samples to a large reference sample of MIX, averaged over `seeds` noise
 * draws. `floor` is the same distance for 2,000 exact samples of MIX: the
 * level below which differences are sampling noise.
 */
export function samplerSweep(stepsList = [2, 5, 10, 20, 50, 100, 250, 1000], seeds = 8) {
  const avg = (f: (s: number) => number) => mean(Array.from({ length: seeds }, (_, k) => f(251 + 17 * k)));
  const exact = (seed: number) => {
    const r = mulberry32(seed);
    return Array.from({ length: 2000 }, () => (r() < MIX.w[0] ? MIX.m[0] : MIX.m[1]) + MIX.s * gaussian(r));
  };
  const floor = avg((s) => w1ToMix(exact(s + 5)));
  return stepsList.map((steps) => ({
    steps,
    ddpm: avg((s) => w1ToMix(sample('ddpm', steps, 2000, s))),
    ddim: avg((s) => w1ToMix(sample('ddim', steps, 2000, s))),
    floor,
  }));
}

// ---------- classifier-free guidance ----------

/** Two overlapping classes: class 0 ~ N(−0.6, 0.5²), class 1 ~ N(0.6, 0.5²); the unconditional model is their 50/50 mix. */
export const CLASSES = [{ w: [1], m: [-0.6], s: 0.5 }, { w: [1], m: [0.6], s: 0.5 }];
export const UNCOND = { w: [0.5, 0.5], m: [-0.6, 0.6], s: 0.5 };

/**
 * DDIM sampling (50 steps) of class 1 with classifier-free guidance weight
 * w: ε̃ = (1 + w) ε_cond − w ε_uncond (Ho and Salimans, 2022). Returns the
 * share of samples on class 1's side (x > 0), their mean and sd.
 */
export function cfgSweep(ws = [0, 0.5, 1, 2, 4, 8]) {
  return ws.map((w) => {
    const xs = sample('ddim', 50, 3000, 261, (x, a) => (1 + w) * denoise(x, a, CLASSES[1]).eps - w * denoise(x, a, UNCOND).eps);
    return { w, share: xs.filter((x) => x > 0).length / xs.length, mean: mean(xs), sd: Math.sqrt(variance(xs)), xs };
  });
}

/** Histogram densities of samples on a grid of bins. */
export function histogram(xs: number[], lo: number, hi: number, bins: number) {
  const h = new Array(bins).fill(0);
  const w = (hi - lo) / bins;
  for (const x of xs) { const b = Math.floor((x - lo) / w); if (b >= 0 && b < bins) h[b]++; }
  return h.map((c, i) => [lo + (i + 0.5) * w, c / (xs.length * w)] as [number, number]);
}

// ---------- flow matching ----------

/** Target: four narrow Gaussians (sd 0.1) at (±2, ±2); source: N(0, I). */
export const FM_MODES = [[2, 2], [-2, 2], [-2, -2], [2, -2]];

/**
 * The exact marginal velocity of the straight-line interpolation
 * x_t = (1 − t) x_0 + t ε, with data x_0 at t = 0 and noise ε at t = 1
 * (the convention of the flow-matching page), independently paired:
 * v(x, t) = E[ε − x_0 | x_t = x].
 */
export function fmVelocity(x: number[], t: number, s = 0.1) {
  const v = (1 - t) ** 2 * s * s + t * t;
  let den = 0;
  const acc = [0, 0];
  for (const m of FM_MODES) {
    const d = [x[0] - (1 - t) * m[0], x[1] - (1 - t) * m[1]];
    const p = Math.exp(-(d[0] ** 2 + d[1] ** 2) / (2 * v));
    const eNoise = [(t / v) * d[0], (t / v) * d[1]];
    const eX0 = [m[0] + (((1 - t) * s * s) / v) * d[0], m[1] + (((1 - t) * s * s) / v) * d[1]];
    acc[0] += p * (eNoise[0] - eX0[0]); acc[1] += p * (eNoise[1] - eX0[1]); den += p;
  }
  return [acc[0] / den, acc[1] / den];
}

/** Euler integration of the flow ODE from noise (t = 1) down to data (t = 0) in N steps, returning the path. */
export function fmPath(noise: number[], steps: number) {
  const path = [noise.slice()];
  let x = noise.slice();
  for (let i = 0; i < steps; i++) {
    const t = 1 - i / steps;
    const v = fmVelocity(x, t);
    x = [x[0] - v[0] / steps, x[1] - v[1] / steps];
    path.push(x.slice());
  }
  return path;
}

/** Mean distance between an N-step Euler endpoint and the 1,000-step endpoint from the same start. */
export function fmStepError(stepsList = [1, 2, 4, 8, 16, 32, 64], n = 300, seed = 271) {
  const r = mulberry32(seed);
  const starts = Array.from({ length: n }, () => [gaussian(r), gaussian(r)]);
  const ref = starts.map((x) => fmPath(x, 1000).at(-1)!);
  return stepsList.map((steps) => ({
    steps,
    err: mean(starts.map((x, i) => { const e = fmPath(x, steps).at(-1)!; return Math.hypot(e[0] - ref[i][0], e[1] - ref[i][1]); })),
  }));
}

// ---------- architecture arithmetic ----------

/** Positions per image and attention pairs for a 512 × 512 image encoded with downsampling factor f. */
export function latentSizes(fs = [1, 2, 4, 8, 16, 32], side = 512) {
  return fs.map((f) => {
    const positions = (side / f) ** 2;
    return { f, positions, pairs: positions * positions };
  });
}

/**
 * A U-Net with 4 downsampling steps on a 256 × 256 input, 64 channels at the
 * top doubling at each level, two 3 × 3 convolutions per level: activations
 * (numbers per image) and convolution weights at each resolution.
 */
export function unetLevels(side = 256, c0 = 64, levels = 5) {
  return Array.from({ length: levels }, (_, i) => {
    const s = side / 2 ** i;
    const c = c0 * 2 ** i;
    const cin = i === 0 ? 3 : c / 2;
    const weights = 9 * cin * c + 9 * c * c;
    return { level: i, side: s, channels: c, activations: 2 * s * s * c, weights };
  });
}

/**
 * Tokens and forward FLOPs per layer for a transformer on a 32 × 32 × 4
 * latent (a 256 × 256 image after 8× downsampling) cut into p × p patches,
 * width d: 24 T d² for the dense layers plus 4 T² d for attention.
 */
export function ditPatches(ps = [2, 4, 8], d = 768, latent = 32) {
  return ps.map((p) => {
    const T = (latent / p) ** 2;
    return { p, tokens: T, flops: 24 * T * d * d + 4 * T * T * d };
  });
}

// ---------- evaluation: FID ----------

/**
 * Fréchet distance between two sets of feature vectors:
 * |μ₁ − μ₂|² + Tr(Σ₁ + Σ₂ − 2 (Σ₁ Σ₂)^½), with the trace of the matrix square
 * root computed from the eigenvalues of Σ₁^½ Σ₂ Σ₁^½.
 */
export function fid(A: number[][], B: number[][]) {
  const a = covariance(A), b = covariance(B);
  const ea = eigSym(a.C);
  const d = a.C.length;
  const sqrtA = Array.from({ length: d }, (_, i) => Array.from({ length: d }, (_, j) => ea.vectors.reduce((s, _r, k) => s + ea.vectors[i][k] * Math.sqrt(Math.max(ea.values[k], 0)) * ea.vectors[j][k], 0)));
  const mul = (X: number[][], Y: number[][]) => X.map((row) => Y[0].map((_, j) => row.reduce((s, v, k) => s + v * Y[k][j], 0)));
  const M = mul(mul(sqrtA, b.C), sqrtA);
  const tr = eigSym(M).values.reduce((s, v) => s + Math.sqrt(Math.max(v, 0)), 0);
  const trace = (X: number[][]) => X.reduce((s, r, i) => s + r[i], 0);
  const dm = a.mu.reduce((s, v, i) => s + (v - b.mu[i]) ** 2, 0);
  return dm + trace(a.C) + trace(b.C) - 2 * tr;
}

/**
 * FID between two samples of N feature vectors (d dimensions) drawn from the
 * same standard Gaussian, and from Gaussians whose means differ by δ in every
 * coordinate: the bias that small samples add.
 */
export function fidBias(Ns = [50, 100, 200, 500, 1000, 2000, 5000], d = 16, delta = 0.1, seed = 281) {
  const r = mulberry32(seed);
  const draw = (n: number, shift: number) => Array.from({ length: n }, () => Array.from({ length: d }, () => shift + gaussian(r)));
  return Ns.map((N) => ({ N, same: fid(draw(N, 0), draw(N, 0)), shifted: fid(draw(N, 0), draw(N, delta)), trueShifted: d * delta * delta }));
}

/** Sequential network evaluations to generate one image under several schemes. */
export function sequentialSteps() {
  return [
    { name: 'pixel by pixel, 256 × 256 × 3', steps: 256 * 256 * 3 },
    { name: 'tokens, 32 × 32 grid', steps: 32 * 32 },
    { name: 'tokens, 16 × 16 grid', steps: 16 * 16 },
    { name: 'diffusion, 50 steps', steps: 50 },
    { name: 'distilled sampler, 4 steps', steps: 4 },
  ];
}
