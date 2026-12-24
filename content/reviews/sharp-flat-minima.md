---
page: sharp-flat-minima
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "measured sharpness as the largest rise of the loss within a small box" | Keskar et al.'s metric is a *relative* rise, divided by 1 + f(x) and multiplied by 100. Its box sides scale with each weight's magnitude, ε(\|xᵢ\| + 1), and it is often taken in a random subspace via A. That scaling partly anticipates the rescaling objection the page raises later. "Largest rise … within a small box" drops both features. | Fixed: "largest relative rise of the loss within a small box ... with box sides that scale with each weight's size". |
| 2 | nit | "sharpness ≈ λᵢ^max(H)" (rendered `\lambda_i^{\max}`) | Writing both a subscript i and a superscript max is non-standard. CLAUDE.md rule 5 and notation.yaml write the largest eigenvalue as λ_max. | Fixed: λ_max(H). |
| 3 | nit | "min over θ, max over ‖Δθ‖ ≤ ρ of L(θ + Δθ)" | Foret et al.'s Equation 1 also includes λ‖w‖²₂. Leaving it out is a fair simplification, but the page presents the equation as SAM's. Separately, ρ here is the SAM radius, while on the linked loss-landscape page ρ is the line position. Both are registered (ρ_sam vs "ρ, ν, d_rand"), so this is only a reader-confusion risk. | Fixed: notes that Foret et al.'s objective also adds an L2 penalty; the ρ letters are registered separately and left. |

Sources opened: keskar-2017: arXiv PDF opened; confirmed that large-batch methods converge to sharp minimizers with "a significant number of large positive eigenvalues", a gap "as high as 5% even for smaller networks", gradient noise pushing iterates out of sharp basins, and the sharpness metric φ = (max over box C of f(x + Ay) − f(x))/(1 + f(x)) × 100 with box sides ε(|(A⁺x)ᵢ| + 1); dinh-2017: arXiv abstract opened; confirmed that rectifier-network symmetries give equivalent models at "arbitrarily sharper minima", that most flatness notions "can not be directly applied to explain generalization", and the reparametrization point; foret-2021-sam: arXiv PDF opened; confirmed the min–max objective (plus an L2 term λ‖w‖²), ε̂ = ρ·∇L/‖∇L‖₂, "two backpropagation operations" per step, "ρ = 0.05 to be a solid default value", and gains on CIFAR-10/100, ImageNet and fine-tuning; li-2018-landscape: arXiv PDF opened; confirmed that sharpness comparisons without normalization can be artifacts of scale invariance.

Checks run: Minimal code with `python3 -I`: outputs match the comments and the worked example (0.099/0.100; 0.630/0.128; curvature 40.0/1.4; 1.40, 2.97, 11.24, 44.81). SharpFlat: checked `twoWells` and `rescaledCurvature` from src/lib/landscape.ts with `npx tsx`. Values: 1.4, 2.975, 11.24, 44.81, 716.8 for c = 1, 2, 4, 8, 32. The closed form 2m(a² + b²) with m = Σ_{x>0}x²/41 = 0.175 reproduces them. The rendered fig-note (0.10; 0.63, 0.13; 1.4 → 717) matches. Check-yourself arithmetic: 0.630 − 0.099 = 0.531 ("0.53") and 0.128 − 0.100 = 0.028 both check.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
