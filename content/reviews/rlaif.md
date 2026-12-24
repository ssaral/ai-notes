---
page: rlaif
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | misleading | "97.9% of the time from clean labels" | The 0%-flipped labels are not clean: both the Minimal code and feedback.ts draw each label from Bradley-Terry odds, σ(x·w*), so the labeller already prefers the worse response sometimes. With the code's own seed, 14.7% of the "clean" labels disagree with the true reward; "10% flipped" therefore means about 22% wrong. The reader is led to compare noise-free labels with noisy ones. Same wording in the fig-note ("from clean labels") and Check-yourself 1 ("1,000 clean ones"). | Fixed: prose, fig-note and Check-yourself say unflipped labels, already noisy because the labeller follows Bradley-Terry odds. |
| 2 | imprecise | "The feedback model was prompted to reason step by step" | In Constitutional AI, chain-of-thought labelling was one of two variants (RL-CAI and RL-CAI with CoT); the 40-60% clamp applies to the CoT labels, because CoT made the feedback model overconfident. The page states CoT as if all labels used it. | Fixed: "In one variant the feedback model reasoned step by step; because that made it overconfident, its probabilities were clamped ...". |
| 3 | nit | "Computed from the equations on this page." (rendered figure kind) | LabelNoise is a seeded simulation (random datasets, gradient-descent fits), not a closed form from the page's equation; Figure.astro's `synthetic` kind ("Synthetic data, generated for this picture") fits better. Its Monte Carlo noise is visible: the 10%-flipped line falls from 98.7% at 5,000 pairs to 98.3% at 10,000, and at 100 pairs it is above the 0% line (90.0% vs 89.3%). | Fixed: kind="synthetic"; the fig-note says the small wiggles are simulation noise. |
| 4 | nit | "preference data can grow by orders of magnitude" | Unsourced quantitative claim. Lee et al. compare the cost of AI and human labels. | Fixed: "can grow far larger (Lee et al. compare the costs)". |

Sources opened: bai-2022-cai (arXiv PDF: 16 principles in both stages, AI labels only for harmlessness and human labels for helpfulness, CoT labels clamped to 40-60% "led to better and more robust behavior", RL-CAI "virtually never evasive" and more harmless than RLHF and SL-CAI); lee-2023-rlaif (arXiv abstract: comparable to RLHF on summarization, helpful and harmless dialogue; beats SFT with a same-size or same-checkpoint labeller; d-RLAIF better than canonical RLAIF)

Checks run: Python block with `python3 -I`: output matches the comments exactly (0.979/0.989/0.992, 0.967/0.979/0.988, 0.929/0.970/0.981) and the Worked example. `noisyLabelAccuracy` from src/lib/feedback.ts at n = 100…10,000: rendered fig-note values (97.1, 96.5, 92.3, 98.7, 96.9) match. Also measured, with the Minimal code's seed, how often the flip = 0 labels disagree with the true reward: 14.7% (see finding 1). Notation: σ(·) and r registered, compatible.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
