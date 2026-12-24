---
page: lora
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "Merging the trained factors into the frozen weight gives the same outputs." | The Minimal code does not merge trained factors: it draws fresh random W0, B and A (`B = rng.normal(size=(d, 4))`) and checks (W0 + BA)x = W0x + B(Ax), which is just distributivity and holds for any matrices; it also leaves out the α/r scale that the merged weight W₀ + (α/r)BA carries. | Fixed: the prose says the merge check uses random factors (it holds for any), and the code now includes the α/r scale. |
| 2 | imprecise | "h = \ta{W_0}\, x + \frac{\td{\alpha}}{\tc{r}}\, \tb{B}\, \tb{A}\, x" | Bare h is registered in content/notation.yaml as "number of attention heads", and CLAUDE.md rule 5 says bare h is the number of heads; here h is the layer's output vector. Likewise k (registered as the attempts in pass@k) is a matrix dimension here. The LoRA registry entry covers W_0, B, A, r, α but not h or k. Not a build failure (they are not coloured terms), but it breaks the one-notation rule. | Fixed: the output is y; the LoRA registry entry now says d × k are the matrix's dimensions on these pages and y its output. |

Sources opened: hu-2021-lora: arXiv PDF. Checked the abstract (10,000 times fewer trainable parameters and 3 times less GPU memory against GPT-3 175B fine-tuned with Adam; on par or better on RoBERTa, DeBERTa, GPT-2, GPT-3; no added inference latency), Section 4.1 (h = W0x + BAx, B ∈ R^{d×r}, A ∈ R^{r×k}, Gaussian A and zero B, scale α/r), Section 4.2 (only attention weights adapted, MLP frozen; VRAM 1.2 TB to 350 GB; with r = 4 on W_q and W_v the checkpoint from 350 GB to 35 MB), Section 7.2 / Table 6 (rank 1 suffices for W_q and W_v on those datasets; the introduction says one or two). All match the page.

Checks run: Python block with `python3 -I` from /tmp: output matches every comment (losses 3.7740, 1.9260, 0.0303, 0.0218; 64/128/256/512 trainable numbers; singular values; merged equals separate) and the Worked example. The gradient in the code ((BA − target)S, with ∂B = G Aᵀ, ∂A = Bᵀ G) is correct for the loss ½ tr((D − T) S (D − T)ᵀ). `loraFit()` from src/lib/finetune.ts run with `npx tsx`: final losses 3.40, 1.34, 0.028, 0.020 and the full change reaching about 1e-30, matching the rendered fig-note in dist/concepts/lora/index.html; the caption and fig-note describe what the code computes (rank-4 change with singular values 3, 2, 1.5, 1 plus noise, 32 × 32, 600 steps, B starting at zero). Check-yourself: 16 × 8,192 = 131,072, 0.78% of 16,777,216, correct. Eq symbols W_0, B, A, r, α are registered for the LoRA pages. No quotation of 15+ words. "Where the analogy breaks" present.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
