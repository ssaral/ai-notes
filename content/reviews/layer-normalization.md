---
page: layer-normalization
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "mean 0 and variance 1, whatever their scale before" | Because of ε, the variance after normalization is σ²/(σ² + ε), not 1. "Whatever their scale" is false when the features' variance is comparable to ε. Scaling the page's own example by 0.01 gives variance 0.85, and by 0.001 gives 0.054 (computed with ε = 1e-5). The all-equal case in Check yourself, which outputs zeros, is the extreme of this. | Now "as long as their variance was well above ε". |
| 2 | nit | "Transformers use it in every block." | Many current transformers, Llama among them, use RMSNorm instead, as the linked rmsnorm page says. | Now "use it, or its simplification RMSNorm, in every block". |
| 3 | nit | "GPT-2 moved it to the input of each block" | Radford et al. describe the change relative to GPT-1, "similar to a pre-activation residual network". As written, it can read as if GPT-2 introduced pre-norm transformers. | Now "GPT-2, unlike GPT-1, put it at the input of each block". |
| 4 | nit | "which is why sequence models switched to it (Ba et al., 2016)" | Ba et al. show that it applies to RNNs at each time step and is independent of the batch. They cannot report later adoption, so the "why … switched" causal claim is not in the cited source. | Now "which is what makes it suit sequence models (Ba et al., 2016)". |

Sources opened: ba-2016: arXiv PDF; checked per-example statistics over a layer's hidden units, identical computation at training and test time, BatchNorm's limitations (mini-batch dependence, RNNs, test sequences longer than training ones, online learning), per-unit gain and bias with default init 1 and 0, and invariance to re-scaling a single case. The paper's formulas have no ε. vaswani-2017: arXiv PDF; checked LayerNorm(x + Sublayer(x)). radford-2019: PDF section 2.3; checked that layer norm moved to each sub-block's input and an extra one was added after the final block. xiong-2020: arXiv abstract; checked large expected gradients near the output for post-LN, warmup, and pre-LN without warmup. Also used openai-gpt2-code (src/model.py, opened for residual-stream) for ε = 1e-5 and the g = 1, b = 0 init.

Checks run: ran the Python block with python3 -I from /tmp. Output was 3.0 0.75 / [0.27 -1.2 1.33] 0.0 1.0 / True / True, which matches the comments and the worked example. Checked the NormAxes figure: BatchNorm highlights column j=2 across all rows, LayerNorm highlights row i=1 across all columns, which matches the caption. Checked the equation symbols against notation.yaml (μ_x, σ_x; w_ln, b_ln; ε): the meanings match. Checked the variance after normalization at small input scales (see #1).

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
