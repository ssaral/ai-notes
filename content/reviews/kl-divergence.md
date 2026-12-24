---
page: kl-divergence
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "which keeps the policy from drifting into reward-hacking text" | Overstated: a KL penalty with finite β limits drift, it does not prevent reward hacking (the page's own Check-yourself says it "charges for moving away"). | Now "which limits how far the policy drifts, and so how far it can exploit the reward model". |
| 2 | imprecise | sources: [goodfellow-2016, shannon-1948] | shannon-1948 supports no claim on this page and does not define the KL divergence (its "relative entropy" means H / H_max). The divergence's origin, Kullback and Leibler (1951), is not cited. | shannon-1948 removed from this page's sources; the definition rests on Goodfellow chapter 3. |
| 3 | nit | "zero exactly when the two distributions are equal" | Goodfellow adds "almost everywhere" for continuous variables, and the page uses Gaussians. | Added "(for densities, equal almost everywhere)". |
| 4 | nit | "For two Gaussians the closed form gives 0.4431" | The prose does not say which Gaussians (N(0, 1) and N(1, 2²) in the code). | Now "For N(0, 1) against N(1, 2²)". |
| 5 | nit | "it becomes infinite if Q says something P does is impossible" | Garbled: the intended condition is Q giving zero probability to something P can produce (as the worked example says correctly). | Now "infinite if Q calls impossible something that P can produce". |

Sources opened: goodfellow-2016: chapter 3 (deeplearningbook.org/contents/prob.html); checked non-negative, zero if and only if P = Q (almost everywhere for continuous variables), not symmetric and hence "not a true distance measure", minimizing cross-entropy over Q equals minimizing KL, Figure 3.6 (forward KL blurs the modes of a two-Gaussian mixture, reverse KL picks one). shannon-1948: opened (Harvard PDF); it does not define the KL divergence (its "relative entropy" in Section 7 is the ratio H / H_max, a different quantity).

Checks run: Python block with `python3 -I` from /tmp: all five output lines match the comments and the worked example (0.2231, 0.1927, 0.0, inf, 1.2629 twice, 0.4431 exact, 0.4424 Monte Carlo, 0.0461). Closed form checked by hand: ln 2 + (1 + 1)/8 − 0.5 = 0.4431. ForwardReverseKL.astro: re-ran its grid search and numerical integration in Python with the same grid (m −3..3 step 0.1, s 0.3..3 step 0.05, 1,201 points on [−8, 8]): forward fit mean 0.0, sd 2.10 (moment matching predicts sd √(0.36 + 4) = 2.09); reverse fit mean 2.0, sd 0.60; p(0) = 0.0026 against the forward fit's q(0) = 0.19, so the caption ("mass included where p has almost none") and the dist fig note match. Eq terms: "D_KL(P ‖ Q)" and "H(P), H(P, Q)" registry entries fit. No quotation of 15+ words found.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
