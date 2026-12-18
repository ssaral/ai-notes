// Optimizer playground: race optimizers on a 2D loss surface, seen as a
// contour map and as a 3D surface you can rotate. Uses the same surfaces and
// update rules as the static figures (src/lib/surfaces.ts, src/lib/optimizers.ts).
import { useEffect, useMemo, useRef, useState } from 'react';
import { contours } from 'd3-contour';
import { SURFACES, type Surface, type Vec } from '../lib/surfaces';
import { runOptimizer, OPTIMIZER_TITLES, type OptimizerId, type Run } from '../lib/optimizers';
import { OPTIMIZER_COLORS } from '../lib/palette';

const ALL: OptimizerId[] = ['gd', 'momentum', 'nesterov', 'adagrad', 'rmsprop', 'adam'];

// Starting learning rates per surface, chosen so each optimizer makes visible progress.
const DEFAULT_LR: Record<string, Record<OptimizerId, number>> = {
  bowl: { gd: 0.15, momentum: 0.05, nesterov: 0.05, adagrad: 0.5, rmsprop: 0.08, adam: 0.15 },
  valley: { gd: 0.07, momentum: 0.02, nesterov: 0.02, adagrad: 0.5, rmsprop: 0.06, adam: 0.12 },
  aligned: { gd: 0.07, momentum: 0.02, nesterov: 0.02, adagrad: 0.5, rmsprop: 0.06, adam: 0.12 },
  offset: { gd: 0.3, momentum: 0.1, nesterov: 0.1, adagrad: 0.5, rmsprop: 0.08, adam: 0.15 },
  saddle: { gd: 0.1, momentum: 0.04, nesterov: 0.04, adagrad: 0.3, rmsprop: 0.05, adam: 0.1 },
  rosenbrock: { gd: 0.001, momentum: 0.0003, nesterov: 0.0003, adagrad: 0.3, rmsprop: 0.01, adam: 0.05 },
};
const DEFAULT_STEPS: Record<string, number> = { bowl: 60, valley: 120, aligned: 120, offset: 80, saddle: 120, rosenbrock: 400 };

interface Props {
  surface?: string;
  /** Optimizers listed in the controls. */
  optimizers?: OptimizerId[];
  /** Optimizers switched on at first. */
  show?: OptimizerId[];
  noise?: number;
  lockSurface?: boolean;
  /** Override starting learning rates, per optimizer. */
  lr?: Partial<Record<OptimizerId, number>>;
  /** Show the weight-decay controls (strength, and L2 penalty or decoupled). */
  decay?: boolean;
  /** Starting value of β₁ (momentum's μ). */
  beta1?: number;
  /** Starting point on the first surface, instead of the surface's own. */
  start?: Vec;
}

interface Theme {
  text: string;
  muted: string;
  border: string;
  surface: string;
}

function readTheme(el: HTMLElement | null): Theme {
  const cs = getComputedStyle(el ?? document.documentElement);
  const v = (name: string, fallback: string) => cs.getPropertyValue(name).trim() || fallback;
  return { text: v('--text', '#1f1e1c'), muted: v('--muted', '#5f5d58'), border: v('--border', '#e3e0d8'), surface: v('--surface', '#ffffff') };
}

const fmtLr = (v: number) => (v >= 0.01 ? v.toPrecision(2) : v.toExponential(1));
const fmtLoss = (v: number) => (Math.abs(v) >= 0.01 || v === 0 ? v.toFixed(3) : v.toExponential(1));

export default function OptimizerPlayground(props: Props) {
  const listed = props.optimizers ?? ALL;
  const [surfaceId, setSurfaceId] = useState(props.surface ?? 'valley');
  const surface: Surface = SURFACES[surfaceId] ?? SURFACES.valley;
  const [enabled, setEnabled] = useState<Set<OptimizerId>>(new Set(props.show ?? listed));
  const [lrs, setLrs] = useState<Record<OptimizerId, number>>({ ...DEFAULT_LR[surfaceId], ...props.lr });
  const [noise, setNoise] = useState(props.noise ?? 0);
  const [beta1, setBeta1] = useState(props.beta1 ?? 0.9);
  const [beta2, setBeta2] = useState(0.99);
  const [start, setStart] = useState<Vec>(props.start ?? surface.start);
  const [seed, setSeed] = useState(7);
  const [wd, setWd] = useState(0);
  const [wdMode, setWdMode] = useState<'l2' | 'decoupled'>('l2');
  const steps = DEFAULT_STEPS[surfaceId] ?? 120;
  const [frame, setFrame] = useState(0);
  const [view, setView] = useState({ az: -0.7, el: 0.85 });
  const [theme, setTheme] = useState<Theme | null>(null);

  const rootRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<HTMLCanvasElement>(null);
  const surfRef = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState(360);

  useEffect(() => {
    setTheme(readTheme(rootRef.current));
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => setTheme(readTheme(rootRef.current));
    mq.addEventListener('change', onChange);
    const ro = new ResizeObserver(() => {
      const w = rootRef.current?.clientWidth ?? 720;
      setSize(Math.floor(Math.max(240, Math.min(400, w >= 600 ? (w - 28) / 2 : w - 4))));
    });
    if (rootRef.current) ro.observe(rootRef.current);
    return () => {
      mq.removeEventListener('change', onChange);
      ro.disconnect();
    };
  }, []);

  const changeSurface = (id: string) => {
    setSurfaceId(id);
    setLrs({ ...DEFAULT_LR[id], ...props.lr });
    setStart(SURFACES[id].start);
  };

  const runs = useMemo(() => {
    const out: Partial<Record<OptimizerId, Run>> = {};
    for (const id of listed) {
      if (!enabled.has(id)) continue;
      out[id] = runOptimizer({
        optimizer: id,
        lr: lrs[id],
        steps,
        start,
        grad: surface.grad,
        noise,
        beta1,
        beta2,
        seed,
        l2: wdMode === 'l2' ? wd : 0,
        decoupledWd: wdMode === 'decoupled' ? wd : 0,
      });
    }
    return out;
  }, [listed, enabled, lrs, steps, start, surface, noise, beta1, beta2, seed, wd, wdMode]);

  // Replay the animation whenever the runs change.
  useEffect(() => {
    let raf = 0;
    let f = 0;
    const perFrame = Math.max(1, Math.round(steps / 90));
    const tick = () => {
      f = Math.min(steps, f + perFrame);
      setFrame(f);
      if (f < steps) raf = requestAnimationFrame(tick);
    };
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) setFrame(steps);
    else {
      setFrame(0);
      raf = requestAnimationFrame(tick);
    }
    return () => cancelAnimationFrame(raf);
  }, [runs, steps]);

  // Contour paths in data coordinates, recomputed only when the surface changes.
  const contourRings = useMemo(() => {
    const n = 120;
    const { x: [x0, x1], y: [y0, y1] } = surface.domain;
    const values: number[] = [];
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) values.push(surface.height(surface.f(x0 + ((x1 - x0) * i) / (n - 1), y0 + ((y1 - y0) * j) / (n - 1))));
    const toData = ([a, b]: number[]): Vec => [x0 + ((x1 - x0) * (a - 0.5)) / (n - 1), y0 + ((y1 - y0) * (b - 0.5)) / (n - 1)];
    return contours().size([n, n]).thresholds(surface.levels)(values).flatMap((p) => p.coordinates.flatMap((poly) => poly.map((ring) => ring.map(toData))));
  }, [surface]);

  // Grid for the 3D view.
  const grid = useMemo(() => {
    const n = 34;
    const { x: [x0, x1], y: [y0, y1] } = surface.domain;
    const top = surface.levels[surface.levels.length - 1];
    const bottom = Math.min(...surface.levels, surface.height(surface.f(surface.minima[0][0], surface.minima[0][1])));
    const z = (x: number, y: number) => Math.min(1, Math.max(0, (surface.height(surface.f(x, y)) - bottom) / (top - bottom)));
    const pts: [number, number, number][][] = [];
    for (let j = 0; j < n; j++) {
      const row: [number, number, number][] = [];
      for (let i = 0; i < n; i++) {
        const x = x0 + ((x1 - x0) * i) / (n - 1);
        const y = y0 + ((y1 - y0) * j) / (n - 1);
        row.push([x, y, z(x, y)]);
      }
      pts.push(row);
    }
    return { pts, z };
  }, [surface]);

  // Draw the contour map.
  useEffect(() => {
    const canvas = mapRef.current;
    if (!canvas || !theme) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    const ctx = canvas.getContext('2d')!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const { x: [x0, x1], y: [y0, y1] } = surface.domain;
    const px = (x: number) => ((x - x0) / (x1 - x0)) * size;
    const py = (y: number) => size - ((y - y0) / (y1 - y0)) * size;
    ctx.fillStyle = theme.surface;
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = theme.muted;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 1;
    for (const ring of contourRings) {
      ctx.beginPath();
      ring.forEach(([x, y], k) => (k ? ctx.lineTo(px(x), py(y)) : ctx.moveTo(px(x), py(y))));
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = theme.text;
    for (const [mx, my] of surface.minima) {
      ctx.beginPath();
      ctx.moveTo(px(mx) - 5, py(my));
      ctx.lineTo(px(mx) + 5, py(my));
      ctx.moveTo(px(mx), py(my) - 5);
      ctx.lineTo(px(mx), py(my) + 5);
      ctx.stroke();
    }
    for (const id of ALL) {
      const run = runs[id];
      if (!run) continue;
      const pts = run.points.slice(0, frame + 1);
      ctx.strokeStyle = OPTIMIZER_COLORS[id];
      ctx.lineWidth = 2;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      pts.forEach(([x, y], k) => (k ? ctx.lineTo(px(x), py(y)) : ctx.moveTo(px(x), py(y))));
      ctx.stroke();
      const last = pts[pts.length - 1];
      ctx.fillStyle = OPTIMIZER_COLORS[id];
      ctx.beginPath();
      ctx.arc(px(last[0]), py(last[1]), 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = theme.surface;
    ctx.strokeStyle = theme.text;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(px(start[0]), py(start[1]), 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }, [theme, size, surface, contourRings, runs, frame, start]);

  // Draw the 3D surface.
  useEffect(() => {
    const canvas = surfRef.current;
    if (!canvas || !theme) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    const ctx = canvas.getContext('2d')!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = theme.surface;
    ctx.fillRect(0, 0, size, size);
    const { x: [x0, x1], y: [y0, y1] } = surface.domain;
    const { az, el } = view;
    const project = (x: number, y: number, z: number): [number, number] => {
      const nx = ((x - x0) / (x1 - x0)) * 2 - 1;
      const ny = ((y - y0) / (y1 - y0)) * 2 - 1;
      const xr = nx * Math.cos(az) - ny * Math.sin(az);
      const yr = nx * Math.sin(az) + ny * Math.cos(az);
      const sxv = xr;
      const syv = -yr * Math.sin(el) - z * 0.9 * Math.cos(el);
      const scale = size * 0.33;
      return [size / 2 + sxv * scale, size * 0.58 + syv * scale];
    };
    ctx.strokeStyle = theme.muted;
    ctx.globalAlpha = 0.28;
    ctx.lineWidth = 0.8;
    const n = grid.pts.length;
    for (let j = 0; j < n; j++) {
      ctx.beginPath();
      grid.pts[j].forEach(([x, y, z], i) => {
        const [a, b] = project(x, y, z);
        if (i) ctx.lineTo(a, b);
        else ctx.moveTo(a, b);
      });
      ctx.stroke();
    }
    for (let i = 0; i < n; i++) {
      ctx.beginPath();
      for (let j = 0; j < n; j++) {
        const [x, y, z] = grid.pts[j][i];
        const [a, b] = project(x, y, z);
        if (j) ctx.lineTo(a, b);
        else ctx.moveTo(a, b);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    const inDomain = ([x, y]: Vec) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
    for (const id of ALL) {
      const run = runs[id];
      if (!run) continue;
      const pts = run.points.slice(0, frame + 1).filter(inDomain);
      if (!pts.length) continue;
      ctx.strokeStyle = OPTIMIZER_COLORS[id];
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      pts.forEach(([x, y], k) => {
        const [a, b] = project(x, y, grid.z(x, y) + 0.01);
        if (k) ctx.lineTo(a, b);
        else ctx.moveTo(a, b);
      });
      ctx.stroke();
      const [lx, ly] = pts[pts.length - 1];
      const [a, b] = project(lx, ly, grid.z(lx, ly) + 0.01);
      ctx.fillStyle = OPTIMIZER_COLORS[id];
      ctx.beginPath();
      ctx.arc(a, b, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }, [theme, size, surface, grid, runs, frame, view]);

  // Click the map to move the starting point.
  const onMapClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const { x: [x0, x1], y: [y0, y1] } = surface.domain;
    const x = x0 + ((e.clientX - r.left) / r.width) * (x1 - x0);
    const y = y1 - ((e.clientY - r.top) / r.height) * (y1 - y0);
    setStart([x, y]);
  };

  // Drag the 3D view to rotate it.
  const drag = useRef<{ x: number; y: number; az: number; el: number } | null>(null);
  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, ...view };
  };
  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = drag.current;
    if (!d) return;
    setView({ az: d.az + (e.clientX - d.x) * 0.01, el: Math.max(0.15, Math.min(1.5, d.el + (e.clientY - d.y) * 0.01)) });
  };
  const onUp = () => {
    drag.current = null;
  };

  const toggle = (id: OptimizerId) => {
    const next = new Set(enabled);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setEnabled(next);
  };

  const usesBeta1 = listed.some((id) => enabled.has(id) && ['momentum', 'nesterov', 'adam'].includes(id));
  // One slider drives momentum's μ and Adam's β₁ (notation.yaml keeps the two symbols apart).
  const usesMu = listed.some((id) => enabled.has(id) && ['momentum', 'nesterov'].includes(id));
  const usesAdam = listed.some((id) => enabled.has(id) && id === 'adam');
  const beta1Label = usesMu && usesAdam ? 'μ / β₁ (momentum)' : usesMu ? 'μ (momentum)' : 'β₁ (momentum)';
  const usesBeta2 = listed.some((id) => enabled.has(id) && ['rmsprop', 'adam'].includes(id));

  return (
    <div className="opt-playground" ref={rootRef}>
      <div className="opt-views">
        <figure>
          <canvas
            ref={mapRef}
            style={{ width: size, height: size }}
            onClick={onMapClick}
            aria-label={`Contour map of the ${surface.title} surface with optimizer paths. Click to move the starting point.`}
            role="img"
          />
          <figcaption>Contour map. Click to move the start.</figcaption>
        </figure>
        <figure>
          <canvas
            ref={surfRef}
            style={{ width: size, height: size, touchAction: 'none', cursor: 'grab' }}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            aria-label={`The ${surface.title} surface in 3D with the same paths. Drag to rotate.`}
            role="img"
          />
          <figcaption>The same surface in 3D. Drag to rotate.</figcaption>
        </figure>
      </div>

      <div className="opt-controls">
        <div className="opt-row">
          {!props.lockSurface && (
            <label>
              Surface{' '}
              <select value={surfaceId} onChange={(e) => changeSurface(e.target.value)}>
                {Object.values(SURFACES).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label>
            Gradient noise <input type="range" min={0} max={3} step={0.1} value={noise} onChange={(e) => setNoise(Number(e.target.value))} />{' '}
            <output>{noise.toFixed(1)}</output>
          </label>
          {noise > 0 && (
            <button type="button" onClick={() => setSeed(seed + 1)}>
              New noise
            </button>
          )}
          <button type="button" onClick={() => setStart(surfaceId === props.surface && props.start ? props.start : surface.start)}>
            Reset start
          </button>
        </div>
        <p className="opt-about">{surface.about}</p>
        <table className="opt-table">
          <thead>
            <tr>
              <th scope="col">Optimizer</th>
              <th scope="col">Learning rate</th>
              <th scope="col">Loss at the end</th>
            </tr>
          </thead>
          <tbody>
            {listed.map((id) => {
              const run = runs[id];
              const last = run?.points[run.points.length - 1];
              const lo = Math.log10(DEFAULT_LR[surfaceId][id]) - 2;
              const hi = Math.log10(DEFAULT_LR[surfaceId][id]) + 1.3;
              return (
                <tr key={id}>
                  <td>
                    <label className="opt-name">
                      <input type="checkbox" checked={enabled.has(id)} onChange={() => toggle(id)} />
                      <span className="swatch" style={{ background: OPTIMIZER_COLORS[id] }} />
                      {OPTIMIZER_TITLES[id]}
                    </label>
                  </td>
                  <td>
                    <input
                      type="range"
                      min={lo}
                      max={hi}
                      step={0.01}
                      value={Math.log10(lrs[id])}
                      aria-label={`${OPTIMIZER_TITLES[id]} learning rate`}
                      onChange={(e) => setLrs({ ...lrs, [id]: 10 ** Number(e.target.value) })}
                      disabled={!enabled.has(id)}
                    />{' '}
                    <output>{fmtLr(lrs[id])}</output>
                  </td>
                  <td>{!run ? '—' : run.diverged ? 'diverged' : fmtLoss(surface.f(last![0], last![1]))}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {(usesBeta1 || usesBeta2) && (
          <div className="opt-row">
            {usesBeta1 && (
              <label>
                {beta1Label} <input type="range" min={0} max={0.99} step={0.01} value={beta1} onChange={(e) => setBeta1(Number(e.target.value))} />{' '}
                <output>{beta1.toFixed(2)}</output>
              </label>
            )}
            {usesBeta2 && (
              <label>
                β₂ (squared-gradient average) <input type="range" min={0.5} max={0.999} step={0.001} value={beta2} onChange={(e) => setBeta2(Number(e.target.value))} />{' '}
                <output>{beta2.toFixed(3)}</output>
              </label>
            )}
          </div>
        )}
        {props.decay && (
          <div className="opt-row">
            <label>
              Weight decay λ <input type="range" min={0} max={0.8} step={0.05} value={wd} onChange={(e) => setWd(Number(e.target.value))} />{' '}
              <output>{wd.toFixed(2)}</output>
            </label>
            <label>
              Applied as{' '}
              <select value={wdMode} onChange={(e) => setWdMode(e.target.value as 'l2' | 'decoupled')}>
                <option value="l2">an L2 penalty in the loss</option>
                <option value="decoupled">decoupled decay (AdamW style)</option>
              </select>
            </label>
          </div>
        )}
        <p className="opt-note">
          {steps} steps per run. Every run starts at the open circle; the cross marks the minimum.
        </p>
      </div>
    </div>
  );
}
