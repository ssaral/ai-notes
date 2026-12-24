// Sizes and per-token costs of published decoder-only transformers, computed
// from their configurations. The Llama 3 shapes are Table 3 of Dubey et al.
// (2024): layers, model width, feed-forward width, attention heads, key-value
// heads, and the 128,000-token vocabulary. Counting the input and output
// embedding matrices separately gives 8.0B for the 8B model (tied embeddings
// would give 7.5B), so the counts below do that; 70B and 405B come out at
// 70.5B and 405.8B.

export interface Config { name: string; layers: number; d: number; ffn: number; heads: number; kvHeads: number; vocab: number }

export const LLAMA3: Config[] = [
  { name: 'Llama 3 8B', layers: 32, d: 4096, ffn: 14336, heads: 32, kvHeads: 8, vocab: 128000 },
  { name: 'Llama 3 70B', layers: 80, d: 8192, ffn: 28672, heads: 64, kvHeads: 8, vocab: 128000 },
  { name: 'Llama 3 405B', layers: 126, d: 16384, ffn: 53248, heads: 128, kvHeads: 8, vocab: 128000 },
];

/** Parameters by part: query and output projections are d×d, keys and values d×(kvHeads·headDim); SwiGLU has three d×ffn matrices; two RMSNorm weight vectors per block plus a final one. */
export function params(c: Config) {
  const hd = c.d / c.heads;
  const attention = c.layers * (2 * c.d * c.d + 2 * c.d * c.kvHeads * hd);
  const ffn = c.layers * 3 * c.d * c.ffn;
  const embeddings = 2 * c.vocab * c.d;
  const norms = c.layers * 2 * c.d + c.d;
  return { attention, ffn, embeddings, norms, total: attention + ffn + embeddings + norms };
}

/**
 * Forward FLOPs to produce one token at position ctx with a KV cache: two per
 * weight in every matrix the token passes through (the input embedding is a
 * lookup, so it is not counted), plus attention over the cache, 2·ctx·d for
 * the scores and 2·ctx·d for the weighted sum of values, in every layer.
 */
export function tokenFlops(c: Config, ctx: number) {
  const p = params(c);
  return {
    ffn: 2 * p.ffn,
    projections: 2 * p.attention,
    output: 2 * c.vocab * c.d,
    attention: 4 * ctx * c.d * c.layers,
  };
}

/** Bytes of key-value cache per token: a key and a value per key-value head, per layer. */
export const kvBytesPerToken = (c: Config, bytes = 2) => 2 * c.layers * c.kvHeads * (c.d / c.heads) * bytes;
