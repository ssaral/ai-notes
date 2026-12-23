---
page: scaled-dot-product-attention
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "almost no gradient flows back through it, so attention stops learning" | Stated as established fact. Vaswani et al. offer it as a suspicion ("We suspect that for large values of d_k…"); the observation behind it, that additive attention beats unscaled dot-product attention at large d_k, comes from their reference [3] (Britz et al.). "Stops learning" also goes beyond both the source and the page's own figure, which shows the gradient shrinking about 6× from d_k = 8 to 1,024, not reaching zero. The later bullet ("Vaswani et al. suspected exactly this") is accurate, so the two sections disagree in how sure they are. | Now "much less gradient flows back through it, so attention learns slowly. Vaswani et al. (2017) suspected this and fixed it…". |
| 2 | nit | "Vaswani et al. suspected exactly this as the reason unscaled" | Accurate, but the comparison that additive attention falls behind at large d_k is cited by Vaswani et al. from Britz et al. (2017); it is not their own experiment. | Now "(as Britz et al. had found)" for the additive-versus-unscaled comparison. |
| 3 | nit | "Switch to random vectors, turn 'divide by √dₖ' off" | The widget is placed with the `random` prop, so it already opens on random vectors; "Switch to" points the reader to a control they don't need to touch. | Hint now starts "With random vectors, …". |
| 4 | nit | "each product $q_i k_i$ has variance 1" | Here q_i is the i-th component of one query. On the neighbouring page (and in notation.yaml's row notation) 𝐪ᵢ is the i-th query row, and q_i is also registered as a data-mixture share. Correct in context, but the index means two different things across the track. | Components are now indexed q_m k_m, so i keeps its meaning as a token index. |

Sources opened: vaswani-2017: arXiv PDF, checked Section 3.2.1 (the "We suspect…" sentence, the additive-versus-dot comparison cited to their reference [3], Britz et al.), footnote 4 (independent components with mean 0 and variance 1 give q·k mean 0 and variance d_k: matches the page), Section 3.2.3 masking; dao-2022-flashattention: arXiv abstract (exact attention, tiling, fewer HBM accesses: matches "exactly this formula, just in blocks").

Checks run: Python block with `python3 -I`: output 4 2.0 1.0 / 64 8.1 1.01 / 128 11.3 1.0 / 1024 32.0 1.0 / (5, 128), matching the comments; the worked example's 11.3 and 1.00 match (the code prints 1.0, the value rounded to 2 places). `saturation` and `softmaxGradNorm` from src/lib/transformer.ts run with `npx tsx`: the closed form s2 − 2·s3 + s2² matches a brute-force ‖diag(p) − p pᵀ‖_F (0.33942 against 0.33942). Unscaled 0.307 (d_k 2), 0.322 (4), 0.149 (128), 0.054 (1,024); scaled 0.292 to 0.306 at every width; all weights equal 0.242. Every value is inside yDomain [0, 0.4], and the figure note's numbers come out as 0.31, 0.15, 0.054, 0.29 to 0.30 and 0.24, so the note and caption match the code. AttentionExplorer random mode checked with src/lib/attention.ts (T = 10, causal on by default): unscaled, the mean row peak goes 0.73 → 0.94 → 0.99 for d_k = 4, 64, 1,024 (smallest row peak 0.95 at 1,024); scaled it stays 0.50–0.56. So the tryThis "every row snaps onto one key" holds. Notation: 𝐐, 𝐊, 𝐕 and d (d_k) match notation.yaml. No quotation of 15 or more words.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
