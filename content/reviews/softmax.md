---
page: softmax
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | error | "dividing by 2 halves the gaps and gives it 38%" | Wrong number from double rounding: the top probability at τ = 2 is 0.37454 (figure note 0.375), which is 37%, not 38%. | Now 37%. |
| 2 | misleading | "this is behind attention's √d scaling, the z-loss and label smoothing" | The z-loss is not a fix for saturation. The site's own z-loss page says it pins the overall level of the logits, which the softmax's shift invariance leaves free to drift (Chowdhery et al., 2022; Wortsman et al., 2023). Saturation does motivate the attention scaling (Vaswani Section 3.2.1) and is related to label smoothing's over-confidence argument. | The z-loss moved from the saturation bullet to the shift-invariance paragraph: the overall level can drift, which the z-loss pins. |
| 3 | imprecise | "this is behind attention's √d scaling" | Notation: bare d is the model width in this project; Vaswani scales by √d_k, the per-head key dimension (d_k = 64 against d_model = 512 in the base model). | Now √d_k. |
| 4 | imprecise | "the gradient with respect to the logits is the predicted probabilities minus" | Holds at τ = 1; the Eq just above includes τ, and with a temperature the gradient with respect to z is (p − one-hot)/τ. | Added "at τ = 1". |
| 5 | imprecise | "The softmax is also what maximizing entropy subject to a fixed" | Maximum entropy under a fixed expected score gives probabilities ∝ exp(βz), a softmax at an inverse temperature β fixed by the constraint, not the plain softmax of the scores. The linked lagrange-multipliers page states this correctly. | Now "gives a softmax of the scores, with the Lagrange multiplier acting as an inverse temperature". |
| 6 | nit | "With target class 1, the cross-entropy gradient is" | Class 1 is the second entry (0-based index in the code); readers will take it as the first logit. | Now "With the second class (index 1) as target". |
| 7 | nit | "the naive formula overflows to NaN" | Overflow gives infinity; NaN comes from inf/inf. | Now "overflows to infinity, and infinity divided by infinity gives NaN". |
| 8 | nit | "It sits at the end of every classifier and language model" | "Every" overstates: binary classifiers usually end in a sigmoid, and some attention variants (linear attention) drop the softmax. | Now "most classifiers and every standard language model, and inside standard attention". |

Sources opened: goodfellow-2016: chapter 4 (deeplearningbook.org/contents/numerical.html); checked softmax(z) evaluated as softmax(x − max x) makes the largest exponent 0 and rules out overflow, at least one denominator term is 1, and log-softmax should be a separate stable function. vaswani-2017: arXiv abstract (no body) and PDF; checked Section 3.2.1 divides scores by √d_k because large dot products push the softmax into regions with extremely small gradients (footnote 4: variance d_k), and Section 3.4 uses a linear layer plus softmax for next-token probabilities.

Checks run: Python block with `python3 -I` from /tmp: all seven output lines match the comments and the worked example (the three temperature rows, shift invariance, gradient (0.563, −0.793, 0.126, 0.076, 0.028) summing to 0, naive [nan nan] vs stable (0.7311, 0.2689), Check-yourself 0.881/0.119 and 2.06×10⁻⁹). SoftmaxTemperature.astro: dist fig note shows 0.829, 0.563 and 0.375; recomputed the τ = 2 top probability in numpy: 0.37454. Eq terms: "z" (registry: weighted sum / logit, one per class) and "τ" (softmax temperature) fit. Compared claims with linked pages: lagrange-multipliers (says the multiplier plays the role of inverse temperature), z-loss (motivation is the free overall level of the logits, not saturation), label-smoothing (logits pushed apart under one-hot targets). No quotation of 15+ words found.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
