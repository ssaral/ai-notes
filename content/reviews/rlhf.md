---
page: rlhf
kind: concept
reviewed: 2026-12-22
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | error | "Simulated raters value a helpful answer most, but also like flattery" | In the code, the raters vote on u = true_quality + bias = [1.0, 0.4, −1.0, 1.4, −0.5]. They value flattery (1.4) above the helpful answer (1.0) and prefer flattery to helpful 59.9% of the time. The fitted RM scores, centered, are [0.67, 0.18, −1.38, 1.16, −0.63], which faithfully follow the raters. "Value a helpful answer most" is false for this simulation. | Worked example now says the raters prefer flattery to the helpful answer, though "true quality" (an expert judgment they approximate) ranks helpful first. |
| 2 | misleading | "which the reward model likes more than people do" | In the toy, the reward model likes flattery exactly as much as the people who labelled the data. The gap is between the raters' votes and the separate "true quality". The toy therefore shows biased labels being optimized, not a reward model being exploited away from its data. The page's analogy ("the coach ... can be fooled") and the Reality-check note ("exploiting the reward model") describe the second mechanism. A reader will think the toy shows RM error. | Answer now: the raters, and so the reward model, over-value flattery; this toy isolates biased labels, reward-hacking covers the model's own errors. |
| 3 | imprecise | "in controlled experiments the true quality rises, peaks and then falls" | Gao et al. measure a 6B "gold" reward model's score, which stands in for people. They do not measure true or human-judged quality. | Now "the gold-standard score (a larger reward model standing in for people)". |
| 4 | imprecise | "InstructGPT used a reward model far smaller than the policy" | Ouyang et al. used a 6B RM for every policy, including the 1.3B and 6B ones, so it was far smaller only for the 175B policy. The stated reasons were compute and the instability of 175B RM training. | Now "a 6B reward model even for the 175B policy". |
| 5 | imprecise | "Longer answers, more agreeable answers and confident tone are common side effects" | Length (Singhal) and sycophancy (Sharma) have sources, although neither is in this page's sources. No cited source supports "confident tone". Bai et al. (2022a) report more positive sentiment, not confidence. | Cites Singhal and Sharma (added to sources); "confident tone" dropped. |
| 6 | nit | "the recipe behind InstructGPT and the first wave of chat assistants" | The citation, Ouyang et al. (2022), documents InstructGPT only. | Now InstructGPT (Ouyang et al.) and Anthropic's early assistant (Bai et al., 2022). |
| 7 | nit | "RL reward grew roughly linearly in the square root of the KL" | Bai et al. describe an approximately linear relation that holds "for much of RLHF training", not throughout. | Added "for much of training". |

Sources opened: ouyang-2022: arXiv PDF, checked the per-token KL penalty to SFT, PPO-ptx better than raising the KL coefficient, the 6B RM for all policies, where the compared outputs came from; bai-2022-hh: arXiv PDF, checked the weekly cadence and "approximately linear relation between √KL and PM score" (for much of training); christiano-2017: arXiv abstract (preferences between trajectory segments, no reward function); stiennon-2020: arXiv PDF (feedback policies preferred to the reference summaries; overoptimization); ziegler-2019: arXiv abstract only (RL against an RM from human judgments; the abstract does not show the KL detail; the text does not cite this source); gao-2022-overopt: arXiv PDF (gold RM used as the stand-in for people; rise then fall)

Checks run: Python block with python3 -I (output 0.24; β=2: 0.4 / 0.49; β=0.5: 0.83 / 0.71; β=0.1: 99% flattering, 1.15 / 0.61, which matches the comments and the worked example); printed the fitted RM scores and the raters' utility; swept β from 5 to 0.05 (the RM score rises monotonically as β shrinks, which confirms Check-yourself 2's premise; true quality peaks at about 0.71 near β ≈ 0.4); RlhfPipeline.astro against the caption (matches InstructGPT's three stages)

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
