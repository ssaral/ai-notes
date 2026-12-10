// Loss surfaces shared by the build-time figures and the optimizer playground,
// so a picture on one page and the widget on another show the same landscape.

export type Vec = [number, number];

export interface Surface {
  id: string;
  title: string;
  /** One line: why this surface is interesting. */
  about: string;
  f: (x: number, y: number) => number;
  grad: (x: number, y: number) => Vec;
  domain: { x: [number, number]; y: [number, number] };
  start: Vec;
  minima: Vec[];
  /** Height used for drawing (log for surfaces with a huge range). */
  height: (v: number) => number;
  /** Contour levels in drawing units (after `height`). */
  levels: number[];
}

const identity = (v: number) => v;
const range = (from: number, to: number, n: number) =>
  Array.from({ length: n }, (_, i) => from + ((to - from) * i) / (n - 1));

/** A quadratic 0.5 * (h1 u^2 + h2 v^2) in coordinates rotated by `angle` degrees, centred on `center`. */
export function quadratic(id: string, title: string, about: string, h1: number, h2: number, angle: number, start: Vec, center: Vec = [0, 0]): Surface {
  const a = (angle * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  const [cx, cy] = center;
  const f = (x: number, y: number) => {
    const u = c * (x - cx) + s * (y - cy);
    const v = -s * (x - cx) + c * (y - cy);
    return 0.5 * (h1 * u * u + h2 * v * v);
  };
  const grad = (x: number, y: number): Vec => {
    const u = c * (x - cx) + s * (y - cy);
    const v = -s * (x - cx) + c * (y - cy);
    const gu = h1 * u;
    const gv = h2 * v;
    return [c * gu - s * gv, s * gu + c * gv];
  };
  const top = f(start[0], start[1]) * 1.6;
  return {
    id,
    title,
    about,
    f,
    grad,
    domain: { x: [-3, 3], y: [-3, 3] },
    start,
    minima: [center],
    height: identity,
    levels: range(0, Math.sqrt(top), 12).slice(1).map((r) => r * r),
  };
}

export const SURFACES: Record<string, Surface> = {
  bowl: quadratic('bowl', 'Round bowl', 'Curvature is similar in every direction, so one step size suits all of them.', 1, 2, 0, [-2.4, 2.2]),
  valley: quadratic(
    'valley',
    'Narrow valley',
    'Curvature is 25 times steeper across the valley than along it: the classic ill-conditioned problem.',
    1,
    25,
    25,
    [-2.6, 1.2],
  ),
  aligned: quadratic(
    'aligned',
    'Aligned valley',
    'As narrow as the valley, but lined up with the axes, so each parameter has its own curvature.',
    1,
    25,
    0,
    [-2.6, 1.2],
  ),
  offset: quadratic(
    'offset',
    'Off-centre bowl',
    'The minimum sits away from the origin, along a shallow direction: weight decay pulls the answer back toward zero.',
    0.4,
    3,
    0,
    [-2.4, -2.2],
    [1.8, 1.2],
  ),
  saddle: {
    id: 'saddle',
    title: 'Saddle',
    about: 'Downhill in one direction, uphill in the other; the minima are off to the sides.',
    f: (x, y) => 0.5 * x * x - 0.5 * y * y + (y ** 4) / 16,
    grad: (x, y) => [x, -y + (y ** 3) / 4],
    domain: { x: [-3, 3], y: [-3, 3] },
    start: [-2.6, 0.05],
    minima: [[0, 2], [0, -2]],
    height: identity,
    levels: range(-0.9, 4.5, 14),
  },
  rosenbrock: {
    id: 'rosenbrock',
    title: 'Rosenbrock',
    about: 'A curved, banana-shaped valley with a nearly flat floor; easy to find, slow to follow.',
    f: (x, y) => (1 - x) ** 2 + 100 * (y - x * x) ** 2,
    grad: (x, y) => [-2 * (1 - x) - 400 * x * (y - x * x), 200 * (y - x * x)],
    domain: { x: [-2, 2], y: [-1, 3] },
    start: [-1.6, 2.4],
    minima: [[1, 1]],
    height: (v) => Math.log1p(v),
    levels: range(0.3, 7.5, 14),
  },
};
