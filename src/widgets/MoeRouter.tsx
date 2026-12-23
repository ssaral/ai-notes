// Mixture-of-experts routing (src/lib/transformer.ts): 64 random tokens, 8
// experts, each token sent to its top k_act experts by a random (untrained)
// router. The load per expert, a capacity limit, and two ways to balance:
// Switch's auxiliary loss value (reported, not trained here) and a
// DeepSeek-V3-style routing bias nudged after each pass.
import { useMemo, useState } from 'react';
import { balanceBias, route, routingToy } from '../lib/transformer';
import { RUN_COLORS } from '../lib/palette';

const T = 64;
const N = 8;

export default function MoeRouter() {
  const [k, setK] = useState(2);
  const [steps, setSteps] = useState(0);
  const [cap, setCap] = useState(1.25);
  const { tokens, Wr } = useMemo(() => routingToy(T, 8, N), []);
  const bias = useMemo(() => balanceBias(tokens, Wr, k, steps), [tokens, Wr, k, steps]);
  const r = route(tokens, Wr, k, bias);
  const fair = (T * k) / N;
  const limit = Math.floor(fair * cap);
  const dropped = r.load.reduce((s, l) => s + Math.max(0, l - limit), 0);
  const W = 560;
  const left = 80;
  const rowH = 24;
  const max = Math.max(...r.load, limit) * 1.1;
  const sx = (v: number) => (v / max) * (W - left - 60);
  return (
    <div className="moe">
      <div className="opt-row">
        <label>
          experts per token k_act{' '}
          <select value={k} onChange={(e) => setK(Number(e.target.value))}>
            {[1, 2, 4].map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <label>
          balancing passes <input type="range" min={0} max={60} value={steps} onChange={(e) => setSteps(Number(e.target.value))} /> <output>{steps}</output>
        </label>
        <label>
          capacity factor c_cap <input type="range" min={1} max={2} step={0.25} value={cap} onChange={(e) => setCap(Number(e.target.value))} /> <output>{cap.toFixed(2)}</output>
        </label>
      </div>
      <svg viewBox={`0 0 ${W} ${N * rowH + 30}`} width="100%" role="img" aria-label="Tokens routed to each of 8 experts, against a capacity limit">
        {r.load.map((l, e) => (
          <g key={e}>
            <text x={left - 8} y={e * rowH + 17} textAnchor="end" className="fig-tick">
              expert {e + 1}
            </text>
            <rect x={left} y={e * rowH + 5} width={Math.max(1, sx(Math.min(l, limit)))} height={14} rx={2} fill={RUN_COLORS[0]} />
            {l > limit && <rect x={left + sx(limit)} y={e * rowH + 5} width={sx(l - limit)} height={14} rx={2} fill={RUN_COLORS[2]} />}
            <text x={left + sx(l) + 6} y={e * rowH + 17} className="fig-tick">
              {l}
            </text>
          </g>
        ))}
        <line x1={left + sx(fair)} x2={left + sx(fair)} y1={0} y2={N * rowH} stroke="#8a867d" strokeDasharray="4 3" />
        <line x1={left + sx(limit)} x2={left + sx(limit)} y1={0} y2={N * rowH} stroke={RUN_COLORS[2]} strokeDasharray="2 3" />
        <text x={left} y={N * rowH + 20} className="fig-tick">
          grey dashes: fair share ({fair}) · red dots: capacity ({limit}); red bars are tokens over capacity
        </text>
      </svg>
      <p className="opt-note">
        {T} tokens × {k} = {T * k} assignments. Over capacity: {dropped} (they skip the layer through the residual connection). Switch auxiliary loss n_exp·Σ f_e P_e ={' '}
        {r.aux.toFixed(2)} (1.00 when every expert is the first choice of an equal share of tokens). Random tokens and an untrained router that favours a few experts; the balancing passes nudge each expert's routing bias
        down when it is overloaded and up when it is underloaded.
      </p>
    </div>
  );
}
