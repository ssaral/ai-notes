---
page: calibration
kind: concept
reviewed: 2026-12-23
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | misleading | "Asking the model works too." … "(P(IK)), which calibrated less well" | Under the heading "asking", the bullet presents P(IK) as something a model is asked for. Kadavath et al. say models "can be trained to predict" P(IK), which is a trained predictor and not a prompt. P(True) is read as the token probability of "True" after a self-evaluation prompt, not as confidence stated in words. Together with "Where the analogy breaks" ("from token probabilities, or asked for in words"), a reader will believe both are verbal self-reports. | Now "Self-evaluation works too": P(True) read from the probability of "True" after proposing an answer; P(IK) from models trained to predict it. |
| 2 | nit | Code comment: "fit tau on held-out answers by log loss" | The code fits τ on the same 2,000 answers it then scores, so the ECE of 0.0067 is in-sample. Here it hardly matters, because the true τ is 2 by construction. But the comment says the opposite of what the code does, on a page that stresses held-out fitting. | Comment now "fit tau by log loss (here on the same answers; in practice on a held-out split)". |
| 3 | nit | Caption "ECE falls … to 0.005" vs worked example "ECE 0.0067" | Both are correct: τ = 2 exactly in the figure gives 0.0053, and the fitted τ = 1.99 gives 0.0067. A reader comparing them may think one is wrong. The difference shows that ECE moves with binning noise (0.0073 → 0.0078 → 0.0053 for τ = 1.90, 1.95, 2.00). | The worked example adds "(0.005 at exactly τ = 2, as in the figure: ECE moves a little with binning noise)". |
| 4 | nit | "is right half the time is useless for planning, however often they are right" | The sentence contradicts itself: the forecaster is right half the time and also "however often they are right". | Now "A forecaster who always says 90% is useless for planning, however often it rains." |
| 5 | nit | "makes sampling temperatures mean what they say" | No source supports this, and it is vague. Sampling at τ = 1 reproduces the model's distribution whether or not the model is calibrated. | "makes sampling temperatures mean what they say" dropped. |

Sources opened: guo-2017-calibration: arXiv abstract and PDF (modern networks poorly calibrated unlike a decade ago; ResNet overconfident (Section 5, Fig. 1); T fitted by NLL on the validation set; accuracy unchanged); kadavath-2022: arXiv abstract (well calibrated on multiple-choice and true/false in the right format; P(True) encouraging; P(IK) "trained to predict", struggles on new tasks); openai-2023-gpt4: arXiv PDF, Figure 8 (subset of MMLU; pre-trained ECE 0.007, post-trained PPO ECE 0.074, "hurts calibration significantly").

Checks run: Python block with `python3 -I`: prints `0.747 0.843 0.0969` and `1.99 0.0067 0.746`, matching the comments and the worked example. ReliabilityDiagram: `overconfidentPredictions`, `reliability` and `withTemperature` from src/lib/evaluation.ts via npx tsx. ECE 0.0969 before and 0.0053 at τ = 2 (caption "0.097 to 0.005" matches); the 0.90–0.95 bin has confidence 0.927 and accuracy 0.779 (caption "93% … 78%" matches). CalibrationLab tryThis: ECE over τ = 1…3 in steps of 0.05, with accuracy 0.747 at every τ. ECE falls from 0.097 to 0.005 at τ = 2 (with a small bump, 0.0073 → 0.0078 at τ = 1.95) and rises after 2, as the hint says. Equation symbols (acc, conf; N_eval, N_m) checked against notation.yaml. No quotation of 15 or more words.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
