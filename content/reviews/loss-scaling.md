---
page: loss-scaling
kind: concept
reviewed: 2026-12-23
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "especially in early layers and late in training" | No source supports this. Micikevicius et al.'s Fig. 3 pools the activation gradients of all layers, and Fig. 2b samples over training; neither breaks the values down by layer or by stage of training. | Qualifier dropped; now cites Micikevicius et al.'s finding that about 5% of weight-gradient values fell below FP16's range in one model. |
| 2 | imprecise | "most large-scale training moved from FP16 with loss scaling" | The cited source does not support "most". Kalamkar et al. describe BF16 as used "mainly within the Google ecosystem" and only predict industry adoption. The linked, reviewed mixed-precision page avoids "most": it says BF16 "is now widely used for large-model training" and cites Llama 3 (Dubey et al., 2024). | Now "BF16 without loss scaling is now widely used for large-model training, as in Llama 3" (dubey-2024-llama3 added). |
| 3 | imprecise | "the division by the scale and the update itself lose nothing" | Dividing by a power of 2 in FP32 is exact, but the FP32 update still rounds, with relative error up to 2^-24. Micikevicius et al. keep an FP32 master copy to avoid FP16's specific failure: updates more than about 2^11 times smaller than the weight vanish, and so do updates below FP16's range. Also, with torch.autocast and GradScaler the parameters are already FP32; there is no separate master copy. | Now "the unscaling is exact and the update keeps changes far smaller than FP16 could". |
| 4 | nit | "anything smaller rounds to zero" | Under round-to-nearest, only magnitudes below 2^-25 ≈ 3 × 10⁻⁸ round to zero; values between 3 × 10⁻⁸ and 6 × 10⁻⁸ round up to 2^-24. The page's own ruler analogy ("under half a millimetre") and the widget's red zone (from 2^-25) use the correct threshold. Micikevicius makes the same simplification, hence nit. | Now "anything below about half of that rounds to zero, and values near it keep few digits". |
| 5 | nit | "the true gradient, recovered before the optimizer step" | What is recovered is the gradient as computed in reduced precision, which already carries rounding; "true" overstates it. | Now "the unscaled gradient" (term meaning and read line). |
| 6 | nit | "Any other factor would add a rounding error to every gradient" | "Every" overstates it: many products by a non-power-of-2 factor happen to be exact. "In range" should mean the normal range: scaling into FP16's subnormals drops mantissa bits even for a power of 2. | Now "generally add a rounding error" and "in the normal range". |
| 7 | nit | "Gradients spread around 10⁻⁶ over about ten orders" | The worked example states the distribution as if it described real gradients; it is an illustrative log-normal (the widget says so). The figure (8 skips, scale settling near 2^11–2^12) and the code (10 skips, final scale 2^10) are separate random draws with different numbers, which a reader may take for a contradiction. | Worked example now says "Illustrative"; the caption notes the code is a separate random draw. |

Sources opened: micikevicius-2018: arXiv PDF Secs. 3.1–3.2, Figs. 2b and 3 (values below 2^-24 become zero; SSD activation-gradient histogram pools all layers; constant scales 8 to 32K; dynamic scaling only as future work; unscale before clipping; FP32 master copy for the 2^11 weight/update ratio); pytorch-gradscaler: grad_scaler.py on GitHub (init_scale 2.0**16, growth_factor 2.0, backoff_factor 0.5, growth_interval 2000, device "cuda"; step skipped on inf/NaN; "first few iterations" skipped while calibrating; unscale_ for clipping); kalamkar-2019: arXiv abstract and PDF (Table 1: 1, 8, 7 bits; "need for loss scaling can be avoided"; describes BF16 as used "mainly within the Google ecosystem" and only predicts industry adoption).

Checks run: Python block with python3 -I (15.4% / 0.4% / 0.0% / 0.84% overflow; 10 skipped, final scale 1024: all match the comments and text); LossScaleTrace recomputed via npx tsx with gaussian(21) (8 skips at steps 28–7714, scale stays within 2^11–2^16, inside yDomain [8, 17], matching "8 of 10,000"); LossScale widget via systems.ts lossScaleOutcome (scale 1: 15.5% zero; 2^8: 0.45%; 2^16: 0/0; 2^24: 0.85% overflow; tryThis hint holds); FP16/BF16 limits (2^-24 = 5.96e-8; BF16 smallest normal 2^-126 = 1.18e-38); linked mixed-precision page (reviewed) for consistency.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
