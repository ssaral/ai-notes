---
page: l2-regularization
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | error | "With λ = 0.1: training error 0.006, test 0.135" | The displayed objective is Goodfellow's eq. 5.18 form: (1/N)Σ(y−ŷ)² + λ‖w‖². The Minimal code (and ridgeFit, used by the figure) minimizes Σ(y−ŷ)² + λ‖w‖², with no 1/N. With N = 10, every λ quoted on the page is 10 times weaker than the same λ in the displayed equation. Fitting the displayed objective at λ = 0.1 gives train 0.063, test 0.165, weight size 0.98 (the code's λ = 1 row). At λ = 10 it gives train 0.439 and test 0.576, not 0.314 and 0.436. The figure's λ axis and caption (λ = 0.1, λ = 10) have the same mismatch. | Fixed: the displayed objective now sums the squared errors, matching the code and figure, and the read text says how λ changes with a mean instead. |
| 2 | error | "shrinks the fit by a factor λᵢ/(λᵢ + λ)… λᵢ is the curvature" | Goodfellow's factor λᵢ/(λᵢ+α) assumes the penalty (α/2)‖w‖² and λᵢ = eigenvalue of the Hessian. With the page's penalty λ‖w‖² (no ½), α = 2λ, so with λᵢ the curvature the factor is λᵢ/(λᵢ + 2λ). The code's 0.992 and 0.1686 use eigenvalues of FᵀF under the summed loss. Those are half the curvature, which is why the formula works there. Under the displayed 1/N objective, the factors at λ = 0.1 would be 0.925 and 0.0199. The code also leaves the intercept unpenalized, so the penalty is not λI and the per-eigendirection formula is only approximate. | Fixed: the λ_i are defined as eigenvalues of XᵀX for the summed objective with every weight penalized, matching the code. |
| 3 | imprecise | "also called ridge regression or weight decay, is the most common" | Goodfellow Sec. 7.1.1 calls it "one of the simplest and most common kinds of parameter norm penalty". It does not say it is the most common regularizer. Sec. 7.8 even calls early stopping probably the most commonly used regularization in deep learning (per the sources.yaml note on ch. 7). | Fixed: "one of the most common". |
| 4 | imprecise | "With plain SGD the two are the same" | Loshchilov and Hutter (abstract): they are equivalent for standard SGD only "when rescaled by the learning rate". The decay coefficient equals λ·lr, so the two differ whenever the learning rate changes (for example under a schedule). | Fixed: "once the decay is scaled by the learning rate". |
| 5 | imprecise | Eq: "J(w) = …" | Notation clash (CLAUDE.md rule 5): notation.yaml registers J as the Jacobian ("J, H_f"). Here J is the training objective. J is untagged, so the build does not catch it. | Fixed: L(w) instead of J(w). |
| 6 | nit | "w = (XᵀX + λI)⁻¹ Xᵀy, up to how the error is scaled" | For the displayed objective, this is (XᵀX + NλI)⁻¹Xᵀy. λI also penalizes the intercept, which the term table says is usually left out. | Fixed: closed form stated for the summed objective with the intercept unpenalized. |

Sources opened: goodfellow-2016: deeplearningbook.org ch. 5 (ml.html) and ch. 7 (regularization.html). From ch. 5: regularization defined as a change meant to reduce generalization error but not training error; eq. 5.18 is J(w) = MSE_train + λwᵀw with the 1/m mean. From ch. 7, Sec. 7.1.1: L2 is "one of the simplest and most common" norm penalties, known as weight decay, ridge regression or Tikhonov; the objective uses α/2·wᵀw; each component along the i-th Hessian eigenvector is rescaled by λᵢ/(λᵢ+α), where λᵢ is an eigenvalue of H; L2 is MAP with a Gaussian prior. loshchilov-hutter-2019: arXiv abstract. L2 and weight decay are equivalent for SGD "when rescaled by the learning rate", but not for Adam.

Checks run: Python block with `python3 -I`: output identical to the comments (5 λ rows, and 0.992 / 0.1686). An extra script refitted the same data with the objective exactly as displayed (1/N mean + λ‖w‖²). RidgeFits figure via `npx tsx`: λ=0 test 0.419, λ=0.1 test 0.137, λ=10 test 0.409; weight sizes 2.54, 1.60 and 0.27; best near λ=0.3. This matches the rendered fig-note. Over the 25-point λ grid, training error is non-decreasing and test error falls then rises, so the caption holds. Eq term symbols λ and ‖·‖_p are registered.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
