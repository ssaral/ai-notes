// Scaled dot-product attention on small, inspectable examples, shared by the
// attention explorer and the static figures. The example sentence uses
// hand-built query and key vectors (an illustration of what trained heads
// do, not a trained model); the random mode uses random vectors and is real
// computation.
import { gaussian } from './optimizers';

export const SENTENCE = ['the', 'cat', 'sat', 'on', 'the', 'mat', 'because', 'it', 'was', 'tired'];

// Key features: [animal noun, object noun, verb, function word, pronoun, adjective]
export const FEATURES = ['animal noun', 'object noun', 'verb', 'function word', 'pronoun', 'adjective'];
const KEYS: number[][] = [
  [0, 0, 0, 1, 0, 0], // the
  [1, 0.3, 0, 0, 0, 0], // cat
  [0, 0, 1, 0, 0, 0], // sat
  [0, 0, 0, 0.8, 0, 0], // on
  [0, 0, 0, 1, 0, 0], // the
  [0.2, 1, 0, 0, 0, 0], // mat
  [0, 0, 0.3, 0.6, 0, 0], // because
  [0.6, 0.3, 0, 0, 1, 0], // it
  [0, 0, 0.8, 0.2, 0, 0], // was
  [0, 0, 0, 0, 0, 1], // tired
];

// Three illustrative heads, each with its own idea of what to look for.
export const HEADS: { name: string; about: string; queries: number[][] }[] = [
  {
    name: 'Who is this about?',
    about: 'Verbs, pronouns and adjectives look for the noun they refer to.',
    queries: [
      [0, 0, 0, 1, 0, 0], // the → determiners
      [0, 0, 0, 1.5, 0, 0], // cat → its determiner
      [3, 0, 0, 0, 0, 0], // sat → subject noun
      [0, 0, 3, 0, 0, 0], // on → the verb it attaches to
      [0, 0, 0, 1, 0, 0], // the
      [0, 0, 0, 2.5, 0, 0], // mat → on, the
      [0, 0, 3, 0, 0, 0], // because → the verb
      [3, 1, 0, 0, 0, 0], // it → nouns, animals first
      [1, 0, 0, 0, 3, 0], // was → the pronoun
      [2, 0, 0, 0, 2, 0], // tired → it, cat
    ],
  },
  {
    name: 'Previous word',
    about: 'Every token looks one step back: a pattern trained models learn early.',
    queries: [],
  },
  {
    name: 'Function words',
    about: 'Every token gathers the small grammatical words around it (before it, with the causal mask on).',
    queries: SENTENCE.map(() => [0, 0, 0, 2.5, 0, 0]),
  },
];

export const KEY_VECTORS = KEYS;

/** Raw scores q·k for the example sentence and head h, before any scaling. */
export function exampleScores(head: number): number[][] {
  const T = SENTENCE.length;
  if (HEADS[head].queries.length === 0) {
    // previous-word head: score 3 for position i−1, 0 elsewhere (position 0 looks at itself)
    return Array.from({ length: T }, (_, i) => Array.from({ length: T }, (_, j) => (j === Math.max(0, i - 1) ? 3 : 0)));
  }
  const Q = HEADS[head].queries;
  return Q.map((q) => KEYS.map((k) => q.reduce((s, qi, i) => s + qi * k[i], 0)));
}

/** Random queries and keys of width d: real scaled dot-product scores. */
export function randomScores(T: number, d: number, seed = 7): number[][] {
  const g = gaussian(seed);
  const Q = Array.from({ length: T }, () => Array.from({ length: d }, () => g()));
  const K = Array.from({ length: T }, () => Array.from({ length: d }, () => g()));
  return Q.map((q) => K.map((k) => q.reduce((s, qi, i) => s + qi * k[i], 0)));
}

/** Row-wise softmax of scores × scale, with an optional causal mask. */
export function attentionWeights(scores: number[][], scale: number, causal: boolean): number[][] {
  return scores.map((row, i) => {
    const s = row.map((v, j) => (causal && j > i ? -Infinity : v * scale));
    const m = Math.max(...s);
    const e = s.map((v) => (v === -Infinity ? 0 : Math.exp(v - m)));
    const z = e.reduce((a, b) => a + b, 0);
    return e.map((v) => v / z);
  });
}
