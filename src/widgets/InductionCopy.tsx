// The induction rule (src/lib/interp.ts): at each position, look back for the
// last earlier occurrence of the current token and predict whatever followed
// it. On a repeated random sequence it is useless the first time through and
// nearly perfect the second.
import { useState } from 'react';
import { inductionPredictions } from '../lib/interp';
import { rng } from '../lib/optimizers';
import { RUN_COLORS } from '../lib/palette';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ'.split('');

function randomRepeated(seed: number, n = 10) {
  const u = rng(seed);
  const pool = [...ALPHABET];
  const half = Array.from({ length: n }, () => pool.splice(Math.floor(u() * pool.length), 1)[0]); // distinct tokens
  return [...half, ...half];
}

export default function InductionCopy() {
  const [seed, setSeed] = useState(4);
  const [text, setText] = useState(randomRepeated(4).join(' '));
  const tokens = text.trim().split(/\s+/).filter(Boolean).slice(0, 30);
  const preds = inductionPredictions(tokens);
  const W = Math.max(560, tokens.length * 30 + 20);
  const x = (i: number) => 16 + i * 30;
  const verdict = preds.map((p, i) => (i + 1 < tokens.length && p.guess !== null ? p.guess === tokens[i + 1] : null));
  const half = Math.floor(tokens.length / 2);
  const score = (from: number, to: number) => {
    const v = verdict.slice(from, to).filter((r) => r !== null);
    return { right: v.filter(Boolean).length, total: to - from - (to === tokens.length ? 1 : 0) };
  };
  const first = score(0, half);
  const second = score(half, tokens.length);
  return (
    <div className="induction">
      <div className="opt-row">
        <label style={{ flex: 1 }}>
          Tokens{' '}
          <input type="text" value={text} onChange={(e) => setText(e.target.value)} style={{ flex: 1, minWidth: '16rem' }} />
        </label>
        <button
          type="button"
          onClick={() => {
            setSeed(seed + 1);
            setText(randomRepeated(seed + 1).join(' '));
          }}
        >
          New random sequence, repeated
        </button>
      </div>
      <div style={{ overflowX: 'auto' }}>
        <svg viewBox={`0 0 ${W} 150`} width={W} role="img" aria-label="Each token, the earlier token it copies from, and whether the copied prediction is right">
          {preds.map((p, i) =>
            p.from >= 0 ? (
              <path key={`a${i}`} d={`M${x(i) + 10} 66 C ${x(i) + 10} 20, ${x(p.from) + 10} 20, ${x(p.from) + 10} 66`} fill="none" stroke={verdict[i] ? RUN_COLORS[0] : '#c9c5bb'} strokeWidth={1.4} />
            ) : null,
          )}
          {tokens.map((t, i) => (
            <g key={i}>
              <rect x={x(i)} y={68} width={20} height={22} rx={4} className="fig-node" />
              <text x={x(i) + 10} y={84} textAnchor="middle" className="fig-node-text">
                {t.slice(0, 3)}
              </text>
              <text x={x(i) + 10} y={112} textAnchor="middle" className="fig-tick" style={{ fill: verdict[i] === true ? RUN_COLORS[0] : verdict[i] === false ? RUN_COLORS[2] : undefined }}>
                {preds[i].guess ? preds[i].guess!.slice(0, 3) : '·'}
              </text>
            </g>
          ))}
          <text x={4} y={140} className="fig-tick">
            row 2: the token the rule predicts next (blue if right, red if wrong, · if it has nothing to copy)
          </text>
        </svg>
      </div>
      <p className="opt-note">
        First half: <strong>{first.right}</strong> of {first.total} next tokens predicted. Second half: <strong>{second.right}</strong> of {second.total}.
      </p>
      <p className="opt-about">
        Arcs run from each token back to the token it copies. A transformer implements this rule with two attention heads: one that writes "the previous token was X" into each position, and an induction head that finds where that note matches the current token.
      </p>
    </div>
  );
}
