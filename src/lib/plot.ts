// Small helpers for drawing SVG figures at build time (and in widgets):
// scales, contour lines and path strings. No runtime dependencies beyond
// d3-contour.
import { contours } from 'd3-contour';
import type { Surface, Vec } from './surfaces';

export type Scale = ((v: number) => number) & { invert: (p: number) => number };

export function linear(domain: [number, number], range: [number, number]): Scale {
  const [d0, d1] = domain;
  const [r0, r1] = range;
  const s = ((v: number) => r0 + ((v - d0) / (d1 - d0)) * (r1 - r0)) as Scale;
  s.invert = (p: number) => d0 + ((p - r0) / (r1 - r0)) * (d1 - d0);
  return s;
}

export function log10Scale(domain: [number, number], range: [number, number]): Scale {
  const inner = linear([Math.log10(domain[0]), Math.log10(domain[1])], range);
  const s = ((v: number) => inner(Math.log10(v))) as Scale;
  s.invert = (p: number) => 10 ** inner.invert(p);
  return s;
}

export function pathOf(points: Vec[], sx: (v: number) => number, sy: (v: number) => number): string {
  return points.map(([x, y], i) => `${i ? 'L' : 'M'}${sx(x).toFixed(1)} ${sy(y).toFixed(1)}`).join('');
}

/** Contour lines of a surface, as SVG path strings in pixel space. */
export function contourPaths(surface: Surface, sx: Scale, sy: Scale, resolution = 140): string[] {
  const { x: [x0, x1], y: [y0, y1] } = surface.domain;
  const n = resolution;
  const values = new Float64Array(n * n);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const x = x0 + ((x1 - x0) * i) / (n - 1);
      const y = y0 + ((y1 - y0) * j) / (n - 1);
      values[j * n + i] = surface.height(surface.f(x, y));
    }
  }
  const gx = (g: number) => sx(x0 + ((x1 - x0) * g) / (n - 1));
  const gy = (g: number) => sy(y0 + ((y1 - y0) * g) / (n - 1));
  return contours()
    .size([n, n])
    .thresholds(surface.levels)(Array.from(values))
    .map((poly) =>
      poly.coordinates
        .map((rings) =>
          rings
            .map((ring) => ring.map(([a, b], k) => `${k ? 'L' : 'M'}${gx(a - 0.5).toFixed(1)} ${gy(b - 0.5).toFixed(1)}`).join('') + 'Z')
            .join(''),
        )
        .join(''),
    );
}

/** "Nice" tick values for a log axis between two powers of ten. */
export function logTicks(lo: number, hi: number): number[] {
  const out: number[] = [];
  for (let e = Math.floor(Math.log10(lo)); e <= Math.ceil(Math.log10(hi)); e++) {
    const v = 10 ** e;
    if (v >= lo * 0.999 && v <= hi * 1.001) out.push(v);
  }
  return out;
}

export function fmt(v: number): string {
  if (v === 0) return '0';
  const a = Math.abs(v);
  if (a >= 1e4 || a < 1e-3) {
    const e = Math.floor(Math.log10(a));
    const m = v / 10 ** e;
    return Math.abs(m - 1) < 1e-9 ? `1e${e}` : `${m.toFixed(1)}e${e}`;
  }
  return Number(v.toPrecision(3)).toString();
}
