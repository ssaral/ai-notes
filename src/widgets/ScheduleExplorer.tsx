// Schedule explorer: SGD on the noisy quadratic model (the same model as the
// batch-size explorer) under different learning-rate schedules with the same
// peak. The expected loss is computed exactly, step by step, for each schedule.
import { useMemo, useState } from 'react';
import { RUN_COLORS } from '../lib/palette';

const H = Array.from({ length: 100 }, (_, i) => 1 / (i + 1));
const T = 3000;
const SAMPLE = 15; // keep every 15th step for drawing

type Id = 'constant' | 'low' | 'step' | 'cosine' | 'wsd' | 'invsqrt';

interface Schedule {
  id: Id;
  label: string;
  color: string;
  dashed?: boolean;
  lr: (t: number) => number;
}

function schedules(peak: number, cooldown: number, floor: number): Schedule[] {
  const lo = floor * peak;
  const warm = 100;
  return [
    { id: 'constant', label: 'constant at the peak', color: '#8a867d', dashed: true, lr: () => peak },
    { id: 'low', label: 'constant at a tenth of the peak', color: RUN_COLORS[5], dashed: true, lr: () => peak / 10 },
    { id: 'step', label: 'step decay (×0.1 at 50% and 75%)', color: RUN_COLORS[0], lr: (t) => (t < T / 2 ? peak : t < 0.75 * T ? peak / 10 : peak / 100) },
    { id: 'cosine', label: 'cosine decay', color: RUN_COLORS[1], lr: (t) => lo + 0.5 * (peak - lo) * (1 + Math.cos((Math.PI * t) / T)) },
    {
      id: 'wsd',
      label: `WSD without warmup (cooldown: last ${Math.round(cooldown * 100)}%)`,
      color: RUN_COLORS[3],
      lr: (t) => (t < (1 - cooldown) * T ? peak : lo + (peak - lo) * ((T - t) / (cooldown * T))),
    },
    { id: 'invsqrt', label: '1/√t after 100 steps', color: RUN_COLORS[4], lr: (t) => peak * Math.min(1, Math.sqrt(warm / (t + 1))) },
  ];
}

function simulate(s: Schedule, noise: number) {
  const m = H.map(() => 1);
  const lr: [number, number][] = [];
  const loss: [number, number][] = [];
  let diverged = false;
  for (let t = 0; t < T; t++) {
    const eta = s.lr(t);
    let L = 0;
    for (let i = 0; i < H.length; i++) {
      m[i] = (1 - eta * H[i]) ** 2 * m[i] + eta * eta * noise * H[i];
      L += 0.5 * H[i] * m[i];
    }
    if (!Number.isFinite(L) || L > 1e6) {
      diverged = true;
      break;
    }
    if (t % SAMPLE === SAMPLE - 1 || t === 0) {
      lr.push([t + 1, eta]);
      loss.push([t + 1, L]);
    }
  }
  return { lr, loss, diverged, at: (f: number) => loss[Math.min(loss.length - 1, Math.floor((f * T) / SAMPLE))]?.[1] ?? Infinity };
}

interface Line {
  label: string;
  color: string;
  points: [number, number][];
  dashed?: boolean;
}

function Chart({ lines, title, yLabel, yLog }: { lines: Line[]; title: string; yLabel: string; yLog: boolean }) {
  const W = 340;
  const Hh = 230;
  const m = { l: 52, r: 20, t: 10, b: 38 };
  const ys = lines.flatMap((l) => l.points.map((p) => p[1])).filter((y) => Number.isFinite(y) && (!yLog || y > 0));
  const f = (y: number) => (yLog ? Math.log10(y) : y);
  let y0 = yLog ? Math.floor(Math.min(...ys.map(f))) : 0;
  let y1 = yLog ? Math.ceil(Math.max(...ys.map(f))) : Math.max(...ys) * 1.05;
  if (!(y1 > y0)) [y0, y1] = [y0, y0 + 1];
  const sx = (x: number) => m.l + (x / T) * (W - m.l - m.r);
  const sy = (y: number) => Hh - m.b - ((f(y) - y0) / (y1 - y0)) * (Hh - m.t - m.b);
  const yt = yLog ? Array.from({ length: y1 - y0 + 1 }, (_, i) => 10 ** (y0 + i)) : [0, 0.25, 0.5, 0.75, 1].map((k) => k * Math.max(...ys));
  const fmt = (y: number) => (yLog ? (Math.abs(Math.log10(y)) <= 3 ? String(Number(y.toPrecision(1))) : y.toExponential(0)) : y.toPrecision(2));
  return (
    <figure className="bse-chart">
      <p className="fig-panel-title">{title}</p>
      <svg viewBox={`0 0 ${W} ${Hh}`} width="100%" role="img" aria-label={title}>
        {yt.map((y) => (
          <g key={y}>
            <line x1={m.l} x2={W - m.r} y1={sy(y)} y2={sy(y)} className="fig-grid" />
            <text x={m.l - 6} y={sy(y) + 4} textAnchor="end" className="fig-tick">
              {fmt(y)}
            </text>
          </g>
        ))}
        {[0, 1000, 2000, 3000].map((x) => (
          <text key={x} x={sx(x)} y={Hh - m.b + 16} textAnchor="middle" className="fig-tick">
            {x.toLocaleString('en')}
          </text>
        ))}
        <text x={(m.l + W - m.r) / 2} y={Hh - 4} textAnchor="middle" className="fig-label">
          training step
        </text>
        <text x={12} y={(m.t + Hh - m.b) / 2} textAnchor="middle" className="fig-label" transform={`rotate(-90 12 ${(m.t + Hh - m.b) / 2})`}>
          {yLabel}
        </text>
        {lines.map((l) => {
          const ok = l.points.filter(([, y]) => Number.isFinite(y) && (!yLog || y > 0));
          const d = ok.map(([x, y], i) => `${i ? 'L' : 'M'}${sx(x).toFixed(1)} ${sy(Math.min(y, 10 ** y1)).toFixed(1)}`).join('');
          return <path key={l.label} d={d} fill="none" stroke={l.color} strokeWidth={2.2} strokeDasharray={l.dashed ? '5 4' : undefined} />;
        })}
      </svg>
    </figure>
  );
}

export default function ScheduleExplorer() {
  const [peakExp, setPeakExp] = useState(Math.log10(0.8));
  const [noiseExp, setNoiseExp] = useState(Math.log10(0.02));
  const [cooldown, setCooldown] = useState(0.2);
  const [floor, setFloor] = useState(0);
  const [shown, setShown] = useState<Record<Id, boolean>>({ constant: true, low: true, step: false, cosine: true, wsd: true, invsqrt: false });
  const peak = 10 ** peakExp;
  const noise = 10 ** noiseExp;

  const runs = useMemo(() => schedules(peak, cooldown, floor).map((s) => ({ s, r: simulate(s, noise) })), [peak, noise, cooldown, floor]);
  const visible = runs.filter(({ s }) => shown[s.id]);
  const best = Math.min(...runs.filter(({ s }) => shown[s.id]).map(({ r }) => (r.diverged ? Infinity : r.at(1))));

  return (
    <div className="bse">
      <div className="opt-row">
        <label>
          Peak learning rate <input type="range" min={-1.3} max={0.28} step={0.01} value={peakExp} onChange={(e) => setPeakExp(Number(e.target.value))} />{' '}
          <output>{peak.toPrecision(2)}</output>
        </label>
        <label>
          Gradient noise σ²/B <input type="range" min={-3} max={-0.7} step={0.05} value={noiseExp} onChange={(e) => setNoiseExp(Number(e.target.value))} />{' '}
          <output>{noise.toPrecision(2)}</output>
        </label>
        <label>
          WSD cooldown{' '}
          <select value={cooldown} onChange={(e) => setCooldown(Number(e.target.value))}>
            {[0.05, 0.1, 0.2, 0.3, 0.5].map((c) => (
              <option key={c} value={c}>
                last {c * 100}%
              </option>
            ))}
          </select>
        </label>
        <label>
          Decay down to{' '}
          <select value={floor} onChange={(e) => setFloor(Number(e.target.value))}>
            <option value={0}>zero</option>
            <option value={0.1}>10% of the peak</option>
          </select>
        </label>
      </div>
      <div className="bse-grid">
        <Chart title="Learning rate" yLabel="learning rate" yLog={false} lines={visible.map(({ s, r }) => ({ label: s.label, color: s.color, dashed: s.dashed, points: r.lr }))} />
        <Chart title="Expected loss" yLabel="expected loss" yLog lines={visible.map(({ s, r }) => ({ label: s.label, color: s.color, dashed: s.dashed, points: r.loss }))} />
      </div>
      <table className="opt-table">
        <thead>
          <tr>
            <th scope="col">Show</th>
            <th scope="col">Schedule</th>
            <th scope="col">Loss at 50%</th>
            <th scope="col">Loss at 80%</th>
            <th scope="col">Final loss</th>
          </tr>
        </thead>
        <tbody>
          {runs.map(({ s, r }) => {
            const end = r.diverged ? Infinity : r.at(1);
            return (
              <tr key={s.id}>
                <td>
                  <input
                    type="checkbox"
                    aria-label={`show ${s.label}`}
                    checked={shown[s.id]}
                    onChange={(e) => setShown({ ...shown, [s.id]: e.target.checked })}
                  />
                </td>
                <td>
                  <span className={s.dashed ? 'swatch dashed' : 'swatch'} style={s.dashed ? { borderColor: s.color } : { background: s.color }} /> {s.label}
                </td>
                <td>{r.diverged ? 'diverged' : r.at(0.5).toPrecision(2)}</td>
                <td>{r.diverged ? 'diverged' : r.at(0.8).toPrecision(2)}</td>
                <td style={shown[s.id] && end === best ? { fontWeight: 600 } : undefined}>{r.diverged ? 'diverged' : end.toPrecision(2)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
