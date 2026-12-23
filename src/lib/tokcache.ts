// Build-time tokenizers trained once on the bundled corpora and shared by the
// figures and widget props of the tokenization pages. Never import this from
// a widget: it pulls in the whole corpus.
//   alice.txt: Lewis Carroll, Alice's Adventures in Wonderland (1865, public
//     domain), the Project Gutenberg text as distributed in NLTK's gutenberg corpus.
//   udhr-article1.json: Article 1 of the Universal Declaration of Human
//     Rights in 16 languages, from NLTK's udhr corpus (line-wrap spaces inside
//     Chinese and Japanese and stray zero-width non-joiners removed).
import alice from '../data/corpora/alice.txt?raw';
import udhr from '../data/corpora/udhr-article1.json';
import { packMerges, trainByteBpe, trainUnigram, trainWordPiece, trainWordBpe, wordCounts, type ByteMerge, type UnigramVocab } from './tokenizers';

export const ALICE = alice;
export const UDHR_ARTICLE1: Record<string, string> = udhr;

/** Alice split at its last chapter: train on the rest, test on chapter XII. */
const cut = alice.indexOf('CHAPTER XII');
if (cut < 0) throw new Error('alice.txt: chapter XII heading not found');
export const ALICE_TRAIN = alice.slice(0, cut);
export const ALICE_TEST = alice.slice(cut);

const memo = new Map<string, unknown>();
function once<T>(key: string, f: () => T): T {
  if (!memo.has(key)) memo.set(key, f());
  return memo.get(key) as T;
}

/** Byte-level BPE with GPT-2's pre-splitting, 3,000 merges on Alice (train part). */
export const aliceByteBpe = (): ByteMerge[] => once('bbpe', () => trainByteBpe(ALICE_TRAIN, 3000, true));
/** The Alice byte-level BPE packed for widget props. */
export const aliceByteBpePacked = (): number[] => once('bbpe-packed', () => packMerges(aliceByteBpe()));
/** The same, without pre-splitting (each line one sequence), 300 merges. */
export const aliceByteBpeNoSplit = (): ByteMerge[] => once('bbpe-nosplit', () => trainByteBpe(ALICE_TRAIN, 300, false));
export const aliceWordCounts = () => once('wc', () => wordCounts(ALICE_TRAIN));
export const aliceWordPiece = () => once('wp', () => trainWordPiece(aliceWordCounts(), 1000));
export const aliceWordBpe = () => once('wbpe', () => trainWordBpe(aliceWordCounts(), 1000));
export const aliceUnigram = (): UnigramVocab => once('uni', () => trainUnigram(aliceWordCounts(), 1000));
