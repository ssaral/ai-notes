// Roofline explorer (src/lib/systems.ts): attainable throughput is the lower
// of the chip's peak compute and its memory bandwidth times the operation's
// arithmetic intensity (Williams et al., 2009).
import { useState } from 'react';
import { GPUS, matmulIntensity, ridge, roofline } from '../lib/systems';
import { RUN_COLORS } from '../lib/palette';

const W = 560;
const H = 300;
const m = { l: 56, r: 16, t: 14, b: 44 };
const X0 = -1;
const X1 = 4;
const Y0 = -1;
const Y1 = 3.3;

export default function Roofline() {
  const [gpuId, setGpuId] = useState('h100');
  const [op, setOp] = useState<'matmul' | 'add'>('matmul');
  const [logTokens, setLogTokens] = useState(4);
  const gpu = GPUS.find((g) => g.id === gpuId)!;
  const tokens = Math.round(2 ** logTokens);
  const I = op === 'matmul' ? matmulIntensity(tokens, 4096, 4096) : 1 / 6;
  const perf = roofline(gpu, I);
  const sx = (lx: number) => m.l + ((lx - X0) / (X1 - X0)) * (W - m.l - m.r);
  const sy = (ly: number) => m.t + ((Y1 - ly) / (Y1 - Y0)) * (H - m.t - m.b);
  const xs = Array.from({ length: 101 }, (_, i) => X0 + (i * (X1 - X0)) / 100);
  const bound = I < ridge(gpu) ? 'memory-bound' : 'compute-bound';
  return (
    <div className="roof">
      <div className="opt-row">
        <label>
          GPU{' '}
          <select value={gpuId} onChange={(e) => setGpuId(e.target.value)}>
            {GPUS.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Operation{' '}
          <select value={op} onChange={(e) => setOp(e.target.value as 'matmul' | 'add')}>
            <option value="matmul">tokens × (4096 × 4096) weight matrix</option>
            <option value="add">add two vectors</option>
          </select>
        </label>
        {op === 'matmul' && (
          <label>
            Tokens in the batch <input type="range" min={0} max={13} step={0.25} value={logTokens} onChange={(e) => setLogTokens(Number(e.target.value))} /> <output>{tokens}</output>
          </label>
        )}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Roofline: attainable TFLOP/s against arithmetic intensity, with the chosen operation marked">
        {[-1, 0, 1, 2, 3].map((v) => (
          <g key={`y${v}`}>
            <line x1={m.l} x2={W - m.r} y1={sy(v)} y2={sy(v)} className="fig-grid" />
            <text x={m.l - 6} y={sy(v) + 4} textAnchor="end" className="fig-tick">
              {10 ** v >= 1 ? 10 ** v : (10 ** v).toFixed(1)}
            </text>
          </g>
        ))}
        {[-1, 0, 1, 2, 3, 4].map((v) => (
          <text key={`x${v}`} x={sx(v)} y={H - m.b + 16} textAnchor="middle" className="fig-tick">
            {10 ** v >= 1 ? 10 ** v : (10 ** v).toFixed(1)}
          </text>
        ))}
        <text x={(m.l + W - m.r) / 2} y={H - 6} textAnchor="middle" className="fig-label">
          arithmetic intensity (FLOPs per byte moved)
        </text>
        <text x={14} y={(m.t + H - m.b) / 2} textAnchor="middle" className="fig-label" transform={`rotate(-90 14 ${(m.t + H - m.b) / 2})`}>
          TFLOP/s
        </text>
        <path d={xs.map((lx, i) => `${i ? 'L' : 'M'}${sx(lx).toFixed(1)} ${sy(Math.log10(roofline(gpu, 10 ** lx))).toFixed(1)}`).join('')} fill="none" stroke={RUN_COLORS[0]} strokeWidth={2.6} />
        <line x1={sx(Math.log10(ridge(gpu)))} x2={sx(Math.log10(ridge(gpu)))} y1={m.t} y2={H - m.b} stroke="#8a867d" strokeDasharray="4 3" />
        <text x={sx(Math.log10(ridge(gpu))) + 4} y={H - m.b - 6} className="fig-tick">
          ridge {ridge(gpu).toFixed(0)}
        </text>
        <circle cx={sx(Math.log10(I))} cy={sy(Math.log10(perf))} r={6} fill={RUN_COLORS[1]} />
      </svg>
      <p className="opt-note">
        Intensity <strong>{I < 1 ? I.toFixed(2) : I.toFixed(1)}</strong> FLOPs/byte: <strong>{bound}</strong>, at most <strong>{perf < 10 ? perf.toFixed(1) : perf.toFixed(0)}</strong> TFLOP/s,{' '}
        {((100 * perf) / gpu.peakTflops).toFixed(perf / gpu.peakTflops < 0.1 ? 1 : 0)}% of the {gpu.name}'s {gpu.peakTflops} TFLOP/s peak.
      </p>
      <p className="opt-about">
        BF16 numbers (2 bytes each), each input read once and the output written once; real kernels add overheads, so these are upper bounds. Peak compute and bandwidth are the dense
        figures from NVIDIA's specifications.
      </p>
    </div>
  );
}
