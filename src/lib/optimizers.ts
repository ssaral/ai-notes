// Optimizer update rules on 2D surfaces, shared by figures and widgets.
// Each rule matches its concept page; noise is added to the gradient to
// imitate a minibatch estimate, drawn from a seeded generator so every run is
// reproducible.
import type { Vec } from './surfaces';

export type OptimizerId = 'gd' | 'momentum' | 'nesterov' | 'adagrad' | 'rmsprop' | 'adam';

export interface RunOptions {
  optimizer: OptimizerId;
  lr: number;
  steps: number;
  start: Vec;
  grad: (x: number, y: number) => Vec;
  /** Standard deviation of the noise added to each gradient component. */
  noise?: number;
  beta1?: number;
  beta2?: number;
  eps?: number;
  seed?: number;
  /** L2 penalty: adds l2 * θ to the gradient, before the optimizer sees it. */
  l2?: number;
  /** Decoupled weight decay (AdamW style): θ ← θ − lr · wd · θ after each step. */
  decoupledWd?: number;
}

export interface Run {
  points: Vec[];
  diverged: boolean;
}

/** Small, fast, seeded random generator (mulberry32). */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Standard normal samples from a seeded generator (Box-Muller). */
export function gaussian(seed: number) {
  const u = rng(seed);
  return () => {
    const a = Math.max(u(), 1e-12);
    const b = u();
    return Math.sqrt(-2 * Math.log(a)) * Math.cos(2 * Math.PI * b);
  };
}

export const OPTIMIZER_TITLES: Record<OptimizerId, string> = {
  gd: 'Gradient descent',
  momentum: 'Momentum',
  nesterov: 'Nesterov',
  adagrad: 'AdaGrad',
  rmsprop: 'RMSProp',
  adam: 'Adam',
};

export function runOptimizer(o: RunOptions): Run {
  const { optimizer, lr, steps, grad } = o;
  const noise = o.noise ?? 0;
  const b1 = o.beta1 ?? 0.9;
  const b2 = o.beta2 ?? 0.999;
  const eps = o.eps ?? 1e-8;
  const l2 = o.l2 ?? 0;
  const wd = o.decoupledWd ?? 0;
  const normal = gaussian(o.seed ?? 1);
  let [x, y] = o.start;
  let v: Vec = [0, 0]; // momentum buffer, or Adam's first moment
  let s: Vec = [0, 0]; // squared-gradient average (RMSProp, Adam)
  const points: Vec[] = [[x, y]];
  const noisyGrad = (px: number, py: number): Vec => {
    const [gx, gy] = grad(px, py);
    return [gx + noise * normal() + l2 * px, gy + noise * normal() + l2 * py];
  };
  for (let t = 1; t <= steps; t++) {
    let dx: number;
    let dy: number;
    if (optimizer === 'gd') {
      const [gx, gy] = noisyGrad(x, y);
      [dx, dy] = [lr * gx, lr * gy];
    } else if (optimizer === 'momentum') {
      const [gx, gy] = noisyGrad(x, y);
      v = [b1 * v[0] + gx, b1 * v[1] + gy];
      [dx, dy] = [lr * v[0], lr * v[1]];
    } else if (optimizer === 'nesterov') {
      const [gx, gy] = noisyGrad(x - lr * b1 * v[0], y - lr * b1 * v[1]);
      v = [b1 * v[0] + gx, b1 * v[1] + gy];
      [dx, dy] = [lr * v[0], lr * v[1]];
    } else if (optimizer === 'adagrad') {
      const [gx, gy] = noisyGrad(x, y);
      s = [s[0] + gx * gx, s[1] + gy * gy];
      [dx, dy] = [(lr * gx) / (Math.sqrt(s[0]) + eps), (lr * gy) / (Math.sqrt(s[1]) + eps)];
    } else if (optimizer === 'rmsprop') {
      const [gx, gy] = noisyGrad(x, y);
      s = [b2 * s[0] + (1 - b2) * gx * gx, b2 * s[1] + (1 - b2) * gy * gy];
      [dx, dy] = [(lr * gx) / (Math.sqrt(s[0]) + eps), (lr * gy) / (Math.sqrt(s[1]) + eps)];
    } else {
      const [gx, gy] = noisyGrad(x, y);
      v = [b1 * v[0] + (1 - b1) * gx, b1 * v[1] + (1 - b1) * gy];
      s = [b2 * s[0] + (1 - b2) * gx * gx, b2 * s[1] + (1 - b2) * gy * gy];
      const c1 = 1 - b1 ** t;
      const c2 = 1 - b2 ** t;
      [dx, dy] = [(lr * (v[0] / c1)) / (Math.sqrt(s[0] / c2) + eps), (lr * (v[1] / c1)) / (Math.sqrt(s[1] / c2) + eps)];
    }
    x -= dx + lr * wd * x;
    y -= dy + lr * wd * y;
    if (!Number.isFinite(x) || !Number.isFinite(y) || Math.abs(x) > 1e4 || Math.abs(y) > 1e4) {
      return { points, diverged: true };
    }
    points.push([x, y]);
  }
  return { points, diverged: false };
}
