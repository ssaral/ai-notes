---
page: paged-attention
kind: concept
reviewed: 2026-12-23
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "A small cost per step: the kernel looks up the block table" | The paper measures the cost: the PagedAttention kernel has 20 to 26% higher attention-kernel latency than FasterTransformer's (Fig. 18a, context 64 to 256, batch 8 and 32), while end-to-end vLLM still wins. "Small" without the number undersells a measured 20 to 26% on the attention operator. | Now the 20–26% attention-kernel overhead the vLLM paper measured, not "a small cost". |
| 2 | imprecise | "beams in beam search, point at the same prompt blocks" | In vLLM beams share any common earlier blocks, including generated ones, and the sharing pattern changes every step; the paper reports 37.6 to 55.2% memory saved for beam search against 6.1 to 9.8% for parallel sampling. Limiting beams to shared prompt blocks understates the main case. | Now parallel samples share the prompt's blocks and beams share every block they have in common, prompt or generated, copying on write. |
| 3 | nit | "2 to 4 times the throughput of FasterTransformer and Orca" | Neither baseline was the original system: Orca is not public, so the authors built their own (Oracle, Pow2, Max variants), and FasterTransformer was given a custom Triton-like scheduler. | Now "(the authors' reimplementations)" for FasterTransformer and Orca. |
| 4 | nit | "vLLM uses 16 tokens per block by default." (and the closing note) | 16 is the paper's default (2023). The current engine-argument documentation lists `--block-size` as "None (use default)", the default being chosen by platform; the page states it in the present tense without a version. | Now "The vLLM paper used 16 tokens per block"; the closing note matches. |
| 5 | nit | "Very small blocks make the table large and the reads small" | The paper's reasons are that very small blocks cannot fully use the GPU's parallelism when reading and processing the cache, and make swapping transfers small; table size is not among them. Not wrong, but the main stated reason is missing. | Now leads with too little work per block for the GPU's parallelism and small swapping transfers (Kwon et al., 2023), then the table length and the last block's waste. |

Sources opened: kwon-2023-vllm: arXiv abstract and PDF (20.4% to 38.2% of KV memory holds token states in "existing systems", the authors' Orca reimplementations Max, Pow2 and Oracle, from Fig. 2; default block size 16; Fig. 18a: PagedAttention kernel 20 to 26% higher attention-kernel latency than FasterTransformer's; copy-on-write sharing for parallel sampling, beam search sharing blocks beyond the prompt, shared prefixes with copy-on-write last block; preemption FCFS, all-or-nothing, by swapping to CPU or recomputation; FasterTransformer given a custom Triton-like scheduler, Orca reimplemented because not public; small blocks underuse GPU parallelism and make swapping transfers small; 2 to 4 times the throughput at the same latency, larger for longer sequences, larger models, complex decoding); yu-2022-orca: OSDI page and PDF (Orca reserves max_tokens slots per request at admission). Also opened the current vLLM engine-arguments documentation: `--block-size` is documented as "None (use default)", with no default stated.

Checks run: Python block with `python3 -I` from /tmp: 0.167 0.982, [0, 1, 2], 3.538944, matching the comments, the worked example and Check yourself 2. PagedBlocks via `npx tsx` on `kvUtilization(requestLengths().map(l => l + 200), 2048, 0 | 16)`: 0.1667 and 0.9825, printed 17% and 98% (caption matches); ratio 5.89 ("nearly six times"). Block-table demo traced (tokens 1, 17, 33 open blocks). Equation checked (T registered as token count; T_max uncoloured; "at most 15 slots" correct for ceil to 16). Check-yourself answers re-derived (9 × 3,000 × 131,072 bytes = 3.54 GB). No quotation of 15 or more words from a source (the 20.4–38.2% sentence is paraphrased).

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
