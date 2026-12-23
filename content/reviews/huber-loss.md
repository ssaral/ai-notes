---
page: huber-loss
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | misleading | "A point with an unusual input but a correct target" | The bullet's title (robust to target outliers, not input outliers) is right, but the explanation gets the mechanism wrong. The danger is a bad high-leverage point: an unusual input with a wrong target pulls the fitted line toward itself, so its residual stays small and Huber never down-weights it. A point with a correct target is the case that is harmless. In my check, one bad point at x = 200 dragged the Huber fit to slope 0.193, the same as least squares (0.194), and its Huber residual was only −0.44. As written, a reader would conclude that the risk is down-weighting good unusual-input points. | Bullet rewritten: an unusual input with a wrong target can pull the fit toward itself, keep its error small and never be down-weighted; Huber only caps examples whose error is already large. |
| 2 | imprecise | "named after the statistician Peter Huber" | The attribution is correct but unsourced: neither cited source mentions Huber (Fast R-CNN calls the loss only a "robust L1 loss" and does not cite Huber). The claim that Fast R-CNN "popularized" it also has no support in the sources. | Huber (1964) added to sources.yaml (opened via its DOI landing and bibliographic records) and cited; "popularized" replaced by "used". |
| 3 | imprecise | "where squared error needed careful learning-rate tuning to avoid exploding gradients" | Girshick states the condition: L2 can require careful learning-rate tuning "when the regression targets are unbounded". The page drops that condition, so the sentence reads as a general property of squared error. | The condition is now stated: with unbounded regression targets, squared error could need careful learning-rate tuning (Girshick, 2015). |
| 4 | nit | "Huber's equals the squared error's inside the threshold" | The right panel plots e, the gradient of half the squared error (the left panel's ½e²). The gradient of the squared error e² is 2e. | Caption now "the half-squared error's". |

Sources opened: girshick-2015-fast-rcnn: opened the arXiv PDF. I checked Eq. 3 (0.5x² if \|x\| < 1, \|x\| − 0.5 otherwise, which matches δ_H = 1), the reason it gives (a robust L1 loss less sensitive to outliers than the L2 loss of R-CNN/SPPnet), and that L2 can need careful learning-rate tuning to prevent exploding gradients "when the regression targets are unbounded". The paper never uses the name "Huber" and does not cite Huber. goodfellow-2016: opened chapters 5 and 6. Chapter 6 confirms MAE predicts the median; neither visible chapter text mentions the Huber loss (the fetches were truncated).

Checks run: Ran the Python block with `python3 -I` from /tmp. All seven output lines match the comments (losses 0.005 to 29.5 against 450; gradients; fits LS [-0.637, 0.71], Huber [0.548, 0.574], MAE [0.636, 0.558]). The worked-example numbers match. I checked the HuberShapes figure against its source and src/lib/dynamics.ts (`huber`): the left panel plots ½e², \|e\| and Huber(δ = 1), and the right panel plots e, sign(e) and clip(e, −1, 1), as the caption says. I verified the equation by hand: the pieces meet at ½δ², both slopes equal δ at the threshold, and the gradient is e inside and ±δ outside. The symbols e and δ_H match notation.yaml. Check-yourself 1 (0.5 and 1; 8 and 2) and 2 are correct. I wrote and ran an extra script (/tmp/rv/lev.py) with the page's data plus one bad high-leverage point at x = 200, set 60 below the line: least squares, Huber and absolute error all end at slope ≈ 0.19, and the bad point's Huber residual is only −0.44, so it is never down-weighted. No quotation of 15 or more words.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
