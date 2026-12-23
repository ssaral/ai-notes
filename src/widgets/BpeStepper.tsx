// BPE stepper: learn byte-pair-encoding merges from a small corpus, one merge
// at a time, and watch the vocabulary grow and the token count fall. Type any
// text to see how the current merges split it. Real computation (src/lib/bpe.ts).
import { useMemo, useState } from 'react';
import { learnBpe, tokenize, vocabulary, SAMPLE_CORPUS, WORD_START } from '../lib/bpe';

const PALETTE = ['#dbe7f3', '#fbe3cf', '#f7d9d9', '#dcebd9', '#eadff0', '#ece2d8'];

function Chips({ tokens, known }: { tokens: string[]; known?: Set<string> }) {
  return (
    <div className="bpe-chips">
      {tokens.map((t, i) => (
        <span
          key={i}
          className="bpe-chip"
          style={known && !known.has(t) ? { background: '#fff', outline: '2px dashed #b42318' } : { background: PALETTE[i % PALETTE.length] }}
          title={known && !known.has(t) ? 'not in the vocabulary' : undefined}
        >
          {t.startsWith(WORD_START) ? <span className="bpe-start">{WORD_START}</span> : null}
          {t.startsWith(WORD_START) ? t.slice(1) : t}
        </span>
      ))}
    </div>
  );
}

export default function BpeStepper() {
  const [corpus, setCorpus] = useState(SAMPLE_CORPUS);
  const [n, setN] = useState(12);
  const [probe, setProbe] = useState('the slowest newer road');
  const all = useMemo(() => learnBpe(corpus, 200), [corpus]);
  const k = Math.min(n, all.length);
  const merges = all.slice(0, k);
  const tokens = useMemo(() => tokenize(corpus, merges), [corpus, k, all]);
  const chars = useMemo(() => tokenize(corpus, []).length, [corpus]);
  const vocab = vocabulary(corpus, merges);
  const probeTokens = tokenize(probe, merges);
  const known = new Set(vocab);
  const unknown = probeTokens.filter((t) => !known.has(t)).length;

  return (
    <div className="bpe">
      <div className="opt-row">
        <label>
          Merges learned <input type="range" min={0} max={all.length} step={1} value={k} onChange={(e) => setN(Number(e.target.value))} /> <output>{k}</output>
        </label>
        <button type="button" onClick={() => setN(Math.max(0, k - 1))} disabled={k === 0}>
          − 1
        </button>
        <button type="button" onClick={() => setN(Math.min(all.length, k + 1))} disabled={k >= all.length}>
          + 1 merge
        </button>
      </div>
      <p className="opt-note">
        Vocabulary: <strong>{vocab.length}</strong> tokens · the corpus is <strong>{tokens.length}</strong> tokens long (it was {chars} single characters)
        {k > 0 && (
          <>
            {' '}
            · last merge: <code>{all[k - 1].pair[0]}</code> + <code>{all[k - 1].pair[1]}</code> → <code>{all[k - 1].merged}</code>, seen {all[k - 1].count} times
          </>
        )}
      </p>
      <p className="fig-panel-title">Try any text with the current merges</p>
      <input className="bpe-input" value={probe} onChange={(e) => setProbe(e.target.value)} aria-label="Text to tokenize" />
      <Chips tokens={probeTokens} known={known} />
      <p className="opt-note">
        {probeTokens.length} tokens. Words the corpus never contained fall back to smaller pieces, down to single characters.{' '}
        {unknown > 0
          ? `${unknown} piece${unknown > 1 ? 's' : ''} (dashed) use${unknown > 1 ? '' : 's'} a character the corpus never had: this character-level vocabulary has no id for ${unknown > 1 ? 'them' : 'it'}. A byte-level BPE would fall back to bytes instead.`
          : 'Every piece is in the vocabulary.'}
      </p>
      <details className="bpe-details">
        <summary>The corpus, split into tokens</summary>
        <Chips tokens={tokens} />
        <label className="bpe-corpus-label">
          Edit the corpus (merges are relearned as you type)
          <textarea value={corpus} rows={5} onChange={(e) => setCorpus(e.target.value)} />
        </label>
      </details>
      <details className="bpe-details">
        <summary>All {all.length} merges, in the order they were learned</summary>
        <ol className="bpe-merges">
          {all.map((m, i) => (
            <li key={i} className={i < k ? 'on' : 'off'}>
              <code>{m.pair[0]}</code> + <code>{m.pair[1]}</code> → <code>{m.merged}</code> <span className="opt-note">({m.count})</span>
            </li>
          ))}
        </ol>
      </details>
    </div>
  );
}
