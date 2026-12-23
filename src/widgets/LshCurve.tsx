// MinHash LSH explorer (src/lib/datapipe.ts): choose how a signature is cut
// into bands and see the chance that a pair of documents becomes a candidate
// pair, against their Jaccard similarity. Two editable texts show the exact
// similarity of their word 3-shingles and the MinHash estimate. Real computation.
import { useMemo, useState } from 'react';
import { jaccard, lshProb, lshThreshold, minhash, minhashEstimate, shingles } from '../lib/datapipe';
import { RUN_COLORS } from '../lib/palette';

const W = 560;
const H = 240;
const m = { l: 46, r: 16, t: 12, b: 40 };
const S = Array.from({ length: 101 }, (_, i) => i / 100);

export default function LshCurve() {
  const [b, setB] = useState(20);
  const [r, setR] = useState(5);
  const [a, setA] = useState('Alice was beginning to get very tired of sitting by her sister on the bank, and of having nothing to do.');
  const [c, setC] = useState('Alice was beginning to get very tired of sitting beside her sister on the bank, and of having nothing at all to do.');
  const sx = (s: number) => m.l + s * (W - m.l - m.r);
  const sy = (p: number) => m.t + (1 - p) * (H - m.t - m.b);
  const path = S.map((s, i) => `${i ? 'L' : 'M'}${sx(s).toFixed(1)} ${sy(lshProb(s, b, r)).toFixed(1)}`).join('');
  const sa = useMemo(() => shingles(a), [a]);
  const sc = useMemo(() => shingles(c), [c]);
  const j = jaccard(sa, sc);
  const est = useMemo(() => minhashEstimate(minhash(sa, b * r), minhash(sc, b * r)), [sa, sc, b, r]);
  const thr = lshThreshold(b, r);
  return (
    <div className="lsh">
      <div className="opt-row">
        <label>
          bands n_band <input type="range" min={1} max={60} step={1} value={b} onChange={(e) => setB(Number(e.target.value))} /> <output>{b}</output>
        </label>
        <label>
          rows per band n_row <input type="range" min={1} max={30} step={1} value={r} onChange={(e) => setR(Number(e.target.value))} /> <output>{r}</output>
        </label>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Probability of becoming a candidate pair against Jaccard similarity">
        {[0, 0.25, 0.5, 0.75, 1].map((v) => (
          <g key={v}>
            <line x1={m.l} x2={W - m.r} y1={sy(v)} y2={sy(v)} className="fig-grid" />
            <text x={m.l - 6} y={sy(v) + 4} textAnchor="end" className="fig-tick">
              {v}
            </text>
            <text x={sx(v)} y={H - m.b + 16} textAnchor="middle" className="fig-tick">
              {v}
            </text>
          </g>
        ))}
        <text x={(m.l + W - m.r) / 2} y={H - 4} textAnchor="middle" className="fig-label">
          Jaccard similarity of the two documents
        </text>
        <line x1={sx(thr)} x2={sx(thr)} y1={m.t} y2={H - m.b} stroke="#8a867d" strokeDasharray="4 3" />
        <line x1={sx(j)} x2={sx(j)} y1={m.t} y2={H - m.b} stroke={RUN_COLORS[1]} strokeWidth={1.5} />
        <path d={path} fill="none" stroke={RUN_COLORS[0]} strokeWidth={2.4} />
      </svg>
      <p className="opt-note">
        {b * r} hash values per document. The curve rises around (1/n_band)^(1/n_row) = <strong>{thr.toFixed(2)}</strong> (dashed): pairs above it are almost always compared, pairs below almost never.
      </p>
      <label className="chat-msg">
        <span className="opt-note">text A</span>
        <input className="bpe-input" value={a} onChange={(e) => setA(e.target.value)} />
      </label>
      <label className="chat-msg">
        <span className="opt-note">text B</span>
        <input className="bpe-input" value={c} onChange={(e) => setC(e.target.value)} />
      </label>
      <p className="opt-note">
        Word 3-shingles: {sa.size} and {sc.size}. Jaccard similarity <strong>{j.toFixed(2)}</strong> (solid line); the MinHash estimate from {b * r} hashes is {est.toFixed(2)}. Chance this pair becomes a candidate: <strong>{(100 * lshProb(j, b, r)).toFixed(1)}%</strong>.
      </p>
    </div>
  );
}
