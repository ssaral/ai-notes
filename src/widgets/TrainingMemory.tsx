// Training-memory calculator: how many bytes per GPU the model states take
// under mixed-precision Adam (16 bytes per parameter: 2 for 16-bit weights,
// 2 for 16-bit gradients, 12 for the FP32 master weights and Adam's two
// moments), and how ZeRO's three stages shard them across data-parallel GPUs
// (Rajbhandari et al., 2020). Activations are left out; they depend on batch
// size, sequence length and checkpointing.
import { useState } from 'react';
import { RUN_COLORS } from '../lib/palette';

const STAGES = [
  { id: 0, name: 'No sharding (plain data parallel)', per: (P: number, n: number) => ({ w: 2 * P, g: 2 * P, o: 12 * P }) },
  { id: 1, name: 'ZeRO-1: shard optimizer state', per: (P: number, n: number) => ({ w: 2 * P, g: 2 * P, o: (12 * P) / n }) },
  { id: 2, name: 'ZeRO-2: + shard gradients', per: (P: number, n: number) => ({ w: 2 * P, g: (2 * P) / n, o: (12 * P) / n }) },
  { id: 3, name: 'ZeRO-3 / FSDP: + shard weights', per: (P: number, n: number) => ({ w: (2 * P) / n, g: (2 * P) / n, o: (12 * P) / n }) },
];

const GB = 1e9;

export default function TrainingMemory() {
  const [logP, setLogP] = useState(Math.log10(7.5e9));
  const [logN, setLogN] = useState(6);
  const [gpu, setGpu] = useState(80);
  const P = 10 ** logP;
  const n = 2 ** logN;
  const rows = STAGES.map((s) => ({ ...s, m: s.per(P, n) }));
  const maxTotal = Math.max(...rows.map((r) => r.m.w + r.m.g + r.m.o), gpu * GB);
  const W = 640;
  const left = 230;
  const barW = (b: number) => (b / maxTotal) * (W - left - 70);
  return (
    <div className="mem">
      <div className="opt-row">
        <label>
          Model size <input type="range" min={8} max={12} step={0.02} value={logP} onChange={(e) => setLogP(Number(e.target.value))} />{' '}
          <output>{P >= 1e9 ? `${(P / 1e9).toPrecision(3)}B` : `${(P / 1e6).toPrecision(3)}M`} parameters</output>
        </label>
        <label>
          GPUs <input type="range" min={0} max={12} step={1} value={logN} onChange={(e) => setLogN(Number(e.target.value))} /> <output>{n}</output>
        </label>
        <label>
          GPU memory{' '}
          <select value={gpu} onChange={(e) => setGpu(Number(e.target.value))}>
            {[24, 40, 80, 141, 192].map((g) => (
              <option key={g} value={g}>
                {g} GB
              </option>
            ))}
          </select>
        </label>
      </div>
      <svg viewBox={`0 0 ${W} ${rows.length * 46 + 40}`} width="100%" role="img" aria-label="Memory per GPU for model states under each ZeRO stage">
        {rows.map((r, i) => {
          const y = i * 46 + 8;
          const total = r.m.w + r.m.g + r.m.o;
          const fits = total <= gpu * GB;
          let x = left;
          return (
            <g key={r.id}>
              <text x={left - 8} y={y + 20} textAnchor="end" className="fig-node-text">
                {r.name}
              </text>
              {(['w', 'g', 'o'] as const).map((k, j) => {
                const wdt = barW(r.m[k]);
                const el = <rect key={k} x={x} y={y + 6} width={Math.max(0, wdt)} height={22} fill={RUN_COLORS[j]} />;
                x += wdt;
                return el;
              })}
              <text x={x + 6} y={y + 22} className={fits ? 'fig-tick' : 'fig-grad'}>
                {(total / GB).toPrecision(3)} GB{fits ? '' : ' ✗'}
              </text>
            </g>
          );
        })}
        <line x1={left + barW(gpu * GB)} x2={left + barW(gpu * GB)} y1={0} y2={rows.length * 46 + 6} stroke="var(--text)" strokeDasharray="4 3" />
        <text x={left + barW(gpu * GB)} y={rows.length * 46 + 22} textAnchor="middle" className="fig-tick">
          {gpu} GB per GPU
        </text>
      </svg>
      <ul className="fig-legend">
        <li>
          <span className="swatch" style={{ background: RUN_COLORS[0] }} />
          16-bit weights (2 bytes each)
        </li>
        <li>
          <span className="swatch" style={{ background: RUN_COLORS[1] }} />
          16-bit gradients (2 bytes)
        </li>
        <li>
          <span className="swatch" style={{ background: RUN_COLORS[2] }} />
          Adam: FP32 master weights, momentum, variance (12 bytes)
        </li>
      </ul>
      <p className="opt-about">
        Model states only. Activations come on top and depend on batch size, sequence length and activation checkpointing. Sharding saves memory but adds
        communication: ZeRO-3 exchanges about 1.5 times as much data per step as plain data parallelism.
      </p>
    </div>
  );
}
