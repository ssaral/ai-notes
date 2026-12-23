// UTF-8 inspector: type any text and see each character's Unicode code point
// and the one to four bytes UTF-8 writes it as (RFC 3629). Real computation
// with the browser's own encoder (src/lib/tokenizers.ts).
import { useState } from 'react';
import { charInfo, hex } from '../lib/tokenizers';

const SHADE = ['', '#dbe7f3', '#dcebd9', '#fbe3cf', '#f7d9d9'];
const SAMPLES = ['cat', 'café', 'Ω and π', 'नमस्ते', '日本語', '😀👍', 'e\u0301 vs é'];

export default function Utf8Inspector({ initial = 'café नमस्ते 日本 😀' }: { initial?: string }) {
  const [text, setText] = useState(initial);
  const info = charInfo(text).slice(0, 60);
  const bytes = info.reduce((a, c) => a + c.bytes.length, 0);
  return (
    <div className="utf8">
      <input className="bpe-input" value={text} onChange={(e) => setText(e.target.value)} aria-label="Text to inspect" />
      <div className="opt-row">
        {SAMPLES.map((s) => (
          <button key={s} type="button" onClick={() => setText(s)}>
            {s}
          </button>
        ))}
      </div>
      <div className="utf8-grid">
        {info.map((c, i) => (
          <div key={i} className="utf8-cell" style={{ background: SHADE[c.bytes.length] }}>
            <div className="utf8-ch">{c.ch === ' ' ? '␣' : c.ch}</div>
            <div className="utf8-cp">U+{c.cp.toString(16).toUpperCase().padStart(4, '0')}</div>
            <div className="utf8-bytes">{c.bytes.map(hex).join(' ')}</div>
          </div>
        ))}
      </div>
      <ul className="fig-legend">
        {[1, 2, 3, 4].map((n) => (
          <li key={n}>
            <span className="swatch box" style={{ background: SHADE[n] }} />
            {n} byte{n > 1 ? 's' : ''}
          </li>
        ))}
      </ul>
      <p className="opt-note">
        {info.length} characters (code points) → <strong>{bytes}</strong> bytes
        {info.length ? <> ({(bytes / info.length).toFixed(2)} bytes per character)</> : null}.
        {text.length > 0 && [...text].length > 60 ? ' Only the first 60 characters are shown.' : ''}
      </p>
    </div>
  );
}
