---
page: mse-loss
kind: concept
reviewed: 2026-12-18
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "The probability of seeing $y_i$ is proportional to" | y is continuous, so the Gaussian gives a probability *density*, not a probability. Also, "the negative log of the probability of the whole dataset" is the sum shown only if the noise is independent across examples. Goodfellow §5.5.1 states the i.i.d. assumption explicitly; the page leaves it out. | Now "probability density", with "if the noise is independent across examples" before the likelihood of the dataset. |
| 2 | imprecise | "Gaussian noise with a fixed spread $\sigma$" | The bare σ is unregistered and goes against the notation rule. CLAUDE.md rule 5 reserves σ(·), always written with its argument, for the sigmoid, and σ² for a variance. notation.yaml has no bare-σ entry, and its σ² entry means "variance of a single example's gradient" (sgd), not the noise variance used here. | Now "a fixed variance σ²"; the σ² registry entry is generalized to any variance. |
| 3 | nit | "grows much faster than absolute error once a miss is bigger than 1" | Past \|e\| = 1, squared error is *larger* than absolute error. It *grows faster* (slope 2\|e\| > 1) from \|e\| > 0.5. Just past 1 the two are close (e = 1.2 gives 1.44 against 1.2), so "much faster once bigger than 1" is loose. | Caption now says squared error exceeds absolute error once a miss is bigger than 1, and the gap widens quickly. |

Sources opened: goodfellow-2016: opened chapter 5 (deeplearningbook.org/contents/ml.html). Checked §5.1.4: MSE = (1/m)Σ(ŷ − y)² (eqs. 5.4–5.5). Checked §5.5.1: p(y|x) = N(y; ŷ(x; w), σ²) with σ² a fixed constant and examples assumed i.i.d. The log-likelihood is −m log σ − (m/2) log 2π − Σ‖ŷ − y‖²/(2σ²) (eqs. 5.64–5.65), and maximizing it gives the same estimate as minimizing MSE (5.66). The page's Deeper derivation matches, apart from the omissions in finding 1.

Checks run: Ran the Python block with `python3 -I`. Output `0.625`, `[ 0.25 -0.25  0.5  -0.5 ]`, `4.375` matches the comments. Re-computed every number in the text with numpy: errors (−0.5, 0.5, −1, 1), squares (0.25, 0.25, 1, 1), MSE 0.625, MAE 0.75. After the change: MSE 4.375 (ratio exactly 7.0), MAE 1.5, squared errors summing to 17.5 with 16 from one point. Check-yourself 1: doubling targets and predictions multiplies MSE by 4.0. Check-yourself 2: MSE 1 and 1, MAE 1 and 0.5. Checked the derivative (2/N)(ŷᵢ − yᵢ). Read PenaltyCurves.astro, which plots e² and |e| on [−3, 3]. Checked the Eq terms L, N, y, ŷ against notation.yaml. Checked that linked ids exist (huber-loss, mae-loss, maximum-likelihood, cross-entropy-loss, thread likelihood).

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
