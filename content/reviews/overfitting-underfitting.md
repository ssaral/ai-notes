---
page: overfitting-underfitting
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | misleading | "Degree 3: training 0.033, test 0.103. Both near the noise level" | The training error 0.033 is about a third of the noise variance 0.09, not near it, and degree 3's gap (0.103 − 0.033 = 0.070) is *larger* than degree 1's (0.049). A reader applying the page's own rule ("overfitting: L_test − L_train large") would be confused; the sentence hides that a 4-weight fit to 10 points already absorbs some noise (expected training error σ²(1 − 4/10) ≈ 0.054). | Fixed: degree 3 is described as test error near the noise level, with the training error below it explained (4 weights absorb some noise). |
| 2 | imprecise | "rarely overfit in this sense: their held-out loss keeps tracking" | Unsourced on this page (only goodfellow-2016 is cited), and "more parameters or more data keep helping" is too strong: at fixed data, larger language models gain less and less (Kaplan et al. 2020, as quoted on the site's own reality check bigger-models-overfit). | Fixed: cited Kaplan et al. (2020) and hedged to "within the ranges studied ... keep lowering it". |
| 3 | imprecise | "leaves no training error and nothing learned about the noise" | Backwards: the interpolating fit has learned the noise exactly (memorized it); what it lacks is any way to tell noise from signal. | Fixed: "the fit has absorbed the noise of every point along with the signal". |
| 4 | nit | "so it can pass exactly through any 10 points" | True only for 10 points with distinct x (the Vandermonde system must be invertible). Same in the second Check-yourself answer. | Fixed: "with distinct x values" in both places. |
| 5 | nit | "a validation loss twelve times higher" | Number not written out (project rule for Check-yourself arithmetic), and "twelve times higher" is ambiguous (12× vs 13×). | Fixed: "twelve times as high (0.60 / 0.05 = 12)". |

Sources opened: goodfellow-2016: ch. 5 HTML, checked underfitting ("not able to obtain a sufficiently low error value on the training set"), overfitting ("gap between the training error and test error is too large"), capacity ("ability to fit a wide variety of functions"), the degree-9 example (passes through all training points, overfits) and the U-shaped generalization error in capacity.

Checks run: Python block with `python3 -I`: all ten printed lines match the comments; prose numbers (degree 1: 0.270/0.319; degree 3: 0.033/0.103; degree 9: 0.0000/0.278; lowest test at degrees 3 to 5) match. PolyFits recomputed with `npx tsx` from src/lib/classic.ts (evenSine(10,1), test noisySine(2000,2)): train 0.516, 0.279, 0.261, 0.055, 0.053, 0.032, 0.023, 0.009, 0.009, 2e-19; test 0.574, 0.296, 0.305, 0.119, 0.126, 0.114, 0.140, 0.182, 0.179, 0.419; best degree 5. Caption ("training error falls steadily... test error falls, levels off, then rises") and fig-note match. Notation: L registered. Links all exist; `requires` are real prerequisites. "Where the analogy breaks" present and real. No 15+ word quotation.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
