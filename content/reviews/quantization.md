---
page: quantization
kind: concept
reviewed: 2026-12-23
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | misleading | "zero-point useful for activations after a ReLU, but rarely used" | The premise "rarely used for weights" is contradicted by this page's own cited source. GPTQ's main results use "standard uniform per-row asymmetric quantization on the min-max grid", which is a zero-point quantizer for weights. With small groups at 4 bits, a group's min and max are seldom symmetric, so a zero-point puts the 16th level to use and fits the range tighter. The answer's reasoning ("Weights are roughly symmetric") holds for whole tensors, not for groups of 128. | The zero-point question recast: asymmetric ranges are used, e.g. by GPTQ, and help when values are lopsided. |
| 2 | imprecise | "From reading a quarter of the bytes." | A quarter of the weight bytes only. Group scales (and zero-points) add overhead, for example about 0.125 to 0.25 bits per weight at group size 128 with 16-bit scales. The speedup also holds only while decode is memory-bound, at small batch. At large batch, weight-only quantization gains little or loses to dequantization work, as the weight-only-quantization page itself says about prefill. | Now "about a quarter of the weight bytes". |
| 3 | imprecise | "Pope et al. (2022) used int8 weights to reach 29 ms" | The abstract qualifies the figure as a "low-batch-size latency" on TPU v4 slices, with a 2048-token context. Without that, the number reads as general throughput. | Pope et al.'s 29 ms now at low batch size on TPU v4. |
| 4 | nit | "Most methods quantize a finished model using a little calibration data" | Round-to-nearest and LLM.int8() (dynamic, vector-wise) need no calibration data. GPTQ and AWQ do. | Now "Some methods (GPTQ, AWQ) quantize a finished model using a little calibration data". |
| 5 | nit | "-2^{n_bits-1}, 2^{n_bits-1} - 1" (clamp range in the equation) | The equation allows 2^n_bits integers (16 at 4 bits). The absmax rule, the code (clip to ±qmax) and the Deeper ("only 15 levels for symmetric quantization") use 2^n_bits − 1, because absmax never reaches −2^(n−1). This is not wrong, but a reader comparing them will see 16 against 15. Separately, notation.yaml defines w as "weights of a linear model", shape [d], while the page uses w for one weight of any layer. | The absmax equation now uses the symmetric 2^n−1 levels (−(2^{n−1}−1) to 2^{n−1}−1). |
| 6 | nit | "Weights in 8 bits halve memory and memory traffic" | This holds for weight memory and weight traffic, not total memory (the KV cache and activations are unchanged) and not counting scale overhead. | Now "halve the weights' memory and traffic". |

Sources opened: dettmers-2022-int8: arXiv abstract checked (more than 99.9% of values in 8-bit, outlier dimensions in 16-bit, no degradation up to 175B); frantar-2023-gptq: PDF checked (quantization grid, RTN tables, method); lin-2024-awq: PDF checked (method, group size 128, RTN vs AWQ tables); pope-2022: arXiv abstract checked (29 ms per token, int8 weights, PaLM 540B, low batch size; the abstract does not give the chip count).

Checks run: Python block with `python3 -I` from /tmp: prints 0.0094 0.1671 0.1223 / 0.9987 0.2164, matching the comments and the worked example (0.9%, 16.7%, 12.2%, 99.9%, 21.6%). QuantErrorBits figure: reproduced `quantError` from src/lib/inference.ts at 2 to 8 bits. At 4 bits: per-tensor with outlier 0.9987, g128 with outlier 0.2164, g128 without outlier 0.1223. Further checks: 99.95% of the non-outlier weights round to zero under the per-tensor 4-bit scale ("nearly every other weight rounds to zero": correct); in the g128 case the outlier's own group has 100% error and the other groups 12.3% ("confines the damage": correct); bellWeights std is 0.0200, so the 1.0 outlier is 50 standard deviations. The page's `bellWeights` and the Python generator give the same numbers. Equation checked against notation.yaml (w, s_q, z_q, n_bytes/n_bits): consistent; see nit 5.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
