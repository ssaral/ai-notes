---
page: feature-scaling
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | error | "punishes features measured in small units (which need large weights)" | Read literally, this is backwards. A feature measured in a small unit (millimetres, grams) has large numbers, so its weight is small and the penalty barely touches it. The feature that needs a large weight, and pays a large penalty, is the one whose values are numerically small, for example one measured in a large unit (km, tonnes). | Fixed: "features whose values are numerically small (measured in large units), which need large weights". |
| 2 | misleading | "For least squares, the best predictions are identical before and after." | Rescaling alone leaves the predictions unchanged. Standardizing also subtracts the mean, and that changes which predictions the model can make unless the model has an intercept (or y is centred). The page's own Minimal code has no intercept. Its least-squares minimum is 0.0451 on the raw features and 0.0560 on the standardized ones, so the two problems do not have identical best predictions. The same caveat applies to "least squares solved exactly gives the same predictions either way" in "What it does in training". | Fixed: "with an intercept" added, and the Minimal code and the figure's data are centred (playing the intercept's role). |
| 3 | imprecise | "converges faster when inputs are transformed to zero mean and unit variance" | Ioffe and Szegedy (Sec. 2) say the inputs are *whitened*: linearly transformed to zero means and unit variances, **and decorrelated**. The page attributes the claim to them as if it were about standardization alone. The page itself notes later that decorrelation (whitening) is a further step. | Fixed: Ioffe and Szegedy quoted as whitening (zero mean, unit variance, decorrelated), with standardizing as its first two steps. |
| 4 | nit | Figure caption: "after standardizing (blue)" | scalingRuns (src/lib/classic.ts) divides each feature by its root-mean-square about zero and does not subtract the mean. So the figure does not apply the page's equation x̃ = (x − x̄)/s. The ScalingRuns.astro header ("dividing each by its standard deviation") says the same thing loosely. The effect is negligible here, because the features are drawn with mean 0. | Fixed: scalingRuns now centres features and target; the caption says centred features. |
| 5 | nit | "the curvature of the loss along each weight is the mean square" | This holds for the loss (1/2N)Σ(ŷ−y)², which is the one the Minimal code uses. For the mean squared error without the ½, the curvature is twice the mean square. The page never states which loss it means. | Fixed: "for the loss ½ × mean squared error (as in the code)". |

Sources opened: ioffe-szegedy-2015: arXiv PDF, Section 2: checked the "long known" sentence, what it cites, and how it defines whitening. goodfellow-2016: deeplearningbook.org, ch. 11 (guidelines.html): only mentions inputs normalized by mean and standard deviation as a preprocessing option (11.4.1). The page body cites nothing specific to it.

Checks run: Python block with `python3 -I` from /tmp: prints `raw 905.6 1.5e+00` / `standardized 1.1 0.0e+00`, which matches the comments and the prose (905.6, 1.5, 1.1, "machine precision"). An extra script checked each problem's least-squares minimum. ScalingRuns figure via `npx tsx` (scalingRuns(30, 100)): raw condition number 787, excess loss 2.42 falling to 1.74; standardized condition number 1.10, below 1e-10 after 5 steps. That matches the rendered fig-note in dist/ and the caption ("nearly the same curvature", "a few steps"). Caption colours checked against RUN_COLORS: raw is [2] red, standardized is [0] blue (correct). Eq term symbol `x̄_j, s_j` is in notation.yaml with a matching meaning. λ_max, λ_min and condition number agree with the registry.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
