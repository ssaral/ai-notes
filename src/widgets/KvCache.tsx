// KV-cache calculator (src/lib/inference.ts): how much memory a model's keys
// and values take as context length and the number of concurrent requests
// grow, against the weights and an H100's 80 GB.
import { useState } from 'react';
import { MODELS, kvBytesPerToken } from '../lib/inference';
import { RUN_COLORS } from '../lib/palette';

const GB = 1e9;
const W = 600;

export default function KvCache() {
  const [modelId, setModelId] = useState('l3-8b');
  const [mha, setMha] = useState(false);
  const [logCtx, setLogCtx] = useState(13);
  const [logBatch, setLogBatch] = useState(4);
  const [cacheBytes, setCacheBytes] = useState(2);
  const m = MODELS.find((x) => x.id === modelId)!;
  const ctx = 2 ** logCtx;
  const batch = 2 ** logBatch;
  const perToken = kvBytesPerToken(m, mha ? m.heads : m.kvHeads, cacheBytes);
  const kv = perToken * ctx * batch;
  const weights = m.params * 2;
  const total = weights + kv;
  const gpus = Math.ceil(total / 80e9);
  const max = Math.max(total, 80 * GB) * 1.05;
  const sx = (b: number) => (b / max) * (W - 20);
  return (
    <div className="kvc">
      <div className="opt-row">
        <label>
          Model{' '}
          <select value={modelId} onChange={(e) => setModelId(e.target.value)}>
            {MODELS.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          <input type="checkbox" checked={mha} onChange={(e) => setMha(e.target.checked)} /> one KV head per query head (no GQA)
        </label>
        <label>
          KV cache in{' '}
          <select value={cacheBytes} onChange={(e) => setCacheBytes(Number(e.target.value))}>
            <option value={2}>BF16</option>
            <option value={1}>8-bit</option>
          </select>
        </label>
      </div>
      <div className="opt-row">
        <label>
          Context length <input type="range" min={10} max={17} step={1} value={logCtx} onChange={(e) => setLogCtx(Number(e.target.value))} /> <output>{ctx >= 1024 ? `${ctx / 1024}K` : ctx} tokens</output>
        </label>
        <label>
          Concurrent requests <input type="range" min={0} max={8} step={1} value={logBatch} onChange={(e) => setLogBatch(Number(e.target.value))} /> <output>{batch}</output>
        </label>
      </div>
      <svg viewBox={`0 0 ${W} 90`} width="100%" role="img" aria-label="Memory for weights and KV cache against GPU memory">
        <rect x={10} y={20} width={sx(weights)} height={26} fill="#8a867d" rx={3} />
        <rect x={10 + sx(weights)} y={20} width={sx(kv)} height={26} fill={RUN_COLORS[0]} rx={3} />
        {Array.from({ length: Math.min(gpus, 40) }, (_, i) => (
          <line key={i} x1={10 + sx((i + 1) * 80 * GB)} x2={10 + sx((i + 1) * 80 * GB)} y1={12} y2={54} stroke={RUN_COLORS[2]} strokeDasharray="4 3" />
        ))}
        <text x={10 + sx(80 * GB)} y={70} textAnchor="middle" className="fig-tick">
          80 GB
        </text>
      </svg>
      <ul className="fig-legend">
        <li>
          <span className="swatch box" style={{ background: '#8a867d' }} />
          weights (BF16): {(weights / GB).toFixed(0)} GB
        </li>
        <li>
          <span className="swatch box" style={{ background: RUN_COLORS[0] }} />
          KV cache: {(kv / GB).toFixed(kv < 10 * GB ? 1 : 0)} GB
        </li>
      </ul>
      <p className="opt-note">
        <strong>{(perToken / 1024).toFixed(0)} KiB</strong> of keys and values per token. Weights plus cache: <strong>{(total / GB).toFixed(0)} GB</strong>, at least {gpus} H100
        {gpus === 1 ? '' : 's'} of memory before activations and overheads.
      </p>
      <p className="opt-about">
        Per token, per layer, the cache stores one key and one value vector for each KV head: 2 × layers × KV heads × head size × bytes. Shapes from the Llama 3 paper; the unchecked box
        uses its grouped-query attention (8 KV heads).
      </p>
    </div>
  );
}
