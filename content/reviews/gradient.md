---
page: gradient
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | misleading | "arrows are longer where the contours are closer together" | The rule "closer contours = steeper" needs contour levels that are evenly spaced in value. The figure's levels (0.25, 1, 2.25, 4, 6.25) are evenly spaced in √c, so along each axis the drawn ellipses are evenly spaced (every 0.5 in x, every 0.25 in y), while the arrows grow linearly outward: on y = 0 the arrows at x = 1, 2, 3 have \|∇f\| = 2, 4, 6. A reader who checks the caption against the picture sees equal spacing with growing arrows, an apparent counter-example to the rule. Only the vertical-vs-horizontal comparison works as described. | The figure now draws contours at equal height steps (1 to 6), and the caption explains that they bunch where the slope is steep, which is where the arrows are longest. |
| 2 | nit | "Each arrow crosses the contours at right angles" | The arrows start at grid points, and most bases are not on a drawn contour; several short arrows cross none. What holds is that each arrow is perpendicular to the contour through its base point. | Now "Each arrow is at right angles to the contour through its starting point". |
| 3 | nit | "a noisy but unbiased estimate" | Unbiased for the full-data gradient when the minibatch is drawn uniformly at random, the condition the Monte Carlo framing assumes. | Now "unbiased when the batch is drawn at random". |
| 4 | nit | sources: cauchy-1847 | The entry has no URL, so it cannot be checked from the bibliography. | cauchy-1847 now has the URL of the English translation the reviewer opened. |
| 5 | nit | Eq term h → h_step; "written $g$ on this site" | The same unrecorded notation collisions as on derivatives and chain-rule: bare h is the number of heads (CLAUDE.md rule 5), and g is both the gradient and, on the neighbouring pages, a generic function. Check-yourself answers are also not printed by the code. | Recorded in CLAUDE.md rule 5 on 2026-12-24: on the math-toolkit pages f, g, h, A, B, X, Y are generic objects under their own registry ids (f_fn, g_fn, h_step, A_mat, X_rv). |

Sources opened: goodfellow-2016: chapter 4 web page, §4.3 checked: the gradient is the vector of all partial derivatives; the directional derivative is uᵀ∇f; the gradient points directly uphill; the method of steepest descent is attributed to Cauchy (1847). mml-book-2020: PDF §5.2 checked: the gradient is the collection of partial derivatives (written as a row vector in that book; the page's tuple is compatible). cauchy-1847: sources.yaml has no URL. I opened an English translation by R. J. Pulskamp (gtfp.cs.rhul.ac.uk, Comptes rendus 25, pp. 536–538): each variable moves by −θ times its partial derivative, θ is chosen so the function decreases, and the process repeats. This supports "goes back to Cauchy (1847)".

Checks run: Python block with `python3 -I` from /tmp: all six output lines match the comments, and the prose quotes them correctly ((4, 8); 8.944 vs 8.944; f = 8 → 2.72, 1.645, 1.049, 0.671). GradientField.astro read and checked by hand: both axes use the same scale (S = 70), so the arrows are drawn truly perpendicular to the ellipses; the contour levels are 0.25, 1, 2.25, 4, 6.25; arrow length = 0.03 × |∇f| (see row 1). Eq terms: f → "f_fn, g_fn, f′", ∇f → ∇f, h → h_step; meanings fit. Check-yourself: ∇(3x + y²) at (1, 2) = (3, 4) ✓; the gradient is zero at a minimum ✓. No quotation of 15+ words.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
