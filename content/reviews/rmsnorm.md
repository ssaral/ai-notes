---
page: rmsnorm
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | error | "T5 had already used a simplified layer norm" | The cited sources' dates contradict "already". RMSNorm's arXiv v1 is 16 Oct 2019 and T5's (1910.10683) v1 is 23 Oct 2019, a week later. The page itself dates T5 to 2020. | Now "T5, released a week later, used a similar simplification". |
| 2 | misleading | "cutting running time by 7% to 64% depending on the model" (repeated in training bullets) | The 64% comes from pRMSNorm, the partial variant, on the order-embedding model (Table 8: 63.9%). Full RMSNorm, the method the page defines, ranges from 6.9% (Transformer, Table 4) to 40.8% (order-embedding). The one Transformer measured gained 6.9% with RMSNorm, and the larger gains were on RNN and other models. These are whole-training-step times. A reader of a transformer page would take 7–64% as RMSNorm's speedup on transformers. | Now 7% to 41% for full RMSNorm (64% only with the partial variant), 6.9% on their one transformer, checked in the paper's tables; source note updated. |
| 3 | imprecise | "normalization is limited by memory traffic, and one fewer reduction" | The bullet puts this explanation beside Zhang and Sennrich's measurement, but it is not theirs. They credit the gain to simpler computation, and they expect it to be orthogonal to GPU kernel fusion and low precision. The memory-bound argument may be right for fused modern kernels, but it is unsourced. | The memory explanation was removed; the bullet gives Zhang and Sennrich's own attribution (simpler computation) and labels the remaining remark as this site's reading. |
| 4 | imprecise | "no mean is subtracted and no shift is added" / "no bias vector" | Zhang and Sennrich's Eq. 4 has no bias, but their full layer form (Eq. 5) is f((Wx/RMS(a)) ⊙ g + b) and keeps the bias b, with its gradient in Eq. 8. Dropping the shift is the T5/Llama practice, not part of the RMSNorm paper. So "the saving is … no bias vector" and "d parameters per norm instead of 2d" describe common implementations rather than the paper's method. | Now: as used in T5 and Llama it drops the shift, though the paper's general form keeps a bias; the d-parameter bullet says "as T5 and Llama use it". |
| 5 | nit | "RMS(x) = √(1/d Σ x_j² + ε)" | Folding ε into RMS(x) makes the symbol differ from its notation.yaml meaning ("the square root of their mean square") and from Zhang's definition, which has no ε. The worked example's 3.09 is the plain RMS. | The equation now keeps RMS(x) without ε and divides by √(RMS(x)² + ε). |
| 6 | nit | "older code writes the three lines above" | The rms_norm function above is two lines. | Now "the two lines above". |

Sources opened: zhang-2019-rmsnorm: arXiv PDF; checked the abstract claim, the per-model speedup tables (Tables 2, 3, 4, 6, 8, 10), Eq. 4–5 (RMSNorm and the bias b), the invariance table (Table 1), the re-scaling hypothesis, pRMSNorm, the stated source of the speedup, and the v1 date (16 Oct 2019). raffel-2020-t5: arXiv abs v1; v1 date 23 Oct 2019. The abstract page does not contain the layer-norm text, so the "rescales only, no additive bias" wording rests on the sources.yaml note and was not re-read. touvron-2023-llama: arXiv PDF section 2.2; checked that the input of each transformer sub-layer is normalized and that RMSNorm is credited to Zhang and Sennrich.

Checks run: ran the Python block with python3 -I from /tmp. Output was 3.09 / [1.03 0.68 1.29 0.84 1.13 0.58 0.94 1.26] / LN values / True / True / [1. 1. 1. 1.] [0. 0. 0. 0.], which matches every comment and the worked example (range 0.58–1.29). Ran src/lib/transformer.ts layerNorm and rmsNorm with npx tsx on the NormCompare input. The fig-note values are input 3.00 and 3.09, LayerNorm 0.00 and 1.00, RMSNorm 0.97 and 1.00. All RMSNorm outputs are positive and LayerNorm's lie on both sides of zero (min −1.60, inside the drawn −2 tick), which matches the caption. Checked the RMS(·) term against notation.yaml.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
