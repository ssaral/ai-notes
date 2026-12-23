---
page: data-contamination
kind: concept
reviewed: 2026-12-23
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | error | Figure: "Shared run: 13 words." (ContaminationOverlap.astro) | The test question and the training document in the figure share a 17-word run, "A baker sold 48 muffins … in the afternoon". The figure highlights only 13 of those words (`shared` starts at "sold" and ends at "in"), so "A baker" and "the afternoon" appear in both texts but are not marked, and the label states the wrong length. The page's Python example also has a 17-word overlap. | ContaminationOverlap now highlights the whole 17-word run and computes the label: "Shared run: 17 words (it contains 5 different 13-grams)". |
| 2 | misleading | Check yourself: "can only come from having seen it" | Oren et al.'s test is valid only if the benchmark is exchangeable: the abstract says "all orderings of an exchangeable benchmark should be equally likely". If a dataset has a natural order (sorted by difficulty, grouped by topic, or built from a sequential source), a model can prefer that order without having seen the test set. The answer turns a conditional result into an absolute claim. | Now conditional on exchangeable examples; a significant preference "points to" having seen the order. |
| 3 | imprecise | "without contamination every ordering of a benchmark's examples should be equally likely" | The same missing condition in the main text: the source states it for exchangeable benchmarks. Also, the test needs per-token log-probabilities from the model, so "black box" means "no training data or weights", not "text output only". | Main text now adds the exchangeability condition and that the test needs the model's log-probabilities. |
| 4 | imprecise | "used 13-gram overlap to filter training data and then compared" | The 13-gram length applies to the training-data filter. For the clean/dirty comparison, Appendix C sets N per dataset to the 5th-percentile example length in words, at least 8 for non-synthetic tasks and at most 13 (Table C.1). As written, a reader assumes 13-grams for both steps. | Now: training data filtered by 13-gram overlap; the clean/dirty comparison used n-grams of 8 to 13 words set per benchmark. |
| 5 | nit | "999 shuffles reach at most 2.5: a p-value of 0.001" | 0.001 is the smallest p-value a 999-shuffle permutation test can return (1/1000), so it is a floor, not a measured size. Also, the toy `log_likelihood` is a bonus count, not a log-likelihood. | Now "p = 0.001, the smallest value 999 shuffles can give", and "a toy log-likelihood score". |
| 6 | nit | Equation: `\ta{\mathbb{1}}` | notation.yaml registers 𝟙[·] with LaTeX `\mathbf{1}[\cdot]`, and loss-masking and rl-verifiable-rewards use `\mathbf{1}`. KaTeX's `\mathbb` covers letters, not digits, so `\mathbb{1}` may not render as the registered symbol. (constrained-decoding has the same issue.) | Indicator now \mathbf{1}, as registered. |
| 7 | nit | "a bug in the filtering left some overlaps in, and several benchmarks were dropped" | The source supports this: the paper omits the Wikipedia language-modelling tasks, the One Billion Word benchmark and the Children's Book Test because of near-complete overlap, and it marks some other results with an asterisk. But the sentence reads as if the bug alone caused the drops. | Now: several benchmarks with near-complete overlap were left out, and some results were flagged. |

Sources opened: brown-2020-gpt3: arXiv PDF, Sections 2.2, 3.1.1 and 4 and Appendix C (13-gram training filter, the clean/dirty rule with a per-dataset N, the filtering bug, the omitted benchmarks); zhang-2024-gsm1k: arXiv abstract page (v4, 22 Nov 2024: drops of up to 8%, Spearman r² = 0.36, frontier models show minimal overfitting); oren-2024-contamination: arXiv abstract (exchangeability assumption, five models audited, little evidence of pervasive contamination).

Checks run: Python block with `python3 -I` from /tmp: prints `[True, False]` and `24.5 2.5 0.001`, matching the comments and the worked example. ContaminationOverlap.astro: word counts checked by hand against its strings (see finding 1). Equation symbols checked against notation.yaml (𝟙[·], x). No quotation of 15 or more words from a source.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
