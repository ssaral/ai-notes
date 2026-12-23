---
page: multi-query-attention
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | misleading | "Bigger batches and longer contexts fit ... which is where the serving speed-up comes from" | Contradicts the page's own "Why it exists" and Shazeer's evidence: Shazeer's Table 2 shows the decoder cost falling from 46 to 3.8 TPUv2-microseconds per token at the same batch, because fewer key/value bytes are read per step. Larger batches and longer contexts are a second benefit (Pope et al.), not the source of the speed-up. | The bullet now calls bigger batches and longer contexts "a second gain on top of the faster steps". |
| 2 | imprecise | "Pope et al. (2022) found multi-query attention let them serve PaLM" | Pope's abstract ties the "up to 32x" longer context to multi-query attention combined with a suitable partitioning of the cache across chips ("with appropriate partitioning, the lower memory requirements of multiquery attention"), not to MQA alone. The kv-cache page states this condition; this page drops it. | Now "with the cache suitably partitioned across chips"; the pope-2022 note says so too. |
| 3 | imprecise | "that reading, not the arithmetic, sets the speed" | Shazeer's ratio for incremental multi-head decoding is Θ(n/d + 1/b): the key/value term n/d dominates only when the context is long compared with d; at short contexts and small batches, reading the weights (the 1/b term) dominates, and MQA does not change that term. The sentence and "The cache, and the memory traffic per step, shrink by the number of heads" overstate this: only the key/value part of the traffic shrinks by h. | Now "at long contexts that reading … sets the speed" and "the key-value part of the memory traffic". |
| 4 | nit | "41 KB per token" | 40,960 bytes is 41 kB in decimal units but the GQA page writes "128 KB" for 131,072 bytes (binary units, 128 KiB). The two pages use KB differently. | kB is now decimal on both pages (41 kB = 40,960 bytes here; 131 kB = 131,072 bytes on the GQA page and widget). |
| 5 | nit | "usually broadcast (or repeated) across the query heads" | Materializing the repeated keys and values in memory before the attention call would bring back much of the memory traffic MQA saves; optimized decoding kernels index the shared head directly. Readers may assume the repeat is free. | The PyTorch note now says the head is broadcast, and that copying it h times would bring back much of the traffic it saves. |

Sources opened: shazeer-2019-mqa: arXiv PDF; checked the abstract (faster decoding, minor quality loss), Table 1/3 quality (BLEU 27.7 vs 27.5, PPL 29.9 vs 30.2), Table 2 decoder cost (46 vs 3.8 TPUv2-microseconds per token greedy) and the memory-to-arithmetic framing (the n/d term cut by a factor of h); pope-2022: arXiv abstract; checked the 32x claim; ainslie-2023-gqa: arXiv PDF; checked MQA quality degradation and training instability, mean-pooling conversion and uptraining with alpha = 0.05 (5% of pre-training steps); dubey-2024-llama3 (used for the 70B shape via the figure): Table 3 checked (80 layers, 64 heads, 8 KV heads, d = 8,192, so head width 128).

Checks run: Python block with `python3 -I` from /tmp: output identical to the comments (64 2621440 343.6 / 8 327680 42.9 / 1 40960 5.4 / (4, 6, 128)); text numbers 2.62 MB, 344 GB, 41 KB, 5.4 GB match. `kvBytesPerToken` with `MODELS['l3-70b']` via `npx tsx`: 2.62 / 0.33 / 0.04 MB per token, 343.6 / 42.9 / 5.4 GB at 128K, matching the figure's bar labels and the caption's "64-fold" and "hundreds of gigabytes to a few". Equation terms n_layers and h_kv exist in notation.yaml with matching meanings; d_k is covered by the d entry. Links multi-head-attention, kv-cache, arithmetic-intensity (alias of gpu-memory-and-bandwidth), latency-and-throughput, grouped-query-attention all resolve. Both Check-yourself answers are correct. No quotation of 15+ words found.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
