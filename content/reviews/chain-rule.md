---
page: chain-rule
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | nit | "so that each step multiplies a vector rather than a matrix" | This holds when the chain ends in a scalar (the loss), which is the case Baydin describes for backpropagation; for a vector output, reverse mode carries one vector per output. | Now "for a scalar loss, each step multiplies a vector by a Jacobian rather than a matrix by a matrix". |
| 2 | nit | sources: rumelhart-1986 | Listed in frontmatter, but no sentence cites it, and the reviewer could not open it. | rumelhart-1986 removed from this page's sources. |
| 3 | nit | "Multiply the ratios: 2 × ½ = 1." | Under the every-number-by-code rule, the gear ratios and the check-yourself answer (3) are computed by hand. Both are correct. | Covered by the exemption recorded in CLAUDE.md on 2026-12-24: Check yourself answers with their arithmetic written out, and sizes chosen to set up an example, need no code. |
| 4 | nit | Eq term g → g_fn | g is also the training gradient on this site (registry entry `g`, and the gradient page says the gradient is "written g on this site"). The registry separates them by id, but the decision log does not record the collision (see the same note on derivatives). | Recorded in CLAUDE.md rule 5 on 2026-12-24: on the math-toolkit pages f, g, h, A, B, X, Y are generic objects under their own registry ids (f_fn, g_fn, h_step, A_mat, X_rv). |

Sources opened: baydin-2018: JMLR abstract page and PDF checked: "the backpropagation algorithm is only a special case of AD" (reverse mode); reverse mode computes transposed-Jacobian–vector products, and forward mode Jacobian–vector products. mml-book-2020: PDF §5.2 (the chain rule, eq. 5.48; multivariate form 5.49) and §5.6 (backpropagation as reverse-mode AD; the two modes differ in the order of multiplication) checked. goodfellow-2016: chapter 4 page opened (directional derivative via the chain rule). rumelhart-1986: could not be opened (doi.org redirects to nature.com, which failed), so it was not checked. No sentence on the page attributes anything to it.

Checks run: Python block with `python3 -I` from /tmp: both lines match the comments (1.080605 = finite difference 1.080605; 1.14e-13 vs 0.25^20 = 9.09e-13), and the prose quotes them correctly. ChainSketch figure: cos 1 = 0.5403, × 2 = 1.0806, matching the caption's 0.540 and 1.081. Eq terms: f, g, f′, g′ → "f_fn, g_fn, f′"; meanings fit. Check-yourself: d/dx e^(3x) at 0 = 3 ✓; ReLU's slope for a negative input = 0 ✓. No quotation of 15+ words.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
