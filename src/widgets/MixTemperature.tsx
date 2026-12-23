// Mixture temperature explorer (src/lib/datapipe.ts): six data sources of very
// different sizes (illustrative numbers), sampled with q_i proportional to
// n_i^alpha. Lowering alpha gives small sources more of the training budget,
// and with it more repeats of the same text.
import { useState } from 'react';
import { temperatureShares } from '../lib/datapipe';
import { RUN_COLORS } from '../lib/palette';

const SOURCES = [
  { name: 'Source A', n: 1000 },
  { name: 'Source B', n: 200 },
  { name: 'Source C', n: 50 },
  { name: 'Source D', n: 10 },
  { name: 'Source E', n: 2 },
  { name: 'Source F', n: 0.5 },
];

export default function MixTemperature() {
  const [alpha, setAlpha] = useState(0.3);
  const [budget, setBudget] = useState(500);
  const sizes = SOURCES.map((s) => s.n);
  const natural = temperatureShares(sizes, 1);
  const q = temperatureShares(sizes, alpha);
  const W = 560;
  const rowH = 30;
  const left = 130;
  const barW = 250;
  const H = SOURCES.length * rowH + 8;
  return (
    <div className="mix">
      <div className="opt-row">
        <label>
          α_mix <input type="range" min={0} max={1} step={0.05} value={alpha} onChange={(e) => setAlpha(Number(e.target.value))} /> <output>{alpha.toFixed(2)}</output>
        </label>
        <label>
          training budget <input type="range" min={100} max={2000} step={100} value={budget} onChange={(e) => setBudget(Number(e.target.value))} /> <output>{budget}B</output> tokens
        </label>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Share of training tokens per source, natural and after temperature sampling">
        {SOURCES.map((s, i) => {
          const y = i * rowH + 4;
          const e = (q[i] * budget) / s.n;
          return (
            <g key={s.name}>
              <text x={left - 8} y={y + 15} textAnchor="end" className="fig-tick">
                {s.name} ({s.n}B)
              </text>
              <rect x={left} y={y + 2} width={Math.max(1, barW * natural[i])} height={8} rx={2} fill="#c9c5bb" />
              <rect x={left} y={y + 12} width={Math.max(1, barW * q[i])} height={10} rx={2} fill={RUN_COLORS[0]} />
              <text x={left + barW + 10} y={y + 20} className="fig-tick">
                {(100 * q[i]).toFixed(1)}% · {e < 10 ? e.toFixed(2) : e.toFixed(0)} epochs
              </text>
            </g>
          );
        })}
      </svg>
      <ul className="fig-legend">
        <li>
          <span className="swatch box" style={{ background: '#c9c5bb' }} />
          share of the available tokens (α_mix = 1)
        </li>
        <li>
          <span className="swatch box" style={{ background: RUN_COLORS[0] }} />
          share of training tokens at this α_mix
        </li>
      </ul>
      <p className="opt-note">
        Epochs = how many times each source's text is seen: q_i × budget / n_i. At α_mix = 1 every source is seen {(budget / sizes.reduce((a, b) => a + b, 0)).toFixed(2)} times; lowering α_mix spends more of the budget on small sources, which then repeat. Sizes are illustrative.
      </p>
    </div>
  );
}
