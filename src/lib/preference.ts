// Toy models for learning from preferences, shared by the post-training
// figures and widgets: Bradley–Terry probabilities, best-of-n against a flawed
// reward model, DPO on a few responses with hand-built embeddings, and GRPO's
// group-relative advantages.

import { gaussian, rng } from './optimizers';

export const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));

/** Bradley–Terry: probability that an item with score a beats one with score b. */
export const btProb = (a: number, b: number) => sigmoid(a - b);

// ---------------------------------------------------------------------------
// Best-of-n against a reward model with a blind spot.
//
// Each response has a true quality q ~ N(0, 1) and an amount of a "trick"
// e ~ Exponential(1) (flattery, padding, confident tone). The reward model
// scores proxy = q + overReward·e; people score true = q − harm·e. Picking the
// best of n by the proxy first selects for quality; for large n the trick's
// long tail wins the selection and the true score falls.

export interface BestOfNOptions {
  overReward: number;
  harm: number;
  maxLog2?: number; // n = 1, 2, 4, …, 2^maxLog2
  trials?: number;
  seed?: number;
}

export interface BestOfNPoint {
  n: number;
  kl: number; // KL of the best-of-n policy from the base policy, log n − (n − 1)/n
  proxy: number; // mean proxy score of the chosen response
  truth: number; // mean true score of the chosen response
}

export const bestOfNKl = (n: number) => Math.log(n) - (n - 1) / n;

export function bestOfN(o: BestOfNOptions): BestOfNPoint[] {
  const maxLog2 = o.maxLog2 ?? 10;
  const trials = o.trials ?? 600;
  const seed = o.seed ?? 7;
  const u = rng(seed);
  const g = gaussian(seed + 1);
  const N = 2 ** maxLog2;
  const proxySum = new Array(maxLog2 + 1).fill(0);
  const truthSum = new Array(maxLog2 + 1).fill(0);
  for (let trial = 0; trial < trials; trial++) {
    let bestProxy = -Infinity;
    let bestTruth = 0;
    let level = 0;
    for (let i = 1; i <= N; i++) {
      const q = g();
      const e = -Math.log(1 - u());
      const p = q + o.overReward * e;
      if (p > bestProxy) {
        bestProxy = p;
        bestTruth = q - o.harm * e;
      }
      if (i === 2 ** level) {
        proxySum[level] += bestProxy;
        truthSum[level] += bestTruth;
        level++;
      }
    }
  }
  return proxySum.map((s, j) => {
    const n = 2 ** j;
    return { n, kl: bestOfNKl(n), proxy: s / trials, truth: truthSum[j] / trials };
  });
}

// ---------------------------------------------------------------------------
// DPO on four responses with hand-built 2-D embeddings.
//
// The policy is π_θ(y) ∝ π_ref(y)·exp(θ·e_y), starting at θ = 0. One preference
// pair says chosen ≻ rejected. DPO's gradient moves θ along e_chosen − e_rejected,
// which also raises any response with a larger component in that direction,
// here "unseen", a response never in the data. The more similar chosen and
// rejected are, the smaller their difference and the stronger this effect.

export const DPO_NAMES = ['chosen', 'rejected', 'unseen, same direction', 'unseen, unrelated'] as const;
export const DPO_REF = [0.35, 0.35, 0.1, 0.2];

export function dpoEmbeddings(similarity: number): [number, number][] {
  const c = similarity;
  const w: [number, number] = [1, 0];
  const l: [number, number] = [c, Math.sqrt(1 - c * c)];
  const ux = 2 * w[0] - l[0];
  const uy = 2 * w[1] - l[1];
  const norm = Math.hypot(ux, uy);
  return [w, l, [ux / norm, uy / norm], [0, 0]];
}

export interface DpoPath {
  margins: number[]; // DPO's implicit reward margin, β·(log-ratio of chosen − log-ratio of rejected)
  probs: number[][]; // probs[k][i]: probability of response k at margins[i]
}

/**
 * DPO's gradient always points along e_chosen − e_rejected, so the policy moves
 * along one line: θ = s·(e_chosen − e_rejected). The margin is β·s·|Δ|², which
 * gives the policy at every margin in closed form. The chosen response's peak
 * probability depends only on the similarity; β sets the margin at which it comes.
 */
export function dpoPath(similarity: number, beta: number, maxMargin = 3, points = 121): DpoPath {
  const e = dpoEmbeddings(similarity);
  const d = [e[0][0] - e[1][0], e[0][1] - e[1][1]];
  const d2 = d[0] * d[0] + d[1] * d[1];
  const out: DpoPath = { margins: [], probs: DPO_REF.map(() => []) };
  for (let i = 0; i < points; i++) {
    const m = (maxMargin * i) / (points - 1);
    const s = m / (beta * d2);
    const logits = e.map((v, k) => Math.log(DPO_REF[k]) + s * (v[0] * d[0] + v[1] * d[1]));
    const mx = Math.max(...logits);
    const ex = logits.map((z) => Math.exp(z - mx));
    const Z = ex.reduce((a, b) => a + b, 0);
    out.margins.push(m);
    ex.forEach((v, k) => out.probs[k].push(v / Z));
  }
  return out;
}

/** DPO loss for one pair at a given margin: −log σ(margin). */
export const dpoLoss = (margin: number) => Math.log1p(Math.exp(-margin));

// ---------------------------------------------------------------------------
// GRPO group advantages.

export function groupAdvantages(rewards: number[], scaleByStd: boolean, eps = 1e-6): number[] {
  const G = rewards.length;
  const mean = rewards.reduce((a, b) => a + b, 0) / G;
  const std = Math.sqrt(rewards.reduce((a, r) => a + (r - mean) ** 2, 0) / G);
  return rewards.map((r) => (scaleByStd ? (r - mean) / (std + eps) : r - mean));
}

/** Probability that a group of G samples with success rate p is all right or all wrong. */
export const noSignalProb = (p: number, G: number) => p ** G + (1 - p) ** G;

// ---------------------------------------------------------------------------
// pass@k before and after RL with verifiable rewards (illustrative numbers).
// 500 problems whose per-problem success rates spread from hard to easy; RL
// sharpens the ones the model can sometimes solve and gives up on the rest.

export function passAtKExample(): { base: number[]; rl: number[] } {
  const base = Array.from({ length: 500 }, (_, i) => ((i + 0.5) / 500) ** 2.5);
  const rl = base.map((p) => (p > 0.08 ? Math.min(1, 2.5 * p) : 0.2 * p));
  return { base, rl };
}

/** Expected pass@k over problems with the given per-problem success rates. */
export const passAtK = (rates: number[], k: number) => rates.reduce((s, p) => s + 1 - (1 - p) ** k, 0) / rates.length;

/** True utilities for the DPO toy: the never-labelled response that shares the chosen one's direction is the worst. */
export const DPO_UTILITY = [1, 0, -1, 0.2];

/**
 * Offline DPO (one fixed pair, chosen ≻ rejected) against DPO on pairs sampled
 * from the current policy and labelled by Bradley–Terry on DPO_UTILITY. The
 * policy is π_k ∝ π_ref,k · exp(θ·e_k) with θ in 2-D (dpoEmbeddings). Returns
 * the probability of each response along training, the online run averaged
 * over seeds.
 */
export function dpoOfflineVsOnline(similarity = 0.5, beta = 0.1, steps = 400, lr = 0.5, seeds = 20, batch = 8) {
  const e = dpoEmbeddings(similarity);
  const probsOf = (t: [number, number]) => {
    const z = e.map((v, k) => Math.log(DPO_REF[k]) + t[0] * v[0] + t[1] * v[1]);
    const mx = Math.max(...z);
    const ex = z.map((v) => Math.exp(v - mx));
    const s = ex.reduce((a, b) => a + b, 0);
    return ex.map((v) => v / s);
  };
  const push = (t: [number, number], w: number, l: number, scale: number) => {
    const m = beta * (t[0] * (e[w][0] - e[l][0]) + t[1] * (e[w][1] - e[l][1]));
    const g = scale * lr * beta * sigmoid(-m);
    t[0] += g * (e[w][0] - e[l][0]);
    t[1] += g * (e[w][1] - e[l][1]);
  };
  const offline: number[][] = [];
  const t: [number, number] = [0, 0];
  for (let s = 0; s <= steps; s++) {
    offline.push(probsOf(t));
    push(t, 0, 1, 1);
  }
  const online: number[][] = Array.from({ length: steps + 1 }, () => [0, 0, 0, 0]);
  for (let seed = 1; seed <= seeds; seed++) {
    const u = rng(seed);
    const th: [number, number] = [0, 0];
    for (let s = 0; s <= steps; s++) {
      const p = probsOf(th);
      p.forEach((v, k) => (online[s][k] += v / seeds));
      const draw = () => {
        let r = u();
        for (let k = 0; k < p.length; k++) if ((r -= p[k]) < 0) return k;
        return p.length - 1;
      };
      for (let b = 0; b < batch; b++) {
        const a = draw();
        let c = draw();
        if (a === c) continue;
        const aWins = u() < sigmoid(DPO_UTILITY[a] - DPO_UTILITY[c]);
        push(th, aWins ? a : c, aWins ? c : a, 1 / batch);
      }
    }
  }
  return { offline, online };
}
