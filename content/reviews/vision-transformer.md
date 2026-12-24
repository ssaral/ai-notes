---
page: vision-transformer
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "z_0 = \big[\,x_{\text{class}};\ x^{1}_{p} \ta{W};" | Notation (CLAUDE.md rule 5): z is registered as "a weighted sum before any nonlinearity; at the output, the logit", but here z₀ is the transformer's input sequence. The same equation also uses W (patch embedding) next to W_img (image width), two different meanings of "W" side by side. | Fixed: the left-hand side is written "input" in words, and the patch embedding is W_patch, now registered. |
| 2 | nit | "Trained on ImageNet alone it landed a few points below" | The paper qualifies this: "without strong regularization". The page adds that qualifier only later ("Needs data or regularization"). | Fixed: "without strong regularization" added. |
| 3 | nit | "CLIP's best image encoder is a ViT-L/14" | CLIP's best model is ViT-L/14 at 336 px (fine-tuned at the higher resolution). The CLIP page itself says "at 336 pixels". | Fixed: "a ViT-L/14 at 336 pixels". |

Sources opened: dosovitskiy-2021-vit: arXiv PDF. Checked Eq. 1 (z₀ = [x_class; x_p¹E; …; x_pᴺE] + E_pos, E ∈ R^{(P²·C)×D}, E_pos ∈ R^{(N+1)×D}), N = HW/P², the "much less image-specific inductive bias" statement, "a few percentage points below ResNets of comparable size" on ImageNet without strong regularization, 88.55% for ViT-H/14 pretrained on JFT-300M at substantially less pretraining compute (2.5k vs 9.9k/12.3k TPUv3-core-days), learned 1-D position embeddings, and some heads attending globally already in the lowest layers. radford-2021-clip: arXiv PDF. Checked that the best CLIP image encoder is ViT-L/14@336px.

Checks run: Python block with `python3 -I`. Outputs match the comments and the worked example ((196, 768), (197, 768), 256 patches and 65,536 pairs at patch 14). PatchTokens.astro against `patchCount(224, 224, p)` = 49/196/256/784. Rendered bars and fig-note ("196 to 784", "by 16") match. Check-yourself 1: (384/16)² + 1 = 577, correct. The patch-extraction reshape in the code is correct.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
