---
page: map-estimation
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | misleading | "The Minimal code checks that the two solutions coincide." | The code computes `w_map` and `w_ridge` with the same closed-form formula, `solve(X.T @ X + 0.25 * I, X.T @ y)`, once written as `sigma2 / tau2` and once as the literal `0.25`. `np.allclose` is therefore True by construction and checks nothing about MAP. A reader will think the equivalence was verified. | Fixed: the MAP solution is now found by gradient descent on the negative log-posterior and compared with the ridge closed form. |
| 2 | imprecise | "each weight is drawn from $\mathcal{N}(0, \tau^2)$" | Notation clash: CLAUDE.md rule 5 and notation.yaml register τ as the softmax temperature ("The softmax temperature is τ"). Here τ² is a prior variance. The page also uses a, b (registered as activations and bias) for the Beta parameters, and h, n (registered as head count and best-of-n) for heads and flips. | Fixed: the prior variance is σ_p², the Beta parameters a₀ and b₀, and the counts are written n_heads and n_flips. |
| 3 | imprecise | frontmatter "same_idea_as: [l2-regularization]" | The page itself says MAP covers more than L2: a Laplace prior gives L1 (Goodfellow 7.1.2), and "many regularizers turn out to be priors". MAP with a Gaussian prior is one special case, so the relation is "generalizes", not "same idea". | Fixed: frontmatter now generalizes l2-regularization and l1-regularization; same_idea_as emptied. |

Sources opened: goodfellow-2016: deeplearningbook.org chapter 5 (section 5.6.1: with the prior N(w; 0, (1/λ)I), "MAP Bayesian inference with a Gaussian prior on the weights thus corresponds to weight decay"; MAP drops the normalizer) and chapter 7 (section 7.1.2: the L1 penalty equals the log-prior of an isotropic Laplace prior under MAP). Both page attributions are supported.

Checks run: Python block with `python3 -I` from /tmp: output 1.0 / 0.7143 / 0.714 / 0.9934 / True, matches the comments and the prose. Checked by hand: (a+h−1)/(a+b+n−2) is the Beta posterior mode; 302/304 = 0.99342; Check-yourself 2/6 correct; ridge penalty σ²/τ² follows from multiplying the negative log-posterior by 2σ². CoinPosterior.astro: likelihood p³, prior p²(1−p)², product, each scaled to peak 1; prior grey dashed, posterior orange, peak 0.714 = 5/7, as captioned. Eq terms θ̂_MAP and P(·) are registered. No quotation of 15+ words. "Where the analogy breaks" present.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
