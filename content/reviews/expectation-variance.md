---
page: expectation-variance
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "two very different shapes can balance at the same point" | This names a limit of mean and variance as summaries, not of the wooden-balance analogy: the wooden shape shows the whole distribution. The protocol asks for a real limit of the analogy. One real limit: a physical object always balances somewhere, but a distribution can have no mean or an infinite variance (heavy tails, e.g. Cauchy), and then there is no balance point or spread to read off. | "Where the analogy breaks" now names distributions with no mean or infinite variance (Cauchy). |
| 2 | nit | "the two estimates are the same, so averaging them gains" | Correlation 1 with equal variances means the estimates are equal up to an additive constant, not necessarily identical. The variance answer (σ²) is still right. | Now "move together exactly". |
| 3 | nit | "because it leaves the expected gradient unchanged while lowering its variance" | A baseline leaves the expectation unchanged (Williams 1992, Theorem 1), but it lowers the variance only if it is well chosen; a poor one can raise it. | Now "while, when well chosen, lowering its variance". |
| 4 | nit | "a\,\mathbb{E}[X] + b\,\mathbb{E}[Y] for any random variables" | Holds whenever the expectations exist (independence not needed, which is the intended point). | Now "for any random variables with finite expectations". |

Sources opened: goodfellow-2016: chapter 3 (deeplearningbook.org/contents/prob.html), checked §3.8 (independent variables have zero covariance; dependent variables can have zero covariance, the book's example is y = s·x with s = ±1); mml-book-2020: PDF opened, table of contents only for this page (§6.4 "Summary Statistics and Independence"); cited only in frontmatter. Also used for finding 3 (not cited by this page): williams-1992 (Springer PDF, Theorem 1 and §8.3: baseline leaves the expected update unchanged; benefits reported empirically).

Checks run: Python block with `python3 -I` from /tmp: all five printed lines match the comments and every number in the prose (3.5, 2.9167, 1.7078, 11.5, 26.25, 5.833, 11.670, Cov 0.0000). SpreadAroundMean.astro: Gaussians N(2, 0.5²) and N(2, 2²); exponential density 0.5·e^(−x/2), which has mean 2 and variance 4, as the caption says. Eq terms: `\mathbb{E}` → `𝔼` and `\mathrm{Var}` → `Var(·), Cov(·, ·)`: both fit. Linked ids exist (weight-initialization is a stub).

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
