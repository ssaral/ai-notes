// PPO clip explorer: the clipped surrogate objective for one action as a
// function of the probability ratio between the new and old policy, for a
// good action (positive advantage) and a bad one (negative advantage).
// Shaded where the gradient is cut off. Exact function (src/lib/rl.ts).
import { useState } from 'react';
import { ppoObjective, ppoGradientFlows } from '../lib/rl';
import { RUN_COLORS } from '../lib/palette';

const W = 330;
const H = 220;
const m = { l: 44, r: 12, t: 12, b: 36 };

function Panel({ adv, eps, ratio }: { adv: number; eps: number; ratio: number }) {
  const rs = Array.from({ length: 201 }, (_, i) => (i / 200) * 2);
  const ys = rs.map((r) => ppoObjective(r, adv, eps));
  const yLo = adv > 0 ? 0 : -2;
  const yHi = adv > 0 ? 2 : 0;
  const sx = (r: number) => m.l + (r / 2) * (W - m.l - m.r);
  const sy = (y: number) => H - m.b - ((y - yLo) / (yHi - yLo)) * (H - m.t - m.b);
  const flat = adv > 0 ? [1 + eps, 2] : [0, 1 - eps];
  const d = rs.map((r, i) => `${i ? 'L' : 'M'}${sx(r).toFixed(1)} ${sy(ys[i]).toFixed(1)}`).join('');
  const raw = `M${sx(0)} ${sy(0)}L${sx(2)} ${sy(2 * adv)}`;
  const flows = ppoGradientFlows(ratio, adv, eps);
  return (
    <figure className="bse-chart">
      <p className="fig-panel-title">{adv > 0 ? 'A good action (advantage +1)' : 'A bad action (advantage −1)'}</p>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`Clipped PPO objective for advantage ${adv}`}>
        <rect x={sx(flat[0])} y={m.t} width={sx(flat[1]) - sx(flat[0])} height={H - m.t - m.b} fill="var(--border)" fillOpacity={0.45} />
        {[yLo, (yLo + yHi) / 2, yHi].map((y) => (
          <g key={y}>
            <line x1={m.l} x2={W - m.r} y1={sy(y)} y2={sy(y)} className="fig-grid" />
            <text x={m.l - 6} y={sy(y) + 4} textAnchor="end" className="fig-tick">
              {y}
            </text>
          </g>
        ))}
        {[0, 0.5, 1, 1.5, 2].map((r) => (
          <text key={r} x={sx(r)} y={H - m.b + 16} textAnchor="middle" className="fig-tick">
            {r}
          </text>
        ))}
        <text x={(m.l + W - m.r) / 2} y={H - 4} textAnchor="middle" className="fig-label">
          probability ratio ρ = π_new / π_old
        </text>
        <path d={raw} fill="none" stroke="#8a867d" strokeDasharray="4 3" />
        <path d={d} fill="none" stroke={adv > 0 ? RUN_COLORS[0] : RUN_COLORS[2]} strokeWidth={2.6} />
        <line x1={sx(ratio)} x2={sx(ratio)} y1={m.t} y2={H - m.b} stroke="var(--text)" strokeWidth={1} />
        <circle cx={sx(ratio)} cy={sy(ppoObjective(ratio, adv, eps))} r={4.5} fill="var(--text)" />
      </svg>
      <p className="opt-note">
        At ρ = {ratio.toFixed(2)}: objective {ppoObjective(ratio, adv, eps).toFixed(2)}, {flows ? 'gradient still pushes' : 'gradient is zero (clipped)'}.
      </p>
    </figure>
  );
}

export default function PpoClip() {
  const [eps, setEps] = useState(0.2);
  const [ratio, setRatio] = useState(1.3);
  return (
    <div className="ppo">
      <div className="opt-row">
        <label>
          Clip range ε<sub>clip</sub> <input type="range" min={0.05} max={0.5} step={0.01} value={eps} onChange={(e) => setEps(Number(e.target.value))} /> <output>{eps.toFixed(2)}</output>
        </label>
        <label>
          Ratio ρ <input type="range" min={0} max={2} step={0.01} value={ratio} onChange={(e) => setRatio(Number(e.target.value))} /> <output>{ratio.toFixed(2)}</output>
        </label>
      </div>
      <div className="bse-grid">
        <Panel adv={1} eps={eps} ratio={ratio} />
        <Panel adv={-1} eps={eps} ratio={ratio} />
      </div>
      <p className="opt-about">
        Solid: PPO's clipped objective. Dashed: the unclipped ρ·A, which keeps rewarding bigger changes forever. Grey band: where the clip has removed the gradient, so the
        policy stops moving that action's probability further in that direction.
      </p>
    </div>
  );
}
