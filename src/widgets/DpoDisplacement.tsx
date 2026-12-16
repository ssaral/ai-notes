// DPO likelihood displacement on four responses with hand-built embeddings
// (src/lib/preference.ts). As DPO widens the margin between the chosen and the
// rejected response, probability can flow to a response that was never in the
// data, and the chosen response's own probability can fall.
import { useMemo, useState } from 'react';
import { DPO_NAMES, DPO_REF, dpoLoss, dpoPath } from '../lib/preference';
import { RUN_COLORS } from '../lib/palette';

const W = 520;
const H = 260;
const m = { l: 44, r: 14, t: 12, b: 42 };
const COLORS = [RUN_COLORS[0], RUN_COLORS[2], RUN_COLORS[1], '#8a867d'];
const MAX_MARGIN = 3;

export default function DpoDisplacement() {
  const [similarity, setSimilarity] = useState(0.5);
  const [logBeta, setLogBeta] = useState(-1);
  const beta = 10 ** logBeta;
  const path = useMemo(() => dpoPath(similarity, beta, MAX_MARGIN), [similarity, beta]);
  const sx = (v: number) => m.l + (v / MAX_MARGIN) * (W - m.l - m.r);
  const sy = (p: number) => m.t + (1 - p) * (H - m.t - m.b);
  const chosen = path.probs[0];
  const peak = chosen.reduce((b, p, i) => (p > chosen[b] ? i : b), 0);
  const end = path.probs.map((p) => p[p.length - 1]);
  return (
    <div className="dpod">
      <div className="opt-row">
        <label>
          Similarity of chosen and rejected <input type="range" min={0} max={0.95} step={0.05} value={similarity} onChange={(e) => setSimilarity(Number(e.target.value))} />{' '}
          <output>{similarity.toFixed(2)}</output>
        </label>
        <label>
          β <input type="range" min={-1.3} max={-0.3} step={0.02} value={logBeta} onChange={(e) => setLogBeta(Number(e.target.value))} /> <output>{beta.toPrecision(2)}</output>
        </label>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Probability of each response as DPO's margin grows">
        {[0, 0.25, 0.5, 0.75, 1].map((v) => (
          <g key={v}>
            <line x1={m.l} x2={W - m.r} y1={sy(v)} y2={sy(v)} className="fig-grid" />
            <text x={m.l - 6} y={sy(v) + 4} textAnchor="end" className="fig-tick">
              {v}
            </text>
          </g>
        ))}
        {[0, 1, 2, 3].map((v) => (
          <text key={v} x={sx(v)} y={H - m.b + 16} textAnchor="middle" className="fig-tick">
            {v}
          </text>
        ))}
        <text x={(m.l + W - m.r) / 2} y={H - 6} textAnchor="middle" className="fig-label">
          DPO margin: how much more the policy favours chosen over rejected
        </text>
        <line x1={sx(path.margins[peak])} x2={sx(path.margins[peak])} y1={m.t} y2={H - m.b} stroke="#8a867d" strokeDasharray="4 3" />
        {path.probs.map((p, k) => (
          <path key={k} d={p.map((v, i) => `${i ? 'L' : 'M'}${sx(path.margins[i]).toFixed(1)} ${sy(v).toFixed(1)}`).join('')} fill="none" stroke={COLORS[k]} strokeWidth={2.4} />
        ))}
      </svg>
      <ul className="fig-legend">
        {DPO_NAMES.map((n, k) => (
          <li key={n}>
            <span className="swatch" style={{ background: COLORS[k] }} />
            {n} (starts at {DPO_REF[k].toFixed(2)})
          </li>
        ))}
      </ul>
      <p className="opt-note">
        The chosen response peaks at <strong>{chosen[peak].toFixed(2)}</strong> when the margin is {path.margins[peak].toFixed(2)}. At margin {MAX_MARGIN}, where the DPO loss is{' '}
        {dpoLoss(MAX_MARGIN).toFixed(3)}, it has <strong>{end[0].toFixed(2)}</strong> and the unseen response <strong>{end[2].toFixed(2)}</strong>.
      </p>
      <p className="opt-about">
        A toy with four responses and hand-built two-dimensional embeddings: the policy's log-probabilities move with the embeddings, as a network's do. DPO only sees the pair
        "chosen beats rejected", so it pushes along the difference between their embeddings, and any response further along that direction gains more than the chosen one.
      </p>
    </div>
  );
}
