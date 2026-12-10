// Number-format explorer: type a number and see what FP32, BF16, FP16 and the
// two FP8 formats store for it, plus each format's range and precision.
// Exact rounding to nearest-even, computed from the bit layouts.
import { useState } from 'react';
import { FORMATS, stats, roundTo } from '../lib/numformats';

const PRESETS: { label: string; value: string }[] = [
  { label: 'π', value: '3.14159265' },
  { label: '1 + 0.001 (a small update to a weight)', value: '1.001' },
  { label: 'a tiny gradient, 1e-8', value: '1e-8' },
  { label: 'a large activation, 70,000', value: '70000' },
];

const show = (v: number) => {
  if (Number.isNaN(v)) return 'NaN (overflow)';
  if (!Number.isFinite(v)) return `${v > 0 ? '+' : '−'}∞ (overflow)`;
  if (v === 0) return '0 (underflow)';
  const a = Math.abs(v);
  return a >= 1e5 || a < 1e-3 ? v.toExponential(6) : Number(v.toPrecision(9)).toString();
};

export default function NumberFormats() {
  const [text, setText] = useState('1.001');
  const x = Number(text);
  const valid = text.trim() !== '' && Number.isFinite(x);
  return (
    <div className="nf">
      <div className="opt-row">
        <label>
          Number <input className="bpe-input" style={{ maxWidth: '12rem' }} value={text} onChange={(e) => setText(e.target.value)} aria-label="Number to store" />
        </label>
        {PRESETS.map((p) => (
          <button key={p.value} type="button" onClick={() => setText(p.value)}>
            {p.label}
          </button>
        ))}
      </div>
      <table className="opt-table">
        <thead>
          <tr>
            <th scope="col">Format</th>
            <th scope="col">Bits (sign · exponent · mantissa)</th>
            <th scope="col">Stored value</th>
            <th scope="col">Relative error</th>
            <th scope="col">Largest</th>
            <th scope="col">Gap after 1</th>
          </tr>
        </thead>
        <tbody>
          {FORMATS.map((f) => {
            const s = stats(f);
            const v = valid ? roundTo(f, x) : NaN;
            const err = valid && Number.isFinite(v) && x !== 0 ? Math.abs(v - x) / Math.abs(x) : NaN;
            return (
              <tr key={f.id}>
                <td>{f.name}</td>
                <td>
                  1 · {f.exp} · {f.man}
                </td>
                <td>{valid ? show(v) : '—'}</td>
                <td>{Number.isFinite(err) ? (err === 0 ? 'exact' : err.toExponential(1)) : '—'}</td>
                <td>{s.max.toExponential(2)}</td>
                <td>{s.epsilon.toExponential(1)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="opt-about">
        Exponent bits set the range (how large and how small a number can be); mantissa bits set the precision (how close together neighbouring numbers are). BF16 keeps
        FP32's range with far less precision; FP16 keeps more precision but a much smaller range.
      </p>
    </div>
  );
}
