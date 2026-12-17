// Loss-scaling explorer (src/lib/systems.ts, src/lib/numformats.ts): gradient
// magnitudes span many orders of magnitude; multiplying them by a scale moves
// the whole spread into FP16's range, until the largest ones overflow.
import { useMemo, useState } from 'react';
import { gradientLog10, lossScaleOutcome } from '../lib/systems';
import { RUN_COLORS } from '../lib/palette';

const W = 560;
const H = 230;
const m = { l: 14, r: 14, t: 26, b: 40 };
const X0 = -12;
const X1 = 7;
const SUB = Math.log10(2 ** -24); // smallest FP16 subnormal
const NORM = Math.log10(2 ** -14); // smallest FP16 normal
const MAX = Math.log10(65504);

export default function LossScale() {
  const [log2s, setLog2s] = useState(0);
  const grads = useMemo(() => gradientLog10(), []);
  const scale = 2 ** log2s;
  const shifted = grads.map((l) => l + Math.log10(scale));
  const out = lossScaleOutcome(grads, scale);
  const bins = 76;
  const counts = new Array(bins).fill(0);
  for (const l of shifted) {
    const b = Math.floor(((l - X0) / (X1 - X0)) * bins);
    if (b >= 0 && b < bins) counts[b]++;
  }
  const maxC = Math.max(...counts);
  const sx = (l: number) => m.l + ((l - X0) / (X1 - X0)) * (W - m.l - m.r);
  const base = H - m.b;
  return (
    <div className="lscale">
      <div className="opt-row">
        <label>
          Loss scale <input type="range" min={0} max={30} step={1} value={log2s} onChange={(e) => setLog2s(Number(e.target.value))} /> <output>2^{log2s} = {scale.toLocaleString('en')}</output>
        </label>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Histogram of scaled gradient magnitudes against FP16's representable range">
        <rect x={sx(X0)} y={m.t} width={sx(SUB - Math.log10(2)) - sx(X0)} height={base - m.t} fill="#f9bebe" opacity={0.6} />
        <rect x={sx(SUB - Math.log10(2))} y={m.t} width={sx(NORM) - sx(SUB - Math.log10(2))} height={base - m.t} fill="#f9dca4" opacity={0.6} />
        <rect x={sx(MAX)} y={m.t} width={sx(X1) - sx(MAX)} height={base - m.t} fill="#f9bebe" opacity={0.6} />
        <text x={sx((X0 + SUB) / 2)} y={m.t - 8} textAnchor="middle" className="fig-tick">
          rounds to 0
        </text>
        <text x={sx((SUB + NORM) / 2)} y={m.t - 8} textAnchor="middle" className="fig-tick">
          subnormal
        </text>
        <text x={sx((NORM + MAX) / 2)} y={m.t - 8} textAnchor="middle" className="fig-tick">
          FP16 normal range
        </text>
        <text x={sx(MAX) + 4} y={m.t - 8} className="fig-tick">
          inf
        </text>
        {counts.map((c, i) => {
          const x0 = X0 + (i * (X1 - X0)) / bins;
          const h = (c / maxC) * (base - m.t - 6);
          return <rect key={i} x={sx(x0) + 0.5} y={base - h} width={(W - m.l - m.r) / bins - 1} height={h} fill={RUN_COLORS[0]} />;
        })}
        <line x1={m.l} x2={W - m.r} y1={base} y2={base} className="fig-grid" />
        {[-12, -9, -6, -3, 0, 3, 6].map((v) => (
          <text key={v} x={sx(v)} y={base + 16} textAnchor="middle" className="fig-tick">
            1e{v}
          </text>
        ))}
        <text x={(m.l + W - m.r) / 2} y={H - 6} textAnchor="middle" className="fig-label">
          |gradient| × loss scale
        </text>
      </svg>
      <p className="opt-note">
        Flushed to zero: <strong>{(100 * out.zero).toFixed(1)}%</strong>. Overflowed to infinity: <strong>{(100 * out.overflow).toFixed(1)}%</strong>. Mean rounding error of the rest:{' '}
        {(100 * out.meanRelErr).toFixed(2)}%.
      </p>
      <p className="opt-about">
        An illustrative spread of 2,000 gradient magnitudes, centred at 10⁻⁶ and spanning about ten orders of magnitude, rounded exactly into FP16. Any overflow makes the step unusable, which
        is why dynamic loss scaling skips that step and halves the scale.
      </p>
    </div>
  );
}
