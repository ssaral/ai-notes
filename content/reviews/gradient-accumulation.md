---
page: gradient-accumulation
kind: concept
reviewed: 2026-12-23
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "scaled by 1/n_mb" | The PyTorch recipe at the end divides each micro-batch's mean loss by n_mb. For variable-length text that is exactly the per-micro-batch averaging the worked example warns against (0.7 vs 0.536). A reader copying the recipe reproduces the pitfall. | Recipe now scales the summed loss by 1 / (total tokens in the accumulated batch), or the mean loss by 1/n_mb when micro-batches are equal. |
| 2 | imprecise | "Normalize by the total number of tokens in the whole accumulated batch" | The page defines the effective batch as micro-batch x n_mb x data-parallel GPUs. DDP then averages per-rank gradients, so the same over-weighting happens across ranks whose token counts differ. Normalizing within one GPU's accumulated batch is not enough. | Now normalizes across the whole global batch, micro-batches and data-parallel GPUs (all-reduce the token count first). |
| 3 | imprecise | "only the memory needed is that of one micro-batch" | Only the activation memory shrinks. Weights, gradients and optimizer state are unchanged, as the page's own second Check-yourself answer says. The Why-it-exists sentence reads as if total memory were that of one micro-batch. | Now "only the activation memory needed is that of one micro-batch". |
| 4 | imprecise | "DDP's no_sync() skips it for the earlier micro-batches" | The claim is correct (Li et al. 2020, Sec. 3.2.4), but li-2020-ddp is not in this page's sources, so the one framework-specific claim on the page is unsourced here. The listed sources (GPipe, Narayanan) only support the Deeper box. | li-2020-ddp added to sources and cited in the no_sync bullet. |
| 5 | nit | "threads: [compute-for-memory]" | The thread (a stub) is about recomputing instead of storing. Gradient accumulation does no extra computation: it trades parallel throughput (time per update) for activation memory. The fit is loose. | Thread link dropped. |
| 6 | nit | "gives exactly the gradient of one batch of 512" | Equal up to floating-point rounding (the code uses np.allclose), not bit-exact. | Now "the gradient of one batch of 512, up to rounding". |

Sources opened: huang-2019-gpipe: arXiv PDF (Sec. 2.2: gradients from all M micro-batches accumulated and applied at the end of the mini-batch; Sec. 2.3: bubble (K-1)/(M+K-1), negligible for M >= 4K); narayanan-2021: arXiv PDF (micro-batches, periodic pipeline flush, bubble (p-1)/m; the paper does not use the term "gradient accumulation"); additionally li-2020-ddp (PDF Sec. 3.2.4, no_sync for gradient accumulation), which the page relies on but does not list

Checks run: Python block with python3 -I from /tmp: prints True and "0.7 0.536", matching the comments and the worked example (50/100 = 0.5, 9/10 = 0.9, mean 0.7; 59/110 = 0.536); AccumulationTimeline.astro read: 4 micro-batches, "grad += g_i / 4", one optimizer step then zero grad, caption matches, kind="sketch" correct; equation checked against notation.yaml (g, n_mb registered; n_mb introduced here); effective-batch formula checked; consistency checked with linked pages data-parallelism, pipeline-parallelism (bubble statement consistent) and zero-fsdp; no quotation of 15+ words

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
