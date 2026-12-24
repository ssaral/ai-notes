---
page: saddle-points-local-minima
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | error | "positive definite, which is what a minimum's Hessian must be" (caption); also "a minimum needs every eigenvalue positive" | False as stated. At a local minimum the Hessian must be positive *semi*definite (all λᵢ ≥ 0). Positive definite is sufficient, not necessary. x⁴/4, used on the convex-optimization page, has a minimum with zero curvature. Network minima typically have many zero or near-zero Hessian eigenvalues. For random Gaussian matrices PD and PSD coincide with probability 1, so the numbers are unaffected, but the stated condition is wrong. | Fixed: caption, prose and fig-note say positive definite makes a strict minimum, and that a minimum needs no negative eigenvalue. |
| 2 | imprecise | "all λᵢ(H) > 0 ⇒ minimum, some > 0 and some < 0 ⇒ saddle" | The equation and its read-aloud cover strictly positive, mixed and "all negative" spectra, but not zero eigenvalues. With some λᵢ = 0 and none of the opposite sign, the second-order test is inconclusive. The Minimal code's classifier falls into its `else` branch and would print "maximum" for eigenvalues such as [0, 1]. That case is not triggered here, but it is wrong. | Fixed: the read text adds the inconclusive case, and the code has a degenerate branch; maximum only if all eigenvalues are negative. |
| 3 | nit | "The fraction of negative eigenvalues is a saddle's index." | This matches Dauphin et al.'s definition (α is a fraction). In standard (Morse) usage, the index is the *number* of negative eigenvalues. | Fixed: "what Dauphin et al. call a saddle's index (usually the index is their count)". |

Sources opened: dauphin-2014: arXiv PDF opened; confirmed that high-error critical points are "exponentially likely to be saddle points" (Bray and Dean's statistical-physics results plus random matrix theory), that local minima have error near the global one, that the index α is the *fraction* of negative eigenvalues, the MNIST/CIFAR-10 error-versus-index curve, that saddles are attractive under Newton, that plateaus give "the illusion of a local minimum", and that saddle-free Newton rescales by 1/|λᵢ|; goodfellow-2015-qualitative: arXiv PDF opened; confirmed "never encounter any significant obstacles" for a variety of networks, with noted exceptions (MP-DBM secondary minimum, conv-net shallow barrier).

Checks run: Minimal code with `python3 -I`: all outputs match the comments and the prose (eigenvalues [−1, 1] and [1, 2]; y = 0.013780 at step 100, which is 1e-6·1.1¹⁰⁰; counts 49,774 / 14,564 / 2,479 / 255 / 15 / 0). SaddleEscape: ran `saddleRuns(20)` and `posDefShare(n, 200000)` from src/lib/landscape.ts with `npx tsx`. The rendered fig-note values match: Newton −0.0145 then 1.5e-6, about 0; GD 2.00 at step 20; saddle-free peak 2.98 at iteration 3, then 2; shares 0.50, 0.15, 0.025, 0.0024, 0.00019. The lib draws GOE matrices (diagonal √2·N(0,1), off-diagonal N(0,1)), the same ensemble as the Minimal code's (A + Aᵀ)/√2.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
