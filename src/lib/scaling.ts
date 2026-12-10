// Chinchilla-style scaling laws: L(N, D) = E + A / N^α + B / D^β, with
// training compute C ≈ 6 N D. Two published fits: Hoffmann et al. (2022,
// approach 3) and the refit by Besiroglu et al. (2024). Shared by the
// compute-optimal calculator and the scaling figures.

export interface Fit {
  id: string;
  label: string;
  E: number;
  A: number;
  B: number;
  alpha: number;
  beta: number;
}

export const FITS: Fit[] = [
  { id: 'besiroglu', label: 'Besiroglu et al. (2024) refit', E: 1.8172, A: 482.01, B: 2085.43, alpha: 0.3478, beta: 0.3658 },
  { id: 'hoffmann', label: 'Hoffmann et al. (2022), approach 3', E: 1.6934, A: 406.4, B: 410.7, alpha: 0.3392, beta: 0.2849 },
];

export const loss = (f: Fit, N: number, D: number) => f.E + f.A / N ** f.alpha + f.B / D ** f.beta;

/** Compute-optimal N and D for a budget C = 6ND (closed form for this law). */
export function optimal(f: Fit, C: number) {
  const G = ((f.alpha * f.A) / (f.beta * f.B)) ** (1 / (f.alpha + f.beta));
  const a = f.beta / (f.alpha + f.beta);
  const N = G * (C / 6) ** a;
  const D = C / (6 * N);
  return { N, D, loss: loss(f, N, D), ratio: D / N };
}

/** Tokens needed for a model of size N to reach a target loss (Infinity if unreachable). */
export function tokensFor(f: Fit, N: number, target: number) {
  const rest = target - f.E - f.A / N ** f.alpha;
  if (rest <= 0) return Infinity;
  return (f.B / rest) ** (1 / f.beta);
}

export const fmtCount = (x: number) => {
  if (!Number.isFinite(x)) return '∞';
  const units: [number, string][] = [
    [1e12, 'T'],
    [1e9, 'B'],
    [1e6, 'M'],
    [1e3, 'k'],
  ];
  for (const [v, s] of units) if (x >= v) return `${(x / v).toPrecision(3)}${s}`;
  return x.toPrecision(3);
};

export const fmtFlops = (x: number) => {
  const e = Math.floor(Math.log10(x));
  return `${(x / 10 ** e).toFixed(1)}×10^${e}`;
};
