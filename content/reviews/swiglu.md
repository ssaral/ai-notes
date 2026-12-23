---
page: swiglu
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "so its block has 176,160,768 weights, a third more" | 176,160,768 / 134,217,728 = 1.3125, i.e. 31% more, not a third (computed). Small, but the page otherwise quotes exact computed numbers. | Now "about 31% more"; the code prints the 1.3125 ratio. |
| 2 | nit | "after 65,536 steps (if barely, for plain GLU against GELU)" | At 65,536 steps Table 1 gives GLU 1.982 (sd 0.006) vs GELU 1.983 (sd 0.005), means of four runs: a 0.001 gap well inside run-to-run spread, so "reached a lower held-out loss" is not a meaningful win there. Likewise the 524,288-step column (the figure) is single runs without error bars, so GEGLU vs SwiGLU (0.003 apart) is not a ranking. "if barely" partly covers this. | Now notes GLU and GELU are within run-to-run noise at 65,536 steps and that the 524,288-step figures are single runs; the caption says GEGLU and SwiGLU are 0.003 apart in single runs. |
| 3 | nit | `W1, W3 = rng.normal(size=(d, d_ff))` | The code uses row vectors (X @ W1, W1 of shape d × d_ff), while the equation states W₁, W₃ ∈ ℝ^{d_ff × d} acting on column vectors. Both are right, but the shapes are transposed between the two without comment. | Code comment notes the row-vector form (W1 here is W₁ᵀ). |
| 4 | nit | "was adopted by Llama (Touvron et al., 2023)" | Touvron et al. say they took SwiGLU and the 2/3·4d width from PaLM; Llama was not the first adopter. Not false as written. | Now "used in PaLM and then adopted by Llama (Touvron et al., who took it from PaLM)". |

Sources opened: shazeer-2020-glu: PDF (Table 1 both columns with standard deviations, d_model 768 / d_ff 3,072 vs 2,048, FFN_GLU/Bilinear/GEGLU/SwiGLU definitions with Swish_1, T5-base on C4 span filling, "divine benevolence" conclusion); touvron-2023-llama: PDF Section 2.2 (SwiGLU replacing ReLU, hidden size 2/3·4d, credited to PaLM); dubey-2024-llama3: PDF Table 3 (8B: 32 layers, d 4,096, FFN 14,336, SwiGLU).

Checks run: Python block with `python3 -I` from /tmp: all outputs match comments ((4, 16); 134217728 134221824 10923; 0.0031; 176160768 3.5; 2731). GluVariants.astro: all eight values equal Shazeer's Table 1, 524,288-step column; colours (gated vs plain) and legend widths (2,048 / 3,072) correct; all points lie inside the 1.62–1.69 axis. Checked 2·768·3,072 = 3·768·2,048 (exact parameter match). Equation terms against notation.yaml (GELU(·)/SiLU(·), d_ff): consistent; matrix shapes consistent with the column-vector form. No quotation of 15+ words found.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
