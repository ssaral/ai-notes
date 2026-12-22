---
page: policy-gradient
kind: concept
reviewed: 2026-12-22
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | misleading | "SFT is a policy gradient where someone else chose the responses" | With every reward equal to 1, the policy gradient is 𝔼_{y∼π}[∇log π(y)] = 0: a constant reward carries no signal, which the widget on this page and the advantage-baselines page demonstrate (a constant offset leaves the mean gradient unchanged). SFT's gradient is nonzero only because y comes from the data distribution, not from π, so it is not the gradient of any expected reward under π. The analogy holds for the per-sample update form, not for the objective. | Rewritten: both take the same per-sample step; only on-policy sampling makes the policy gradient the gradient of the expected reward (a constant reward on its own samples gives zero). |
| 2 | imprecise | "yet A and E end lower than they started" | The figure's own numbers show D also ends lower: 0.200 → 0.199 (sum of rewards 3.9; D's logit gradient is (0.8 − 0.2·3.9)/8 = +0.0025, but the normaliser grows faster). The caption implies every other response gained. Also the caption does not say the rewards are noise-free, the 8 picks are hand-chosen, and the learning rate is 2 (all in the figure's code). | Caption now: D ends essentially unchanged (0.199); rewards noise-free, samples fixed, learning rate 2. |
| 3 | imprecise | term ∇θ log πθ(y) mapped to symbol '∇L' | notation.yaml defines ∇L as "gradient of the loss with respect to the parameters". ∇log π is the gradient of a log-probability (the score), not of the loss; for SFT it is −∇L, the opposite sign. The coloured term is mapped to the wrong registry symbol. | The score term now maps to π with its meaning (the gradient of log π; for SFT, minus the gradient of its loss), not to ∇L. |
| 4 | imprecise | "It needs fresh samples. Each update needs responses from the current model" | True for the plain REINFORCE estimator, but the page's own Deeper section and the ppo page describe reusing samples with importance ratios; "which is why generation dominates the cost" is not supported by either cited source. | Now "Plain REINFORCE needs … (PPO relaxes this)", and generation is "a large share" of the cost. |
| 5 | nit | "reach an expected reward of only about 0.68" | Correct for the widget (0.676, worst 0.212), but the page's own Python block reports 0.651 and worst 0.11 for the same setting, and advantage-baselines quotes the Python numbers. Two sets of numbers for "the same" experiment on adjacent pages can confuse. | Now says the widget uses seeds 1 to 20 and gives the code's 0.65 and 0.11 too. |
| 6 | nit | "Subtracting a baseline fixes most of the noise without biasing the gradient" | The batch-mean baseline used in this page's code and widget includes the sample itself and adds a small bias (advantage-baselines says so). | Now: no bias if the baseline does not depend on the sample itself, such as a leave-one-out mean. |

Sources opened: williams-1992: Springer abstract page (DOI link redirects there; only abstract shown) and full text via rd.springer.com PDF (checked: REINFORCE update Δw = α(r − b)e with b conditionally independent of the output; the acronym; baseline leaves the expected update unchanged); sutton-barto-2018: book page and 2018 PDF copy, but only Ch. 1 to 5 were readable through the fetch tool, so Ch. 13 (REINFORCE) could not be checked against the book

Checks run: Python block with python3 -I from /tmp (prints "False 0.0 0.891 0.888 / False 5.0 0.651 0.11 / True 5.0 0.888 0.884": matches the comment); widget numbers recomputed with src/lib/rl.ts reinforce() via npx tsx, 20 seeds, 200 steps, batch 8, lr 0.5 (offset 5, no baseline: mean final expected reward 0.676, worst 0.212, matching "about 0.68" and "near 0.2"; offset 0: 0.891, matching "near 0.9"); PolicyGradientStep recomputed (after-step probabilities A 0.171, B 0.209, C 0.255, D 0.199, E 0.167); equation checked against notation.yaml

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
