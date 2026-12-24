---
page: mutual-information
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "and H(X \mid Y) is never negative" (Check yourself) | True only for discrete variables. For continuous variables, conditional differential entropy can be negative and I(X; Y) can exceed h(X): the page's own Gaussian example with small variance has negative h(X) yet positive I. The page's figure and worked example are continuous, so a reader will apply it there. | Ask and answer for discrete variables explicitly: "For discrete variables, … H(X | The answer now says the bound holds for discrete variables and not for continuous differential entropies. |
| 2 | imprecise | sources: [oord-2018-cpc, goodfellow-2016] | goodfellow-2016 chapter 3 never mentions mutual information, so the definition as a KL, the H(X) − H(X|Y) form and the Gaussian formula −½ log(1 − ρ²) have no source that supports them. CPC Eq. (1) supports the definition; Shannon 1948 Section 12 supports the H(x) − H_y(x) form; nothing opened supports the Gaussian formula (it is computed and Monte-Carlo checked, but the formula itself is a fact). | goodfellow-2016 replaced by shannon-1948 (the H(x) − H_y(x) form for a channel's rate); the Gaussian formula is checked by Monte Carlo in the code, which the prose says. |
| 3 | imprecise | "Mutual information is hard to estimate in high dimensions; InfoNCE gives" | The sentence's single citation (van den Oord et al., 2018) supports the bound log N − L_N but not the hardness claim, which the paper does not make. | The citation now sits after the InfoNCE clause; the hardness claim is stated as about estimation from samples. |
| 4 | imprecise | "the entropy of X minus what is left once Y" / Eq. "H(X) - H(X \mid Y)" | H(X) with a random-variable argument and the conditional entropy H(X | Y) are used but defined nowhere on the site (the entropy page defines only H(P) and H(P, Q), and notation.yaml registers only those). | Define H(X | The prose now defines the conditional entropy H(X ∣ Y) as the entropy of X given Y = y averaged over y. |
| 5 | imprecise | "A variable and its square can have zero correlation" | Needs a condition: zero correlation between X and X² holds when X's distribution is symmetric about 0 (e.g. X ~ N(0, 1)); for X uniform on [0, 1] the correlation is about 0.97. | Now "A variable symmetric about zero and its square". |
| 6 | nit | "can carry at most as much information about the input as its capacity" | Close to circular, and for a real-valued vector the bound is set by its finite precision and size, which is not said. | Now "A fixed-size vector stored at finite precision can carry only a bounded amount of information about an arbitrarily long input". |

Sources opened: oord-2018-cpc: arXiv PDF; checked Eq. (1) defines I(x; c) = Σ p(x, c) log p(x|c)/p(x); Section 2.3 gives I(x_{t+k}, c_t) ≥ log N − L_N with N = one positive plus N − 1 negatives, tighter as N grows (appendix Eq. 11). The paper does not say mutual information is hard to estimate in high dimensions. goodfellow-2016: chapter 3 opened; it does not mention mutual information at all, nor the Gaussian formula. Also consulted shannon-1948 (opened for the entropy page): Section 12 defines R = H(x) − H_y(x), the H(X) − H(X|Y) form, without naming it mutual information.

Checks run: Python block with `python3 -I` from /tmp: all eight output lines match the comments and the worked example (0, 1, 0.5310 by both formulas, 0.208, 1.198, 2.826, Monte Carlo 1.200). 1 − H(0.1) = 1 − 0.469 = 0.531 checked by hand. The Monte Carlo log-density for the bivariate normal is correct (normalizer 2π√(1 − ρ²)). GaussianMI.astro: formula −½ log₂(1 − ρ²); dist fig note shows 0.208, 1.198, 2.826, matching the caption's "about 1.2 bits" at ρ = 0.9. Eq terms: "I(X; Y)" and "D_KL(P ‖ Q)" registry entries fit. No quotation of 15+ words found.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
