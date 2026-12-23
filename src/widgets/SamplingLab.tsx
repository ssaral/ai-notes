// Sampling lab (src/lib/inference.ts): temperature reshapes the next-token
// distribution; top-k and top-p then cut its tail. Bars show the original
// distribution (grey) and the one actually sampled from (blue).
import { useState } from 'react';
import { NEXT_TOKENS, entropyBits, softmaxT, topK, topP } from '../lib/inference';
import { RUN_COLORS } from '../lib/palette';

const W = 560;
const rowH = 22;
const left = 90;

export default function SamplingLab() {
  const [tau, setTau] = useState(1);
  const [k, setK] = useState(NEXT_TOKENS.length);
  const [pTop, setPTop] = useState(1);
  const logits = NEXT_TOKENS.map((t) => t.logit);
  const base = softmaxT(logits, 1);
  const warmed = softmaxT(logits, tau);
  // Apply a cutoff only when it is switched on: at low τ the tail's
  // probabilities are tiny but not zero, and should not be labelled 'cut'.
  const afterK = k < NEXT_TOKENS.length ? topK(warmed, k) : warmed;
  const final = pTop < 1 ? topP(afterK, pTop) : afterK;
  const isCut = final.map((v, i) => v === 0 && warmed[i] > 0);
  const kept = final.filter((v) => v > 0).length;
  const scale = (W - left - 60) / Math.max(...base, ...final);
  const H = NEXT_TOKENS.length * rowH + 10;
  return (
    <div className="samplab">
      <p className="opt-note" style={{ marginTop: 0 }}>
        Next token after <em>"The cat sat on the"</em>
      </p>
      <div className="opt-row">
        <label>
          Temperature τ <input type="range" min={0} max={2.5} step={0.05} value={tau} onChange={(e) => setTau(Number(e.target.value))} /> <output>{tau.toFixed(2)}</output>
        </label>
        <label>
          top-k <input type="range" min={1} max={NEXT_TOKENS.length} step={1} value={k} onChange={(e) => setK(Number(e.target.value))} /> <output>{k === NEXT_TOKENS.length ? 'off' : k}</output>
        </label>
        <label>
          top-p <input type="range" min={0.3} max={1} step={0.01} value={pTop} onChange={(e) => setPTop(Number(e.target.value))} /> <output>{pTop >= 1 ? 'off' : pTop.toFixed(2)}</output>
        </label>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Probability of each candidate token before and after temperature, top-k and top-p">
        {NEXT_TOKENS.map((t, i) => (
          <g key={t.t}>
            <text x={left - 8} y={i * rowH + 15} textAnchor="end" className="fig-node-text">
              {t.t}
            </text>
            <rect x={left} y={i * rowH + 3} width={base[i] * scale} height={6} rx={1} fill="#c9c5bb" />
            <rect x={left} y={i * rowH + 10} width={final[i] * scale} height={9} rx={2} fill={final[i] > 0 ? RUN_COLORS[0] : 'transparent'} />
            <text x={left + Math.max(base[i], final[i]) * scale + 6} y={i * rowH + 18} className="fig-tick">
              {isCut[i] ? 'cut' : final[i] === 0 ? '0%' : final[i] < 0.0001 ? '<0.01%' : `${(100 * final[i]).toFixed(final[i] < 0.01 ? 2 : 1)}%`}
            </text>
          </g>
        ))}
      </svg>
      <ul className="fig-legend">
        <li>
          <span className="swatch box" style={{ background: '#c9c5bb' }} />
          the model's distribution at τ = 1
        </li>
        <li>
          <span className="swatch box" style={{ background: RUN_COLORS[0] }} />
          what is sampled from
        </li>
      </ul>
      <p className="opt-note">
        {kept} of {NEXT_TOKENS.length} tokens can be sampled; the most likely has {(100 * Math.max(...final)).toFixed(0)}%. Entropy {entropyBits(final).toFixed(2)} bits (at τ = 1 with no
        cutoffs: {entropyBits(base).toFixed(2)}).
      </p>
      <p className="opt-about">Illustrative logits for twelve candidate tokens. The order of operations is the usual one: divide the logits by τ, apply top-k, then top-p, then renormalize.</p>
    </div>
  );
}
