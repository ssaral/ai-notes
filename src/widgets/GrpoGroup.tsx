// GRPO group advantages (src/lib/preference.ts). Sample a group of answers to
// one prompt, score each right (1) or wrong (0), and use each answer's reward
// relative to the group as its advantage. Click answers to flip them.
import { useState } from 'react';
import { groupAdvantages, noSignalProb } from '../lib/preference';
import { RUN_COLORS } from '../lib/palette';

const W = 300;
const H = 200;
const m = { l: 40, r: 12, t: 10, b: 40 };

export default function GrpoGroup() {
  const [rewards, setRewards] = useState([1, 0, 0, 1, 0, 0, 0, 0]);
  const [scale, setScale] = useState(true);
  const G = rewards.length;
  const adv = groupAdvantages(rewards, scale);
  const right = rewards.filter((r) => r === 1).length;
  const resize = (n: number) => setRewards(Array.from({ length: n }, (_, i) => rewards[i] ?? 0));
  const maxAbs = Math.max(1, ...adv.map(Math.abs));
  const ps = Array.from({ length: 51 }, (_, i) => i / 50);
  const sx = (p: number) => m.l + p * (W - m.l - m.r);
  const sy = (v: number) => m.t + (1 - v) * (H - m.t - m.b);
  const p = right / G;
  return (
    <div className="grpo">
      <div className="opt-row">
        <label>
          Group size G{' '}
          <select value={G} onChange={(e) => resize(Number(e.target.value))}>
            {[4, 8, 16].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <label>
          <input type="checkbox" checked={scale} onChange={(e) => setScale(e.target.checked)} /> divide by the group's standard deviation (GRPO; off is Dr. GRPO)
        </label>
      </div>
      <div className="bse-grid">
        <figure className="bse-chart">
          <p className="fig-panel-title">Answers to one prompt: click to mark right or wrong</p>
          <div className="grpo-rows">
            {rewards.map((r, i) => (
              <button
                key={i}
                type="button"
                className="grpo-row"
                aria-pressed={r === 1}
                onClick={() => setRewards(rewards.map((v, j) => (j === i ? 1 - v : v)))}
              >
                <span className="grpo-tag" style={{ background: r ? '#caecc8' : '#f9bebe' }}>
                  #{i + 1} {r ? 'right' : 'wrong'}
                </span>
                <span className="grpo-bar-track">
                  <span
                    className="grpo-bar"
                    style={{
                      left: adv[i] >= 0 ? '50%' : `${50 + (adv[i] / maxAbs) * 50}%`,
                      width: `${(Math.abs(adv[i]) / maxAbs) * 50}%`,
                      background: adv[i] >= 0 ? RUN_COLORS[0] : RUN_COLORS[2],
                    }}
                  />
                </span>
                <span className="grpo-val">{adv[i] >= 0 ? '+' : '−'}{Math.abs(adv[i]).toFixed(2)}</span>
              </button>
            ))}
          </div>
          <p className="opt-note">
            {right === 0 || right === G ? (
              <strong>Every answer scored the same, so every advantage is 0: this prompt teaches nothing.</strong>
            ) : (
              <>
                {right} of {G} right. Each right answer is pushed up by {adv[rewards.indexOf(1)].toFixed(2)}, each wrong one down by {Math.abs(adv[rewards.indexOf(0)]).toFixed(2)}.
              </>
            )}
          </p>
        </figure>
        <figure className="bse-chart">
          <p className="fig-panel-title">Chance a group of {G} is all right or all wrong</p>
          <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Probability that a group gives no learning signal, against the prompt's success rate">
            {[0, 0.5, 1].map((v) => (
              <g key={v}>
                <line x1={m.l} x2={W - m.r} y1={sy(v)} y2={sy(v)} className="fig-grid" />
                <text x={m.l - 6} y={sy(v) + 4} textAnchor="end" className="fig-tick">
                  {v}
                </text>
              </g>
            ))}
            {[0, 0.5, 1].map((v) => (
              <text key={v} x={sx(v)} y={H - m.b + 16} textAnchor="middle" className="fig-tick">
                {v}
              </text>
            ))}
            <text x={(m.l + W - m.r) / 2} y={H - 6} textAnchor="middle" className="fig-label">
              how often the model solves this prompt
            </text>
            <path d={ps.map((q, i) => `${i ? 'L' : 'M'}${sx(q).toFixed(1)} ${sy(noSignalProb(q, G)).toFixed(1)}`).join('')} fill="none" stroke={RUN_COLORS[0]} strokeWidth={2.4} />
            <circle cx={sx(p)} cy={sy(noSignalProb(p, G))} r={4} fill={RUN_COLORS[1]} />
          </svg>
          <p className="opt-note">
            For a prompt solved {Math.round(p * 100)}% of the time, {Math.round(noSignalProb(p, G) * 100)}% of groups of {G} carry no signal.
          </p>
        </figure>
      </div>
      <p className="opt-about">
        GRPO gives every token of an answer the same advantage: the answer's reward minus the group's mean, divided by the group's standard deviation. Dividing makes rare right answers
        on hard prompts count heavily; leaving it out (Dr. GRPO) weighs every prompt by how much its answers differ.
      </p>
    </div>
  );
}
