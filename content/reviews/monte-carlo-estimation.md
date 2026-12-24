---
page: monte-carlo-estimation
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | error | "Sampling where the event happens and reweighting puts nearly every sample" | With the page's proposal q = N(4, 1), only half the samples land in X > 4 (50.1% in the code's run); the other half contribute zero. The real gain is that about 50,000 samples hit the event instead of about 3, and each carries a small weight p/q. | Now "Sampling around the event puts about half the samples in it"; the code prints the share, 0.501. |
| 2 | misleading | "and clips that ratio to keep the variance in check" | The PPO paper (§3) motivates clipping by preventing excessively large policy updates: it removes the incentive to move the ratio outside [1 − ε, 1 + ε]. The paper never gives importance-weight variance as the reason. The site's ppo page says the same ("the policy cannot move far from the one that generated them"). | Now "clips that ratio so the policy cannot move far from the one that collected the samples". |
| 3 | imprecise | "(probability $3.17 \times 10^{-5}$)" | The true value is hard-coded in a code comment ("true 3.17e-5"), not computed, against the project rule. It is correct (3.167e-5). | The code now computes the true value with erfc and prints it. |
| 4 | nit | "Sampling from another distribution $q$ and weighting each sample" | Unbiasedness needs q(x) > 0 wherever p(x)f(x) ≠ 0. Goodfellow §17.2 leaves this implicit in eq. 17.8, but it is the condition that fails in practice when q misses part of p's support. | Added "as long as q covers every x where p(x)f(x) is not zero". |
| 5 | nit | "standard error falls like $1/\sqrt{n}$ whatever the dimension" | The rate does not depend on dimension, but the constant Var[f(X)] can grow with it, and both the rate and the CLT need a finite variance. Goodfellow ch. 17 states the finite-variance condition and makes no dimension claim. | Added "(when f(X) has a finite variance, which can itself grow with the dimension)". |

Sources opened: goodfellow-2016: chapter 17 (deeplearningbook.org/contents/monte_carlo.html), checked §17.1.2 (unbiased; Var[ŝₙ] = Var[f(x)]/n given finite variance; CLT and confidence intervals) and §17.2 (importance sampling weights p/q; variance depends strongly on q, a good q can greatly reduce it and a poor one greatly increase it; the support condition is not stated explicitly; no claim about independence of dimension); williams-1992: the DOI URL failed at Springer (client error); the Springer abstract page opened but gave only the abstract; the full PDF opened via rd.springer.com: Theorem 1 (§4) shows the expected update is aligned with ∇E{r \| W} and gives an unbiased estimate; the reinforcement baseline b_ij appears in §4 and §8.3; episodic REINFORCE is in §5. Supports the REINFORCE bullet. Also opened for finding 2 (not cited by this page): schulman-2017-ppo (arXiv PDF, §3).

Checks run: Python block with `python3 -I` from /tmp: all five printed lines match the comments and every number in the worked example (0.5566 / 0.1917, 0.9557 / 0.0459, 1.0001 / 0.0045, π ≈ 3.1404 ± 0.0016, 1.00e-05 and 3.18e-05). Extra checks: true P(X > 4) = 0.5·erfc(4/√2) = 3.167e-5 (matches the hard-coded value); the plain estimate is a single hit out of 100,000; under q = N(4, 1), 50.1% of samples land in X > 4. MonteCarloRuns.astro reproduced with `npx tsx` (mulberry32 seeds 1–3, 20,000 points, 81 log-spaced marks): all 81 marks of all three runs lie inside π ± 2·1.642/√n and none is clipped by yDomain; final estimates 3.1508, 3.1566, 3.1534. Across 400 seeds the mean is 3.1402 and the spread 0.0110 (theory 0.0116), so the generator is unbiased. The fig-note values 1.642 and 0.0116 are correct. Eq terms: `f` → `f_fn, g_fn, f′` and `n` → `n_avg, x̄_n`: both fit. Linked ids exist.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
