---
page: maximum-likelihood
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "converges to the true parameters, if the model family contains them" | Goodfellow 5.5.2 gives two conditions for consistency: the true distribution must lie in the model family *and* correspond to exactly one value of θ (identifiability). The page gives only the first. | Fixed: identifiability added ("exactly one parameter setting produces it"). |
| 2 | nit | "$h$ heads in $n$ flips" | Notation: CLAUDE.md rule 5 and notation.yaml register bare h as the number of attention heads and bare n as the best-of-n sample count. Here they are a heads count and a flip count (in prose maths, not in an Eq). | Fixed: the coin uses n_heads and n_tails in words-like subscripts, no bare h or n. |
| 3 | nit | "perplexity is the same quantity, exponentiated" | Perplexity is the exponential of the average per-token negative log-likelihood, not of the likelihood itself; "the same quantity" is loose. | Fixed as suggested. |
| 4 | nit | "finds slope 1.96 and intercept 0.94, matching least squares (1.97 and 0.93)" | True (grid 1.965/0.935 vs LS 1.969/0.934), but rounding to 2 decimals turns differences of 0.004 into apparent differences of 0.01 in both numbers, which can read as a mismatch. | Fixed: the code prints three decimals and the prose quotes 1.965/0.935 against 1.969/0.934, with the grid resolution. |

Sources opened: goodfellow-2016: deeplearningbook.org chapter 5 (contents/ml.html), sections 5.5 (ML as minimizing KL from the empirical distribution, "corresponds exactly to minimizing the cross-entropy"), 5.5.1 (Gaussian conditional likelihood gives the same optimum as MSE), 5.5.2 (consistency conditions; Cramér-Rao efficiency for large m). The 5.5.2 text is OCR-garbled on the site, so wording there was checked only approximately.

Checks run: Python block with `python3 -I` from /tmp: output 0.7 / 1.96 0.94 1.97 0.93 / 0.3567, matches the comments and every prose number. Re-ran at full precision: grid optimum (1.965, 0.935), least squares (1.9692, 0.9338), within the 0.005 grid step. Coin probabilities P(7 of 10) at p = 0.5, 0.7, 0.9: 0.117, 0.267, 0.057 (consistent with the intuition paragraph). CoinLikelihood.astro: both curves scaled to peak 1, peaks 0.70 and 0.70, half-max widths 0.33 and 0.10 (ratio 3.3), colours RUN_COLORS[0] blue and [1] orange, as the caption says. Eq terms θ̂_ML, P(·), θ exist in notation.yaml with compatible meanings. Check-yourself answers correct. No quotation of 15+ words. "Where the analogy breaks" present and names a real limit.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
