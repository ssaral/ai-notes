// Attention explorer: the attention matrix of a short sentence, row by row.
// Pick a query token to see its scores, the softmax weights, and the causal
// mask. The sentence uses hand-built query/key vectors (an illustration of
// what trained heads do); the random mode uses random vectors of width d_k
// (real computation) to show why scores are divided by √d_k.
import { useMemo, useState } from 'react';
import { SENTENCE, HEADS, exampleScores, randomScores, attentionWeights } from '../lib/attention';

const DIMS = [4, 16, 64, 256, 1024];

interface Props {
  /** Start in the random-vector mode. */
  random?: boolean;
  /** Offer the head selector. */
  heads?: boolean;
  causal?: boolean;
}

export default function AttentionExplorer(props: Props) {
  const [mode, setMode] = useState<'example' | 'random'>(props.random ? 'random' : 'example');
  const [head, setHead] = useState(0);
  const [causal, setCausal] = useState(props.causal ?? true);
  const [sharp, setSharp] = useState(1);
  const [dIdx, setDIdx] = useState(2);
  const [scaled, setScaled] = useState(true);
  const [row, setRow] = useState(7);
  const d = DIMS[dIdx];
  const labels = mode === 'example' ? SENTENCE : SENTENCE.map((_, i) => `t${i + 1}`);
  const scores = useMemo(() => (mode === 'example' ? exampleScores(head) : randomScores(SENTENCE.length, d)), [mode, head, d]);
  const scale = mode === 'example' ? sharp : scaled ? 1 / Math.sqrt(d) : 1;
  const W = useMemo(() => attentionWeights(scores, scale, causal), [scores, scale, causal]);
  const T = labels.length;
  const avgPeak = W.reduce((s, r) => s + Math.max(...r), 0) / T;
  const cell = 30;
  const left = 64;
  const top = 64;
  const size = left + T * cell + 4;

  return (
    <div className="att">
      <div className="opt-row">
        <label>
          Vectors{' '}
          <select value={mode} onChange={(e) => setMode(e.target.value as 'example' | 'random')}>
            <option value="example">example sentence (hand-built)</option>
            <option value="random">random queries and keys</option>
          </select>
        </label>
        {mode === 'example' && props.heads && (
          <label>
            Head{' '}
            <select value={head} onChange={(e) => setHead(Number(e.target.value))}>
              {HEADS.map((h, i) => (
                <option key={i} value={i}>
                  {i + 1}: {h.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          <input type="checkbox" checked={causal} onChange={(e) => setCausal(e.target.checked)} /> causal mask (no looking ahead)
        </label>
      </div>
      <div className="opt-row">
        {mode === 'example' ? (
          <label>
            Sharpness (multiplies every score) <input type="range" min={0} max={3} step={0.1} value={sharp} onChange={(e) => setSharp(Number(e.target.value))} />{' '}
            <output>{sharp.toFixed(1)}</output>
          </label>
        ) : (
          <>
            <label>
              Width dₖ <input type="range" min={0} max={DIMS.length - 1} step={1} value={dIdx} onChange={(e) => setDIdx(Number(e.target.value))} /> <output>{d}</output>
            </label>
            <label>
              <input type="checkbox" checked={scaled} onChange={(e) => setScaled(e.target.checked)} /> divide scores by √dₖ
            </label>
          </>
        )}
      </div>
      <div className="bse-grid">
        <figure className="bse-chart">
          <svg viewBox={`0 0 ${size} ${size}`} width="100%" style={{ maxWidth: size }} role="img" aria-label="Attention weights: one row per query token, one column per key token">
            {labels.map((l, j) => (
              <text key={`c${j}`} x={left + j * cell + cell / 2} y={top - 6} textAnchor="start" className="fig-tick" transform={`rotate(-50 ${left + j * cell + cell / 2} ${top - 6})`}>
                {l}
              </text>
            ))}
            {labels.map((l, i) => (
              <text key={`r${i}`} x={left - 6} y={top + i * cell + cell / 2 + 4} textAnchor="end" className={i === row ? 'fig-node-text' : 'fig-tick'} onClick={() => setRow(i)} style={{ cursor: 'pointer' }}>
                {l}
              </text>
            ))}
            {W.map((r, i) =>
              r.map((w, j) => {
                const masked = causal && j > i;
                return (
                  <rect
                    key={`${i}-${j}`}
                    x={left + j * cell}
                    y={top + i * cell}
                    width={cell - 1}
                    height={cell - 1}
                    fill={masked ? 'var(--border)' : '#4e79a7'}
                    fillOpacity={masked ? 0.5 : Math.max(0.04, w)}
                    stroke={i === row ? 'var(--text)' : 'none'}
                    strokeWidth={i === row ? 1 : 0}
                    onClick={() => setRow(i)}
                    style={{ cursor: 'pointer' }}
                  >
                    <title>{masked ? 'masked' : `${labels[i]} → ${labels[j]}: ${w.toFixed(2)}`}</title>
                  </rect>
                );
              }),
            )}
          </svg>
          <figcaption className="opt-note">Rows: the token asking (query). Columns: the tokens it looks at (keys). Darker = more weight. Click a row.</figcaption>
        </figure>
        <figure className="bse-chart">
          <p className="fig-panel-title">Row "{labels[row]}": where its attention goes</p>
          <table className="opt-table">
            <thead>
              <tr>
                <th scope="col">Key</th>
                <th scope="col">Score{mode === 'random' && scaled ? ' ÷ √dₖ' : ''}</th>
                <th scope="col">Weight</th>
              </tr>
            </thead>
            <tbody>
              {labels.map((l, j) => {
                const masked = causal && j > row;
                return (
                  <tr key={j}>
                    <td>{l}</td>
                    <td>{masked ? 'masked' : (scores[row][j] * scale).toFixed(2)}</td>
                    <td>
                      {masked ? '—' : (
                        <>
                          <span className="att-bar" style={{ width: `${Math.round(W[row][j] * 90)}px` }} /> {W[row][j].toFixed(2)}
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="opt-note">
            Average of each row's largest weight: <strong>{avgPeak.toFixed(2)}</strong> (1.00 would mean every token looks at exactly one other).
          </p>
        </figure>
      </div>
      <p className="opt-about">
        {mode === 'example'
          ? `${HEADS[head].about} The vectors are hand-built to show what trained heads typically do; they are not from a trained model.`
          : 'Random queries and keys of width dₖ. Without dividing by √dₖ, wider vectors give larger scores and the softmax snaps to a single key.'}
      </p>
    </div>
  );
}
