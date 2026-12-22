---
page: reward-model
kind: concept
reviewed: 2026-12-22
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | error | "When labelers agree with each other 73% of the time, no reward model" | Inter-labeler agreement does not cap accuracy. With independent noise, agreement q² + (1 − q)² is at most q, the best achievable accuracy for predicting one labeler. This page's own simulation shows it: two simulated labelers agree 0.650 of the time, while the model that knows the true preferences reaches 0.736. Ouyang et al.'s held-out labelers agree 77.3% of the time, above the 69.6% held-out accuracy of the reward models. The linked bradley-terry-model page makes the same claim ("Noisy labels cap accuracy...") and needs the same fix. | Rewritten: the ceiling is the labelers' underlying preference, above their agreement; the code now prints the agreement of two simulated labelers (0.65) beside the ceiling (0.74). |
| 2 | imprecise | "read at the last token (Ouyang et al., 2022)" | Ouyang et al. say the RM starts from the SFT model with the final unembedding layer removed and outputs a scalar. They do not say which token the scalar is read at. Stiennon et al. add a randomly initialized linear head and do not say it either. | The Ouyang citation now covers only the scalar head; "read at the last token" is stated as common implementation practice. |
| 3 | imprecise | "reward models' preference for length explained most of RLHF's measured gains" | Singhal et al. find that RLHF's reward improvements are largely driven by length, and that a length-only reward reproduces most downstream improvements over SFT. This is in three settings, all about helpfulness (dialogue, web QA). The page states it without that scope. | Now scoped to three helpfulness settings, with the length-only reward result. |
| 4 | nit | "trained on a few tens of thousands of human comparisons" | InstructGPT's RM set has 33k training prompts, each ranked with K = 4 to 9 responses. That is at least 6 pairs per prompt, so roughly hundreds of thousands of pairwise comparisons. Stiennon's set has 64,832 comparisons. | Now "tens of thousands of ranked prompts or comparisons". |
| 5 | nit | "the sigmoid: the Bradley–Terry probability that the first response wins" | σ(·) is the function. The probability is σ(r(x, y_w) − r(x, y_l)). | σ's meaning now "the sigmoid, which turns the score difference into the Bradley–Terry probability". |
| 6 | nit | "finding 175B reward-model training unstable" | Ouyang et al. give two reasons: 6B saves compute, and 175B RM training could be unstable, making it less suitable as the value-function initialization. The 6B RM was also used for the smaller policies. | Now: one 6B reward model for every policy size, to save compute and because 175B training could be unstable. |

Sources opened: ouyang-2022: arXiv PDF, checked RM initialization (unembedding removed, scalar output; no mention of the last token), 6B RM and the 175B instability, bias normalization to mean 0 on demonstrations, 33k RM training prompts, agreement and RM accuracy figures; stiennon-2020: arXiv PDF, checked the linear scalar head (no mention of the last token) and 64,832 comparisons; singhal-2023: arXiv abstract, checked the length claims and their scope; lightman-2023: arXiv abstract, checked process beats outcome on MATH, 78% of a representative subset, PRM800K; TRL RewardTrainer docs (not a page source) for the Minimal-code line

Checks run: Python block with python3 -I (output [0.99 0.41] 0.735 0.736, which matches the comments and the worked example); expected two-labeler agreement in the same simulation (0.650) against the Bayes ceiling (0.738); RewardModelDiagram.astro against the caption (matches); TRL quick-start (`RewardTrainer(model="Qwen/Qwen3-0.6B", train_dataset=...)` is valid; num_labels = 1 is set automatically; chosen and rejected columns)

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
