// Calibration lab (src/lib/evaluation.ts): a reliability diagram for an
// overconfident model, and temperature scaling to repair it.
import { useState } from 'react';
import { accuracy, meanConfidence, nll, overconfidentPredictions, reliability, withTemperature } from '../lib/evaluation';
import { RUN_COLORS } from '../lib/palette';

const W = 420;
const H = 320;
const m = { l: 50, r: 16, t: 12, b: 44 };
const BASE = overconfidentPredictions();

export default function CalibrationLab() {
  const [tau, setTau] = useState(1);
  const preds = withTemperature(BASE, tau);
  const { table, ece } = reliability(preds);
  const sx = (v: number) => m.l + ((v - 0.5) / 0.5) * (W - m.l - m.r);
  const sy = (v: number) => m.t + (1 - (v - 0.4) / 0.6) * (H - m.t - m.b);
  const ticks = [0.5, 0.6, 0.7, 0.8, 0.9, 1];
  return (
    <div className="calib">
      <div className="opt-row">
        <label>
          Temperature τ <input type="range" min={0.5} max={3} step={0.05} value={tau} onChange={(e) => setTau(Number(e.target.value))} /> <output>{tau.toFixed(2)}</output>
        </label>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ maxWidth: 460 }} role="img" aria-label="Reliability diagram: accuracy in each confidence bin against the bin's confidence">
        {ticks.map((v) => (
          <g key={v}>
            <line x1={m.l} x2={W - m.r} y1={sy(v)} y2={sy(v)} className="fig-grid" />
            <text x={m.l - 6} y={sy(v) + 4} textAnchor="end" className="fig-tick">
              {Math.round(v * 100)}%
            </text>
            <text x={sx(v)} y={H - m.b + 16} textAnchor="middle" className="fig-tick">
              {Math.round(v * 100)}%
            </text>
          </g>
        ))}
        <text x={(m.l + W - m.r) / 2} y={H - 6} textAnchor="middle" className="fig-label">
          stated confidence
        </text>
        <text x={14} y={(m.t + H - m.b) / 2} textAnchor="middle" className="fig-label" transform={`rotate(-90 14 ${(m.t + H - m.b) / 2})`}>
          share actually right
        </text>
        <line x1={sx(0.5)} y1={sy(0.5)} x2={sx(1)} y2={sy(1)} stroke="#8a867d" strokeDasharray="5 4" />
        {table.map((r) =>
          r.n ? (
            <g key={r.lo}>
              <line x1={sx(r.conf)} x2={sx(r.conf)} y1={sy(r.conf)} y2={sy(r.acc)} stroke={RUN_COLORS[2]} strokeWidth={2} />
              <circle cx={sx(r.conf)} cy={sy(r.acc)} r={3 + Math.sqrt(r.n) / 4} fill={RUN_COLORS[0]} fillOpacity={0.85} />
            </g>
          ) : null,
        )}
      </svg>
      <ul className="fig-legend">
        <li>
          <span className="swatch" style={{ background: RUN_COLORS[0] }} />
          one dot per confidence bin, sized by how many answers fall in it
        </li>
        <li>
          <span className="swatch" style={{ background: RUN_COLORS[2] }} />
          gap to the diagonal (perfect calibration)
        </li>
      </ul>
      <p className="opt-note">
        Average confidence <strong>{(100 * meanConfidence(preds)).toFixed(1)}%</strong>, accuracy <strong>{(100 * accuracy(preds)).toFixed(1)}%</strong>. ECE{' '}
        <strong>{ece.toFixed(3)}</strong>, log loss {nll(preds).toFixed(3)}. Accuracy never changes: temperature only rescales confidence.
      </p>
      <p className="opt-about">2,000 synthetic answers whose confidence is twice as extreme, in logits, as their real chance of being right; τ = 2 undoes exactly that.</p>
    </div>
  );
}
