---
page: fine-grained-shared-experts
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | nit | "Shared expert isolation sets aside a few experts that every token always uses" | The page says segmentation keeps compute fixed but is silent on shared experts. In DeepSeekMoE the number of activated routed experts is cut by K_s, so compute stays constant there too. This matters for reading the "2B matches GShard 2.9B" comparison as a fixed-compute result. | Fixed: shared experts come with that many fewer routed experts, so compute stays the same. |
| 2 | nit | "one 1,024 × 4,096 expert and four 1,024 × 1,024 pieces" | A single 1,024 × 4,096 matrix holds 4,194,304 weights. The 8,388,608 counts the expert's two matrices (up and down), as the code says. | Fixed: "an expert with two 1,024 × 4,096 matrices and four pieces with two 1,024 × 1,024 matrices each". |
| 3 | nit | frontmatter `requires: [mixture-of-experts, load-balancing-loss]` | load-balancing-loss is not needed to follow the page: balancing appears only in one bullet, which links aux-loss-free-balancing. The page does use TopK and the router weights g_e(x) from moe-routing. | Fixed: requires is now mixture-of-experts and moe-routing. |

Sources opened: dai-2024-deepseekmoe: arXiv PDF. I checked: the 16-expert example (120 → 4,426,165,368 combinations); segmentation by cutting each FFN's hidden width to 1/m and activating mK, with parameters and compute constant; K_s shared experts always active, with the routed count cut by K_s to hold compute; the output equation with residual u; 2B ≈ GShard 2.9B (1.5× expert parameters and computation); 16B ≈ LLaMA2 7B at about 40% of computations (39.6%); knowledge hybridity and redundancy; expert- and device-level balance losses. deepseek-2024-v3: arXiv PDF. I checked: each MoE layer has 1 shared and 256 routed experts, intermediate width 2,048, 8 active, at most 4 nodes per token; the first three layers are dense; bias-based balancing. lepikhin-2020-gshard: arXiv PDF (first 100k characters), for the GShard baseline's gating.

Checks run: The Python block (`python3 -I`): output matches the comments exactly, and the worked-example numbers (120; 35,960; 4,426,165,368; about 9.3 × 10¹⁹; 8,388,608) come from it. ExpertCombos in dist: 120, 35,960, 4.4 × 10^9, 9.3 × 10^19, and 256 choose 8 = 4.1 × 10^14 (matches comb in the code). The caption and fig-note match the code. Check-yourself C(16,4) = 1,820 and 28 are correct. Notation: n_sh/m_fg and g_e(x)/E_e(·) match notation.yaml. No quotation of 15 or more words.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
