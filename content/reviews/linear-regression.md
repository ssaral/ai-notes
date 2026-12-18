---
page: linear-regression
kind: concept
reviewed: 2026-12-18
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "Large models have no such formula, which is why gradient descent exists" | (a) Size is not what removes the formula. A large *linear* model still has the closed form, the normal equations, which this page names one sentence earlier. Solving them is just expensive, as the linked normal-equations page's own summary says ("why it does not scale to big models"). A model that is *nonlinear* in its weights, such as a neural network, has no closed form at any size. (b) "Which is why gradient descent exists" reads as history, and as history it is wrong: gradient descent comes from Cauchy (1847), who used it to solve systems of equations (the gradient-descent page's own source). | Reworded as suggested: models not linear in their weights have no such formula, and with very many features even this one is costly; gradient descent handles both. |
| 2 | nit | "Linear regression is the simplest such rule that can be learned" | Predicting a constant (the mean of y) is a simpler learned rule, and so is linear regression with no features. This is opinion stated as fact, but nothing later depends on it. | Now "one of the simplest such rules". |
| 3 | nit | "all predictions at once are $Xw + b$" | N is used here but never defined on this page. notation.yaml gives N `introduced_in: mse-loss`, a page that comes after this one. X has no registry entry. "+ b" adds a scalar to a vector of length N (broadcasting) without saying so. Separately, notation.yaml records θ as `introduced_in: linear-regression`, but this page never uses θ. | Now "a dataset of N examples" and "b added to every row"; N's introduced_in set to linear-regression and θ's to gradient-descent. |

Sources opened: goodfellow-2016: opened deeplearningbook.org, chapter 5 (ml.html). Checked §5.1.4: ŷ = wᵀx (eq. 5.3), the intercept b giving ŷ = wᵀx + b (eq. 5.13), MSE with 1/m (eqs. 5.4–5.5), and the normal equations w = (XᵀX)⁻¹Xᵀy (eq. 5.12). Every claim the page draws from the source matches.

Checks run: Ran the Python block with `python3 -I`. Output `1.9 1.0` / `0.175` matches the comments. Re-derived the worked example with numpy: x̄ = 2.5, ȳ = 5.75, numerator 9.5, denominator 5, predictions (2.9, 4.8, 6.7, 8.6), residuals (0.1, 0.2, −0.7, 0.4), MSE 0.175. `np.polyfit(x, y, 1)` and `lstsq` both give [1.9, 1.0]. Check-yourself 1: 1.9·10 + 1 = 20. Check-yourself 2: with a duplicated ×2 feature, `lstsq` gives the same predictions and the design matrix has rank 2 of 3, so the weights are not unique. Ran RegressionFit's computation with `npx tsx`: the fit is ŷ = 0.948x + 0.127, all points fall in y ∈ [0.58, 8.50] inside the drawn [0, 10], and the caption matches what is drawn. Checked the Eq terms w, b, ŷ, x against notation.yaml, and checked that every linked id exists.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
