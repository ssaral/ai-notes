// Unigram segmentation explorer: a unigram tokenizer trained at build time on
// Alice's Adventures in Wonderland (Kudo 2018; src/lib/tokenizers.ts) is passed
// in as token log-probabilities. Type a word to see every way to split it,
// ranked by probability, and sample splits as subword regularization does.
import { useMemo, useState } from 'react';
import { allSegmentations, sampleSegmentation, viterbi, WORD_START, type UnigramVocab } from '../lib/tokenizers';
import { mulberry32 } from '../lib/datapipe';
import { RUN_COLORS } from '../lib/palette';

export default function UnigramLattice({ vocab, initial = 'wonderland' }: { vocab: UnigramVocab; initial?: string }) {
  const [word, setWord] = useState(initial);
  const [alpha, setAlpha] = useState(0.2);
  const [seed, setSeed] = useState(1);
  const w = WORD_START + word.trim().toLowerCase().replace(/\s+/g, '');
  const segs = useMemo(() => allSegmentations(w, vocab, 2000), [w, vocab]);
  const z = segs.reduce((a, s) => a + Math.exp(s.logp), 0);
  const best = viterbi(w, vocab);
  const samples = useMemo(() => {
    const rand = mulberry32(seed);
    return Array.from({ length: 8 }, () => sampleSegmentation(w, vocab, alpha, rand).join(' '));
  }, [w, vocab, alpha, seed]);
  const top = segs.slice(0, 8);
  return (
    <div className="unigram">
      <div className="opt-row">
        <label>
          Word <input className="bpe-input" style={{ width: '12rem' }} value={word} onChange={(e) => setWord(e.target.value)} aria-label="Word to segment" />
        </label>
      </div>
      {segs.length === 0 ? (
        <p className="opt-note">No segmentation: the word uses a character the training text never had.</p>
      ) : (
        <>
          <p className="fig-panel-title">
            {segs.length >= 2000 ? 'More than 2,000' : segs.length} ways to split it; the most probable:
          </p>
          <table className="opt-table">
            <tbody>
              {top.map((s, i) => {
                const p = Math.exp(s.logp) / z;
                return (
                  <tr key={i}>
                    <td>
                      <code>{s.tokens.join(' · ')}</code>
                    </td>
                    <td style={{ width: '45%' }}>
                      <svg viewBox="0 0 200 12" width="100%" height="12" aria-hidden="true">
                        <rect x={0} y={1} width={Math.max(1, 200 * p)} height={10} rx={2} fill={i === 0 ? RUN_COLORS[0] : '#c9c5bb'} />
                      </svg>
                    </td>
                    <td>
                      <output>{(100 * p).toFixed(p < 0.01 ? 2 : 1)}%</output>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="opt-note">
            Shares of the probability of all splits. The Viterbi search finds the top one, <code>{best.tokens.join(' · ')}</code>, without listing the rest.
          </p>
          <div className="opt-row">
            <label>
              Sampling exponent α <input type="range" min={0} max={1} step={0.05} value={alpha} onChange={(e) => setAlpha(Number(e.target.value))} /> <output>{alpha.toFixed(2)}</output>
            </label>
            <button type="button" onClick={() => setSeed(seed + 1)}>
              Sample again
            </button>
          </div>
          <ol className="bpe-merges">
            {samples.map((s, i) => (
              <li key={i}>
                <code>{s.split(' ').join(' · ')}</code>
              </li>
            ))}
          </ol>
          <p className="opt-note">Each split is drawn with probability proportional to P(split)^α: α = 1 follows the model, smaller α spreads the draws over more splits, α = 0 makes every split equally likely.</p>
        </>
      )}
    </div>
  );
}
