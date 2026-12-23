---
page: lr-batch-scaling
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | error | "1-\tc{\beta'} = (1-\tc{\beta})\,\frac{\tb{B'}}{\tb{B}}" | Adam's decay rates are written as bare β and β′. CLAUDE.md rule 5 and notation.yaml say Adam's betas are always subscripted and bare β is the KL or preference strength; the term is mapped to symbol "β₁, β₂" while the rendered equation shows bare β. | The Adam rule now reads 1 − β′ᵢ = (1 − βᵢ)·B′/B with the term i = 1, 2, and the read line names β₁ and β₂. |
| 2 | imprecise | "SGD on a noisy quadratic model (after Zhang et al., 2019)" (figure) vs Worked example | The figure and the Minimal code use two different noisy quadratics with the same 65,536-example budget: the figure uses toys.ts (100 curvatures 1/i, noise variance 1·H), the code 50 log-spaced curvatures with noise 0.5. So batch 4's best rate is 0.014 in the figure's note but 0.020 in the code, and the largest batch's best loss is 4.1x the small batch's in the figure but 2.25x in the code. The page does not say these are different models; a reader comparing them sees inconsistent numbers. | The caption now says the figure's toy has different curvatures and noise from the Minimal code's, so its best learning rates differ. |
| 3 | nit | "double 1 − β₂ from 0.05 to 0.1, so β₂ = 0.9; likewise for β₁" | The page says Malladi's rule "also adjusts ε", but the check-yourself answer, asked for "what the square-root rule suggests", leaves ε out, so it is incomplete. | The answer now says ε is adjusted too, as Malladi et al.'s Definition 5.2 specifies (the exact ε formula could not be read reliably from the PDF text, so it is not restated). |
| 4 | nit | "the best loss is also more than twice that of the small batches" | The ratio (0.0173/0.0077 = 2.25) is not printed by the code. It is easily checked from the printed losses. | The code now prints the ratio, 2.24, and the prose quotes it. |

Sources opened: goyal-2017: PDF (linear rule; reference 0.1 at batch 256; k-step argument under a "strong assumption"; warmup to kη over 5 epochs; no accuracy loss up to 8,192, degrading beyond ~8k); krizhevsky-2014-weird-trick: PDF (theory suggests √k; multiplying by k worked best; cannot explain the gap); malladi-2022-sde-scaling: arXiv abstract and PDF (Defs. 5.1/5.2: η′ = √κ η, 1 − β′ = κ(1 − β) for β₁ and β₂, ε also rescaled, derived from SDE approximations; the exact ε formula was garbled in the text extraction, so I could not confirm its form); shallue-2018: PDF Sec. 4.7 (optimal rate rose with batch but "did not always follow" linear or square-root rules; in some cases it decreased at larger batches); mccandlish-2018: PDF (optimal rate linear at small batch, levels off near B_noise, curvature-limited above); zhang-2019-nqm: arXiv abstract and PDF (NQM with C = H and noise covariance C/B).

Checks run: Python block with `python3 -I` from /tmp: all 11 printed lines match the comments and the prose (4.01, 3.94, 3.79, 3.13, 1.84; best loss 0.0173 vs 0.0077). LrBatchCurves against `nqmLoss` in src/lib/toys.ts via `npx tsx -e`: best rates 0.0143 / 0.226 / 1.80 and losses 0.0055 / 0.0057 / 0.0224 match the rendered fig-note; batch-80 comparison 14.8% (also with integer 819 steps). Check-yourself: 0.1 × 8 = 0.8; √2 ≈ 1.41, 1 − 0.95 doubled gives β₂ = 0.9; both correct.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
