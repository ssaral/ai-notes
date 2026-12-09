// Batch-size explorer: SGD on the noisy quadratic model (Zhang et al., 2019).
// The expected loss has a closed form, so every curve here is computed
// exactly, not sampled. Each batch size gets its own best learning rate,
// found by search, unless "fixed learning rate" is chosen.
import { useMemo, useState } from 'react';
import { RUN_COLORS } from '../lib/palette';

// Curvatures h_i = 1/i over 100 directions; per-example gradient noise has
// covariance sigma2 * H. Starting point: E[theta_i^2] = 1 in every direction.
const H = Array.from({ length: 100 }, (_, i) => 1 / (i + 1));
const L0 = 0.5 * H.reduce((s, h) => s + h, 0);
const BATCHES = [1, 4, 16, 64, 256, 1024, 4096, 16384];
const SHOWN = [4, 64, 1024, 16384];
const ETAS = Array.from({ length: 70 }, (_, k) => 10 ** (-4 + (k * Math.log10(1.95 / 1e-4)) / 69));

function expectedLoss(t: number, eta: number, B: number, sigma2: number): number {
  let L = 0;
  for (const h of H) {
    const a = (1 - eta * h) ** 2;
    if (a >= 1) return Infinity;
    const floor = (eta * eta * sigma2 * h) / (B * (1 - a));
    L += 0.5 * h * (a ** t * (1 - floor) + floor);
  }
  return L;
}

function stepsTo(target: number, eta: number, B: number, sigma2: number): number {
  if (expectedLoss(1e9, eta, B, sigma2) >= target) return Infinity;
  let lo = 0;
  let hi = 1;
  while (expectedLoss(hi, eta, B, sigma2) > target) {
    hi *= 2;
    if (hi > 1e9) return Infinity;
  }
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (expectedLoss(mid, eta, B, sigma2) > target) lo = mid;
    else hi = mid;
  }
  return hi;
}

function bestEta(target: number, B: number, sigma2: number) {
  let best = { S: Infinity, eta: ETAS[0] };
  for (const eta of ETAS) {
    const S = stepsTo(target, eta, B, sigma2);
    if (S < best.S) best = { S, eta };
  }
  return best;
}

// ---- tiny log-log chart ----
interface Line {
  label: string;
  color: string;
  points: [number, number][];
  dashed?: boolean;
  dots?: boolean;
}

function LogChart({ lines, xLabel, yLabel, title, vline }: { lines: Line[]; xLabel: string; yLabel: string; title: string; vline?: { x: number; label: string } }) {
  const W = 340;
  const Hh = 230;
  const m = { l: 52, r: 10, t: 10, b: 38 };
  const pts = lines.flatMap((l) => l.points).filter(([x, y]) => x > 0 && y > 0 && Number.isFinite(x) && Number.isFinite(y));
  const lx = pts.map((p) => Math.log10(p[0]));
  const ly = pts.map((p) => Math.log10(p[1]));
  const x0 = Math.floor(Math.min(...lx));
  const x1 = Math.ceil(Math.max(...lx));
  const y0 = Math.floor(Math.min(...ly));
  const y1 = Math.ceil(Math.max(...ly));
  const sx = (x: number) => m.l + ((Math.log10(x) - x0) / (x1 - x0 || 1)) * (W - m.l - m.r);
  const sy = (y: number) => Hh - m.b - ((Math.log10(y) - y0) / (y1 - y0 || 1)) * (Hh - m.t - m.b);
  const tick = (e: number) => (Math.abs(e) <= 2 ? String(10 ** e) : `1e${e}`);
  const xt = Array.from({ length: x1 - x0 + 1 }, (_, i) => x0 + i);
  const yt = Array.from({ length: y1 - y0 + 1 }, (_, i) => y0 + i);
  return (
    <figure className="bse-chart">
      <p className="fig-panel-title">{title}</p>
      <svg viewBox={`0 0 ${W} ${Hh}`} width="100%" role="img" aria-label={title}>
        {yt.map((e) => (
          <g key={`y${e}`}>
            <line x1={m.l} x2={W - m.r} y1={sy(10 ** e)} y2={sy(10 ** e)} className="fig-grid" />
            <text x={m.l - 6} y={sy(10 ** e) + 4} textAnchor="end" className="fig-tick">
              {tick(e)}
            </text>
          </g>
        ))}
        {xt.map((e) => (
          <text key={`x${e}`} x={sx(10 ** e)} y={Hh - m.b + 16} textAnchor="middle" className="fig-tick">
            {tick(e)}
          </text>
        ))}
        <text x={(m.l + W - m.r) / 2} y={Hh - 4} textAnchor="middle" className="fig-label">
          {xLabel}
        </text>
        <text x={12} y={(m.t + Hh - m.b) / 2} textAnchor="middle" className="fig-label" transform={`rotate(-90 12 ${(m.t + Hh - m.b) / 2})`}>
          {yLabel}
        </text>
        {vline && Number.isFinite(vline.x) && (
          <g>
            <line x1={sx(vline.x)} x2={sx(vline.x)} y1={m.t} y2={Hh - m.b} className="fig-axis" strokeDasharray="4 3" />
            <text x={sx(vline.x) + 4} y={m.t + 12} className="fig-tick">
              {vline.label}
            </text>
          </g>
        )}
        {lines.map((l) => {
          const ok = l.points.filter(([x, y]) => x > 0 && y > 0 && Number.isFinite(y));
          const d = ok.map(([x, y], i) => `${i ? 'L' : 'M'}${sx(x).toFixed(1)} ${sy(y).toFixed(1)}`).join('');
          return (
            <g key={l.label}>
              <path d={d} fill="none" stroke={l.color} strokeWidth={2.2} strokeDasharray={l.dashed ? '5 4' : undefined} />
              {l.dots && ok.map(([x, y]) => <circle key={x} cx={sx(x)} cy={sy(y)} r={3} fill={l.color} />)}
            </g>
          );
        })}
      </svg>
    </figure>
  );
}

const TARGETS = [0.05, 0.02, 0.01, 0.005];

export default function BatchSizeExplorer() {
  const [noiseExp, setNoiseExp] = useState(0); // sigma2 = 10^noiseExp
  const [target, setTarget] = useState(0.01);
  const [mode, setMode] = useState<'tuned' | 'fixed'>('tuned');
  const sigma2 = 10 ** noiseExp;
  const goal = target * L0;

  const result = useMemo(() => {
    const fixedEta = bestEta(goal, BATCHES[0], sigma2).eta;
    const rows = BATCHES.map((B) => {
      const eta = mode === 'tuned' ? bestEta(goal, B, sigma2).eta : fixedEta;
      const S = stepsTo(goal, eta, B, sigma2);
      return { B, eta, S, E: S * B };
    });
    const finite = rows.filter((r) => Number.isFinite(r.S));
    const Smin = Math.min(...finite.map((r) => r.S));
    const Emin = Math.min(...finite.map((r) => r.E));
    const maxSteps = Math.max(...rows.filter((r) => SHOWN.includes(r.B) && Number.isFinite(r.S)).map((r) => r.S), 10) * 3;
    const ts = Array.from({ length: 80 }, (_, i) => Math.round(10 ** ((i * Math.log10(maxSteps)) / 79))).filter((t, i, a) => i === 0 || t !== a[i - 1]);
    const curves = SHOWN.map((B, i) => {
      const r = rows.find((row) => row.B === B)!;
      return { B, color: RUN_COLORS[i], pts: ts.map((t) => [t, expectedLoss(t, r.eta, B, sigma2)] as [number, number]) };
    });
    return { rows, Smin, Emin, curves, Bcrit: Emin / Smin };
  }, [sigma2, goal, mode]);

  const stepLines: Line[] = result.curves.map((c) => ({ label: `batch ${c.B}`, color: c.color, points: c.pts }));
  const exampleLines: Line[] = result.curves.map((c) => ({ label: `batch ${c.B}`, color: c.color, points: c.pts.map(([t, l]) => [t * c.B, l]) }));
  const targetLine = (lines: Line[]): Line => {
    const xs = lines.flatMap((l) => l.points.map((p) => p[0])).filter((x) => x > 0);
    return { label: 'target', color: 'var(--muted)', dashed: true, points: [[Math.min(...xs), goal], [Math.max(...xs), goal]] };
  };
  const finiteRows = result.rows.filter((r) => Number.isFinite(r.S));

  return (
    <div className="bse">
      <div className="opt-row">
        <label>
          Gradient noise σ² <input type="range" min={-1} max={1} step={0.25} value={noiseExp} onChange={(e) => setNoiseExp(Number(e.target.value))} />{' '}
          <output>{sigma2.toPrecision(2)}</output>
        </label>
        <label>
          Target loss{' '}
          <select value={target} onChange={(e) => setTarget(Number(e.target.value))}>
            {TARGETS.map((t) => (
              <option key={t} value={t}>
                {t * 100}% of the starting loss
              </option>
            ))}
          </select>
        </label>
        <label>
          Learning rate{' '}
          <select value={mode} onChange={(e) => setMode(e.target.value as 'tuned' | 'fixed')}>
            <option value="tuned">best for each batch size</option>
            <option value="fixed">fixed (best for batch 1)</option>
          </select>
        </label>
      </div>
      <div className="bse-grid">
        <LogChart title="Loss against optimizer steps" xLabel="steps" yLabel="expected loss" lines={[...stepLines, targetLine(stepLines)]} />
        <LogChart title="Loss against examples processed" xLabel="examples (steps × batch)" yLabel="expected loss" lines={[...exampleLines, targetLine(exampleLines)]} />
        <LogChart
          title="Cost of reaching the target"
          xLabel="batch size"
          yLabel="steps or examples"
          vline={mode === 'tuned' ? { x: result.Bcrit, label: `B_crit ≈ ${Math.round(result.Bcrit)}` } : undefined}
          lines={[
            { label: 'steps', color: RUN_COLORS[4], dots: true, points: finiteRows.map((r) => [r.B, r.S]) },
            { label: 'examples', color: RUN_COLORS[5], dots: true, points: finiteRows.map((r) => [r.B, r.E]) },
          ]}
        />
      </div>
      <ul className="fig-legend">
        {result.curves.map((c) => (
          <li key={c.B}>
            <span className="swatch" style={{ background: c.color }} />
            batch {c.B}
          </li>
        ))}
        <li>
          <span className="swatch dashed" style={{ borderColor: 'var(--muted)' }} />
          target loss
        </li>
        <li>
          In the third chart: <span className="swatch" style={{ background: RUN_COLORS[4] }} />
          steps, <span className="swatch" style={{ background: RUN_COLORS[5] }} />
          examples
        </li>
      </ul>
      <table className="opt-table bse-table">
        <thead>
          <tr>
            <th scope="col">Batch</th>
            <th scope="col">Learning rate</th>
            <th scope="col">Steps to target</th>
            <th scope="col">Examples to target</th>
          </tr>
        </thead>
        <tbody>
          {result.rows.map((r) => (
            <tr key={r.B}>
              <td>{r.B.toLocaleString('en')}</td>
              <td>{r.eta.toPrecision(2)}</td>
              <td>{Number.isFinite(r.S) ? r.S.toLocaleString('en') : 'never'}</td>
              <td>{Number.isFinite(r.E) ? r.E.toLocaleString('en') : 'never'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
