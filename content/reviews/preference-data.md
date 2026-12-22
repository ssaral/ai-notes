---
page: preference-data
kind: concept
reviewed: 2026-12-22
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | error | "a reward model that predicts held-out votes about 70%... close to the best possible" | Agreement between two labelers is not a ceiling on how well a model can predict one labeler. If each labeler matches the underlying preference with probability q, independently, two labelers agree with probability q² + (1 − q)², which is at most q. So 72.6% agreement implies q ≈ 0.84, not 0.73. In the reward-model page's own simulation, two simulated labelers agree 0.650 of the time while the best possible predictor reaches 0.738. Ouyang et al. also report that held-out labelers agree with each other 77.3 ± 1.3% of the time, while the held-out accuracy of their reward models is 69.6 ± 0.9% (72.4% on training labelers). That is clearly below the agreement level, so it is not "close to the best possible". | Rewritten with InstructGPT's numbers (RM 72.4% / 69.6%, agreement 72.6% / 77.3%); agreement measures noise and is not a ceiling. |
| 2 | imprecise | "because a reward model trained on old samples judges new behaviour poorly" | Bai et al. (2022a) give a different reason: their preference models become less calibrated and less robust at higher scores, which they blame on too little data in the high-score range. They collected online data to cover the upper end of the score distribution. They also deployed several models at once, not just "the latest policy". | Now uses Bai et al.'s reason (preference models least reliable at high scores) and "recent policies". |
| 3 | imprecise | "much preference data is now labeled by models" | This is a claim about current practice, but the only source cited for it is Constitutional AI (2022), which shows AI labelling can be done, not how much data is labelled that way now. | Now "can also be labeled by models". |
| 4 | imprecise | "preference data that favours answers agreeing with the user teaches models to agree" | Sharma et al. report that optimizing against preference models "sometimes" trades truthfulness for sycophancy. The finding is about optimizing against PMs, and it is hedged, not a general law. | Now "can sometimes increase sycophancy". |
| 5 | nit | "put all pairs from one prompt in the same batch" | Ouyang et al. train on all comparisons from one prompt as a single batch element, which needs one forward pass per completion. The overfitting came from shuffling the comparisons into one dataset. "Same batch" is looser than this. | Now "as a single batch element". |
| 6 | nit | "datasets for preference training use columns `prompt`, `chosen` and `rejected`" | In TRL, `chosen` and `rejected` are required and `prompt` is optional: the implicit-prompt format puts the whole conversation in chosen and rejected. | Now "`chosen` and `rejected` columns, optionally with `prompt`". |
| 7 | nit | "a person can compare two responses in a fraction of the time" | No cited source supports the time comparison or the claim that people recognize quality they cannot produce. | Softened to "usually much faster" and "can often recognize". |
| 8 | nit | "each ranking of K responses gives K(K − 1)/2 pairs" | In content/notation.yaml, K means the number of classes. Here it is used in prose for the ranking size. This is prose, not an Eq term, but it clashes with the registry. | Ranking size is now m (K is the class count). |

Sources opened: ouyang-2022: arXiv PDF, checked K = 4 to 9, batching and overfitting, 72.6% / 77.3% labeler agreement, 72.4% / 69.6% RM accuracy, where the compared outputs came from; bai-2022-hh: arXiv PDF, checked the weekly online cadence and the stated reason for it; bai-2022-cai: arXiv abstract only (AI preference labels for RL, called RLAIF; the abstract does not describe the evaluator prompt in detail); sharma-2023-sycophancy: arXiv abstract, checked the human/PM preference for sycophantic answers and the "sometimes" wording; TRL RewardTrainer docs (not a page source) for the dataset columns

Checks run: Python block with python3 -I (output matches: 6 pairs; [6, 10, 15, 21, 28, 36]); RankingToPairs.astro (ranking B, D, A, C gives the same 6 pairs; caption 6 to 36 matches K(K-1)/2 for K = 4..9); simulated two-labeler agreement against the best achievable accuracy, using the reward-model page's simulation (0.650 against 0.738)

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
