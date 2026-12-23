---
page: gradient-clipping
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | misleading | "If it fires on most steps, it is effectively lowering the learning rate" | True for SGD, not for Adam, which the page discusses two bullets later and which large runs use. Adam's update m/√v does not change when every gradient is scaled by the same factor (apart from ε), so clipping that fires on every step by a similar factor barely changes the step size. What it does is shrink high-norm steps relative to the rest. | Now SGD-only: with Adam, frequent clipping reweights steps instead of lowering the rate; either way the threshold or the rate deserves a look. |
| 2 | misleading | "builds over many steps, not from a single oversized gradient" | PaLM concludes only that spikes come from specific data batches combined with a particular model parameter state (the same batches replayed from an earlier checkpoint did not spike). It does not say the cause builds over many steps or rule out a single large gradient. The sentence attributes a mechanism the source does not give. | Now "PaLM's authors traced them to particular batches meeting a particular model state: the same batches replayed from an earlier checkpoint did not spike". |
| 3 | nit | "Clipping each coordinate separately to $[-c, c]$" | Bare c is used where the equation and notation.yaml use c_clip. | Now [−c_clip, c_clip]. |
| 4 | nit | "turns each bad batch into a small bump" | With clipping the loss still rises about 10x at the first bad batch (0.0125→0.126) and about 6x at the second (0.023→0.145): small only next to the 7,800-14,400x jumps without clipping. | Caption now "a bump of about one order of magnitude instead of four". |

Sources opened: pascanu-2013: PDF (Alg. 1 rescales the gradient by threshold/‖g‖ when its norm passes the threshold; aimed at exploding gradients in RNNs; mentions Mikolov's earlier element-wise clipping and says both behave similarly in practice); brown-2020-gpt3: PDF Appendix B (global norm clipped at 1.0); chowdhery-2022: PDF (global-norm clipping at 1.0 for all models; about 20 loss spikes in the 540B run despite clipping; restart ~100 steps before, skip ~200-500 batches; replaying the same batches from an earlier checkpoint gave no spike, so spikes come from specific batches combined with a particular parameter state).

Checks run: Python block with `python3 -I` from /tmp: all four printed lines match the comments and the prose (40.12; (0.997, 0.075, −0.012), cosine 1.0; (1, 1, −0.5), norm 1.5, cosine 0.719; 0.374 unchanged). ClipRun against `clipRun` in src/lib/dynamics.ts via `npx tsx -e`, plus a replica that logs when clipping fires: clipping fires only at the two bad batches (norm 190.0), and ordinary gradient norms stay ≤ 3.19 < 5 ("leaves the ordinary steps untouched": correct); unclipped loss jumps 0.0125→180 (×14,400) and 0.023→180 (×7,800), about four orders of magnitude; it takes 46 and 40 steps to get back within 2x of the clipped run ("dozens": correct); rendered fig-note (180, 0.13, 0.022) matches. Simulated Adam (β₁ 0.9, β₂ 0.999) after one 1000x gradient: first update 3.16x normal, later updates shrink for many steps, so that bullet is right. Check-yourself answers correct.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
