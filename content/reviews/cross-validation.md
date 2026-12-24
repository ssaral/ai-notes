---
page: cross-validation
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "Kohavi notes its estimates have high variance, one reason he preferred" | Kohavi states the high variance of leave-one-out in his introduction, citing Efron (1983). His recommendation of ten folds rests on his experiments and is stated "even if computation power allows using more folds". The paper does not present leave-one-out's variance as his reason for preferring ten folds. | Fixed: Kohavi cites Efron (1983) for the variance; his experiments favoured ten folds even when more were affordable. |
| 2 | nit | "Kohavi (1995)… recommended ten-fold cross-validation, stratified" | Kohavi's abstract limits this to real-world datasets similar to his (C4.5 and naive Bayes on his test datasets). | Fixed: "on datasets like those he tested". |
| 3 | nit | "Goodfellow et al. (2016) add that no unbiased estimator" | Goodfellow et al. attribute this result to Bengio and Grandvalet (2004). | Fixed: "citing Bengio and Grandvalet (2004)". |
| 4 | nit | "so the luck of any one split mostly cancels" | The page's own figure shows the error of the estimate roughly halving (0.056 to 0.027), not mostly vanishing. Fold estimates are also correlated because the training sets overlap, which is why their variance has no unbiased estimator (the page says so itself). | Fixed: "much of the luck ... averages out". |
| 5 | nit | Eq: "\frac{1}{n_fold} \sum L_i" | The unweighted average is right for equal-sized folds. src/lib/classic.ts cvStudy weights folds by size, which is the general form when n is not divisible by n_fold. | Fixed: "with folds of equal size". |

Sources opened: goodfellow-2016: deeplearningbook.org ch. 5 (ml.html), Sec. 5.3.1. Checked the k non-overlapping subsets and that no unbiased estimators of the variance of the average error estimators exist (Goodfellow cites Bengio and Grandvalet, 2004). kohavi-1995: IJCAI PDF. Checked from the abstract that ten-fold stratified cross-validation is best for model selection "even if computation power allows using more folds". From the introduction: leave-one-out is almost unbiased but has high variance, attributed to Efron (1983). Also checked that k-fold is pessimistically biased, especially at 2 and 5 folds, and that stratification keeps label proportions.

Checks run: Python block with `python3 -I`: `holdout 0.063 / 5-fold 0.03 / 10-fold 0.028`, matching the comments and the prose. CvSpread figure via `npx tsx` (cvStudy()): standard deviations of the gap are 0.056, 0.027 and 0.026; means of the gap are −0.004, 0.0005 and −0.002, so bias is negligible and "typical error" as SD is fair. True error mean is 0.110. This matches the rendered fig-note and the caption's "about twice" (ratio 2.1). Eq terms n_fold and L are registered with compatible meanings.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
