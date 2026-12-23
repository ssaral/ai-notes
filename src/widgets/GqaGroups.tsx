// Grouped-query attention (src/lib/inference.ts for the cache size): the 32
// query heads of a Llama 3 8B layer, coloured by the key-value head they
// share. Fewer key-value heads, smaller cache.
import { useState } from 'react';
import { MODELS, kvBytesPerToken } from '../lib/inference';
import { RUN_COLORS } from '../lib/palette';

const CHOICES = [32, 16, 8, 4, 2, 1];
const COLORS = [...RUN_COLORS, '#76b7b2', '#edc948', '#ff9da7', '#bab0ac'];

export default function GqaGroups() {
  const [idx, setIdx] = useState(2);
  const m = MODELS.find((x) => x.id === 'l3-8b')!;
  const hkv = CHOICES[idx];
  const group = m.heads / hkv;
  const per = kvBytesPerToken(m, hkv);
  const full = kvBytesPerToken(m, m.heads);
  const cell = 15;
  const W = m.heads * cell + 20;
  const name = hkv === m.heads ? 'multi-head attention' : hkv === 1 ? 'multi-query attention' : 'grouped-query attention';
  return (
    <div className="gqa">
      <div className="opt-row">
        <label>
          key-value heads h_kv{' '}
          <input type="range" min={0} max={CHOICES.length - 1} value={idx} onChange={(e) => setIdx(Number(e.target.value))} /> <output>{hkv}</output>
        </label>
        <span className="opt-note">{name}{hkv === 8 ? ' (as released)' : ''}</span>
      </div>
      <svg viewBox={`0 0 ${W} 74`} width="100%" role="img" aria-label={`32 query heads grouped onto ${hkv} key-value heads`}>
        {Array.from({ length: m.heads }, (_, i) => {
          const g = Math.floor(i / group);
          const c = hkv <= 16 ? COLORS[g % COLORS.length] : COLORS[i % COLORS.length];
          return <rect key={i} x={10 + i * cell} y={8} width={cell - 3} height={22} rx={3} fill={c} />;
        })}
        {Array.from({ length: hkv }, (_, g) => (
          <rect key={g} x={10 + g * group * cell} y={40} width={group * cell - 3} height={10} rx={3} fill={hkv <= 16 ? COLORS[g % COLORS.length] : COLORS[g % COLORS.length]} opacity={0.6} />
        ))}
        <text x={10} y={68} className="fig-tick">top: 32 query heads · bottom: the {hkv} key-value head{hkv > 1 ? 's' : ''} they read ({group} query head{group > 1 ? 's' : ''} each)</text>
      </svg>
      <p className="opt-note">
        Llama 3 8B's shape (32 layers, head width 128, 16-bit cache): {(per / 1000).toFixed(0)} kB per token, {((per * 131072) / 1e9).toFixed(1)} GB for one 128K-token
        sequence{hkv < m.heads ? `, ${(full / per).toFixed(0)}× less than with ${m.heads} key-value heads` : ''}. The query heads and the compute of the attention scores do not change.
      </p>
    </div>
  );
}
