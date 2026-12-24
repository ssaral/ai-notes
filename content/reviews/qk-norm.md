---
page: qk-norm
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "so the scores cannot grow without limit" | This holds for Henry et al.'s cosine form with a fixed g. In the Dehghani and OLMo 2 form, LayerNorm or RMSNorm with learned per-coordinate scales, a score is bounded by the product of the two learned scale vectors' sizes, and those can grow in training (the page itself notes for g that "the gain itself can grow"). What QK-norm removes is growth from the projections' outputs. | Fixed: "the scores can grow only through the norm's learned scales, not through the sizes of the projected queries and keys". |
| 2 | nit | "the entropy is 4.366 to 4.385 at every scale" | With QK-norm the entropy does not depend on the scale at all, as the caption says. The 4.366 to 4.385 spread in the Minimal code comes only from fresh random draws at each scale. Read as written, the range suggests a small dependence on scale. | Fixed: the spread is explained as fresh random draws at each scale. |
| 3 | nit | "a z-loss or soft-capping keeps the final logits in check" | Soft-capping has no source on this page, and the linked z-loss page does not mention it. Gemma 2 (gemma-2024-gemma2: tanh soft cap, 30 on final logits) would support it. | Fixed: soft-capping cited to Gemma 2 (Gemma Team, 2024), source added. |

Sources opened: dehghani-2023-vit22b: arXiv PDF (divergence at about 8B parameters "after a few thousand steps"; extremely large attention logits, almost one-hot weights with near-zero entropy; fix is LayerNorm on queries and keys, softmax((1/√d) LN(XW_Q) LN(XW_K)ᵀ)). henry-2020-qknorm: arXiv PDF (ℓ2 normalization of each query and key along the head dimension; learnable scalar g replaces 1/√d; low-resource translation on five language pairs). olmo-2024 (OLMo 2): PDF (RMSNorm on queries and keys so logits do not get too large, which can cause loss divergence). wortsman-2023: arXiv abstract (attention-logit growth and output-logit divergence also appear in small models at high learning rates; mitigations used at scale work there too).

Checks run: Python block with `python3 -I`: `1 4.369 4.366`, `4 0.329 4.385`, `8 0.09 4.368`, `4.852`, `8.0`. These match the comments and the worked example. `attentionEntropy(s)` run with npx tsx at s = 0.5 to 8: plain 4.82 → 0.087, normed 4.369 at every scale (identical, because the generator is reseeded and the cosine does not depend on scale). This matches the rendered fig-note (4.36, 0.33, 0.087, 4.37) and the caption. Check-yourself 1 (scores in [−10, 10], largest gap 20) and 2 (scores scale with the factor squared) are correct. `g_qk` is registered. No quotation of 15 or more words.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
