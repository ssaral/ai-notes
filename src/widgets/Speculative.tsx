// Speculative decoding explorer (src/lib/inference.ts; Leviathan et al.,
// 2023): a cheap draft model proposes tokens, the target model checks them in
// one pass. The payoff depends on how often drafts are accepted and on how
// much the draft costs.
import { useState } from 'react';
import { specExpectedTokens, specSpeedup } from '../lib/inference';
import { RUN_COLORS } from '../lib/palette';

const W = 560;
const H = 250;
const m = { l: 44, r: 16, t: 12, b: 42 };
const NS = Array.from({ length: 16 }, (_, i) => i + 1);

export default function Speculative() {
  const [a, setA] = useState(0.8);
  const [c, setC] = useState(0.05);
  const speed = NS.map((n) => specSpeedup(a, n, c));
  const tokens = NS.map((n) => specExpectedTokens(a, n));
  const best = speed.indexOf(Math.max(...speed));
  const yMax = Math.max(4, Math.ceil(Math.max(...tokens)));
  const sx = (n: number) => m.l + ((n - 1) / 15) * (W - m.l - m.r);
  const sy = (v: number) => m.t + (1 - v / yMax) * (H - m.t - m.b);
  const line = (vals: number[]) => vals.map((v, i) => `${i ? 'L' : 'M'}${sx(i + 1).toFixed(1)} ${sy(v).toFixed(1)}`).join('');
  return (
    <div className="spec">
      <div className="opt-row">
        <label>
          Acceptance rate α_acc <input type="range" min={0.3} max={0.98} step={0.01} value={a} onChange={(e) => setA(Number(e.target.value))} /> <output>{a.toFixed(2)}</output>
        </label>
        <label>
          Draft cost per pass, relative to the target <input type="range" min={0.01} max={0.5} step={0.01} value={c} onChange={(e) => setC(Number(e.target.value))} /> <output>{c.toFixed(2)}</output>
        </label>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Tokens per target pass and speedup against the number of drafted tokens">
        {Array.from({ length: yMax + 1 }, (_, v) => (
          <g key={v}>
            <line x1={m.l} x2={W - m.r} y1={sy(v)} y2={sy(v)} className="fig-grid" />
            <text x={m.l - 6} y={sy(v) + 4} textAnchor="end" className="fig-tick">
              {v}
            </text>
          </g>
        ))}
        {[1, 4, 8, 12, 16].map((n) => (
          <text key={n} x={sx(n)} y={H - m.b + 16} textAnchor="middle" className="fig-tick">
            {n}
          </text>
        ))}
        <text x={(m.l + W - m.r) / 2} y={H - 6} textAnchor="middle" className="fig-label">
          tokens drafted per step (n_draft)
        </text>
        <line x1={m.l} x2={W - m.r} y1={sy(1)} y2={sy(1)} stroke="#8a867d" strokeDasharray="4 3" />
        <path d={line(tokens)} fill="none" stroke={RUN_COLORS[1]} strokeWidth={2.4} />
        <path d={line(speed)} fill="none" stroke={RUN_COLORS[0]} strokeWidth={2.4} />
        <circle cx={sx(best + 1)} cy={sy(speed[best])} r={5} fill={RUN_COLORS[0]} />
      </svg>
      <ul className="fig-legend">
        <li>
          <span className="swatch" style={{ background: RUN_COLORS[1] }} />
          tokens produced per target-model pass
        </li>
        <li>
          <span className="swatch" style={{ background: RUN_COLORS[0] }} />
          speedup over plain decoding
        </li>
      </ul>
      <p className="opt-note">
        Best: draft <strong>{best + 1}</strong> tokens, for <strong>{speed[best].toFixed(2)}×</strong> the speed ({tokens[best].toFixed(2)} tokens per target pass). The output distribution is
        exactly the target model's either way.
      </p>
      <p className="opt-about">
        Expected tokens per pass (1 − α^(n+1)) / (1 − α) and speedup divided by (n·c + 1), from Leviathan et al. (2023), assuming each drafted token is accepted independently with rate α.
      </p>
    </div>
  );
}
