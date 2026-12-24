---
page: ema-of-weights
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | error | "the photo averages all those positions and comes out sharper" | This is false as stated. A long exposure with a shaky hand blends the shifted images and comes out *blurrier* than any instant (motion blur). Averaging improves the estimate of a position, not the sharpness of an image. CLAUDE.md requires the plain-words sections not to state something false. | Fixed: the analogy is now GPS readings of a parked car, whose average is closer than any single reading. |
| 2 | misleading | "early in training … the average is worse than the weights themselves" | This is stated as a general fact, but it holds only for an EMA with a fixed high decay, as in the page's toy. Morales-Brotons et al. use a decay warm-up, min(α, (t+1)/(t+10)), and report that "EMA models are very effective early in training" and that the EMA model outperforms SGD throughout training. The page mentions the warm-up two sentences later but does not say it removes this lag. It also contradicts its own bullet that "the averaged model is good earlier". | Fixed: the lag is stated for a fixed high decay, and Morales-Brotons et al.'s decay warm-up, with the EMA ahead throughout, is described (note extended). |
| 3 | imprecise | "there is a cheaper fix that does not touch training" | Decaying the learning rate costs nothing in compute or memory, while an EMA costs an extra copy of the weights, so "cheaper" is not supported. The source also says EMA needs *less* decay, not none. | Fixed: "a complementary fix that does not change the training trajectory". |
| 4 | imprecise | "Mean Teacher, BYOL, MoCo and DINO use an EMA" | No citation is attached, and the brief asks for one on claims about which methods use a technique. Morales-Brotons et al. (Section 2) name Mean Teacher, BYOL, MoCo (as a "momentum encoder") and CURL as using EMA teachers, and cite DINO for studying EMA-teacher dynamics. In MoCo the EMA network is the key encoder rather than a teacher in the distillation sense. | Fixed: Mean Teacher, BYOL, MoCo and CURL as teacher or target networks, cited to Morales-Brotons et al. |
| 5 | nit | "usually between 0.9 and 0.9999" | This matches Morales-Brotons et al. ("usually set to α ∈ [0.9, 0.9999]") but is not cited where it appears. | Fixed: citation added to the decay range. |
| 6 | nit | "about 100 for α = 0.99 and 1,000 for α = 0.999" | These are hand-derived from α/(1 − α) (exactly 99 and 999). They are not printed by the Minimal code and are not one of CLAUDE.md's exemptions. | Fixed: the arithmetic is written out, 0.99/0.01 = 99 and 0.999/0.001 = 999. |

Sources opened: morales-brotons-2024: arXiv PDF (abstract benefits, less learning-rate decay, the decay range [0.9, 0.9999], the decay warm-up min(α, (t+1)/(t+10)), BN-statistics handling, EMA-teacher methods named, early-training behaviour); izmailov-2018-swa: arXiv abstract (equal averaging along the SGD trajectory, much flatter solutions than SGD, almost no overhead).

Checks run: Python block with `python3 -I` (both output lines match; the worked-example numbers 0.522, 0.096, 0.428, 0.563, 1.463 and 34.364 match). `emaRun()` from src/lib/variants.ts with npx tsx: the rendered fig-note values (0.60, 0.17, 0.43) come from that run, and the caption (20-dim quadratic, constant learning rate, two decays, log scale) matches EmaWeights.astro. Equation and the weight (1 − α)αᵏ with mean age α/(1 − α) are correct. Notation: θ_ema, α_ema and θ registered. Check-yourself 1 is correct (0.999¹⁰⁰⁰ ≈ 0.368). No quotation of 15 or more words.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
