// Shared, exact or seeded computations for the math-toolkit figures.
import { mulberry32, gaussian } from './datapipe';

export type Mat = number[][];

export const transpose = (A: Mat): Mat => A[0].map((_, j) => A.map((r) => r[j]));
export const matmul = (A: Mat, B: Mat): Mat => A.map((r) => B[0].map((_, j) => r.reduce((s, v, k) => s + v * B[k][j], 0)));

/** A seeded matrix with independent standard-normal entries. */
export function randn(m: number, n: number, seed: number): Mat {
  const r = mulberry32(seed);
  return Array.from({ length: m }, () => Array.from({ length: n }, () => gaussian(r)));
}

/** Eigenvalues and eigenvectors of a symmetric matrix by cyclic Jacobi rotations (values descending). */
export function symEig(S: Mat): { values: number[]; vectors: Mat } {
  const n = S.length;
  const A = S.map((r) => r.slice());
  const V: Mat = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
  for (let sweep = 0; sweep < 100; sweep++) {
    let off = 0;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) off += A[p][q] ** 2;
    if (off < 1e-22) break;
    for (let p = 0; p < n; p++)
      for (let q = p + 1; q < n; q++) {
        if (Math.abs(A[p][q]) < 1e-300) continue;
        const th = (A[q][q] - A[p][p]) / (2 * A[p][q]);
        const t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1));
        const c = 1 / Math.sqrt(t * t + 1);
        const s = t * c;
        for (let k = 0; k < n; k++) {
          const akp = A[k][p], akq = A[k][q];
          A[k][p] = c * akp - s * akq;
          A[k][q] = s * akp + c * akq;
        }
        for (let k = 0; k < n; k++) {
          const apk = A[p][k], aqk = A[q][k];
          A[p][k] = c * apk - s * aqk;
          A[q][k] = s * apk + c * aqk;
        }
        for (let k = 0; k < n; k++) {
          const vkp = V[k][p], vkq = V[k][q];
          V[k][p] = c * vkp - s * vkq;
          V[k][q] = s * vkp + c * vkq;
        }
      }
  }
  const order = A.map((r, i) => [r[i], i] as [number, number]).sort((a, b) => b[0] - a[0]);
  return { values: order.map(([v]) => v), vectors: order.map(([, i]) => V.map((r) => r[i])) };
}

/** Singular values of A (descending), from the eigenvalues of AᵀA. */
export const singularValues = (A: Mat): number[] => symEig(matmul(transpose(A), A)).values.map((v) => Math.sqrt(Math.max(0, v)));

/**
 * A 60 × 40 matrix with a clear low-rank structure: a rank-5 signal whose
 * strengths fall from 40 to 8, plus small independent noise (standard
 * deviation 0.5). Seeded.
 */
export function lowRankPlusNoise(m = 60, n = 40, rank = 5, noise = 0.5, seed = 3): Mat {
  const U = randn(m, rank, seed);
  const V = randn(rank, n, seed + 1);
  const N = randn(m, n, seed + 2);
  const strengths = [40, 25, 16, 11, 8].slice(0, rank);
  return Array.from({ length: m }, (_, i) =>
    Array.from({ length: n }, (_, j) => U[i].reduce((s, u, k) => s + (strengths[k] * u * V[k][j]) / Math.sqrt(m * n) * 6, 0) + noise * N[i][j]),
  );
}

/** Relative Frobenius error of the best rank-k approximation, from the singular values (Eckart–Young). */
export const lowRankRelError = (sv: number[], k: number): number => {
  const tot = sv.reduce((s, v) => s + v * v, 0);
  const rest = sv.slice(k).reduce((s, v) => s + v * v, 0);
  return Math.sqrt(rest / tot);
};

/** Standard deviation of the dot product of two independent random unit vectors in d dimensions (sampled). */
export function unitDotStd(d: number, trials = 4000, seed = 11): number {
  const r = mulberry32(seed + d);
  let s2 = 0;
  for (let t = 0; t < trials; t++) {
    const u = Array.from({ length: d }, () => gaussian(r));
    const v = Array.from({ length: d }, () => gaussian(r));
    const nu = Math.hypot(...u), nv = Math.hypot(...v);
    const dot = u.reduce((s, x, i) => s + x * v[i], 0) / (nu * nv);
    s2 += dot * dot;
  }
  return Math.sqrt(s2 / trials);
}
