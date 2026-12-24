---
page: probability-basics
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "every loss function on this site is a statement about probabilities" | Overclaim. The site has pages for z-loss (a penalty on the log partition function, not a likelihood), Huber and MAE losses; MSE and MAE can be read as Gaussian/Laplace likelihoods, but z-loss and Huber are not presented that way. | Now "most loss functions on this site". |
| 2 | imprecise | "sums become integrals and $P$ becomes a density" | Goodfellow 3.3 writes densities with lowercase p and mass functions with capital P; the site's own common-distributions page uses p(x) for the Gaussian density, and notation.yaml gives P(·) the shape "number in [0, 1]", which a density violates. | Now "the probability P is replaced by a density p". |
| 3 | imprecise | Minimal code: `np.allclose(joint, np.outer(m, m))` | The independence check multiplies the first die's marginal by itself; the second marginal is joint.sum(axis=0). It returns True here only because the two dice are identical, so it teaches a pattern that is wrong in general (independence is P(x, y) = P(x)P(y) with each variable's own marginal, Goodfellow 3.7). | The code now multiplies the two marginals, joint.sum(axis=1) and joint.sum(axis=0). |
| 4 | nit | Code comment "the sum rule over disjoint outcomes" | The page (and Goodfellow 3.4, MML 6.3) uses "sum rule" for marginalization. Here the code shows the addition rule for disjoint events, P(cat or dog) = P(cat) + P(dog). Same name, two meanings on one page. | Comment now "the addition rule for disjoint outcomes". |
| 5 | nit | "cat with probability 0.21, dog with 0.06" | Brief rule: every number in prose comes from code. These are illustrative and not computed anywhere. | Marked as "(invented numbers)". |
| 6 | nit | "the marginal of each die is 1/6 for every face" | The code prints only the first die's marginal. | Both marginals are printed; the prose says "each die's marginal". |
| 7 | nit | "independent when their joint probability is the product" | Needs "for every pair of values"; one matching cell does not make variables independent. | Added "for every pair of values". |

Sources opened: goodfellow-2016: chapter 3 opened (3.1 frequentist vs Bayesian probability, same axioms for degrees of belief; 3.2 random variable coupled with a distribution; 3.3 capital P for mass functions, lowercase p for densities, p(x) need not be ≤ 1; 3.4 the sum rule for marginals; 3.6 chain rule; 3.7 independence as factorization of the joint). mml-book-2020: PDF opened at 6.1–6.4 (Bayesian degree of belief vs frequentist remark; a density can exceed 1, e.g. uniform on [0.9, 1.6]; sum rule and product rule in 6.3; independence in 6.4.5).

Checks run: Python block with `python3 -I`: all eight output lines match the comments exactly; every number in the worked example (13 words, 0.308, 0.154, 0.1667, 0.0278, 0.1400/0.1768/0.1663) is in that output. WordDistribution.astro read and recomputed with node on src/data/corpora/alice.txt using the component's regex: 26,687 words, 2,629 distinct; top ten the 0.062, and 0.033, to 0.027, a 0.024, she 0.020, it 0.020, of 0.019, said 0.017, i 0.015, alice 0.014, all other words 0.748; total 1.000, matching the rendered note in dist/concepts/probability-basics/index.html and the caption. Eq terms: P → `P(·)` ("a probability", number in [0, 1]), X → `X_rv, Y_rv`: fit. Check-yourself answers verified. No quotation of 15+ words.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
