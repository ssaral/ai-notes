// Byte-level BPE playground: a tokenizer trained at build time on Alice's
// Adventures in Wonderland (GPT-2's pre-splitting, src/lib/tokenizers.ts) is
// passed in as packed merges (src/lib/tokenizers.ts, packMerges). Pick a sample or type, and slide the number of merges
// to see the vocabulary trade sequence length for size. Real computation.
import { useMemo, useState } from 'react';
import { encodeByteBpe, showToken, unpackMerges, utf8Bytes } from '../lib/tokenizers';

const PALETTE = ['#dbe7f3', '#fbe3cf', '#f7d9d9', '#dcebd9', '#eadff0', '#ece2d8'];

interface Props {
  packed: number[];
  samples: Record<string, string>;
  initial?: string;
  initialMerges?: number;
}

export default function TokenizerPlayground({ packed, samples, initial, initialMerges }: Props) {
  const merges = useMemo(() => unpackMerges(packed), [packed]);
  const names = Object.keys(samples);
  const [pick, setPick] = useState(initial ?? names[0]);
  const [text, setText] = useState(samples[initial ?? names[0]]);
  const [k, setK] = useState(initialMerges ?? merges.length);
  const tokens = useMemo(() => encodeByteBpe(text, merges, k), [text, k, merges]);
  const nBytes = utf8Bytes(text).length;
  const english = samples.English;
  const engTokens = useMemo(() => (english ? encodeByteBpe(english, merges, k).length : 0), [english, k, merges]);
  return (
    <div className="bpe">
      <div className="opt-row">
        <label>
          Sample{' '}
          <select
            value={pick}
            onChange={(e) => {
              setPick(e.target.value);
              setText(samples[e.target.value]);
            }}
          >
            {names.map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        <label>
          Merges <input type="range" min={0} max={merges.length} step={50} value={k} onChange={(e) => setK(Number(e.target.value))} /> <output>{k}</output>
        </label>
      </div>
      <textarea className="bpe-input" rows={3} value={text} onChange={(e) => setText(e.target.value)} aria-label="Text to tokenize" />
      <div className="bpe-chips">
        {tokens.map((t, i) => (
          <span key={i} className="bpe-chip" style={{ background: PALETTE[i % PALETTE.length] }}>
            {showToken(t)}
          </span>
        ))}
      </div>
      <p className="opt-note">
        Vocabulary {256 + k} (256 bytes + {k} merges) · {nBytes} bytes → <strong>{tokens.length}</strong> tokens ({tokens.length ? (nBytes / tokens.length).toFixed(2) : '–'} bytes per token)
        {english && pick !== 'English' && text === samples[pick] ? (
          <>
            {' '}
            · {(tokens.length / engTokens).toFixed(1)} times the {engTokens} tokens of the English text
          </>
        ) : null}
        . Pieces shown as &lt;E0&gt; are single bytes of a character the merges never joined.
      </p>
    </div>
  );
}
