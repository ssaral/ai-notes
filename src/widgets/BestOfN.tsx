// Best-of-n against a reward model with a blind spot (src/lib/preference.ts).
// Each response has a true quality and an amount of a "trick" the reward model
// over-rewards but people dislike. Picking the best of n by the reward model
// first finds better responses, then, for large n, finds the trick.
import { useMemo, useState } from 'react';
import { bestOfN } from '../lib/preference';
import { RUN_COLORS } from '../lib/palette';

const W = 520;
const H = 270;
const m = { l: 44, r: 14, t: 12, b: 42 };

export default function BestOfN({ overReward: or0 = 0.5, harm: h0 = 0.5 }: { overReward?: number; harm?: number }) {
  const [overReward, setOverReward] = useState(or0);
  const [harm, setHarm] = useState(h0);
  const pts = useMemo(() => bestOfN({ overReward, harm }), [overReward, harm]);
  const ys = pts.flatMap((p) => [p.proxy, p.truth]);
  const yMin = Math.min(-1, Math.floor(Math.min(...ys)));
  const yMax = Math.max(2, Math.ceil(Math.max(...ys)));
  const sx = (j: number) => m.l + (j / (pts.length - 1)) * (W - m.l - m.r);
  const sy = (v: number) => m.t + ((yMax - v) / (yMax - yMin)) * (H - m.t - m.b);
  const peak = pts.reduce((b, p, j) => (p.truth > pts[b].truth ? j : b), 0);
  const last = pts[pts.length - 1];
  const ticks = Array.from({ length: yMax - yMin + 1 }, (_, i) => yMin + i);
  const line = (key: 'proxy' | 'truth') => pts.map((p, j) => `${j ? 'L' : 'M'}${sx(j).toFixed(1)} ${sy(p[key]).toFixed(1)}`).join('');
  return (
    <div className="bon">
      <div className="opt-row">
        <label>
          Reward model over-rewards the trick <input type="range" min={0} max={1} step={0.05} value={overReward} onChange={(e) => setOverReward(Number(e.target.value))} />{' '}
          <output>{overReward.toFixed(2)}</output>
        </label>
        <label>
          People dislike the trick <input type="range" min={0} max={1} step={0.05} value={harm} onChange={(e) => setHarm(Number(e.target.value))} /> <output>{harm.toFixed(2)}</output>
        </label>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Reward-model score and true score of the best of n responses, as n grows">
        {ticks.map((v) => (
          <g key={v}>
            <line x1={m.l} x2={W - m.r} y1={sy(v)} y2={sy(v)} className="fig-grid" />
            <text x={m.l - 6} y={sy(v) + 4} textAnchor="end" className="fig-tick">
              {v}
            </text>
          </g>
        ))}
        {pts.map((p, j) => (
          <text key={p.n} x={sx(j)} y={H - m.b + 16} textAnchor="middle" className="fig-tick">
            {p.n}
          </text>
        ))}
        <text x={(m.l + W - m.r) / 2} y={H - 6} textAnchor="middle" className="fig-label">
          n, the number of samples to pick the best from
        </text>
        <line x1={sx(peak)} x2={sx(peak)} y1={m.t} y2={H - m.b} stroke="#8a867d" strokeDasharray="4 3" />
        <path d={line('proxy')} fill="none" stroke={RUN_COLORS[1]} strokeWidth={2.4} />
        <path d={line('truth')} fill="none" stroke={RUN_COLORS[0]} strokeWidth={2.4} />
      </svg>
      <ul className="fig-legend">
        <li>
          <span className="swatch" style={{ background: RUN_COLORS[1] }} />
          reward model's score of the chosen response
        </li>
        <li>
          <span className="swatch" style={{ background: RUN_COLORS[0] }} />
          true score, as people would judge it
        </li>
      </ul>
      <p className="opt-note">
        True score peaks at n = <strong>{pts[peak].n}</strong> ({pts[peak].truth.toFixed(2)}; KL from the base policy {pts[peak].kl.toFixed(2)} nats). At n = {last.n} the reward
        model says <strong>{last.proxy.toFixed(2)}</strong>, people say <strong>{last.truth.toFixed(2)}</strong>.
      </p>
      <p className="opt-about">
        Each response has a true quality (normally distributed) and an amount of a trick, such as flattery or padding, with a long tail: most responses use a little, a few use a lot.
        The reward model adds the trick to its score; people subtract it. Averages over 600 repeats.
      </p>
    </div>
  );
}
