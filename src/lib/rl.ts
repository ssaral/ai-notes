// Small reinforcement-learning pieces shared by the post-training widgets and
// figures: a softmax policy over a handful of "responses" trained with
// REINFORCE (with or without a baseline), PPO's clipped objective, and the
// closed-form optimum of KL-regularized reward maximization.
import { gaussian, rng } from './optimizers';

/** Five candidate responses to one prompt: true mean reward and noise. */
export const ARMS = [
  { name: 'A', mean: 0.2 },
  { name: 'B', mean: 0.5 },
  { name: 'C', mean: 0.9 },
  { name: 'D', mean: 0.4 },
  { name: 'E', mean: 0.1 },
];
export const REWARD_NOISE = 0.3;

export const softmax = (z: number[]) => {
  const m = Math.max(...z);
  const e = z.map((v) => Math.exp(v - m));
  const s = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / s);
};

export interface BanditRun {
  expected: number[]; // expected reward of the policy after each step
  gradVar: number; // average variance of the gradient estimate (summed over logits)
  final: number[]; // final policy
}

/**
 * REINFORCE on the bandit: sample `batch` responses per step, score them,
 * and push up log-probabilities in proportion to (reward − baseline).
 * `offset` is added to every reward, which changes nothing about which
 * response is best but a lot about the variance without a baseline.
 */
export function reinforce(opts: { steps: number; batch: number; lr: number; baseline: 'none' | 'mean'; offset: number; seed: number }): BanditRun {
  const u = rng(opts.seed);
  const g = gaussian(opts.seed + 1000);
  const K = ARMS.length;
  let theta = new Array(K).fill(0);
  const expected: number[] = [];
  let varSum = 0;
  for (let t = 0; t < opts.steps; t++) {
    const p = softmax(theta);
    const picks: number[] = [];
    const rewards: number[] = [];
    for (let b = 0; b < opts.batch; b++) {
      let x = u();
      let k = 0;
      while (k < K - 1 && x > p[k]) {
        x -= p[k];
        k++;
      }
      picks.push(k);
      rewards.push(ARMS[k].mean + REWARD_NOISE * g() + opts.offset);
    }
    const base = opts.baseline === 'mean' ? rewards.reduce((a, b) => a + b, 0) / rewards.length : 0;
    // per-sample gradient of log p(k) wrt theta is onehot(k) − p
    const grads = picks.map((k, i) => p.map((pj, j) => ((j === k ? 1 : 0) - pj) * (rewards[i] - base)));
    const mean = p.map((_, j) => grads.reduce((s, gr) => s + gr[j], 0) / grads.length);
    varSum += p.reduce((s, _, j) => s + grads.reduce((a, gr) => a + (gr[j] - mean[j]) ** 2, 0) / grads.length, 0);
    theta = theta.map((v, j) => v + opts.lr * mean[j]);
    expected.push(softmax(theta).reduce((s, q, j) => s + q * ARMS[j].mean, 0));
  }
  return { expected, gradVar: varSum / opts.steps, final: softmax(theta) };
}

/** PPO's clipped surrogate for one action: min(ρA, clip(ρ, 1−ε, 1+ε)A). */
export const ppoObjective = (ratio: number, adv: number, eps: number) => Math.min(ratio * adv, Math.min(Math.max(ratio, 1 - eps), 1 + eps) * adv);

/** Does the clipped objective still pass a gradient at this ratio? */
export const ppoGradientFlows = (ratio: number, adv: number, eps: number) => (adv >= 0 ? ratio < 1 + eps : ratio > 1 - eps);

/** Closed-form optimum of E[r] − β KL(π‖π_ref): π* ∝ π_ref · exp(r / β). */
export function klOptimal(ref: number[], reward: number[], beta: number) {
  const logits = ref.map((p, i) => Math.log(p) + reward[i] / beta);
  const pi = softmax(logits);
  const kl = pi.reduce((s, q, i) => s + (q > 0 ? q * Math.log(q / ref[i]) : 0), 0);
  const er = pi.reduce((s, q, i) => s + q * reward[i], 0);
  return { pi, kl, expectedReward: er };
}

/** The reference model's probabilities and the reward for five candidate responses. */
export const KL_EXAMPLE = {
  names: ['helpful', 'hedging', 'off-topic', 'flattering', 'refusal'],
  ref: [0.3, 0.25, 0.2, 0.15, 0.1],
  reward: [1.0, 0.4, -1.0, 1.3, -0.5],
};
