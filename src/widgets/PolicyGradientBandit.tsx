// Policy-gradient bandit: a policy chooses among five responses to one
// prompt and learns from noisy rewards with REINFORCE. Compare learning with
// and without a baseline, and see what adding a constant to every reward
// does. Twenty runs with different random seeds, computed live
// (src/lib/rl.ts).
import { useMemo, useState } from 'react';
import { ARMS, reinforce } from '../lib/rl';
import { RUN_COLORS } from '../lib/palette';

interface Props {
  /** Start with the baseline switched on. */
  baseline?: boolean;
}

const STEPS = 200;
const SEEDS = 20;
const W = 340;
const H = 220;
const m = { l: 46, r: 14, t: 10, b: 36 };

export default function PolicyGradientBandit(props: Props) {
  const [baseline, setBaseline] = useState<'none' | 'mean'>(props.baseline ? 'mean' : 'none');
  const [offset, setOffset] = useState(0);
  const [batch, setBatch] = useState(8);
  const [lrExp, setLrExp] = useState(Math.log10(0.5));
  const lr = 10 ** lrExp;
  const runs = useMemo(
    () => Array.from({ length: SEEDS }, (_, s) => reinforce({ steps: STEPS, batch, lr, baseline, offset, seed: s + 1 })),
    [baseline, offset, batch, lr],
  );
  const best = Math.max(...ARMS.map((a) => a.mean));
  const sx = (t: number) => m.l + (t / STEPS) * (W - m.l - m.r);
  const sy = (v: number) => H - m.b - (v / 1) * (H - m.t - m.b);
  const mean = Array.from({ length: STEPS }, (_, t) => runs.reduce((s, r) => s + r.expected[t], 0) / SEEDS);
  const gradVar = runs.reduce((s, r) => s + r.gradVar, 0) / SEEDS;
  const finalPolicy = ARMS.map((_, j) => runs.reduce((s, r) => s + r.final[j], 0) / SEEDS);
  const worst = Math.min(...runs.map((r) => r.expected[STEPS - 1]));

  return (
    <div className="pgb">
      <div className="opt-row">
        <label>
          Baseline{' '}
          <select value={baseline} onChange={(e) => setBaseline(e.target.value as 'none' | 'mean')}>
            <option value="none">none: push by the raw reward</option>
            <option value="mean">batch mean: push by reward − average</option>
          </select>
        </label>
        <label>
          Add to every reward <input type="range" min={0} max={10} step={0.5} value={offset} onChange={(e) => setOffset(Number(e.target.value))} /> <output>+{offset}</output>
        </label>
      </div>
      <div className="opt-row">
        <label>
          Samples per step <input type="range" min={1} max={64} step={1} value={batch} onChange={(e) => setBatch(Number(e.target.value))} /> <output>{batch}</output>
        </label>
        <label>
          Learning rate <input type="range" min={-2} max={0.5} step={0.05} value={lrExp} onChange={(e) => setLrExp(Number(e.target.value))} /> <output>{lr.toPrecision(2)}</output>
        </label>
      </div>
      <div className="bse-grid">
        <figure className="bse-chart">
          <p className="fig-panel-title">Expected reward of the policy, 20 runs</p>
          <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Expected reward over training steps for twenty runs">
            {[0, 0.5, 1].map((v) => (
              <g key={v}>
                <line x1={m.l} x2={W - m.r} y1={sy(v)} y2={sy(v)} className="fig-grid" />
                <text x={m.l - 6} y={sy(v) + 4} textAnchor="end" className="fig-tick">
                  {v}
                </text>
              </g>
            ))}
            {[0, 100, 200].map((t) => (
              <text key={t} x={sx(t)} y={H - m.b + 16} textAnchor="middle" className="fig-tick">
                {t}
              </text>
            ))}
            <text x={(m.l + W - m.r) / 2} y={H - 4} textAnchor="middle" className="fig-label">
              training step
            </text>
            <line x1={m.l} x2={W - m.r} y1={sy(best)} y2={sy(best)} stroke="#8a867d" strokeDasharray="4 3" />
            {runs.map((r, i) => (
              <path key={i} d={r.expected.map((v, t) => `${t ? 'L' : 'M'}${sx(t + 1).toFixed(1)} ${sy(v).toFixed(1)}`).join('')} fill="none" stroke={RUN_COLORS[0]} strokeOpacity={0.25} strokeWidth={1.2} />
            ))}
            <path d={mean.map((v, t) => `${t ? 'L' : 'M'}${sx(t + 1).toFixed(1)} ${sy(v).toFixed(1)}`).join('')} fill="none" stroke={RUN_COLORS[0]} strokeWidth={2.6} />
          </svg>
          <p className="opt-note">
            Dashed: the best response's reward ({best}). Worst run after {STEPS} steps: <strong>{worst.toFixed(2)}</strong>. Single-sample gradient variance: <strong>{gradVar.toFixed(3)}</strong>.
          </p>
        </figure>
        <figure className="bse-chart">
          <p className="fig-panel-title">Average final policy</p>
          <table className="opt-table">
            <thead>
              <tr>
                <th scope="col">Response</th>
                <th scope="col">True mean reward</th>
                <th scope="col">Probability</th>
              </tr>
            </thead>
            <tbody>
              {ARMS.map((a, j) => (
                <tr key={a.name}>
                  <td>{a.name}</td>
                  <td>{a.mean}</td>
                  <td>
                    <span className="att-bar" style={{ width: `${Math.round(finalPolicy[j] * 90)}px` }} /> {finalPolicy[j].toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </figure>
      </div>
      <p className="opt-about">
        Each step samples responses from the current policy, scores them with a noisy reward, and raises the log-probability of each sampled response in proportion to its
        reward (or to its reward minus the batch average). Adding a constant to every reward changes nothing about which response is best.
      </p>
    </div>
  );
}
