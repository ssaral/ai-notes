---
page: taylor-expansion
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | misleading | "past $2/\lambda_{\max}$ it outweighs the gain and the loss goes up" | For one step along −g the second-order model says the loss rises only when η > 2gᵀg/gᵀHg, which is ≥ 2/λ_max and equals it only when g lies along the top eigenvector (Goodfellow ch. 4: the 1/λ_max optimum is the worst case). Script above: η = 2.5/λ_max still lowers the loss on the first step. 2/λ_max is the limit for *repeated* steps: beyond it the component along the steepest eigenvector grows each step and the run diverges. The linked learning-rate page frames it correctly as stability. | Bullet rewritten: one step overshoots once η > 2gᵀg/gᵀHg; along the steepest direction that is 2/λ_max, past which repeated steps diverge. |
| 2 | imprecise | "The gradient is g and the curvature along it is g^T H g" | (Check yourself.) The curvature along g is gᵀHg/‖g‖²; gᵀHg is that times ‖g‖². The jacobian-hessian page defines directional curvature as dᵀHd for a *unit* d. The answer η* = gᵀg/gᵀHg is correct. | The question now reads "gᵀHg > 0 (positive curvature along g)". |
| 3 | imprecise | "the second the penalty from curvature, which wins for large steps" | True only when gᵀHg > 0. Goodfellow ch. 4: if gᵀHg ≤ 0 the expansion predicts that increasing the step decreases f forever. Relevant near saddle points. | Added "when the curvature along g is positive". |
| 4 | imprecise | "Minimizing the second-order expansion directly gives Newton's step" | The expansion has a minimum only when H is positive definite; otherwise −H⁻¹g is a stationary point of the model (a saddle or maximum). Goodfellow ch. 4 warns Newton is harmful near saddle points and appropriate only when the nearby critical point is a minimum. | Now "When H is positive definite, minimizing the second-order expansion gives Newton's step; otherwise that step can head for a saddle or a maximum". |
| 5 | imprecise | "learning rates, warmup and batch size on this site is built" | The learning-rate, learning-rate-schedules and batch-size pages do use the quadratic / noisy quadratic model. The learning-rate-warmup page's analysis is about Adam's early statistics (bias-corrected first steps, RAdam), not a second-order expansion; it never mentions curvature or the Hessian. | "warmup" dropped from the list. |
| 6 | nit | "1 + x, predicting 1.1 against the true 1.10517." | Brief rule: numbers in prose come from code. e^0.1 = 1.10517 (correct) is not printed by the Minimal code. | The code now prints e^0.1 = 1.10517. |

Sources opened: goodfellow-2016: chapter 4 opened; checked the second-order expansion f(x − εg) ≈ f(x) − εgᵀg + ½ε²gᵀHg, the optimal step ε* = gᵀg/gᵀHg when gᵀHg > 0 (worst case 1/λ_max when g lies along the top eigenvector), the remark that when gᵀHg ≤ 0 the model predicts the loss falls forever, and Newton's step x − H⁻¹∇f with the warning that it is harmful near saddle points. mml-book-2020: PDF opened at section 5.8 (multivariate Taylor series with k-th order derivative tensors); consistent with the page. zhang-2019-nqm (not cited by the page; opened to check the noisy-quadratic-model sentence): abstract calls it "a simple noisy quadratic model", consistent with the page.

Checks run: Python block with `python3 -I`: all five output lines match the comments exactly; every number in the worked example (9.76e-2, 1.09e-3, 1.10e-5, 1.21e-2, 1.02e-5, 1.00e-8, −54.7067, Newton landing at (0.3333, −2.3333)) is in that output. TaylorApprox.astro read: t1 and t2 are the correct first- and second-order expansions of cos at 0.5; rendered note in dist ("first order 0.0976, second order 0.0121; ... 0.001087 and 0.000010") consistent with the code. Extra script: on H = diag(10, 1), w = (0.01, 1), a step η = 0.5 > 2/λ_max = 0.2 *lowers* the loss in one step (change −0.367; the per-step bound 2gᵀg/gᵀHg = 1.84), while 30 such steps diverge (loss 6.6e32). On the page's own example, 2gᵀg/gᵀHg = 0.2012 vs 2/λ_max = 0.1978. Eq terms: f → `f_fn, g_fn, f′`, x₀ → `x_0`, ∇f → `∇f`, H → `J, H_f`: all fit. No quotation of 15+ words.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
