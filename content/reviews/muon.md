---
page: muon
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: frontier
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | misleading | "which is why those, and the embedding and output layers, stay" | The sentence gives "only two-dimensional weights have singular directions" as the reason the embedding and output layers stay with AdamW. Both are 2-D matrices. Jordan gives different reasons: the embedding's dynamics differ (modular-norm theory), and for the output layer the choice is "driven by empirics". | Fixed: vectors and scalars stay with AdamW because they have no singular directions; the embedding and output layers are matrices that also use AdamW, for theoretical and empirical reasons respectively (Jordan note extended). |
| 2 | imprecise | "observed that the updates … are nearly low-rank" / "so rare directions move" | Jordan says the high condition number was seen "by manual inspection", and presents the benefit of boosting "rare directions" as speculation. The page states the mechanism as established. | Fixed: "observed, by inspecting them" and "Jordan's hypothesis is that this lets rare but useful directions move". |
| 3 | nit | "Here $M$ is the momentum buffer of one weight matrix" | M is registered as attention's causal mask. W is registered as a weight matrix, so it is fine. | Fixed: the prose says M stands for the momentum buffer, not an attention mask. |
| 4 | nit | "3 billion active of 16 billion parameters" | The Liu et al. abstract says only "3B/16B-parameter". The active/total reading is standard, but the abstract does not spell it out. | Fixed: Moonlight described as the abstract does, a 3B/16B-parameter mixture-of-experts model. |

Sources opened: jordan-2024-muon: blog post (definition and name, low-rank observation, Newton-Schulz coefficients and steps, Nesterov default, which parameters use AdamW and why, FLOP-overhead estimate, speed records, relation to Shampoo, why not SVD); liu-2025-muon: arXiv abstract (two scaling techniques, about 2x efficiency under compute-optimal training, Moonlight 3B/16B MoE on 5.7T tokens); sutskever-2013: not opened (cited only for momentum; no specific claim depends on it).

Checks run: Python block with `python3 -I` (all three output lines match; the worked-example numbers 8.03, 0.070, 1.46, 0.69 to 1.13 and 32.8 match). `skewedUpdate`, `singular`, `newtonSchulz` and `stableRank` from src/lib/variants.ts with npx tsx: largest singular value 6.65, smallest 0.060, as in the rendered fig-note. The figure caption (48 × 64, four directions, five steps, log scale) matches MuonSpectrum.astro. The Newton-Schulz code matches Jordan's (Frobenius normalization, X ← aX + (bA + cA²)X). Notation: Ortho(·) and η registered; U D Vᵀ matches the svd page's registered U_svd, D_svd, V_svd. Both check-yourself answers are correct. No quotation of 15 or more words.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
