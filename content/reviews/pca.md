---
page: pca
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | error | "drawn from the mean (each two standard deviations long)" | Caption contradicts the code. PcaAxes.astro draws each axis from mu − s·v to mu + s·v with s = 2·√(variance): each line passes *through* the mean and runs two standard deviations to each side, so it is four standard deviations long (first axis from (−1.37, −0.94) to (5.36, 2.92)). | Fixed: caption says the axes pass through the mean and reach two standard deviations to either side. |
| 2 | imprecise | "symmetric, so its eigenvectors are orthogonal and its eigenvalues are real and non-negative" | Symmetry gives real eigenvalues and an orthogonal set of eigenvectors (orthogonal *can be chosen* when eigenvalues repeat). Non-negativity does not follow from symmetry; it follows from the covariance being positive semidefinite (Σ_X = X_cᵀX_c/(N−1), so vᵀΣ_X v = ‖X_c v‖²/(N−1) ≥ 0). | Fixed as suggested. |
| 3 | nit | Eq "\Sigma_X\, q_k = \lambda_k\, q_k" | Notation: the λ_eig/q_eig registry entry says that outside the math-toolkit pages subscripted λᵢ are the Hessian's eigenvalues, and registers q in bold (\mathbf{q}); the page uses λ_k for covariance eigenvalues in a learning-from-data page and a plain q_k. k is also used for the component index and the number kept, while bare k is registered as the pass@k attempt count (k_cl only on the k-means page). | Fixed: q is bold, and the registry entry now allows covariance eigenvalues and eigenvectors on the PCA page. |

Sources opened: goodfellow-2016: deeplearningbook.org chapter 5, section 5.8.1 (PCA learns a representation whose elements have no linear correlation; components from eigenvectors of XᵀX or right singular vectors of X; a linear transform removes only linear dependence). Supports the page's attributions.

Checks run: Python block with `python3 -I` from /tmp: output [3.345 0.149] 0.957 / True True / diagonal covariance / 0.149 0.149, matches the comments and every prose number (95.7%, 3.345, 0.149). PcaAxes.astro via `npx tsx` on src/lib/classic.ts pca2 (mulberry32(8), 200 points): mean (1.99, 0.99), variances 3.764 and 0.156, share 96.0%, direction (0.87, 0.50), eigenvectors orthogonal; matches the rendered fig-note in dist/concepts/pca/index.html. All points and both axes fall inside the plot domain. Check-yourself arithmetic (9/10) correct. Eq terms Σ_X and λ_eig/q_eig are registered. No quotation of 15+ words. "Where the analogy breaks" present and names real limits (units, linearity).

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
