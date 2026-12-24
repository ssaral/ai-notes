---
page: early-stopping
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "Training loss only goes down: the optimizer's whole job" | False in general. With minibatch SGD the training loss fluctuates from step to step, and too large a learning rate or a loss spike can raise it (the site has pages on clipping and loss curves). It goes down monotonically only for full-batch gradient descent with a small enough step, as in this page's figure and Minimal code. | Fixed: "keeps going down, on average". |
| 2 | imprecise | "40 noisy points (a fifth of the labels flipped)" | moons(40, 3, 0.25, 0.2) flips each label with probability 0.2, and here 7 of 40 (17.5%) are flipped. The caption also does not say that the 500 validation points carry the same label noise (94 of 500 flipped), which is why validation accuracy cannot approach 100% and the best is 74.4%. | Fixed: caption says each label flipped with probability 0.2 (7 of 40) and the validation set has the same noise. |
| 3 | nit | "behaves approximately like L2 regularization with strength $1/(t\eta)$" | Matches Goodfellow et al.'s α ≈ 1/(τε), but only under the stated conditions (quadratic approximation, start at zero, ηλᵢ ≪ 1 and λᵢ/α ≪ 1). Also, α there is the coefficient of (α/2)wᵀw; the linked l2-regularization page is a stub, so no convention is fixed yet. "The directions the data supports strongly first" are, in the source, the high-curvature (large-Hessian-eigenvalue) directions. | Fixed: conditions named (quadratic, start at zero, small steps), penalty written as (λ/2)‖θ‖² with λ ≈ 1/(tη), and "high-curvature directions first". |
| 4 | nit | "no new minimum in the last $n_{\text{pat}}$ evaluations" | t counts steps (θ_t, "after t steps (or epochs)"), but n_pat counts evaluations, so t_stop mixes units unless an evaluation happens every step. | Fixed: the equation now counts evaluations, and θ_t is defined per evaluation. |
| 5 | nit | "in epoch-wise double descent it rises and then falls again" | Correct, but Nakkiran et al. observe it in sufficiently large models, most strongly with label noise. Medium-size models show a plain U-shape, where stopping early is best. | Fixed: "seen in large models and most strongly with noisy labels". |
| 6 | nit | "leaves held-out loss falling to the end" | An unsourced claim about LLM pretraining. No cited source covers it. | Fixed: softened to a reason that follows from the page's own argument (little repeated data to overfit), without the unsourced claim. |

Sources opened: goodfellow-2016: ch. 7 HTML. Checked "probably the most commonly used form of regularization in deep learning" (the page's 10-word near-quote is under 15 words), Algorithm 7.1 (patience counted in evaluations, returns the best parameters), and the L2 equivalence. The derivation assumes a quadratic approximation, a start at w(0) = 0, a small learning rate and small eigenvalues (ελᵢ ≪ 1, λᵢ/α ≪ 1), giving α ≈ 1/(τε) with penalty (α/2)wᵀw. The extracted page dropped ε, but eq. 7.43's form is consistent with this. nakkiran-2019-deep-double-descent: arXiv abstract and PDF. Checked epoch-wise double descent (falls, rises near the interpolation point, falls again), the conditions (sufficiently large models, strongest with label noise; medium-size models are U-shaped), and "training longer can correct overfitting".

Checks run: Python block with `python3 -I`: output matches the comments (116 0.561 166; 0.036 1.303; 0.561), and every prose number matches (1.303 / 0.561 = 2.32, so "more than twice" holds). EarlyStoppingCurves.astro was recomputed via npx tsx from src/lib/nnet.ts (moons, trainMlp): best epoch 137, val loss 0.565, acc 74.4%, stop 237, end-of-run training loss 0.18 and validation loss 1.20 (acc 65.6%), matching the rendered note. Training loss is strictly decreasing over all 3,000 epochs, and validation loss never decreases after epoch 137, matching the caption. batch = 40 = n, so "gradient descent" and "one full-batch step each" are right. Training labels actually flipped: 7 of 40. Validation labels flipped: 94 of 500. Check-yourself 1 traced by hand: stop after evaluation 10, restore 7 (correct). Eq terms L, θ and n_pat exist in notation.yaml with compatible meanings.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
