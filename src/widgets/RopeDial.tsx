// RoPE on one pair of coordinates (src/lib/transformer.ts): a query at
// position m and a key at position n are each rotated by their position times
// the pair's frequency. Their dot product depends only on n − m: shift both
// positions together and it does not change.
import { useState } from 'react';
import { rope } from '../lib/transformer';
import { RUN_COLORS } from '../lib/palette';

const Q = [1, 0.3];
const K = [0.8, 0.6];
// Pair 0 of a 4-dimensional head with base 10,000 turns by exactly 1 radian per position.
const D = 4;

export default function RopeDial() {
  const [m, setM] = useState(2);
  const [n, setN] = useState(5);
  const qr = rope([...Q, 0, 0], m).slice(0, 2);
  const kr = rope([...K, 0, 0], n).slice(0, 2);
  const score = qr[0] * kr[0] + qr[1] * kr[1];
  const plain = Q[0] * K[0] + Q[1] * K[1];
  const C = 110;
  const R = 90;
  const pt = (v: number[]) => [C + R * v[0], C - R * v[1]];
  const [qx, qy] = pt(qr);
  const [kx, ky] = pt(kr);
  const shift = (s: number) => {
    if (m + s < 0 || n + s < 0 || m + s > 20 || n + s > 20) return;
    setM(m + s);
    setN(n + s);
  };
  return (
    <div className="rope">
      <div className="opt-row">
        <label>
          query position m <input type="range" min={0} max={20} value={m} onChange={(e) => setM(Number(e.target.value))} /> <output>{m}</output>
        </label>
        <label>
          key position n <input type="range" min={0} max={20} value={n} onChange={(e) => setN(Number(e.target.value))} /> <output>{n}</output>
        </label>
        <button type="button" onClick={() => shift(1)}>shift both +1</button>
        <button type="button" onClick={() => shift(-1)}>shift both −1</button>
      </div>
      <svg viewBox="0 0 420 220" width="100%" style={{ maxWidth: 520 }} role="img" aria-label="A query and a key vector rotated by their positions on a circle">
        <circle cx={C} cy={C} r={R} className="fig-grid" fill="none" />
        <line x1={C - R - 6} x2={C + R + 6} y1={C} y2={C} className="fig-grid" />
        <line x1={C} x2={C} y1={C - R - 6} y2={C + R + 6} className="fig-grid" />
        <line x1={C} y1={C} x2={qx} y2={qy} stroke={RUN_COLORS[0]} strokeWidth={3} strokeLinecap="round" />
        <line x1={C} y1={C} x2={kx} y2={ky} stroke={RUN_COLORS[1]} strokeWidth={3} strokeLinecap="round" />
        <text x={qx + 6} y={qy} className="fig-tick">query (m = {m})</text>
        <text x={kx + 6} y={ky + 12} className="fig-tick">key (n = {n})</text>
        <text x={240} y={60} className="fig-node-text">n − m = {n - m}</text>
        <text x={240} y={86} className="fig-node-text">rotated score: {score.toFixed(3)}</text>
        <text x={240} y={112} className="fig-tick">unrotated score: {plain.toFixed(3)}</text>
        <text x={240} y={136} className="fig-tick">angle turned: 1 radian per position</text>
      </svg>
      <p className="opt-note">
        One pair of coordinates of a {D}-dimensional head, the fastest-turning pair, which turns 1 radian per position for any base. Press “shift both”: the
        vectors turn, the score does not. Change only one position and the score changes, because n − m changes.
      </p>
    </div>
  );
}
