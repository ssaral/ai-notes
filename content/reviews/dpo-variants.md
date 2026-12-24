---
page: dpo-variants
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "average log-likelihood, which generation itself tracks, removes that" | Overstates. Meng et al. report that length normalization *reduces* the length-likelihood correlation (Spearman 0.59 for DPO vs 0.34 for SimPO), not that it removes length bias. | Fixed: "reduces that". |
| 2 | imprecise | "KTO's loss for the chosen response alone is 0.426" | The value depends on setting KTO's reference point z₀ = 0 (Minimal code), but the prose does not say so; in KTO, z₀ is an estimate of KL(π_θ ∥ π_ref) (a biased batch estimate, clamped at 0), so the real loss would differ. | Fixed: "with its reference point set to 0 for simplicity". |
| 3 | imprecise | "margin h" (figure axes and fig-note "DPO's slope at h = 20") | The page's equation calls the margin Δ, but the figure and the Minimal code call it h. Bare h is registered as the number of attention heads (CLAUDE.md rule 5), so the figure introduces a second, clashing name for the same quantity. | Fixed: the figure axes and fig-note use Δ, and the code uses delta. |
| 4 | nit | "IPO's target margin keeps the solution near the reference" | Matches Azar et al.'s claim, but their evidence is toy bandit examples with three actions; they leave language models to future work. | Fixed: "in the analysis and toy experiments of Azar et al. (2024)". |
| 5 | nit | "and a target margin $\gamma$" | Bare γ is the discount factor and bare τ the softmax temperature in notation.yaml. The registry entry permits them on this page, but the prose renders them bare with no note. | Fixed: the prose marks γ as SimPO's, not the discount factor; τ is already introduced in the equation's terms as IPO's constant. |

Sources opened: azar-2023-ipo (arXiv PDF v2: Section 4.2 weakening regularization under deterministic preferences, Eq. 17 IPO loss with target τ⁻¹/2; the PDF is marked "under review", so the AISTATS 2024 venue in sources.yaml could not be confirmed from it); ethayarajh-2024-kto (arXiv PDF: loss definition, z₀ as a biased KL estimate, β = 0.1, λ_D = λ_U = 1, 1B-30B claim, "no one HALO ... universally superior"); hong-2024-orpo (arXiv PDF: L_SFT + λ·L_OR, odds-ratio term, no reference model, single stage); meng-2024-simpo (arXiv PDF: Eq. 6, β 2.0-2.5 and γ 0.5-1.5, up to 6.4 points AlpacaEval 2 and 7.5 Arena-Hard, length-bias discussion); rafailov-2023 (not reopened; claims about DPO are standard and consistent with the other papers' descriptions)

Checks run: Python block with `python3 -I`: output matches the comments exactly (h = 6.0; DPO 0.437, IPO 1.000, SimPO 1.350, KTO 0.426), and the Worked example. Checked SimPO by hand: 2(−42/30) − 2(−55/40) − 1 = −1.05, −log σ(−1.05) = 1.350. `pairLosses` from src/lib/feedback.ts: DPO slope −0.0119 at 20, −0.00067 at 50, IPO target 5; rendered fig-note matches. Notation: the combined registry entry "Δ_pref, τ_ipo, γ_simpo" exists and its meaning matches; β registered as preference strength.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
