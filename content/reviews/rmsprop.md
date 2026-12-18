---
page: rmsprop
kind: concept
reviewed: 2026-12-18
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | error | "Both start with the same learning rate … take the same first step." | False, as computed with src/lib/optimizers.ts at the widget's settings. AdaGrad's first step is (+0.1, +0.1). RMSProp's is (+1.0, +1.0), ten times larger: 1/√(1 − β₂) with the widget's default β₂ = 0.99. RMSProp jumps from (−1.6, 2.4) to (−0.6, 3.4), above the top of the map (y ≤ 3), then comes back to (−1.59, 2.40) on step 2. This is the cold-start effect the page's own Deeper section describes. The rest of the hint holds: after 400 steps AdaGrad is at (−1.29, 1.67), loss 5.2, step length about 0.002, while RMSProp is at (−0.58, 0.34), loss 2.5, still moving. | Hint now says RMSProp's first step is ten times larger (the cold start, β₂ = 0.99 here), then AdaGrad fades. |
| 2 | imprecise | "RMSProp, proposed by Hinton in a 2012 lecture rather than a paper" | The cited slide credits the method to Tijmen Tieleman (unpublished), and Kingma & Ba cite it as Tieleman & Hinton (2012). The slide also motivates it as a mini-batch version of rprop, not as a fix for AdaGrad. Framing it as AdaGrad plus forgetting is Goodfellow's (§8.5.2), not the lecture's. | Now: presented in Hinton's 2012 lecture course, credited there to Tijmen Tieleman, as a mini-batch version of rprop; in hindsight AdaGrad with forgetting (Goodfellow et al., 2016). |
| 3 | imprecise | "RMSProp responds to changes in direction, not to changes in scale." | This holds only after the average catches up, which is what the question asks about. As a general rule it is false. With β₂ = 0.9 and a steady gradient of 1 that jumps to 10, the next step is 10/√10.9 ≈ 3.0η (computed), a transient response to scale. The page's own "very large first steps" bullet, and the adam page's loss-spike bullet, rely on exactly this response. | Answer now says: once the average has caught up, nothing changes; right after the jump the step is briefly about 3× larger. The 3.03 is computed in the code block. |
| 4 | nit | "settles at a constant level after a handful of steps" | Computed from StepScale's formula: the RMSProp step is still 1.56× its final value at step 5, 1.24× at step 10, 1.07× at step 20 and 1.02× at step 30. | Caption now says "within a few dozen steps". |
| 5 | nit | "An exponential moving average with decay β has" | Bare β is reserved for the KL or preference strength (CLAUDE.md rule 5, notation.yaml). | Now β₂ in the answer. |
| 6 | nit | "In a long training run, that is fatal" | This is stronger than the source. Goodfellow §8.5.1 says the decay is premature and excessive for some deep models, and that AdaGrad works well for some but not all. AdaGrad is still used in sparse settings. | Now "often crippling". |

Sources opened: hinton-2012-rmsprop: the lecture 6 slides PDF (cs.toronto.edu/~tijmen). Lecture 6e gives MeanSquare(w, t) = 0.9·MeanSquare(w, t−1) + 0.1·(∂E/∂w)², so the decay is 0.9. It credits the improvement from dividing by √MeanSquare to "Tijmen Tieleman, unpublished". It motivates rmsprop as a mini-batch version of rprop and does not mention AdaGrad. No ε appears in the visible formula, though the divisor did not survive text extraction. The slides list Hinton, with Nitish Srivastava and Kevin Swersky. goodfellow-2016: chapter 8 §8.5.2. It presents RMSProp (Hinton, 2012) as a modification of AdaGrad that replaces the accumulated sum with an exponentially weighted moving average. Also opened: kingma-ba-2014 (arXiv PDF), which cites RMSProp as "Tieleman & Hinton, 2012".

Checks run: Ran the Python block with `python3 -I`. It prints `(0.032, 3.162, 1.0)`, matching the comment. The worked example checks out: 1/√0.1 = 3.162, 1/√1000 = 0.0316, and the ratio 31.6 matches "thirty times smaller". Deeper: 1/√(1 − 0.999) = 31.6 ✓. Re-ran StepScale's formula: RMSProp's 1/√(1 − 0.9ᵗ) is 3.16, 1.56, 1.24, 1.07, 1.02 and 1.003 at t = 1, 5, 10, 20, 30, 50. AdaGrad's 1/√t is 0.0316 at t = 1000. Ran the widget with `npx tsx` at the page's props: Rosenbrock, η = 0.1 for both, the widget's default β₂ = 0.99, 400 steps (see finding 1). Checked the Eq terms v, β₂ (registered as "β₁, β₂"), g and η against notation.yaml. Checked that PyTorch's `alpha` is the squared-average decay.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
