// Pipeline schedule explorer (src/lib/systems.ts): GPipe runs every forward
// pass before any backward pass; 1F1B starts backward passes as soon as it
// can. Both leave the same bubble; 1F1B holds far fewer activations.
import { useState } from 'react';
import { bubbleFraction, pipelineSchedule, type Schedule } from '../lib/systems';
import { RUN_COLORS } from '../lib/palette';

const W = 600;
const rowH = 26;
const left = 56;

export default function PipelineSchedule() {
  const [p, setP] = useState(4);
  const [mb, setMb] = useState(8);
  const [kind, setKind] = useState<Schedule>('1f1b');
  const sched = pipelineSchedule(p, mb, kind);
  const scale = (W - left - 10) / sched.total;
  const H = p * rowH + 30;
  return (
    <div className="pipe">
      <div className="opt-row">
        <label>
          Pipeline stages <input type="range" min={2} max={8} step={1} value={p} onChange={(e) => setP(Number(e.target.value))} /> <output>{p}</output>
        </label>
        <label>
          Micro-batches <input type="range" min={1} max={16} step={1} value={mb} onChange={(e) => setMb(Number(e.target.value))} /> <output>{mb}</output>
        </label>
        <label>
          Schedule{' '}
          <select value={kind} onChange={(e) => setKind(e.target.value as Schedule)}>
            <option value="gpipe">GPipe: all forwards, then all backwards</option>
            <option value="1f1b">1F1B: one forward, one backward</option>
          </select>
        </label>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Timeline of forward and backward passes on each pipeline stage">
        {Array.from({ length: p }, (_, s) => (
          <g key={s}>
            <rect x={left} y={s * rowH + 4} width={sched.total * scale} height={rowH - 6} fill="#ece9e2" />
            <text x={left - 8} y={s * rowH + 21} textAnchor="end" className="fig-tick">
              GPU {s + 1}
            </text>
          </g>
        ))}
        {sched.ops.map((o) => (
          <g key={`${o.kind}${o.stage}-${o.mb}`}>
            <rect x={left + o.start * scale + 0.5} y={o.stage * rowH + 4} width={(o.end - o.start) * scale - 1} height={rowH - 6} rx={2} fill={o.kind === 'F' ? RUN_COLORS[0] : RUN_COLORS[1]} />
            {(o.end - o.start) * scale > 13 && (
              <text x={left + ((o.start + o.end) / 2) * scale} y={o.stage * rowH + 21} textAnchor="middle" className="fig-tick" style={{ fill: '#fff', fontSize: 10 }}>
                {o.mb + 1}
              </text>
            )}
          </g>
        ))}
        <text x={left} y={H - 6} className="fig-label">
          time →
        </text>
      </svg>
      <ul className="fig-legend">
        <li>
          <span className="swatch box" style={{ background: RUN_COLORS[0] }} />
          forward pass of micro-batch n
        </li>
        <li>
          <span className="swatch box" style={{ background: RUN_COLORS[1] }} />
          backward pass (twice as long)
        </li>
        <li>
          <span className="swatch box" style={{ background: '#ece9e2' }} />
          idle: the bubble
        </li>
      </ul>
      <p className="opt-note">
        Idle share of the timeline: <strong>{(100 * sched.idleFraction).toFixed(1)}%</strong> (formula (p − 1)/(m + p − 1) = {(100 * bubbleFraction(p, mb)).toFixed(1)}%). GPU 1 holds the
        activations of up to <strong>{sched.peakInFlight[0]}</strong> micro-batch{sched.peakInFlight[0] === 1 ? '' : 'es'} at once.
      </p>
      <p className="opt-about">
        Each stage holds an equal share of the layers. A forward pass takes one time unit and a backward pass two; communication between stages is left out.
      </p>
    </div>
  );
}
