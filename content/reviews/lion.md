---
page: lion
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "the update has the same size in every direction" | A sign vector has the same magnitude in every *coordinate*, not in every direction. Its component along a general direction varies. Muon is the method on this site whose update has equal size in every (singular) direction, so the wording blurs the two pages' contrast. | Fixed: "the same magnitude in every coordinate". |
| 2 | nit | Minimal code and figure labels "AdamW" | Neither the code nor `lionVsAdam` applies weight decay (λ = 0 for both optimizers), so the baseline is plain Adam. | Fixed: the worked example says weight decay is off, so AdamW is plain Adam here. |
| 3 | nit | "where the gradient's sign is noisier" | Chen et al. report smaller gains with small batches (below 64) and with strong augmentation, but they do not give noisier signs as the reason for the augmentation case. | Fixed: Chen et al. cited for the facts; the noisy-sign mechanism applied to small batches only. |

Sources opened: chen-2023-lion: arXiv PDF (abstract, Algorithm 2 and defaults, learning-rate and weight-decay guidance, batch-size ablation and limitations, memory, name); loshchilov-hutter-2019: not opened (cited only for AdamW itself; no specific claim depends on it).

Checks run: Python block with `python3 -I` (all three output lines match; the worked-example numbers 0.23, 1.00, 10.90, 0.62, 0.69 match, and "about four times" fits 1.00/0.23 = 4.3). `lionVsAdam()` from src/lib/variants.ts with npx tsx: Lion's update RMS is exactly 1 at every step (minimum 1), AdamW's tail RMS is 0.22, and the learning rates are 0.05 and 0.01 (ratio 5, as the caption says). The rendered fig-note (0.22, 1.00, 4.6x, 0.46 and 0.55) matches. The equation matches Chen et al.'s Algorithm 2 symbol by symbol (c = β₁m + (1−β₁)g; θ ← θ − η(sign(c) + λθ); m ← β₂m + (1−β₂)g; defaults 0.9 and 0.99). Notation: η, g, λ (weight decay) and θ registered; β₁, β₂ registered as Adam's betas, and the page notes the different use. Check-yourself answers are correct (7×10⁹ × 4 B = 28 GB; both parameters move by η). No quotation of 15 or more words. All sourced numbers (up to 2%, up to 5x, 3-10x, batch < 64) match the paper.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
