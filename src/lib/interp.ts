// Small, exact models for the interpretability and frontier pages: Elhage et
// al.'s toy model of superposition, a sparse autoencoder that undoes it, the
// induction (match-and-copy) rule, integrated gradients on a saturating
// function, repeated sampling against compute, and entropy-based byte patches.

import { gaussian, rng } from './optimizers';

// ---------------------------------------------------------------------------
// Toy model of superposition: n features squeezed into d dimensions,
// x̂ = ReLU(Wᵀ W x + b), loss weighted by each feature's importance.

export interface ToyModel {
  W: number[][]; // d × n
  b: number[];
  loss: number;
}

export function trainSuperposition({ n = 5, d = 2, pOn = 0.1, steps = 4000, lr = 0.02, batch = 256, decay = 0.85, seed = 3 } = {}): ToyModel {
  const g = gaussian(seed);
  const u = rng(seed + 100);
  const W = Array.from({ length: d }, () => Array.from({ length: n }, () => g() * 0.3));
  const b = new Array(n).fill(0);
  const imp = Array.from({ length: n }, (_, i) => decay ** i);
  // Adam state
  const mW = W.map((r) => r.map(() => 0));
  const vW = W.map((r) => r.map(() => 0));
  const mb = b.map(() => 0);
  const vb = b.map(() => 0);
  const [b1, b2, eps] = [0.9, 0.999, 1e-8];
  let loss = 0;
  for (let step = 1; step <= steps; step++) {
    const gW = W.map((r) => r.map(() => 0));
    const gb = b.map(() => 0);
    loss = 0;
    for (let s = 0; s < batch; s++) {
      const x = Array.from({ length: n }, () => (u() < pOn ? u() : 0));
      const h = W.map((row) => row.reduce((acc, w, i) => acc + w * x[i], 0));
      for (let i = 0; i < n; i++) {
        const pre = W.reduce((acc, row, k) => acc + row[i] * h[k], 0) + b[i];
        const out = Math.max(0, pre);
        const err = out - x[i];
        loss += imp[i] * err * err;
        if (pre <= 0) continue;
        const dPre = (2 * imp[i] * err) / batch;
        gb[i] += dPre;
        // d pre / d W[k][i] via the output column, and via h_k = Σ_j W[k][j] x_j
        for (let k = 0; k < d; k++) {
          gW[k][i] += dPre * h[k];
          for (let j = 0; j < n; j++) gW[k][j] += dPre * W[k][i] * x[j];
        }
      }
    }
    loss /= batch;
    const c1 = 1 - b1 ** step;
    const c2 = 1 - b2 ** step;
    for (let k = 0; k < d; k++)
      for (let i = 0; i < n; i++) {
        mW[k][i] = b1 * mW[k][i] + (1 - b1) * gW[k][i];
        vW[k][i] = b2 * vW[k][i] + (1 - b2) * gW[k][i] ** 2;
        W[k][i] -= (lr * (mW[k][i] / c1)) / (Math.sqrt(vW[k][i] / c2) + eps);
      }
    for (let i = 0; i < n; i++) {
      mb[i] = b1 * mb[i] + (1 - b1) * gb[i];
      vb[i] = b2 * vb[i] + (1 - b2) * gb[i] ** 2;
      b[i] -= (lr * (mb[i] / c1)) / (Math.sqrt(vb[i] / c2) + eps);
    }
  }
  return { W, b, loss };
}

/** Length of each feature's direction; a feature counts as represented above 0.5. */
export const featureNorms = (m: ToyModel) => m.W[0].map((_, i) => Math.hypot(...m.W.map((row) => row[i])));

// ---------------------------------------------------------------------------
// A sparse autoencoder on 2-D activations that hold 5 sparse features along
// the corners of a pentagon (superposition by construction).

export const PENTAGON = Array.from({ length: 5 }, (_, i) => [Math.cos((2 * Math.PI * i) / 5 + Math.PI / 2), Math.sin((2 * Math.PI * i) / 5 + Math.PI / 2)]);

export function superposedSamples(count: number, pOn = 0.15, seed = 5) {
  const u = rng(seed);
  const out: number[][] = [];
  for (let s = 0; s < count; s++) {
    const h = [0, 0];
    for (let i = 0; i < 5; i++)
      if (u() < pOn) {
        const a = u();
        h[0] += a * PENTAGON[i][0];
        h[1] += a * PENTAGON[i][1];
      }
    out.push(h);
  }
  return out;
}

/** Train an SAE with m latents and an L1 penalty, with Adam; decoder rows kept at unit length. */
export function trainSae(data: number[][], { m = 10, lambda = 0.05, steps = 5000, lr = 0.01, batch = 256, seed = 11 } = {}) {
  const g = gaussian(seed);
  const u = rng(seed + 1);
  const norm = (v: number[]) => {
    const l = Math.hypot(...v) || 1;
    return v.map((x) => x / l);
  };
  const dec = Array.from({ length: m }, () => norm([g(), g()])); // m × 2
  const enc = dec.map((v) => [...v]); // m × 2, tied at start
  const bEnc = new Array(m).fill(0);
  const params = [enc, dec];
  const mom = params.map((P) => P.map(() => [0, 0]));
  const vel = params.map((P) => P.map(() => [0, 0]));
  const mB = new Array(m).fill(0);
  const vB = new Array(m).fill(0);
  const adam = (t: number, mo: number, ve: number) => (lr * (mo / (1 - 0.9 ** t))) / (Math.sqrt(ve / (1 - 0.999 ** t)) + 1e-8);
  for (let t = 1; t <= steps; t++) {
    const gEnc = enc.map(() => [0, 0]);
    const gDec = dec.map(() => [0, 0]);
    const gB = bEnc.map(() => 0);
    for (let s = 0; s < batch; s++) {
      const h = data[Math.floor(u() * data.length)];
      const pre = enc.map((e, j) => e[0] * h[0] + e[1] * h[1] + bEnc[j]);
      const f = pre.map((p) => Math.max(0, p));
      const rec = [0, 0];
      f.forEach((fj, j) => {
        rec[0] += fj * dec[j][0];
        rec[1] += fj * dec[j][1];
      });
      const err = [rec[0] - h[0], rec[1] - h[1]];
      for (let j = 0; j < m; j++) {
        gDec[j][0] += (2 * err[0] * f[j]) / batch;
        gDec[j][1] += (2 * err[1] * f[j]) / batch;
        if (pre[j] <= 0) continue;
        const df = (2 * (err[0] * dec[j][0] + err[1] * dec[j][1]) + lambda) / batch;
        gEnc[j][0] += df * h[0];
        gEnc[j][1] += df * h[1];
        gB[j] += df;
      }
    }
    [gEnc, gDec].forEach((G, p) => {
      for (let j = 0; j < m; j++)
        for (let c = 0; c < 2; c++) {
          mom[p][j][c] = 0.9 * mom[p][j][c] + 0.1 * G[j][c];
          vel[p][j][c] = 0.999 * vel[p][j][c] + 0.001 * G[j][c] ** 2;
          params[p][j][c] -= adam(t, mom[p][j][c], vel[p][j][c]);
        }
    });
    for (let j = 0; j < m; j++) {
      mB[j] = 0.9 * mB[j] + 0.1 * gB[j];
      vB[j] = 0.999 * vB[j] + 0.001 * gB[j] ** 2;
      bEnc[j] -= adam(t, mB[j], vB[j]);
      dec[j] = norm(dec[j]);
    }
  }
  return { dec, enc, bEnc };
}

/** For each true direction, the best cosine similarity with any learned direction. */
export const bestMatch = (truth: number[][], learned: number[][]) => truth.map((t) => Math.max(...learned.map((l) => t[0] * l[0] + t[1] * l[1])));

// ---------------------------------------------------------------------------
// The induction rule: attend to the token after the previous occurrence of the
// current token, and predict it.

export function inductionPredictions(tokens: string[]) {
  return tokens.map((tok, t) => {
    for (let j = t - 1; j >= 0; j--) if (tokens[j] === tok && j + 1 < tokens.length) return { from: j + 1, guess: tokens[j + 1] };
    return { from: -1, guess: null as string | null };
  });
}

// ---------------------------------------------------------------------------
// Attribution on F(x) = min(1, x₁ + x₂): the gradient at a saturated input is
// zero; integrated gradients from a zero baseline splits the output fairly.

export const satF = (x: number[]) => Math.min(1, x[0] + x[1]);
const satGrad = (x: number[]) => (x[0] + x[1] < 1 ? [1, 1] : [0, 0]);

export function integratedGradients(x: number[], baseline = [0, 0], steps = 1000) {
  const total = [0, 0];
  for (let s = 0; s < steps; s++) {
    const a = (s + 0.5) / steps;
    const g = satGrad(baseline.map((b, i) => b + a * (x[i] - b)));
    total[0] += g[0] / steps;
    total[1] += g[1] / steps;
  }
  return total.map((t, i) => (x[i] - baseline[i]) * t);
}
export const gradTimesInput = (x: number[]) => satGrad(x).map((g, i) => g * x[i]);

// ---------------------------------------------------------------------------
// Repeated sampling: coverage of 100 problems of spread-out difficulty against
// compute, for a small model (cost 1 per sample, never solves the hardest 40%)
// and a model 10 times larger (cost 10, never solves the hardest 10%).

const frac = (x: number) => x - Math.floor(x);
const difficulty = Array.from({ length: 100 }, (_, i) => frac((i + 1) * 0.6180339887498949));
export const smallRates = difficulty.map((d) => 0.9 * Math.max(0, 1 - d / 0.6) ** 2);
export const largeRates = difficulty.map((d) => 0.95 * Math.max(0, 1 - d / 0.9) ** 2);
export const coverage = (rates: number[], k: number) => rates.reduce((s, p) => s + 1 - (1 - p) ** k, 0) / rates.length;

// ---------------------------------------------------------------------------
// Entropy-based byte patches: a byte-bigram model fitted on one text; a new
// patch starts wherever the next byte is hard to predict.

export const PATCH_TEXT = 'the cat sat on the mat. the cat ate the rat. then the cat sat on the hat.';

export function byteEntropies(text = PATCH_TEXT) {
  const counts = new Map<string, Map<string, number>>();
  for (let i = 0; i + 1 < text.length; i++) {
    const row = counts.get(text[i]) ?? new Map<string, number>();
    row.set(text[i + 1], (row.get(text[i + 1]) ?? 0) + 1);
    counts.set(text[i], row);
  }
  // Entropy, in bits, of the next byte after each position.
  return [...text].map((ch) => {
    const row = counts.get(ch);
    if (!row) return 0;
    const total = [...row.values()].reduce((a, b) => a + b, 0);
    return -[...row.values()].reduce((s, c) => s + (c / total) * Math.log2(c / total), 0);
  });
}

/** Patch starts: position 0, and every position after one whose next-byte entropy exceeds the threshold. */
export function patchStarts(entropies: number[], threshold: number) {
  const starts = [0];
  for (let i = 0; i + 1 < entropies.length; i++) if (entropies[i] > threshold) starts.push(i + 1);
  return starts;
}
