---
page: clip
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "CLIP matched the original ResNet-50's ImageNet accuracy, 76.2%" | The sentence reads as if 76.2% were ResNet-50's accuracy. In the paper, 76.2% is CLIP's own zero-shot ImageNet accuracy, for its best model (ViT-L/14@336px). The abstract says only that it matches the original ResNet-50. | Fixed: "CLIP's best model reached 76.2% zero-shot accuracy on ImageNet, matching the original ResNet-50". |
| 2 | imprecise | "Big batches matter. Each pair's negatives are the other pairs" | Presented as a CLIP finding ("Chen et al. ... found the same"), but CLIP reports no batch-size ablation; it only states that it used 32,768. The evidence cited is SimCLR's, which is image-only. | Fixed: CLIP used batches of 32,768; the evidence that larger batches help is attributed to SimCLR, with a note that CLIP reports no batch-size comparison. |
| 3 | imprecise | "s_{ij} = \td{\operatorname{sim}}\big(\ta{f_{\text{img}}}(x_i),\, \ta{f_{\text{txt}}}(t_j)\big)" | Notation (CLAUDE.md rule 5): s is registered as AdaGrad's running sum and t as the step counter (or position index), but here s_ij is a similarity score and t_j a caption. The Minimal code also uses t for captions. | Fixed: the score is written sim_ij and captions cap_j; the Minimal code uses cap for captions. |

Sources opened: radford-2021-clip: arXiv PDF, first 100K characters. Checked 400M pairs, the abstract's ResNet-50 claim, that 76.2% is CLIP's own zero-shot ImageNet accuracy (ViT-L/14@336px), temperature starting at 0.07 and clipped at 100, batch 32,768, "A photo of a {label}." +1.3%, contrastive 4× over bag-of-words and bag-of-words 3× over a transformer captioner, 5 ResNets + 3 ViTs with the best ViT-L/14@336px, the hypernetwork sentence, the symmetric cross-entropy, and the absence of any batch-size ablation. chen-2020-simclr: arXiv abstract; checked "contrastive learning benefits from larger batch sizes and more training steps compared to supervised learning". dosovitskiy-2021-vit: see the vision-transformer review.

Checks run: Python block with `python3 -I`. All five lines match the comments and the worked example (9.18 → 1.36; retrieval 0.66; zero-shot 0.80). I checked the gradient: G = (R − I + C − I)/(2B) is the correct derivative of the symmetric loss with respect to the logits, and the normalization backprop is correct. ClipToy.astro against `tinyClip({steps: 200, every: 5})`: step 0 loss 9.19 against ln 128 = 4.85; step 200 zero-shot 0.715, retrieval 0.488. These match the rendered fig-note (9.2, 4.85, 0.71, 0.49, chance 0.004), and the prompts are the noise-free B μ_c, as the caption says. I also checked the lib's gradient G[i][j] = (rows[i][j] − δ + cols[j][i] − δ)/(2B). Check-yourself 1: ln 32,768 = 10.40, correct. The Eq matches CLIP's pseudocode (average of row and column cross-entropies).

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
