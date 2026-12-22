---
page: pretraining-run-anatomy
kind: concept
reviewed: 2026-12-22
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | error | "39 tokens per parameter, about twice the compute-optimal ratio" | The cited Llama 3 paper (Section 3.2.1) extrapolates its own scaling law to 3.8e25 FLOPs and gets a 402B-parameter model on 16.55T tokens, about 41 tokens per parameter. By the source's own analysis, 405B on 15.6T sits at its compute-optimal point. "Twice" holds only against Chinchilla's roughly 20 (Hoffmann et al., Table 3: 20–22), which the page does not name. A reader will conclude that the 405B model was overtrained for inference, which the source contradicts. | Now: about twice Chinchilla's 20, but close to the optimum of Llama 3's own law (402B on 16.55T). |
| 2 | imprecise | "about 1.15 million optimizer steps" | The figure is derived, not reported. It assumes the 16M-token batch was kept through the long-context (~800B tokens) and annealing stages, which the paper does not state. The same paragraph then cites a cosine "over 1.2 million steps" without saying why the two differ. The code comment flags this, but the prose presents 1.15M as fact. | Now "if the 16M batch is kept to the end (the paper's cosine schedule is set for 1.2 million)". |
| 3 | imprecise | "The smaller early batches spent more steps where they were most useful." | The paper gives a different reason: it uses "a lower batch size early in training to improve training stability". The answer states a critical-batch-size rationale as if it were Llama 3's own. Also, 975,000 and "about 180,000" are not computed in any code block (CLAUDE.md: every quoted number is computed by code). The arithmetic is right (179,406). | Answer gives Llama 3's stated reason (stability) and the noise-scale argument as a second one; 975,000 and 179,406 computed in the code. |
| 4 | imprecise | "Llama 3 annealed over its final 40 million tokens" | The paper does say "the final 40M tokens". But with the 16M-token batch given on this same page, that is about 2.5 optimizer steps (0.0003% of 15.6T), which sits oddly with "averaged checkpoints from that phase". The same paper's data-quality anneals on the 8B model used 40B tokens. Readers who multiply the page's own numbers will be confused. | The 40M figure is marked as reported, with a note that at 16M per batch it is only a few steps. |
| 5 | nit | RunTimeline (no "not to scale" in caption) | The component's comment says "not to scale", but the caption does not. The long-context stage is drawn at 86/520 = 17% of the bar, against 800B/15.6T = 5% of tokens. Annealing is drawn at 16%, against 40M/15.6T ≈ 0.0003%. | Caption adds "Not to scale". |
| 6 | nit | "Batch size: below the critical batch size, often ramped up" | The linked critical-batch-size page treats B_crit as the balance point between steps and examples, where both are twice their minimum. Large runs aim at or near it, not strictly below it. | Now "at or near the critical batch size". |

Sources opened: dubey-2024-llama3: PDF, Sections 1, 3.1.3, 3.2.1, 3.4.1–3.4.3 (405B, 15.6T tokens, 3.8e25 FLOPs, AdamW 8e-5, 8,000 warmup steps, cosine to 8e-7 over 1,200,000 steps, batch 4M/8M/16M at 252M and 2.87T tokens, reason for the small early batch, six-stage 8K→128K over ~800B tokens, annealing over the final 40M tokens with checkpoint averaging, the scaling-law optimum for 3.8e25 FLOPs); hoffmann-2022: PDF (no explicit tokens-per-parameter ratio; Table 3 implies about 20–22); chowdhery-2022: PDF Section 5 (cited only in frontmatter); olmo-2024: abstract (Dolmino Mix 1124, late-stage curriculum = specialized data in the annealing phase)

Checks run: Python block with python3 -I from /tmp (1,154,406 steps; 3.8e+25 FLOPs; warmup 0.7%; 39 tokens per parameter: all match comments and text); Check-yourself arithmetic recomputed (15.6e12/16e6 = 975,000; 1,154,406 − 975,000 = 179,406); RunTimeline.astro labels checked against the paper (all match), its stage widths measured against the token shares; equation terms checked against notation.yaml (C, N, D, S, B all registered)

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
