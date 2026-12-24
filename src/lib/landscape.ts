// Small, exact calculations for the optimization-theory pages: gradient
// descent's convergence on convex functions of different conditioning, Newton
// and gradient descent on Rosenbrock's valley and near a saddle, how rarely a
// random symmetric matrix is positive definite as dimension grows, sharp and
// flat wells, the curvature a ReLU network's rescaling symmetry can create,
// and slices through the loss of a small trained network. Everything is
// computed at build time from closed forms or a seeded generator.
import { gaussian, mulberry32 } from './datapipe';
import { moons } from './nnet';
import { SURFACES } from './surfaces';

/**
 * Gradient descent with step 1/β on f(x, y) = ½(x² + κy²) (β = κ), from (1, 1):
 * the gap f − f* after each step. Each coordinate shrinks by (1 − λ/κ) per step.
 */
export function gdQuadraticGap(kappa: number, steps: number): number[] {
  let x = 1;
  let y = 1;
  const lr = 1 / kappa;
  const gaps = [0.5 * (x * x + kappa * y * y)];
  for (let t = 0; t < steps; t++) {
    x -= lr * x;
    y -= lr * kappa * y;
    gaps.push(0.5 * (x * x + kappa * y * y));
  }
  return gaps;
}

/**
 * Gradient descent on f(x) = x⁴/4 from x = 1 with step 1/3 (the curvature 3x²
 * is at most 3 on the path): convex and smooth there but not strongly convex
 * at its minimum, so the gap shrinks only polynomially.
 */
export function gdQuarticGap(steps: number): number[] {
  let x = 1;
  const gaps = [x ** 4 / 4];
  for (let t = 0; t < steps; t++) {
    x -= (1 / 3) * x ** 3;
    gaps.push(x ** 4 / 4);
  }
  return gaps;
}

const rosen = SURFACES.rosenbrock;
const rosenHess = (x: number, y: number): [[number, number], [number, number]] => [
  [2 - 400 * (y - x * x) + 800 * x * x, -400 * x],
  [-400 * x, 200],
];

/**
 * Newton's method with backtracking (halve the step until the loss decreases)
 * on Rosenbrock's function from (−1.2, 1), the classic start, against gradient
 * descent with the same backtracking. Returns f per iteration.
 */
export function rosenbrockRuns(iters: number, gdIters: number) {
  const start: [number, number] = [-1.2, 1];
  const solve = (H: number[][], g: number[]) => {
    const det = H[0][0] * H[1][1] - H[0][1] * H[1][0];
    return [(H[1][1] * g[0] - H[0][1] * g[1]) / det, (-H[1][0] * g[0] + H[0][0] * g[1]) / det];
  };
  const run = (dir: (x: number, y: number) => number[], n: number) => {
    let [x, y] = start;
    const fs = [rosen.f(x, y)];
    for (let t = 0; t < n; t++) {
      const d = dir(x, y);
      let a = 1;
      const f0 = rosen.f(x, y);
      while (rosen.f(x - a * d[0], y - a * d[1]) > f0 && a > 1e-12) a /= 2;
      x -= a * d[0];
      y -= a * d[1];
      fs.push(rosen.f(x, y));
    }
    return fs;
  };
  const newton = run((x, y) => solve(rosenHess(x, y), rosen.grad(x, y)), iters);
  const gd = run((x, y) => {
    const g = rosen.grad(x, y);
    return [0.002 * g[0], 0.002 * g[1]];
  }, gdIters);
  return { newton, gd };
}

/**
 * Near the saddle of f = ½x² − ½y² + y⁴/16 (saddle at the origin, minima at
 * y = ±2), from (1.5, 0.3): the y coordinate per iteration under gradient
 * descent (step 0.3), Newton's method, and the saddle-free variant that divides
 * by the absolute curvature (Dauphin et al., 2014).
 */
export function saddleRuns(iters: number) {
  const g = (y: number) => -y + y ** 3 / 4;
  const h = (y: number) => -1 + (3 * y * y) / 4;
  const run = (step: (y: number) => number) => {
    let y = 0.3;
    const ys = [y];
    for (let t = 0; t < iters; t++) {
      y = step(y);
      ys.push(y);
    }
    return ys;
  };
  return {
    gd: run((y) => y - 0.3 * g(y)),
    newton: run((y) => y - g(y) / h(y)),
    saddleFree: run((y) => y - g(y) / Math.abs(h(y))),
  };
}

/** Is a symmetric matrix positive definite? (Cholesky succeeds.) */
function isPosDef(A: number[][]): boolean {
  const n = A.length;
  const L = A.map((r) => r.map(() => 0));
  for (let i = 0; i < n; i++)
    for (let j = 0; j <= i; j++) {
      let s = A[i][j];
      for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k];
      if (i === j) {
        if (s <= 0) return false;
        L[i][i] = Math.sqrt(s);
      } else L[i][j] = s / L[j][j];
    }
  return true;
}

/**
 * The share of random symmetric n × n matrices (Gaussian entries, symmetrized)
 * that are positive definite: a cartoon of how often a random critical point
 * would be a minimum rather than a saddle, if its Hessian were random.
 */
export function posDefShare(n: number, samples: number, seed = 3): number {
  const r = mulberry32(seed + n);
  let hits = 0;
  for (let s = 0; s < samples; s++) {
    const A = Array.from({ length: n }, () => new Array(n).fill(0));
    for (let i = 0; i < n; i++)
      for (let j = 0; j <= i; j++) {
        const v = i === j ? Math.SQRT2 * gaussian(r) : gaussian(r);
        A[i][j] = v;
        A[j][i] = v;
      }
    if (isPosDef(A)) hits++;
  }
  return hits / samples;
}

/**
 * A one-dimensional training loss with two wells of equal depth, a sharp one
 * at w = −1.5 (width 0.15) and a flat one at w = 1.5 (width 0.8), and a test
 * loss that is the same curve shifted by delta: a cartoon of a test set whose
 * loss surface is slightly displaced from the training one.
 */
export const twoWells = (w: number) => 1 - 0.9 * Math.exp(-((w + 1.5) ** 2) / (2 * 0.15 ** 2)) - 0.9 * Math.exp(-((w - 1.5) ** 2) / (2 * 0.8 ** 2));

/**
 * The rescaling symmetry of a ReLU unit: f(x) = a·relu(b·x) is unchanged by
 * (a, b) → (a/c, c·b). On data y = 2·relu(x) (x on a grid in [−1, 1]) the mean
 * squared error is 0 along the curve ab = 2; the largest eigenvalue of its
 * Hessian in (a, b) at the point a = √2/c, b = √2·c grows like c² for large c.
 */
export function rescaledCurvature(c: number): number {
  const xs = Array.from({ length: 41 }, (_, i) => -1 + i / 20);
  const pos = xs.filter((x) => x > 0);
  const m = pos.reduce((s, x) => s + x * x, 0) / xs.length; // mean of relu(x)² over the grid
  const a = Math.SQRT2 / c;
  const b = Math.SQRT2 * c;
  // At a zero-residual point the Hessian of mean (a b r - y)² is 2 m [[b², ab], [ab, a²]].
  const H = [
    [2 * m * b * b, 2 * m * a * b],
    [2 * m * a * b, 2 * m * a * a],
  ];
  const tr = H[0][0] + H[1][1];
  const det = H[0][0] * H[1][1] - H[0][1] * H[1][0];
  return tr / 2 + Math.sqrt(Math.max(0, (tr * tr) / 4 - det));
}

/**
 * A 2-16-1 tanh network on two moons, trained by full-batch gradient descent;
 * returns the loss along the straight line from the initial to the trained
 * weights (alpha from −0.5 to 1.5), and along two random directions through
 * the trained weights, each rescaled unit by unit to the norm of that hidden
 * unit's trained weights (filter normalization, Li et al., 2018).
 */
export function netSlices(opts: { hidden?: number; steps?: number; lr?: number; seed?: number } = {}) {
  const { hidden: H = 16, steps = 3000, lr = 0.5, seed = 5 } = opts;
  const data = moons(200, seed);
  const r = mulberry32(seed + 100);
  // parameter layout per hidden unit k: [w_k1, w_k2, b_k, v_k]; then the output bias
  const P = 4 * H + 1;
  const theta0 = new Array(P).fill(0);
  for (let k = 0; k < H; k++) {
    theta0[4 * k] = gaussian(r) / Math.SQRT2;
    theta0[4 * k + 1] = gaussian(r) / Math.SQRT2;
    theta0[4 * k + 3] = gaussian(r) / Math.sqrt(H);
  }
  const lossGrad = (th: number[], wantGrad: boolean) => {
    const g = wantGrad ? new Array(P).fill(0) : null;
    let L = 0;
    const n = data.X.length;
    data.X.forEach((x, i) => {
      const h = Array.from({ length: H }, (_, k) => Math.tanh(th[4 * k] * x[0] + th[4 * k + 1] * x[1] + th[4 * k + 2]));
      const z = h.reduce((s, v, k) => s + v * th[4 * k + 3], th[P - 1]);
      const p = 1 / (1 + Math.exp(-z));
      const y = data.y[i];
      L += -(y * Math.log(Math.max(p, 1e-12)) + (1 - y) * Math.log(Math.max(1 - p, 1e-12))) / n;
      if (g) {
        const dz = (p - y) / n;
        g[P - 1] += dz;
        for (let k = 0; k < H; k++) {
          g[4 * k + 3] += dz * h[k];
          const dh = dz * th[4 * k + 3] * (1 - h[k] * h[k]);
          g[4 * k] += dh * x[0];
          g[4 * k + 1] += dh * x[1];
          g[4 * k + 2] += dh;
        }
      }
    });
    return { L, g };
  };
  const theta = theta0.slice();
  for (let t = 0; t < steps; t++) {
    const { g } = lossGrad(theta, true);
    for (let j = 0; j < P; j++) theta[j] -= lr * g![j];
  }
  const loss = (th: number[]) => lossGrad(th, false).L;
  const alphas = Array.from({ length: 41 }, (_, i) => -0.5 + i * 0.05);
  const line = alphas.map((a) => [a, loss(theta0.map((v, j) => v + a * (theta[j] - v)))] as [number, number]);
  const direction = () => {
    const d = Array.from({ length: P }, () => gaussian(r));
    for (let k = 0; k < H; k++) {
      const idx = [4 * k, 4 * k + 1, 4 * k + 2, 4 * k + 3];
      const nt = Math.sqrt(idx.reduce((s, j) => s + theta[j] ** 2, 0));
      const nd = Math.sqrt(idx.reduce((s, j) => s + d[j] ** 2, 0));
      idx.forEach((j) => (d[j] *= nt / nd));
    }
    d[P - 1] *= Math.abs(theta[P - 1]) / Math.abs(d[P - 1]);
    return d;
  };
  const ds = [direction(), direction()];
  const betas = Array.from({ length: 41 }, (_, i) => -1 + i * 0.05);
  const slices = ds.map((d) => betas.map((b) => [b, loss(theta.map((v, j) => v + b * d[j]))] as [number, number]));
  return { line, slices, initLoss: loss(theta0), finalLoss: loss(theta), params: P };
}
