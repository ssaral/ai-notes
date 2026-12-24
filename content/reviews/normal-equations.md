---
page: normal-equations
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | error | "No solution when features outnumber examples." | False as stated: the normal equations always have a solution; when d > N they have infinitely many (the bullet's own body says so). What is lost is uniqueness. | Fixed: "No unique solution when features outnumber examples". |
| 2 | error | "fitting a linear probe on frozen features ... solving these equations" | The linked page `probing` defines a linear probe as logistic regression on activations (a classifier), which has no closed form and is fit iteratively (Goodfellow ch. 5 notes logistic regression has no closed-form solution). Only a least-squares (regression) probe solves the normal equations. | Fixed: "a least-squares (ridge) probe". |
| 3 | imprecise | "about 10^{15}, before the d \times d matrix ... is even stored" | The wording implies the 10M × 10k case is out of reach, but 10^15 operations take seconds to minutes on one modern accelerator and the 10^8-entry matrix is under 1 GB in float64. The real wall is the case the next sentence names (billions of weights, non-quadratic loss). | Fixed: the 10M × 10k case is called large but feasible; the infeasible case is a billion weights (10^18 entries, 10^27 operations), computed in the Minimal code. |
| 4 | nit | "(here 100 million numbers)" | A number not produced by the Minimal code (project rule). | Fixed: the code prints the d² entries. |
| 5 | nit | frontmatter `sources: [goodfellow-2016, boyd-vandenberghe-2004]` | Boyd and Vandenberghe is listed but never cited in the text, and its sources.yaml note covers only chapter 3 (convexity). Section 1.2.1 does support the page's cost claim (about n²k). | Fixed: Boyd and Vandenberghe removed from the page's sources (it was not cited in the text). |

Sources opened: goodfellow-2016: ch. 5 HTML, checked that setting the gradient of MSE_train to zero gives eq. 5.12, w = (XᵀX)⁻¹Xᵀy, "known as the normal equations"; boyd-vandenberghe-2004: book PDF (bv_cvxbook.pdf), section 1.2.1, checked that least squares reduces to (AᵀA)x = Aᵀb and costs about n²k for n variables and k terms.

Checks run: Python block with `python3 -I`: output matches every comment and the worked example (0.494, 2.006, −1.001, 0.003, 3.014; True; True; 1.6e+04 / 2.7e+08; 1.0e+08; 1.0e+15). ResidualsFit read against the code: 12 evenly spaced points, normal equations solved, residuals drawn in RUN_COLORS[2] (red) as captioned; rendered fig-note shows sums 4e-16 and 2e-16. Equation checked symbol by symbol (sign of the gradient −2Xᵀ(y − Xw), equivalence, inverse only under independent columns as the term says); X_data, y, w registered and compatible; λ in the ridge system matches the registered L2/weight-decay strength. Links exist; requires are real prerequisites. "Where the analogy breaks" present and real. No 15+ word quotation.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
