---
page: floating-point
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | error | "float16's smallest normal number is about 6×10⁻⁵, so small gradients vanish" | Wrong threshold. Below the smallest normal, float16 still has subnormals down to 2^−24 ≈ 6×10⁻⁸; Micikevicius et al. (Section 3.1) say values below 2^−24 become zero, and the page's own worked example has 10⁻⁸ (not 10⁻⁵) underflowing. Gradients between 6×10⁻⁸ and 6×10⁻⁵ survive with reduced precision. | The answer now gives both thresholds: smallest normal about 6×10⁻⁵, smallest subnormal about 6×10⁻⁸, below which gradients become exactly 0. |
| 2 | misleading | "so it reaches only 65,504 and needs loss scaling" | The cited source says many networks did not need it (Micikevicius Section 3.2: ILSVRC CNNs and DCGAN trained without loss scaling; SSD and bigLSTM diverged without it). The Check-yourself's "often does" is the fair wording. | Now "many networks need loss scaling ..., though Micikevicius et al. (2018) trained some without it". |
| 3 | imprecise | "Eight-bit formats need per-block scaling to fit values into" | Overstated: FP8 training also works with one scale per tensor (Micikevicius et al., 2022, as the site's fp8-training page says: "whole tensors, or, more robustly, each small block separately"). No source on this page supports the claim. | Now "scaling, per tensor or per small block". |
| 4 | nit | "over each format's normal range" (figure caption) | The plot is clipped to 2^−40…2^40, so float32's and bfloat16's normal ranges (2^−126…2^128) are mostly off the chart. | Caption now "within 2⁻⁴⁰ to 2⁴⁰". |
| 5 | nit | "π truncated to bfloat16 is 3.140625" | Real conversions round to nearest even (Kalamkar uses round-to-nearest-even; truncation was slightly worse). Truncation happens to give the same value for π, which the page does not say. | Added "(rounding to nearest gives the same value here)". |
| 6 | nit | sources: [..., goodfellow-2016] | goodfellow-2016 is listed but no sentence on the page relies on it. | goodfellow-2016 removed from this page's sources. |

Sources opened: goldberg-1991: Oracle HTML (first ~100k of 300k characters); checked machine epsilon ε = (β/2)β^−p bounds the relative error of round-to-nearest (= 2^−p for β = 2, matching the Eq), Table D-1 single precision p = 24, 8-bit exponent, e_max 127, e_min −126; text "1 bit for the sign, 8 bits for the exponent, and 23 bits for the significand" with a hidden bit; catastrophic cancellation when operands carry rounding error; 0.1 has no finite binary representation; an example where order of operations changes a sum. micikevicius-2018: arXiv PDF; checked FP16 has 10 mantissa bits, exponent range [−14, 15], maximum 65,504, values below 2^−24 become zero (Section 3.1); FP32 master weights; FP32 accumulation and FP32 arithmetic for reductions (batch-norm statistics, softmax); "many networks did not require a scaling factor" (Section 3.2; ILSVRC CNNs and DCGAN trained without loss scaling, SSD diverged without it). kalamkar-2019: arXiv PDF; checked BF16 has 8 exponent bits and 7 stored mantissa bits (text says 8, counting the implicit bit), FP32's range, matches FP32 in the same iterations with no hyper-parameter changes, without loss scaling; uses round-to-nearest-even in emulation (truncation slightly worse). goodfellow-2016: chapter 4 opened (overflow/underflow); no claim on this page cites it.

Checks run: Python block with `python3 -I` from /tmp: all seven output lines match the comments and the worked example (1.192e-07 / 5.960e-08, 9.766e-04 / 4.883e-04, 65504, 6.104e-05, 0.30000000000000004, 2049 → 2048, inf and 0.0, 1e+08 vs 1.00001e+08, π → 3.140625). FloatSpacing.astro: read the code; gaps 2^(e − (p − 1)) with p = 24/8/11 give the 2^16 = 65,536 ratio in the caption; dist fig note shows 6.0e-8, 3.9e-3, 4.9e-4 (= 2^−24, 2^−8, 2^−11). π: float32 bits 0x40490FDB; the dropped half 0x0FDB < 0x8000, so round-to-nearest also gives 3.140625. Eq terms: both point at "ε_mach, p_sig", meaning fits. No quotation of 15+ words found (the Goldberg layout sentence is paraphrased, not quoted).

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
