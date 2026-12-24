---
page: norms
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "raise the size of each entry to the power p" (Lp equation) | The formula is a norm only for p ≥ 1 (Goodfellow eq. 2.30). For p < 1 it breaks the triangle inequality, which the next paragraph says every norm obeys. The condition costs four characters. | The read line now starts "for p ≥ 1". |
| 2 | imprecise | "An L2 penalty (weight decay) keeps weights small" | The parenthesis treats the two as the same thing. The site's own weight-decay page says they are exactly the same only for plain gradient descent and are **not** the same for adaptive optimizers such as Adam, which is why AdamW exists. Most of the models this site covers train with AdamW. | Now "An L2 penalty (the same as weight decay under plain SGD, but not under Adam)". |
| 3 | nit | "Mean squared error is a squared L2 norm, mean absolute error an L1" | Each one is that norm divided by the number of entries. | Now "divided by the number of entries" for both. |
| 4 | nit | "an L1 penalty pushes many of them to exactly zero" | Exact zeros appear at the minimum of the penalized loss, or with proximal or soft-thresholding updates. Plain (sub)gradient SGD usually leaves small, nonzero weights that oscillate near zero. | Now "toward zero, and exactly to zero with optimizers that apply it as a soft threshold". |
| 5 | nit | "the spectral norm is … its largest singular value" | Correct, but the only citation nearby is Goodfellow chapter 2, which has no spectral norm. The fact is in mml-book-2020, Def. 4.23 and Theorem 4.24, which the page already lists as a source. | The spectral-norm sentence now cites Deisenroth et al. (2020, section 4.6). |

Sources opened: goodfellow-2016: chapter 2 (HTML) opened. §2.5 eq. 2.30 defines the Lp norm for p ∈ ℝ, p ≥ 1, and lists three properties (f(x) = 0 ⇒ x = 0, the triangle inequality, f(αx) = |α|f(x)). It gives the max norm (eq. 2.32) and the Frobenius norm (eq. 2.33). It says L1 is used when the difference between zero and nonzero entries matters, and that the squared L2 norm's derivative for each entry depends only on that entry, while the L2 norm's depends on the whole vector. Chapter 2 does **not** mention the spectral norm. mml-book-2020: PDF opened in parts. Def. 3.1 gives the three norm properties, and examples 3.1 and 3.2 give the Manhattan and Euclidean norms. Def. 4.23 defines the spectral norm, and Theorem 4.24 says it equals the largest singular value σ₁.

Checks run: Python block run with `python3 -I`: outputs match the comments (L1 8.0, L2 5.099, L∞ 4.0; Frobenius 3.162 for both forms; spectral 2.236; global norm 2.345; 0.10 / 0.01 and 0.10 / 0.19). By hand: √26 = 5.099; [[1,2],[2,−1]] has eigenvalues ±√5, so its spectral norm is 2.236; 6·0.25 + 4·1 = 5.5 and √5.5 = 2.345. UnitBalls read: L1, L2 and L∞ curves are computed exactly by normalizing the unit circle in each norm, and the legend swatches use the same colours as the curves. Its caption is correct. Eq: the ‖·‖_p and u_vec terms match the registry. Check-yourself: (1,1,1,1) gives 4, 2, 1, correct. The squared-L2 answer agrees with Goodfellow §2.5.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
