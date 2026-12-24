---
page: classification-metrics
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "F1 is the harmonic mean of precision and recall (Goodfellow et al., 2016)" | The maths is right: 2pr/(p+r) is the harmonic mean. But Goodfellow et al. (Sec. 11.1, eq. 11.1) only give the formula F = 2pr/(p + r) and do not call it a harmonic mean, so the citation is attached to a characterization they do not make. | Fixed: Goodfellow cited for the formula 2pr/(p + r); the harmonic-mean description is the page's own. |
| 2 | imprecise | Caption: "stays near 0.99 over much of the range" | In the computed figure (plotted thresholds −1 to 4), accuracy is 0.17 at −1, 0.50 at 0, 0.84 at 1 and 0.978 at 2. It is within about 0.01 of 0.99 only for thresholds from about 2 upwards, roughly 40% of the plotted range. The fig-note's "above threshold 2" is accurate; the caption overstates. | Fixed: "for every threshold above about 2". |
| 3 | imprecise | "averaged, either over classes equally (macro) or over examples (micro)" | Micro-averaging pools the TP, FP and FN counts over all classes and then computes the ratios. For single-label multi-class problems this makes micro precision = micro recall = accuracy. "Averaged over examples" is a loose description that can mislead. The claim is also unsourced: Goodfellow Sec. 11.1 does not cover it. | Fixed: micro averaging described as pooling counts, equal to accuracy for single-label problems. |

Sources opened: goodfellow-2016: deeplearningbook.org ch. 11 (guidelines.html), Sec. 11.1. Checked the one-in-a-million disease example with 99.9999% accuracy, the definitions of precision and recall, F = 2pr/(p + r), the area under the PR curve given as an option, and the threshold trade-off. The section does not call F a harmonic mean and does not mention macro or micro averaging.

Checks run: Python block with `python3 -I`: output identical to the comments (0.99; thresholds 1.0, 2.0 and 3.0 with the exact counts, precision, recall, F1 and accuracy). Every prose number (47/50, 813, 0.05, 0.94, 0.8368, 28 flagged with 18 real, 0.64, 0.36, 0.46, 0.9916) matches. F1 for precision 1 and recall 0.1 is 0.1818 (correct). PrecisionRecall figure via `npx tsx` (prCurve(50, 4950, 2.5, …)) reproduces the rendered fig-note: at threshold 1.0, recall 0.90 and precision 0.05 (45 of 849); best F1 0.45 at threshold 2.70. Caption colours checked against RUN_COLORS: precision [0] blue, recall [1] orange, F1 [3] green (correct). The symbol `TP, FP, FN, TN` is registered with a matching meaning.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
