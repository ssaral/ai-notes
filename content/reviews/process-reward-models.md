---
page: process-reward-models
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | error | "process supervision was needed for correct reasoning: it cut reasoning errors" | Two problems. (a) The 14.0% → 3.4% figure is not process vs outcome supervision: the abstract gives it as an improvement over the *previous best* result (few-shot PaLM-540B prompting, Table 1), and the 3.4% model is SFT + ORM-RL with ORM reranking, i.e. an *outcome*-supervised reward model. (b) Uesato et al. say correct reasoning needs "process-based supervision or supervision from learned reward models that emulate process-based feedback"; they found the ORM's predictions agreed more with per-step PRM labels (~85%) than with ORM labels (~77%). The page attributes to process supervision a result an outcome RM achieved. | Fixed: low reasoning error needed process supervision or a reward model that emulates it (their outcome-trained model agreed with step labels); 14.0% → 3.4% is against the previous best. |
| 2 | imprecise | "catch more good steps but also more false positives (figure)" | The figure plots the chance of a "good" label against q, a step's completion success rate. Under Math-Shepherd's own definition (step quality = "potential to deduce the correct answer"), a step with q = 0.1 is a good step, so the figure cannot show false positives; Math-Shepherd's false positives are incorrect steps from which a completion still reaches the right answer (by luck or by recovering). The same conflation is in the fig-note ("pass more weak ones") and Check-yourself 2 ("A weak step ... still gets a good label"). | Fixed: the prose says what the figure shows (more completions label more low-q steps good) and explains false positives as incorrect steps whose completions still reach the right answer; Check-yourself 2 reworded the same way. |
| 3 | imprecise | "found their accuracy declined beyond about four completions" | Correct for the paper's annotation-quality study (86% at N = 4 on manually checked GSM8K steps, with a LLaMA2-70B completer), but the paper's main experiments use N = 8, so a reader may infer Math-Shepherd used 4. "their" is ambiguous (hard labels' accuracy). | Fixed: hard labels' accuracy against human annotation peaked around four completions (86%), while the main experiments used eight. |
| 4 | nit | "Computed from the equations on this page." (rendered figure kind) | The figure computes 1 − (1 − q)^n, which is not the page's equation (the product score); it appears only in a Check-yourself answer. | Fixed: 1 − (1 − q)^n is now written in the prose under the equation. |
| 5 | nit | "outcome label for both: correct; process labels: [1, 1, 1, 1]" | The Minimal code's last line prints a hard-coded string presented as output; nothing is computed. | Fixed: the last lines compute outcome labels and step-correct shares from two step lists. |

Sources opened: uesato-2022 (arXiv abstract and PDF: abstract claims, Table 1 trace errors by method, ORM-vs-PRM-label agreement); lightman-2023 (arXiv PDF: Section 2.4 / Appendix B PRM800K size, Section 2.6 product score, Appendix F.2 minimum (77.6%) vs product (78.2%), Figure 3 best-of-1860 on 500 MATH problems); wang-2024-math-shepherd (arXiv PDF: hard/soft estimation, N = 8 in main experiments, 86% accuracy at N = 4 with declines at larger N attributed to false positives, Mistral-7B PPO 77.9% → 84.1% GSM8K, definition of step quality as "potential to deduce the correct answer")

Checks run: Python block with `python3 -I`: output matches the comments exactly (0.10/0.34/0.57, 0.30/0.76/0.94, product 0.347, minimum 0.40) and the Worked example. `hardLabelProb` from src/lib/feedback.ts: 0.344, 0.570, 0.815 at q = 0.1 for n = 4, 8, 16; rendered fig-note (0.34, 0.57, 0.81) matches; four n values as the caption says. Notation: P(·) registered, compatible.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
