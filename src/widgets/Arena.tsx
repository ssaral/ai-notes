// Arena simulator (src/lib/evaluation.ts): six models with known strengths,
// random pairwise votes, Bradley–Terry ratings with bootstrap intervals. More
// votes shrink the intervals; close models stay hard to separate.
import { useMemo, useState } from 'react';
import { bootstrapRatings, simulateVotes } from '../lib/evaluation';
import { RUN_COLORS } from '../lib/palette';

const NAMES = ['A', 'B', 'C', 'D', 'E', 'F'];
const W = 560;
const rowH = 34;
const left = 120;
const lo = 780;
const hi = 1220;

export default function Arena() {
  const [logVotes, setLogVotes] = useState(3);
  const [gap, setGap] = useState(20);
  const [seed, setSeed] = useState(7);
  const total = Math.round(10 ** logVotes);
  const truth = [1150, 1150 - gap, 1080, 1000, 950, 900];
  const mean = truth.reduce((a, b) => a + b, 0) / truth.length;
  const centred = truth.map((r) => r - mean + 1000);
  const est = useMemo(() => bootstrapRatings(simulateVotes(truth, total, seed), total), [total, gap, seed]);
  const sx = (r: number) => left + ((r - lo) / (hi - lo)) * (W - left - 20);
  const order = [...est.keys()].sort((a, b) => est[b].rating - est[a].rating);
  const H = NAMES.length * rowH + 30;
  return (
    <div className="arena">
      <div className="opt-row">
        <label>
          Votes <input type="range" min={2} max={4.5} step={0.25} value={logVotes} onChange={(e) => setLogVotes(Number(e.target.value))} /> <output>{total.toLocaleString('en')}</output>
        </label>
        <label>
          True gap between the top two <input type="range" min={0} max={80} step={5} value={gap} onChange={(e) => setGap(Number(e.target.value))} /> <output>{gap} points</output>
        </label>
        <button type="button" onClick={() => setSeed((s) => s + 1)}>
          New votes
        </button>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Estimated ratings with 95% intervals against true ratings">
        {[800, 900, 1000, 1100, 1200].map((r) => (
          <g key={r}>
            <line x1={sx(r)} x2={sx(r)} y1={4} y2={H - 24} className="fig-grid" />
            <text x={sx(r)} y={H - 8} textAnchor="middle" className="fig-tick">
              {r}
            </text>
          </g>
        ))}
        {order.map((i, row) => (
          <g key={i}>
            <text x={left - 10} y={row * rowH + 24} textAnchor="end" className="fig-node-text">
              #{row + 1} model {NAMES[i]}
            </text>
            <line x1={sx(est[i].lo)} x2={sx(est[i].hi)} y1={row * rowH + 20} y2={row * rowH + 20} stroke={RUN_COLORS[0]} strokeWidth={3} strokeLinecap="round" />
            <circle cx={sx(est[i].rating)} cy={row * rowH + 20} r={5} fill={RUN_COLORS[0]} />
            <path d={`M${sx(centred[i])} ${row * rowH + 10} l5 -7 h-10 z`} fill={RUN_COLORS[2]} />
          </g>
        ))}
      </svg>
      <ul className="fig-legend">
        <li>
          <span className="swatch" style={{ background: RUN_COLORS[0] }} />
          estimated rating with a 95% bootstrap interval
        </li>
        <li>
          <span className="swatch" style={{ background: RUN_COLORS[2] }} />
          true rating
        </li>
      </ul>
      <p className="opt-note">
        Interval for model A: ±{((est[0].hi - est[0].lo) / 2).toFixed(0)} points. {est[0].lo <= est[1].hi && est[1].lo <= est[0].hi ? 'A and B overlap: no clear separation yet (a test on the difference would be sharper).' : 'A and B are separated.'}
      </p>
      <p className="opt-about">
        Each vote picks two of the six models at random; the stronger wins with probability 1 / (1 + 10^(−difference/400)). Ratings are refitted from the votes with Bradley–Terry and
        resampled 60 times for the intervals. Scale centred on 1000.
      </p>
    </div>
  );
}
