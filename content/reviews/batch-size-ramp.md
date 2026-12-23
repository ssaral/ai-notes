---
page: batch-size-ramp
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | error | `{ tex: '\\xi', symbol: 'ξᵢ', meaning: "the noise in this batch's estimate..." }` | The gradient noise is mapped to registry symbol ξᵢ, which notation.yaml defines as "the Bradley–Terry score of item i" (and CLAUDE.md rule 5 reserves ξᵢ for Bradley–Terry scores). The build passes only because the symbol string exists. | The equation now uses the registered g_B: θ ← θ − η g_B with E[g_B] = ∇L and Cov(g_B) = Σ/B; ξ is gone. |
| 2 | imprecise | "Once the critical batch size has grown, doubling the batch nearly halves" | Doubling nearly halves the steps only while the batch stays well below the critical batch size; McCandlish et al. show the gain shrinks as B approaches B_noise and nearly vanishes above it. As written, it reads as true for any doubling late in training. | Now "doubling a batch that is still well below it nearly halves the steps". |
| 3 | nit | "in 17,500 steps, 42% fewer" | 42% (1 − 17,500/30,000) is not printed by the Minimal code. | The code now prints "42% fewer steps". |
| 4 | nit | "\operatorname{Var}(\td{\xi}) = \frac{\te{\Sigma}}{\tf{B}}" | ξ is a vector and Σ a covariance matrix, so this is a covariance, not a variance; it also assumes examples drawn independently. | Now Cov(·) and "covariance", with examples drawn independently stated. |

Sources opened: brown-2020-gpt3: PDF Appendix B (batch ramped linearly from 32k tokens to full size over the first 4-12B tokens, by model size); chowdhery-2022: PDF (540B: 512 sequences to step 50k, 1,024 to 115k, 2,048 to 255k; sequence length 2,048; 780B tokens; reasons: small batches more sample-efficient early, larger ones better gradient estimates later and better TPU efficiency); dubey-2024-llama3: PDF Sec. 3.4.1 (4M tokens at seq. 4,096, doubled after 252M tokens, to 16M after 2.87T; smaller start "to improve training stability", increase "to improve efficiency"; 15.6T tokens); smith-2018-increase-batch: arXiv abstract (same learning curve, same epochs, fewer updates; SGD, momentum, Nesterov, Adam); mccandlish-2018: PDF (noise scale grows as loss falls; below B_noise larger batches give near-linear gains, above it almost none; adaptive batch proposed in App. D.2).

Checks run: Python block with `python3 -I` from /tmp: output (0.012, 30000), (0.0126, 17500), (0.0502, 30000) matches the comments and the prose; checked that the two schedules give the same η/B in each phase (0.05, 0.025, 0.0125). BatchRampSchedules: recomputed PaLM token counts (52.4B, 188.7B, 775.9B, consistent with PaLM's 780B) and the rendered fig-note in dist; caption matches both sources. Equation symbols against notation.yaml.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
