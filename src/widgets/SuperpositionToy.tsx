// Toy model of superposition (Elhage et al., 2022; src/lib/interp.ts): five
// features of decreasing importance squeezed into two dimensions. Dense
// features get two orthogonal directions; sparse ones share the plane.
import { useMemo, useState } from 'react';
import { featureNorms, trainSuperposition } from '../lib/interp';
import { RUN_COLORS } from '../lib/palette';

const LEVELS = [1, 0.3, 0.1, 0.03];
const S = 260;
const C = S / 2;
const R = 90;

export default function SuperpositionToy() {
  const [level, setLevel] = useState(0);
  const pOn = LEVELS[level];
  const model = useMemo(() => trainSuperposition({ pOn, steps: 2500, batch: 128 }), [pOn]);
  const norms = featureNorms(model);
  const kept = norms.filter((x) => x > 0.5).length;
  return (
    <div className="supertoy">
      <div className="opt-row">
        <span>Each feature is active</span>
        {LEVELS.map((p, i) => (
          <button key={p} type="button" aria-pressed={i === level} onClick={() => setLevel(i)} style={i === level ? { fontWeight: 600 } : undefined}>
            {p === 1 ? 'always' : `${Math.round(p * 100)}% of the time`}
          </button>
        ))}
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center' }}>
        <svg viewBox={`0 0 ${S} ${S}`} width={S} role="img" aria-label="Directions the model gives each of five features in its two-dimensional hidden space">
          <circle cx={C} cy={C} r={R} fill="none" className="fig-grid" />
          <line x1={C - R - 10} x2={C + R + 10} y1={C} y2={C} className="fig-grid" />
          <line y1={C - R - 10} y2={C + R + 10} x1={C} x2={C} className="fig-grid" />
          {model.W[0].map((_, i) => {
            const x = model.W[0][i];
            const y = model.W[1][i];
            return (
              <g key={i}>
                <line x1={C} y1={C} x2={C + R * x} y2={C - R * y} stroke={RUN_COLORS[i]} strokeWidth={3} strokeLinecap="round" />
                <circle cx={C + R * x} cy={C - R * y} r={5} fill={RUN_COLORS[i]} />
              </g>
            );
          })}
        </svg>
        <div>
          {norms.map((v, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem' }}>
              <span style={{ width: '5.5rem', color: RUN_COLORS[i] }}>feature {i + 1}</span>
              <span style={{ display: 'inline-block', width: `${Math.min(v, 1.3) * 80}px`, height: 10, background: RUN_COLORS[i], borderRadius: 2 }} />
              <output>{v.toFixed(2)}</output>
            </div>
          ))}
          <p className="opt-note" style={{ marginBottom: 0 }}>
            Bars: length of each feature's direction (importance falls from 1 to 5).
          </p>
        </div>
      </div>
      <p className="opt-note">
        <strong>{kept}</strong> of 5 features get a direction in 2 dimensions.{' '}
        {kept > 2 ? 'They share the plane, so they interfere; features pointing in opposite directions interfere only negatively, which the ReLU and bias clip, and sparsity makes the rest rare.' : 'Two orthogonal directions for the two most important features; the rest are dropped.'}
      </p>
      <p className="opt-about">Trained here, in your browser: x̂ = ReLU(WᵀWx + b) with W of size 2 × 5, loss weighted by importance 0.85^i, Adam, 2,500 steps.</p>
    </div>
  );
}
