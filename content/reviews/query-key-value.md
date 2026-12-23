---
page: query-key-value
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | error | "every token would match itself best (its dot product with itself" | False. If the token vector is both its own query and its own key, the score is xᵢ·xⱼ, and by Cauchy–Schwarz xᵢ·xⱼ can be as large as ‖xᵢ‖‖xⱼ‖, which is more than ‖xᵢ‖² whenever xⱼ is longer and points roughly the same way. Example: xᵢ = (1, 0), xⱼ = (2, 0) gives xᵢ·xⱼ = 2 > xᵢ·xᵢ = 1. A token matches itself best only if all token vectors have the same length. | The answer now says a token's score with itself is its squared length, always large, so tokens tend to attend to themselves and to longer vectors pointing their way; the false "matches itself best" is gone. |
| 2 | imprecise | "lets a model match on one aspect of a token and pass on another (Vaswani et al., 2017)" | Vaswani et al. define attention as mapping a query and key-value pairs to an output (Section 3.2) but do not explain why keys and values are kept separate, and they cite no earlier key-value work for it. The "one vector did two jobs" argument is made explicitly by Daniluk et al. (2017): one output vector served as the key, the value and the prediction input, and they proposed separate representations. | The motivation is now stated without a citation; Vaswani et al. are cited only for the three-way split the transformer is built on. |
| 3 | imprecise | "the keys and values of earlier tokens never change, so they" | This is true only in a causally masked (decoder) model, where no earlier position sees later tokens in any layer. In a bidirectional model every token's keys and values change when a token is added. This page comes before causal-masking on the track, so the condition is not yet known to the reader. | Now "in a causal model the keys and values of earlier tokens never change", linking causal-masking. |
| 4 | nit | "symbol: 'αⱼ', meaning: 'how much token i takes from token j" | The registry symbol is αⱼ (latex \alpha_j, one index); the page writes α_ij. The registry's shape ("[T × T] for all queries") allows this use, but the symbol differs. | The term now reads "αⱼ for query i: …", matching the registry symbol. |
| 5 | nit | "a head can attend to the right token and still move the wrong" | Elhage et al. separate where a head attends (QK) from what it moves (OV) and call the two separable, but they do not make this right-token/wrong-information claim. Their OV circuit says how attending to a token affects the output; "copies" is one behaviour of it, not its definition. | Recast as a consequence of the separation ("one can in principle be right while the other is not"), and "what it moves" replaces "what it copies". |

Sources opened: vaswani-2017: arXiv PDF, checked Sections 3.2, 3.2.1, 3.2.3 and the d_k = d_v = d_model/h = 64 setting; elhage-2021-framework: transformer-circuits.pub page, checked the QK/OV circuit definitions and the claim that the two are separable. Also opened, outside the bibliography, Daniluk et al. 2017 (arXiv:1702.04521, abstract) for finding 2.

Checks run: Python block with `python3 -I` (scores [3, 2, 0, −2], weights [0.702 0.258 0.035 0.005], output [0.667 0.254], shapes (4, 3) ×3: all match the comments and the worked example). SoftLookup.astro recomputed with `softmax` from src/lib/transformer.ts: weights 0.7020, 0.2583, 0.0350, 0.0047, output (0.6671, 0.2535), matching the caption and the figure note. AttentionExplorer read: the `heads` prop shows the head selector, clicking a row label or cell sets the query row, so the tryThis is accurate. Equation terms checked against notation.yaml (𝐐, 𝐊, 𝐕; W; αⱼ). No quotation of 15 or more words.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
