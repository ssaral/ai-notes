---
page: conditional-probability-bayes
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "A second, independent positive test raises it to 0.5025." | The update in the code is valid only if the two tests are independent *given the condition* (the code comment says so). Unconditionally the two results are strongly dependent, since both depend on whether the person has the condition; "independent" alone states the wrong assumption. | Now "independent of the first given the condition". |
| 2 | imprecise | "(Goodfellow et al., 2016, chapter 3; Deisenroth et al., 2020, section 6.3)" | This citation closes the sentence giving the n-variable chain rule. MML §6.3 states only the two-variable product rule p(x, y) = p(y \| x)p(x) (eq. 6.22) and no general chain rule; Goodfellow §3.6 (eq. 3.6) does give it. | The chain rule now cites Goodfellow section 3.6; Deisenroth 6.3 is cited for the prior/likelihood/evidence/posterior names. |
| 3 | imprecise | "a Gaussian prior on the weights is weight decay" | A Gaussian prior gives an L2 penalty; it equals weight decay only for plain (S)GD. The site's own weight-decay page says the two are not the same for adaptive optimizers such as Adam (the AdamW story). | Now "an L2 penalty, which for plain SGD is weight decay". |
| 4 | nit | "becomes the second test's prior, 9 times the original 1%" | "9 times" is not printed by the code (0.0917 / 0.01 = 9.17), against the rule that every prose number is computed. The answer is also only true in absolute probability: in odds, both tests multiply by the same likelihood ratio 0.9 / 0.09 = 10, which is the cleaner explanation. | The answer now says "about nine times" and explains via odds: each positive multiplies the odds by 0.9 / 0.09 = 10. |
| 5 | nit | "It is the basis of regularization as a prior, of calibration" | Calibration is a statement about a conditional probability (P(correct \| confidence c) = c), not an application of Bayes' rule; "It" reads as Bayes' rule. | Now "Conditional probability underlies calibration; Bayes' rule underlies priors as regularizers and reasoning about tests". |

Sources opened: goodfellow-2016: chapter 3 (deeplearningbook.org/contents/prob.html), checked §3.5 conditional probability vs intervention (the German-speaker example is the book's own; the page paraphrases it with attribution, no quotation of 15+ words), §3.6 chain rule (eq. 3.6), §3.11 Bayes' rule with P(y) = Σₓ P(y | x)P(x); mml-book-2020: full PDF, table of contents and §6.3 "Sum Rule, Product Rule, and Bayes' Theorem" (product rule 6.22, Bayes' theorem 6.23 with prior, likelihood, evidence, posterior; evidence as an integral 6.27; no n-variable chain rule).

Checks run: Python block with `python3 -I` from /tmp: all five printed lines match the comments and every number in the prose (0.0981, 0.0917, simulated 0.0917, 0.5025, 0.5, 0.4). BayesTest.astro: 10,000 people, tp = 90, fp = 891, rendered fig-note in dist/ reads 90 / 981 = 0.092, consistent with the caption's "about 9%" and the prose's 0.0917. Eq term `P` points at notation entry `P(·)` ("a probability; P(a | b) is the probability of a given b"): fits. Linked ids exist (language-modeling, next-token-pretraining, map-estimation, l2-regularization, classification-metrics; the last three are stubs, so no claims about their content can be checked).

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
