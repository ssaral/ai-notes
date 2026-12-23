---
page: evaluating-language-models
kind: concept
reviewed: 2026-12-23
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "ignores other sources of variation, such as ... sampling randomness" | Under the page's own model (questions drawn at random, one sampled answer each), sampling randomness is already in the formula. Each outcome is Bernoulli with mean acc, and by the law of total variance its variance is acc(1 − acc) whether the randomness comes from which question was drawn or from the model's sampling. What the binomial SE leaves out is the choice of prompt/format, questions that come in correlated clusters (several questions on one passage), and run-to-run differences in the evaluation setup. | "sampling randomness" replaced by "questions that come in related groups". |
| 2 | imprecise | "two models ... on 1,000 questions swap places ... 16.9% of the time" | The code draws the two scores as independent binomials, which models two unrelated question sets (or zero correlation between the models). "On 1,000 questions" reads as the same benchmark, where the models' right answers are correlated and reversals are rarer: 2.5% to 12.9% at 10-30% disagreement in my simulation. That is the page's own Deeper point. Also, 1.25 of the 16.9 points are ties, so "swap places" overstates. | Now scored independently on 1,000 questions each, ties included, and on the same questions it happens less often. |
| 3 | nit | `sources: [..., zheng-2023-judge, chiang-2024-arena]` | No claim on the page cites these two. Judges and arenas are only named through links to their own pages. A reader opening the bibliography expects every listed source to back something on the page. | zheng-2023-judge and chiang-2024-arena dropped from sources. |

Sources opened: sclar-2024-formatting: arXiv abstract ("up to 76 accuracy points" for LLaMA-2-13B, few-shot); wang-2024-mmlu-pro: arXiv abstract (sensitivity 4-5% on MMLU vs about 2% on MMLU-Pro, across 24 prompt styles); zhang-2024-gsm1k: arXiv abstract ("accuracy drops of up to 8%", systematic overfitting in several families, frontier models show minimal signs). zheng-2023-judge and chiang-2024-arena are listed in `sources` but no claim in the text depends on them, so I did not open them (see #3).

Checks run: Python block with `python3 -I` from /tmp: `100 9.8 / 1000 3.1 / 10000 1.0`, `4.0`, `0.169`, all matching the comments, the worked example and Check-yourself 1. BenchmarkNoise.astro via `npx tsx` (accuracySE in src/lib/evaluation.ts): 196·SE(0.5, 1000) = 3.10, matching the caption's ±3.1. Equation checked against notation.yaml: acc and N_eval are registered and used with their meanings, and SE and the 1.96 factor are correct. Extra simulation: in the 70%-vs-72% run, ties are 1.25% and strict reversals 15.7%. For two models answering the same 1,000 questions with correlated outcomes, the "weaker ties or wins" rate is 2.5%, 8.3% and 12.9% at 10%, 20% and 30% disagreement. Deeper claim (the paired difference's SE depends only on discordant questions) checked: Var(dᵢ) = P(disagree) − Δ², both set by the discordant counts. No quotation of 15+ words.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
