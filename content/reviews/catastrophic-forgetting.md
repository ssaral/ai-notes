---
page: catastrophic-forgetting
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | misleading | "to continue pretraining without losing the original data's performance" | Ibrahim et al. do not report zero forgetting. Replay significantly reduces forgetting, and they describe the result as comparable to retraining on average. At 10B with 5% replay, Pile validation loss is 1.79 against 1.72 for the model trained on both datasets (Table 4); only the two-dataset average is close (1.89 vs 1.87). | Fixed: "while nearly matching, on average over old and new data, a model retrained on both together; some forgetting of the original data remained." |
| 2 | imprecise | "The common fix for large models is replay." | No cited source says replay is the common choice in practice. Ibrahim et al. show that it works; they do not survey what others use. | Fixed: "A simple, effective fix for large models is replay." |
| 3 | imprecise | "With an EWC strength of 1 they end at" | The code's "strength" is not λ_ewc in the page's equation. The data gradient `X.T @ (X@w − y)/batch` is the gradient of half the expected squared error that `loss` reports, so the code minimizes L_B + s·Σ(θ−θ*)², which means λ_ewc = 2s. Check: with s = 1 the analytic fixed point is the midpoint (A 1.20, B 1.20), not the λ = 1 optimum. F_i = 1 also stands in for the true Fisher, which for this Gaussian-noise model is E[x²]/σ² ≈ 11 per feature. The page says only that the Fisher is equal across features. | Fixed: the prose says the code sets F_i = 1 and its strength s corresponds to λ_ewc = 2s; the worked example gives λ_ewc = 2 and 10. |
| 4 | imprecise | "part of why supervised-fine-tuning data is kept broad and runs are short" | This is a causal claim about SFT practice, and no source on the page supports it. | Fixed: "one reason to keep SFT data broad and runs short". |
| 5 | nit | "Skills that the new data does not exercise drift away" | In the page's own toy, the weights that only task A uses (features 0–4) get zero gradient from task B and do not move. All of the forgetting comes from shared weights that the new task does use. The sentence is true for deep networks only because their weights are shared. | Fixed: "Skills that depend on weights the new data also uses drift away ... even when the new data never exercises those skills." |
| 6 | nit | "roughly, how much the old task loss changes when that weight moves" | Kirkpatrick et al. say F equals the second derivative (curvature) of the loss near a minimum. At A's optimum the first-order change is zero, so "how much it changes" is better put as how sharply the loss rises. | Fixed: "how sharply the old task's loss rises when that weight moves away from its old value". |
| 7 | nit | "A linear model trained on task A, then trained on task" | The toy is not trained on A. It starts at A's exact least-squares solution (`w = wA`), with zeros on B-only features. | Fixed: the caption says the model starts at task A's exact solution. |
| 8 | nit | "L(\theta) = L_B(\theta) + \sum_i" | L_B is neither an Eq term nor in notation.yaml, and the subscript letter B is the registered batch size. The replay page writes the same quantity as L_new. | Fixed: the equation writes L_new (registered) and the read text names it. |

Sources opened: kirkpatrick-2017-ewc: arXiv PDF, Eq. 3 (L_B + Σ (λ/2) F_i (θ_i − θ*_A,i)²), F as diagonal Fisher equal to the second derivative near a minimum, spring analogy, all checked; biderman-2024-lora-forgets: arXiv abstract, code and math domains, LoRA underperforms full fine-tuning on target but keeps more out-of-domain performance, mitigates forgetting more than weight decay and dropout, all checked; ibrahim-2024: arXiv PDF, re-warming plus replay, residual forgetting (Table 4: 10B Pile loss 1.79 vs 1.72 for the union model), checked.

Checks run: Python block with `python3 -I` from /tmp: all four printed lines match the comments and the worked example (0.09/7.21, 4.51/0.09, 1.30/1.12, 0.22/3.18). `continualToy()` and `continualToy({ewc: 1})` from src/lib/longrun.ts via `npx tsx`: fig-note values in dist (24.4 → 0.09 on B, 0.09 → 10.8 on A, passes 5 after 23 steps, EWC ends 2.48 / 3.12) match. Analytic fixed point of the Minimal code (expected gradient set to zero): strength 1 gives 1.20 / 1.20 and strength 5 gives 0.21 / 3.19, which matches the SGD results and shows how the code's strength maps onto λ_ewc (finding 3). Eq terms λ_ewc, F_i, θ*_A and L checked against notation.yaml (registered, meanings compatible). No quotation of 15+ words from any source.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
