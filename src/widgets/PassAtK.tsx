// pass@k explorer (src/lib/evaluation.ts): a base model that can solve many
// problems but rarely, against a tuned model that solves fewer but reliably.
// Which is "better" depends on k.
import { useState } from 'react';
import { baseRates, meanPassAtK, tunedRates } from '../lib/evaluation';
import { RUN_COLORS } from '../lib/palette';

const W = 560;
const H = 260;
const m = { l: 46, r: 16, t: 12, b: 42 };
const KS = Array.from({ length: 41 }, (_, i) => 2 ** (i * 0.25));

export default function PassAtK() {
  const [coverage, setCoverage] = useState(0.6);
  const [reliability, setReliability] = useState(0.9);
  const [logK, setLogK] = useState(0);
  const base = baseRates();
  const tuned = tunedRates(coverage, reliability);
  const sx = (k: number) => m.l + (Math.log2(k) / 10) * (W - m.l - m.r);
  const sy = (v: number) => m.t + (1 - v) * (H - m.t - m.b);
  const line = (rates: number[]) => KS.map((k, i) => `${i ? 'L' : 'M'}${sx(k).toFixed(1)} ${sy(meanPassAtK(rates, k)).toFixed(1)}`).join('');
  const k = 2 ** logK;
  const b = meanPassAtK(base, k);
  const t = meanPassAtK(tuned, k);
  let cross: number | undefined;
  for (let x = 1; x <= 1024 && cross === undefined; x++) if (meanPassAtK(base, x) > meanPassAtK(tuned, x)) cross = x;
  return (
    <div className="passk">
      <div className="opt-row">
        <label>
          Tuned model solves <input type="range" min={0.2} max={0.85} step={0.05} value={coverage} onChange={(e) => setCoverage(Number(e.target.value))} /> <output>{Math.round(coverage * 100)}%</output> of problems
        </label>
        <label>
          each with probability <input type="range" min={0.3} max={1} step={0.05} value={reliability} onChange={(e) => setReliability(Number(e.target.value))} /> <output>{reliability.toFixed(2)}</output>
        </label>
      </div>
      <div className="opt-row">
        <label>
          k <input type="range" min={0} max={10} step={1} value={logK} onChange={(e) => setLogK(Number(e.target.value))} /> <output>{k}</output>
        </label>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="pass@k against k for a base model and a tuned model">
        {[0, 0.25, 0.5, 0.75, 1].map((v) => (
          <g key={v}>
            <line x1={m.l} x2={W - m.r} y1={sy(v)} y2={sy(v)} className="fig-grid" />
            <text x={m.l - 6} y={sy(v) + 4} textAnchor="end" className="fig-tick">
              {Math.round(v * 100)}%
            </text>
          </g>
        ))}
        {[1, 4, 16, 64, 256, 1024].map((x) => (
          <text key={x} x={sx(x)} y={H - m.b + 16} textAnchor="middle" className="fig-tick">
            {x}
          </text>
        ))}
        <text x={(m.l + W - m.r) / 2} y={H - 6} textAnchor="middle" className="fig-label">
          k (answers sampled per problem)
        </text>
        <line x1={sx(k)} x2={sx(k)} y1={m.t} y2={H - m.b} stroke="#8a867d" strokeDasharray="4 3" />
        <path d={line(base)} fill="none" stroke={RUN_COLORS[1]} strokeWidth={2.4} />
        <path d={line(tuned)} fill="none" stroke={RUN_COLORS[0]} strokeWidth={2.4} />
      </svg>
      <ul className="fig-legend">
        <li>
          <span className="swatch" style={{ background: RUN_COLORS[1] }} />
          base model: pass@{k} = {(100 * b).toFixed(1)}%
        </li>
        <li>
          <span className="swatch" style={{ background: RUN_COLORS[0] }} />
          tuned model: pass@{k} = {(100 * t).toFixed(1)}%
        </li>
      </ul>
      <p className="opt-note">
        {cross ? (
          <>
            The base model overtakes the tuned one from k = <strong>{cross}</strong>.
          </>
        ) : (
          <>The tuned model stays ahead at every k shown.</>
        )}{' '}
        pass@1 rewards reliability; pass@k at large k rewards ever being right.
      </p>
      <p className="opt-about">
        100 synthetic problems. The base model can solve 85 of them, most with a low chance per attempt; the tuned model solves the share you set, at the chance you set, and nothing
        else. pass@k for a problem solved with chance p is 1 − (1 − p)^k.
      </p>
    </div>
  );
}
